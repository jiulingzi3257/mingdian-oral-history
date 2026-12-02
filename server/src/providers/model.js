'use strict';
/**
 * 模型 Provider 抽象：规则层产出动作门禁与实体，模型只负责自然语言生成。
 *
 * 内置实现：
 *   - MockModel          本地模板生成，零外网，默认档；
 *   - OpenAICompatProvider 通用 OpenAI chat 协议实现（Base URL / Key / Model 全走环境变量）；
 *   - XinghuoProvider    讯飞星火特例（专有路径与鉴权，继承通用实现后覆写默认值）。
 *
 * 切换：MODEL_PROVIDER=mock | openai | xinghuo（默认 mock）。
 * 任何 OpenAI 兼容端点（DeepSeek、Qwen、智谱、本地 Ollama / vLLM / LM Studio）都走 openai 一档。
 */
const { XinghuoProvider } = require('./xinghuo');
const { OpenAICompatProvider } = require('./openai-compat');
const guard = require('../engine/reply-guard');
const rules = require('../engine/rules');

class MockModel {
  constructor() {
    this.name = 'mock';
  }

  async reply(ctx) {
    return {
      replyText: rules.enforceSingleQuestion(guard.fallbackReply(ctx)),
      provider: this.name,
      model: 'local-template',
      note: 'mock 生成：本地模板，不调用外部服务。'
    };
  }
}

function getModelProvider() {
  const kind = String(process.env.MODEL_PROVIDER || 'mock').toLowerCase();
  if (kind === 'xinghuo' || kind === 'real') return new XinghuoProvider();
  if (kind === 'openai' || kind === 'openai-compatible' || kind === 'compatible') {
    return new OpenAICompatProvider();
  }
  return new MockModel();
}

module.exports = { getModelProvider, MockModel, XinghuoProvider, OpenAICompatProvider };
