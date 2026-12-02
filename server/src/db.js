'use strict';
/**
 * 数据层：当前为 JSON 文件持久化（MVP 单用户、数据量小）。
 * 集合与 CRUD 接口已抽象，后续可替换为 SQLite / Postgres 而不动业务路由。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.MD_DATA_DIR
  ? path.resolve(process.env.MD_DATA_DIR)
  : path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY = {
  persons: [],
  sessions: [],
  events: [],
  leads: []
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY, null, 2), 'utf8');
    return structuredClone(EMPTY);
  }
  try {
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return Object.assign(structuredClone(EMPTY), raw);
  } catch (err) {
    throw new Error(`数据库文件损坏：${err.message}`);
  }
}

let cache = null;
function db() {
  if (!cache) cache = load();
  return cache;
}

function save() {
  ensureDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function id(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function list(collection, filter) {
  const rows = db()[collection] || [];
  if (!filter) return rows;
  return rows.filter((row) => Object.keys(filter).every((k) => row[k] === filter[k]));
}

function get(collection, rowId) {
  return list(collection).find((r) => r.id === rowId) || null;
}

function insert(collection, row) {
  const full = { id: id(collection.slice(0, 3)), createdAt: new Date().toISOString(), ...row };
  db()[collection].push(full);
  save();
  return full;
}

function update(collection, rowId, patch) {
  const row = get(collection, rowId);
  if (!row) return null;
  Object.assign(row, patch, { updatedAt: new Date().toISOString() });
  save();
  return row;
}

function remove(collection, rowId) {
  const rows = db()[collection];
  const idx = rows.findIndex((r) => r.id === rowId);
  if (idx === -1) return false;
  rows.splice(idx, 1);
  save();
  return true;
}

module.exports = { db, save, list, get, insert, update, remove, id };
