// طلبات المالك 2026-12-12: تذكّر اللغة وآخر مهمة على الجهاز، وتسمية «شاشة الخطط السريعة» / «مساعدة الطبيب». واجهة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };

test('شاشة الخطط السريعة تتذكر لغة الجهاز بالمفتاح القائم bestcare_lang، والرابط يغلبه', async () => {
  const nurse = await read('nurse.js');
  const code = between(nurse, "  const storedLang = ", ", T = (ar, en)");
  const run = (search, stored, broken = false) => vm.runInContext(`const query=new URLSearchParams(${JSON.stringify(search)});${code};lang`, vm.createContext({
    URLSearchParams, localStorage: { getItem: key => { if (broken) throw new Error('blocked'); return key === 'bestcare_lang' ? stored : null; } }
  }));
  assert.equal(run('', 'en'), 'en');
  assert.equal(run('', ''), 'ar');
  assert.equal(run('?lang=ar', 'en'), 'ar', 'an explicit link wins');
  assert.equal(run('?lang=en', 'ar'), 'en');
  assert.equal(run('', 'en', true), 'ar', 'storage errors are ignored');
  assert.match(nurse, /const next = lang === 'en' \? 'ar' : 'en'; try \{ localStorage\.setItem\('bestcare_lang', next\); \} catch/);
  assert.match(nurse, /url\.searchParams\.set\('lang', next\)/);
});

test('«اختر مهمتك» تتذكر آخر مهمة على هذا الجهاز (عبر الجسر، مفاتيح مسموحة فقط) وتعرضها أولًا', async () => {
  const [ui, dash] = await Promise.all([read('ui-v2.js'), read('dashboard.js')]);
  const bridge = between(dash, '  lastTask(){', '  openPlan(id)');
  const store = new Map();
  const ctx = vm.createContext({ localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) } });
  vm.runInContext(`this.api={${bridge}}`, ctx);
  assert.equal(ctx.api.lastTask(), '');
  ctx.api.rememberTask('nurse'); assert.equal(store.get('bestcare_last_task'), 'nurse'); assert.equal(ctx.api.lastTask(), 'nurse');
  ctx.api.rememberTask('<script>'); assert.equal(store.get('bestcare_last_task'), 'nurse', 'unknown keys are ignored');
  store.set('bestcare_last_task', 'patient:123'); assert.equal(ctx.api.lastTask(), '', 'stored garbage is ignored');
  const failing = vm.createContext({ localStorage: { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } } });
  vm.runInContext(`this.api={${bridge}}`, failing);
  assert.equal(failing.api.lastTask(), ''); assert.doesNotThrow(() => failing.api.rememberTask('adm'));
  assert.match(ui, /pick:\(\)=>\{rememberTask\(key\);picks\[key\]\(\)\}/);
  assert.match(ui, /if\(remembered&&lastIndex>0\)roles\.unshift\(roles\.splice\(lastIndex,1\)\[0\]\);/);
  assert.match(ui, /remembered!=='rec'\|\|s\.role==='admin'\|\|s\.jobTitle==='reception'/, 'reception is only remembered for allowed accounts');
});

test('التسمية: «شاشة الخطط السريعة / Quick plans» للشاشة و«مساعدة الطبيب / Dental assistant» للدور — والمعرّفات كما هي', async () => {
  const [nurseJs, nurseHtml, ui, dash, logic, reviewHtml, plansHtml, server] = await Promise.all([
    read('nurse.js'), read('nurse.html'), read('ui-v2.js'), read('dashboard.js'), read('ui-v2-quickplan-logic.js'), read('quick-plan-review.html'), read('treatment-plans.html'), read('netlify/functions/quick-treatment-plans.mjs')
  ]);
  assert.match(nurseHtml, /<title>شاشة الخطط السريعة \| أفضل عناية<\/title>/);
  assert.match(nurseJs, /T\('شاشة الخطط السريعة', 'Quick plans'\)/);
  assert.match(ui, /nurse:\['Quick plans','Dental assistant: patient list/); assert.match(ui, /nurse:\['شاشة الخطط السريعة','مساعدة الطبيب: قائمة المرضى/);
  assert.match(ui, /ar:'📝 شاشة الخطط السريعة',en:'📝 Quick plans'/);
  assert.match(ui, /nur:\[T\('مساعدة الطبيب','Dental assistant'\)/); assert.match(ui, /\['nur',T\('مساعدة الطبيب','Dental assistant'\)/);
  assert.match(dash, /\{doctor:'Doctor',nurse:'Dental assistant',reception:'Reception'\}/);
  assert.match(dash, /'Quick plans':'شاشة الخطط السريعة'/);
  assert.match(logic, /L\('مساعدة الطبيب: إدخال الخطة', 'Dental assistant: enter plan'\)/);
  assert.match(reviewHtml, /data-en="ORIGINAL DENTAL ASSISTANT ENTRY">إدخال مساعدة الطبيب الأصلي/);
  assert.match(plansHtml, /إدخالات مساعدة الطبيب المنظمة/);
  // لا نص ظاهر قديم في الواجهة (التعليقات خارج الفحص)
  const visible = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const [name, text] of [['nurse.js', nurseJs], ['nurse.html', nurseHtml], ['ui-v2.js', ui], ['dashboard.js', dash], ['logic', logic], ['review', reviewHtml], ['plans', plansHtml]]) {
    assert.doesNotMatch(visible(text), /الممرضة|ممرضة|للممرضة|التمريض|تمريض|'Nursing'|'Nurse'|Nurse —|NURSE ENTRY/, name);
  }
  // المعرّفات الداخلية والقيم المخزنة كما هي
  assert.match(dash, /<option value="nurse">/); assert.match(server, /storedAccount\?\.jobTitle === 'nurse'/);
  assert.match(ui, /id:'v2NurseLink'/); assert.match(ui, /href:c=>`\.\/nurse\.html\?clinic=/);
});
