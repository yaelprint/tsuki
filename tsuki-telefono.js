/* 7 funciones más de teléfono (total 32) */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(A => {
'use strict';
const t = (id, icon, name, desc, boton, fn, campo) => ({ g: 'tel', id, icon, name, desc, render(el) {
  el.innerHTML = `<div class="card">${campo ? `<div class="field"><textarea rows="4" placeholder="${campo}"></textarea></div>` : ''}<div class="btn-row"><button class="btn filled">${boton}</button></div><div class="out"></div></div>`;
  const out = el.querySelector('.out'), say = x => out.textContent = x;
  el.querySelector('button').onclick = async () => { try { await fn(say, el.querySelector('textarea')?.value || ''); } catch (e) { say('Tu teléfono o navegador no permitió esta función.'); } };
} });
const no = () => { throw Error('sin soporte'); };
let lock;
A.GN.tel = 'Teléfono';
A.extras.push(
  t('tel-vibrar', 'vibration', 'Probar vibración', 'Hace vibrar el teléfono (no en iPhone).', 'Vibrar', s => { if (!navigator.vibrate) no(); navigator.vibrate([300, 100, 300]); s('Vibrando…'); }),
  t('tel-bateria', 'battery_full', 'Estado de batería', 'Nivel y carga (según navegador).', 'Consultar', async s => { const b = await (navigator.getBattery || no).call(navigator); s(Math.round(b.level * 100) + ' % · ' + (b.charging ? 'cargando' : 'sin cargar')); }),
  t('tel-ubicacion', 'my_location', 'Mi ubicación', 'Coordenadas y enlace al mapa.', 'Ubicarme', s => new Promise((ok, mal) => navigator.geolocation.getCurrentPosition(p => { const { latitude: a, longitude: o } = p.coords; s(`${a.toFixed(5)}, ${o.toFixed(5)}\nhttps://maps.google.com/?q=${a},${o}`); ok(); }, mal))),
  t('tel-info', 'perm_device_information', 'Datos de mi pantalla', 'Resolución, idioma y conexión.', 'Ver datos', s => s(`Pantalla: ${screen.width}×${screen.height}\nDensidad: ${devicePixelRatio}\nIdioma: ${navigator.language}\nInternet: ${navigator.onLine ? 'conectado' : 'sin conexión'}`)),
  t('tel-despierta', 'visibility', 'Mantener pantalla encendida', 'Evita que se apague.', 'Activar o desactivar', async s => { if (lock && !lock.released) { await lock.release(); return s('Desactivado'); } lock = await navigator.wakeLock.request('screen'); s('Activado mientras no salgas de la pestaña'); }),
  t('tel-leer', 'record_voice_over', 'Leer texto en voz alta', 'El teléfono lee lo que escribas.', 'Leer', (s, x) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(x); u.lang = 'es-MX'; speechSynthesis.speak(u); s(x ? 'Leyendo…' : 'Escribe algo primero'); }, 'Texto'),
  t('tel-completa', 'fullscreen', 'Pantalla completa', 'Oculta las barras del navegador.', 'Alternar', async s => { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); s('Listo'); })
);
});
