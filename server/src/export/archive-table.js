'use strict';
const memory = require('../engine/memory');
const { EVIDENCE_LABEL, STAGE_LABEL } = require('./biography-builder');

function csvCell(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function renderCsv(person) {
  const events = memory.listEvents(person.id);
  const header = [
    '事件ID', '阶段', '年代段', '年份', '地点', '涉及人物', '物件/食物',
    '事件描述', '原话摘录', '证据等级', '证据说明', '提及次数', '状态', '备注', '复核人', '复核时间', '首次记录时间'
  ];
  const rows = events.map((e) => [
    e.id,
    STAGE_LABEL[e.stage] || e.stage || '',
    (e.timeAnchor && e.timeAnchor.decade) || '年代待考',
    (e.timeAnchor && e.timeAnchor.year) || '',
    e.place || '',
    (e.people || []).join('、'),
    (e.objects || []).join('、'),
    e.description,
    e.rawQuote || '',
    e.evidence,
    EVIDENCE_LABEL[e.evidence] || e.evidence,
    e.mentionCount,
    e.status,
    e.note || '',
    e.reviewedBy || '',
    e.reviewedAt || '',
    e.createdAt
  ]);

  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  // BOM 保证 Excel 打开中文不乱码
  return '﻿' + csv;
}

module.exports = { renderCsv };
