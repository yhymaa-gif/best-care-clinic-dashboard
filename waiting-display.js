// Waiting-room display. It never calls the server: the open clinic dashboard in
// the same browser posts a minimal snapshot (first names, times, status) on a
// BroadcastChannel. No file numbers, phones or IDs reach this page.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const EXPECTED_MINUTES = 30;
  const clinic = new URLSearchParams(location.search).get('clinic') || '';
  let snapshot = null, lastAt = 0;
  const T = {
    ar: { kicker: 'شاشة الانتظار', now: 'الآن عند الطبيب', next: 'التالي', queue: 'قائمة الانتظار', full: '⛶ ملء الشاشة', empty: 'لا يوجد مريض عند الطبيب الآن', none: 'لا ينتظر أحد الآن', arrived: 'وصل', min: 'د', wait: 'بانتظار بيانات لوحة العيادة… افتح هذه الشاشة من زر «شاشة الانتظار» في لوحة العيادة على الجهاز نفسه.', stale: 'انقطع الاتصال بلوحة العيادة — تأكد أنها ما زالت مفتوحة.' },
    en: { kicker: 'Waiting room', now: 'Now with the doctor', next: 'Next', queue: 'Waiting list', full: '⛶ Full screen', empty: 'No patient with the doctor now', none: 'Nobody waiting', arrived: 'Arrived', min: 'min', wait: 'Waiting for the clinic dashboard… open this screen from the “Waiting room” button on the same device.', stale: 'Lost contact with the clinic dashboard — make sure it is still open.' }
  };
  const t = key => T[snapshot?.lang === 'en' ? 'en' : 'ar'][key];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  function render() {
    const en = snapshot?.lang === 'en';
    document.documentElement.lang = en ? 'en' : 'ar'; document.documentElement.dir = en ? 'ltr' : 'rtl';
    $('wdKicker').textContent = t('kicker'); $('wdNowLabel').textContent = t('now'); $('wdQueueTitle').textContent = t('queue'); $('wdFull').textContent = t('full');
    $('wdClock').textContent = new Date().toLocaleTimeString(en ? 'en-GB' : 'ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
    const stale = snapshot && Date.now() - lastAt > 90000;
    $('wdState').hidden = Boolean(snapshot) && !stale; $('wdState').textContent = stale ? t('stale') : t('wait');
    if (!snapshot) return;
    if (snapshot.clinicName) $('wdClinic').textContent = snapshot.clinicName;
    const active = snapshot.items.find(item => item.status === 'active');
    const queue = snapshot.items.filter(item => item !== active);
    $('wdNowName').textContent = active ? active.first : t('empty');
    $('wdNowNext').textContent = queue[0] ? `${t('next')}: ${queue[0].first}` : '';
    const ring = $('wdRing').closest('.wd-ring');
    if (active?.startedAt) {
      const minutes = Math.max(0, Math.floor((Date.now() - active.startedAt) / 60000)), share = Math.min(100, (minutes / EXPECTED_MINUTES) * 100);
      $('wdRing').setAttribute('stroke-dasharray', `${share} 100`); $('wdMinutes').textContent = `${minutes} ${t('min')}`;
      ring.classList.toggle('amber', minutes >= EXPECTED_MINUTES * 0.75 && minutes < EXPECTED_MINUTES); ring.classList.toggle('red', minutes >= EXPECTED_MINUTES);
    } else { $('wdRing').setAttribute('stroke-dasharray', '0 100'); $('wdMinutes').textContent = '—'; ring.classList.remove('amber', 'red') }
    $('wdQueue').innerHTML = queue.length
      ? queue.map((item, index) => `<li class="${index === 0 ? 'next' : ''} ${item.status === 'arrived' || item.status === 'early_arrival' ? 'arrived' : ''}"><b>${esc(item.first)}</b><small>${esc(item.time)}${item.status === 'arrived' || item.status === 'early_arrival' ? ` · ${t('arrived')}` : ''}</small></li>`).join('')
      : `<li><small>${esc(t('none'))}</small></li>`;
  }
  let channel = null;
  try { channel = new BroadcastChannel('bestcare-waiting-display'); } catch { /* unsupported: the waiting message stays */ }
  channel?.addEventListener('message', event => {
    const data = event.data;
    if (data?.type !== 'snapshot' || !Array.isArray(data.items) || (clinic && data.clinicId !== clinic)) return;
    snapshot = { lang: data.lang === 'en' ? 'en' : 'ar', clinicName: String(data.clinicName || '').slice(0, 80), items: data.items.slice(0, 40).map(item => ({ first: String(item.first || '').slice(0, 30), time: String(item.time || '').slice(0, 5), status: String(item.status || ''), startedAt: Number(item.startedAt || 0) })) };
    lastAt = Date.now(); render();
  });
  channel?.postMessage({ type: 'hello', clinicId: clinic });
  $('wdFull').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); });
  setInterval(render, 15000); render();
})();
