/* Audio y video: todo se procesa en el navegador */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(A => {
'use strict';
const K = window.TSUKI_KIT, f = K.f;
const audio = f.files('a', 'Audio (o video con sonido)', 'audio/*,video/*');
const video = f.files('v', 'Video', 'video/*');
const nombre = (file, ext) => K.base(file) + '-tsuki.' + ext;
const leer = async file => {
  const ctx = new AudioContext();
  try { return await ctx.decodeAudioData(await file.arrayBuffer()); }
  catch (e) { throw new Error('Tu navegador no pudo leer el audio de ese archivo.'); }
  finally { ctx.close(); }
};
const wav = b => {
  const ch = b.numberOfChannels, n = b.length, v = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => b.getChannelData(c));
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, data[c][i])) * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
};
const salida = (file, buf) => ({ files: [{ blob: wav(buf), name: nombre(file, 'wav') }] });
/* rango [ini, fin) en segundos, con velocidad y volumen */
const render = async (b, { ini = 0, fin = b.duration, vel = 1, vol = 1, fade = 0 } = {}) => {
  ini = Math.max(0, ini || 0); fin = Math.min(b.duration, fin || b.duration);
  if (fin <= ini) throw new Error('El final debe ser mayor que el inicio.');
  const dur = (fin - ini) / vel, o = new OfflineAudioContext(b.numberOfChannels, Math.ceil(dur * b.sampleRate), b.sampleRate);
  const s = o.createBufferSource(), g = o.createGain(); s.buffer = b; s.playbackRate.value = vel;
  g.gain.setValueAtTime(fade ? 0 : vol, 0);
  if (fade) { const d = Math.min(fade, dur / 2); g.gain.linearRampToValueAtTime(vol, d); g.gain.setValueAtTime(vol, dur - d); g.gain.linearRampToValueAtTime(0, dur); }
  s.connect(g).connect(o.destination); s.start(0, ini, fin - ini);
  return o.startRendering();
};
const uno = (files, que) => { K.need(files, que); return files[0]; };
const au = (id, icon, name, desc, extra, opts) => K.tool({ g: 'audio', id, icon, name, desc, fields: [audio, ...extra],
  run: async v => { const file = uno(v.a, 'un audio'); const b = await leer(file); return salida(file, await render(b, await opts(v, b))); } });

/* graba lo que reproduce un <video> (tarda lo que dure el fragmento) */
const grabarVideo = async (file, { ini = 0, fin, vel = 1, mudo = false, filtro = 'none' }) => {
  const v = document.createElement('video'); v.src = URL.createObjectURL(file); v.playsInline = true; v.preload = 'auto';
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('No pude abrir ese video.')); });
  fin = Math.min(fin || v.duration, v.duration); ini = Math.max(0, ini || 0);
  if (fin <= ini) throw new Error('El final debe ser mayor que el inicio.');
  if (ini) { v.currentTime = ini; await new Promise(ok => v.onseeked = ok); }
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  if (!c.captureStream || !window.MediaRecorder) throw new Error('Este navegador no permite editar video. Prueba con Chrome.');
  const x = c.getContext('2d'), stream = c.captureStream(30), ctx = new AudioContext();
  if (!mudo) { const d = ctx.createMediaStreamDestination(); ctx.createMediaElementSource(v).connect(d); d.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } else v.muted = true;
  await ctx.resume();
  const rec = new MediaRecorder(stream), trozos = [];
  rec.ondataavailable = e => trozos.push(e.data);
  const listo = new Promise(ok => rec.onstop = ok);
  v.playbackRate = vel; await v.play(); rec.start();
  const paso = () => { x.filter = filtro; x.drawImage(v, 0, 0); if (v.currentTime >= fin || v.ended) { v.pause(); rec.stop(); } else requestAnimationFrame(paso); };
  paso(); await listo; ctx.close(); URL.revokeObjectURL(v.src);
  const type = rec.mimeType || 'video/webm';
  return { files: [{ blob: new Blob(trozos, { type }), name: nombre(file, type.includes('mp4') ? 'mp4' : 'webm') }] };
};
const vi = (id, icon, name, desc, extra, opts) => K.tool({ g: 'video', id, icon, name, desc, fields: [video, ...extra],
  note: 'El video se procesa en tiempo real: no cambies de pestaña hasta que termine.',
  run: v => grabarVideo(uno(v.v, 'un video'), opts(v)) });
const rango = () => [f.num('ini', 'Inicio (segundos)', 0, 0, 36000, .1), f.num('fin', 'Final (0 = hasta el final)', 0, 0, 36000, .1)];

const grabar = (g, id, icon, name, desc, pedir) => ({ g, id, icon, name, desc, render(el) {
  el.innerHTML = '<div class="card"><div class="out">Listo para grabar.</div><div class="btn-row"><button class="btn filled">Empezar a grabar</button></div></div>';
  const out = el.querySelector('.out'), btn = el.querySelector('button');
  let rec;
  btn.onclick = async () => {
    if (rec && rec.state === 'recording') return rec.stop();
    try {
      const s = await pedir(), trozos = [];
      rec = new MediaRecorder(s); rec.ondataavailable = e => trozos.push(e.data);
      const salir = () => rec.state === 'recording' && rec.stop();
      addEventListener('hashchange', salir, { once: true });
      s.getTracks().forEach(t => t.onended = salir);
      rec.onstop = () => {
        s.getTracks().forEach(t => t.stop()); btn.textContent = 'Grabar otra vez';
        const blob = new Blob(trozos, { type: rec.mimeType }), m = document.createElement(g), a = document.createElement('a');
        m.controls = true; m.src = URL.createObjectURL(blob); m.style.maxWidth = '100%';
        a.href = m.src; a.download = 'grabacion.' + (rec.mimeType.includes('mp4') ? 'mp4' : 'webm'); a.textContent = 'Descargar'; a.className = 'btn tonal';
        out.replaceChildren(m, a);
      };
      rec.start(); btn.textContent = 'Detener'; out.textContent = 'Grabando…';
    } catch (e) { out.textContent = 'No se pudo grabar: revisa los permisos o prueba otro navegador.'; }
  };
} });

A.GN.audio = 'Audio'; A.GN.video = 'Video';
A.extras.push(
  au('au-cortar', 'content_cut', 'Cortar audio', 'Recorta un fragmento y descárgalo.', rango(), v => ({ ini: v.ini, fin: v.fin })),
  au('au-velocidad', 'speed', 'Velocidad y tono', 'Ardilla, voz grave o cámara lenta.', [f.range('vel', 'Velocidad', 1.25, .5, 2, .05)], v => ({ vel: v.vel })),
  au('au-volumen', 'volume_up', 'Subir o bajar volumen', 'Ajusta el volumen en porcentaje.', [f.range('vol', 'Volumen %', 150, 10, 300, 10)], v => ({ vol: v.vol / 100 })),
  au('au-normalizar', 'equalizer', 'Normalizar audio', 'Iguala el volumen sin saturar.', [], (v, b) => { let max = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const s of b.getChannelData(c)) max = Math.max(max, Math.abs(s)); return { vol: max ? .97 / max : 1 }; }),
  au('au-fundido', 'gradient', 'Fundido de entrada y salida', 'Suaviza el inicio y el final.', [f.num('s', 'Segundos', 3, .5, 30, .5)], v => ({ fade: v.s })),
  au('au-extraer', 'music_note', 'Extraer audio de video', 'Saca el sonido de un video en WAV.', [], () => ({})),
  K.tool({ g: 'audio', id: 'au-reversa', icon: 'fast_rewind', name: 'Audio en reversa', desc: 'Voltea cualquier audio.', fields: [audio],
    run: async v => { const file = uno(v.a, 'un audio'), b = await leer(file); for (let c = 0; c < b.numberOfChannels; c++) b.getChannelData(c).reverse(); return salida(file, b); } }),
  K.tool({ g: 'audio', id: 'au-unir', icon: 'merge', name: 'Unir audios', desc: 'Pega varios audios en el orden elegido.', fields: [f.files('a', 'Audios', 'audio/*', true)],
    run: async v => {
      K.need(v.a, 'audios', 2);
      const bufs = []; for (const file of v.a) bufs.push(await leer(file));
      const sr = bufs[0].sampleRate, o = new OfflineAudioContext(2, Math.ceil(bufs.reduce((t, b) => t + b.duration, 0) * sr), sr);
      let t = 0; bufs.forEach(b => { const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(t); t += b.duration; });
      return salida(v.a[0], await o.startRendering());
    } }),
  grabar('audio', 'au-grabar', 'mic', 'Grabadora de voz', 'Graba con el micrófono.', () => navigator.mediaDevices.getUserMedia({ audio: true })),
  vi('vi-cortar', 'content_cut', 'Cortar video', 'Recorta un fragmento.', rango(), v => ({ ini: v.ini, fin: v.fin })),
  vi('vi-silenciar', 'volume_off', 'Quitar audio al video', 'Deja solo la imagen.', [], () => ({ mudo: true })),
  vi('vi-velocidad', 'speed', 'Cambiar velocidad de video', 'Cámara lenta o rápida.', [f.sel('vel', 'Velocidad', [['0.5', '0.5×'], ['0.75', '0.75×'], ['1.5', '1.5×'], ['2', '2×']], '1.5')], v => ({ vel: +v.vel })),
  vi('vi-filtro', 'auto_fix_high', 'Filtros de video', 'Blanco y negro, sepia y más.', [f.sel('fx', 'Filtro', [['grayscale(1)', 'Blanco y negro'], ['sepia(1)', 'Sepia'], ['saturate(1.8)', 'Colores vivos'], ['brightness(1.3)', 'Más brillo'], ['invert(1)', 'Invertido']], 'grayscale(1)')], v => ({ filtro: v.fx })),
  K.tool({ g: 'video', id: 'vi-captura', icon: 'photo_camera', name: 'Capturar fotograma', desc: 'Guarda una imagen de un video.', fields: [video, f.num('s', 'Segundo', 1, 0, 36000, .1)],
    run: async v => {
      const file = uno(v.v, 'un video'), m = document.createElement('video'); m.src = URL.createObjectURL(file); m.muted = true; m.preload = 'auto';
      await new Promise((ok, no) => { m.onloadeddata = ok; m.onerror = () => no(new Error('No pude abrir ese video.')); });
      m.currentTime = Math.min(v.s || 0, m.duration - .05); await new Promise(ok => m.onseeked = ok);
      const c = document.createElement('canvas'); c.width = m.videoWidth; c.height = m.videoHeight; c.getContext('2d').drawImage(m, 0, 0);
      return { files: [{ blob: await new Promise(ok => c.toBlob(ok)), name: nombre(file, 'png') }] };
    } }),
  grabar('video', 'vi-pantalla', 'screen_record', 'Grabar pantalla', 'Graba una ventana o pestaña (en PC).', () => navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }))
);
});
