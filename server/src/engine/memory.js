'use strict';
/**
 * 访谈记忆层：事件卡、待回声/待追问/拒绝线索、重复计数、时序聚合。
 * 事实分级与知识分级分库：本层只处理老人自述素材的证据状态。
 *
 * 克制口径：老人原话无征接纳，各版本原话并列留存；回声次数与不收敛收口在本层留痕。
 *  - versions[]：同一事件簇各版原话并列，不覆盖、不合并成一句定论；
 *  - echoCount：会话内回声次数，上限 ECHO_LIMIT；
 *  - clarifyState：open 未回声 / echoed 已回声一次 / uncertain 不收敛存疑；
 *  - crossSessionMuted：标记后跨会话不主动重提。
 */
const db = require('../db');
const { ECHO_LIMIT } = require('./rules');

const EVIDENCE = {
  SINGLE: 'single',         // 单次自述
  REPEATED: 'repeated',      // 同簇提及 ≥3 次，重点叙事
  VERIFIED: 'verified',      // 人工复核确认（当前不自动转正）
  UNCERTAIN: 'uncertain',    // 存疑
  REFUSED: 'refused'          // 意愿拒绝
};

const REPEAT_THRESHOLD = 3;

function clusterKey(entities, text) {
  if (entities.people && entities.people.length) return `p:${entities.people[0]}`;
  if (entities.places && entities.places.length) return `pl:${entities.places[0]}`;
  if (entities.objects && entities.objects.length) return `o:${entities.objects[0]}`;
  return `t:${(text || '').trim().slice(0, 12)}`;
}

function overlap(existing, entities) {
  const sets = ['people', 'places', 'objects'];
  return sets.some((k) => (existing[k] || []).some((v) => (entities[k] || []).includes(v)));
}

function pushVersion(event, text, sessionId) {
  event.versions = event.versions || [{ text: event.rawQuote || event.description, at: event.createdAt, sessionId: event.sessionId }];
  event.versions.push({ text: text.trim(), at: new Date().toISOString(), sessionId: sessionId });
}

function recordEvent({ personId, sessionId, text, entities, flags, action, subType, stage }) {
  const key = clusterKey(entities, text);
  const existing = db.list('events', { personId }).find((e) => overlap(e, entities));
  const lapse = !!(flags && flags.memoryLapse);
  const refused = !!(flags && flags.willingnessRefusal);

  if (existing) {
    existing.mentionCount += 1;
    pushVersion(existing, text, sessionId);
    existing.people = Array.from(new Set([...(existing.people || []), ...entities.people]));
    existing.places = Array.from(new Set([...(existing.places || []), ...entities.places]));
    existing.objects = Array.from(new Set([...(existing.objects || []), ...entities.objects]));
    if (subType) existing.subType = subType;

    // 回声收敛收口：已回声一次仍含糊 → 存疑并跨会话静音，不再主动重提
    if (action === 'echo' && existing.echoCount >= ECHO_LIMIT && lapse) {
      existing.evidence = EVIDENCE.UNCERTAIN;
      existing.clarifyState = 'uncertain';
      existing.crossSessionMuted = true;
      existing.status = 'pending-verification';
    } else if (action === 'echo') {
      existing.echoCount = (existing.echoCount || 0) + 1;
      existing.clarifyState = 'echoed';
    } else if (existing.clarifyState === 'echoed' && lapse) {
      // 回声之后再次表述仍含糊，未收敛
      existing.evidence = EVIDENCE.UNCERTAIN;
      existing.clarifyState = 'uncertain';
      existing.crossSessionMuted = true;
      existing.status = 'pending-verification';
    }

    if (existing.mentionCount >= REPEAT_THRESHOLD && existing.evidence === EVIDENCE.SINGLE) {
      existing.evidence = EVIDENCE.REPEATED;
    }
    // 存疑条目不自动转正为 verified；确认留待人工复核界面。
    db.update('events', existing.id, existing);
    const closed = existing.clarifyState === 'uncertain' && existing.crossSessionMuted;
    return { event: existing, duplicated: true, closed };
  }

  const evidence = refused
    ? EVIDENCE.REFUSED
    : lapse
      ? EVIDENCE.UNCERTAIN
      : EVIDENCE.SINGLE;

  const clarifyState = subType === 'anchor_ambiguous'
    ? 'echoed'
    : subType === 'detail_ambiguous'
      ? 'uncertain'
      : 'open';

  const event = db.insert('events', {
    personId,
    sessionId,
    clusterKey: key,
    timeAnchor: { year: null, decade: null, period: stage || null, certainty: 'unknown' },
    place: (entities.places && entities.places[0]) || null,
    people: entities.people,
    objects: entities.objects,
    description: text.trim(),
    rawQuote: text.trim(),
    versions: [{ text: text.trim(), at: new Date().toISOString(), sessionId }],
    evidence,
    subType: subType || null,
    mentionCount: 1,
    echoCount: action === 'echo' ? 1 : 0,
    clarifyState,
    crossSessionMuted: false,
    status: evidence === EVIDENCE.REFUSED ? 'refused' : evidence === EVIDENCE.UNCERTAIN ? 'pending-verification' : 'active',
    stage: stage || null,
    relatedEventIds: [],
    note: ''
  });
  return { event, duplicated: false };
}

function addLead({ personId, sessionId, text, type }) {
  // type: echo | followup | refused | alert
  return db.insert('leads', {
    personId,
    sessionId,
    text,
    type,
    status: 'open'
  });
}

function listEvents(personId, filter = {}) {
  return db.list('events', { personId })
    .filter((e) => !filter.evidence || e.evidence === filter.evidence)
    .filter((e) => !filter.status || e.status === filter.status)
    .filter((e) => !filter.stage || e.stage === filter.stage)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
}

function listLeads(personId, type, includeMuted = false) {
  return db.list('leads', { personId })
    .filter((l) => !type || l.type === type)
    .filter((l) => includeMuted || !l.crossSessionMuted);
}

function updateEvent(eventId, patch) {
  return db.update('events', eventId, patch);
}

/** 三层时序聚合：阶段 -> 年代段 -> 事件卡 */
function timeline(personId) {
  const events = listEvents(personId);
  const stages = {};
  for (const e of events) {
    const stage = e.stage || 'unsorted';
    if (!stages[stage]) stages[stage] = { stage, decades: {} };
    const decade = (e.timeAnchor && e.timeAnchor.decade) || '年代待考';
    if (!stages[stage].decades[decade]) stages[stage].decades[decade] = [];
    stages[stage].decades[decade].push(e);
  }
  return Object.values(stages).map((s) => ({
    stage: s.stage,
    decades: Object.entries(s.decades).map(([decade, items]) => ({ decade, events: items }))
  }));
}

module.exports = {
  EVIDENCE,
  REPEAT_THRESHOLD,
  recordEvent,
  addLead,
  listEvents,
  listLeads,
  updateEvent,
  timeline
};
