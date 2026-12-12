export const QUICK_ALIASES = Object.freeze({
  examination: ['Exam', 'Examination', 'Checkup', 'Check up', 'Consult', 'Consultation'],
  'cosmetic-filling': ['Filling', 'Composite', 'Composite Filling', 'Restoration', 'Resto'],
  'post-rct-filling': ['Post RCT Filling', 'Post Endo Filling', 'Core Filling'],
  'root-canal': ['RCT', 'Root Canal', 'Root Canal Treatment', 'Endo', 'Endodontic Treatment'],
  'root-canal-retreatment': ['Re-RCT', 'Re RCT', 'Retreatment', 'Endo Retreatment', 'Root Canal Retreatment'],
  'cleaning-standard': ['Cleaning', 'Scaling', 'Scale and Polish', 'S&P', 'Prophy'],
  'cleaning-gbt': ['GBT', 'GBT Cleaning', 'Airflow Cleaning'],
  'periodontal-treatment': ['Perio', 'Perio Treatment', 'Periodontal Treatment', 'SRP'],
  'smile-analysis': ['Smile Analysis', 'Smile Assessment'],
  extraction: ['Extraction', 'EXT', 'Extract', 'Exo'],
  'bone-graft': ['Bone Graft', 'Graft', 'BG'],
  'sinus-lift': ['Sinus Lift', 'SL'],
  'cbct-scan': ['CBCT', 'CBCT Scan', '3D Xray', '3D X-ray'],
  'implant-surgery': ['Implant', 'Implant Placement', 'Implant Surgery', 'Fixture', 'Fixture Placement'],
  'implant-uncovering': ['Implant Uncovering', 'Uncover Implant', 'Implant Exposure'],
  'healing-abutment': ['Healing Abutment', 'Healing Cap', 'HA'],
  'remove-post': ['Post Removal', 'Remove Post'],
  'place-post': ['Post', 'Core', 'Place Post', 'Post Core', 'Post & Core', 'P&C'],
  'remove-crown': ['Crown Removal', 'CR', 'Remove Crown'],
  'recement-crown': ['Recement Crown', 'Crown Recement', 'Recement-crown', 'Crown Recementation'],
  'ceramic-crown': ['Crown', 'Crowns', 'Ceramic Crown', 'Zirconia Crown', 'Emax Crown'],
  'ceramic-veneer': ['Veneer', 'Veneers', 'Ceramic Veneer', 'Emax Veneer'],
  'implant-impression': ['Implant Impression', 'Implant Scan', 'Digital Implant Scan'],
  'implant-temporary': ['Temp Crown', 'Implant Temporary', 'Temporary Implant Crown'],
  'implant-prosthetic-abutment': ['Abutment', 'Implant Abutment', 'Prosthetic Abutment'],
  'implant-crown': ['Implant Crown', 'Final Implant Crown', 'Implant Restoration'],
  temporary: ['Temporary', 'Temp', 'Temp Crown', 'Temporary Crown', 'Provisional'],
  'smile-design': ['Smile Design', 'DSD', 'Digital Smile Design'],
  'whitening-trays': ['Whitening Trays', 'Bleaching Trays', 'Home Bleaching'],
  'removable-denture': ['Denture', 'Removable Denture', 'RPD', 'Partial Denture', 'Complete Denture'],
  'night-guard': ['Night Guard', 'Occlusal Guard', 'Bite Guard'],
  'ortho-referral': ['Ortho', 'Ortho Referral', 'Orthodontic Referral'],
  'prosthesis-old-implant': ['Old Implant Crown', 'Prosthesis on Existing Implant', 'Existing Implant Crown'],
  'implant-removal': ['Implant Removal', 'Remove Implant', 'Explant'],
  'fix-previous-procedure': ['Fix Previous', 'Previous Procedure Fix']
});

export const ENGLISH_NAMES = Object.freeze({
  examination: 'Examination', 'cosmetic-filling': 'Cosmetic filling', 'post-rct-filling': 'Post-root-canal filling',
  'root-canal': 'Root canal treatment', 'root-canal-retreatment': 'Root canal retreatment',
  'cleaning-standard': 'Standard dental cleaning', 'cleaning-gbt': 'GBT dental cleaning',
  'periodontal-treatment': 'Periodontal treatment and tissue preparation', 'smile-analysis': 'Smile analysis',
  extraction: 'Tooth extraction', 'bone-graft': 'Bone graft', 'sinus-lift': 'Sinus lift', 'cbct-scan': 'CBCT scan',
  'implant-surgery': 'Dental implant — surgical stage', 'implant-uncovering': 'Implant uncovering',
  'healing-abutment': 'Healing abutment placement', 'remove-post': 'Post removal', 'place-post': 'Post placement',
  'remove-crown': 'Crown removal', 'recement-crown': 'Crown recementation', 'ceramic-crown': 'Ceramic crown',
  'ceramic-veneer': 'Ceramic veneer', 'implant-impression': 'Implant impression or digital scan',
  'implant-temporary': 'Temporary implant restoration', 'implant-prosthetic-abutment': 'Implant prosthetic abutment',
  'implant-crown': 'Final implant restoration', temporary: 'Temporary restoration',
  'smile-design': 'Smile design', 'whitening-trays': 'Whitening trays', 'removable-denture': 'Removable denture',
  'night-guard': 'Night guard', 'ortho-referral': 'Orthodontic referral', 'prosthesis-old-implant': 'Prosthesis on an existing implant',
  'implant-removal': 'Implant removal', 'fix-previous-procedure': 'Fix a previous procedure', other: 'Other procedure'
});

const DEFAULT_ROWS = [
  ['examination', 'الكشف', 'initial'],
  ['cosmetic-filling', 'حشوة تجميلية', 'initial'],
  ['post-rct-filling', 'حشوة تجميلية بعد علاج العصب', 'initial'],
  ['root-canal', 'علاج عصب', 'initial'],
  ['root-canal-retreatment', 'إعادة علاج عصب', 'initial'],
  ['cleaning-standard', 'تنظيف أسنان عادي', 'initial'],
  ['cleaning-gbt', 'تنظيف أسنان GBT', 'initial'],
  ['periodontal-treatment', 'معالجة اللثة وتهيئة الأنسجة', 'initial'],
  ['smile-analysis', 'تحليل ابتسامة', 'initial'],
  ['extraction', 'خلع الأسنان', 'implant'],
  ['bone-graft', 'تطعيم عظمي', 'implant'],
  ['sinus-lift', 'رفع الجيب الأنفي', 'implant'],
  ['cbct-scan', 'أشعة مقطعية', 'implant'],
  ['implant-surgery', 'زراعة — الجزء الجراحي', 'implant'],
  ['implant-uncovering', 'كشف الزراعة', 'implant'],
  ['healing-abutment', 'تركيب دعامة الالتئام', 'implant'],
  ['remove-post', 'إزالة وتد', 'initial'],
  ['place-post', 'تركيب وتد', 'initial'],
  ['remove-crown', 'إزالة تاج', 'initial'],
  ['recement-crown', 'إعادة تثبيت تاج', 'initial'],
  ['ceramic-crown', 'تركيب سيراميك تاج', 'prosthetic'],
  ['ceramic-veneer', 'تركيب سيراميك فينير', 'prosthetic'],
  ['implant-impression', 'طبعة أو مسح رقمي للزراعة', 'prosthetic'],
  ['implant-temporary', 'تركيبة مؤقتة على الزراعة', 'prosthetic'],
  ['implant-prosthetic-abutment', 'دعامة زراعة للتركيب', 'prosthetic'],
  ['implant-crown', 'تركيبة زراعة نهائية', 'prosthetic'],
  ['temporary', 'تركيب مؤقت', 'prosthetic'],
  ['smile-design', 'تصميم ابتسامة', 'initial'],
  // قالب التبييض «فوق وتحت» وحدة واحدة: 1000 قبل الخصم و600 بعده (السعر الافتراضي فقط؛ القوائم المحفوظة لا تتغير)
  ['whitening-trays', 'قوالب تبييض', 'prosthetic', 1000, 600],
  // إجراءات تعرضها شاشة الممرضة؛ بلا سعر افتراضي حتى تحدده الإدارة
  ['removable-denture', 'طقم متحرك', 'prosthetic'],
  ['night-guard', 'قالب حماية العضة', 'prosthetic'],
  ['ortho-referral', 'تحويل للتقويم', 'initial'],
  ['prosthesis-old-implant', 'تركيبة على زرعة قديمة', 'prosthetic'],
  ['implant-removal', 'إزالة زرعة', 'implant'],
  ['fix-previous-procedure', 'حل مشكلة إجراء سابق', 'initial'],
  ['other', 'إجراء آخر', 'all']
];

// رموز تستخدمها شاشة الخطة السريعة؛ تُضاف لأي قائمة عيادة محفوظة تفتقدها (دون تغيير بنودها أو أسعارها)
export const QUICK_PLAN_REQUIRED_IDS = Object.freeze(['removable-denture', 'night-guard', 'ortho-referral', 'prosthesis-old-implant', 'implant-removal', 'fix-previous-procedure']);

export const DEFAULT_CATALOG_ITEMS = Object.freeze(DEFAULT_ROWS.map(([id, name, category, beforePrice = '', afterPrice = '']) => Object.freeze({
  id,
  name,
  nameEn: ENGLISH_NAMES[id] || '',
  category,
  status: 'active',
  beforePrice,
  afterPrice,
  aliases: Object.freeze([...(QUICK_ALIASES[id] || [])])
})));

// يضيف البنود المطلوبة الناقصة فقط إلى نهاية قائمة محفوظة؛ البند الموجود (ولو كان موقوفًا) يبقى كما هو بسعره.
export function withRequiredCatalogItems(items) {
  const list = Array.isArray(items) ? items : [];
  const have = new Set(list.map(item => String(item?.id || '').toLowerCase()));
  const missing = DEFAULT_CATALOG_ITEMS.filter(item => QUICK_PLAN_REQUIRED_IDS.includes(item.id) && !have.has(item.id));
  return missing.length ? [...list, ...missing.map(item => ({ ...item, aliases: [...item.aliases] }))] : list;
}
