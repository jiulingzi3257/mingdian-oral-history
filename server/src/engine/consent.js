'use strict';
/**
 * 知情同意书校验：条款逐项确认 + 两档用途授权 + 签署留档。
 * 未通过校验不能进入访谈；签署记录带版本号，便于日后复审。
 */
const fs = require('fs');
const path = require('path');

const TEMPLATE_FILE = path.join(__dirname, '..', '..', 'data', 'consent-template.json');

function loadTemplate() {
  return JSON.parse(fs.readFileSync(TEMPLATE_FILE, 'utf8'));
}

/**
 * 校验提交内容。
 * @param {object} payload { agreedSections: string[], scope: {familyArchive, publicRelease}, sign: {elderName, relation, witness} }
 * @returns {{ok: boolean, errors: string[], record?: object}}
 */
function validate(payload) {
  const tpl = loadTemplate();
  const errors = [];

  const agreed = Array.isArray(payload.agreedSections) ? payload.agreedSections : [];
  for (const sec of tpl.sections) {
    if (sec.required && !agreed.includes(sec.key)) {
      errors.push(`尚未确认条款：${sec.title}`);
    }
  }

  const scope = payload.scope || {};
  if (!scope.familyArchive && !scope.publicRelease) {
    errors.push('请至少选择一种用途范围（家庭留存或对外公开）。');
  }

  const sign = payload.sign || {};
  if (!sign.elderName || !sign.relation) {
    errors.push('请填写受访人称呼与经办人/家属关系。');
  }

  return {
    ok: errors.length === 0,
    errors,
    record: errors.length === 0 ? {
      version: tpl.version,
      agreedAt: new Date().toISOString(),
      agreedSections: agreed,
      scope: {
        familyArchive: !!scope.familyArchive,
        publicRelease: !!scope.publicRelease
      },
      sign: {
        elderName: sign.elderName,
        relation: sign.relation,
        witness: sign.witness || ''
      }
    } : null
  };
}

/** 访谈门禁：是否已完成有效签署 */
function isConsented(person) {
  return !!(person && person.consent && person.consent.agreedAt);
}

module.exports = { loadTemplate, validate, isConsented };
