/* مساعد الأسئلة في صفحة الحجز (طلب د. يحيى 2026-12-26).
   ردود جاهزة معتمدة من د. يحيى، تُختار بالأزرار أو بمطابقة الكلمات. لا يُحفظ أي سؤال يكتبه المريض.
   فهم السؤال الحر (طلب د. يحيى 2026-12-30): إذا لم تطابق الكلمات أي موضوع يُرسل نص السؤال فقط إلى /api/booking-assistant،
   فيعيد الخادم معرّف موضوع من هذا البنك أو لا شيء. الجواب المعروض يبقى النص المعتمد هنا؛ النموذج لا يكتب للمريض. أي سعر هنا «يبدأ من» كما زوّدنا به د. يحيى في 2026-12-26. */
(() => {
  const PHONE = '+966557352255', PHONE_SHOWN = '055 735 2255';
  const $ = id => document.getElementById(id);
  const en = () => document.documentElement.lang === 'en';
  const T = pair => pair[en() ? 1 : 0];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  /* توحيد الكتابة العربية حتى تتطابق «اسعار/أسعار/الاسعار» و«موعد/مواعيد» */
  const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064Aa-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/(^| )(?:لل|ال|وال|بال)(?=[\u0621-\u064A]{3,})/g, '$1');

  const FINAL = ['السعر النهائي يتحدد بعد الفحص.', 'The final price is set after the examination.'];
  const TOPICS = {
    start: { q: ['القائمة', 'Menu'], a: ['هلا والله 👋 أنا مساعد عيادة د. يحيى هادي. اختر موضوعك أو اكتب سؤالك باختصار.', 'Hello 👋 I am the assistant for Dr. Yahya Hadi’s clinic. Pick a topic or type a short question.'], next: ['prices', 'appointments', 'procedures', 'payment', 'location'] },

    prices: { q: ['💰 الأسعار', '💰 Prices'], k: ['سعر', 'اسعار', 'بكم', 'كم', 'تكلفه', 'يكلف', 'price', 'cost', 'how much'], a: ['أي إجراء تبي تعرف سعره؟', 'Which procedure would you like the price for?'], next: ['p_exam', 'p_filling', 'p_rct', 'p_rerct', 'p_crown', 'p_veneer', 'p_whitening', 'offers'] },
    offers: { q: ['العروض والخصومات', 'Offers and discounts'], k: ['عرض', 'عروض', 'خصم', 'خصومات', 'تخفيض', 'تخفيضات', 'كوبون', 'offer', 'offers', 'discount', 'promo'], a: ['تابع حسابات العيادة وتأكد بنفسك.', 'Follow the clinic’s accounts and check for yourself.'], next: ['prices'] },
    p_exam: { q: ['الكشف والاستشارة', 'Examination / consultation'], k: ['كشف', 'كشفيه', 'استشاره', 'فحص', 'exam', 'consultation', 'check'], a: ['الكشف والاستشارة 150 ريال في غير أوقات العروض.', 'Examination / consultation is SAR 150 outside offer periods.'], act: ['book'], next: ['prices'] },
    p_filling: { q: ['حشوة تجميلية', 'Cosmetic filling'], k: ['حشوه', 'حشو', 'حشوات', 'تسوس', 'filling'], a: ['الحشوة التجميلية تبدأ من 450 ريال للسن.', 'A cosmetic filling starts from SAR 450 per tooth.'], note: FINAL, act: ['book'], next: ['prices'] },
    p_rct: { q: ['علاج عصب', 'Root canal'], k: ['عصب', 'سحب عصب', 'جذور', 'root canal', 'rct'], a: ['علاج العصب يبدأ من 1000 ريال، ويحتاج غالبًا جلسة إلى جلستين.', 'Root canal treatment starts from SAR 1,000 and usually takes one to two sessions.'], note: FINAL, act: ['book'], next: ['prices', 'aftercare'] },
    p_rerct: { q: ['إعادة علاج عصب', 'Root canal retreatment'], k: ['اعاده علاج', 'اعاده عصب', 'اعاده', 'retreatment'], a: ['إعادة علاج العصب تبدأ من 1100 ريال.', 'Root canal retreatment starts from SAR 1,100.'], note: FINAL, act: ['book'], next: ['prices'] },
    p_crown: { q: ['تاج خزفي', 'Ceramic crown'], k: ['تاج', 'تيجان', 'تلبيس', 'تلبيسه', 'تركيبه', 'تركيبات', 'زيركون', 'crown'], a: ['التاج الخزفي يبدأ من 1650 ريال للسن.', 'A ceramic crown starts from SAR 1,650 per tooth.'], note: FINAL, act: ['book'], next: ['prices', 'duration'] },
    p_veneer: { q: ['عدسات (فينير)', 'Veneers'], k: ['عدسه', 'عدسات', 'فينير', 'ابتسامه', 'هوليود', 'veneer', 'veneers', 'smile'], a: ['العدسة (الفينير) تبدأ من 2000 ريال للسن.', 'A veneer starts from SAR 2,000 per tooth.'], note: FINAL, act: ['book'], next: ['prices', 'duration'] },
    p_whitening: { q: ['تبييض الأسنان', 'Whitening'], k: ['تبييض', 'تبيض', 'قوالب', 'whitening', 'bleaching'], a: ['نقدّم قوالب التبييض المنزلي، وتبدأ من 500 ريال.', 'We offer home whitening trays, starting from SAR 500.'], act: ['book'], next: ['prices'] },

    appointments: { q: ['📅 المواعيد', '📅 Appointments'], k: ['موعد', 'مواعيد', 'حجز', 'احجز', 'appointment', 'book', 'booking'], a: ['وش تبي تعرف عن المواعيد؟', 'What would you like to know about appointments?'], next: ['hours', 'howbook', 'confirm', 'urgent', 'cancel', 'otherdays'] },
    hours: { q: ['أيام ووقت الدكتور', 'Days and hours'], k: ['دوام', 'وقت', 'اوقات', 'ساعه', 'متي', 'ايام', 'يوم', 'مفتوح', 'hours', 'open', 'when', 'days'], a: ['د. يحيى متواجد من الأحد إلى الأربعاء، من 5 عصرًا حتى 10 مساءً.', 'Dr. Yahya is available Sunday to Wednesday, 5 pm to 10 pm.'], act: ['book'], next: ['appointments'] },
    howbook: { q: ['كيف أحجز؟', 'How do I book?'], k: ['كيف احجز', 'طريقه الحجز', 'how to book'], a: ['من هذي الصفحة: اختر الخدمة، ثم اليوم اللي يناسبك، واكتب اسمك وجوالك. اختيارك مبدئي والاستقبال يأكد معك اليوم والوقت.', 'On this page: choose the service, then a preferred day, and enter your name and mobile. Your choice is preliminary; reception confirms the day and time.'], act: ['book'], next: ['appointments'] },
    confirm: { q: ['متى يتأكد موعدي؟', 'When is it confirmed?'], k: ['تاكيد', 'يتاكد', 'يتواصلون', 'يردون', 'confirm', 'confirmed'], a: ['بعد إرسال الطلب يتواصل معك الاستقبال خلال ساعات العمل لتأكيد الموعد.', 'After you send the request, reception contacts you during working hours to confirm.'], act: ['book'], next: ['appointments'] },
    urgent: { q: ['حالة عاجلة أو ألم', 'Urgent case or pain'], k: ['عاجل', 'طارئ', 'طوارئ', 'الم', 'وجع', 'يوجعني', 'مستعجل', 'urgent', 'emergency', 'pain'], a: ['سلامتك 🌷 في الحالات العاجلة اتصل بالعيادة مباشرة عشان نخدمك بأسرع وقت.', 'Get well soon 🌷 For urgent cases please call the clinic directly so we can help you quickly.'], act: ['call', 'wa'], next: ['appointments'] },
    cancel: { q: ['تأجيل أو إلغاء الموعد', 'Reschedule or cancel'], k: ['تاجيل', 'اجل', 'الغاء', 'الغي', 'تغيير الموعد', 'cancel', 'reschedule', 'postpone'], a: ['تقدر تأجل أو تلغي موعدك في أي وقت برسالة واتساب للعيادة.', 'You can reschedule or cancel at any time with a WhatsApp message to the clinic.'], act: ['wa'], next: ['appointments'] },
    otherdays: { q: ['أيام أخرى (الخميس/السبت)', 'Other days (Thu/Sat)'], k: ['خميس', 'جمعه', 'سبت', 'صباح', 'الصبح', 'thursday', 'friday', 'saturday', 'morning'], a: ['هذا الحجز خاص بالدكتور يحيى فقط، ومواعيده من الأحد إلى الأربعاء من 5 عصرًا حتى 10 مساءً.', 'This booking is for Dr. Yahya only; his clinic runs Sunday to Wednesday, 5 pm to 10 pm.'], act: ['book'], next: ['appointments'] },

    procedures: { q: ['🦷 الإجراءات', '🦷 Procedures'], k: ['اجراء', 'اجراءات', 'خدمات', 'خدمه', 'procedure', 'service', 'services'], a: ['عن أي إجراء تسأل؟', 'Which procedure are you asking about?'], next: ['sessions', 'duration', 'whitening_info', 'children', 'referred', 'followup', 'aftercare'] },
    sessions: { q: ['كم جلسة لعلاج العصب؟', 'Root canal sessions'], k: ['جلسه', 'جلسات', 'كم جلسه', 'sessions'], a: ['علاج العصب يحتاج غالبًا جلسة إلى جلستين.', 'Root canal treatment usually takes one to two sessions.'], act: ['book'], next: ['procedures', 'p_rct'] },
    duration: { q: ['مدة العدسات والتيجان', 'Veneers / crowns duration'], k: ['مده', 'كم تاخذ', 'كم ياخذ', 'كم يوم', 'متي تجهز', 'how long', 'duration'], a: ['الوقت المتوقع يتحدد في جلسة الخطة العلاجية حسب عدد الأسنان ونوع العدسات.', 'The expected time is set in the treatment-plan session, depending on the number of teeth and the veneer type.'], act: ['book'], next: ['procedures'] },
    whitening_info: { q: ['التبييض', 'Whitening'], a: ['نقدّم قوالب التبييض المنزلي، وتبدأ من 500 ريال.', 'We offer home whitening trays, starting from SAR 500.'], act: ['book'], next: ['procedures'] },
    children: { q: ['هل تستقبلون الأطفال؟', 'Do you see children?'], k: ['طفل', 'اطفال', 'ولدي', 'بنتي', 'عمره', 'عمرها', 'child', 'children', 'kids'], a: ['د. يحيى يستقبل من عمر 12 سنة وفوق.', 'Dr. Yahya sees patients aged 12 and above.'], act: ['book'], next: ['procedures'] },
    referred: { q: ['زراعة، تقويم، تنظيف', 'Implants, braces, cleaning'], k: ['زراعه', 'زرعه', 'تقويم', 'تنظيف', 'لثه', 'جير', 'implant', 'implants', 'braces', 'ortho', 'cleaning', 'gum'], a: ['الزراعة والتقويم وتنظيف وعلاج اللثة وأسنان الأطفال ما يقدمها د. يحيى، وتُحوَّل للطبيب المختص عن طريق الاستقبال.', 'Implants, orthodontics, cleaning / gum treatment and paediatric dentistry are not provided by Dr. Yahya; reception refers you to the right specialist.'], act: ['call', 'wa'], next: ['procedures'] },
    followup: { q: ['الضمان والمتابعة', 'Warranty and follow-up'], k: ['ضمان', 'مضمون', 'متابعه', 'طاحت', 'انكسرت', 'warranty', 'guarantee', 'follow up'], a: ['المريض يتابع مع الطبيب نفسه لحل أي إشكالية تخص العلاج المقدَّم.', 'You follow up with the same dentist to resolve any issue with the treatment provided.'], act: ['wa'], next: ['procedures'] },
    aftercare: { q: ['تعليمات بعد علاج العصب', 'After a root canal'], k: ['بعد العصب', 'بعد العلاج', 'تعليمات', 'ورم', 'انتفاخ', 'مضاد', 'دواء', 'مسكن', 'نزيف', 'حراره', 'swelling', 'antibiotic', 'medicine', 'after', 'bleeding', 'fever'], a: ['تعليمات عامة: لا تاكل لين يروح أثر البنج، وتجنّب المضغ القوي على السن لين تتركب الحشوة أو التاج النهائي، ونظّف أسنانك كالعادة. ألم خفيف أول الأيام متوقع. إذا فيه ورم أو ألم شديد أو حرارة اتصل بالعيادة. الأدوية يحددها الطبيب فقط.', 'General guidance: do not eat until the numbness wears off, avoid hard chewing on the tooth until the final filling or crown is placed, and keep brushing as usual. Mild pain in the first days is expected. If there is swelling, severe pain or fever, call the clinic. Medication is decided by the dentist only.'], act: ['call', 'wa'], next: ['procedures'] },

    payment: { q: ['💳 الدفع والتأمين', '💳 Payment and insurance'], k: ['دفع', 'ادفع', 'طرق الدفع', 'payment', 'pay'], a: ['وش تبي تعرف؟', 'What would you like to know?'], next: ['pay_methods', 'installments', 'insurance'] },
    pay_methods: { q: ['طرق الدفع', 'Payment methods'], k: ['نقد', 'كاش', 'مدي', 'فيزا', 'بطاقه', 'شبكه', 'تحويل', 'cash', 'card', 'visa', 'mada', 'transfer'], a: ['نقبل: نقدًا، مدى والبطاقات الائتمانية، التحويل البنكي، والتقسيط عبر تابي وتمارا.', 'We accept cash, mada and credit cards, bank transfer, and instalments through Tabby and Tamara.'], act: ['book'], next: ['payment'] },
    installments: { q: ['التقسيط', 'Instalments'], k: ['تقسيط', 'اقساط', 'قسط', 'تابي', 'تمارا', 'installment', 'instalment', 'tabby', 'tamara'], a: ['نعم، التقسيط متاح عبر تابي وتمارا.', 'Yes, instalments are available through Tabby and Tamara.'], act: ['book'], next: ['payment'] },
    insurance: { q: ['التأمين الطبي', 'Medical insurance'], k: ['تامين', 'التامين', 'بوبا', 'التعاونيه', 'insurance'], a: ['المريض يدفع في العيادة ونعطيه فاتورة يطالب بها شركة التأمين.', 'You pay at the clinic and we give you an invoice to claim from your insurer.'], act: ['book'], next: ['payment'] },

    location: { q: ['📍 الموقع والتواصل', '📍 Location and contact'], k: ['موقع', 'وين', 'فين', 'عنوان', 'لوكيشن', 'خريطه', 'location', 'where', 'address', 'map'], a: ['عيادات أفضل عناية الاستشارية للأسنان في أبها. اضغط «الموقع» للخريطة.', 'Best Care Consultant Dental Clinics, Abha. Tap “Map” for directions.'], act: ['map', 'call', 'wa'], next: ['otherclinic'] },
    contact: { q: ['رقم التواصل', 'Contact number'], k: ['رقم', 'جوال', 'اتصال', 'اتصل', 'واتس', 'واتساب', 'تواصل', 'phone', 'number', 'call', 'whatsapp', 'contact'], a: [`للتواصل: ${PHONE_SHOWN} (اتصال وواتساب).`, `Contact: ${PHONE_SHOWN} (call and WhatsApp).`], act: ['call', 'wa'], next: ['start'] },
    otherclinic: { q: ['هل يعمل الدكتور بعيادة أخرى؟', 'Does the doctor work elsewhere?'], k: ['عياده اخري', 'عياده ثانيه', 'مكان ثاني', 'فرع', 'another clinic', 'other clinic', 'branch'], a: ['لا، د. يحيى يستقبل مراجعيه الخاصين في عيادات أفضل عناية فقط.', 'No. Dr. Yahya sees his private patients at Best Care Clinics only.'], act: ['book'], next: ['location'] },
    doctor: { q: ['من هو د. يحيى؟', 'Who is Dr. Yahya?'], k: ['الدكتور', 'دكتور', 'يحيي', 'استشاري', 'تخصص', 'doctor', 'yahya', 'specialty'], a: ['د. يحيى هادي، استشاري إصلاح وتجميل الأسنان.', 'Dr. Yahya Hadi, consultant in restorative and cosmetic dentistry.'], act: ['book'], next: ['start'] },
    thanks: { q: ['شكرًا', 'Thanks'], k: ['شكرا', 'مشكور', 'يعطيك العافيه', 'thanks', 'thank you'], a: ['العفو، حيّاك الله 🌷', 'You are welcome 🌷'], next: ['start'] },
    fallback: { q: ['سؤال آخر', 'Something else'], a: ['ما لقيت جواب أكيد لسؤالك. اختر من المواضيع، أو تواصل مع العيادة ونخدمك.', 'I could not find a sure answer. Pick a topic, or contact the clinic and we will help.'], act: ['call', 'wa'], next: ['prices', 'appointments', 'procedures', 'payment', 'location'] }
  };
  const INDEX = Object.entries(TOPICS).filter(([, t]) => t.k).map(([id, t]) => [id, [...new Set(t.k.map(norm))]]);
  const MENUS = new Set(['prices', 'appointments', 'procedures', 'payment']);

  /* أفضل تطابق بالكلمات؛ عند التعادل تُعرض المواضيع المتقاربة كاختيارات */
  function match(text) {
    const q = ` ${norm(text)} `;
    if (q.trim().length < 2) return [];
    let scored = INDEX.map(([id, keys]) => [id, keys.reduce((sum, key) => sum + (q.includes(key.includes(' ') ? key : ` ${key}`) ? key.length + (key.includes(' ') ? 4 : 0) : 0), 0)]).filter(([, score]) => score > 0).sort((x, y) => y[1] - x[1]);
    if (!scored.length) return [];
    /* «بكم الحشوة» يطابق قائمة الأسعار والحشوة معًا: الجواب المحدد يغلب القائمة */
    if (scored.some(([id]) => !MENUS.has(id))) scored = scored.filter(([id]) => !MENUS.has(id));
    return scored.filter(([, score]) => score >= scored[0][1] * 0.6).slice(0, 4).map(([id]) => id);
  }

  let log, panel, fab, input;
  const ACTIONS = {
    book: () => { const b = el('button', 'ba-act', T(['احجز الآن', 'Book now'])); b.type = 'button'; b.addEventListener('click', () => { close(); document.getElementById('requestForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); return b; },
    call: () => { const a = el('a', 'ba-act', T(['📞 اتصال', '📞 Call'])); a.href = `tel:${PHONE}`; return a; },
    wa: () => { const a = el('a', 'ba-act', T(['واتساب', 'WhatsApp'])); a.href = `https://wa.me/${PHONE.slice(1)}`; a.target = '_blank'; a.rel = 'noopener'; return a; },
    map: () => { const a = el('a', 'ba-act', T(['📍 الموقع', '📍 Map'])); a.href = '/location'; a.target = '_blank'; a.rel = 'noopener'; return a; }
  };
  function say(text, who) { const b = el('div', `ba-msg ${who}`, text); log.append(b); return b; }
  function choices(ids) {
    const row = el('div', 'ba-choices');
    ids.forEach(id => { const t = TOPICS[id]; if (!t) return; const b = el('button', 'ba-chip', T(t.q)); b.type = 'button'; b.dataset.topic = id; b.addEventListener('click', () => { say(T(t.q), 'me'); answer(id); }); row.append(b); });
    log.append(row);
  }
  function answer(id) {
    const t = TOPICS[id] || TOPICS.fallback;
    const bubble = say(T(t.a), 'bot');
    if (t.note) bubble.append(el('small', '', T(t.note)));
    if (t.act) { const row = el('div', 'ba-acts'); t.act.forEach(name => row.append(ACTIONS[name]())); log.append(row); }
    if (t.next) choices(t.next);
    log.scrollTop = log.scrollHeight;
  }
  function ask(text) {
    const clean = String(text || '').trim().slice(0, 160);
    if (!clean) return;
    say(clean, 'me');
    const found = match(clean);
    if (found.length === 1) answer(found[0]);
    else if (found.length > 1) { say(T(['تقصد أي واحد؟', 'Which one do you mean?']), 'bot'); choices(found); log.scrollTop = log.scrollHeight; }
    else understand(clean);
  }
  /* حد أعلى لكل زيارة حتى لا تُستهلك حصة الدوال؛ بعده يظهر الجواب العام المعتمد مباشرة */
  let aiLeft = 5;
  function understand(question) {
    if (aiLeft <= 0 || typeof fetch !== 'function') { answer('fallback'); return; }
    aiLeft -= 1;
    const wait = say('…', 'bot'); log.scrollTop = log.scrollHeight;
    const timer = typeof AbortController === 'function' ? new AbortController() : null, stop = timer ? setTimeout(() => timer.abort(), 8000) : 0;
    fetch('/api/booking-assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: question }), signal: timer?.signal })
      .then(response => (response.ok ? response.json() : {}))
      .then(data => (data && TOPICS[data.topic] && data.topic !== 'start' ? data.topic : 'fallback'), () => 'fallback')
      .then(id => { clearTimeout(stop); wait.remove(); answer(id); });
  }
  function labels() {
    fab.textContent = T(['💬 اسأل', '💬 Ask']);
    fab.setAttribute('aria-label', T(['اسأل المساعد', 'Ask the assistant']));
    $('baTitle').textContent = T(['مساعد العيادة', 'Clinic assistant']);
    $('baSub').textContent = T(['ردود جاهزة معتمدة — ليست تشخيصًا طبيًا · لا تكتب بيانات شخصية', 'Approved ready answers — not a medical diagnosis · do not type personal details']);
    $('baClose').setAttribute('aria-label', T(['إغلاق', 'Close']));
    input.placeholder = T(['اكتب سؤالك باختصار…', 'Type a short question…']);
    $('baSend').textContent = T(['إرسال', 'Send']);
  }
  function reset() { log.textContent = ''; answer('start'); }
  function open() { panel.hidden = false; fab.setAttribute('aria-expanded', 'true'); if (!log.childElementCount) reset(); }
  function close() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); }

  function init() {
    fab = $('baFab'); panel = $('baPanel'); log = $('baLog'); input = $('baInput');
    if (!fab || !panel) return;
    labels();
    fab.addEventListener('click', () => (panel.hidden ? open() : close()));
    $('baClose').addEventListener('click', close);
    $('baForm').addEventListener('submit', event => { event.preventDefault(); ask(input.value); input.value = ''; });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) close(); });
    $('langBtn')?.addEventListener('click', () => setTimeout(() => { labels(); if (log.childElementCount) reset(); }, 0));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  if (typeof window !== 'undefined') window.BookingAssistant = { match, topics: TOPICS };
})();
