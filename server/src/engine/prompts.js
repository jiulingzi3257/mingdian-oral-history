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

/** 含糊四态对应的单轮约束；仅供模型侧提示，不改变规则层的动作判定。 */
const SUBTYPE_HINTS = {
  anchor_ambiguous: '【回声约束】本轮只把老人含糊提到的锚点复述回去请其确认，一句确认问句即可；不要开启新话题，不要追问其他细节，不要延伸到别的人、事、物。',
  detail_ambiguous: '【克制约束】细节含糊，不就该处追问；承接后转到已明确的实体或暖场切口。',
  sensitive_ambiguous: '【克制约束】情绪敏感语境中的含糊，不做澄清，先承接情绪再降级。',
  refusal_signal: '【克制约束】对方已表示不愿谈及，不再追问该话题。'
};

/**
 * 组装单轮对话消息（system + 最近历史 + 本轮指令）。
 * 协议无关：任何 OpenAI 兼容或自研适配器都调用此函数，避免各厂商各写一套守则而漂移。
 */
function buildTurnMessages(ctx) {
  const entities = ctx.entities || {};
  const dialectCfg = ctx.dialect || { label: '普通话', note: '' };
  const system = buildSystemPrompt(ctx.person, dialectCfg);

  const history = (ctx.history || []).slice(-6).map((m) => ({
    role: m.role === 'ai' ? 'assistant' : 'user',
    content: m.text
  }));

  const closeInstruction = (ctx.action === 'echo' && ctx.subType === 'anchor_ambiguous')
    ? '本轮不要开启新问题；除确认问句外，不要延伸到别的人、事、物。'
    : '请先简短承接对方的话，再只提一个问题；不要评判、不要催促。';

  const userHint = [
    `【本轮规则动作】${ctx.action}：${ctx.reason || ''}`,
    SUBTYPE_HINTS[ctx.subType] || '',
    `【长辈刚说】${entities.rawSnippet || ''}`,
    (entities.people || []).length ? `【提到的人物】${entities.people.join('、')}` : '',
    (entities.places || []).length ? `【提到的地点】${entities.places.join('、')}` : '',
    (entities.objects || []).length ? `【提到的物件】${entities.objects.join('、')}` : '',
    closeInstruction
  ].filter(Boolean).join('\n');

  return [
    { role: 'system', content: system },
    ...history,
    { role: 'user', content: userHint }
  ];
}

module.exports = { buildSystemPrompt, buildUserContext, buildTurnMessages, ROLE_RULES, SAFETY_RULE, SUBTYPE_HINTS };
