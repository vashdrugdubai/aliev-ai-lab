/* Электронное подтверждение оплаты курса (15.12, просьба автора).
   Рисуем квитанцию на canvas → JPEG → одностраничный PDF A4 (без сторонних библиотек).
   Используют: buy.js (покупатель после подтверждения), kabinet.html (кнопка «Подтверждение оплаты»), dubai.html (админ).
   AALReceipt.download(data) / AALReceipt.blob(data) / AALReceipt.text(data)
   data: { code, amount, date (Date|строка|мс), plan ('basic'|'mentor'|'group') или planName, name, login, lang } */
(function () {
  // получатель платежа — имя как в MBank (автор 15.12): по-русски и по-кыргызски кириллицей, на английском латиницей
  var RECIPIENTS = { ru: 'Акмарал А.', ky: 'Акмарал А.', en: 'Akmaral A.' }, RECIPIENT = RECIPIENTS.ru;
  var CONTRACTOR = { ru: 'Алиев Айбек', ky: 'Алиев Айбек', en: 'Aibek Aliev' };
  var PLANS = { basic: { ru: 'Старт', ky: 'Старт', en: 'Start' }, mentor: { ru: 'Полный курс с разбором', ky: 'Толук курс жана талдоо', en: 'Full course with reviews' }, group: { ru: 'С наставником', ky: 'Устат менен', en: 'With a mentor' } };
  var L = {
    ru: { title: 'Подтверждение оплаты', sub: 'Онлайн-курс ALIEV AI LAB', code: 'Код заявки', date: 'Дата подтверждения', sum: 'Сумма', plan: 'Тариф', buyer: 'Покупатель', login: 'Логин', method: 'Способ оплаты', methodV: 'MBank, перевод по QR', to: 'Получатель платежа', who: 'Исполнитель', status: 'Статус', statusV: 'Оплачено', cur: 'сом',
      foot1: 'Электронное подтверждение сформировано на сайте alievai.com.', foot2: 'Условия — в публичной оферте: alievai.com/oferta. Связь: WhatsApp +971 589 300 286, aybek.alliev@gmail.com', file: 'Podtverzhdenie-oplaty' },
    ky: { title: 'Төлөмдүн ырастамасы', sub: 'ALIEV AI LAB онлайн-курсу', code: 'Арыздын коду', date: 'Ырасталган күнү', sum: 'Сумма', plan: 'Тариф', buyer: 'Сатып алуучу', login: 'Логин', method: 'Төлөө ыкмасы', methodV: 'MBank, QR боюнча которуу', to: 'Төлөмдү алуучу', who: 'Аткаруучу', status: 'Абалы', statusV: 'Төлөндү', cur: 'сом',
      foot1: 'Электрондук ырастама alievai.com сайтында түзүлдү.', foot2: 'Шарттар — коомдук офертада: alievai.com/oferta. Байланыш: WhatsApp +971 589 300 286, aybek.alliev@gmail.com', file: 'Tolom-yrastamasy' },
    en: { title: 'Payment confirmation', sub: 'ALIEV AI LAB online course', code: 'Order code', date: 'Confirmed on', sum: 'Amount', plan: 'Plan', buyer: 'Customer', login: 'Login', method: 'Payment method', methodV: 'MBank, QR transfer', to: 'Payment recipient', who: 'Contractor', status: 'Status', statusV: 'Paid', cur: 'KGS',
      foot1: 'This electronic confirmation was generated on alievai.com.', foot2: 'Terms: public offer at alievai.com/oferta. Contact: WhatsApp +971 589 300 286, aybek.alliev@gmail.com', file: 'Payment-confirmation' }
  };
  // 22.12: оплата из другой страны (d.pay = { country, currency, amount, bank, to }) — сумма в валюте, способ и получатель этой страны
  var UNIT = { KZT: '₸', UZS: 'сум', RUB: '₽', TJS: 'сомони' };
  var HOW = { ru: { KZ: 'Kaspi на MBank', UZ: 'Universal Bank на MBank', RU: 'Перевод на банк «Компаньон»', TJ: 'Перевод на Visa MBank' }, ky: { KZ: 'Kaspi’ден MBank’ка', UZ: 'Universal Bank’тан MBank’ка', RU: '«Компаньон» банкына которуу', TJ: 'Visa MBank’ка которуу' }, en: { KZ: 'Kaspi to MBank', UZ: 'Universal Bank to MBank', RU: 'Transfer to Kompanion Bank', TJ: 'Transfer to Visa MBank' } };
  function sumOf(d) { var l = lg(d), p = d.pay, base = money(d.amount) + ' ' + L[l].cur; return p && p.amount ? money(p.amount) + ' ' + (l === 'en' ? p.currency : UNIT[p.currency] || p.currency) + ' (' + base + ')' : base; }
  function methodOf(d) { var l = lg(d), p = d.pay; return p && p.country ? p.bank || HOW[l][p.country] || p.country : L[l].methodV; }
  function lg(d) { var l = d.lang; if (!l) { try { l = localStorage.getItem('lang'); } catch (e) {} } return L[l] ? l : 'ru'; }
  function money(n) { return Number(n || 0).toLocaleString('ru-RU').replace(/\s/g, ' '); }
  function toDate(v) { if (!v) return new Date(); if (v instanceof Date) return v; if (typeof v === 'object' && v.seconds) return new Date(v.seconds * 1000); if (typeof v === 'object' && v.toDate) return v.toDate(); var d = new Date(v); return isNaN(d) ? new Date() : d; }
  function fmtDate(v, l) {
    var d = toDate(v), p = function (n) { return String(n).padStart(2, '0'); };
    // время по Бишкеку (UTC+6), как проверка оплаты в оферте
    var b = new Date(d.getTime() + 6 * 3600e3);
    return p(b.getUTCDate()) + '.' + p(b.getUTCMonth() + 1) + '.' + b.getUTCFullYear() + ', ' + p(b.getUTCHours()) + ':' + p(b.getUTCMinutes()) + (l === 'en' ? ' (Bishkek, UTC+6)' : ' (Бишкек, UTC+6)');
  }
  function rows(d) {
    var l = lg(d), t = L[l], plan = d.planName || (PLANS[d.plan] && PLANS[d.plan][l]) || d.plan || '—';
    var login = String(d.login || '').replace(/@(alievai|alievacademy)\.com$/, '');
    var r = [[t.code, d.code || '—'], [t.date, fmtDate(d.date, l)], [t.sum, sumOf(d)], [t.plan, plan]];
    if (d.name) r.push([t.buyer, d.name]);
    if (login) r.push([t.login, login]);
    r.push([t.method, methodOf(d)], [t.to, (d.pay && d.pay.to) || d.to || RECIPIENTS[l]], [t.who, CONTRACTOR[l]], [t.status, t.statusV]);
    return r;
  }
  function draw(d) {
    var l = lg(d), t = L[l], W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#05080d'); g.addColorStop(1, '#0b2a33');
    x.fillStyle = g; x.fillRect(0, 0, W, 260);
    x.fillStyle = '#4ecdc4'; x.font = '700 34px ' + F; x.fillText('ALIEV AI LAB', 90, 110);
    x.fillStyle = '#fff'; x.font = '700 58px ' + F; x.fillText(t.title, 90, 190);
    x.fillStyle = '#9fb3bd'; x.font = '400 28px ' + F; x.fillText(t.sub, 90, 232);
    // отметка «Оплачено»
    x.save(); x.translate(W - 220, 150); x.rotate(-0.12); x.strokeStyle = '#34c759'; x.lineWidth = 5; x.beginPath(); x.roundRect ? x.roundRect(-130, -48, 260, 96, 18) : x.rect(-130, -48, 260, 96); x.stroke();
    x.fillStyle = '#34c759'; x.font = '800 40px ' + F; x.textAlign = 'center'; x.fillText(t.statusV.toUpperCase(), 0, 14); x.restore(); x.textAlign = 'left';
    // сумма крупно
    x.fillStyle = '#6b7b83'; x.font = '400 28px ' + F; x.fillText(t.sum, 90, 360);
    x.fillStyle = '#0b1118'; x.font = '800 84px ' + F; x.fillText(money(d.amount) + ' ' + t.cur, 90, 450);
    // строки
    var y = 560; rows(d).forEach(function (r, i) {
      if (i % 2 === 0) { x.fillStyle = '#f4f7f8'; x.fillRect(70, y - 46, W - 140, 72); }
      x.fillStyle = '#6b7b83'; x.font = '400 28px ' + F; x.fillText(r[0], 90, y);
      x.fillStyle = '#0b1118'; x.font = (i === 0 ? '700 32px ui-monospace,Menlo,monospace' : '600 30px ' + F);
      var v = String(r[1]); while (x.measureText(v).width > 640 && v.length > 4) v = v.slice(0, -2);
      x.fillText(v, 500, y); y += 72;
    });
    x.strokeStyle = '#dfe6e9'; x.lineWidth = 2; x.beginPath(); x.moveTo(90, H - 230); x.lineTo(W - 90, H - 230); x.stroke();
    x.fillStyle = '#6b7b83'; x.font = '400 24px ' + F; x.fillText(t.foot1, 90, H - 180);
    var f2 = t.foot2.split('. '); x.fillText(f2[0] + '.', 90, H - 140); if (f2[1]) x.fillText(f2.slice(1).join('. '), 90, H - 104);
    return c;
  }
  // одностраничный PDF A4 с JPEG-картинкой на весь лист
  function pdfFromJpeg(bytes, w, h) {
    var enc = new TextEncoder(), parts = [], off = 0, xref = [];
    function add(p) { var b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); off += b.length; }
    var PW = 595.28, PH = 841.89, cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',
      null,
      '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'
    ];
    for (var i = 0; i < objs.length; i++) {
      xref.push(off); add((i + 1) + ' 0 obj\n');
      if (i === 3) { add('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n'); add(bytes); add('\nendstream'); }
      else add(objs[i]);
      add('\nendobj\n');
    }
    var xo = off; add('xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n');
    xref.forEach(function (o) { add(String(o).padStart(10, '0') + ' 00000 n \n'); });
    add('trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function blob(d) {
    var c = draw(d), u = c.toDataURL('image/jpeg', 0.9), b = atob(u.split(',')[1]), a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return pdfFromJpeg(a, c.width, c.height);
  }
  function fileName(d) { return L[lg(d)].file + '-' + String(d.code || 'AAL').replace(/[^\w-]/g, '') + '.pdf'; }
  function download(d) {
    var b = blob(d), name = fileName(d);
    // телефон: «Поделиться» (сохранить в Файлы / отправить в WhatsApp), иначе — обычное скачивание
    try {
      var f = new File([b], name, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) return navigator.share({ files: [f], title: L[lg(d)].title }).catch(function () {});
    } catch (e) {}
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return Promise.resolve();
  }
  function text(d) {
    var l = lg(d), t = L[l];
    return '🧾 ' + t.title + ' — ALIEV AI LAB\n' + rows(d).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
  }
  window.AALReceipt = { sum: sumOf, method: methodOf, blob: blob, download: download, text: text, fmtDate: fmtDate, RECIPIENT: RECIPIENT, recipient: function (l) { return RECIPIENTS[l] || RECIPIENT; }, codeOf: function (order) { return order ? 'AAL-' + String(order).slice(-5).toUpperCase() : ''; } };
})();
