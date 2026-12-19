# 20.12: диагностика звука уроков из Bunny (только чтение). Ищем обрывки начала фраз («D-Done», «Af… After»),
# короткие «островки» звука перед фразой, долгие паузы голоса, расхождение длины звука и видео.
# Аргумент: ru | en. Вход lessons.json (list.mjs). Итог: report-<lang>.md, transcript-<lang>.txt и фрагменты mp3 в логе (base64).
import json, os, re, subprocess, sys, base64, urllib.request
LANG = sys.argv[1]; REF = 'https://iframe.mediadelivery.net/'
L = [v for v in json.load(open('lessons.json')) if v['lang'] == LANG and v.get('m3u8')]
os.makedirs('w', exist_ok=True); os.makedirs('clips', exist_ok=True)
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'Referer': REF, 'User-Agent': 'Mozilla/5.0'}), timeout=60).read().decode()
def run(a): return subprocess.run(a, capture_output=True, text=True)
def ts(t): return f'{int(t // 60)}:{t % 60:05.2f}'
from faster_whisper import WhisperModel
model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
PROMPT = {'en': 'Umm, let me think, like, hmm... Okay. D-Done. Af- After. So, uh, here it is.',
          'ru': 'Эм, ну... так. Г-Готово. Пос- После. Вот, э-э, смотрите.'}[LANG]
norm = lambda w: re.sub(r"[^\w'-]", '', w.lower()).strip("-'")
rep, tr, clips = [], [], []
for v in L:
    name = f"{LANG}-m{v['mod']}-u{v['num']}"; base = v['m3u8'].rsplit('/', 1)[0]
    try:
        master = get(v['m3u8']); best = None; bw = None
        lines = master.splitlines()
        for i, ln in enumerate(lines):
            m = re.search(r'BANDWIDTH=(\d+)', ln)
            if m and i + 1 < len(lines) and (bw is None or int(m.group(1)) < bw): bw = int(m.group(1)); best = lines[i + 1].strip()
        src = best if best and best.startswith('http') else (base + '/' + best if best else v['m3u8'])
        q = v['m3u8'].split('?', 1)[1] if '?' in v['m3u8'] else ''
        if q and '?' not in src: src += '?' + q
        mp4 = f'w/{name}.mp4'; wav = f'w/{name}.wav'
        r = run(['ffmpeg', '-y', '-v', 'error', '-headers', f'Referer: {REF}\r\n', '-i', src, '-c', 'copy', mp4])
        if r.returncode: raise Exception('скачивание: ' + r.stderr[-300:])
        run(['ffmpeg', '-y', '-v', 'error', '-i', mp4, '-ac', '1', '-ar', '16000', wav])
        pr = json.loads(run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'json', mp4]).stdout)
        dur = {s['codec_type']: float(s.get('duration') or 0) for s in pr.get('streams', [])}
    except Exception as e:
        rep.append(f"## {name} «{v['title']}»\n✗ не скачалось: {e}\n"); continue
    # тишина/островки
    sd = run(['ffmpeg', '-v', 'info', '-i', wav, '-af', 'silencedetect=noise=-32dB:d=0.08', '-f', 'null', '-']).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', sd)]; en_ = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', sd)]
    sil = list(zip(st, en_))
    import wave, numpy as np
    with wave.open(wav) as wf: pcm = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768.0
    segs, info = model.transcribe(pcm, language=LANG, word_timestamps=True, initial_prompt=PROMPT, condition_on_previous_text=False, beam_size=5)
    words = []
    tr.append(f"\n===== {name} «{v['title']}» guid {v['guid']} (звук {dur.get('audio', 0):.1f} с, видео {dur.get('video', 0):.1f} с)")
    for s in segs:
        tr.append(f'[{ts(s.start)}] {s.text.strip()}')
        words += [(w.start, w.end, w.word.strip()) for w in (s.words or [])]
    found = []
    for i, (a, b, w) in enumerate(words):
        n = norm(w); nx = words[i + 1] if i + 1 < len(words) else None; nn = norm(nx[2]) if nx else ''
        if '-' in n:
            l, rr = n.split('-', 1)
            if l and rr and rr.startswith(l) and l != rr: found.append((a, 'обрывок', w))
        if w.endswith(('-', '…', '...')) and len(n) <= 6 and nx: found.append((a, 'обрывок', f'{w} {nx[2]}'))
        elif nx and n and nn and n != nn and nn.startswith(n) and len(n) < len(nn) and (b - a) < 0.45 and nx[0] - b < 0.8 and n not in ('a', 'i', 'in', 'on', 'an', 'at', 'to', 'и', 'в', 'с', 'к', 'о', 'а', 'на', 'не', 'по', 'за', 'до', 'от', 'про', 'то'):
            found.append((a, 'обрывок', f'{w} {nx[2]}'))
        elif nx and n and n == nn and len(n) > 2: found.append((a, 'повтор слова', f'{w} {nx[2]}'))
        if nx and nx[0] - b > 4.0: found.append((b, 'пауза голоса %.1f с' % (nx[0] - b), f'после «{w}»'))
    # островки звука < 0.35 с между паузами, которых нет в распознанных словах
    for k in range(len(sil) - 1):
        s0, e0 = sil[k][1], sil[k + 1][0]
        if 0.04 < e0 - s0 < 0.35 and sil[k][1] - sil[k][0] >= 0.2 and sil[k + 1][1] - sil[k + 1][0] >= 0.12:
            mid = (s0 + e0) / 2
            if not any(a - 0.05 <= mid <= b + 0.05 for a, b, _ in words):
                found.append((s0, 'короткий звук вне слов %.2f с' % (e0 - s0), ''))
    if abs(dur.get('audio', 0) - dur.get('video', 0)) > 0.5: found.append((0, 'звук и видео разной длины', f"{dur.get('audio', 0):.1f} / {dur.get('video', 0):.1f} с"))
    found.sort()
    rep.append(f"## {name} «{v['title']}» ({ts(dur.get('video', 0))}, guid {v['guid']})")
    if not found: rep.append('✓ обрывков не найдено')
    for t, kind, txt in found:
        cn = ''
        if kind != 'звук и видео разной длины' and len(clips) < 60:
            cn = f'{name}-{int(t // 60)}m{int(t % 60):02d}s.mp3'; s = max(0, t - 2)
            run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{s}', '-t', '5', '-i', mp4, '-vn', '-ac', '1', '-b:a', '64k', 'clips/' + cn]); clips.append(cn)
        rep.append(f'- {ts(t)} — {kind}: {txt}' + (f'  (фрагмент {cn})' if cn else ''))
    if LANG == 'en' and v['mod'] == 1 and v['num'] == 2 or (LANG == 'en' and v['num'] == 2):
        cn = f'{name}-2m15s-3m15s.mp3'
        run(['ffmpeg', '-y', '-v', 'error', '-ss', '135', '-t', '60', '-i', mp4, '-vn', '-ac', '1', '-b:a', '64k', 'clips/' + cn]); clips.append(cn)
        rep.append(f'- жалоба автора 2:29: отрывок 2:15–3:15 → {cn}')
    rep.append('')
    print(f'готово {name}: находок {len(found)}', flush=True)
open(f'report-{LANG}.md', 'w').write('\n'.join(rep)); open(f'transcript-{LANG}.txt', 'w').write('\n'.join(tr))
print('\n'.join(rep)); print('\n'.join(tr))
for f in [f'report-{LANG}.md', f'transcript-{LANG}.txt'] + ['clips/' + c for c in clips]:
    if not os.path.exists(f): continue
    b = base64.b64encode(open(f, 'rb').read()).decode()
    for i in range(0, len(b), 3000): print(f'B64|{os.path.basename(f)}|{i // 3000}|{b[i:i + 3000]}')
