/* 120 comandos (60 navideños + 60 secretos) y 14 herramientas que completan categorías en par */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(A => {
'use strict';
const $ = s => document.querySelector(s), pick = a => a[Math.random() * a.length | 0];
const CMD = new Map(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const add = (grupo, name, desc, run) => CMD.set(name, { grupo, name, desc, run });
const lluvia = e => { if (quieto) return A.toast(e); for (let i = 0; i < 24; i++) { const s = document.createElement('span'); s.className = 'cae'; s.textContent = e; s.style.left = Math.random() * 96 + 'vw'; s.style.animationDelay = Math.random() + 's'; document.body.appendChild(s); setTimeout(() => s.remove(), 4200); } };
const decir = t => { let d = $('#dicho'); if (!d) { d = document.body.appendChild(document.createElement('button')); d.id = 'dicho'; d.onclick = () => d.remove(); } d.textContent = t; };
const efecto = c => { document.body.classList.remove(...[...document.body.classList].filter(x => x.startsWith('fx-') && x !== 'fx-' + c)); document.body.classList.toggle('fx-' + c); };
const tema = v => { const s = $('#tema'); s.value = v; s.dispatchEvent(new Event('change')); };
let ctx;
const toca = notas => { ctx = ctx || new AudioContext(); ctx.resume(); let t = ctx.currentTime; notas.split(' ').forEach(n => { const o = ctx.createOscillator(), g = ctx.createGain(), semi = 'C.D.EF.G.A.B'.indexOf(n[0]) + (n[1] === '#') + 12 * (+n.slice(-1) - 4); o.frequency.value = 261.63 * 2 ** (semi / 12); g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .33); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t += .34); }); };
const faltan = (m, d, q) => () => { const h = new Date(), hoy = new Date(h.getFullYear(), h.getMonth(), h.getDate()); let f = new Date(h.getFullYear(), m - 1, d); if (f < hoy) f.setFullYear(f.getFullYear() + 1); const n = Math.round((f - hoy) / 864e5); decir(n ? `Faltan ${n} día(s) para ${q}.` : `¡Hoy es ${q}!`); };
const pares = s => s.split(' ').map(x => x.split(':'));

/* Navidad: 20 lluvias + 6 melodías + 6 cuentas + 8 ambientes + 20 mensajes = 60 */
pares('nieve:❄️ santa:🎅 regalos:🎁 arbol:🎄 renos:🦌 galletas:🍪 leche:🥛 campanas:🔔 estrellas:⭐ muneco:⛄ calcetin:🧦 luces:💡 ponche:🍹 tamales:🫔 uvas:🍇 pinata:🪅 velas:🕯️ duende:🧝 trineo:🛷 bastones:🍬').forEach(([n, e]) => add('n', n, 'Lluvia de ' + e, () => lluvia(e)));
[['jingle', 'E4 E4 E4 E4 E4 E4 E4 G4 C4 D4 E4'], ['nochedepaz', 'G4 A4 G4 E4 G4 A4 G4 E4 D5 D5 B4'], ['abeto', 'C4 F4 F4 F4 G4 A4 A4 A4'], ['alegria', 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4'], ['adornos', 'G4 F4 E4 D4 C4 D4 E4 C4'], ['deseamos', 'D4 G4 G4 A4 G4 F#4 E4 E4']].forEach(([n, s]) => add('n', n, 'Melodía navideña', () => toca(s)));
[['navidad', 12, 25, 'Navidad'], ['nochebuena', 12, 24, 'Nochebuena'], ['anonuevo', 1, 1, 'Año Nuevo'], ['reyes', 1, 6, 'Reyes'], ['posadas', 12, 16, 'las posadas'], ['candelaria', 2, 2, 'la Candelaria']].forEach(([n, m, d, q]) => add('n', n, 'Cuenta regresiva para ' + q, faltan(m, d, q)));
['escarcha', 'chimenea', 'guirnalda', 'bastonrayado', 'gorro', 'aurora'].forEach(n => add('n', n, 'Decoración (repite para quitar)', () => efecto(n)));
add('n', 'abetoverde', 'Tema Bosque', () => tema('bosque')); add('n', 'vinocaliente', 'Tema Vino', () => tema('vino'));
const M = {
 frasenavidad: ['Que no falte luz en tu casa.', 'La mejor envoltura es un abrazo.'], deseo: ['Deseo concedido: capítulo doble.', 'Que tu serie favorita nunca entre en pausa.'], carta: ['Querido Santa: este año leí mucho y dormí poco.'], brindis: ['Por quienes están y por quienes recordamos.'],
 chistenavidad: ['¿Qué le dice un adorno a otro? Nos vemos colgados.'], adivinanza: ['Tengo barba blanca y entro sin llave. ¿Quién soy?'], retonavidad: ['Manda un saludo a quien no hablas hace tiempo.', 'Canta un villancico en el grupo.'], ideasregalo: ['Un libro', 'Calcetines divertidos', 'Una taza', 'Una planta'],
 villancico: ['Toca el de campanas con /jingle.'], cena: ['Pavo', 'Bacalao', 'Romeritos', 'Lasaña'], postre: ['Buñuelos', 'Ensalada de manzana', 'Tronco de chocolate'], pelinavidad: ['Klaus', 'Mi pobre angelito', 'El expreso polar'],
 actividad: ['Armen un rompecabezas.', 'Decoren galletas.'], intercambio: ['Pon presupuesto y sortea antes de comprar.'], proposito: ['Leer una historia de un género nuevo.', 'Dormir antes del capítulo 100.'], saludo: ['¡Felices fiestas, comunidad!'],
 trivianavidad: ['¿Cuántas posadas hay? Nueve.'], nombreelfo: ['Chispa Canela', 'Pino Travieso', 'Copo Veloz'], nombrereno: ['Cometa', 'Bailarín', 'Rodolfo'], posada: ['Piden posada: alguien abre la puerta del grupo.']
};
Object.entries(M).forEach(([n, l]) => add('n', n, 'Mensaje sorpresa', () => decir(pick(l))));

/* Secretos: 20 lluvias + 16 efectos + 18 mensajes + 6 acciones = 60 */
pares('gatitos:🐱 perritos:🐶 pizza:🍕 tacos:🌮 sakura:🌸 corazones:💜 fantasmas:👻 calabazas:🎃 cohetes:🚀 planetas:🪐 dragones:🐉 espadas:⚔️ coronas:👑 libros:📚 cafe:☕ palomitas:🍿 ranas:🐸 patos:🦆 confeti:🎊 lunas:🌙').forEach(([n, e]) => add('s', n, 'Lluvia de ' + e, () => lluvia(e)));
['girar', 'espejo', 'reves', 'temblor', 'arcoiris', 'gris', 'sepia', 'invertir', 'borroso', 'zoom', 'mini', 'comic', 'matrix', 'inclinar', 'rebote', 'espectro'].forEach(n => add('s', n, 'Efecto (repite para quitar)', () => efecto(n)));
pares('42:La_respuesta_a_todo. hola:Hola,_viajero_lunar. tsuki:Tsuki_significa_luna. luna:La_luna_también_lee_de_noche. gato:Miau. secreto:Este_no_cuenta_como_secreto._¿O_sí? konami:↑↑↓↓←→←→BA abracadabra:Nada_por_aquí. isekai:Cuidado_con_el_camión. regresor:Esta_vez_sí_leerás_en_orden. villana:Has_renacido_como_villana. sistema:[Has_subido_de_nivel] murim:Tu_dantian_vibra. torre:Piso_1_desbloqueado. cliff:Continuará… spoiler:No. raw:Aún_sin_traducir. hiatus:El_autor_descansa.').forEach(([n, t]) => add('s', n, 'Mensaje oculto', () => decir(t.replace(/_/g, ' '))));
add('s', 'moneda', 'Cara o cruz', () => decir(pick(['Cara', 'Cruz'])));
add('s', 'tirada', 'Dado de 6', () => decir('Salió ' + (1 + (Math.random() * 6 | 0))));
add('s', 'hora', 'Hora actual', () => decir(new Date().toLocaleTimeString('es-MX')));
add('s', 'medianoche', 'Tema Medianoche', () => tema('medianoche'));
add('s', 'inicio', 'Volver al inicio', () => location.hash = 'inicio');
add('s', 'normal', 'Quitar todos los efectos', () => { document.body.className = ''; $('#dicho')?.remove(); });

let hallados; try { hallados = new Set(JSON.parse(localStorage.getItem('tsuki.eggs') || '[]')); } catch (e) { hallados = new Set(); }
const ejecutar = n => { const c = CMD.get(n); if (!c) return false; if (c.grupo === 's') { hallados.add(n); try { localStorage.setItem('tsuki.eggs', JSON.stringify([...hallados])); } catch (e) {} } c.run(); return true; };
const lista = (id, g, name, icon) => ({ g: 'zz', id, name, icon, desc: 'Toca uno o escríbelo con / en el buscador.', render(el) {
  const l = [...CMD.values()].filter(c => c.grupo === g);
  const paint = () => { el.innerHTML = `${g === 's' ? `<p>Descubiertos: ${l.filter(c => hallados.has(c.name)).length} de ${l.length}</p>` : ''}<div class="cmds">${l.map(c => `<button data-c="${c.name}" title="${c.desc}">${g === 's' && !hallados.has(c.name) ? '???' : '/' + c.name}</button>`).join('')}</div>`; el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ejecutar(b.dataset.c); paint(); }); };
  paint();
} });

/* buscador: /comando + Enter */
const s = $('#search'), box = $('#search-results');
s.addEventListener('input', e => { const q = s.value.trim().toLowerCase(); if (!q.startsWith('/')) return; e.stopImmediatePropagation();
  const m = [...CMD.values()].filter(c => c.grupo === 'n' && c.name.startsWith(q.slice(1))).slice(0, 8);
  box.innerHTML = m.map(c => `<button class="search-item" data-c="${c.name}"><span><strong>/${c.name}</strong> <small>${c.desc}</small></span></button>`).join('') || '<div class="search-empty">Pulsa Enter para probar</div>';
  box.hidden = false; box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ejecutar(b.dataset.c); s.value = ''; box.hidden = true; }); }, true);
s.addEventListener('keydown', e => { if (e.key !== 'Enter' || !s.value.startsWith('/')) return; if (ejecutar(s.value.slice(1).trim().toLowerCase())) { s.value = ''; box.hidden = true; s.blur(); } else A.toast('Ese comando no existe'); });
let teclas = '', toques = 0;
document.addEventListener('keydown', e => { teclas = (teclas + ' ' + e.key).split(' ').slice(-10).join(' '); if (teclas.toLowerCase() === 'arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright b a') ejecutar('konami'); });
document.querySelector('.brand').addEventListener('click', () => { if (++toques % 5 === 0) ejecutar(pick([...CMD.values()].filter(c => c.grupo === 's' && c.desc.startsWith('Lluvia'))).name); });

/* una herramienta por cada categoría que quedaba en número impar */
const simple = (id, icon, name, desc, ph, fn) => ({ g: 'zz', id, icon, name, desc, render(el) {
  el.innerHTML = `<div class="card"><div class="field"><textarea rows="4" placeholder="${ph}"></textarea></div><div class="btn-row"><button class="btn filled">Calcular</button></div><div class="out"></div></div>`;
  el.querySelector('button').onclick = () => el.querySelector('.out').textContent = fn(el.querySelector('textarea').value);
} });
const nums = t => (t.match(/-?\d+(\.\d+)?/g) || []).map(Number);
const lineas = t => t.split('\n').map(x => x.trim()).filter(Boolean);
const K = window.TSUKI_KIT;
const extra = {
 'Audio': simple('x-tono', 'graphic_eq', 'Tocar notas', 'Escribe notas y escúchalas.', 'C4 E4 G4 C5', t => { const n = t.toUpperCase().match(/[A-G]#?[2-6]/g); if (!n) return 'Usa notas como C4 o F#5'; toca(n.join(' ')); return 'Sonando…'; }),
 'Juegos': simple('x-ppt', 'front_hand', 'Piedra, papel o tijera', 'Juega contra la web.', 'piedra, papel o tijera', t => 'Yo saco ' + pick(['piedra', 'papel', 'tijera'])),
 'Animales (API)': simple('x-mascota', 'pets', 'Edad de mascota en meses', 'Convierte años a meses.', 'Años', t => (nums(t)[0] || 0) * 12 + ' meses'),
 'Calculadoras y conversores': simple('x-reparto', 'splitscreen', 'Repartir un gasto', 'Total y número de personas.', '900 6', t => { const [a, b] = nums(t); return b ? (a / b).toFixed(2) + ' por persona' : 'Escribe total y personas'; }),
 'Texto y códigos': simple('x-ascii', 'tag', 'Texto a ASCII', 'Código de cada carácter.', 'Texto', t => [...t].map(c => c.codePointAt(0)).join(' ')),
 'Texto avanzado': simple('x-vocales', 'abc', 'Contar vocales', 'Cuántas vocales tiene tu texto.', 'Texto', t => (t.match(/[aeiouáéíóúü]/gi) || []).length + ' vocales'),
 'Matemáticas y fechas': simple('x-promedio', 'functions', 'Promedio rápido', 'Pega varios números.', '8 9 10', t => { const n = nums(t); return n.length ? (n.reduce((a, b) => a + b) / n.length).toFixed(2) : 'Sin números'; }),
 'Libros, cocina y arte (API)': simple('x-lectura', 'auto_stories', 'Plan de lectura', 'Páginas totales y días.', '300 10', t => { const [a, b] = nums(t); return b ? Math.ceil(a / b) + ' páginas al día' : 'Escribe páginas y días'; }),
 'PDF': K.tool({ g: 'zz', id: 'x-invpdf', icon: 'swap_vert', name: 'Invertir páginas de PDF', desc: 'De la última a la primera.', fields: [K.f.files('p', 'PDF', '.pdf')], run: async v => { K.need(v.p, 'un PDF'); const L = await K.lib('pdflib'), src = await L.PDFDocument.load(await K.buf(v.p[0])), out = await L.PDFDocument.create(); (await out.copyPages(src, src.getPageIndices().reverse())).forEach(p => out.addPage(p)); return { files: [{ blob: K.pdfBlob(await out.save()), name: 'invertido.pdf' }] }; } }),
 'Crear documentos': K.tool({ g: 'zz', id: 'x-nota', icon: 'note_add', name: 'Nota de texto', desc: 'Escribe y descarga un .txt.', fields: [K.f.area('t', 'Nota')], run: async v => ({ files: [{ blob: new Blob([v.t]), name: 'nota.txt' }] }) }),
 'Archivos y datos': K.tool({ g: 'zz', id: 'x-peso', icon: 'scale', name: 'Peso de archivos', desc: 'Suma el tamaño de varios archivos.', fields: [K.f.files('a', 'Archivos', '', true)], run: async v => ({ text: v.a.length + ' archivo(s): ' + K.kb(v.a.reduce((t, x) => t + x.size, 0)) }) }),
 'Imprimibles y juegos': simple('x-santa', 'redeem', 'Amigo secreto', 'Un nombre por línea.', 'Ana\nLuis\nSofía', t => { const n = lineas(t).sort(() => Math.random() - .5); return n.length > 1 ? n.map((x, i) => x + ' regala a ' + n[(i + 1) % n.length]).join('\n') : 'Escribe al menos 2 nombres'; }),
 'Ciencia y estudio': simple('x-vel', 'speed', 'Velocidad media', 'Distancia (km) y horas.', '120 2', t => { const [d, h] = nums(t); return h ? (d / h).toFixed(1) + ' km/h' : 'Escribe distancia y horas'; })
};
window.TSUKI_PARES = { extra, comandos: [lista('cmd-navidad', 'n', 'Comandos de Navidad', 'park'), lista('cmd-secretos', 's', 'Easter eggs', 'egg')] };
A.extras.push(...Object.values(extra), ...window.TSUKI_PARES.comandos);
});
