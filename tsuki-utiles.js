/* 100 comandos útiles: /nombre texto */
(window.TSUKI_PLUGINS = window.TSUKI_PLUGINS || []).push(A => {
'use strict';
const U = new Map(), $ = s => document.querySelector(s);
const add = (g, n, ej, fn) => U.set(n, { g, n, ej, fn });
const pick = a => a[Math.random() * a.length | 0];
const N = t => (t.match(/-?\d+(\.\d+)?/g) || []).map(Number);
const need = (t, k = 1) => { const n = N(t); if (n.length < k) throw Error('Faltan números'); return n; };
const txt = t => { if (!t) throw Error('Escribe algo después del comando'); return t; };
const r = x => String(Math.round(x * 1e4) / 1e4);
const W = t => t.trim().split(/\s+/).filter(Boolean);
const sin = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const low = t => W(sin(t).toLowerCase().replace(/[^a-z0-9\s]/g, ' '));
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
const fecha = t => { const d = t ? new Date(t + 'T12:00') : new Date(); if (isNaN(d)) throw Error('Usa el formato 2026-12-25'); return d; };
const larga = d => d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const bytes = s => [...new TextEncoder().encode(s)];
const morse = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..' };

/* Texto, fechas y azar: 50 */
Object.entries({
 mayus: t => t.toUpperCase(), minus: t => t.toLowerCase(), titulo: t => W(t.toLowerCase()).map(cap).join(' '), invertir: t => [...t].reverse().join(''),
 contar: t => `${W(t).length} palabras, ${t.length} caracteres`, palabras: t => W(t).length + ' palabras', sinespacios: t => t.replace(/\s+/g, ''), sinacentos: sin,
 slug: t => low(t).join('-'), camel: t => low(t).map((w, i) => i ? cap(w) : w).join(''), snake: t => low(t).join('_'), kebab: t => low(t).join('-'),
 alternar: t => [...t].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''), morse: t => [...sin(t).toLowerCase()].map(c => morse[c] || (c === ' ' ? '/' : c)).join(' '),
 binario: t => bytes(t).map(b => b.toString(2).padStart(8, '0')).join(' '), hex: t => bytes(t).map(b => b.toString(16).padStart(2, '0')).join(' '),
 base64: t => btoa(String.fromCharCode(...bytes(t))), desbase64: t => new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0))),
 url: encodeURIComponent, desurl: decodeURIComponent, rot13: t => t.replace(/[a-z]/gi, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= c.charCodeAt(0) + 13 ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13)),
 vocales: t => (sin(t).match(/[aeiou]/gi) || []).length + ' vocales', ordenar: t => W(t).sort((a, b) => a.localeCompare(b, 'es')).join(' '), unicos: t => [...new Set(W(t))].join(' '),
 mezclar: t => W(t).sort(() => Math.random() - .5).join(' '), lineas: t => W(t).join('\n'), repetir: t => Array(3).fill(t).join(' '), leet: t => t.replace(/[aeiost]/gi, c => ({ a: 4, e: 3, i: 1, o: 0, s: 5, t: 7 })[c.toLowerCase()]),
 vapor: t => [...t].map(c => c > ' ' && c <= '~' ? String.fromCharCode(c.charCodeAt(0) + 65248) : c).join(''), inicial: t => W(t).map(w => w[0].toUpperCase()).join('')
}).forEach(([n, f]) => add('t', n, n === 'desbase64' ? 'aG9sYQ==' : 'hola mundo', t => f(txt(t))));
Object.entries({
 oracion: t => cap(t.toLowerCase()), sinnumeros: t => t.replace(/\d/g, ''), solonumeros: t => N(t).join(' ') || 'Sin números',
 sinsignos: t => t.replace(/[^\p{L}\p{N}\s]/gu, ''), palindromo: t => { const x = low(t).join(''); return x === [...x].reverse().join('') ? 'Es palíndromo' : 'No es palíndromo'; }, hashtag: t => low(t).map(w => '#' + w).join(' ')
}).forEach(([n, f]) => add('t', n, 'Anita lava la tina 2026', t => f(txt(t))));
add('t', 'dias', '2026-12-01 2026-12-25', t => { const [a, b] = W(t); return Math.round((fecha(b) - fecha(a)) / 864e5) + ' días'; });
add('t', 'diasemana', '2026-12-25', t => larga(fecha(t)));
add('t', 'edad', '2000-05-20', t => { const n = fecha(txt(t)), h = new Date(); return h.getFullYear() - n.getFullYear() - (h < new Date(h.getFullYear(), n.getMonth(), n.getDate()) ? 1 : 0) + ' años'; });
add('t', 'sumadias', '30', t => { const d = new Date(); d.setDate(d.getDate() + need(t)[0]); return larga(d); });
add('t', 'fecha', '', () => larga(new Date()));
add('t', 'unix', '', () => String(Date.now() / 1000 | 0));
add('t', 'bisiesto', '2028', t => { const y = need(t)[0]; return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 'Sí es bisiesto' : 'No es bisiesto'; });
add('t', 'faltan', '2027-01-01', t => Math.ceil((fecha(txt(t)) - new Date()) / 864e5) + ' días');
add('t', 'elegir', 'Ana, Luis, Sofía', t => pick(txt(t).split(',')).trim());
add('t', 'equipos', 'Ana, Luis, Sofía, Iván', t => { const l = txt(t).split(',').map(x => x.trim()).sort(() => Math.random() - .5); return 'A: ' + l.filter((_, i) => i % 2 === 0).join(', ') + '\nB: ' + l.filter((_, i) => i % 2).join(', '); });
add('t', 'numero', '1 100', t => { const [a, b] = N(t).length > 1 ? N(t) : [1, 100]; return String(Math.floor(a + Math.random() * (b - a + 1))); });
add('t', 'password', '16', t => [...crypto.getRandomValues(new Uint32Array(Math.min(N(t)[0] || 16, 128)))].map(x => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%'[x % 61]).join(''));
add('t', 'uuid', '', () => crypto.randomUUID());
add('t', 'color', '', () => '#' + (Math.random() * 16777216 | 0).toString(16).padStart(6, '0'));

/* Matemáticas: 20 */
const m = (n, ej, k, f) => add('n', n, ej, t => f(...need(t, k)));
add('n', 'calc', '(12+8)*3', t => { if (!/^[\d+\-*/().\s%]+$/.test(t)) throw Error('Solo números y + - * / ( )'); return r(Function('return (' + t + ')')()); });
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
m('suma', '4 5 6', 1, (...n) => r(n.reduce((a, b) => a + b)));
m('producto', '4 5 6', 1, (...n) => r(n.reduce((a, b) => a * b)));
m('promedio', '8 9 10', 1, (...n) => r(n.reduce((a, b) => a + b) / n.length));
m('mediana', '3 9 4', 1, (...n) => { n.sort((a, b) => a - b); const h = n.length >> 1; return r(n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2); });
m('maximo', '3 9 4', 1, (...n) => r(Math.max(...n)));
m('minimo', '3 9 4', 1, (...n) => r(Math.min(...n)));
m('raiz', '144', 1, a => r(Math.sqrt(a)));
m('cuadrado', '12', 1, a => r(a * a));
m('potencia', '2 10', 2, (a, b) => r(a ** b));
m('factorial', '6', 1, a => { if (a < 0 || a > 170 || a % 1) throw Error('Entero de 0 a 170'); let x = 1; for (let i = 2; i <= a; i++) x *= i; return String(x); });
m('primo', '97', 1, a => { for (let i = 2; i * i <= a; i++) if (a % i === 0) return 'No es primo'; return a > 1 && a % 1 === 0 ? 'Es primo' : 'No es primo'; });
m('porciento', '15 800', 2, (p, x) => r(x * p / 100));
m('propina', '500 15', 2, (x, p) => 'Propina ' + r(x * p / 100) + ', total ' + r(x * (1 + p / 100)));
m('iva', '100', 1, a => r(a * 1.16));
m('siniva', '116', 1, a => r(a / 1.16));
m('descuento', '900 25', 2, (x, p) => r(x * (1 - p / 100)));
m('mcd', '48 18', 2, (a, b) => String(gcd(a, b)));
m('mcm', '4 6', 2, (a, b) => String(Math.abs(a * b) / gcd(a, b)));
m('dividir', '900 6', 2, (a, b) => r(a / b) + ' cada uno');

/* Conversiones: 30 */
[['kmmi', .621371, 'mi'], ['mikm', 1.609344, 'km'], ['mft', 3.28084, 'ft'], ['ftm', .3048, 'm'], ['cmin', .393701, 'in'], ['incm', 2.54, 'cm'], ['kglb', 2.204623, 'lb'], ['lbkg', .453592, 'kg'], ['goz', .035274, 'oz'], ['ozg', 28.3495, 'g'],
 ['lgal', .264172, 'gal'], ['gall', 3.785412, 'L'], ['mloz', .033814, 'fl oz'], ['ozml', 29.5735, 'ml'], ['kmhmph', .621371, 'mph'], ['mphkmh', 1.609344, 'km/h'], ['hmin', 60, 'min'], ['minseg', 60, 's'], ['diash', 24, 'h'], ['semdias', 7, 'días'],
 ['gbmb', 1024, 'MB'], ['mbkb', 1024, 'KB'], ['haac', 2.47105, 'acres'], ['m2ft2', 10.7639, 'ft²']].forEach(([n, k, u]) => m(n, '10', 1, a => r(a * k) + ' ' + u));
m('cf', '25', 1, c => r(c * 9 / 5 + 32) + ' °F'); m('fc', '77', 1, f => r((f - 32) * 5 / 9) + ' °C'); m('ck', '25', 1, c => r(c + 273.15) + ' K');
add('n', 'romano', '2026', t => { let n = need(t)[0], s = ''; if (n < 1 || n > 3999) throw Error('De 1 a 3999'); [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].forEach(([v, l]) => { while (n >= v) { s += l; n -= v; } }); return s; });
m('abinario', '42', 1, a => a.toString(2)); m('ahex', '255', 1, a => a.toString(16).toUpperCase());

const s = $('#search'), box = $('#search-results');
const mostrar = (texto, copiar) => { $('#dicho')?.remove(); const d = document.body.appendChild(document.createElement('button')); d.id = 'dicho'; d.textContent = texto + (copiar ? '\n\nToca para copiar y cerrar' : ''); d.onclick = () => { if (copiar) A.copy(texto); d.remove(); }; };
const ejecutar = linea => { const [, n, arg] = linea.match(/^\/(\S+)\s*([\s\S]*)$/) || []; const c = U.get((n || '').toLowerCase()); if (!c) return false; try { mostrar(c.fn(arg.trim()), true); } catch (e) { mostrar(`${e.message}\nEjemplo: /${c.n} ${c.ej}`); } return true; };
const usar = c => { if (!c.ej) return ejecutar('/' + c.n); s.value = `/${c.n} ${c.ej}`; scrollTo(0, 0); s.focus(); s.select(); };
s.addEventListener('input', e => { const q = s.value.slice(1).toLowerCase(); if (s.value[0] !== '/') return; const m = [...U.values()].filter(c => c.n.startsWith(q.split(' ')[0])).slice(0, 6); if (!m.length) return; e.stopImmediatePropagation();
  box.innerHTML = m.map(c => `<button class="search-item" data-u="${c.n}"><span><strong>/${c.n}</strong> <small>${c.ej}</small></span></button>`).join(''); box.hidden = false;
  box.querySelectorAll('[data-u]').forEach(b => b.onclick = ev => { ev.stopPropagation(); box.hidden = true; usar(U.get(b.dataset.u)); }); }, true);
s.addEventListener('keydown', e => { if (e.key === 'Enter' && ejecutar(s.value.trim())) { e.stopImmediatePropagation(); s.value = ''; box.hidden = true; s.blur(); } }, true);

const lista = (id, g, name, icon) => ({ g: 'zz', id, name, icon, desc: 'Toca un comando, cambia el ejemplo y pulsa Enter.', render(el) {
  el.innerHTML = `<div class="cmds">${[...U.values()].filter(c => c.g === g).map(c => `<button data-u="${c.n}"><b>/${c.n}</b><br><small>${c.ej || 'sin datos'}</small></button>`).join('')}</div>`;
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => usar(U.get(b.dataset.u)));
} });
const nuevos = [lista('cmd-texto', 't', 'Texto, fechas y azar', 'text_fields'), lista('cmd-numeros', 'n', 'Números y conversiones', 'calculate')];
window.TSUKI_UTILES = U.size;
window.TSUKI_PARES.comandos.unshift(...nuevos); A.extras.push(...nuevos);
});
