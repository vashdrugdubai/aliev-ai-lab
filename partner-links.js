/* ═══════════════════════════════════════════════════════════════════
   ПАРТНЁРСКИЕ ССЫЛКИ ALIEV AI LAB — один файл на весь сайт
   ───────────────────────────────────────────────────────────────────
   Как пользоваться:
   1. Зарегистрируйтесь в партнёрке сервиса (где — в поле «где»).
   2. Вставьте свою реферальную ссылку в ref: '…' нужного сервиса.
   3. Сохраните файл. Ссылка сама заменится в Навигаторе ИИ,
      в описаниях и шпаргалках уроков в кабинете — везде, где стоит
      адрес этого сервиса. Рядом появится мелкая надпись
      «партнёрская ссылка».
   Пустое ref: '' — ссылка остаётся обычной, без надписи.
   Правила автора: без рекламы в поиске, без self-referral
   (не покупать по своей же ссылке).

   param — необязательно. Если партнёрка работает через «хвост»
   к любому адресу (например  fpr=ваш-код  у Higgsfield), впишите его:
   тогда и ссылки на внутренние страницы сервиса
   (elevenlabs.io/app/sound-effects и т. п.) станут партнёрскими.
   Без param партнёрской становится только ссылка на главную сервиса.

   all: true — для ссылок Impact (Kling, PixVerse, Vidu и др.), где «хвоста» нет:
   любая страница сервиса (kling.ai/app и т. п.) откроется по ref.
   Справка и блог (INFO ниже) остаются обычными ссылками.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  const PARTNER_LINKS = {
    elevenlabs: { name: 'ElevenLabs', ref: 'https://try.elevenlabs.io/r2xlrlpmbumc', param: '',
      domains: ['elevenlabs.io'],
      где: 'elevenlabs.io/affiliates (PartnerStack), 22% 12 мес.' },
    heygen:     { name: 'HeyGen', ref: '', param: '',
      domains: ['heygen.com'],
      где: 'heygen.com/affiliate-program (анкета, от 5K подписчиков), 20–30% 6 мес.' },
    higgsfield: { name: 'Higgsfield', ref: 'https://higgsfield.ai?fpr=aibek-4c83c2', param: 'fpr=aibek-4c83c2',
      domains: ['higgsfield.ai'],
      где: 'higgsfield.ai/affiliate, до 25% до 12 мес.' },
    kling:      { name: 'Kling AI', ref: 'https://klingaiaffiliate.pxf.io/qWJGxY', param: '', all: true,
      domains: ['klingai.com', 'kling.ai'],
      где: 'Impact, одобрена 23.12.2026' },
    pixverse:   { name: 'PixVerse', ref: 'https://motivaiprivatelimited.sjv.io/X4Wydg', param: '', all: true,
      domains: ['pixverse.ai'],
      где: 'Impact, с 23.12.2026' },
    hailuo:     { name: 'Hailuo AI', ref: 'https://hailuoai.pxf.io/zzRa7M', param: '', all: true,
      domains: ['hailuoai.video', 'hailuoai.com', 'hailuo.ai'],
      где: 'Impact, с 23.12.2026' },
    vidu:       { name: 'Vidu', ref: 'https://vidu.pxf.io/4abByn', param: '', all: true,
      domains: ['vidu.com'],
      где: 'Impact, с 23.12.2026' },
    oiioii:     { name: 'OiiOii', ref: 'https://oiioii.sjv.io/X4b5GX', param: '', all: true,
      domains: ['oiioii.ai', 'oiioii.tv'],
      где: 'Impact, с 23.12.2026' },
    domoai:     { name: 'DomoAI', ref: 'https://domoaipteltd.pxf.io/0GWByR', param: '', all: true,
      domains: ['domoai.app'],
      где: 'Impact, с 23.12.2026' },
    tapnow:     { name: 'TapNow', ref: 'https://tapnowai.pxf.io/en9xgO', param: '', all: true,
      domains: ['tapnow.ai', 'tapnow.media', 'tapnow.tv'],
      где: 'Impact, с 23.12.2026' },
    mythex:     { name: 'Mythex', ref: 'https://mythex.sjv.io/5k6zJ2', param: '', all: true,
      domains: ['mythex.ai'],
      где: 'Impact, с 23.12.2026; бонус-урок «Создаём сайт с AI»' },
    capcut:     { name: 'CapCut', ref: '', param: '',
      domains: ['capcut.com'],               // кроме dreamina.capcut.com — он ниже
      где: 'capcut.com/partners/affiliate-program (Impact), только клиенты США/UK/DE/FR' },
    dreamina:   { name: 'Dreamina', ref: '', param: '',
      domains: ['dreamina.capcut.com'],
      где: 'своей партнёрки нет; Seedance — byteplus.com/en/activity/affiliates (Impact)' },
    chatgpt:    { name: 'ChatGPT', ref: '', param: '',
      domains: ['chatgpt.com', 'chat.openai.com', 'openai.com'],
      где: 'партнёрки нет' },
    claude:     { name: 'Claude', ref: '', param: '',
      domains: ['claude.ai', 'claude.com'],
      где: 'партнёрки нет (только гостевые пропуска Pro/Max, без денег)' },
    midjourney: { name: 'Midjourney', ref: '', param: '',
      domains: ['midjourney.com'],
      где: 'партнёрки нет' },
    suno:       { name: 'Suno', ref: '', param: '',
      domains: ['suno.com'],
      где: 'партнёрки нет (Suno Spark — платные посты по отбору)' },
  };

  const INFO = /^\/(?:[a-z]{2}\/)?(blog|docs?|document-api|dev|help|support|terms|privacy|legal)(\/|$)/i;
  const NOTE = { ru: 'партнёрская ссылка', ky: 'өнөктөш шилтеме', en: 'partner link' };

  function hostOf(u) {
    try { return new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, '').toLowerCase(); }
    catch (e) { return ''; }
  }
  // Самый точный домен выигрывает: dreamina.capcut.com раньше capcut.com
  function findService(url) {
    const h = hostOf(url); if (!h) return null;
    let best = null, bestLen = 0;
    for (const k in PARTNER_LINKS) {
      for (const d of PARTNER_LINKS[k].domains) {
        if ((h === d || h.endsWith('.' + d)) && d.length > bestLen) { best = PARTNER_LINKS[k]; bestLen = d.length; }
      }
    }
    return best;
  }

  /** Вернёт { href, partner } — партнёрский адрес, если он вписан, иначе исходный. */
  function partnerLink(url) {
    for (const k in PARTNER_LINKS) if (PARTNER_LINKS[k].ref && url.replace(/\/$/, '') === PARTNER_LINKS[k].ref) return { href: url, partner: true };   // в тексте урока уже стоит сама реферальная ссылка
    const s = findService(url);
    if (!s || !s.ref) return { href: url, partner: false };
    let path = '';
    try { const u = new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url); path = u.pathname + u.search + u.hash; } catch (e) {}
    if (path === '' || path === '/' || (s.all && !INFO.test(path))) return { href: s.ref, partner: true };
    if (s.param) {
      const sep = url.includes('?') ? '&' : '?';
      const [base, hash] = url.split('#');
      return { href: base + sep + s.param + (hash ? '#' + hash : ''), partner: true };
    }
    return { href: url, partner: false };
  }

  function partnerNote(lang) { return NOTE[lang] || NOTE.ru; }

  window.PARTNER_LINKS = PARTNER_LINKS;
  window.partnerLink = partnerLink;
  window.partnerNote = partnerNote;
})();
