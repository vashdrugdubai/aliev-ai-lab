/* Сертификат ALIEV AI LAB (15.12.2026): макет A4 (альбом) + PDF в браузере.
   AlievCert.build(data) — DOM-узел 1123×794; AlievCert.pdf(data) — скачать PDF.
   data: { no, name, plan: basic|mentor|group, issuedAt } */
(function () {
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : '/cert/'; })();
  var PLAN = { basic: 'Старт', mentor: 'Полный курс с разбором', group: 'С наставником' };
  var COURSE = 'ALIEV AI LAB: мультфильмы и фильмы с помощью ИИ';
  var SITE = 'https://alievai.com/cert/';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function load(src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
  function css() {
    if (document.getElementById('aalc-css')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'fonts/cert-fonts.css'; document.head.appendChild(l);
    var st = document.createElement('style'); st.id = 'aalc-css';
    st.textContent = [
      '.aalc{width:1123px;height:794px;position:relative;overflow:hidden;background:#fbfaf6;color:#13245a;font-family:CertSans,Inter,Arial,sans-serif;box-sizing:border-box;text-align:center}',
      '.aalc *{box-sizing:border-box}',
      '.aalc .fr{position:absolute;left:34px;top:34px;right:34px;bottom:34px;border:5px solid #13245a}',
      '.aalc .fr2{position:absolute;left:47px;top:47px;right:47px;bottom:47px;border:1.3px solid #c9a24a}',
      '.aalc .st{position:absolute;left:0;top:0}',
      '.aalc .wr{position:absolute;left:90px;right:90px;top:64px;bottom:80px;display:flex;flex-direction:column;align-items:center}',
      '.aalc .lg{display:flex;align-items:center;gap:11px;font-weight:600;letter-spacing:.32em;font-size:16px}',
      '.aalc .lg svg{width:26px;height:26px}',
      '.aalc .tt{margin-top:40px;font-family:CertSerif,Georgia,serif;font-weight:600;font-size:64px;letter-spacing:.18em;line-height:1}',
      '.aalc .sb{margin-top:12px;font-size:15px;letter-spacing:.38em;text-transform:uppercase;color:#4a5a86}',
      '.aalc .ld{margin-top:48px;font-size:16px;color:#4a5a86}',
      '.aalc .nm{margin-top:10px;font-family:CertSerif,Georgia,serif;font-style:italic;font-weight:500;font-size:52px;line-height:1.15;padding:0 46px 8px;border-bottom:1.3px solid #c9a24a;min-width:560px;max-width:900px}',
      '.aalc .tx{margin-top:28px;font-size:16px;line-height:1.6;max-width:780px}',
      '.aalc .tx b{font-weight:600}',
      '.aalc .tl{margin-top:16px;font-size:13px;color:#4a5a86;letter-spacing:.04em}',
      '.aalc .bt{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end}',
      '.aalc .mt{display:flex;align-items:flex-end;gap:14px;text-align:left;font-size:12.5px;line-height:1.7;color:#4a5a86}',
      '.aalc .mt b{color:#13245a;font-weight:600}',
      '.aalc .qr{width:86px;height:86px;display:block;image-rendering:pixelated}',
      '.aalc .sl{width:112px;height:112px;border-radius:50%;border:2px solid #c9a24a;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:9px;letter-spacing:.2em;font-weight:600;color:#a8842f;position:relative}',
      '.aalc .sl i{position:absolute;left:6px;top:6px;right:6px;bottom:6px;border-radius:50%;border:1px dashed #c9a24a}',
      '.aalc .sl svg{width:34px;height:34px;margin-bottom:4px}',
      '.aalc .sg{width:270px;text-align:center}',
      '.aalc .sg img{height:76px;display:block;margin:0 auto 4px}',
      '.aalc .sg .ln{border-top:1.2px solid #13245a;padding-top:6px;font-size:14px;font-weight:600}',
      '.aalc .sg .rl{font-size:11.5px;color:#4a5a86;margin-top:2px}',
      '.aalc .nt{position:absolute;left:0;right:0;bottom:56px;font-size:9px;color:#8a93ad}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function stars() {
    var s = '', r = function (n) { var x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };
    for (var i = 0; i < 70; i++) {
      var c = i % 4, x = (c % 2 ? 1123 - 53 - r(i) * 208 : 53 + r(i) * 208), y = (c < 2 ? 53 + r(i + 99) * 151 : 794 - 53 - r(i + 99) * 151);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.6 + r(i + 7) * 1.7).toFixed(2) + '" fill="' + (i % 5 ? '#13245a' : '#c9a24a') + '" opacity="' + (0.12 + r(i + 3) * 0.25).toFixed(2) + '"/>';
    }
    return '<svg class="st" width="1123" height="794" viewBox="0 0 1123 794">' + s + '</svg>';
  }
  function qrData(no) {
    if (!window.qrcode) return '';
    var q = window.qrcode(0, 'M'); q.addData(SITE + no); q.make(); return q.createDataURL(4, 0);
  }
  var TRI = function (c) { return '<svg viewBox="0 0 32 32" fill="none"><polygon points="16,2 30,28 2,28" stroke="' + c + '" stroke-width="1.8"/><line x1="8" y1="21" x2="24" y2="21" stroke="' + c + '" stroke-width="1.4"/></svg>'; };
  function dateRu(d) { try { return new Date(d || Date.now()).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bishkek' }).replace(/\s*г\.?$/, ''); } catch (e) { return ''; } }
  function build(d) {
    css();
    var el = document.createElement('div'); el.className = 'aalc';
    var hw = d.plan === 'mentor' || d.plan === 'group';
    el.innerHTML = stars() + '<div class="fr"></div><div class="fr2"></div>' +
      '<div class="wr">' +
        '<div class="lg">' + TRI('#13245a') + 'ALIEV AI LAB</div>' +
        '<div class="tt">СЕРТИФИКАТ</div>' +
        '<div class="sb">о прохождении онлайн-курса</div>' +
        '<div class="ld">Настоящий сертификат выдан</div>' +
        '<div class="nm">' + esc(d.name) + '</div>' +
        '<div class="tx">за прохождение онлайн-курса <b>«' + esc(d.course || COURSE) + '»</b><br>по тарифу <b>«' + esc(PLAN[d.plan] || d.plan || '') + '»</b>: все уроки тарифа пройдены' + (hw ? ', домашние задания приняты' : '') + '.</div>' +
        '<div class="tl">ChatGPT · Claude · ElevenLabs · Seedance · CapCut · ALIEV AI Studio</div>' +
        '<div class="bt">' +
          '<div class="mt">' + (window.qrcode ? '<img class="qr" src="' + qrData(d.no) + '" alt="">' : '') +
            '<div>Дата выдачи: <b>' + esc(dateRu(d.issuedAt)) + '</b><br>Номер: <b>' + esc(d.no) + '</b><br>Проверка: <b>alievai.com/cert/' + esc(d.no) + '</b></div></div>' +
          '<div class="sl"><i></i>' + TRI('#a8842f') + 'ALIEV<br>AI LAB</div>' +
          '<div class="sg"><img src="' + BASE + 'podpis.png" alt=""><div class="ln">Айбек Алиев</div><div class="rl">автор курса ALIEV AI LAB</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="nt">Электронный сертификат ALIEV AI LAB (PDF). Подтверждает прохождение онлайн-курса; не является документом об образовании государственного образца.</div>';
    return el;
  }
  async function ready(el) {
    var imgs = [].slice.call(el.querySelectorAll('img'));
    await Promise.all(imgs.map(function (i) { return i.complete ? 0 : new Promise(function (ok) { i.onload = i.onerror = ok; }); }));
    if (document.fonts) { try { await document.fonts.load('600 64px CertSerif'); await document.fonts.load('italic 500 52px CertSerif'); await document.fonts.load('400 16px CertSans'); await document.fonts.load('600 16px CertSans'); await document.fonts.ready; } catch (e) {} }
  }
  async function pdf(d) {
    if (!window.qrcode) await load(BASE + '../js/qrcode.js').catch(function () {});
    if (!window.html2canvas) await load(BASE + 'vendor/html2canvas.min.js');
    if (!window.jspdf) await load(BASE + 'vendor/jspdf.umd.min.js');
    var el = build(d), host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1123px;height:794px;pointer-events:none';
    host.appendChild(el); document.body.appendChild(host);
    try {
      await ready(el);
      var cv = await window.html2canvas(el, { scale: 2.5, backgroundColor: '#fbfaf6', useCORS: true, logging: false });
      var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
      doc.setProperties({ title: 'Сертификат ALIEV AI LAB ' + d.no, author: 'ALIEV AI LAB', subject: 'Проверка: ' + SITE + d.no });
      doc.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210);
      doc.link(10, 160, 120, 40, { url: SITE + d.no });
      doc.save('ALIEV-AI-LAB-sertifikat-' + d.no + '.pdf');
    } finally { host.remove(); }
  }
  window.AlievCert = { build: build, pdf: pdf, ready: ready, PLAN: PLAN, COURSE: COURSE, dateRu: dateRu };
})();
