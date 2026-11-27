'use strict';
const { Document, Packer, Paragraph, TextRun, HeadingLevel } = require('docx');
const { buildBiography, STAGE_LABEL, EVIDENCE_LABEL } = require('./biography-builder');

function para(text, opts = {}) {
  return new Paragraph({
    heading: opts.heading,
    spacing: { after: opts.after ?? 120 },
    children: [new TextRun({ text, bold: !!opts.bold, italics: !!opts.italics, size: opts.size || 22 })]
  });
}

async function renderDocx(person) {
  const bio = buildBiography(person);
  const children = [];

  children.push(para(bio.meta.title, { heading: HeadingLevel.TITLE, bold: true }));
  const p = bio.meta.person;
  children.push(para(`称呼：${p.displayName}`, { after: 60 }));
  if (p.birthYear) children.push(para(`生年：${p.birthYear}`, { after: 60 }));
  else if (p.birthDecade) children.push(para(`年代：${p.birthDecade} 年代`, { after: 60 }));
  children.push(para(`事件条目：${bio.meta.eventCount}（重点叙事 ${bio.meta.repeatedCount} 条）`, { after: 60 }));
  children.push(para(`生成时间：${bio.meta.generatedAt}`, { after: 200 }));

  for (const ch of bio.chapters) {
    children.push(para(ch.title, { heading: HeadingLevel.HEADING_1, bold: true }));
    for (const d of ch.decades) {
      children.push(para(d.decade, { heading: HeadingLevel.HEADING_2 }));
      for (const e of d.events) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: e.description, size: 22 }),
              new TextRun({ text: `  ［${e.evidenceLabel}·提及 ${e.mentionCount} 次］`, italics: true, size: 20, color: '666666' })
            ]
          })
        );
        if (e.rawQuote && e.rawQuote !== e.description) {
          children.push(para(`原话摘录：${e.rawQuote}`, { after: 60, italics: true, size: 20 }));
        }
      }
    }
  }

  if (bio.uncertain.length) {
    children.push(para('存疑待核', { heading: HeadingLevel.HEADING_1, bold: true }));
    for (const e of bio.uncertain) children.push(para(`- ${e.description}`, { after: 60 }));
  }
  if (bio.refused.length) {
    children.push(para('老人拒绝谈及（留档，未强行追问）', { heading: HeadingLevel.HEADING_1, bold: true }));
    for (const e of bio.refused) children.push(para(`- ${e.description}`, { after: 60 }));
  }

  children.push(para('参考依据（知识库核验条目）', { heading: HeadingLevel.HEADING_1, bold: true }));
  for (const r of bio.references) {
    children.push(
      para(`[${r.level}] ${r.authors} (${r.year}). ${r.venue}. DOI: ${r.doi || '无'}. ${r.url || ''}`, { after: 60, size: 20 })
    );
  }
  children.push(para('说明：本传记为口述素材整理，事实分级以访谈记录为准；存疑与拒绝条目不写成定论。', { italics: true, size: 20 }));

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}

module.exports = { renderDocx };
