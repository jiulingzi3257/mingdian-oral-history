'use strict';
/**
 * ASR Provider 抽象（语音转写）。
 * MVP：mock 实现，不做方言识别；接口预留真实方言 ASR 接入位。
 * 切换：ASR_PROVIDER=real 时读取 ASR_API_BASE / ASR_API_KEY。
 */
class MockAsr {
  constructor() {
    this.name = 'mock-asr';
  }

  async transcribe(/* audio */) {
    return {
      text: '',
      confidence: null,
      provider: this.name,
      note: 'mock：未接入真实语音识别；当前文本可由前端录入或后续接入方言 ASR。'
    };
  }
}

class RealAsr {
  constructor() {
    this.name = 'real-asr';
    this.available = Boolean(process.env.ASR_API_BASE && process.env.ASR_API_KEY);
  }

  async transcribe() {
    if (!this.available) throw new Error('RealAsr 未配置 ASR_API_BASE / ASR_API_KEY。');
    throw new Error('RealAsr 适配位待接入。');
  }
}

function getAsrProvider() {
  return process.env.ASR_PROVIDER === 'real' ? new RealAsr() : new MockAsr();
}

module.exports = { getAsrProvider, MockAsr, RealAsr };
