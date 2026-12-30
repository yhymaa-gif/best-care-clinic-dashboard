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
  const start = css.indexOf('طلب د. يحيى 2026-12-31: إزالة زر المعمل العائم'), block = css.slice(start, css.indexOf('/*', start));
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

// طلبات المالك 2026-12-31 لشاشة الاستقبال: سطر الأيام، وزر «مريض جديد» مميّز في الأعلى، والوقت على سطر واحد
test('reception: week strip, prominent sticky new-patient button, one-line 12-hour time', () => {
  const ui = readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8');
  assert.match(ui, /const strip=mk\('div','v2-deskweek',''\);strip\.setAttribute\('role','group'\);slot\.append\(strip\);/);
  assert.match(ui, /days=daysFor\(clinic,value\.slice\(0,7\)\),count=value===s\.date\?live:days\?Number\(days\[value\]\|\|0\):0/, 'reuses the existing month read — no new polling');
  assert.match(ui, /day\.addEventListener\('click',\(\)=>go\(value\)\)/);
  assert.match(css, /\.v2-deskweek-day\{[^}]*min-height:58px/);
  assert.match(css, /body\.ui-v2\.desk-reception \.v2-quickadd-btn\{position:sticky;top:8px;z-index:40;min-height:60px;/);
  assert.match(css, /grid-template-columns:86px minmax\(0,1fr\) auto!important/);
});

// ملاحظة المالك 2026-12-31: شاشة الخطط السريعة بلا زر عودة للداشبورد
test('the quick-plan screen has a bilingual back-to-dashboard link handled by back-link.js', () => {
  const qp = readFileSync(new URL('../ui-v2-quickplan.js', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../quick-plan.html', import.meta.url), 'utf8');
  assert.match(qp, /backLink\.id='qpBackDashboard';backLink\.href='\.\/';backLink\.setAttribute\('data-back-dashboard',''\)/);
  assert.match(qp, /backLink\.textContent=L\('→ العودة للداشبورد','← Back to dashboard'\)/);
  assert.match(qp, /min-height:44px/);
  assert.match(page, /<script src="\.\/back-link\.js\?v=/);
  assert.match(readFileSync(new URL('../back-link.js', import.meta.url), 'utf8'), /a\[data-back-dashboard\]/);
});

// طلب المالك 2026-12-31: اسم المريض مشعّ بلون حالته
test('the patient name glows in the colour of the status: arrived green, with the doctor blue, late red; calm states do not glow', () => {
  assert.match(css, /\.v2-pt\[data-st="live"\] \.v2-pt-name\{--glow:34,170,110;/);
  assert.match(css, /\.v2-pt\[data-st="active"\] \.v2-pt-name\{--glow:46,125,209;/);
  assert.match(css, /\.v2-pt\[data-st="late"\] \.v2-pt-name\{--glow:214,74,56;/);
  const glow = css.slice(css.indexOf('اسم المريض مشعّ بلون حالته'));
  assert.doesNotMatch(glow, /data-st="(waiting|done|cancel)"/);
  assert.match(glow, /@media \(prefers-reduced-motion:no-preference\)\{/, 'no pulsing for people who turned motion off');
  assert.match(glow, /\[data-st="late"\] \.v2-pt-name::before\{animation:v2NameGlow 1\.3s/, 'only the late one pulses fast');
});
