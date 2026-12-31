// بلاغ د. يحيى 2026-12-31: الجوال علق على «عرض الكمبيوتر» وزر الرجوع كان تحت زر الوضع الداكن فلا يُضغط.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read = n => readFile(new URL(`../${n}`, import.meta.url), 'utf8');

async function viewModeLogic({ stored, screenWidth, sessionFlag }) {
  const [ui, dash] = await Promise.all([read('ui-v2.js'), read('dashboard.js')]);
  const a = ui.indexOf('const deskSession=()=>Boolean(B.viewDesktopSession?.());');
  const b = ui.indexOf('const applyMode=mode=>{', a);
  assert.ok(a > 0 && b > a);
  // الجسر الحقيقي من dashboard.js: التخزين فيه وحده، لا في ui-v2.js
  const c = dash.indexOf('  viewDesktopSession(){'), d = dash.indexOf('\n', dash.indexOf('  setViewDesktopSession(on){', c));
  assert.ok(c > 0 && d > c);
  const session = new Map(sessionFlag ? [['bestcare_view_desktop_session', '1']] : []);
  const ctx = vm.createContext({
    narrow: () => screenWidth < 700,
    sessionStorage: { getItem: k => session.get(k) ?? null, setItem: (k, v) => session.set(k, String(v)), removeItem: k => session.delete(k) }
  });
  vm.runInContext(`const B={viewMode(){return ${JSON.stringify(stored)}},${dash.slice(c, d)}};${ui.slice(a, b)};globalThis.api={readMode,markDeskSession,deskSession}`, ctx);
  return ctx.api;
}

test('phone: a saved «desktop view» does not survive into a new app session', async () => {
  assert.equal((await viewModeLogic({ stored: 'desktop', screenWidth: 412 })).readMode(), '');
  // داخل الجلسة نفسها يبقى الاختيار قائمًا (الانتقال بين الصفحات لا يلغيه)
  assert.equal((await viewModeLogic({ stored: 'desktop', screenWidth: 412, sessionFlag: true })).readMode(), 'desktop');
  assert.equal((await viewModeLogic({ stored: 'mobile', screenWidth: 412 })).readMode(), 'mobile');
  assert.equal((await viewModeLogic({ stored: '', screenWidth: 412 })).readMode(), '');
});

test('computer: saved view choices keep working exactly as before', async () => {
  assert.equal((await viewModeLogic({ stored: 'desktop', screenWidth: 1366 })).readMode(), 'desktop');
  assert.equal((await viewModeLogic({ stored: 'mobile', screenWidth: 1366 })).readMode(), 'mobile');
});

test('phone: choosing desktop view marks only the open session; choosing phone view clears it', async () => {
  const api = await viewModeLogic({ stored: 'desktop', screenWidth: 412 });
  api.markDeskSession(true); assert.equal(api.deskSession(), true); assert.equal(api.readMode(), 'desktop');
  api.markDeskSession(false); assert.equal(api.deskSession(), false); assert.equal(api.readMode(), '');
  const ui = await read('ui-v2.js');
  assert.match(ui, /markDeskSession\(next==='desktop'&&narrow\(\)\);B\.setViewMode\?\.\(next\);applyMode\(next\)/);
});

test('view switch button sits inside the dock (not fixed under the dark-mode button)', async () => {
  const css = await read('ui-v2.css');
  assert.match(css, /body\.ui-v2 #v2Dock>#v2ViewModeBtn\.v2-viewmode-float\{position:static!important;inset:auto!important;z-index:auto\}/);
});
