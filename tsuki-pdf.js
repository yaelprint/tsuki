/* ============================================================
   Tsuki no Tensha · tsuki-pdf.js
   Herramientas PDF (pdf-lib + pdf.js, todo en el navegador)
   ============================================================ */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(function (A) {
'use strict';
const K = window.TSUKI_KIT, f = K.f;
const PDF = 'application/pdf';

/* ---------- Motor ---------- */
const openPdf = async file => {
  const { PDFDocument } = await K.lib('pdflib');
  try { return await PDFDocument.load(await K.buf(file), { ignoreEncryption: true, updateMetadata: false }); }
  catch (e) { throw new Error(`No pude abrir «${file.name}». ¿Es un PDF válido y sin contraseña?`); }
};
const savePdf = async (doc, name) => ({ name, blob: K.pdfBlob(await doc.save()) });
const hex2 = (PL, h) => { const n = parseInt(String(h).replace('#', ''), 16); return PL.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const pageSizes = { A3: [841.89, 1190.55], A4: [595.28, 841.89], A5: [419.53, 595.28], Carta: [612, 792], Legal: [612, 1008] };
K.pageSizes = pageSizes;

K.pdf = {
  openPdf, savePdf,
  async merge(files) {
    const { PDFDocument } = await K.lib('pdflib');
    const out = await PDFDocument.create(); let total = 0;
    for (const file of files) {
      const src = await openPdf(file);
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
      total += src.getPageCount();
    }
    return { doc: out, total };
  },
  async pick(file, idx) {
    const { PDFDocument } = await K.lib('pdflib');
    const src = await openPdf(file), out = await PDFDocument.create();
    (await out.copyPages(src, idx)).forEach(p => out.addPage(p));
    return out;
  },
  async texts(file, idx) {
    const lib = await K.pdfjs();
    const doc = await lib.getDocument({ data: new Uint8Array(await K.buf(file)) }).promise;
    const list = idx || Array.from({ length: doc.numPages }, (_, i) => i);
    const out = [];
    for (const i of list) {
      const tc = await (await doc.getPage(i + 1)).getTextContent();
      let line = '', lastY = null; const lines = [];
      for (const it of tc.items) {
        if (!('str' in it)) continue;
        const y = it.transform ? it.transform[5] : 0;
        if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(line); line = ''; }
        line += it.str; if (it.hasEOL) { lines.push(line); line = ''; }
        lastY = y;
      }
      lines.push(line);
      out.push(lines.join('\n').replace(/\n{3,}/g, '\n\n').trim());
    }
    return { texts: out, pages: doc.numPages };
  },
  async toImages(file, idx, scale, mime, q) {
    const lib = await K.pdfjs();
    const doc = await lib.getDocument({ data: new Uint8Array(await K.buf(file)) }).promise;
    const list = idx || Array.from({ length: doc.numPages }, (_, i) => i);
    const out = [];
    for (const i of list) {
      const page = await doc.getPage(i + 1), vp = page.getViewport({ scale });
      const cv = K.newCanvas(vp.width, vp.height), ctx = cv.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      out.push({ page: i + 1, blob: await K.canvasBlob(cv, mime, q) });
    }
    return out;
  },
  async embedImage(doc, file, quality) {
    const buf = new Uint8Array(await K.buf(file));
    const isJpg = /jpe?g/i.test(file.type) || (buf[0] === 0xFF && buf[1] === 0xD8);
    const isPng = /png/i.test(file.type) || (buf[0] === 0x89 && buf[1] === 0x50);
    if (quality === 'original' && (isJpg || isPng)) return isJpg ? doc.embedJpg(buf) : doc.embedPng(buf);
    // Se vuelve a dibujar en un canvas: respeta la rotación EXIF y acepta WebP/GIF/BMP
    const img = await K.loadImage(file);
    let w = img.naturalWidth, h = img.naturalHeight; const max = 2400;
    if (Math.max(w, h) > max) { const s = max / Math.max(w, h); w *= s; h *= s; }
    const cv = K.newCanvas(w, h), ctx = cv.getContext('2d');
    if (!isPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); }
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await K.canvasBlob(cv, isPng ? 'image/png' : 'image/jpeg', 0.9);
    const bytes = new Uint8Array(await K.buf(blob));
    return isPng ? doc.embedPng(bytes) : doc.embedJpg(bytes);
  }
};

const one = (v, what = 'un PDF') => { K.need(v.pdf, what); return v.pdf[0]; };
const PDFF = f.files('pdf', 'Archivo PDF', 'application/pdf');
const PAGES = (label = 'Páginas (ej. 1-3,5,8-)', val = '') => f.text('pages', label, val, '1-3,5,8-');
const POS9 = [['bl', 'Abajo izquierda'], ['bc', 'Abajo centro'], ['br', 'Abajo derecha'], ['ml', 'Centro izquierda'], ['mc', 'Centro'], ['mr', 'Centro derecha'], ['tl', 'Arriba izquierda'], ['tc', 'Arriba centro'], ['tr', 'Arriba derecha']];
const place = (pos, W, H, w, h, m) => {
  const x = pos[1] === 'l' ? m : pos[1] === 'c' ? (W - w) / 2 : W - w - m;
  const y = pos[0] === 'b' ? m : pos[0] === 'm' ? (H - h) / 2 : H - h - m;
  return [x, y];
};

const T = [];

T.push(K.tool({ g: 'f', id: 'pdfunir', icon: 'merge', name: 'Unir PDFs', desc: 'Junta varios PDF en uno solo.',
  note: 'Se unen en el orden de la selección. Si necesitas otro orden, elige los archivos de uno en uno o renómbralos 1, 2, 3…',
  fields: [f.files('pdfs', 'PDFs (elige varios)', 'application/pdf', true)], label: 'Unir PDFs', btnIcon: 'merge',
  async run(v) {
    K.need(v.pdfs, 'PDFs', 2);
    const { doc, total } = await K.pdf.merge(v.pdfs);
    return { text: `Unidos ${v.pdfs.length} PDFs · ${total} páginas en total.`, files: [await savePdf(doc, 'unido.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfextraer', icon: 'content_cut', name: 'Extraer páginas', desc: 'Saca las páginas que quieras de un PDF y crea uno nuevo.',
  fields: [PDFF, PAGES('Páginas a extraer (ej. 1-3,5,8-)')], label: 'Extraer', btnIcon: 'content_cut',
  async run(v) {
    const file = one(v); if (!v.pages.trim()) throw new Error('Escribe qué páginas quieres, por ejemplo 1-3,5');
    const src = await openPdf(file); const idx = K.ranges(v.pages, src.getPageCount());
    const out = await K.pdf.pick(file, idx);
    return { text: `Extraídas ${idx.length} páginas de ${src.getPageCount()}.`, files: [await savePdf(out, K.base(file) + '-extraido.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfseparar', icon: 'splitscreen', name: 'Separar cada página', desc: 'Convierte cada página de un PDF en su propio archivo (ZIP).',
  fields: [PDFF], label: 'Separar', btnIcon: 'splitscreen',
  async run(v) {
    const file = one(v); const { PDFDocument } = await K.lib('pdflib'); const src = await openPdf(file); const n = src.getPageCount();
    const files = [];
    for (let i = 0; i < n; i++) {
      const out = await PDFDocument.create(); const [p] = await out.copyPages(src, [i]); out.addPage(p);
      files.push(await savePdf(out, `${K.base(file)}-pagina-${String(i + 1).padStart(3, '0')}.pdf`));
    }
    return { text: `Separadas ${n} páginas.`, files, zipName: K.base(file) + '-paginas', preview: false };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfpartes', icon: 'view_agenda', name: 'Dividir en partes', desc: 'Corta un PDF largo en partes de N páginas cada una.',
  fields: [PDFF, f.num('n', 'Páginas por parte', 10, 1, 500)], label: 'Dividir', btnIcon: 'view_agenda',
  async run(v) {
    const file = one(v); const src = await openPdf(file); const total = src.getPageCount(); const n = Math.max(1, v.n | 0 || 10);
    const files = [];
    for (let s = 0, k = 1; s < total; s += n, k++) {
      const idx = Array.from({ length: Math.min(n, total - s) }, (_, i) => s + i);
      files.push(await savePdf(await K.pdf.pick(file, idx), `${K.base(file)}-parte-${k}.pdf`));
    }
    return { text: `${total} páginas → ${files.length} partes de hasta ${n} páginas.`, files, zipName: K.base(file) + '-partes' };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfeliminar', icon: 'delete_sweep', name: 'Eliminar páginas', desc: 'Quita las páginas que no necesitas.',
  fields: [PDFF, PAGES('Páginas a eliminar (ej. 2,4-6)')], label: 'Eliminar', btnIcon: 'delete_sweep',
  async run(v) {
    const file = one(v); if (!v.pages.trim()) throw new Error('Indica qué páginas eliminar, por ejemplo 2,4-6');
    const n = (await openPdf(file)).getPageCount(); const del = new Set(K.ranges(v.pages, n));
    const keep = Array.from({ length: n }, (_, i) => i).filter(i => !del.has(i));
    if (!keep.length) throw new Error('No puedes eliminar todas las páginas.');
    return { text: `Eliminadas ${del.size} páginas. Quedan ${keep.length}.`, files: [await savePdf(await K.pdf.pick(file, keep), K.base(file) + '-editado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfreordenar', icon: 'swap_vert', name: 'Reordenar o invertir páginas', desc: 'Cambia el orden de las páginas o invierte todo el documento.',
  fields: [PDFF, f.sel('mode', 'Modo', [['custom', 'Orden personalizado'], ['rev', 'Invertir todo el documento']]), f.text('pages', 'Nuevo orden (ej. 3,1,2,4-6)', '', '3,1,2,4-6')], label: 'Reordenar', btnIcon: 'swap_vert',
  async run(v) {
    const file = one(v); const n = (await openPdf(file)).getPageCount(); let idx;
    if (v.mode === 'rev') idx = Array.from({ length: n }, (_, i) => n - 1 - i);
    else { if (!v.pages.trim()) throw new Error('Escribe el nuevo orden, por ejemplo 3,1,2'); idx = K.ranges(v.pages, n); }
    return { text: `Nuevo documento con ${idx.length} páginas.`, files: [await savePdf(await K.pdf.pick(file, idx), K.base(file) + '-reordenado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfrotar', icon: 'rotate_right', name: 'Rotar páginas', desc: 'Gira todas o algunas páginas 90°, 180° o 270°.',
  fields: [PDFF, f.sel('a', 'Giro', [['90', '90° a la derecha'], ['180', '180°'], ['270', '90° a la izquierda']]), PAGES('Páginas (vacío = todas)')], label: 'Rotar', btnIcon: 'rotate_right',
  async run(v) {
    const file = one(v); const { degrees } = await K.lib('pdflib'); const doc = await openPdf(file);
    const idx = K.ranges(v.pages, doc.getPageCount()); const a = +v.a || 90;
    idx.forEach(i => { const p = doc.getPage(i); p.setRotation(degrees((p.getRotation().angle + a) % 360)); });
    return { text: `Giradas ${idx.length} páginas ${a}°.`, files: [await savePdf(doc, K.base(file) + '-rotado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'imgpdf', icon: 'picture_as_pdf', name: 'Imágenes a PDF', desc: 'Convierte fotos (JPG, PNG, WebP…) en un solo PDF.',
  fields: [f.files('imgs', 'Imágenes (elige varias)', 'image/*', true), f.sel('size', 'Tamaño de página', [['fit', 'Igual que la imagen'], ['A4', 'A4'], ['Carta', 'Carta']]), f.sel('q', 'Calidad', [['high', 'Optimizada (recomienda fotos de celular)'], ['original', 'Original sin recomprimir']]), f.num('m', 'Margen (mm)', 8, 0, 40)], label: 'Crear PDF', btnIcon: 'picture_as_pdf',
  async run(v) {
    K.need(v.imgs, 'imágenes'); const { PDFDocument } = await K.lib('pdflib'); const doc = await PDFDocument.create();
    const m = K.mm(isNaN(v.m) ? 8 : v.m);
    for (const file of v.imgs) {
      const im = await K.pdf.embedImage(doc, file, v.q);
      let W, H;
      if (v.size === 'fit') { W = im.width * 0.75; H = im.height * 0.75; const k = Math.min(1, 1190 / Math.max(W, H)); W *= k; H *= k; }
      else { [W, H] = K.pageSizes[v.size]; if (im.width > im.height) [W, H] = [H, W]; }
      const page = doc.addPage([W, H]);
      const bw = W - (v.size === 'fit' ? 0 : 2 * m), bh = H - (v.size === 'fit' ? 0 : 2 * m);
      const s = Math.min(bw / im.width, bh / im.height), w = im.width * s, h = im.height * s;
      page.drawImage(im, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    }
    return { text: `PDF creado con ${v.imgs.length} imágenes.`, files: [await savePdf(doc, 'imagenes.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfimagenes', icon: 'photo_library', name: 'PDF a imágenes', desc: 'Convierte cada página de un PDF en PNG o JPG.',
  fields: [PDFF, PAGES('Páginas (vacío = todas)'), f.sel('fmt', 'Formato', [['image/png', 'PNG'], ['image/jpeg', 'JPG']]), f.sel('sc', 'Calidad', [['1', 'Normal (72 dpi)'], ['1.5', 'Buena (108 dpi)'], ['2', 'Alta (144 dpi)'], ['3', 'Muy alta (216 dpi)']], '2')], label: 'Convertir', btnIcon: 'photo_library',
  async run(v) {
    const file = one(v); const doc = await openPdf(file); const idx = K.ranges(v.pages, doc.getPageCount());
    if (idx.length > 60) throw new Error('Son muchas páginas a la vez: elige un máximo de 60 para no saturar el navegador.');
    const imgs = await K.pdf.toImages(file, idx, +v.sc || 2, v.fmt, 0.92); const ext = K.EXT[v.fmt];
    return { text: `${imgs.length} páginas convertidas a ${ext.toUpperCase()}.`, files: imgs.map(i => ({ name: `${K.base(file)}-pagina-${String(i.page).padStart(3, '0')}.${ext}`, blob: i.blob })), zipName: K.base(file) + '-imagenes' };
  } }));

T.push(K.tool({ g: 'f', id: 'pdftexto', icon: 'text_snippet', name: 'Extraer texto de un PDF', desc: 'Copia todo el texto de un PDF (si no es una foto escaneada).',
  fields: [PDFF, PAGES('Páginas (vacío = todas)')], label: 'Extraer texto', btnIcon: 'text_snippet',
  async run(v) {
    const file = one(v); const meta = await K.pdf.texts(file, null); const idx = K.ranges(v.pages, meta.pages);
    const all = idx.map(i => `--- Página ${i + 1} ---\n${meta.texts[i]}`).join('\n\n');
    const chars = idx.reduce((s, i) => s + meta.texts[i].length, 0);
    if (!chars) return { text: 'No encontré texto. Si el PDF es una foto o escaneo, hace falta OCR (reconocimiento de texto), que esta herramienta no incluye.' };
    return { text: all.length > 6000 ? all.slice(0, 6000) + `\n\n… (vista previa; el .txt descargable tiene los ${chars.toLocaleString('es')} caracteres)` : all, files: [{ name: K.base(file) + '.txt', blob: K.blob(all, 'text/plain;charset=utf-8') }] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfbuscar', icon: 'search', name: 'Buscar texto en un PDF', desc: 'Encuentra en qué páginas aparece una palabra.',
  fields: [PDFF, f.text('q', 'Texto a buscar', '', 'palabra o frase')], label: 'Buscar', btnIcon: 'search',
  async run(v) {
    const file = one(v); const q = v.q.trim(); if (!q) throw new Error('Escribe qué quieres buscar.');
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const nq = norm(q); const { texts } = await K.pdf.texts(file, null); const hits = [];
    texts.forEach((t, i) => { const nt = norm(t); let pos = nt.indexOf(nq), c = 0, first = pos; while (pos >= 0) { c++; pos = nt.indexOf(nq, pos + nq.length); } if (c) hits.push(`Página ${i + 1} · ${c} vez/veces · …${t.slice(Math.max(0, first - 30), first + q.length + 40).replace(/\s+/g, ' ')}…`); });
    return { text: hits.length ? `«${q}» aparece en ${hits.length} páginas:\n\n` + hits.join('\n') : `No encontré «${q}» en el texto del PDF.` };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfmarca', icon: 'branding_watermark', name: 'Marca de agua en PDF', desc: 'Pon un texto diagonal (CONFIDENCIAL, BORRADOR…) en tus páginas.',
  fields: [PDFF, f.text('t', 'Texto', 'CONFIDENCIAL'), f.num('size', 'Tamaño', 64, 10, 200), f.range('op', 'Transparencia', 0.25, 0.05, 1, 0.05), f.num('ang', 'Ángulo (°)', 45, -90, 90), f.color('c', 'Color', '#C62828'), PAGES('Páginas (vacío = todas)')], label: 'Aplicar marca', btnIcon: 'branding_watermark',
  async run(v) {
    const file = one(v); const PL = await K.lib('pdflib'); const doc = await openPdf(file); const font = await doc.embedFont(PL.StandardFonts.HelveticaBold);
    const text = K.safe(font, v.t || 'BORRADOR'), size = v.size || 64, th = (v.ang || 0) * Math.PI / 180;
    const w = font.widthOfTextAtSize(text, size), h = size * 0.7;
    const idx = K.ranges(v.pages, doc.getPageCount());
    idx.forEach(i => {
      const p = doc.getPage(i), { width: W, height: H } = p.getSize();
      p.drawText(text, { x: W / 2 - (w / 2) * Math.cos(th) + (h / 2) * Math.sin(th), y: H / 2 - (w / 2) * Math.sin(th) - (h / 2) * Math.cos(th), size, font, color: hex2(PL, v.c), opacity: v.op, rotate: PL.degrees(v.ang || 0) });
    });
    return { text: `Marca de agua añadida en ${idx.length} páginas.`, files: [await savePdf(doc, K.base(file) + '-marca.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfnumerar', icon: 'pin', name: 'Numerar páginas', desc: 'Añade el número de página a tu PDF.',
  fields: [PDFF, f.sel('fmt', 'Formato', [['{n}', '1, 2, 3…'], ['{n} / {t}', '1 / 10'], ['Página {n} de {t}', 'Página 1 de 10'], ['- {n} -', '- 1 -']]), f.sel('pos', 'Posición', POS9.filter(p => p[0][0] !== 'm'), 'bc'), f.num('start', 'Empezar en', 1, 0, 9999), f.num('size', 'Tamaño de letra', 10, 6, 30)], label: 'Numerar', btnIcon: 'pin',
  async run(v) {
    const file = one(v); const PL = await K.lib('pdflib'); const doc = await openPdf(file); const font = await doc.embedFont(PL.StandardFonts.Helvetica);
    const total = doc.getPageCount(), start = isNaN(v.start) ? 1 : v.start, size = v.size || 10;
    doc.getPages().forEach((p, i) => {
      const { width: W, height: H } = p.getSize(); const s = v.fmt.replace('{n}', start + i).replace('{t}', start + total - 1);
      const w = font.widthOfTextAtSize(s, size); const [x, y] = place(v.pos, W, H, w, size, 28);
      p.drawText(s, { x, y, size, font, color: PL.rgb(0.2, 0.2, 0.2) });
    });
    return { text: `Numeradas ${total} páginas.`, files: [await savePdf(doc, K.base(file) + '-numerado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfsello', icon: 'draw', name: 'Insertar imagen o firma', desc: 'Pega una firma, logo o sello (mejor PNG transparente) en el PDF.',
  fields: [PDFF, f.files('img', 'Imagen (PNG/JPG)', 'image/*'), PAGES('Páginas (vacío = todas)', ''), f.sel('pos', 'Posición', POS9, 'br'), f.num('w', 'Ancho de la imagen (mm)', 40, 5, 300), f.num('m', 'Margen (mm)', 12, 0, 80), f.range('op', 'Opacidad', 1, 0.1, 1, 0.1)], label: 'Insertar', btnIcon: 'draw',
  async run(v) {
    const file = one(v); K.need(v.img, 'una imagen'); const doc = await openPdf(file);
    const im = await K.pdf.embedImage(doc, v.img[0], 'high'); const w = K.mm(v.w || 40), h = w * im.height / im.width;
    const idx = K.ranges(v.pages, doc.getPageCount());
    idx.forEach(i => { const p = doc.getPage(i), { width: W, height: H } = p.getSize(); const [x, y] = place(v.pos, W, H, w, h, K.mm(isNaN(v.m) ? 12 : v.m)); p.drawImage(im, { x, y, width: w, height: h, opacity: v.op }); });
    return { text: `Imagen insertada en ${idx.length} páginas.`, files: [await savePdf(doc, K.base(file) + '-firmado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfblanca', icon: 'note_add', name: 'Insertar páginas en blanco', desc: 'Añade páginas vacías en el punto del PDF que elijas.',
  fields: [PDFF, f.num('after', 'Después de la página (0 = al inicio)', 1, 0, 9999), f.num('n', 'Cuántas páginas', 1, 1, 100)], label: 'Insertar', btnIcon: 'note_add',
  async run(v) {
    const file = one(v); const doc = await openPdf(file); const total = doc.getPageCount();
    const after = Math.min(Math.max(0, v.after | 0), total), n = Math.max(1, v.n | 0 || 1); const ref = doc.getPage(Math.min(Math.max(after - 1, 0), total - 1)).getSize();
    for (let i = 0; i < n; i++) doc.insertPage(after + i, [ref.width, ref.height]);
    return { text: `Insertadas ${n} páginas en blanco después de la página ${after}.`, files: [await savePdf(doc, K.base(file) + '-con-blancas.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfrecortar', icon: 'crop', name: 'Recortar márgenes', desc: 'Quita bordes sobrantes de todas las páginas.',
  fields: [PDFF, f.num('t', 'Arriba (mm)', 10, 0, 200), f.num('r', 'Derecha (mm)', 10, 0, 200), f.num('b', 'Abajo (mm)', 10, 0, 200), f.num('l', 'Izquierda (mm)', 10, 0, 200)], label: 'Recortar', btnIcon: 'crop',
  async run(v) {
    const file = one(v); const doc = await openPdf(file); const [t, r, b, l] = [v.t, v.r, v.b, v.l].map(x => K.mm(isNaN(x) ? 0 : x));
    doc.getPages().forEach(p => { const { x, y, width, height } = p.getMediaBox(); if (width - l - r < 20 || height - t - b < 20) throw new Error('Los márgenes son demasiado grandes para esta página.'); p.setCropBox(x + l, y + b, width - l - r, height - t - b); });
    return { text: 'Márgenes recortados.', files: [await savePdf(doc, K.base(file) + '-recortado.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfnup', icon: 'dashboard', name: 'Varias páginas por hoja', desc: 'Imprime 2, 4, 6 o 9 páginas en cada hoja para ahorrar papel.',
  fields: [PDFF, f.sel('n', 'Páginas por hoja', [['2', '2'], ['4', '4'], ['6', '6'], ['9', '9']], '4'), f.sel('border', 'Marco alrededor', [['1', 'Sí'], ['0', 'No']])], label: 'Combinar', btnIcon: 'dashboard',
  async run(v) {
    const file = one(v); const PL = await K.lib('pdflib'); const src = await openPdf(file); const out = await PL.PDFDocument.create();
    const N = +v.n || 4, [cols, rows, land] = { 2: [2, 1, 1], 4: [2, 2, 0], 6: [3, 2, 1], 9: [3, 3, 0] }[N];
    const [W, H] = land ? [841.89, 595.28] : [595.28, 841.89], m = 24, cw = (W - 2 * m) / cols, ch = (H - 2 * m) / rows;
    const emb = await out.embedPdf(src, src.getPageIndices());
    for (let i = 0; i < emb.length; i += N) {
      const page = out.addPage([W, H]);
      for (let k = 0; k < N && i + k < emb.length; k++) {
        const e = emb[i + k], c = k % cols, r = Math.floor(k / cols), s = Math.min((cw - 8) / e.width, (ch - 8) / e.height), w = e.width * s, h = e.height * s;
        const x = m + c * cw + (cw - w) / 2, y = H - m - (r + 1) * ch + (ch - h) / 2;
        page.drawPage(e, { x, y, width: w, height: h });
        if (v.border === '1') page.drawRectangle({ x, y, width: w, height: h, borderColor: PL.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
      }
    }
    return { text: `${emb.length} páginas → ${out.getPageCount()} hojas.`, files: [await savePdf(out, K.base(file) + `-${N}-por-hoja.pdf`)] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfajustar', icon: 'aspect_ratio', name: 'Cambiar tamaño de página', desc: 'Ajusta un PDF a A4, Carta, A5, A3 o Legal.',
  fields: [PDFF, f.sel('size', 'Tamaño final', Object.keys(K.pageSizes), 'A4'), f.num('m', 'Margen (mm)', 0, 0, 50)], label: 'Ajustar', btnIcon: 'aspect_ratio',
  async run(v) {
    const file = one(v); const PL = await K.lib('pdflib'); const src = await openPdf(file); const out = await PL.PDFDocument.create();
    const emb = await out.embedPdf(src, src.getPageIndices()); const m = K.mm(isNaN(v.m) ? 0 : v.m);
    emb.forEach(e => {
      let [W, H] = K.pageSizes[v.size]; if (e.width > e.height) [W, H] = [H, W];
      const s = Math.min((W - 2 * m) / e.width, (H - 2 * m) / e.height), w = e.width * s, h = e.height * s;
      out.addPage([W, H]).drawPage(e, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    });
    return { text: `Todas las páginas ajustadas a ${v.size}.`, files: [await savePdf(out, K.base(file) + '-' + v.size.toLowerCase() + '.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfoptimizar', icon: 'compress', name: 'Optimizar PDF', desc: 'Reorganiza el PDF para que pese menos y puede borrar metadatos.',
  note: 'Reordena la estructura interna y no recomprime fotos: sirve sobre todo en PDFs con mucha estructura. Para fotos pesadas usa «PDF a imágenes» + «Imágenes a PDF» con calidad optimizada.',
  fields: [PDFF, f.sel('clean', 'Borrar metadatos (autor, título…)', [['0', 'No'], ['1', 'Sí']])], label: 'Optimizar', btnIcon: 'compress',
  async run(v) {
    const file = one(v); const doc = await openPdf(file);
    if (v.clean === '1') { doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setCreator(''); doc.setProducer(''); }
    const bytes = await doc.save({ useObjectStreams: true });
    const before = file.size, after = bytes.length, diff = (1 - after / before) * 100;
    return { text: `Antes: ${K.kb(before)} → Después: ${K.kb(after)} (${diff >= 0 ? '-' : '+'}${Math.abs(diff).toFixed(1)}%)${diff < 1 ? '\nEste PDF ya estaba bastante optimizado.' : ''}`, files: [{ name: K.base(file) + '-optimizado.pdf', blob: K.pdfBlob(bytes) }] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfmeta', icon: 'badge', name: 'Ver y editar metadatos', desc: 'Título, autor, asunto y palabras clave de un PDF.',
  note: 'Deja los campos vacíos para solo ver los datos actuales.',
  fields: [PDFF, f.text('title', 'Título'), f.text('author', 'Autor'), f.text('subject', 'Asunto'), f.text('kw', 'Palabras clave (separadas por coma)')], label: 'Ver / guardar', btnIcon: 'badge',
  async run(v) {
    const file = one(v); const doc = await openPdf(file); const cur = `Título: ${doc.getTitle() || '—'}\nAutor: ${doc.getAuthor() || '—'}\nAsunto: ${doc.getSubject() || '—'}\nPalabras clave: ${doc.getKeywords() || '—'}\nCreado con: ${doc.getCreator() || '—'} · ${doc.getProducer() || '—'}`;
    if (!(v.title || v.author || v.subject || v.kw)) return { text: cur };
    if (v.title) doc.setTitle(v.title); if (v.author) doc.setAuthor(v.author); if (v.subject) doc.setSubject(v.subject);
    if (v.kw) doc.setKeywords(v.kw.split(',').map(s => s.trim()).filter(Boolean));
    return { text: 'Metadatos guardados.\n\nAntes:\n' + cur, files: [await savePdf(doc, K.base(file) + '-meta.pdf')] };
  } }));

T.push(K.tool({ g: 'f', id: 'pdfinfo', icon: 'info', name: 'Información de un PDF', desc: 'Páginas, tamaño de hoja, peso y datos del documento.',
  fields: [PDFF], label: 'Analizar', btnIcon: 'info',
  async run(v) {
    const file = one(v); const doc = await openPdf(file); const n = doc.getPageCount();
    const kind = (w, h) => { const [a, b] = [w, h].sort((x, y) => x - y); for (const [k, [sw, sh]] of Object.entries(K.pageSizes)) if (Math.abs(a - sw) < 4 && Math.abs(b - sh) < 4) return k; return 'personalizado'; };
    const sizes = {}; doc.getPages().forEach(p => { const { width, height } = p.getSize(); const k = `${kind(width, height)} (${(width * 25.4 / 72).toFixed(0)}×${(height * 25.4 / 72).toFixed(0)} mm)`; sizes[k] = (sizes[k] || 0) + 1; });
    return { text: `Archivo: ${file.name}\nPeso: ${K.kb(file.size)}\nPáginas: ${n}\nTamaños: ${Object.entries(sizes).map(([k, c]) => `${k} ×${c}`).join(', ')}\nTítulo: ${doc.getTitle() || '—'}\nAutor: ${doc.getAuthor() || '—'}\nCreado: ${doc.getCreationDate() ? doc.getCreationDate().toLocaleString('es') : '—'}\nModificado: ${doc.getModificationDate() ? doc.getModificationDate().toLocaleString('es') : '—'}\nCifrado: ${doc.isEncrypted ? 'sí' : 'no'}` };
  } }));

K.register(T);
});
