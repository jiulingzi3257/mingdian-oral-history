'use strict';
const express = require('express');
const db = require('../db');
const { buildBiography, toMarkdown } = require('../export/biography-builder');
const { renderDocx } = require('../export/archive-docx');
const { renderCsv } = require('../export/archive-table');

const router = express.Router();

function loadPerson(req, res) {
  const { personId } = req.query;
  if (!personId) {
    res.status(400).json({ error: 'personId 必填' });
    return null;
  }
  const person = db.get('persons', personId);
  if (!person) {
    res.status(404).json({ error: '受访人不存在' });
    return null;
  }
  return person;
}

/** 传记 Markdown 预览 */
router.get('/preview', (req, res) => {
  const person = loadPerson(req, res);
  if (!person) return;
  const bio = buildBiography(person);
  res.json({ bio, markdown: toMarkdown(bio) });
});

/** Word 传记下载 */
router.get('/biography.docx', async (req, res) => {
  const person = loadPerson(req, res);
  if (!person) return;
  const buffer = await renderDocx(person);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.setHeader('Content-Disposition', `attachment; filename="mingdian-biography-${person.id}.docx"`);
  res.send(buffer);
});

/** 结构化档案表 CSV 下载 */
router.get('/archive.csv', (req, res) => {
  const person = loadPerson(req, res);
  if (!person) return;
  const csv = renderCsv(person);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="mingdian-archive-${person.id}.csv"`);
  res.send(csv);
});

module.exports = router;
