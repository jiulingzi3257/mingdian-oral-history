'use strict';
/**
 * TTS Provider 抽象（文字转语音）。
 * MVP：mock 实现；接口预留真实语音合成接入位。
 * 切换：TTS_PROVIDER=real 时读取 TTS_API_BASE / TTS_API_KEY。
 */
class MockTts {
  constructor() {
    this.name = 'mock-tts';
  }

  async synthesize(/* text */) {
    return {
      audioUrl: null,
      provider: this.name,
      note: 'mock：未接入真实语音合成；前端先展示文字气泡。'
    };
  }
}

class RealTts {
  constructor() {
    this.name = 'real-tts';
    this.available = Boolean(process.env.TTS_API_BASE && process.env.TTS_API_KEY);
  }

  async synthesize() {
    if (!this.available) throw new Error('RealTts 未配置 TTS_API_BASE / TTS_API_KEY。');
    throw new Error('RealTts 适配位待接入。');
  }
}

function getTtsProvider() {
  return process.env.TTS_PROVIDER === 'real' ? new RealTts() : new MockTts();
}

module.exports = { getTtsProvider, MockTts, RealTts };
