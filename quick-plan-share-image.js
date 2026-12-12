// صورة ملخص الخطة السريعة للمشاركة عبر واتساب: تُرسم محليًا على الجهاز (Canvas) ولا تُرفع لأي خادم.
// تُشارك بقائمة المشاركة في الجوال (واتساب وغيره) أو تُحمَّل كصورة عند عدم دعم المشاركة. لا أسعار ولا أرقام هوية أو جوال.
const BRAND = { teal: '#2A9D8F', coral: '#E76F51', paper: '#FAFAF7', ink: '#264653', muted: '#5f7470', line: '#d8e6e2' };
const PHASE_COLORS = { initial: '#2A9D8F', implant: '#E76F51', prosthetic: '#6c5ce7' };

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  for (const word of words) { const test = line ? `${line} ${word}` : word; if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test; }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}
const loadImage = src => new Promise(resolve => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src; });

// groups: [{ phase, title, rows: [{ label, teeth }] }]
export async function renderPlanImage({ patientName = '', date = '', doctor = '', groups = [], draft = false }) {
  try { await Promise.all([document.fonts.load('700 40px BCArabic'), document.fonts.load('400 30px BCArabic')]); } catch { /* خط النظام */ }
  const W = 1080, PAD = 64, inner = W - PAD * 2, font = (w, s) => `${w} ${s}px BCArabic, "IBM Plex Sans Arabic", Tahoma, sans-serif`;
  const measure = document.createElement('canvas').getContext('2d');
  // حساب الارتفاع مسبقًا
  let h = 370;
  for (const group of groups) {
    h += 78;
    measure.font = font(700, 34);
    for (const row of group.rows) h += 26 + 46 * wrap(measure, row.label, inner - 80).length + (row.teeth ? 42 : 0);
    h += 18;
  }
  h += draft ? 230 : 180;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = Math.max(900, h);
  const ctx = canvas.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BRAND.paper; ctx.fillRect(0, 0, W, canvas.height);
  // الترويسة
  const grad = ctx.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, '#21867a'); grad.addColorStop(1, BRAND.teal);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 210);
  const logo = await loadImage('./best-care-logo.webp');
  if (logo) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(PAD, 45, 120, 120, 26); ctx.fill(); ctx.drawImage(logo, PAD + 10, 55, 100, 100); }
  ctx.fillStyle = '#ffffff'; ctx.font = font(700, 50); ctx.fillText('خطة العلاج المقترحة', W - PAD, 108);
  ctx.font = font(400, 28); ctx.fillText('عيادات أفضل عناية الاستشارية للأسنان', W - PAD, 160);
  // بيانات المريض
  let y = 272;
  ctx.fillStyle = BRAND.ink; ctx.font = font(700, 40); ctx.fillText(patientName || '—', W - PAD, y);
  ctx.fillStyle = BRAND.muted; ctx.font = font(400, 28); ctx.fillText([date, doctor].filter(Boolean).join('  ·  '), W - PAD, y + 44);
  y += 130;
  // المراحل
  for (const group of groups) {
    const color = PHASE_COLORS[group.phase] || BRAND.teal;
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(W - PAD - 14, y - 34, 14, 44, 7); ctx.fill();
    ctx.font = font(700, 34); ctx.fillText(group.title, W - PAD - 30, y);
    y += 30;
    for (const row of group.rows) {
      ctx.font = font(700, 34);
      const lines = wrap(ctx, row.label, inner - 80), boxH = 20 + lines.length * 46 + (row.teeth ? 42 : 0);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = BRAND.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(PAD, y, inner, boxH, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(W - PAD - 30, y + 36, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = BRAND.ink; lines.forEach((line, i) => ctx.fillText(line, W - PAD - 54, y + 48 + i * 46));
      if (row.teeth) { ctx.font = font(400, 28); ctx.fillStyle = BRAND.muted; ctx.fillText(`🦷 ${row.teeth}`, W - PAD - 54, y + 48 + lines.length * 46 + 2); }
      y += boxH + 6;
    }
    y += 48;
  }
  // التذييل
  ctx.fillStyle = BRAND.line; ctx.fillRect(PAD, y - 10, inner, 2);
  ctx.fillStyle = BRAND.muted; ctx.font = font(400, 26);
  ctx.fillText('الخطة مقترحة وقد تتغير بحسب الفحص والأشعة. للاستفسار تواصل مع العيادة.', W - PAD, y + 40);
  if (draft) { ctx.fillStyle = BRAND.coral; ctx.font = font(700, 28); ctx.fillText('مسودة — بانتظار اعتماد الطبيب', W - PAD, y + 92); }
  return canvas;
}

export async function sharePlanImage(data) {
  const canvas = await renderPlanImage(data);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the image');
  const file = new File([blob], 'best-care-treatment-plan.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'خطة العلاج المقترحة' }); return 'shared'; }
    catch (error) { if (error?.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = file.name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
