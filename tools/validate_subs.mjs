#!/usr/bin/env node
/* Validate all cue JSON files in mod/subs. Usage: node tools/validate_subs.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argDir = process.argv.find((a) => a.startsWith('--dir='));
const subsDir = argDir ? path.resolve(root, argDir.slice('--dir='.length)) : path.join(root, 'mod', 'subs');
const types = new Set(['dialogue', 'sign', 'card', 'banner']);
const errors = [];
const warnings = [];

if (!fs.existsSync(subsDir)) {
  console.error(`No subs directory: ${subsDir}`);
  process.exit(1);
}

const files = fs.readdirSync(subsDir).filter((f) => f.toLowerCase().endsWith('.json')).sort();
let totalCues = 0;

for (const file of files) {
  const full = path.join(subsDir, file);
  const name = path.basename(file, '.json');
  let data;
  try {
    data = JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (e) {
    errors.push(`${file}: invalid JSON: ${e.message}`);
    continue;
  }
  if (data.video && data.video !== name) {
    warnings.push(`${file}: video="${data.video}" does not match filename`);
  }
  const cues = Array.isArray(data) ? data : data.cues;
  if (!Array.isArray(cues)) {
    errors.push(`${file}: cues array missing`);
    continue;
  }
  totalCues += cues.length;
  const ids = new Set();
  let prevStart = -Infinity;
  cues.forEach((c, i) => {
    const at = `${file}[${i}]`;
    if (!c || typeof c !== 'object') { errors.push(`${at}: not an object`); return; }
    if (!c.id) errors.push(`${at}: id missing`);
    if (c.id && ids.has(c.id)) errors.push(`${at}: duplicate id ${c.id}`);
    if (c.id) ids.add(c.id);
    if (!types.has(c.type)) errors.push(`${at}: invalid type ${JSON.stringify(c.type)}`);
    if (typeof c.start !== 'number' || !Number.isFinite(c.start) || c.start < 0) errors.push(`${at}: invalid start`);
    if (typeof c.end !== 'number' || !Number.isFinite(c.end)) errors.push(`${at}: invalid end`);
    if (typeof c.start === 'number' && typeof c.end === 'number' && c.end <= c.start) errors.push(`${at}: end <= start`);
    if (typeof c.start === 'number' && c.start < prevStart) errors.push(`${at}: cues not sorted by start`);
    prevStart = c.start;
    const ru = c.ru;
    if (typeof ru === 'string') {
      if (!ru.trim()) errors.push(`${at}: empty ru`);
    } else if (Array.isArray(ru)) {
      if (!ru.length || ru.some((line) => typeof line !== 'string' || !line.trim())) errors.push(`${at}: invalid ru array`);
    } else {
      errors.push(`${at}: ru missing`);
    }
    if (c.box !== undefined) {
      if (!Array.isArray(c.box) || c.box.length !== 4 || c.box.some((n) => typeof n !== 'number' || !Number.isFinite(n))) {
        errors.push(`${at}: box must be [x,y,w,h] numbers`);
      }
    }
    if (c.opacity !== undefined && (typeof c.opacity !== 'number' || c.opacity < 0 || c.opacity > 1)) {
      errors.push(`${at}: opacity must be 0..1`);
    }
    if (c.fontSize !== undefined && (typeof c.fontSize !== 'number' || c.fontSize <= 0)) {
      errors.push(`${at}: fontSize must be positive`);
    }
  });
}

for (const w of warnings) console.warn(`WARN  ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`Checked ${files.length} files, ${totalCues} cues. ${errors.length} errors, ${warnings.length} warnings.`);
process.exit(errors.length ? 1 : 0);
