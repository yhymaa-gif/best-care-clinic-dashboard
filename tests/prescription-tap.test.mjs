// الوصفة بالضغط والنموذج الرسمي (طلب د. يحيى 2026-12-29). بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { generatePrescriptionPdf, visualRtl } from '../netlify/functions/lib/prescription-pdf.mjs';
import { __test } from '../netlify/functions/prescriptions.mjs';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const [js, html, css] = await Promise.all(['prescription.js', 'prescription.html', 'prescription.css'].map(read));
const catalog = vm.runInNewContext(`${js.slice(js.indexOf('const CATALOG={'), js.indexOf('const DIAGNOSIS_CHIPS='))};CATALOG`);

test('الأقسام بالترتيب المطلوب: مسكنات ← مضمضة كلورهيكسيدين ← مضادات ← كورتيزون، وكل قالب جاهز مكتمل ومترجم', () => {
  assert.equal(Object.keys(catalog).join(), 'analgesic,mouthwash,antibiotic,steroid');
  assert.match(js, /const SECTION_LABELS=\{analgesic:'مسكنات',mouthwash:'مضمضة ووقاية',antibiotic:'مضادات حيوية',steroid:'مضادات الالتهاب \(كورتيزون\)'\};/);
  const chx = catalog.mouthwash.find(item => item.id === 'chlorhexidine'); assert.equal(chx.defaults.strength, '0.12%'); assert.equal(chx.pairDose['0.2%'], '10 مل');
  assert.ok(catalog.analgesic.some(item => item.id === 'ibuprofen') && catalog.analgesic.some(item => item.id === 'paracetamol'));
  Object.values(catalog).flat().filter(item => item.name).forEach(item => {
    ['strength', 'dose', 'frequency', 'duration'].forEach(field => assert.ok(item.defaults[field], `${item.id}.${field}`));
    [item.defaults.dose, item.defaults.frequency, item.defaults.duration, item.defaults.instructions, ...item.doses, ...item.frequencies, ...item.durations].filter(Boolean).forEach(text => assert.ok(js.includes(`'${text}':'`), `translation for ${text}`));
  });
  Object.keys(catalog).forEach(key => assert.ok(__test.categoryValues.has(key), key));
});

test('القوالب: Augmentin وMetronidazole بخيار افتراضي ظاهر، وPrednisone وDexamethasone كما حدّدها د. يحيى', () => {
  const find = (cat, id) => catalog[cat].find(item => item.id === id);
  const aug = find('antibiotic', 'augmentin'), met = find('antibiotic', 'metronidazole'), pred = find('steroid', 'prednisone-taper'), dex = find('steroid', 'dexamethasone-im');
  assert.equal(aug.defaults.strength, '625 mg'); assert.equal(aug.defaults.frequency, 'كل 8 ساعات'); assert.equal(aug.defaults.duration, '5 أيام');
  // تعليمات وتنبيهات المضادين حسب النشرات: Augmentin مع بداية الوجبة؛ Metronidazole يمنع الكحول ويذكر التداخلات
  assert.equal(aug.defaults.instructions, 'مع بداية الوجبة'); assert.match(aug.defaults.caution, /حساسية البنسلين/); assert.match(aug.defaults.caution, /وارفارين/); assert.match(aug.defaults.caution, /ألوبيورينول/);
  assert.match(met.defaults.instructions, /أثناء الأكل أو بعده/); assert.match(met.defaults.caution, /يُمنع الكحول أثناء العلاج و3 أيام بعده/); assert.match(met.defaults.caution, /الليثيوم/); assert.match(met.defaults.caution, /ديسلفيرام/);
  [aug.defaults.caution, met.defaults.caution].forEach(text => assert.ok(js.includes(`'${text}':'`), 'caution translated'));
  assert.equal(aug.pair['1 g'], 'كل 12 ساعة');
  assert.equal(met.defaults.strength, '500 mg'); assert.equal(met.defaults.frequency, 'كل 8 ساعات');
  assert.equal(pred.name, 'Prednisone Tab'); assert.equal(pred.defaults.strength, '5 mg'); assert.equal(pred.defaults.duration, '4 أيام');
  assert.equal(pred.defaults.instructions, 'اليوم الأول 4 حبات مع بعض · اليوم الثاني 3 حبات مع بعض · اليوم الثالث حبتان مع بعض · اليوم الرابع حبة واحدة');
  assert.equal(dex.defaults.strength, '8 mg'); assert.match(dex.name, /I\.M/);
  // كل قالب جاهز يستوفي الحقول الإلزامية بلا كتابة
  [aug, met, pred, dex].forEach(item => ['dose', 'frequency', 'duration'].forEach(field => assert.ok(item.defaults[field], `${item.id}.${field}`)));
  // كل نص عربي جديد له ترجمة
  [aug, met, pred, dex].flatMap(item => [item.defaults.dose, item.defaults.frequency, item.defaults.duration, item.defaults.instructions, ...item.frequencies, ...item.durations]).filter(Boolean).forEach(text => assert.ok(js.includes(`'${text}':'`), `translation for ${text}`));
});

test('الإدخال بالضغط: أزرار للنوع والعلاج والتركيز والجرعة والتكرار والمدة، والقوائم تبقى مصدر القيمة', () => {
  ['data-rx-category', 'data-rx-drug', 'data-rx-strength', 'data-rx-dose', 'data-rx-frequency', 'data-rx-duration', 'data-rx-diagnosis'].forEach(attr => assert.ok(js.includes(attr), attr));
  assert.match(js, /\$\('medicinePreset'\)\.value=drug\.dataset\.rxDrug;\$\('medicinePreset'\)\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)/);
  assert.match(js, /const linked=activePreset\?\.pair\?\.\[chip\.dataset\.rxStrength\]/);
  assert.match(css, /\.rx-chip\{min-height:46px/); assert.match(css, /\.rx-select-chipped\{position:absolute!important/);
  // تأكيد المراجعة واعتماد الطبيب باقيان إلزاميين
  assert.match(html, /id="medicalReview" type="checkbox" required/); assert.match(html, /id="doctorConfirm" type="checkbox" required/);
  assert.match(html, /prescription\.js\?v=20261229-tap5/);
});

test('النموذج الرسمي: الخادم يقبل «كورتيزون» واسم الطبيب، وPDF يصدر باسم الطبيب ومربع التوقيع', async () => {
  assert.ok(__test.categoryValues.has('steroid'));
  const clean = __test.cleanPrescription({ doctor: 'طبيب تجريبي', patient: { name: 'مريض تجريبي' }, medicines: [{ category: 'steroid', name: 'Prednisone Tab', strength: '5 mg', dose: 'جرعة تنازلية', frequency: 'مرة يوميًا', duration: '4 أيام' }] });
  assert.equal(clean.doctor, 'طبيب تجريبي'); assert.equal(clean.medicines[0].category, 'steroid');
  assert.equal(__test.cleanMedicine({ name: 'X', caution: 'تنبيه تجريبي' }).caution, 'تنبيه تجريبي');
  assert.match(js, /instructions:\$\('medicineInstructions'\)\.value\.trim\(\),\.\.\.\(activeCaution\?\{caution:activeCaution\}:\{\}\)/);
  assert.match(js, /class="print-caution"/);
  const pdf = await generatePrescriptionPdf({ ...clean, diagnosis: 'تشخيص تجريبي', issuedAt: '2026-12-29T18:00:00Z' }, 'ar');
  assert.ok(pdf.length > 3000); assert.match((await read('netlify/functions/lib/prescription-pdf.mjs')), /size:'A5'/); assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  const en = await generatePrescriptionPdf({ ...clean, doctor: '' }, 'en'); assert.equal(en.subarray(0, 5).toString(), '%PDF-');
  assert.match(js, /classList\.toggle\('is-official',Boolean\(data\.doctorConfirmed\)\)/);
  assert.match(css, /\.print-sheet\.is-official \.print-warning\{display:none\}/);
  assert.match(html, /id="printDoctor" class="print-doctor"/);
});

test('PDF العربي: اسم الدواء اللاتيني وتركيزه يبقيان بترتيب القراءة داخل السطر المعكوس', () => {
  assert.equal(visualRtl(['Amoxicillin', '/', 'Clavulanate', '(Augmentin)', '625', 'mg']).join(' '), 'Amoxicillin / Clavulanate (Augmentin) 625 mg');
  assert.equal(visualRtl(['الجرعة:', 'قرص', 'واحد']).join(' '), 'واحد قرص الجرعة:');
  assert.equal(visualRtl(['Prednisone', 'Tab', '5', 'mg', 'جرعة']).join(' '), 'جرعة Prednisone Tab 5 mg');
});

test('الإضافات الأربع: Amoxicillin أولًا، Clindamycin بديل الحساسية، فلورايد 5000، وزر الدواءين معًا — مشروحة ومترجمة', () => {
  const ids = key => catalog[key].map(item => item.id).join();
  assert.equal(ids('antibiotic'), 'amoxicillin,augmentin,metronidazole,clindamycin,amoxicillin-prophylaxis,azithromycin-prophylaxis,custom-antibiotic');
  assert.equal(ids('analgesic'), 'ibuprofen,paracetamol,ibuprofen-paracetamol,custom-analgesic');
  assert.equal(ids('mouthwash'), 'chlorhexidine,fluoride-5000,custom-mouthwash');
  const find = (cat, id) => catalog[cat].find(item => item.id === id);
  const amox = find('antibiotic', 'amoxicillin'), clin = find('antibiotic', 'clindamycin'), fl = find('mouthwash', 'fluoride-5000'), combo = find('analgesic', 'ibuprofen-paracetamol');
  assert.equal(amox.defaults.strength, '500 mg'); assert.equal(amox.defaults.frequency, 'كل 8 ساعات'); assert.match(amox.defaults.caution, /حساسية البنسلين/);
  assert.equal(clin.defaults.strength, '300 mg'); assert.equal(clin.defaults.frequency, 'كل 6 ساعات'); assert.equal(clin.defaults.instructions, 'مع كوب ماء كامل'); assert.match(clin.defaults.caution, /إسهال شديد/);
  assert.equal(fl.defaults.frequency, 'مرة يوميًا قبل النوم'); assert.match(fl.defaults.instructions, /30 دقيقة/); assert.match(fl.defaults.caution, /لا يُبلع/); assert.match(fl.defaults.caution, /دون 6 سنوات/);
  assert.deepEqual([...combo.combo], ['ibuprofen', 'paracetamol']); assert.ok(!combo.name);
  // كل علاج جاهز مشروح بسطر «متى يُستخدم»، والشرح والتنبيه مترجمان، والخادم يحفظ التنبيه كاملًا
  Object.values(catalog).flat().filter(item => item.name || item.combo).forEach(item => { assert.ok(item.use, `${item.id}.use`); assert.ok(js.includes(`'${item.use}':'`), `use translated ${item.id}`); });
  [amox, clin, fl].forEach(item => { assert.ok(js.includes(`'${item.defaults.caution}':'`), `caution translated ${item.id}`); assert.equal(__test.cleanMedicine({ name: item.name, caution: item.defaults.caution }).caution, item.defaults.caution); assert.equal(__test.cleanMedicine({ name: item.name, instructions: item.defaults.instructions }).instructions, item.defaults.instructions); });
  assert.match(js, /if\(preset\?\.combo\)\{addCombo\(category,preset\);return\}/);
  assert.match(js, /selectedMedicines\.some\(medicine=>medicine\.template===id\)/);
  assert.match(js, /class=\\?"rx-use\\?"/); assert.match(css, /\.rx-use\{/);
});

test('الدخول من الاحتياج: كل حالة تعرض علاجاتها فقط، وكل علاج موجود ومشروح ومترجم', () => {
  const needs = vm.runInNewContext(`${js.slice(js.indexOf('const NEEDS=['), js.indexOf('const DIAGNOSIS_CHIPS='))};NEEDS`);
  const of = id => needs.find(item => item.id === id).items.map(([, drug]) => drug).join();
  assert.equal(of('penicillin-allergy'), 'clindamycin,metronidazole');
  assert.equal(of('pain-severe'), 'ibuprofen-paracetamol,ibuprofen');
  assert.equal(of('infection'), 'amoxicillin,augmentin,metronidazole');
  // حالة حساسية البنسلين لا تعرض أي دواء من فصيلة البنسلين
  needs.find(item => item.id === 'penicillin-allergy').items.forEach(([key, id]) => assert.doesNotMatch(catalog[key].find(item => item.id === id).defaults.caution || '', /لا يُستخدم مع حساسية البنسلين/));
  needs.forEach(need => { assert.ok(js.includes(`'${need.label}':'`), `need translated ${need.id}`); need.items.forEach(([key, id]) => { const item = catalog[key].find(entry => entry.id === id); assert.ok(item && item.use, `${need.id} → ${id}`); }); });
  // كل علاج جاهز مربوط بحالة واحدة على الأقل
  const linked = new Set(needs.flatMap(need => need.items.map(([, id]) => id)));
  Object.values(catalog).flat().filter(item => item.name || item.combo).forEach(item => assert.ok(linked.has(item.id), `unlinked ${item.id}`));
  assert.match(js, /if\(need\)\{activeNeed=activeNeed===need\.dataset\.rxNeed\?'':need\.dataset\.rxNeed;/);
  assert.match(js, /if\(drug\.dataset\.rxIn\)\{\$\('medicineCategory'\)\.value=drug\.dataset\.rxIn;updatePresetList\(\)\}/);
});

test('الجرعة الوقائية: حالة مستقلة فيها Amoxicillin 2 g جرعة واحدة قبل الإجراء وبديل لحساسية البنسلين', () => {
  const needs = vm.runInNewContext(`${js.slice(js.indexOf('const NEEDS=['), js.indexOf('const DIAGNOSIS_CHIPS='))};NEEDS`);
  assert.equal(needs.find(item => item.id === 'prophylaxis').items.map(([, id]) => id).join(), 'amoxicillin-prophylaxis,azithromycin-prophylaxis');
  const find = id => catalog.antibiotic.find(item => item.id === id), amox = find('amoxicillin-prophylaxis'), azi = find('azithromycin-prophylaxis');
  assert.equal(amox.defaults.strength, '2 g'); assert.equal(amox.defaults.frequency, 'مرة واحدة قبل الإجراء بـ 30 إلى 60 دقيقة'); assert.equal(amox.defaults.duration, 'مرة واحدة'); assert.match(amox.defaults.caution, /حساسية البنسلين/);
  assert.equal(azi.defaults.strength, '500 mg'); assert.equal(azi.defaults.duration, 'مرة واحدة'); assert.ok(!azi.defaults.caution);
  assert.match(amox.use, /عالية الخطورة فقط/);
  [amox.label, azi.label].forEach(text => assert.ok(js.includes(`'${text}':'`), `label translated ${text}`));
});
