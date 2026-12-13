// طلب المالك 2026-12-13: تعديل الخطة السريعة حتى بعد الاعتماد (مثل تعديل إجراء)، بزر ظاهر في صفحة المراجعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=n=>readFile(new URL(`../${n}`,import.meta.url),'utf8');
test('صفحة المراجعة: المعتمدة قابلة للتعديل والمكتملة لا، وزر «تعديل الخطة» يفتح قسم البنود',async()=>{
  const js=await read('quick-plan-review.js'),css=await read('quick-plan-review.css');
  assert.match(js,/const canEditStatus=status=>status==='pending_review'\|\|status==='approved';/);
  const canEditStatus=status=>status==='pending_review'||status==='approved';
  assert.equal(canEditStatus('approved'),true);assert.equal(canEditStatus('completed'),false);assert.equal(canEditStatus('cancelled'),false);
  assert.match(js,/const editable=canEditStatus\(active\?\.status\)/);
  assert.match(js,/const pending=canEditStatus\(active\.status\),awaiting=active\.status==='pending_review'/);
  assert.match(js,/canApprove=awaiting&&/);
  assert.match(js,/btn\.dataset\.en='✏️ EDIT PLAN';btn\.textContent='✏️ تعديل الخطة'/);
  assert.match(js,/fold\.open=true;fold\.scrollIntoView/);
  assert.match(js,/btn2\.textContent='✏️ تعديل الخطة';save\.before\(btn2\)/);
  assert.match(js,/\$\('editPlanBtn'\)\.hidden=!pending/);
  assert.match(css,/\.edit-plan-btn\{min-height:44px/);
  const html=await read('quick-plan-review.html');assert.match(html,/✏️ تعديل بنود الخطة/);
  assert.match(css,/\.edit-plan-btn\{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #2a9d8f!important;background:#2a9d8f!important/);
});
