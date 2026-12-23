/* 22.12 GPT Image (OpenAI gpt-image-2.6-sunburst) — только картинки: герои, кадры, постеры. Адрес #/image.
   Раздел виден, только если сервер прислал /me.image (пока — админ). Цены, размеры и списание считает сервер.
   «Оживить» — открывает «Создать» с этой картинкой: Seedance (нарисованный герой) или Kling (реалистичное лицо). */
(function () {
  const W = (ru, ky, en) => tr(L3(ru, ky, en));
  const G = { mode: 'text', ratio: '9:16', q: 'std', photos: [], prompt: '', consent: false, busy: 0, list: [], sel: null, loaded: false, alive: null };
  const info = () => (window.LIVE && LIVE.on && LIVE.me && LIVE.me.image) || null;
  const abs = (u) => LIVE.abs(u);
  const nPh = () => (G.mode === 'edit' ? G.photos.length : 0);
  const priceOf = (P, q = G.q) => P[q][G.ratio][G.mode === 'edit' ? Math.max(1, nPh()) : 0];
  const priceTxt = (q) => { const I = info(), a = priceOf(I.prices, q); return I.stuPrices ? `${num(a)} · ${num(priceOf(I.stuPrices, q))}` : num(a); };

  const css = document.createElement('style');
  css.textContent = `.gi-sw{display:none;margin:0 0 1.2rem}.gi-on .gi-sw{display:inline-flex}
#v-image.enter{animation:fade .35s ease;will-change:auto}   /* transform у .enter ломает нижнюю панель (position:fixed) */
#v-image textarea{width:100%;min-height:120px;box-sizing:border-box;resize:vertical}
#v-image .gi-row{display:flex;flex-wrap:wrap;gap:1.4rem;margin-top:1.4rem}
#v-image .gi-blk{margin-top:1.4rem}
#v-image .photos{grid-template-columns:repeat(4,minmax(0,120px))}
#v-image .gi-res{margin-top:1.2rem;text-align:center}
#v-image .gi-res img{max-width:100%;max-height:70vh;border-radius:18px;display:block;margin:0 auto}
#v-image .gi-wait{margin:0 auto;border-radius:18px;width:min(100%,340px)}
#v-image .gi-acts{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;margin-top:1rem}
#v-image .gi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:.7rem;margin-top:.8rem}
#v-image .gi-grid button{padding:0;border:0;background:rgba(127,140,160,.15);border-radius:14px;overflow:hidden;aspect-ratio:1;cursor:pointer}
#v-image .gi-grid button.on{outline:2px solid #2f7bff;outline-offset:2px}
#v-image .gi-grid img{width:100%;height:100%;object-fit:cover;display:block}
#v-image .gi-ok{display:flex;gap:.5rem;align-items:flex-start;margin-top:.7rem;font-size:13px;cursor:pointer}
#giLive .gi-ch{display:block;width:100%;text-align:left;margin-top:.7rem;white-space:normal;height:auto;padding:.9rem 1.1rem}
#giLive .gi-ch small{display:block;font-weight:400;opacity:.75;margin-top:.2rem;font-size:12.5px}
@media (max-width:720px){#v-image .photos{grid-template-columns:repeat(3,minmax(0,1fr))}.gi-sw{display:none}.gi-on .gi-sw{display:flex}.gi-sw button{flex:1}}`;
  document.head.appendChild(css);

  const seg = (items, cur, fn) => `<div class="seg wrap">${items.map(([k, n]) => `<button class="${k === cur ? 'on' : ''}" onclick="${fn}('${k}')">${esc(n)}</button>`).join('')}</div>`;
  const swHtml = (cur) => `<button class="${cur === 'v' ? 'on' : ''}" onclick="go('create')">${esc(W('Видео', 'Видео', 'Video'))}</button><button class="${cur === 'i' ? 'on' : ''}" onclick="go('image')">${esc(W('Картинка', 'Сүрөт', 'Image'))}</button>`;
  // причина отказа приходит кодом (errorCode) → показываем на языке страницы
  const ERR = {
    policy: ['OpenAI отклонил запрос по своим правилам. Измените текст или фото', 'OpenAI өз эрежелери боюнча четке какты. Текстти же сүрөттү өзгөртүңүз', 'OpenAI declined this request under its rules. Change the text or photo'],
    timeout: ['OpenAI не ответил вовремя', 'OpenAI убагында жооп берген жок', 'OpenAI did not respond in time'],
    quota: ['GPT Image временно недоступна', 'GPT Image убактылуу жеткиликсиз', 'GPT Image is temporarily unavailable'],
    busy: ['GPT Image перегружена, попробуйте через минуту', 'GPT Image бош эмес, бир мүнөттөн кийин аракет кылыңыз', 'GPT Image is busy, try again in a minute'],
    failed: ['GPT Image не смогла создать картинку', 'GPT Image сүрөт түзө алган жок', 'GPT Image could not create the picture'] };
  ERR.access = ERR.quota;
  const errTxt = (j) => ERR[j.errorCode] ? W(...ERR[j.errorCode]) : j.error;
  const failTxt = (e) => W('Не получилось: ', 'Болгон жок: ', 'Failed: ') + (e ? String(e).replace(/[.\s]*$/, '. ') : '') + W('Кредиты вернулись.', 'Кредиттер кайтты.', 'Credits refunded.');

  function render() {
    const el = $('v-image'), I = info(); if (!el) return;
    document.querySelectorAll('.gi-sw').forEach((x) => { x.innerHTML = swHtml(x.closest('#v-image') ? 'i' : 'v'); });
    if (!I) { el.innerHTML = `<div class="wrap"><p class="note" style="padding:4rem 0;text-align:center">${esc(W('Загружаем…', 'Жүктөлүүдө…', 'Loading…'))}</p></div>`; return; }
    const ta = $('giPrompt'); if (ta) G.prompt = ta.value;
    const focus = document.activeElement === ta && ta ? ta.selectionStart : null;
    const edit = G.mode === 'edit', sz = I.sizes[G.q][G.ratio];
    el.innerHTML = `<div class="wrap"><div class="seg gi-sw">${swHtml('i')}</div>
      <div class="create-h"><div><div class="sec-t">GPT Image</div><div class="sec-s" style="margin:0">${esc(W('Картинки: герои, кадры, постеры. Готовую картинку можно сразу оживить в видео.', 'Сүрөттөр: каармандар, кадрлар, постерлер. Даяр сүрөттү дароо видеого айлантса болот.', 'Images: characters, frames, posters. Turn a finished image into a video in one tap.'))}</div></div><button class="back-l" onclick="go('home')">← ${esc(t('back_b'))}</button></div>
      ${I.ready ? '' : `<div class="lnote" style="margin:1rem 0">${esc(W('Ключ OPENAI_API_KEY ещё не добавлен на сервер — создать картинку пока нельзя.', 'OPENAI_API_KEY ачкычы серверге кошула элек.', 'OPENAI_API_KEY is not on the server yet.'))}</div>`}
      <div class="create"><div class="panel create-main">
        ${seg([['text', W('Из текста', 'Тексттен', 'From text')], ['edit', W('Изменить картинку', 'Сүрөттү өзгөртүү', 'Edit an image')]], G.mode, 'giMode')}
        ${edit ? `<div class="gi-blk"><div class="lbl">${esc(W('Картинка', 'Сүрөт', 'Image'))} <span style="letter-spacing:0;text-transform:none;color:var(--dim)">— ${esc(W('до', 'чейин', 'up to'))} ${I.maxPhotos}</span></div><div class="photos">${G.photos.map((p, i) => `<div class="slot"><img src="${p}" alt=""><span class="rm" onclick="giRm(${i})">×</span></div>`).join('')}${G.photos.length < I.maxPhotos ? `<label class="slot"><span class="plus">+</span><span>${esc(t('add_photo'))}</span><input type="file" accept="image/*" class="hidden" onchange="giFile(this)"></label>` : ''}</div>
          ${G.photos.length ? `<label class="gi-ok"><input type="checkbox" id="giOk" ${G.consent ? 'checked' : ''} onchange="giConsent(this.checked)" style="margin-top:2px"> <span>${esc(t('face_ok'))}</span></label>` : ''}</div>` : ''}
        <div class="gi-blk"><div class="lbl">${esc(edit ? W('Что изменить', 'Эмнени өзгөртүү керек', 'What to change') : W('Опишите картинку', 'Сүрөттү сүрөттөңүз', 'Describe the image'))}</div>
          <div class="idea"><textarea id="giPrompt" maxlength="2000" placeholder="${esc(edit ? W('Например: замени фон на ночной город, позу и лицо оставь', 'Мисалы: фонду түнкү шаарга алмаштыр, поза менен жүзүн калтыр', 'For example: change the background to a city at night, keep the pose and face') : W('Например: мальчик-космонавт из 3D-мультфильма стоит у юрты, закат, в полный рост', 'Мисалы: 3D мультфильмдеги космонавт бала боз үйдүн жанында турат, күн батуу', 'For example: a 3D cartoon astronaut boy standing by a yurt at sunset, full body'))}">${esc(G.prompt)}</textarea></div></div>
        <div class="gi-row"><div><div class="lbl">${esc(t('l_ar'))}</div>${seg([['9:16', '9:16'], ['1:1', '1:1'], ['16:9', '16:9']], G.ratio, 'giRatio')}</div>
          <div><div class="lbl">${esc(t('l_q'))}</div>${seg([['std', W('Стандарт', 'Стандарт', 'Standard')], ['high', W('Высокое', 'Жогорку', 'High')]], G.q, 'giQ')}<div class="lnote">${sz[0]} × ${sz[1]}</div></div></div>
        <div id="giRes"></div><div id="giList"></div>
      </div>
      <aside class="side"><div class="panel sum">
        <div class="sum-row"><span>${esc(t('s_model'))}</span><b>GPT Image 2.6</b></div>
        <div class="sum-row"><span>${esc(t('l_ar'))}</span><b>${G.ratio}</b></div>
        <div class="sum-row"><span>${esc(t('l_q'))}</span><b>${esc(G.q === 'std' ? W('Стандарт', 'Стандарт', 'Standard') : W('Высокое', 'Жогорку', 'High'))}</b></div>
        <div class="sum-total"><span>${esc(t('s_total'))}</span><span class="p">${priceTxt()} <small>${esc(t('cur'))}</small></span></div>
        ${I.stuPrices ? `<div class="note">${esc(W('клиент · ученик; админу бесплатно', 'кардар · окуучу; админге акысыз', 'client · student; free for admin'))}</div>` : ''}
        <button class="btn btn-main" id="giGo" onclick="giStart()" ${G.busy || !I.ready ? 'disabled' : ''}>${esc(edit ? W('Изменить картинку', 'Сүрөттү өзгөртүү', 'Edit image') : W('Создать картинку', 'Сүрөт жасоо', 'Create image'))} →</button>
        <div class="note" style="margin-top:.5rem">${esc(t('fail_refund'))}</div></div></aside></div><div style="height:3rem"></div></div>
      <div class="mbar"><div><div class="p">${priceTxt()} <small>${esc(t('cur'))}</small></div><div class="s">GPT Image · ${G.ratio}</div></div><button class="btn btn-main" onclick="giStart()" ${G.busy || !I.ready ? 'disabled' : ''}>${esc(edit ? W('Изменить', 'Өзгөртүү', 'Edit') : W('Создать картинку', 'Сүрөт жасоо', 'Create image'))}</button></div>`;
    if (focus !== null) { $('giPrompt').focus(); $('giPrompt').setSelectionRange(focus, focus); }
    renderRes(); renderList();
  }
  function renderRes() {
    const el = $('giRes'); if (!el) return; const j = G.sel;
    if (G.busy) { el.innerHTML = `<div class="gi-res"><div class="skel gi-wait" style="aspect-ratio:${G.busyRatio.replace(':', '/')}"></div><div class="lnote" style="margin-top:.8rem">${esc(W('Рисуем… обычно около минуты.', 'Тартып жатабыз… адатта бир мүнөттөй.', 'Drawing… usually about a minute.'))}</div></div>`; return; }
    el.innerHTML = !j ? '' : `<div class="gi-res"><img src="${esc(abs(j.image))}" alt="${esc(j.title || '')}">
      <div class="gi-acts"><button class="btn btn-main" onclick="giAlive('${j.id}')">▶ ${esc(W('Оживить', 'Жандандыруу', 'Animate'))}</button><button class="btn" onclick="giEdit('${j.id}')">${esc(W('Изменить', 'Өзгөртүү', 'Edit'))}</button><button class="btn" onclick="giSave('${j.id}')">${esc(W('Скачать', 'Жүктөп алуу', 'Download'))}</button></div>
      ${j.costUsd !== undefined ? `<div class="lnote" style="margin-top:.6rem">${esc(W('Себестоимость', 'Өздүк наркы', 'Cost'))}: $${Number(j.costUsd).toFixed(4)} · ${num(j.tokens || 0)} tok</div>` : ''}</div>`;
  }
  function renderList() {
    const el = $('giList'); if (!el) return;
    el.innerHTML = !G.list.length ? '' : `<div class="lbl gi-blk">${esc(W('Мои картинки', 'Менин сүрөттөрүм', 'My images'))}</div><div class="gi-grid">${G.list.map((j) => `<button class="${G.sel && G.sel.id === j.id ? 'on' : ''}" onclick="giSel('${j.id}')" aria-label="${esc(j.title || '')}"><img loading="lazy" src="${esc(abs(j.image))}" alt=""></button>`).join('')}</div>`;
  }
  // live.js отдаёт сюда картинки из общего списка /jobs
  window.giJobs = function (jobs) { G.list = jobs.filter((j) => j.status === 'succeeded' && j.image); if (S.view === 'image') renderList(); };
  const find = (id) => G.list.find((j) => j.id === id) || (G.sel && G.sel.id === id ? G.sel : null);
  const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
  window.giMode = (m) => { G.mode = m; redraw(); };
  window.giRatio = (r) => { G.ratio = r; redraw(); };
  window.giQ = (q) => { G.q = q; redraw(); };
  window.giConsent = (v) => { G.consent = v; };
  window.giRm = (i) => { G.photos.splice(i, 1); if (!G.photos.length) G.consent = false; redraw(); };
  window.giSel = (id) => { G.sel = find(id); renderRes(); renderList(); $('giRes').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  window.giFile = (inp) => { const f = inp.files[0]; if (!f) return; const r = new FileReader();
    r.onload = async () => { const u = await LIVE.shrink(r.result, 1536); if (!u) return toast(W('Не получилось открыть картинку', 'Сүрөт ачылган жок', 'Could not open the image')); if (G.photos.length < info().maxPhotos) { G.photos.push(u); G.consent = false; } redraw(); }; r.readAsDataURL(f); };
  async function dataUrl(j) {
    const r = await fetch(abs(j.image)); if (!r.ok) throw new Error('http ' + r.status); const b = await r.blob();
    return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
  }
  const noImg = () => toast(W('Не получилось загрузить картинку. Попробуйте ещё раз.', 'Сүрөт жүктөлгөн жок. Кайра аракет кылыңыз.', 'Could not load the image. Please try again.'));
  window.giEdit = async (id) => { const j = find(id); if (!j) return; try { const u = await LIVE.shrink(await dataUrl(j), 1536); G.mode = 'edit'; G.photos = [u]; G.consent = false; G.ratio = j.ratio; const ta = $('giPrompt'); if (ta) ta.value = ''; G.prompt = ''; render(); scrollTo(0, 0); $('giPrompt').focus(); } catch (e) { noImg(); } };
  window.giSave = async (id) => { const j = find(id); try { const r = await fetch(abs(j.image)); if (!r.ok) throw 0; const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = 'aliev-studio.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30e3); } catch (e) { noImg(); } };

  /* ── «Оживить» → «Создать» с картинкой ── */
  const vids = () => [['seed2', 'Seedance 2.0', W('Нарисованный или мультяшный герой', 'Тартылган же мультфильм каарманы', 'Drawn or cartoon character')], ['kling30', 'Kling 3.0', W('Реалистичное лицо или фото человека', 'Чыныгыдай жүз же адамдын сүрөтү', 'Realistic face or a photo of a person')]].filter(([m]) => usable(m));
  window.giAlive = function (id) {
    G.alive = id; document.getElementById('giLive')?.remove();
    const b = document.createElement('div'); b.id = 'giLive'; b.className = 'modal'; b.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:95;overflow:auto'; b.onclick = (e) => { if (e.target === b) b.remove(); };
    b.innerHTML = `<div class="panel" style="max-width:420px;margin:14vh auto;padding:1.4rem"><h3 style="margin:0">${esc(W('Чем оживить?', 'Эмне менен жандандырабыз?', 'Animate with'))}</h3>${vids().map(([m, n, d]) => `<button class="btn gi-ch" onclick="giTo('${m}')">${n}<small>${esc(d)}</small></button>`).join('')}</div>`;
    document.body.appendChild(b);
  };
  window.giTo = async function (m) {
    document.getElementById('giLive')?.remove(); const j = find(G.alive); if (!j) return;
    let u; try { u = await dataUrl(j); } catch (e) { return noImg(); }
    clearTpl(); S.photos = [u]; S.ratio = j.ratio; pickModel(m); $('faceOkBox').checked = false;
    $('idea').value = W('Герой с картинки оживает: лёгкое движение, плавная камера.', 'Сүрөттөгү каарман жанданат: жеңил кыймыл, жай камера.', 'The character in the picture comes to life: gentle movement, smooth camera.');
    renderSeg(); renderPhotos(); renderSummary(); go('create'); updCnt();
  };

  window.giStart = async function () {
    if (G.busy) return; const ta = $('giPrompt'); G.prompt = ta.value.trim(); const I = info();
    if (G.prompt.length < 3) { toast(t('toast_empty')); ta.focus(); return; }
    if (G.mode === 'edit' && !G.photos.length) return toast(W('Сначала добавьте картинку', 'Адегенде сүрөт кошуңуз', 'Add an image first'));
    if (G.mode === 'edit' && !G.consent) { toast(t('face_ok')); $('giOk').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (!LIVE.me.admin && priceOf(I.prices) > S.bal) { toast(t('toast_low')); go('balance'); return; }
    G.busy = 1; G.busyRatio = G.ratio; redraw(); $('giRes').scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      const r = await LIVE.api('/images', { body: { prompt: G.prompt, ratio: G.ratio, quality: G.q, images: G.mode === 'edit' ? G.photos : [], ...(G.mode === 'edit' ? { consent: true } : {}) } });
      if (!r.job) throw new Error(r.error || 'server');
      LIVE.setBal(r.credits);
      if (r.job.status === 'succeeded') { G.sel = r.job; G.list.unshift(r.job); } else toast(failTxt(errTxt(r.job)));
    } catch (e) {
      const d = e.data || {};
      if (d.error === 'blocked') LIVE.blocked(d, 1);
      else if (e.status === 402) { LIVE.setBal(d.credits); toast(t('toast_low')); go('balance'); }
      else if (d.error === 'day_limit') toast(W('Лимит картинок на сегодня исчерпан', 'Бүгүнкү сүрөт лимити бүттү', 'Daily image limit reached'));
      else if (d.error === 'day_cap') toast(t('lim_day_cap'));
      else if (e.status === 429) toast(W('Уже идут 4 задачи — дождитесь готовых.', '4 тапшырма аткарылып жатат — күтө туруңуз.', '4 tasks already in progress.'));
      else if (e.status) toast(W('Ошибка сервера: ', 'Сервер катасы: ', 'Server error: ') + e.message);
      else { toast(W('Связь прервалась. Если картинка готова, она появится в «Мои картинки».', 'Байланыш үзүлдү. Сүрөт даяр болсо, «Менин сүрөттөрүмдө» чыгат.', 'Connection lost. If the image is ready, it will appear in “My images”.')); setTimeout(() => LIVE.reload(), 20e3); }
    } finally { G.busy = 0; if (S.view === 'image') { redraw(); if (G.sel) $('giRes').scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
  };

  // сервер ответил: показать переключатель «Видео / Картинка» или увести с #/image того, кому раздел закрыт
  window.giReady = function () {
    const on = !!info(); document.body.classList.toggle('gi-on', on);
    if (on && !document.querySelector('#v-create .gi-sw')) document.querySelector('#v-create .wrap').insertAdjacentHTML('afterbegin', '<div class="seg gi-sw"></div>');
    if (!on && S.view === 'image') return go('home');
    render();
  };
  const go0 = window.go; window.go = go = function (v, a) { if (v === 'image' && LIVE.on && !info()) v = 'home'; go0(v, a); if (v === 'image') render(); };
  const sl0 = window.setLang; window.setLang = setLang = function (l) { sl0(l); render(); };
})();
