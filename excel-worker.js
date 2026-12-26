/* قارئ Excel معزول: يحمّل المكتبة داخل Worker فقط، فلا يصل أي أثر لملف خبيث إلى صفحة الداشبورد.
   يستقبل محتوى الملف ويعيد نص CSV للورقة الأولى فقط. */
importScripts('./assets/vendor/xlsx.full.min.js?v=7.9');
self.onmessage = event => {
  try {
    const workbook = self.XLSX.read(event.data.buffer, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    self.postMessage({ ok: true, csv: self.XLSX.utils.sheet_to_csv(worksheet, { FS: ',', RS: '\n' }) });
  } catch (error) {
    self.postMessage({ ok: false, error: String(error && error.message || error).slice(0, 200) });
  }
};
