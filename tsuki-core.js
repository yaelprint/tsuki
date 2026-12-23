/* ============================================================
   Tsuki no Tensha · tsuki-core.js
   Núcleo para las herramientas de archivos (PDF, documentos,
   imágenes…). Todo se procesa en tu navegador: nada se sube.
   ============================================================ */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(function (A) {
'use strict';
const K = window.TSUKI_KIT = { A };
const { $, $$ } = A;

/* ---------- Librerías externas (se cargan solo cuando se usan) ---------- */
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
const LIBS = {
  pdflib:  [CDN + 'pdf-lib/1.17.1/pdf-lib.min.js',      () => window.PDFLib],
  pdfjs:   [CDN + 'pdf.js/3.11.174/pdf.min.js',          () => window.pdfjsLib],
  jszip:   [CDN + 'jszip/3.10.1/jszip.min.js',           () => window.JSZip],
  xlsx:    [CDN + 'xlsx/0.18.5/xlsx.full.min.js',        () => window.XLSX],
  mammoth: [CDN + 'mammoth/1.6.0/mammoth.browser.min.js', () => window.mammoth]
};
const pending = {};
K.lib = name => {
  const [url, get] = LIBS[name];
  if (get()) return Promise.resolve(get());
  if (!pending[name]) pending[name] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = url; s.async = true;
    s.onload = () => get() ? res(get()) : (delete pending[name], rej(new Error('No se pudo iniciar la librería ' + name)));
    s.onerror = () => { delete pending[name]; rej(new Error('No se pudo cargar la librería «' + name + '». Revisa tu conexión a internet e inténtalo de nuevo.')); };
    document.head.appendChild(s);
  });
  return pending[name];
};
K.pdfjs = async () => {
  const lib = await K.lib('pdfjs');
  if (!lib.GlobalWorkerOptions.workerSrc) {
    const wurl = CDN + 'pdf.js/3.11.174/pdf.worker.min.js';
    try {
      const t = await (await fetch(wurl)).text();
      lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
    } catch (e) { lib.GlobalWorkerOptions.workerSrc = wurl; }
  }
  return lib;
};

/* ---------- Utilidades ---------- */
K.buf = f => f.arrayBuffer ? f.arrayBuffer() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('No pude leer el archivo')); r.readAsArrayBuffer(f); });
K.txt = f => f.text ? f.text() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('No pude leer el archivo')); r.readAsText(f); });
K.base = f => String((f && f.name) || 'archivo').replace(/\.[^.]+$/, '');
K.blob = (data, type) => new Blob([data], { type });
K.pdfBlob = bytes => K.blob(bytes, 'application/pdf');
K.kb = n => n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB';
K.need = (files, what, n = 1) => { if (!files || files.length < n) throw new Error(n > 1 ? `Selecciona al menos ${n} ${what || 'archivos'}.` : `Selecciona ${what || 'un archivo'}.`); };
K.mm = v => v * 72 / 25.4;
K.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
K.sleep = ms => new Promise(r => setTimeout(r, ms));
K.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
K.DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
K.cap = s => s.charAt(0).toUpperCase() + s.slice(1);
K.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
K.today = () => { const d = new Date(); return `${d.getDate()} de ${K.MESES[d.getMonth()]} de ${d.getFullYear()}`; };

/* Rangos de páginas: "1-3,5,8-" → [0,1,2,4,7…]  (vacío o "todas" = todas) */
K.ranges = (spec, n) => {
  spec = String(spec || '').trim().toLowerCase();
  if (!spec || spec === 'todas' || spec === 'todo' || spec === 'all') return Array.from({ length: n }, (_, i) => i);
  const out = [];
  const chk = p => { if (p < 1 || p > n) throw new Error(`La página ${p} no existe: el documento tiene ${n}.`); return p - 1; };
  for (const part of spec.split(/[,;\s]+/).filter(Boolean)) {
    let m;
    if ((m = part.match(/^(\d+)-(\d*)$/))) {
      const a = +m[1], b = m[2] ? +m[2] : n;
      chk(a); chk(b);
      if (a <= b) for (let p = a; p <= b; p++) out.push(p - 1); else for (let p = a; p >= b; p--) out.push(p - 1);
    } else if (/^\d+$/.test(part)) out.push(chk(+part));
    else throw new Error(`Rango no válido: «${part}». Usa algo como 1-3,5,8-`);
  }
  return out;
};

K.download = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};

K.zip = async files => {
  const JSZip = await K.lib('jszip');
  const z = new JSZip();
  const used = new Set();
  for (const f of files) {
    let n = f.name, i = 1;
    while (used.has(n)) n = f.name.replace(/(\.[^.]+)?$/, `-${i++}$1`);
    used.add(n); z.file(n, f.blob);
  }
  return z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
};

/* ---------- Canvas / imágenes ---------- */
K.canvasBlob = (cv, type = 'image/png', q = 0.92) => new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('El navegador no pudo crear la imagen')), type, q));
K.loadImage = async file => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error(`No pude leer la imagen «${file.name || ''}». Prueba con JPG, PNG o WebP.`)); img.src = url; });
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return img;
};
K.newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
K.EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/* ---------- CSV ---------- */
K.csv = {
  detect(t) {
    const l = String(t).split(/\r?\n/)[0] || '';
    const c = { ',': (l.match(/,/g) || []).length, ';': (l.match(/;/g) || []).length, '\t': (l.match(/\t/g) || []).length };
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  },
  parse(t, d) {
    t = String(t).replace(/^﻿/, ''); d = d || K.csv.detect(t);
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === d) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = []; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.length > 1 || (r[0] !== '' && r[0] != null));
  },
  stringify(rows, d = ',') {
    return rows.map(r => r.map(v => { v = v == null ? '' : String(v); return (/["\n\r]/.test(v) || v.includes(d)) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(d)).join('\n');
  }
};

/* ---------- Campos de formulario ---------- */
const optList = o => o.map(x => Array.isArray(x) ? x : [x, x]);
K.f = {
  files: (k, label, accept, multiple) => ({ t: 'files', k, label, accept, multiple: !!multiple }),
  text:  (k, label, value = '', ph = '') => ({ t: 'text', k, label, value, ph }),
  area:  (k, label, value = '', ph = '', rows = 6) => ({ t: 'area', k, label, value, ph, rows }),
  num:   (k, label, value, min, max, step = 1) => ({ t: 'num', k, label, value, min, max, step }),
  sel:   (k, label, options, value) => ({ t: 'sel', k, label, options: optList(options), value }),
  range: (k, label, value, min, max, step = 1) => ({ t: 'range', k, label, value, min, max, step }),
  color: (k, label, value = '#6750A4') => ({ t: 'color', k, label, value }),
  date:  (k, label, value = '') => ({ t: 'date', k, label, value })
};
K.ACCENTS = [['#6750A4', 'Violeta'], ['#1E66F5', 'Azul'], ['#2E7D32', 'Verde'], ['#C62828', 'Rojo'], ['#EF6C00', 'Naranja'], ['#D81B60', 'Rosa'], ['#222222', 'Negro']];
K.f.accent = (k = 'color') => K.f.sel(k, 'Color de acento', K.ACCENTS);

/* ---------- Fábrica de herramientas de archivos ---------- */
K.tool = c => ({
  file: true, g: c.g, id: c.id, icon: c.icon, name: c.name, desc: c.desc,
  render(el) {
    const fh = c.fields.map(f => {
      const wide = f.t === 'area' || f.t === 'files' ? ' style="flex-basis:100%"' : '';
      let inp;
      switch (f.t) {
        case 'files': inp = `<input type="file" data-k="${f.k}" ${f.accept ? `accept="${f.accept}"` : ''} ${f.multiple ? 'multiple' : ''}>`; break;
        case 'area': inp = `<textarea data-k="${f.k}" rows="${f.rows}" placeholder="${K.esc(f.ph)}">${K.esc(f.value)}</textarea>`; break;
        case 'sel': inp = `<select data-k="${f.k}">${f.options.map(([v, l]) => `<option value="${K.esc(v)}"${String(v) === String(f.value) ? ' selected' : ''}>${K.esc(l)}</option>`).join('')}</select>`; break;
        case 'num': inp = `<input type="number" data-k="${f.k}" value="${f.value ?? ''}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} step="${f.step}">`; break;
        case 'range': inp = `<input type="range" data-k="${f.k}" value="${f.value}" min="${f.min}" max="${f.max}" step="${f.step}">`; break;
        case 'color': inp = `<input type="color" data-k="${f.k}" value="${f.value}">`; break;
        case 'date': inp = `<input type="date" data-k="${f.k}" value="${f.value}">`; break;
        default: inp = `<input data-k="${f.k}" value="${K.esc(f.value)}" placeholder="${K.esc(f.ph)}">`;
      }
      return `<div class="field"${wide}><label>${f.label}${f.t === 'range' ? ` <b data-v="${f.k}">${f.value}</b>` : ''}</label>${inp}</div>`;
    }).join('');
    el.innerHTML = `
      <div class="card">
        ${c.note ? `<p class="fl-note">${c.note}</p>` : ''}
        <div class="row">${fh}</div>
        <div class="out" id="o">${c.hint || 'Elige tus opciones y pulsa el botón.'}</div>
        <div class="api-preview fl-preview" id="pv" style="display:none"></div>
        <div class="btn-row">
          <button class="btn filled" id="go"><span class="material-symbols-outlined">${c.btnIcon || 'play_arrow'}</span>${c.label || 'Procesar'}</button>
          <button class="btn tonal" id="cp" style="display:none"><span class="material-symbols-outlined">content_copy</span>Copiar texto</button>
        </div>
        <div class="btn-row" id="dls"></div>
      </div>`;
    const o = $('#o', el), pv = $('#pv', el), dls = $('#dls', el), go = $('#go', el), cp = $('#cp', el);
    $$('input[type=range]', el).forEach(r => r.oninput = () => { const b = $(`[data-v="${r.dataset.k}"]`, el); if (b) b.textContent = r.value; });
    const val = () => {
      const v = {};
      c.fields.forEach(f => {
        const e = $(`[data-k="${f.k}"]`, el);
        v[f.k] = f.t === 'files' ? Array.from(e.files || []) : (f.t === 'num' || f.t === 'range') ? (e.value === '' ? NaN : +e.value) : e.value;
      });
      return v;
    };
    let urls = [], lastText = '';
    const show = async r => {
      urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
      r = r || {};
      lastText = r.text || '';
      o.textContent = r.text || (r.files ? `Listo: ${r.files.length} archivo${r.files.length === 1 ? '' : 's'} generado${r.files.length === 1 ? '' : 's'}.` : 'Listo.');
      cp.style.display = r.text ? '' : 'none';
      pv.innerHTML = ''; dls.innerHTML = ''; pv.style.display = 'none';
      if (r.node) { pv.style.display = ''; pv.appendChild(r.node); }
      const files = r.files || [];
      files.forEach((f, i) => {
        const url = URL.createObjectURL(f.blob); urls.push(url);
        const type = f.blob.type || '';
        if (i < 12 && (c.preview !== false)) {
          let node = null;
          if (type.startsWith('image/')) { node = document.createElement('img'); node.src = url; node.alt = f.name; node.className = 'fl-thumb'; }
          else if (type === 'application/pdf' && files.length === 1) { node = document.createElement('iframe'); node.src = url; node.title = f.name; node.className = 'fl-pdf'; }
          else if (type.startsWith('audio/')) { node = document.createElement('audio'); node.controls = true; node.src = url; }
          else if (type.startsWith('video/')) { node = document.createElement('video'); node.controls = true; node.src = url; node.style.maxWidth = '100%'; }
          if (node) { pv.style.display = ''; pv.appendChild(node); }
        }
        const a = document.createElement('a');
        a.className = 'btn tonal'; a.href = url; a.download = f.name;
        a.innerHTML = `<span class="material-symbols-outlined">download</span>${K.esc(f.name.length > 34 ? f.name.slice(0, 31) + '…' : f.name)}`;
        if (i < 30) dls.appendChild(a);
      });
      if (files.length > 3) {
        const b = document.createElement('button');
        b.className = 'btn filled';
        b.innerHTML = '<span class="material-symbols-outlined">folder_zip</span>Descargar todo (ZIP)';
        b.onclick = async () => { try { K.download(await K.zip(files), (r.zipName || 'tsuki-archivos') + '.zip'); } catch (e) { A.toast(e.message); } };
        dls.prepend(b);
      }
    };
    go.onclick = async () => {
      go.disabled = true; o.textContent = 'Procesando… (todo ocurre en tu navegador)';
      try { const r = await c.run(val(), el); await show(r); A.bump(c.id, c.name); }
      catch (e) { console.error(e); o.textContent = '⚠ ' + (e && e.message ? e.message : 'Algo salió mal'); }
      finally { go.disabled = false; }
    };
    cp.onclick = () => A.copy(lastText);
    if (c.auto) go.click();
  }
});

/* Registro de herramientas + grupos en el menú */
K.GROUPS = { f: 'PDF', d: 'Crear documentos', q: 'Imágenes y fotos', v: 'Archivos y datos', o: 'Productividad', y: 'Imprimibles y juegos' };
K.register = list => { Object.assign(A.GN, K.GROUPS); A.extras.push(...list); };
});
