// طلب د. يحيى 2026-12-31: أيقونتان عائمتان صريحتان — شاشة جوال وشاشة كمبيوتر — بدل زر واحد متبدّل.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = n => readFile(new URL(`../${n}`, import.meta.url), 'utf8');

test('two floating view icons: phone and computer, each sets its own mode, bilingual labels', async () => {
  const ui = await read('ui-v2.js');
  assert.match(ui, /phonePick=viewPick\('v2ViewPhoneBtn','mobile','📱'\),deskPick=viewPick\('v2ViewDesktopBtn','desktop','🖥️'\)/);
  assert.match(ui, /btn\.addEventListener\('click',\(\)=>setMode\(mode\)\)/);
  assert.match(ui, /const setMode=next=>\{markDeskSession\(next==='desktop'&&narrow\(\)\);B\.setViewMode\?\.\(next\);applyMode\(next\);/);
  // على الجوال يُعاد التحميل ليُطبَّق العرض من أول الرسم (بلاغ: الأيقونة تتبدّل والواجهة لا)
  assert.match(ui, /if\(narrow\(\)\)setTimeout\(\(\)=>location\.reload\(\),60\)\};/);
  assert.match(ui, /viewBtn\.hidden=true;dock\.append\(phonePick,deskPick\);/);
  assert.match(ui, /T\('جوال','Phone'\)/);
  assert.match(ui, /T\('كمبيوتر','Computer'\)/);
  // المفعّلة تُعلَّم لقارئات الشاشة وللتلوين
  assert.match(ui, /btn\.setAttribute\('aria-pressed',String\(on\)\)/);
});

test('view icons: 44px+ touch targets, active one coloured, enlarged while a phone shows desktop view', async () => {
  const [css, ui] = await Promise.all([read('ui-v2.css'), read('ui-v2.js')]);
  assert.match(css, /body\.ui-v2 #v2Dock \.v2-view-pick\{width:52px;min-height:52px;/);
  assert.match(css, /body\.ui-v2 #v2Dock \.v2-view-pick\[aria-pressed="true"\]\{background:#176344;/);
  assert.match(css, /html\[data-theme="dark"\] body\.ui-v2 #v2Dock \.v2-view-pick\{/);
  assert.match(css, /body\.ui-v2 #v2Dock>#v2ViewModeBtn\[hidden\]\{display:none!important\}/);
  assert.match(css, /body\.ui-v2\.v2-desk-on-phone #v2Dock\{transform:scale\(2\.4\);transform-origin:left bottom\}/);
  assert.match(ui, /body\.classList\.toggle\('v2-desk-on-phone',mode==='desktop'&&narrow\(\)\)/);
});
