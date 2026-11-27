'use strict';
const express = require('express');
const memory = require('../engine/memory');
const knowledge = require('../engine/knowledge');
const dialect = require('../engine/dialect');
const db = require('../db');

const router = express.Router();

/** 知识库条目（带分级与出处） */
router.get('/knowledge', (req, res) => {
  const all = knowledge.loadAll();
  res.json({
    levelDefinitions: all.level_definitions,
    boundary: all.boundary_statement,
    gaps: all.gaps,
    entries: knowledge.entries()
  });
});

/** 方言片区清单 */
router.get('/dialects', (req, res) => res.json(dialect.listDialects()));

/** 事件卡列表（可按证据等级/状态/阶段筛选） */
router.get('/events', (req, res) => {
  const { personId, evidence, status, stage } = req.query;
  if (!personId) return res.status(400).json({ error: 'personId 必填' });
  res.json(memory.listEvents(personId, { evidence, status, stage }));
});

/** 三层时序聚合：阶段 -> 年代段 -> 事件卡 */
router.get('/timeline', (req, res) => {
  const { personId } = req.query;
  if (!personId) return res.status(400).json({ error: 'personId 必填' });
  res.json(memory.timeline(personId));
});

/** 线索队列 */
router.get('/leads', (req, res) => {
  const { personId, type } = req.query;
  if (!personId) return res.status(400).json({ error: 'personId 必填' });
  res.json(memory.listLeads(personId, type));
});

/** 事件卡人工复核：改时间锚点、证据等级、阶段、备注与复核留痕 */
router.patch('/events/:id', (req, res) => {
  const event = db.get('events', req.params.id);
  if (!event) return res.status(404).json({ error: '事件卡不存在' });
  const allowed = ['timeAnchor', 'evidence', 'status', 'stage', 'place', 'people', 'objects', 'description', 'note', 'clarifyState', 'reviewNote'];
  const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));

  // 人工复核转 verified：留痕复核时间与经办人；规则层不自动转正。
  if (patch.evidence === 'verified') {
    patch.clarifyState = 'verified';
    patch.status = 'active';
    patch.reviewedAt = new Date().toISOString();
    patch.reviewedBy = (req.body && req.body.reviewedBy) || '人工复核';
  }
  res.json(memory.updateEvent(event.id, patch));
});

module.exports = router;
