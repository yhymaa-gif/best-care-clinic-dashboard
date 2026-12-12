// صورة ملخص الخطة السريعة للمشاركة عبر واتساب: تُرسم محليًا على الجهاز (Canvas) ولا تُرفع لأي خادم.
// تُشارك بقائمة المشاركة في الجوال (واتساب وغيره) أو تُحمَّل كصورة عند عدم دعم المشاركة. لا أسعار ولا أرقام هوية أو جوال.
// QA2: سطر الأسنان يُلفّ ولا يُقص، والارتفاع يُحسب بنفس دالة الرسم (لا فراغ زائد أسفل الصورة)،
// والاسم الإنجليزي في سطر مستقل باتجاه LTR حتى لا يختلط اتجاه النص.
const BRAND = { teal: '#2A9D8F', coral: '#E76F51', paper: '#FAFAF7', ink: '#264653', muted: '#5f7470', line: '#d8e6e2' };
const PHASE_COLORS = { initial: '#2A9D8F', implant: '#E76F51', prosthetic: '#6c5ce7', all: '#5f7470', possible: '#c68e17' };
const W = 1080, PAD = 64, INNER = W - PAD * 2, TEXT_WIDTH = INNER - 80, BOTTOM = 56;
const font = (weight, size) => `${weight} ${size}px BCArabic, "IBM Plex Sans Arabic", Tahoma, sans-serif`;

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let line = '';
  for (const word of words) { const test = line ? `${line} ${word}` : word; if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test; }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}
const loadImage = src => new Promise(resolve => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src; });

// Measures (draw=false) or draws (draw=true) the body; both passes share the same layout,
// so the canvas height always matches the content.
function layoutBody(ctx, { patientName, date, doctor, groups, draft }, draw) {
  const right = W - PAD;
  const text = (value, x, y, { weight = 400, size = 28, color = BRAND.ink, ltr = false } = {}) => {
    if (!draw) return;
    ctx.font = font(weight, size); ctx.fillStyle = color;
    ctx.direction = ltr ? 'ltr' : 'rtl'; ctx.textAlign = 'right';
    ctx.fillText(value, x, y);
  };
  let y = 272;
  text(patientName || '—', right, y, { weight: 700, size: 40 });
  text([date, doctor].filter(Boolean).join('  ·  '), right, y + 44, { color: BRAND.muted });
  y += 130;
  for (const group of groups) {
    const color = PHASE_COLORS[group.phase] || BRAND.teal;
    if (draw) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(right - 14, y - 34, 14, 44, 7); ctx.fill(); }
    text(group.title, right - 30, y, { weight: 700, size: 34, color });
    if (group.titleEn && draw) {
      ctx.font = font(700, 34); const titleWidth = ctx.measureText(group.title).width;
      text(group.titleEn, right - 48 - titleWidth, y, { size: 22, color: BRAND.muted, ltr: true });
    }
    y += 30;
    for (const row of group.rows) {
      ctx.font = font(700, 34); const labelLines = wrap(ctx, row.label, TEXT_WIDTH);
      ctx.font = font(400, 26); const enLines = row.labelEn ? wrap(ctx, row.labelEn, TEXT_WIDTH) : [];
      ctx.font = font(400, 28); const teethLines = row.teeth ? wrap(ctx, row.teeth, TEXT_WIDTH - 40) : [];
      const boxH = 24 + labelLines.length * 46 + enLines.length * 36 + teethLines.length * 40 + 10;
      if (draw) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = BRAND.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(PAD, y, INNER, boxH, 18); ctx.fill(); ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(right - 30, y + 36, 8, 0, Math.PI * 2); ctx.fill();
      }
      let lineY = y + 48;
      labelLines.forEach(line => { text(line, right - 54, lineY, { weight: 700, size: 34 }); lineY += 46; });
      enLines.forEach(line => { text(line, right - 54, lineY - 6, { size: 26, color: BRAND.muted, ltr: true }); lineY += 36; });
      teethLines.forEach((line, index) => { text(`${index ? '' : '🦷 '}${line}`, right - 54, lineY, { size: 28, color: BRAND.muted }); lineY += 40; });
      y += boxH + 8;
    }
    y += 44;
  }
  if (draw) { ctx.fillStyle = BRAND.line; ctx.fillRect(PAD, y - 10, INNER, 2); }
  ctx.font = font(400, 26);
  const footer = wrap(ctx, 'الخطة مقترحة وقد تتغير بحسب الفحص والأشعة. للاستفسار تواصل مع العيادة.', INNER);
  footer.forEach((line, index) => text(line, right, y + 40 + index * 36, { size: 26, color: BRAND.muted }));
  y += 40 + (footer.length - 1) * 36;
  if (draft) { text('مسودة — بانتظار اعتماد الإدارة', right, y + 50, { weight: 700, size: 28, color: BRAND.coral }); y += 50; }
  return y + BOTTOM;
}

// groups: [{ phase, title, titleEn?, rows: [{ label, labelEn?, teeth? }] }]
export async function renderPlanImage({ patientName = '', date = '', doctor = '', groups = [], draft = false }) {
  try { await Promise.all([document.fonts.load('700 40px BCArabic'), document.fonts.load('400 30px BCArabic')]); } catch { /* خط النظام */ }
  const data = { patientName, date, doctor, groups, draft };
  const measure = document.createElement('canvas').getContext('2d');
  const height = Math.ceil(layoutBody(measure, data, false));
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = Math.max(640, height);
  const ctx = canvas.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BRAND.paper; ctx.fillRect(0, 0, W, canvas.height);
  // الترويسة
  const grad = ctx.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, '#21867a'); grad.addColorStop(1, BRAND.teal);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 210);
  const logo = await loadImage('./best-care-logo.webp');
  if (logo) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(PAD, 45, 120, 120, 26); ctx.fill(); const box = fitContain(logo.naturalWidth || logo.width, logo.naturalHeight || logo.height, PAD + 10, 55, 100, 100); ctx.drawImage(logo, box.x, box.y, box.w, box.h); }
  ctx.fillStyle = '#ffffff'; ctx.font = font(700, 50); ctx.fillText('خطة العلاج المقترحة', W - PAD, 108);
  ctx.font = font(400, 28); ctx.fillText('عيادات أفضل عناية الاستشارية للأسنان', W - PAD, 160);
  layoutBody(ctx, data, true);
  return canvas;
}

// QA3: الشعار يُرسم بنسبته الأصلية داخل المربع (لا تشويه 306×450 → 100×100)
function fitContain(width, height, x, y, boxW, boxH) {
  const w0 = Number(width) || boxW, h0 = Number(height) || boxH, scale = Math.min(boxW / w0, boxH / h0);
  const w = w0 * scale, h = h0 * scale;
  return { x: x + (boxW - w) / 2, y: y + (boxH - h) / 2, w, h };
}
export const __test = { layoutBody, wrap, fitContain };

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
