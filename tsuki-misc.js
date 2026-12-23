/* ============================================================
   Tsuki no Tensha · tsuki-misc.js
   Imágenes y fotos + Archivos y datos (todo en tu navegador)
   ============================================================ */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(function (A) {
'use strict';
const K = window.TSUKI_KIT, f = K.f;
const T = [];
const FMT = f.sel('fmt', 'Formato de salida', [['orig', 'El mismo de la imagen'], ['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WebP']]);
const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const getText = async (v, kf = 'file', kt = 'txt') => (v[kf] && v[kf].length) ? K.txt(v[kf][0]) : (v[kt] || '');
const safeName = s => String(s || 'archivo').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'archivo';

/* ---------- Fábrica de herramientas de imagen ---------- */
const imgTool = c => K.tool({
  g: 'q', btnIcon: 'image', label: 'Procesar', ...c,
  fields: [f.files('img', c.single ? 'Imagen' : 'Imágenes (puedes elegir varias)', 'image/*', !c.single), ...c.fields, ...(c.noFmt ? [] : [FMT]), ...(c.noQ ? [] : [f.range('q', 'Calidad (JPG/WebP)', 92, 40, 100)])],
  async run(v, el) {
    if (c.run) return c.run(v, el);
    K.need(v.img, 'una imagen'); const files = [], lines = [];
    for (const file of v.img) {
      const img = await K.loadImage(file);
      let cv = await c.fn(img, v, file);
      const fmt = v.fmt && v.fmt !== 'orig' ? v.fmt : (c.fmt || (file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : 'png')), type = TYPES[fmt];
      if (fmt === 'jpg') { const w = K.newCanvas(cv.width, cv.height), x = w.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); x.drawImage(cv, 0, 0); cv = w; }
      const blob = await K.canvasBlob(cv, type, (v.q || 92) / 100);
      files.push({ name: K.base(file) + (c.suffix || '') + '.' + fmt, blob });
      lines.push(`${file.name}: ${img.naturalWidth}×${img.naturalHeight} → ${cv.width}×${cv.height} · ${K.kb(file.size)} → ${K.kb(blob.size)}`);
    }
    return { text: lines.join('\n'), files, zipName: c.id };
  }
});
const paint = (w, h, bg) => { const cv = K.newCanvas(w, h), x = cv.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); } x.imageSmoothingQuality = 'high'; return [cv, x]; };
const wrapText = (x, text, maxW) => { const out = []; for (const para of String(text).split('\n')) { let cur = ''; for (const w of para.split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } } out.push(cur); } return out; };

T.push(imgTool({ id: 'imgconv', icon: 'transform', name: 'Convertir imágenes', desc: 'Cambia entre PNG, JPG y WebP.', suffix: '', label: 'Convertir', fields: [],
  fn(img) { const [cv, x] = paint(img.naturalWidth, img.naturalHeight); x.drawImage(img, 0, 0); return cv; } }));

T.push(imgTool({ id: 'imgsize', icon: 'photo_size_select_large', name: 'Cambiar tamaño', desc: 'Reduce o amplía por píxeles o porcentaje.', suffix: '-redim', label: 'Redimensionar',
  fields: [f.sel('mode', 'Modo', [['pct', 'Porcentaje'], ['w', 'Ancho en px (alto automático)'], ['h', 'Alto en px (ancho automático)'], ['wh', 'Ancho y alto exactos']]), f.num('a', 'Valor (% o px)', 50, 1, 20000), f.num('b', 'Alto (solo en modo exacto)', 600, 1, 20000)],
  fn(img, v) { const W = img.naturalWidth, H = img.naturalHeight; let w, h; if (v.mode === 'pct') { w = W * v.a / 100; h = H * v.a / 100; } else if (v.mode === 'w') { w = v.a; h = H * v.a / W; } else if (v.mode === 'h') { h = v.a; w = W * v.a / H; } else { w = v.a; h = v.b; } if (w * h > 1e8) throw new Error('Ese tamaño es demasiado grande.'); const [cv, x] = paint(w, h); x.drawImage(img, 0, 0, cv.width, cv.height); return cv; } }));

T.push(imgTool({ id: 'imgcomp', icon: 'compress', name: 'Comprimir imágenes', desc: 'Reduce el peso de tus fotos con poca pérdida.', suffix: '-comp', label: 'Comprimir', noFmt: true, fmt: 'jpg',
  fields: [f.num('max', 'Lado máximo en px (0 = no cambiar)', 1920, 0, 20000), f.sel('fmt', 'Formato', [['jpg', 'JPG (más ligero)'], ['webp', 'WebP (aún más ligero)']])],
  fn(img, v) { let w = img.naturalWidth, h = img.naturalHeight; const m = v.max | 0; if (m && Math.max(w, h) > m) { const r = m / Math.max(w, h); w *= r; h *= r; } const [cv, x] = paint(w, h, '#fff'); x.drawImage(img, 0, 0, cv.width, cv.height); return cv; } }));

T.push(imgTool({ id: 'imgcrop', icon: 'crop', name: 'Recortar imágenes', desc: 'Recorta al centro con proporción fija o quita márgenes.', suffix: '-recorte', label: 'Recortar',
  fields: [f.sel('ar', 'Proporción', [['1:1', '1:1 cuadrada'], ['4:3', '4:3'], ['3:4', '3:4'], ['16:9', '16:9'], ['9:16', '9:16 vertical'], ['3:2', '3:2'], ['2:3', '2:3'], ['margen', 'Quitar márgenes (px)']]), f.num('m', 'Margen a quitar (px, cada lado)', 20, 0, 5000)],
  fn(img, v) { const W = img.naturalWidth, H = img.naturalHeight; let sx = 0, sy = 0, sw = W, sh = H; if (v.ar === 'margen') { const m = Math.min(v.m, Math.floor(Math.min(W, H) / 2) - 1); sx = sy = m; sw = W - 2 * m; sh = H - 2 * m; } else { const [a, b] = v.ar.split(':').map(Number), r = a / b; if (W / H > r) { sw = H * r; sx = (W - sw) / 2; } else { sh = W / r; sy = (H - sh) / 2; } } const [cv, x] = paint(sw, sh); x.drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height); return cv; } }));

T.push(imgTool({ id: 'imgrot', icon: 'rotate_right', name: 'Girar y voltear', desc: 'Gira 90°, 180° o voltea la imagen.', suffix: '-giro', label: 'Aplicar',
  fields: [f.sel('rot', 'Giro', [['0', 'Sin giro'], ['90', '90° a la derecha'], ['180', '180°'], ['270', '90° a la izquierda']]), f.sel('flip', 'Voltear', [['n', 'No'], ['h', 'Horizontal (espejo)'], ['v', 'Vertical']])],
  fn(img, v) { const W = img.naturalWidth, H = img.naturalHeight, r = +v.rot, sw = r % 180 ? H : W, sh = r % 180 ? W : H, [cv, x] = paint(sw, sh); x.translate(sw / 2, sh / 2); x.rotate(r * Math.PI / 180); x.scale(v.flip === 'h' ? -1 : 1, v.flip === 'v' ? -1 : 1); x.drawImage(img, -W / 2, -H / 2); return cv; } }));

T.push(imgTool({ id: 'imgfx', icon: 'tune', name: 'Filtros de imagen', desc: 'Blanco y negro, sepia, invertir, brillo, contraste y más.', suffix: '-filtro', label: 'Aplicar filtro',
  fields: [f.sel('fx', 'Filtro', [['gray', 'Blanco y negro'], ['sepia', 'Sepia'], ['invert', 'Negativo'], ['bright', 'Brillo'], ['contrast', 'Contraste'], ['sat', 'Saturación'], ['thr', 'Umbral (blanco/negro puro)'], ['warm', 'Tono cálido'], ['cool', 'Tono frío']]), f.range('k', 'Intensidad', 50, 0, 100)],
  fn(img, v) {
    const [cv, x] = paint(img.naturalWidth, img.naturalHeight); x.drawImage(img, 0, 0); const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data, k = v.k / 100, cl = n => n < 0 ? 0 : n > 255 ? 255 : n;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2]; const l = .299 * r + .587 * g + .114 * b;
      switch (v.fx) {
        case 'gray': r = r + (l - r) * k; g = g + (l - g) * k; b = b + (l - b) * k; break;
        case 'sepia': { const R = .393 * r + .769 * g + .189 * b, G = .349 * r + .686 * g + .168 * b, B = .272 * r + .534 * g + .131 * b; r += (R - r) * k; g += (G - g) * k; b += (B - b) * k; break; }
        case 'invert': r += (255 - 2 * r) * k; g += (255 - 2 * g) * k; b += (255 - 2 * b) * k; break;
        case 'bright': { const a = (k - .5) * 2 * 120; r += a; g += a; b += a; break; }
        case 'contrast': { const c = 1 + (k - .5) * 2 * .9; r = (r - 128) * c + 128; g = (g - 128) * c + 128; b = (b - 128) * c + 128; break; }
        case 'sat': { const s = 2 * k; r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; break; }
        case 'thr': { const t = l > 255 * (1 - k) ? 255 : 0; r = g = b = t; break; }
        case 'warm': r += 50 * k; b -= 40 * k; break;
        case 'cool': b += 50 * k; r -= 40 * k; break;
      }
      d[i] = cl(r); d[i + 1] = cl(g); d[i + 2] = cl(b);
    }
    x.putImageData(id, 0, 0); return cv;
  } }));

T.push(imgTool({ id: 'imgblur', icon: 'blur_on', name: 'Pixelar o desenfocar', desc: 'Oculta detalles: pixelado o desenfoque.', suffix: '-pix', label: 'Aplicar',
  fields: [f.sel('mode', 'Efecto', [['pix', 'Pixelado'], ['blur', 'Desenfoque']]), f.range('k', 'Fuerza', 12, 2, 60)],
  fn(img, v) {
    const W = img.naturalWidth, H = img.naturalHeight, [cv, x] = paint(W, H);
    if (v.mode === 'pix') { const s = Math.max(1, Math.round(Math.min(W, H) / 400 * v.k)), [sm, sx] = paint(Math.max(1, W / s), Math.max(1, H / s)); sx.drawImage(img, 0, 0, sm.width, sm.height); x.imageSmoothingEnabled = false; x.drawImage(sm, 0, 0, W, H); }
    else { const s = Math.max(2, Math.round(v.k / 2)); let cur = img; for (let i = 0; i < 3; i++) { const [a, ax] = paint(Math.max(1, W / s), Math.max(1, H / s)); ax.drawImage(cur, 0, 0, a.width, a.height); cur = a; } x.drawImage(cur, 0, 0, W, H); }
    return cv;
  } }));

T.push(imgTool({ id: 'imgmark', icon: 'branding_watermark', name: 'Marca de agua en imágenes', desc: 'Pon tu texto o firma sobre las fotos.', suffix: '-marca', label: 'Poner marca',
  fields: [f.text('t', 'Texto', '© Tsuki no Tensha'), f.sel('pos', 'Posición', [['br', 'Abajo a la derecha'], ['bl', 'Abajo a la izquierda'], ['tr', 'Arriba a la derecha'], ['tl', 'Arriba a la izquierda'], ['c', 'Centro'], ['tile', 'En mosaico diagonal']]), f.range('s', 'Tamaño (% del ancho)', 5, 1, 30), f.range('o', 'Opacidad', 60, 5, 100), f.color('c', 'Color', '#ffffff')],
  fn(img, v) {
    const W = img.naturalWidth, H = img.naturalHeight, [cv, x] = paint(W, H); x.drawImage(img, 0, 0); const sz = Math.max(8, W * v.s / 100); x.font = `bold ${sz}px sans-serif`; x.fillStyle = v.c; x.globalAlpha = v.o / 100; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = sz / 8; const tw = x.measureText(v.t).width, m = sz * .6;
    if (v.pos === 'tile') { x.rotate(-Math.PI / 6); const sx = tw + sz * 2, sy = sz * 3; for (let yy = -H; yy < H * 2; yy += sy) for (let xx = -W; xx < W * 2; xx += sx) x.fillText(v.t, xx, yy); }
    else { x.textBaseline = 'alphabetic'; const px = v.pos.includes('r') ? W - tw - m : v.pos.includes('l') ? m : (W - tw) / 2, py = v.pos.includes('b') ? H - m : v.pos.includes('t') ? m + sz : (H + sz) / 2; x.fillText(v.t, px, py); }
    return cv;
  } }));

T.push(imgTool({ id: 'imgmeme', icon: 'sentiment_very_satisfied', name: 'Crear meme con tu imagen', desc: 'Texto grande arriba y abajo estilo meme.', suffix: '-meme', label: 'Crear meme', single: true,
  fields: [f.text('top', 'Texto de arriba', 'CUANDO TERMINAS'), f.text('bot', 'Texto de abajo', 'Y TODO FUNCIONA')],
  fn(img, v) {
    const W = img.naturalWidth, H = img.naturalHeight, [cv, x] = paint(W, H); x.drawImage(img, 0, 0); const sz = Math.max(16, Math.round(W / 10)); x.font = `900 ${sz}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = sz / 7; x.strokeStyle = '#000'; x.fillStyle = '#fff';
    const draw = (t, bottom) => { const ls = wrapText(x, t.toUpperCase(), W * .94); ls.forEach((l, i) => { const y = bottom ? H - sz * .35 - (ls.length - 1 - i) * sz * 1.05 : sz * 1.05 + i * sz * 1.05; x.strokeText(l, W / 2, y); x.fillText(l, W / 2, y); }); };
    if (v.top.trim()) draw(v.top, false); if (v.bot.trim()) draw(v.bot, true); return cv;
  } }));

T.push(imgTool({ id: 'imgsquare', icon: 'aspect_ratio', name: 'Ajustar a un lienzo', desc: 'Mete la imagen entera en un lienzo cuadrado o de otra proporción con fondo.', suffix: '-lienzo', label: 'Crear lienzo',
  fields: [f.sel('ar', 'Proporción', [['1:1', '1:1 (Instagram)'], ['4:5', '4:5 (retrato)'], ['16:9', '16:9 (YouTube)'], ['9:16', '9:16 (Historias)'], ['3:2', '3:2'], ['2:1', '2:1 (banner)']]), f.color('bg', 'Color de fondo', '#ffffff')],
  fn(img, v) { const W = img.naturalWidth, H = img.naturalHeight, [a, b] = v.ar.split(':').map(Number), r = a / b; let cw = W, ch = H; if (W / H > r) ch = W / r; else cw = H * r; const [cv, x] = paint(cw, ch, v.bg); x.drawImage(img, (cv.width - W) / 2, (cv.height - H) / 2); return cv; } }));

T.push(imgTool({ id: 'imgcollage', icon: 'dashboard', name: 'Collage de fotos', desc: 'Junta varias fotos en una sola cuadrícula.', label: 'Crear collage', noFmt: true, fmt: 'png',
  fields: [f.num('cols', 'Columnas', 3, 1, 10), f.num('cell', 'Tamaño de cada foto (px)', 400, 50, 1500), f.num('gap', 'Separación (px)', 10, 0, 200), f.color('bg', 'Fondo', '#ffffff'), f.sel('fmt', 'Formato', [['png', 'PNG'], ['jpg', 'JPG']])],
  async run(v) {
    K.need(v.img, 'dos o más fotos', 2); const n = v.img.length, cols = Math.min(v.cols | 0 || 3, n), rows = Math.ceil(n / cols), c = v.cell | 0, g = v.gap | 0;
    const [cv, x] = paint(cols * c + (cols + 1) * g, rows * c + (rows + 1) * g, v.bg);
    for (let i = 0; i < n; i++) { const im = await K.loadImage(v.img[i]), s = Math.max(c / im.naturalWidth, c / im.naturalHeight), sw = c / s, sh = c / s, sx = (im.naturalWidth - sw) / 2, sy = (im.naturalHeight - sh) / 2, px = g + (i % cols) * (c + g), py = g + Math.floor(i / cols) * (c + g); x.drawImage(im, sx, sy, sw, sh, px, py, c, c); }
    const type = TYPES[v.fmt] || 'image/png'; return { text: `Collage de ${n} fotos (${cv.width}×${cv.height}).`, files: [{ name: 'collage.' + K.EXT[type], blob: await K.canvasBlob(cv, type, .92) }] };
  } }));

/* Los de arriba usan fn; estos dos necesitan su propio run */
const plain = (c) => K.tool({ g: 'q', btnIcon: 'image', ...c });
T.forEach(t => t); // (todas listas)

T.push(plain({ id: 'imgcolors', icon: 'palette', name: 'Paleta de colores de una foto', desc: 'Saca los colores dominantes en HEX.',
  fields: [f.files('img', 'Imagen', 'image/*'), f.num('n', 'Cuántos colores', 6, 2, 16)], label: 'Extraer colores',
  async run(v) {
    K.need(v.img, 'una imagen'); const img = await K.loadImage(v.img[0]), s = Math.min(1, 96 / Math.max(img.naturalWidth, img.naturalHeight)), [cv, x] = paint(img.naturalWidth * s, img.naturalHeight * s); x.drawImage(img, 0, 0, cv.width, cv.height);
    const d = x.getImageData(0, 0, cv.width, cv.height).data, bk = new Map();
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const key = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, e = bk.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += d[i]; e[2] += d[i + 1]; e[3] += d[i + 2]; bk.set(key, e); }
    const cand = [...bk.values()].sort((a, b) => b[0] - a[0]).map(e => [e[1] / e[0], e[2] / e[0], e[3] / e[0]]), pick = [];
    for (const c of cand) { if (pick.every(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 48)) pick.push(c); if (pick.length >= v.n) break; }
    const hex = pick.map(c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase());
    const node = document.createElement('div'); node.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
    hex.forEach(h => { const b = document.createElement('button'); b.className = 'btn tonal'; b.style.cssText = `background:${h};color:${parseInt(h.slice(1), 16) > 0x888888 ? '#000' : '#fff'};min-width:92px`; b.textContent = h; b.onclick = () => A.copy(h); node.appendChild(b); });
    return { text: hex.join('\n'), node };
  } }));

T.push(plain({ id: 'imgfavicon', icon: 'web_asset', name: 'Generar favicon e iconos', desc: 'Crea favicon.ico y PNG en todos los tamaños.',
  fields: [f.files('img', 'Imagen (mejor cuadrada)', 'image/*')], label: 'Generar iconos',
  async run(v) {
    K.need(v.img, 'una imagen'); const img = await K.loadImage(v.img[0]), side = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2, files = [], pngs = {};
    for (const s of [16, 32, 48, 64, 96, 128, 180, 192, 256, 512]) { const [cv, x] = paint(s, s); x.drawImage(img, sx, sy, side, side, 0, 0, s, s); const b = await K.canvasBlob(cv, 'image/png'); pngs[s] = new Uint8Array(await K.buf(b)); files.push({ name: `icon-${s}.png`, blob: b }); }
    const sizes = [16, 32, 48], head = new Uint8Array(6 + 16 * sizes.length), dv = new DataView(head.buffer); dv.setUint16(2, 1, true); dv.setUint16(4, sizes.length, true); let off = head.length;
    sizes.forEach((s, i) => { const p = 6 + i * 16; head[p] = s; head[p + 1] = s; dv.setUint16(p + 4, 1, true); dv.setUint16(p + 6, 32, true); dv.setUint32(p + 8, pngs[s].length, true); dv.setUint32(p + 12, off, true); off += pngs[s].length; });
    files.unshift({ name: 'favicon.ico', blob: new Blob([head, ...sizes.map(s => pngs[s])], { type: 'image/x-icon' }) });
    return { text: `${files.length} archivos. Pon en tu HTML:\n<link rel="icon" href="favicon.ico">\n<link rel="apple-touch-icon" href="icon-180.png">`, files, zipName: 'iconos' };
  } }));

T.push(plain({ id: 'imgb64', icon: 'data_object', name: 'Imagen a Base64 (data URI)', desc: 'Convierte una imagen en texto para incrustarla en HTML o CSS.',
  fields: [f.files('img', 'Imagen', 'image/*')], label: 'Convertir',
  async run(v) { K.need(v.img, 'una imagen'); const b = v.img[0], uri = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); }); return { text: uri.length > 4000 ? uri : uri, files: [{ name: K.base(b) + '-base64.txt', blob: K.blob(uri, 'text/plain') }] }; } }));

T.push(plain({ id: 'imginfo', icon: 'info', name: 'Información de una imagen', desc: 'Tamaño, proporción, peso y formato.',
  fields: [f.files('img', 'Imágenes', 'image/*', true)], label: 'Ver información',
  async run(v) {
    K.need(v.img, 'una imagen'); const out = [], gcd = (a, b) => b ? gcd(b, a % b) : a;
    for (const file of v.img) { const im = await K.loadImage(file), w = im.naturalWidth, h = im.naturalHeight, g = gcd(w, h); out.push(`${file.name}\n  Tamaño: ${w}×${h} px (${(w * h / 1e6).toFixed(2)} MP)\n  Proporción: ${w / g}:${h / g}\n  Peso: ${K.kb(file.size)}\n  Tipo: ${file.type || 'desconocido'}`); }
    return { text: out.join('\n\n') };
  } }));

T.push(plain({ id: 'imggrad', icon: 'gradient', name: 'Generador de fondos y degradados', desc: 'Crea imágenes de color liso o degradado en el tamaño que quieras.',
  fields: [f.color('c1', 'Color 1', '#6750A4'), f.color('c2', 'Color 2', '#1E66F5'), f.sel('mode', 'Tipo', [['lin', 'Degradado lineal'], ['rad', 'Degradado radial'], ['solid', 'Color liso']]), f.num('ang', 'Ángulo (lineal)', 135, 0, 360), f.num('w', 'Ancho (px)', 1920, 16, 8000), f.num('h', 'Alto (px)', 1080, 16, 8000)], label: 'Crear imagen',
  async run(v) {
    const [cv, x] = paint(v.w, v.h); let g; const W = cv.width, H = cv.height;
    if (v.mode === 'solid') x.fillStyle = v.c1; else if (v.mode === 'rad') { g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, v.c1); g.addColorStop(1, v.c2); x.fillStyle = g; } else { const a = v.ang * Math.PI / 180, dx = Math.cos(a) * W / 2, dy = Math.sin(a) * H / 2; g = x.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy); g.addColorStop(0, v.c1); g.addColorStop(1, v.c2); x.fillStyle = g; }
    x.fillRect(0, 0, W, H); return { text: `Imagen de ${W}×${H} creada.`, files: [{ name: 'fondo.png', blob: await K.canvasBlob(cv) }] };
  } }));

/* ============================ ARCHIVOS Y DATOS ============================ */
const V = (c) => K.tool({ g: 'v', ...c });
const dataIn = [f.files('file', 'Archivo (opcional)', '.csv,.tsv,.txt'), f.area('txt', 'o pega los datos aquí', '', 'nombre,edad\nAna,28\nLuis,34', 6)];
const rowsOf = async v => { const t = await getText(v); if (!t.trim()) throw new Error('Elige un archivo o pega datos.'); return K.csv.parse(t); };
const prev = (s, n = 5000) => s.length > n ? s.slice(0, n) + '\n… (vista previa; descarga el archivo completo)' : s;
const num = s => (s !== '' && s != null && /^-?\d+([.,]\d+)?$/.test(String(s).trim())) ? +String(s).trim().replace(',', '.') : null;

T.push(V({ id: 'csvjson', icon: 'data_array', name: 'CSV a JSON', desc: 'Convierte una tabla CSV en un arreglo JSON.', fields: [...dataIn, f.sel('nums', 'Números', [['1', 'Convertir a número'], ['0', 'Dejar todo como texto']])], label: 'Convertir', btnIcon: 'data_array',
  async run(v) { const r = await rowsOf(v); const [h, ...rest] = r, objs = rest.map(row => Object.fromEntries(h.map((k, i) => [k.trim() || 'col' + (i + 1), v.nums === '1' && num(row[i]) != null ? num(row[i]) : (row[i] ?? '')]))), s = JSON.stringify(objs, null, 2); return { text: prev(s), files: [{ name: 'datos.json', blob: K.blob(s, 'application/json') }] }; } }));

const flat = (o, p = '', out = {}) => { for (const [k, val] of Object.entries(o)) { const key = p ? p + '.' + k : k; if (val && typeof val === 'object' && !Array.isArray(val)) flat(val, key, out); else out[key] = Array.isArray(val) ? JSON.stringify(val) : val; } return out; };
T.push(V({ id: 'jsoncsv', icon: 'table_rows', name: 'JSON a CSV', desc: 'Convierte un arreglo JSON de objetos en CSV (abre en Excel).', fields: [f.files('file', 'Archivo .json (opcional)', '.json'), f.area('txt', 'o pega el JSON', '[{"nombre":"Ana","edad":28},{"nombre":"Luis","edad":34}]', '', 6), f.sel('d', 'Separador', [[',', 'Coma'], [';', 'Punto y coma (Excel en español)']])], label: 'Convertir', btnIcon: 'table_rows',
  async run(v) { let j; try { j = JSON.parse(await getText(v)); } catch (e) { throw new Error('JSON no válido: ' + e.message); } if (!Array.isArray(j)) j = Array.isArray(j.data) ? j.data : [j]; const rows = j.map(o => (o && typeof o === 'object') ? flat(o) : { valor: o }), keys = [...new Set(rows.flatMap(Object.keys))], csv = K.csv.stringify([keys, ...rows.map(r => keys.map(k => r[k]))], v.d); return { text: prev(csv), files: [{ name: 'datos.csv', blob: K.blob('﻿' + csv, 'text/csv;charset=utf-8') }] }; } }));

T.push(V({ id: 'jsonxlsx', icon: 'table_view', name: 'JSON a Excel', desc: 'Convierte un arreglo JSON en un archivo .xlsx.', fields: [f.files('file', 'Archivo .json (opcional)', '.json'), f.area('txt', 'o pega el JSON', '[{"nombre":"Ana","edad":28},{"nombre":"Luis","edad":34}]', '', 6)], label: 'Crear Excel', btnIcon: 'table_view',
  async run(v) { let j; try { j = JSON.parse(await getText(v)); } catch (e) { throw new Error('JSON no válido: ' + e.message); } if (!Array.isArray(j)) j = [j]; const XL = await K.lib('xlsx'), ws = XL.utils.json_to_sheet(j.map(o => (o && typeof o === 'object') ? flat(o) : { valor: o })), wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, ws, 'Datos'); return { text: `${j.length} filas.`, files: [{ name: 'datos.xlsx', blob: K.blob(XL.write(wb, { bookType: 'xlsx', type: 'array' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }] }; } }));

T.push(V({ id: 'csvclean', icon: 'cleaning_services', name: 'Limpiar y ordenar CSV', desc: 'Quita espacios, filas vacías y duplicados; ordena por una columna.', fields: [...dataIn, f.sel('trim', 'Quitar espacios sobrantes', [['1', 'Sí'], ['0', 'No']]), f.sel('empty', 'Quitar filas vacías', [['1', 'Sí'], ['0', 'No']]), f.sel('dup', 'Quitar filas duplicadas', [['1', 'Sí'], ['0', 'No']]), f.num('col', 'Ordenar por columna nº (0 = no ordenar)', 0, 0, 999), f.sel('dir', 'Orden', [['asc', 'Ascendente'], ['desc', 'Descendente']])], label: 'Limpiar', btnIcon: 'cleaning_services',
  async run(v) {
    let r = await rowsOf(v); const hdr = r.shift(), before = r.length;
    if (v.trim === '1') r = r.map(x => x.map(c => c.trim())); if (v.empty === '1') r = r.filter(x => x.some(c => c !== ''));
    if (v.dup === '1') { const s = new Set(); r = r.filter(x => { const k = JSON.stringify(x); if (s.has(k)) return false; s.add(k); return true; }); }
    const c = (v.col | 0) - 1; if (c >= 0) r.sort((a, b) => { const x = a[c] ?? '', y = b[c] ?? '', nx = num(x), ny = num(y), d = (nx != null && ny != null) ? nx - ny : String(x).localeCompare(String(y), 'es', { numeric: true }); return v.dir === 'desc' ? -d : d; });
    const csv = K.csv.stringify([hdr, ...r]); return { text: `${before} → ${r.length} filas.\n\n` + prev(csv, 3000), files: [{ name: 'limpio.csv', blob: K.blob('﻿' + csv, 'text/csv;charset=utf-8') }] };
  } }));

T.push(V({ id: 'csvstats', icon: 'monitoring', name: 'Estadísticas de un CSV', desc: 'Suma, promedio, mínimo, máximo y valores únicos por columna.', fields: dataIn, label: 'Analizar', btnIcon: 'monitoring',
  async run(v) {
    const [h, ...r] = await rowsOf(v), out = [`${r.length} filas × ${h.length} columnas`];
    h.forEach((name, i) => { const col = r.map(x => x[i] ?? ''), ne = col.filter(c => c !== ''), ns = ne.map(num).filter(n => n != null), u = new Set(ne); let s = `\n• ${name || 'col' + (i + 1)}: ${ne.length} con datos, ${u.size} únicos`; if (ns.length && ns.length >= ne.length * .8) { const sum = ns.reduce((a, b) => a + b, 0), so = ns.slice().sort((a, b) => a - b), med = so.length % 2 ? so[(so.length - 1) / 2] : (so[so.length / 2 - 1] + so[so.length / 2]) / 2; s += `\n    suma ${+sum.toFixed(4)} · promedio ${+(sum / ns.length).toFixed(4)} · mediana ${+med.toFixed(4)} · mín ${so[0]} · máx ${so[so.length - 1]}`; } else { const cnt = {}; ne.forEach(c => cnt[c] = (cnt[c] || 0) + 1); const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3); if (top.length) s += '\n    más frecuentes: ' + top.map(([k, n]) => `${k} (${n})`).join(', '); } out.push(s); });
    return { text: out.join('\n') };
  } }));

T.push(V({ id: 'csvmerge', icon: 'merge', name: 'Unir varios CSV', desc: 'Junta varios CSV con las mismas columnas en uno solo.', fields: [f.files('files', 'Archivos CSV', '.csv,.tsv,.txt', true)], label: 'Unir', btnIcon: 'merge',
  async run(v) { K.need(v.files, 'dos o más archivos CSV', 2); let hdr = null, rows = []; for (const file of v.files) { const r = K.csv.parse(await K.txt(file)); if (!r.length) continue; const h = r.shift(); if (!hdr) hdr = h; else if (JSON.stringify(h) !== JSON.stringify(hdr)) r.unshift(h); rows = rows.concat(r); } const csv = K.csv.stringify([hdr, ...rows]); return { text: `${v.files.length} archivos → ${rows.length} filas.`, files: [{ name: 'unido.csv', blob: K.blob('﻿' + csv, 'text/csv;charset=utf-8') }] }; } }));

T.push(V({ id: 'jsonfmt2', icon: 'code_blocks', name: 'Validar y formatear JSON', desc: 'Embellece, minimiza u ordena claves; te dice dónde está el error.', fields: [f.area('txt', 'JSON', '{"b":1,"a":[1,2,{"x":null}]}', '', 8), f.sel('mode', 'Acción', [['2', 'Embellecer (2 espacios)'], ['4', 'Embellecer (4 espacios)'], ['tab', 'Embellecer (tabuladores)'], ['min', 'Minimizar']]), f.sel('sort', 'Ordenar claves A-Z', [['0', 'No'], ['1', 'Sí']])], label: 'Procesar', btnIcon: 'code_blocks',
  async run(v) {
    let j; try { j = JSON.parse(v.txt); } catch (e) { const m = /position (\d+)/.exec(e.message); let at = ''; if (m) { const p = +m[1], b = v.txt.slice(0, p).split('\n'); at = ` (línea ${b.length}, columna ${b[b.length - 1].length + 1})`; } throw new Error('JSON no válido: ' + e.message + at); }
    const srt = o => Array.isArray(o) ? o.map(srt) : (o && typeof o === 'object') ? Object.fromEntries(Object.keys(o).sort().map(k => [k, srt(o[k])])) : o; if (v.sort === '1') j = srt(j);
    const s = v.mode === 'min' ? JSON.stringify(j) : JSON.stringify(j, null, v.mode === 'tab' ? '\t' : +v.mode); return { text: s, files: [{ name: 'datos.json', blob: K.blob(s, 'application/json') }] };
  } }));

T.push(V({ id: 'zipmake', icon: 'folder_zip', name: 'Crear un ZIP', desc: 'Comprime varios archivos en un .zip.', fields: [f.files('files', 'Archivos', '', true), f.text('name', 'Nombre del ZIP', 'archivos')], label: 'Crear ZIP', btnIcon: 'folder_zip',
  async run(v) { K.need(v.files, 'al menos un archivo'); const b = await K.zip(v.files.map(x => ({ name: x.name, blob: x }))); return { text: `${v.files.length} archivos → ${K.kb(b.size)}`, files: [{ name: safeName(v.name) + '.zip', blob: b }] }; } }));

T.push(V({ id: 'zipopen', icon: 'unarchive', name: 'Abrir un ZIP', desc: 'Mira qué contiene un .zip y descarga sus archivos.', fields: [f.files('z', 'Archivo .zip', '.zip,.docx,.xlsx,.pptx,.epub,.apk')], label: 'Abrir', btnIcon: 'unarchive',
  async run(v) {
    K.need(v.z, 'un archivo .zip'); const JSZip = await K.lib('jszip'), z = await JSZip.loadAsync(await K.buf(v.z[0])), ents = Object.values(z.files).filter(e => !e.dir), files = [], list = [];
    for (const e of ents.slice(0, 150)) { const b = await e.async('blob'); list.push(`${e.name}  (${K.kb(b.size)})`); files.push({ name: e.name.split('/').pop() || e.name, blob: b }); }
    return { text: `${ents.length} archivos${ents.length > 150 ? ' (se muestran 150)' : ''}:\n` + list.join('\n'), files, zipName: K.base(v.z[0]) + '-extraido' };
  } }));

T.push(V({ id: 'hashes', icon: 'fingerprint', name: 'Hash de archivos y texto', desc: 'SHA-1, SHA-256, SHA-384 o SHA-512 para verificar descargas.', fields: [f.files('files', 'Archivos (opcional)', '', true), f.area('txt', 'o escribe un texto', '', '', 3), f.sel('alg', 'Algoritmo', [['SHA-256', 'SHA-256'], ['SHA-1', 'SHA-1'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']])], label: 'Calcular', btnIcon: 'fingerprint',
  async run(v) {
    const hx = async buf => [...new Uint8Array(await crypto.subtle.digest(v.alg, buf))].map(b => b.toString(16).padStart(2, '0')).join(''), out = [];
    for (const file of v.files || []) out.push(`${file.name}\n${await hx(await K.buf(file))}`); if (v.txt) out.push(`«texto»\n${await hx(new TextEncoder().encode(v.txt))}`);
    if (!out.length) throw new Error('Elige un archivo o escribe un texto.'); return { text: out.join('\n\n') };
  } }));

T.push(V({ id: 'textdiff', icon: 'compare', name: 'Comparar dos textos', desc: 'Muestra línea por línea qué se añadió o quitó.', fields: [f.area('a', 'Texto original', 'hola\nmundo\nadiós', '', 6), f.area('b', 'Texto nuevo', 'hola\nmundo cruel\nadiós\nfin', '', 6)], label: 'Comparar', btnIcon: 'compare',
  async run(v) {
    const A_ = v.a.split('\n'), B_ = v.b.split('\n'); if (A_.length * B_.length > 4e6) throw new Error('Los textos son muy largos (máx. ~2000 líneas).');
    const n = A_.length, m = B_.length, dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A_[i] === B_[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const node = document.createElement('pre'); node.style.cssText = 'white-space:pre-wrap;margin:0;font:13px/1.5 monospace'; let i = 0, j = 0, add = 0, del = 0;
    const put = (t, c, p) => { const s = document.createElement('div'); s.textContent = p + t; if (c) { s.style.background = c; } node.appendChild(s); };
    while (i < n || j < m) { if (i < n && j < m && A_[i] === B_[j]) { put(A_[i], '', '  '); i++; j++; } else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { put(B_[j], 'rgba(46,160,67,.28)', '+ '); j++; add++; } else { put(A_[i], 'rgba(248,81,73,.28)', '- '); i++; del++; } }
    return { text: add || del ? `${add} líneas añadidas, ${del} quitadas.` : 'Los textos son idénticos.', node };
  } }));

T.push(V({ id: 'extract', icon: 'manage_search', name: 'Extraer correos, enlaces y números', desc: 'Encuentra datos concretos dentro de un texto largo.', fields: [f.area('txt', 'Texto', 'Escríbeme a ana@correo.com o visita https://ejemplo.com #hola @luis 12/05/2026', '', 7), f.sel('what', 'Qué extraer', [['mail', 'Correos electrónicos'], ['url', 'Enlaces (URL)'], ['num', 'Números'], ['tag', '#Hashtags'], ['men', '@Menciones'], ['date', 'Fechas (dd/mm/aaaa)'], ['phone', 'Teléfonos']]), f.sel('uniq', 'Quitar repetidos', [['1', 'Sí'], ['0', 'No']])], label: 'Extraer', btnIcon: 'manage_search',
  async run(v) { const re = { mail: /[\w.+-]+@[\w-]+(\.[\w-]+)+/g, url: /https?:\/\/[^\s<>"')]+/g, num: /-?\d+(?:[.,]\d+)?/g, tag: /#[\p{L}\d_]+/gu, men: /@[\p{L}\d_.]+/gu, date: /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g, phone: /\+?\d[\d\s().-]{6,}\d/g }[v.what]; let m = v.txt.match(re) || []; if (v.uniq === '1') m = [...new Set(m)]; return { text: m.length ? `${m.length} encontrados:\n` + m.join('\n') : 'No encontré nada.' }; } }));

T.push(V({ id: 'linetools', icon: 'sort_by_alpha', name: 'Herramientas de líneas', desc: 'Ordena, invierte, numera, quita duplicados o vacías, añade prefijos.', fields: [f.area('txt', 'Texto (una cosa por línea)', 'pera\nmanzana\nuva\nmanzana', '', 7), f.sel('op', 'Acción', [['az', 'Ordenar A → Z'], ['za', 'Ordenar Z → A'], ['len', 'Ordenar por longitud'], ['rev', 'Invertir el orden'], ['shuf', 'Barajar'], ['uniq', 'Quitar duplicados'], ['empty', 'Quitar líneas vacías'], ['num', 'Numerar'], ['trim', 'Quitar espacios de los extremos'], ['affix', 'Añadir prefijo / sufijo']]), f.text('pre', 'Prefijo', ''), f.text('suf', 'Sufijo', '')], label: 'Aplicar', btnIcon: 'sort_by_alpha',
  async run(v) { let l = v.txt.replace(/\r/g, '').split('\n'); const op = v.op; if (op === 'az') l.sort((a, b) => a.localeCompare(b, 'es')); else if (op === 'za') l.sort((a, b) => b.localeCompare(a, 'es')); else if (op === 'len') l.sort((a, b) => a.length - b.length); else if (op === 'rev') l.reverse(); else if (op === 'shuf') l = K.shuffle(l); else if (op === 'uniq') l = [...new Set(l)]; else if (op === 'empty') l = l.filter(x => x.trim()); else if (op === 'num') l = l.map((x, i) => `${i + 1}. ${x}`); else if (op === 'trim') l = l.map(x => x.trim()); else l = l.map(x => v.pre + x + v.suf); return { text: l.join('\n') }; } }));

T.push(V({ id: 'batchrename', icon: 'drive_file_rename_outline', name: 'Renombrar archivos en lote', desc: 'Cambia el nombre de muchos archivos a la vez y descárgalos en un ZIP.', fields: [f.files('files', 'Archivos', '', true), f.text('base', 'Nombre base', 'foto'), f.num('start', 'Empezar en', 1, 0, 99999), f.num('pad', 'Dígitos (relleno con ceros)', 3, 1, 8), f.sel('keep', 'Conservar extensión', [['1', 'Sí'], ['0', 'No']]), f.sel('case', 'Mayúsculas', [['n', 'Dejar'], ['l', 'minúsculas']])], label: 'Renombrar', btnIcon: 'drive_file_rename_outline',
  async run(v) { K.need(v.files, 'archivos'); const out = [], lines = []; v.files.forEach((file, i) => { const ext = v.keep === '1' && /\.[^.]+$/.test(file.name) ? file.name.match(/\.[^.]+$/)[0] : ''; let n = safeName(v.base) + String((v.start | 0) + i).padStart(v.pad | 0, '0') + ext; if (v.case === 'l') n = n.toLowerCase(); out.push({ name: n, blob: file }); lines.push(`${file.name} → ${n}`); }); const z = await K.zip(out); return { text: lines.join('\n'), files: [{ name: 'renombrados.zip', blob: z }] }; } }));

T.push(V({ id: 'b64file', icon: 'swap_horiz', name: 'Archivo ⇄ Base64', desc: 'Convierte un archivo en texto Base64 o al revés.', fields: [f.sel('mode', 'Dirección', [['enc', 'Archivo → Base64'], ['dec', 'Base64 → archivo']]), f.files('file', 'Archivo (para codificar)', ''), f.area('txt', 'Base64 (para decodificar)', '', '', 5), f.text('name', 'Nombre del archivo resultante', 'resultado.bin')], label: 'Convertir', btnIcon: 'swap_horiz',
  async run(v) {
    if (v.mode === 'enc') { K.need(v.file, 'un archivo'); const u = new Uint8Array(await K.buf(v.file[0])); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); const b = btoa(s); return { text: prev(b, 3000), files: [{ name: v.file[0].name + '.b64.txt', blob: K.blob(b, 'text/plain') }] }; }
    let t = v.txt.trim().replace(/^data:[^,]*,/, '').replace(/\s+/g, ''); if (!t) throw new Error('Pega el texto Base64.'); let bin; try { bin = atob(t.replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { throw new Error('Ese texto no es Base64 válido.'); } const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return { text: `Archivo de ${K.kb(u.length)}.`, files: [{ name: safeName(v.name), blob: K.blob(u, 'application/octet-stream') }] };
  } }));

T.push(V({ id: 'splitfile', icon: 'splitscreen', name: 'Dividir un archivo de texto o CSV', desc: 'Parte un archivo grande en trozos de N líneas.', fields: [f.files('file', 'Archivo de texto o CSV', '.txt,.csv,.tsv,.log,.json,.md'), f.num('n', 'Líneas por parte', 1000, 1, 1e7), f.sel('hdr', 'Repetir la primera línea (encabezado) en cada parte', [['0', 'No'], ['1', 'Sí']])], label: 'Dividir', btnIcon: 'splitscreen',
  async run(v) { K.need(v.file, 'un archivo'); const file = v.file[0], l = (await K.txt(file)).split(/\r?\n/), h = v.hdr === '1' ? l.shift() : null, n = v.n | 0, ext = (file.name.match(/\.[^.]+$/) || ['.txt'])[0], files = []; for (let i = 0; i < l.length; i += n) { const chunk = l.slice(i, i + n); if (h != null) chunk.unshift(h); files.push({ name: `${K.base(file)}-parte${files.length + 1}${ext}`, blob: K.blob(chunk.join('\n'), 'text/plain;charset=utf-8') }); if (files.length > 500) throw new Error('Saldrían más de 500 partes; sube el número de líneas.'); } return { text: `${l.length} líneas → ${files.length} partes.`, files, zipName: K.base(file) + '-partes' }; } }));

T.push(V({ id: 'srtshift', icon: 'subtitles', name: 'Ajustar subtítulos (SRT)', desc: 'Adelanta o atrasa subtítulos, o conviértelos a VTT.', fields: [f.files('file', 'Archivo .srt (opcional)', '.srt,.vtt'), f.area('txt', 'o pega los subtítulos', '1\n00:00:01,000 --> 00:00:03,500\nHola mundo', '', 5), f.num('s', 'Desplazar (segundos, negativo = adelantar)', 2, -3600, 3600, 0.1), f.sel('out', 'Formato', [['srt', 'SRT'], ['vtt', 'VTT']])], label: 'Ajustar', btnIcon: 'subtitles',
  async run(v) {
    const t = await getText(v); if (!t.trim()) throw new Error('Elige un archivo o pega subtítulos.'); const off = Math.round(v.s * 1000), sep = v.out === 'vtt' ? '.' : ',';
    const fix = (h, m, s, ms) => { let t = ((+h * 60 + +m) * 60 + +s) * 1000 + +ms + off; if (t < 0) t = 0; const H = Math.floor(t / 3600000), M = Math.floor(t / 60000) % 60, S = Math.floor(t / 1000) % 60, Ms = t % 1000; return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}:${String(S).padStart(2, '0')}${sep}${String(Ms).padStart(3, '0')}`; };
    let o = t.replace(/\r/g, '').replace(/(\d+):(\d\d):(\d\d)[,.](\d{3})/g, (_, h, m, s, ms) => fix(h, m, s, ms)); if (v.out === 'vtt' && !/^WEBVTT/.test(o)) o = 'WEBVTT\n\n' + o; if (v.out === 'srt') o = o.replace(/^WEBVTT\s*\n+/, '');
    return { text: prev(o, 2500), files: [{ name: 'subtitulos.' + v.out, blob: K.blob(o, 'text/plain;charset=utf-8') }] };
  } }));

K.register(T);
});
