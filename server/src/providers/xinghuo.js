'use strict';
/**
 * 讯飞星火 spark-x2.6 适配器（特例实现）。
 *
 * 与通用实现的差异只有两点，因此继承 OpenAICompatProvider 而不是另写一套：
 *   1) 对话路径为 /v2/chat/completions（不是标准 /v1/chat/completions）；
 *   2) 环境变量沿用 XFYUN_* 命名，便于既有部署不改 .env 即可运行。
 *
 * 消息组装仍走 prompts.buildTurnMessages，与 openai 一档保持同一份守则，避免口径漂移。
 * 凭证只经环境变量注入，不进源码与交付包。
 */
const { OpenAICompatProvider, DEFAULTS } = require('./openai-compat');

const XINGHUO_DEFAULTS = {
  baseUrl: 'https://maas-api.cn-huabei-1.xf-yun.com',
  chatPath: '/v2/chat/completions',
  model: 'spark-x2.6',
  authHeader: 'Authorization',
  authPrefix: 'Bearer '
};

class XinghuoProvider extends OpenAICompatProvider {
  constructor() {
    super({
      name: 'xinghuo',
      baseUrl: process.env.XFYUN_BASE_URL || XINGHUO_DEFAULTS.baseUrl,
      chatPath: XINGHUO_DEFAULTS.chatPath,
      model: process.env.XFYUN_MODEL || XINGHUO_DEFAULTS.model,
      apiKey: process.env.XFYUN_API_KEY || '',
      authHeader: XINGHUO_DEFAULTS.authHeader,
      authPrefix: XINGHUO_DEFAULTS.authPrefix,
      temperature: 0.7,
      maxTokens: 1024,
      timeoutMs: 20000
    });
    // 星火必须带 Key，不存在“本机免鉴权”形态。
    this.available = Boolean(this.key);
  }
}

module.exports = { XinghuoProvider, XINGHUO_DEFAULTS, DEFAULTS };
