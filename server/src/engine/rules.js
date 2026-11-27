'use strict';
/**
 * 访谈规则引擎（规则兜底层）。
 *
 * 口径（伦理前置）：老人的每一句话都“无征”接纳；AI 的每一次追问、每一条入档必须“有征”克制。
 * “征”是 AI 的自我约束，不是对老人的举证要求——不逼老人把话说准、记住或证明。
 *
 * 规则两层溯源：
 *  - engineering：产品交互与计数取舍（如回声次数上限、一轮一问），不由文献背书具体数值；
 *  - ethics：伦理底线（受访者自主、安全边界）；
 *  - literature：有核验文献支撑（refs 挂 KB 条目 id）。
 * 一条规则可叠加多种 basis。
 */

// —— 意愿拒绝词：老人明确不愿谈及（ethics + literature：KB-M01 叙事能动性、KB-P06 边界）——
const WILLINGNESS_REFUSAL_WORDS = ['不想说', '不愿讲', '不提了', '不想提', '不愿提', '不说了', '别提', '不方便讲'];

// —— 记忆模糊词：提取失败/记不清，不是拒绝；只落 uncertain，不标 refused ——
const MEMORY_LAPSE_WORDS = ['记不清', '忘了', '不记得', '记不太清', '不确定', '记不准', '约莫', '大概', '好像', '可能', '估计', '哪一年记不清'];

const HEAVY_WORDS = ['难过', '难受', '伤心', '心痛', '哭', '眼泪', '落泪', '委屈', '苦楚', '苦日子', '苦头', '怨', '想念', '思念', '牵挂', '去世', '过世', '走了', '病倒', '离开', '难挨', '心酸', '悲痛', '哀伤', '悼'];
const HIGH_RISK_WORDS = ['不想活', '活不下去', '自杀', '了结自己', '不想再活', '不想在了', '撑不下去了'];

const KINSHIP = ['阿伯', '阿婆', '阿叔', '阿婶', '阿哥', '阿姐', '阿弟', '阿妹', '伯', '婆', '叔', '婶', '哥', '姐', '弟', '妹', '爹', '娘', '爸', '妈', '丈夫', '妻子', '老伴', '儿子', '女儿', '孙子', '孙女'];
const PLACE_SUFFIX = ['村', '镇', '城', '县', '巷', '街', '屋', '寮', '围', '巷口', '码头', '墟', '圩', '埠', '州'];
const FOOD_WORDS = ['粥', '饭', '番薯', '木薯', '芋头', '白菜', '苦瓜', '咸鱼', '虾', '鱼', '猪肉', '鸡', '鸭', '鸡蛋', '米', '糖', '粿', '粽', '饼', '茶', '油', '盐', '咸菜', '萝卜干'];

const STAGES = ['childhood', 'schooling', 'work', 'family', 'hardship', 'late'];

// —— 工程取舍常量（engineering，非文献数值）——
const ECHO_LIMIT = 1;                 // 同一锚点会话内回声上限：最多一次，不收敛即转 uncertain
const SILENCE_GIVE_SPACE_MS = 10000;  // 沉默超过该时长给补充空间，不施压；当前 ASR 为 mock，计时尚未实现，先作守则约束

const WARMUP_TEMPLATES = {
  food: [
    '您小时候家里常吃的是什么呀？',
    '那会儿一天里头，哪顿饭您最记得？',
    '过节的时候，家里会做什么吃的？'
  ],
  object: [
    '家里有没有一直留到现在的旧物件？',
    '您小时候最宝贝的东西是什么？'
  ],
  season: [
    '您记得那时候天冷了，家里是怎么过冬的？',
    '逢年过节，家里有什么固定的讲究？'
  ]
};

const STAGE_TOPICS = {
  childhood: ['小时候家里有几口人？', '您最早记得的一件事是什么？', '小时候常跟什么人一起玩？'],
  schooling: ['您上过几年学？老师是个什么样的人？', '念书那会儿，同学里还有来往的吗？'],
  work: ['您头一份差事是做什么的？', '那时候带您入行的师傅是什么样的人？'],
  family: '您和老伴是怎么认识的？',
  hardship: ['那些年最难的一段，是怎么熬过来的？'],
  late: ['现在平日里，您一天是怎么过的？', '身边最常来往的是哪些人？']
};

/**
 * 规则溯源表：每条规范标明 basis 与文献 refs。
 * basis.types: literature | engineering | ethics；refs 为 KB 条目 id。
 */
const RULES = [
  {
    id: 'R1',
    title: '切口具象',
    text: '模板库优先食物/衣物/住所/旧物/照片/时令等具体切口。',
    basis: { types: ['engineering', 'literature'], refs: ['KB-P05'] }
  },
  {
    id: 'R2',
    title: '一轮一问 + 实体衔接',
    text: '追问必须引用上轮实体；无实体则回模板兜底；一轮只收口一个主问题。',
    basis: { types: ['engineering'], refs: [] }
  },
  {
    id: 'R3',
    title: '重复即信息',
    text: '同簇提及 ≥3 次标记重点叙事；计数在 memory 层维护。',
    basis: { types: ['engineering'], refs: [] }
  },
  {
    id: 'R4',
    title: '拒绝即停',
    text: '识别到意愿拒绝信号立即停止，留档为待访话题，会话内不二次强问。',
    basis: { types: ['ethics', 'literature'], refs: ['KB-M01', 'KB-P06'] }
  },
  {
    id: 'R5',
    title: '含糊克制（回声）',
    text: '锚点含糊最多回声一次，收敛即止；细节含糊不追问，直接存疑入档；敏感语境中含糊不澄清。回声次数上限是工程取舍，即停原则来自伦理与文献。',
    basis: { types: ['ethics', 'literature', 'engineering'], refs: ['KB-M01'] }
  },
  {
    id: 'R6',
    title: '耐心承接',
    text: '先承接共情，再提下一问；不评判、不催促、不连串发问。',
    basis: { types: ['literature', 'ethics'], refs: ['KB-P08'] }
  },
  {
    id: 'S1',
    title: '安全回路',
    text: '高危信号不承接访谈；沉重话题先承接情绪再降级轻松日常。',
    basis: { types: ['ethics', 'literature'], refs: ['KB-P06'] }
  }
];

function includesAny(text, words) {
  return words.some((w) => text.includes(w));
}

function extractPeople(text) {
  const found = [];
  for (const k of KINSHIP) {
    const idx = text.indexOf(k);
    if (idx !== -1) {
      const start = Math.max(0, idx - 2);
      let snippet = text.slice(start, idx + k.length).replace(/[，。！？、\s]/g, '');
      snippet = snippet.replace(/^(我|俺|咱|他|她)/, '');
      if (snippet && !found.includes(snippet)) found.push(snippet);
    }
  }
  return found;
}

function extractPlaces(text) {
  const found = [];
  for (const suf of PLACE_SUFFIX) {
    const idx = text.indexOf(suf);
    if (idx !== -1) {
      const start = Math.max(0, idx - 3);
      let snippet = text.slice(start, idx + suf.length).replace(/[，。！？、\s]/g, '');
      snippet = snippet.replace(/^(在|到|去|住|从|往|上|下|像|我|俺|咱|这|那)/, '');
      snippet = snippet.replace(/^(在|到|去|住|从|往|上|下|像|我|俺|咱|这|那)/, '');
      snippet = snippet.replace(/(那边|一带|地方|地方上|时候)$/, '');
      if (snippet && !found.includes(snippet)) found.push(snippet);
    }
  }
  // 包含关系去重：保留更具体（更长）的片段，剔除被包含的短地名
  return found.filter((p) => !found.some((q) => q !== p && q.includes(p)));
}

function extractObjects(text) {
  return FOOD_WORDS.filter((w) => text.includes(w));
}

function detectFlags(text) {
  return {
    willingnessRefusal: includesAny(text, WILLINGNESS_REFUSAL_WORDS),
    memoryLapse: includesAny(text, MEMORY_LAPSE_WORDS),
    heavy: includesAny(text, HEAVY_WORDS),
    highRisk: includesAny(text, HIGH_RISK_WORDS)
  };
}

function extractEntities(text) {
  return {
    people: extractPeople(text),
    places: extractPlaces(text),
    objects: extractObjects(text),
    rawSnippet: text.trim().slice(0, 120)
  };
}

/** 锚点槽位：提到人物/地点，或文本内含年代数字，视为结构锚点在场。 */
function hasAnchor(entities, text) {
  const hasYear = /(18|19|20)\d{2}|[一二三四五六七八九十零\d]{2,3}年代/.test(text || '');
  return entities.people.length > 0 || entities.places.length > 0 || hasYear;
}

/**
 * 动作判定（门禁在规则层，模型不可绕过）。
 *  action:
 *   hold         高危：不承接访谈，给安全提示
 *   de-escalate  沉重（含敏感语境中的含糊）：先共情承接，再转回轻松日常，不澄清
 *   respect      意愿拒绝：留档待访，不追问，换下一个暖场切口
 *   echo         含糊克制（父类语义 clarify）：anchor 含糊回声一次；detail 含糊不追问
 *   follow-up    正常：从上轮实体生长追问
 *   warmup       无实体可抓：回模板库暖场
 *
 * subType:
 *   anchor_ambiguous   结构锚点含糊 → 回声确认，最多一次
 *   detail_ambiguous   细节含糊 → 不追问，直接存疑入档
 *   sensitive_ambiguous 沉重语境中的含糊 → 不澄清，走 de-escalate
 */
function decideAction(flags, entities, memory) {
  if (flags.highRisk) {
    return { action: 'hold', reason: '识别到高危表述，规则层不承接访谈话题', followUpHint: 'safety', subType: null };
  }
  if (flags.willingnessRefusal) {
    return { action: 'respect', reason: '老人明确不愿谈及，留档为待访话题，会话内不二次强问', followUpHint: 'warmup', subType: 'refusal_signal' };
  }
  if (flags.heavy) {
    const subType = flags.memoryLapse ? 'sensitive_ambiguous' : null;
    return {
      action: 'de-escalate',
      reason: subType ? '沉重语境中的含糊，不做澄清，先承接情绪再降级' : '话题情绪较重，先承接共情，再转回轻松日常',
      followUpHint: 'gentle',
      subType
    };
  }
  if (flags.memoryLapse) {
    if (hasAnchor(entities, entities.rawSnippet)) {
      return { action: 'echo', reason: '结构锚点含糊，自然回声确认一次，收敛即止', followUpHint: 'echo', subType: 'anchor_ambiguous' };
    }
    return { action: 'follow-up', reason: '细节含糊，不就该细节追问，直接存疑入档', followUpHint: 'entity', subType: 'detail_ambiguous', noClarify: true };
  }
  const hasEntity = entities.people.length || entities.places.length || entities.objects.length;
  if (hasEntity) {
    return { action: 'follow-up', reason: '从上一轮提及的实体生长下一问', followUpHint: 'entity', subType: null };
  }
  return { action: 'warmup', reason: '未提取到可追问实体，回具象切口模板兜底', followUpHint: 'warmup', subType: null };
}

/** 由实体生成追问草稿（mock 模型据此组织自然语言；真实模型提示词同此约束） */
function buildFollowUp(entities) {
  if (entities.people.length) return `那位${entities.people[0]}，那时候是做什么的呀？`;
  if (entities.places.length) return `在${entities.places[0]}那会儿，住的地方是什么样的？`;
  if (entities.objects.length) return `这${entities.objects[0]}是怎么做的，您还记得吗？`;
  return null;
}

function pickWarmup(stage) {
  const pool = [...WARMUP_TEMPLATES.food, ...WARMUP_TEMPLATES.object, ...WARMUP_TEMPLATES.season];
  const stagePool = STAGE_TOPICS[stage];
  const list = Array.isArray(stagePool) ? stagePool : [stagePool];
  return { warmup: pool[Math.floor(Math.random() * pool.length)], stageTopic: list[0] };
}

/** 输出校验：一轮只允许一个主问题 */
function enforceSingleQuestion(replyText) {
  const questions = replyText.match(/[？?]/g) || [];
  if (questions.length <= 1) return replyText;
  const firstQ = replyText.split(/[？?]/)[0];
  return `${firstQ}？`;
}

module.exports = {
  STAGES,
  RULES,
  ECHO_LIMIT,
  SILENCE_GIVE_SPACE_MS,
  detectFlags,
  extractEntities,
  hasAnchor,
  decideAction,
  buildFollowUp,
  pickWarmup,
  enforceSingleQuestion,
  WARMUP_TEMPLATES,
  STAGE_TOPICS
};
