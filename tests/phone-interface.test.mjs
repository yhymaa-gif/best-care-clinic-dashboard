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

test('every standalone staff/patient page loads the shared phone-view script; it is cached, local-only and honours the «كمبيوتر» choice', async () => {
  const pages = ['admin-notifications', 'appointment-entry', 'appointment-request', 'appointment-requests', 'lab', 'notifications', 'nurse', 'patients-db', 'plan-consent', 'prescription', 'quick-plan-review', 'quick-plan', 'root-canal-aftercare', 'schedule-scan', 'statistics', 'treatment-plan', 'treatment-plans'];
  for (const page of pages) assert.equal((read(`${page}.html`).match(/<script src="\.\/phone-view\.js\?v=[0-9a-z]+"><\/script>/g) || []).length, 1, page);
  assert.doesNotMatch(read('index.html'), /phone-view\.js/, 'the main screen has the same logic inside ui-v2.js (size budget)');
  assert.doesNotMatch(read('waiting-display.html'), /phone-view\.js/, 'the clinic display screen is left alone');
  assert.match(sw, /'\.\/phone-view\.js',/);
  const script = read('phone-view.js');
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|\/api\/|setInterval/);
  assert.match(script, /localStorage\.getItem\('bestcare_view_mode'\)==='desktop'&&sessionStorage\.getItem\('bestcare_view_desktop_session'\)==='1'/);
  const vm = await import('node:vm');
  const run = (screenWidth, innerWidth, desktopChoice = false) => {
    const html = { style: { zoom: '' }, classList: { toggle() {} } };
    const ctx = vm.createContext({ screen: { width: screenWidth }, innerWidth, Number, String, Math, WeakMap, Object, setTimeout: () => 0, clearTimeout() {},
      localStorage: { getItem: () => (desktopChoice ? 'desktop' : null) }, sessionStorage: { getItem: () => (desktopChoice ? '1' : null) },
      location: { pathname: '/nurse.html', reload() {} },
      document: { documentElement: html, styleSheets: [], addEventListener() {}, querySelector: () => null, readyState: 'loading', body: null, getElementById: () => null }, MutationObserver: class { observe() {} } });
    ctx.window = { addEventListener() {} }; ctx.window.window = ctx.window;
    vm.runInContext(`var window=globalThis.window;${script}`, ctx);
    return html.style.zoom;
  };
  assert.equal(run(412, 980), '2.38', 'phone forced to a desktop-width page: zoomed to the real width');
  assert.equal(run(412, 412), '', 'normal phone untouched');
  assert.equal(run(1366, 1366), '', 'computer untouched');
  assert.equal(run(412, 980, true), '', 'explicit computer view is respected');
});

test('folded dock is almost invisible at rest and comes back on tap', () => {
  assert.match(phone, /body\.ui-v2 #v2Dock\.v2-dock-min\{[^}]*opacity:\.38/);
  assert.match(phone, /body\.ui-v2 #v2Dock\.v2-dock-min:active\{opacity:1\}/);
});

test('view switch on standalone pages: phones only, staff pages only, «كمبيوتر» restores the computer width and «جوال» returns', () => {
  const script = read('phone-view.js');
  assert.match(script, /if\(patientPage\|\|!phoneScreen\(\)\|\|!doc\.body\|\|doc\.getElementById\('bcViewSwitch'\)\)return;/, 'never on computers, never on patient pages');
  assert.match(script, /patientPage=\['appointment-request','book','plan-consent','root-canal-aftercare'\]\.includes\(page\)/);
  assert.match(script, /const next=desktop\?'width=1100':metaOriginal;/, 'same computer width as the main screen; original tag restored otherwise');
  assert.match(script, /const on=forcedWide\(\)&&!desktop/);
  assert.match(script, /localStorage\.setItem\('bestcare_view_mode',mode\);if\(mode==='desktop'\)sessionStorage\.setItem\('bestcare_view_desktop_session','1'\);else sessionStorage\.removeItem\('bestcare_view_desktop_session'\)/, 'same keys as the main screen switch');
  assert.match(script, /en\(\)\?'Phone':'جوال'/); assert.match(script, /en\(\)\?'Computer':'كمبيوتر'/);
  assert.match(script, /opacity:'\.38'/); assert.match(script, /foldTimer=setTimeout\(\(\)=>fold\(true\),6000\)/);
});
