import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

const root=new URL('../',import.meta.url);

test('ملفات المستودع الداخلية محجوبة عن النشر العام قبل أي قاعدة أخرى',async()=>{
  const toml=await readFile(new URL('netlify.toml',root),'utf8');
  const redirects=[...toml.matchAll(/\[\[redirects\]\]\s*\n\s*from = "([^"]+)"\s*\n\s*to = "([^"]+)"\s*\n\s*status = (\d+)(?:\s*\n\s*force = (true|false))?/g)].map(m=>({from:m[1],status:Number(m[3]),force:m[4]==='true'}));
  const blocked=new Set(redirects.filter(r=>r.status===404&&r.force).map(r=>r.from));
  for(const dir of ['tests','tools','docs','scripts','netlify','node_modules'])assert.ok(blocked.has(`/${dir}/*`),dir);
  const files=await readdir(root);
  const internal=files.filter(f=>f.endsWith('.md')||/\.(csv|yaml|toml)$/.test(f)||/^package(-lock)?\.json$/.test(f));
  assert.ok(internal.length>5);
  for(const f of internal)assert.ok(blocked.has(`/${f}`),f);
  const firstAllowed=redirects.findIndex(r=>r.status!==404);
  const lastBlocked=redirects.map(r=>r.status===404).lastIndexOf(true);
  assert.ok(lastBlocked<firstAllowed,'الحجب يسبق بقية القواعد');
  assert.ok(!blocked.has('/release.json'),'release.json يستخدمه التطبيق');
});
