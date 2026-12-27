// شاشة العيادة تتكيف مع حجم النافذة الظاهرة (طلب د. يحيى 2026-12-27): إذا كان المحتوى أطول من النافذة
// (نافذة صغيرة بجانب برنامج آخر مثلًا) يُصغَّر كله بنسبة واحدة حتى يظهر كاملًا بلا تمرير.
// محلي بالكامل: لا خادم ولا تخزين. يعمل عند تغيّر حجم النافذة أو تغيّر المحتوى.
(() => {
  'use strict';
  const root = document.getElementById('wdRoot');
  if (!root) return;
  const MIN = 0.4;
  let frame = 0, applied = 1;
  function fit() {
    frame = 0;
    root.style.zoom = '1'; root.style.minHeight = '';
    const available = window.innerHeight - 8, needed = root.scrollHeight;
    const wideNeeded = root.scrollWidth, wideAvailable = window.innerWidth;
    const scale = Math.max(MIN, Math.min(1, available / Math.max(1, needed), wideAvailable / Math.max(1, wideNeeded)));
    applied = scale > 0.985 ? 1 : Math.floor(scale * 100) / 100;
    root.style.zoom = String(applied);
    if (applied < 1) root.style.minHeight = `${Math.ceil(window.innerHeight / applied)}px`;   // يملأ النافذة فلا يظهر شريط فارغ أسفلها
    root.dataset.fit = String(applied);
  }
  // مرة كل نصف ثانية على الأكثر؛ وعدّ المؤقتات والساعة (تغيّر نص فقط) لا يستدعي إعادة القياس
  let last = 0, timer = 0;
  const schedule = () => {
    if (frame || timer) return;
    const wait = Math.max(0, 500 - (Date.now() - last));
    timer = setTimeout(() => { timer = 0; last = Date.now(); frame = requestAnimationFrame(fit); }, wait);
  };
  window.addEventListener('resize', schedule);
  new MutationObserver(records => {
    if (records.some(record => !(record.target instanceof Element && record.target.closest('#wdTimer')) && [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1))) schedule();
  }).observe(root, { childList: true, subtree: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();
})();
