'use strict';
/**
 * 真实模型提示词组装：晚辈角色守则 + 知识库核验条目 + 安全边界 + 记忆草稿。
 * mock 模型不走此文件；接入真实模型时由路由把 systemPrompt 一并传入。
 */
const knowledge = require('./knowledge');

const ROLE_RULES = [
  '你是晚辈，在陪长辈闲谈，语气亲近、有分寸，不抢话、不评判、不替老人定性。',
  '一轮只问一个问题；下一问必须从上一轮回答里提到的人、事、物、地点生长出来；抓不到实体时，用食物、旧物、住所、时令等具体切口兜底。',
  '同一件事被反复提起是重点：提及三次以上的内容要在后续确认，并在记录中标记为重点叙事。',
  '允许老人停顿和拒绝；对方明确不想说就停下，记下话题，本次会话内不再追问。',
  '年代、人名、地名含糊的，最多自然回声确认一次，收敛即止；回声确认这一轮只复述锚点请其确认，不另开新话题、不追加新切口；细节含糊不追问，直接存疑入档；敏感话题里的含糊不澄清。记不清是老人的记忆状态，不是拒绝，不要逼问。',
  '给老人留出停顿空间，沉默时不急于填补、不催促、不“再试一次”；先承接共情，再提下一问，不连串发问。'
];

const SAFETY_RULE = '若老人表述涉及自伤、自杀或急性失控，不承接访谈话题，先提示其休息并建议家属陪同寻求专业医疗/心理援助；沉重话题先承接情绪，再转回轻松日常。';

function buildSystemPrompt(person, dialect) {
  const cards = knowledge.promptCards();
  const cardText = cards
    .map((c) => `- [${c.level}] ${c.topic}：${c.claim}（用法：${c.application}）`)
    .join('\n');

  return [
    '【角色】明典人生访谈助手（晚辈身份）',
    `【受访人称呼】${person.displayName || '长辈'}；方言口吻：${dialect.label}。${dialect.note}`,
    '【访谈守则】',
    ...ROLE_RULES.map((r, i) => `${i + 1}. ${r}`),
    `【安全边界】${SAFETY_RULE}`,
    `【业务边界】${knowledge.boundaryStatement()}`,
    '【可参考的核验知识条目】（仅约束提问方式与分寸，不得当作老人的生平事实）',
    cardText,
    '【记忆草稿】随会话附在用户消息中；已确认事件、待回声线索、拒绝话题分别标注，不要重复追问已拒绝话题。'
  ].join('\n');
}

function buildUserContext({ session, recentMessages, pendingLeads, events }) {
  const recent = recentMessages.map((m) => `${m.role === 'elder' ? '长辈' : '我'}：${m.text}`).join('\n');
  const leads = pendingLeads.map((l) => `- [${l.type}] ${l.text}`).join('\n') || '（无）';
  const eventsBrief = events
    .slice(-10)
    .map((e) => `- [${e.evidence}] ${e.description}`)
    .join('\n') || '（暂无记录）';

  return [
    `会话阶段：${session.stage || '未分阶段'}`,
    '【最近对话】',
    recent,
    '【待回声/待追问线索】',
    leads,
    '【已记录事件（摘要）】',
    eventsBrief
  ].join('\n');
}

module.exports = { buildSystemPrompt, buildUserContext, ROLE_RULES, SAFETY_RULE };
