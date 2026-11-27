'use strict';
/**
 * 知识库加载：读取 data/knowledge.json。
 * 纪律：L1/L2 核验条目可注入提示词；L3 pending 条目不进入 AI 守则正文。
 */
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', 'data', 'knowledge.json');
let cache = null;

function loadAll() {
  if (!cache) cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  return cache;
}

function entries(library) {
  const all = loadAll();
  return library ? all.libraries[library].entries : Object.values(all.libraries).flatMap((l) => l.entries);
}

/** 可注入提示词的核验条目（L1/L2），按行为用途裁剪 */
function usableEntries() {
  return entries().filter((e) => e.status === 'verified' && (e.level === 'L1' || e.level === 'L2'));
}

function boundaryStatement() {
  return loadAll().boundary_statement;
}

function gaps() {
  return loadAll().gaps;
}

/** 注入模型提示词的精简知识卡：只留 claim + application，不带出处细节 */
function promptCards() {
  return usableEntries().map((e) => ({
    id: e.id,
    level: e.level,
    topic: e.topic,
    claim: e.claim,
    application: e.application
  }));
}

module.exports = { loadAll, entries, usableEntries, boundaryStatement, gaps, promptCards };
