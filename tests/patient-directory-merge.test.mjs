import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

let fixtureSequence=0;
async function localDirectoryFixture(registry){
  let source=await readFile(new URL('../netlify/functions/lib/patient-directory.mjs',import.meta.url),'utf8');
  source=source.replace("import { getStore } from '@netlify/blobs';",`
    let fixtureData=${JSON.stringify(registry)}, fixtureWriteCount=0, fixtureEtag='fixture-0';
    const getStore=()=>({
      get:async()=>structuredClone(fixtureData),
      getWithMetadata:async()=>({data:structuredClone(fixtureData),etag:fixtureEtag}),
      setJSON:async(_key,value,condition={})=>{
        if(condition.onlyIfMatch && condition.onlyIfMatch!==fixtureEtag) return {modified:false};
        if(condition.onlyIfNew && fixtureData) return {modified:false};
        fixtureData=structuredClone(value);fixtureWriteCount++;fixtureEtag='fixture-'+fixtureWriteCount;return {modified:true};
      }
    });
    export const inspectFixture=()=>({registry:structuredClone(fixtureData),writes:fixtureWriteCount});
  `).replace("from './patient-identity.mjs'",`from ${JSON.stringify(new URL('../netlify/functions/lib/patient-identity.mjs',import.meta.url).href)}`);
  return import(`data:text/javascript;base64,${Buffer.from(source+`\n// isolated fixture ${++fixtureSequence}`).toString('base64')}`);
}

const twoRecords=(shortExtra={},fullExtra={})=>({records:{
  short:{canonical:'short',fullName:'مريضة',mobile:'0500000011',aliases:['phone:0500000011'],clinicIds:['clinic-1'],recentAppointments:[{key:'a1',date:'2026-12-01',clinicId:'clinic-1'}],...shortExtra},
  full:{canonical:'full',fullName:'مريضة تجريبية كاملة',fileNo:'TEST9',mobile:'0500000011',aliases:['file:TEST9'],clinicIds:['clinic-2'],recentAppointments:[{key:'b1',date:'2026-12-10',clinicId:'clinic-2'}],...fullExtra}
},aliases:{'phone:0500000011':'short','file:TEST9':'full'},revision:3});

test('a short duplicate without file or ID merges into its full record by matching phone and name prefix',async()=>{
  const module=await localDirectoryFixture(twoRecords());
  const result=await module.mergeDirectoryDuplicate('short','full',{actor:'test-admin'});
  const {registry}=module.inspectFixture();
  assert.equal(result.canonical,'full');
  assert.equal(registry.records.short,undefined);
  assert.equal(registry.records.full.fullName,'مريضة تجريبية كاملة');
  assert.equal(registry.records.full.fileNo,'TEST9');
  assert.equal(registry.aliases['phone:0500000011'],'full');
  assert.deepEqual(registry.records.full.recentAppointments.map(item=>item.key),['b1','a1']);
  assert.deepEqual([...registry.records.full.clinicIds].sort(),['clinic-1','clinic-2']);
  assert.equal(registry.records.full.mergedFrom[0].canonical,'short');
  assert.equal(registry.revision,4);
});

test('merge refuses records that are not a safe duplicate',async()=>{
  const cases=[
    [twoRecords({fileNo:'TEST8',aliases:['file:TEST8']}),'source_has_identity'],
    [twoRecords({mobile:'0500000012'}),'phone_mismatch'],
    [twoRecords({fullName:'اسم آخر'}),'name_mismatch'],
    [twoRecords({},{fileNo:'',aliases:[]}),'target_without_identity']
  ];
  for(const [registry,reason] of cases){
    const module=await localDirectoryFixture(registry);
    await assert.rejects(module.mergeDirectoryDuplicate('short','full',{actor:'test-admin'}),new RegExp(reason));
    assert.equal(module.inspectFixture().writes,0);
  }
  const module=await localDirectoryFixture(twoRecords());
  await assert.rejects(module.mergeDirectoryDuplicate('short','short'),/same_record/);
  await assert.rejects(module.mergeDirectoryDuplicate('short','missing'),/not_found/);
});

test('patients API exposes merge only to admins and refuses duplicates that carry plans or details',async()=>{
  const api=await readFile(new URL('../netlify/functions/patients.mjs',import.meta.url),'utf8');
  assert.match(api,/action === 'merge_duplicate'/);
  const mergeBlock=api.slice(api.indexOf("action === 'merge_duplicate'"));
  assert.ok(api.indexOf("auth.user?.role !== 'admin'")<api.indexOf("action === 'merge_duplicate'"));
  assert.match(mergeBlock,/source_has_records/);
  assert.match(mergeBlock,/external\.plans, external\.prescriptions, external\.labs, external\.communications/);
});
