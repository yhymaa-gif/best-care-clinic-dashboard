// قاعدة بيانات المرضى (طلب المالك 2026-12-19): قائمة كاملة وتصحيح/إكمال البيانات الناقصة. كل البيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seed, call, getStore } from './qa3-server-harness.mjs';
const patients = (await import('../netlify/functions/patients.mjs')).default;
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const A = 'a'.repeat(64), B = 'b'.repeat(64);

async function seedDirectory() {
  await seed();
  const records = {
    [A]: { fullName: 'مريض', fileNo: '', mobile: '', nationalId: '', latestClinicId: 'clinic-1', clinicIds: ['clinic-1'], aliases: [] },
    [B]: { fullName: 'مريضة تجريبية أخرى', fileNo: '90077', mobile: '0500000077', nationalId: '1000000077', latestClinicId: 'clinic-1', clinicIds: ['clinic-1'], aliases: ['file:90077', 'national:1000000077'] }
  };
  await getStore({ name: 'clinic-patient-directory' }).setJSON('registry/global', { records, aliases: { 'file:90077': B, 'national:1000000077': B }, revision: 5, updatedAt: 1 });
}
const patch = (who, body) => call(patients, who, 'PATCH', '/api/patients', body);
const directory = async () => getStore({ name: 'clinic-patient-directory' }).get('registry/global');

test('الإدارة تكمل سجلًا بلا ملف ولا هوية ولا جوال بمعرّفه، ويُسجَّل الاسم والتعديل', async () => {
  await seedDirectory();
  const saved = await patch('admin', { canonical: A, patient: { fullName: 'مريض تجريبي كامل', fileNo: '90088', nationalId: '1000000088', mobile: '966500000088' }, correctionId: 't1' });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  const registry = await directory(), record = registry.records[A];
  assert.equal(record.fullName, 'مريض تجريبي كامل');
  assert.equal(record.fileNo, '90088');
  assert.equal(record.nationalId, '1000000088');
  assert.equal(record.mobile, '0500000088');
  assert.equal(registry.aliases['file:90088'], A);
  assert.equal(registry.aliases['national:1000000088'], A);
  assert.deepEqual(record.dataQualityFlags, []);
  assert.equal(record.updatedBy, 'إدارة تجريبية');
  assert.equal(registry.revision, 6);
});

test('رقم ملف أو هوية لمريض آخر يُرفض (لا دمج)، والسجل الآخر لا يتغير', async () => {
  await seedDirectory();
  for (const conflict of [{ fileNo: '90077' }, { nationalId: '1000000077' }]) {
    const res = await patch('admin', { canonical: A, patient: { fullName: 'مريض تجريبي', ...conflict } });
    assert.equal(res.status, 409);
  }
  const registry = await directory();
  assert.equal(registry.records[A].fileNo, '');
  assert.equal(registry.aliases['file:90077'], B);
  assert.equal(registry.revision, 5);
});

test('التحقق والصلاحيات: غير الإدارة 403، سجل غير موجود 404، جوال/هوية/اسم غير صالح 400', async () => {
  await seedDirectory();
  assert.equal((await patch('doctor', { canonical: A, patient: { fullName: 'س ص' } })).status, 403);
  assert.equal((await patch('admin', { canonical: 'c'.repeat(64), patient: { fullName: 'س ص' } })).status, 404);
  assert.equal((await patch('admin', { canonical: 'bad canonical!', patient: { fullName: 'س ص' } })).status, 400);
  assert.equal((await patch('admin', { canonical: A, patient: { fullName: '' } })).status, 400);
  assert.equal((await patch('admin', { canonical: A, patient: { fullName: 'س ص', mobile: '12345' } })).status, 400);
  assert.equal((await patch('admin', { canonical: A, patient: { fullName: 'س ص', nationalId: '3000000000' } })).status, 400);
});

test('الصفحة: قائمة كاملة بتصفيات الناقص، تصحيح بحوار، ثنائية اللغة، وأيقونة في متابعة الإدارة', async () => {
  const [js, html, dash, sw] = await Promise.all([read('patients-db.js'), read('patients-db.html'), read('dashboard.js'), read('service-worker.js')]);
  assert.match(js, /api\(`\/api\/patients\?clinic=all&_=\$\{Date\.now\(\)\}`\)/);
  assert.match(js, /api\('\/api\/patients', \{ method: 'PATCH'/);
  for (const key of ['missing', 'file', 'national', 'phone', 'name', 'shared', 'note', 'complete']) assert.match(js, new RegExp(`\\['${key}', `));
  assert.match(js, /const PAGE = 100;/);
  assert.match(html, /<dialog id="editDialog"/);
  assert.match(html, /<a class="btn" href="\.\/\?view=admin" data-i18n="back">العودة للداشبورد<\/a>/);
  assert.match(dash, /dbLink\.href='\.\/patients-db\.html'/);
  assert.match(dash, /lang==='en'\?'Patient database':'قاعدة بيانات المرضى'/);
  for (const file of ['patients-db.html', 'patients-db.js', 'patients-db.css']) assert.match(sw, new RegExp(`'\\./${file.replace('.', '\\.')}'`));
  assert.doesNotMatch(js, /https?:\/\//);
});
