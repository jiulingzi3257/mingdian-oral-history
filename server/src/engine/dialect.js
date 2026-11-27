'use strict';
/**
 * 方言口吻包（MVP：仅 AI 回应的称呼与语气词层面；方言语音转写接口预留于 providers/asr.js）。
 * 口吻克制：只点缀称呼与语气词，不整句模仿方言，避免失真。
 */
const DIALECTS = {
  mandarin: {
    label: '普通话',
    forms: ['您'],
    fillers: [],
    note: '默认普通话口吻。'
  },
  cantonese: {
    label: '广府话',
    forms: ['阿伯', '阿婆', '阿叔', '阿婶'],
    fillers: ['啦', '嘅', '咯'],
    note: '称呼与语气词带广府习惯，叙述仍用书面普通话。'
  },
  teochew: {
    label: '潮汕话',
    forms: ['阿伯', '阿婆', '阿兄', '阿姊'],
    fillers: ['哩', '呢'],
    note: '口吻库待补，当前仅基础称呼位。'
  },
  hakka: {
    label: '客家话',
    forms: ['阿伯', '阿婆', '阿叔', '阿婶'],
    fillers: ['嘅', '啵'],
    note: '口吻库待补，当前仅基础称呼位。'
  },
  leizhou: {
    label: '雷州话',
    forms: ['阿伯', '阿婆'],
    fillers: [],
    note: '口吻库待补，当前仅基础称呼位。'
  }
};

function getDialect(code) {
  return DIALECTS[code] || DIALECTS.mandarin;
}

function listDialects() {
  return Object.entries(DIALECTS).map(([code, d]) => ({ code, label: d.label, note: d.note }));
}

/** 按受访人选定的片区取主口吻（多选时取第一个） */
function primaryDialect(person) {
  const code = (person && person.dialects && person.dialects[0]) || 'mandarin';
  return getDialect(code);
}

module.exports = { DIALECTS, getDialect, listDialects, primaryDialect };
