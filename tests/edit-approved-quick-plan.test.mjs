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
test('تعديل أسهل: عناوين السن والإجراء، زر حذف واضح، إخفاء رقم الترتيب، وشريط حفظ ثابت',async()=>{
  const js=await read('quick-plan-review.js'),css=await read('quick-plan-review.css'),html=await read('quick-plan-review.html');
  assert.match(js,/<label class="field-cap tooth-cap"><span>\$\{L\('السن','Tooth'\)\}<\/span>/);
  assert.match(js,/<span class="field-cap-text">\$\{L\('الإجراء','Procedure'\)\}<\/span>/);
  assert.match(js,/class="item-delete" data-review-delete[^`]*>🗑 \$\{L\('حذف','Delete'\)\}<\/button>/);
  assert.match(css,/\.review-editor \.card-actions \.move-select\{display:none!important\}/);
  assert.match(css,/\.review-editor \.editor-actions\{position:sticky;bottom:0/);
  assert.match(html,/data-en="\+ ADD PROCEDURE">\+ إضافة إجراء/);
});
test('شاشة العيادة: تحويل الحالة الاحتياطي يعطي الاسم الأول فقط ويحسب التأخير',async()=>{
  const src=await read('waiting-display.js');
  const body=src.slice(src.indexOf('  const firstName = value =>'),src.indexOf("  function displayItemsFromState"))+src.slice(src.indexOf('  function displayItemsFromState'),src.indexOf('    }).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 60);\n  }')+'    }).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 60);\n  }'.length);
  const fn=new Function(`${body}\nreturn displayItemsFromState;`)();
  const items=fn({patients:[{name:'عبد الله مريض تجريبي',file:'90001',phone:'0500000000',start:'09:00',end:'09:30',status:'waiting'},{name:'سارة تجريبية',start:'08:00',end:'08:30',status:'done',arrivedAt:1000,completedAt:1000+20*60000}]},'2026-01-01');
  assert.deepEqual(items.map(i=>[i.first,i.time,i.status,i.visitMinutes]),[['سارة','08:00','done',20],['عبد الله','09:00','late',0]]);
  assert.ok(items.every(i=>!('file' in i)&&!('phone' in i)));
});
