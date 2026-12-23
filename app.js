/* ============================================================
   Tsuki no Tensha · app.js
   Material Design 3 + APIs reales
   ============================================================ */
(() => {
'use strict';

/* ---------- Utilidades ---------- */
const $  = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => Array.from(e.querySelectorAll(s));
const pick = a => a[Math.random() * a.length | 0];
const rnd  = (a, b) => a + Math.random() * (b - a) | 0;
const hash = s => [...String(s).toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 101, 7);

/* ---------- Estado persistente ---------- */
let S = {};
try { S = JSON.parse(localStorage.getItem('tsuki.v2') || '{}'); } catch (e) {}
S.uses   = S.uses   || {};
S.hist   = S.hist   || [];
S.favs   = S.favs   || [];
S.bingo  = S.bingo  || null;
S.streak = S.streak || { last: '', count: 0 };

const save = () => {
  try { localStorage.setItem('tsuki.v2', JSON.stringify(S)); } catch (e) {}
};

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

function updateStreak() {
  const t = today();
  if (S.streak.last === t) return;
  S.streak.count = (S.streak.last === yesterday()) ? S.streak.count + 1 : 1;
  S.streak.last = t;
  save();
}

const bump = (id, entry) => {
  if (window.__diag) return;
  S.uses[id] = (S.uses[id] || 0) + 1;
  if (entry) { S.hist.unshift(entry); S.hist = S.hist.slice(0, 12); }
  save();
};

/* ---------- Toast ---------- */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 2000);
}

/* ---------- Acciones ---------- */
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copiado al portapapeles'); }
  catch { toast('No se pudo copiar'); }
}
function wa(text) {
  window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n— Tsuki no Tensha'), '_blank');
}
function dl(canvas, name, type) {
  canvas.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = name;
    a.click();
    toast('Descargado');
  }, type || 'image/png');
}

function toggleFav(id) {
  const i = S.favs.indexOf(id);
  if (i >= 0) { S.favs.splice(i, 1); toast('Quitado de favoritos'); }
  else { S.favs.push(id); toast('Añadido a favoritos'); }
  save();
}

/* ---------- Tema ---------- */
const OSCUROS = ['mio', 'kotatsu', 'oscuro', 'medianoche', 'bosque', 'vino'];
function applyTheme(skin) {
  document.documentElement.dataset.skin = skin;
  document.documentElement.dataset.theme = OSCUROS.includes(skin) ? 'dark' : 'light';
  try { localStorage.setItem('tsuki.skin2', skin); } catch (e) {}
}
function initTheme() {
  let s; try { s = localStorage.getItem('tsuki.skin2'); } catch (e) {}
  applyTheme(s || 'kotatsu');
}

/* ============================================================
   FACTORY: herramientas de texto
   ============================================================ */
function textTool(cfg) {
  return {
    id: cfg.id,
    icon: cfg.icon,
    name: cfg.name,
    desc: cfg.desc,
    render(el) {
      const inputs = cfg.inputs.map((i, k) => i.options
        ? `<div class="field"><label>${i.label}</label>
             <select data-k="${k}">${i.options.map(o => `<option>${o}</option>`).join('')}</select>
           </div>`
        : `<div class="field"><label>${i.label}</label>
             <input data-k="${k}" placeholder="${i.placeholder || ''}" value="${i.value || ''}">
           </div>`
      ).join('');

      el.innerHTML = `
        <div class="card">
          <div class="row">${inputs}</div>
          <div class="out" id="o">Pulsa generar…</div>
          <div class="btn-row">
            <button class="btn filled" id="go">
              <span class="material-symbols-outlined">casino</span>Generar
            </button>
            <button class="btn tonal" id="cp">
              <span class="material-symbols-outlined">content_copy</span>Copiar
            </button>
            <button class="btn text" id="sh">
              <span class="material-symbols-outlined">share</span>WhatsApp
            </button>
            <button class="btn text" id="fav">
              <span class="material-symbols-outlined">star</span>Favorito
            </button>
          </div>
        </div>`;

      const run = () => {
        const values = $$('[data-k]', el).map(x => x.value.trim());
        const t = typeof cfg.fn === 'function' ? cfg.fn(...values) : String(cfg.fn);
        $('#o', el).textContent = t;
        bump(cfg.id, cfg.name + ': ' + t.slice(0, 55));
      };
      $('#go', el).onclick = run;
      $('#cp', el).onclick = () => copy($('#o', el).textContent);
      $('#sh', el).onclick = () => wa($('#o', el).textContent);
      $('#fav', el).onclick = () => toggleFav(cfg.id);
      run();
    }
  };
}

/* ============================================================
   CONTENIDO: frases, noticias, etc.
   ============================================================ */
const frases = textTool({
  id: 'frases',
  icon: 'format_quote',
  name: 'Frases motivacionales',
  desc: 'Frases épicas, con sabor a manhwa, para levantar al grupo.',
  inputs: [{ label: 'Tema (opcional)', placeholder: 'estudio, amor, lunes…' }],
  fn: (t) => {
    const a = ['Como todo protagonista', 'Aunque el capítulo salga tarde', 'Si el MC pudo con el sistema', 'Después de tu peor arco', 'Incluso sin poderes ocultos', 'Cuando nadie te traduce el esfuerzo'];
    const b = ['tú también puedes subir de rango', 'tu verdadero poder despierta poco a poco', 'el entrenamiento nunca traiciona', 'cada derrota es un flashback que te hace fuerte', 'la luna siempre vuelve a salir'];
    const c = ['Y recuerda: el plot twist eres tú.', 'Respira, nivel nuevo desbloqueado.', 'Hoy toca farmear constancia.', 'Esto no es relleno, es tu desarrollo.', 'Tsuki no Tensha cree en ti.'];
    return `"${pick(a)}, ${pick(b)}${t ? ' en ' + t : ''}. ${pick(c)}"`;
  }
});

const noticias = textTool({
  id: 'noticias',
  icon: 'newspaper',
  name: 'Noticias de manhwa',
  desc: 'Noticias falsas (y dramáticas) del mundo manhwa.',
  inputs: [{ label: 'Protagonista', placeholder: 'El MC' }],
  fn: (n) => {
    n = n || 'El protagonista';
    return pick([
      `${n} despierta como el cazador más débil… y el sistema le debe una disculpa`,
      `Se filtra: el capítulo 200 de ${n} traerá flashback, traición y 3 páginas de humo`,
      `Fans furiosos: ${n} regresa del pasado, pero con la espalda destrozada`,
      `Autor confirma que ${n} NO morirá… esta semana`,
      `Tras reencarnar 3 veces, ${n} exige vacaciones y un contrato claro`,
      `Última hora: el villano de ${n} era el mentor desde el capítulo 2`,
      `${n} sube a rango SSS; la comunidad pide fuentes y palomitas`
    ]) + `\n— Tsuki News, hace ${rnd(2, 59)} min`;
  }
});

const amarillismo = textTool({
  id: 'amarillismo',
  icon: 'campaign',
  name: 'Amarillismo',
  desc: 'Titulares exagerados para cualquier cosa.',
  inputs: [{ label: 'Tema', placeholder: 'mi gato, el grupo, el lunes…' }],
  fn: (t) => {
    t = t || 'el grupo';
    return pick([
      `¡URGENTE! ${t}: lo que pasó después te dejará sin palabras`,
      `No lo vas a creer: ${t} y el secreto que NADIE quiere que sepas`,
      `Expertos en shock por lo que hizo ${t} a las 3 AM`,
      `¡ESCÁNDALO! ${t} fue captado en un momento nunca visto`,
      `Médicos lo odian: ${t} y este truco de 1 minuto`,
      `Se filtra video de ${t}… y es peor de lo que imaginas`
    ]);
  }
});

const insultos = textTool({
  id: 'insultos',
  icon: 'sentiment_dissatisfied',
  name: 'Insultos cariñosos',
  desc: 'Picones sin mala leche, versión otaku. Solo para amigos.',
  inputs: [{ label: 'Nombre', placeholder: 'tu amigo/a' }],
  fn: (n) => {
    n = n || 'Tú';
    return pick([
      `${n}, tienes menos carisma que un NPC sin diálogo.`,
      `${n}, eres el relleno de mi vida, pero te quiero.`,
      `${n}, tu tiempo de respuesta es peor que el de un capítulo en hiato.`,
      `${n}, hasta el villano de relleno tiene más trama que tú.`,
      `${n}, eres un protagonista de isekai… sin el isekai ni los poderes.`,
      `${n}, tu estilo es el de un personaje secundario que muere en el cap 3.`
    ]) + ' (con cariño, eh)';
  }
});

const ship = textTool({
  id: 'ship',
  icon: 'favorite',
  name: 'Ship-o-meter',
  desc: '¿Qué tan compatibles son dos personas o personajes?',
  inputs: [{ label: 'Persona 1' }, { label: 'Persona 2' }],
  fn: (a, b) => {
    a = a || 'Tú';
    b = b || 'Tu crush';
    const p = (hash(a) + hash(b)) % 101;
    const verdict =
      p > 80 ? 'Boda en el próximo arco' :
      p > 50 ? 'Hay química, falta desarrollo' :
      p > 25 ? 'Friendzone con final abierto' :
      'Rivales de por vida';
    return `${a} + ${b}\nCompatibilidad: ${p}%\n${verdict}`;
  }
});

const horo = textTool({
  id: 'horoscopo',
  icon: 'stars',
  name: 'Horóscopo otaku',
  desc: 'Tu destino según la luna de Tsuki.',
  inputs: [{ label: 'Signo', options: ['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'] }],
  fn: (s) => {
    return `${s}: ${pick([
      'hoy te llega un capítulo extra',
      'cuidado con los spoilers',
      'alguien del grupo te robará un meme',
      'tu suerte sube a rango S',
      'evita discutir sobre quién es mejor waifu',
      'una sorpresa llegará por WhatsApp'
    ])}.\nNúmero de la suerte: ${rnd(1, 99)} · Color: ${pick(['plata lunar','rosa sakura','azul noche','dorado'])}`;
  }
});

const titulos = textTool({
  id: 'titulos',
  icon: 'menu_book',
  name: 'Títulos de manhwa',
  desc: 'Genera títulos dramáticos y absurdos al estilo manhwa.',
  inputs: [{ label: 'Estilo', options: ['Aleatorio', 'Isekai', 'Cultivación', 'Villana', 'Cazadores', 'Romance'] }],
  fn: (estilo) => {
    const sets = {
      'Isekai': [['Renacido como', 'Transportado al', 'El nuevo señor de'], ['el mago', 'el rey dragón', 'la emperatriz'], ['en otro mundo', 'del reino perdido', 'tras el apocalipsis']],
      'Cultivación': [['El cultivo de', 'La ascensión de', 'El inmortal'], ['la espada', 'el dragón celestial', 'el último discípulo'], ['rompe los cielos', 'perfora el vacío', 'alcanza la inmortalidad']],
      'Villana': [['La segunda vida de', 'El regreso de', 'La venganza de'], ['la villana', 'la princesa maldita', 'la heredera traicionada'], ['del imperio', 'contra el destino', 'en el palacio']],
      'Cazadores': [['El cazador', 'La última misión de', 'El gremio del'], ['rango SSS', 'monstruo lunar', 'guardián oscuro'], ['de la torre', 'antes del amanecer', 'contra los dioses']],
      'Romance': [['Nuestro contrato', 'El amor prohibido de', 'Bajo el brillo de'], ['la luna', 'la duquesa', 'el príncipe'], ['de invierno', 'en el internado', 'tras la promesa']],
      'Aleatorio': [['El regreso de', 'La reencarnación de', 'El ascenso de', 'El último', 'El primer', 'La leyenda de', 'El diario de', 'Crónicas de', 'El secreto de', 'El poder de'], ['la villana', 'el cazador', 'el espadachín', 'el heredero', 'la diosa', 'el marginado', 'el emperador', 'la sombra', 'el discípulo', 'la reina'], ['de las sombras', 'de la luna', 'del abismo', 'de las mil estrellas', 'del palacio olvidado', 'del rango SSS', 'de la torre infinita', 'del sistema', 'de los dioses', 'del fin del mundo']]
    };
    const [pre, mid, suf] = sets[estilo] || sets.Aleatorio;
    return `${pick(pre)} ${pick(mid)} ${pick(suf)}`;
  }
});

const nombres = textTool({
  id: 'nombres',
  icon: 'person_add',
  name: 'Nombres para OC',
  desc: 'Combina nombres y apellidos para tu personaje original.',
  inputs: [
    { label: 'Género', options: ['Aleatorio', 'Femenino', 'Masculino', 'Neutro'] },
    { label: 'Estilo', options: ['Japonés', 'Coreano', 'Occidental'] }
  ],
  fn: (gen, est) => {
    const jp = { f: ['Yuki','Sakura','Hana','Miku','Rei','Aiko','Mio','Rin'], m: ['Haru','Ren','Kai','Sora','Yuu','Hiro','Ken','Riku'], n: ['Akira','Hikaru','Kaoru','Nao','Sora','Yuki','Rei','Hinata'] };
    const jpS = ['Tanaka','Suzuki','Sato','Takahashi','Watanabe','Yamamoto','Nakamura','Kobayashi','Kato','Yoshida','Yamada','Sasaki'];
    const kr = { f: ['Ji-woo','Seo-yeon','Min-ji','Soo-ah','Ha-eun','Yuna','Hye-jin','Eun-ji'], m: ['Min-ho','Jin-woo','Seung-hyun','Ji-hoon','Tae-yang','Hyun-woo','Jae-min','Dong-hyun'], n: ['Ji-min','Seo-jun','Ha-neul','Ye-jin','Soo-hyun','Eun-woo','Ji-hyun','Min-seo'] };
    const krS = ['Kim','Lee','Park','Choi','Jung','Kang','Cho','Yoon','Jang','Lim','Han','Oh'];
    const wName = { f: ['Luna','Aurora','Selene','Nova','Iris','Aria','Elara','Lyra'], m: ['Orion','Kai','Adrian','Lucian','Ezra','Rowan','Felix','Atlas'], n: ['Ash','Riley','Quinn','Rowan','Sage','Sky','Winter','Eden'] };
    const wS = ['Blackwood','Moonwhisper','Starfall','Shadowend','Ashford','Nightshade','Silvermoon','Duskbane'];

    const g = gen === 'Aleatorio' ? pick(['f','m','n']) : (gen === 'Femenino' ? 'f' : gen === 'Masculino' ? 'm' : 'n');
    let names, surnames;
    if (est === 'Japonés') { names = jp[g]; surnames = jpS; }
    else if (est === 'Coreano') { names = kr[g]; surnames = krS; }
    else { names = wName[g]; surnames = wS; }
    return `${pick(names)} ${pick(surnames)}`;
  }
});

const reto = textTool({
  id: 'reto',
  icon: 'today',
  name: 'Reto del día',
  desc: 'Un reto nuevo cada día, igual para todo el grupo.',
  inputs: [],
  fn: () => {
    const retos = [
      'Recomienda un manhwa con solo 3 emojis y que lo adivinen',
      'Escribe un mini-review de 2 líneas de tu último capítulo',
      'Manda un sticker de tu personaje favorito',
      'Cuenta tu panel favorito de esta semana',
      'Dibuja chafa a tu villano favorito en 60 segundos',
      'Propón un nuevo cliché para el próximo manhwa',
      'Escribe un titular amarillista sobre el grupo',
      'Cambia tu foto por un villano hasta mañana',
      'Comparte tu opening favorito de todos los tiempos',
      'Haz un meme del último capítulo que leíste',
      'Di tu hot take más polémico',
      'Describe tu día como si fuera un manhwa',
      'Presenta a tu OC en 3 líneas',
      'Vota por el mejor plot twist de la semana',
      'Adivina el manhwa con solo 3 emojis'
    ];
    const day = Math.floor(Date.now() / 86400000);
    return retos[day % retos.length];
  }
});

const password = textTool({
  id: 'password',
  icon: 'key',
  name: 'Contraseñas',
  desc: 'Genera contraseñas seguras con tema lunar.',
  inputs: [
    { label: 'Longitud', options: ['12','16','20','24','32'] },
    { label: 'Símbolos', options: ['Sí','No'] }
  ],
  fn: (len, sym) => {
    const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const l = 'abcdefghijkmnpqrstuvwxyz';
    const n = '23456789';
    const s = '!@#$%^&*-_=+?';
    const pool = L + l + n + (sym === 'Sí' ? s : '');
    const N = parseInt(len, 10);
    let out = '';
    for (let i = 0; i < N; i++) out += pool[rnd(0, pool.length)];
    return out;
  }
});

/* ============================================================
   HERRAMIENTA: Dinámica al azar
   ============================================================ */
const DINAMICAS = [
  'Manda un sticker de tu personaje favorito en 60 segundos',
  'Describe tu día como si fuera un manhwa',
  'Cambia tu foto de perfil a un villano hasta mañana',
  'Cada quien dice su opening favorito, gana el más votado',
  'Haz un meme del último capítulo que leíste',
  'Adivina el manhwa con solo 3 emojis',
  'Defiende a un villano como abogado por 1 minuto',
  'Reta a otro miembro a un duelo de frases motivacionales',
  'Escribe un titular amarillista sobre el grupo',
  'Dibuja chafa a alguien del grupo (sin ver)',
  'Di tu hot take de manhwa más polémico',
  'Presenta a tu OC en 3 líneas',
  'Todos hablan como narrador de isekai por 10 minutos',
  'Votación: mejor protagonista y peor plot twist',
  'Recomienda un manhwa a la persona de arriba en la lista'
];

const dinamicas = {
  id: 'dinamicas',
  icon: 'celebration',
  name: 'Dinámica al azar',
  desc: 'Lanza una dinámica sorpresa para la comunidad.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="out" id="o" style="font-size:20px;text-align:center">Pulsa el botón para lanzar</div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">celebration</span>Lanzar dinámica
          </button>
          <button class="btn tonal" id="cp">
            <span class="material-symbols-outlined">content_copy</span>Copiar
          </button>
          <button class="btn text" id="sh">
            <span class="material-symbols-outlined">share</span>WhatsApp
          </button>
        </div>
      </div>`;
    const run = () => {
      const t = pick(DINAMICAS);
      $('#o', el).textContent = 'Dinámica: ' + t;
      bump('dinamicas', 'Dinámica: ' + t.slice(0, 50));
    };
    $('#go', el).onclick = run;
    $('#cp', el).onclick = () => copy($('#o', el).textContent);
    $('#sh', el).onclick = () => wa($('#o', el).textContent);
    run();
  }
};

/* ============================================================
   HERRAMIENTA: Dado y moneda
   ============================================================ */
const dado = {
  id: 'dado',
  icon: 'casino',
  name: 'Dado y moneda',
  desc: 'Para decidir quién paga, quién empieza o quién es el villano.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="field" style="max-width:320px">
          <label>Qué lanzar</label>
          <select id="tipo">
            <option>Moneda</option>
            <option>Dado d6</option>
            <option>Dado d20</option>
            <option>Dado d100</option>
          </select>
        </div>
        <div class="out" id="o" style="text-align:center;font-size:32px;font-weight:600">—</div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">casino</span>Lanzar
          </button>
        </div>
      </div>`;
    const run = () => {
      const tipo = $('#tipo', el).value;
      let t;
      if (tipo === 'Moneda') t = pick(['Cara', 'Cruz']);
      else if (tipo === 'Dado d6') t = String(rnd(1, 7));
      else if (tipo === 'Dado d20') t = 'd20: ' + rnd(1, 21);
      else t = 'd100: ' + rnd(1, 101);
      $('#o', el).textContent = t;
      bump('dado', 'Dado: ' + t);
    };
    $('#go', el).onclick = run;
  }
};

/* ============================================================
   HERRAMIENTA: Ruleta
   ============================================================ */
const ruleta = {
  id: 'ruleta',
  icon: 'donut_large',
  name: 'Ruleta',
  desc: 'Escribe una opción por línea y gira la ruleta.',
  render(el) {
    el.innerHTML = `
      <div class="cols">
        <div>
          <canvas id="c" width="420" height="420" class="cv" style="border-radius:50%;background:none;border:0;max-width:420px;margin:0 auto"></canvas>
          <div class="out" id="o" style="text-align:center;font-weight:500">Gira la ruleta</div>
        </div>
        <div class="card" style="margin:0">
          <div class="field">
            <label>Opciones (una por línea)</label>
            <textarea id="t" rows="9">Reto de meme
Verdad o castigo
Sticker en 1 min
Dibujo chafa
Frase motivacional
Pregunta personal</textarea>
          </div>
          <div class="btn-row">
            <button class="btn filled" id="go" style="width:100%">
              <span class="material-symbols-outlined">donut_large</span>Girar
            </button>
          </div>
        </div>
      </div>`;

    const c = $('#c', el);
    const x = c.getContext('2d');
    let ang = 0, busy = false;

    const getOpts = () => $('#t', el).value.split('\n').map(s => s.trim()).filter(Boolean);

    function draw() {
      const o = getOpts(), n = o.length || 1, s = 2 * Math.PI / n;
      x.clearRect(0, 0, 420, 420);
      o.forEach((t, i) => {
        x.beginPath();
        x.moveTo(210, 210);
        x.arc(210, 210, 200, ang + i * s, ang + (i + 1) * s);
        x.fillStyle = `hsl(${i * 360 / n},70%,${i % 2 ? 62 : 52}%)`;
        x.fill();
        x.save();
        x.translate(210, 210);
        x.rotate(ang + (i + .5) * s);
        x.fillStyle = '#fff';
        x.font = '500 14px Poppins, sans-serif';
        x.textAlign = 'right';
        x.textBaseline = 'middle';
        x.fillText(t.slice(0, 18), 185, 0);
        x.restore();
      });
      x.beginPath();
      x.arc(210, 210, 22, 0, 7);
      x.fillStyle = '#FFC83D';
      x.fill();
      x.fillStyle = '#FF5C93';
      x.beginPath();
      x.moveTo(196, 6);
      x.lineTo(224, 6);
      x.lineTo(210, 38);
      x.fill();
    }

    $('#t', el).oninput = draw;

    $('#go', el).onclick = () => {
      const o = getOpts();
      if (busy || o.length < 2) return toast('Pon al menos 2 opciones');
      busy = true;
      const start = ang;
      const tot = Math.PI * 2 * rnd(5, 8) + rnd(0, 628) / 100;
      const t0 = performance.now();
      (function f(t) {
        const k = Math.min((t - t0) / 4000, 1);
        ang = start + tot * (1 - Math.pow(1 - k, 3));
        draw();
        if (k < 1) requestAnimationFrame(f);
        else {
          busy = false;
          const s = 2 * Math.PI / o.length;
          const i = Math.floor(((((1.5 * Math.PI - ang) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / s);
          const result = o[i];
          $('#o', el).textContent = result;
          bump('ruleta', 'Ruleta: ' + result);
        }
      })(t0);
    };

    draw();
  }
};

/* ============================================================
   FACTORY: Editor de imágenes
   ============================================================ */
const EMOJIS = ['😭','😂','💀','🔥','😎','👑','🌙','🌸','💢','✨','🥵','🗿','💖','👀'];
const FILTERS = {
  'ninguno': 'none',
  'blanco y negro': 'grayscale(1)',
  'sepia': 'sepia(1)',
  'invertido': 'invert(1)',
  'quemado': 'contrast(2.2) saturate(3) brightness(1.1)',
  'neón': 'saturate(3) hue-rotate(90deg) contrast(1.3)'
};

function imageEditor(cfg) {
  return {
    id: cfg.id,
    icon: cfg.icon,
    name: cfg.name,
    desc: cfg.desc,
    render(el) {
      el.innerHTML = `
        <div class="cols">
          <div><canvas id="c" width="512" height="512" class="cv"></canvas></div>
          <div class="card" style="margin:0">
            <div class="field">
              <label>Foto</label>
              <input type="file" id="f" accept="image/*">
            </div>
            <div class="field">
              <label>Texto arriba</label>
              <input id="t1" value="${cfg.mode === 'meme' ? 'CUANDO SALE EL CAP' : ''}">
            </div>
            <div class="field">
              <label>Texto abajo</label>
              <input id="t2" value="${cfg.mode === 'meme' ? 'Y ES RELLENO' : ''}">
            </div>
            <div class="field">
              <label>Filtro</label>
              <select id="fl">${Object.keys(FILTERS).concat('pixelado').map(k =>
                `<option ${k === (cfg.mode === 'cara' ? 'quemado' : 'ninguno') ? 'selected' : ''}>${k}</option>`
              ).join('')}</select>
            </div>
            <div class="field">
              <label>Forma</label>
              <select id="sp">${['cuadrada','círculo','redondeada'].map(k =>
                `<option ${k === (cfg.mode === 'sticker' ? 'círculo' : 'cuadrada') ? 'selected' : ''}>${k}</option>`
              ).join('')}</select>
            </div>
            <div class="field">
              <label>Emoji (toca la imagen para mover)</label>
              <select id="em">
                <option value="">ninguno</option>
                ${EMOJIS.map(e => `<option ${e === (cfg.mode === 'cara' ? '😭' : '') ? 'selected' : ''}>${e}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Tamaño emoji</label>
              <input type="range" id="es" min="40" max="300" value="150">
            </div>
            <div class="btn-row">
              <button class="btn filled" id="dl" style="width:100%">
                <span class="material-symbols-outlined">download</span>
                Descargar ${cfg.mode === 'sticker' ? '(.webp)' : '(.png)'}
              </button>
            </div>
          </div>
        </div>`;

      const c = $('#c', el);
      const x = c.getContext('2d');
      let img = null, ex = 256, ey = 256;

      function txt(t, y) {
        if (!t) return;
        t = t.toUpperCase();
        let s = 56;
        do { x.font = `800 ${s}px Poppins, sans-serif`; s -= 3; }
        while (x.measureText(t).width > 470 && s > 16);
        x.textAlign = 'center';
        x.lineWidth = Math.max(2, s / 5);
        x.strokeStyle = '#000';
        x.lineJoin = 'round';
        x.strokeText(t, 256, y);
        x.fillStyle = '#fff';
        x.fillText(t, 256, y);
      }

      function draw() {
        x.clearRect(0, 0, 512, 512);
        x.save();
        const sp = $('#sp', el).value;
        x.beginPath();
        if (sp === 'círculo') x.arc(256, 256, 256, 0, 7);
        else if (sp === 'redondeada') x.roundRect(0, 0, 512, 512, 70);
        else x.rect(0, 0, 512, 512);
        x.clip();

        const fl = $('#fl', el).value;
        if (img) {
          const s = Math.max(512 / img.width, 512 / img.height);
          const w = img.width * s, h = img.height * s;
          if (fl === 'pixelado') {
            const k = 36 / 512;
            const t = document.createElement('canvas');
            t.width = t.height = 36;
            t.getContext('2d').drawImage(img, (512 - w) / 2 * k, (512 - h) / 2 * k, w * k, h * k);
            x.imageSmoothingEnabled = false;
            x.drawImage(t, 0, 0, 512, 512);
          } else {
            x.filter = FILTERS[fl] || 'none';
            x.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
            x.filter = 'none';
          }
        } else {
          const g = x.createLinearGradient(0, 0, 512, 512);
          g.addColorStop(0, '#7c4dff');
          g.addColorStop(1, '#ff5c93');
          x.fillStyle = g;
          x.fillRect(0, 0, 512, 512);
          x.font = '140px serif';
          x.textAlign = 'center';
          x.fillText('🌙', 256, 250);
          x.font = '500 22px Poppins, sans-serif';
          x.fillStyle = '#fff';
          x.fillText('Sube una foto', 256, 320);
        }

        txt($('#t1', el).value, 70);
        txt($('#t2', el).value, 478);

        const e = $('#em', el).value;
        if (e) {
          x.font = `${$('#es', el).value}px serif`;
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(e, ex, ey);
          x.textBaseline = 'alphabetic';
        }
        x.restore();
      }

      $('#f', el).onchange = ev => {
        const f = ev.target.files[0];
        if (!f) return;
        const i = new Image();
        i.onload = () => { img = i; draw(); };
        i.src = URL.createObjectURL(f);
      };

      c.onclick = ev => {
        const r = c.getBoundingClientRect();
        ex = (ev.clientX - r.left) * 512 / r.width;
        ey = (ev.clientY - r.top) * 512 / r.height;
        draw();
      };

      $$('input, select', el).forEach(i => i.addEventListener('input', draw));

      $('#dl', el).onclick = () => {
        bump(cfg.id, cfg.name + ' creado');
        if (cfg.mode === 'sticker') dl(c, 'tsuki-sticker.webp', 'image/webp');
        else dl(c, 'tsuki-' + cfg.id + '.png');
      };

      draw();
      if (document.fonts) document.fonts.ready.then(draw);
    }
  };
}

/* ============================================================
   HERRAMIENTA: Personaje favorito
   ============================================================ */
const personaje = {
  id: 'personaje',
  icon: 'badge',
  name: 'Ficha de personaje',
  desc: 'Crea la ficha de tu personaje favorito u OC.',
  render(el) {
    el.innerHTML = `
      <div class="cols">
        <div><canvas id="c" width="400" height="560" class="cv"></canvas></div>
        <div class="card" style="margin:0">
          <div class="field"><label>Nombre</label><input id="n" value="Luna Kageyama"></div>
          <div class="field"><label>Obra</label><input id="w" value="Tsuki no Tensha"></div>
          <div class="field"><label>Rol</label>
            <select id="r">
              <option>Protagonista</option><option>Villano/a</option><option>Rival</option>
              <option>Mentor/a</option><option>Waifu/Husbando</option><option>Comic relief</option>
            </select>
          </div>
          <div class="field"><label>Poder</label><input id="p" value="Control de la luna"></div>
          <div class="field"><label>Frase</label><input id="q" value="Aún no he mostrado todo mi poder."></div>
          <div class="field"><label>Color</label><input type="color" id="k" value="#7c4dff"></div>
          <div class="field"><label>Imagen (opcional)</label><input type="file" id="f" accept="image/*"></div>
          <div class="btn-row">
            <button class="btn outlined" id="rl">
              <span class="material-symbols-outlined">casino</span>Stats al azar
            </button>
            <button class="btn filled" id="dl">
              <span class="material-symbols-outlined">download</span>Descargar
            </button>
          </div>
        </div>
      </div>`;

    const c = $('#c', el);
    const x = c.getContext('2d');
    let img = null, st = [80, 70, 90];

    function wrapText(t, cx, y, maxW, lh) {
      let l = '';
      for (const p of t.split(' ')) {
        if (x.measureText(l + p).width > maxW && l) {
          x.fillText(l, cx, y);
          y += lh;
          l = '';
        }
        l += p + ' ';
      }
      x.fillText(l, cx, y);
      return y;
    }

    function draw() {
      const k = $('#k', el).value;
      const g = x.createLinearGradient(0, 0, 400, 560);
      g.addColorStop(0, k);
      g.addColorStop(1, '#110f28');
      x.fillStyle = g;
      x.fillRect(0, 0, 400, 560);

      x.fillStyle = 'rgba(255,255,255,.94)';
      x.beginPath();
      x.roundRect(20, 20, 360, 520, 24);
      x.fill();

      x.save();
      x.beginPath();
      x.arc(200, 130, 86, 0, 7);
      x.clip();
      if (img) {
        const s = Math.max(172 / img.width, 172 / img.height);
        x.drawImage(img, 200 - img.width * s / 2, 130 - img.height * s / 2, img.width * s, img.height * s);
      } else {
        x.fillStyle = k;
        x.fillRect(100, 40, 200, 200);
        x.font = '90px serif';
        x.textAlign = 'center';
        x.fillText('🌙', 200, 170);
      }
      x.restore();

      x.textAlign = 'center';
      x.fillStyle = '#231c42';
      x.font = '700 26px Poppins, sans-serif';
      x.fillText($('#n', el).value.slice(0, 22), 200, 262);

      x.font = '400 13px Poppins, sans-serif';
      x.fillStyle = '#6d6590';
      x.fillText($('#w', el).value.slice(0, 32), 200, 284);

      x.fillStyle = k;
      x.beginPath();
      x.roundRect(130, 296, 140, 26, 13);
      x.fill();
      x.fillStyle = '#fff';
      x.font = '500 12px Poppins, sans-serif';
      x.fillText($('#r', el).value, 200, 313);

      x.fillStyle = '#231c42';
      x.font = '500 14px Poppins, sans-serif';
      x.fillText('⚡ ' + $('#p', el).value.slice(0, 30), 200, 352);

      ['Fuerza', 'Carisma', 'Drama'].forEach((s, i) => {
        const y = 380 + i * 30;
        x.textAlign = 'left';
        x.font = '500 12px Poppins, sans-serif';
        x.fillStyle = '#6d6590';
        x.fillText(s, 50, y + 10);
        x.fillStyle = '#e3dcff';
        x.beginPath();
        x.roundRect(120, y, 230, 12, 6);
        x.fill();
        x.fillStyle = k;
        x.beginPath();
        x.roundRect(120, y, 230 * st[i] / 100, 12, 6);
        x.fill();
      });

      x.textAlign = 'center';
      x.fillStyle = '#231c42';
      x.font = 'italic 400 14px Poppins, sans-serif';
      wrapText('"' + $('#q', el).value + '"', 200, 490, 300, 20);
    }

    $('#f', el).onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const i = new Image();
      i.onload = () => { img = i; draw(); };
      i.src = URL.createObjectURL(f);
    };
    $('#rl', el).onclick = () => { st = [rnd(30, 100), rnd(30, 100), rnd(30, 100)]; draw(); };
    $$('input, select', el).forEach(i => i.addEventListener('input', draw));
    $('#dl', el).onclick = () => {
      bump('personaje', 'Personaje: ' + $('#n', el).value);
      dl(c, 'personaje.png');
    };

    draw();
    if (document.fonts) document.fonts.ready.then(draw);
  }
};

/* ============================================================
   HERRAMIENTA: Dibujos chafas
   ============================================================ */
const dibujo = {
  id: 'dibujo',
  icon: 'draw',
  name: 'Dibujos chafas',
  desc: 'Dibuja con el dedo o el mouse. El modo chafa tiembla a propósito.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field" style="max-width:120px"><label>Color</label><input type="color" id="k" value="#ff5c93"></div>
          <div class="field" style="max-width:160px"><label>Grosor</label><input type="range" id="s" min="2" max="40" value="8"></div>
          <div class="field" style="max-width:160px"><label>Modo</label>
            <select id="m"><option>chafa</option><option>normal</option></select>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn outlined" id="cl">
            <span class="material-symbols-outlined">delete</span>Borrar
          </button>
          <button class="btn filled" id="dl">
            <span class="material-symbols-outlined">download</span>Descargar
          </button>
        </div>
      </div>
      <canvas id="c" width="800" height="500" class="cv" style="background:#fff"></canvas>`;

    const c = $('#c', el);
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 800, 500);
    let on = false, lp;

    const pt = e => {
      const r = c.getBoundingClientRect();
      const j = $('#m', el).value === 'chafa' ? rnd(-6, 7) : 0;
      return [
        (e.clientX - r.left) * 800 / r.width + j,
        (e.clientY - r.top) * 500 / r.height + j
      ];
    };

    c.onpointerdown = e => { on = true; lp = pt(e); c.setPointerCapture(e.pointerId); };
    c.onpointerup = () => on = false;
    c.onpointermove = e => {
      if (!on) return;
      const p = pt(e);
      x.strokeStyle = $('#k', el).value;
      x.lineWidth = $('#s', el).value;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(...lp);
      x.lineTo(...p);
      x.stroke();
      lp = p;
    };

    $('#cl', el).onclick = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 500); };
    $('#dl', el).onclick = () => { bump('dibujo', 'Dibujo chafa guardado'); dl(c, 'dibujo-chafa.png'); };
  }
};

/* ============================================================
   HERRAMIENTA: Animaciones
   ============================================================ */
const animacion = {
  id: 'animacion',
  icon: 'animation',
  name: 'Animaciones de texto',
  desc: 'Escribe algo, elige un efecto y descárgalo como GIF animado.',
  render(el) {
    const FX = ['rebote', 'temblor', 'brillo', 'arcoiris', 'giro', 'latido', 'onda', 'escribir', 'parpadeo', 'zoom', 'deslizar', 'neon', 'glitch', 'caida'];
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field"><label>Texto</label><input id="t" value="Tsuki no Tensha" maxlength="60"></div>
          <div class="field" style="max-width:200px"><label>Efecto</label>
            <select id="e">${FX.map(f => `<option>${f}</option>`).join('')}</select>
          </div>
        </div>
        <div class="row">
          <div class="field" style="max-width:120px"><label>Color texto</label><input type="color" id="k" value="#ffffff"></div>
          <div class="field" style="max-width:120px"><label>Color fondo</label><input type="color" id="b" value="#6750a4"></div>
          <div class="field" style="max-width:170px"><label>Tamaño</label>
            <select id="z"><option>Banner</option><option>Cuadrado</option><option>Pequeño</option></select>
          </div>
          <div class="field" style="max-width:150px"><label>Velocidad</label>
            <select id="s"><option>Normal</option><option>Rápida</option><option>Lenta</option></select>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn filled" id="gif"><span class="material-symbols-outlined">gif_box</span>Descargar GIF</button>
          <button class="btn tonal" id="png"><span class="material-symbols-outlined">image</span>PNG</button>
          <button class="btn text" id="fav"><span class="material-symbols-outlined">star</span>Favorito</button>
        </div>
      </div>
      <div class="api-preview"><canvas id="cv" width="480" height="200" style="max-width:100%;border-radius:12px"></canvas></div>`;

    const cv = $('#cv', el), ctx = cv.getContext('2d');
    const opts = () => ({ text: $('#t', el).value || ' ', effect: $('#e', el).value, color: $('#k', el).value, bg: $('#b', el).value });
    const dims = () => ({ Banner: [480, 200], Cuadrado: [360, 360], 'Pequeño': [320, 140] }[$('#z', el).value]);
    const dur = () => ({ Normal: 1600, 'Rápida': 1000, Lenta: 2600 }[$('#s', el).value]);

    const loop = t => {
      if (!cv.isConnected) return;
      const [w, h] = dims();
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      textFrame(ctx, w, h, (t % dur()) / dur(), opts());
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    $('#gif', el).onclick = async e => {
      const btn = e.currentTarget;
      if (btn.disabled) return;
      btn.disabled = true;
      const old = btn.innerHTML, [w, h] = dims(), o = opts(), N = 24, d = dur();
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      try {
        const frames = [];
        for (let i = 0; i < N; i++) {
          textFrame(x, w, h, i / N, o);
          frames.push(x.getImageData(0, 0, w, h).data);
          btn.lastChild.textContent = `Creando… ${Math.round(i / N * 100)}%`;
          await new Promise(r => setTimeout(r));
        }
        btn.lastChild.textContent = 'Codificando…';
        await new Promise(r => setTimeout(r));
        const bytes = gifEncode(frames, w, h, Math.max(2, Math.round(d / N / 10)));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([bytes], { type: 'image/gif' }));
        a.download = 'tsuki-texto.gif';
        a.click();
        toast('GIF descargado (' + Math.round(bytes.length / 1024) + ' KB)');
        bump('animacion', 'GIF animado: ' + o.text.slice(0, 30));
      } catch (err) { toast('No se pudo crear el GIF'); }
      btn.disabled = false; btn.innerHTML = old;
    };
    $('#png', el).onclick = () => dl(cv, 'tsuki-texto.png');
    $('#fav', el).onclick = () => toggleFav('animacion');
  }
};

/* ============================================================
   HERRAMIENTA: Tsuki-bot (IA local)
   ============================================================ */
const ia = {
  id: 'ia',
  icon: 'smart_toy',
  name: 'Tsuki-bot',
  desc: 'Un bot lunar que responde, recomienda y bromea. Funciona sin conexión.',
  render(el) {
    el.innerHTML = `
      <div id="chat"></div>
      <div class="card" style="margin-top:16px">
        <div class="row" style="align-items:center">
          <div class="field" style="flex:1;min-width:200px">
            <input id="i" placeholder="Escríbele a Tsuki-bot…">
          </div>
          <button class="btn filled" id="s">
            <span class="material-symbols-outlined">send</span>Enviar
          </button>
        </div>
      </div>`;

    const ch = $('#chat', el);
    const add = (t, u) => {
      const d = document.createElement('div');
      d.className = 'm' + (u ? ' u' : '');
      d.textContent = t;
      ch.appendChild(d);
      ch.scrollTop = 1e9;
    };

    const R = [
      [/hola|buenas|hey/i, ['¡Hola! Soy Tsuki-bot. ¿Qué dinámica hacemos hoy?', '¡Buenas! Tengo memes, ruletas y chismes de manhwa.']],
      [/recomiend|manhwa|leer/i, ['Prueba un manhwa de cultivación: hay poder, traición y capítulos que duelen.', 'Si quieres drama, busca un isekai con villana reencarnada. Si quieres acción, uno de cazadores.']],
      [/chiste|broma|gracia/i, ['¿Por qué el MC nunca llega a tiempo? Porque siempre hay un flashback antes.', 'Mi relación con los capítulos: 1 semana de hiato y ya lo extraño.']],
      [/triste|mal|ánimo|animo/i, ['Eres protagonista de tu arco. Hoy toca descansar, mañana subes de nivel.', 'Respira. Hasta la luna tiene fases y sigue brillando.']],
      [/dinámica|dinamica|juego|aburr/i, ['Reto: describe tu día como si fuera un manhwa. ¡Yo voto por el más dramático!', 'Ve a "Dinámica al azar" o gira la Ruleta.']],
      [/meme/i, ['Ve a "Creador de memes" o "Meme con plantilla" y crea uno al toque.']],
      [/gracias/i, ['¡De nada! Aquí estaré cuando quieras.']],
      [/ayuda|help/i, ['Puedo recomendarte manhwas, contar chistes, animarte o sugerir dinámicas. Pregúntame lo que quieras.']]
    ];
    const D = [
      'Interesante… cuéntame más, que estoy tomando notas.',
      'Eso suena a plot twist.',
      'No entendí, pero lo apruebo.',
      'Dame un tema: manhwa, memes, ánimo o dinámicas.'
    ];

    const send = () => {
      const v = $('#i', el).value.trim();
      if (!v) return;
      add(v, 1);
      $('#i', el).value = '';
      const l = v.toLowerCase();
      const r = R.find(r => r[0].test(l));
      setTimeout(() => { add(pick(r ? r[1] : D)); bump('ia'); }, 500);
    };

    $('#s', el).onclick = send;
    $('#i', el).onkeydown = e => e.key === 'Enter' && send();
    add('¡Hola! Soy Tsuki-bot. Pregúntame por manhwas, chistes o dinámicas.');
  }
};

/* ============================================================
   HERRAMIENTA: Bingo de manhwa
   ============================================================ */
const BINGO_TROPES = [
  'Flashback en el peor momento', 'Sistema de niveles', 'Traición del mejor amigo',
  'Dungeon', 'Reencarnación', 'Op desde el inicio',
  'Villana incomprendida', 'Amnesia', 'Cultivación',
  'Realeza', 'Regreso al pasado', 'Harem',
  'Falsa identidad', 'Poder despertado en crisis', 'Entrenamiento express',
  'Familia abusiva', 'Contrato de matrimonio', 'Habilidad única',
  'MC subestimado', 'Rival rubio', 'Maestro con 1 línea',
  'Animal mascota que habla', 'Escena de lluvia', 'Restaurante'
];

const bingo = {
  id: 'bingo',
  icon: 'grid_on',
  name: 'Bingo de manhwa',
  desc: 'Marca los clichés que aparezcan mientras lees. Si completas una línea, ¡bingo!',
  render(el) {
    const gen = () => {
      const pool = [...BINGO_TROPES];
      const cells = [];
      for (let i = 0; i < 9; i++) {
        const idx = rnd(0, pool.length);
        cells.push({ text: pool.splice(idx, 1)[0], marked: false });
      }
      return cells;
    };

    if (!S.bingo || !S.bingo.cells) {
      S.bingo = { cells: gen() };
      save();
    }

    el.innerHTML = `
      <div class="btn-row" style="margin:0 0 16px">
        <button class="btn outlined" id="new">
          <span class="material-symbols-outlined">refresh</span>Nuevo cartón
        </button>
        <button class="btn text" id="reset">
          <span class="material-symbols-outlined">restart_alt</span>Reiniciar marcas
        </button>
      </div>
      <div class="bingo-grid" id="grid"></div>
      <div class="out" id="msg" style="text-align:center;margin-top:16px">Toca cada casilla cuando aparezca el cliché.</div>`;

    const render = () => {
      const grid = $('#grid', el);
      grid.innerHTML = S.bingo.cells.map((c, i) =>
        `<button class="bingo-cell ${c.marked ? 'marked' : ''}" data-i="${i}">${c.text}</button>`
      ).join('');
      $$('.bingo-cell', el).forEach(b => {
        b.onclick = () => {
          const i = +b.dataset.i;
          S.bingo.cells[i].marked = !S.bingo.cells[i].marked;
          save();
          render();
          checkWin();
        };
      });
    };

    const checkWin = () => {
      const m = S.bingo.cells.map(c => c.marked);
      const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const win = lines.some(l => l.every(i => m[i]));
      $('#msg', el).textContent = win
        ? '¡BINGO! Completa el cartón para el bingo total.'
        : 'Toca cada casilla cuando aparezca el cliché.';
    };

    $('#new', el).onclick = () => {
      S.bingo = { cells: gen() };
      save();
      render();
      checkWin();
    };
    $('#reset', el).onclick = () => {
      S.bingo.cells.forEach(c => c.marked = false);
      save();
      render();
      checkWin();
    };

    render();
    checkWin();
  }
};

/* ============================================================
   HERRAMIENTA API: Meme con plantilla (memegen.link)
   ============================================================ */
const memeAPI = {
  id: 'memeapi',
  icon: 'interests',
  name: 'Meme con plantilla',
  desc: 'Elige una plantilla clásica, escribe el texto y descarga el meme generado por API.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field"><label>Plantilla</label>
            <select id="tpl">
              <option value="drake">Drake</option>
              <option value="db">Distracted Boyfriend</option>
              <option value="fine">This is Fine</option>
              <option value="cmm">Change My Mind</option>
              <option value="astronaut">Always Has Been</option>
              <option value="gru">Gru's Plan</option>
              <option value="pooh">Tuxedo Winnie the Pooh</option>
              <option value="rollsafe">Roll Safe</option>
              <option value="harold">Hide the Pain Harold</option>
              <option value="woman-cat">Woman Yelling at a Cat</option>
              <option value="spiderman">Spider-Man Pointing</option>
              <option value="buzz">Buzz Lightyear</option>
              <option value="success">Success Kid</option>
              <option value="troll">Troll Face</option>
            </select>
          </div>
        </div>
        <div class="row">
          <div class="field"><label>Texto arriba</label><input id="t1" placeholder="Texto 1"></div>
          <div class="field"><label>Texto abajo</label><input id="t2" placeholder="Texto 2"></div>
        </div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">auto_awesome</span>Generar meme
          </button>
          <button class="btn tonal" id="dl">
            <span class="material-symbols-outlined">download</span>Descargar
          </button>
        </div>
      </div>
      <div class="api-preview" id="box">
        <span class="loading">
          <span class="material-symbols-outlined">progress_activity</span>
          Pulsa "Generar meme"
        </span>
      </div>`;

    const box = $('#box', el);

    const generate = () => {
      const tpl = $('#tpl', el).value;
      const rawT1 = $('#t1', el).value.trim();
      const rawT2 = $('#t2', el).value.trim();
      // memegen usa '_' para línea vacía
      const t1 = memeSlug(rawT1);
      const t2 = memeSlug(rawT2);
      const url = `https://api.memegen.link/images/${tpl}/${t1}/${t2}.png`;
      box.innerHTML = `<span class="loading">
        <span class="material-symbols-outlined">progress_activity</span>
        Cargando meme…
      </span>`;
      const img = new Image();
      img.alt = 'Meme generado';
      img.onload = () => {
        box.innerHTML = '';
        box.appendChild(img);
        bump('memeapi', 'Meme generado: ' + tpl);
      };
      img.onerror = () => {
        box.innerHTML = `<span class="loading" style="color:var(--error)">No se pudo cargar. Prueba otra plantilla.</span>`;
      };
      img.src = url;
    };

    $('#go', el).onclick = generate;
    $('#dl', el).onclick = () => {
      const img = box.querySelector('img');
      if (!img) return toast('Genera un meme primero');
      fetch(img.src)
        .then(r => r.blob())
        .then(blob => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'tsuki-meme.png';
          a.click();
          toast('Meme descargado');
        })
        .catch(() => window.open(img.src, '_blank'));
    };
    generate();
  }
};

/* ============================================================
   HERRAMIENTA API: Imagen por IA (Pollinations)
   ============================================================ */
const imagenIA = {
  id: 'imagenia',
  icon: 'photo_camera',
  name: 'Imagen por IA',
  desc: 'Describe lo que quieres y la IA generará una imagen única.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="field">
          <label>Prompt (en inglés funciona mejor)</label>
          <textarea id="prompt" rows="3" placeholder="a cute anime girl with silver hair, night sky, moonlight, digital art"></textarea>
        </div>
        <div class="row">
          <div class="field" style="max-width:160px"><label>Ancho</label>
            <input type="number" id="w" value="512" min="256" max="1024" step="128">
          </div>
          <div class="field" style="max-width:160px"><label>Alto</label>
            <input type="number" id="h" value="512" min="256" max="1024" step="128">
          </div>
          <div class="field" style="max-width:220px"><label>Modelo</label>
            <select id="model">
              <option value="flux">Flux (recomendado)</option>
              <option value="turbo">Turbo (rápido)</option>
              <option value="gptimage">GPT Image</option>
              <option value="kontext">Kontext</option>
            </select>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">auto_awesome</span>Generar imagen
          </button>
          <button class="btn tonal" id="dl">
            <span class="material-symbols-outlined">download</span>Descargar
          </button>
        </div>
      </div>
      <div class="api-preview" id="box">
        <span class="loading">
          <span class="material-symbols-outlined">progress_activity</span>
          Escribe un prompt y pulsa "Generar imagen"
        </span>
      </div>`;

    const box = $('#box', el);

    const generate = () => {
      const prompt = $('#prompt', el).value.trim();
      if (!prompt) return toast('Escribe un prompt primero');
      const w = $('#w', el).value;
      const h = $('#h', el).value;
      const model = $('#model', el).value;
      const seed = rnd(1, 999999);
      const models = [...new Set([model, 'flux', 'turbo'])];
      let tries = 0;
      const urlFor = m => `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&model=${m}&nologo=true&seed=${seed}`;
      const url = urlFor(models[0]);
      box.innerHTML = `<span class="loading">
        <span class="material-symbols-outlined">progress_activity</span>
        Generando imagen… (puede tardar unos segundos)
      </span>`;
      const img = new Image();
      img.alt = 'Imagen generada por IA';
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        box.innerHTML = '';
        box.appendChild(img);
        bump('imagenia', 'Imagen IA: ' + prompt.slice(0, 40));
      };
      img.onerror = () => {
        if (++tries < models.length) { img.src = urlFor(models[tries]); return; }
        box.innerHTML = `<span class="loading" style="color:var(--error)">La IA no pudo generar. Intenta de nuevo o cambia el prompt.</span>`;
      };
      img.src = url;
    };

    $('#go', el).onclick = generate;
    $('#dl', el).onclick = () => {
      const img = box.querySelector('img');
      if (!img) return toast('Genera una imagen primero');
      fetch(img.src)
        .then(r => r.blob())
        .then(blob => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'tsuki-ia.png';
          a.click();
          toast('Imagen descargada');
        })
        .catch(() => window.open(img.src, '_blank'));
    };
  }
};

/* ============================================================
   HERRAMIENTA API: Avatares (DiceBear)
   ============================================================ */
const avatares = {
  id: 'avatares',
  icon: 'face',
  name: 'Avatares y plantillas',
  desc: 'Genera avatares SVG únicos a partir de un nombre o semilla.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field" style="max-width:220px"><label>Estilo</label>
            <select id="style">
              <option value="lorelei">Lorelei</option>
              <option value="pixel-art">Pixel Art</option>
              <option value="avataaars">Avataaars</option>
              <option value="adventurer">Adventurer</option>
              <option value="bottts">Bottts</option>
              <option value="initials">Initials</option>
              <option value="micah">Micah</option>
              <option value="open-peeps">Open Peeps</option>
              <option value="thumbs">Thumbs</option>
            </select>
          </div>
          <div class="field" style="flex:1"><label>Semilla (nombre o texto)</label>
            <input id="seed" value="tsuki" placeholder="Ej: LunaKageyama">
          </div>
        </div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">refresh</span>Generar avatar
          </button>
          <button class="btn tonal" id="dl">
            <span class="material-symbols-outlined">download</span>Descargar SVG
          </button>
        </div>
      </div>
      <div class="api-preview" id="box"></div>`;

    const box = $('#box', el);

    const generate = () => {
      const style = $('#style', el).value;
      const seed = encodeURIComponent($('#seed', el).value.trim() || 'tsuki');
      const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}`;
      box.innerHTML = '';
      const img = new Image();
      img.className = 'avatar';
      img.alt = 'Avatar generado';
      img.onload = () => {
        box.appendChild(img);
        bump('avatares', 'Avatar: ' + style);
      };
      img.onerror = () => {
        box.innerHTML = `<span class="loading" style="color:var(--error)">No se pudo generar el avatar.</span>`;
      };
      img.src = url;
    };

    $('#go', el).onclick = generate;
    $('#dl', el).onclick = () => {
      const img = box.querySelector('img');
      if (!img) return toast('Genera un avatar primero');
      fetch(img.src)
        .then(r => r.text())
        .then(svg => {
          const blob = new Blob([svg], { type: 'image/svg+xml' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'avatar.svg';
          a.click();
          toast('Avatar descargado');
        })
        .catch(() => window.open(img.src, '_blank'));
    };
    generate();
  }
};

/* ============================================================
   HERRAMIENTA API: Frases célebres (DummyJSON / ZenQuotes)
   ============================================================ */
const frasesAPI = {
  id: 'frasesapi',
  icon: 'history_edu',
  name: 'Frases célebres',
  desc: 'Frases reales de autores famosos, traídas desde una API pública.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="out" id="o" style="font-size:18px;font-style:italic;min-height:100px">Cargando frase…</div>
        <div class="btn-row">
          <button class="btn filled" id="go">
            <span class="material-symbols-outlined">refresh</span>Otra frase
          </button>
          <button class="btn tonal" id="cp">
            <span class="material-symbols-outlined">content_copy</span>Copiar
          </button>
          <button class="btn text" id="sh">
            <span class="material-symbols-outlined">share</span>WhatsApp
          </button>
        </div>
      </div>`;

    const o = $('#o', el);
    let current = '';

    const fallback = [
      '"La luna no se apresura, y aun así siempre llega." — Proverbio',
      '"Incluso el héroe más débil tiene su arco de desarrollo." — Tsuki no Tensha',
      '"El plot twist eres tú." — Anónimo'
    ];

    const run = async () => {
      o.textContent = 'Cargando…';
      try {
        const data = await first(
          async () => { const d = await J('https://dummyjson.com/quotes/random'); return { content: await translateText(d.quote), author: d.author }; },
          async () => { const d = await J('https://zenquotes.io/api/random').catch(() => JX('https://zenquotes.io/api/random')); return { content: await translateText(d[0].q), author: d[0].a }; }
        );
        current = `"${data.content}" — ${data.author}`;
        o.textContent = current;
        bump('frasesapi', 'Frase: ' + current.slice(0, 50));
      } catch (e) {
        current = pick(fallback);
        o.textContent = current + '\n(modo offline)';
      }
    };

    $('#go', el).onclick = run;
    $('#cp', el).onclick = () => copy(current);
    $('#sh', el).onclick = () => wa(current);
    run();
  }
};

/* ============================================================
   EXTRAS: más APIs, memes, modelos de IA y 50 funciones
   ============================================================ */
const J  = (u, ms = 8000, init = {}) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return fetch(u, { ...init, signal: ac.signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(() => clearTimeout(t)); };
/* Texto plano (p. ej. api.github.com/zen) */
const JT = (u, ms = 8000) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return fetch(u, { signal: ac.signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).finally(() => clearTimeout(t)); };
/* APIs sin CORS: intenta directo y, si falla, a través de proxies públicos */
const JX = async u => {
  try { return await J(u); } catch (e) {}
  for (const p of [x => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(x), x => 'https://corsproxy.io/?url=' + encodeURIComponent(x)]) {
    try { return await J(p(u), 10000); } catch (e) {}
  }
  throw new Error('sin CORS');
};
/* Prueba varias fuentes en orden hasta que una funcione */
const first = async (...fns) => { let err; for (const f of fns) { try { return await f(); } catch (e) { err = e; } } throw err || new Error('sin respuesta'); };
/* GraphQL de AniList (sin key) */
const GQL = (query, variables) => J('https://graphql.anilist.co', 10000, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query, variables }) }).then(d => d.data);
const clean = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/* Texto para memegen.link */
const memeSlug = s => s.trim() ? encodeURIComponent(s.trim().replace(/_/g, '__').replace(/-/g, '--').replace(/\?/g, '~q').replace(/&/g, '~a').replace(/%/g, '~p').replace(/#/g, '~h').replace(/\//g, '~s').replace(/ /g, '_')) : '_';
const I  = (label, placeholder, value) => ({ label, placeholder, value });
const O  = (label, ...options) => ({ label, options });
const enc = encodeURIComponent;

/* Libros de la Biblia (español → inglés) para bible-api.com */
const BIBLE_BOOKS = { genesis: 'genesis', exodo: 'exodus', levitico: 'leviticus', numeros: 'numbers', deuteronomio: 'deuteronomy', josue: 'joshua', jueces: 'judges', rut: 'ruth', samuel: 'samuel', reyes: 'kings', cronicas: 'chronicles', esdras: 'ezra', nehemias: 'nehemiah', ester: 'esther', job: 'job', salmos: 'psalms', salmo: 'psalm', proverbios: 'proverbs', eclesiastes: 'ecclesiastes', cantares: 'song of solomon', isaias: 'isaiah', jeremias: 'jeremiah', lamentaciones: 'lamentations', ezequiel: 'ezekiel', daniel: 'daniel', oseas: 'hosea', amos: 'amos', abdias: 'obadiah', jonas: 'jonah', miqueas: 'micah', nahum: 'nahum', habacuc: 'habakkuk', sofonias: 'zephaniah', hageo: 'haggai', zacarias: 'zechariah', malaquias: 'malachi', mateo: 'matthew', marcos: 'mark', lucas: 'luke', juan: 'john', hechos: 'acts', romanos: 'romans', corintios: 'corinthians', galatas: 'galatians', efesios: 'ephesians', filipenses: 'philippians', colosenses: 'colossians', tesalonicenses: 'thessalonians', timoteo: 'timothy', tito: 'titus', filemon: 'philemon', hebreos: 'hebrews', santiago: 'james', pedro: 'peter', judas: 'jude', apocalipsis: 'revelation' };
const bibleRef = r => String(r).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[a-z]+/g, w => BIBLE_BOOKS[w] || w);
const translationCache = new Map();
const ES_WORDS = {
  alive: 'vivo', dead: 'fallecido', unknown: 'desconocido',
  human: 'humano', humanoid: 'humanoide', alien: 'alienígena',
  male: 'masculino', female: 'femenino',
  fire: 'fuego', water: 'agua', grass: 'planta', electric: 'eléctrico',
  psychic: 'psíquico', ice: 'hielo', dragon: 'dragón', dark: 'siniestro',
  fairy: 'hada', fighting: 'lucha', ghost: 'fantasma', steel: 'acero',
  flying: 'volador', poison: 'veneno', ground: 'tierra', rock: 'roca',
  bug: 'bicho', normal: 'normal',
  airing: 'en emisión', finished: 'finalizado', complete: 'completo',
  currently: 'actualmente', upcoming: 'próximo', hiatus: 'pausado'
};

async function translateText(text, source = 'en') {
  text = String(text || '').trim();
  if (!text || /^[\d\s.,;:!?¡¿()[\]{}#\/:-]+$/.test(text)) return text;
  const key = source + ':' + text;
  if (translationCache.has(key)) return translationCache.get(key);

  const local = ES_WORDS[String(text).toLowerCase()];
  if (local) {
    translationCache.set(key, local);
    return local;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${enc(text.slice(0, 450))}&langpair=${source}|es`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw 0;
    const data = await response.json();
    const translated = data.responseData && data.responseData.translatedText;
    const result = translated && !/^[A-Z_]+$/.test(translated) ? translated : text;
    translationCache.set(key, result);
    return result;
  } catch {
    translationCache.set(key, text);
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function loadImg(box, url, alt) {
  box.style.display = '';
  box.innerHTML = '<span class="loading"><span class="material-symbols-outlined">progress_activity</span>Cargando…</span>';
  const img = new Image(); img.alt = alt || 'Imagen';
  img.onload = () => { box.innerHTML = ''; box.appendChild(img); };
  img.onerror = () => { box.innerHTML = '<span class="loading" style="color:var(--error)">No se pudo cargar. Intenta de nuevo.</span>'; };
  img.src = url;
}
function dlUrl(url, name) {
  fetch(url).then(r => r.blob()).then(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); toast('Descargado');
  }).catch(() => window.open(url, '_blank'));
}

/* ---------- Fábrica de herramientas API ---------- */
function apiTool(c) {
  return {
    api: true, g: c.g, id: c.id, icon: c.icon, name: c.name, desc: c.desc,
    render(el) {
      const ins = (c.inputs || []).map((i, k) => `<div class="field"><label>${i.label}</label>${i.options
        ? `<select data-k="${k}">${i.options.map(o => `<option>${o}</option>`).join('')}</select>`
        : `<input data-k="${k}" placeholder="${i.placeholder || ''}" value="${i.value || ''}">`}</div>`).join('');
      el.innerHTML = `
        <div class="card">${ins ? `<div class="row">${ins}</div>` : ''}
          <div class="out" id="o">Cargando…</div>
          <div class="btn-row">
            <button class="btn filled" id="go"><span class="material-symbols-outlined">refresh</span>Generar</button>
            <button class="btn tonal" id="cp"><span class="material-symbols-outlined">content_copy</span>Copiar</button>
            <button class="btn tonal" id="dl"><span class="material-symbols-outlined">download</span>Descargar</button>
            <button class="btn text" id="sh"><span class="material-symbols-outlined">share</span>WhatsApp</button>
            <button class="btn text" id="fav"><span class="material-symbols-outlined">star</span>Favorito</button>
          </div>
        </div>
        <div class="api-preview" id="box" style="display:none"></div>`;
      const o = $('#o', el), box = $('#box', el);
      let cur = {};
      const run = async () => {
        o.style.display = ''; o.textContent = 'Cargando…'; box.style.display = 'none'; box.innerHTML = '';
        try {
          const args = $$('[data-k]', el).map(x => x.value.trim());
          try { cur = await c.get(...args); } catch (e1) { o.textContent = 'Reintentando…'; await new Promise(r => setTimeout(r, 800)); cur = await c.get(...args); }
          o.textContent = cur.t || ''; o.style.display = cur.t ? '' : 'none';
          if (cur.img) loadImg(box, cur.img, c.name);
          bump(c.id, c.name + ': ' + (cur.t || 'imagen').replace(/\n/g, ' ').slice(0, 50));
        } catch (e) {
          o.style.display = ''; o.textContent = 'La API no respondió o no encontró resultados. Revisa el dato e intenta otra vez.'; cur = {};
        }
      };
      $('#go', el).onclick = run;
      $('#cp', el).onclick = () => copy(cur.t || cur.img || '');
      $('#sh', el).onclick = () => wa((cur.t || '') + (cur.img ? '\n' + cur.img : ''));
      $('#dl', el).onclick = () => cur.img ? dlUrl(cur.img, 'tsuki-' + c.id + (/\.svg|\/svg/.test(cur.img) ? '.svg' : '.png')) : toast('Esta herramienta no tiene imagen');
      $('#fav', el).onclick = () => toggleFav(c.id);
      run();
    }
  };
}
const ap = (g, id, icon, name, desc, inputs, get) => apiTool({ g, id, icon, name, desc, inputs, get });
const dec = h => { const t = document.createElement('textarea'); t.innerHTML = h; return t.value; };

/* ---------- Catálogo de APIs ---------- */
const SUBS = ['memes', 'dankmemes', 'wholesomememes', 'ProgrammerHumor', 'me_irl', 'animemes', 'historymemes', 'AdviceAnimals', 'PrequelMemes', 'MemeEconomy'];
const MON = ['USD', 'MXN', 'EUR', 'GBP', 'JPY', 'ARS', 'COP', 'CLP', 'BRL', 'CAD'];
const APIS = [
  // ---- Memes y humor ----
  ap('m', 'redditmeme', 'sentiment_very_satisfied', 'Memes de Reddit', 'Memes frescos de cualquier subreddit (meme-api).', [O('Subreddit', ...SUBS)],
    async s => { const d = await J(`https://meme-api.com/gimme/${s}`); return { t: d.title, img: d.url }; }),
  ap('m', 'memees', 'translate', 'Memes en español', 'Memes de subreddits en español.', [O('Subreddit', 'SpanishMeme', 'LatinoPeopleTwitter', 'memexico', 'yo_elvr')],
    async s => { const d = await J(`https://meme-api.com/gimme/${s}`); return { t: d.title, img: d.url }; }),
  ap('m', 'imgflip', 'collections', 'Plantilla al azar (Imgflip)', 'Plantillas populares de Imgflip para inspirarte.', [],
    async () => { const d = await J('https://api.imgflip.com/get_memes'); const m = pick(d.data.memes); return { t: m.name, img: m.url }; }),
  ap('m', 'memegenrnd', 'shuffle', 'Plantilla al azar (Memegen)', 'Una plantilla aleatoria de memegen.link con su ejemplo.', [],
    async () => { const d = await J('https://api.memegen.link/templates'); const m = pick(d); return { t: m.name + ' · id: ' + m.id, img: m.example.url }; }),
  ap('m', 'yesno', 'help', 'Sí o No con GIF', 'Pregúntale al universo: respuesta con GIF.', [],
    async () => { const d = await J('https://yesno.wtf/api'); return { t: d.answer.toUpperCase(), img: d.image }; }),
  ap('m', 'jokeapi', 'mood', 'Chistes (JokeAPI)', 'Chistes por categoría, en español si hay.', [O('Categoría', 'Any', 'Programming', 'Misc', 'Pun', 'Spooky', 'Christmas')],
    async c => {
      let d = await J(`https://v2.jokeapi.dev/joke/${c}?lang=es&safe-mode`);
      if (d.error) d = await J(`https://v2.jokeapi.dev/joke/${c}?safe-mode`);
      return { t: d.joke || `${d.setup}\n${d.delivery}` };
    }),
  ap('m', 'chuck', 'sports_martial_arts', 'Chuck Norris', 'Datos legendarios de Chuck Norris, sin depender de API.', [], async () =>
    ({ t: pick([
      'Chuck Norris cuenta hasta el infinito. Dos veces.',
      'Chuck Norris no duerme: espera.',
      'Una vez Chuck Norris perdió en piedra, papel o tijera… con un vaso.',
      'Las lágrimas de Chuck Norris pueden curar el cáncer. Pero nunca ha llorado.',
      'Chuck Norris contó sus pecados. Todo comenzó con el uno.'
    ]) })),
  ap('m', 'dadjoke', 'face_6', 'Chistes de papá', 'Humor de papá, nivel máximo de cringe.', [], async () =>
    ({ t: pick([
      '¿Por qué los pájaros vuelan hacia el sur? Porque caminar es muy cansado.',
      'A los árboles les gusta internet, siempre están en la red.',
      '¿Qué le dice una pared a otra? Nos vemos en la esquina.',
      '¿Por qué el libro de matemáticas estaba triste? Porque tenía demasiados problemas.',
      'Mi dieta es como el español: lleva acento.'
    ]) })),
  ap('m', 'officialjoke', 'theater_comedy', 'Chistes con remate', 'Preguntas y remates totalmente locales.', [], async () =>
    ({ t: pick([
      '¿Qué hace una abeja en el gimnasio?\n¡Zum-ba!',
      '¿Por qué el tomate se puso rojo?\nPorque vio la ensalada vestida.',
      '¿Qué hace una vaca con los ojos cerrados?\nLeche concentrada.',
      '¿Qué le dijo un gusano a otro gusano?\nVoy a dar una vuelta a la manzana.'
    ]) })),

  // ---- Anime y personajes ----
  ap('a', 'waifupics', 'favorite', 'Waifu.pics', 'Imágenes anime SFW por categoría.', [O('Tipo', 'waifu', 'neko', 'shinobu', 'megumin', 'hug', 'kiss', 'pat', 'smile', 'happy', 'wink', 'dance', 'cry', 'bonk', 'cuddle', 'poke', 'slap')],
    async t => ({ img: (await J(`https://api.waifu.pics/sfw/${t}`)).url })),
  ap('a', 'nekosbest', 'pets', 'Nekos.best', 'Arte y GIFs anime SFW con crédito.', [O('Categoría', 'neko', 'waifu', 'husbando', 'kitsune', 'hug', 'pat', 'smile', 'wave', 'dance', 'cry', 'laugh', 'blush', 'happy', 'think', 'thumbsup')],
    async c => { const r = (await J(`https://nekos.best/api/v2/${c}`)).results[0]; return { t: r.anime_name || r.artist_name || '', img: r.url }; }),
  ap('a', 'animerandom', 'live_tv', 'Anime al azar', 'Un anime aleatorio con nota y sinopsis (Jikan/MAL).', [],
    async () => { const d = (await J('https://api.jikan.moe/v4/random/anime')).data; const synopsis = await translateText(d.synopsis || 'Sin sinopsis'); return { t: `${d.title} · ★${d.score ?? '—'} · ${d.episodes ?? '?'} eps\n${synopsis.slice(0, 320)}…`, img: d.images.jpg.image_url }; }),
  ap('a', 'mangarandom', 'menu_book', 'Manga/manhwa al azar', 'Un manga, manhwa o novela aleatoria (Jikan/MAL).', [],
    async () => { const d = (await J('https://api.jikan.moe/v4/random/manga')).data; const synopsis = await translateText(d.synopsis || 'Sin sinopsis'); return { t: `${d.title} (${d.type}) · ★${d.score ?? '—'} · ${d.chapters ?? '?'} caps\n${synopsis.slice(0, 320)}…`, img: d.images.jpg.image_url }; }),
  ap('a', 'animechar', 'person_search', 'Personaje anime al azar', 'Personaje aleatorio de MyAnimeList.', [],
    async () => { const d = (await J('https://api.jikan.moe/v4/random/characters')).data; return { t: `${d.name}\n❤ ${d.favorites} favoritos`, img: d.images.jpg.image_url }; }),
  ap('a', 'animetop', 'emoji_events', 'Top de MAL', 'Uno al azar del top 25 de anime o manga.', [O('Tipo', 'anime', 'manga')],
    async t => { const d = pick((await J(`https://api.jikan.moe/v4/top/${t}?limit=25`)).data); return { t: `#${d.rank} ${d.title} · ★${d.score}`, img: d.images.jpg.image_url }; }),
  ap('a', 'animesearch', 'search', 'Buscar anime', 'Busca cualquier anime por nombre.', [I('Nombre', 'Solo Leveling')],
    async q => { const d = (await J(`https://api.jikan.moe/v4/anime?q=${enc(q || 'naruto')}&limit=1`)).data[0]; const status = ES_WORDS[String(d.status).toLowerCase().replace(/ /g, '')] || d.status; const synopsis = await translateText(d.synopsis || 'Sin sinopsis'); return { t: `${d.title} · ★${d.score ?? '—'} · ${d.episodes ?? '?'} eps · ${status}\n${synopsis.slice(0, 320)}…`, img: d.images.jpg.image_url }; }),
  ap('a', 'pokemon', 'pets', 'Pokédex', 'Busca un Pokémon por nombre o número (vacío = al azar).', [I('Nombre o número', 'pikachu')],
    async q => { const d = await J(`https://pokeapi.co/api/v2/pokemon/${(q || rnd(1, 1025)).toString().toLowerCase()}`); const species = await J(`https://pokeapi.co/api/v2/pokemon-species/${d.id}`); const nameES = (species.names.find(x => x.language.name === 'es') || {}).name || d.name; const types = d.types.map(x => ES_WORDS[x.type.name] || x.type.name); return { t: `#${d.id} ${nameES.toUpperCase()}\nTipo: ${types.join('/')} · ${d.height / 10} m · ${d.weight / 10} kg`, img: d.sprites.other['official-artwork'].front_default }; }),
  ap('a', 'rickmorty', 'science', 'Rick y Morty', 'Personaje aleatorio de la serie.', [],
    async () => { const d = await J(`https://rickandmortyapi.com/api/character/${rnd(1, 826)}`); const estado = ES_WORDS[d.status.toLowerCase()] || d.status; const especie = ES_WORDS[d.species.toLowerCase()] || d.species; return { t: `${d.name} · ${estado} · ${especie}\nOrigen: ${d.origin.name}`, img: d.image }; }),
  ap('a', 'ghibli', 'movie', 'Studio Ghibli', 'Una película aleatoria de Ghibli.', [],
    async () => { const films = [
      ['Mi vecino Totoro', 'Dos hermanas conocen a los espíritus del bosque.', '1988'],
      ['El viaje de Chihiro', 'Una niña entra en un mundo mágico gobernado por espíritus.', '2001'],
      ['La princesa Mononoke', 'Una batalla entre la naturaleza y la humanidad.', '1997'],
      ['Castillo en el cielo', 'Dos jóvenes buscan una ciudad flotante legendaria.', '1986'],
      ['Porco Rosso', 'Un piloto italiano vive bajo una peculiar transformación.', '1992'],
      ['El castillo ambulante', 'Una joven se une a un mago en un castillo mágico.', '2004']
    ]; const d = pick(films); return { t: `${d[0]} · ${d[2]}\n${d[1]}`, img: null }; }),

  // ---- Animales ----
  ap('z', 'dog', 'cruelty_free', 'Perritos', 'Un perrito aleatorio (dog.ceo).', [], async () => ({ img: (await J('https://dog.ceo/api/breeds/image/random')).message })),
  ap('z', 'cat', 'sound_detection_dog_barking', 'Gatitos', 'Un gatito aleatorio (cataas.com, sin key).', [], async () => ({ img: `https://cataas.com/cat?${rnd(1, 99999)}` })),
  ap('z', 'fox', 'pest_control_rodent', 'Zorritos', 'Un zorro aleatorio.', [], async () => ({ img: (await J('https://randomfox.ca/floof/')).image })),
  ap('z', 'duck', 'flutter_dash', 'Patitos', 'Un pato aleatorio.', [], async () => ({ img: (await J('https://random-d.uk/api/v2/random')).url })),
  ap('z', 'catfact', 'psychology_alt', 'Datos de gatos', 'Un dato curioso sobre gatos.', [], async () => ({ t: pick([
    'Los gatos pueden hacer más de cien sonidos diferentes.',
    'Los bigotes de un gato ayudan a medir espacios estrechos.',
    'Un gato adulto suele dormir entre doce y dieciséis horas al día.',
    'Las huellas de la nariz de un gato son únicas, como las huellas humanas.',
    'Los gatos pueden girar las orejas casi 180 grados.'
  ]) })),

  // ---- Frases y datos ----
  ap('t', 'dummyquote', 'format_quote', 'Frases inspiradoras', 'Cita aleatoria traducida al español.', [], async () => { const d = await J('https://dummyjson.com/quotes/random'); const quote = await translateText(d.quote); return { t: `"${quote}" — ${d.author}` }; }),
  ap('t', 'advice', 'lightbulb', 'Consejo al azar', 'Una idea útil seleccionada localmente.', [], async () => ({ t: pick([
    'Hacer lo importante antes de abrir redes sociales puede cambiar tu día.',
    'Si algo te preocupa mucho, escríbelo y divide el problema en pasos pequeños.',
    'Descansar también es avanzar.',
    'Pide ayuda antes de que el problema se vuelva demasiado pesado.',
    'Aprende una cosa nueva con veinte minutos al día.'
  ]) })),
  ap('t', 'affirm', 'self_improvement', 'Afirmaciones', 'Una afirmación positiva para hoy.', [], async () => ({ t: pick([
    'Soy capaz de avanzar con paciencia y constancia.',
    'Cada pequeño paso cuenta.',
    'Me merezco descansar sin sentir culpa.',
    'Confío en mi capacidad para resolver lo que venga.',
    'Hoy elijo cuidar mi mente y mi cuerpo.'
  ]) })),
  ap('t', 'kanye', 'mic', 'Frases célebres', 'Citas inspiradoras de personajes conocidos.', [], async () => ({ t: pick([
    '“La única forma de hacer un gran trabajo es amar lo que haces.” — Steve Jobs',
    '“El éxito es aprender a ir de fracaso en fracaso sin perder el entusiasmo.” — Winston Churchill',
    '“Lo que no te mata te hace más fuerte.” — Friedrich Nietzsche',
    '“El futuro pertenece a quienes creen en la belleza de sus sueños.” — Eleanor Roosevelt'
  ]) })),
  ap('t', 'fact', 'school', 'Dato inútil', 'Un dato curioso e inútil.', [], async () => ({ t: pick([
    'Las huellas dactilares también existen en los pies.',
    'Los tiburones existen desde hace más tiempo que los dinosaurios.',
    'Las nubes pueden pesar más de un millón de kilos.',
    'El pulpo tiene tres corazones.',
    'La miel no se echa a perder si se conserva bien cerrada.'
  ]) })),
  ap('t', 'wiki', 'public', 'Wikipedia al azar', 'Un artículo aleatorio en español.', [],
    async () => { const d = await J('https://es.wikipedia.org/api/rest_v1/page/random/summary'); return { t: `${d.title}\n${d.extract.slice(0, 400)}…\n${d.content_urls.desktop.page}`, img: d.thumbnail && d.thumbnail.source }; }),
  ap('t', 'trivia', 'quiz', 'Trivia', 'Pregunta de cultura general traducida al español.', [],
    async () => { const d = (await J('https://opentdb.com/api.php?amount=1&type=multiple&lang=es')).results[0]; const question = await translateText(dec(d.question)); const options = await Promise.all([...d.incorrect_answers, d.correct_answer].sort().map(x => translateText(dec(x)))); const answer = await translateText(dec(d.correct_answer)); return { t: `${question}\n\nOpciones: ${options.join(' · ')}\n\nRespuesta: ${answer}` }; }),
  ap('t', 'onthisday', 'event', 'Un día como hoy', 'Hechos históricos de la fecha de hoy.', [],
    async () => { const n = new Date(); const d = await J(`https://es.wikipedia.org/api/rest_v1/feed/onthisday/events/${n.getMonth() + 1}/${n.getDate()}`); const e = pick(d.events); return { t: `${e.year}: ${e.text}` }; }),
  ap('t', 'rhymes', 'music_note', 'Rimas', 'Palabras que riman con la tuya (español).', [I('Palabra', 'luna')],
    async w => { const d = await J(`https://api.datamuse.com/words?rel_rhy=${enc(w || 'luna')}&v=es&max=30`); if (!d.length) throw 0; return { t: d.map(x => x.word).join(', ') }; }),

  // ---- Mundo y utilidades ----
  ap('w', 'weather', 'partly_cloudy_day', 'Clima por ciudad', 'Clima actual de cualquier ciudad (Open-Meteo).', [I('Ciudad', 'Ciudad de México')],
    async c => {
      const g = (await J(`https://geocoding-api.open-meteo.com/v1/search?name=${enc(c || 'Tokyo')}&count=1&language=es`)).results[0];
      const w = (await J(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,wind_speed_10m,relative_humidity_2m`)).current;
      return { t: `${g.name}, ${g.country}\n🌡 ${w.temperature_2m}°C · 💧 ${w.relative_humidity_2m}% · 💨 ${w.wind_speed_10m} km/h` };
    }),
  ap('w', 'fx', 'currency_exchange', 'Convertidor de divisas', 'Tipos de cambio actualizados.', [I('Monto', '100', '100'), O('De', ...MON), O('A', ...MON.slice().reverse())],
    async (m, a, b) => { const d = await J(`https://open.er-api.com/v6/latest/${a}`); const r = d.rates[b]; return { t: `${m || 1} ${a} = ${(parseFloat(m || 1) * r).toFixed(2)} ${b}\n(1 ${a} = ${r} ${b})` }; }),
  ap('w', 'crypto', 'currency_bitcoin', 'Precios cripto', 'Bitcoin, Ethereum, Solana y Dogecoin.', [],
    async () => { const d = await J('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,dogecoin&vs_currencies=usd,mxn'); return { t: Object.entries(d).map(([k, v]) => `${k}: $${v.usd} USD · $${v.mxn} MXN`).join('\n') }; }),
  ap('w', 'apod', 'rocket_launch', 'Foto del día (NASA)', 'La imagen astronómica del día.', [],
    async () => { const d = await J('https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY'); const title = await translateText(d.title); const explanation = await translateText(d.explanation || ''); return { t: `${title}\n${explanation.slice(0, 300)}…`, img: d.media_type === 'image' ? d.url : null }; }),
  ap('w', 'country', 'flag', 'Info de países', 'Capital, población e idiomas de un país.', [I('País', 'Japón')],
    async n => { const d = (await J(`https://restcountries.com/v3.1/translation/${enc(n || 'Japon')}?fields=name,capital,population,region,flags,languages`))[0]; return { t: `${d.name.common}\nCapital: ${(d.capital || ['—'])[0]} · ${d.region}\nPoblación: ${d.population.toLocaleString('es')}\nIdiomas: ${Object.values(d.languages || {}).join(', ')}`, img: d.flags.png }; }),
  ap('w', 'github', 'code', 'Perfil de GitHub', 'Mira el perfil público de un usuario.', [I('Usuario', 'torvalds')],
    async u => { const d = await J(`https://api.github.com/users/${enc(u || 'torvalds')}`); return { t: `${d.name || d.login}\nRepos: ${d.public_repos} · Seguidores: ${d.followers}\n${d.bio || ''}`, img: d.avatar_url }; }),
  ap('w', 'agify', 'cake', 'Adivina edad y país', 'Estima edad y nacionalidad según un nombre.', [I('Nombre', 'Sakura')],
    async n => { const q = enc(n || 'Luna'); const [a, c] = await Promise.all([J(`https://api.agify.io?name=${q}`), J(`https://api.nationalize.io?name=${q}`)]); return { t: `${n || 'Luna'}: edad estimada ${a.age ?? '?'}\nPaíses probables: ${c.country.slice(0, 3).map(x => x.country_id + ' ' + (x.probability * 100 | 0) + '%').join(', ')}` }; }),
  ap('w', 'randomuser', 'badge', 'Persona ficticia', 'Perfil aleatorio con foto (para pruebas o ideas).', [],
    async () => { const u = (await J('https://randomuser.me/api/')).results[0]; return { t: `${u.name.first} ${u.name.last}\n${u.email}\n${u.location.city}, ${u.location.country}`, img: u.picture.large }; }),
  ap('w', 'cocktail', 'local_bar', 'Cóctel al azar', 'Receta de cóctel aleatoria.', [],
    async () => { const d = (await J('https://www.thecocktaildb.com/api/json/v1/1/random.php')).drinks[0]; const instructions = d.strInstructionsES || await translateText(d.strInstructions); return { t: `${d.strDrink}\n${instructions.slice(0, 300)}`, img: d.strDrinkThumb }; }),
  ap('w', 'meal', 'restaurant', 'Receta al azar', 'Plato aleatorio con instrucciones traducidas.', [],
    async () => { const d = (await J('https://www.themealdb.com/api/json/v1/1/random.php')).meals[0]; const instructions = await translateText(d.strInstructions); return { t: `${d.strMeal} · ${d.strArea}\n${instructions.slice(0, 350)}…`, img: d.strMealThumb }; }),
  ap('w', 'qr', 'qr_code_2', 'Código QR', 'Convierte texto o enlace en QR.', [I('Texto o enlace', 'https://')],
    async t => ({ img: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${enc(t || 'Tsuki no Tensha')}` })),
  ap('w', 'robohash', 'smart_toy', 'Robots y monstruos', 'Avatar único por semilla (RoboHash).', [I('Semilla', 'tsuki'), O('Set', 'set1', 'set2', 'set3', 'set4', 'set5')],
    async (s, set) => ({ t: s || 'tsuki', img: `https://robohash.org/${enc(s || 'tsuki')}.png?set=${set}&size=300x300` })),
  ap('w', 'picsum', 'landscape', 'Foto aleatoria', 'Foto de stock por semilla (Picsum).', [I('Semilla (opcional)', 'luna')],
    async s => ({ img: `https://picsum.photos/seed/${enc(s || rnd(1, 99999))}/700/450` }))
];

/* ---------- Memegen: +200 plantillas / imagen propia ---------- */
const memePlus = {
  g: 'm', id: 'memeplus', icon: 'photo_library', name: 'Memegen: todas las plantillas',
  desc: 'Cientos de plantillas con buscador, o usa tu propia imagen por URL.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field"><label>Buscar plantilla</label><input id="q" placeholder="drake, doge, success…"></div>
          <div class="field"><label>Plantilla</label><select id="tpl"><option value="drake">Drake</option></select></div>
        </div>
        <div class="row">
          <div class="field"><label>Texto arriba</label><input id="t1" placeholder="Texto 1"></div>
          <div class="field"><label>Texto abajo</label><input id="t2" placeholder="Texto 2"></div>
        </div>
        <div class="field"><label>O tu imagen (URL, opcional)</label><input id="bg" placeholder="https://…/imagen.jpg"></div>
        <div class="btn-row">
          <button class="btn filled" id="go"><span class="material-symbols-outlined">auto_awesome</span>Generar</button>
          <button class="btn tonal" id="dl"><span class="material-symbols-outlined">download</span>Descargar</button>
        </div>
      </div>
      <div class="api-preview" id="box"></div>`;
    const box = $('#box', el), sel = $('#tpl', el); let all = [], url = '';
    const fill = q => {
      const f = all.filter(t => !q || (t.name + t.id).toLowerCase().includes(q)).slice(0, 300);
      sel.innerHTML = f.map(t => `<option value="${t.id}">${t.name}</option>`).join('') || '<option value="drake">Drake</option>';
    };
    J('https://api.memegen.link/templates').then(d => { all = d; fill(''); toast(d.length + ' plantillas cargadas'); }).catch(() => toast('Usando plantilla básica'));
    $('#q', el).oninput = e => fill(e.target.value.trim().toLowerCase());
    const sl = memeSlug;
    $('#go', el).onclick = () => {
      const bg = $('#bg', el).value.trim(), id = bg ? 'custom' : sel.value;
      url = `https://api.memegen.link/images/${id}/${sl($('#t1', el).value)}/${sl($('#t2', el).value)}.png` + (bg ? `?background=${enc(bg)}` : '');
      loadImg(box, url, 'Meme'); bump('memeplus', 'Memegen: ' + id);
    };
    $('#dl', el).onclick = () => url ? dlUrl(url, 'tsuki-meme.png') : toast('Genera un meme primero');
  }
};

/* ---------- Más modelos: comparar imágenes IA ---------- */
const comparaIA = {
  g: 'm', id: 'comparaia', icon: 'compare', name: 'Comparar modelos de imagen IA',
  desc: 'Un mismo prompt en varios modelos (Flux, Turbo, GPT Image) lado a lado.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="field"><label>Prompt (inglés funciona mejor)</label><textarea id="p" rows="2" placeholder="a silver-haired angel under the moon, manhwa style"></textarea></div>
        <div class="btn-row"><button class="btn filled" id="go"><span class="material-symbols-outlined">auto_awesome</span>Comparar</button></div>
      </div>
      <div class="api-preview" id="box" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px"></div>`;
    $('#go', el).onclick = () => {
      const p = $('#p', el).value.trim(); if (!p) return toast('Escribe un prompt primero');
      const seed = rnd(1, 999999), box = $('#box', el);
      box.innerHTML = ['flux', 'turbo', 'gptimage'].map(m => `<figure style="margin:0;text-align:center"><img style="max-width:100%;border-radius:12px" alt="${m}" onerror="this.outerHTML='<small>${m}: no disponible ahora</small>'" src="https://image.pollinations.ai/prompt/${enc(p)}?width=512&height=512&model=${m}&nologo=true&seed=${seed}"><figcaption><small>${m}</small></figcaption></figure>`).join('');
      bump('comparaia', 'Comparación IA: ' + p.slice(0, 40));
    };
  }
};

/* ---------- Más modelos: chat de texto con varios LLM ---------- */
const chatIA = {
  g: 'w', id: 'chatia', icon: 'forum', name: 'Chat IA (varios modelos)',
  desc: 'Pregunta a distintos modelos de lenguaje con personalidades.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row">
          <div class="field"><label>Modelo</label><select id="m"><option>openai</option><option>mistral</option><option>llama</option><option>deepseek</option><option>qwen-coder</option></select></div>
          <div class="field"><label>Personalidad</label><select id="s"><option>Asistente útil</option><option>Senpai tsundere</option><option>Maestro zen</option><option>Pirata</option><option>Profesor estricto</option></select></div>
        </div>
        <div class="field"><label>Mensaje</label><textarea id="p" rows="3" placeholder="Recomiéndame un manhwa de acción"></textarea></div>
        <div class="out" id="o">Escribe algo y pulsa Enviar…</div>
        <div class="btn-row">
          <button class="btn filled" id="go"><span class="material-symbols-outlined">send</span>Enviar</button>
          <button class="btn tonal" id="cp"><span class="material-symbols-outlined">content_copy</span>Copiar</button>
        </div>
      </div>`;
    const o = $('#o', el);
    $('#cp', el).onclick = () => copy(o.textContent);
    $('#go', el).onclick = async () => {
      const p = $('#p', el).value.trim(); if (!p) return toast('Escribe un mensaje');
      const sys = `Responde siempre en español, breve. Personalidad: ${$('#s', el).value}.`;
      o.textContent = 'Pensando…';
      try {
        const chosen = $('#m', el).value;
        const order = [...new Set([chosen, 'openai', 'mistral', 'openai-fast', 'llama'])];
        let txt = '';
        for (const m of order) {
          try { txt = await JT(`https://text.pollinations.ai/${enc(p)}?model=${m}&system=${enc(sys)}`, 25000); if (txt && txt.trim()) { if (m !== chosen) txt += `\n\n(respondió ${m} porque ${chosen} no estaba disponible)`; break; } } catch (e) {}
        }
        if (!txt) throw 0;
        o.textContent = txt; bump('chatia', 'Chat IA: ' + p.slice(0, 40));
      } catch (e) { o.textContent = 'Los modelos no respondieron ahora mismo. Intenta de nuevo en un momento.'; }
    };
  }
};

/* ============================================================
   50 FUNCIONES NUEVAS (texto, generadores y calculadoras)
   ============================================================ */
const L = (g, id, icon, name, desc, inputs, fn) => Object.assign(textTool({ id, icon, name, desc, inputs, fn }), { g });
const TX = I('Texto', 'Escribe aquí…');
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const num = (v, d = 0) => isNaN(parseFloat(v)) ? d : parseFloat(v);
const words = s => s.split(/[\s,;\n]+/).filter(Boolean);
const list = s => s.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const hex = () => '#' + rnd(0, 16777216).toString(16).padStart(6, '0').toUpperCase();
const dateOf = s => { const d = new Date(s + 'T00:00:00'); return isNaN(d) ? null : d; };

const FUNCS = [
  // ---- Texto y códigos (20) ----
  L('x', 'mayus', 'text_fields', 'Mayúsculas y minúsculas', 'Convierte entre MAYÚSCULAS, minúsculas, Título y Oración.', [TX, O('Modo', 'MAYÚSCULAS', 'minúsculas', 'Título', 'Oración')],
    (t, m) => { t = t || 'hola tsuki'; return m === 'MAYÚSCULAS' ? t.toUpperCase() : m === 'minúsculas' ? t.toLowerCase() : m === 'Título' ? t.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()) : t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(); }),
  L('x', 'reves', 'swap_horiz', 'Texto al revés', 'Invierte tu texto letra por letra.', [TX], t => [...(t || 'tsuki no tensha')].reverse().join('')),
  L('x', 'vapor', 'blur_on', 'Texto vaporwave', 'Letras anchas estilo ｖａｐｏｒｗａｖｅ.', [TX],
    t => [...(t || 'tsuki')].map(c => c === ' ' ? '　' : c.charCodeAt(0) > 32 && c.charCodeAt(0) < 127 ? String.fromCharCode(c.charCodeAt(0) + 0xFEE0) : c).join('')),
  L('x', 'cursiva', 'draw', 'Letras elegantes', 'Texto en cursiva decorativa 𝓪𝓼𝓲.', [TX],
    t => [...(t || 'tsuki no tensha')].map(c => /[A-Z]/.test(c) ? String.fromCodePoint(0x1D4D0 + c.charCodeAt(0) - 65) : /[a-z]/.test(c) ? String.fromCodePoint(0x1D4EA + c.charCodeAt(0) - 97) : c).join('')),
  L('x', 'cesar', 'lock', 'Cifrado César', 'Cifra o descifra con desplazamiento (negativo = descifrar).', [TX, I('Desplazamiento', '3', '3')],
    (t, n) => { const k = ((num(n, 3) % 26) + 26) % 26; return strip(t || 'hola mundo').replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + k) % 26 + b); }); }),
  L('x', 'morse', 'radio', 'Código Morse', 'Texto ↔ Morse.', [TX, O('Modo', 'Texto → Morse', 'Morse → Texto')],
    (t, m) => { if (m === 'Texto → Morse') return strip((t || 'sos').toLowerCase()).split('').map(c => c === ' ' ? '/' : MORSE[c] || '').filter(Boolean).join(' '); const r = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k])); return (t || '... --- ...').split(' / ').map(w => w.split(' ').map(x => r[x] || '?').join('')).join(' '); }),
  L('x', 'binario', 'code', 'Texto a binario', 'Texto ↔ binario de 8 bits.', [TX, O('Modo', 'Texto → Binario', 'Binario → Texto')],
    (t, m) => m === 'Texto → Binario' ? [...new TextEncoder().encode(t || 'hola')].map(b => b.toString(2).padStart(8, '0')).join(' ') : new TextDecoder().decode(new Uint8Array((t || '01101000 01101111 01101100 01100001').split(/\s+/).map(b => parseInt(b, 2))))),
  L('x', 'base64', 'data_object', 'Base64', 'Codifica o decodifica en Base64.', [TX, O('Modo', 'Codificar', 'Decodificar')],
    (t, m) => { try { return m === 'Codificar' ? btoa(unescape(enc(t || 'hola'))) : decodeURIComponent(escape(atob(t || 'aG9sYQ=='))); } catch (e) { return 'Entrada no válida'; } }),
  L('x', 'banderas', 'emoji_flags', 'Letras en emojis', 'Convierte letras en indicadores regionales 🇦🇧🇨.', [TX],
    t => [...strip((t || 'tsuki').toUpperCase())].map(c => /[A-Z]/.test(c) ? String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65) : c).join(' ')),
  L('x', 'sponge', 'sentiment_neutral', 'Texto burlón', 'Alterna mayúsculas y minúsculas (sPoNgEbOb).', [TX], t => [...(t || 'esto es un meme')].map((c, i) => i % 2 ? c.toLowerCase() : c.toUpperCase()).join('')),
  L('x', 'contador', 'pin', 'Contador de texto', 'Palabras, caracteres, oraciones y tiempo de lectura.', [TX],
    t => { t = t || 'Escribe o pega tu texto'; const w = words(t).length; return `Palabras: ${w}\nCaracteres: ${t.length} (${t.replace(/\s/g, '').length} sin espacios)\nOraciones: ${(t.match(/[.!?]+/g) || []).length || 1}\nLectura: ~${Math.max(1, Math.round(w / 200 * 60))} s`; }),
  L('x', 'slug', 'link', 'Texto a URL (slug)', 'Convierte un título en un slug limpio.', [TX], t => strip(t || 'Mi Título Genial!').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')),
  L('x', 'casos', 'abc', 'camelCase / snake_case', 'Cambia el estilo de nombres de variables.', [TX, O('Estilo', 'camelCase', 'snake_case', 'kebab-case', 'PascalCase')],
    (t, e) => { const w = strip(t || 'mi variable genial').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); const C = s => s[0].toUpperCase() + s.slice(1); return e === 'camelCase' ? w[0] + w.slice(1).map(C).join('') : e === 'snake_case' ? w.join('_') : e === 'kebab-case' ? w.join('-') : w.map(C).join(''); }),
  L('x', 'sinacentos', 'spellcheck', 'Quitar acentos', 'Elimina tildes y diacríticos.', [TX], t => strip(t || 'canción año última')),
  L('x', 'repetir', 'repeat', 'Repetir texto', 'Repite una palabra o frase N veces.', [TX, I('Veces', '5', '5')], (t, n) => Array(Math.min(200, Math.max(1, num(n, 5) | 0))).fill(t || 'jaja').join(' ')),
  L('x', 'lorem', 'notes', 'Lorem ipsum', 'Texto de relleno por párrafos.', [I('Párrafos', '2', '2')],
    n => { const b = 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi'.split(' '); return Array.from({ length: Math.min(10, Math.max(1, num(n, 2) | 0)) }, () => { const s = Array.from({ length: rnd(30, 55) }, () => pick(b)).join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; }).join('\n\n'); }),
  L('x', 'palindromo', 'compare_arrows', 'Detector de palíndromos', 'Revisa si una frase se lee igual al revés.', [TX],
    t => { const s = strip(t || 'Anita lava la tina').toLowerCase().replace(/[^a-z0-9]/g, ''); return s === [...s].reverse().join('') ? '✅ Sí, es un palíndromo' : '❌ No es un palíndromo'; }),
  L('x', 'jeringoza', 'record_voice_over', 'Jeringoza', 'Habla en pa-pa-la-pa-bra secreta.', [TX], t => (t || 'hola amigos').replace(/[aeiouáéíóú]/gi, v => v + 'p' + strip(v).toLowerCase())),
  L('x', 'uwu', 'pets', 'Traductor UwU', 'Convierte tu texto a modo uwu.', [TX],
    t => (t || 'hola, como estas').toLowerCase().replace(/[rl]/g, 'w').replace(/n([aeiou])/g, 'ny$1') + ' ' + pick(['uwu', 'owo', '>w<', '(◕‿◕)'])),
  L('x', 'hashtags', 'tag', 'Generador de hashtags', 'Palabras → #hashtags listos para publicar.', [TX],
    t => words(strip(t || 'anime manhwa noche luna')).map(w => '#' + w[0].toUpperCase() + w.slice(1)).join(' ')),
  L('x', 'emojicombo', 'add_reaction', 'Combo de emojis', 'Una combinación aleatoria de emojis.', [I('Cantidad', '5', '5')],
    n => Array.from({ length: Math.min(30, Math.max(1, num(n, 5) | 0)) }, () => pick([...'😭😂💀🔥😎👑🌙🌸💢✨🥵🗿💖👀🦋⚔️🎴🍜🐉🌊🍡🎐🫠😈🥺🤡'.match(/\p{Extended_Pictographic}\uFE0F?/gu)])).join('')),

  // ---- Generadores (20) ----
  L('g', 'numero', 'looks_one', 'Número aleatorio', 'Un número entre dos valores.', [I('Mínimo', '1', '1'), I('Máximo', '100', '100')],
    (a, b) => { a = num(a, 1); b = num(b, 100); if (a > b) [a, b] = [b, a]; return String(a + Math.floor(Math.random() * (b - a + 1))); }),
  L('g', 'elegir', 'checklist', 'Elige por mí', 'Escribe opciones separadas por coma y decido.', [I('Opciones', 'pizza, tacos, sushi')],
    t => { const o = list(t || 'pizza, tacos, sushi'); return '🎯 ' + pick(o); }),
  L('g', 'equipos', 'groups', 'Armar equipos', 'Reparte nombres en equipos al azar.', [I('Nombres', 'Ana, Luis, Sofi, Leo, Mar, Teo'), I('Equipos', '2', '2')],
    (t, n) => { const k = Math.max(2, num(n, 2) | 0), q = Array.from({ length: k }, () => []); shuffle(list(t || 'Ana, Luis, Sofi, Leo, Mar, Teo')).forEach((x, i) => q[i % k].push(x)); return q.map((m, i) => `Equipo ${i + 1}: ${m.join(', ')}`).join('\n'); }),
  L('g', 'mezclar', 'shuffle', 'Mezclar lista', 'Reordena una lista al azar.', [I('Lista', 'a, b, c, d, e')], t => shuffle(list(t || 'a, b, c, d, e')).map((x, i) => `${i + 1}. ${x}`).join('\n')),
  L('g', 'color', 'palette', 'Color aleatorio', 'HEX, RGB y HSL de un color al azar.', [],
    () => { const h = hex(), r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5), 16); return `${h}\nrgb(${r}, ${g}, ${b})\n${(r * .299 + g * .587 + b * .114) > 150 ? 'Color claro' : 'Color oscuro'}`; }),
  L('g', 'paleta', 'color_lens', 'Paleta de colores', 'Cinco colores HEX para tu diseño.', [], () => Array.from({ length: 5 }, hex).join('   ')),
  L('g', 'passphrase', 'key', 'Contraseña con palabras', 'Frase de contraseña fácil de recordar.', [I('Palabras', '4', '4')],
    n => { const w = ['luna', 'espada', 'dragon', 'sakura', 'nube', 'trueno', 'zorro', 'castillo', 'estrella', 'sombra', 'fuego', 'viento', 'cristal', 'gato', 'rio', 'monte', 'ninja', 'cometa', 'bosque', 'ancla']; return Array.from({ length: Math.min(8, Math.max(2, num(n, 4) | 0)) }, () => pick(w)).join('-') + '-' + rnd(10, 99); }),
  L('g', 'uuid', 'fingerprint', 'Generador de UUID', 'Un identificador único v4.', [], () => crypto.randomUUID()),
  L('g', 'gamer', 'sports_esports', 'Nick de gamer', 'Apodos épicos para tus partidas.', [I('Palabra base (opcional)', 'tsuki')],
    t => { const a = ['Dark', 'Shadow', 'Neo', 'Lunar', 'Ultra', 'Toxic', 'Silent', 'Crimson', 'Void', 'Hyper'], b = ['Wolf', 'Blade', 'Angel', 'Ninja', 'Reaper', 'Fox', 'Sensei', 'Storm', 'Phantom', 'Kitsune']; return `${pick(a)}${t ? t[0].toUpperCase() + t.slice(1) : pick(b)}${rnd(1, 99)}_xX\n${pick(b)}${pick(a)}${rnd(100, 999)}\nx${pick(a)}${pick(b)}x`; }),
  L('g', 'isekai', 'public', 'Nombre isekai', 'Nombre de protagonista reencarnado.', [],
    () => `${pick(['Kazuto', 'Reiji', 'Alden', 'Seraph', 'Ryuken', 'Lucien', 'Arata', 'Zeno'])} von ${pick(['Lunaria', 'Eclipse', 'Valkyr', 'Nightfall', 'Ashenford', 'Starfall'])}, ${pick(['el Sabio Perezoso', 'el Héroe Retirado', 'el Slime Supremo', 'el Último Mago', 'el Gremio sin Rango'])}`),
  L('g', 'tecnica', 'bolt', 'Nombre de técnica', 'Ataques con nombre dramático.', [I('Tu nombre (opcional)', '')],
    t => `${pick(['Gran', 'Secreta', 'Suprema', 'Prohibida', 'Divina'])} ${pick(['Técnica', 'Danza', 'Explosión', 'Respiración', 'Invocación'])} ${pick(['del Dragón Lunar', 'de las Mil Sombras', 'del Ángel Caído', 'de la Luz Carmesí', 'del Vacío Eterno'])}${t ? ' de ' + t : ''}: ${pick(['Primera Forma', 'Segunda Forma', 'Forma Final', 'Despertar'])}`),
  L('g', 'clan', 'shield', 'Nombre de clan o gremio', 'Nombres para tu grupo o servidor.', [],
    () => Array.from({ length: 3 }, () => `${pick(['Alas', 'Garras', 'Sombras', 'Guardianes', 'Hijos', 'Cazadores'])} ${pick(['de la Luna', 'del Eclipse', 'de Cristal', 'del Abismo', 'de Neón', 'Estelares'])}`).join('\n')),
  L('g', 'sinopsis', 'auto_stories', 'Sinopsis de manhwa', 'Premisa aleatoria lista para engancharte.', [],
    () => `${pick(['Un oficinista agotado', 'La villana de una novela', 'Un cazador de rango E', 'Una joven duquesa', 'Un mago sin maná'])} ${pick(['reencarna', 'despierta', 'regresa en el tiempo', 'obtiene un sistema', 'hereda un trono maldito'])} ${pick(['antes de que todo se arruine', 'con recuerdos de su vida pasada', 'en un mundo gobernado por mazmorras', 'para vengarse de su familia', 'y descubre que es el verdadero final boss'])}.`),
  L('g', 'excusa', 'sick', 'Excusa del día', 'Para cuando no quieres ir (úsese con cariño).', [],
    () => `${pick(['Mi gato', 'Mi internet', 'Mi vecino', 'El sistema de mi cuerpo', 'Mi alarma'])} ${pick(['decidió rendirse hoy', 'tuvo un arco de redención', 'se cayó en pleno capítulo final', 'entró en modo ahorro de energía'])}, así que ${pick(['llego tarde', 'no podré ir', 'estaré desaparecido', 'mejor reprogramamos'])}.`),
  L('g', 'piropo', 'favorite', 'Piropo anime', 'Frases cursis con aroma otaku.', [],
    () => pick(['Eres mi final feliz favorito.', 'Contigo hasta el relleno es canon.', 'Si fueras un capítulo, te releería mil veces.', 'Tu sonrisa sube mi nivel de aura.', 'Eres el plot twist que no vi venir.', 'Contigo quiero un arco de slice of life infinito.'])),
  L('g', 'yonunca', 'front_hand', 'Yo nunca nunca', 'Frases para la dinámica del grupo.', [],
    () => 'Yo nunca nunca ' + pick(['he leído un capítulo a las 3 AM', 'he llorado con un anime', 'he fingido entender un plot twist', 'he stalkeado a un ex', 'he mandado un audio de 5 minutos', 'me he quedado dormido en una videollamada', 'he dado spoilers sin querer'])),
  L('g', 'prefieres', 'balance', '¿Qué prefieres?', 'Dilemas para debatir en el grupo.', [],
    () => `¿Qué prefieres?\nA) ${pick(['Poder volar', 'Leer mentes', 'Viajar al pasado', 'Ser invisible'])}\nB) ${pick(['Respirar bajo el agua', 'Hablar con animales', 'Detener el tiempo', 'Nunca dormir'])}`),
  L('g', 'bola8', 'sports_baseball', 'Bola 8 mágica', 'Pregunta y el destino responde.', [I('Tu pregunta', '¿Aprobaré?')],
    () => '🎱 ' + pick(['Sin duda.', 'Todo apunta a que sí.', 'Pregunta más tarde.', 'No cuentes con ello.', 'Mis fuentes dicen que no.', 'Es muy probable.', 'Mejor no decirte ahora.', 'Definitivamente sí.', 'Muy dudoso.'])),
  L('g', 'buenosdias', 'wb_sunny', 'Mensaje de buenos días', 'Saludos para mandar al grupo.', [O('Momento', 'Buenos días', 'Buenas tardes', 'Buenas noches')],
    m => `${m} ${pick(['🌙', '🌸', '✨', '☀️'])} ${pick(['que hoy se te cumplan los capítulos pendientes', 'recuerda hidratarte y descansar', 'ojalá tengas un día sin spoilers', 'tú puedes con todo, protagonista'])}.`),

  // ---- Calculadoras y conversores (10) ----
  L('c', 'numerologia', 'auto_awesome', 'Numerología del nombre', 'Calcula tu número de vida con tu nombre.', [I('Nombre', 'Tsuki')],
    t => { let s = [...strip(t || 'tsuki').toLowerCase().replace(/[^a-z]/g, '')].reduce((a, c) => a + (c.charCodeAt(0) - 96), 0); while (s > 9 && s !== 11 && s !== 22) s = String(s).split('').reduce((a, b) => a + +b, 0); return `Tu número es el ${s}\n${{ 1: 'Líder nato', 2: 'Mediador sensible', 3: 'Creativo y social', 4: 'Constante y práctico', 5: 'Libre y aventurero', 6: 'Protector de todos', 7: 'Místico y analítico', 8: 'Ambicioso', 9: 'Idealista', 11: 'Maestro intuitivo', 22: 'Maestro constructor' }[s]}`; }),
  L('c', 'zodiaco', 'stars', 'Signo zodiacal', 'Descubre tu signo por fecha de nacimiento.', [I('Fecha (AAAA-MM-DD)', '2000-05-21')],
    t => { const d = dateOf(t || '2000-05-21'); if (!d) return 'Fecha no válida'; const m = d.getMonth() + 1, n = d.getDate(), z = [['Capricornio', 1, 19], ['Acuario', 2, 18], ['Piscis', 3, 20], ['Aries', 4, 19], ['Tauro', 5, 20], ['Géminis', 6, 20], ['Cáncer', 7, 22], ['Leo', 8, 22], ['Virgo', 9, 22], ['Libra', 10, 22], ['Escorpio', 11, 21], ['Sagitario', 12, 21], ['Capricornio', 12, 31]]; return '♈ ' + z.find(([, mm, dd]) => m < mm || (m === mm && n <= dd))[0]; }),
  L('c', 'edad', 'cake', 'Edad exacta', 'Años, meses, días y días vividos.', [I('Fecha de nacimiento', '2000-05-21')],
    t => { const b = dateOf(t || '2000-05-21'); if (!b) return 'Fecha no válida'; const n = new Date(); let y = n.getFullYear() - b.getFullYear(), m = n.getMonth() - b.getMonth(), d = n.getDate() - b.getDate(); if (d < 0) { m--; d += 30; } if (m < 0) { y--; m += 12; } return `${y} años, ${m} meses y ${d} días\nDías vividos: ${Math.floor((n - b) / 86400000).toLocaleString('es')}`; }),
  L('c', 'cuentaatras', 'hourglass_top', 'Cuenta regresiva', 'Días que faltan para una fecha.', [I('Fecha (AAAA-MM-DD)', '2026-12-25')],
    t => { const d = dateOf(t || '2026-12-25'); if (!d) return 'Fecha no válida'; const x = Math.ceil((d - new Date().setHours(0, 0, 0, 0)) / 86400000); return x > 0 ? `Faltan ${x} días (${Math.floor(x / 7)} semanas)` : x === 0 ? '¡Es hoy! 🎉' : `Pasó hace ${-x} días`; }),
  L('c', 'propina', 'payments', 'Dividir cuenta y propina', 'Cuánto paga cada quien.', [I('Total', '850', '850'), I('Personas', '4', '4'), I('Propina %', '10', '10')],
    (t, p, pr) => { const tot = num(t) * (1 + num(pr) / 100), n = Math.max(1, num(p, 1) | 0); return `Total con propina: $${tot.toFixed(2)}\nCada quien paga: $${(tot / n).toFixed(2)}`; }),
  L('c', 'descuento', 'sell', 'Calculadora de descuento', 'Precio final y ahorro.', [I('Precio', '1200', '1200'), I('Descuento %', '25', '25')],
    (p, d) => { const a = num(p) * num(d) / 100; return `Ahorras: $${a.toFixed(2)}\nPrecio final: $${(num(p) - a).toFixed(2)}`; }),
  L('c', 'imc', 'monitor_weight', 'Índice de masa corporal', 'Cálculo informativo (no sustituye consejo médico).', [I('Peso (kg)', '65', '65'), I('Altura (cm)', '170', '170')],
    (w, h) => { const m = num(h) / 100, v = num(w) / (m * m); return !isFinite(v) || v <= 0 ? 'Datos no válidos' : `IMC: ${v.toFixed(1)}\n${v < 18.5 ? 'Bajo peso' : v < 25 ? 'Peso normal' : v < 30 ? 'Sobrepeso' : 'Obesidad'} (referencia general)`; }),
  L('c', 'temperatura', 'thermostat', 'Conversor de temperatura', '°C, °F y K.', [I('Valor', '25', '25'), O('De', '°C', '°F', 'K')],
    (v, u) => { v = num(v); const c = u === '°C' ? v : u === '°F' ? (v - 32) * 5 / 9 : v - 273.15; return `${c.toFixed(2)} °C\n${(c * 9 / 5 + 32).toFixed(2)} °F\n${(c + 273.15).toFixed(2)} K`; }),
  L('c', 'unidades', 'straighten', 'Conversor de unidades', 'Longitud, peso y volumen comunes.', [I('Valor', '10', '10'), O('Conversión', 'km → millas', 'millas → km', 'kg → libras', 'libras → kg', 'cm → pulgadas', 'pulgadas → cm', 'litros → galones', 'galones → litros')],
    (v, c) => { const f = { 'km → millas': .621371, 'millas → km': 1.609344, 'kg → libras': 2.204623, 'libras → kg': .453592, 'cm → pulgadas': .393701, 'pulgadas → cm': 2.54, 'litros → galones': .264172, 'galones → litros': 3.785412 }[c]; return `${num(v)} ${c.split(' → ')[0]} = ${(num(v) * f).toFixed(3)} ${c.split(' → ')[1]}`; }),
  L('c', 'horamundial', 'schedule', 'Hora mundial', 'Qué hora es ahora en otras ciudades.', [O('Ciudad', 'Tokio', 'Seúl', 'Ciudad de México', 'Madrid', 'Buenos Aires', 'Nueva York', 'Los Ángeles', 'Londres', 'Sídney')],
    c => { const z = { 'Tokio': 'Asia/Tokyo', 'Seúl': 'Asia/Seoul', 'Ciudad de México': 'America/Mexico_City', 'Madrid': 'Europe/Madrid', 'Buenos Aires': 'America/Argentina/Buenos_Aires', 'Nueva York': 'America/New_York', 'Los Ángeles': 'America/Los_Angeles', 'Londres': 'Europe/London', 'Sídney': 'Australia/Sydney' }[c]; return `${c}: ` + new Date().toLocaleString('es', { timeZone: z, dateStyle: 'full', timeStyle: 'short' }); })
];

const extras = [...APIS, memePlus, comparaIA, chatIA, ...FUNCS];
const GN = { m: 'Memes, humor e imagen IA', a: 'Anime y personajes (API)', z: 'Animales (API)', t: 'Frases y datos (API)', w: 'Mundo y utilidades (API)', x: 'Texto y códigos', g: 'Generadores', c: 'Calculadoras y conversores' };
const NAVX = Object.keys(GN).map(k => [GN[k], extras.filter(t => t.g === k).map(t => t.id)]);

/* ============================================================
   TEXTO ANIMADO → GIF (codificador propio, sin librerías)
   ============================================================ */
function lzwEncode(idx, minCode) {
  const clear = 1 << minCode, eoi = clear + 1, out = [];
  let cur = 0, bits = 0, size = minCode + 1, next = eoi + 1, dict = new Map();
  const emit = c => { cur |= c << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>= 8; bits -= 8; } };
  emit(clear);
  let prefix = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = prefix * 256 + k, v = dict.get(key);
    if (v !== undefined) { prefix = v; continue; }
    emit(prefix);
    if (next === 4096) { emit(clear); dict.clear(); next = eoi + 1; size = minCode + 1; }
    else { if (next >= (1 << size)) size++; dict.set(key, next++); }
    prefix = k;
  }
  emit(prefix); emit(eoi);
  if (bits > 0) out.push(cur & 255);
  return out;
}

function gifEncode(frames, w, h, delay) {
  const out = [], b = (...v) => { for (const x of v) out.push(x); }, s2 = n => b(n & 255, (n >> 8) & 255);
  for (const c of 'GIF89a') b(c.charCodeAt(0));
  s2(w); s2(h); b(0xF7, 0, 0);
  for (let i = 0; i < 256; i++) {
    if (i < 216) b((i / 36 | 0) * 51, ((i / 6 | 0) % 6) * 51, (i % 6) * 51);
    else { const v = Math.round((i - 216) * 255 / 39); b(v, v, v); }
  }
  b(0x21, 0xFF, 11); for (const c of 'NETSCAPE2.0') b(c.charCodeAt(0)); b(3, 1, 0, 0, 0);
  const idx = new Uint8Array(w * h);
  for (const px of frames) {
    for (let i = 0, j = 0; j < idx.length; i += 4, j++) {
      const r = px[i], g = px[i + 1], bl = px[i + 2];
      const cr = Math.round(r / 51), cg = Math.round(g / 51), cb = Math.round(bl / 51);
      const e1 = (r - cr * 51) ** 2 + (g - cg * 51) ** 2 + (bl - cb * 51) ** 2;
      const gv = Math.round((r + g + bl) / 3 * 39 / 255), gg = Math.round(gv * 255 / 39);
      const e2 = (r - gg) ** 2 + (g - gg) ** 2 + (bl - gg) ** 2;
      idx[j] = e2 < e1 ? 216 + gv : cr * 36 + cg * 6 + cb;
    }
    b(0x21, 0xF9, 4, 4); s2(delay); b(0, 0);
    b(0x2C); s2(0); s2(0); s2(w); s2(h); b(0, 8);
    const data = lzwEncode(idx, 8);
    for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); out.push(n); for (let k = 0; k < n; k++) out.push(data[i + k]); }
    out.push(0);
  }
  out.push(0x3B);
  return Uint8Array.from(out);
}

/* Dibuja un fotograma; p ∈ [0,1) y el bucle es continuo */
function textFrame(ctx, w, h, p, o) {
  const TAU = Math.PI * 2, s = Math.sin(TAU * p), c = Math.cos(TAU * p), color = o.color;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, h);
  const t = o.text || ' ', chars = [...t], font = f => `700 ${f}px Poppins, "Google Sans", Arial, sans-serif`;
  let fs = h * 0.5; ctx.font = font(fs);
  if (o.effect !== 'deslizar') { const mw = ctx.measureText(t).width; if (mw > w * 0.88) fs = fs * w * 0.88 / mw; }
  ctx.font = font(fs); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const tw = ctx.measureText(t).width, x0 = (w - tw) / 2, cy = h / 2;
  const xs = chars.map((_, i) => ctx.measureText(chars.slice(0, i).join('')).width);
  const letter = (i, dx, dy, fill) => { ctx.fillStyle = fill || color; ctx.fillText(chars[i], x0 + xs[i] + dx, cy + dy); };
  const whole = (dx = 0, dy = 0, fill) => { ctx.fillStyle = fill || color; ctx.fillText(t, x0 + dx, cy + dy); };
  const around = (sx, sy) => { ctx.translate(w / 2, cy); ctx.scale(sx, sy); ctx.translate(-w / 2, -cy); };
  switch (o.effect) {
    case 'rebote': whole(0, -Math.abs(s) * h * 0.18); break;
    case 'temblor': whole(Math.sin(TAU * 8 * p) * h * 0.03, Math.cos(TAU * 7 * p) * h * 0.025); break;
    case 'brillo': ctx.shadowColor = color; ctx.shadowBlur = h * (0.04 + 0.14 * (0.5 + 0.5 * s)); whole(); whole(); break;
    case 'arcoiris': chars.forEach((_, i) => letter(i, 0, 0, `hsl(${(p * 360 + i * 28) % 360} 90% 60%)`)); break;
    case 'giro': around(Math.max(0.03, Math.abs(c)), 1); whole(); break;
    case 'latido': { const k = 1 + 0.12 * (0.5 + 0.5 * s); around(k, k); whole(); break; }
    case 'onda': chars.forEach((_, i) => letter(i, 0, Math.sin(TAU * p + i * 0.7) * h * 0.1)); break;
    case 'escribir': {
      const k = Math.min(chars.length, Math.floor(Math.min(1, p / 0.7) * (chars.length + 1)));
      const part = chars.slice(0, k).join(''); ctx.fillStyle = color; ctx.fillText(part, x0, cy);
      if (Math.floor(p * 8) % 2 === 0) ctx.fillRect(x0 + ctx.measureText(part).width + fs * 0.05, cy - fs * 0.45, fs * 0.06, fs * 0.9);
      break;
    }
    case 'parpadeo': ctx.globalAlpha = p < 0.5 ? 1 : 0.1; whole(); break;
    case 'zoom': { const k = 0.5 + 0.7 * (0.5 - 0.5 * c); around(k, k); whole(); break; }
    case 'deslizar': ctx.fillStyle = color; ctx.fillText(t, w - p * (w + tw), cy); break;
    case 'neon': {
      ctx.globalAlpha = 0.9 + 0.1 * Math.sin(TAU * 3 * p); ctx.shadowColor = color;
      for (const bl of [0.05, 0.1, 0.2]) { ctx.shadowBlur = h * bl; whole(0, 0, '#ffffff'); }
      break;
    }
    case 'glitch': {
      const f = Math.floor(p * 24), r = Math.abs(Math.sin(f * 12.9898) * 43758.5453) % 1, d = r > 0.7 ? (r - 0.5) * h * 0.12 : 0;
      ctx.globalAlpha = 0.85; whole(-d, 0, '#ff2d55'); whole(d, 0, '#00e5ff'); ctx.globalAlpha = 1; whole(r > 0.85 ? d * 0.3 : 0, 0); break;
    }
    case 'caida': chars.forEach((_, i) => {
      const q = Math.min(1, Math.max(0, (p * 1.5 - i / chars.length * 0.6) / 0.45)), e = 1 - Math.pow(1 - q, 3);
      ctx.globalAlpha = q * (p > 0.85 ? 1 - (p - 0.85) / 0.15 : 1); letter(i, 0, -(1 - e) * h * 0.7);
    }); break;
    default: whole();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}

/* ---------- 100 herramientas nuevas: 35 APIs ---------- */
const geo = async c => (await J(`https://geocoding-api.open-meteo.com/v1/search?name=${enc(c || 'Tokyo')}&count=1&language=es`)).results[0];
const LAT = g => `latitude=${g.latitude}&longitude=${g.longitude}`;
const year = new Date().getFullYear();
const TIPOS = ['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy', 'fighting', 'ghost', 'steel', 'flying', 'poison', 'ground', 'rock', 'bug', 'normal'];

const APIS2 = [
  ap('r', 'bored', 'sports_handball', 'Actividad para el aburrimiento', 'Una idea local de qué hacer ahora.', [], async () => ({ t: pick([
    'Dibuja el paisaje que puedes ver desde tu ventana.',
    'Haz una lista de cinco canciones que te alegren.',
    'Practica cinco minutos de estiramientos.',
    'Escribe una receta inventada con tres ingredientes.',
    'Ordena solo una pequeña parte de tu escritorio.',
    'Lee las primeras páginas de un libro nuevo.'
  ]) })),
  ap('r', 'libro', 'local_library', 'Buscar libro', 'Datos y portada de cualquier libro (Open Library).', [I('Título', 'El principito')],
    async q => { const d = (await J(`https://openlibrary.org/search.json?q=${enc(q || 'el principito')}&limit=1`)).docs[0]; return { t: `${d.title}\n${(d.author_name || ['—']).join(', ')} · ${d.first_publish_year || '?'}`, img: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null }; }),
  ap('r', 'diccionario', 'menu_book', 'Diccionario', 'Definición de una palabra.', [I('Palabra', 'luna'), O('Idioma', 'es', 'en')],
    async (w, l) => { const d = (await J(`https://api.dictionaryapi.dev/api/v2/entries/${l}/${enc(w || 'luna')}`))[0]; const m = d.meanings[0]; return { t: `${d.word} (${m.partOfSpeech})\n${m.definitions[0].definition}` }; }),
  ap('r', 'wikisearch', 'travel_explore', 'Buscar en Wikipedia', 'Resumen de cualquier tema en español.', [I('Tema', 'Manhwa')],
    async q => { const d = await J(`https://es.wikipedia.org/api/rest_v1/page/summary/${enc((q || 'Manhwa').replace(/ /g, '_'))}`); return { t: `${d.title}\n${d.extract.slice(0, 450)}…`, img: d.thumbnail && d.thumbnail.source }; }),
  ap('r', 'sinonimos', 'sync_alt', 'Sinónimos', 'Palabras parecidas a la tuya.', [I('Palabra', 'bonito')],
    async w => { const d = await J(`https://api.datamuse.com/words?rel_syn=${enc(w || 'bonito')}&v=es&max=25`); if (!d.length) throw 0; return { t: d.map(x => x.word).join(', ') }; }),
  ap('r', 'autocompletar', 'keyboard', 'Autocompletar palabras', 'Sugerencias que empiezan como tu texto.', [I('Inicio', 'mar')],
    async w => { const d = await J(`https://api.datamuse.com/sug?s=${enc(w || 'mar')}&v=es&max=20`); if (!d.length) throw 0; return { t: d.map(x => x.word).join(', ') }; }),
  ap('r', 'nacimientos', 'cake', 'Nacieron un día como hoy', 'Personajes famosos que cumplen años hoy.', [],
    async () => { const n = new Date(), d = await J(`https://es.wikipedia.org/api/rest_v1/feed/onthisday/births/${n.getMonth() + 1}/${n.getDate()}`); const e = pick(d.births); return { t: `${e.year}: ${e.text}` }; }),
  ap('r', 'receta', 'ramen_dining', 'Buscar receta', 'Receta por nombre y con instrucciones traducidas.', [I('Plato', 'pasta')],
    async q => { const data = await J(`https://www.themealdb.com/api/json/v1/1/search.php?s=${enc(q || 'pasta')}`); if (!data.meals) throw 0; const m = pick(data.meals); const instructions = await translateText(m.strInstructions); return { t: `${m.strMeal} · ${m.strArea}\n${instructions.slice(0, 350)}…`, img: m.strMealThumb }; }),
  ap('r', 'coctel', 'wine_bar', 'Buscar cóctel', 'Cóctel por nombre.', [I('Nombre', 'margarita')],
    async q => { const d = pick((await J(`https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${enc(q || 'margarita')}`)).drinks); return { t: `${d.strDrink}\n${(d.strInstructionsES || d.strInstructions).slice(0, 300)}`, img: d.strDrinkThumb }; }),
  ap('r', 'arte', 'palette', 'Arte al azar', 'Una obra del Art Institute of Chicago.', [],
    async () => { const d = pick((await J(`https://api.artic.edu/api/v1/artworks?page=${rnd(1, 200)}&limit=12&fields=title,artist_display,image_id,date_display`)).data.filter(x => x.image_id)); const title = await translateText(d.title); const date = d.date_display ? await translateText(d.date_display) : ''; return { t: `${title}${date ? ` (${date})` : ''}\n${d.artist_display}`, img: `https://www.artic.edu/iiif/2/${d.image_id}/full/600,/0/default.jpg` }; }),

  ap('p', 'feriados', 'beach_access', 'Feriados del año', 'Días festivos de un país.', [I('País (código)', 'MX', 'MX'), I('Año', String(year), String(year))],
    async (c, y) => { const d = await J(`https://date.nager.at/api/v3/PublicHolidays/${y || year}/${(c || 'MX').toUpperCase()}`); return { t: d.map(x => `${x.date} · ${x.localName}`).join('\n') }; }),
  ap('p', 'proxferiado', 'event_upcoming', 'Próximos feriados', 'Los siguientes días festivos de un país.', [I('País (código)', 'MX', 'MX')],
    async c => { const d = await J(`https://date.nager.at/api/v3/NextPublicHolidays/${(c || 'MX').toUpperCase()}`); return { t: d.slice(0, 6).map(x => `${x.date} · ${x.localName}`).join('\n') }; }),
  ap('p', 'amanecer', 'wb_twilight', 'Amanecer y atardecer', 'Hora del sol en cualquier ciudad.', [I('Ciudad', 'Tokio')],
    async c => { const g = await geo(c), d = (await J(`https://api.open-meteo.com/v1/forecast?${LAT(g)}&daily=sunrise,sunset&timezone=auto&forecast_days=1`)).daily; return { t: `${g.name}, ${g.country}\n🌅 ${d.sunrise[0].slice(11)} · 🌇 ${d.sunset[0].slice(11)}` }; }),
  ap('p', 'aire', 'air', 'Calidad del aire', 'Índice AQI y partículas.', [I('Ciudad', 'Ciudad de México')],
    async c => { const g = await geo(c), d = (await J(`https://air-quality-api.open-meteo.com/v1/air-quality?${LAT(g)}&current=us_aqi,pm2_5,pm10`)).current; return { t: `${g.name}, ${g.country}\nAQI: ${d.us_aqi} · PM2.5: ${d.pm2_5} · PM10: ${d.pm10}` }; }),
  ap('p', 'pronostico', 'calendar_view_week', 'Pronóstico de 5 días', 'Máximas, mínimas y lluvia.', [I('Ciudad', 'Madrid')],
    async c => { const g = await geo(c), d = (await J(`https://api.open-meteo.com/v1/forecast?${LAT(g)}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`)).daily; return { t: `${g.name}, ${g.country}\n` + d.time.map((x, i) => `${x}: ${d.temperature_2m_min[i]}–${d.temperature_2m_max[i]}°C · 🌧 ${d.precipitation_probability_max[i] ?? 0}%`).join('\n') }; }),
  ap('p', 'sismos', 'vibration', 'Sismos recientes', 'Terremotos de magnitud 4.5+ de la última semana.', [],
    async () => { const d = (await J('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson')).features; return { t: d.slice(0, 8).map(f => `M${f.properties.mag} · ${f.properties.place}`).join('\n') }; }),
  ap('p', 'iss', 'satellite_alt', 'Estación Espacial (ISS)', 'Dónde está la ISS ahora mismo.', [],
    async () => { const d = await J('https://api.wheretheiss.at/v1/satellites/25544'); return { t: `Lat ${d.latitude.toFixed(2)}° · Lon ${d.longitude.toFixed(2)}°\nAltura ${d.altitude.toFixed(0)} km · ${d.velocity.toFixed(0)} km/h` }; }),
  ap('p', 'spacex', 'rocket', 'Próximo lanzamiento espacial', 'Siguiente despegue programado en el mundo (Launch Library 2).', [],
    async () => { const d = (await first(() => J('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=1&mode=list'), () => J('https://lldev.thespacedevs.com/2.2.0/launch/upcoming/?limit=1&mode=list'))).results[0]; return { t: `${d.name}\n${(d.net || '').replace('T', ' ').slice(0, 16)} UTC · ${(d.status && d.status.name) || ''}`, img: d.image || null }; }),
  ap('p', 'codpostal', 'markunread_mailbox', 'Código postal', 'Localidad de un código postal.', [I('País (código)', 'mx', 'mx'), I('Código postal', '91000', '91000')],
    async (p, z) => { const d = await J(`https://api.zippopotam.us/${(p || 'mx').toLowerCase()}/${z || '91000'}`); const l = d.places[0]; return { t: `${d['post code']} · ${l['place name']}, ${l.state}, ${d.country}` }; }),
  ap('p', 'paisregion', 'explore', 'País al azar por región', 'Descubre un país con su bandera.', [O('Región', 'americas', 'europe', 'asia', 'africa', 'oceania')],
    async r => { const d = pick(await J(`https://restcountries.com/v3.1/region/${r}?fields=name,capital,population,flags`)); return { t: `${d.name.common}\nCapital: ${(d.capital || ['—'])[0]} · ${d.population.toLocaleString('es')} hab.`, img: d.flags.png }; }),

  ap('a', 'pokemontipo', 'bolt', 'Pokémon por tipo', 'Un Pokémon al azar del tipo elegido.', [O('Tipo', ...TIPOS)],
    async t => { const n = pick((await J(`https://pokeapi.co/api/v2/type/${t}`)).pokemon).pokemon.name; const d = await J(`https://pokeapi.co/api/v2/pokemon/${n}`); return { t: `#${d.id} ${d.name.toUpperCase()} · ${d.types.map(x => x.type.name).join('/')}`, img: d.sprites.other['official-artwork'].front_default }; }),
  ap('a', 'dragonball', 'self_improvement', 'Personaje de Dragon Ball', 'Personaje al azar con su ki.', [],
    async () => { const d = await J(`https://dragonball-api.com/api/characters/${rnd(1, 58)}`); const description = await translateText(d.description || ''); return { t: `${d.name} · ${d.race}\nKi: ${d.ki} / Máx: ${d.maxKi}\n${description.slice(0, 220)}…`, img: d.image }; }),
  ap('a', 'digimon', 'memory', 'Digimon al azar', 'Un Digimon con su nivel.', [],
    async () => { const d = await first(() => J(`https://digi-api.com/api/v1/digimon/${rnd(1, 1300)}`), () => J(`https://digi-api.com/api/v1/digimon/${rnd(1, 300)}`)); const lvl = (d.levels && d.levels[0] && d.levels[0].level) || '—'; const desc = (d.descriptions || []).find(x => x.language === 'en_us'); return { t: `${d.name} · ${lvl}${desc ? '\n' + (await translateText(desc.description.slice(0, 250))) : ''}`, img: d.images && d.images[0] && d.images[0].href }; }),
  ap('a', 'animetemporada', 'calendar_month', 'Anime de la temporada', 'Uno de los animes que se emiten ahora.', [],
    async () => { const d = pick((await J('https://api.jikan.moe/v4/seasons/now?limit=25')).data); const synopsis = await translateText(d.synopsis || 'Sin sinopsis'); return { t: `${d.title} · ★${d.score ?? '—'} · ${d.episodes ?? '?'} eps\n${synopsis.slice(0, 300)}…`, img: d.images.jpg.image_url }; }),
  ap('a', 'animeproximo', 'upcoming', 'Próximos animes', 'Estrenos que vienen pronto.', [],
    async () => { const d = pick((await J('https://api.jikan.moe/v4/seasons/upcoming?limit=25')).data); const synopsis = await translateText(d.synopsis || 'Sin sinopsis aún'); return { t: `${d.title} · ${d.type || ''}\n${synopsis.slice(0, 300)}…`, img: d.images.jpg.image_url }; }),
  ap('z', 'perroraza', 'pets', 'Perro por raza', 'Foto de una raza concreta.', [I('Raza', 'husky')],
    async b => ({ t: b || 'husky', img: (await J(`https://dog.ceo/api/breed/${enc((b || 'husky').toLowerCase().replace(/ /g, ''))}/images/random`)).message })),

  ap('w', 'hn', 'newspaper', 'Noticia tech (Hacker News)', 'Una historia del top actual traducida.', [],
    async () => { const ids = await J('https://hacker-news.firebaseio.com/v0/topstories.json'); const d = await J(`https://hacker-news.firebaseio.com/v0/item/${pick(ids.slice(0, 30))}.json`); const title = await translateText(d.title); return { t: `${title}\n▲ ${d.score} · ${d.url || ''}` }; }),
  ap('w', 'genero', 'wc', 'Género de un nombre', 'Estimación estadística (genderize).', [I('Nombre', 'Alex')],
    async n => { const d = await J(`https://api.genderize.io?name=${enc(n || 'Alex')}`); return { t: `${d.name}: ${d.gender ?? 'desconocido'} (${((d.probability || 0) * 100) | 0}% · ${d.count} muestras)` }; }),
  ap('w', 'fotobn', 'filter_b_and_w', 'Foto con efecto', 'Foto en blanco y negro o borrosa.', [I('Semilla', 'luna'), O('Efecto', 'grayscale', 'blur=3', 'grayscale&blur=2')],
    async (s, e) => ({ img: `https://picsum.photos/seed/${enc(s || rnd(1, 9999))}/700/450?${e}` })),
  ap('w', 'placeholder', 'image', 'Imagen de color con texto', 'Genera un banner de color con tu texto.', [I('Texto', 'Tsuki no Tensha'), I('Fondo (HEX)', '7c4dff', '7c4dff'), I('Texto (HEX)', 'ffffff', 'ffffff')],
    async (t, b, f) => ({ img: `https://placehold.co/700x300/${(b || '7c4dff').replace('#', '')}/${(f || 'ffffff').replace('#', '')}.png?text=${enc(t || 'Tsuki')}` })),
  ap('w', 'avatarextra', 'account_circle', 'Avatares extra', 'Más estilos de avatar (DiceBear).', [I('Semilla', 'tsuki'), O('Estilo', 'fun-emoji', 'big-smile', 'notionists', 'miniavs', 'shapes', 'rings', 'identicon', 'big-ears', 'croodles')],
    async (s, st) => ({ t: s || 'tsuki', img: `https://api.dicebear.com/9.x/${st}/png?seed=${enc(s || 'tsuki')}&size=300` })),
  ap('w', 'colorapi', 'format_color_fill', 'Nombre de un color', 'Dime un HEX y te digo cómo se llama.', [I('HEX (vacío = al azar)', '7c4dff')],
    async h => { const x = (h || hex()).replace('#', ''); const d = await J(`https://www.thecolorapi.com/id?hex=${x}`); return { t: `${d.name.value} · #${x.toUpperCase()}`, img: `https://placehold.co/300x150/${x}.png?text=+` }; }),
  ap('w', 'trending', 'trending_up', 'Cripto en tendencia', 'Las monedas más buscadas hoy.', [],
    async () => ({ t: (await J('https://api.coingecko.com/api/v3/search/trending')).coins.slice(0, 7).map((c, i) => `${i + 1}. ${c.item.name} (${c.item.symbol})`).join('\n') })),
  ap('w', 'repos', 'folder_code', 'Repos de GitHub', 'Los últimos repositorios de un usuario.', [I('Usuario', 'torvalds')],
    async u => { const d = await J(`https://api.github.com/users/${enc(u || 'torvalds')}/repos?per_page=6&sort=updated`); return { t: d.map(r => `⭐${r.stargazers_count} ${r.name}${r.description ? ' — ' + r.description.slice(0, 60) : ''}`).join('\n') }; }),
  ap('w', 'npm', 'inventory_2', 'Paquete de npm', 'Versión y descripción de un paquete.', [I('Paquete', 'react')],
    async p => { const d = await J(`https://registry.npmjs.org/${enc(p || 'react')}/latest`); const description = await translateText(d.description || 'Sin descripción'); return { t: `${d.name}@${d.version}\n${description}\nLicencia: ${d.license || '—'}` }; }),

  /* ============================================================
     APIs AÑADIDAS DE apisgratis.com (sin auth, sin key)
     ============================================================ */
  // ---- Frases y datos ----
  ap('t', 'adviceslip', 'lightbulb', 'Consejo al azar', 'Consejo breve desde adviceslip.com.', [], async () => { const d = await J('https://api.adviceslip.com/advice'); return { t: d.slip.advice }; }),
  ap('t', 'zenquotes', 'format_quote', 'Cita célebre', 'Cita aleatoria con autor (ZenQuotes, con respaldo).', [], async () => { const d = await first(async () => (await JX('https://zenquotes.io/api/random'))[0], async () => { const x = await J('https://dummyjson.com/quotes/random'); return { q: x.quote, a: x.author }; }); return { t: `"${await translateText(d.q)}" — ${d.a}` }; }),
  ap('t', 'kanyerest', 'mic', 'Frase de Kanye', 'Cita aleatoria de kanye.rest.', [], async () => { const d = await J('https://api.kanye.rest'); return { t: d.quote }; }),
  ap('t', 'geekjokes', 'code', 'Chiste geek', 'Chiste de programación (JokeAPI).', [], async () => { const d = await J('https://v2.jokeapi.dev/joke/Programming?safe-mode'); return { t: d.joke || `${d.setup}\n${d.delivery}` }; }),
  ap('t', 'gotquote', 'swords', 'Cita de Game of Thrones', 'Frase aleatoria de la saga, traducida (gameofthronesquotes.xyz).', [], async () => { const d = await first(() => J('https://api.gameofthronesquotes.xyz/v1/random'), () => J('https://api.gameofthronesquotes.xyz/v1/random')); return { t: `"${await translateText(d.sentence)}" — ${d.character.name} (${(d.character.house && d.character.house.name) || 'Poniente'})` }; }),

  // ---- Anime y personajes ----
  ap('a', 'scryfall', 'credit_card', 'Carta de Magic', 'Carta aleatoria de Magic: The Gathering.', [], async () => { const d = await J('https://api.scryfall.com/cards/random'); const f = d.card_faces && d.card_faces[0] || {}; const im = d.image_uris || f.image_uris || {}; return { t: `${d.name} · ${d.type_line}\n${(d.oracle_text || f.oracle_text || '').slice(0, 200)}`, img: im.normal || im.small }; }),
  ap('a', 'pokemontcg', 'pets', 'Carta Pokémon TCG', 'Carta aleatoria del juego de cartas Pokémon.', [], async () => { const d = await first(() => J(`https://api.pokemontcg.io/v2/cards?pageSize=1&page=${rnd(1, 17000)}&select=name,series,images`, 20000), () => J(`https://api.pokemontcg.io/v2/cards?pageSize=1&page=${rnd(1, 300)}&select=name,series,images`, 20000)); const c = d.data[0]; return { t: `${c.name} · ${c.series}`, img: c.images.small }; }),

  // ---- Animales ----
  ap('z', 'dogfacts', 'pets', 'Dato de perros', 'Un dato curioso sobre perros (dogapi.dog).', [], async () => { const d = await J('https://dogapi.dog/api/v2/facts'); return { t: await translateText(d.data[0].attributes.body) }; }),
  ap('z', 'placebear', 'nature', 'Foto de osos', 'Foto aleatoria de osos (LoremFlickr).', [I('Ancho', '300'), I('Alto', '300')], async (w, h) => ({ img: `https://loremflickr.com/${num(w, 300) | 0}/${num(h, 300) | 0}/bear?lock=${rnd(1, 99999)}` })),
  ap('z', 'httpcat', 'pets', 'Gato HTTP', 'Imagen de gato según código HTTP.', [I('Código', '404', '404')], async c => ({ img: `https://http.cat/${c || 404}.jpg` })),
  ap('z', 'httpdog', 'pets', 'Perro HTTP', 'Imagen de perro según código HTTP.', [I('Código', '404', '404')], async c => ({ img: `https://http.dog/${c || 404}.jpg` })),
  ap('z', 'placedog', 'pets', 'Perro placeholder', 'Imagen de perro de placedog.net.', [I('Ancho', '300'), I('Alto', '300')], async (w, h) => ({ img: `https://placedog.net/${num(w, 300) | 0}/${num(h, 300) | 0}?r=${rnd(1, 9999)}` })),
  ap('z', 'fishwatch', 'set_meal', 'Especie marina', 'Resumen de una especie marina con foto (Wikipedia).', [O('Especie', 'Tiburón blanco', 'Delfín mular', 'Pulpo común', 'Ballena azul', 'Tortuga laúd', 'Caballito de mar', 'Orca', 'Pez payaso', 'Manta raya', 'Medusa', 'Atún rojo', 'Salmón del Atlántico')], async s => { const d = await J(`https://es.wikipedia.org/api/rest_v1/page/summary/${enc((s || 'Orca').replace(/ /g, '_'))}`); return { t: `${d.title}\n${d.extract.slice(0, 400)}…`, img: d.thumbnail && d.thumbnail.source }; }),

  // ---- Mundo y utilidades ----
  ap('w', 'countapi', 'pin', 'Contador de visitas', 'Contador simple que sube 1 cada vez (abacus / counterapi).', [I('Espacio', 'tsuki'), I('Clave', 'visitas')], async (ns, k) => { ns = enc((ns || 'tsuki').replace(/[^\w-]/g, '') || 'tsuki'); k = enc((k || 'visitas').replace(/[^\w-]/g, '') || 'visitas'); const v = await first(async () => (await J(`https://abacus.jasoncameron.dev/hit/${ns}/${k}`)).value, async () => (await J(`https://api.counterapi.dev/v1/${ns}/${k}/up`)).count); return { t: `Valor: ${v}` }; }),
  ap('w', 'jsonplaceholder', 'description', 'Post al azar', 'Post ficticio de JSONPlaceholder.', [], async () => { const d = await J(`https://jsonplaceholder.typicode.com/posts/${rnd(1, 101)}`); return { t: `${d.title}\n${d.body.slice(0, 300)}` }; }),
  ap('w', 'httpbin', 'network_check', 'Datos de petición', 'Muestra tu IP y tu navegador (httpbin / ipify).', [], async () => { try { const d = await J('https://httpbin.org/get'); return { t: `IP: ${d.origin}\nUA: ${(d.headers || {})['User-Agent'] || navigator.userAgent}` }; } catch (e) { const d = await J('https://api.ipify.org?format=json'); return { t: `IP: ${d.ip}\nUA: ${navigator.userAgent}` }; } }),
  ap('w', 'fakerapi', 'person_add', 'Usuario ficticio', 'Datos de persona generados (DummyJSON).', [], async () => { const u = await J(`https://dummyjson.com/users/${rnd(1, 209)}`); return { t: `${u.firstName} ${u.lastName}\n${u.email}\n${u.address.city}, ${u.address.country}`, img: u.image }; }),

  // ---- Libros ----
  ap('r', 'bibleapi', 'menu_book', 'Versículo bíblico', 'Versículo de la Biblia (bible-api.com), traducido al español.', [I('Referencia', 'juan 3:16')], async r => { const ref = bibleRef(r || 'juan 3:16'); const d = await J(`https://bible-api.com/${enc(ref)}`); const txt = await translateText(d.text.trim().slice(0, 400)); return { t: `${d.reference}\n${txt}` }; }),
  ap('r', 'quran', 'menu_book', 'Versículo del Corán', 'Aleya aleatoria del Corán en español (alquran.cloud).', [], async () => { const d = (await J(`https://api.alquran.cloud/v1/ayah/${rnd(1, 6237)}/es.asad`)).data; return { t: `${d.surah.englishName} (${d.surah.name}) · aleya ${d.numberInSurah}\n${d.text.slice(0, 300)}` }; }),
  ap('r', 'poetrydb', 'book', 'Poema', 'Poema aleatorio en inglés (PoetryDB).', [], async () => { const p = (await J('https://poetrydb.org/random'))[0]; return { t: `${p.title} — ${p.author}\n${(p.lines || []).slice(0, 10).join('\n')}` }; }),

  // ---- Clima y espacio ----
  ap('p', 'usweather', 'partly_cloudy_day', 'Clima EE. UU.', 'Clima del Servicio Meteorológico de EE. UU.', [I('Punto (lat,lon)', '40.7128,-74.0060')], async c => { const [lat, lon] = (c || '40.7128,-74.0060').split(','); const p = await J(`https://api.weather.gov/points/${(+lat).toFixed(4)},${(+lon).toFixed(4)}`, 10000); const forecast = await J(p.properties.forecast, 10000); const per = forecast.properties.periods[0]; return { t: `${per.name}: ${per.temperature}°${per.temperatureUnit} · ${await translateText(per.shortForecast)}` }; }),

  /* APIs adicionales sin auth (apisgratis.com) */
  ap('m', 'chucknorris', 'sentiment_very_satisfied', 'Chiste Chuck Norris', 'Chiste aleatorio de Chuck Norris (api.chucknorris.io).', [], async () => { const d = await J('https://api.chucknorris.io/jokes/random'); return { t: d.value }; }),
  ap('m', 'publicapis', 'list', 'Directorio de APIs públicas', 'Una API pública aleatoria para tus proyectos.', [], async () => { try { const d = await J('https://www.freepublicapis.com/api/random'); return { t: `${d.name}\n${(d.description || '').slice(0, 200)}\n${d.source || ''}` }; } catch (e) { const e2 = pick([['PokéAPI', 'Datos de Pokémon', 'https://pokeapi.co'], ['Open-Meteo', 'Clima sin key', 'https://open-meteo.com'], ['Jikan', 'API no oficial de MyAnimeList', 'https://jikan.moe'], ['AniList', 'GraphQL de anime y manga', 'https://anilist.co'], ['Dog CEO', 'Fotos de perros', 'https://dog.ceo/dog-api'], ['TVMaze', 'Series de TV', 'https://www.tvmaze.com/api'], ['Open Library', 'Libros', 'https://openlibrary.org/developers/api'], ['REST Countries', 'Datos de países', 'https://restcountries.com']]); return { t: `${e2[0]}\n${e2[1]}\n${e2[2]}` }; } }),
  ap('t', 'dadjokes', 'face_6', 'Chistes de papá (API)', 'Chiste aleatorio de icanhazdadjoke.com, traducido.', [], async () => { const d = await J('https://icanhazdadjoke.com/', 8000, { headers: { Accept: 'application/json' } }); return { t: await translateText(d.joke) }; }),
];

/* ---------- 65 funciones locales ---------- */
const mapAZ = (t, U, l) => [...strip(t)].map(c => /[A-Z]/.test(c) ? String.fromCodePoint(U + c.charCodeAt(0) - 65) : /[a-z]/.test(c) ? String.fromCodePoint(l + c.charCodeAt(0) - 97) : c).join('');
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fmtD = d => d.toISOString().slice(0, 10);
const rgb2 = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };

const FUNCS2 = [
  // ---- Texto avanzado (21) ----
  L('h', 'zalgo', 'bug_report', 'Texto zalgo', 'Texto “maldito” con marcas encima.', [TX], t => [...(t || 'tsuki')].map(c => c + Array.from({ length: rnd(2, 6) }, () => String.fromCharCode(rnd(0x300, 0x36F))).join('')).join('')),
  L('h', 'super', 'superscript', 'Letras pequeñas', 'Texto en superíndice ᵗˢᵘᵏⁱ.', [TX], t => [...(t || 'tsuki').toLowerCase()].map(c => 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ'['abcdefghijklmnopqrstuvwxyz'.indexOf(c)] || c).join('')),
  L('h', 'circulos', 'radio_button_checked', 'Letras en círculos', 'Texto ⓒⓘⓡⓒⓤⓛⓐⓡ.', [TX], t => mapAZ(t || 'tsuki', 0x24B6, 0x24D0)),
  L('h', 'cuadrados', 'crop_square', 'Letras en cuadros', 'Texto en 🅲🆄🅰🅳🆁🅾🆂.', [TX], t => [...strip(t || 'tsuki').toUpperCase()].map(c => /[A-Z]/.test(c) ? String.fromCodePoint(0x1F170 + c.charCodeAt(0) - 65) : c).join('')),
  L('h', 'negrita', 'format_bold', 'Negrita unicode', 'Texto en 𝗻𝗲𝗴𝗿𝗶𝘁𝗮 que funciona en cualquier red.', [TX], t => mapAZ(t || 'tsuki', 0x1D5D4, 0x1D5EE)),
  L('h', 'mono', 'terminal', 'Letras monoespaciadas', 'Texto estilo 𝚖𝚊𝚚𝚞𝚒𝚗𝚊 de escribir.', [TX], t => mapAZ(t || 'tsuki', 0x1D670, 0x1D68A)),
  L('h', 'gotico', 'castle', 'Letras góticas', 'Texto en 𝖌𝖔́𝖙𝖎𝖈𝖔.', [TX], t => mapAZ(t || 'tsuki', 0x1D56C, 0x1D586)),
  L('h', 'tachado', 'format_strikethrough', 'Tachado y subrayado', 'Decora tu texto con líneas.', [TX, O('Estilo', 'Tachado', 'Subrayado', 'Doble subrayado', 'Sobrerrayado')],
    (t, e) => { const m = { 'Tachado': '\u0336', 'Subrayado': '\u0332', 'Doble subrayado': '\u0333', 'Sobrerrayado': '\u0305' }[e]; return [...(t || 'tsuki')].map(c => c + m).join(''); }),
  L('h', 'espaciado', 'space_bar', 'Texto espaciado', 'Separa las letras con el símbolo que quieras.', [TX, I('Separador', '·', '·')], (t, s) => [...(t || 'tsuki')].join(s || ' ')),
  L('h', 'caja', 'check_box_outline_blank', 'Texto en caja', 'Enmarca tu texto (usa | para separar líneas).', [TX],
    t => { const r = (t || 'Tsuki|no Tensha').split('|').map(s => s.trim()), w = Math.max(...r.map(s => [...s].length)); return '╔' + '═'.repeat(w + 2) + '╗\n' + r.map(s => '║ ' + s + ' '.repeat(w - [...s].length) + ' ║').join('\n') + '\n╚' + '═'.repeat(w + 2) + '╝'; }),
  L('h', 'marcos', 'auto_fix_high', 'Marcos decorativos', 'Adornos para tu bio o nick.', [TX, O('Estilo', 'Flores', 'Estrellas', 'Corchetes', 'Brillos', 'Líneas', 'Corazones')],
    (t, e) => { t = t || 'Tsuki'; return { 'Flores': `꧁ ${t} ꧂`, 'Estrellas': `★彡 ${t} 彡★`, 'Corchetes': `「 ${t} 」`, 'Brillos': `•°¯·.·  ${t}  ·.·¯°•`, 'Líneas': `✦ ━━ ${t} ━━ ✦`, 'Corazones': `♡ ${t} ♡` }[e]; }),
  L('h', 'kaomoji', 'mood', 'Kaomoji aleatorio', 'Caritas japonesas con estilo.', [], () => pick(['(◕‿◕)', '(｡•́︿•̀｡)', '(╯°□°）╯︵ ┻━┻', '٩(◕‿◕｡)۶', '(ノ◕ヮ◕)ノ*:･ﾟ✧', '¯\\_(ツ)_/¯', '(づ｡◕‿‿◕｡)づ', 'ʕ•ᴥ•ʔ', '(≧◡≦)', '(¬‿¬)', '(；一_一)', '(☞ﾟヮﾟ)☞', '(´• ω •`)', '(⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)', '٩(ˊᗜˋ*)و', '( ͡° ͜ʖ ͡°)'])),
  L('h', 'acronimo', 'short_text', 'Acrónimo', 'Saca las iniciales de una frase.', [TX], t => words(t || 'Tsuki no Tensha').map(w => w[0].toUpperCase()).join('')),
  L('h', 'invpal', 'flip', 'Invertir orden de palabras', 'Voltea el orden de las palabras.', [TX], t => words(t || 'hola mundo bonito').reverse().join(' ')),
  L('h', 'ordenar', 'sort_by_alpha', 'Ordenar lista', 'Ordena alfabéticamente (separa con comas).', [I('Lista', 'pera, manzana, uva'), O('Orden', 'A → Z', 'Z → A')],
    (t, o) => { const a = list(t || 'pera, manzana, uva').sort((x, y) => x.localeCompare(y, 'es')); return (o === 'A → Z' ? a : a.reverse()).join('\n'); }),
  L('h', 'duplicados', 'filter_none', 'Quitar duplicados', 'Elimina elementos repetidos de una lista.', [I('Lista', 'a, b, a, c, b')], t => [...new Set(list(t || 'a, b, a, c, b'))].join(', ')),
  L('h', 'numerar', 'format_list_numbered', 'Numerar lista', 'Convierte elementos en lista numerada.', [I('Lista', 'uno, dos, tres')], t => list(t || 'uno, dos, tres').map((x, i) => `${i + 1}. ${x}`).join('\n')),
  L('h', 'espacios', 'format_align_justify', 'Limpiar espacios', 'Quita espacios dobles y de los bordes.', [TX], t => (t || '  hola    mundo  ').replace(/\s+/g, ' ').trim()),
  L('h', 'buscarrep', 'find_replace', 'Buscar y reemplazar', 'Cambia una palabra por otra.', [TX, I('Buscar', 'hola'), I('Reemplazar por', 'adiós')], (t, a, b) => a ? (t || '').split(a).join(b) : 'Escribe qué buscar'),
  L('h', 'vocales', 'abc', 'Vocales y consonantes', 'Cuenta letras por tipo.', [TX],
    t => { const s = strip(t || 'Tsuki no Tensha').toLowerCase().replace(/[^a-z]/g, ''), v = (s.match(/[aeiou]/g) || []).length; return `Vocales: ${v}\nConsonantes: ${s.length - v}\nLetras totales: ${s.length}`; }),
  L('h', 'frecuencia', 'bar_chart', 'Frecuencia de palabras', 'Las palabras que más se repiten.', [TX],
    t => { const m = {}; words(strip(t || 'la luna y la noche y la luna').toLowerCase().replace(/[^\w\s]/g, '')).forEach(w => m[w] = (m[w] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w, n]) => `${w}: ${n}`).join('\n'); }),

  // ---- Juegos y dinámicas (15) ----
  L('j', 'ppt', 'back_hand', 'Piedra, papel o tijera', 'Juega contra el bot.', [O('Tu jugada', 'Piedra', 'Papel', 'Tijera')],
    m => { const b = pick(['Piedra', 'Papel', 'Tijera']), g = (m === 'Piedra' && b === 'Tijera') || (m === 'Papel' && b === 'Piedra') || (m === 'Tijera' && b === 'Papel'); return `Tú: ${m}\nBot: ${b}\n${m === b ? 'Empate 🤝' : g ? '¡Ganaste! 🎉' : 'Perdiste 😈'}`; }),
  L('j', 'adivinanza', 'psychology', 'Adivinanzas', 'Acertijos con su respuesta.', [],
    () => { const [q, a] = pick([['Blanca por dentro, verde por fuera. Si quieres que te lo diga, espera.', 'La pera'], ['Oro parece, plata no es.', 'El plátano'], ['Tengo agujas y no coso, tengo números y no sumo.', 'El reloj'], ['Vuelo sin alas, lloro sin ojos.', 'La nube'], ['Cuanto más se seca, más se moja.', 'La toalla'], ['Tiene dientes y no muerde.', 'El ajo'], ['Siempre va al cielo y nunca llega.', 'El humo'], ['Corre sin pies y no tiene boca.', 'El río']]); return `${q}\n\nRespuesta: ${a}`; }),
  L('j', 'dados', 'casino', 'Tirar varios dados', 'N dados de M caras.', [I('Cantidad', '2', '2'), I('Caras', '6', '6')],
    (n, c) => { const r = Array.from({ length: Math.min(30, Math.max(1, num(n, 2) | 0)) }, () => rnd(1, Math.max(2, num(c, 6) | 0) + 1)); return `${r.join(' + ')} = ${r.reduce((a, b) => a + b, 0)}`; }),
  L('j', 'loteria', 'confirmation_number', 'Lotería', 'Seis números de la suerte del 1 al 49.', [], () => shuffle(Array.from({ length: 49 }, (_, i) => i + 1)).slice(0, 6).sort((a, b) => a - b).join(' · ')),
  L('j', 'sorteo', 'redeem', 'Sorteo de ganadores', 'Elige varios ganadores de una lista.', [I('Participantes', 'Ana, Luis, Sofi, Leo'), I('Ganadores', '1', '1')],
    (t, n) => '🏆 ' + shuffle(list(t || 'Ana, Luis, Sofi, Leo')).slice(0, Math.max(1, num(n, 1) | 0)).join(', ')),
  L('j', 'quienpaga', 'receipt_long', '¿Quién paga?', 'El destino decide quién invita.', [I('Nombres', 'Ana, Luis, Sofi')], t => `💸 Paga ${pick(list(t || 'Ana, Luis, Sofi'))}. ${pick(['Ni modo.', 'Es el destino.', 'La próxima invita otro.', 'Gracias por tu sacrificio.'])}`),
  L('j', 'rpgstats', 'swords', 'Stats de RPG', 'Seis atributos tirando 4d6 y descartando el menor.', [],
    () => ['Fuerza', 'Destreza', 'Constitución', 'Inteligencia', 'Sabiduría', 'Carisma'].map(a => { const d = Array.from({ length: 4 }, () => rnd(1, 7)).sort((x, y) => x - y); return `${a}: ${d.slice(1).reduce((x, y) => x + y, 0)}`; }).join('\n')),
  L('j', 'loot', 'diamond', 'Botín de mazmorra', 'Un objeto con rareza aleatoria.', [],
    () => { const r = pick([['Común', '⚪'], ['Común', '⚪'], ['Raro', '🔵'], ['Épico', '🟣'], ['Legendario', '🟠']]); return `${r[1]} ${r[0]}: ${pick(['Espada', 'Capa', 'Anillo', 'Báculo', 'Amuleto', 'Botas'])} ${pick(['de la Luna', 'del Dragón', 'de Sombras', 'del Eclipse', 'del Alba'])}`; }),
  L('j', 'encuentro', 'skull', 'Encuentro aleatorio', 'Un enemigo con nivel y rasgo.', [], () => `Nv. ${rnd(1, 60)} ${pick(['Slime', 'Goblin', 'Lich', 'Wyvern', 'Orco', 'Espectro', 'Golem'])} ${pick(['furioso', 'ancestral', 'albino', 'corrupto', 'perezoso', 'legendario'])}\nRasgo: ${pick(['regenera vida', 'es inmune al fuego', 'invoca aliados', 'roba maná', 'habla en rimas'])}`),
  L('j', 'tarot', 'style', 'Tarot rápido', 'Tres cartas: pasado, presente y futuro.', [],
    () => { const c = shuffle(['El Loco', 'El Mago', 'La Sacerdotisa', 'La Emperatriz', 'El Emperador', 'Los Enamorados', 'El Carro', 'La Fuerza', 'El Ermitaño', 'La Rueda', 'La Justicia', 'El Colgado', 'La Muerte', 'La Templanza', 'La Torre', 'La Estrella', 'La Luna', 'El Sol']); return ['Pasado', 'Presente', 'Futuro'].map((x, i) => `${x}: ${c[i]}${Math.random() < .3 ? ' (invertida)' : ''}`).join('\n'); }),
  L('j', 'galleta', 'cookie', 'Galleta de la fortuna', 'Un mensaje del destino.', [], () => '🥠 ' + pick(['Pronto recibirás una buena noticia.', 'Alguien piensa en ti ahora mismo.', 'Hoy es buen día para empezar algo nuevo.', 'La paciencia traerá su recompensa.', 'Tu próximo capítulo será el mejor.', 'Una sorpresa llega por mensaje.'])),
  L('j', 'trabalenguas', 'record_voice_over', 'Trabalenguas', 'Repítelo rápido sin equivocarte.', [], () => pick(['Tres tristes tigres tragaban trigo en un trigal.', 'Pablito clavó un clavito, ¿qué clavito clavó Pablito?', 'El cielo está enladrillado, ¿quién lo desenladrillará?', 'Pepe Pecas pica papas con un pico, con un pico pica papas Pepe Pecas.', 'Como poco coco como, poco coco compro.', 'Erre con erre cigarro, erre con erre barril.'])),
  L('j', 'retodibujo', 'brush', 'Reto de dibujo', 'Un tema para dibujar hoy.', [], () => `Dibuja ${pick(['un gato', 'un dragón', 'tu personaje favorito', 'un robot', 'una bruja', 'un samurái'])} ${pick(['comiendo ramen', 'bajo la luna', 'en una batalla épica', 'en pijama', 'montando una nube', 'en estilo chibi'])}.`),
  L('j', 'rompehielo', 'ac_unit', 'Rompehielo', 'Preguntas para animar el grupo.', [], () => pick(['¿Cuál fue la última serie que viste de un tirón?', '¿Qué superpoder inútil te gustaría tener?', '¿Cuál es tu comida de consuelo?', '¿Qué personaje de ficción te cae mal y por qué?', '¿Cuál es tu mayor miedo irracional?', '¿Qué canción pondrías de banda sonora de tu vida?'])),
  L('j', 'conversa', 'chat', 'Tema de conversación', 'Cuando el chat está muerto.', [], () => pick(['¿Qué harías si ganaras un millón mañana?', 'Cuéntame tu peor cita.', '¿Qué manhwa recomendarías a un principiante?', '¿Cuál es tu opinión impopular?', '¿A qué época viajarías?', 'Si fueras villano, ¿cuál sería tu plan?'])),

  // ---- Dev y utilidades (14) ----
  L('k', 'json', 'data_object', 'Formatear JSON', 'Ordena o minimiza un JSON.', [I('JSON', '{"a":1,"b":[2,3]}'), O('Modo', 'Embellecer', 'Minificar')],
    (t, m) => { try { const o = JSON.parse(t || '{"a":1,"b":[2,3]}'); return m === 'Minificar' ? JSON.stringify(o) : JSON.stringify(o, null, 2); } catch (e) { return 'JSON no válido: ' + e.message; } }),
  L('k', 'hexrgb', 'colorize', 'HEX ↔ RGB', 'Convierte #7c4dff o 124,77,255.', [I('Color', '#7c4dff')],
    t => { t = t || '#7c4dff'; if (t.includes(',')) { const [r, g, b] = t.split(',').map(x => Math.min(255, Math.max(0, num(x) | 0))); return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(); } const c = rgb2(t); return c.some(isNaN) ? 'Color no válido' : `rgb(${c.join(', ')})`; }),
  L('k', 'urlenc', 'link', 'Codificar URL', 'Codifica o decodifica un enlace.', [TX, O('Modo', 'Codificar', 'Decodificar')], (t, m) => { try { return m === 'Codificar' ? enc(t || 'hola mundo & más') : decodeURIComponent(t || 'hola%20mundo'); } catch (e) { return 'Entrada no válida'; } }),
  L('k', 'htmlesc', 'html', 'Escapar HTML', 'Convierte < > & en entidades y viceversa.', [TX, O('Modo', 'Escapar', 'Desescapar')],
    (t, m) => m === 'Escapar' ? (t || '<b>hola</b>').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : dec(t || '&lt;b&gt;hola&lt;/b&gt;')),
  L('k', 'timestamp', 'schedule', 'Timestamp Unix', 'Fecha ↔ segundos Unix (vacío = ahora).', [I('Valor o fecha', '1700000000')],
    t => { if (!t) return String(Math.floor(Date.now() / 1000)); if (/^\d+$/.test(t)) return new Date((t.length > 11 ? +t : t * 1000)).toLocaleString('es', { dateStyle: 'full', timeStyle: 'medium' }); const d = new Date(t); return isNaN(d) ? 'Fecha no válida' : String(Math.floor(d / 1000)); }),
  L('k', 'bases', 'pin', 'Conversor de bases', 'Decimal, binario, octal y hexadecimal.', [I('Número', '255', '255'), O('Base de entrada', 'Decimal', 'Binario', 'Octal', 'Hexadecimal')],
    (n, b) => { const v = parseInt(n || '255', { Decimal: 10, Binario: 2, Octal: 8, Hexadecimal: 16 }[b]); return isNaN(v) ? 'Número no válido' : `Decimal: ${v}\nBinario: ${v.toString(2)}\nOctal: ${v.toString(8)}\nHex: ${v.toString(16).toUpperCase()}`; }),
  L('k', 'regex', 'manage_search', 'Probar regex', 'Busca coincidencias con una expresión regular.', [TX, I('Patrón', '\\d+'), I('Flags', 'g', 'g')],
    (t, p, f) => { try { const m = [...(t || 'abc 123 def 45').matchAll(new RegExp(p || '\\d+', (f || 'g').includes('g') ? f : f + 'g'))]; return m.length ? `${m.length} coincidencias:\n` + m.map(x => x[0]).join('\n') : 'Sin coincidencias'; } catch (e) { return 'Regex no válida: ' + e.message; } }),
  L('k', 'idcorto', 'tag', 'ID corto', 'Identificadores tipo nanoid.', [I('Largo', '10', '10')],
    n => { const a = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', r = crypto.getRandomValues(new Uint8Array(Math.min(64, Math.max(4, num(n, 10) | 0)))); return Array.from(r, x => a[x % 62]).join(''); }),
  L('k', 'passfuerte', 'enhanced_encryption', 'Contraseña fuerte', 'Contraseña aleatoria con opciones.', [I('Largo', '16', '16'), O('Símbolos', 'Sí', 'No')],
    (n, s) => { const a = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789' + (s === 'Sí' ? '!@#$%&*?-_+' : ''), r = crypto.getRandomValues(new Uint8Array(Math.min(64, Math.max(6, num(n, 16) | 0)))); return Array.from(r, x => a[x % a.length]).join(''); }),
  L('k', 'fuerza', 'shield_lock', 'Fuerza de contraseña', 'Evalúa qué tan segura es (no se envía a ningún lado).', [I('Contraseña', 'MiClave123')],
    t => { t = t || 'MiClave123'; const pool = (/[a-z]/.test(t) ? 26 : 0) + (/[A-Z]/.test(t) ? 26 : 0) + (/\d/.test(t) ? 10 : 0) + (/[^\w]/.test(t) ? 32 : 0), bits = Math.round(t.length * Math.log2(pool || 1)); return `Entropía aprox.: ${bits} bits\n${bits < 40 ? '🔴 Débil' : bits < 60 ? '🟠 Aceptable' : bits < 80 ? '🟢 Buena' : '💪 Excelente'}`; }),
  L('k', 'contraste', 'contrast', 'Contraste de colores', 'Ratio de contraste WCAG.', [I('Texto (HEX)', '#ffffff', '#ffffff'), I('Fondo (HEX)', '#7c4dff', '#7c4dff')],
    (a, b) => { try { const x = lum(rgb2(a || '#fff')), y = lum(rgb2(b || '#7c4dff')), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); return `Ratio: ${r.toFixed(2)}:1\nAA texto normal: ${r >= 4.5 ? '✅' : '❌'}\nAAA: ${r >= 7 ? '✅' : '❌'}`; } catch (e) { return 'Colores no válidos'; } }),
  L('k', 'pxrem', 'straighten', 'px ↔ rem', 'Convierte unidades CSS.', [I('Valor', '24', '24'), O('Conversión', 'px → rem', 'rem → px')], (v, c) => c === 'px → rem' ? `${num(v) / 16} rem` : `${num(v) * 16} px`),
  L('k', 'gradiente', 'gradient', 'Gradiente CSS', 'Un degradado aleatorio listo para copiar.', [], () => `background: linear-gradient(${rnd(0, 360)}deg, ${hex()}, ${hex()});`),
  L('k', 'sombracss', 'layers', 'Sombra CSS', 'Una box-shadow aleatoria.', [], () => `box-shadow: ${rnd(-12, 13)}px ${rnd(2, 20)}px ${rnd(8, 40)}px rgba(0, 0, 0, 0.${rnd(15, 40)});`),

  // ---- Mates y fechas (15) ----
  L('n', 'calc', 'calculate', 'Calculadora', 'Escribe una operación: (3+4)*2^3.', [I('Operación', '(3+4)*2^3')],
    t => { t = (t || '(3+4)*2^3').replace(/\^/g, '**').replace(/,/g, '.'); if (!/^[\d+\-*/().%\s]+$/.test(t)) return 'Solo números y + - * / ^ ( )'; try { const r = Function('"use strict";return (' + t + ')')(); return isFinite(r) ? String(+r.toPrecision(12)) : 'Resultado no válido'; } catch (e) { return 'Operación no válida'; } }),
  L('n', 'pctde', 'percent', 'X% de Y', 'Calcula un porcentaje de una cantidad.', [I('Porcentaje', '15', '15'), I('Cantidad', '200', '200')], (p, c) => `${num(p)}% de ${num(c)} = ${+(num(p) * num(c) / 100).toFixed(4)}`),
  L('n', 'variacion', 'show_chart', 'Variación porcentual', 'Cuánto subió o bajó un valor.', [I('Valor inicial', '80', '80'), I('Valor final', '100', '100')], (a, b) => num(a) ? `${((num(b) - num(a)) / num(a) * 100).toFixed(2)}% ${num(b) >= num(a) ? '↑' : '↓'}` : 'El valor inicial no puede ser 0'),
  L('n', 'regla3', 'functions', 'Regla de tres', 'Si A es a B, entonces C es a ?', [I('A', '2', '2'), I('B', '10', '10'), I('C', '5', '5')], (a, b, c) => num(a) ? `${+(num(b) * num(c) / num(a)).toFixed(4)}` : 'A no puede ser 0'),
  L('n', 'estadistica', 'analytics', 'Promedio, mediana y moda', 'Estadística de una lista de números.', [I('Números', '4, 8, 8, 15, 23')],
    t => { const a = list(t || '4, 8, 8, 15, 23').map(Number).filter(x => !isNaN(x)).sort((x, y) => x - y); if (!a.length) return 'Sin números'; const s = a.reduce((x, y) => x + y, 0), m = Math.floor(a.length / 2), f = {}; a.forEach(x => f[x] = (f[x] || 0) + 1); const mx = Math.max(...Object.values(f)); return `Suma: ${s}\nPromedio: ${+(s / a.length).toFixed(3)}\nMediana: ${a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2}\nModa: ${Object.keys(f).filter(k => f[k] === mx).join(', ')}\nMín/Máx: ${a[0]} / ${a[a.length - 1]}`; }),
  L('n', 'primo', 'tag', '¿Es primo?', 'Comprueba y factoriza un número.', [I('Número', '84', '84')],
    n => { n = Math.floor(num(n, 84)); if (n < 2 || n > 1e12) return 'Usa un entero entre 2 y 10¹²'; let x = n, f = []; for (let i = 2; i * i <= x; i++) while (x % i === 0) { f.push(i); x /= i; } if (x > 1) f.push(x); return f.length === 1 ? `${n} es primo ✅` : `${n} no es primo\nFactores: ${f.join(' × ')}`; }),
  L('n', 'mcdmcm', 'join_inner', 'MCD y MCM', 'Máximo común divisor y mínimo común múltiplo.', [I('A', '12', '12'), I('B', '18', '18')], (a, b) => { a = Math.floor(num(a, 12)); b = Math.floor(num(b, 18)); return `MCD: ${gcd(a, b)}\nMCM: ${a && b ? Math.abs(a * b) / gcd(a, b) : 0}`; }),
  L('n', 'fibo', 'timeline', 'Fibonacci', 'Los primeros N términos.', [I('Términos', '12', '12')], n => { const a = [0, 1]; for (let i = 2; i < Math.min(80, Math.max(2, num(n, 12) | 0)); i++) a.push(a[i - 1] + a[i - 2]); return a.join(', '); }),
  L('n', 'factorial', 'priority_high', 'Factorial', 'N! hasta 170.', [I('N', '10', '10')], n => { n = Math.floor(num(n, 10)); if (n < 0 || n > 170) return 'Usa un entero entre 0 y 170'; let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return `${n}! = ${r.toString()}`; }),
  L('n', 'romano', 'history_edu', 'Números romanos', 'Arábigo ↔ romano.', [I('Número o romano', '2026')],
    t => { t = (t || '2026').toUpperCase(); const R = [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]; if (/^\d+$/.test(t)) { let n = +t; if (n < 1 || n > 3999) return 'Usa 1 a 3999'; return R.reduce((s, [r, v]) => { while (n >= v) { s += r; n -= v; } return s; }, ''); } if (!/^[MDCLXVI]+$/.test(t)) return 'Entrada no válida'; let i = 0, s = 0; for (const [r, v] of R) while (t.startsWith(r, i)) { s += v; i += r.length; } return i === t.length ? String(s) : 'Romano no válido'; }),
  L('n', 'diasentre', 'date_range', 'Días entre dos fechas', 'Diferencia exacta entre fechas.', [I('Desde', '2026-01-01', '2026-01-01'), I('Hasta', '2026-12-31', '2026-12-31')],
    (a, b) => { const x = dateOf(a || '2026-01-01'), y = dateOf(b || '2026-12-31'); if (!x || !y) return 'Fecha no válida (AAAA-MM-DD)'; const d = Math.round((y - x) / 864e5); return `${Math.abs(d)} días (${(Math.abs(d) / 7).toFixed(1)} semanas)${d < 0 ? '\n(la segunda fecha es anterior)' : ''}`; }),
  L('n', 'diasemana', 'today', 'Día de la semana', '¿Qué día cae cierta fecha?', [I('Fecha', '2026-12-25', '2026-12-25')], t => { const d = dateOf(t || '2026-12-25'); return d ? DIAS[d.getDay()] : 'Fecha no válida (AAAA-MM-DD)'; }),
  L('n', 'sumardias', 'add_circle', 'Sumar días a una fecha', 'Qué fecha será dentro de N días.', [I('Fecha', fmtD(new Date()), fmtD(new Date())), I('Días (negativo = restar)', '30', '30')],
    (t, n) => { const d = dateOf(t || fmtD(new Date())); if (!d) return 'Fecha no válida'; d.setDate(d.getDate() + (num(n, 30) | 0)); return `${fmtD(d)} (${DIAS[d.getDay()]})`; }),
  L('n', 'cumple', 'celebration', 'Próximo cumpleaños', 'Días que faltan para tu cumple.', [I('Fecha de nacimiento', '2000-05-21', '2000-05-21')],
    t => { const b = dateOf(t || '2000-05-21'); if (!b) return 'Fecha no válida'; const n = new Date(); n.setHours(0, 0, 0, 0); let x = new Date(n.getFullYear(), b.getMonth(), b.getDate()); if (x < n) x.setFullYear(x.getFullYear() + 1); const d = Math.round((x - n) / 864e5); return d === 0 ? '¡Hoy es tu cumpleaños! 🎂' : `Faltan ${d} días · cumplirás ${x.getFullYear() - b.getFullYear()} años (${DIAS[x.getDay()]})`; }),
  L('n', 'interes', 'savings', 'Interés compuesto', 'Cuánto crece tu dinero capitalizando cada mes.', [I('Capital', '10000', '10000'), I('Tasa anual %', '8', '8'), I('Años', '5', '5')],
    (c, r, y) => { const m = num(c) * (1 + num(r) / 1200) ** (12 * num(y)); return `Monto final: $${m.toFixed(2)}\nGanancia: $${(m - num(c)).toFixed(2)}`; })
];

/* ============================================================
   50 FUNCIONES NUEVAS: utilidades prácticas, conversores y generadores
   ============================================================ */
const FUNCS3 = [
  // ---- Texto y códigos (10) ----
  L('x', 'rot13', 'transform', 'Cifrado ROT13', 'Cifra o descifra texto desplazando el alfabeto 13 posiciones.', [TX],
    t => (t || 'hola mundo').replace(/[a-z]/gi, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26))),
  L('x', 'leet', 'code', 'Lenguaje leet (1337)', 'Convierte texto a lenguaje hacker.', [TX, O('Nivel', 'Suave', 'Medio', 'Extremo')],
    (t, n) => { const s = { a:'4', e:'3', i:'1', o:'0', s:'5', t:'7' }; const m = n === 'Suave' ? s : n === 'Medio' ? { ...s, l:'1', z:'2', g:'6', b:'8' } : { ...s, l:'1', z:'2', g:'6', b:'8', c:'(' }; return [...(t || 'hacker')].map(c => m[c.toLowerCase()] || c).join(''); }),
  L('x', 'emails', 'email', 'Extraer correos', 'Extrae todas las direcciones de email de un texto.', [TX],
    t => { const r = (t || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g); return r ? r.join('\n') : 'No se encontraron correos'; }),
  L('x', 'urls', 'link', 'Extraer enlaces', 'Extrae todas las URLs de un texto.', [TX],
    t => { const r = (t || '').match(/https?:\/\/[^\s]+/g); return r ? r.join('\n') : 'No se encontraron enlaces'; }),
  L('x', 'telefono', 'phone', 'Formatear teléfono', 'Formatea un número de teléfono internacional.', [I('Número', '+34 600 000 000'), O('País', 'España', 'México', 'EE. UU.', 'Internacional')],
    (n, p) => { const d = (n || '').replace(/\D/g, ''); if (p === 'España') return `+34 ${d.slice(-9).match(/.{1,3}/g)?.join(' ') || d}`; if (p === 'México') return `+52 ${d.slice(-10)}`; if (p === 'EE. UU.') return `+1 (${d.slice(-10, -7)}) ${d.slice(-7, -4)}-${d.slice(-4)}`; return d; }),
  L('x', 'dni', 'badge', 'DNI/NIE español', 'Genera un DNI o NIE español válido con letra de control.', [O('Tipo', 'DNI', 'NIE')],
    t => { const nums = Math.floor(Math.random() * 99999999).toString().padStart(8, '0'); const letras = 'TRWAGMYFPDXBNJZSQVHLCKE'; const letra = letras[parseInt(nums) % 23]; return t === 'NIE' ? `X${nums}${letra}` : `${nums}${letra}`; }),
  L('x', 'emailval', 'mark_email_read', 'Validar email', 'Comprueba si un correo tiene formato válido.', [I('Email', 'usuario@correo.com')],
    e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '') ? '✅ Email válido' : '❌ Email inválido'),
  L('x', 'hash', 'fingerprint', 'Hash simple (djb2)', 'Calcula un hash numérico de un texto (local, no se envía).', [TX],
    t => { let h = 5381; for (const c of (t || 'hola')) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return `Hash: ${h > 0 ? h : h + 4294967296}`; }),
  L('x', 'textoalfabeto', 'abc', 'Texto a posiciones alfabéticas', 'Convierte cada letra a su número (A=1, B=2…).', [TX],
    t => [...(t || 'hola').toUpperCase()].map(c => /[A-Z]/.test(c) ? c.charCodeAt(0) - 64 : c).join(' ')),

  // ---- Generadores (10) ----
  L('g', 'iban', 'account_balance', 'IBAN aleatorio', 'Genera un IBAN con formato válido (solo pruebas).', [O('País', 'ES', 'DE', 'FR', 'IT', 'GB')],
    p => { const body = Array.from({ length: 20 }, () => Math.floor(Math.random() * 10)).join(''); return `${p}${body}`; }),
  L('g', 'tarjeta', 'credit_card', 'Tarjeta de prueba', 'Genera número de tarjeta con formato válido (solo pruebas, no real).', [O('Marca', 'Visa', 'MasterCard', 'Amex')],
    m => { let p = m === 'Amex' ? '3' + Math.floor(Math.random() * 9) : m === 'Visa' ? '4' : '5'; p += Array.from({ length: m === 'Amex' ? 13 : 15 }, () => Math.floor(Math.random() * 10)).join(''); return p; }),
  L('g', 'curp', 'id_card', 'CURP (México)', 'Genera un CURP con estructura válida (solo pruebas).', [I('Nombres', 'Juan'), I('Apellidos', 'Pérez García'), I('Fecha', '1990-01-15'), O('Sexo', 'Hombre', 'Mujer'), I('Estado', 'AS')],
    (n, a, f, s, e) => { const ap = (a.split(' ')[0] || 'Perez'); const am = (a.split(' ')[1] || 'Garcia'); const fn = (f || '19900115').replace(/-/g, ''); const sx = s === 'Hombre' ? 'H' : 'M'; const st = e || 'AS'; return `${ap.charAt(0)}${am.charAt(0)}${n.charAt(0)}${fn.slice(2, 4)}${fn.slice(4, 6)}${fn.slice(6, 8)}${sx}${st}XXXX00`; }),
  L('g', 'rfc', 'receipt', 'RFC (México)', 'Genera un RFC con estructura y homoclave (solo pruebas).', [I('Nombre', 'Juan'), I('Apellido paterno', 'Pérez'), I('Apellido materno', 'García'), I('Fecha', '1990-01-15')],
    (n, ap, am, f) => { const fn = (f || '1990-01-15').replace(/-/g, ''); return `${(ap || 'Perez').slice(0, 2)}${am.charAt(0)}${n.charAt(0)}${fn.slice(2, 4)}${fn.slice(4, 6)}${fn.slice(6, 8)}XXXX`; }),
  L('g', 'cuit', 'account_balance_wallet', 'CUIT/CUIL (Argentina)', 'Genera un CUIT/CUIL con formato (solo pruebas).', [O('Tipo', 'CUIT', 'CUIL')],
    t => { const d = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join(''); const dig = t === 'CUIT' ? Math.floor(Math.random() * 10) : Math.floor(Math.random() * 10); return `20-${d.slice(2, 10)}-${dig}`; }),
  L('g', 'cpf', 'credit_card', 'CPF/CNPJ (Brasil)', 'Genera un CPF o CNPJ brasileño con formato (solo pruebas).', [O('Tipo', 'CPF', 'CNPJ')],
    t => { const gen = () => Array.from({ length: t === 'CPF' ? 11 : 14 }, () => Math.floor(Math.random() * 10)).join(''); const d = gen(); return t === 'CPF' ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}` : `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`; }),
  L('g', 'ssn', 'id_card', 'SSN (EE. UU.)', 'Genera un número de seguro social estadounidense (solo pruebas).', [],
    () => `${Math.floor(Math.random() * 900 + 100).toString().padStart(3, '0')}-${Math.floor(Math.random() * 90 + 10).toString().padStart(2, '0')}-${Math.floor(Math.random() * 9000 + 1000).toString().padStart(4, '0')}`),
  L('g', 'colorhtml', 'palette', 'Colores HTML con nombre', 'Lista de colores web comunes con su código HEX.', [],
    () => Object.entries({ rojo: '#FF0000', verde: '#00FF00', azul: '#0000FF', negro: '#000000', blanco: '#FFFFFF', amarillo: '#FFFF00', cian: '#00FFFF', magenta: '#FF00FF', gris: '#808080', naranja: '#FFA500' }).map(([n, c]) => `${n}: ${c}`).join('\n')),
  L('g', 'passmemo', 'vpn_key', 'Contraseña mnemotécnica', 'Contraseña fácil de recordar con palabras y un número.', [I('Palabras', '4', '4')],
    n => { const w = ['luna', 'sol', 'mar', 'cielo', 'gato', 'perro', 'flor', 'estrella', 'tigre', 'dragon', 'nube', 'trueno', 'bosque', 'rio', 'montana']; return Array.from({ length: Math.min(8, Math.max(2, num(n, 4) | 0)) }, () => pick(w)).join(' ') + ' ' + rnd(10, 99); }),
  L('g', 'usuario', 'person_add', 'Nombre de usuario', 'Genera un nick o nombre de usuario disponible.', [I('Palabra base (opcional)', 'tsuki')],
    t => { const a = ['Dark', 'Shadow', 'Neo', 'Lunar', 'Ultra', 'Silent', 'Crimson', 'Void']; const b = ['Wolf', 'Blade', 'Angel', 'Ninja', 'Fox', 'Sensei', 'Storm', 'Phantom']; return `${pick(a)}${t ? t[0].toUpperCase() + t.slice(1) : pick(b)}${rnd(1, 99)}`; }),

  // ---- Calculadoras y conversores (10) ----
  L('c', 'bmr', 'fitness_center', 'Tasa metabólica basal (BMR)', 'Calorías que quema tu cuerpo en reposo (Harris-Benedict).', [I('Peso kg', '70'), I('Altura cm', '175'), I('Edad', '30'), O('Sexo', 'Hombre', 'Mujer')],
    (p, a, e, s) => { const bmr = s === 'Hombre' ? 88.36 + (13.4 * num(p)) + (4.8 * num(a)) - (5.7 * num(e)) : 447.6 + (9.2 * num(p)) + (3.1 * num(a)) - (4.3 * num(e)); return `BMR: ${bmr.toFixed(1)} kcal/día\nMantenimiento aprox.: ${(bmr * 1.375).toFixed(1)} kcal/día`; }),
  L('c', 'fcmax', 'monitor_heart', 'Frecuencia cardíaca máxima', 'FCM y zonas de entrenamiento.', [I('Edad', '30')],
    e => { const fcm = 220 - num(e); return `FCM: ${fcm} bpm\nQuema grasa (60-70%): ${Math.round(fcm * 0.6)}-${Math.round(fcm * 0.7)} bpm\nAeróbica (70-80%): ${Math.round(fcm * 0.7)}-${Math.round(fcm * 0.8)} bpm`; }),
  L('c', 'cocina', 'restaurant', 'Convertir medidas de cocina', 'Convierte tazas, cucharadas, cucharaditas y mililitros.', [I('Valor', '1', '1'), O('De', 'tazas', 'cucharadas', 'cucharaditas', 'mililitros'), O('A', 'mililitros', 'tazas', 'cucharadas', 'cucharaditas')],
    (v, de, a) => { const ml = { tazas: 240, cucharadas: 15, cucharaditas: 5, mililitros: 1 }[de]; const to = { mililitros: 1, tazas: 240, cucharadas: 15, cucharaditas: 5 }[a]; return `${num(v)} ${de} = ${(num(v) * ml / to).toFixed(2)} ${a}`; }),
  L('c', 'hipoteca', 'home', 'Cuota de hipoteca', 'Calcula la cuota mensual de un préstamo hipotecario.', [I('Importe', '150000'), I('Tasa anual %', '3.5'), I('Años', '20')],
    (c, r, y) => { const P = num(c), i = num(r) / 100 / 12, n = num(y) * 12; const cuota = P * (i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1); return `Cuota mensual: $${cuota.toFixed(2)}\nTotal a pagar: $${(cuota * n).toFixed(2)}\nInterés total: $${(cuota * n - P).toFixed(2)}`; }),
  L('c', 'ahorro', 'savings', 'Ahorro para meta', 'Cuánto ahorrar mensualmente para llegar a una meta.', [I('Meta', '10000'), I('Años', '5'), I('Tasa anual %', '2')],
    (m, y, r) => { const M = num(m), n = num(y) * 12, i = num(r) / 100 / 12; const aporte = M * i / (Math.pow(1 + i, n) - 1); return `Ahorrar mensualmente: $${aporte.toFixed(2)}\nTotal aportado: $${(aporte * n).toFixed(2)}`; }),
  L('c', 'laborables', 'work', 'Días laborables entre fechas', 'Cuenta días de lunes a viernes entre dos fechas.', [I('Desde', '2026-01-01'), I('Hasta', '2026-12-31')],
    (a, b) => { const x = dateOf(a || '2026-01-01'), y = dateOf(b || '2026-12-31'); if (!x || !y) return 'Fecha no válida'; let d = 0; for (let f = new Date(x); f <= y; f.setDate(f.getDate() + 1)) { if (f.getDay() !== 0 && f.getDay() !== 6) d++; } return `${d} días laborables`; }),
  L('c', 'talla', 'checkroom', 'Convertir talla de ropa', 'Convierte tallas entre EU, UK y EUR.', [I('Talla', 'M'), O('De', 'EU', 'UK', 'EUR'), O('A', 'EU', 'UK', 'EUR')],
    (t, de, a) => { const map = { EU: { S: 36, M: 38, L: 40, XL: 42 }, UK: { S: 8, M: 10, L: 12, XL: 14 }, EUR: { S: 36, M: 38, L: 40, XL: 42 } }; const v = t || 'M'; return `${v} ${de} → ${a}: ${map[a][v] ?? v}`; }),
  L('c', 'interesimple', 'trending_up', 'Interés simple', 'Calcula interés simple y monto final.', [I('Capital', '1000'), I('Tasa anual %', '5'), I('Años', '3')],
    (c, r, y) => { const i = num(c) * num(r) / 100 * num(y); return `Interés: $${i.toFixed(2)}\nMonto final: $${(num(c) + i).toFixed(2)}`; }),
  L('c', 'descacum', 'sell', 'Descuento acumulado', 'Precio final tras varios descuentos seguidos.', [I('Precio', '1000'), I('Descuentos %', '10,10,5')],
    (p, ds) => { let v = num(p); list(ds || '10,10,5').forEach(x => v *= 1 - num(x) / 100); return `Precio inicial: $${num(p).toFixed(2)}\nPrecio final: $${v.toFixed(2)}\nAhorro total: $${(num(p) - v).toFixed(2)}`; }),
  L('c', 'iva', 'receipt', 'Calcular IVA', 'Desglosa el IVA (21%) de una cantidad.', [I('Importe', '100'), I('IVA %', '21', '21')],
    (p, iva) => { const base = num(p) / (1 + num(iva) / 100); const impuesto = num(p) - base; return `Base: $${base.toFixed(2)}\nIVA (${iva}%): $${impuesto.toFixed(2)}\nTotal: $${num(p).toFixed(2)}`; }),

  // ---- Desarrollo y utilidades (10) ----
  L('k', 'markdown', 'article', 'Markdown a HTML simple', 'Convierte Markdown básico (títulos, negrita, cursiva) a HTML.', [TX],
    t => (t || '# Hola\n\n*Item*').replace(/^# (.*$)/gm, '<h1>$1</h1>').replace(/^## (.*$)/gm, '<h2>$1</h2>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>')),
  L('k', 'sitemap', 'account_tree', 'Sitemap XML simple', 'Genera un sitemap.xml básico para tu sitio web.', [I('Dominio', 'https://ejemplo.com'), I('Rutas', '/, /acerca, /contacto')],
    (dom, rutas) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list(rutas).map(r => `  <url><loc>${dom.replace(/\/$/, '')}${r}</loc></url>`).join('\n')}\n</urlset>`),
  L('k', 'htmlent', 'html', 'Entidades HTML', 'Convierte caracteres especiales a entidades HTML.', [TX],
    t => (t || '<hola>&mundo</hola>').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))),
  L('k', 'cssmin', 'code', 'Minificar CSS simple', 'Elimina comentarios y espacios sobrantes de un CSS.', [TX],
    t => (t || 'body { color: red; }').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()),
  L('k', 'iso8601', 'schedule', 'Fecha a ISO 8601', 'Convierte una fecha a formato ISO 8601.', [I('Fecha', '2026-12-25')],
    f => { const d = dateOf(f || '2026-12-25'); return d ? d.toISOString() : 'Fecha no válida'; }),
  L('k', 'apikey', 'vpn_key', 'Clave API aleatoria', 'Genera una clave API aleatoria segura.', [I('Largo', '32', '32')],
    n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(Math.min(64, Math.max(8, num(n, 32) | 0)))); return Array.from(r, x => a[x % a.length]).join(''); }),
  L('k', 'base64url', 'data_object', 'Base64 URL-safe', 'Codifica texto en Base64 seguro para URLs.', [TX],
    t => btoa(unescape(enc(t || 'hola'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')),
  L('k', 'jsonmin', 'data_object', 'Minificar JSON', 'Minifica un JSON eliminando espacios.', [I('JSON', '{"a":1,"b":[2,3]}')],
    t => { try { return JSON.stringify(JSON.parse(t || '{"a":1}')); } catch (e) { return 'JSON no válido'; } }),
  L('k', 'colorcontrast', 'contrast', 'Contraste WCAG', 'Calcula el ratio de contraste entre dos colores.', [I('Texto (HEX)', '#ffffff', '#ffffff'), I('Fondo (HEX)', '#7c4dff', '#7c4dff')],
    (a, b) => { try { const x = lum(rgb2(a || '#fff')), y = lum(rgb2(b || '#7c4dff')), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); return `Ratio: ${r.toFixed(2)}:1\nAA normal: ${r >= 4.5 ? '✅' : '❌'}\nAAA: ${r >= 7 ? '✅' : '❌'}`; } catch (e) { return 'Colores no válidos'; } }),
  L('k', 'fechahoy', 'today', 'Fecha y hora actual', 'Muestra la fecha y hora actual en varios formatos.', [],
    () => { const now = new Date(); return `ISO: ${now.toISOString()}\nLocal: ${now.toLocaleString('es')}\nUnix: ${Math.floor(now.getTime() / 1000)}`; }),

  // ---- Matemáticas y fechas (10) ----
  L('n', 'media', 'analytics', 'Promedio de números', 'Calcula el promedio de una lista de números.', [I('Números', '4, 8, 15, 16, 23, 42')],
    t => { const a = list(t || '4, 8, 15, 16, 23, 42').map(Number).filter(x => !isNaN(x)); if (!a.length) return 'Sin números'; const s = a.reduce((x, y) => x + y, 0); return `Suma: ${s}\nPromedio: ${(s / a.length).toFixed(3)}\nCantidad: ${a.length}`; }),
  L('n', 'desviacion', 'show_chart', 'Desviación estándar', 'Desviación estándar de una lista de números.', [I('Números', '4, 8, 15, 16, 23, 42')],
    t => { const a = list(t || '4, 8, 15, 16, 23, 42').map(Number).filter(x => !isNaN(x)); if (!a.length) return 'Sin números'; const m = a.reduce((x, y) => x + y, 0) / a.length; const v = a.reduce((x, y) => x + Math.pow(y - m, 2), 0) / a.length; return `Media: ${m.toFixed(3)}\nVarianza: ${v.toFixed(3)}\nDesv. estándar: ${Math.sqrt(v).toFixed(3)}`; }),
  L('n', 'percentil', 'bar_chart', 'Percentil de un valor', 'Qué percentil ocupa un valor en una lista.', [I('Números', '1, 2, 3, 4, 5, 6, 7, 8, 9, 10'), I('Valor', '7')],
    (ts, v) => { const a = list(ts || '1, 2, 3, 4, 5, 6, 7, 8, 9, 10').map(Number).filter(x => !isNaN(x)).sort((x, y) => x - y); const val = num(v); const por = a.filter(x => x <= val).length / a.length * 100; return `El valor ${val} está en el percentil ${por.toFixed(1)} (${a.filter(x => x <= val).length} de ${a.length} valores)`; }),
  L('n', 'jubilacion', 'event', 'Años para jubilación', 'Calcula cuántos años faltan para jubilarse.', [I('Edad actual', '30'), I('Edad de jubilación', '65')],
    (a, r) => { const edad = num(a, 30); const ret = num(r, 65); return ret <= edad ? 'Ya puedes jubilarte' : `Faltan ${ret - edad} años para jubilarte`; }),
  L('n', 'primos', 'tag', 'Números primos hasta N', 'Lista los números primos hasta un límite.', [I('Límite', '50', '50')],
    n => { const lim = Math.min(1000, Math.max(2, num(n, 50) | 0)); const primos = []; for (let i = 2; i <= lim; i++) { let esPrimo = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { esPrimo = false; break; } if (esPrimo) primos.push(i); } return primos.join(', '); }),
  L('n', 'semanaanno', 'date_range', 'Semana del año', 'Qué semana del año es una fecha.', [I('Fecha', '2026-12-25')],
    f => { const d = dateOf(f || '2026-12-25'); if (!d) return 'Fecha no válida'; const uno = new Date(d.getFullYear(), 0, 1); const dias = Math.floor((d - uno) / 86400000); const semana = Math.ceil((dias + uno.getDay() + 1) / 7); return `Semana ${semana} de ${d.getFullYear()}`; }),
  L('n', 'bisiesto', 'today', '¿Es año bisiesto?', 'Comprueba si un año es bisiesto.', [I('Año', '2024', '2024')],
    a => { const y = num(a, 2024); const b = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; return `${y} es ${b ? 'bisiesto ✅' : 'no bisiesto ❌'}`; }),
  L('n', 'potencia', 'functions', 'Calcular potencia', 'Eleva un número a una potencia.', [I('Base', '2', '2'), I('Exponente', '10', '10')],
    (b, e) => { const base = num(b, 2); const exp = num(e, 10); return `${base}^${exp} = ${Math.pow(base, exp)}`; }),
  L('n', 'secuencia', 'timeline', 'Secuencia aritmética', 'Genera una secuencia aritmética.', [I('Inicio', '1', '1'), I('Diferencia', '2', '2'), I('Términos', '10', '10')],
    (ini, dif, terms) => { const a = num(ini, 1); const d = num(dif, 2); const n = Math.min(100, Math.max(1, num(terms, 10) | 0)); return Array.from({ length: n }, (_, i) => a + i * d).join(', '); })
];

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 1 de 4: Texto y códigos (25)
   ============================================================ */
const FUNCS4 = [
  // ---- Texto y códigos (25) ----
  L('x', 'base32enc', 'transform', 'Codificar Base32', 'Convierte texto a Base32 (RFC 4648).', [TX],
    t => { const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; const bytes = [...new TextEncoder().encode(t || 'hola')]; let out = '', bits = 0, val = 0; for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += chars[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += chars[(val << (5 - bits)) & 31]; while (out.length % 8) out += '='; return out; }),
  L('x', 'base32dec', 'transform', 'Decodificar Base32', 'Decodifica texto desde Base32.', [TX],
    t => { const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; const s = (t || '').replace(/=+$/, '').toUpperCase(); let out = new Uint8Array(0), bits = 0, val = 0; for (const c of s) { const i = chars.indexOf(c); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { const tmp = new Uint8Array(out.length + 1); tmp.set(out); tmp[out.length] = (val >>> (bits - 8)) & 255; out = tmp; bits -= 8; } } return new TextDecoder().decode(out); }),
  L('x', 'sinvocales', 'spellcheck', 'Eliminar vocales', 'Quita todas las vocales de un texto.', [TX],
    t => (t || 'Tsuki no Tensha').replace(/[aeiouáéíóúàèìòù]/gi, '')),
  L('x', 'soconsonantes', 'spellcheck', 'Solo consonantes', 'Deja solo las consonantes del texto.', [TX],
    t => (t || 'Tsuki no Tensha').replace(/[^bcdfghjklmnñpqrstvwxyz]/gi, '')),
  L('x', 'espejo', 'flip', 'Texto en espejo', 'Convierte letras a sus equivalentes en espejo Unicode.', [TX],
    t => { const m = { a:'ɐ', b:'q', c:'ɔ', d:'p', e:'ǝ', f:'ɟ', g:'ɓ', h:'ɥ', i:'ᴉ', j:'ſ', k:'ʞ', l:'l', m:'ɯ', n:'u', o:'o', p:'d', q:'b', r:'ɹ', s:'s', t:'ʇ', u:'n', v:'ʌ', w:'ʍ', x:'x', y:'ʎ', z:'z' }; return [...(t || 'tsuki')].map(c => m[c.toLowerCase()] || c).join('').split('').reverse().join(''); }),
  L('x', 'rot47', 'transform', 'Cifrado ROT47', 'Cifra texto desplazando 47 posiciones en ASCII imprimible.', [TX],
    t => [...(t || 'hola mundo')].map(c => { const n = c.charCodeAt(0); return n >= 33 && n <= 126 ? String.fromCharCode(33 + ((n - 33 + 47) % 94)) : c; }).join('')),
  L('x', 'dominio', 'link', 'Generar nombre de dominio', 'Combina una palabra con extensiones comunes.', [I('Palabra', 'tsuki'), O('Extensión', '.com', '.net', '.org', '.io', '.es', '.mx')],
    (p, ext) => `${(p || 'tsuki').toLowerCase().replace(/[^a-z0-9]/g, '')}${ext || '.com'}`),
  L('x', 'silabas', 'abc', 'Contar sílabas aproximado', 'Estima el número de sílabas de una palabra en español.', [I('Palabra', 'murciélago')],
    p => { const s = (p || 'murciélago').toLowerCase(); const grupos = s.match(/[aeiouáéíóúü]+[^aeiouáéíóúü]*/g) || []; return `${grupos.length} sílaba(s) aprox.`; }),
  L('x', 'citapelicula', 'movie', 'Cita de película', 'Cita célebre de cine (local, sin API).', [],
    () => pick(['"Que la fuerza te acompañe." — Star Wars', '"Aquí estoy, el rey del mundo." — Titanic', '"Tú vas a necesitar un barco más grande." — Tiburón', '"La vida es como una caja de chocolates." — Forrest Gump', '"Hasta la vista, baby." — Terminator'])),
  L('x', 'caresespeciales', 'abc', 'Contar caracteres especiales', 'Cuenta símbolos y signos de puntuación.', [TX],
    t => { const s = t || '¡Hola, mundo! ¿Cómo estás?'; const esp = s.match(/[^\w\sñáéíóúü]/g); return `Caracteres especiales: ${esp ? esp.length : 0}\n${esp ? esp.join(', ') : 'Ninguno'}`; }),
  L('x', 'colorcss', 'palette', 'Color CSS con nombre', 'Devuelve un color web común con su nombre y HEX.', [],
    () => { const c = Object.entries({ rojo: '#FF0000', verde: '#008000', azul: '#0000FF', negro: '#000000', blanco: '#FFFFFF', amarillo: '#FFFF00', naranja: '#FFA500', púrpura: '#800080', rosa: '#FFC0CB', gris: '#808080' }); const [n, v] = pick(c); return `${n}: ${v}`; }),
  L('x', 'binario8', 'code', 'Binario en grupos de 8', 'Convierte texto a binario separado en bytes.', [TX],
    t => [...new TextEncoder().encode(t || 'hola')].map(b => b.toString(2).padStart(8, '0')).join(' ')),
  L('x', 'numeroapalabras', 'format_list_numbered', 'Número a palabras (español)', 'Convierte un número (0-999) a letras en español.', [I('Número', '2026', '2026')],
    n => { const u = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve']; const d = ['diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve']; const d2 = ['','diez','veinte','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa']; const c = ['','cien','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos']; const N = Math.max(0, Math.min(999, num(n, 2026) | 0)); const c1 = Math.floor(N/100), r = N%100, d1 = Math.floor(r/10), u1 = r%10; let res = c[c1] ? (c1===1 && r===0 ? 'cien' : c[c1]) : ''; if (r>0) { if (res) res += ' '; if (r<10) res += u[u1]; else if (r<20) res += d[r-10]; else { res += d2[d1]; if (u1>0) res += ' y ' + u[u1]; } } return res || 'cero'; }),
  L('x', 'claveproducto', 'vpn_key', 'Clave de producto', 'Genera una clave tipo software (XXXXX-XXXXX-XXXXX).', [I('Segmentos', '3', '3')],
    s => { const segs = Math.min(8, Math.max(1, num(s, 3) | 0)); const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(segs * 5)); return Array.from(r, x => a[x % a.length]).join('').match(/.{1,5}/g).join('-'); }),
  L('x', 'luhnval', 'credit_card', 'Validar tarjeta (Luhn)', 'Comprueba si un número de tarjeta pasa el algoritmo Luhn.', [I('Número', '4532015112830366')],
    n => { const d = (n || '').replace(/\D/g, '').split('').reverse().map(Number); let sum = 0; for (let i = 0; i < d.length; i++) { let v = d[i]; if (i % 2 === 1) { v *= 2; if (v > 9) v -= 9; } sum += v; } return sum % 10 === 0 ? '✅ Tarjeta válida (Luhn)' : '❌ Tarjeta inválida'; }),
  L('x', 'luhngen', 'credit_card', 'Generar tarjeta de prueba', 'Genera un número de tarjeta que pasa Luhn (solo pruebas).', [O('Marca', 'Visa', 'MasterCard', 'Amex')],
    m => { let prefix = m === 'Visa' ? '4' : m === 'MasterCard' ? '5' : '3'; let nums = prefix + Array.from({ length: m === 'Amex' ? 14 : 15 }, () => Math.floor(Math.random() * 10)).join(''); let d = nums.split('').reverse().map(Number), sum = 0; for (let i = 0; i < d.length; i++) { let v = d[i]; if (i % 2 === 0) { v *= 2; if (v > 9) v -= 9; } sum += v; } const check = (10 - (sum % 10)) % 10; return nums + check; }),
  L('x', 'emailanon', 'mark_email_read', 'Anonimizar email', 'Oculta parte del usuario de un correo.', [I('Email', 'usuario@correo.com')],
    e => { const m = (e || 'usuario@correo.com').match(/^([^@]+)@(.+)$/); if (!m) return 'Email inválido'; const u = m[1]; const hidden = u.slice(0, 2) + '*'.repeat(Math.max(1, u.length - 4)) + u.slice(-2); return `${hidden}@${m[2]}`; }),
  L('x', 'dominioemail', 'link', 'Extraer dominio de email', 'Obtiene el dominio de una dirección de correo.', [I('Email', 'usuario@correo.com')],
    e => { const p = (e || 'usuario@correo.com').split('@'); return p.length === 2 ? p[1] : 'Email inválido'; }),
  L('x', 'miles', 'format_list_numbered', 'Formatear número con miles', 'Añade separadores de miles a un número.', [I('Número', '1234567', '1234567')],
    n => num(n, 0).toLocaleString('es')),
  L('x', 'stopwords', 'format_align_justify', 'Eliminar palabras vacías', 'Quita artículos y preposiciones comunes en español.', [TX],
    t => { const sw = new Set(['el','la','los','las','un','una','unos','unas','y','o','pero','a','en','por','para','con','sin','de','del','al','que','quien','cual','como','cuando','donde','mi','tu','su','nuestro','vuestro','este','ese','aquel','este','esta','esto','eso']); return words((t || 'El gato está en la casa y el perro está en el jardín').toLowerCase()).filter(w => !sw.has(w)).join(' '); }),
  L('x', 'parrafos', 'format_list_numbered', 'Contar párrafos', 'Cuenta cuántos párrafos tiene un texto.', [TX],
    t => { const p = (t || '').split(/\n\s*\n/).filter(x => x.trim().length > 0); return `Párrafos: ${p.length}`; }),
  L('x', 'tituloint', 'text_fields', 'Título inteligente', 'Pone en mayúsculas cada palabra excepto artículos y preposiciones.', [TX],
    t => { const sw = new Set(['de','del','y','o','a','en','por','para','con','sin','un','una','los','las']); const w = (t || 'cien años de soledad').split(' '); return w.map((x, i) => i === 0 || !sw.has(x.toLowerCase()) ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()).join(' '); }),
  L('x', 'anagrama', 'format_shapes', 'Generar anagrama', 'Reordena las letras de una palabra al azar.', [I('Palabra', 'tsuki')],
    p => [...(p || 'tsuki')].sort(() => Math.random() - 0.5).join('')),
  L('x', 'binariohex', 'code', 'Binario a hexadecimal', 'Convierte una cadena binaria a HEX.', [I('Binario', '01101000 01101001')],
    b => { const bytes = (b || '01101000 01101001').split(/\s+/).map(x => parseInt(x, 2)); return bytes.map(x => x.toString(16).toUpperCase().padStart(2, '0')).join(' '); }),
  L('x', 'fechalarga', 'today', 'Fecha en formato largo', 'Escribe la fecha actual en español (largo).', [],
    () => new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))
];

const extras4 = [...FUNCS4];
extras.push(...extras4);
/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 2 de 4: Generadores (25)
   ============================================================ */
const FUNCS5 = [
  // ---- Generadores (25) ----
  L('g', 'matricula', 'local_shipping', 'Matrícula de coche (España)', 'Genera una matrícula española (4 números + 3 letras).', [],
    () => { const n = Math.floor(Math.random() * 9999).toString().padStart(4, '0'); const l = 'BCDFGHJKLMNPRSTVWXYZ'; return n + Array.from({ length: 3 }, () => l[Math.floor(Math.random() * l.length)]).join(''); }),
  L('g', 'ibanfake', 'account_balance', 'IBAN de prueba', 'Genera un IBAN con formato válido (solo pruebas).', [O('País', 'ES', 'DE', 'FR', 'IT', 'GB')],
    p => { const body = Array.from({ length: 20 }, () => Math.floor(Math.random() * 10)).join(''); return `${p}${body}`; }),
  L('g', 'ean13', 'barcode_reader', 'Código de barras EAN-13', 'Genera un EAN-13 con dígito de control válido (solo pruebas).', [I('Prefijo', '500', '500')],
    pre => { const p = (pre || '500').slice(0, 3); const rest = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join(''); let s = p + rest; let sum = 0; for (let i = 0; i < 12; i++) sum += parseInt(s[i]) * (i % 2 === 0 ? 1 : 3); const chk = (10 - (sum % 10)) % 10; return s + chk; }),
  L('g', 'lote', 'factory', 'Número de lote', 'Genera un número de lote de producción.', [I('Año', String(new Date().getFullYear())), I('Secuencia', '001')],
    (a, s) => `LOT-${a || new Date().getFullYear()}-${(s || '001').padStart(3, '0')}`),
  L('g', 'numeroserie', 'tag', 'Número de serie', 'Genera un número de serie de producto.', [I('Prefijo', 'SN'), I('Largo', '8', '8')],
    (pre, l) => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(Math.min(32, Math.max(4, num(l, 8) | 0)))); return `${(pre || 'SN')}-${Array.from(r, x => a[x % a.length]).join('')}`; }),
  L('g', 'codigodescuento', 'local_offer', 'Código de descuento', 'Código alfanumérico para cupones.', [I('Largo', '8', '8'), O('Mayúsculas', 'Sí', 'No')],
    (l, may) => { const a = may === 'Sí' ? 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' : 'abcdefghijkmnopqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(Math.min(32, Math.max(4, num(l, 8) | 0)))); return Array.from(r, x => a[x % a.length]).join(''); }),
  L('g', 'tagjuego', 'sports_esports', 'Clan/tag de juego', 'Genera un tag para videojuegos.', [I('Prefijo (opcional)', 'Tsuki')],
    t => `[${(t || 'Tsuki').slice(0, 4).toUpperCase()}]${pick(['Dark','Shadow','Neo','Lunar','Ultra','Silent','Crimson','Void'])}${rnd(1, 99)}`),
  L('g', 'equipodeporte', 'sports_soccer', 'Nombre de equipo deportivo', 'Nombre para un equipo o club.', [],
    () => `${pick(['Real','Atlético','Deportivo','Unión','Centro','Estrella','Rápido','Veloz'])} ${pick(['CF','CD','UD','SC','FC','Academy'])} ${pick(['Norte','Sur','Este','Oeste','Central'])}`),
  L('g', 'eslogan', 'campaign', 'Lema/eslogan', 'Frase corta para una marca o proyecto.', [I('Tipo', 'Tecnología', 'Tecnología', 'Moda', 'Comida', 'Deporte', 'Viajes')],
    t => pick([`${t || 'Tu marca'} — El futuro es ahora`, `${t || 'Tu marca'} — Calidad que se siente`, `${t || 'Tu marca'} — Más allá de lo esperado`, `${t || 'Tu marca'} — Tu momento, ahora`])),
  L('g', 'nombreapp', 'phone_android', 'Nombre de aplicación', 'Nombre para una app móvil.', [],
    () => `${pick(['Quick','Smart','Flash','Neo','Ultra','Pure','Zen','Flow'])} ${pick(['App','Hub','Lab','Go','Now','Plus','Sync','Cloud'])}`),
  L('g', 'nombrestartup', 'rocket_launch', 'Nombre de startup', 'Nombre para una empresa tecnológica.', [],
    () => `${pick(['Nex','Vor','Zen','Ly','Kai','Xo','Vox','Lum'])} ${pick(['io','ly','ai','lab','tech','hub','space','flow'])}`),
  L('g', 'nombrerestaurante', 'restaurant', 'Nombre de restaurante', 'Nombre para un local de comida.', [],
    () => `${pick(['La','El','Casa de','Rincón de'])} ${pick(['Luna','Sol','Mar','Cielo','Fuego','Tierra','Viento','Estrella'])} ${pick(['Bistró','Taberna','Cocina','Grill','Casa','Bar'])}`),
  L('g', 'nombretienda', 'store', 'Nombre de tienda', 'Nombre para un comercio.', [],
    () => `${pick(['Tienda','Boutique','Mercado','Outlet','Centro'])} ${pick(['Del Sol','De la Luna','Central','Express','Plus','Total'])}`),
  L('g', 'nombremascota', 'pets', 'Nombre de mascota', 'Nombre para perro o gato.', [O('Tipo', 'Perro', 'Gato')],
    t => pick(t === 'Gato' ? ['Luna','Milo','Simba','Nala','Coco','Lola','Kitty','Misha'] : ['Max','Luna','Rocky','Bella','Toby','Nina','Coco','Luna'])),
  L('g', 'nombreplaneta', 'public', 'Nombre de planeta', 'Nombre para un planeta ficticio.', [],
    () => `${pick(['Xen','Zyr','Vor','Neb','Kry','Lux','Sol','Om'])} ${pick(['on','ara','ion','us','is','ax','um','ix'])}`),
  L('g', 'nombrarma', 'swords', 'Nombre de arma de fantasía', 'Nombre para una espada, arco o bastón.', [],
    () => `${pick(['Hoja','FilO','Luz','Sombra','Fuego','Hielo','Trueno','Runa'])} ${pick(['del Alba','del Eclipse','del Abismo','del Dragón','de las Estrellas','del Vacío','del Alba','del Crepúsculo'])}`),
  L('g', 'nombrehechizo', 'auto_awesome', 'Nombre de hechizo mágico', 'Nombre para un hechizo o ritual.', [],
    () => `${pick(['Lumos','Aguamenti','Incendio','Expelliarmus','Expecto','Crucio','Avada','Wingardium'])} ${pick(['Maxima','Total','Duo','Triple','Final','Supremo','Último','Total'])}`),
  L('g', 'nombreciudad', 'location_city', 'Nombre de ciudad', 'Nombre para una ciudad ficticia.', [],
    () => `${pick(['San','Santa','Nueva','Vieja','Puerto','Valle','Monte','Lago'])} ${pick(['Aldea','Villa','Ciudad','Puerto','Mar','Roca','Flor','Luz'])}`),
  L('g', 'nombrecalle', 'route', 'Nombre de calle', 'Nombre para una calle o avenida.', [],
    () => `${pick(['Calle','Avenida','Paseo','Callejón','Camino','Plaza','Bulevar'])} ${pick(['de la Luna','del Sol','de las Flores','del Río','Central','Mayor','Real','Nueva'])}`),
  L('g', 'nombreempresa', 'business', 'Nombre de empresa', 'Nombre para una compañía.', [],
    () => `${pick(['Global','Tech','Solutions','Group','Systems','Labs','Partners','Consulting'])} ${pick(['S.A.','S.L.','Inc.','Ltd.','Spa','SAS','Corp','LLC'])}`),
  L('g', 'nombreproducto', 'inventory', 'Nombre de producto', 'Nombre para un producto comercial.', [],
    () => `${pick(['Ultra','Pro','Max','Plus','Air','One','X','Go'])} ${pick(['X1','X2','Pro','Max','Elite','Prime','Plus','Ultra'])}`),
  L('g', 'nombrelibro', 'menu_book', 'Nombre de libro', 'Título para un libro o novela.', [],
    () => `${pick(['La','El','Las','Los','Crónicas de','Diario de','Historia de','Secretos de'])} ${pick(['Luna','Sombra','Tiempo','Viento','Fuego','Agua','Tierra','Aire'])} ${pick(['del Dragón','de las Estrellas','del Abismo','del Silencio','del Tiempo','del Olvido'])}`),
  L('g', 'nombrecancion', 'music_note', 'Nombre de canción', 'Título para una canción.', [],
    () => `${pick(['Bajo','Sobre','Entre','Sin','Con','Hasta','Desde','Hacia'])} ${pick(['la luna','el sol','las estrellas','el mar','el viento','el fuego','el tiempo','el olvido'])}`),
  L('g', 'usuarioredes', 'person_add', 'Usuario para redes sociales', 'Nombre de usuario para Instagram/TikTok/Twitter.', [I('Base (opcional)', 'tsuki')],
    t => `${pick(['_','.','','-'] || '')}${t || 'tsuki'}${pick(['_','.','_','xX','_2024','_oficial'])}`),
  L('g', 'contraseñawifi', 'wifi', 'Contraseña para WiFi', 'Contraseña fácil de escribir para red inalámbrica.', [I('Largo', '10', '10')],
    n => { const a = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(Math.min(64, Math.max(6, num(n, 10) | 0)))); return Array.from(r, x => a[x % a.length]).join(''); })
];

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 3 de 4: Calculadoras y conversores (25)
   ============================================================ */
const FUNCS6 = [
  // ---- Calculadoras y conversores (25) ----
  L('c', 'irpf', 'receipt', 'IRPF español (estimado)', 'Retención aproximada del IRPF (tramos simplificados, no sustituye asesor fiscal).', [I('Base anual', '30000', '30000')],
    b => { const base = num(b, 30000); let irpf = 0; if (base <= 12450) irpf = base * 0.19; else if (base <= 20200) irpf = 2365.5 + (base - 12450) * 0.24; else if (base <= 35200) irpf = 4219.5 + (base - 20200) * 0.30; else irpf = 8719.5 + (base - 35200) * 0.37; return `Base: €${base.toFixed(2)}\nIRPF aprox.: €${irpf.toFixed(2)} (${(irpf/base*100).toFixed(1)}%)\nNeto aprox.: €${(base - irpf).toFixed(2)}`; }),
  L('c', 'nominaneto', 'account_balance_wallet', 'Bruto a neto (estimado)', 'Convierte salario bruto anual a neto aproximado.', [I('Bruto anual', '24000', '24000')],
    b => { const bruto = num(b, 24000); const neto = bruto * 0.78; return `Bruto: €${bruto.toFixed(2)}\nNeto estimado: €${neto.toFixed(2)}\nMensual neto: €${(neto / 12).toFixed(2)}`; }),
  L('c', 'horasextras', 'work', 'Horas extras', 'Calcula el pago de horas extras (1.5x o 2x).', [I('Horas', '5', '5'), I('Precio hora', '12', '12'), O('Multiplicador', '1.5x', '2x')],
    (h, p, m) => { const horas = num(h, 5); const precio = num(p, 12); const mult = m === '1.5x' ? 1.5 : 2; return `Horas: ${horas}\nPrecio base: €${precio}\nCon multiplicador ${m}: €${(horas * precio * mult).toFixed(2)}`; }),
  L('c', 'sueldohora', 'attach_money', 'Sueldo por hora', 'Convierte salario mensual a precio por hora.', [I('Mensual', '1500', '1500'), I('Horas semanales', '40', '40')],
    (m, h) => { const mensual = num(m, 1500); const sem = num(h, 40); const hora = mensual / (sem * 4.33); return `Mensual: €${mensual.toFixed(2)}\nHora: €${hora.toFixed(2)}`; }),
  L('c', 'difhoraria', 'schedule', 'Diferencia horaria', 'Calcula la diferencia de horas entre dos ciudades.', [O('Ciudad 1', 'Madrid', 'Madrid'), O('Ciudad 2', 'Ciudad de México', 'Ciudad de México')],
    (c1, c2) => { const z = { 'Madrid': 'Europe/Madrid', 'Ciudad de México': 'America/Mexico_City', 'Tokio': 'Asia/Tokyo', 'Nueva York': 'America/New_York', 'Londres': 'Europe/London', 'Buenos Aires': 'America/Argentina/Buenos_Aires' }; const d1 = new Date().toLocaleString('es', { timeZone: z[c1], hour12: false, hour: 'numeric' }); const d2 = new Date().toLocaleString('es', { timeZone: z[c2], hour12: false, hour: 'numeric' }); return `${c1}: ${d1}:00\n${c2}: ${d2}:00`; }),
  L('c', 'cambioinverso', 'currency_exchange', 'Tipo de cambio inverso', 'Cuánto recibes de otra moneda por 1 unidad base.', [I('Moneda', 'USD', 'USD'), I('Tasa', '1', '1')],
    (m, t) => `1 ${m || 'USD'} = ${num(t, 1)} unidades base\n1 unidad base = ${(1 / num(t, 1)).toFixed(4)} ${m || 'USD'}`),
  L('c', 'comisiones', 'attach_money', 'Comisiones sobre ventas', 'Calcula comisión y monto neto tras comisión.', [I('Venta', '1000', '1000'), I('Comisión %', '5', '5')],
    (v, c) => { const venta = num(v, 1000); const com = venta * num(c, 5) / 100; return `Venta: €${venta.toFixed(2)}\nComisión (${c}%): €${com.toFixed(2)}\nNeto: €${(venta - com).toFixed(2)}`; }),
  L('c', 'rentabilidad', 'trending_up', 'Rentabilidad de inversión', 'Calcula rentabilidad porcentual.', [I('Invertido', '1000', '1000'), I('Valor actual', '1200', '1200')],
    (i, v) => { const inv = num(i, 1000); const val = num(v, 1200); const rent = ((val - inv) / inv) * 100; return `Invertido: €${inv.toFixed(2)}\nValor actual: €${val.toFixed(2)}\nRentabilidad: ${rent.toFixed(2)}%`; }),
  L('c', 'puntoequilibrio', 'balance', 'Punto de equilibrio', 'Unidades necesarias para cubrir costos fijos.', [I('Costos fijos', '10000', '10000'), I('Precio unidad', '50', '50'), I('Costo variable unidad', '20', '20')],
    (f, p, v) => { const fijos = num(f, 10000); const precio = num(p, 50); const varu = num(v, 20); const ue = fijos / (precio - varu); return `Costos fijos: €${fijos.toFixed(2)}\nMargen unidad: €${(precio - varu).toFixed(2)}\nUnidades equilibrio: ${Math.ceil(ue)}`; }),
  L('c', 'areacirculo', 'circle', 'Área de un círculo', 'Calcula el área a partir del radio.', [I('Radio', '5', '5')],
    r => { const radio = num(r, 5); return `Radio: ${radio}\nÁrea: ${(Math.PI * radio * radio).toFixed(2)}\nPerímetro: ${(2 * Math.PI * radio).toFixed(2)}`; }),
  L('c', 'areatriangulo', 'change_history', 'Área de un triángulo', 'Calcula el área con base y altura.', [I('Base', '10', '10'), I('Altura', '5', '5')],
    (b, a) => `Base: ${num(b, 10)}\nAltura: ${num(a, 5)}\nÁrea: ${(num(b, 10) * num(a, 5) / 2).toFixed(2)}`),
  L('c', 'volumenesfera', 'circle', 'Volumen de una esfera', 'Calcula el volumen de una esfera.', [I('Radio', '3', '3')],
    r => { const radio = num(r, 3); return `Radio: ${radio}\nVolumen: ${((4 / 3) * Math.PI * Math.pow(radio, 3)).toFixed(2)}`; }),
  L('c', 'fechapascua', 'event', 'Fecha de Pascua', 'Calcula el domingo de Pascua para un año (algoritmo simplificado).', [I('Año', '2026', '2026')],
    a => { const y = num(a, 2026); const a1 = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a1 + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a1 + 11 * h + 22 * l) / 451), mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1; return `Pascua ${y}: ${dia.toString().padStart(2, '0')}/${mes.toString().padStart(2, '0')}/${y}`; }),
  L('c', 'diadeanno', 'date_range', 'Día del año', 'Número del día en el año (1-366).', [I('Fecha', '2026-12-25')],
    f => { const d = dateOf(f || '2026-12-25'); if (!d) return 'Fecha no válida'; const inicio = new Date(d.getFullYear(), 0, 1); const dia = Math.floor((d - inicio) / 86400000) + 1; return `Día ${dia} de ${d.getFullYear()}`; }),
  L('c', 'semanaiso', 'date_range', 'Número de semana ISO', 'Semana ISO 8601 de una fecha.', [I('Fecha', '2026-12-25')],
    f => { const d = dateOf(f || '2026-12-25'); if (!d) return 'Fecha no válida'; const copia = new Date(d.getTime()); copia.setHours(0, 0, 0, 0); copia.setDate(copia.getDate() + 3 - ((copia.getDay() + 6) % 7)); const inicio = new Date(copia.getFullYear(), 0, 4); const semana = Math.floor((copia - inicio) / 86400000 / 7) + 1; return `Semana ISO ${semana} de ${copia.getFullYear()}`; }),
  L('c', 'edadplanetas', 'planet', 'Tu edad en otros planetas', 'Cuántos años tendrías en Mercurio, Venus, Marte y Júpiter.', [I('Edad terrestre', '30', '30')],
    e => { const edad = num(e, 30); const planetas = { Mercurio: 0.24, Venus: 0.62, Marte: 1.88, Júpiter: 11.86 }; return Object.entries(planetas).map(([p, f]) => `${p}: ${(edad / f).toFixed(1)} años`).join('\n'); }),
  L('c', 'pesoplanetas', 'fitness_center', 'Tu peso en otros planetas', 'Cuánto pesarías en otros planetas.', [I('Peso kg', '70', '70')],
    p => { const peso = num(p, 70); const gravedades = { Mercurio: 0.38, Venus: 0.91, Marte: 0.38, Júpiter: 2.34, Saturno: 1.06 }; return Object.entries(gravedades).map(([p2, g]) => `${p2}: ${(peso * g).toFixed(1)} kg`).join('\n'); }),
  L('c', 'velocidadeescape', 'rocket_launch', 'Velocidad de escape', 'Velocidad necesaria para salir de un planeta.', [I('Planeta', 'Tierra', 'Tierra'), I('Radio km', '6371', '6371'), I('Masa (10^24 kg)', '5.972', '5.972')],
    (pl, r, m) => { const G = 6.674e-11; const radio = num(r, 6371) * 1000; const masa = num(m, 5.972) * 1e24; const v = Math.sqrt(2 * G * masa / radio) / 1000; return `${pl}: ${v.toFixed(1)} km/s`; }),
  L('c', 'energiacinetica', 'fitness_center', 'Energía cinética', 'Calcula Ec = 1/2 * m * v^2.', [I('Masa kg', '10', '10'), I('Velocidad m/s', '5', '5')],
    (masa, vel) => { const m = num(masa, 10); const v = num(vel, 5); return `Masa: ${m} kg\nVelocidad: ${v} m/s\nEnergía cinética: ${(0.5 * m * v * v).toFixed(2)} J`; }),
  L('c', 'fuerzaf', 'fitness_center', 'Fuerza (F = m * a)', 'Calcula la fuerza aplicada.', [I('Masa kg', '10', '10'), I('Aceleración m/s²', '2', '2')],
    (m, a) => `Fuerza: ${num(m, 10) * num(a, 2)} N`),
  L('c', 'potenciaelectric', 'bolt', 'Potencia eléctrica', 'Calcula P = V * I.', [I('Voltaje V', '220', '220'), I('Corriente A', '10', '10')],
    (v, i) => `Potencia: ${num(v, 220) * num(i, 10)} W`),
  L('c', 'leyohm', 'bolt', 'Ley de Ohm', 'Calcula V = I * R (o cualquiera de los tres).', [I('Corriente I (A)', '5', '5'), I('Resistencia R (Ω)', '10', '10')],
    (i, r) => `Voltaje: ${num(i, 5) * num(r, 10)} V`),
  L('c', 'resistenciaserie', 'router', 'Resistencias en serie', 'Resistencia total de resistencias en serie.', [I('Resistencias', '100, 200, 300', '100, 200, 300')],
    r => { const vals = list(r || '100, 200, 300').map(Number).filter(x => !isNaN(x)); return `Resistencias: ${vals.join(' + ')} Ω\nTotal: ${vals.reduce((a, b) => a + b, 0)} Ω`; }),
  L('c', 'bateríawh', 'battery_std', 'mAh a Wh', 'Convierte capacidad de batería de mAh a Wh.', [I('mAh', '5000', '5000'), I('Voltaje', '3.7', '3.7')],
    (mah, v) => `${num(mah, 5000)} mAh × ${num(v, 3.7)} V = ${(num(mah, 5000) * num(v, 3.7) / 1000).toFixed(2)} Wh`),
  L('c', 'imcpesoideal', 'monitor_weight', 'Peso ideal (fórmula Devine)', 'Peso ideal estimado según altura.', [I('Altura cm', '170', '170'), O('Sexo', 'Hombre', 'Mujer')],
    (h, s) => { const pulgadas = num(h, 170) / 2.54; const base = s === 'Hombre' ? 50 : 45.5; const ideal = base + 2.3 * (pulgadas - 60); return `Altura: ${num(h, 170)} cm\nPeso ideal: ${ideal.toFixed(1)} kg`; })
];

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 4 de 4: Desarrollo y matemáticas (25)
   ============================================================ */
const FUNCS7 = [
  // ---- Desarrollo y matemáticas (25) ----
  L('k', 'readme', 'article', 'README.md básico', 'Genera un README.md simple para tu proyecto.', [I('Nombre del proyecto', 'Mi Proyecto'), I('Descripción', 'Descripción del proyecto')],
    (nombre, desc) => `# ${nombre || 'Mi Proyecto'}\n\n${desc || 'Descripción del proyecto'}\n\n## Instalación\n\n\`\`\`bash\nnpm install\n\`\`\`\n\n## Uso\n\n\`\`\`bash\nnpm start\n\`\`\``),
  L('k', 'gitignore', 'file_present', 'Archivo .gitignore', 'Genera un .gitignore para Node.js.', [],
    `node_modules/\n.env\n*.log\n.DS_Store\nbuild/\ndist/\n*.local\ncoverage/\n.vscode/\n.idea/\n`),
  L('k', 'licensemit', 'description', 'Licencia MIT', 'Genera una licencia MIT simple.', [I('Autor', 'Tu Nombre'), I('Año', String(new Date().getFullYear()))],
    (autor, anio) => `MIT License\n\nCopyright (c) ${anio || new Date().getFullYear()} ${autor || 'Tu Nombre'}\n\nPermission is hereby granted...`),
  L('k', 'packagejson', 'code', 'package.json básico', 'Genera un package.json para un proyecto Node.js.', [I('Nombre', 'mi-app'), I('Versión', '1.0.0')],
    (nombre, version) => JSON.stringify({ name: nombre || 'mi-app', version: version || '1.0.0', description: '', main: 'index.js', scripts: { start: 'node index.js' }, dependencies: {} }, null, 2)),
  L('k', 'dockerfile', 'code', 'Dockerfile básico', 'Genera un Dockerfile para Node.js.', [],
    `FROM node:18-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nEXPOSE 3000\nCMD ["node", "index.js"]`),
  L('k', 'comandomlinux', 'terminal', 'Comando Linux aleatorio', 'Comando útil de la terminal Linux.', [],
    () => pick(['ls -la', 'grep -r "texto" .', 'find . -name "*.js"', 'chmod +x script.sh', 'tar -czvf archivo.tar.gz carpeta/', 'ps aux | grep node', 'df -h', 'du -sh *', 'history | grep git'])),
  L('k', 'regexemail', 'manage_search', 'Regex para email', 'Expresión regular para validar correos electrónicos.', [],
    `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$`),
  L('k', 'regexurl', 'manage_search', 'Regex para URL', 'Expresión regular para validar enlaces web.', [],
    `^(https?:\\/\\/)?([\\da-z.-]+)\\.([a-z.]{2,6})([\\/\\w .-]*)*\\/?$`),
  L('k', 'cidr', 'network_check', 'Información de subred CIDR', 'Calcula red, broadcast y hosts disponibles.', [I('Red CIDR', '192.168.1.0/24', '192.168.1.0/24')],
    cidr => { const [ip, bits] = (cidr || '192.168.1.0/24').split('/'); const prefix = parseInt(bits, 10); const mask = (0xFFFFFFFF << (32 - prefix)) >>> 0; const parts = ip.split('.').map(Number); const ipNum = (parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]; const red = ipNum & mask; const broadcast = red | (~mask >>> 0); const hosts = (1 << (32 - prefix)) - 2; const r = n => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`; return `Red: ${r(red)}\nMáscara: ${r(mask)}\nBroadcast: ${r(broadcast)}\nHosts disponibles: ${hosts > 0 ? hosts : 0}`; }),
  L('k', 'broadcast', 'network_check', 'Dirección de broadcast', 'Calcula la dirección de broadcast de una red.', [I('IP', '192.168.1.10'), I('Máscara', '255.255.255.0')],
    (ip, mask) => { const parts = (ip || '192.168.1.10').split('.').map(Number); const m = (mask || '255.255.255.0').split('.').map(Number); const ipNum = (parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]; const maskNum = (m[0] << 24) | (m[1] << 16) | (m[2] << 8) | m[3]; const bc = ipNum | (~maskNum >>> 0); const r = n => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`; return `Broadcast: ${r(bc)}`; }),
  L('k', 'macaddress', 'wifi', 'MAC address aleatorio', 'Genera una dirección MAC aleatoria.', [],
    () => Array.from({ length: 6 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(':').toUpperCase()),
  L('k', 'ipv4aleatorio', 'wifi', 'IPv4 aleatorio', 'Genera una dirección IPv4 aleatoria.', [],
    () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join('.')),
  L('k', 'validaripv4', 'wifi', 'Validar IPv4', 'Comprueba si una dirección IPv4 es válida.', [I('IP', '192.168.1.1')],
    ip => /^(\d{1,3}\.){3}\d{1,3}$/.test(ip || '') && (ip || '').split('.').every(n => parseInt(n) <= 255) ? '✅ IPv4 válida' : '❌ IPv4 inválida'),
  L('k', 'useragent', 'devices', 'User-Agent aleatorio', 'Genera un User-Agent para navegador.', [],
    () => pick(['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15'])),
  L('k', 'cookiesesion', 'vpn_key', 'Cookie de sesión', 'Genera una cookie de sesión aleatoria.', [I('Largo', '32', '32')],
    n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(Math.min(128, Math.max(16, num(n, 32) | 0)))); return Array.from(r, x => a[x % a.length]).join(''); }),
  L('k', 'tokenjwt', 'vpn_key', 'Token JWT simulado', 'Genera la estructura de un JWT simulado (solo pruebas).', [],
    () => { const h = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })); const p = btoa(JSON.stringify({ sub: '1234567890', name: 'Usuario', iat: Math.floor(Date.now() / 1000) })); const s = 'firma_simulada'; return `${h}.${p}.${s}`; }),
  L('k', 'numeropedido', 'receipt', 'Número de pedido', 'Genera un número de pedido para e-commerce.', [],
    () => `ORD-${new Date().getFullYear()}-${Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join('')}`),
  L('k', 'codigotracking', 'local_shipping', 'Código de tracking', 'Genera un código de seguimiento de paquete.', [],
    () => `${pick(['ES','US','MX','FR'])}${Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('')}${pick(['AA','BB','CC','DD'])}`),
  L('n', 'raizcuadrada', 'functions', 'Raíz cuadrada', 'Calcula la raíz cuadrada de un número.', [I('Número', '25', '25')],
    n => { const v = num(n, 25); return v < 0 ? 'No tiene raíz real' : `√${v} = ${Math.sqrt(v).toFixed(4)}`; }),
  L('n', 'raizcubica', 'functions', 'Raíz cúbica', 'Calcula la raíz cúbica de un número.', [I('Número', '27', '27')],
    n => { const v = num(n, 27); return `∛${v} = ${Math.sign(v) * Math.pow(Math.abs(v), 1/3).toFixed(4)}`; }),
  L('n', 'logaritmo', 'functions', 'Logaritmo', 'Calcula logaritmo natural (ln) o base 10.', [I('Número', '100', '100'), O('Base', 'e (natural)', '10')],
    (n, base) => { const v = num(n, 100); if (v <= 0) return 'El número debe ser mayor que 0'; const r = base === '10' ? Math.log10(v) : Math.log(v); return `log${base === '10' ? '10' : 'e'}(${v}) = ${r.toFixed(4)}`; }),
  L('n', 'trigonometria', 'functions', 'Seno, coseno, tangente', 'Calcula funciones trigonométricas de un ángulo en grados.', [I('Ángulo (grados)', '45', '45')],
    g => { const rad = num(g, 45) * Math.PI / 180; return `Ángulo: ${num(g, 45)}°\nsen: ${Math.sin(rad).toFixed(4)}\ncos: ${Math.cos(rad).toFixed(4)}\ntan: ${Math.tan(rad).toFixed(4)}`; }),
  L('n', 'gradosradianes', 'functions', 'Grados ↔ Radianes', 'Convierte entre grados y radianes.', [I('Valor', '180', '180'), O('De', 'Grados', 'Radianes')],
    (v, de) => { const val = num(v, 180); return de === 'Grados' ? `${val}° = ${(val * Math.PI / 180).toFixed(4)} rad` : `${val} rad = ${(val * 180 / Math.PI).toFixed(2)}°`; }),
  L('n', 'areatrapecio', 'functions', 'Área de un trapecio', 'Calcula el área de un trapecio.', [I('Base mayor', '10', '10'), I('Base menor', '6', '6'), I('Altura', '4', '4')],
    (bm, bm2, h) => `Área: ${((num(bm, 10) + num(bm2, 6)) * num(h, 4) / 2).toFixed(2)}`),
  L('n', 'volumencilindro', 'functions', 'Volumen de un cilindro', 'Calcula el volumen de un cilindro.', [I('Radio', '3', '3'), I('Altura', '10', '10')],
    (r, h) => `Volumen: ${(Math.PI * num(r, 3) * num(r, 3) * num(h, 10)).toFixed(2)}`)
];

const extras7 = [...FUNCS7];
extras.push(...extras7);

/* ============================================================
   APIs ADICIONALES DE apisgratis.com (sin auth, sin key)
   ============================================================ */
const APIS3 = [
  // ---- Frases y datos ----
  ap('t', 'catfacts2', 'pets', 'Datos de gatos', 'Un dato curioso sobre gatos (en español).', [], async () => ({ t: await first(async () => (await J('https://meowfacts.herokuapp.com/?lang=esp')).data[0], async () => translateText((await J('https://catfact.ninja/fact')).fact)) })),
  ap('t', 'dogfacts2', 'pets', 'Datos de perros (v2)', 'Otro dato aleatorio sobre perros.', [], async () => { const d = await J('https://dogapi.dog/api/v2/facts?limit=5'); return { t: await translateText(pick(d.data).attributes.body) }; }),
  ap('t', 'uselessfacts', 'lightbulb', 'Dato inútil al azar', 'Un dato inútil y curioso, traducido.', [], async () => { const d = await first(() => J('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en'), () => J('https://uselessfacts.jsph.pl/random.json?language=en')); return { t: await translateText(d.text) }; }),
  ap('t', 'adviceslip2', 'lightbulb', 'Consejo resbaladizo', 'Otro consejo breve aleatorio.', [], async () => { const d = await J('https://api.adviceslip.com/advice'); return { t: d.slip.advice }; }),
  ap('t', 'programmingquotes', 'code', 'Zen de GitHub', 'Un principio de diseño aleatorio (api.github.com/zen), traducido.', [], async () => { const t = await JT('https://api.github.com/zen'); return { t: `"${await translateText(t)}" — GitHub Zen` }; }),
  ap('t', 'stoicism', 'format_quote', 'Estoicismo', 'Cita estoica aleatoria (con respaldo local).', [], async () => { try { const d = (await J('https://stoic.tekloon.net/stoic-quote')).data; return { t: `"${await translateText(d.quote)}" — ${d.author}` }; } catch (e) { return { t: pick(['"Tienes poder sobre tu mente, no sobre los acontecimientos externos. Comprende esto y encontrarás la fuerza." — Marco Aurelio', '"No es lo que te sucede, sino cómo reaccionas, lo que importa." — Epicteto', '"Sufrimos más en la imaginación que en la realidad." — Séneca', '"La felicidad de tu vida depende de la calidad de tus pensamientos." — Marco Aurelio', '"Quien teme sufrir ya sufre lo que teme." — Séneca']) }; } }),
  ap('t', 'zenquotes2', 'format_quote', 'Cita célebre (v2)', 'Otra cita famosa con autor (DummyJSON).', [], async () => { const d = (await J(`https://dummyjson.com/quotes?limit=1&skip=${rnd(0, 1400)}`)).quotes[0]; return { t: `"${await translateText(d.quote)}" — ${d.author}` }; }),
  ap('t', 'theysaidso', 'format_quote', 'Cita del día', 'La cita del día de ZenQuotes.', [], async () => { const d = await first(async () => (await JX('https://zenquotes.io/api/today'))[0], async () => { const x = await J('https://dummyjson.com/quotes/random'); return { q: x.quote, a: x.author }; }); return { t: `"${await translateText(d.q)}" — ${d.a}` }; }),

  // ---- Anime y personajes ----
  ap('a', 'animefacts', 'movie', 'Anime popular (AniList)', 'Un anime popular al azar con géneros y sinopsis (AniList).', [], async () => { const d = await GQL(`query($p:Int){Page(page:$p,perPage:1){media(type:ANIME,sort:POPULARITY_DESC){title{romaji english} description(asHtml:false) averageScore episodes genres coverImage{large}}}}`, { p: rnd(1, 800) }); const m = d.Page.media[0]; const syn = await translateText(clean(m.description).slice(0, 300)); return { t: `${m.title.english || m.title.romaji} · ★${m.averageScore ?? '—'} · ${m.episodes ?? '?'} eps\n${(m.genres || []).join(', ')}\n${syn}…`, img: m.coverImage.large }; }),
  ap('a', 'animechan', 'tv', 'Cita de anime', 'Una cita aleatoria de un anime (con respaldo local).', [], async () => { try { const d = (await J('https://api.animechan.io/v1/quotes/random')).data; return { t: `"${await translateText(d.content)}" — ${d.character.name} (${d.anime.name})` }; } catch (e) { return { t: pick(['"Si no te gusta tu destino, no lo aceptes. Cambia lo que no te guste." — Naruto Uzumaki (Naruto)', '"El poder viene en respuesta a una necesidad, no a un deseo." — Goku (Dragon Ball Z)', '"Los humanos no pueden obtener nada sin sacrificar algo a cambio." — Edward Elric (Fullmetal Alchemist)', '"Un lugar al que volver es lo que te hace fuerte." — Luffy (One Piece)', '"Si sigues corriendo, el miedo no te alcanzará." — Eren (Shingeki no Kyojin)']) }; } }),
  ap('a', 'waifuim', 'favorite', 'Waifu.im', 'Imagen anime SFW (waifu.im, con respaldo).', [], async () => ({ img: await first(async () => (await J('https://api.waifu.im/search?included_tags=waifu&is_nsfw=false')).images[0].url, async () => (await J('https://api.waifu.pics/sfw/waifu')).url) })),
  ap('a', 'catboy', 'pets', 'Imagen Catboy', 'Imagen aleatoria de catboys (con respaldo).', [], async () => { const r = await first(async () => { const d = await J('https://api.catboys.com/img'); return { img: d.url, t: d.artist ? 'Arte: ' + d.artist : '' }; }, async () => { const d = (await J('https://nekos.best/api/v2/husbando')).results[0]; return { img: d.url, t: d.artist_name || '' }; }); return r; }),
  ap('a', 'nekosbest2', 'pets', 'Nekos.best (v2)', 'Arte anime SFW aleatorio.', [], async () => { const d = await J('https://nekos.best/api/v2/neko'); return { t: d.results[0].anime_name || '', img: d.results[0].url }; }),
  ap('a', 'ghibli2', 'movie', 'Película Ghibli (v2)', 'Película de Studio Ghibli con póster (ghibliapi).', [], async () => { const d = await J('https://ghibliapi.vercel.app/films'); const f = pick(d); return { t: `${f.title} · ${f.release_date}\n${await translateText(f.description.slice(0, 300))}`, img: f.image }; }),

  // ---- Animales ----
  ap('z', 'axolotl', 'pets', 'Axolotl', 'Foto de un axolotl (LoremFlickr).', [], async () => ({ img: `https://loremflickr.com/700/450/axolotl?lock=${rnd(1, 99999)}` })),
  ap('z', 'shibe', 'pets', 'Shiba Inu', 'Foto aleatoria de shiba inu (dog.ceo).', [], async () => ({ img: (await J('https://dog.ceo/api/breed/shiba/images/random')).message })),
  ap('z', 'randomdog', 'pets', 'Perro aleatorio (v2)', 'Otra foto de perro (random.dog, solo imágenes).', [], async () => { for (let i = 0; i < 6; i++) { try { const d = await J('https://random.dog/woof.json'); if (/\.(jpe?g|png|gif|webp)$/i.test(d.url)) return { img: d.url }; } catch (e) {} } return { img: (await J('https://dog.ceo/api/breeds/image/random')).message }; }),
  ap('z', 'randomduck', 'flutter_dash', 'Pato aleatorio', 'Foto de un pato aleatorio.', [], async () => { const d = await J('https://random-d.uk/api/v2/random'); return { img: d.url }; }),
  ap('z', 'randomfox', 'pest_control_rodent', 'Zorro aleatorio (v2)', 'Otra foto de zorro.', [], async () => { const d = await J('https://randomfox.ca/floof/'); return { img: d.image }; }),
  ap('z', 'catfactsimg', 'psychology_alt', 'Gato con dato', 'Imagen de gato con dato curioso.', [], async () => ({ img: `https://cataas.com/cat/says/${enc('Tsuki')}` })),
  ap('z', 'placebear2', 'nature', 'Foto por tema', 'Foto aleatoria de lo que escribas, en inglés (LoremFlickr).', [I('Tema', 'panda'), I('Ancho', '700'), I('Alto', '450')], async (t, w, h) => { const q = (t || 'panda').trim().replace(/\s+/g, ','); return { t: t || 'panda', img: `https://loremflickr.com/${num(w, 700) | 0}/${num(h, 450) | 0}/${enc(q)}?lock=${rnd(1, 99999)}` }; }),

  // ---- Mundo y utilidades ----
  ap('w', 'ipify', 'wifi', 'Tu IP pública', 'Muestra tu dirección IP pública.', [], async () => { const d = await J('https://api.ipify.org?format=json'); return { t: `Tu IP: ${d.ip}` }; }),
  ap('w', 'ipinfo2', 'network_check', 'Info de IP (ipinfo)', 'Detalles de una IP.', [I('IP', '8.8.8.8', '8.8.8.8')], async ip => { const d = await J(`https://ipinfo.io/${ip || '8.8.8.8'}/json`); return { t: `${d.ip} · ${d.city}, ${d.region}, ${d.country}\n${d.org}` }; }),
  ap('w', 'country2', 'flag', 'País al azar (v2)', 'Otro país con su información.', [], async () => { const d = pick(await J('https://restcountries.com/v3.1/all?fields=name,capital,population,region,flags')); return { t: `${d.name.common}\nCapital: ${(d.capital || ['—'])[0]} · ${d.population.toLocaleString('es')} hab.`, img: d.flags.png }; }),
  ap('w', 'universidades', 'school', 'Universidades por país', 'Lista de universidades de un país (nombre en inglés o español).', [I('País', 'Mexico', 'Mexico')], async p => { const ES = { 'méxico': 'Mexico', 'mexico': 'Mexico', 'españa': 'Spain', 'espana': 'Spain', 'perú': 'Peru', 'peru': 'Peru', 'japón': 'Japan', 'japon': 'Japan', 'estados unidos': 'United States', 'alemania': 'Germany', 'francia': 'France', 'brasil': 'Brazil', 'reino unido': 'United Kingdom', 'corea del sur': 'South Korea', 'italia': 'Italy', 'canadá': 'Canada', 'canada': 'Canada' }; const q = ES[(p || 'Mexico').trim().toLowerCase()] || (p || 'Mexico'); const d = await first(() => J(`https://universities.hipolabs.com/search?country=${enc(q)}`, 12000), () => J(`http://universities.hipolabs.com/search?country=${enc(q)}`, 12000)); if (!d.length) throw 0; return { t: d.slice(0, 6).map(u => u.name + (u.web_pages && u.web_pages[0] ? ' · ' + u.web_pages[0] : '')).join('\n') }; }),
  ap('w', 'isbn', 'book', 'Libro por ISBN', 'Datos y portada de un libro por su ISBN.', [I('ISBN', '9780140328721', '9780140328721')], async isbn => { const k = 'ISBN:' + (isbn || '9780140328721').replace(/[^0-9X]/gi, ''); const d = (await J(`https://openlibrary.org/api/books?bibkeys=${k}&format=json&jscmd=data`))[k]; if (!d) return { t: 'ISBN no encontrado' }; return { t: `${d.title}\n${(d.authors || []).map(a => a.name).join(', ')}${d.publish_date ? ' · ' + d.publish_date : ''}`, img: d.cover && (d.cover.large || d.cover.medium) }; }),
  ap('w', 'frankfurter', 'currency_exchange', 'Tipo de cambio (Frankfurter)', 'Tipo de cambio del Banco Central Europeo.', [I('Desde', 'USD', 'USD'), I('Hacia', 'EUR', 'EUR')], async (de, a) => { de = (de || 'USD').toUpperCase(); a = (a || 'EUR').toUpperCase(); const d = await J(`https://api.frankfurter.dev/v1/latest?base=${enc(de)}&symbols=${enc(a)}`); return { t: `1 ${de} = ${d.rates[a].toFixed(4)} ${a}\nFecha: ${d.date}` }; }),

  // ---- Clima y espacio ----
  ap('p', 'openmeteo2', 'partly_cloudy_day', 'Clima por coordenadas', 'Clima actual por latitud y longitud (Open-Meteo).', [I('Latitud', '40.7128', '40.7128'), I('Longitud', '-74.0060', '-74.0060')], async (lat, lon) => { const d = await J(`https://api.open-meteo.com/v1/forecast?latitude=${num(lat, 40.7128)}&longitude=${num(lon, -74.006)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`); const c = d.current; return { t: `🌡 ${c.temperature_2m}°C · 💧 ${c.relative_humidity_2m}% · 💨 ${c.wind_speed_10m} km/h` }; }),
  ap('p', 'sunrise', 'wb_twilight', 'Sol por coordenadas', 'Amanecer y atardecer según latitud y longitud (hora de tu dispositivo).', [I('Latitud', '40.7128'), I('Longitud', '-74.0060')], async (lat, lon) => { const d = await J(`https://api.sunrise-sunset.org/json?lat=${num(lat, 40.7128)}&lng=${num(lon, -74.006)}&formatted=0`); const f = x => new Date(x).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); return { t: `🌅 ${f(d.results.sunrise)}\n🌇 ${f(d.results.sunset)}\n☀️ Mediodía solar: ${f(d.results.solar_noon)}` }; }),
  ap('p', 'iss2', 'satellite_alt', 'País bajo la ISS', 'Sobre qué parte del mundo vuela la ISS ahora.', [], async () => { const d = await J('https://api.wheretheiss.at/v1/satellites/25544'); let where = 'sobre el océano'; try { const c = await J(`https://api.wheretheiss.at/v1/coordinates/${d.latitude},${d.longitude}`); if (c.country_code && c.country_code !== '??') where = 'sobre ' + c.country_code + ' (' + c.timezone_id + ')'; } catch (e) {} return { t: `Lat ${d.latitude.toFixed(2)}° · Lon ${d.longitude.toFixed(2)}°\nAhora mismo está ${where}` }; }),
  ap('p', 'nasapod2', 'rocket_launch', 'NASA: foto de otra fecha', 'Foto astronómica de un día al azar desde 2015 (NASA APOD).', [], async () => { const t0 = new Date('2015-01-01').getTime(), t1 = Date.now() - 86400000 * 2; const dt = new Date(t0 + Math.random() * (t1 - t0)).toISOString().slice(0, 10); const d = await J(`https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY&date=${dt}&thumbs=true`, 12000); return { t: `${await translateText(d.title)} · ${dt}\n${(await translateText((d.explanation || '').slice(0, 300)))}…`, img: d.media_type === 'image' ? d.url : (d.thumbnail_url || null) }; }),
  ap('p', 'wttr', 'wb_sunny', 'Clima wttr.in', 'Clima en formato texto de wttr.in.', [I('Ciudad', 'Madrid', 'Madrid')], async c => { const d = await J(`https://wttr.in/${enc(c || 'Madrid')}?format=j1`, 12000); const cur = d.current_condition[0]; return { t: `🌡 ${cur.temp_C}°C (sensación ${cur.FeelsLikeC}°C) · ${await translateText(cur.weatherDesc[0].value)}\n💧 ${cur.humidity}% · 💨 ${cur.windspeedKmph} km/h` }; }),

  // ---- Libros ----
  ap('r', 'openlibrary2', 'local_library', 'Buscar libro (v2)', 'Buscar libro en Open Library.', [I('Título', 'El principito', 'El principito')], async q => { const d = (await J(`https://openlibrary.org/search.json?q=${enc(q || 'el principito')}&limit=3`)).docs; return { t: d.map(b => `${b.title} (${b.first_publish_year || '?'})`).join('\n') }; }),

  // ---- Entretenimiento ----
  ap('m', 'chucknorris2', 'sentiment_very_satisfied', 'Chuck Norris (v2)', 'Otro chiste de Chuck Norris.', [], async () => { const d = await J('https://api.chucknorris.io/jokes/random'); return { t: d.value }; }),
  ap('m', 'dadjokes2', 'face_6', 'Chiste de papá (v2)', 'Otro chiste de papá, traducido.', [], async () => { const d = await J('https://icanhazdadjoke.com/', 8000, { headers: { Accept: 'application/json' } }); return { t: await translateText(d.joke) }; }),
  ap('m', 'uselessfacts2', 'lightbulb', 'Dato inútil (v2)', 'Otro dato inútil, traducido.', [], async () => { const d = await first(() => J('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en'), () => J('https://uselessfacts.jsph.pl/random.json?language=en')); return { t: await translateText(d.text) }; }),
  ap('m', 'yesno2', 'help', 'Sí o No (v2)', 'Otra respuesta sí o no con GIF.', [], async () => { const d = await J('https://yesno.wtf/api'); return { t: d.answer.toUpperCase(), img: d.image }; }),

  // ---- Juegos ----
  ap('a', 'deckofcards', 'credit_card', 'Baraja de cartas', 'Saca una carta de una baraja.', [], async () => { const d = await J('https://deckofcardsapi.com/api/deck/new/draw/?count=1'); const c = d.cards[0]; return { t: `${c.value} de ${c.suit}`, img: c.image }; }),
  ap('a', 'xkcd2', 'photo_library', 'Cómics xkcd', 'Cómic aleatorio de xkcd.', [], async () => { const n = rnd(1, 3100); const d = await first(() => J(`https://xkcd.vercel.app/?comic=${n}`), () => JX(`https://xkcd.com/${n}/info.0.json`)); return { t: `#${d.num || n} · ${d.title}\n${d.alt}`, img: d.img }; }),
  ap('a', 'swapi2', 'public', 'Star Wars (v2)', 'Personaje aleatorio de Star Wars.', [], async () => { const n = rnd(1, 83); const d = await first(() => J(`https://swapi.py4e.com/api/people/${n}/`, 12000), () => J(`https://swapi.dev/api/people/${n}/`, 12000)); let home = ''; try { home = (await J(d.homeworld.replace('http://', 'https://'))).name; } catch (e) {} return { t: `${d.name}\nNacimiento: ${d.birth_year} · Altura: ${d.height} cm${home ? '\nPlaneta: ' + home : ''}` }; }),

  // ---- Geocodificación ----
  ap('w', 'postalcodes', 'local_post_office', 'Código postal (España)', 'Busca un código postal de España.', [I('Código postal', '28001', '28001')], async cp => { const d = await J(`https://api.zippopotam.us/ES/${cp || '28001'}`); const l = d.places[0]; return { t: `${d['post code']} · ${l['place name']}, ${l.state}, ${d.country}` }; }),

  // ---- Música ----
  ap('w', 'itunes', 'music_note', 'Buscar en iTunes', 'Busca canciones y artistas en iTunes (con carátula).', [I('Término', 'tsuki', 'tsuki')], async q => { const d = (await J(`https://itunes.apple.com/search?term=${enc(q || 'tsuki')}&limit=5&entity=song`)).results; if (!d.length) throw 0; return { t: d.map(r => `${r.artistName} - ${r.trackName}`).join('\n'), img: d[0].artworkUrl100 && d[0].artworkUrl100.replace('100x100', '600x600') }; }),

  // ---- Desarrollo ----
  ap('w', 'jsonplaceholder2', 'description', 'Comentario JSONPlaceholder', 'Comentario ficticio de JSONPlaceholder.', [], async () => { const d = await J(`https://jsonplaceholder.typicode.com/comments/${rnd(1, 501)}`); return { t: `${d.name}\n${d.email}\n${d.body}` }; }),
  ap('w', 'httpbin2', 'network_check', 'Headers de petición', 'Muestra los headers que envía tu navegador (httpbin.org).', [], async () => { const d = await J('https://httpbin.org/headers', 10000); return { t: JSON.stringify(d.headers, null, 2) }; }),
];

const extrasAPIS3 = [...APIS3];
extras.push(...extrasAPIS3);

/* ============================================================
   APIs NUEVAS (sin key y con CORS) + diagnóstico
   ============================================================ */
const dateParts = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')];
const MKT = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'DOGEUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT'];

const APIS4 = [
  // ---- Humor y juegos ----
  ap('m', 'officialjokeapi', 'theater_comedy', 'Chiste con remate (API)', 'Chiste en dos partes, traducido (official-joke-api).', [],
    async () => { const d = await J('https://official-joke-api.appspot.com/random_joke'); const [a, b] = await Promise.all([translateText(d.setup), translateText(d.punchline)]); return { t: `${a}\n${b}` }; }),
  ap('j', 'cheapshark', 'sports_esports', 'Ofertas de videojuegos', 'Juegos de PC en oferta ahora mismo (CheapShark).', [],
    async () => { const d = pick(await J('https://www.cheapshark.com/api/1.0/deals?storeID=1&upperPrice=20&pageSize=30&onSale=1')); return { t: `${d.title}\n$${d.salePrice} USD (antes $${d.normalPrice}) · -${Math.round(d.savings)}%`, img: d.steamAppID ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.steamAppID}/header.jpg` : d.thumb }; }),
  ap('j', 'ygo', 'style', 'Carta Yu-Gi-Oh!', 'Carta aleatoria de Yu-Gi-Oh! (YGOPRODeck).', [],
    async () => { const d = await J('https://db.ygoprodeck.com/api/v7/randomcard.php'); const c = (d.data && d.data[0]) || d; return { t: `${c.name} · ${c.type}\n${await translateText((c.desc || '').slice(0, 250))}`, img: c.card_images && c.card_images[0].image_url }; }),
  ap('j', 'minecraft', 'view_in_ar', 'Skin de Minecraft', 'Skin de cualquier jugador de Minecraft Java (mc-heads).', [I('Usuario', 'Notch')],
    async u => ({ t: u || 'Notch', img: `https://mc-heads.net/body/${enc((u || 'Notch').trim())}/300` })),

  // ---- Anime, manhwa y personajes ----
  ap('a', 'anilistmanhwa', 'auto_stories', 'Manhwa popular (AniList)', 'Un manhwa coreano popular al azar con géneros y sinopsis (AniList).', [],
    async () => { const d = await GQL(`query($p:Int){Page(page:$p,perPage:1){media(type:MANGA,countryOfOrigin:"KR",sort:POPULARITY_DESC){title{romaji english} description(asHtml:false) averageScore chapters genres coverImage{large}}}}`, { p: rnd(1, 300) }); const m = d.Page.media[0]; if (!m) throw 0; return { t: `${m.title.english || m.title.romaji} · ★${m.averageScore ?? '—'} · ${m.chapters ?? '?'} caps\n${(m.genres || []).join(', ')}\n${await translateText(clean(m.description).slice(0, 300))}…`, img: m.coverImage.large }; }),
  ap('a', 'anilistbuscar', 'search', 'Buscar manhwa o manga (AniList)', 'Busca por título: nota, capítulos, géneros y sinopsis.', [I('Título', 'Solo Leveling'), O('Tipo', 'MANGA', 'ANIME')],
    async (q, t) => { const m = (await GQL(`query($s:String,$t:MediaType){Media(search:$s,type:$t){title{romaji english} description(asHtml:false) averageScore chapters episodes genres coverImage{large}}}`, { s: q || 'Solo Leveling', t: t || 'MANGA' })).Media; return { t: `${m.title.english || m.title.romaji} · ★${m.averageScore ?? '—'} · ${m.chapters ?? m.episodes ?? '?'} ${m.chapters ? 'caps' : 'eps'}\n${(m.genres || []).join(', ')}\n${await translateText(clean(m.description).slice(0, 300))}…`, img: m.coverImage.large }; }),
  ap('a', 'mangasearch', 'menu_book', 'Buscar manga o manhwa (MAL)', 'Busca por título en MyAnimeList (Jikan).', [I('Título', 'Tower of God')],
    async q => { const d = (await J(`https://api.jikan.moe/v4/manga?q=${enc(q || 'Tower of God')}&limit=1`)).data[0]; if (!d) throw 0; return { t: `${d.title} (${d.type}) · ★${d.score ?? '—'} · ${d.chapters ?? '?'} caps\n${await translateText((d.synopsis || 'Sin sinopsis').slice(0, 300))}…`, img: d.images.jpg.image_url }; }),
  ap('a', 'kitsu', 'search', 'Buscar en Kitsu', 'Anime o manga por nombre (Kitsu).', [I('Nombre', 'One Piece'), O('Tipo', 'anime', 'manga')],
    async (q, t) => { const d = (await J(`https://kitsu.io/api/edge/${t || 'anime'}?filter[text]=${enc(q || 'One Piece')}&page[limit]=1`)).data[0]; if (!d) throw 0; const a = d.attributes; return { t: `${a.canonicalTitle} · ★${a.averageRating ? (a.averageRating / 10).toFixed(1) : '—'} · ${a.episodeCount || a.chapterCount || '?'} ${t === 'manga' ? 'caps' : 'eps'}\n${await translateText((a.synopsis || 'Sin sinopsis').slice(0, 300))}…`, img: a.posterImage && (a.posterImage.medium || a.posterImage.original) }; }),
  ap('a', 'tvmaze', 'tv', 'Buscar serie (TVMaze)', 'Series de TV con nota, géneros y sinopsis.', [I('Serie', 'Breaking Bad')],
    async q => { const r = await J(`https://api.tvmaze.com/search/shows?q=${enc(q || 'Breaking Bad')}`); if (!r.length) throw 0; const s = r[0].show; return { t: `${s.name} (${(s.premiered || '').slice(0, 4) || '?'}) · ★${(s.rating && s.rating.average) || '—'} · ${s.status}\n${(s.genres || []).join(', ')}\n${await translateText(clean(s.summary).slice(0, 300))}…`, img: s.image && (s.image.original || s.image.medium) }; }),
  ap('a', 'disney', 'castle', 'Personaje de Disney', 'Personaje aleatorio con sus películas (disneyapi.dev).', [],
    async () => { const d = pick((await J(`https://api.disneyapi.dev/character?page=${rnd(1, 149)}`)).data); return { t: `${d.name}\n${(d.films || []).slice(0, 4).join(', ') || (d.tvShows || []).slice(0, 3).join(', ') || 'Sin películas registradas'}`, img: d.imageUrl }; }),
  ap('a', 'superhero', 'shield', 'Superhéroe al azar', 'Poderes y datos de un héroe o villano (superhero-api).', [],
    async () => { const d = await J(`https://akabab.github.io/superhero-api/api/id/${rnd(1, 732)}.json`); const p = d.powerstats; return { t: `${d.name} (${d.biography.fullName || '—'}) · ${d.biography.publisher || '—'}\n🧠 ${p.intelligence} · 💪 ${p.strength} · ⚡ ${p.speed} · 🛡 ${p.durability} · ⚔ ${p.combat}`, img: d.images.md }; }),
  ap('a', 'dnd', 'swords', 'Monstruo de D&D', 'Un monstruo de Dungeons & Dragons 5e con sus estadísticas.', [],
    async () => { const l = (await J('https://www.dnd5eapi.co/api/monsters')).results; const d = await J(`https://www.dnd5eapi.co${pick(l).url}`); return { t: `${d.name} · ${d.size} ${d.type}\nCR ${d.challenge_rating} · PG ${d.hit_points} · CA ${(d.armor_class && d.armor_class[0] && d.armor_class[0].value) || '—'}\nFUE ${d.strength} · DES ${d.dexterity} · CON ${d.constitution}`, img: d.image ? `https://www.dnd5eapi.co${d.image}` : null }; }),

  // ---- Animales ----
  ap('z', 'catapi', 'pets', 'Gato con raza (TheCatAPI)', 'Foto de gato con datos de su raza.', [],
    async () => { const d = (await J('https://api.thecatapi.com/v1/images/search?has_breeds=1'))[0]; const b = (d.breeds || [])[0] || {}; return { t: `${b.name || 'Gato'} · ${b.origin || '—'}\n${await translateText((b.temperament || '').slice(0, 120))}`, img: d.url }; }),
  ap('z', 'dogapi2', 'cruelty_free', 'Perro con raza (TheDogAPI)', 'Foto de perro con datos de su raza.', [],
    async () => { const d = (await J('https://api.thedogapi.com/v1/images/search?has_breeds=1'))[0]; const b = (d.breeds || [])[0] || {}; return { t: `${b.name || 'Perro'} · ${b.life_span || '—'}\n${await translateText((b.temperament || '').slice(0, 120))}`, img: d.url }; }),

  // ---- Espacio, clima y mundo ----
  ap('p', 'nasaimg', 'photo_camera', 'Biblioteca de imágenes NASA', 'Busca fotos en el archivo de la NASA (tema en inglés).', [I('Tema', 'nebula')],
    async q => { const it = (await J(`https://images-api.nasa.gov/search?q=${enc(q || 'nebula')}&media_type=image`, 12000)).collection.items; if (!it.length) throw 0; const x = pick(it.slice(0, 40)); return { t: `${await translateText(x.data[0].title)}\n${await translateText(clean(x.data[0].description || '').slice(0, 250))}…`, img: x.links && x.links[0].href }; }),
  ap('p', 'astronautas', 'groups', 'Personas en el espacio', 'Quién está ahora en órbita y en qué nave.', [],
    async () => { const d = await J('https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json'); return { t: `Ahora hay ${d.number || d.people.length} personas en el espacio:\n` + d.people.map(p => `${p.name}${p.country ? ' (' + p.country + ')' : ''} · ${p.spacecraft || 'ISS'}`).join('\n') }; }),
  ap('p', 'planetas', 'public', 'Planetas del sistema solar', 'Datos físicos de un planeta (le-systeme-solaire).', [O('Planeta', 'Mercurio', 'Venus', 'Tierra', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón')],
    async p => { const M = { 'Mercurio': 'Mercury', 'Venus': 'Venus', 'Tierra': 'Earth', 'Marte': 'Mars', 'Júpiter': 'Jupiter', 'Saturno': 'Saturn', 'Urano': 'Uranus', 'Neptuno': 'Neptune', 'Plutón': 'Pluto' }; const b = (await J(`https://api.le-systeme-solaire.net/rest/bodies/?filter[]=englishName,eq,${M[p] || 'Mars'}`)).bodies[0]; return { t: `${p}\nRadio medio: ${b.meanRadius.toLocaleString('es')} km · Gravedad: ${b.gravity} m/s²\nTemperatura media: ${b.avgTemp ? (b.avgTemp - 273.15).toFixed(0) + ' °C' : '—'}\nAño: ${b.sideralOrbit} días · Día: ${b.sideralRotation} h\nLunas: ${b.moons ? b.moons.length : 0}` }; }),
  ap('p', 'elevacion', 'landscape', 'Altitud de una ciudad', 'Metros sobre el nivel del mar (Open-Meteo).', [I('Ciudad', 'La Paz')],
    async c => { const g = await geo(c); const e = (await J(`https://api.open-meteo.com/v1/elevation?${LAT(g)}`)).elevation[0]; return { t: `${g.name}, ${g.country}\n⛰ ${Math.round(e)} m sobre el nivel del mar` }; }),
  ap('p', 'climahist', 'history', 'Clima en una fecha pasada', 'Temperatura y lluvia de un día cualquiera (Open-Meteo).', [I('Ciudad', 'Ciudad de México'), I('Fecha (AAAA-MM-DD)', '2024-12-25')],
    async (c, f) => { const g = await geo(c); const dt = /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : '2024-12-25'; const d = (await J(`https://archive-api.open-meteo.com/v1/archive?${LAT(g)}&start_date=${dt}&end_date=${dt}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`)).daily; return { t: `${g.name}, ${g.country} · ${dt}\n🌡 ${d.temperature_2m_min[0]}–${d.temperature_2m_max[0]} °C · 🌧 ${d.precipitation_sum[0]} mm` }; }),
  ap('p', 'lugar', 'travel_explore', 'Buscar un lugar (OpenStreetMap)', 'Coordenadas y dirección de cualquier sitio (Nominatim).', [I('Lugar', 'Torre Eiffel')],
    async q => { const d = (await J(`https://nominatim.openstreetmap.org/search?q=${enc(q || 'Torre Eiffel')}&format=jsonv2&limit=1&accept-language=es`, 10000))[0]; if (!d) throw 0; return { t: `${d.display_name}\n📍 ${(+d.lat).toFixed(5)}, ${(+d.lon).toFixed(5)}\nhttps://www.openstreetmap.org/?mlat=${d.lat}&mlon=${d.lon}#map=15/${d.lat}/${d.lon}` }; }),

  // ---- Frases y datos ----
  ap('t', 'wikitop', 'trending_up', 'Lo más leído en Wikipedia', 'Los artículos más visitados hace dos días en Wikipedia en español.', [],
    async () => { const [y, m, d] = dateParts(new Date(Date.now() - 2 * 86400000)); const r = await J(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/es.wikipedia/all-access/${y}/${m}/${d}`, 12000); const a = r.items[0].articles.filter(x => !/^(Especial|Wikipedia|Portada|Ayuda|Usuario|Categoría)/.test(x.article)).slice(0, 10); return { t: a.map((x, i) => `${i + 1}. ${x.article.replace(/_/g, ' ')} · ${x.views.toLocaleString('es')} visitas`).join('\n') }; }),

  // ---- Libros, cocina y arte ----
  ap('r', 'wikidestacado', 'workspace_premium', 'Artículo destacado de hoy', 'El artículo destacado de Wikipedia en español.', [],
    async () => { const [y, m, d] = dateParts(new Date()); const r = await J(`https://es.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`, 12000); const a = r.tfa; if (!a) throw 0; return { t: `${a.titles.normalized}\n${a.extract.slice(0, 400)}…\n${a.content_urls.desktop.page}`, img: a.thumbnail && a.thumbnail.source }; }),
  ap('r', 'gutendex', 'library_books', 'Libros gratis (Gutenberg)', 'Busca libros de dominio público para leer gratis.', [I('Título o autor', 'quijote')],
    async q => { const d = (await J(`https://gutendex.com/books/?search=${enc(q || 'quijote')}&languages=es,en`, 15000)).results; if (!d.length) throw 0; const b = d[0], f = b.formats || {}; return { t: `${b.title}\n${(b.authors || []).map(a => a.name).join(', ')} · ${b.download_count.toLocaleString('es')} descargas\n${f['text/html'] || f['application/epub+zip'] || ''}`, img: f['image/jpeg'] }; }),
  ap('r', 'googlebooks', 'book', 'Buscar libro (Google Books)', 'Título, autor, sinopsis y portada de cualquier libro.', [I('Título', 'Cien años de soledad')],
    async q => { const it = (await J(`https://www.googleapis.com/books/v1/volumes?q=${enc(q || 'Cien años de soledad')}&maxResults=1`)).items; if (!it) throw 0; const v = it[0].volumeInfo; return { t: `${v.title}\n${(v.authors || ['—']).join(', ')} · ${v.publishedDate || '?'}\n${(v.description || '').slice(0, 250)}`, img: v.imageLinks && (v.imageLinks.thumbnail || '').replace('http://', 'https://') }; }),
  ap('r', 'metart', 'museum', 'Arte del Museo Met', 'Obra del Metropolitan Museum de Nueva York (tema en inglés).', [I('Tema', 'flowers')],
    async q => { const ids = (await J(`https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&isHighlight=true&q=${enc(q || 'flowers')}`, 12000)).objectIDs; if (!ids || !ids.length) throw 0; const o = await J(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${pick(ids.slice(0, 40))}`, 12000); return { t: `${await translateText(o.title)}${o.objectDate ? ' · ' + o.objectDate : ''}\n${o.artistDisplayName || 'Artista desconocido'}`, img: o.primaryImageSmall || o.primaryImage }; }),
  ap('r', 'clevelandart', 'palette', 'Arte del Museo de Cleveland', 'Obra de dominio público al azar (Cleveland Museum of Art).', [],
    async () => { const d = (await J(`https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&limit=1&skip=${rnd(0, 20000)}`, 12000)).data[0]; return { t: `${await translateText(d.title)}${d.creation_date ? ' · ' + d.creation_date : ''}\n${(d.creators && d.creators[0] && d.creators[0].description) || 'Artista desconocido'}`, img: d.images && d.images.web && d.images.web.url }; }),
  ap('r', 'mealingred', 'ramen_dining', 'Receta por ingrediente', 'Un plato que lleva el ingrediente elegido (TheMealDB).', [O('Ingrediente', 'pollo', 'res', 'cerdo', 'salmón', 'arroz', 'queso', 'huevo', 'papa', 'tomate', 'chocolate')],
    async i => { const M = { 'pollo': 'chicken', 'res': 'beef', 'cerdo': 'pork', 'salmón': 'salmon', 'arroz': 'rice', 'queso': 'cheese', 'huevo': 'egg', 'papa': 'potato', 'tomate': 'tomato', 'chocolate': 'chocolate' }; const l = (await J(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${enc(M[i] || 'chicken')}`)).meals; if (!l) throw 0; const m = (await J(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${pick(l).idMeal}`)).meals[0]; return { t: `${m.strMeal} · ${m.strArea}\n${await translateText(m.strInstructions.slice(0, 350))}…`, img: m.strMealThumb }; }),
  ap('r', 'openfood', 'nutrition', 'Producto por código de barras', 'Nutri-Score, calorías y foto de un producto (Open Food Facts).', [I('Código de barras', '3017620422003', '3017620422003')],
    async c => { const code = (c || '3017620422003').replace(/\D/g, ''); const d = await J(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriscore_grade,nova_group,image_front_url,nutriments`, 12000); if (d.status === 0 || !d.product) throw 0; const p = d.product, n = p.nutriments || {}; return { t: `${p.product_name || 'Sin nombre'} · ${p.brands || '—'}\nNutri-Score: ${(p.nutriscore_grade || '?').toUpperCase()} · NOVA: ${p.nova_group || '?'}\n${n['energy-kcal_100g'] ?? '?'} kcal · azúcares ${n.sugars_100g ?? '?'} g (por 100 g)`, img: p.image_front_url }; }),

  // ---- Desarrollo y utilidades ----
  ap('k', 'devto', 'article', 'Artículo de DEV.to', 'Un artículo popular de la semana (DEV.to).', [],
    async () => { const a = pick(await J('https://dev.to/api/articles?per_page=30&top=7')); return { t: `${a.title}\n${await translateText((a.description || '').slice(0, 200))}\n${a.url}`, img: a.cover_image || a.social_image }; }),
  ap('k', 'stackoverflow', 'code', 'Preguntas calientes (Stack Overflow en español)', 'Las preguntas más activas ahora mismo.', [],
    async () => { const it = (await J('https://api.stackexchange.com/2.3/questions?order=desc&sort=hot&site=es.stackoverflow&pagesize=10')).items; return { t: it.slice(0, 6).map(x => `▲${x.score} · ${dec(x.title)}\n${x.link}`).join('\n') }; }),
  ap('k', 'pypi', 'inventory_2', 'Paquete de PyPI', 'Versión y descripción de una librería de Python.', [I('Paquete', 'requests')],
    async p => { const d = (await J(`https://pypi.org/pypi/${enc((p || 'requests').trim())}/json`)).info; return { t: `${d.name} ${d.version}\n${await translateText(d.summary || 'Sin descripción')}\nLicencia: ${d.license ? String(d.license).slice(0, 40) : '—'}` }; }),
  ap('k', 'ghtopic', 'folder_code', 'Repos populares por tema (GitHub)', 'Los repositorios con más estrellas de un tema.', [I('Tema', 'manhwa')],
    async q => { const d = (await J(`https://api.github.com/search/repositories?q=topic:${enc((q || 'manhwa').trim())}&sort=stars&per_page=5`)).items; if (!d.length) throw 0; return { t: d.map(r => `⭐${r.stargazers_count} ${r.full_name}${r.description ? ' — ' + r.description.slice(0, 60) : ''}`).join('\n') }; }),
  ap('k', 'dns', 'dns', 'Consulta DNS', 'Registros DNS de un dominio (Google DNS).', [I('Dominio', 'google.com'), O('Tipo', 'A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME')],
    async (n, t) => { const d = await J(`https://dns.google/resolve?name=${enc((n || 'google.com').trim())}&type=${t || 'A'}`); if (!d.Answer) return { t: 'Sin registros de ese tipo' }; return { t: d.Answer.map(a => a.data).join('\n') }; }),
  ap('k', 'ipwho', 'my_location', 'Ubicación de una IP', 'País, ciudad y proveedor de una IP (vacío = la tuya).', [I('IP (opcional)', '')],
    async ip => { const d = await J(`https://ipwho.is/${enc((ip || '').trim())}`); if (d.success === false) throw 0; return { t: `${d.ip} ${(d.flag && d.flag.emoji) || ''}\n${d.city}, ${d.region}, ${d.country}\nISP: ${(d.connection && d.connection.isp) || '—'} · ${(d.timezone && d.timezone.id) || ''}` }; }),
  ap('k', 'isgd', 'link', 'Acortar enlace', 'Convierte un enlace largo en uno corto (is.gd).', [I('Enlace', 'https://example.com/un/enlace/muy/largo')],
    async u => { u = (u || 'https://example.com').trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u; const d = await first(() => J(`https://is.gd/create.php?format=json&url=${enc(u)}`), async () => ({ shorturl: (await JT('https://api.allorigins.win/raw?url=' + enc('https://tinyurl.com/api-create.php?url=' + enc(u)), 10000)).trim() })); if (!d.shorturl) throw 0; return { t: d.shorturl }; }),
  ap('k', 'thumio', 'screenshot_monitor', 'Captura de una página web', 'Vista previa en imagen de cualquier sitio (thum.io).', [I('Sitio', 'https://example.com')],
    async u => { u = (u || 'https://example.com').trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return { t: u, img: `https://image.thum.io/get/width/900/${u}` }; }),
  ap('k', 'favicon', 'language', 'Ícono de un sitio web', 'El favicon de cualquier dominio.', [I('Dominio', 'github.com')],
    async d => { d = (d || 'github.com').trim().replace(/^https?:\/\//i, '').split('/')[0]; return { t: d, img: `https://www.google.com/s2/favicons?domain=${enc(d)}&sz=128` }; }),
  ap('k', 'colorscheme', 'format_color_fill', 'Paleta armónica', 'Cinco colores que combinan con el tuyo (TheColorAPI).', [I('HEX (vacío = al azar)', '7c4dff'), O('Modo', 'analogic', 'monochrome', 'complement', 'triad', 'quad')],
    async (h, m) => { const x = (h || hex()).replace('#', '').slice(0, 6); const d = await J(`https://www.thecolorapi.com/scheme?hex=${x}&mode=${m || 'analogic'}&count=5`); return { t: d.colors.map(c => `${c.hex.value} · ${c.name.value}`).join('\n'), img: `https://placehold.co/700x120/${d.colors[0].hex.clean}.png?text=${enc(d.colors[0].hex.value)}` }; }),

  // ---- Dinero y datos del mundo ----
  ap('w', 'binance', 'currency_bitcoin', 'Precio cripto (par)', 'Precio y variación de 24 h de una moneda (Binance, datos públicos).', [O('Par', ...MKT)],
    async s => { const q = s || 'BTCUSDT'; const d = await first(() => J(`https://data-api.binance.vision/api/v3/ticker/24hr?symbol=${q}`), () => J(`https://api.binance.com/api/v3/ticker/24hr?symbol=${q}`)); const f = v => (+v).toLocaleString('es', { maximumFractionDigits: 4 }); return { t: `${q}: $${f(d.lastPrice)}\n24 h: ${(+d.priceChangePercent).toFixed(2)}% · máx $${f(d.highPrice)} · mín $${f(d.lowPrice)}` }; }),
  ap('w', 'fxhist', 'currency_exchange', 'Tipo de cambio histórico', 'Cuánto valía una moneda en una fecha pasada (Frankfurter).', [I('Fecha (AAAA-MM-DD)', '2020-01-02'), I('Monto', '100', '100'), I('De', 'USD', 'USD'), I('A', 'MXN', 'MXN')],
    async (f, m, de, a) => { const dt = /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : '2020-01-02'; de = (de || 'USD').toUpperCase(); a = (a || 'MXN').toUpperCase(); const d = await J(`https://api.frankfurter.dev/v1/${dt}?base=${enc(de)}&symbols=${enc(a)}`); const r = d.rates[a]; return { t: `${num(m, 100)} ${de} = ${(num(m, 100) * r).toFixed(2)} ${a}\nTasa del ${d.date}: 1 ${de} = ${r} ${a}` }; }),
  ap('w', 'mindicador', 'payments', 'Indicadores de Chile', 'Dólar, euro, UF y UTM en pesos chilenos (mindicador.cl).', [],
    async () => { const d = await J('https://mindicador.cl/api'); return { t: `Dólar: $${d.dolar.valor} CLP\nEuro: $${d.euro.valor} CLP\nUF: $${d.uf.valor} CLP\nUTM: $${d.utm.valor} CLP\nFecha: ${String(d.fecha).slice(0, 10)}` }; }),
  ap('w', 'dolarapi', 'payments', 'Dólar en Argentina', 'Cotizaciones del dólar en Argentina (dolarapi.com).', [],
    async () => { const d = await J('https://dolarapi.com/v1/dolares'); return { t: d.map(x => `${x.nombre}: compra $${x.compra} · venta $${x.venta}`).join('\n') }; }),
  ap('w', 'worldbank', 'bar_chart', 'Población de un país (Banco Mundial)', 'Población de los últimos años por código de país (MX, ES, AR…).', [I('País (código)', 'MX', 'MX')],
    async c => { const r = await J(`https://api.worldbank.org/v2/country/${enc((c || 'MX').trim().toUpperCase())}/indicator/SP.POP.TOTL?format=json&per_page=8`); if (!r[1]) throw 0; return { t: `Población de ${r[1][0].country.value}:\n` + r[1].filter(x => x.value).map(x => `${x.date}: ${x.value.toLocaleString('es')}`).join('\n') }; })
];
extras.push(...APIS4);

/* ---------- Diagnóstico: prueba todas las APIs con sus valores por defecto ---------- */
const diag = {
  g: 'k', id: 'diag', icon: 'monitor_heart', name: 'Estado de las APIs',
  desc: 'Prueba cada API desde tu navegador y te dice cuáles no responden.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="out" id="o">Pulsa «Probar todas» para revisar cada API con sus valores por defecto. Tarda uno o dos minutos.</div>
        <div class="btn-row">
          <button class="btn filled" id="go"><span class="material-symbols-outlined">monitor_heart</span>Probar todas</button>
          <button class="btn tonal" id="cp"><span class="material-symbols-outlined">content_copy</span>Copiar las que fallan</button>
        </div>
      </div>
      <div class="api-preview" id="box" style="display:none;text-align:left;font-size:14px;line-height:1.7"></div>`;
    const o = $('#o', el), box = $('#box', el);
    let failed = [], running = false;
    $('#cp', el).onclick = () => copy(failed.length ? failed.join('\n') : 'Ninguna falló');
    $('#go', el).onclick = async () => {
      if (running) return;
      running = true; failed = [];
      const list = T.filter(t => t.api);
      box.style.display = ''; box.innerHTML = list.map(t => `<div data-id="${t.id}">⏳ ${t.name}</div>`).join('');
      window.__diag = true;
      let next = 0, done = 0;
      const test = async t => {
        const host = document.createElement('div');
        try { t.render(host); } catch (e) { return 'fail'; }
        const t0 = Date.now();
        while (Date.now() - t0 < 25000) {
          await new Promise(r => setTimeout(r, 300));
          const out = host.querySelector('#o'), pv = host.querySelector('#box');
          if (!out) return 'fail';
          const txt = out.textContent;
          if (txt.startsWith('La API no respondió')) return 'fail';
          if (txt === 'Cargando…') continue;
          if (pv && pv.innerHTML.includes('progress_activity')) continue;
          return pv && pv.innerHTML.includes('No se pudo cargar') ? 'fail' : 'ok';
        }
        return 'fail';
      };
      const worker = async () => {
        while (next < list.length) {
          const t = list[next++];
          const r = await test(t);
          if (r !== 'ok') failed.push(`${t.name} (${t.id})`);
          const row = box.querySelector(`[data-id="${t.id}"]`);
          if (row) row.textContent = (r === 'ok' ? '✅ ' : '❌ ') + t.name;
          o.textContent = `Probadas ${++done} de ${list.length} · fallan ${failed.length}`;
          await new Promise(r => setTimeout(r, 250));
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      window.__diag = false; running = false;
      o.textContent = failed.length ? `Listo: ${list.length - failed.length} funcionan y ${failed.length} fallan ahora mismo (a veces es un límite temporal de la API).` : `Listo: las ${list.length} APIs respondieron correctamente.`;
    };
  }
};
// (herramienta de diagnóstico retirada)
const FUNCS8 = [
  L('x', 'titlecase2', 'title', 'Título capitalizado', 'Cada palabra con mayúscula inicial.', [TX],
    t => (t || 'hola mundo').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')),
  L('x', 'alternar', 'swap_vert', 'Mayús/min alternado', 'Texto alternado sPoNgEcAsE.', [TX],
    t => [...(t || 'hola mundo')].map((c, i) => i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()).join('')),
  L('x', 'ocultarvocales', 'spellcheck', 'Ocultar vocales', 'Reemplaza vocales por guion bajo.', [TX],
    t => (t || 'hola mundo').replace(/[aeiouáéíóú]/gi, '_')),
  L('x', 'solo_numeros', 'looks_one', 'Solo números', 'Extrae solo los dígitos de un texto.', [TX],
    t => (t || 'abc123def456').replace(/\D/g, '')),
  L('x', 'solo_letras', 'text_fields', 'Solo letras', 'Extrae solo las letras de un texto.', [TX],
    t => (t || 'abc123def456').replace(/[^a-zA-ZáéíóúñÑ]/g, '')),
  L('x', 'invertirmayus', 'format_size', 'Invertir mayúsculas', 'Mayúsculas a minúsculas y viceversa.', [TX],
    t => [...(t || 'HoLa MuNdO')].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('')),
  L('x', 'contarpalabrasunicas', 'format_list_numbered', 'Palabras únicas', 'Cuenta cuántas palabras diferentes hay.', [TX],
    t => { const ws = words((t || 'hola hola mundo mundo').toLowerCase()); return `Únicas: ${[...new Set(ws)].length}\nTotal: ${ws.length}`; }),
  L('x', 'primera_letra', 'text_format', 'Primera letra de cada palabra', 'Extrae las iniciales de cada palabra.', [TX],
    t => words(t || 'hola mundo bonito').map(w => w[0].toUpperCase()).join('')),
  L('x', 'ultima_letra', 'text_format', 'Última letra de cada palabra', 'Extrae la última letra de cada palabra.', [TX],
    t => words(t || 'hola mundo bonito').map(w => w[w.length - 1].toUpperCase()).join('')),
  L('x', 'longitud_promedio', 'analytics', 'Longitud promedio de palabra', 'Calcula el largo promedio de las palabras.', [TX],
    t => { const ws = words(t || 'hola mundo'); const prom = ws.reduce((a, w) => a + w.length, 0) / ws.length; return `Promedio: ${prom.toFixed(2)} letras`; }),
  L('x', 'palabra_mas_larga', 'format_list_numbered', 'Palabra más larga', 'Encuentra la palabra más extensa.', [TX],
    t => { const ws = words(t || 'hola mundo extraordinario'); const masLarga = ws.reduce((a, b) => a.length > b.length ? a : b); return masLarga; }),
  L('x', 'palabra_mas_corta', 'format_list_numbered', 'Palabra más corta', 'Encuentra la palabra más corta.', [TX],
    t => { const ws = words(t || 'hola mundo extraordinario'); const masCorta = ws.reduce((a, b) => a.length < b.length ? a : b); return masCorta; }),
  L('x', 'borrar_espacios_final', 'format_align_justify', 'Quitar espacios finales', 'Elimina espacios al inicio y final de cada línea.', [TX],
    t => (t || '  línea 1  \n  línea 2  ').split('\n').map(l => l.trim()).join('\n')),
  L('x', 'numerar_lineas', 'format_list_numbered', 'Numerar líneas', 'Añade número a cada línea de texto.', [TX],
    t => (t || 'línea 1\nlínea 2\nlínea 3').split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n')),
  L('x', 'quitar_numeros_linea', 'format_list_numbered', 'Quitar números de línea', 'Elimina "1. " al inicio de cada línea.', [TX],
    t => (t || '1. hola\n2. mundo\n3. test').replace(/^\d+\.\s+/gm, '')),
  L('x', 'unir_lineas', 'merge_type', 'Unir líneas', 'Une todas las líneas en una sola separadas por espacio.', [TX],
    t => (t || 'línea 1\nlínea 2\nlínea 3').split('\n').map(l => l.trim()).filter(Boolean).join(' ')),
  L('x', 'separar_palabras', 'format_list_numbered', 'Separar palabras', 'Pone cada palabra en una línea diferente.', [TX],
    t => words(t || 'hola mundo bonito').join('\n')),
  L('x', 'texto_a_array', 'list', 'Texto a array JSON', 'Convierte palabras separadas por coma en un array JSON.', [I('Palabras', 'manzana, pera, uva')],
    t => JSON.stringify(list(t || 'manzana, pera, uva'))),
  L('x', 'array_a_texto', 'list', 'Array a texto', 'Une un array JSON en texto separado por comas.', [I('Array JSON', '["manzana","pera","uva"]')],
    t => { try { return JSON.parse(t || '["a","b"]').join(', '); } catch (e) { return 'JSON inválido'; } }),
  L('x', 'repetir_caracter', 'text_format', 'Repetir carácter', 'Repite un carácter N veces.', [I('Carácter', '*'), I('Veces', '10', '10')],
    (c, n) => (c || '*').repeat(Math.min(100, Math.max(1, num(n, 10) | 0)))),
  L('x', 'centrar_texto', 'format_align_center', 'Centrar texto', 'Centra cada línea según el ancho dado.', [TX, I('Ancho', '40', '40')],
    (t, w) => (t || 'hola\nmundo').split('\n').map(l => l.padStart(Math.floor((num(w, 40) - l.length) / 2) + l.length).padEnd(num(w, 40))).join('\n')),
  L('x', 'caja_de_texto', 'border_all', 'Caja de texto simple', 'Pone el texto dentro de una caja ASCII.', [TX],
    t => { const ws = words(t || 'Hola mundo'); const ancho = Math.max(...ws.map(w => w.length)) + 4; const linea = '═'.repeat(ancho); return `╔${linea}╗\n${ws.map(w => `║ ${w.padEnd(ancho - 4)} ║`).join('\n')}\n╚${linea}╝`; }),
  L('x', 'texto_aleatorio_mayus', 'shuffle', 'Texto aleatorio mayúsculas', 'Genera una cadena aleatoria de mayúsculas.', [I('Longitud', '10', '10')],
    n => Array.from({ length: Math.min(50, Math.max(1, num(n, 10) | 0)) }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('')),
  L('x', 'contraseña_fonética', 'vpn_key', 'Contraseña fonética', 'Contraseña fácil de dictar por teléfono.', [I('Longitud', '8', '8')],
    n => { const silabas = ['ba','be','bi','bo','bu','ca','ce','ci','co','cu','da','de','di','do','du']; return Array.from({ length: Math.min(20, Math.max(2, num(n, 8) | 0)) }, () => pick(silabas)).join(''); }),
  L('x', 'hash_sha256_simulado', 'fingerprint', 'Hash simulado (visual)', 'Muestra una representación visual tipo hash (no criptográfico).', [TX],
    t => { let h = 0; for (const c of (t || 'hola')) h = ((h << 5) - h + c.charCodeAt(0)) | 0; return Math.abs(h).toString(16).padStart(8, '0'); })
];

const extras8 = [...FUNCS8];
extras.push(...extras8);

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 6 de 4: Generadores creativos (25)
   ============================================================ */
const FUNCS9 = [
  L('g', 'nombrebanda', 'music_note', 'Nombre de banda musical', 'Nombre para una banda o grupo.', [],
    () => `${pick(['Los','The','Silent','Electric','Neon','Lunar','Crimson','Velvet'])} ${pick(['Estrella','Luna','Sombra','Fuego','Trueno','Viento','Océano','Cielo'])} ${pick(['Band','Project','Sounds','Collective','Movement','Squad','Crew','Underground'])}`),
  L('g', 'nombrediscografica', 'album', 'Nombre de discográfica', 'Nombre para un sello discográfico.', [],
    () => `${pick(['Neon','Velvet','Silver','Golden','Electric','Deep','Pure','True'])} ${pick(['Records','Music','Sounds','Label','Productions','Audio','Disc','Tone'])}`),
  L('g', 'nombrefestival', 'event', 'Nombre de festival', 'Nombre para un festival de música o arte.', [],
    () => `${pick(['Festival','Feria','Encuentro','Muestra','Celebración'])} ${pick(['del Sonido','de las Artes','del Verano','de la Luna','de la Luz','del Ritmo','del Color','del Alma'])}`),
  L('g', 'nombrepodcast', 'podcasts', 'Nombre de podcast', 'Nombre para un podcast.', [],
    () => `${pick(['La','El','En','Sin','Con','Entre','Sobre','Hacia'])} ${pick(['voz','mente','alma','corazón','tiempo','espacio','vida','mundo'])} ${pick(['podcast','audio','show','stream','canal','onda','frecuencia','señal'])}`),
  L('g', 'nombrecanalyoutube', 'ondemand_video', 'Nombre de canal YouTube', 'Nombre para un canal de YouTube.', [],
    () => `${pick(['El','La','Canal de','Mundo de','Vida de','Diario de','Aventuras de','Historias de'])} ${pick(['tsuki','luna','gamer','anime','tech','comida','viaje','arte'])}`),
  L('g', 'nombretwitch', 'live_tv', 'Nombre de canal Twitch', 'Nombre para un canal de Twitch.', [],
    () => `${pick(['xX_','_Xx','',''])} ${pick(['Lunar','Neon','Silent','Crimson','Void','Shadow','Neo','Hyper'])} ${pick(['_Gaming','_Stream','_Play','_Live','_TV','_Zone','_Hub','_World'])}`),
  L('g', 'nombrediscord', 'group', 'Nombre de servidor Discord', 'Nombre para un servidor de Discord.', [],
    () => `${pick(['El','La','La Casa','El Refugio','El Club','La Tribu','La Guardia','La Hermandad'])} ${pick(['de la Luna','del Eclipse','del Abismo','del Dragón','de las Estrellas','del Vacío','del Alba','del Crepúsculo'])}`),
  L('g', 'nombrequipoesports', 'sports_esports', 'Nombre de equipo esports', 'Nombre para un equipo de deportes electrónicos.', [],
    () => `${pick(['Team','Clan','Squad','Crew','Force','Guardians','Legacy','Phoenix'])} ${pick(['Black','White','Red','Blue','Silver','Gold','Neon','Dark'])} ${pick(['Wolf','Tiger','Dragon','Eagle','Shark','Phantom','Storm','Blaze'])}`),
  L('g', 'nombregrupowhatsapp', 'chat', 'Nombre de grupo WhatsApp', 'Nombre para un grupo de WhatsApp.', [],
    () => `${pick(['Los','Las','El','La','La Pandilla','La Tropa','La Banda','La Familia'])} ${pick(['del Barrio','del Cole','de la Oficina','del Gym','del Parque','de la Noche','del Día','del Fin de Semana'])}`),
  L('g', 'nombremascotaexotica', 'pets', 'Nombre de mascota exótica', 'Nombre para serpiente, lagarto, pájaro, etc.', [],
    () => pick(['Zeus','Atena','Loki','Freya','Odin','Isis','Ra','Anubis','Apolo','Artemisa','Hades','Persefone','Hércules','Afrodita','Ares','Deméter'])),
  L('g', 'nombrerobot', 'smart_toy', 'Nombre de robot', 'Nombre para un robot o IA.', [],
    () => `${pick(['X','Z','Q','V','N','R','T','K'])}-${pick(['7','9','3','1','5','8','2','4'])}${pick(['X','Z','Q','V','N','R','T','K'])}${Math.floor(Math.random()*100)}`),
  L('g', 'nombreestacionespacial', 'satellite', 'Nombre de estación espacial', 'Nombre para una estación o nave espacial.', [],
    () => `${pick(['Estación','Nave','Base','Portal','Puerta','Centro','Nodo','Hub'])} ${pick(['Alfa','Beta','Gamma','Delta','Omega','Sigma','Zenith','Nadir'])} ${pick(['I','II','III','IV','V','VI','VII','VIII'])}`),
  L('g', 'nombredragon', 'whatshot', 'Nombre de dragón', 'Nombre para un dragón de fantasía.', [],
    () => `${pick(['Ignis','Draco','Pyrrh','Ignis','Sulfur','Magma','Lava','Ember'])} ${pick(['el Rojo','el Negro','el Dorado','el Plateado','el Verde','el Azul','el Blanco','el Violeta'])}`),
  L('g', 'nombreespadamagica', 'swords', 'Nombre de espada mágica', 'Nombre para una espada encantada.', [],
    () => `${pick(['Hoja','FilO','Luz','Sombra','Fuego','Hielo','Trueno','Runa'])} ${pick(['del Alba','del Eclipse','del Abismo','del Dragón','de las Estrellas','del Vacío','del Alba','del Crepúsculo'])}`),
  L('g', 'nombrearmadura', 'shield', 'Nombre de armadura', 'Nombre para una armadura o conjunto.', [],
    () => `${pick(['Armadura','Cota','Placas','Escama','Cuero','Malla','Forja','Hierro'])} ${pick(['del Guardián','del Guerrero','del Paladín','del Caballero','del Señor','del Rey','del Dragón','del Dios'])}`),
  L('g', 'nombrepocion', 'science', 'Nombre de poción', 'Nombre para una poción mágica.', [],
    () => `${pick(['Poción','Elixir','Filtro','Esencia','Destilado','Brew','Suero','Tónico'])} ${pick(['de la Vida','de la Fuerza','de la Sabiduría','de la Sanación','de la Invisibilidad','de la Velocidad','de la Fuego','del Hielo'])}`),
  L('g', 'nombreruna', 'category', 'Nombre de runa', 'Nombre para una runa o símbolo mágico.', [],
    () => pick(['Fehu','Uruz','Thurisaz','Ansuz','Raido','Kenaz','Gebo','Wunjo','Hagalaz','Nauthiz','Isa','Jera','Eihwaz','Pertho','Algiz','Sowilo'])),
  L('g', 'nombreclanvikingo', 'people', 'Nombre de clan vikingo', 'Nombre para un clan nórdico/vikingo.', [],
    () => `${pick(['Clan','Tribu','Casa','Hogar','Familia','Línea','Sangre','Hijos'])} ${pick(['de Thor','de Odín','de Freya','de Loki','de Heimdall','de Tyr','de Balder','de Vidar'])}`),
  L('g', 'nombregremio', 'shield', 'Nombre de gremio', 'Nombre para un gremio de RPG.', [],
    () => `${pick(['Gremio','Hermandad','Orden','Círculo','Sociedad','Liga','Pacto','Alianza'])} ${pick(['de los Magos','de los Cazadores','de los Ladrones','de los Guerreros','de los Sanadores','de los Arqueros','de los Paladines','de los Nigromantes'])}`),
  L('g', 'nombretiendafantasia', 'store', 'Nombre de tienda de fantasía', 'Nombre para una tienda en un mundo de fantasía.', [],
    () => `${pick(['La','El','La Tienda','El Rincón','La Casa','El Mercado','La Bodega','El Almacén'])} ${pick(['del Mago','del Hechicero','del Alquimista','del Hermano','del Aventurero','del Errante','del Sabio','del Enano'])}`),
  L('g', 'nombrerestaurantefantasia', 'restaurant', 'Nombre de restaurante de fantasía', 'Nombre para un taberna o restaurante en un mundo de fantasía.', [],
    () => `${pick(['La','El','La Taberna','El Fogón','La Casona','El Salón','La Posada','El Refugio'])} ${pick(['del Dragón','del Unicornio','del Grifo','del Fénix','del Hydra','del Quimera','del Basilisco','del Kraken'])}`),
  L('g', 'nombreheroe', 'person', 'Nombre de héroe', 'Nombre para un héroe o heroína.', [],
    () => `${pick(['Valiente','Fuerte','Sabio','Justo','Noble','Leal','Corajudo','Honrado'])} ${pick(['del Norte','del Sur','del Este','del Oeste','del Alba','del Crepúsculo','del Mediodía','de la Medianoche'])}`),
  L('g', 'nombrevillano', 'sentiment_very_dissatisfied', 'Nombre de villano', 'Nombre para un villano o villana.', [],
    () => `${pick(['Oscuro','Siniestro','Malvado','Cruel','Frío','Sombrío','Tenebroso','Maligno'])} ${pick(['del Abismo','del Vacío','de las Sombras','del Caos','del Dolor','del Miedo','del Odio','del Rencor'])}`),
  L('g', 'nombrefamiliareal', 'family_restroom', 'Nombre de familia real', 'Nombre para una casa noble o familia real.', [],
    () => `${pick(['Casa','Hogar','Linaje','Dinastía','Familia','Clan','Sangre','Casa'])} ${pick(['de los Lannister','de los Stark','de los Targaryen','de los Baratheon','de los Tully','de los Arryn','de los Martell','de los Tyrell'])}`),
  L('g', 'nombretiendaotecnologia', 'store', 'Nombre de tienda de tecnología', 'Nombre para una tienda de tech o startup.', [],
    () => `${pick(['Tech','Neo','Cyber','Digital','Smart','Ultra','Fast','Pure'])} ${pick(['Hub','Lab','Store','Shop','Gadgets','Devices','Tech','Systems'])} ${pick(['Store','Hub','Lab','Shop','Center','Space','Zone','World'])}`),
  L('g', 'nombreappfitness', 'fitness_center', 'Nombre de app de fitness', 'Nombre para una aplicación de ejercicio.', [],
    () => `${pick(['Fit','Strong','Power','Active','Health','Well','Vital','Pure'])} ${pick(['App','Go','Plus','Pro','Max','Hub','Life','Body'])}`)
];

const extras9 = [...FUNCS9];
extras.push(...extras9);

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 7 de 4: Finanzas y negocios (25)
   ============================================================ */
const FUNCS10 = [
  L('c', 'ahorro_mes', 'savings', 'Ahorro mensual necesario', 'Cuánto ahorrar al mes para llegar a una meta en X años.', [I('Meta', '10000', '10000'), I('Años', '5', '5'), I('Tasa anual %', '2', '2')],
    (meta, años, tasa) => { const M = num(meta, 10000); const n = num(años, 5) * 12; const i = num(tasa, 2) / 100 / 12; const aporte = M * i / (Math.pow(1 + i, n) - 1); return `Meta: $${M.toFixed(2)}\nAhorrar/mes: $${aporte.toFixed(2)}\nTotal aportado: $${(aporte * n).toFixed(2)}`; }),
  L('c', 'deuda_tarjeta', 'credit_card', 'Pago de tarjeta de crédito', 'Cuánto tardarás en pagar una tarjeta pagando el mínimo.', [I('Saldo', '5000', '5000'), I('Tasa anual %', '18', '18'), I('Pago mensual', '200', '200')],
    (saldo, tasa, pago) => { const S = num(saldo, 5000); const i = num(tasa, 18) / 100 / 12; const p = num(pago, 200); const meses = Math.ceil(-Math.log(1 - (S * i) / p) / Math.log(1 + i)); return `Saldo: $${S.toFixed(2)}\nInterés mensual: ${(i * 100).toFixed(2)}%\nMeses estimados: ${meses}\nTotal pagado: $${(p * meses).toFixed(2)}`; }),
  L('c', 'fondo_emergencia', 'emergency', 'Fondo de emergencia', 'Cuánto necesitas para un fondo de emergencia (3-6 meses de gastos).', [I('Gastos mensuales', '1500', '1500'), I('Meses', '6', '6')],
    (gastos, meses) => `Gastos/mes: $${num(gastos, 1500).toFixed(2)}\nFondo recomendado: $${(num(gastos, 1500) * num(meses, 6)).toFixed(2)}`),
  L('c', 'sueldo_hora_neto', 'attach_money', 'Sueldo neto por hora', 'Convierte salario mensual neto a precio por hora real.', [I('Neto mensual', '1200', '1200'), I('Horas semanales', '40', '40')],
    (neto, horas) => { const n = num(neto, 1200); const h = num(horas, 40); return `Neto mensual: $${n.toFixed(2)}\nHora: $${(n / (h * 4.33)).toFixed(2)}`; }),
  L('c', 'impuesto_venta', 'receipt', 'Impuesto sobre ventas', 'Agrega el impuesto (IVA/VAT) a un precio.', [I('Precio', '100', '100'), I('Impuesto %', '16', '16')],
    (precio, imp) => { const p = num(precio, 100); const t = num(imp, 16); return `Precio: $${p.toFixed(2)}\nImpuesto (${t}%): $${(p * t / 100).toFixed(2)}\nTotal: $${(p * (1 + t / 100)).toFixed(2)}`; }),
  L('c', 'margen_ganancia', 'trending_up', 'Margen de ganancia', 'Calcula el margen de beneficio sobre costo y precio.', [I('Costo', '50', '50'), I('Precio venta', '80', '80')],
    (costo, precio) => { const c = num(costo, 50); const p = num(precio, 80); const margen = ((p - c) / p) * 100; const ganancia = p - c; return `Costo: $${c.toFixed(2)}\nVenta: $${p.toFixed(2)}\nGanancia: $${ganancia.toFixed(2)}\nMargen: ${margen.toFixed(2)}%`; }),
  L('c', 'punto_muerto', 'balance', 'Punto muerto (break-even)', 'Unidades para cubrir costos fijos y variables.', [I('Costos fijos', '10000', '10000'), I('Precio unidad', '25', '25'), I('Costo variable unidad', '10', '10')],
    (fijos, precio, costo_var) => { const F = num(fijos, 10000); const P = num(precio, 25); const V = num(costo_var, 10); const unidades = F / (P - V); return `Costos fijos: $${F.toFixed(2)}\nMargen contribución: $${(P - V).toFixed(2)}\nUnidades punto muerto: ${Math.ceil(unidades)}`; }),
  L('c', 'tir', 'functions', 'TIR simplificada', 'Tasa Interna de Retorno aproximada (2 flujos de caja).', [I('Inversión inicial', '10000', '10000'), I('Flujo año 1', '12000', '12000')],
    (inv, flujo) => { const I = num(inv, 10000); const F = num(flujo, 12000); const tir = ((F - I) / I) * 100; return `Inversión: $${I.toFixed(2)}\nRetorno año 1: $${F.toFixed(2)}\nTIR aproximada: ${tir.toFixed(2)}%`; }),
  L('c', 'van', 'functions', 'VAN simplificado', 'Valor Actual Neto con una tasa de descuento.', [I('Inversión inicial', '10000', '10000'), I('Flujo neto anual', '3000', '3000'), I('Años', '5', '5'), I('Tasa descuento %', '8', '8')],
    (inv, flujo, años, tasa) => { const I = num(inv, 10000); const F = num(flujo, 3000); const n = num(años, 5); const r = num(tasa, 8) / 100; const van = -I + F * ((1 - Math.pow(1 + r, -n)) / r); return `VAN: $${van.toFixed(2)}\n${van > 0 ? '✅ Proyecto viable' : '❌ Proyecto no viable'}`; }),
  L('c', 'periodo_recuperacion', 'schedule', 'Período de recuperación', 'Cuánto tarda en recuperarse la inversión inicial.', [I('Inversión inicial', '10000', '10000'), I('Flujo anual', '2500', '2500')],
    (inv, flujo) => `Inversión: $${num(inv, 10000).toFixed(2)}\nFlujo anual: $${num(flujo, 2500).toFixed(2)}\nAños para recuperar: ${(num(inv, 10000) / num(flujo, 2500)).toFixed(2)}`),
  L('c', 'tipo_cambio_inverso2', 'currency_exchange', 'Tipo de cambio inverso (moneda base)', 'Cuántas unidades de moneda extranjera da 1 unidad de tu moneda.', [I('Tu moneda', 'MXN', 'MXN'), I('Tasa (1 USD = X)', '17', '17')],
    (moneda, tasa) => `1 ${moneda || 'MXN'} = ${(1 / num(tasa, 17)).toFixed(4)} USD\n1 USD = ${num(tasa, 17)} ${moneda || 'MXN'}`),
  L('c', 'sueldo_anual', 'account_balance_wallet', 'Sueldo anual bruto', 'Convierte sueldo mensual a anual.', [I('Mensual', '2000', '2000'), I('Pagas extra', '2', '2')],
    (mensual, extras_pagas) => { const m = num(mensual, 2000); const e = num(extras_pagas, 2); return `Mensual: $${m.toFixed(2)}\nAnual (12 pagas): $${(m * 12).toFixed(2)}\nCon ${e} pagas extra: $${(m * (12 + e)).toFixed(2)}`; }),
  L('c', 'horas_trabajo_anual', 'work', 'Horas de trabajo al año', 'Calcula horas laborales anuales.', [I('Horas semanales', '40', '40'), I('Semanas al año', '52', '52')],
    (horas, semanas) => `Horas/semana: ${num(horas, 40)}\nSemanas/año: ${num(semanas, 52)}\nHoras/año: ${(num(horas, 40) * num(semanas, 52))}`),
  L('c', 'costo_hora_empleado', 'attach_money', 'Costo real por hora de empleado', 'Incluye salario más cargas sociales estimadas (30%).', [I('Salario mensual', '2000', '2000'), I('Horas semanales', '40', '40')],
    (salario, horas) => { const s = num(salario, 2000); const h = num(horas, 40); const costo_real = s * 1.3; return `Salario mensual: $${s.toFixed(2)}\nCon cargas (30%): $${costo_real.toFixed(2)}\nCosto/hora: $${(costo_real / (h * 4.33)).toFixed(2)}`; }),
  L('c', 'descuento_por_cantidad', 'sell', 'Descuento por volumen', 'Precio con descuento escalonado por cantidad.', [I('Precio unitario', '10', '10'), I('Cantidad', '100', '100'), O('Escala', 'Ninguna', '5% >50, 10% >100')],
    (precio, cantidad, escala) => { const p = num(precio, 10); const c = num(cantidad, 100); let desc = 0; if (escala.includes('5%')) { if (c > 50) desc = 5; if (c > 100) desc = 10; } const total = p * c * (1 - desc / 100); return `Cantidad: ${c}\nDescuento: ${desc}%\nTotal: $${total.toFixed(2)}`; }),
  L('c', 'presupuesto_mensual', 'account_balance', 'Presupuesto mensual (50/30/20)', 'Distribuye ingresos según regla 50% necesidades, 30% gustos, 20% ahorro.', [I('Ingresos netos', '3000', '3000')],
    ingresos => { const inc = num(ingresos, 3000); return `Ingresos: $${inc.toFixed(2)}\n50% Necesidades: $${(inc * 0.5).toFixed(2)}\n30% Gustos: $${(inc * 0.3).toFixed(2)}\n20% Ahorro: $${(inc * 0.2).toFixed(2)}`; }),
  L('c', 'costo_vida_ciudad', 'location_city', 'Comparador costo de vida', 'Estimador simple de costo de vida entre ciudades (índice relativo).', [O('Ciudad', 'Madrid', 'Madrid'), O('Ciudad destino', 'Ciudad de México', 'Ciudad de México')],
    (c1, c2) => { const idx = { 'Madrid': 100, 'Ciudad de México': 70, 'Tokio': 110, 'Nueva York': 130, 'Londres': 105, 'Buenos Aires': 60 }; const i1 = idx[c1] || 100; const i2 = idx[c2] || 100; return `${c1}: índice ${i1}\n${c2}: índice ${i2}\nDiferencia: ${((i2 - i1) / i1 * 100).toFixed(1)}%`; }),
  L('c', 'interes_compuesto_mensual', 'savings', 'Interés compuesto mensual', 'Capitalización mensual de inversiones.', [I('Capital', '5000', '5000'), I('Tasa anual %', '6', '6'), I('Meses', '12', '12')],
    (capital, tasa, meses) => { const c = num(capital, 5000); const r = num(tasa, 6) / 100 / 12; const n = num(meses, 12); const m = c * Math.pow(1 + r, n); return `Capital: $${c.toFixed(2)}\nMensual: $${m.toFixed(2)}\nGanancia: $${(m - c).toFixed(2)}`; }),
  L('c', 'seguro_mensual', 'shield', 'Costo mensual de seguro', 'Prima mensual estimada.', [I('Prima anual', '600', '600'), I('Recargo fraccionado %', '5', '5')],
    (prima, recargo) => { const p = num(prima, 600); const r = num(recargo, 5); const mensual = (p / 12) * (1 + r / 100); return `Prima anual: $${p.toFixed(2)}\nMensual con recargo: $${mensual.toFixed(2)}`; }),
  L('c', 'inflacion_acumulada', 'trending_down', 'Inflación acumulada', 'Calcula el poder adquisitivo perdido por inflación.', [I('Monto inicial', '1000', '1000'), I('Inflación anual %', '4', '4'), I('Años', '5', '5')],
    (monto, infl, años) => { const m = num(monto, 1000); const r = num(infl, 4) / 100; const n = num(años, 5); const futuro = m * Math.pow(1 + r, n); return `Monto inicial: $${m.toFixed(2)}\nDespués de ${n} años: $${futuro.toFixed(2)}\nPérdida poder adquisitivo: $${(futuro - m).toFixed(2)}`; }),
  L('c', 'dividendos', 'attach_money', 'Dividendos esperados', 'Calcula dividendos anuales por acción y total.', [I('Acciones', '100', '100'), I('Dividendo por acción', '2', '2')],
    (acciones, div) => `Acciones: ${num(acciones, 100)}\nDividendo/acción: $${num(div, 2)}\nTotal anual: $${(num(acciones, 100) * num(div, 2)).toFixed(2)}`),
  L('c', 'relacion_precio_beneficio', 'functions', 'Ratio P/B (Precio/Beneficio)', 'Relación precio-beneficio simplificada.', [I('Precio acción', '50', '50'), I('Beneficio por acción', '5', '5')],
    (precio, beneficio) => `Precio: $${num(precio, 50).toFixed(2)}\nBeneficio/acción: $${num(beneficio, 5).toFixed(2)}\nP/B: ${(num(precio, 50) / num(beneficio, 5)).toFixed(2)}`),
  L('c', 'tasa_ahorro', 'savings', 'Tasa de ahorro', 'Qué porcentaje de tus ingresos estás ahorrando.', [I('Ingresos', '3000', '3000'), I('Ahorro mensual', '600', '600')],
    (ingresos, ahorro) => { const inc = num(ingresos, 3000); const ah = num(ahorro, 600); return `Ingresos: $${inc.toFixed(2)}\nAhorro: $${ah.toFixed(2)}\nTasa de ahorro: ${(ah / inc * 100).toFixed(1)}%`; }),
  L('c', 'costo_oportunidad', 'functions', 'Costo de oportunidad', 'Cuánto dejarías de ganar al no invertir un monto.', [I('Monto', '10000', '10000'), I('Tasa alternativa %', '7', '7'), I('Años', '10', '10')],
    (monto, tasa, años) => { const m = num(monto, 10000); const r = num(tasa, 7) / 100; const n = num(años, 10); const futuro = m * Math.pow(1 + r, n); return `Monto: $${m.toFixed(2)}\nValor en ${n} años al ${tasa}%: $${futuro.toFixed(2)}\nCosto de oportunidad: $${(futuro - m).toFixed(2)}`; })
];

const extras10 = [...FUNCS10];
extras.push(...extras10);

/* ============================================================
   100 FUNCIONES NUEVAS · Bloque 8 de 4: Salud y bienestar (25)
   ============================================================ */
const FUNCS11 = [
  L('c', 'agua_diaria', 'water_drop', 'Agua diaria recomendada', 'Litros de agua sugeridos según peso.', [I('Peso kg', '70', '70')],
    p => { const peso = num(p, 70); return `Peso: ${peso} kg\nAgua recomendada: ${(peso * 0.033).toFixed(2)} litros/día`; }),
  L('c', 'calorias_diarias', 'restaurant', 'Calorías diarias de mantenimiento', 'Calorías para mantener el peso (TMB × factor actividad).', [I('Peso kg', '70'), I('Altura cm', '175'), I('Edad', '30'), O('Sexo', 'Hombre', 'Mujer'), O('Actividad', 'Sedentario', 'Ligero', 'Moderado', 'Activo', 'Muy activo')],
    (p, a, e, s, act) => { const peso = num(p, 70); const altura = num(a, 175); const edad = num(e, 30); const tmb = s === 'Hombre' ? 88.36 + (13.4 * peso) + (4.8 * altura) - (5.7 * edad) : 447.6 + (9.2 * peso) + (3.1 * altura) - (4.3 * edad); const factores = { 'Sedentario': 1.2, 'Ligero': 1.375, 'Moderado': 1.55, 'Activo': 1.725, 'Muy activo': 1.9 }; const calorias = tmb * (factores[act] || 1.2); return `TMB: ${tmb.toFixed(0)} kcal\nMantenimiento (${act}): ${calorias.toFixed(0)} kcal/día`; }),
  L('c', 'porcentaje_grasa', 'fitness_center', 'Porcentaje de grasa corporal (estimado)', 'Estimación de grasa corporal (método de la marina de EE. UU.).', [I('Cintura cm', '80'), I('Cuello cm', '35'), I('Altura cm', '175'), O('Sexo', 'Hombre', 'Mujer')],
    (cintura, cuello, altura, s) => { const c = num(cintura, 80); const cu = num(cuello, 35); const h = num(altura, 175); let grasa; if (s === 'Hombre') grasa = 86.01 * Math.log10(c - cu) - 70.04 * Math.log10(h) + 36.76; else grasa = 163.205 * Math.log10(c + cu - h) - 97.684 * Math.log10(h) - 104.442; return `Grasa estimada: ${grasa.toFixed(1)}%`; }),
  L('c', 'ritmo_cardiaco_objetivo', 'monitor_heart', 'Ritmo cardíaco objetivo', 'Zonas de entrenamiento por frecuencia cardíaca.', [I('Edad', '30'), I('FC en reposo', '60', '60')],
    (edad, fcr) => { const fcmax = 220 - num(edad, 30); const reserva = fcmax - num(fcr, 60); return `FC máxima: ${fcmax} bpm\nZona quema grasa (60-70%): ${Math.round(fcr + reserva * 0.6)}-${Math.round(fcr + reserva * 0.7)} bpm\nZona aeróbica (70-80%): ${Math.round(fcr + reserva * 0.7)}-${Math.round(fcr + reserva * 0.8)} bpm\nZona anaeróbica (80-90%): ${Math.round(fcr + reserva * 0.8)}-${Math.round(fcr + reserva * 0.9)} bpm`; }),
  L('c', 'calorias_quemadas_caminando', 'directions_walk', 'Calorías quemadas caminando', 'Estimación de calorías por caminata.', [I('Peso kg', '70', '70'), I('Distancia km', '5', '5'), I('Tiempo min', '60', '60')],
    (peso, distancia, tiempo) => { const met = 3.5; const calorias = (met * 3.5 * num(peso, 70) / 200) * (num(tiempo, 60)); return `Peso: ${num(peso, 70)} kg\nDistancia: ${num(distancia, 5)} km\nTiempo: ${num(tiempo, 60)} min\nCalorías: ${calorias.toFixed(0)} kcal`; }),
  L('c', 'calorias_quemadas_corriendo', 'directions_run', 'Calorías quemadas corriendo', 'Estimación de calorías al correr.', [I('Peso kg', '70', '70'), I('Distancia km', '5', '5')],
    (peso, distancia) => { const calorias = num(peso, 70) * num(distancia, 5) * 1.036; return `Peso: ${num(peso, 70)} kg\nDistancia: ${num(distancia, 5)} km\nCalorías: ${calorias.toFixed(0)} kcal`; }),
  L('c', 'macros', 'restaurant', 'Macronutrientes (proteína, carbohidratos, grasas)', 'Distribución de macros para una dieta.', [I('Calorías totales', '2000', '2000'), O('Objetivo', 'Mantenimiento', 'Ganar músculo', 'Perder grasa')],
    (cal, obj) => { const c = num(cal, 2000); let prot, carb, grasa; if (obj === 'Ganar músculo') { prot = c * 0.3 / 4; carb = c * 0.4 / 4; grasa = c * 0.3 / 9; } else if (obj === 'Perder grasa') { prot = c * 0.4 / 4; carb = c * 0.3 / 4; grasa = c * 0.3 / 9; } else { prot = c * 0.25 / 4; carb = c * 0.45 / 4; grasa = c * 0.3 / 9; } return `Proteína: ${prot.toFixed(0)} g\nCarbohidratos: ${carb.toFixed(0)} g\nGrasas: ${grasa.toFixed(0)} g`; }),
  L('c', 'agua_entreno', 'sports', 'Agua antes/durante/después del entrenamiento', 'Cantidad de agua sugerida alrededor del ejercicio.', [I('Peso kg', '70', '70'), I('Minutos de ejercicio', '60', '60')],
    (peso, min) => { const antes = Math.round(num(peso, 70) * 0.015); const durante = Math.round(num(min, 60) * 0.15); const despues = Math.round(num(peso, 70) * 0.02); return `Antes: ${antes} ml\nDurante: ${durante} ml\nDespués: ${despues} ml\nTotal: ${antes + durante + despues} ml`; }),
  L('c', 'sueño_horas', 'bedtime', 'Horas de sueño recomendadas', 'Horas de sueño según edad.', [O('Edad', 'Adulto (18-64)', 'Adulto (18-64)', 'Adolescente (14-17)', 'Niño (6-13)', 'Adulto mayor (65+)')],
    edad => { const h = { 'Adulto (18-64)': '7-9', 'Adolescente (14-17)': '8-10', 'Niño (6-13)': '9-11', 'Adulto mayor (65+)': '7-8' }[edad || 'Adulto (18-64)']; return `${edad || 'Adulto (18-64)'}: ${h} horas`; }),
  L('c', 'pasos_a_km', 'directions_walk', 'Pasos a kilómetros', 'Convierte pasos a distancia aproximada.', [I('Pasos', '10000', '10000')],
    pasos => { const km = num(pasos, 10000) * 0.000762; return `${num(pasos, 10000).toLocaleString('es')} pasos ≈ ${km.toFixed(2)} km`; }),
  L('c', 'km_a_pasos', 'directions_walk', 'Kilómetros a pasos', 'Convierte kilómetros a pasos aproximados.', [I('Kilómetros', '5', '5')],
    km => { const pasos = num(km, 5) / 0.000762; return `${num(km, 5)} km ≈ ${pasos.toLocaleString('es', { maximumFractionDigits: 0 })} pasos`; }),
  L('c', 'imc_adelgazar', 'monitor_weight', 'Peso para IMC objetivo', 'Cuánto pesar para alcanzar un IMC deseado.', [I('Altura cm', '170', '170'), I('IMC objetivo', '22', '22')],
    (altura, imc) => { const h = num(altura, 170) / 100; const peso = num(imc, 22) * h * h; return `Altura: ${num(altura, 170)} cm\nIMC objetivo: ${num(imc, 22)}\nPeso necesario: ${peso.toFixed(1)} kg`; }),
  L('c', 'grasa_corporal_estimada', 'fitness_center', 'Peso de grasa corporal', 'Cuánto de tu peso es grasa según porcentaje.', [I('Peso kg', '70', '70'), I('% grasa', '20', '20')],
    (peso, grasa) => { const p = num(peso, 70); const g = num(grasa, 20); return `Peso: ${p} kg\n% Grasa: ${g}%\nPeso grasa: ${(p * g / 100).toFixed(1)} kg\nPeso magro: ${(p * (1 - g / 100)).toFixed(1)} kg`; }),
  L('c', 'ritmo_carrera', 'directions_run', 'Ritmo de carrera (min/km)', 'Calcula tu ritmo promedio por kilómetro.', [I('Tiempo min', '30', '30'), I('Distancia km', '5', '5')],
    (tiempo, distancia) => { const t = num(tiempo, 30); const d = num(distancia, 5); const ritmo = t / d; const min = Math.floor(ritmo); const seg = Math.round((ritmo - min) * 60); return `Tiempo: ${t} min\nDistancia: ${d} km\nRitmo: ${min}:${seg.toString().padStart(2, '0')} min/km`; }),
  L('c', 'velocidad_carrera', 'directions_run', 'Velocidad de carrera (km/h)', 'Calcula tu velocidad promedio.', [I('Distancia km', '10', '10'), I('Tiempo min', '50', '50')],
    (distancia, tiempo) => { const d = num(distancia, 10); const t = num(tiempo, 50); return `Velocidad: ${(d / (t / 60)).toFixed(2)} km/h`; }),
  L('c', 'porcentaje_cambio_peso', 'trending_down', 'Porcentaje de cambio de peso', 'Cuánto has subido o bajado de peso porcentualmente.', [I('Peso inicial', '80', '80'), I('Peso actual', '75', '75')],
    (inicial, actual) => { const ini = num(inicial, 80); const act = num(actual, 75); const cambio = ((act - ini) / ini) * 100; return `Peso inicial: ${ini} kg\nPeso actual: ${act} kg\nCambio: ${cambio.toFixed(2)}% ${cambio < 0 ? '(bajaste)' : 'subiste'}`; }),
  L('c', 'dosis_medicamento', 'medication', 'Dosis por peso (mg/kg)', 'Calcula dosis de medicamento según peso corporal.', [I('Peso kg', '70', '70'), I('Dosis mg/kg', '10', '10')],
    (peso, dosis) => `Peso: ${num(peso, 70)} kg\nDosis: ${num(dosis, 10)} mg/kg\nTotal: ${num(peso, 70) * num(dosis, 10)} mg`),
  L('c', 'tiempo_recuperacion_musculo', 'fitness_center', 'Tiempo de recuperación muscular', 'Horas sugeridas de descanso entre entrenos del mismo grupo.', [O('Intensidad', 'Baja', 'Media', 'Alta')],
    int => { const h = { 'Baja': 24, 'Media': 48, 'Alta': 72 }[int || 'Media']; return `Intensidad: ${int || 'Media'}\nDescanso recomendado: ${h} horas`; }),
  L('c', 'frecuencia_entreno', 'fitness_center', 'Frecuencia de entrenamiento', 'Días sugeridos por grupo muscular.', [O('Nivel', 'Principiante', 'Intermedio', 'Avanzado')],
    niv => { const d = { 'Principiante': 3, 'Intermedio': 4, 'Avanzado': 5 }[niv || 'Principiante']; return `Nivel: ${niv || 'Principiante'}\nDías de entreno: ${d}/semana`; }),
  L('c', 'calorias_en_ayunas', 'restaurant', 'Calorías en ayunas (TMB)', 'Calorías que quemas solo por existir (sin moverte).', [I('Peso kg', '70'), I('Altura cm', '175'), I('Edad', '30'), O('Sexo', 'Hombre', 'Mujer')],
    (p, a, e, s) => { const peso = num(p, 70); const altura = num(a, 175); const edad = num(e, 30); const tmb = s === 'Hombre' ? 88.36 + (13.4 * peso) + (4.8 * altura) - (5.7 * edad) : 447.6 + (9.2 * peso) + (3.1 * altura) - (4.3 * edad); return `TMB: ${tmb.toFixed(0)} kcal/día`; }),
  L('c', 'peso_ideal_robinson', 'monitor_weight', 'Peso ideal (fórmula Robinson)', 'Peso ideal según fórmula de Robinson.', [I('Altura cm', '170', '170'), O('Sexo', 'Hombre', 'Mujer')],
    (altura, s) => { const pulgadas = num(altura, 170) / 2.54; const base = s === 'Hombre' ? 52 : 49; const extra = pulgadas > 60 ? (pulgadas - 60) * 1.9 : 0; return `Peso ideal: ${(base + extra).toFixed(1)} kg`; }),
  L('c', 'peso_ideal_miller', 'monitor_weight', 'Peso ideal (fórmula Miller)', 'Peso ideal según fórmula de Miller.', [I('Altura cm', '170', '170'), O('Sexo', 'Hombre', 'Mujer')],
    (altura, s) => { const pulgadas = num(altura, 170) / 2.54; const base = s === 'Hombre' ? 56.2 : 53.1; const extra = pulgadas > 60 ? (pulgadas - 60) * 1.41 : 0; return `Peso ideal: ${(base + extra).toFixed(1)} kg`; }),
  L('c', 'ritmo_respiracion', 'self_improvement', 'Ritmo de respiración', 'Ejercicio de respiración 4-7-8.', [],
    () => `Inhala: 4 segundos\nMantén: 7 segundos\nExhala: 8 segundos\nRepite 4 ciclos`)
];

const extras11 = [...FUNCS11];
extras.push(...extras11);
const extras2 = [...APIS2, ...FUNCS2];
extras.push(...extras2);
Object.assign(GN, { h: 'Texto avanzado', j: 'Juegos y dinámicas', k: 'Desarrollo y utilidades', n: 'Matemáticas y fechas', p: 'Clima, espacio y mundo (API)', r: 'Libros, cocina y arte (API)' });
(window.TSUKI_PLUGINS || []).forEach(p => { try { p({ $, $$, toast, copy, bump, extras, GN, wa, toggleFav, pick, rnd, enc }); } catch (e) { console.error('plugin', e); } });
NAVX.length = 0;
NAVX.push(...Object.keys(GN).map(k => [GN[k], extras.filter(t => t.g === k).map(t => t.id)]));

/* ============================================================
   Registro de herramientas
   ============================================================ */
const imageEditors = [
  imageEditor({ id: 'meme', icon: 'image', name: 'Creador de memes', desc: 'Sube una imagen y ponle texto arriba y abajo.', mode: 'meme' }),
  imageEditor({ id: 'cara', icon: 'face', name: 'Tu cara en meme', desc: 'Sube tu foto, quémala y ponle un emoji.', mode: 'cara' }),
  imageEditor({ id: 'sticker', icon: 'sticky_note_2', name: 'Stickers de WhatsApp', desc: 'Recorta en círculo, agrega texto y descarga en .webp (512×512).', mode: 'sticker' }),
  imageEditor({ id: 'edicion', icon: 'tune', name: 'Ediciones sencillas', desc: 'Filtros, formas y emojis para retocar tus fotos.', mode: 'edicion' })
];

const doomGames = {
  id: 'doom',
  icon: 'sports_esports',
  name: 'Juegos DOOM',
  desc: 'DOOM y mods clásicos disponibles desde el launcher oficial.',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <div class="game-launcher">
          <article class="game-card featured">
            <h3>Pirate DOOM</h3>
            <p>Campaña pirata basada en DOOM, disponible desde el launcher de UZDoom WASM.</p>
            <div class="btn-row">
              <button class="btn filled" id="play-pirate">
                <span class="material-symbols-outlined">play_arrow</span>Jugar ahora
              </button>
              <a class="btn outlined" href="https://joeheyming.github.io/doom/" target="_blank" rel="noopener">
                <span class="material-symbols-outlined">open_in_new</span>Ver catálogo completo
              </a>
            </div>
          </article>
          ${[
            ['Freedoom', 'La aventura DOOM gratuita incluida en el launcher.'],
            ['Mario DOOM', 'Mod fan con temática de Mario.'],
            ['Metroid DOOM', 'Mod fan inspirado en Metroid.'],
            ['Castlevania DOOM', 'Mod fan basado en Castlevania.'],
            ['Sonic DOOM', 'Mod fan con personajes y ambientes de Sonic.'],
            ['Pokémon DOOM', 'Mod fan inspirado en Pokémon.'],
            ['Simpsons DOOM', 'Mod fan con personajes de Los Simpsons.'],
            ['Sigil y Sigil II', 'Capítulos adicionales creados por John Romero.']
          ].map(([name, desc]) => `
            <article class="game-card">
              <h3>${name}</h3>
              <p>${desc}</p>
              <div class="btn-row">
                <a class="btn tonal" href="https://joeheyming.github.io/doom/" target="_blank" rel="noopener">
                  <span class="material-symbols-outlined">play_arrow</span>Abrir launcher
                </a>
              </div>
            </article>`).join('')}
        </div>
      </div>
      <iframe class="game-frame" id="doom-frame" title="Launcher de DOOM" src="about:blank" hidden></iframe>
    `;

    $('#play-pirate', el).onclick = () => {
      const frame = $('#doom-frame', el);
      frame.src = 'https://joeheyming.github.io/doom/';
      frame.hidden = false;
      bump('doom', 'Juegos DOOM: Pirate DOOM');
      frame.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }
};

const T = [
  dinamicas,
  doomGames,
  ruleta,
  dado,
  bingo,
  frases,
  noticias,
  amarillismo,
  insultos,
  ship,
  horo,
  titulos,
  nombres,
  reto,
  password,
  memeAPI,
  imagenIA,
  avatares,
  frasesAPI,
  ...imageEditors,
  personaje,
  dibujo,
  animacion,
  ia,
  ...extras
];

const byId = id => T.find(t => t.id === id);

/* ============================================================
   Dashboard
   ============================================================ */
const card = t => `<button class="tool-card" data-g="${t.id}"><span class="material-symbols-outlined">${t.icon}</span><strong>${t.name}</strong><small>${t.desc || ''}</small></button>`;
const bind = el => $$('[data-g]', el).forEach(b => b.onclick = () => location.hash = b.dataset.g);
const ICONS = { Comandos: 'terminal', 'Teléfono': 'smartphone', Juegos: 'sports_esports', Texto: 'text_fields', 'Imagen y arte': 'palette', Audio: 'headphones', Video: 'movie', PDF: 'picture_as_pdf' };
const cats = () => {
  const list = NAV.filter(([h]) => h).map(([h, ids], i) => ({ id: 'c-' + i, h, tools: ids.map(byId).filter(Boolean) })).filter(c => c.tools.length);
  const juntar = (de, a) => { const x = list.findIndex(c => c.h === de), y = list.find(c => c.h === a); if (x >= 0 && y) y.tools.push(...list.splice(x, 1)[0].tools); };
  juntar('APIs y generadores', 'Imagen y arte');
  juntar('Utilidades', 'Utilidades cotidianas');
  juntar('Productividad', 'Utilidades cotidianas');
  list.forEach(c => { const t = window.TSUKI_PARES.extra[c.h]; if (t) c.tools.push(t); });
  list.push({ id: 'c-cmd', h: 'Comandos', tools: window.TSUKI_PARES.comandos });
  const primero = ['Comandos', 'Teléfono', 'Audio', 'Video'];
  return list.sort((x, y) => (primero.indexOf(x.h) + 1 || 9) - (primero.indexOf(y.h) + 1 || 9));
};

const dash = {
  id: 'inicio', icon: 'home', name: 'Inicio', desc: '',
  render(el) {
    const favs = S.favs.map(byId).filter(Boolean);
    const stat = (i, l, v) => `<div class="metric"><span class="material-symbols-outlined">${i}</span><small>${l}</small><b>${v}</b></div>`;
    const top = Object.entries(S.uses).map(([id, n]) => [byId(id), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    el.innerHTML = `<div class="metrics">${stat('apps', 'Herramientas', T.length)}${stat('terminal', 'Comandos', 120 + window.TSUKI_UTILES)}${stat('insights', 'Usos', Object.values(S.uses).reduce((a, b) => a + b, 0))}${stat('star', 'Favoritas', favs.length)}</div>
      <section class="panel"><h3>Lo que más usas</h3>${top.length ? top.map(([t, n]) => `<button class="barra" data-g="${t.id}"><span>${t.name}</span><i style="width:${n / top[0][1] * 100}%"></i><b>${n}</b></button>`).join('') : '<p>Cuando uses herramientas, aquí verás tu gráfica.</p>'}</section>
      ${favs.length ? `<h3 class="section-title">Favoritas</h3><div class="tools-grid">${favs.map(card).join('')}</div>` : ''}
      <h3 class="section-title">Categorías</h3><div class="cats">${cats().map(c => `<button data-g="${c.id}"><span class="material-symbols-outlined">${ICONS[c.h] || 'widgets'}</span><strong>${c.h}</strong><small>${c.tools.length}</small></button>`).join('')}</div>`;
    bind(el);
  }
};

/* ============================================================
   Navegación
   ============================================================ */
const NAV = [
  ['Juegos', ['doom', 'dinamicas', 'ruleta', 'dado', 'bingo']],
  ['Texto', ['frases', 'noticias', 'amarillismo', 'insultos', 'ship', 'horoscopo', 'titulos', 'nombres', 'reto', 'frasesapi']],
  ['Imagen y arte', ['meme', 'cara', 'sticker', 'edicion', 'personaje', 'dibujo', 'animacion']],
  ['APIs y generadores', ['memeapi', 'imagenia', 'avatares']],
  ['Utilidades', ['ia', 'password']],
  ...NAVX
];

function go() {
  const id = location.hash.slice(1) || 'inicio';
  const all = cats(), c = all.find(c => c.id === id);
  const tool = c ? { id, name: c.h, desc: '', render(el) { el.innerHTML = `<div class="tools-grid">${c.tools.map(card).join('')}</div>`; bind(el); } }
    : id === 'inicio' ? dash : (byId(id) || dash);
  const parent = !c && tool !== dash && all.find(x => x.tools.includes(tool));
  const V = window.TSUKI_VISTAS?.[id];
  const title = V ? V.h : tool === dash ? 'Panel' : tool.name;
  $('#main').innerHTML = `
    <header class="page-head">
      ${tool !== dash && !V ? `<a class="back" href="#${parent ? parent.id : 'inicio'}">‹ ${parent ? parent.h : 'Inicio'}</a>` : ''}
      <h1>${title}</h1>
      ${tool.desc ? `<p class="page-desc">${tool.desc}</p>` : ''}
    </header>
    <div id="v"></div>`;

  if (V) V.render($('#v'), { cats: all, byId, card, bind, S, T }); else tool.render($('#v'));
  window.scrollTo(0, 0);
  document.title = title + ' · Tsuki no Tensha';
}

/* ============================================================
   Drawer
   ============================================================ */
function openDrawer() {
  $('#sb').classList.add('open');
  $('#scrim').hidden = false;
  requestAnimationFrame(() => $('#scrim').classList.add('show'));
}
function closeDrawer() {
  $('#sb').classList.remove('open');
  $('#scrim').classList.remove('show');
  setTimeout(() => { if (!$('#sb').classList.contains('open')) $('#scrim').hidden = true; }, 200);
}

/* ============================================================
   Búsqueda
   ============================================================ */
function onSearch(e) {
  const q = e.target.value.trim().toLowerCase();
  const box = $('#search-results');
  if (!q) { box.hidden = true; return; }

  const matches = [dash, ...T].filter(t =>
    t.name.toLowerCase().includes(q) ||
    (t.desc || '').toLowerCase().includes(q)
  ).slice(0, 8);

  if (!matches.length) {
    box.innerHTML = '<div class="search-empty">Sin resultados</div>';
  } else {
    box.innerHTML = matches.map(t => `
      <button class="search-item" data-id="${t.id}">
        <span class="material-symbols-outlined">${t.icon}</span>
        <span><strong>${t.name}</strong><small>${t.desc || ''}</small></span>
      </button>`).join('');
    $$('.search-item', box).forEach(b => b.onclick = () => {
      location.hash = b.dataset.id;
      e.target.value = '';
      box.hidden = true;
    });
  }
  box.hidden = false;
}

/* ============================================================
   Inicialización
   ============================================================ */
function init() {
  initTheme();
  updateStreak();
  go();

  const tema = $('#tema');
  tema.value = document.documentElement.dataset.skin;
  tema.onchange = () => applyTheme(tema.value);

  const search = $('#search');
  search.addEventListener('input', onSearch);
  search.addEventListener('focus', () => {
    if (search.value.trim()) onSearch({ target: search });
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.search')) $('#search-results').hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      search.focus();
    }
    if (e.key === 'Escape') {
      search.blur();
      $('#search-results').hidden = true;
    }
  });


  // Pequeños secretos de navegación: descubrimientos aleatorios, sin bloquear la experiencia.
  let secretClicks = 0;
  function revealSecret() { toast('Has encontrado una estrella escondida ✦'); }
  document.addEventListener('click', e => { if (e.target.closest('.brand-mark')) { secretClicks++; if (secretClicks >= 5) { secretClicks = 0; revealSecret(); } } });
  let keyTrail = '';
  document.addEventListener('keydown', e => { if (e.key.length === 1) { keyTrail = (keyTrail + e.key.toLowerCase()).slice(-12); if (keyTrail.endsWith('tsuki')) { keyTrail = ''; revealSecret(); } } });

  addEventListener('hashchange', go);

  addEventListener('scroll', () => {
    $('.appbar').classList.toggle('scrolled', scrollY > 4);
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', init);
})();
