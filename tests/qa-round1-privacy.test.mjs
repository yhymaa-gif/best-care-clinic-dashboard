import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');

test('الخروج يمسح تصحيحات دليل المرضى المحلية بما فيها المؤجلة',async()=>{
  const dashboard=await read('dashboard.js');
  const body=dashboard.slice(dashboard.indexOf('function purgeSensitiveLocalData'),dashboard.indexOf('const stateUrl='));
  assert.match(body,/'bestcare_patient_directory_corrections_'/);
  const store=new Map([['bestcare_patient_directory_corrections_v1_clinic-1','[{"name":"مريض تجريبي"}]'],['bestcare_patient_directory_corrections_v1_clinic-1_parked','[1]'],['bestcare_lang','ar']]);
  const localStorage={get length(){return store.size},key:i=>[...store.keys()][i],removeItem:k=>store.delete(k)};
  new Function('localStorage',`${body};purgeSensitiveLocalData()`)(localStorage);
  assert.deepEqual([...store.keys()],['bestcare_lang']);
});

test('نص إشعار المعمل لا يحمل اسم المريض ولا ملفه؛ التفاصيل تمر عبر showPatientDetails فقط',async()=>{
  const lab=await read('netlify/functions/lab-cases.mjs');
  const notify=lab.slice(lab.indexOf('async function notify'),lab.indexOf('export default'));
  assert.match(notify,/body: `\$\{laboratory\} — \$\{body\}`/);
  assert.doesNotMatch(notify,/body: `\$\{patient\}/);
  assert.match(notify,/patientName: caseItem\.patient\?\.name/);
});
