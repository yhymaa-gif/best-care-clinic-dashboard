import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

const loadHelper = async () => {
  const script = await read('dashboard.js');
  const start = script.indexOf('function isZeroFileNumber(');
  const end = script.indexOf('function planRegistryNationalId(');
  const context = vm.createContext({});
  vm.runInContext(script.slice(start, end), context);
  return context;
};

test('a patient needs an identity update only without a usable file number or national ID', async () => {
  const { patientNeedsIdentityUpdate } = await loadHelper();
  assert.equal(patientNeedsIdentityUpdate({ file: '' }), true, 'blank file and no national ID');
  assert.equal(patientNeedsIdentityUpdate({ file: '0' }), true, 'zero file keeps the old reminder');
  assert.equal(patientNeedsIdentityUpdate({ file: '000', nationalId: '1234567890' }), true, 'zero file still reminds, as before');
  assert.equal(patientNeedsIdentityUpdate({ file: '', nationalId: '1234567890' }), false, 'a national ID identifies the patient');
  assert.equal(patientNeedsIdentityUpdate({ file: '', nationalId: '12345' }), true, 'a partial national ID does not');
  assert.equal(patientNeedsIdentityUpdate({ file: '18786' }), false);
  assert.equal(patientNeedsIdentityUpdate({}), true);
});

test('the full add form offers a bilingual "new patient without a file number" choice', async () => {
  const [script, html, css] = await Promise.all([read('dashboard.js'), read('index.html'), read('dashboard.css')]);
  assert.match(script, /function ensureNewPatientNoFileChoice\(\)/);
  assert.match(script, /id="fNewPatientNoFile" type="checkbox"/);
  assert.match(script, /'مريض جديد بلا رقم ملف'/);
  assert.match(script, /'New patient without a file number'/);
  assert.doesNotMatch(html, /fNewPatientNoFile/, 'choice is injected by script to respect the index.html size budget');
  assert.match(script, /setTexts\('\.quick-add-grid>div>label',/, 'label texts must not shift onto the injected choice');
  assert.match(css, /\.new-patient-no-file\{/);
  assert.match(css, /html\[data-theme="dark"\] \.new-patient-no-file\{/);
});

test('saving skips the file/ID requirement only when the choice is ticked and no identifier was entered', async () => {
  const script = await read('dashboard.js');
  const save = script.slice(script.indexOf('async function savePatient('), script.indexOf('function exportCsv('));
  assert.match(save, /const newPatientNoFile=requireComplete&&Boolean\(\$\('fNewPatientNoFile'\)\?\.checked\)&&\(!fileNumber\|\|isZeroFileNumber\(fileNumber\)\)&&!nationalDigits;/);
  assert.match(save, /if\(requireComplete&&!newPatientNoFile&&\(!fileNumber\|\|isZeroFileNumber\(fileNumber\)\)&&!nationalDigits\)/);
  // The mobile number stays mandatory for a patient saved without a file or national ID.
  assert.match(save, /if\(\(phoneDigits\|\|requireComplete&&!nationalDigits\)&&!\/\^05\\d\{8\}\$\/\.test\(phoneDigits\)\)/);
  assert.match(script, /if\(\$\('fNewPatientNoFile'\)\)\$\('fNewPatientNoFile'\)\.checked=false;/, 'the choice resets with the form');
});

test('reception is alerted on arrival and in the queue for patients without a file number', async () => {
  const script = await read('dashboard.js');
  assert.match(script, /const fileReminder=patientNeedsIdentityUpdate\(p\)\?' — على الاستقبال تحديث رقم ملفه وبياناته الآن':'';/);
  assert.match(script, /if\(patientNeedsIdentityUpdate\(patient\)&&\['arrived','early_arrival','active'\]\.includes\(status\)\)add\('identity'/);
  assert.match(script, /'Reception: update the patient file number and details on arrival'/);
  assert.match(script, /\$\{patientNeedsIdentityUpdate\(displayPatient\)\?`<span class="file-zero-warning">/);
});
