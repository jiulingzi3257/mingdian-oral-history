'use strict';
/**
 * 通用 OpenAI Chat Completions 兼容适配器（默认实现）。
 *
 * 适用端点：OpenAI、DeepSeek、通义千问、智谱、Moonshot、本地 Ollama
 * （http://localhost:11434/v1/chat/completions）、vLLM、LM Studio、任何自建网关。
 * 讯飞星火走专有路径与鉴权，见 xinghuo.js（继承本实现后覆写默认值）。
 *
 * 消息组装统一由 prompts.buildTurnMessages 完成，各厂商适配器不各自复写守则，避免口径漂移。
 *
 * 环境变量：
 *   LLM_BASE_URL       端点根地址（不含路径），如 https://api.deepseek.com
 *   LLM_CHAT_PATH      对话路径，默认 /v1/chat/completions
 *   LLM_MODEL          模型标识，如 deepseek-chat / qwen2.5:7b
 *   LLM_API_KEY        API Key；留空表示端点无需鉴权（如本机 Ollama）
 *   LLM_AUTH_HEADER    鉴权头名，默认 Authorization
 *   LLM_AUTH_PREFIX    鉴权前缀，默认 "Bearer "；置空表示直接放 Key（部分网关用 x-api-key）
 *   LLM_EXTRA_HEADERS  额外请求头，JSON 字符串，如 {"HTTP-Referer":"https://example.org"}
 *   LLM_TEMPERATURE    默认 0.7
 *   LLM_MAX_TOKENS     默认 1024
 *   LLM_TIMEOUT_MS     默认 20000
 */
const prompts = require('../engine/prompts');

const DEFAULTS = {
  baseUrl: 'https://api.openai.com',
  chatPath: '/v1/chat/completions',
  model: 'gpt-4o-mini',
  authHeader: 'Authorization',
  authPrefix: 'Bearer ',
  temperature: 0.7,
  maxTokens: 1024,
  timeoutMs: 20000
};

function envStr(name, fallback) {
  const v = process.env[name];
  return v === undefined || v === '' ? fallback : v;
}

function envNum(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function parseHeaders(raw) {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : {};
  } catch (err) {
    throw new Error(`LLM_EXTRA_HEADERS 不是合法 JSON：${err.message}`);
  }
}

class OpenAICompatProvider {
  constructor(cfg = {}) {
    this.name = cfg.name || 'openai';
    this.base = String(cfg.baseUrl || envStr('LLM_BASE_URL', DEFAULTS.baseUrl)).replace(/\/+$/, '');
    this.chatPath = cfg.chatPath || envStr('LLM_CHAT_PATH', DEFAULTS.chatPath);
    this.model = cfg.model || envStr('LLM_MODEL', DEFAULTS.model);
    this.key = cfg.apiKey !== undefined ? cfg.apiKey : envStr('LLM_API_KEY', '');
    this.authHeader = cfg.authHeader || envStr('LLM_AUTH_HEADER', DEFAULTS.authHeader);
    this.authPrefix = cfg.authPrefix !== undefined ? cfg.authPrefix : envStr('LLM_AUTH_PREFIX', DEFAULTS.authPrefix);
    this.extraHeaders = cfg.extraHeaders || parseHeaders(process.env.LLM_EXTRA_HEADERS);
    this.temperature = cfg.temperature !== undefined ? cfg.temperature : envNum('LLM_TEMPERATURE', DEFAULTS.temperature);
    this.maxTokens = cfg.maxTokens !== undefined ? cfg.maxTokens : envNum('LLM_MAX_TOKENS', DEFAULTS.maxTokens);
    this.timeoutMs = cfg.timeoutMs !== undefined ? cfg.timeoutMs : envNum('LLM_TIMEOUT_MS', DEFAULTS.timeoutMs);
    // 无 Key 也允许：本机 Ollama 等端点不需要鉴权；是否需要由端点在运行时报错说明。
    this.available = Boolean(this.key) || /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(this.base);
    this.endpoint = `${this.base}${this.chatPath}`;
  }

  headers() {
    const h = {
      'Content-Type': 'application/json',
      ...this.extraHeaders
    };
    if (this.key) h[this.authHeader] = `${this.authPrefix}${this.key}`;
    return h;
  }

  /** 供 /api/health 与契约文档使用的自述信息，绝不包含密钥。 */
  describe() {
    return {
      provider: this.name,
      endpoint: this.endpoint,
      model: this.model,
      authenticated: Boolean(this.key),
      authHeader: this.authHeader
    };
  }

  async reply(ctx) {
    const messages = prompts.buildTurnMessages(ctx);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let res;
    try {
      res = await fetch(this.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: this.headers(),
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: this.maxTokens,
          temperature: this.temperature
        })
      });
    } catch (err) {
      clearTimeout(timer);
      const hint = err.name === 'AbortError' ? `超时 ${this.timeoutMs}ms` : err.message;
      throw new Error(`${this.name} 请求失败（${this.endpoint}）：${hint}`);
    }
    clearTimeout(timer);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`${this.name} 返回 HTTP ${res.status}（${this.endpoint}）：${text.slice(0, 160)}`);
    }

    const data = await res.json().catch(() => null);
    if (!data) throw new Error(`${this.name} 返回不是合法 JSON（${this.endpoint}）`);

    const choice = (data.choices && data.choices[0]) || {};
    const content = (choice.message && choice.message.content) || '';
    const reasoning = (choice.message && choice.message.reasoning_content) || '';

    if (!content && !reasoning) throw new Error(`${this.name} 返回内容为空（${this.endpoint}）`);

    return {
      replyText: content || `（仅返回思维链片段）${String(reasoning).slice(0, 80)}`,
      provider: this.name,
      model: this.model,
      note: content ? '' : '正文为空，仅有思维链片段。'
    };
  }
}

module.exports = { OpenAICompatProvider, DEFAULTS };
