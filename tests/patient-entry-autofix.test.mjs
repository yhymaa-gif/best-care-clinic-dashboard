import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
const start = source.indexOf('function tidyPatientName('), end = source.indexOf('function setPatientFormNote(');
const tidyPatientName = new Function(`${source.slice(start, end)}; return tidyPatientName;`)();

test('patient names are tidied without changing the letters of the name', () => {
  assert.equal(tidyPatientName('  مُحَمَّد   أحــمد‏ علي '), 'محمد أحمد علي');
  assert.equal(tidyPatientName('مصطفى، عبد الله'), 'مصطفى عبد الله');
  assert.equal(tidyPatientName('  JOHN   o\'neil  smith '), "John O'Neil Smith");
  assert.equal(tidyPatientName('سارة'), 'سارة');
});

test('autofill reads one exact record by file or national ID, fills only empty fields, and never merges', () => {
  assert.match(source, /const lookup=\/\^\\d\{10\}\$\/\.test\(national\)\?\{type:'national',value:national\}:file\?\{type:'file',value:file\}:null;/);
  assert.match(source, /if\(records\.length!==1\)/);
  assert.match(source, /const fill=\(id,value,label\)=>\{const input=\$\(id\);if\(input&&!input\.value\.trim\(\)&&value\)/);
  assert.match(source, /if\(editingId\)return;/);
  const autofill = source.slice(source.indexOf('async function autofillPatientFromRecord'), source.indexOf('function updatePatientFormReadiness'));
  assert.doesNotMatch(autofill, /method:'(?:PUT|POST|PATCH|DELETE)'/);
  assert.match(source, /const normalizedName=tidyPatientName\(rawName\);/);
});
