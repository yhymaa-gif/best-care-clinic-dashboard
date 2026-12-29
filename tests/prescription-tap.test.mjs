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
  assert.match(js, /const SECTION_LABELS=\{analgesic:'مسكنات',mouthwash:'مضمضة',antibiotic:'مضادات حيوية',steroid:'مضادات الالتهاب \(كورتيزون\)'\};/);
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
  assert.match(html, /prescription\.js\?v=20261229-tap3/);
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
