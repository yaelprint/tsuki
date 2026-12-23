/* Creador de temas: se guarda solo en el dispositivo */
(() => {
const KEY = 'tsuki.mitema', root = document.documentElement;
const base = { fondo: '#101020', tarjeta: '#22223a', texto: '#f2f0ff', acento: '#ff7ab6', brillo: '#5533aa', efecto: 'estrellas', foto: '' };
const dot = (c, x, y, w = 2, h = w) => `radial-gradient(${w}px ${h}px at ${x}px ${y}px, ${c}, transparent)`;
const FX = { ninguno: 'none', estrellas: [dot('#fff', 30, 40), dot('#fff', 150, 120), dot('#fff', 90, 200)].join(), 'pétalos': [dot('#ff8fb8', 40, 50, 7, 4), dot('#ffadc9', 160, 130, 5, 8)].join(), nieve: [dot('#fff', 30, 40, 4), dot('#fff', 130, 110, 3), dot('#fff', 200, 210, 5)].join(), 'luciérnagas': [dot('#e8ff7a', 40, 60, 3), dot('#c9ff5e', 170, 140, 3)].join() };
const load = () => { try { return { ...base, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { return { ...base }; } };
let t = load();
const PROPS = { '--surface': 'fondo', '--surface-1': 'tarjeta', '--surface-2': 'tarjeta', '--on-surface': 'texto', '--on-surface-variant': 'texto', '--primary': 'acento', '--on-primary': 'fondo', '--primary-container': 'tarjeta', '--on-primary-container': 'texto', '--outline-variant': 'brillo' };
function apply() {
  const mine = root.dataset.skin === 'mio';
  for (const [p, k] of Object.entries(PROPS)) mine ? root.style.setProperty(p, t[k]) : root.style.removeProperty(p);
  if (!mine) return;
  root.style.setProperty('--mi-cielo', t.foto ? `linear-gradient(${t.fondo}99, ${t.fondo}99), url("${t.foto}")` : `radial-gradient(90% 45% at 50% 0, ${t.brillo}88, transparent), linear-gradient(${t.fondo}, ${t.fondo})`);
  root.style.setProperty('--mi-particulas', FX[t.efecto] || 'none');
}
new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-skin'] });
const use = () => { root.dataset.theme = 'dark'; root.dataset.skin = 'mio'; document.querySelector('#tema').value = 'mio'; try { localStorage.setItem('tsuki.skin2', 'mio'); } catch (e) {} apply(); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(t)); return true; } catch (e) { return false; } };
addEventListener('DOMContentLoaded', () => { apply(); document.querySelector('#tema-crear').onclick = () => location.hash = 'crear-tema'; });
(window.TSUKI_VISTAS = window.TSUKI_VISTAS || {})['crear-tema'] = { h: 'Crear mi tema', render(el) {
  const color = (k, n) => `<label>${n}<input type="color" data-k="${k}" value="${t[k]}"></label>`;
  el.innerHTML = `<div class="card"><div class="tm">${color('fondo', 'Fondo')}${color('tarjeta', 'Tarjetas')}${color('texto', 'Texto')}${color('acento', 'Acento')}${color('brillo', 'Brillo y bordes')}<label>Efecto<select data-k="efecto">${Object.keys(FX).map(k => `<option ${k === t.efecto ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>
  <label>Imagen de fondo desde tu galería<input type="file" accept="image/*" id="foto"></label>
  <div class="btn-row"><button class="btn filled" id="usar">Usar mi tema</button><button class="btn tonal" id="sin">Quitar imagen</button><button class="btn tonal" id="reset">Restablecer</button></div></div>`;
  const change = () => { use(); if (!save()) alert('No se pudo guardar; el tema durará hasta que cierres la página.'); };
  el.querySelectorAll('[data-k]').forEach(i => i.oninput = () => { t[i.dataset.k] = i.value; change(); });
  el.querySelector('#usar').onclick = change;
  el.querySelector('#sin').onclick = () => { t.foto = ''; change(); };
  el.querySelector('#reset').onclick = () => { t = { ...base }; change(); this.render(el); };
  el.querySelector('#foto').onchange = e => { const file = e.target.files[0]; if (!file) return; const img = new Image(); img.onload = () => { const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); t.foto = c.toDataURL('image/jpeg', .75); URL.revokeObjectURL(img.src); change(); }; img.src = URL.createObjectURL(file); };
} };
})();
