// بلاغ د. يحيى 2027-01-01: الجوال ما زال يعرض واجهة الكمبيوتر. إذا فرض المتصفح «موقع سطح المكتب» فهو يتجاهل وسم viewport،
// فتُعامَل قواعد ‎@media كأن عرض النافذة هو عرض الشاشة الحقيقي وتُكبَّر الصفحة لتملأها.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ui = readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8');
const a = ui.indexOf('  const forcedWide=()=>'), b = ui.indexOf('  const deskSession=()=>Boolean(B.viewDesktopSession?.());');
assert.ok(a > 0 && b > a);

function load({ screenWidth, innerWidth }) {
  const classes = new Set(), html = { style: { zoom: '' } };
  const ctx = vm.createContext({ screen: { width: screenWidth }, innerWidth, Number, String, Math, WeakMap, Boolean,
    body: { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } },
    doc: { documentElement: html, styleSheets: [] } });
  vm.runInContext(`${ui.slice(a, b)};globalThis.api={forcedWide,widthVerdict,retargetMedia,applyForcedPhone}`, ctx);
  return { api: ctx.api, classes, html, ctx };
}

test('detects a phone whose browser forces a desktop-width page — and nothing else', () => {
  assert.equal(load({ screenWidth: 412, innerWidth: 980 }).api.forcedWide(), true);
  assert.equal(load({ screenWidth: 412, innerWidth: 412 }).api.forcedWide(), false, 'normal phone');
  assert.equal(load({ screenWidth: 1366, innerWidth: 1366 }).api.forcedWide(), false, 'computer');
  assert.equal(load({ screenWidth: 820, innerWidth: 1100 }).api.forcedWide(), false, 'tablet stays as it is');
  assert.equal(load({ screenWidth: 0, innerWidth: 980 }).api.forcedWide(), false, 'unknown screen width is never treated as a phone');
});

test('width media queries are judged against the real screen width; other conditions are left alone', () => {
  const { widthVerdict } = load({ screenWidth: 412, innerWidth: 980 }).api;
  assert.equal(widthVerdict('(max-width:640px)', 412), true);
  assert.equal(widthVerdict('(max-width: 400px)', 412), false);
  assert.equal(widthVerdict('(min-width:1001px)', 412), false);
  assert.equal(widthVerdict('screen and (min-width:361px) and (max-width:760px)', 412), true);
  assert.equal(widthVerdict('(max-width:380px), (min-width:400px)', 412), true);
  for (const other of ['print', '(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)', '(max-width:640px) and (orientation:portrait)', '(hover:none)']) assert.equal(widthVerdict(other, 412), null, other);
});

test('rules are switched on/off in place and restored exactly when the forced view ends', () => {
  const rule = (text, inner = []) => ({ media: { mediaText: text }, cssRules: inner });
  const narrow = rule('(max-width:640px)'), wide = rule('(min-width:1001px)'), print = rule('print'), nested = rule('(max-width:560px)');
  const env = load({ screenWidth: 412, innerWidth: 980 });
  env.ctx.doc.styleSheets = [{ cssRules: [narrow, wide, print, { cssRules: [nested] }] }, { get cssRules() { throw new Error('cross-origin'); } }];
  env.api.applyForcedPhone(true);
  assert.deepEqual([narrow.media.mediaText, wide.media.mediaText, print.media.mediaText, nested.media.mediaText], ['all', 'not all', 'print', 'all']);
  assert.equal(env.classes.has('v2-forced-phone'), true);
  assert.equal(env.html.style.zoom, '2.38', '980 / 412');
  env.api.applyForcedPhone(false);
  assert.deepEqual([narrow.media.mediaText, wide.media.mediaText, print.media.mediaText, nested.media.mediaText], ['(max-width:640px)', '(min-width:1001px)', 'print', '(max-width:560px)']);
  assert.equal(env.classes.has('v2-forced-phone'), false); assert.equal(env.html.style.zoom, '');
});

test('wired into the view switch: «كمبيوتر» turns it off, rotation and late stylesheets are handled, no network', () => {
  assert.match(ui, /applyForcedPhone\(mode!=='desktop'&&forcedWide\(\)\);/);
  assert.match(ui, /window\.addEventListener\('resize',\(\)=>\{clearTimeout\(viewResize\);viewResize=setTimeout\(\(\)=>applyMode\(readMode\(\)\),150\)\}\);/);
  assert.match(ui, /const lateSheets=\(\)=>\{if\(forcedWidth\)retargetMedia\(forcedWidth\)\};/);
  assert.doesNotMatch(ui.slice(a, b), /fetch\(|localStorage|sessionStorage/);
});
