/* ============================================================
   Tsuki no Tensha · tsuki-movil.js
   Herramientas pensadas para el teléfono, juegos y hogar.
   ============================================================ */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(function (A) {
'use strict';
const { $, $$ } = A;
const pick = a => a[Math.random() * a.length | 0], int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), R = Math.random, shuffle = a => a.sort(() => R() - .5), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const K = window.TSUKI_KIT, f = K.f;
const T = [];
const tone = window.TSUKI_TONE;
const vib = p => navigator.vibrate && navigator.vibrate(p);
const store = {
  get(k, d) { try { const v = localStorage.getItem('tsuki.m.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tsuki.m.' + k, JSON.stringify(v)); } catch (e) {} }
};
/* init puede devolver una función de limpieza (timers, cámara, sensores) */
const C = (g, id, icon, name, desc, html, init) => T.push({ g, id, icon, name, desc, render(el) {
  el.innerHTML = `<div class="card">${html}</div>`;
  const stop = init(el);
  if (stop) { const off = () => { if (!el.isConnected) { stop(); removeEventListener('hashchange', off); } }; setTimeout(() => addEventListener('hashchange', off), 0); }
  A.bump(id, name);
} });
const btn = (id, icon, label, cls = 'filled') => `<button class="btn ${cls}" id="${id}"${label ? '' : ` aria-label="${icon.replace('arrow_back', 'Izquierda').replace('arrow_upward', 'Arriba').replace('arrow_downward', 'Abajo').replace('arrow_forward', 'Derecha')}"`}><span class="material-symbols-outlined">${icon}</span>${label}</button>`;
const fld = (label, inner) => `<div class="field"><label>${label}</label>${inner}</div>`;
const big = 'font:700 clamp(40px,14vw,96px)/1.1 var(--font);text-align:center;margin:12px 0;font-variant-numeric:tabular-nums';
const row = (...b) => `<div class="btn-row">${b.join('')}</div>`;

/* Capa a pantalla completa (linterna, letrero, etc.) */
const full = (bg, html = '') => {
  const d = document.createElement('div');
  d.className = 'full'; d.style.background = bg; d.innerHTML = html + '<button class="full-x" aria-label="Cerrar"></button>';
  const close = () => { d.remove(); removeEventListener('hashchange', close); };
  $('.full-x', d).onclick = close; addEventListener('hashchange', close);
  document.body.appendChild(d); return d;
};

/* ============================ TELÉFONO ============================ */
C('tel', 'linterna', 'flashlight_on', 'Linterna de pantalla', 'Pantalla blanca o de color.', `<div class="chips">${['#ffffff', '#fff3c4', '#ff3b30', '#34c759', '#0a84ff', '#bf5af2'].map(c => `<button class="chip sw" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div><p class="hint">Toca un color. Sube el brillo del teléfono.</p>`, el => { $$('[data-c]', el).forEach(b => b.onclick = () => full(b.dataset.c)); });
C('tel', 'letrero', 'campaign', 'Letrero LED gigante', 'Muestra un mensaje en grande (conciertos, aeropuerto).', `<div class="row">${fld('Mensaje', '<input id="t" value="¡FELIZ NAVIDAD!">')}${fld('Color', '<input type="color" id="c" value="#ff2d55">')}</div>${row(btn('go', 'fullscreen', 'Mostrar'))}`, el => { $('#go', el).onclick = () => full('#000', `<div class="marquee" style="color:${$('#c', el).value}"><span>${esc($('#t', el).value)}</span></div>`); });
C('tel', 'mostrar_texto', 'format_size', 'Texto gigante', 'Para decir algo sin gritar.', `${fld('Texto', '<input id="t" value="¿Me ayudas?">')}${row(btn('go', 'fullscreen', 'Mostrar'))}`, el => { $('#go', el).onclick = () => full('#fff', `<div class="giant">${esc($('#t', el).value)}</div>`); });
C('tel', 'espejo', 'photo_camera_front', 'Espejo con la cámara', 'Tu cámara frontal como espejo.', `<video id="v" autoplay playsinline muted style="width:100%;border-radius:16px;transform:scaleX(-1);background:#000;min-height:240px"></video>${row(btn('go', 'photo_camera', 'Encender'), btn('sn', 'download', 'Tomar foto', 'tonal'))}`, el => {
  let s; const v = $('#v', el);
  $('#go', el).onclick = async () => { try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }); if (!el.isConnected) return s.getTracks().forEach(t => t.stop()); v.srcObject = s; } catch (e) { A.toast('No pude abrir la cámara'); } };
  $('#sn', el).onclick = () => { if (!s) return A.toast('Enciende la cámara'); const c = K.newCanvas(v.videoWidth, v.videoHeight), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(v, 0, 0); c.toBlob(b => K.download(b, 'selfie.png')); };
  return () => s && s.getTracks().forEach(t => t.stop());
});
C('tel', 'sonometro', 'graphic_eq', 'Medidor de ruido', 'Nivel relativo del micrófono.', `<div style="${big}" id="n">0</div><div class="bar"><i id="b"></i></div>${row(btn('go', 'mic', 'Medir'))}<p class="hint">Escala relativa de 0 a 100, no son decibeles calibrados. No se graba nada.</p>`, el => {
  let s, ctx, raf;
  $('#go', el).onclick = async () => { if (s) return; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); ctx = new AudioContext(); const an = ctx.createAnalyser(); ctx.createMediaStreamSource(s).connect(an); const d = new Uint8Array(an.fftSize); (function loop() { an.getByteTimeDomainData(d); const rms = Math.sqrt(d.reduce((a, v) => a + (v - 128) ** 2, 0) / d.length), n = Math.min(100, Math.round(rms * 2.5)); $('#n', el).textContent = n; $('#b', el).style.width = n + '%'; raf = requestAnimationFrame(loop); })(); } catch (e) { A.toast('No pude usar el micrófono'); } };
  return () => { cancelAnimationFrame(raf); s && s.getTracks().forEach(t => t.stop()); ctx && ctx.close(); };
});
const sensor = (el, fn) => {
  const h = e => fn(e);
  $('#go', el).onclick = async () => { try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return A.toast('Permiso denegado'); addEventListener('deviceorientation', h); A.toast('Sensor activado'); } catch (e) { A.toast('Sensor no disponible'); } };
  return () => removeEventListener('deviceorientation', h);
};
C('tel', 'nivel', 'straighten', 'Nivel de burbuja', 'Comprueba si algo está derecho.', `<div class="level"><i id="d"></i></div><div class="out" id="o" style="text-align:center">Pulsa activar y apoya el teléfono.</div>${row(btn('go', 'sensors', 'Activar'))}`, el => sensor(el, e => { if (e.beta == null) return; const x = Math.max(-45, Math.min(45, e.gamma)), y = Math.max(-45, Math.min(45, e.beta)); $('#d', el).style.transform = `translate(${x * 2}px,${y * 2}px)`; $('#o', el).textContent = `Inclinación: ${e.gamma.toFixed(1)}° / ${e.beta.toFixed(1)}°`; }));
C('tel', 'brujula', 'explore', 'Brújula', 'Orientación con los sensores del teléfono.', `<div class="compass" id="d">⬆</div><div class="out" id="o" style="text-align:center">Pulsa activar.</div>${row(btn('go', 'sensors', 'Activar'))}<p class="hint">Algunos Android solo dan orientación relativa.</p>`, el => sensor(el, e => { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.alpha != null ? (360 - e.alpha) % 360 : null; if (h == null) return; $('#d', el).style.transform = `rotate(${-h}deg)`; $('#o', el).textContent = `${Math.round(h)}° ${['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(h / 45) % 8]}`; }));
C('tel', 'regla', 'square_foot', 'Regla en pantalla', 'Calíbrala con una tarjeta bancaria.', `${fld('Ajusta hasta que la caja mida lo mismo que tu tarjeta', '<input type="range" id="z" min="200" max="500" value="324">')}<div class="cardbox" id="b">Tarjeta 8.56 cm</div><canvas id="c" height="70" style="width:100%;margin-top:12px"></canvas>`, el => {
  const z = $('#z', el), c = $('#c', el); z.value = store.get('regla', 324);
  const draw = () => { const ppc = z.value / 8.56; $('#b', el).style.width = z.value + 'px'; c.width = c.clientWidth || 320; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = getComputedStyle(el).color; x.font = '12px Poppins, sans-serif'; for (let mm = 0; mm * ppc / 10 < c.width; mm++) { const p = mm * ppc / 10 + 1; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, mm % 10 ? (mm % 5 ? 12 : 20) : 32); x.stroke(); if (mm % 10 === 0) x.fillText(mm / 10, p + 2, 48); } store.set('regla', z.value); };
  z.oninput = draw; setTimeout(draw, 0);
});
C('tel', 'contador_toques', 'ads_click', 'Contador de toques', 'Cuenta personas, vueltas o lo que sea.', `<button id="p" class="tap-big"></button>${row(btn('m', 'remove', 'Restar', 'tonal'), btn('z', 'restart_alt', 'Reiniciar', 'text'))}`, el => {
  let n = store.get('cont', 0); const d = () => { $('#p', el).textContent = n; store.set('cont', n); };
  $('#p', el).onclick = () => { n++; vib(20); d(); }; $('#m', el).onclick = () => { n = Math.max(0, n - 1); d(); }; $('#z', el).onclick = () => { n = 0; d(); }; d();
});
const score = (id, icon, name, desc, sports) => C('tel', id, icon, name, desc, `<div class="score">${[0, 1].map(i => `<div><input class="tn" value="Equipo ${i + 1}"><button class="tap-big" data-i="${i}">0</button></div>`).join('')}</div>${row(...sports.map(s => `<button class="btn tonal" data-p="${s}">Sumar de ${s}</button>`), btn('z', 'restart_alt', 'Reiniciar', 'text'))}<p class="hint">Toca el número de un equipo para sumarle.</p>`, el => {
  const s = [0, 0]; let step = sports[0];
  const d = () => $$('[data-i]', el).forEach(b => b.textContent = s[b.dataset.i]);
  $$('[data-i]', el).forEach(b => b.onclick = () => { s[b.dataset.i] += step; vib(20); d(); });
  $$('[data-p]', el).forEach(b => b.onclick = () => { step = +b.dataset.p; A.toast(`Cada toque suma ${step}`); });
  $('#z', el).onclick = () => { s[0] = s[1] = 0; d(); };
});
score('marcador', 'scoreboard', 'Marcador deportivo', 'Puntos para dos equipos.', [1, 2, 3]);
score('marcador_juegos', 'playing_cards', 'Anotador de juegos de mesa', 'Suma rápida para cartas y dominó.', [5, 10, 25]);
C('tel', 'metronomo', 'timer', 'Metrónomo', 'Marca el tempo.', `<div style="${big}" id="n">100</div><input type="range" id="r" min="40" max="220" value="100" style="width:100%">${row(btn('go', 'play_arrow', 'Iniciar / detener'))}`, el => {
  let iv; const stop = () => { clearInterval(iv); iv = 0; };
  const start = () => { let b = 0; iv = setInterval(() => tone(b++ % 4 ? 800 : 1200, .06, 0, .3, 'square'), 60000 / $('#r', el).value); };
  $('#r', el).oninput = e => { $('#n', el).textContent = e.target.value; if (iv) { stop(); start(); } };
  $('#go', el).onclick = () => iv ? stop() : start(); return stop;
});
C('tel', 'tap_tempo', 'touch_app', 'Detectar tempo (BPM)', 'Toca al ritmo de una canción.', `<button class="tap-big" id="p">Toca</button>`, el => { let t = []; $('#p', el).onclick = () => { const n = performance.now(); if (t.length && n - t[t.length - 1] > 2500) t = []; t.push(n); t = t.slice(-8); if (t.length > 1) $('#p', el).textContent = Math.round(60000 / ((t[t.length - 1] - t[0]) / (t.length - 1))) + ' BPM'; }; });
const audioTool = (id, icon, name, desc, html, setup) => C('tel', id, icon, name, desc, html + row(btn('go', 'play_arrow', 'Reproducir'), btn('no', 'stop', 'Detener', 'tonal')), el => {
  let ctx, node; const stop = () => { try { ctx && ctx.close(); } catch (e) {} ctx = node = null; };
  $('#go', el).onclick = () => { stop(); ctx = new (window.AudioContext || window.webkitAudioContext)(); const g = ctx.createGain(); g.gain.value = .15; g.connect(ctx.destination); setup(el, ctx, g); };
  $('#no', el).onclick = stop; return stop;
});
const noise = (ctx, out, kind) => { const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = kind === 'blanco' ? w * .5 : last * 3.5; } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(out); s.start(); };
audioTool('ruido', 'waves', 'Ruido para concentrarte o dormir', 'Ruido blanco o marrón.', fld('Tipo', '<select id="k"><option>marrón</option><option>blanco</option></select>'), (el, ctx, g) => noise(ctx, g, $('#k', el).value));
audioTool('chimenea', 'fireplace', 'Chimenea virtual', 'Fuego con sonido para la noche.', '<div class="fire"></div>', (el, ctx, g) => { noise(ctx, g, 'marron'); for (let i = 0; i < 1500; i++) { const o = ctx.createOscillator(), a = ctx.createGain(), t = Math.random() * 600; o.type = 'square'; o.frequency.value = 800 + R(3000); a.gain.setValueAtTime(.3, t); a.gain.exponentialRampToValueAtTime(.001, t + .02); o.connect(a); a.connect(g); o.start(t); o.stop(t + .03); } });
audioTool('tonos', 'volume_up', 'Generador de frecuencias', 'Tono puro para afinar o probar bocinas.', fld('Frecuencia (Hz)', '<input type="number" id="h" value="440" min="20" max="20000">'), (el, ctx, g) => { const o = ctx.createOscillator(); o.frequency.value = Math.min(20000, Math.max(20, +$('#h', el).value || 440)); o.connect(g); o.start(); });
C('tel', 'piano', 'piano', 'Mini piano', 'Una octava para tocar.', `<div class="piano">${[['Do', 262], ['Re', 294], ['Mi', 330], ['Fa', 349], ['Sol', 392], ['La', 440], ['Si', 494], ['Do', 523]].map(([n, h]) => `<button data-h="${h}">${n}</button>`).join('')}</div>`, el => { $$('[data-h]', el).forEach(b => b.onpointerdown = () => tone(+b.dataset.h, .8, 0, .25)); });
C('tel', 'bateria_ritmo', 'album', 'Caja de ritmos', 'Toca los pads.', `<div class="pads">${['Bombo', 'Caja', 'Platillo', 'Tom', 'Cencerro', 'Campana'].map((n, i) => `<button class="adv-d" data-i="${i}">${n}</button>`).join('')}</div>`, el => { const S = [[70, .3, 'sine'], [200, .12, 'square'], [6000, .15, 'square'], [130, .25, 'sine'], [800, .15, 'square'], [1320, .8, 'triangle']]; $$('[data-i]', el).forEach(b => b.onpointerdown = () => { const [h, d, t] = S[b.dataset.i]; tone(h, d, 0, .3, t); vib(15); }); });
C('tel', 'respirar', 'self_improvement', 'Respiración guiada', 'Técnica 4-4-4-4 para calmarte.', `<div class="breath" id="c">Listo</div>${row(btn('go', 'play_arrow', 'Empezar / parar'))}`, el => {
  let iv; const stop = () => { clearInterval(iv); iv = 0; };
  $('#go', el).onclick = () => { if (iv) { stop(); $('#c', el).textContent = 'Listo'; return; } let t = 0; const P = ['Inhala', 'Sostén', 'Exhala', 'Sostén']; const step = () => { const p = Math.floor(t / 4) % 4, c = $('#c', el); c.textContent = `${P[p]} ${4 - t % 4}`; c.style.transform = `scale(${p === 0 || p === 1 ? 1.3 : .85})`; t++; }; step(); iv = setInterval(step, 1000); };
  return stop;
});
C('tel', 'reloj_grande', 'schedule', 'Reloj de mesa', 'Hora y fecha en grande.', `<div style="${big}" id="t"></div><p class="hint" id="d" style="text-align:center"></p>${row(btn('go', 'fullscreen', 'Pantalla completa'))}`, el => {
  let o; const tick = () => { const n = new Date(), h = n.toLocaleTimeString('es-MX', { hour12: false }); $('#t', el).textContent = h; $('#d', el).textContent = n.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); if (o && o.isConnected) $('.giant', o).textContent = h.slice(0, 5); };
  tick(); const iv = setInterval(tick, 1000); $('#go', el).onclick = () => { o = full('#000', '<div class="giant" style="color:#fff"></div>'); tick(); }; return () => clearInterval(iv);
});
C('tel', 'turnos_timer', 'hourglass_top', 'Reloj de turnos', 'Cada toque reinicia la cuenta para el siguiente.', `${fld('Segundos por turno', '<input type="number" id="s" value="30">')}<button class="tap-big" id="p">Empezar</button>`, el => {
  let iv, left; const stop = () => clearInterval(iv);
  $('#p', el).onclick = () => { stop(); left = Math.max(1, +$('#s', el).value || 30); $('#p', el).textContent = left; iv = setInterval(() => { $('#p', el).textContent = --left; if (left <= 0) { stop(); $('#p', el).textContent = '¡Tiempo!'; tone(880, .8); vib([200, 100, 200]); } }, 1000); };
  return stop;
});
C('tel', 'compartir', 'ios_share', 'Compartir cualquier texto', 'Usa el menú de compartir del teléfono.', `${fld('Texto', '<textarea id="t" rows="4"></textarea>')}${row(btn('go', 'ios_share', 'Compartir'))}`, el => { $('#go', el).onclick = () => { const text = $('#t', el).value; if (!text) return A.toast('Escribe algo'); navigator.share ? navigator.share({ text }).catch(() => {}) : A.copy(text); }; });
C('tel', 'portapapeles', 'content_paste', 'Guardador de textos frecuentes', 'Cuentas, direcciones o frases: toca para copiar.', `${fld('Nuevo texto', '<input id="t">')}${row(btn('add', 'add', 'Guardar'))}<div class="gen-list" id="o"></div>`, el => {
  const l = store.get('clips', []);
  const d = () => { $('#o', el).innerHTML = l.map((t, i) => `<div class="chk-row"><button class="gen-item" data-c="${i}">${esc(t)}</button><button class="icon-btn" data-x="${i}" aria-label="Borrar"><span class="material-symbols-outlined">close</span></button></div>`).join(''); $$('[data-c]', el).forEach(b => b.onclick = () => A.copy(l[b.dataset.c])); $$('[data-x]', el).forEach(b => b.onclick = () => { l.splice(+b.dataset.x, 1); store.set('clips', l); d(); }); };
  $('#add', el).onclick = () => { const t = $('#t', el).value.trim(); if (t) { l.unshift(t); store.set('clips', l); $('#t', el).value = ''; d(); } }; d();
});
C('tel', 'wa_directo', 'send_to_mobile', 'WhatsApp sin guardar contacto', 'Abre un chat con cualquier número.', `<div class="row">${fld('Número con lada del país', '<input id="n" inputmode="tel" placeholder="52 55 1234 5678">')}${fld('Mensaje (opcional)', '<input id="m">')}</div>${row(btn('go', 'open_in_new', 'Abrir chat'))}`, el => { $('#go', el).onclick = () => { const n = $('#n', el).value.replace(/\D/g, ''); if (n.length < 8) return A.toast('Número incompleto'); window.open(`https://wa.me/${n}?text=${encodeURIComponent($('#m', el).value)}`, '_blank', 'noopener'); }; });
C('tel', 'prueba_pantalla', 'smartphone', 'Prueba de píxeles', 'Recorre colores para detectar fallas.', `${row(btn('go', 'fullscreen', 'Empezar'))}<p class="hint">Toca para cambiar de color;  para salir.</p>`, el => { $('#go', el).onclick = () => { const c = ['#f00', '#0f0', '#00f', '#fff', '#000']; let i = 0; const d = full(c[0]); d.onclick = e => { if (!e.target.closest('.full-x')) d.style.background = c[++i % c.length]; }; }; });

/* ============================ ARCADE ============================ */
const G = (id, icon, name, desc, html, init) => C('arc', id, icon, name, desc, html, init);
G('g2048', 'grid_view', '2048', 'Desliza o usa los botones.', `<div class="out" id="s"></div><div class="g2048" id="g"></div>${row(btn('l', 'arrow_back', '', 'tonal'), btn('u', 'arrow_upward', '', 'tonal'), btn('d', 'arrow_downward', '', 'tonal'), btn('r', 'arrow_forward', '', 'tonal'), btn('n', 'refresh', 'Nuevo', 'text'))}`, el => {
  let b, pts;
  const add = () => { const e = b.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) b[pick(e)] = Math.random() < .9 ? 2 : 4; };
  const draw = () => { $('#g', el).innerHTML = b.map(v => `<div data-v="${v}">${v || ''}</div>`).join(''); $('#s', el).textContent = `Puntos: ${pts} · Récord: ${store.get('r2048', 0)}`; };
  const move = dir => { let moved = false; for (let k = 0; k < 4; k++) { const idx = [0, 1, 2, 3].map(j => dir === 'l' ? k * 4 + j : dir === 'r' ? k * 4 + 3 - j : dir === 'u' ? j * 4 + k : (3 - j) * 4 + k); const l = idx.map(i => b[i]).filter(Boolean); for (let i = 0; i < l.length - 1; i++) if (l[i] === l[i + 1]) { l[i] *= 2; pts += l[i]; l.splice(i + 1, 1); } idx.forEach((i, j) => { if (b[i] !== (l[j] || 0)) moved = true; b[i] = l[j] || 0; }); } if (moved) { add(); store.set('r2048', Math.max(pts, store.get('r2048', 0))); draw(); } };
  const start = () => { b = Array(16).fill(0); pts = 0; add(); add(); draw(); };
  ['l', 'u', 'd', 'r'].forEach(k => $('#' + k, el).onclick = () => move(k)); $('#n', el).onclick = start;
  let sx, sy; const g = $('#g', el); g.onpointerdown = e => { sx = e.clientX; sy = e.clientY; }; g.onpointerup = e => { const x = e.clientX - sx, y = e.clientY - sy; if (Math.max(Math.abs(x), Math.abs(y)) > 24) move(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : (y < 0 ? 'u' : 'd')); };
  start();
});
G('snake', 'route', 'Viborita', 'Desliza o usa las flechas.', `<div class="out" id="s">Puntos: 0</div><canvas id="c" width="320" height="320" class="cv" style="max-width:360px;margin:auto;background:var(--surface)"></canvas>${row(btn('l', 'arrow_back', '', 'tonal'), btn('u', 'arrow_upward', '', 'tonal'), btn('d', 'arrow_downward', '', 'tonal'), btn('r', 'arrow_forward', '', 'tonal'), btn('n', 'play_arrow', 'Jugar'))}`, el => {
  const c = $('#c', el), x = c.getContext('2d'), D = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }; let s, dir, nd, food, iv;
  const stop = () => clearInterval(iv);
  const set = k => { const [a, b] = D[k]; if (!dir || a + dir[0] || b + dir[1]) nd = D[k]; };
  const draw = () => { x.clearRect(0, 0, 320, 320); x.fillStyle = '#c62828'; x.fillRect(food[0] * 16 + 2, food[1] * 16 + 2, 12, 12); x.fillStyle = '#2e7d32'; s.forEach(p => x.fillRect(p[0] * 16 + 1, p[1] * 16 + 1, 14, 14)); };
  const nf = () => { do food = [R(20), R(20)]; while (s.some(p => p[0] === food[0] && p[1] === food[1])); };
  const tick = () => { dir = nd; const h = [s[0][0] + dir[0], s[0][1] + dir[1]]; if (h[0] < 0 || h[1] < 0 || h[0] > 19 || h[1] > 19 || s.some(p => p[0] === h[0] && p[1] === h[1])) { stop(); $('#s', el).textContent += ' · ¡Chocaste!'; return; } s.unshift(h); if (h[0] === food[0] && h[1] === food[1]) { nf(); tone(700, .08); $('#s', el).textContent = 'Puntos: ' + (s.length - 3); } else s.pop(); draw(); };
  const start = () => { stop(); s = [[5, 10], [4, 10], [3, 10]]; dir = nd = D.r; nf(); $('#s', el).textContent = 'Puntos: 0'; draw(); iv = setInterval(tick, 140); };
  Object.keys(D).forEach(k => $('#' + k, el).onclick = () => set(k)); $('#n', el).onclick = start;
  let sx, sy; c.onpointerdown = e => { sx = e.clientX; sy = e.clientY; }; c.onpointerup = e => { const a = e.clientX - sx, b = e.clientY - sy; if (Math.max(Math.abs(a), Math.abs(b)) > 16) set(Math.abs(a) > Math.abs(b) ? (a < 0 ? 'l' : 'r') : (b < 0 ? 'u' : 'd')); };
  return stop;
});
G('topo', 'pest_control_rodent', 'Atrapa al duende', '30 segundos de reflejos.', `<div class="out" id="s">Pulsa jugar</div><div class="pads" id="g">${'<button class="adv-d"></button>'.repeat(9)}</div>${row(btn('n', 'play_arrow', 'Jugar'))}`, el => {
  let iv, tm, pts, left; const h = $$('.adv-d', el), stop = () => { clearInterval(iv); clearInterval(tm); };
  const move = () => { h.forEach(b => b.textContent = ''); pick(h).textContent = ''; };
  h.forEach(b => b.onpointerdown = () => { if (b.textContent && left > 0) { pts++; vib(20); move(); $('#s', el).textContent = `Puntos: ${pts} · ${left}s`; } });
  $('#n', el).onclick = () => { stop(); pts = 0; left = 30; move(); iv = setInterval(move, 850); tm = setInterval(() => { left--; $('#s', el).textContent = `Puntos: ${pts} · ${left}s`; if (left <= 0) { stop(); h.forEach(b => b.textContent = ''); store.set('topo', Math.max(pts, store.get('topo', 0))); $('#s', el).textContent = `Fin: ${pts} puntos · Récord: ${store.get('topo', 0)}`; } }, 1000); };
  return stop;
});
G('simon', 'lightbulb', 'Simón dice luces', 'Repite la secuencia.', `<div class="out" id="s">Pulsa jugar</div><div class="simon">${['#e53935', '#43a047', '#1e88e5', '#fdd835'].map((c, i) => `<button data-i="${i}" style="background:${c}" aria-label="Color ${i + 1}"></button>`).join('')}</div>${row(btn('n', 'play_arrow', 'Jugar'))}`, el => {
  let seq = [], pos = 0, lock = true; const t = []; const B = $$('[data-i]', el);
  const flash = i => { B[i].classList.add('lit'); tone([330, 415, 494, 587][i], .3); t.push(setTimeout(() => B[i].classList.remove('lit'), 300)); };
  const round = () => { lock = true; seq.push(R(4)); pos = 0; $('#s', el).textContent = `Ronda ${seq.length}: observa`; seq.forEach((v, k) => t.push(setTimeout(() => flash(v), 600 + k * 500))); t.push(setTimeout(() => { lock = false; $('#s', el).textContent = `Ronda ${seq.length}: tu turno`; }, 600 + seq.length * 500)); };
  B.forEach(b => b.onclick = () => { if (lock) return; const i = +b.dataset.i; flash(i); if (i !== seq[pos]) { lock = true; $('#s', el).textContent = `Fallaste. Llegaste a la ronda ${seq.length}`; return; } if (++pos === seq.length) { lock = true; t.push(setTimeout(round, 500)); } });
  $('#n', el).onclick = () => { t.forEach(clearTimeout); seq = []; round(); };
  return () => t.forEach(clearTimeout);
});
G('reflejos', 'bolt', 'Prueba de reflejos', 'Toca cuando se ponga verde.', `<button class="tap-big" id="p">Toca para empezar</button>`, el => {
  let tm, t0 = 0, wait = false; const p = $('#p', el);
  p.onpointerdown = () => { if (wait) { clearTimeout(tm); wait = false; p.style.background = ''; p.textContent = '¡Muy pronto! Toca de nuevo'; return; } if (t0) { const ms = Math.round(performance.now() - t0); t0 = 0; store.set('refl', Math.min(ms, store.get('refl', 9999))); p.style.background = ''; p.textContent = `${ms} ms · récord ${store.get('refl', ms)}`; return; } wait = true; p.style.background = '#c62828'; p.textContent = 'Espera…'; tm = setTimeout(() => { wait = false; t0 = performance.now(); p.style.background = '#2e7d32'; p.textContent = '¡YA!'; }, 1200 + R(3000)); };
  return () => clearTimeout(tm);
});
G('buscaminas', 'flag', 'Buscaminas', 'Toque largo para poner bandera.', `<div class="out" id="s">10 minas</div><div class="mines" id="g"></div>${row(btn('n', 'refresh', 'Nuevo', 'tonal'), btn('fl', 'flag', 'Modo bandera', 'text'))}`, el => {
  let m, over, flagMode = false;
  const near = i => { const x = i % 8, y = i / 8 | 0, o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < 8 && y + b >= 0 && y + b < 8) o.push((y + b) * 8 + x + a); return o; };
  const start = () => { m = new Set(shuffle([...Array(64).keys()]).slice(0, 10)); over = false; $('#s', el).textContent = '10 minas'; const g = $('#g', el); g.innerHTML = '<button></button>'.repeat(64); const B = $$('button', g);
    const open = i => { const b = B[i]; if (b.dataset.o || b.textContent === '') return; b.dataset.o = 1; const n = near(i).filter(j => m.has(j)).length; b.textContent = n || ''; if (!n) near(i).forEach(open); };
    const flag = b => { if (!b.dataset.o && !over) b.textContent = b.textContent ? '' : ''; };
    B.forEach((b, i) => { b.oncontextmenu = e => { e.preventDefault(); flag(b); }; b.onclick = () => { if (over) return; if (flagMode) return flag(b); if (b.textContent === '') return; if (m.has(i)) { over = true; m.forEach(j => B[j].textContent = ''); $('#s', el).textContent = '¡Boom! Intenta otra vez'; vib(200); return; } open(i); if (B.filter(x => x.dataset.o).length === 54) { over = true; $('#s', el).textContent = ' ¡Ganaste!'; } }; }); };
  $('#n', el).onclick = start; $('#fl', el).onclick = () => { flagMode = !flagMode; A.toast(flagMode ? 'Modo bandera activado' : 'Modo bandera desactivado'); }; start();
});
G('puzzle15', 'extension', 'Rompecabezas 15', 'Ordena los números.', `<div class="out" id="s"></div><div class="g2048" id="g"></div>${row(btn('n', 'shuffle', 'Mezclar', 'tonal'))}`, el => {
  let b, n;
  const nb = i => [i - 4, i + 4, i % 4 ? i - 1 : -1, i % 4 < 3 ? i + 1 : -1].filter(j => j >= 0 && j < 16);
  const swap = i => { const e = b.indexOf(0); if (!nb(e).includes(i)) return false; [b[e], b[i]] = [b[i], b[e]]; return true; };
  const draw = () => { $('#g', el).innerHTML = b.map((v, i) => `<div data-v="${v ? 8 : 0}" data-i="${i}">${v || ''}</div>`).join(''); $$('[data-i]', el).forEach(d => d.onclick = () => { if (swap(+d.dataset.i)) { n++; draw(); if (b.every((v, i) => v === (i + 1) % 16)) $('#s', el).textContent = ` ¡Resuelto en ${n} movimientos!`; } }); $('#s', el).textContent = `Movimientos: ${n}`; };
  const start = () => { b = [...Array(16).keys()].map(i => (i + 1) % 16); for (let i = 0; i < 300; i++) swap(pick(nb(b.indexOf(0)))); n = 0; draw(); };
  $('#n', el).onclick = start; start();
});
G('conecta4', 'blur_circular', 'Conecta 4', 'Dos jugadores en el mismo teléfono.', `<div class="out" id="s"></div><div class="c4" id="g"></div>${row(btn('n', 'refresh', 'Nuevo', 'tonal'))}`, el => {
  let b, p, over;
  const win = v => { for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) if ([0, 1, 2, 3].every(k => { const y = r + dr * k, x = c + dc * k; return y >= 0 && y < 6 && x >= 0 && x < 7 && b[y][x] === v; })) return true; return false; };
  const draw = msg => { $('#g', el).innerHTML = b.flatMap(r => r.map((v, c) => `<button data-c="${c}">${v === 1 ? '' : v === 2 ? '' : ''}</button>`)).join(''); $('#s', el).textContent = msg || `Turno: ${p === 1 ? '' : ''}`; $$('[data-c]', el).forEach(x => x.onclick = () => { if (over) return; const c = +x.dataset.c; for (let r = 5; r >= 0; r--) if (!b[r][c]) { b[r][c] = p; if (win(p)) { over = true; return draw(` Gana ${p === 1 ? '' : ''}`); } if (b[0].every(Boolean)) { over = true; return draw('Empate'); } p = 3 - p; tone(300 + p * 100, .1); return draw(); } }); };
  const start = () => { b = Array.from({ length: 6 }, () => Array(7).fill(0)); p = 1; over = false; draw(); };
  $('#n', el).onclick = start; start();
});
G('tecleo', 'keyboard', 'Velocidad al escribir', 'Mide tus palabras por minuto.', `<div class="out" id="p"></div>${fld('Escribe el texto de arriba', '<textarea id="t" rows="3" autocomplete="off" spellcheck="false"></textarea>')}<div class="out" id="s">El tiempo empieza al teclear.</div>${row(btn('n', 'refresh', 'Otra frase', 'tonal'))}`, el => {
  const F = ['La luna ilumina el camino de quienes siguen despiertos leyendo un capitulo mas.', 'En diciembre el ponche caliente sabe mejor cuando se comparte con la familia.', 'El protagonista despierta sin poderes, pero con muchas ganas de intentarlo otra vez.', 'Un mapache con bufanda roja cruza la plaza mientras cae la tarde sobre la ciudad.'];
  let s, t0; const start = () => { s = pick(F); t0 = 0; $('#p', el).textContent = s; $('#t', el).value = ''; $('#s', el).textContent = 'El tiempo empieza al teclear.'; };
  $('#t', el).oninput = e => { const v = e.target.value; t0 = t0 || Date.now(); const min = Math.max(1, Date.now() - t0) / 60000, ok = [...v].filter((c, i) => c === s[i]).length; if (v.length >= s.length) $('#s', el).textContent = `${Math.round(s.length / 5 / min)} PPM · precisión ${Math.round(ok / s.length * 100)}%`; else $('#s', el).textContent = `${v.length}/${s.length}`; };
  $('#n', el).onclick = start; start();
});
G('calculo_rapido', 'functions', 'Cálculo mental exprés', '60 segundos de operaciones.', `<div class="out" id="q" style="text-align:center;font-size:32px">Pulsa jugar</div><div class="pads" id="g"></div><p class="hint" id="s"></p>${row(btn('n', 'play_arrow', 'Jugar'))}`, el => {
  let iv, left = 0, pts, ans; const stop = () => clearInterval(iv);
  const q = () => { const a = int(2, 15), b = int(2, 12), op = pick(['+', '-', '×']); ans = op === '+' ? a + b : op === '-' ? a - b : a * b; $('#q', el).textContent = `${a} ${op} ${b}`; const o = new Set([ans]); while (o.size < 6) o.add(ans + int(-10, 10)); $('#g', el).innerHTML = shuffle([...o]).map(v => `<button class="adv-d">${v}</button>`).join(''); $$('#g button', el).forEach(x => x.onclick = () => { if (left <= 0) return; if (+x.textContent === ans) { pts++; tone(800, .08); } else { pts = Math.max(0, pts - 1); tone(180, .15); } q(); }); };
  $('#n', el).onclick = () => { stop(); left = 60; pts = 0; q(); iv = setInterval(() => { left--; $('#s', el).textContent = `Puntos: ${pts} · ${left}s`; if (left <= 0) { stop(); $('#q', el).textContent = `Fin: ${pts} puntos`; $('#g', el).innerHTML = ''; } }, 1000); };
  return stop;
});
G('color_match', 'palette', '¿Color o palabra?', 'Toca el color de la tinta, no lo que dice.', `<div style="${big}" id="w">¿Listo?</div><div class="pads" id="g"></div><p class="hint" id="s"></p>`, el => {
  const Cn = [['ROJO', '#e53935'], ['VERDE', '#43a047'], ['AZUL', '#1e88e5'], ['MORADO', '#8e24aa'], ['NARANJA', '#fb8c00'], ['ROSA', '#ec407a']]; let ink, pts = 0, tot = 0;
  const q = () => { const w = pick(Cn); ink = pick(Cn); $('#w', el).textContent = w[0]; $('#w', el).style.color = ink[1]; };
  $('#g', el).innerHTML = Cn.map(c => `<button class="adv-d">${c[0]}</button>`).join(''); $$('#g button', el).forEach(b => b.onclick = () => { tot++; if (b.textContent === ink[0]) { pts++; tone(800, .08); } else tone(180, .15); $('#s', el).textContent = `Aciertos: ${pts} de ${tot}`; q(); }); q();
});
G('ahorcado_navidad', 'spellcheck', 'Ahorcado navideño', 'Adivina la palabra festiva.', `<div style="font:700 clamp(22px,7vw,36px)/1.4 var(--font);text-align:center" id="w"></div><div class="out" id="s"></div><div class="keys" id="k"></div>${row(btn('n', 'refresh', 'Otra palabra', 'tonal'))}`, el => {
  const P = ['POSADA', 'PONCHE', 'PIÑATA', 'NOCHEBUENA', 'AGUINALDO', 'TRINEO', 'BUÑUELOS', 'VILLANCICO', 'MUERDAGO', 'ESFERAS', 'RENOS', 'CHIMENEA', 'NACIMIENTO', 'TAMALES', 'ROSCA', 'GUIRNALDA', 'BACALAO', 'ROMERITOS', 'TEJOCOTE', 'CASCABEL'];
  const start = () => { const w = pick(P), got = new Set(); let lives = 6;
    const d = () => { $('#w', el).textContent = [...w].map(c => got.has(c) ? c : '_').join(' '); $('#s', el).textContent = 'Vidas: ' + ''.repeat(lives); };
    $('#k', el).innerHTML = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].map(c => `<button>${c}</button>`).join('');
    $$('#k button', el).forEach(b => b.onclick = () => { if (!lives || [...w].every(c => got.has(c))) return; b.disabled = true; got.add(b.textContent); if (!w.includes(b.textContent)) lives--; d(); if (!lives) $('#s', el).textContent = 'Perdiste. Era ' + w; else if ([...w].every(c => got.has(c))) $('#s', el).textContent = ' ¡Ganaste!'; }); d(); };
  $('#n', el).onclick = start; start();
});

/* ---------- Palabra Lunar (adivina la palabra) ---------- */
const PALABRAS = `ABEJA ABRIR ACERO ACTOR AGUJA ALDEA ALETA ALMAS ALTAR AMIGO ANCHO ANDAR ANGEL ANIMO APODO ARBOL ARCOS ARENA AROMA ARROZ ASADO ASTRO ATAJO AVENA AVION AYUDA BAILE BAJAR BALSA BANCO BANDA BARCO BARRO BEBER BELLO BESOS BICHO BLUSA BOLSA BOMBA BONOS BORDE BOTAS BRAVO BRAZO BREVE BRISA BROMA BRUJA BUENO BURRO BUSCA CABLE CABRA CACAO CAJAS CALDO CALLE CALMA CALOR CAMPO CANAL CANTO CAPAZ CARGA CARNE CARRO CARTA CASCO CAUSA CAZAR CEBRA CELDA CENAR CERCA CERDO CERRO CESTA CHICO CHIVO CIELO CIFRA CINTA CIRCO CISNE CITAS CLARO CLASE CLAVE CLAVO CLIMA COBRE COCHE COCER COLOR COMER COPAS CORAL CORTE COSTA CREMA CRUDO CUEVA CULPA CUNAS CURVA DANZA DATOS DEBER DECIR DEDOS DENSO DIETA DIOSA DISCO DOBLE DOLOR DUCHA DUELO DULCE DURAR ENERO ENTRE ENVIO ERROR ESPIA FALDA FALSO FAMA FANGO FAROL FAVOR FECHA FELIZ FERIA FIBRA FIERA FIJAR FINAL FINCA FIRMA FLACO FLAMA FLECO FLORA FLOTA FONDO FORMA FRASE FRENO FRESA FRUTA FUEGO FUERA GAFAS GAITA GALLO GAMBA GANAR GANSO GARRA GASTO GATOS GENTE GESTO GLOBO GOLPE GORDO GORRA GOTAS GRADO GRAMO GRANO GRASA GRAVE GRIPE GRITO GRUPO GUAPO GUIAR GUSTO HABLA HACER HACHA HADAS HARTO HECHO HELAR HIELO HIENA HIGOS HILOS HOGAR HOJAS HONDO HONOR HORAS HORNO HOTEL HUESO HUEVO HUMOR IDEAL IGUAL IMPAR ISLAS JABON JAMON JARRA JAULA JEFES JOVEN JOYAS JUEGO JUGAR JUNIO JUNTO LABIO LADOS LAGOS LANAS LANZA LAPIZ LARGO LATAS LAVAR LAZOS LECHE LECHO LEGAL LEJOS LEMAS LENTO LETRA LIBRE LIBRO LICOR LIMON LINDO LINEA LISTA LITRO LLAMA LLAVE LLENO LOBOS LOCAL LOGRO LOMOS LUCES LUCHA LUGAR LUJOS LUNAR LUNES MADRE MAGIA MAGOS MAIZAL MALLA MANGA MANGO MANOS MANTA MARCA MARCO MAREA MARZO MASAS MAYOR MEDIA MEDIO MEJOR MELON MENOR MENTE MESES METAL METRO MIEDO MILES MIRAR MISMO MITAD MODAS MOLDE MONJA MONOS MONTE MORAL MORIR MOSCA MOTOR MOVER MUCHO MUELA MUJER MULTA MUNDO MUSEO MUSGO NACER NADAR NAIPE NARIZ NATAL NAVES NEGRO NIEVE NIVEL NOBLE NOCHE NORTE NOTAS NOVIA NUBES NUEVO NUNCA OASIS OBRAS OCASO OESTE OJALA OLIVO OLLAS OPACO ORDEN ORUGA OSTRA OTOÑO OVEJA PADRE PAGAR PAJAR PALAS PALMA PALOS PANDA PAPEL PARED PARTE PASEO PASOS PASTA PATAS PATIO PATOS PAUSA PAVOS PECES PECHO PEDIR PEGAR PEINE PELEA PERLA PERRO PESCA PIANO PICOS PIEZA PILAR PINOS PINTA PIÑAS PISOS PISTA PIZCA PLANO PLATA PLATO PLAYA PLAZA PLAZO PLOMO PLUMA POBRE PODER POEMA POETA POLEN POLLO POLVO PONER PORTE POSTE POZOS PRADO PRIMA PRIMO PRISA PUEDE PULPO PULSO PUNTA PUNTO PUÑOS QUEJA QUEMA QUESO QUIEN QUISO RADIO RAMAS RAMPA RANAS RANGO RAPTO RASGO RATON RAYOS RAZON REGLA REINA REINO REJAS RELOJ REMAR RENOS RESTO REZAR RICOS RIEGO RIFAS RIGOR RITMO RIVAL ROBLE ROBOT ROCAS ROCIO RODAR ROJOS ROMPE RONDA ROPAS ROSCA ROSAS RUBIO RUEDA RUIDO RUINA RUMBO RURAL RUTAS SABER SABIO SABOR SACAR SACOS SALAS SALIR SALSA SALTO SALUD SALVO SANTO SAPOS SAUCE SELVA SELLO SERIE SIGLO SIGNO SILLA SITIO SOBRE SOCIO SOLAR SOLES SONAR SOPAS SUAVE SUBIR SUCIO SUDOR SUELO SUEÑO SUMAR SUPER SURCO TABLA TACOS TALLA TALLO TANGO TANTO TAPAS TARDE TAREA TARTA TAZAS TECHO TECLA TEJER TELAS TEMAS TEMOR TENAZ TENER TENIS TERCO TEXTO TIBIO TIEMPO TIGRE TINTA TIPOS TIRAR TIZAS TOCAR TODOS TOMAR TONOS TOQUE TORRE TORTA TOSER TOTAL TRAGO TRAJE TRAMA TRAMO TRAPO TRATO TRAZO TRECE TRENZA TRIBU TRIGO TRIPA TROZO TRUCO TRUFA TUMBA TUNEL TURNO UNION URGIR VACAS VACIO VAGON VALES VALLE VALOR VAPOR VARIO VASOS VECES VEJEZ VELAS VELOZ VENAS VENTA VERDE VERSO VIAJE VIDAS VIDEO VIEJO VIGAS VILLA VINOS VIRUS VISTA VIUDA VIVIR VOCAL VOLAR VOTOS VUELO YEGUA YEMAS ZAFIR ZANJA ZARPA ZONAS ZORRO ZUMOS`.split(/\s+/).filter(w => w.length === 5);
const FIESTA = ['NIEVE', 'RENOS', 'ROSCA', 'LUCES', 'VELAS', 'PAVOS', 'CENAS', 'NATAL', 'POSTE', 'PINOS', 'DULCE', 'FUEGO', 'BELEN', 'ANGEL', 'MAGOS', 'LAZOS', 'FELIZ', 'NOCHE'];
/* Puntúa respetando letras repetidas */
const puntuar = (g, w) => {
  const res = Array(5).fill('no'), libres = {};
  for (let i = 0; i < 5; i++) g[i] === w[i] ? res[i] = 'ok' : libres[w[i]] = (libres[w[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (res[i] !== 'ok' && libres[g[i]]) { res[i] = 'near'; libres[g[i]]--; }
  return res;
};
C('arc', 'palabra_lunar', 'nightlight', 'Palabra Lunar', 'Adivina la palabra de 5 letras en 6 intentos (tipo Wordle).', `
  ${fld('Modo', '<select id="m"><option value="dia">Palabra del día</option><option value="libre">Libre (sin límite)</option><option value="fiesta">Navideño</option></select>')}
  <p class="hint">● Morado: en su lugar · ● Ámbar: está en otra posición · ● Gris: no está. Sin acentos.</p>
  <div class="pl-grid" id="g"></div><div class="out" id="s" aria-live="polite"></div>
  <div class="pl-keys" id="k"></div>${row(btn('n', 'refresh', 'Otra palabra', 'tonal'), btn('sh', 'share', 'Compartir', 'text'))}`, el => {
  let w, hist, cur, done, key;
  const d = new Date(), hoy = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const dia = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const mode = () => $('#m', el).value;
  const stats = () => store.get('pl_stats', { g: 0, p: 0, racha: 0 });
  const draw = () => {
    const best = {}, rank = { no: 1, near: 2, ok: 3 };
    $('#g', el).innerHTML = [0, 1, 2, 3, 4, 5].map(r => {
      const word = hist[r] || (r === hist.length ? cur : ''), sc = hist[r] ? puntuar(hist[r], w) : null;
      return `<div class="pl-row">${[0, 1, 2, 3, 4].map(i => { if (sc && !(rank[best[word[i]]] >= rank[sc[i]])) best[word[i]] = sc[i]; return `<span class="${sc ? sc[i] : ''}">${word[i] || ''}</span>`; }).join('')}</div>`;
    }).join('');
    $$('#k button', el).forEach(b => { b.className = (b.dataset.k.length > 1 ? 'wide ' : '') + (best[b.dataset.k] || ''); });
  };
  const fin = () => { const s = stats(), won = hist.includes(w); $('#s', el).textContent = `${won ? ` ¡Lo lograste en ${hist.length}!` : ` La palabra era ${w}.`}\nGanadas: ${s.g}/${s.p} · Racha: ${s.racha}`; };
  const press = k => {
    if (done) return;
    if (k === 'BORRAR') cur = cur.slice(0, -1);
    else if (k === 'ENVIAR') {
      if (cur.length < 5) return A.toast('Faltan letras');
      hist.push(cur); cur = '';
      if (key) store.set(key, hist);
      if (hist.at(-1) === w || hist.length === 6) { done = true; const s = stats(), won = hist.at(-1) === w; s.p++; if (won) s.g++; s.racha = won ? s.racha + 1 : 0; store.set('pl_stats', s); draw(); fin(); if (won) tone(880, .4); return; }
      $('#s', el).textContent = `Intento ${hist.length + 1} de 6`;
    } else if (cur.length < 5) cur += k;
    draw();
  };
  const start = () => {
    const m = mode();
    key = m === 'dia' ? 'pl_' + hoy : null;
    w = m === 'dia' ? PALABRAS[(dia * 37) % PALABRAS.length] : pick(m === 'fiesta' ? FIESTA : PALABRAS);
    hist = key ? store.get(key, []) : []; cur = '';
    done = hist.includes(w) || hist.length >= 6;
    $('#n', el).style.display = m === 'dia' ? 'none' : '';
    $('#s', el).textContent = `Intento ${hist.length + 1} de 6`;
    draw(); if (done) fin();
  };
  $('#k', el).innerHTML = ['Q W E R T Y U I O P', 'A S D F G H J K L Ñ', 'ENVIAR Z X C V B N M BORRAR'].join(' ').split(' ').map(k => `<button data-k="${k}"${k === 'BORRAR' ? ' aria-label="Borrar"' : ''}>${k === 'BORRAR' ? '⌫' : k === 'ENVIAR' ? '' : k}</button>`).join('');
  $$('#k button', el).forEach(b => b.onclick = () => press(b.dataset.k));
  const teclado = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const k = e.key === 'Enter' ? 'ENVIAR' : e.key === 'Backspace' ? 'BORRAR' : e.key.toUpperCase();
    if (k === 'ENVIAR' || k === 'BORRAR' || /^[A-ZÑ]$/.test(k)) { e.preventDefault(); press(k); }
  };
  addEventListener('keydown', teclado);
  $('#m', el).onchange = e => { e.target.blur(); start(); };
  $('#n', el).onclick = e => { e.currentTarget.blur(); start(); };
  $('#sh', el).onclick = () => { if (!done) return A.toast('Termina la partida primero'); A.wa(`Palabra Lunar ${hist.includes(w) ? hist.length : 'X'}/6\n` + hist.map(h => puntuar(h, w).map(r => ({ ok: '', near: '', no: '' })[r]).join('')).join('\n')); };
  start();
  return () => removeEventListener('keydown', teclado);
});

/* ============================ HOGAR Y VIDA DIARIA ============================ */
const Q = (id, icon, name, desc, fields, fn) => T.push(K.tool({ g: 'hog', id, icon, name, desc, fields, label: 'Calcular', btnIcon: 'calculate', auto: true, run: v => { if (Object.values(v).some(x => typeof x === 'number' && (isNaN(x) || x < 0))) throw new Error('Completa los campos con números positivos.'); const text = fn(v); if (/NaN|Infinity/.test(text)) throw new Error('Revisa los valores: hay un cero donde no puede.'); return { text }; } }));
const n = (k, l, v) => f.num(k, l, v, 0, null, 'any');
const r = (x, d = 2) => (+x.toFixed(d)).toLocaleString('es-MX');
const up = Math.ceil;
Q('h_pintura', 'format_paint', 'Cuánta pintura necesito', 'Litros para tus muros.', [n('l', 'Largo total de muros (m)', 14), n('a', 'Altura (m)', 2.5), n('v', 'Puertas y ventanas (m²)', 4), n('m', 'Manos', 2), n('r', 'Rendimiento (m²/L)', 10)], v => { const m2 = Math.max(0, v.l * v.a - v.v); return `Área: ${r(m2)} m²\nPintura: ${r(m2 * v.m / v.r, 1)} L (≈ ${up(m2 * v.m / v.r / 19)} cubeta(s) de 19 L)`; });
Q('h_piso', 'grid_4x4', 'Losetas para el piso', 'Piezas y cajas con desperdicio.', [n('l', 'Largo (m)', 4), n('a', 'Ancho (m)', 3), n('x', 'Loseta largo (cm)', 60), n('y', 'Loseta ancho (cm)', 60), n('c', 'Piezas por caja', 4)], v => { const p = up(v.l * v.a / (v.x * v.y / 1e4) * 1.1); return `Área: ${r(v.l * v.a)} m²\nPiezas (+10%): ${p}\nCajas: ${up(p / v.c)}`; });
Q('h_concreto', 'foundation', 'Concreto para una losa', 'Volumen y materiales aproximados.', [n('l', 'Largo (m)', 3), n('a', 'Ancho (m)', 3), n('e', 'Espesor (cm)', 10)], v => { const m = v.l * v.a * v.e / 100 * 1.05; return `Concreto: ${r(m)} m³\nCemento (f'c 200): ~${up(m * 7)} bultos de 50 kg\nArena: ~${r(m * .55)} m³\nGrava: ~${r(m * .65)} m³`; });
Q('h_ladrillos', 'view_comfy', 'Ladrillos para un muro', 'Con junta de 1 cm.', [n('l', 'Largo del muro (m)', 5), n('a', 'Altura (m)', 2.4), n('x', 'Ladrillo largo (cm)', 24), n('y', 'Ladrillo alto (cm)', 6)], v => `Ladrillos (+5%): ${up(v.l * v.a / ((v.x + 1) * (v.y + 1) / 1e4) * 1.05)}`);
Q('h_cortinas', 'curtains', 'Tela para cortinas', 'Ancho y largo con holgura.', [n('a', 'Ancho de ventana (cm)', 150), n('h', 'Caída deseada (cm)', 220), n('f', 'Fruncido (1.5 a 3)', 2)], v => `Ancho de tela: ${r(v.a * v.f / 100)} m\nLargo de cada lienzo: ${r((v.h + 20) / 100)} m`);
Q('h_clima', 'mode_fan', 'Capacidad de aire acondicionado', 'BTU recomendados.', [n('m', 'Área (m²)', 16), n('p', 'Personas', 2), f.sel('s', 'Sol', [['1', 'Normal'], ['1.15', 'Mucho sol']])], v => { const b = (v.m * 600 + Math.max(0, v.p - 2) * 600) * +v.s; return `Aprox. ${r(b, 0)} BTU\nEquipo sugerido: ${r(up(b / 6000) * .5, 1)} tonelada(s)`; });
Q('h_focos', 'light', 'Cuántos focos necesita un cuarto', 'Según lúmenes por m².', [n('m', 'Área (m²)', 12), f.sel('u', 'Uso', [['100', 'Recámara'], ['150', 'Sala'], ['300', 'Cocina'], ['400', 'Estudio']]), n('l', 'Lúmenes por foco', 800)], v => `Lúmenes necesarios: ${r(v.m * +v.u, 0)}\nFocos: ${up(v.m * +v.u / v.l)}`);
Q('h_tinaco', 'water_drop', 'Capacidad de tinaco', 'Según habitantes.', [n('p', 'Personas', 4), n('d', 'Días de reserva', 2), n('l', 'Litros por persona al día', 150)], v => { const t = v.p * v.d * v.l; return `Necesitas: ${r(t, 0)} L\nTinaco comercial: ${[450, 750, 1100, 2500, 5000, 10000].find(x => x >= t) || 10000} L`; });
Q('h_fuga', 'faucet', 'Agua que pierde una gotera', 'Litros al mes.', [n('g', 'Gotas por minuto', 30)], v => `Al día: ${r(v.g * 1440 * .05 / 1000)} L\nAl mes: ${r(v.g * 1440 * 30 * .05 / 1000)} L\nAl año: ${r(v.g * 1440 * 365 * .05 / 1000, 0)} L`);
Q('h_gas', 'propane_tank', 'Cuánto dura tu cilindro de gas', 'Estimación por uso.', [n('k', 'Kilos del cilindro', 20), n('c', 'Horas de estufa al día', 1.5), n('b', 'Minutos de boiler al día', 30)], v => `Duración aproximada: ${r(v.k / (v.c * .2 + v.b / 60 * 1.2), 0)} días`);
Q('h_recibo', 'receipt', 'Consumo de un aparato', 'Cuánto cuesta al mes.', [n('w', 'Watts', 150), n('h', 'Horas al día', 8), n('p', 'Precio kWh ($)', 1.5)], v => `${r(v.w * v.h * 30 / 1000)} kWh al mes\n$${r(v.w * v.h * 30 / 1000 * v.p)} al mes`);
Q('h_super', 'compare', '¿Cuál presentación conviene?', 'Compara precio por unidad.', [n('a', 'Precio A ($)', 35), n('x', 'Cantidad A', 500), n('b', 'Precio B ($)', 60), n('y', 'Cantidad B', 1000)], v => { const a = v.a / v.x, b = v.b / v.y; return `A: $${r(a, 4)} por unidad\nB: $${r(b, 4)} por unidad\n${a === b ? 'Dan lo mismo.' : `Conviene ${a < b ? 'A' : 'B'} (${r((1 - Math.min(a, b) / Math.max(a, b)) * 100, 1)}% más barato)`}`; });
Q('h_msi', 'credit_card', '¿Meses sin intereses o contado?', 'Compara con el descuento de contado.', [n('p', 'Precio a meses ($)', 12000), n('c', 'Precio de contado ($)', 10800), n('m', 'Meses', 12), n('i', 'Rendimiento anual de tu ahorro (%)', 8)], v => { const q = v.p / v.m, i = v.i / 1200; const vp = i ? q * (1 - (1 + i) ** -v.m) / i : v.p; return `Mensualidad: $${r(q)}\nValor hoy de los pagos: $${r(vp)}\nConviene: ${vp < v.c ? 'pagar a meses' : 'pagar de contado'} (diferencia $${r(Math.abs(vp - v.c))})`; });
Q('h_tanda', 'savings', 'Calculadora de tanda', 'Cuánto se junta y cada cuándo.', [n('p', 'Participantes', 10), n('a', 'Aportación ($)', 500), f.sel('f', 'Frecuencia', [['7', 'Semanal'], ['15', 'Quincenal'], ['30', 'Mensual']])], v => `Cada turno se entregan: $${r(v.p * v.a, 0)}\nDuración total: ${r(v.p * +v.f / 30, 1)} meses`);
Q('h_vacaciones', 'luggage', 'Presupuesto de viaje', 'Total y por persona.', [n('p', 'Personas', 3), n('d', 'Días', 5), n('h', 'Hospedaje por noche ($)', 1200), n('c', 'Comida por persona al día ($)', 300), n('t', 'Transporte total ($)', 4000)], v => { const t = v.h * Math.max(0, v.d - 1) + v.c * v.p * v.d + v.t; return `Total: $${r(t)}\nPor persona: $${r(t / v.p)}\nCon 10% para imprevistos: $${r(t * 1.1)}`; });
Q('h_maleta', 'backpack', 'Qué empacar', 'Lista según días y clima.', [n('d', 'Días', 4), f.sel('c', 'Clima', [['f', 'Frío'], ['t', 'Templado'], ['p', 'Playa']])], v => [`Playeras: ${up(v.d)}`, `Pantalones: ${up(v.d / 3)}`, `Ropa interior: ${up(v.d) + 1}`, `Calcetines: ${up(v.d) + 1}`, ...({ f: ['Chamarra', '2 suéteres', 'Gorro y guantes'], t: ['Sudadera', 'Impermeable ligero'], p: ['Traje de baño', 'Bloqueador', 'Sandalias', 'Gorra'] }[v.c]), 'Cargador', 'Cepillo de dientes', 'Identificación', 'Medicinas personales'].map(x => '⬜ ' + x).join('\n'));
Q('h_descarga', 'download', 'Tiempo de descarga', 'Según tu velocidad de internet.', [n('g', 'Tamaño (GB)', 5), n('m', 'Velocidad (Mbps)', 50)], v => { const s = v.g * 8000 / v.m; return `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min ${Math.round(s % 60)} s`; });
Q('h_fotos', 'sd_card', 'Cuántas fotos y videos caben', 'Según tu espacio libre.', [n('g', 'Espacio libre (GB)', 32), n('f', 'Peso por foto (MB)', 3), n('v', 'MB por minuto de video', 150)], v => `Fotos: ~${r(v.g * 1000 / v.f, 0)}\nO video: ~${r(v.g * 1000 / v.v, 0)} minutos`);
Q('h_powerbank', 'battery_charging_full', 'Cargas que da una batería portátil', 'Con 65% de eficiencia real.', [n('p', 'Batería portátil (mAh)', 10000), n('t', 'Batería del teléfono (mAh)', 4500)], v => `Cargas completas: ~${r(v.p * .65 / v.t, 1)}`);
Q('h_tv', 'tv', 'Distancia ideal a la TV', 'Según pulgadas.', [n('p', 'Pulgadas', 55)], v => `Distancia recomendada: ${r(v.p * 2.54 * 1.2 / 100)} m a ${r(v.p * 2.54 * 2 / 100)} m`);
Q('h_ppi', 'devices', 'Densidad de píxeles (PPI)', 'Nitidez de una pantalla.', [n('x', 'Ancho (px)', 1080), n('y', 'Alto (px)', 2400), n('d', 'Diagonal (pulgadas)', 6.5)], v => `${r(Math.hypot(v.x, v.y) / v.d, 0)} PPI`);
Q('h_cafe', 'coffee', 'Café y agua en su punto', 'Proporción para preparar.', [n('t', 'Tazas (240 ml)', 2), f.sel('r', 'Intensidad', [['17', 'Suave'], ['15', 'Media'], ['13', 'Fuerte']])], v => `Agua: ${r(v.t * 240, 0)} ml\nCafé molido: ${r(v.t * 240 / +v.r, 0)} g`);
Q('h_arroz', 'rice_bowl', 'Porciones de arroz y pasta', 'Para que no sobre.', [n('p', 'Personas', 4)], v => `Arroz crudo: ${r(v.p * 75, 0)} g con ${r(v.p * 150, 0)} ml de agua\nPasta seca: ${r(v.p * 100, 0)} g en ${r(v.p, 0)} L de agua`);
Q('h_pizza', 'local_pizza', '¿Cuántas pizzas pido?', 'Según el hambre.', [n('p', 'Personas', 7), f.sel('h', 'Hambre', [['2', 'Poca'], ['3', 'Normal'], ['4', 'Mucha']]), n('r', 'Rebanadas por pizza', 8)], v => `Pizzas: ${up(v.p * +v.h / v.r)}`);
Q('h_receta', 'scale', 'Escalar una receta', 'Ajusta cantidades a otras porciones.', [n('a', 'Porciones originales', 4), n('b', 'Porciones deseadas', 10), f.area('i', 'Ingredientes (cantidad primero)', '200 g harina\n2 huevos\n1.5 tazas leche', '', 5)], v => String(v.i).split('\n').map(l => l.replace(/^\s*(\d+(?:\.\d+)?)/, (_, q) => r(q * v.b / v.a))).join('\n'));
Q('h_plantas', 'potted_plant', 'Calendario de riego', 'Próximas fechas para regar.', [f.text('p', 'Planta', 'Nochebuena'), n('d', 'Cada cuántos días', 4)], v => `Riega ${v.p}:\n` + [1, 2, 3, 4, 5, 6].map(i => new Date(Date.now() + i * Math.max(1, v.d) * 864e5).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })).join('\n'));
Q('h_quincena', 'calendar_month', 'Cuánto puedo gastar al día', 'Hasta la próxima quincena.', [n('d', 'Dinero disponible ($)', 3000), n('a', 'Gastos fijos pendientes ($)', 800)], v => { const h = new Date(), fin = h.getDate() < 15 ? new Date(h.getFullYear(), h.getMonth(), 15) : new Date(h.getFullYear(), h.getMonth() + 1, h.getDate() === 15 ? 0 : 0); let dias = Math.ceil((fin - h) / 864e5); if (dias < 1) dias = 15; return `Faltan ${dias} día(s)\nPuedes gastar $${r((v.d - v.a) / dias)} al día`; });
Q('h_huella', 'eco', 'Ahorro al usar menos el auto', 'Dinero y CO₂ al mes.', [n('k', 'Km que evitas por semana', 40), n('r', 'Rendimiento (km/L)', 13), n('p', 'Precio gasolina ($/L)', 24)], v => { const l = v.k * 4.33 / v.r; return `Ahorras ${r(l, 1)} L al mes\n$${r(l * v.p)}\n${r(l * 2.31, 1)} kg de CO₂ menos`; });

A.extras.push(...T.filter(t => t.g === 'tel'));
A.GN.tel = 'Teléfono';
});
