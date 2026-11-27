'use strict';
/**
 * 传记组装：从事件卡生成结构化传记文稿（Markdown 预览 / docx 共用同一数据源）。
 * 证据标记随文保留：哪些是自述、哪些反复提及、哪些存疑、哪些被拒绝，不抹平。
 */
const memory = require('../engine/memory');
const knowledge = require('../engine/knowledge');

const STAGE_LABEL = {
  childhood: '童年',
  schooling: '求学',
  work: '立业',
  family: '成家',
  hardship: '变故',
  late: '晚年',
  unsorted: '待归类'
};

const EVIDENCE_LABEL = {
  single: '单次自述',
  repeated: '重点叙事（反复提及）',
  verified: '已核实',
  uncertain: '存疑待核',
  refused: '拒绝谈及'
};

function displayName(person) {
  if (person.signature === 'alias' && person.aliasName) return person.aliasName;
  return person.displayName;
}

function buildBiography(person) {
  const events = memory.listEvents(person.id);
  const stages = memory.timeline(person.id);

  const chapters = stages.map((s) => ({
    stage: s.stage,
    title: STAGE_LABEL[s.stage] || s.stage,
    decades: s.decades.map((d) => ({
      decade: d.decade,
      events: d.events.map((e) => ({
        id: e.id,
        description: e.description,
        rawQuote: e.rawQuote,
        evidence: e.evidence,
        evidenceLabel: EVIDENCE_LABEL[e.evidence] || e.evidence,
        mentionCount: e.mentionCount,
        place: e.place,
        people: e.people
      }))
    }))
  }));

  const refused = events.filter((e) => e.evidence === 'refused');
  const uncertain = events.filter((e) => e.evidence === 'uncertain');
  const refs = knowledge.usableEntries().map((e) => ({
    id: e.id,
    level: e.level,
    authors: e.source.authors,
    year: e.source.year,
    venue: e.source.venue,
    doi: e.source.doi,
    url: e.source.url
  }));

  return {
    meta: {
      title: `${displayName(person)}人生小传`,
      person: {
        displayName: displayName(person),
        birthDecade: person.birthDecade,
        birthYear: person.birthYear,
        dialects: person.dialects,
        signature: person.signature
      },
      generatedAt: new Date().toISOString(),
      eventCount: events.length,
      repeatedCount: events.filter((e) => e.evidence === 'repeated').length
    },
    chapters,
    refused,
    uncertain,
    references: refs
  };
}

function toMarkdown(bio) {
  const lines = [];
  lines.push(`# ${bio.meta.title}`);
  lines.push('');
  const p = bio.meta.person;
  lines.push(`- 称呼：${p.displayName}`);
  if (p.birthYear) lines.push(`- 生年：${p.birthYear}`);
  else if (p.birthDecade) lines.push(`- 年代：${p.birthDecade} 年代`);
  lines.push(`- 事件条目：${bio.meta.eventCount}（重点叙事 ${bio.meta.repeatedCount} 条）`);
  lines.push(`- 生成时间：${bio.meta.generatedAt}`);
  lines.push('');

  for (const ch of bio.chapters) {
    lines.push(`## ${ch.title}`);
    lines.push('');
    for (const d of ch.decades) {
      lines.push(`### ${d.decade}`);
      lines.push('');
      for (const e of d.events) {
        lines.push(`- ${e.description}  _［${e.evidenceLabel}·提及 ${e.mentionCount} 次］_`);
        if (e.rawQuote && e.rawQuote !== e.description) lines.push(`  - 原话摘录：${e.rawQuote}`);
      }
      lines.push('');
    }
  }

  if (bio.uncertain.length) {
    lines.push('## 存疑待核');
    lines.push('');
    for (const e of bio.uncertain) lines.push(`- ${e.description}`);
    lines.push('');
  }
  if (bio.refused.length) {
    lines.push('## 老人拒绝谈及（留档，未强行追问）');
    lines.push('');
    for (const e of bio.refused) lines.push(`- ${e.description}`);
    lines.push('');
  }

  lines.push('## 参考依据（知识库核验条目）');
  lines.push('');
  for (const r of bio.references) {
    lines.push(`- [${r.level}] ${r.authors} (${r.year}). ${r.venue}. DOI: ${r.doi || '无'}. ${r.url || ''}`);
  }
  lines.push('');
  lines.push('> 说明：本传记为口述素材整理，事实分级以访谈记录为准；存疑与拒绝条目不写成定论。');
  return lines.join('\n');
}

module.exports = { buildBiography, toMarkdown, STAGE_LABEL, EVIDENCE_LABEL, displayName };
