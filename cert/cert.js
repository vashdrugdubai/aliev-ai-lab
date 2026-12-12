// Сертификат о прохождении курса ALIEV AI LAB: макет (HTML), PDF и QR на страницу проверки.
// Подключается обычным <script src=".../cert/cert.js">. Библиотеки PDF/QR лежат рядом в cert/vendor/ и грузятся по требованию.
(function () {
  const BASE = new URL('.', document.currentScript.src).href; // .../cert/
  const AUTHOR = { ru: 'Айбек Алиев', ky: 'Айбек Алиев', en: 'Aibek Aliev' };
  const T = {
    ru: {
      title: 'СЕРТИФИКАТ', sub: 'о прохождении курса', given: 'выдан',
      text: 'за прохождение курса «ALIEV AI LAB — курс ИИ-мультфильмов» и выполнение финальной работы — анимационной серии 1–2 минуты.',
      verified: 'Работа проверена наставником', date: 'Дата', no: '№', author: 'Автор курса', check: 'Проверить подлинность',
      months: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
      fmt: (d, m, y) => `${d} ${m} ${y}`,
    },
    ky: {
      title: 'СЕРТИФИКАТ', sub: 'курсту аяктагандыгы тууралуу', given: 'берилди',
      text: '«ALIEV AI LAB — ИИ-мультфильмдер курсу» курсун аяктагандыгы жана жыйынтыктоочу ишти — 1–2 мүнөттүк анимациялык серияны аткаргандыгы үчүн.',
      verified: 'Иш устат тарабынан текшерилди', date: 'Күнү', no: '№', author: 'Курстун автору', check: 'Аныктыгын текшерүү',
      months: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
      fmt: (d, m, y) => `${y}-жылдын ${d}-${m}`,
    },
    en: {
      title: 'CERTIFICATE', sub: 'of course completion', given: 'awarded to',
      text: 'for completing the course “ALIEV AI LAB — AI Cartoon Course” and the final project — a 1–2 minute animated episode.',
      verified: 'Project reviewed by a mentor', date: 'Date', no: 'No.', author: 'Course author', check: 'Verify',
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      fmt: (d, m, y) => `${m} ${d}, ${y}`,
    },
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toDate = (v) => (v && v.toDate ? v.toDate() : v && v.seconds ? new Date(v.seconds * 1000) : v ? new Date(v) : new Date());

  function verifyUrl(no) { return BASE + encodeURIComponent(no); }

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector(`script[data-src="${src}"]`)) return res();
      const s = document.createElement('script');
      s.src = BASE + src; s.dataset.src = src; s.onload = res; s.onerror = () => rej(new Error('не загрузилось: ' + src));
      document.head.appendChild(s);
    });
  }
  function loadFonts() {
    if (document.getElementById('aal-cert-fonts')) return;
    const l = document.createElement('link');
    l.id = 'aal-cert-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=DM+Sans:wght@300;400;500&family=Caveat:wght@500&display=swap';
    document.head.appendChild(l);
  }

  async function qrSvg(text) {
    await loadScript('vendor/qrcode.js');
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), cell = 4, size = n * cell;
    let path = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c * cell} ${r * cell}h${cell}v${cell}h-${cell}z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 ${size + 16} ${size + 16}" width="100%" height="100%"><rect x="-8" y="-8" width="${size + 16}" height="${size + 16}" fill="#fff" rx="6"/><path d="${path}" fill="#05121a"/></svg>`;
  }

  const CSS = `
  .aal-cert{position:relative;width:1123px;height:794px;box-sizing:border-box;overflow:hidden;color:#e8f1f3;
    background:radial-gradient(ellipse at 50% 0%,#0f2a33 0%,#07141a 45%,#03090c 100%);font-family:'DM Sans',sans-serif}
  .aal-cert *{box-sizing:border-box}
  .aal-cert .fr1{position:absolute;inset:22px;border:1px solid rgba(78,205,196,.55);border-radius:6px}
  .aal-cert .fr2{position:absolute;inset:30px;border:1px solid rgba(78,205,196,.18);border-radius:4px}
  .aal-cert .star{position:absolute;width:2px;height:2px;border-radius:50%;background:#bfe9e6;opacity:.5}
  .aal-cert .in{position:absolute;inset:60px 80px 56px;display:flex;flex-direction:column;align-items:center;text-align:center}
  .aal-cert .logo{display:flex;align-items:center;gap:12px;letter-spacing:.42em;font-size:13px;color:#9fd8d4}
  .aal-cert .logo svg{width:26px;height:24px}
  .aal-cert .t1{font-family:'Cormorant Garamond',serif;font-weight:500;font-size:66px;letter-spacing:.22em;margin-top:44px;line-height:1;color:#fff}
  .aal-cert .t2{font-size:15px;letter-spacing:.34em;text-transform:uppercase;color:#4ecdc4;margin-top:14px}
  .aal-cert .given{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:22px;color:#9bb8bf;margin-top:var(--gv,62px)}
  .aal-cert .name{font-family:'Cormorant Garamond',serif;font-size:var(--ns,74px);line-height:1.08;color:#fff;margin-top:8px;max-width:940px}
  .aal-cert .line{width:420px;height:1px;background:linear-gradient(90deg,transparent,#4ecdc4,transparent);margin:20px 0 22px}
  .aal-cert .txt{font-size:17px;line-height:1.65;color:#c3d6db;max-width:720px;font-weight:300}
  .aal-cert .ver{margin-top:22px;display:inline-flex;align-items:center;gap:8px;font-size:14px;color:#4ecdc4;border:1px solid rgba(78,205,196,.5);border-radius:999px;padding:6px 16px}
  .aal-cert .bot{position:absolute;left:80px;right:80px;bottom:62px;display:flex;align-items:flex-end;justify-content:space-between}
  .aal-cert .meta{font-size:12.5px;color:#8fb0b8;line-height:1.9;text-align:left;width:250px}
  .aal-cert .meta b{color:#e8f1f3;font-weight:500;letter-spacing:.04em}
  .aal-cert .sign{text-align:center;width:260px}
  .aal-cert .sigimg{display:block;height:64px;max-width:240px;margin:0 auto 2px;object-fit:contain}
  .aal-cert.light .sigimg{filter:none}
  .aal-cert .sig{font-family:'Caveat',cursive;font-size:40px;color:#e8f1f3;line-height:1;transform:rotate(-4deg);margin-bottom:2px}
  .aal-cert .sl{border-top:1px solid rgba(232,241,243,.45);padding-top:7px;font-size:12px;color:#8fb0b8;letter-spacing:.06em}
  .aal-cert .qr{width:290px;display:flex;align-items:flex-end;justify-content:flex-end;gap:12px;text-align:right}
  .aal-cert .qr .q{width:96px;height:96px}
  .aal-cert .qr .u{font-size:11px;color:#8fb0b8;line-height:1.5;white-space:nowrap}
  .aal-cert .qr .u b{color:#e8f1f3;font-weight:500;letter-spacing:.04em}
  .aal-cert.light{background:#fbfaf6;color:#10232b}
  .aal-cert.light .fr1{border-color:#2a9d95}
  .aal-cert.light .fr2{border-color:rgba(42,157,149,.35)}
  .aal-cert.light .star{display:none}
  .aal-cert.light .logo{color:#1f7f78}
  .aal-cert.light .t1,.aal-cert.light .name{color:#0d1f26}
  .aal-cert.light .t2{color:#1f8f87}
  .aal-cert.light .given,.aal-cert.light .meta,.aal-cert.light .sl,.aal-cert.light .qr .u{color:#5d7178}
  .aal-cert.light .meta b,.aal-cert.light .qr .u b{color:#0d1f26}
  .aal-cert.light .line{background:linear-gradient(90deg,transparent,#2a9d95,transparent)}
  .aal-cert.light .txt{color:#2c4047;font-weight:400}
  .aal-cert.light .ver{color:#1f7f78;border-color:rgba(31,127,120,.55)}
  .aal-cert.light .sig{color:#0d1f26}
  .aal-cert.light .sl{border-top-color:rgba(13,31,38,.4)}
  .aal-cert.revoked:after{content:'REVOKED';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-18deg);font-size:120px;letter-spacing:.1em;color:rgba(255,77,106,.35);border:8px solid rgba(255,77,106,.35);padding:0 40px;border-radius:12px;font-family:'DM Sans',sans-serif}`;

  function stars() {
    let s = '', seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 70; i++) s += `<div class="star" style="left:${(rnd() * 100).toFixed(2)}%;top:${(rnd() * 100).toFixed(2)}%;opacity:${(0.15 + rnd() * 0.5).toFixed(2)}"></div>`;
    return s;
  }

  // Подпись автора: cert/signature.png (прозрачный фон, тёмные чернила). Пока файла нет — рукописный шрифт.
  let sigP = null;
  function signature() {
    if (!sigP) sigP = new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0 ? BASE + 'signature.png' : null); i.onerror = () => res(null); i.src = BASE + 'signature.png'; });
    return sigP;
  }
  function qrText(url, no) {
    const m = url.replace(/^https?:\/\//, '').match(/^([^/]+\/)(.*\/)?[^/]*$/) || [];
    return [m[1], m[2]].filter(Boolean).map(esc).join('<br>') + `<br><b>${esc(no)}</b>`;
  }

  // data: { no, name, lang: 'ru'|'ky'|'en', verified: bool, issuedAt, status, theme: 'dark'|'light' }
  async function render(el, data) {
    el._aalData = data;
    const sig = await signature();
    loadFonts();
    if (!document.getElementById('aal-cert-css')) { const st = document.createElement('style'); st.id = 'aal-cert-css'; st.textContent = CSS; document.head.appendChild(st); }
    const L = T[data.lang] || T.ru, d = toDate(data.issuedAt);
    const url = verifyUrl(data.no);
    const nl = String(data.name || '').length;
    const ns = Math.min(data.verified ? 68 : 74, nl > 34 ? 48 : nl > 26 ? 58 : 99);
    const tight = ` style="--gv:${data.verified ? 46 : 62}px;--ns:${ns}px"`;
    el.innerHTML = `<div class="aal-cert${data.status === 'revoked' ? ' revoked' : ''}${data.theme === 'light' ? ' light' : ''}"${tight}>
      ${stars()}<div class="fr1"></div><div class="fr2"></div>
      <div class="in">
        <div class="logo"><svg viewBox="0 0 26 24"><path d="M13 1.5 24.5 22.5H1.5Z" fill="none" stroke="${data.theme === 'light' ? '#1f7f78' : '#9fd8d4'}" stroke-width="1.3"/></svg>ALIEV AI LAB</div>
        <div class="t1">${L.title}</div>
        <div class="t2">${L.sub}</div>
        <div class="given">${L.given}</div>
        <div class="name">${esc(data.name)}</div>
        <div class="line"></div>
        <div class="txt">${L.text}</div>
        ${data.verified ? `<div class="ver">✓ ${L.verified}</div>` : ''}
      </div>
      <div class="bot">
        <div class="meta">${L.date}: <b>${L.fmt(d.getDate(), L.months[d.getMonth()], d.getFullYear())}</b><br>${L.no} <b>${esc(data.no)}</b></div>
        <div class="sign">${sig ? `<img class="sigimg" src="${sig}" alt=""${data.theme === 'light' ? '' : ' style="filter:invert(1) brightness(1.1)"'}>` : `<div class="sig">${AUTHOR[data.lang] || AUTHOR.ru}</div>`}<div class="sl">${L.author}</div></div>
        <div class="qr"><div class="u">${L.check}:<br>${qrText(url, data.no)}</div><div class="q">${await qrSvg(url)}</div></div>
      </div>
    </div>`;
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
    return el.firstElementChild;
  }

  // Готовый PDF (A4, альбомная). el — контейнер, куда уже отрисован сертификат.
  async function pdf(el, filename, theme) {
    await loadScript('vendor/html2canvas.min.js');
    await loadScript('vendor/jspdf.umd.min.js');
    const node = el.querySelector('.aal-cert');
    // рендерим копию в натуральную величину, даже если на странице сертификат уменьшен
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-20000px;top:0;width:1123px;height:794px';
    document.body.appendChild(holder);
    if (theme && el._aalData) await render(holder, { ...el._aalData, theme }); else holder.appendChild(node.cloneNode(true));
    holder.querySelectorAll('img').forEach(i => i.crossOrigin = 'anonymous');
    try {
      const canvas = await html2canvas(holder.firstChild, { scale: 2, backgroundColor: theme === 'light' ? '#fbfaf6' : '#03090c', useCORS: true, logging: false });
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
      doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210);
      doc.setProperties({ title: 'ALIEV AI LAB — сертификат о прохождении курса', creator: 'ALIEV AI LAB' });
      doc.save(filename || 'certificate.pdf');
    } finally { holder.remove(); }
  }

  // Номер сертификата: AAL-26-XXXXXX (без похожих символов)
  function newNumber(date) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const r = new Uint32Array(6); crypto.getRandomValues(r);
    return `AAL-${String((date || new Date()).getFullYear()).slice(-2)}-` + [...r].map((x) => chars[x % chars.length]).join('');
  }

  // Вписать сертификат 1123×794 в контейнер по ширине
  function fit(el) {
    const node = el.querySelector('.aal-cert'); if (!node) return;
    const k = Math.min(1, el.clientWidth / 1123);
    node.style.transform = `scale(${k})`; node.style.transformOrigin = '0 0';
    el.style.height = Math.round(794 * k) + 'px';
  }

  window.AALCert = { render, pdf, newNumber, verifyUrl, fit, T };
})();
