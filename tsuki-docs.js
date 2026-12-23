/* ============================================================
   Tsuki no Tensha · tsuki-docs.js
   Crear documentos: PDF, Word, Excel, CV, facturas, etc.
   ============================================================ */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(function (A) {
'use strict';
const K = window.TSUKI_KIT, f = K.f;

/* ---------- Texto seguro para fuentes estándar de PDF ---------- */
K.safe = (font, s) => {
  const cache = font.__ok || (font.__ok = new Map());
  let out = '';
  const clean = String(s).replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/\t/g, '    ').replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/[\u200b-\u200f\ufe0e\ufe0f\u2060]/g, '');
  for (const ch of clean) {
    let ok = cache.get(ch);
    if (ok === undefined) { try { font.encodeText(ch); ok = true; } catch (e) { ok = false; } cache.set(ch, ok); }
    out += ok ? ch : (/\p{Extended_Pictographic}/u.test(ch) ? '' : '?');
  }
  return out;
};
const hexC = (PL, h) => { const n = parseInt(String(h || '#000000').replace('#', ''), 16); return PL.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

/* ---------- Markdown sencillo → bloques ---------- */
K.inline = s => {
  s = String(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)').replace(/`([^`]+)`/g, '$1');
  const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\s](?:[^*\n]*[^*\s])?\*)/g, out = []; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith('***')) out.push({ text: t.slice(3, -3), b: 1, i: 1 });
    else if (t.startsWith('**')) out.push({ text: t.slice(2, -2), b: 1 });
    else out.push({ text: t.slice(1, -1), i: 1 });
    last = m.index + t.length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out.length ? out : [{ text: '' }];
};
K.md = text => {
  const lines = String(text).replace(/\r/g, '').split('\n'), blocks = []; let para = [];
  const flush = () => { if (para.length) { blocks.push({ t: 'p', segs: K.inline(para.join(' ')) }); para = []; } };
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i]; let m;
    if (/^```/.test(L)) { flush(); const code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); blocks.push({ t: 'code', lines: code }); continue; }
    if (!L.trim()) { flush(); continue; }
    if (/^\s*(\\pagebreak|<pagebreak>|---pagebreak---)\s*$/i.test(L)) { flush(); blocks.push({ t: 'pb' }); continue; }
    if ((m = L.match(/^(#{1,3})\s+(.*)$/))) { flush(); blocks.push({ t: 'h', l: m[1].length, segs: K.inline(m[2]) }); continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(L)) { flush(); blocks.push({ t: 'hr' }); continue; }
    if ((m = L.match(/^(\s*)[-*+]\s+(.*)$/))) { flush(); blocks.push({ t: 'li', lvl: Math.min(3, Math.floor(m[1].replace(/\t/g, '  ').length / 2)), segs: K.inline(m[2]) }); continue; }
    if ((m = L.match(/^(\s*)(\d+)[.)]\s+(.*)$/))) { flush(); blocks.push({ t: 'li', n: m[2], lvl: Math.min(3, Math.floor(m[1].replace(/\t/g, '  ').length / 2)), segs: K.inline(m[3]) }); continue; }
    if ((m = L.match(/^>\s?(.*)$/))) { flush(); blocks.push({ t: 'q', segs: K.inline(m[1]) }); continue; }
    para.push(L.trim());
  }
  flush(); return blocks;
};
/* Texto plano: cada línea es un párrafo, las líneas vacías dejan espacio */
K.plain = text => String(text).replace(/\r/g, '').split('\n').map(l => l.trim() ? { t: 'p', segs: [{ text: l }], tight: 1 } : { t: 'sp' });

/* ---------- Motor de maquetación a PDF ---------- */
K.layout = async (blocks, o = {}) => {
  const PL = await K.lib('pdflib'), { PDFDocument, StandardFonts, rgb } = PL;
  const fams = { Helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], Times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], Courier: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] };
  const fam = fams[o.font] || fams.Helvetica;
  const pdf = await PDFDocument.create();
  const F = { r: await pdf.embedFont(StandardFonts[fam[0]]), b: await pdf.embedFont(StandardFonts[fam[1]]), i: await pdf.embedFont(StandardFonts[fam[2]]), bi: await pdf.embedFont(StandardFonts[fam[3]]) };
  const MONO = await pdf.embedFont(StandardFonts.Courier);
  if (o.title) pdf.setTitle(o.title); if (o.author) pdf.setAuthor(o.author); pdf.setCreator('Tsuki no Tensha'); pdf.setProducer('Tsuki no Tensha · pdf-lib');
  const [W, H] = o.size || K.pageSizes.A4, M = o.margin == null ? 56 : o.margin, fs = o.fontSize || 11;
  const acc = o.accent ? hexC(PL, o.accent) : rgb(0.1, 0.1, 0.1), black = rgb(0, 0, 0);
  const lh = s => s * (o.lineHeight || 1.35);
  let page, y;
  const newPage = () => { page = pdf.addPage([W, H]); y = H - M; };
  newPage();
  const ensure = h => { if (y - h < M) newPage(); };
  const fontOf = st => (st.b && st.i) ? F.bi : st.b ? F.b : st.i ? F.i : F.r;
  const wrap = (segs, size, maxW, base = {}) => {
    const lines = []; let cur = [], curW = 0, space = false;
    const push = () => { lines.push(cur); cur = []; curW = 0; };
    for (const sg of segs) {
      const font = fontOf({ b: sg.b || base.b, i: sg.i || base.i });
      for (const tok of K.safe(font, sg.text).split(/(\s+)/)) {
        if (!tok) continue;
        if (/^\s+$/.test(tok)) { if (cur.length) space = true; continue; }
        const sw = font.widthOfTextAtSize(' ', size);
        let piece = tok;
        while (piece) {
          const lead = space && cur.length ? sw : 0;
          let w = font.widthOfTextAtSize(piece, size);
          if (curW + lead + w <= maxW) { cur.push({ text: (lead ? ' ' : '') + piece, font }); curW += lead + w; space = false; break; }
          if (cur.length) { push(); space = false; continue; }
          let n = piece.length; while (n > 1 && font.widthOfTextAtSize(piece.slice(0, n), size) > maxW) n--;
          cur.push({ text: piece.slice(0, n), font }); curW = font.widthOfTextAtSize(piece.slice(0, n), size); piece = piece.slice(n); push();
        }
      }
    }
    if (cur.length) push(); return lines.length ? lines : [[]];
  };
  const drawLines = (lines, size, x0, color) => {
    for (const ln of lines) { ensure(lh(size)); let x = x0; for (const r of ln) { page.drawText(r.text, { x, y: y - size, size, font: r.font, color: color || black }); x += r.font.widthOfTextAtSize(r.text, size); } y -= lh(size); }
  };
  const full = W - 2 * M;
  for (const b of blocks) {
    if (b.t === 'h') {
      const size = [fs * 1.9, fs * 1.5, fs * 1.2][b.l - 1];
      if (y < H - M - 1) y -= size * 0.5; ensure(size * 3);
      drawLines(wrap(b.segs, size, full, { b: 1 }), size, M, acc);
      if (b.l === 1) { page.drawLine({ start: { x: M, y: y + 2 }, end: { x: W - M, y: y + 2 }, thickness: 0.8, color: acc }); y -= 4; }
      y -= size * 0.2;
    } else if (b.t === 'p') {
      drawLines(wrap(b.segs, fs, full), fs, M); y -= b.tight ? 0 : fs * 0.6;
    } else if (b.t === 'sp') {
      y -= fs * 0.8;
    } else if (b.t === 'li') {
      const ind = b.lvl * 16, x0 = M + ind + 16;
      ensure(lh(fs)); page.drawText(K.safe(F.r, b.n ? b.n + '.' : '•'), { x: M + ind + (b.n ? 0 : 4), y: y - fs, size: fs, font: F.r, color: acc });
      drawLines(wrap(b.segs, fs, full - ind - 16), fs, x0); y -= fs * 0.25;
    } else if (b.t === 'q') {
      const startPage = pdf.getPageCount(), y0 = y;
      drawLines(wrap(b.segs, fs, full - 20, { i: 1 }), fs, M + 18, rgb(0.3, 0.3, 0.3));
      if (pdf.getPageCount() === startPage) page.drawRectangle({ x: M + 4, y, width: 2.5, height: y0 - y, color: acc });
      y -= fs * 0.5;
    } else if (b.t === 'code') {
      const size = fs - 1.5, cw = MONO.widthOfTextAtSize('M', size), maxC = Math.max(10, Math.floor((full - 12) / cw));
      for (const raw of b.lines.length ? b.lines : ['']) {
        const t = K.safe(MONO, raw); const parts = t.length ? t.match(new RegExp(`.{1,${maxC}}`, 'g')) : [''];
        for (const part of parts) { ensure(lh(size)); page.drawRectangle({ x: M, y: y - lh(size) + 2, width: full, height: lh(size), color: rgb(0.94, 0.94, 0.94) }); page.drawText(part, { x: M + 6, y: y - size, size, font: MONO, color: black }); y -= lh(size); }
      }
      y -= fs * 0.6;
    } else if (b.t === 'hr') {
      ensure(fs * 2); y -= fs * 0.5; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: rgb(0.6, 0.6, 0.6) }); y -= fs * 0.8;
    } else if (b.t === 'pb') newPage();
  }
  if (o.pageNumbers) {
    const n = pdf.getPageCount();
    pdf.getPages().forEach((p, i) => { const s = `${i + 1} / ${n}`; const w = F.r.widthOfTextAtSize(s, 9); p.drawText(s, { x: (W - w) / 2, y: M / 2 - 4, size: 9, font: F.r, color: rgb(0.45, 0.45, 0.45) }); });
  }
  return pdf;
};

/* ---------- DOCX (Word) hecho a mano con JSZip ---------- */
const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
K.docx = async (blocks, o = {}, type = 'blob') => {
  const JSZip = await K.lib('jszip'), z = new JSZip();
  const runs = (segs, extra = '') => segs.map(s => s.text === '' ? '' : `<w:r><w:rPr>${s.b ? '<w:b/>' : ''}${s.i ? '<w:i/>' : ''}${extra}</w:rPr><w:t xml:space="preserve">${X(s.text)}</w:t></w:r>`).join('');
  let body = '';
  for (const b of blocks) {
    if (b.t === 'h') body += `<w:p><w:pPr><w:pStyle w:val="Heading${b.l}"/></w:pPr>${runs(b.segs)}</w:p>`;
    else if (b.t === 'p') body += `<w:p><w:pPr><w:spacing w:after="${b.tight ? 0 : 140}"/></w:pPr>${runs(b.segs)}</w:p>`;
    else if (b.t === 'sp') body += '<w:p/>';
    else if (b.t === 'li') body += `<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="${720 + b.lvl * 360}"/></w:tabs><w:spacing w:after="40"/><w:ind w:left="${720 + b.lvl * 360}" w:hanging="360"/></w:pPr><w:r><w:t xml:space="preserve">${b.n ? X(b.n) + '.' : '•'}</w:t></w:r><w:r><w:tab/></w:r>${runs(b.segs)}</w:p>`;
    else if (b.t === 'q') body += `<w:p><w:pPr><w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="AAAAAA"/></w:pBdr><w:ind w:left="480"/></w:pPr>${runs(b.segs.map(s => ({ ...s, i: 1 })))}</w:p>`;
    else if (b.t === 'code') body += (b.lines.length ? b.lines : ['']).map(l => `<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${X(l)}</w:t></w:r></w:p>`).join('');
    else if (b.t === 'hr') body += '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr></w:pPr></w:p>';
    else if (b.t === 'pb') body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  }
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const [pw, ph] = (o.size === 'Carta') ? [12240, 15840] : [11906, 16838];
  z.file('[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  z.file('_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  z.file('word/_rels/document.xml.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('docProps/core.xml', `${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(o.title || '')}</dc:title><dc:creator>${X(o.author || 'Tsuki no Tensha')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`);
  const accent = (o.accent || '#2F3A56').replace('#', '');
  const fontName = { Times: 'Times New Roman', Courier: 'Courier New' }[o.font] || 'Calibri', sz = Math.round((o.fontSize || 11) * 2);
  const hs = (n, size) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${n === 1 ? 360 : 240}" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:color w:val="${accent}"/><w:sz w:val="${size}"/></w:rPr></w:style>`;
  z.file('word/styles.xml', `${head}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${fontName}" w:hAnsi="${fontName}" w:cs="${fontName}" w:eastAsia="${fontName}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="es-ES"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${hs(1, 38)}${hs(2, 30)}${hs(3, 25)}</w:styles>`);
  z.file('word/document.xml', `${head}<w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="${pw}" w:h="${ph}"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
};
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

K.blocksHtml = (blocks, title) => {
  let h = '', list = null;
  const inl = segs => segs.map(s => { let t = K.esc(s.text); if (s.b) t = `<strong>${t}</strong>`; if (s.i) t = `<em>${t}</em>`; return t; }).join('');
  const close = () => { if (list) { h += `</${list}>`; list = null; } };
  for (const b of blocks) {
    if (b.t !== 'li') close();
    if (b.t === 'h') h += `<h${b.l}>${inl(b.segs)}</h${b.l}>\n`;
    else if (b.t === 'p') h += `<p>${inl(b.segs)}</p>\n`;
    else if (b.t === 'li') { const tag = b.n ? 'ol' : 'ul'; if (list !== tag) { close(); h += `<${tag}>`; list = tag; } h += `<li>${inl(b.segs)}</li>\n`; }
    else if (b.t === 'q') h += `<blockquote>${inl(b.segs)}</blockquote>\n`;
    else if (b.t === 'code') h += `<pre><code>${K.esc(b.lines.join('\n'))}</code></pre>\n`;
    else if (b.t === 'hr') h += '<hr>\n';
  }
  close();
  return `<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${K.esc(title || 'Documento')}</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;color:#222}h1,h2,h3{color:#4F378B}blockquote{border-left:4px solid #bbb;margin:1em 0;padding-left:1em;color:#555}pre{background:#f3f3f3;padding:12px;border-radius:8px;overflow:auto}</style></head><body>\n${h}</body></html>`;
};

/* ---------- Pluma: ayudante para dibujar documentos a medida ---------- */
K.pen = async size => {
  const PL = await K.lib('pdflib'), pdf = await PL.PDFDocument.create(); pdf.setCreator('Tsuki no Tensha');
  const S = PL.StandardFonts;
  const fnt = { r: await pdf.embedFont(S.Helvetica), b: await pdf.embedFont(S.HelveticaBold), i: await pdf.embedFont(S.HelveticaOblique), t: await pdf.embedFont(S.TimesRoman), tb: await pdf.embedFont(S.TimesRomanBold), ti: await pdf.embedFont(S.TimesRomanItalic), m: await pdf.embedFont(S.Courier) };
  const P = {
    PL, pdf, f: fnt, size, W: size[0], H: size[1], page: pdf.addPage(size), c: h => hexC(PL, h), rgb: PL.rgb, black: PL.rgb(0, 0, 0), white: PL.rgb(1, 1, 1), gray: PL.rgb(0.45, 0.45, 0.45), light: PL.rgb(0.85, 0.85, 0.85),
    add(sz) { P.size = sz || P.size; P.W = P.size[0]; P.H = P.size[1]; P.page = pdf.addPage(P.size); return P.page; },
    width(s, size, font) { font = font || fnt.r; return font.widthOfTextAtSize(K.safe(font, s), size); },
    text(s, x, y, o = {}) {
      const font = o.font || fnt.r, size = o.size || 11; s = K.safe(font, s); const w = font.widthOfTextAtSize(s, size);
      const xx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
      P.page.drawText(s, { x: xx, y, size, font, color: o.color || P.black, opacity: o.opacity, rotate: o.rotate }); return w;
    },
    wrap(s, maxW, size, font) {
      font = font || fnt.r; const lines = [];
      for (const para of String(s).split('\n')) {
        let cur = '';
        for (const w of K.safe(font, para).split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (font.widthOfTextAtSize(t, size) <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
        lines.push(cur);
      }
      return lines;
    },
    para(s, x, y, maxW, o = {}) { const size = o.size || 11, font = o.font || fnt.r, lh = o.lh || size * 1.35; for (const ln of P.wrap(s, maxW, size, font)) { P.text(ln, x, y - size, { size, font, color: o.color }); y -= lh; } return y; },
    rect(x, y, w, h, o = {}) { P.page.drawRectangle({ x, y, width: w, height: h, color: o.color, borderColor: o.border, borderWidth: o.border ? (o.bw || 1) : 0, opacity: o.opacity }); },
    line(x1, y1, x2, y2, o = {}) { P.page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: o.w || 0.5, color: o.color || P.light, dashArray: o.dash }); },
    async bytes() { return pdf.save(); }
  };
  return P;
};
const penOut = async (P, name, text) => ({ text, files: [{ name, blob: K.pdfBlob(await P.bytes()) }] });
const money = (sym, n) => sym + n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const FONTS = [['Helvetica', 'Sans (Helvetica)'], ['Times', 'Serif (Times)'], ['Courier', 'Máquina de escribir']];
const SIZES = [['A4', 'A4'], ['Carta', 'Carta']];

const T = [];

/* ============ Escribir documento ============ */
T.push(K.tool({ g: 'd', id: 'docescribir', icon: 'edit_document', name: 'Escribir documento (PDF o Word)', desc: 'Escribe o pega texto con Markdown y descárgalo como PDF, Word, HTML o TXT.',
  note: 'Markdown: # Título, ## Subtítulo, **negrita**, *cursiva*, - listas, 1. numeradas, > cita, --- línea. Escribe «\\pagebreak» en una línea para saltar de página.',
  fields: [f.text('title', 'Título del archivo', 'Mi documento'), f.area('txt', 'Contenido', '# Mi documento\n\nEscribe aquí tu texto con **negrita** y *cursiva*.\n\n- Primer punto\n- Segundo punto\n\n> Una cita importante.', '', 12),
    f.sel('fmt', 'Formato', [['pdf', 'PDF'], ['docx', 'Word (.docx)'], ['both', 'PDF y Word'], ['html', 'Página web (.html)'], ['txt', 'Texto (.txt)']]), f.sel('mode', 'Texto', [['md', 'Con Markdown'], ['plain', 'Plano (respeta mis saltos de línea)']]),
    f.sel('font', 'Fuente', FONTS), f.num('fs', 'Tamaño de letra', 11, 7, 24), f.sel('size', 'Página', SIZES), f.accent('color'), f.sel('pn', 'Numerar páginas', [['1', 'Sí'], ['0', 'No']])], label: 'Crear documento', btnIcon: 'edit_document',
  async run(v) {
    if (!v.txt.trim()) throw new Error('Escribe algo de texto primero.');
    const blocks = v.mode === 'plain' ? K.plain(v.txt) : K.md(v.txt), name = (v.title || 'documento').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'documento';
    const opt = { title: v.title, font: v.font, fontSize: v.fs || 11, size: K.pageSizes[v.size], accent: v.color, pageNumbers: v.pn === '1' }, files = [];
    if (v.fmt === 'pdf' || v.fmt === 'both') files.push({ name: name + '.pdf', blob: K.pdfBlob(await (await K.layout(blocks, opt)).save()) });
    if (v.fmt === 'docx' || v.fmt === 'both') files.push({ name: name + '.docx', blob: await K.docx(blocks, { title: v.title, font: v.font, fontSize: v.fs || 11, size: v.size, accent: v.color }) });
    if (v.fmt === 'html') files.push({ name: name + '.html', blob: K.blob(K.blocksHtml(blocks, v.title), 'text/html;charset=utf-8') });
    if (v.fmt === 'txt') files.push({ name: name + '.txt', blob: K.blob(v.txt, 'text/plain;charset=utf-8') });
    return { text: `Documento creado (${files.map(x => x.name).join(', ')}).`, files };
  } }));

T.push(K.tool({ g: 'd', id: 'docarchivo', icon: 'note_add', name: 'Crear archivo de texto o código', desc: 'Crea y descarga un archivo con el nombre y extensión que quieras.',
  fields: [f.text('name', 'Nombre', 'notas'), f.sel('ext', 'Extensión', ['txt', 'md', 'csv', 'json', 'html', 'css', 'js', 'py', 'xml', 'yml', 'srt', 'vtt', 'ini', 'log']), f.area('txt', 'Contenido', '', 'Escribe o pega el contenido…', 10)], label: 'Crear archivo', btnIcon: 'note_add',
  async run(v) {
    const mime = { json: 'application/json', html: 'text/html', css: 'text/css', js: 'text/javascript', xml: 'application/xml', csv: 'text/csv' }[v.ext] || 'text/plain';
    const name = ((v.name || 'archivo').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'archivo') + '.' + v.ext;
    return { text: `Archivo «${name}» listo (${K.kb(new Blob([v.txt]).size)}).`, files: [{ name, blob: K.blob(v.txt, mime + ';charset=utf-8') }] };
  } }));

/* ============ Word y Excel ============ */
T.push(K.tool({ g: 'd', id: 'wordtexto', icon: 'article', name: 'Leer un Word (.docx)', desc: 'Extrae el texto de un documento de Word.',
  fields: [f.files('doc', 'Archivo .docx', '.docx'), f.sel('out', 'Resultado', [['txt', 'Texto plano'], ['html', 'Página HTML con formato']])], label: 'Extraer', btnIcon: 'article',
  async run(v) {
    K.need(v.doc, 'un archivo .docx'); const mm = await K.lib('mammoth'), ab = await K.buf(v.doc[0]);
    if (v.out === 'html') { const r = await mm.convertToHtml({ arrayBuffer: ab }); const html = `<!doctype html><meta charset="utf-8"><title>${K.esc(K.base(v.doc[0]))}</title><body style="font:16px/1.6 system-ui;max-width:760px;margin:40px auto;padding:0 16px">${r.value}</body>`; return { text: `Convertido a HTML (${r.messages.length} avisos de formato).`, files: [{ name: K.base(v.doc[0]) + '.html', blob: K.blob(html, 'text/html;charset=utf-8') }] }; }
    const r = await mm.extractRawText({ arrayBuffer: ab }); const t = r.value.trim();
    if (!t) return { text: 'El documento no tiene texto.' };
    return { text: t.length > 6000 ? t.slice(0, 6000) + '\n\n… (vista previa; el .txt tiene todo)' : t, files: [{ name: K.base(v.doc[0]) + '.txt', blob: K.blob(t, 'text/plain;charset=utf-8') }] };
  } }));

T.push(K.tool({ g: 'd', id: 'wordpdf', icon: 'picture_as_pdf', name: 'Word a PDF (solo texto)', desc: 'Pasa el texto de un .docx a un PDF limpio.',
  note: 'Convierte el texto del documento. No conserva imágenes, tablas ni el diseño original.',
  fields: [f.files('doc', 'Archivo .docx', '.docx'), f.sel('font', 'Fuente', FONTS), f.num('fs', 'Tamaño de letra', 11, 7, 24)], label: 'Convertir', btnIcon: 'picture_as_pdf',
  async run(v) {
    K.need(v.doc, 'un archivo .docx'); const mm = await K.lib('mammoth'); const r = await mm.extractRawText({ arrayBuffer: await K.buf(v.doc[0]) });
    if (!r.value.trim()) throw new Error('El documento no tiene texto.');
    const pdf = await K.layout(K.plain(r.value), { font: v.font, fontSize: v.fs || 11, title: K.base(v.doc[0]), pageNumbers: true });
    return { text: `PDF creado con ${pdf.getPageCount()} páginas.`, files: [{ name: K.base(v.doc[0]) + '.pdf', blob: K.pdfBlob(await pdf.save()) }] };
  } }));

T.push(K.tool({ g: 'd', id: 'tablaexcel', icon: 'table_chart', name: 'Tabla a Excel (.xlsx)', desc: 'Pega datos de una tabla (CSV, o copiados de Excel) y descarga un .xlsx.',
  fields: [f.area('csv', 'Datos (una fila por línea)', 'Nombre;Edad;Ciudad\nAna;28;Madrid\nLuis;34;Lima', '', 8), f.sel('d', 'Separador', [['auto', 'Detectar'], [',', 'Coma ,'], [';', 'Punto y coma ;'], ['\t', 'Tabulador']]), f.text('sheet', 'Nombre de la hoja', 'Datos'), f.sel('hdr', 'Primera fila es encabezado (en negrita)', [['1', 'Sí'], ['0', 'No']])], label: 'Crear Excel', btnIcon: 'table_chart',
  async run(v) {
    if (!v.csv.trim()) throw new Error('Pega algunos datos primero.'); const XL = await K.lib('xlsx');
    const rows = K.csv.parse(v.csv, v.d === 'auto' ? undefined : v.d).map(r => r.map(c => c !== '' && !isNaN(+c) && /^-?\d+(\.\d+)?$/.test(c.trim()) ? +c : c));
    const ws = XL.utils.aoa_to_sheet(rows), wb = XL.utils.book_new();
    ws['!cols'] = rows[0].map((_, i) => ({ wch: Math.min(40, Math.max(8, ...rows.map(r => String(r[i] ?? '').length + 2))) }));
    XL.utils.book_append_sheet(wb, ws, (v.sheet || 'Datos').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Datos');
    const out = XL.write(wb, { bookType: 'xlsx', type: 'array' });
    return { text: `Excel creado: ${rows.length} filas × ${rows[0].length} columnas.`, files: [{ name: 'tabla.xlsx', blob: K.blob(out, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }] };
  } }));

T.push(K.tool({ g: 'd', id: 'excelcsv', icon: 'grid_on', name: 'Excel a CSV o JSON', desc: 'Lee un .xlsx/.xls y exporta cada hoja a CSV o JSON.',
  fields: [f.files('x', 'Archivo Excel (.xlsx, .xls, .ods)', '.xlsx,.xls,.ods,.csv'), f.sel('out', 'Formato', [['csv', 'CSV'], ['json', 'JSON']])], label: 'Convertir', btnIcon: 'grid_on',
  async run(v) {
    K.need(v.x, 'un archivo de Excel'); const XL = await K.lib('xlsx'); const wb = XL.read(await K.buf(v.x[0]), { type: 'array' }); const files = [];
    wb.SheetNames.forEach(n => {
      const ws = wb.Sheets[n];
      const data = v.out === 'json' ? JSON.stringify(XL.utils.sheet_to_json(ws, { defval: '' }), null, 2) : '﻿' + XL.utils.sheet_to_csv(ws);
      files.push({ name: `${K.base(v.x[0])}-${n.replace(/[\\/:*?"<>|]+/g, '-')}.${v.out}`, blob: K.blob(data, v.out === 'json' ? 'application/json' : 'text/csv;charset=utf-8') });
    });
    return { text: `${wb.SheetNames.length} hoja(s): ${wb.SheetNames.join(', ')}`, files, zipName: K.base(v.x[0]) };
  } }));

/* ============ Documentos listos para rellenar ============ */
const ES_CV = 'Ana García Ruiz\nDiseñadora gráfica\nana@correo.com\n+34 600 000 000\nMadrid, España';
T.push(K.tool({ g: 'd', id: 'doccv', icon: 'badge', name: 'Currículum (CV) en PDF', desc: 'Rellena tus datos y descarga un CV limpio y profesional.',
  note: 'En Experiencia y Educación escribe una línea por puesto: <b>Empresa | Puesto | Periodo | Descripción</b>',
  fields: [f.text('name', 'Nombre completo', 'Ana García Ruiz'), f.text('role', 'Profesión', 'Diseñadora gráfica'), f.text('email', 'Correo', 'ana@correo.com'), f.text('phone', 'Teléfono', '+34 600 000 000'), f.text('city', 'Ciudad', 'Madrid, España'),
    f.area('about', 'Perfil', 'Diseñadora con 5 años de experiencia en identidad visual y diseño editorial. Me gusta resolver problemas con soluciones claras.', '', 3),
    f.area('exp', 'Experiencia', 'Estudio Luna | Diseñadora senior | 2021 - Actualidad | Dirección de arte para 20 marcas.\nAgencia Sol | Diseñadora junior | 2018 - 2021 | Piezas para redes y packaging.', '', 5),
    f.area('edu', 'Educación', 'Universidad de Madrid | Grado en Diseño | 2014 - 2018 | Matrícula de honor en el TFG.', '', 3),
    f.text('skills', 'Habilidades (separadas por coma)', 'Photoshop, Illustrator, Figma, Tipografía, Trabajo en equipo'), f.text('langs', 'Idiomas', 'Español (nativo), Inglés (C1)'), f.accent('color')], label: 'Crear CV', btnIcon: 'badge',
  async run(v) {
    const P = await K.pen(K.pageSizes.A4), { W, H } = P, acc = P.c(v.color), M = 42, cw = W - 2 * M;
    P.pdf.setTitle('CV - ' + v.name); P.pdf.setAuthor(v.name);
    P.rect(0, H - 118, W, 118, { color: acc });
    P.text(v.name || 'Tu nombre', M, H - 56, { size: 28, font: P.f.b, color: P.white });
    P.text(v.role || '', M, H - 80, { size: 13, color: P.white });
    P.text([v.email, v.phone, v.city].filter(Boolean).join('   ·   '), M, H - 102, { size: 9.5, color: P.white });
    let y = H - 150;
    const need = h => { if (y - h < 50) { P.add(); y = H - 50; } };
    const sec = t => { need(60); P.text(t.toUpperCase(), M, y, { size: 11.5, font: P.f.b, color: acc }); y -= 5; P.line(M, y, W - M, y, { color: acc, w: 1 }); y -= 18; };
    if (v.about.trim()) { sec('Perfil'); y = P.para(v.about, M, y + 12, cw, { size: 10.5 }) - 8; }
    const entries = (txt, title) => {
      const ls = lines(txt); if (!ls.length) return; sec(title);
      for (const l of ls) {
        const [org, role, per, desc] = l.split('|').map(s => s.trim()); need(60);
        P.text(role || org, M, y, { size: 11.5, font: P.f.b }); if (per) P.text(per, W - M, y, { size: 9.5, color: P.gray, align: 'right' }); y -= 14;
        if (role) { P.text(org, M, y, { size: 10.5, font: P.f.i, color: acc }); y -= 13; }
        if (desc) y = P.para(desc, M, y + 2, cw, { size: 10, color: P.rgb(0.2, 0.2, 0.2) }) - 2;
        y -= 8;
      }
    };
    entries(v.exp, 'Experiencia'); entries(v.edu, 'Educación');
    const sk = v.skills.split(',').map(s => s.trim()).filter(Boolean);
    if (sk.length) {
      sec('Habilidades'); let x = M;
      for (const s of sk) { const w = P.width(s, 9.5) + 16; if (x + w > W - M) { x = M; y -= 24; need(30); } P.rect(x, y - 6, w, 19, { color: P.rgb(0.95, 0.95, 0.97), border: acc, bw: 0.6 }); P.text(s, x + 8, y, { size: 9.5 }); x += w + 6; }
      y -= 30;
    }
    if (v.langs.trim()) { sec('Idiomas'); P.text(v.langs, M, y, { size: 10.5 }); }
    return penOut(P, 'curriculum.pdf', 'Tu CV está listo. Puedes volver a generarlo con otros colores.');
  } }));

T.push(K.tool({ g: 'd', id: 'docinvoice', icon: 'receipt_long', name: 'Factura o presupuesto en PDF', desc: 'Crea una factura con líneas, IVA y total.',
  note: 'Cada línea de conceptos: <b>Descripción | Cantidad | Precio</b>. Documento de ejemplo: no sustituye a una factura legal de tu país.',
  fields: [f.sel('kind', 'Documento', ['FACTURA', 'PRESUPUESTO', 'RECIBO']), f.text('num', 'Número', 'F-2026-001'), f.text('date', 'Fecha', K.today()), f.area('from', 'De (tus datos)', 'Mi Empresa S.L.\nCalle Mayor 1, Madrid\nNIF B12345678', '', 3), f.area('to', 'Para (cliente)', 'Cliente Ejemplo\nAv. Central 25\nNIF 12345678Z', '', 3),
    f.area('items', 'Conceptos', 'Diseño de logotipo | 1 | 350\nHoja de estilos | 1 | 120\nHoras de soporte | 4 | 30', '', 5), f.text('cur', 'Símbolo de moneda', '€'), f.num('tax', 'IVA / impuesto (%)', 21, 0, 100, 0.5), f.text('notes', 'Notas', 'Pago por transferencia en 15 días.'), f.accent('color')], label: 'Crear documento', btnIcon: 'receipt_long',
  async run(v) {
    const P = await K.pen(K.pageSizes.A4), { W, H } = P, acc = P.c(v.color), M = 44, sym = (v.cur || '') + (v.cur && v.cur.length > 1 ? ' ' : '');
    const items = lines(v.items).map(l => { const [d, q, p] = l.split('|').map(s => s.trim()); return { d: d || '', q: parseFloat(q) || 1, p: parseFloat(String(p || '0').replace(',', '.')) || 0 }; });
    if (!items.length) throw new Error('Añade al menos un concepto.');
    P.text(v.kind, W - M, H - 62, { size: 30, font: P.f.b, color: acc, align: 'right' });
    P.text('Nº ' + v.num, W - M, H - 82, { size: 11, align: 'right' }); P.text(v.date, W - M, H - 97, { size: 10, color: P.gray, align: 'right' });
    let yl = P.para(v.from, M, H - 50, 260, { size: 10 }); P.text('DE', M, H - 38, { size: 8, font: P.f.b, color: acc });
    P.text('PARA', M, H - 140, { size: 8, font: P.f.b, color: acc }); P.para(v.to, M, H - 148, 260, { size: 10 });
    let y = H - 240; const colQ = W - M - 170, colP = W - M - 95, colT = W - M;
    const head = () => { P.rect(M, y - 6, W - 2 * M, 22, { color: acc }); P.text('Descripción', M + 8, y, { size: 9.5, font: P.f.b, color: P.white }); P.text('Cant.', colQ, y, { size: 9.5, font: P.f.b, color: P.white, align: 'right' }); P.text('Precio', colP, y, { size: 9.5, font: P.f.b, color: P.white, align: 'right' }); P.text('Importe', colT - 6, y, { size: 9.5, font: P.f.b, color: P.white, align: 'right' }); y -= 24; };
    head(); let sub = 0;
    items.forEach((it, i) => {
      if (y < 160) { P.add(); y = H - 60; head(); }
      const tot = it.q * it.p; sub += tot; if (i % 2 === 0) P.rect(M, y - 6, W - 2 * M, 20, { color: P.rgb(0.96, 0.96, 0.98) });
      P.text(it.d.slice(0, 60), M + 8, y, { size: 10 }); P.text(String(it.q), colQ, y, { size: 10, align: 'right' }); P.text(money(sym, it.p), colP, y, { size: 10, align: 'right' }); P.text(money(sym, tot), colT - 6, y, { size: 10, align: 'right' }); y -= 20;
    });
    y -= 10; const tax = sub * (v.tax || 0) / 100, total = sub + tax; if (y < 140) { P.add(); y = H - 80; }
    P.text('Subtotal', colP, y, { size: 10.5, align: 'right' }); P.text(money(sym, sub), colT - 6, y, { size: 10.5, align: 'right' }); y -= 16;
    P.text(`Impuesto (${v.tax || 0}%)`, colP, y, { size: 10.5, align: 'right' }); P.text(money(sym, tax), colT - 6, y, { size: 10.5, align: 'right' }); y -= 10; P.line(colP - 90, y, colT, y, { color: acc, w: 1 }); y -= 18;
    P.text('TOTAL', colP, y, { size: 13, font: P.f.b, align: 'right', color: acc }); P.text(money(sym, total), colT - 6, y, { size: 13, font: P.f.b, align: 'right', color: acc });
    if (v.notes.trim()) P.para('Notas: ' + v.notes, M, 90, W - 2 * M, { size: 9.5, color: P.gray });
    return penOut(P, (v.kind.toLowerCase() + '-' + v.num).replace(/[^\w.-]+/g, '-') + '.pdf', `${v.kind} creada. Total: ${money(sym, total)}`);
  } }));

T.push(K.tool({ g: 'd', id: 'doccarta', icon: 'mail', name: 'Carta formal (PDF o Word)', desc: 'Redacta una carta con remitente, destinatario, asunto y firma.',
  fields: [f.area('from', 'Remitente', 'Ana García Ruiz\nCalle Mayor 1\n28001 Madrid', '', 3), f.area('to', 'Destinatario', 'Sr. Director de Recursos Humanos\nEmpresa Ejemplo S.A.\nAv. Central 25', '', 3), f.text('place', 'Lugar y fecha', 'Madrid, ' + K.today()), f.text('subj', 'Asunto', 'Solicitud de información'),
    f.area('body', 'Cuerpo de la carta', 'Estimado señor:\n\nMe dirijo a usted para solicitar información sobre las vacantes disponibles en su empresa.\n\nQuedo a su disposición para ampliar cualquier dato que considere necesario.', '', 8), f.text('close', 'Despedida', 'Atentamente,'), f.text('sign', 'Firma', 'Ana García Ruiz'), f.sel('fmt', 'Formato', [['pdf', 'PDF'], ['docx', 'Word'], ['both', 'Ambos']]), f.sel('font', 'Fuente', FONTS, 'Times')], label: 'Crear carta', btnIcon: 'mail',
  async run(v) {
    const blocks = [...lines(v.from).map(l => ({ t: 'p', segs: [{ text: l }], tight: 1 })), { t: 'sp' }, ...lines(v.to).map(l => ({ t: 'p', segs: [{ text: l, b: 1 }], tight: 1 })), { t: 'sp' }, { t: 'p', segs: [{ text: v.place }] }, ...(v.subj ? [{ t: 'p', segs: [{ text: 'Asunto: ' + v.subj, b: 1 }] }] : []), ...K.plain(v.body), { t: 'sp' }, { t: 'p', segs: [{ text: v.close }] }, { t: 'sp' }, { t: 'sp' }, { t: 'p', segs: [{ text: v.sign, b: 1 }] }];
    const files = [];
    if (v.fmt !== 'docx') files.push({ name: 'carta.pdf', blob: K.pdfBlob(await (await K.layout(blocks, { font: v.font, fontSize: 12, margin: 70, title: v.subj })).save()) });
    if (v.fmt !== 'pdf') files.push({ name: 'carta.docx', blob: await K.docx(blocks, { font: v.font, fontSize: 12, title: v.subj }) });
    return { text: 'Carta lista.', files };
  } }));

T.push(K.tool({ g: 'd', id: 'doccertificado', icon: 'workspace_premium', name: 'Certificado o diploma', desc: 'Diploma horizontal con marco, nombre y firmas.',
  fields: [f.text('kind', 'Título', 'CERTIFICADO DE PARTICIPACIÓN'), f.text('who', 'Nombre de la persona', 'Ana García Ruiz'), f.text('why', 'Motivo', 'por su excelente participación en el Torneo de la comunidad Tsuki no Tensha'), f.text('date', 'Fecha', K.today()), f.text('s1', 'Firma 1', 'Dirección'), f.text('s2', 'Firma 2', 'Coordinación'), f.accent('color')], label: 'Crear certificado', btnIcon: 'workspace_premium',
  async run(v) {
    const P = await K.pen([841.89, 595.28]), { W, H } = P, acc = P.c(v.color);
    P.rect(22, 22, W - 44, H - 44, { border: acc, bw: 5 }); P.rect(36, 36, W - 72, H - 72, { border: acc, bw: 1 });
    P.text(v.kind, W / 2, H - 120, { size: 30, font: P.f.tb, align: 'center', color: acc });
    P.text('Se otorga a', W / 2, H - 175, { size: 15, font: P.f.ti, align: 'center', color: P.gray });
    P.text(v.who, W / 2, H - 235, { size: 42, font: P.f.ti, align: 'center' }); P.line(W / 2 - 230, H - 246, W / 2 + 230, H - 246, { color: acc, w: 1 });
    let y = H - 285; for (const ln of P.wrap(v.why, 560, 16, P.f.t)) { P.text(ln, W / 2, y, { size: 16, font: P.f.t, align: 'center' }); y -= 22; }
    P.text(v.date, W / 2, 130, { size: 12, font: P.f.t, align: 'center', color: P.gray });
    [[W / 2 - 190, v.s1], [W / 2 + 190, v.s2]].forEach(([x, s]) => { P.line(x - 90, 92, x + 90, 92, { color: P.black, w: 0.8 }); P.text(s, x, 76, { size: 11, align: 'center', font: P.f.t }); });
    return penOut(P, 'certificado.pdf', 'Certificado creado.');
  } }));

T.push(K.tool({ g: 'd', id: 'doccalendario', icon: 'calendar_month', name: 'Calendario imprimible', desc: 'Un mes o el año completo, listo para imprimir.',
  fields: [f.num('year', 'Año', new Date().getFullYear(), 1900, 2200), f.sel('month', 'Mes', [['0', 'Año completo (12 páginas)'], ...K.MESES.map((m, i) => [String(i + 1), K.cap(m)])], String(new Date().getMonth() + 1)), f.sel('first', 'La semana empieza en', [['1', 'Lunes'], ['0', 'Domingo']]), f.accent('color')], label: 'Crear calendario', btnIcon: 'calendar_month',
  async run(v) {
    const P = await K.pen([841.89, 595.28]), acc = P.c(v.color), year = v.year | 0 || new Date().getFullYear(), months = +v.month ? [(+v.month) - 1] : [...Array(12).keys()], mon = v.first === '1';
    const names = mon ? K.DIAS : ['domingo', ...K.DIAS.slice(0, 6)];
    months.forEach((m, k) => {
      if (k) P.add(); const { W, H } = P, M = 36, top = H - 100, cw = (W - 2 * M) / 7;
      P.rect(0, H - 80, W, 80, { color: acc }); P.text(K.cap(K.MESES[m]), M, H - 52, { size: 34, font: P.f.b, color: P.white }); P.text(String(year), W - M, H - 52, { size: 34, color: P.white, align: 'right' });
      const first = new Date(year, m, 1), off = (first.getDay() - (mon ? 1 : 0) + 7) % 7, dim = new Date(year, m + 1, 0).getDate(), rows = Math.ceil((off + dim) / 7), rh = (top - 40 - 30) / rows;
      names.forEach((d, i) => P.text(K.cap(d), M + i * cw + cw / 2, top - 12, { size: 10, font: P.f.b, color: acc, align: 'center' }));
      for (let d = 1; d <= dim; d++) {
        const idx = off + d - 1, c = idx % 7, r = Math.floor(idx / 7), x = M + c * cw, y = top - 22 - (r + 1) * rh, wk = mon ? c >= 5 : (c === 0 || c === 6);
        P.rect(x, y, cw, rh, { color: wk ? P.rgb(0.95, 0.95, 0.98) : P.white, border: P.light, bw: 0.6 }); P.text(String(d), x + 6, y + rh - 16, { size: 12, font: P.f.b, color: wk ? acc : P.black });
      }
    });
    return penOut(P, `calendario-${year}.pdf`, `Calendario ${year} creado.`);
  } }));

T.push(K.tool({ g: 'd', id: 'docrayado', icon: 'grid_4x4', name: 'Hojas rayadas, cuadriculadas o de puntos', desc: 'Papel para cuaderno listo para imprimir.',
  fields: [f.sel('kind', 'Tipo', [['lines', 'Rayas'], ['grid', 'Cuadrícula'], ['dots', 'Puntos'], ['music', 'Pentagramas'], ['cornell', 'Notas Cornell']]), f.num('gap', 'Separación (mm)', 7, 3, 20, 0.5), f.num('pages', 'Páginas', 1, 1, 30), f.sel('size', 'Papel', SIZES), f.sel('ori', 'Orientación', [['v', 'Vertical'], ['h', 'Horizontal']]), f.sel('color', 'Color', [['#B0B7C3', 'Gris'], ['#9CC3E6', 'Azul claro'], ['#A5D6A7', 'Verde claro'], ['#E6B8B7', 'Rosa']])], label: 'Crear hojas', btnIcon: 'grid_4x4',
  async run(v) {
    let sz = K.pageSizes[v.size]; if (v.ori === 'h') sz = [sz[1], sz[0]]; const P = await K.pen(sz), col = P.c(v.color), g = K.mm(v.gap || 7), m = K.mm(12);
    for (let p = 0; p < Math.max(1, v.pages | 0); p++) {
      if (p) P.add(); const { W, H } = P;
      if (v.kind === 'lines') for (let y = H - m - g; y > m; y -= g) P.line(m, y, W - m, y, { color: col, w: 0.6 });
      else if (v.kind === 'grid') { for (let y = H - m; y >= m - 0.1; y -= g) P.line(m, y, W - m, y, { color: col, w: 0.5 }); for (let x = m; x <= W - m + 0.1; x += g) P.line(x, H - m, x, m, { color: col, w: 0.5 }); }
      else if (v.kind === 'dots') { for (let y = H - m; y >= m; y -= g) for (let x = m; x <= W - m; x += g) P.page.drawCircle({ x, y, size: 0.7, color: col }); }
      else if (v.kind === 'music') { for (let y = H - m - 20; y > m + 40; y -= 62) for (let i = 0; i < 5; i++) P.line(m, y - i * 7, W - m, y - i * 7, { color: P.black, w: 0.5 }); }
      else { const cx = m + (W - 2 * m) * 0.3, cy = m + 120; P.rect(m, m, W - 2 * m, H - 2 * m, { border: col, bw: 1.2 }); P.line(cx, H - m, cx, cy, { color: col, w: 1.2 }); P.line(m, cy, W - m, cy, { color: col, w: 1.2 }); P.text('Ideas clave', m + 8, H - m - 16, { size: 10, font: P.f.b, color: P.gray }); P.text('Apuntes', cx + 8, H - m - 16, { size: 10, font: P.f.b, color: P.gray }); P.text('Resumen', m + 8, cy - 16, { size: 10, font: P.f.b, color: P.gray }); for (let y = H - m - 40; y > cy + 10; y -= g * 1.6) P.line(cx + 6, y, W - m - 6, y, { color: col, w: 0.5 }); }
    }
    return penOut(P, `hoja-${v.kind}.pdf`, 'Hojas creadas. Imprímelas al 100% (sin "ajustar a página").');
  } }));

T.push(K.tool({ g: 'd', id: 'docchecklist', icon: 'checklist', name: 'Lista de tareas imprimible', desc: 'Lista con casillas para marcar a mano.',
  fields: [f.text('title', 'Título', 'Mis tareas'), f.area('items', 'Tareas (una por línea)', 'Revisar correos\nLlamar al cliente\nEntregar informe', '', 6), f.num('blank', 'Casillas en blanco extra', 5, 0, 60), f.accent('color')], label: 'Crear lista', btnIcon: 'checklist',
  async run(v) {
    const P = await K.pen(K.pageSizes.A4), acc = P.c(v.color), M = 56; let { W, H } = P, y = H - 90; P.text(v.title || 'Lista', M, H - 70, { size: 26, font: P.f.b, color: acc }); P.line(M, H - 80, W - M, H - 80, { color: acc, w: 1.5 });
    const all = [...lines(v.items), ...Array((v.blank | 0) || 0).fill('')];
    all.forEach(t => { if (y < 70) { P.add(); y = P.H - 70; } y -= 28; P.rect(M, y - 3, 14, 14, { border: acc, bw: 1.2 }); if (t) P.text(t, M + 26, y, { size: 13 }); else P.line(M + 26, y - 2, W - M, y - 2, { color: P.light }); });
    return penOut(P, 'lista-tareas.pdf', `Lista con ${all.length} casillas.`);
  } }));

T.push(K.tool({ g: 'd', id: 'docportada', icon: 'menu_book', name: 'Portada de trabajo', desc: 'Portada para tareas, informes y proyectos.',
  fields: [f.text('org', 'Institución', 'Universidad de Ejemplo'), f.text('title', 'Título del trabajo', 'Introducción a la Astronomía'), f.text('sub', 'Subtítulo', 'Trabajo final del curso'), f.text('author', 'Autor/a', 'Ana García Ruiz'), f.text('course', 'Materia', 'Ciencias de la Tierra'), f.text('prof', 'Profesor/a', 'Dr. Luis Pérez'), f.text('date', 'Fecha', K.today()), f.accent('color')], label: 'Crear portada', btnIcon: 'menu_book',
  async run(v) {
    const P = await K.pen(K.pageSizes.A4), { W, H } = P, acc = P.c(v.color); P.rect(40, 40, W - 80, H - 80, { border: acc, bw: 2 });
    P.text(v.org.toUpperCase(), W / 2, H - 120, { size: 15, font: P.f.b, color: acc, align: 'center' }); P.line(W / 2 - 60, H - 135, W / 2 + 60, H - 135, { color: acc, w: 2 });
    let y = H / 2 + 80; for (const ln of P.wrap(v.title, W - 160, 32, P.f.tb)) { P.text(ln, W / 2, y, { size: 32, font: P.f.tb, align: 'center' }); y -= 40; }
    if (v.sub) P.text(v.sub, W / 2, y - 6, { size: 16, font: P.f.ti, align: 'center', color: P.gray });
    [['Autor/a', v.author], ['Materia', v.course], ['Profesor/a', v.prof], ['Fecha', v.date]].filter(x => x[1]).forEach(([k, val], i) => { const yy = 230 - i * 24; P.text(k + ':', W / 2 - 20, yy, { size: 12, font: P.f.b, align: 'right', color: acc }); P.text(val, W / 2 - 8, yy, { size: 12 }); });
    return penOut(P, 'portada.pdf', 'Portada creada.');
  } }));

T.push(K.tool({ g: 'd', id: 'dochorario', icon: 'schedule', name: 'Horario semanal', desc: 'Cuadrícula de horas y días para imprimir y rellenar.',
  fields: [f.text('title', 'Título', 'Mi horario'), f.num('from', 'Desde la hora', 8, 0, 23), f.num('to', 'Hasta la hora', 20, 1, 24), f.sel('days', 'Días', [['5', 'Lunes a viernes'], ['6', 'Lunes a sábado'], ['7', 'Toda la semana']]), f.accent('color')], label: 'Crear horario', btnIcon: 'schedule',
  async run(v) {
    const P = await K.pen([841.89, 595.28]), { W, H } = P, acc = P.c(v.color), n = +v.days || 5, h0 = v.from | 0, h1 = Math.max(h0 + 1, v.to | 0), M = 36, lw = 56, cw = (W - 2 * M - lw) / n, top = H - 90, rh = (top - 40) / (h1 - h0);
    P.text(v.title, M, H - 52, { size: 24, font: P.f.b, color: acc }); P.rect(M + lw, top, cw * n, 22, { color: acc });
    K.DIAS.slice(0, n).forEach((d, i) => P.text(K.cap(d), M + lw + i * cw + cw / 2, top + 7, { size: 10.5, font: P.f.b, color: P.white, align: 'center' }));
    for (let h = h0; h < h1; h++) { const y = top - (h - h0 + 1) * rh; P.text(`${String(h).padStart(2, '0')}:00`, M + lw - 6, y + rh - 14, { size: 9, color: P.gray, align: 'right' }); for (let d = 0; d < n; d++) P.rect(M + lw + d * cw, y, cw, rh, { border: P.light, bw: 0.6, color: (h - h0) % 2 ? P.rgb(0.97, 0.97, 0.99) : P.white }); }
    return penOut(P, 'horario.pdf', 'Horario creado.');
  } }));

T.push(K.tool({ g: 'd', id: 'docacta', icon: 'groups', name: 'Acta de reunión', desc: 'Plantilla rellenada con asistentes, temas y acuerdos.',
  fields: [f.text('title', 'Reunión', 'Reunión de equipo'), f.text('date', 'Fecha y hora', K.today() + ', 10:00'), f.text('place', 'Lugar', 'Sala 2 / Videollamada'), f.area('who', 'Asistentes (uno por línea)', 'Ana García\nLuis Pérez\nMarta Gil', '', 3), f.area('topics', 'Temas tratados (uno por línea)', 'Avance del proyecto\nPresupuesto del trimestre', '', 3), f.area('deals', 'Acuerdos (Acuerdo | Responsable | Fecha)', 'Enviar propuesta | Ana | viernes\nRevisar gastos | Luis | próxima semana', '', 3), f.sel('fmt', 'Formato', [['pdf', 'PDF'], ['docx', 'Word'], ['both', 'Ambos']])], label: 'Crear acta', btnIcon: 'groups',
  async run(v) {
    const li = a => a.map(t => ({ t: 'li', lvl: 0, segs: [{ text: t }] }));
    const blocks = [{ t: 'h', l: 1, segs: [{ text: 'Acta: ' + v.title }] }, { t: 'p', segs: [{ text: 'Fecha: ', b: 1 }, { text: v.date }], tight: 1 }, { t: 'p', segs: [{ text: 'Lugar: ', b: 1 }, { text: v.place }] }, { t: 'h', l: 2, segs: [{ text: 'Asistentes' }] }, ...li(lines(v.who)), { t: 'h', l: 2, segs: [{ text: 'Temas tratados' }] }, ...lines(v.topics).map((t, i) => ({ t: 'li', n: String(i + 1), lvl: 0, segs: [{ text: t }] })), { t: 'h', l: 2, segs: [{ text: 'Acuerdos' }] }, ...lines(v.deals).map(l => { const [a, r, d] = l.split('|').map(s => s.trim()); return { t: 'li', lvl: 0, segs: [{ text: a || '', b: 1 }, { text: [r && ' — Responsable: ' + r, d && ' — Fecha: ' + d].filter(Boolean).join('') }] }; }), { t: 'sp' }, { t: 'hr' }, { t: 'p', segs: [{ text: 'Firma: ______________________', i: 1 }] }];
    const files = [];
    if (v.fmt !== 'docx') files.push({ name: 'acta.pdf', blob: K.pdfBlob(await (await K.layout(blocks, { title: v.title, accent: '#4F378B', pageNumbers: true })).save()) });
    if (v.fmt !== 'pdf') files.push({ name: 'acta.docx', blob: await K.docx(blocks, { title: v.title, accent: '#4F378B' }) });
    return { text: 'Acta creada.', files };
  } }));

T.push(K.tool({ g: 'd', id: 'docflash', icon: 'style', name: 'Tarjetas de estudio (flashcards)', desc: 'Convierte «pregunta ; respuesta» en tarjetas recortables.',
  fields: [f.area('cards', 'Una tarjeta por línea: Pregunta ; Respuesta', 'Capital de Francia ; París\nResultado de 7 × 8 ; 56\nAutor de Don Quijote ; Miguel de Cervantes', '', 8), f.accent('color')], label: 'Crear tarjetas', btnIcon: 'style',
  async run(v) {
    const cards = lines(v.cards).map(l => l.split(';').map(s => s.trim())).filter(c => c[0]); if (!cards.length) throw new Error('Escribe al menos una tarjeta.');
    const P = await K.pen(K.pageSizes.A4), acc = P.c(v.color), { W, H } = P, M = 30, cols = 2, rows = 5, cw = (W - 2 * M) / cols, ch = (H - 2 * M) / rows;
    cards.forEach((c, i) => {
      if (i && i % (cols * rows) === 0) P.add(); const k = i % (cols * rows), x = M + (k % cols) * cw, y = H - M - (Math.floor(k / cols) + 1) * ch;
      P.rect(x, y, cw, ch, { border: P.gray, bw: 0.6 }); let yy = y + ch - 24; P.text('PREGUNTA', x + 10, yy + 6, { size: 7, font: P.f.b, color: acc });
      for (const ln of P.wrap(c[0], cw - 24, 12, P.f.b).slice(0, 3)) { P.text(ln, x + 10, yy - 10, { size: 12, font: P.f.b }); yy -= 15; }
      P.line(x + 8, y + ch / 2 - 4, x + cw - 8, y + ch / 2 - 4, { dash: [3, 3], color: P.gray }); yy = y + ch / 2 - 22; P.text('RESPUESTA', x + 10, yy + 14, { size: 7, font: P.f.b, color: acc });
      for (const ln of P.wrap(c[1] || '', cw - 24, 11, P.f.r).slice(0, 4)) { P.text(ln, x + 10, yy, { size: 11 }); yy -= 14; }
    });
    return penOut(P, 'tarjetas-estudio.pdf', `${cards.length} tarjetas. Recórtalas por las líneas.`);
  } }));

K.register(T);
});
