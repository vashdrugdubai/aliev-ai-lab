/* Студия на настоящих API (сервер aliev-studio: BytePlus Seedance, ElevenLabs, проверка Claude Haiku).
   Ключей здесь нет — только адрес сервера. Подключается, когда человек вошёл (Firebase) и сервер ответил на /me.
   В локальном просмотре (?preview / file://) остаётся прежний прототип без списаний. */
(function () {
  const STUDIO_API = 'https://api.alievai.com';
  const W = (ru, ky, en) => tr(L3(ru, ky, en || ru));
  const LIVE = { on: false, me: null, curated: null, timers: [] };
  window.LIVE = LIVE;
  const abs = (u) => (u && u.startsWith('/m/') ? STUDIO_API + u : u);

  async function api(path, opt = {}) {
    const tok = window.getIdToken ? await window.getIdToken() : null;
    const isForm = opt.body instanceof FormData;
    const r = await fetch(STUDIO_API + path, { method: opt.method || (opt.body ? 'POST' : 'GET'),
      headers: { ...(isForm ? {} : { 'Content-Type': 'application/json' }), Authorization: 'Bearer ' + tok },
      body: opt.body ? (isForm ? opt.body : JSON.stringify(opt.body)) : undefined });
    const j = await r.json().catch(() => ({}));
    // 15.12: новый аккаунт без проверки «я не робот» — проходим её и повторяем запрос один раз
    if (r.status === 403 && j.error === 'human' && !opt._h && window.AALGuard) {
      const u = window._aalUser && window._aalUser(); if (u) { const g = await window.AALGuard.human(u, 'login'); if (g.ok) return api(path, { ...opt, _h: 1 }); }
    }
    if (!r.ok) { const e = new Error(j.error || 'http ' + r.status); e.status = r.status; e.data = j; throw e; }
    return j;
  }
  LIVE.api = api; LIVE.abs = abs;

  /* 18.12: студия сразу показывает последний сохранённый баланс (st_bal), ещё до ответа сервера. Пока сервер не ответил (LIVE.on = false),
     «Создать» и «Я оплатил(а)» НЕ уходят в прототип (он «списывал» только в браузере и показывал ненастоящий ролик) — ждём сервер.
     Прототип остаётся только в локальном просмотре (localhost / file://). Списание и баланс всегда считает сервер. */
  const PROTO = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
  async function liveReady() {
    if (LIVE.on) return true;
    if (PROTO) return false;
    toast(W('Загружаем баланс…', 'Баланс жүктөлүүдө…', 'Loading your balance…'));
    for (let i = 0; i < 48 && !LIVE.on; i++) await new Promise((r) => setTimeout(r, 250));
    if (LIVE.on) return true;
    toast(W('Нет связи с сервером студии. Попробуйте ещё раз через минуту.', 'Студиянын серверине байланыш жок. Бир мүнөттөн кийин кайра аракет кылыңыз.', 'No connection to the studio server. Please try again in a minute.'));
    return null;
  }
  // баланс с сервера → на экран и в st_bal (для мгновенного показа при следующем открытии)
  function setBal(c) {
    if (typeof c !== 'number' || !isFinite(c)) return;
    S.bal = c; S.balReady = true; if (LIVE.me) LIVE.me.credits = c;
    try { localStorage.setItem('st_bal', JSON.stringify({ u: window.myUid ? window.myUid() : '', c })); } catch (e) {}
    renderBal(); try { renderBalance(); } catch (e) {}
  }
  LIVE.setBal = setBal;

  /* ── цены: каталог и формула в index.html (price), здесь только наценка ученика с сервера ── */
  window.voiceCost = voiceCost = function () {
    const n = voChars(); if (S.vo === 'model' || !n) return 0;
    const mk = LIVE.on && LIVE.me && LIVE.me.student ? LIVE.me.markup : 1.5;
    const parts = S.vo === 'heroes' ? Object.values(S.voHeroes).filter((h) => (h.line || '').trim()).map((h) => h.line.length) : [n];
    return parts.reduce((a, c) => a + Math.max(9, Math.ceil(((c * VO.perChar + VO.fix) * USD * mk - 9) / 10) * 10 + 9), 0);
  };

  /* ── запуск после входа ── */
  async function boot() {
    if (LIVE.on || !window.getIdToken) return;
    try {
      LIVE.me = (LIVE.meP && await LIVE.meP) || await api('/me'); LIVE.meP = null;   // 18.12: ответ /me уже получен при входе — второй раз не ждём
      STU_MK = LIVE.me.student ? LIVE.me.markup : null; setLiveModels(LIVE.me.models); Object.entries(LIVE.me.tplModel || {}).forEach(([id, m]) => { const X = TEMPLATES.find((z) => z.id === id); if (X) X.rec = m; });   // мультяшные шаблоны → Kling 3.0 Omni (когда на сервере есть ключ)
      if (LIVE.me.student) PACKS.forEach((p) => (p.b = 0));   // ученику ×1,3 и без бонуса пакетов
      LIVE.on = true;
      try { localStorage.setItem('st_bal', JSON.stringify({ u: window.myUid ? window.myUid() : '', c: LIVE.me.credits })); } catch (e) {}   // 18.12: баланс для мгновенного показа при следующем открытии
      S.bal = LIVE.me.credits; S.balReady = true; S.hist = []; S.lib = [];
      if (!LIVE.me.admin && !LIVE.me.beta) document.querySelector('.proto')?.remove();   // студия открыта клиентам — плашка «Прототип» не нужна
      if (LIVE.me.admin) { const pr = document.querySelector('.proto'); if (pr) { pr.dataset.i = 'proto_admin'; pr.textContent = t('proto_admin'); pr.hidden = false; } }   // плашка — только админу (решение автора 14.12)
      if (false && LIVE.me.beta) { const pr = document.querySelector('.proto'); if (pr) { pr.dataset.i = 'proto_beta'; pr.textContent = t('proto_beta'); } }   // через data-i — меняется вместе с языком
      if (LIVE.me.name) S.name = LIVE.me.name;
      window.giReady && giReady();
      renderAll(); $('lib').innerHTML = '<div class="skel vid"></div>'.repeat(4);   // скелетоны, пока грузятся ролики
      if (S.view === 'balance') payPrefetch();
      await loadLib(); adminCard();
      api('/voices/curated').then((j) => { LIVE.curated = j.voices || []; renderVoice(); }).catch(() => {});
    } catch (e) {
      if (e.status === 403 && e.data && e.data.error === 'studio_closed') return;
      S.balReady = true; renderBal(); console.log('studio api off:', e.message);
    }
  }
  // пускать ли не-админа: сервер отвечает на /me (все при OPEN=1), а не 403 studio_closed
  // 18.12 скорость: один запрос /me при входе — его ответ берёт boot() (раньше /me ходил дважды подряд)
  window.liveMe = function () { LIVE.meP = api('/me').catch(() => null); return LIVE.meP; };
  window.liveBetaCheck = async function () { try { await api('/me'); return true; } catch (e) { return false; } };   // сервер сам решает
  const origShowApp = window.showApp;
  window.showApp = showApp = function (email) { origShowApp(email); setTimeout(boot, 0); };
  const origGo = window.go;
  window.go = go = function (v, a) { origGo(v, a); if (v === 'balance' && LIVE.on) payPrefetch(); };

  /* ── 14.12: шаблон с лицами + загружено реальное фото → модель Kling 3.0 720p (сервер ставит её сам, /me.tplPhoto). Без фото — модель шаблона ── */
  function kPhotoModel() {
    if (!LIVE.on || !LIVE.me || !S.tpl) return false;
    const pm = (LIVE.me.tplPhoto || {})[S.tpl]; if (!pm || !CATALOG[pm] || !model(pm)) return false;
    const X = TEMPLATES.find((z) => z.id === S.tpl), enough = S.photos.length >= ((LIVE.me.tplPhotoMin || {})[S.tpl] || 1), want = enough ? pm : tplModel(X).id;   // парфюм: Kling только когда есть и флакон, и лицо
    if (S.model === want) return false;
    S.model = want; S.res = enough ? '720p' : resOf(S.model, S.res); const c = cfgFor(model(S.model)); S.len = c.len; S.parts = c.parts; return true;
  }
  const _lvRenderPhotos = renderPhotos; renderPhotos = function () { _lvRenderPhotos(); if (kPhotoModel()) { renderSeg(); renderModels(); renderSummary(); } };
  const _lvRenderSummary = renderSummary; renderSummary = function () { if (kPhotoModel()) { renderSeg(); renderModels(); } _lvRenderSummary(); };
  /* ── шаблоны с реальными лицами: «Скоро», пока BytePlus не принимает фото реальных людей (список с сервера /me.tplSoon) ── */
  const tplSoon = (id) => LIVE.on && ((LIVE.me && LIVE.me.tplSoon) || []).includes(id);
  const soonMsg = () => W('Скоро: шаблоны с реальными лицами временно недоступны. Мультяшные шаблоны работают.', 'Жакында: чыныгы жүздөр менен шаблондор убактылуу жеткиликсиз. Мультфильм шаблондору иштейт.', 'Soon: templates with real faces are temporarily unavailable. Cartoon templates work.');
  const origVCard = window.vCard;
  window.vCard = vCard = function (x) {
    const h = origVCard(x); if (!x || !tplSoon(x.id)) return h;
    return h   // 14.12: карточка «Скоро» — как остальные (без полупрозрачности), только плашка; страница открывается, кнопка неактивна
      .replace('<div class="bdg">', `<div class="bdg"><span class="ser">${esc(t('soon_b'))}</span>`);
  };
  window.liveSoonTpl = function (id) { if (LIVE.me && LIVE.me.admin) return useTpl(id); toast(soonMsg()); };   // админ может проверять
  const origUseTpl = window.useTpl;
  window.useTpl = useTpl = function (id, keep) { return origUseTpl(id, keep); };   // 13.12: шаблон «Скоро» тоже открывается (модель + неактивная кнопка); запуск закрыт ниже и на сервере (409)

  /* ── «Мои ролики» из сервера ── */
  const ST = { succeeded: 'ready', failed: 'err' };
  function toLib(j) {
    const X = TEMPLATES.find((z) => z.id === j.tpl);
    const title = j.title || (X ? tr(X.n) : 'Seedance');
    return { id: j.id, group: j.group, t: { ru: title, ky: title, en: title }, tpl: X ? j.tpl : 'copydad', fmt: X ? X.fmt : 'cinema', len: j.duration,
      parts: j.parts, part: j.part, ar: j.ratio === '9:16' ? 'v' : 'h', ratio: j.ratio, m: j.model, p: j.credits, st: ST[j.status] || 'work',
      when: whenOf(j.createdAt), show: !!j.show, video: abs(j.video), frame: abs(j.lastFrame), error: j.error, costUsd: j.costUsd, own: !X };
  }
  function whenOf(ts) { const d = (Date.now() - Date.parse(ts)) / 864e5; return d < 0.05 ? 'min_ago' : d < 1 ? 'today' : 'yest'; }
  async function loadLib() {
    try { const j = await api('/jobs'); setBal(j.credits); S.lib = (j.jobs || []).filter((x) => !['tts', 'cv', 'image'].includes(x.kind)).map(toLib); window.giJobs && giJobs((j.jobs || []).filter((x) => x.kind === 'image')); renderLib(); renderBal(); renderBalance(); renderSummary(); } catch (e) {}
  }
  const origRenderLib = window.renderLib;
  window.renderLib = renderLib = function () {
    origRenderLib();
    if (!LIVE.on) return;
    // настоящий кадр вместо рисунка + «2/2» для серий
    const list = S.lib.filter((v) => S.filter === 'all' || v.st === S.filter);
    document.querySelectorAll('#lib .vid').forEach((el) => { const v = list[Number(el.dataset.i)]; if (!v) return;   // masonry меняет порядок в DOM → индекс из data-i
      const th = el.querySelector('.th');
      // обложка шаблона только у роликов из шаблона; у своего промпта и у готовых роликов — не показываем чужую картинку
      if (v.video || v.own) th.querySelectorAll('.po,.art').forEach((n) => n.remove());
      if (!v.video && v.own) th.insertAdjacentHTML('afterbegin', '<div style="position:absolute;inset:0;background:linear-gradient(160deg,#1b2b3d,#0b1622)"></div>');
      if (v.video) { const vid = document.createElement('video'); if (v.frame) vid.poster = v.frame;
        vid.src = v.video + '#t=0.5'; vid.muted = true; vid.playsInline = true; vid.preload = 'metadata';
        vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; th.prepend(vid); }
      if (v.parts > 1) { const b = el.querySelector('.bd b'); if (b) b.textContent += ` · ${v.part}/${v.parts}`; }
      if (v.st === 'err' && v.error) el.querySelector('.bd').insertAdjacentHTML('beforeend', `<span style="color:var(--muted);font-size:11.5px">${esc(W('Кредиты возвращены', 'Кредиттер кайтарылды', 'Credits refunded'))}</span>`);
    });
  };
  const origOpenVid = window.openVid;
  window.openVid = openVid = function (i) {
    const v = S.lib[i];
    if (!LIVE.on || !v || !v.id) return origOpenVid(i);
    if (v.st === 'err') { toast(W('Не получилось: ', 'Болгон жок: ', 'Failed: ') + (v.error || '') + '. ' + W('Кредиты вернулись.', 'Кредиттер кайтты.', 'Credits refunded.')); return; }
    if (v.st !== 'ready') { toast(t('s_work')); return; }
    const parts = S.lib.filter((x) => x.group === v.group && x.st === 'ready').sort((a, b) => a.part - b.part);
    showResult({ tpl: v.tpl, title: tr(v.t), fmt: v.fmt, len: v.len, parts: v.parts || 1, ar: v.ar, ratio: v.ratio, m: v.m, p: v.p, idea: tr(v.t),
      video: v.video, videos: parts.map((x) => x.video), jobId: v.id });
  };

  /* ── сжатие фото перед отправкой (до 1280 px, JPEG) ── */
  function shrink(dataUrl, max = 1280) {
    return new Promise((res) => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', 0.86)); }; im.onerror = () => res(null); im.src = dataUrl; });
  }

  LIVE.shrink = shrink; LIVE.reload = () => loadLib();
  /* ── блокировка проверкой: причина и правила ── */
  LIVE.blocked = (d, img) => showBlocked(d, img);
  function showBlocked(d, img) {
    const L = S.lang === 'ky' ? 'ky' : 'ru';
    const reason = (L === 'ky' ? d.reasonKy : d.reason) || W('Запрос нарушает правила студии.', 'Суроо студиянын эрежелерин бузат.');
    let box = document.getElementById('liveBlock');
    if (!box) { box = document.createElement('div'); box.id = 'liveBlock'; box.className = 'modal'; document.body.appendChild(box); }
    box.innerHTML = `<div class="panel" style="max-width:460px;margin:12vh auto;padding:1.4rem;position:relative">
      <h3 style="margin:0 0 .6rem">${esc(img ? W('Картинка не отправлена', 'Сүрөт жөнөтүлгөн жок', 'Image not sent') : W('Ролик не отправлен', 'Ролик жөнөтүлгөн жок', 'Video not sent'))}</h3>
      <p style="margin:0 0 .6rem">${esc(reason)}</p>
      <p style="margin:0 0 .6rem;color:var(--muted)">${esc(W('Кредиты не списаны. Измените текст или фото и попробуйте снова.', 'Кредиттер алынган жок. Текстти же сүрөттү өзгөртүп, кайра аракет кылыңыз.', 'No credits were charged.'))}</p>
      ${d.warning ? `<div class="lnote" style="border-color:var(--red)"><b>${esc(W('Третья блокировка подряд.', 'Катары менен үчүнчү бөгөт.', 'Third block in a row.'))}</b> ${esc(L === 'ky' ? d.rulesKy : d.rules)}</div>` : ''}
      <button class="btn btn-sm" style="margin-top:1rem" onclick="this.closest('#liveBlock').remove()">${esc(W('Понятно', 'Түшүндүм', 'OK'))}</button></div>`;
    box.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:80';
  }

  /* ── генерация ── */
  const origStart = window.startGen, origCancel = window.cancelGen;
  window.startGen = startGen = async function () {
    if (S.tpl && tplSoon(S.tpl) && !(LIVE.me && LIVE.me.admin)) { toast(soonMsg()); return; }
    if (!LIVE.on) { const ok = await liveReady(); if (ok === false) return origStart(); if (!ok) return; }
    const idea = $('idea').value.trim();
    if (!idea && !S.custom) { toast(t('toast_empty')); $('idea').focus(); return; }
    const X = TEMPLATES.find((z) => z.id === S.tpl);
    if (X && X.fields.some((f) => !f.opts && !S.vals[f.k] && f.k !== 'FRIEND')) { toast(t('fill')); $('tplBox').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const m = model(S.model), c = cfgFor(m), p = totalCost();
    if (!LIVE.me.admin && p > S.bal) { toast(t('toast_low')); go('balance'); return; }
    const btns = document.querySelectorAll('[onclick*="startGen"]'); btns.forEach((b) => (b.disabled = true));
    try {
      const imgs = (await Promise.all([...(X && !X.photos.length ? [] : S.photos), ...(S.custom ? S.refs : [])].slice(0, (LIVE.me.draftTpl || []).includes(S.tpl) ? 7 : 4).map((u) => shrink(u)))).filter(Boolean);
      // фото людей → нужна галочка «это я или человек дал согласие»
      const face = !!imgs.length;
      if (face && !($('faceOkBox') || {}).checked) { toast(t('face_ok')); const fo = $('faceOk'); if (fo) { fo.classList.remove('hidden'); fo.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return; }
      const vals = Object.entries(S.vals || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('; ');
      const prompt = S.custom && S.prompt ? S.prompt : X && X.story ? tplStory(X) : idea + (vals ? ' (' + vals + ')' : '');
      const title = X ? tr(X.n) + (S.vals.NAME || S.vals.HERO ? ' — ' + (S.vals.NAME || S.vals.HERO) : '') : idea.split(/[.:!?,—]/)[0].slice(0, 42);
      const body = { model: m.id, duration: c.len, parts: c.parts, res: resOf(m.id, S.res), ratio: S.ratio, prompt, title, images: imgs, audio: true, ...(face ? { consent: true } : {}),
        ...(S.tpl && !S.custom ? { tpl: S.tpl, vals: S.vals } : {}) };
      let r;
      try { r = await api('/jobs', { body }); }
      catch (e) {
        if (e.data && e.data.error === 'blocked') { showBlocked(e.data); return; }
        if (e.status === 402) { if (e.data) setBal(e.data.credits); toast(t('toast_low')); go('balance'); return; }   // баланс — как на сервере
        if (e.data && e.data.error === 'consent_required') { toast(t('face_ok')); return; }
        if (e.data && e.data.error === 'real_photo') { toast(t('real_photo')); return; }
        if (e.data && ['day_limit', 'day_cap', 'paused', 'kling_low'].includes(e.data.error)) { toast(t('lim_' + e.data.error)); return; }
        if (e.status === 429) { toast(W('Уже идут 4 ролика — дождитесь готовых.', '4 ролик даярдалып жатат — күтө туруңуз.', '4 videos already in progress.')); return; }
        toast(W('Ошибка сервера: ', 'Сервер катасы: ', 'Server error: ') + e.message); return;
      }
      setBal(r.credits);
      S.last = { idea, img: S.photos[0] || null, tpl: S.tpl || 'copydad', title, fmt: S.fmt, len: c.len, parts: c.parts, ar: S.ar, ratio: S.ratio, m: m.id, p: r.charged, jobs: r.jobs, t0: Date.now(), audio: [] };
      $('genSub').textContent = fmtName(S.fmt) + ' · ' + lenTxt() + ' · ' + mName(m) + ' · −' + num(r.charged) + ' ' + t('cr');
      go('gen'); voiceOver(S.last); poll(S.last);
    } finally { btns.forEach((b) => (b.disabled = false)); }
  };
  window.cancelGen = cancelGen = function () {
    if (!LIVE.on) return origCancel();
    // BytePlus нельзя остановить после старта — ролик доделается и будет в «Моих роликах»
    LIVE.timers.forEach(clearTimeout); LIVE.timers = []; clearInterval(S.timer); S.timer = null;
    toast(W('Ролик доделается в фоне и появится в «Мои ролики».', 'Ролик фондо бүтүп, «Менин роликтеримде» пайда болот.', 'It will finish in the background.')); go('library'); loadLib();
  };
  function drawGen(L, statuses) {
    const m = model(L.m), sec = (Date.now() - L.t0) / 1000, eta = { mini: 120, fast2: 120, seed2: 240, flash25: 180, draft25: 120, seed25: 300 }[m.id] || 180;
    const done = statuses.filter((s) => s === 'succeeded').length, run = statuses.some((s) => s === 'running');
    let pc = Math.min(95, Math.round(5 + (sec / eta) * 85)); if (!run && pc > 30 && !done) pc = 30; if (done === statuses.length) pc = 100;
    const cur = pc >= 100 ? 5 : pc < 10 ? 0 : run ? (pc < 60 ? 2 : 3) : 1;
    $('pct').textContent = pc + '%'; $('bar').style.width = pc + '%';
    $('steps').innerHTML = STEPS.map((s, i) => `<div class="step ${i < cur ? 'done' : i === cur ? 'on' : ''}"><span class="ic">${i < cur ? '✓' : ''}</span>${esc(t(s))}${i === cur && pc < 100 ? '<span class="eta">' + esc(tr(m.eta)) + '</span>' : ''}</div>`).join('');
  }
  async function poll(L) {
    LIVE.timers.forEach(clearTimeout); LIVE.timers = [];
    clearInterval(S.timer); S.timer = setInterval(() => drawGen(L, L.jobs.map((j) => j.status)), 1000);
    const tick = async () => {
      try {
        const res = await Promise.all(L.jobs.map((j) => (['succeeded', 'failed'].includes(j.status) ? { job: j } : api('/jobs/' + j.id))));
        L.jobs = res.map((x) => x.job);
      } catch (e) {}
      const st = L.jobs.map((j) => j.status);
      if (st.every((s) => s === 'succeeded')) {
        clearInterval(S.timer); S.timer = null; drawGen(L, st);
        L.videos = L.jobs.sort((a, b) => a.part - b.part).map((j) => abs(j.video)); L.video = L.videos[0]; L.jobId = L.jobs[0].id;
        await loadLib(); showResult(L); return;
      }
      if (st.some((s) => s === 'failed')) {
        clearInterval(S.timer); S.timer = null; await loadLib();
        const err = (L.jobs.find((j) => j.status === 'failed') || {}).error || '';
        toast(W('Не получилось: ', 'Болгон жок: ', 'Failed: ') + err.slice(0, 80) + '. ' + W('Кредиты вернулись.', 'Кредиттер кайтты.', 'Credits refunded.'));
        go('library'); return;
      }
      LIVE.timers.push(setTimeout(tick, 7000));
    };
    LIVE.timers.push(setTimeout(tick, 5000));
  }

  window.liveFinal = async function (jobId) {
    const L0 = S.out || {};
    try {
      const r = await api('/jobs', { body: { fromDraft: jobId } });
      setBal(r.credits);
      S.last = { ...L0, m: 'seed25', p: r.charged, jobs: r.jobs, t0: Date.now(), audio: [], video: null, videos: null, jobId: null };
      $('genSub').textContent = 'Seedance 2.5 · 720p · −' + num(r.charged) + ' ' + t('cr'); go('gen'); poll(S.last);
    } catch (e) { if (e.status === 402) { if (e.data) setBal(e.data.credits); toast(t('toast_low')); go('balance'); } else toast(e.message); }
  };
  /* ── результат: настоящее видео, части для автомонтажа, озвучка ── */
  const origShow = window.showResult;
  window.showResult = showResult = function (L) {
    origShow(L);
    document.getElementById('draftFin')?.remove();
    if (!L.video) return;
    $('resArt').innerHTML = `<video src="${L.video}" controls playsinline style="width:100%;height:100%;object-fit:contain;background:#000"></video>`;
    { const rv = $('resArt').querySelector('video'); rv.addEventListener('loadedmetadata', () => { if (rv.videoWidth) setPlayerAr(rv.videoWidth + '/' + rv.videoHeight); }); }   // рамка = пропорции готового ролика
    const pb = $('player').querySelector('.pbtn'); if (pb) pb.style.display = 'none';
    if (L.m === 'draft25' && L.jobId) {
      const fin = price(model('seed25'), L.len, '720p', L.ratio || (L.ar === 'v' ? '9:16' : '16:9'));
      $('resScript').insertAdjacentHTML('beforebegin', `<div class="lnote" id="draftFin" style="margin:.8rem 0">${esc(W('Это черновик 480p. Нравится сцена? Сделаем её в хорошем качестве (Seedance 2.5, 720p) по тому же черновику.', 'Бул 480p черновик. Сахна жакса, ошол эле черновик менен жакшы сапатта жасайбыз (Seedance 2.5, 720p).', 'This is a 480p draft.'))}
        <br><button class="btn btn-gold btn-sm" style="margin-top:.5rem" onclick="liveFinal('${L.jobId}')">${esc(W('Сделать в хорошем качестве', 'Жакшы сапатта жасоо', 'Make in good quality'))} · ${num(fin)} ${esc(t('cr'))}</button></div>`);
    }
    if (L.audio && L.audio.length) $('resScript').insertAdjacentHTML('beforeend', '<br>' + L.audio.map((a) => `<audio src="${a}" controls style="width:100%;margin-top:.4rem"></audio>`).join(''));
  };
  const origParts = window.partsFor;
  window.partsFor = partsFor = (L) => (L.videos && L.videos.length ? L.videos : origParts(L));
  // «Скачать» без монтажа — само видео
  const origDl = window.dlResult;
  if (origDl) window.dlResult = dlResult = function () { if (S.out && S.out.video && !S.resBlob) { const a = document.createElement('a'); a.href = S.out.video; a.download = 'aliev-studio.mp4'; a.click(); return; } origDl(); };

  async function voiceOver(L) {
    if (S.vo === 'model') return;
    const lang = S.voLang || S.lang;
    const lines = S.vo === 'narr' ? [{ text: S.voText, v: pickFor('narrator') }]
      : Object.entries(S.voHeroes).filter(([, h]) => (h.line || '').trim()).map(([i, h]) => ({ text: h.line, v: pickFor('hero' + i) }));
    for (const ln of lines) {
      if (!ln.v) continue;
      try { const r = await api('/tts', { body: { text: ln.text, voice: ln.v.id, owner: ln.v.owner || null, name: ln.v.name, lang } });
        L.audio.push(abs(r.url)); if (typeof r.credits === 'number') setBal(r.credits); else setBal(S.bal - (r.charged || 0)); }
      catch (e) { toast(W('Озвучка не получилась, кредиты за неё вернулись.', 'Үн коштоо болгон жок, кредиттер кайтты.', 'Voice-over failed, refunded.')); }
    }
  }

  /* ── голоса: подборка, поиск по библиотеке, «Мой голос», избранное ── */
  const GROUPS = { male: W('Мужские', 'Эркек', 'Male'), female: W('Женские', 'Аял', 'Female'), kids: W('Детские', 'Балдар', 'Kids'), old: W('Пожилые', 'Улгайган', 'Elderly'), narrator: W('Диктор', 'Диктор', 'Narrator'), cartoon: W('Мультяшные', 'Мультфильм', 'Cartoon') };
  LIVE.pick = {};   // role → voice {id, name, owner, preview}
  function pickFor(role) {
    if (LIVE.pick[role]) return LIVE.pick[role];
    const fav = LIVE.me && LIVE.me.favVoices && LIVE.me.favVoices[roleName(role)];
    if (fav) return fav;
    const c = LIVE.curated || []; const want = role === 'narrator' ? 'narrator' : ['male', 'female', 'kids'][+role.slice(4)] || 'male';
    return c.find((v) => v.g === want) || c[0] || null;
  }
  const roleName = (role) => (role === 'narrator' ? 'narrator' : (heroRoles()[+role.slice(4)] || role));
  // пример голоса: сохранённая фраза студии (sKy/sRu) → превью ElevenLabs на этом языке → общее превью
  const prevL = (v, l) => abs(l === 'ky' ? v.sKy || v.previewKy : v.sRu || v.previewRu) || null;
  const prevOf = (v) => { const L = S.voLang || S.lang; return prevL(v, L === 'ky' ? 'ky' : 'ru') || prevL(v, L === 'ky' ? 'ru' : 'ky') || v.preview; };
  const vName = (v) => (v.top ? (v.top === 'f' ? W('Женский', 'Кыз', 'Female') : W('Мужской', 'Эркек', 'Male')) : v.name);
  const plBtns = (v) => ['ky', 'ru'].map((l) => { const u = prevL(v, l); return u ? `<button class="pl" title="${l.toUpperCase()}" onclick="liveListen('${esc(u)}',event)">▶ ${l.toUpperCase()}</button>` : ''; }).join('');
  let audio;
  window.liveListen = (url, ev) => { ev && ev.stopPropagation(); if (!url) { toast(W('У этого голоса нет примера', 'Мисал жок', 'No sample')); return; } if (audio) audio.pause(); audio = new Audio(url); audio.play().catch(() => {}); };

  const origRenderVoice = window.renderVoice;
  window.renderVoice = renderVoice = function () {
    origRenderVoice();
    if (!LIVE.on || S.vo === 'model') return;
    const card = (role) => { const v = pickFor(role); const fav = LIVE.me.favVoices && LIVE.me.favVoices[roleName(role)];
      return `<div class="voice on" onclick="livePicker('${role}')"><span class="av">🎙</span><span><b>${esc(v ? vName(v) : W('Выбрать голос', 'Үн тандоо', 'Choose voice'))}</b><small>${esc(v ? (GROUPS[v.g] || v.accent || '') : '')}${fav && v && fav.id === v.id ? ' · ★' : ''}</small></span>
        ${v ? (plBtns(v) || `<button class="pl" onclick="liveListen('${esc(prevOf(v) || '')}',event)">${t('vo_listen')}</button>`) : ''}<button class="pl" onclick="event.stopPropagation();livePicker('${role}')">${esc(W('Сменить', 'Алмаштыруу', 'Change'))}</button></div>`; };
    if (S.vo === 'narr') { const g = $('voBody').querySelector('.voices'); if (g) g.outerHTML = `<div class="voices" style="grid-template-columns:1fr">${card('narrator')}</div>`; }
    else $('voBody').querySelectorAll('.hero-v').forEach((h, i) => { const sel = h.querySelector('select'); if (sel) sel.outerHTML = `<div style="flex:1;margin-left:.6rem">${card('hero' + i)}</div>`; });
  };

  let PK = { role: 'narrator', tab: 'cur', q: '', res: [], page: 0 };
  window.livePicker = function (role) { PK = { ...PK, role, res: [], page: 0 }; drawPicker(); };
  window.livePk = function (k, v) { PK[k] = v; if (k === 'tab' && v === 'all' && !PK.res.length) libSearch(); drawPicker(); };
  window.liveChoose = function (i, src) {
    const v = (src === 'cur' ? LIVE.curated : src === 'my' ? [myVoiceObj()] : PK.res)[i]; LIVE.pick[PK.role] = v;
    document.getElementById('livePicker').remove(); renderVoice(); renderSummary();
  };
  window.liveFav = async function (i, src, ev) {
    ev.stopPropagation();
    const v = (src === 'cur' ? LIVE.curated : src === 'my' ? [myVoiceObj()] : PK.res)[i];
    try { const r = await api('/voices/favorite', { body: { role: roleName(PK.role), voiceId: v.id, name: v.name, owner: v.owner || null } });
      LIVE.me.favVoices = r.favVoices; LIVE.pick[PK.role] = v; toast(W('Голос героя сохранён для всех серий', 'Каармандын үнү бардык серияларга сакталды', 'Saved for all episodes')); drawPicker(); renderVoice(); }
    catch (e) { toast(e.message); }
  };
  const myVoiceObj = () => (LIVE.me.myVoice ? { id: LIVE.me.myVoice.id, name: W('Мой голос', 'Менин үнүм', 'My voice'), owner: null, g: 'my' } : null);
  async function libSearch(more) {
    try { const j = await api(`/voices/library?q=${encodeURIComponent(PK.q)}&lang=${S.voLang || S.lang}&page=${PK.page}`);
      PK.res = more ? PK.res.concat(j.voices) : j.voices; PK.more = j.more; drawPicker(); } catch (e) { toast(e.message); }
  }
  window.liveSearch = () => { PK.q = document.getElementById('pkQ').value.trim(); PK.page = 0; libSearch(); };
  window.liveMore = () => { PK.page++; libSearch(true); };
  function row(v, i, src) {
    const fav = LIVE.me.favVoices && LIVE.me.favVoices[roleName(PK.role)];
    return `<div class="voice" onclick="liveChoose(${i},'${src}')"><span class="av">🎙</span><span style="flex:1"><b>${esc(vName(v))}</b><small>${esc([v.top ? v.name : '', v.gender, v.age, v.accent].filter(Boolean).join(' · '))}${v.langs && v.langs.includes('ky') ? ' · KY' : ''}</small></span>
      ${plBtns(v) || `<button class="pl" onclick="liveListen('${esc(prevOf(v) || '')}',event)">${t('vo_listen')}</button>`}<button class="pl" title="★" onclick="liveFav(${i},'${src}',event)">${fav && fav.id === v.id ? '★' : '☆'}</button></div>`;
  }
  function drawPicker() {
    let box = document.getElementById('livePicker');
    if (!box) { box = document.createElement('div'); box.id = 'livePicker'; box.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:80;overflow:auto'; box.onclick = (e) => { if (e.target === box) box.remove(); }; document.body.appendChild(box); }
    const tabs = [['cur', W('Подборка', 'Тандалган', 'Picks')], ['all', W('Все голоса', 'Бардык үндөр', 'All voices')], ['my', W('Мой голос', 'Менин үнүм', 'My voice')]];
    let body = '';
    if (PK.tab === 'cur') {
      const c = LIVE.curated || [];
      const topI = c.map((v, i) => [v, i]).filter(([v]) => v.top);
      body = c.length ? (topI.length ? `<div class="lbl" style="margin:.8rem 0 .4rem">${esc(W('Популярные', 'Популярдуу', 'Popular'))}</div><div class="voices">${topI.map(([v, i]) => row(v, i, 'cur')).join('')}</div>` : '') + Object.keys(GROUPS).map((g) => { const items = c.map((v, i) => [v, i]).filter(([v]) => v.g === g && !v.top); return items.length ? `<div class="lbl" style="margin:.8rem 0 .4rem">${esc(GROUPS[g])}</div><div class="voices">${items.map(([v, i]) => row(v, i, 'cur')).join('')}</div>` : ''; }).join('')
        : `<p>${esc(W('Подборка загружается…', 'Жүктөлүүдө…', 'Loading…'))}</p>`;
    } else if (PK.tab === 'all') {
      body = `<div style="display:flex;gap:.5rem;margin:.6rem 0"><input id="pkQ" value="${esc(PK.q)}" placeholder="${esc(W('Поиск: бабушка, диктор, мальчик…', 'Издөө…', 'Search…'))}" style="flex:1" onkeydown="if(event.key==='Enter')liveSearch()"><button class="btn btn-sm" onclick="liveSearch()">${esc(W('Найти', 'Табуу', 'Search'))}</button></div>
        <div class="voices">${PK.res.map((v, i) => row(v, i, 'all')).join('')}</div>${PK.more ? `<button class="btn btn-sm" style="margin-top:.6rem" onclick="liveMore()">${esc(W('Ещё', 'Дагы', 'More'))}</button>` : ''}`;
    } else {
      const mv = myVoiceObj();
      body = (mv ? `<div class="voices" style="margin:.6rem 0">${row(mv, 0, 'my')}</div><p style="color:var(--muted)">${esc(W('Можно записать заново — старый голос заменится.', 'Кайра жазсаңыз болот.', 'You can re-record.'))}</p>` : '') +
        `<p>${esc(W('Только ваш собственный голос. Чужие голоса (знакомых, артистов) клонировать нельзя.', 'Өз үнүңүз гана. Башкалардын үнүн клондоого болбойт.', 'Your own voice only.'))}</p>
        <label style="display:flex;gap:.5rem;align-items:flex-start;margin:.6rem 0"><input type="checkbox" id="pkConsent"> <span>${esc(W('Это мой голос, я даю согласие на создание его цифровой копии для моих роликов в студии.', 'Бул менин үнүм, студиядагы роликтерим үчүн анын санариптик көчүрмөсүн түзүүгө макулмун.', 'This is my voice and I consent.'))}</span></label>
        <p style="color:var(--muted);font-size:13px">${esc(W('Запишите 1–2 минуты спокойной речи в тишине или загрузите аудиофайл.', 'Тынч жерде 1–2 мүнөт сүйлөп жазыңыз же аудио файл жүктөңүз.', 'Record 1–2 minutes or upload a file.'))}</p>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="btn btn-sm" id="pkRec" onclick="liveRec()">● ${esc(W('Записать', 'Жазуу', 'Record'))}</button>
        <label class="btn btn-sm">${esc(W('Загрузить файл', 'Файл жүктөө', 'Upload'))}<input type="file" accept="audio/*" id="pkFile" style="display:none" onchange="liveRecFile(this.files[0])"></label><span id="pkSt" style="align-self:center"></span></div>
        <button class="btn btn-gold btn-sm" style="margin-top:.8rem" onclick="liveClone()">${esc(W('Создать мой голос', 'Менин үнүмдү түзүү', 'Create my voice'))}</button>`;
    }
    box.innerHTML = `<div class="panel" style="max-width:640px;margin:6vh auto;padding:1.2rem;position:relative">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(W('Голос', 'Үн', 'Voice'))}: ${esc(roleName(PK.role) === 'narrator' ? GROUPS.narrator : roleName(PK.role))}</b><button class="pl" onclick="document.getElementById('livePicker').remove()">✕</button></div>
      <div class="seg" style="margin:.7rem 0">${tabs.map(([k, n]) => `<button class="${PK.tab === k ? 'on' : ''}" onclick="livePk('tab','${k}')">${esc(n)}</button>`).join('')}</div>
      <div class="lnote" style="margin:0 0 .4rem">${esc(W('☆ — сделать голосом этого героя во всех сериях.', '☆ — бул каармандын бардык серияларындагы үнү.', '☆ — use for this hero in all episodes.'))}</div>${body}</div>`;
  }
  let rec = null, recBlob = null;
  window.liveRec = async function () {
    const b = document.getElementById('pkRec'), st = document.getElementById('pkSt');
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach((x) => x.stop()); recBlob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); st.textContent = '✓ ' + Math.round((Date.now() - t0) / 1000) + ' ' + t('sec'); b.textContent = '● ' + W('Записать заново', 'Кайра жазуу', 'Re-record'); clearInterval(iv); };
      const t0 = Date.now(); rec.start(); b.textContent = '■ ' + W('Стоп', 'Токтотуу', 'Stop');
      const iv = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); st.textContent = s + ' / 120 ' + t('sec'); if (s >= 120) rec.stop(); }, 500);
    } catch (e) { toast(W('Нет доступа к микрофону', 'Микрофонго уруксат жок', 'No microphone access')); }
  };
  window.liveRecFile = (f) => { if (f) { recBlob = f; document.getElementById('pkSt').textContent = '✓ ' + f.name; } };
  window.liveClone = async function () {
    if (!document.getElementById('pkConsent').checked) { toast(W('Отметьте согласие', 'Макулдукту белгилеңиз', 'Tick the consent box')); return; }
    if (!recBlob) { toast(W('Сначала запишите или загрузите голос', 'Алгач үнүңүздү жазыңыз', 'Record first')); return; }
    const fd = new FormData(); fd.append('consent', 'yes'); fd.append('files', recBlob, recBlob.name || 'my-voice.webm');
    document.getElementById('pkSt').textContent = W('Создаём…', 'Түзүлүүдө…', 'Creating…');
    try { const r = await api('/voices/clone', { body: fd }); LIVE.me.myVoice = r.myVoice; LIVE.pick[PK.role] = myVoiceObj(); toast(W('Ваш голос готов', 'Үнүңүз даяр', 'Your voice is ready')); drawPicker(); renderVoice(); }
    catch (e) { document.getElementById('pkSt').textContent = ''; toast(W('Не получилось: ', 'Болгон жок: ', 'Failed: ') + e.message); }
  };

  /* ── админ: бюджет BytePlus в месяц (постоплата картой — баланса у BytePlus нет; сервер сам считает расходы за месяц) ── */
  function adminCard() {
    if (!LIVE.me.admin || document.getElementById('bpCard')) return;
    const b = LIVE.me.byteplus || {}, stop = Number(b.stopUsd || 5), f = (x) => '$' + Number(x || 0).toFixed(2);
    const host = document.getElementById('profAdmin'); if (!host) return;
    const st = b.budgetUsd == null
      ? `${esc(W('Потрачено в этом месяце', 'Ушул айда коротулду', 'Spent this month'))}: <b>${f(b.monthUsd)}</b>. <b>${esc(W('Бюджет не задан — впишите лимит.', 'Бюджет коюла элек — лимитти жазыңыз.', 'No budget set — enter a limit.'))}</b>`
      : `${esc(W('Потрачено в этом месяце', 'Ушул айда коротулду', 'Spent this month'))}: <b>${f(b.monthUsd)}</b> ${esc(W('из', '/', 'of'))} <b>${f(b.budgetUsd)}</b> · ${esc(W('осталось', 'калды', 'left'))} <b${b.leftUsd < stop ? ' style="color:#ff453a"' : ''}>${f(b.leftUsd)}</b>${b.leftUsd < stop ? ' — <b style="color:#ff453a">' + esc(W('новые ролики на паузе', 'жаңы роликтер тыныгууда', 'new videos paused')) + '</b>' : ''}.`;
    host.insertAdjacentHTML('beforeend', `<div class="panel bal-card" id="bpCard" style="margin-top:1rem"><div class="lbl" style="margin:0">${esc(W('Бюджет BytePlus в месяц', 'BytePlus айлык бюджети', 'BytePlus monthly budget'))} (${esc(W('только админ', 'админ гана', 'admin only'))})</div>
      <div class="eq">${st} ${esc(W(`Осталось меньше $${stop} — пауза и сообщение в Telegram. Новый месяц — счёт с нуля.`, `$${stop}дон аз калса — тыныгуу жана Telegram билдирүү. Жаңы ай — эсеп нөлдөн.`, `Less than $${stop} left — pause and Telegram alert. New month — counter resets.`))}</div>
      <div style="display:flex;gap:.5rem;margin-top:.6rem;flex-wrap:wrap"><input id="bpUsd" type="number" step="1" min="0" placeholder="${esc(W('Бюджет', 'Бюджет', 'Budget'))}, $" value="${b.budgetUsd != null ? b.budgetUsd : ''}" style="width:120px"><input id="bpSpent" type="number" step="0.01" min="0" placeholder="${esc(W('Уже потрачено', 'Коротулган', 'Already spent'))}, $" style="width:150px"><button class="btn btn-sm" onclick="liveSetBp()">${esc(W('Сохранить бюджет', 'Бюджетти сактоо', 'Save budget'))}</button></div>
      <div class="eq" style="margin-top:.3rem;opacity:.7">${esc(W('«Уже потрачено» — по желанию, если в счёте BytePlus за месяц больше, чем насчитала студия.', '«Коротулган» — каалоо боюнча, BytePlus эсебинде студия эсептегенден көп болсо.', '«Already spent» is optional — use it if the BytePlus bill shows more than the studio counted.'))}</div>
</div>`);
  }
  window.liveSetBp = async function () {
    const usd = Number(document.getElementById('bpUsd').value), sp = document.getElementById('bpSpent').value;
    if (!(usd > 0)) return toast(W('Впишите бюджет в $', 'Бюджетти $ менен жазыңыз', 'Enter the budget in $'));
    try { await api('/admin/byteplus-budget', { body: sp === '' ? { usd } : { usd, spent: Number(sp) } }); LIVE.me = await api('/me'); document.getElementById('bpCard').remove(); adminCard(); toast(W('Бюджет сохранён', 'Бюджет сакталды', 'Budget saved')); } catch (e) { toast(e.message); }
  };
  /* ── оплата кредитов MBank через сервер студии: заявка «Я оплатил» → админ проверяет поступление → кредиты ── */
  // Оплата MBank для клиентов включается в день открытия студии ученикам (решение автора): PAY_ON = true. Админ видит её уже сейчас (загрузка QR, проверка).
  const PAY_ON = true;
  const payLive = () => LIVE.on && (PAY_ON || LIVE.me.admin);
  let PAYCFG = null;
  const payCfg = async () => PAYCFG || (PAYCFG = await api('/pay/config'));
  // 18.12 скорость: реквизиты и QR берём заранее (открыли «Баланс») — окно оплаты открывается сразу с настоящим QR
  let QRP = null;
  const payPrefetch = () => { if (!payLive()) return Promise.resolve(null);
    return QRP || (QRP = payCfg().then(async (c) => {
      if (!c.mbank.qr) return null;
      const r = await fetch(STUDIO_API + '/pay/qr', { headers: { Authorization: 'Bearer ' + await window.getIdToken() } });   // настоящий QR (в git его нет, сервер отдаёт только с входом)
      if (!r.ok) throw new Error('qr ' + r.status);
      return URL.createObjectURL(await r.blob());
    }).catch(() => { QRP = null; PAYCFG = null; return null; })); };
  window.payPrefetch = payPrefetch;
  const fillPay = (c, i) => {
    const p = c.packs[PACK_IDS[i]]; if (p) $('pmTitle').textContent = t('pm_title', { k: num(p.credits) });
    $('pmTo').textContent = c.mbank.to || '—'; $('pmAcc').textContent = c.mbank.acc || ''; $('pmAccRow').classList.toggle('hidden', !c.mbank.acc); $('pmCode').textContent = c.code;
  };
  const origOpenPay = window.openPay;
  window.openPay = openPay = function (i) {
    origOpenPay(i); if (!payLive()) return;
    if (!LIVE.me.admin) $('fpTest').classList.add('hidden');
    if (PAYCFG) fillPay(PAYCFG, i);   // уже загружено — без ожидания
    payCfg().then(async (c) => {
      fillPay(c, i);
      const u = await payPrefetch(); if (u && payPack === i) $('pmQrImg').src = u;
    }).catch(() => {});
  };
  const origPayDone = window.payDone;
  window.payDone = payDone = async function () {
    if (!LIVE.on && !PROTO && !(await liveReady())) return;
    if (!payLive()) return origPayDone();
    try {
      const ts = window.AALGuard ? await window.AALGuard.token('pay') : '';   // 15.12: невидимая проверка «я не робот»
      const o = await api('/pay/manual', { body: { pack: PACK_IDS[payPack], ts } }); closePay();
      toast(W(`Заявка принята: ${num(o.amount)} сом → ${num(o.credits)} кр. Кредиты придут после проверки оплаты.`, `Өтүнмө кабыл алынды: ${num(o.amount)} сом → ${num(o.credits)} кр. Кредиттер төлөм текшерилгенден кийин келет.`, `Request received: ${num(o.amount)} som → ${num(o.credits)} cr. Credits arrive after the payment is checked.`));
      payList();
    } catch (e) { if (e.data && e.data.error === 'bot') return toast(window.AALGuard.msg('bot'));
      if (e.data && e.data.error === 'too_many') return toast(W('Слишком много заявок за час. Подождите немного.', 'Бир саатта өтүнмө өтө көп. Бир аз күтө туруңуз.', 'Too many requests this hour. Please wait a little.'));
      toast(e.data && e.data.error === 'too_many_pending' ? W('Уже есть 3 заявки в ожидании. Дождитесь проверки.', 'Күтүүдө 3 өтүнмө бар. Текшерүүнү күтүңүз.', '3 requests are already waiting. Please wait for the check.') : e.message); }
  };
  const PST = { pending: ['⏳', 'ждёт проверки', 'текшерүүнү күтүүдө', 'waiting'], paid: ['✓', 'зачислено', 'түштү', 'credited'], declined: ['✗', 'оплата не найдена', 'төлөм табылган жок', 'payment not found'], refunded: ['↺', 'деньги возвращены', 'акча кайтарылды', 'refunded'] };
  async function payList() {
    if (!payLive()) return;
    let j; try { j = await api('/pay/my'); } catch (e) { return; }
    document.getElementById('myPays')?.remove(); if (!j.list.length) return;
    const host = document.querySelector('#v-balance .bal-grid > div'); if (!host) return;
    host.insertAdjacentHTML('beforeend', `<div class="panel bal-card" id="myPays" style="margin-top:1rem"><div class="lbl" style="margin:0">${esc(W('Мои оплаты', 'Менин төлөмдөрүм', 'My payments'))}</div>` +
      j.list.map((o) => { const s = PST[o.status] || ['', o.status, o.status, o.status]; return `<div class="eq">${s[0]} ${num(o.amount)} сом → ${num(o.credits)} кр. · ${esc(W(s[1], s[2], s[3]))}</div>`; }).join('') + '</div>');
    if (j.list.some((o) => o.status === 'paid')) { try { const me = await api('/me'); setBal(me.credits); } catch (e) {} }
  }

  /* ── админ: заявки MBank (подтвердить / отклонить / вернуть) и реквизиты + QR ── */
  let payView = 'pending';
  const APST = { pending: ['ждёт проверки', 'текшерүүдө', 'waiting'], paid: ['оплачено', 'төлөндү', 'paid'], declined: ['отклонено', 'четке кагылды', 'declined'], refunded: ['возврат', 'кайтарылды', 'refunded'] };
  let apSeq = 0;
  async function adminPays() {
    if (!LIVE.me.admin) return;
    const my = ++apSeq;
    let j, c; try { [j, c] = await Promise.all([api('/admin/payments?status=' + payView), payCfg()]); } catch (e) { return; }
    if (my !== apSeq) return;   // пришёл более свежий вызов — рисует он (иначе были две копии карточки)
    document.querySelectorAll('#apCard,#apSet').forEach((e) => e.remove());
    const row = (o) => `<div class="eq" style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap"><b>${num(o.amount)} сом</b> → ${num(o.credits)} кр. · ${esc(o.email || o.uid)} · <b>${esc(o.code || '')}</b> · ${esc(String(o.createdAt || '').slice(0, 16).replace('T', ' '))}
      · ${esc(W(...(APST[o.status] || [o.status, o.status, o.status])))}</div>`;   // 15.12: только история — подтверждают в админке курса (Заявки → Пополнение студии)
    const host = document.getElementById('profAdmin'); if (!host) return;
    host.insertAdjacentHTML('afterbegin', `<div class="panel bal-card" id="apCard"><div class="lbl" style="margin:0">${esc(W('Заявки MBank — история', 'MBank өтүнмөлөрү — тарых', 'MBank requests — history'))} · ${esc(W('только админ', 'админ гана', 'admin only'))}</div>
      <div class="eq" style="color:var(--gold,#f3c969)">${esc(W('Подтверждать и отклонять — в админке курса: Заявки → Пополнение студии.', 'Ырастоо жана четке кагуу — курстун админкасында: Өтүнмөлөр → Студияны толуктоо.', 'Confirm or decline in the course admin: Requests → Studio top-ups.'))}</div>
      <div class="eq"><a href="#" onclick="livePayView('pending');return false">${esc(W('ждут', 'күтүүдө', 'waiting'))}</a> · <a href="#" onclick="livePayView('paid');return false">${esc(W('оплачены', 'төлөндү', 'paid'))}</a> · <a href="#" onclick="livePayView('all');return false">${esc(W('все', 'баары', 'all'))}</a></div>
      ${j.list.length ? j.list.map(row).join('') : `<div class="eq">${esc(W('Пусто', 'Бош', 'Empty'))}</div>`}</div>
      <div class="panel bal-card" id="apSet"><div class="lbl" style="margin:0">⚙ ${esc(W('Настройки оплаты', 'Төлөм жөндөөлөрү', 'Payment settings'))} · MBank</div>
      <div class="eq">${esc(W('QR и реквизиты, которые видит клиент при пополнении.', 'Кардар толуктоодо көргөн QR жана реквизиттер.', 'QR and details the customer sees when topping up.'))}</div>
      <div class="eq" id="mbQrSt">QR: <b>${c.mbank.qr ? '✓ ' + esc(W('загружен', 'жүктөлгөн', 'uploaded')) : '— ' + esc(W('не загружен', 'жүктөлгөн жок', 'not uploaded'))}</b></div>${c.mbank.qr ? '<img id="mbQrPrev" alt="QR" style="display:block;width:140px;height:140px;object-fit:contain;background:#fff;border-radius:12px;margin:.5rem 0">' : ''}
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem"><input id="mbTo" placeholder="${esc(W('Получатель', 'Алуучу', 'Recipient'))}" value="${esc(c.mbank.to)}" style="width:170px"><input id="mbAcc" placeholder="${esc(W('Номер / счёт', 'Номер / эсеп', 'Number / account'))}" value="${esc(c.mbank.acc)}" style="width:170px">
      <label class="btn btn-sm">${esc(c.mbank.qr ? W('Заменить QR', 'QR алмаштыруу', 'Replace QR') : W('Загрузить QR', 'QR жүктөө', 'Upload QR'))}<input id="mbQr" type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="this.parentNode.firstChild.textContent='✓ '+this.files[0].name"></label><button class="btn btn-sm btn-gold" onclick="liveMbank(this)">${esc(W('Сохранить', 'Сактоо', 'Save'))}</button></div></div>`);    qrPreview();
  }
  async function qrPreview() {
    const img = document.getElementById('mbQrPrev'); if (!img) return;
    try { const r = await fetch(STUDIO_API + '/pay/qr', { headers: { Authorization: 'Bearer ' + await window.getIdToken() } }); if (r.ok) img.src = URL.createObjectURL(await r.blob()); else img.remove(); } catch (e) {}
  }
  window.livePayView = (v) => { payView = v; adminPays(); };
  window.livePay = async function (act, order) {
    const note = act === 'confirm' ? '' : (prompt(W('Комментарий (необязательно)', 'Комментарий (милдеттүү эмес)', 'Note (optional)')) || '');
    try { const r = await api('/admin/pay/' + act, { body: { order, note } }); toast(act === 'refund' ? W(`Списано обратно ${num(r.creditsTaken)} кр.`, `Кайра алынды ${num(r.creditsTaken)} кр.`, `Taken back ${num(r.creditsTaken)} cr.`) : 'OK'); adminPays(); }
    catch (e) { toast(e.message); }
  };
  const qrShrink = (f, max = 1000) => new Promise((res, rej) => {
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', 0.9)); };
    im.onerror = () => rej(new Error(W('Не получилось открыть картинку', 'Сүрөт ачылган жок', 'Could not open the image'))); im.src = u; });
  window.liveMbank = async function (btn) {
    const card = document.getElementById('apSet'); const q = (id) => card.querySelector('#' + id);
    const f = q('mbQr').files[0];
    if (btn) { btn.disabled = true; btn.textContent = W('Сохраняю…', 'Сакталууда…', 'Saving…'); }
    try {
      const image = f ? await qrShrink(f) : undefined;
      await api('/admin/mbank', { body: { to: q('mbTo').value, acc: q('mbAcc').value, image } }); PAYCFG = null; QRP = null;
      toast(f ? W('Сохранено: реквизиты и QR', 'Сакталды: реквизиттер жана QR', 'Saved: details and QR') : W('Сохранено: реквизиты', 'Сакталды: реквизиттер', 'Saved: details')); await adminPays();
    } catch (e) { toast(W('Не сохранилось: ', 'Сакталган жок: ', 'Not saved: ') + (e.message || e)); if (btn) { btn.disabled = false; btn.textContent = W('Сохранить', 'Сактоо', 'Save'); } }
  };
  /* ── ⚙ Цены «Резюме» (только админ): studio_meta/cvprices на сервере ── */
  const CVP_ROWS = [['pdf', 'Скачать PDF креативного стиля (один раз за стиль)', 'Креативдүү стилдин PDF (стилге бир жолу)', 'PDF of a creative style (once per style)'],
    ['parse', 'ИИ-разбор старого резюме', 'Эски резюмени ИИ ажыратуу', 'AI parse of an old CV'], ['improve', '«Улучшить и перевести»', '«Жакшыртуу жана которуу»', 'Polish & translate'],
    ['letter', 'Сопроводительное письмо', 'Коштомо кат', 'Cover letter'], ['tailor', 'Резюме под вакансию', 'Вакансияга ылайык резюме', 'CV for a vacancy']];
  async function adminCvPrices() {
    let j; try { j = await api('/admin/cv-prices'); } catch (e) { return; }
    const host = document.getElementById('profAdmin'); if (!host) return;
    document.querySelectorAll('#cvpSet').forEach((e) => e.remove());
    host.insertAdjacentHTML('beforeend', `<div class="panel bal-card" id="cvpSet"><div class="lbl" style="margin:0">⚙ ${esc(W('Цены «Резюме»', '«Резюме» баалары', 'CV prices'))} · ${esc(W('в кредитах', 'кредит менен', 'in credits'))}</div>
      <div class="eq">${esc(W('Классические стили всегда бесплатно. Для админа всё бесплатно. 0 = бесплатно для всех.', 'Классикалык стилдер дайыма акысыз. Админге баары акысыз. 0 = баарына акысыз.', 'Classic styles are always free. Admin pays nothing. 0 = free for everyone.'))}</div>
      ${CVP_ROWS.map(([k, ru, ky, en]) => `<div class="eq" style="display:flex;gap:.6rem;align-items:center;justify-content:space-between"><span>${esc(W(ru, ky, en))}</span><span><input id="cvp_${k}" type="number" min="0" max="10000" step="1" value="${Number(j.prices[k])}" style="width:84px;text-align:right"> ${esc(W('кр.', 'кр.', 'cr.'))}${j.prices[k] !== j.def[k] ? ` <small style="opacity:.6">(${esc(W('было', 'болгон', 'default'))} ${j.def[k]})</small>` : ''}</span></div>`).join('')}
      <div style="margin-top:.6rem"><button class="btn btn-sm btn-gold" onclick="liveCvPrices(this)">${esc(W('Сохранить', 'Сактоо', 'Save'))}</button></div></div>`);
  }
  window.liveCvPrices = async function (btn) {
    const body = {}; CVP_ROWS.forEach(([k]) => { body[k] = Number(document.getElementById('cvp_' + k).value); });
    if (Object.values(body).some((v) => !Number.isInteger(v) || v < 0 || v > 10000)) { toast(W('Цена — целое число от 0 до 10 000', 'Баа — 0дөн 10 000ге чейинки бүтүн сан', 'Price must be a whole number 0–10 000')); return; }
    if (btn) btn.disabled = true;
    try { await api('/admin/cv-prices', { body }); toast(W('Цены сохранены', 'Баалар сакталды', 'Prices saved')); if (window.cvxPrices) window.cvxPrices(true); adminCvPrices(); }
    catch (e) { toast(W('Не сохранилось: ', 'Сакталган жок: ', 'Not saved: ') + (e.message || e)); if (btn) btn.disabled = false; }
  };
  /* ── Профиль: история пополнений (сервер /me/history) + заявки в ожидании (/pay/my) ── */
  window.liveProfile = async function () {
    if (!LIVE.on) return;
    if (LIVE.me.admin) adminPays();   // свежие заявки при каждом открытии Профиля
    if (LIVE.me.admin) adminCvPrices();
    const box = document.getElementById('profHist'); if (!box) return;
    let h = { list: [] }, p = { list: [] };
    try { [h, p] = await Promise.all([api('/me/history'), payLive() ? api('/pay/my') : Promise.resolve({ list: [] })]); } catch (e) { return; }
    const d = (x) => String(x || '').slice(0, 10).split('-').reverse().join('.');
    const rows = [
      ...p.list.filter((o) => o.status === 'pending').map((o) => `<div class="eq"><span>⏳ ${d(o.createdAt)} · MBank ${num(o.amount)} сом · ${esc(W('ждёт проверки', 'текшерүүнү күтүүдө', 'waiting'))}</span><em>+${num(o.credits)} ${esc(t('cr'))}</em></div>`),
      ...h.list.map((x) => `<div class="eq"><span>${d(x.at)} · ${x.kind === 'topup' ? 'MBank' + (x.amount ? ' ' + num(x.amount) + ' сом' : '') : esc(W('начислено админом', 'админ берди', 'added by admin'))}</span><em>+${num(x.credits)} ${esc(t('cr'))}</em></div>`)];
    box.innerHTML = rows.length ? rows.join('') : `<div class="eq">${esc(t('prof_none'))}</div>`;
  };
  const origAdminCard = adminCard;
  adminCard = function () { origAdminCard(); adminPays(); payList(); };
  /* ── «Работы учеников»: автор ролика сам отмечает «В витрину» (с подписью-именем) ── */
  const origRenderLib2 = window.renderLib;
  window.renderLib = renderLib = function () {
    origRenderLib2(); if (!LIVE.on) return;
    const list = S.lib.filter((v) => S.filter === 'all' || v.st === S.filter);
    document.querySelectorAll('#lib .vid').forEach((el, i) => { const v = list[i]; if (!v || v.st !== 'ready' || !v.id) return;
      el.querySelector('.bd').insertAdjacentHTML('beforeend', `<button class="btn btn-sm" style="margin-top:.5rem" onclick="event.stopPropagation();liveShow('${v.id}',${!v.show})">${esc(t(v.show ? 'show_off' : 'show_on'))}</button>`); });
  };
  window.liveShow = async function (id, on) {
    let name = '';
    if (on) { name = (prompt(t('show_name'), localStorage.getItem('showName') || '') || '').trim(); if (name.length < 2) return; localStorage.setItem('showName', name); }
    try { await api(`/jobs/${id}/showcase`, { body: { on, name } }); const v = S.lib.find((x) => x.id === id); if (v) v.show = on; renderLib(); toast(t(on ? 'show_ok' : 'show_rm')); loadHomeData(); }
    catch (e) { toast(e.message); }
  };
  // просмотр шаблона → счётчик «просмотров» в «В тренде»
  const origUseTpl2 = window.useTpl;
  window.useTpl = useTpl = function (id, keep) { const r = origUseTpl2(id, keep); if (!keep && LIVE.on) api('/stats/tpl-view', { body: { tpl: id } }).catch(() => {}); return r; };
  /* ── мультяшные шаблоны без Kling: фото проверяется сразу при загрузке (Haiku), реальное — убираем и объясняем ── */
  window.onPhotoAdded = async function (dataUrl) {
    if (!LIVE.on || !S.tpl || !(LIVE.me.tplDrawn || []).includes(S.tpl)) return;
    try { const r = await api('/check-photo', { body: { image: dataUrl, tpl: S.tpl } });
      if (r.real) { const i = S.photos.indexOf(dataUrl); if (i >= 0) { S.photos.splice(i, 1); renderPhotos(); } toast(t('real_photo')); } } catch (e) {}
  };
})();
