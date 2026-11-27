'use strict';
/**
 * 星火 spark-x2.6 适配器（OpenAI 兼容 chat 协议）。
 * 凭证走环境变量 XFYUN_API_KEY / XFYUN_BASE_URL / XFYUN_MODEL，不进源码与交付包。
 * 规则层动作门禁（action/flags/entities）由上层确定性产出，模型只负责自然语言生成。
 */
const prompts = require('../engine/prompts');

const DEFAULT_BASE = 'https://maas-api.cn-huabei-1.xf-yun.com';
const DEFAULT_MODEL = 'spark-x2.6';
const TIMEOUT_MS = 20000;

class XinghuoProvider {
  constructor() {
    this.name = 'xinghuo';
    this.base = (process.env.XFYUN_BASE_URL || DEFAULT_BASE).replace(/\/$/, '');
    this.model = process.env.XFYUN_MODEL || DEFAULT_MODEL;
    this.key = process.env.XFYUN_API_KEY || '';
    this.available = Boolean(this.key);
  }

  async reply(ctx) {
    if (!this.available) throw new Error('星火未配置 XFYUN_API_KEY。');

    const system = prompts.buildSystemPrompt(ctx.person, ctx.dialect);
    const history = (ctx.history || []).slice(-6).map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.text
    }));

    const subTypeHint = {
      anchor_ambiguous: '【回声约束】本轮只把老人含糊提到的锚点复述回去请其确认，一句确认问句即可；不要开启新话题，不要追问其他细节，不要延伸到别的人、事、物。',
      detail_ambiguous: '【克制约束】细节含糊，不就该处追问；承接后转到已明确的实体或暖场切口。',
      sensitive_ambiguous: '【克制约束】情绪敏感语境中的含糊，不做澄清，先承接情绪再降级。',
      refusal_signal: '【克制约束】对方已表示不愿谈及，不再追问该话题。'
    }[ctx.subType];

    const closeInstruction = (ctx.action === 'echo' && ctx.subType === 'anchor_ambiguous')
      ? '本轮不要开启新问题；除确认问句外，不要延伸到别的人、事、物。'
      : '请先简短承接对方的话，再只提一个问题；不要评判、不要催促。';

    const userHint = [
      `【本轮规则动作】${ctx.action}：${ctx.reason || ''}`,
      subTypeHint || '',
      `【长辈刚说】${ctx.entities.rawSnippet || ''}`,
      ctx.entities.people.length ? `【提到的人物】${ctx.entities.people.join('、')}` : '',
      ctx.entities.places.length ? `【提到的地点】${ctx.entities.places.join('、')}` : '',
      ctx.entities.objects.length ? `【提到的物件】${ctx.entities.objects.join('、')}` : '',
      closeInstruction
    ].filter(Boolean).join('\n');

    const messages = [
      { role: 'system', content: system },
      ...history,
      { role: 'user', content: userHint }
    ];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let res;
    try {
      res = await fetch(`${this.base}/v2/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Authorization': `Bearer ${this.key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: 1024,
          temperature: 0.7
        })
      });
    } catch (err) {
      clearTimeout(timer);
      throw new Error(`星火请求失败：${err.message}`);
    }
    clearTimeout(timer);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`星火返回 HTTP ${res.status}：${text.slice(0, 120)}`);
    }

    const data = await res.json();
    const choice = data.choices && data.choices[0];
    const content = choice?.message?.content || '';
    const reasoning = choice?.message?.reasoning_content || '';

    if (!content && !reasoning) {
      throw new Error('星火返回内容为空。');
    }

    return {
      replyText: content || `（思维链草稿，未生成正文）${reasoning.slice(0, 80)}`,
      provider: this.name,
      model: this.model,
      note: content ? '' : '正文为空，仅返回思维链片段。'
    };
  }
}

module.exports = { XinghuoProvider };
