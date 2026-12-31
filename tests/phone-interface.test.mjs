// طلب د. يحيى 2027-01-01: واجهة جوال منفصلة بالكامل عن شاشة الكمبيوتر، أنظف وأقل ازدحامًا، وحل لبقاء زر التبديل فوق المحتوى.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const phone = read('ui-v2-phone.css'), ui = read('ui-v2.js'), css = read('ui-v2.css'), dash = read('dashboard.js'), sw = read('service-worker.js');

test('the phone stylesheet cannot touch the computer screen: every rule sits inside one max-width:640px block', () => {
  const body = phone.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  assert.match(body, /^@media\(max-width:640px\)\{[\s\S]*\}$/);
  let depth = 0, topLevelBlocks = 0;
  for (const ch of body) { if (ch === '{') { if (depth === 0) topLevelBlocks += 1; depth += 1; } else if (ch === '}') depth -= 1; }
  assert.equal(depth, 0); assert.equal(topLevelBlocks, 1, 'no rule outside the media block');
  assert.doesNotMatch(body.slice(body.indexOf('{') + 1), /@media/, 'no nested media query that could widen the scope');
});

test('styling only: no content is removed for good, hidden strips stay hidden, and it is loaded and cached with the app', () => {
  assert.match(phone, /#v2AdminAlerts:not\(\[hidden\]\),body\.ui-v2 #v2AddStrip:not\(\[hidden\]\),body\.ui-v2 #v2ScanStrip:not\(\[hidden\]\)\{display:inline-flex!important/);
  assert.match(phone, /\.v2g-sumtoggle\[aria-expanded="false"\] \.v2g-sumline\{display:none!important\}/, 'the summary line returns when «التفاصيل» is opened');
  assert.match(dash, /lp\.href=`\.\/ui-v2-phone\.css\?v=\$\{V\}`;document\.head\.append\(lp\);/);
  assert.match(sw, /'\.\/ui-v2-phone\.css',/);
  assert.doesNotMatch(phone, /url\(|@import|https?:/);
});

test('floating dock: one small button on phones that opens on tap and folds by itself; unchanged on computers', () => {
  assert.match(css, /body\.ui-v2 #v2Dock #v2DockToggle\{display:none;/, 'hidden by default (computer)');
  assert.match(phone, /body\.ui-v2 #v2Dock #v2DockToggle\{display:inline-flex\}/);
  assert.match(phone, /body\.ui-v2 #v2Dock\.v2-dock-min>:not\(#v2DockToggle\)\{display:none!important\}/, 'folding only applies inside the phone block');
  assert.doesNotMatch(css, /v2-dock-min/, 'the shared stylesheet never folds the dock');
  assert.match(ui, /dockTimer=setTimeout\(\(\)=>dockFold\(true\),6000\)/);
  assert.match(ui, /window\.addEventListener\('scroll',\(\)=>\{if\(!dock\.classList\.contains\('v2-dock-min'\)\)dockFold\(true\)\},\{passive:true\}\);/);
  assert.match(ui, /T\('تبديل العرض والوضع الداكن','View switch and dark mode'\)/);
  assert.match(css, /#v2DockToggle\{display:none;width:44px;height:44px/, '44px touch target');
});
