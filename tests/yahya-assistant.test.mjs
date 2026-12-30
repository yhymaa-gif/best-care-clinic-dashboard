import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'dashboard.js'),'utf8');
const css=fs.readFileSync(path.join(root,'dashboard.css'),'utf8');

test('Yahya assistant is a namespaced, animated read-only dashboard helper',()=>{
  assert.match(html,/id="yahyaAssistantBtn"/);
  assert.match(html,/id="yahyaAssistantPanel"/);
  assert.match(html,/اسأل حسينة/);
  assert.match(html,/id="yahyaAssistantForm"/);
  assert.match(js,/yahyaAssistantKnowledge/);
  assert.match(js,/yahyaAssistantAnswer/);
  assert.match(js,/المساعدة الذكية حسينة/);
  assert.match(js,/yahyaAssistantPatientAnswer/);
  assert.match(js,/yahyaAssistantFindPatient/);
  assert.match(js,/patientLabCases\(patient/);
  assert.match(js,/initYahyaAssistant\(\)/);
  assert.match(css,/\.yahya-assistant-fab/);
  assert.match(css,/\.yahya-assistant-panel\[hidden\]\{display:none!important\}/);
  assert.match(css,/yahyaAssistantSpin/);
  assert.match(js,/close\.addEventListener\('click',closeAssistant\)/);
  assert.match(css,/\.yahya-assistant-fab\.is-idle/);
  assert.match(css,/\.yahya-assistant-fab:active/);
  assert.match(css,/\.yahya-assistant-fab\[aria-expanded="true"\]/);
  assert.match(js,/scheduleIdle/);
  assert.match(js,/button\.classList\.add\('is-idle'\)/);
  assert.match(js,/document\.addEventListener\('pointermove'/);
  // قرار المالك د. يحيى بتاريخ 2026-12-31: إضافة فهم بالذكاء الاصطناعي لحسينة (فهم فقط).
  // لذلك استُبدل منع أي اتصال بهذه الشروط: اتصال واحد فقط، إلى /api/assistant-intent حصرًا، وبالسؤال المحجوب فقط.
  const assistantCalls=js.match(/fetch\([^)]*assistant[^)]*\)/gi)||[];
  assert.equal(assistantCalls.length,1,'exactly one assistant network call');
  assert.match(assistantCalls[0],/^fetch\('\/api\/assistant-intent',\{method:'POST',credentials:'same-origin',/);
  assert.match(assistantCalls[0],/body:JSON\.stringify\(\{q:masked\}\)/,'only the masked question is sent');
  assert.doesNotMatch(js,/https?:\/\/[^'"`\s]*(anthropic|openai)/i,'no external AI endpoint in the browser');
  assert.match(js,/const masked=yahyaAssistantMask\(question,yahyaAssistantMaskNames\(\)\);/);
  const understand=js.slice(js.indexOf('async function yahyaAssistantUnderstand(question){'),js.indexOf('function initYahyaAssistant(){'));
  assert.equal((understand.match(/JSON\.stringify\(/g)||[]).length,1);
  assert.doesNotMatch(understand,/q:question|patients\b|\.phone|\.file|nationalId/,'no raw question or patient fields in the request');
});

test('Yahya assistant exposes the operational topics requested by clinic staff',()=>{
  for(const topic of ['مزامنه','خطة علاج','امر دفع','معمل','وصفه','موعد عاجل','تقييم','احصائيات','استيراد','بحث عن مريض','الوضع الداكن'])assert.match(js,new RegExp(topic));
});
