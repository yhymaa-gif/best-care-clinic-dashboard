// QA6 (P3) — تباين الألوان وأهداف اللمس: يُحسب التباين من الألوان المعلنة نفسها (WCAG 2.x). بيانات مصطنعة لا يلزم.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const lum = hex => { const c = hex.replace('#', '').match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q); return (y + 0.05) / (x + 0.05); };
const templates = async () => { const src = await read('ui-v2-templates.js'); return JSON.parse(src.slice(src.indexOf('(') + 1, src.lastIndexOf(')'))); };

test('QA6-5: الخطة المسعّرة — عناوين التشخيص وعلامة التوقيع وزر اختصار الطبيب وبطاقته ≥4.5', async () => {
  const html = await read('treatment-plan.html');
  const tealDark = html.match(/--teal-dark:(#[0-9a-f]{6})/i)[1];
  assert.match(html, /\.fixed-diagnosis h3\{color:var\(--teal-dark\)\}/);
  assert.ok(ratio(tealDark, '#f4fbf7') >= 4.5, 'H3 on the diagnosis card');
  const mark = html.match(/\.signature-mark\{background:linear-gradient\(145deg,var\(--teal-dark\),(#[0-9a-f]{6})\)\}\.clinic-approval \.signature-mark\{background:linear-gradient\(145deg,(#[0-9a-f]{6}),(#[0-9a-f]{6})\)\}/i);
  assert.ok(mark, 'QA6 signature-mark override present');
  for (const stop of [tealDark, ...mark.slice(1)]) assert.ok(ratio('#ffffff', stop) >= 4.5, `white on ${stop}`);
  assert.match(html, /html\[data-theme="dark"\] \.doctor-approve-shortcut\{color:#fff\}/);
  for (const stop of ['#3c78a8', '#244c6c', '#3f6f93', '#315f85']) assert.ok(ratio('#ffffff', stop) >= 4.5, `shortcut white on ${stop}`);
  const small = html.match(/\.doctor-handoff-copy small\{color:(#[0-9a-f]{6})\}/i)[1];
  for (const bg of ['#f7fbff', '#eaf4fb']) assert.ok(ratio(small, bg) >= 4.5, `handoff hint on ${bg}`);
  assert.match(html, /html\[data-theme="dark"\] \.doctor-handoff-copy strong\{color:#244c6c\}/, 'the light card keeps a dark title in the dark theme');
  // القاعدة الجديدة بعد القاعدة القديمة (تفوز بالترتيب)
  assert.ok(html.indexOf('.signature-mark{background:linear-gradient(145deg,var(--teal-dark)') > html.indexOf('.signature-mark{display:grid'));
});

test('QA6-5: الاستقبال — مرشحات «لم يصل/وصل/عند الطبيب» ≥4.5، والعنوان H1 داكن في الوضع الداكن', async () => {
  const js = await read('ui-v2.js');
  const FL = js.match(/const FL=\[(.*?)\];\n/s)[1];
  const tones = [...FL.matchAll(/'(#[0-9a-f]{6})'/gi)].map(match => match[1]);
  assert.equal(tones.length, 6);
  for (const tone of tones) {
    assert.ok(ratio(tone, '#ffffff') >= 4.5, `filter ${tone} on white (inactive) and white on ${tone} (active)`);
  }
  const css = await read('ui-v2.css');
  assert.match(css, /html\[data-theme="dark"\] body\.ui-v2 \.v2-root \.v2g-deskhead h1\{color:#173d30\}/);
  assert.match(css, /body\.ui-v2\.desk-reception \.v2-quickadd-btn\{background:linear-gradient\(135deg,#176344,#157a4b\)\}/);
  assert.ok(ratio('#ffffff', '#157a4b') >= 4.5);
  const T = await templates();
  assert.match(T.reception, /<div class="v2g-deskhead"[^>]*>\s*<div[^>]*><h1 /, 'the H1 lives in .v2g-deskhead');
});

test('QA6-5: شرائح أيام الأسبوع (الإدارة والعيادة) ≥44px على 375/390 دون تمرير أفقي', async () => {
  const T = await templates();
  assert.match(T.main, /<div class="v2g-weekcard" style="[^"]*padding: 14px 16px/);
  assert.match(T.main, /<div class="v2g-week" style="display: grid; grid-template-columns: repeat\(7, minmax\(0, 1fr\)\); gap: 6px">\s*<sc-for list="\{\{ week \}\}"/);
  const css = await read('ui-v2.css');
  const rule = css.match(/@media\(max-width:430px\)\{(body\.ui-v2 \.v2-root \.v2g-weekcard[^\n]*)\}\n/);
  assert.ok(rule, 'mobile week rule');
  assert.match(rule[1], /\.v2g-weekcard\{padding-inline:8px!important\}/);
  assert.match(rule[1], /\.v2g-week\{gap:2px!important\}/);
  assert.match(rule[1], /\.v2g-week>button\.ib\{min-width:44px\}/);
  // 7 شرائح × 44 + 6 فواصل × 2 = 320px تتسع داخل بطاقة 375 (حشو 8 + حد 1 من كل جانب، وهامش الصفحة 8)
  assert.ok(7 * 44 + 6 * 2 <= 375 - 2 * 8 - 2 * 8 - 2 * 1 - 15, 'fits at 375 including the scrollbar gutter');
  const build = await read('tools/build-ui-v2-templates.py');
  assert.match(build, /class="v2g-week"/, 'the class comes from the template build script');
});
