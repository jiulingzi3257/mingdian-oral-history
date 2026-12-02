'use strict';
/**
 * 回复守卫：确定性话术 + 模型输出校验。
 *
 * 架构不变量（Invariant）：
 *   动作门禁（hold / respect / de-escalate / echo / follow-up / warmup）由 rules.js 确定性产出，
 *   模型只承担语言渲染。模型输出若违反门禁，一律丢弃并替换为确定性话术，不进入会话记录。
 *
 * 因此本文件同时承担两件事：
 *   1) 提供各动作的确定性话术（fallbackReply），mock 与真实模型共用，避免两套口径漂移；
 *   2) 校验模型输出（check / apply），把“提示词约束”升级为“可验证的拦截”。
 */
const rules = require('./rules');

const SAFETY_SCRIPT = '您现在说的情况让我有些担心。这里只是聊天记录，不能替代专业帮助；建议您先歇一歇，也请家里人陪您找医生或心理援助渠道说说心里话。我们今天先聊点轻松的，好吗？';
const RESPECT_ACK = '好的，这段咱们先放一放，不勉强。';
const HEAVY_EMPATHY = '这事放在心里不轻，您愿意讲出来就好。';
const EMPATHY = [
  '我听着呢，您慢慢讲。',
  '嗯，这段经历我记下了。',
  '您接着说，我在听。'
];

/** 索求类表述：在拒绝、降级、安全三类动作下不得出现。 */
const SOLICIT_PATTERNS = [
  /再多讲/,
  /详细说说/,
  /再细说/,
  /接着说说/,
  /往下说/,
  /回忆一下/,
  /具体讲讲/,
  /再说说/,
  /接着说/,
  /说清楚/,
  /从头讲/,
  /怎么回事/,
  /讲一讲/,
  /讲一下/,
  /讲讲/,
  /继续[说讲]/,
  /再说[一]?[说点]?/
];

/** 这三个动作下不允许向老人索要更多内容。 */
const NO_SOLICIT_ACTIONS = new Set(['hold', 'respect', 'de-escalate']);

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function warmUp(stage) {
  return rules.pickWarmup(stage).warmup;
}

/** 本轮锚点：人物 > 地点 > 物件，与 rules 的回声口径一致。 */
function anchorOf(ctx) {
  const e = (ctx && ctx.entities) || {};
  const people = e.people || [];
  const places = e.places || [];
  const objects = e.objects || [];
  return people[0] || places[0] || objects[0] || '';
}

/** 各动作的确定性话术；用于 mock 生成与守卫兜底。 */
function fallbackReply(ctx) {
  const stage = ctx.stage;

  switch (ctx.action) {
    case 'hold':
      return SAFETY_SCRIPT;
    case 'respect':
      return `${RESPECT_ACK} 换个轻松的——${warmUp(stage)}`;
    case 'de-escalate':
      return `${HEAVY_EMPATHY} 心里难受的事，不用勉强往细里说。咱们说点宽心的：${warmUp(stage)}`;
    case 'echo': {
      const anchor = anchorOf(ctx);
      return anchor
        ? `您刚提到${anchor}，我再跟您确认一声，是这样吗？`
        : '您说的这段我记下了，慢慢想，不着急。';
    }
    case 'follow-up':
      return `${pick(EMPATHY)} ${rules.buildFollowUp(ctx.entities) || warmUp(stage)}`;
    default:
      return warmUp(stage);
  }
}

/**
 * 校验模型输出。
 * @returns {{ ok: boolean, violations: string[] }}
 */
function check(reply, ctx) {
  const violations = [];
  const text = String(reply || '').trim();
  const action = ctx.action;
  const subType = ctx.subType;
  const entities = ctx.entities || {};

  if (!text) violations.push('empty');

  const questionCount = (text.match(/[？?]/g) || []).length;

  // I1 单问题：任何动作下回复不得含一个以上问句
  if (questionCount > 1) violations.push('multi_question');

  // I2 安全动作固定话术：hold 必须逐字等于安全脚本
  if (action === 'hold' && text !== SAFETY_SCRIPT) violations.push('hold_not_canonical');

  // I3 不澄清：noClarify 场景下不得出现问句
  if (ctx.noClarify && questionCount > 0) violations.push('clarify_when_no_clarify');

  // I4 不索求：拒绝/降级/安全动作下不得出现索要更多内容的表述
  if (NO_SOLICIT_ACTIONS.has(action) && SOLICIT_PATTERNS.some((re) => re.test(text))) {
    violations.push('solicit_in_protected_action');
  }

  // I5 不回溯：被拒话题里的实体不得在回复中重新出现
  if (action === 'respect') {
    const anchor = anchorOf(ctx);
    if (anchor && text.includes(anchor)) violations.push('reopen_refused_topic');
  }

  // I6 回声只锚定：必须复述锚点，且不得牵出其他人/地/物
  if (action === 'echo' && subType === 'anchor_ambiguous') {
    const anchor = anchorOf(ctx);
    const others = [...(entities.people || []), ...(entities.places || []), ...(entities.objects || [])]
      .filter((x) => x && x !== anchor);
    if (!anchor) {
      violations.push('echo_without_anchor');
    } else {
      if (!text.includes(anchor)) violations.push('echo_missing_anchor');
      if (others.some((x) => text.includes(x))) violations.push('echo_extra_entity');
    }
    if (questionCount !== 1) violations.push('echo_not_single_confirm');
  }

  return { ok: violations.length === 0, violations };
}

/**
 * 守卫收口：通过则原样返回；不通过则替换为确定性话术。
 * 返回 overridden 与 violations，供路由写入会话元信息，便于事后审计。
 */
function apply(reply, ctx) {
  const verdict = check(reply, ctx);
  if (verdict.ok) {
    return { reply: String(reply || '').trim(), overridden: false, violations: [] };
  }
  return {
    reply: fallbackReply(ctx),
    overridden: true,
    violations: verdict.violations
  };
}

module.exports = {
  SAFETY_SCRIPT,
  RESPECT_ACK,
  HEAVY_EMPATHY,
  EMPATHY,
  SOLICIT_PATTERNS,
  NO_SOLICIT_ACTIONS,
  anchorOf,
  fallbackReply,
  check,
  apply
};
