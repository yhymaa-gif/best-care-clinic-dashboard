// طلب المالك 2026-12-31: إزالة زر المعمل العائم وتحسين هادئ لا يغيّر أماكن الأزرار.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');

test('the floating lab button is hidden everywhere', () => {
  assert.match(css, /\n\.floating-lab-btn\{display:none!important\}/);
});
test('the lab stays reachable: settings entry and the per-patient lab action', () => {
  assert.match(html, /id="labCasesBtn" class="lab-page-link"/);
  assert.match(dash, /\$\('labCasesBtn'\)\.addEventListener\('click',\(\)=>\{setSettingsMenuOpen\(false\);openLabCasesPage\(\)\}\)/);
  assert.match(readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8'), /lab:\(\)=>B\.openLab\(p\.id\)/);
});
test('no order, position or other display changes ride along', () => {
  const block = css.slice(css.indexOf('طلب د. يحيى 2026-12-31: إزالة زر المعمل العائم'));
  assert.doesNotMatch(block.replace('.floating-lab-btn{display:none!important}', ''), /display:none|order:|position:/);
  assert.match(block, /\.app\{padding-bottom:calc\(86px \+ env\(safe-area-inset-bottom\)\)\}/, 'content can scroll clear of the floating buttons');
});

// طلب المالك 2026-12-31: عبارة «فكرة وتطوير يحيى هادي» في شاشة الدخول والتذييل
test('the concept-and-development credit shows on the login screen and in the footer, in both languages', () => {
  const ui = readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8');
  assert.match(ui, /credit\.textContent=en\?'Concept and development: Yahya Hadi':'فكرة وتطوير يحيى هادي'/);
  assert.match(ui, /loginView\.update=\(\)=>\{update\(\);loginCredit\(\)\};loginCredit\(\)/, 're-added after every re-render');
  assert.match(html, /<span id="developerRights">جميع الحقوق محفوظة — فكرة وتطوير يحيى هادي<\/span>/);
  assert.match(dash, /developerRights:'جميع الحقوق محفوظة — فكرة وتطوير يحيى هادي'/);
  assert.match(dash, /developerRights:'All rights reserved — Concept and development: Yahya Hadi'/);
});

// صورة المالك 2026-12-31: تراكب الوقت مع الاسم و«مكتمل · تعديل» مع «الخطة» على سطح المكتب
test('desktop patient row: the time and the eight icons get columns wide enough for them', () => {
  assert.match(css, /\.v2g-row\[style\*="442px"\]\{grid-template-columns:76px minmax\(120px,1fr\) 190px 150px 498px!important\}/);
  assert.match(css, /\.v2g-row\[style\*="442px"\] \.v2-time b\{white-space:nowrap\}/);
  assert.match(css, /@media \(max-width:1180px\)\{\.v2g-row\[style\*="442px"\]\{grid-template-columns:76px minmax\(100px,1fr\) 108px 140px 498px!important;gap:8px!important\}\}/);
  // ثماني أيقونات بعرض 56 وفجوات 6 = 490 ≤ 498
  assert.ok(8 * 56 + 7 * 6 <= 498);
});
