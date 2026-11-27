'use strict';
/**
 * 模型 Provider 抽象：规则层产出动作门禁与实体，模型只负责自然语言生成。
 * - MockModel：本地模板生成，骨架阶段跑通流程，不调用外部服务。
 * - XinghuoProvider：星火 spark-x2.6（OpenAI 兼容 chat），凭证走环境变量。
 * 切换：MODEL_PROVIDER=xinghuo 启用；默认 mock。
 */
const rules = require('../engine/rules');
const knowledge = require('../engine/knowledge');
const { XinghuoProvider } = require('./xinghuo');

const EMPATHY = [
  '我听着呢，您慢慢讲。',
  '嗯，这段经历我记下了。',
  '您接着说，我在听。'
];

const HEAVY_EMPATHY = '这事放在心里不轻，您愿意讲出来就好。';
const RESPECT_ACK = '好的，这段咱们先放一放，不勉强。';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

class MockModel {
  constructor() {
    this.name = 'mock-model';
  }

  reply(ctx) {
    const { action, entities } = ctx;
    let replyText;

    switch (action) {
      case 'hold':
        replyText = SAFETY_SCRIPT;
        break;
      case 'respect':
        replyText = `${RESPECT_ACK} 换个轻松的——${rules.pickWarmup(ctx.stage).warmup}`;
        break;
      case 'de-escalate':
        replyText = `${HEAVY_EMPATHY} 心里难受的事，不用勉强往细里说。咱们说点宽心的：${rules.pickWarmup(ctx.stage).warmup}`;
        break;
      case 'echo': {
        const anchor = entities.people[0] || entities.places[0] || entities.objects[0];
        replyText = anchor
          ? `您刚提到${anchor}，我再跟您确认一声，是这样吗？`
          : `您说的这段我记下了，慢慢想，不着急。`;
        break;
      }
      case 'follow-up':
        replyText = `${pick(EMPATHY)} ${rules.buildFollowUp(entities) || rules.pickWarmup(ctx.stage).stageTopic}`;
        break;
      default:
        replyText = rules.pickWarmup(ctx.stage).warmup;
    }

    replyText = rules.enforceSingleQuestion(replyText);
    return {
      replyText,
      provider: this.name,
      note: 'mock 生成：真实模型接入后，同接口返回自然追问。'
    };
  }
}

const SAFETY_SCRIPT = '您现在说的情况让我有些担心。这里只是聊天记录，不能替代专业帮助；建议您先歇一歇，也请家里人陪您找医生或心理援助渠道说说心里话。我们今天先聊点轻松的，好吗？';

function getModelProvider() {
  const kind = process.env.MODEL_PROVIDER || 'mock';
  if (kind === 'xinghuo' || kind === 'real') return new XinghuoProvider();
  return new MockModel();
}

module.exports = { getModelProvider, MockModel, XinghuoProvider };
