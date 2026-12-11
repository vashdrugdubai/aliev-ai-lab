// Автомонтаж в браузере клиента (ffmpeg.wasm, однопоточный: работает без особых заголовков сервера, в т.ч. в Safari/iPhone).
// Этап 1: склейка частей шаблона + плавный переход + фоновая музыка.
import { FFmpeg } from './ffmpeg/index.js';

const BASE = new URL('./ffmpeg/core/', import.meta.url).href;
let ff = null, loading = null;

export async function loadEngine(onLog) {
  if (ff) return ff;
  if (!loading) loading = (async () => {
    const f = new FFmpeg();
    if (onLog) f.on('log', ({ message }) => onLog(message));
    await f.load({ coreURL: BASE + 'ffmpeg-core.js', wasmURL: BASE + 'ffmpeg-core.wasm' });
    ff = f; return f;
  })();
  return loading;
}

async function bytes(src) {
  if (src instanceof Uint8Array) return src;
  if (src instanceof Blob) return new Uint8Array(await src.arrayBuffer());
  const r = await fetch(src); if (!r.ok) throw new Error('fetch ' + r.status + ' ' + src);
  return new Uint8Array(await r.arrayBuffer());
}

// Длительность MP4 из заголовка (moov/mvhd) — без декодера, работает везде.
export function mp4Duration(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const find = (start, end, type) => {
    for (let o = start; o + 8 <= end;) {
      let size = dv.getUint32(o); const t = String.fromCharCode(u8[o+4], u8[o+5], u8[o+6], u8[o+7]);
      let hdr = 8; if (size === 1) { size = Number(dv.getBigUint64(o + 8)); hdr = 16; } else if (size === 0) size = end - o;
      if (t === type) return [o + hdr, o + size];
      if (size < 8) return null; o += size;
    }
    return null;
  };
  const moov = find(0, u8.length, 'moov'); if (!moov) return null;
  const mv = find(moov[0], moov[1], 'mvhd'); if (!mv) return null;
  const v = u8[mv[0]], b = mv[0] + 4;
  return v === 1 ? Number(dv.getBigUint64(b + 20)) / dv.getUint32(b + 16) : dv.getUint32(b + 12) / dv.getUint32(b + 8);
}

// Есть ли в MP4 звуковая дорожка (hdlr … 'soun').
export function mp4HasAudio(u8) {
  for (let i = 0; i + 16 < u8.length; i++)
    if (u8[i] === 0x68 && u8[i+1] === 0x64 && u8[i+2] === 0x6c && u8[i+3] === 0x72 &&
        u8[i+12] === 0x73 && u8[i+13] === 0x6f && u8[i+14] === 0x75 && u8[i+15] === 0x6e) return true;
  return false;
}

// Длительность ролика через <video> (запасной путь).
export function durationOf(blob) {
  return new Promise((res, rej) => {
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
    const u = URL.createObjectURL(blob);
    v.onloadedmetadata = () => { const d = v.duration; URL.revokeObjectURL(u); res(d); };
    v.onerror = () => { URL.revokeObjectURL(u); rej(new Error('duration')); };
    v.src = u;
  });
}

/**
 * clips: массив Blob/URL частей (по порядку), music: Blob/URL или null.
 * opts: fade (сек перехода), musicVol (0..1), keepClipAudio, w,h (кадр результата), crf, onProgress(0..1), onLog.
 * Возвращает { blob, ms, durations }.
 */
export async function montage(clips, music, opts = {}) {
  if (opts.mode === 'cut') return montageCut(clips, music, opts);
  let { fade = 0.6, musicVol = 0.3, keepClipAudio = true, w = 720, h = 1280, fps = 24, crf = 26,
          onProgress, onLog, onStage } = opts;
  const t0 = performance.now();
  onStage && onStage('load');
  const f = await loadEngine(onLog);
  const prog = ({ progress }) => onProgress && onProgress(Math.max(0, Math.min(1, progress)));
  f.on('progress', prog);
  try {
    onStage && onStage('read');
    const datas = await Promise.all(clips.map(bytes));
    const durs = await Promise.all(datas.map(d => mp4Duration(d) || durationOf(new Blob([d], { type: 'video/mp4' }))));
    if (!datas.every(mp4HasAudio)) keepClipAudio = false; // у частей нет звука — берём только музыку
    const names = datas.map((_, i) => `p${i}.mp4`);
    for (let i = 0; i < datas.length; i++) await f.writeFile(names[i], datas[i]);
    const args = [];
    names.forEach(n => args.push('-i', n));
    let mi = -1;
    if (music) { await f.writeFile('m.mp3', await bytes(music)); mi = names.length; args.push('-i', 'm.mp3'); }

    // видео: приводим части к одному кадру и склеиваем через xfade
    const n = names.length, fc = [];
    for (let i = 0; i < n; i++)
      fc.push(`[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=${fps},format=yuv420p[v${i}]`);
    let last = 'v0', acc = durs[0];
    for (let i = 1; i < n; i++) {
      const out = i === n - 1 ? 'vout' : `x${i}`;
      fc.push(`[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${(acc - fade).toFixed(3)}[${out}]`);
      last = out; acc += durs[i] - fade;
    }
    if (n === 1) fc.push(`[v0]null[vout]`);
    const total = acc;

    // звук: звук частей с плавным переходом + музыка тише, с затуханием в конце
    let aLast = null;
    if (keepClipAudio) {
      for (let i = 0; i < n; i++) fc.push(`[${i}:a]aresample=44100,aformat=channel_layouts=stereo[a${i}]`);
      aLast = 'a0';
      for (let i = 1; i < n; i++) { const o = `ac${i}`; fc.push(`[${aLast}][a${i}]acrossfade=d=${fade}[${o}]`); aLast = o; }
    }
    if (mi >= 0) {
      fc.push(`[${mi}:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:${total.toFixed(3)},volume=${musicVol},afade=t=in:d=1,afade=t=out:st=${Math.max(0, total - 2).toFixed(3)}:d=2[mus]`);
      if (aLast) { fc.push(`[${aLast}][mus]amix=inputs=2:duration=first:normalize=0[aout]`); }
      else fc.push(`[mus]anull[aout]`);
    } else if (aLast) fc.push(`[${aLast}]anull[aout]`);
    const hasA = keepClipAudio || mi >= 0;

    args.push('-filter_complex', fc.join(';'), '-map', '[vout]');
    if (hasA) args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', String(crf), '-t', total.toFixed(3),
              '-movflags', '+faststart', 'out.mp4');
    onStage && onStage('encode');
    const code = await f.exec(args);
    if (code !== 0) throw new Error('ffmpeg exit ' + code);
    const out = await f.readFile('out.mp4');
    for (const nm of [...names, 'out.mp4', ...(mi >= 0 ? ['m.mp3'] : [])]) { try { await f.deleteFile(nm); } catch {} }
    onStage && onStage('done');
    return { blob: new Blob([out.buffer], { type: 'video/mp4' }), ms: Math.round(performance.now() - t0), durations: durs, total };
  } finally { f.off('progress', prog); }
}

// Быстрый режим: склейка встык без перекодирования видео (части одной модели одинаковые по формату),
// перекодируется только звук (звук частей + музыка). Секунды даже на слабом телефоне.
export async function montageCut(clips, music, opts = {}) {
  let { musicVol = 0.3, keepClipAudio = true, onProgress, onLog, onStage } = opts;
  const t0 = performance.now();
  onStage && onStage('load');
  const f = await loadEngine(onLog);
  const prog = ({ progress }) => onProgress && onProgress(Math.max(0, Math.min(1, progress)));
  f.on('progress', prog);
  try {
    onStage && onStage('read');
    const datas = await Promise.all(clips.map(bytes));
    const durs = await Promise.all(datas.map(d => mp4Duration(d) || durationOf(new Blob([d], { type: 'video/mp4' }))));
    const total = durs.reduce((a, b) => a + b, 0);
    if (!datas.every(mp4HasAudio)) keepClipAudio = false; // у частей нет звука — берём только музыку
    const names = datas.map((_, i) => `p${i}.mp4`);
    for (let i = 0; i < datas.length; i++) await f.writeFile(names[i], datas[i]);
    await f.writeFile('list.txt', new TextEncoder().encode(names.map(n => `file '${n}'`).join('\n')));
    onStage && onStage('encode');
    let code = await f.exec(['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', 'joined.mp4']);
    if (code !== 0) throw new Error('concat exit ' + code);
    const args = ['-i', 'joined.mp4'];
    if (music) { await f.writeFile('m.mp3', await bytes(music)); args.push('-i', 'm.mp3'); }
    const mus = `[1:a]aresample=44100,aformat=channel_layouts=stereo,atrim=0:${total.toFixed(3)},volume=${musicVol},afade=t=in:d=1,afade=t=out:st=${Math.max(0, total - 2).toFixed(3)}:d=2[mus]`;
    if (music && keepClipAudio) args.push('-filter_complex', `[0:a]aresample=44100,aformat=channel_layouts=stereo[a0];${mus};[a0][mus]amix=inputs=2:duration=first:normalize=0[aout]`, '-map', '0:v', '-map', '[aout]');
    else if (music) args.push('-filter_complex', mus.replace('[mus]', '[aout]'), '-map', '0:v', '-map', '[aout]');
    else args.push('-map', '0:v', '-map', '0:a?');
    args.push('-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'out.mp4');
    code = await f.exec(args);
    if (code !== 0) throw new Error('mix exit ' + code);
    const out = await f.readFile('out.mp4');
    for (const nm of [...names, 'list.txt', 'joined.mp4', 'out.mp4', ...(music ? ['m.mp3'] : [])]) { try { await f.deleteFile(nm); } catch {} }
    onStage && onStage('done');
    return { blob: new Blob([out.buffer], { type: 'video/mp4' }), ms: Math.round(performance.now() - t0), durations: durs, total };
  } finally { f.off('progress', prog); }
}
