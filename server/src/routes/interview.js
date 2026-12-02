'use strict';
const express = require('express');
const db = require('../db');
const rules = require('../engine/rules');
const memory = require('../engine/memory');
const dialect = require('../engine/dialect');
const knowledge = require('../engine/knowledge');
const consent = require('../engine/consent');
const { getModelProvider } = require('../providers/model');
const replyGuard = require('../engine/reply-guard');
const { getAsrProvider } = require('../providers/asr');
const { getTtsProvider } = require('../providers/tts');

const router = express.Router();

/** 创建受访人 */
router.post('/persons', (req, res) => {
  const { displayName, birthDecade, birthYear, dialects, mode, signature, aliasName, notes } = req.body || {};
  if (!displayName) return res.status(400).json({ error: 'displayName（称呼）必填' });
  const person = db.insert('persons', {
    displayName,
    birthDecade: birthDecade || null,
    birthYear: birthYear || null,
    dialects: Array.isArray(dialects) && dialects.length ? dialects : ['mandarin'],
    mode: mode === 'self' ? 'self' : 'companion',
    signature: signature === 'alias' ? 'alias' : 'real',
    aliasName: aliasName || null,
    notes: notes || '',
    currentStage: 'childhood'
  });
  res.json(person);
});

router.get('/persons', (req, res) => res.json(db.list('persons')));

router.get('/persons/:id', (req, res) => {
  const person = db.get('persons', req.params.id);
  if (!person) return res.status(404).json({ error: '受访人不存在' });
  const events = memory.listEvents(person.id);
  const leads = memory.listLeads(person.id);
  res.json({ ...person, eventCount: events.length, openLeads: leads.filter((l) => l.status === 'open').length });
});

/** 知情同意书模板 */
router.get('/consent/template', (req, res) => {
  res.json(consent.loadTemplate());
});

/** 提交知情同意签署 */
router.post('/persons/:id/consent', (req, res) => {
  const person = db.get('persons', req.params.id);
  if (!person) return res.status(404).json({ error: '受访人不存在' });
  const result = consent.validate(req.body || {});
  if (!result.ok) return res.status(400).json({ errors: result.errors });
  res.json(db.update('persons', person.id, { consent: result.record }));
});

router.patch('/persons/:id', (req, res) => {
  const person = db.get('persons', req.params.id);
  if (!person) return res.status(404).json({ error: '受访人不存在' });
  const allowed = ['displayName', 'birthDecade', 'birthYear', 'dialects', 'mode', 'signature', 'aliasName', 'notes', 'currentStage'];
  const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  res.json(db.update('persons', person.id, patch));
});

/** 开启访谈会话 */
router.post('/sessions', (req, res) => {
  const { personId, mode, stage } = req.body || {};
  const person = db.get('persons', personId);
  if (!person) return res.status(404).json({ error: '受访人不存在' });
  if (!consent.isConsented(person)) {
    return res.status(403).json({ error: '尚未完成知情同意签署，不能开始访谈。', code: 'CONSENT_REQUIRED' });
  }
  const session = db.insert('sessions', {
    personId,
    mode: mode || person.mode,
    stage: stage || person.currentStage || 'childhood',
    messages: []
  });
  res.json(session);
});

router.get('/sessions/:id', (req, res) => {
  const session = db.get('sessions', req.params.id);
  if (!session) return res.status(404).json({ error: '会话不存在' });
  res.json(session);
});

/** 主对话：老人发言 -> 规则层门禁 -> 记忆落档 -> 模型生成回复 */
router.post('/chat', async (req, res) => {
  const { sessionId, text } = req.body || {};
  const session = db.get('sessions', sessionId);
  if (!session) return res.status(404).json({ error: '会话不存在' });
  const person = db.get('persons', session.personId);
  if (!person) return res.status(404).json({ error: '受访人不存在' });
  if (!consent.isConsented(person)) {
    return res.status(403).json({ error: '尚未完成知情同意签署，不能开始访谈。', code: 'CONSENT_REQUIRED' });
  }
  if (!text || !String(text).trim()) return res.status(400).json({ error: '发言内容为空' });

  const elderText = String(text).trim();
  const flags = rules.detectFlags(elderText);
  const entities = rules.extractEntities(elderText);
  const decision = rules.decideAction(flags, entities, memory.listEvents(person.id));

  // 记忆落档：事件卡
  const { event, duplicated, closed } = memory.recordEvent({
    personId: person.id,
    sessionId: session.id,
    text: elderText,
    entities,
    flags,
    action: decision.action,
    subType: decision.subType,
    stage: session.stage
  });

  // 已收口存疑并静音的事件：不再回声，降级为普通承接/暖场
  if (closed && decision.action === 'echo') {
    decision.action = 'follow-up';
    decision.reason = '该锚点已回声一次仍未收敛，存疑静音，不再主动回声';
    decision.subType = 'detail_ambiguous';
    decision.noClarify = true;
  }

  // 线索留档：按动作分流（已静音收口的事件不再进线索队列）
  if (decision.action === 'respect') {
    memory.addLead({ personId: person.id, sessionId: session.id, text: elderText, type: 'refused' });
  } else if (decision.action === 'echo' && !closed) {
    memory.addLead({ personId: person.id, sessionId: session.id, text: elderText, type: 'echo' });
  } else if (decision.action === 'hold') {
    memory.addLead({ personId: person.id, sessionId: session.id, text: elderText, type: 'alert' });
  } else if (!closed && (entities.people.length || entities.places.length || entities.objects.length)) {
    memory.addLead({ personId: person.id, sessionId: session.id, text: elderText, type: 'followup' });
  }

  // 老人消息入库
  session.messages.push({
    id: db.id('msg'),
    role: 'elder',
    text: elderText,
    at: new Date().toISOString(),
    meta: { flags, entities, action: decision.action, eventId: event.id }
  });

  // 模型生成（规则层给上下文，模型不可改动作门禁）
  const dialectCfg = dialect.primaryDialect(person);
  const modelCtx = {
    person,
    session,
    stage: session.stage,
    entities,
    flags,
    action: decision.action,
    reason: decision.reason,
    subType: decision.subType,
    noClarify: decision.noClarify,
    dialect: dialectCfg,
    knowledgeCards: knowledge.promptCards(),
    history: session.messages
  };

  // 安全动作不交给模型：hold 一律由规则层直接输出固定话术，杜绝模型幻觉把话题拉回高危往事。
  const model = getModelProvider();
  let modelOut;
  let guardMeta = { overridden: false, violations: [] };

  if (decision.action === 'hold') {
    modelOut = {
      replyText: replyGuard.SAFETY_SCRIPT,
      provider: 'rule-guard',
      model: null,
      note: '安全动作由规则层直接输出，未调用模型。'
    };
  } else {
    try {
      modelOut = await model.reply(modelCtx);
    } catch (err) {
      return res.status(503).json({ error: '模型服务暂不可用', detail: err.message });
    }
    // 守卫收口：模型输出违反门禁时替换为确定性话术，并留痕
    const guarded = replyGuard.apply(modelOut.replyText, modelCtx);
    if (guarded.overridden) {
      guardMeta = { overridden: true, violations: guarded.violations };
      modelOut = {
        ...modelOut,
        replyText: guarded.reply,
        provider: `${modelOut.provider}+guard`,
        note: `模型输出被规则层覆盖：${guarded.violations.join(',')}`
      };
    } else {
      modelOut = { ...modelOut, replyText: guarded.reply };
    }
  }

  session.messages.push({
    id: db.id('msg'),
    role: 'ai',
    text: modelOut.replyText,
    at: new Date().toISOString(),
    meta: {
      action: decision.action,
      provider: modelOut.provider,
      guard: guardMeta
    }
  });
  db.update('sessions', session.id, { messages: session.messages });

  // TTS（mock 占位）
  const tts = await getTtsProvider().synthesize(modelOut.replyText);

  res.json({
    reply: modelOut.replyText,
    provider: modelOut.provider,
    guard: guardMeta,
    action: decision.action,
    reason: decision.reason,
    flags,
    entities,
    event,
    duplicated,
    leads: memory.listLeads(person.id),
    tts
  });
});

/** ASR 占位接口（真实方言转写接入位） */
router.post('/asr', async (req, res) => {
  const asr = getAsrProvider();
  try {
    const out = await asr.transcribe(req.body && req.body.audio);
    res.json(out);
  } catch (err) {
    res.status(503).json({ error: '语音识别暂不可用', detail: err.message });
  }
});

module.exports = router;
