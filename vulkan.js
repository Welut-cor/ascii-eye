// Этап 3 - «вулкан». Вид сбоку, внутри жерла: огонёк вылетел из щели над лавой и поднимается к кратеру.
// Правило одно: горячий воздух несёт огонёк вверх, в холодном он падает. Из лавы бьют струи жара; перед струёй на лаве
// вздувается пузырь. Лава поднимается и забирает огонёк. Под уступом жар растекается и уходит вверх из-под его конца.
// Грузит и ведёт этап igra.js; управление (только влево и вправо), подписи и звук - его же.
// Файл из двух частей: правила (чистый расчёт, без страницы - его проверяет _igra/proverka/vulkan_raschet.mjs) и картинка
// (шейдер вырос из макета _igra/vulkan/maket.js). Мир: x - поперёк жерла (0 - ось), y - вверх. Единица - высота экрана ПК / 1.15.
import { stela } from './kamen.js';
import { PLAMYA } from './iskra.js';
import { sloi } from './igra.js';
import { sklonVulkana } from './veter.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const sst = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const h1 = (x) => { const s = Math.sin(x * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------
//  ПРАВИЛА
// ---------------------------------------------------------------------
export const SH = 0.40, R_OG = 0.022, VYBROS = 2.4;
// Трасса. ust - уступы [x конца, y верха, толщина у стены (знак - с какой стены растёт), толщина на конце];
// chek - уступы-отметки (с них начинать заново); gor - горло [где сужается, где снова широко, полуширина];
// fin - лава дошла сюда: тишина и извержение; krat - край кратера
export const TR = {
  ust: [
    [-0.22, 0.24, -0.070, 0.026],      // 0: у щели - начало
    [0.08, 0.56, 0.085, 0.030],        // 1: первая полка - отметка
    [-0.06, 1.30, -0.095, 0.030],
    [0.04, 1.95, 0.090, 0.030],
    [-0.14, 2.60, -0.080, 0.028],
    [0.12, 3.20, 0.085, 0.030],        // 5: отметка
    [0.02, 3.90, -0.100, 0.032],
    [-0.04, 4.50, 0.095, 0.030],
    [-0.10, 5.15, -0.085, 0.028],
    [0.14, 5.80, 0.080, 0.030],        // 9: отметка перед горлом
    [0.08, 7.90, 0.055, 0.026],        // 10: отметка в горле
  ],
  chek: [0, 1, 5, 9, 10],
  gor: [6.3, 9.6, 0.24],
  fin: 9.9, krat: 12.9,
  hod: { x: -1.68, vremya: 2.85, lava: -0.34 },
  polka: { x: 1.07, y: 0.08, konec: 1.52 }, // плоская площадка на правой кромке (y от края кратера)
};
export const storona = (u) => (u[2] < 0 ? -1 : 1);
// толщина уступа на расстоянии l от его конца (к стене)
export const tolsh = (u, l) => lerp(u[3], Math.abs(u[2]), Math.pow(clamp(l / 0.30, 0, 1), 0.8));
// полуширина жерла на высоте y и кромка стены (s = -1 левая, 1 правая) - те же формулы, что в шейдере, без мелкой неровности
export const shir = (y) => { const k = sst(TR.krat - 0.45, TR.krat + 0.05, y); return lerp(SH, TR.gor[2], sst(TR.gor[0], TR.gor[0] + 0.7, y) * (1 - sst(TR.gor[1] - 0.7, TR.gor[1], y))) + 0.35 * k * k; };
export const stena = (y, s) => shir(y) + 0.026 * Math.sin(y * 4.3 + s * 1.3) + 0.018 * Math.sin(y * 9.7 + 2.0 + s * 2.1) + 0.008 * Math.sin(y * 23.0 + s * 4.0);
// докуда бьёт струя в точке x: до своей высоты или до низа уступа над ней [верх, уступ или -1]
export const verhStrui = (x, lava, N) => {
  let top = lava + N.vkVys, ust = -1;
  TR.ust.forEach((u, i) => { const l = (x - u[0]) * storona(u); if (l <= 0.012) return; const nz = u[1] - tolsh(u, l); if (nz > lava + 0.03 && nz < top) { top = nz; ust = i; } });
  return [top, ust];
};
// лава в этом месте закрыта тонущим уступом - новому пузырю негде вздуться (уже бьющая струя доживает своё)
export const zakryto = (x, lava) => TR.ust.some((u) => { const l = (x - u[0]) * storona(u); return l > -0.03 && u[1] - tolsh(u, Math.max(l, 0)) < lava + 0.04 && u[1] > lava - 0.03; });
// сила струи по времени её жизни: пузырь (0) -> удар -> бьёт (1) -> гаснет
export const silaT = (j, N) => { const a = j.t - N.vkPuzyr; return a < 0 ? 0 : a < 0.15 ? a / 0.15 : a < N.vkStruya ? 1 : Math.max(0, 1 - (a - N.vkStruya) / 0.5); };
// сила струи j в точке: поперёк - горб, у верха свободной струи тяга сходит на нет (огонёк там зависает)
export const silaV = (D, j, x, y, N, k) => {
  const h = y - D.lava; if (h < -0.01 || y > j.top) return 0;
  const w = 0.046 + 0.05 * Math.max(h, 0), dx = (x - j.x) / w; if (Math.abs(dx) >= 1) return 0;
  return k * Math.min(1, (1 - dx * dx) * 1.7) * (j.ust >= 0 ? 1 : clamp((j.top - y) / (0.25 * N.vkVys), 0, 1));
};
// струйка из-под конца уступа: где и докуда
export const vtor = (j, lava) => { const u = TR.ust[j.ust], sd = storona(u); return { x: u[0] - sd * 0.045, y0: u[1] - u[3] - 0.06, y1: Math.min(u[1] + 0.50, lava + 1.05) }; };
// купол большого пузыря перед извержением
export const kupol = (D, x) => (D.puz ? D.puz.r * 0.8 * D.puz.nad * Math.sqrt(Math.max(0, 1 - (x / D.puz.r) ** 2)) : 0);

const KAMEN = { x: -0.505, xPort: -0.375, y: TR.ust[0][1], w: 0.104, h: 0.156 };   // в щели, у выхода на уступ; на телефоне - у самой стены
// начало с отметки chek: огонёк стоит на её уступе, лава - ниже
export function nachaloV(chek, N) {
  const i = TR.chek[chek], u = TR.ust[i], sd = storona(u);
  return {
    T: 0, chek, faza: chek ? 'podem' : 'ucheba', lava: chek ? u[1] - 0.60 : 0, zhdet: chek ? 1.2 : 0, korka: 0, puz: null, fin: null, izv: null, gT: 0,
    o: { x: u[0] + sd * 0.09, y: u[1] + R_OG, vx: 0, vy: 0, na: i, sbit: 0, zhar: 0, zhiv: true, korka: false },
    str: [], kam: [], sled: chek ? 0.1 : 1.6, sledK: 1.5, px: u[0] - sd * 0.15, n: 0, id: 0, r: rnd(31 + chek * 17), sob: [],
  };
}
const novayaStruya = (D, N) => {
  const r = D.r, o = D.o;
  let x = D.px;
  if (D.faza === 'ucheba') x = [-0.07, 0.20][D.n % 2];
  else if (D.n > 0) {
    const w = shir(D.lava + 0.2) - 0.075;
    for (let k = 0; k < 8; k++) {
      // новая струя недалеко от прежней; если огонёк далеко - чаще в его сторону
      let d = (0.12 + 0.20 * r()) * (r() < (Math.abs(o.x - D.px) > 0.22 ? ((o.x > D.px) ? 0.25 : 0.75) : 0.5) ? -1 : 1);
      if (Math.abs(D.px + d) > w) d = -d;
      x = clamp(D.px + d, -w, w);
      // после струи под уступом следующая бьёт на открытом месте: иначе тому, кто уже над уступом, не на чем лететь
      if (!zakryto(x, D.lava) && !(D.podUst && k < 6 && verhStrui(x, D.lava, N)[1] >= 0)) break;
    }
  }
  D.px = x; D.n++; D.podUst = verhStrui(x, D.lava, N)[1] >= 0;
  D.str.push({ x, t: 0, top: D.lava, ust: -1, id: D.id++ });
  D.sob.push(['puzyr', x, D.lava]);
};

// Боковой проход из пещеры. В конце оказываемся ровно на первой отметке.
// При гибели возврат сразу на полку, без повторного пробега.
function voiti(D) {
  D.faza = 'hod'; D.lava = TR.hod.lava; D.o.x = TR.hod.x; D.o.na = -1;
  shagHoda(D);   // уже первый кадр лежит на оси выхода из щели
}
function shagHoda(D) {
  const o = D.o, h = TR.hod, t = D.T;
  const x1 = TR.ust[0][0] - 0.09, brake = 0.8;
  const v = (x1 - h.x) / (h.vremya - brake / 2);
  const q = clamp((h.vremya - t) / brake, 0, 1);
  o.vx = v * q;
  o.x = x1 - v * (Math.max(0, h.vremya - t - brake) + brake * q * q / 2);
  o.y = TR.ust[0][1] + R_OG + 0.009 * q * Math.abs(Math.sin(t * 15));
  D.lava = lerp(h.lava, 0, sst(0.82, h.vremya, t));
  if (t >= h.vremya) {
    D.faza = 'ucheba'; D.T = 0; o.na = 0;
    D.sob.push(['vyhod']);
  }
}

// После среза жерла тяга исчезает. Ветер сносит искру вправо.
// Дуга и точка касания вычисляются по времени, без накопления ошибки на редких кадрах.
const VYLET = 2.1, GRAV = 2.95;
const H_POLKI = TR.polka.y + R_OG;
const POLET = (VYLET + Math.sqrt(VYLET * VYLET - 2 * GRAV * H_POLKI)) / GRAV;
const PAUZA = 2.6, SKOLZHENIE = .32;
const OSTANOVKA = TR.polka.x * (1 + SKOLZHENIE / (2 * POLET));
function izverzhenie(D, dt) {
  const z = D.izv, o = D.o;
  z.T += dt;
  z.front = Math.min(z.front + 3.4 * dt, TR.krat + 2.4);
  const a = z.T - z.doKromki;
  if (a < 0) {
    o.x = z.x0 * (1 - sst(0, z.doKromki, z.T));
    o.y = TR.krat + VYBROS * a; o.vx = 0; o.vy = VYBROS; o.zhar = 1;
    return;
  }
  const vx = TR.polka.x / POLET;
  if (a < POLET) {
    o.x = vx * a; o.vx = vx;
    o.y = TR.krat + VYLET * a - 0.5 * GRAV * a * a;
    o.vy = VYLET - GRAV * a;
    o.zhar = 1 - 0.58 * sst(0, POLET, a);
    return;
  }
  if (z.posadka == null) D.sob.push(['posadka', TR.polka.x, TR.krat + TR.polka.y]);
  z.posadka = a - POLET;
  const q = clamp(1 - z.posadka / SKOLZHENIE, 0, 1);
  o.x = TR.polka.x + vx * SKOLZHENIE * .5 * (1 - q * q);
  o.y = TR.krat + H_POLKI; o.vx = vx * q; o.vy = 0; o.zhar = 0.42 * q;
  if (z.posadka > PAUZA) D.faza = 'konec';
}

// Шаг правил. vvod: -1 влево, 1 вправо, 0 - ничего. События шага - в D.sob: [имя, x, y]
export function shagV(D, dt, vvod, N, bessmert) {
  const o = D.o;
  D.T += dt; D.sob.length = 0;
  if (D.faza === 'hod') { shagHoda(D); return; }
  if (D.faza === 'gibel') D.gT += dt;
  // --- лава, отметки, фазы
  const sl = TR.chek[D.chek + 1];
  if (o.zhiv && sl != null && o.y > TR.ust[sl][1] + 0.03 && D.faza !== 'gibel') { D.chek++; D.sob.push(['chek', o.x, o.y]); }
  if (D.faza === 'ucheba' && D.chek >= 1) { D.faza = 'podem'; D.zhdet = 0.6; D.sob.push(['lava']); }
  else if (D.faza === 'podem') {
    if (D.zhdet > 0) D.zhdet -= dt; else D.lava += lerp(N.vkLava, N.vkLavaGorlo, sst(TR.gor[0] - 0.5, TR.gor[0] + 0.5, D.lava)) * dt;
    if (D.lava >= TR.fin) {
      D.lava = TR.fin; D.faza = 'tishina'; D.fin = { T: 0, gul: false };
      D.str = D.str.filter((j) => j.t >= N.vkPuzyr); for (const j of D.str) j.t = Math.max(j.t, N.vkPuzyr + N.vkStruya - 0.8);
      D.sob.push(['tishina']);
    }
  } else if (D.faza === 'tishina') {
    const f = D.fin; f.T += dt;
    D.korka = clamp((f.T - 0.3) / 1.1, 0, 1);
    if (f.T > 4.4) { const k = clamp((f.T - 4.4) / 2.4, 0, 1); D.puz = { x: 0, r: lerp(0.08, 0.37, Math.pow(k, 0.7)), nad: lerp(0.35, 0.95, k) }; if (!f.gul) { f.gul = true; D.sob.push(['gul']); } }
    if (f.T > 6.8) { D.faza = 'izv'; D.izv = { T: 0, front: D.lava, x0: o.x, doKromki: (TR.krat - o.y) / VYBROS }; D.puz = null; D.korka = 0; o.na = -1; o.korka = false; D.sob.push(['izv', o.x, o.y]); }
  }
  if (D.faza === 'izv' || D.faza === 'konec') {
    izverzhenie(D, dt);
    return;
  }
  // --- струи: рождаются пузырём, бьют, гаснут
  const ritm = D.faza === 'ucheba' ? 2.3 : N.vkRitm;
  if ((D.faza === 'ucheba' || D.faza === 'podem') && (D.sled -= dt) <= 0) { D.sled = ritm; novayaStruya(D, N); }
  for (const j of D.str) {
    const bylo = j.t < N.vkPuzyr; j.t += dt;
    [j.top, j.ust] = verhStrui(j.x, D.lava, N);
    if (bylo && j.t >= N.vkPuzyr) { D.sob.push(['struya', j.x, D.lava]); if (o.zhiv && Math.abs(o.x - j.x) < 0.08 && o.y - D.lava < 0.14) o.vy = Math.max(o.vy, 0.45); }
  }
  D.str = D.str.filter((j) => j.t < N.vkPuzyr + N.vkStruya + 0.5);
  // --- камни в горле: сперва сыплется крошка, потом камень. Сбивает вниз, а не убивает
  if (D.faza === 'podem' && D.lava > TR.gor[0] + 0.2 && D.lava < TR.gor[1] - 0.9 && (D.sledK -= dt) <= 0) {
    D.sledK = N.vkKamen * (0.8 + 0.4 * D.r());
    const w = shir(D.lava + 0.9) - 0.08, x = clamp(o.x + (D.r() - 0.5) * 0.14, -w, w);
    D.kam.push({ x, t: 0, y: null, id: D.id++ }); D.sob.push(['kamen', x, D.lava + 1]);
  }
  for (const k of D.kam) {
    k.t += dt; if (k.t < N.vkKamPred) continue;
    if (k.y == null) k.y = D.lava + 1.15;
    k.y -= N.vkKamSkor * dt;
    if (o.zhiv && o.sbit <= 0 && Math.hypot(k.x - o.x, k.y - o.y) < 0.045 + R_OG) { o.sbit = 0.45; o.vy = -0.85; o.vx += (o.x >= k.x ? 1 : -1) * 0.25; o.na = -1; D.sob.push(['sbit', o.x, o.y]); }
    if (TR.ust.some((u) => { const l = (k.x - u[0]) * storona(u); return l > 0 && k.y < u[1] + 0.03 && k.y > u[1] - tolsh(u, l); })) { k.net = true; D.sob.push(['kroshka', k.x, k.y]); }
    else if (k.y < D.lava) { k.net = true; D.sob.push(['vsplesk', k.x, D.lava]); }
  }
  D.kam = D.kam.filter((k) => !k.net);
  if (!o.zhiv) return;
  // --- огонёк: что его несёт
  let s = 0, tx = o.x, potok = 0;
  for (const j of D.str) {
    const k = silaT(j, N); if (k <= 0) continue;
    const a = silaV(D, j, o.x, o.y, N, k);
    if (a > s) { s = a; tx = j.x; }
    if (j.ust < 0) continue;
    const u = TR.ust[j.ust], sd = storona(u), l = (o.x - u[0]) * sd, lj = (j.x - u[0]) * sd;
    // под уступом жар растекается к его концу
    if (l > -0.03 && l < lj + 0.09) { const nz = u[1] - tolsh(u, Math.max(l, 0)); if (o.y < nz + 0.01 && o.y > nz - 0.14) { potok = -sd * k; s = Math.max(s, 0.55 * k); } }
    // и из-под конца уходит вверх струйкой
    const q = vtor(j, D.lava), hh = o.y - q.y0;
    if (hh > 0 && o.y < q.y1) { const w = 0.042 + 0.03 * hh, dx = (o.x - q.x) / w; if (Math.abs(dx) < 1) { const a2 = 0.85 * k * Math.min(1, (1 - dx * dx) * 1.7) * clamp((q.y1 - o.y) / 0.18, 0, 1); if (a2 > s) { s = a2; tx = q.x; } } }
  }
  if (o.sbit > 0) { o.sbit -= dt; s = 0; }
  o.zhar += (s - o.zhar) * (1 - Math.exp(-dt * 8));
  // --- по горизонтали: разгон с инерцией, струя чуть затягивает к своей оси
  const upr = o.sbit > 0 ? 0 : vvod;
  if (upr) o.vx += upr * N.vkUskor * dt * (o.vx * upr < 0 ? 1.8 : 1); else o.vx *= Math.exp(-dt / 0.20);
  if (s > 0.2 && !potok) o.vx += (tx - o.x) * 5 * s * dt;
  if (potok) o.vx += (potok * 0.42 - o.vx) * (1 - Math.exp(-dt * 6));
  o.vx = clamp(o.vx, -N.vkBok, N.vkBok);
  // --- по вертикали
  if (o.na >= 0) {
    const u = TR.ust[o.na], l = (o.x - u[0]) * storona(u);
    if (s > 0.5 || l < -0.012) o.na = -1; else { o.vy = 0; o.y = u[1] + R_OG; }
  }
  if (o.na < 0) o.vy += (lerp(-N.vkPad, N.vkPod, s) - o.vy) * (1 - Math.exp(-dt / 0.20));
  o.x += o.vx * dt; if (o.na < 0) o.y += o.vy * dt;
  // --- уступы: сверху можно сесть, снизу - потолок, с конца - стенка
  let potolok = false;
  if (o.na < 0) for (let i = 0; i < TR.ust.length; i++) {
    const u = TR.ust[i]; if (Math.abs(u[1] - o.y) > 0.3) continue;
    const sd = storona(u), l = (o.x - u[0]) * sd; if (l <= -R_OG) continue;
    const top = u[1], bot = top - tolsh(u, Math.max(l, 0)), dUp = top + R_OG - o.y, dDn = o.y + R_OG - bot, dSd = l + R_OG;
    if (dUp <= 0 || dDn <= 0) continue;
    if (dUp < dDn && dUp <= dSd + 0.004 && o.vy <= 0.05) { o.y = top + R_OG; o.vy = 0; o.na = i; }
    else if (dDn <= dSd) { o.y = bot - R_OG; o.vy = Math.min(o.vy, 0); potolok = true; }
    else { o.x = u[0] - sd * R_OG; o.vx = 0; }
  }
  // держит клавишу и висит под полкой: жар вынес бы его сам
  const up = o.upor || 0; o.upor = potolok && upr ? up + dt : Math.max(0, up - 2 * dt);
  if (up < 0.35 && o.upor >= 0.35) D.sob.push(['upor', o.x, o.y]);
  // --- стены
  const w = stena(o.y, o.x < 0 ? -1 : 1) - R_OG - 0.02;
  if (Math.abs(o.x) > w) { o.x = Math.sign(o.x) * w; o.vx = 0; }
  // --- лава: забирает огонёк («огонь пропадает в огне»); застывшая корка перед извержением держит
  const pov = D.lava + kupol(D, o.x);
  o.korka = false;
  if (o.y - R_OG * 0.6 < pov) {
    if (D.faza === 'tishina' && D.korka >= 0.5) { o.y = pov + R_OG * 0.6; o.vy = 0; o.korka = true; }
    else if (bessmert) { o.y = pov + R_OG; o.vy = 0.5; }
    else { o.zhiv = false; D.faza = 'gibel'; D.gT = 0; D.sob.push(['gibel', o.x, D.lava]); }
  }
}

// ---------------------------------------------------------------------
//  КАРТИНКА
// ---------------------------------------------------------------------
const FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uA, uB;     // холсты: A - форма, яркость краски, накал; B - оттенок, свечение, мягкость
uniform vec2 uCell, uGrid;
uniform float uK, uTime;
uniform float uLava;          // уровень лавы
uniform float uVid;           // проявление картинки 0..1
uniform float uKorka;         // лава застыла коркой 0..1
uniform vec2 uSdvT;           // сдвиг камеры в точках: зерно едет вместе с камнем
uniform vec4 uV;              // левый и нижний край кадра, фаза входа, пол прохода
uniform vec2 uPolka;          // высота и конец площадки на вершине
${PLAMYA}
uniform vec4 uOg;             // огонёк: x, y, сила света, радиус
uniform vec4 uGor;            // горло: где сужается, где снова широко, полуширина; w - край кратера
uniform vec4 uUst[6];         // уступы: x конца, y верха, толщина у стены (знак - с какой стены), толщина на конце
uniform vec4 uUstG[6];        // что греет уступ снизу: x струи, сила
uniform int uNU;
uniform vec4 uStr[6];         // струи жара: x, сила, y начала, y конца
uniform vec4 uStrB[6];        // полуширина у начала, расширение на единицу высоты, 1 - гаснет к концу, 1 - бьёт из лавы
uniform int uNS;
uniform vec4 uPuz[2];         // пузыри на лаве: x, радиус, надутость
uniform vec2 uKr;             // бледный свет кратера: с какой высоты виден, где в полную силу
uniform vec2 uIzv;            // извержение: докуда поднялся столб огня, сила
layout(location = 0) out uvec4 oP;
const float SH = 0.40;        // полуширина жерла
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
// плиты: x - до трещины, y - своя яркость плиты
vec2 plity(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)), o = vec2(hash12(i + g + 1.7), hash12(i + g + 9.2));
    float d = length(g + o - f);
    if (d < d1){ d2 = d1; d1 = d; id = hash12(i + g + 4.4); } else if (d < d2) d2 = d;
  }
  return vec2(d2 - d1, id);
}
// полуширина жерла: горло уже, у кратера расходится (та же формула - shir() в JS)
float shir(float y){
  float g = smoothstep(uGor.x, uGor.x + 0.7, y) * (1.0 - smoothstep(uGor.y - 0.7, uGor.y, y));
  float k = smoothstep(uGor.w - 0.45, uGor.w + 0.05, y);
  return mix(SH, uGor.z, g) + 0.35 * k * k;
}
// кромка стены жерла на высоте y: плавные изгибы и ступени каменных столбов
float kromka(float y, float s){
  return shir(y) + 0.026 * sin(y * 4.3 + s * 1.3) + 0.018 * sin(y * 9.7 + 2.0 + s * 2.1) + 0.008 * sin(y * 23.0 + s * 4.0)
    + 0.026 * (hash11(floor(y * 9.0 + s * 3.3) + 40.0 + s * 17.0) - 0.5) + 0.020 * (vn2(vec2(y * 7.0, s * 3.0 + 5.0)) - 0.5);
}
// уступ: < 0 - внутри камня; nz и vr - его низ и верх на этой вертикали; l - расстояние от конца к стене
float ustup(vec2 p, vec4 u, out float nz, out float vr, out float l){
  float sd = u.z < 0.0 ? -1.0 : 1.0, ts = abs(u.z);
  l = (p.x - u.x) * sd;
  float k = clamp(l / 0.30, 0.0, 1.0);
  float tol = mix(u.w, ts, pow(k, 0.8)) + 0.012 * (vn2(vec2(p.x * 21.0 + 5.0, u.y * 7.0)) - 0.5);
  float sm = smoothstep(-0.004, 0.030, l);
  vr = u.y + 0.010 * (vn2(vec2(p.x * 17.0, u.y * 3.0 + 1.0)) - 0.5) - 0.5 * u.w * (1.0 - sm);
  nz = vr - tol * sm;
  return max(p.y - vr, nz - p.y);
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy);
  float sT = 0.0, wT = 0.0, sG = 0.0, sH = 0.0, sC = 0.0, nC = 0.0;
  int m = 0;
  float aa = uCell.x / uK * 0.5;
  float zhiv = 1.0 - 0.80 * uKorka;                    // под коркой лава почти не светит
  for (int k = 0; k < 8; k++){
    int cx = k & 1, ry = k >> 1;
    vec2 off = vec2(float(cx) * 0.5 - 0.25, 0.5 - (float(ry) + 0.5) / 4.0);
    vec2 p = (cell + 0.5 + off) * uCell / uK + uV.xy;
    vec2 dot_ = vec2(cell.x * 2.0 + float(cx), (uGrid.y - 1.0 - cell.y) * 4.0 + float(ry));
    vec2 uv = (dot_ + 0.5) / (uGrid * vec2(2.0, 4.0));
    vec3 A = texture(uA, uv).rgb, B = texture(uB, uv).rgb;
    vec2 zr_ = vec2(dot_.x + uSdvT.x, dot_.y - uSdvT.y);
    float hs = hash12(zr_);
    float lum = 0.0, cv = 0.0, tint = 0.85, heat = 0.0, glow = 0.0;
    float s = p.x < 0.0 ? -1.0 : 1.0;
    float ds = abs(p.x) - kromka(p.y, s);             // < 0 - в жерле
    float h = p.y - uLava;                             // высота над лавой
    float svI = uIzv.y * smoothstep(uIzv.x + 0.5, uIzv.x - 0.2, p.y);      // свет столба извержения
    float svL = max(exp(-max(h, 0.0) / 0.50) * zhiv, svI);                 // свет лавы снизу
    float dO = length(p - uOg.xy) / uOg.w;
    float svO = uOg.z / (1.0 + 5.0 * dO * dO) * smoothstep(2.4, 0.6, dO);
    float kr = smoothstep(uKr.x, uKr.y, p.y);          // бледный свет кратера сверху
    // --- уступы: камень, тень над ним (свет идёт снизу), жар под ним
    float du = 1.0, uNiz = 0.0, uVerh = 0.0, uGr = 0.0, ten = 0.0, klub = 0.0;
    for (int i = 0; i < 6; i++){
      if (i >= uNU) break;
      float nz, vr, l;
      float d = ustup(p, uUst[i], nz, vr, l);
      float sd = uUst[i].z < 0.0 ? -1.0 : 1.0;
      float g = uUstG[i].y * exp(-pow((p.x - uUstG[i].x) / 0.11, 2.0));
      if (d < du){ du = d; uNiz = nz; uVerh = vr; uGr = g; }
      if (l > 0.0 && p.y > vr) ten = max(ten, exp(-(p.y - vr) / 0.24) * smoothstep(0.0, 0.05, l));
      if (uUstG[i].y > 0.0 && l > 0.0 && p.y < nz){
        float ls = (uUstG[i].x - uUst[i].x) * sd;     // где струя упирается в уступ
        klub = max(klub, uUstG[i].y * exp(-(nz - p.y) / 0.034) * smoothstep(ls + 0.13, ls + 0.03, l));
      }
    }
    float svS = svL * (1.0 - 0.80 * ten);              // свет лавы с учётом тени уступов
    // --- поверхность лавы: рябь, всплески у струй
    float pov = (0.005 * sin(p.x * 29.0 + uTime * 1.3) + 0.004 * sin(p.x * 61.0 - uTime)) * zhiv;
    float podS = 0.0;                                  // под струёй лава ярче
    for (int i = 0; i < 6; i++){
      if (i >= uNS) break;
      if (uStrB[i].w < 0.5) continue;
      float e = exp(-pow((p.x - uStr[i].x) / 0.040, 2.0)) * uStr[i].y;
      pov += 0.014 * e; podS = max(podS, exp(-pow((p.x - uStr[i].x) / 0.075, 2.0)) * uStr[i].y);
    }
    float uPz = 0.0;                                   // рядом пузырь: марево и искры расступаются
    for (int i = 0; i < 2; i++){
      if (uPuz[i].y <= 0.0) continue;
      podS = max(podS, 0.8 * exp(-pow((p.x - uPuz[i].x) / (uPuz[i].y * 1.3), 2.0)));
      uPz = max(uPz, exp(-pow((p.x - uPuz[i].x) / (uPuz[i].y * 1.6), 2.0)));
    }
    // --- небо над кратером и края жерла
    float verh = uGor.w + 0.07 - 0.40 * max(0.0, abs(p.x) - SH - 0.38) + 0.03 * (vn2(vec2(p.x * 9.0, 4.0)) - 0.5);
    if (p.x > 0.0) {
      // На площадке высота совпадает с опорой в расчёте полёта.
      float sklon = max(0.0, p.x - uPolka.y);
      float kraj = smoothstep(0.74, 0.94, p.x) * (1.0 - smoothstep(0.0, 0.13, sklon));
      float skala = uGor.w + uPolka.x - 0.48 * sklon - 0.065 * floor(sklon * 4.0)
                    + 0.055 * (vn2(vec2(p.x * 17.0, 2.0)) - 0.5);
      verh = mix(skala, uGor.w + uPolka.x, kraj);
    }
    float dal = uGor.w - 0.06 + 0.05 * (vn2(vec2(p.x * 7.0, 1.0)) - 0.5);     // дальний край кратера
    bool nebo = ds >= 0.0 ? p.y > verh : p.y > dal;
    bool vozduh = false;
    // За щелью коридор в левой стене выходит прямо на первую полку.
    float pol = uV.w;
    float potolok = pol + 0.24 + 0.19 * smoothstep(-1.35, -0.32, p.x);
    if (p.x < 0.0 && ds >= 0.0 && p.y >= pol && p.y < pol + 0.6) {
      float igly = abs(2.0 * fract(p.x * 7.0 + 0.27 * sin(p.x * 16.0)) - 1.0);
      potolok += 0.15 * (vn2(vec2(p.x * 7.0, 0.8)) - 0.5)
                 - 0.16 * igly * igly * vn2(vec2(p.x * 12.0, 6.0))
                 + 0.032 * (vn2(vec2(p.x * 51.0, 0.2)) - 0.5);
      potolok = max(pol + 0.137, potolok);
    }
    bool hod = p.x < 0.0 && ds >= 0.0 && p.y >= pol && p.y < potolok;
    if (hod){
      vozduh = true;
      float kraj = min(p.y - pol, potolok - p.y);
      float svet = exp(-ds * 2.9) * (0.86 + 0.14 * sin(uTime * 4.5));
      float rel = vn2(p * vec2(24.0, 6.0)) * (0.45 + 0.55 * vn2(p * 48.0));
      float gr = vn2(vec2(p.x * 16.0 + 0.5 * p.y, 0.3));
      rel *= 0.3 + 0.85 * gr;
      rel += 0.28 * exp(-abs(p.y - pol - 0.15 * gr) * 55.0);
      float b = exp(-kraj * 24.0);
      lum = 0.035 + (0.10 + 0.48 * svet + 0.44 * svO) * rel + 0.25 * b;
      cv = 0.09 + 0.32 * svet + 0.17 * b + 0.46 * svO;
      heat = 0.15 + 0.70 * svet; tint = 0.95;
      if (kraj < aa * 2.8) { lum = 0.68 + 0.32 * gr; cv = 0.28 + 0.55 * svet + 0.37 * svO; }
      glow = 0.16 * svet * b;
    } else if (ds < 0.0 && h < pov){
      // --- лава: сверху горит вся, глубже - тёмные плиты корки и раскалённые трещины
      float glb = pov - h;
      vec2 pc = plity(vec2(p.x * 10.0 + 0.5 * vn2(vec2(glb * 9.0, 2.0)), glb * 23.0 + 2.0));
      float tr = smoothstep(0.15, 0.03, pc.x) * (1.0 - 0.70 * uKorka);
      float gor = exp(-glb / 0.026) * (1.0 - uKorka);
      float v = max(max(tr, gor), podS * exp(-glb / 0.10));
      lum = mix(0.16 + 0.24 * pc.y, 1.0, v); cv = mix(0.26 + 0.20 * pc.y, 1.0, v); heat = mix(0.22, 1.0, v); tint = 1.0;
      glow = (0.10 + 0.50 * gor + 0.16 * tr) * zhiv + 0.20 * podS * exp(-glb / 0.10);
      if (uKorka > 0.0 && glb < aa * 2.0){ lum = max(lum, 0.80 * uKorka); cv = mix(cv, 0.24, uKorka); heat *= 1.0 - uKorka; }   // кромка корки
    } else if (nebo){
      // За кромкой несколько гряд разной яркости. Небо остаётся тёмным.
      if (p.x > 0.62) {
        float b = smoothstep(0.62, 1.45, p.x);
        float y = p.y - uGor.w;
        float g1 = 0.15 + 0.16 * sin(3.9 * p.x) + 0.11 * vn2(vec2(12.0 * p.x, 3.0)) + 0.032 * vn2(vec2(56.0 * p.x, 1.0));
        float g2 = 0.03 + 0.14 * sin(6.6 * p.x) + 0.08 * vn2(vec2(p.x * 20.0, 0.0));
        float d = y - (y < g2 ? g2 : g1);
        float tum = exp(-abs(y - 0.17) * 5.0);
        lum = b * (d < 0.0 ? 0.065 + 0.15 * exp(9.0 * d) : 0.055 + 0.075 * tum);
        cv = b * (y < g2 ? 0.19 : 0.13); tint = 0.78;
        if (d < 0.0 && d > -aa * 2.3) { lum = b * 0.65; cv = y < g2 ? 0.28 : 0.21; }
      }
      if (uIzv.y > 0.0 && p.y < uIzv.x){
        // фонтан над кратером
        float hk = max(p.y - uGor.w, 0.0);
        float u = p.x / ((SH + 0.30) * exp(-hk / 1.4));
        if (abs(u) < 1.0){
          float pol = smoothstep(0.25, 0.75, vn2(vec2(p.x * 40.0, p.y * 3.0 - uTime * 6.0)));
          float v = uIzv.y * (1.0 - u * u) * (0.20 + 0.80 * pol) * exp(-hk / 0.9) * smoothstep(0.0, 0.25, uIzv.x - p.y);
          // Ослабляем фон за огоньком, чтобы он читался и на мелкой сетке.
          v *= smoothstep(0.55, 1.4, dO);
          if (v > 0.04){ lum = v; cv = 0.30 + 0.70 * v; heat = 0.5 + 0.5 * v; tint = 1.0; glow = 0.30 * v; }
        }
      }
    } else if (ds >= 0.0){
      // --- порода в разрезе: столбы у жерла, вглубь уходит в темноту; по ней идут жилы лавы
      float bl = exp(-ds / 0.17);
      vec2 pl = plity(vec2(p.x * 24.0 + 1.5 * vn2(vec2(p.y * 2.0, 3.0)), p.y * 6.5));
      float zr = 0.6 * vn2(p * 26.0) + 0.4 * vn2(p * 60.0 + 7.0);
      float sv = svS * bl + svO;
      float sl = vn2(vec2(p.x * 1.2 + 4.0, (p.y + 0.25 * abs(p.x)) * 10.0));      // пласты: от жерла уходят вниз
      lum = 0.028 + (0.06 + 0.15 * pl.y + 0.09 * zr) * (0.22 + 0.95 * bl) * (0.45 + 1.1 * sl) + (0.30 * svS * bl + 0.45 * svO) * (0.4 + 0.6 * zr);
      cv = 0.05 + 0.10 * bl * (0.4 + pl.y) + 0.30 * svS * bl + 0.40 * svO; heat = 0.5 * smoothstep(0.25, 0.9, sv);
      if (pl.x < 0.07) lum *= 0.2;
      if (ds > 0.03){
        vec2 wq = p + 0.10 * vec2(vn2(p * 3.1 + 2.0), vn2(p * 3.1 + 8.0));        // изгиб: трещины не прямые
        vec2 pz = plity(vec2(wq.x * 3.0, wq.y * 2.1) + 11.0);
        float zv = smoothstep(0.050, 0.010, pz.x) * smoothstep(0.30, 0.58, vn2(vec2(abs(p.x), p.y) * 1.5 + 9.0)) * smoothstep(0.03, 0.07, ds) * max(0.15 + 0.85 * exp(-max(h, 0.0) / 0.5) * zhiv, svI);
        if (zv > 0.02){ lum = max(lum, 0.62 * zv); cv = max(cv, 0.60 * zv); heat = max(heat, 0.85 * smoothstep(0.0, 0.5, zv)); glow = max(glow, 0.16 * zv); tint = 1.0; }
      }
      if (ds < aa * 2.0 || p.y > verh - aa * 3.0){ lum = 0.92; cv = 0.28 + 0.46 * svS + 0.40 * svO + 0.25 * kr; tint = mix(0.85, 0.10, kr * (1.0 - svI)); heat = 0.65 * svS; }   // ребро стены и край кратера
      if (p.x > 0.74 && p.y > uGor.w - 0.6) {
        float ot = verh - p.y;
        float sk = exp(-ot * 6.0) * (0.60 + 0.4 * pl.y);
        lum = max(lum, 0.48 * sk * zr + 0.16 * sk);
        cv = max(cv, 0.36 * sk + 0.20 * svO);
        if (ot < aa * 2.7) { lum = 1.0; cv = 0.58 + 0.41 * svO; tint = 0.46; heat = 0.35; }
      }
      if (h < 0.0) { lum *= 0.75 + 0.25 * bl; }
    } else if (du < 0.0){
      // --- уступ: сверху тёмный, снизу раскалён тем, что под ним
      float nz = p.y - uNiz, vr = uVerh - p.y;
      vec2 pl = plity(vec2(p.x * 21.0, p.y * 17.0 + 3.0));
      float zr = vn2(p * 30.0 + 2.0);
      float nag = exp(-nz / 0.024);
      lum = 0.24 + 0.24 * pl.y + 0.12 * zr + nag * (0.30 * svS + 0.65 * uGr) + 0.35 * svO * (0.4 + 0.6 * zr);
      cv = 0.20 + 0.10 * pl.y + 0.10 * svS + 0.12 * kr + nag * (0.28 * svS + 0.55 * uGr) + 0.35 * svO; heat = nag * (0.35 * svS + 0.95 * uGr);
      if (pl.x < 0.07) lum *= 0.25;
      if (du > -aa * 2.0){
        bool niz = nz < vr;
        lum = 0.94;
        cv = niz ? 0.24 + 0.45 * svS + 0.55 * uGr : 0.37 + 0.12 * svS + 0.35 * svO + 0.26 * kr;
        heat = niz ? 0.50 * svS + uGr : 0.0; tint = niz ? 0.9 : mix(0.58, 0.12, kr); glow = niz ? 0.25 * uGr : 0.0;
      }
    } else {
      // --- воздух жерла: дальняя стена еле видна, перед ней струи жара, пузырь, клубы под уступами
      vozduh = true;
      vec2 pl = plity(vec2(p.x * 13.0 + 0.7 * vn2(vec2(p.y * 1.5, 1.0)), p.y * 3.4));
      float zr = vn2(p * 30.0);
      lum = (0.035 + 0.16 * pl.y * (0.5 + 0.5 * zr)) * (0.12 + 1.5 * svS * svS) + 0.10 * svO * (0.5 + 0.5 * zr);
      if (pl.x < 0.05) lum *= 0.2;
      lum *= 0.45 + 0.55 * smoothstep(0.0, 0.05, -ds);                      // у самой стены темнее
      cv = 0.05 + 0.20 * svS * (0.4 + 0.6 * pl.y) + 0.25 * svO; tint = 0.9; heat = 0.30 * svS * svS;
      if (kr > 0.0){
        float v = kr * (1.0 - svI) * (0.30 + 0.85 * vn2(vec2(p.x * 8.0, p.y * 0.7 + 3.0))) * smoothstep(0.0, 0.10, -ds);
        lum = max(lum, 0.55 * v); cv = max(cv, 0.50 * v); tint = mix(tint, 0.0, clamp(v * 2.5, 0.0, 1.0)); heat *= 1.0 - clamp(v * 2.0, 0.0, 1.0);
      }
      if (dal - p.y < aa * 3.0){ lum = 0.80; cv = 0.20 + 0.45 * svL; }      // дальний край кратера - светлой чертой
      // марево сразу над лавой
      float mar = exp(-max(h, 0.0) / 0.035) * (0.5 + 0.5 * vn2(vec2(p.x * 40.0, p.y * 60.0 - uTime))) * (1.0 - 0.85 * uPz) * zhiv;
      lum = max(lum, 0.42 * mar); cv = max(cv, 0.55 * mar); heat = max(heat, 0.85 * mar); glow = max(glow, 0.30 * exp(-max(h, 0.0) / 0.06) * zhiv);
      // струи жара
      for (int i = 0; i < 6; i++){
        if (i >= uNS) break;
        vec4 S = uStr[i], Bp = uStrB[i];
        float hh = p.y - S.z, dl = S.w - S.z;
        if (hh < -0.02 || p.y > S.w + 0.04 || dl < 0.01) continue;
        hh = max(hh, 0.0);
        float w = Bp.x + Bp.y * hh + (Bp.z > 0.5 ? 0.0 : 0.10 * exp(-max(S.w - p.y, 0.0) / 0.045));
        float iz = 0.020 * sin(hh * 8.0 - uTime * 2.0 + S.x * 20.0) * smoothstep(0.0, 0.35, hh);
        float u = (p.x - S.x - iz) / w;
        if (abs(u) > 1.0) continue;
        float prof = 1.0 - u * u;
        float zat = Bp.z > 0.5 ? pow(max(0.0, 1.0 - hh / dl), 0.75) : 1.0;
        float pol = smoothstep(0.30, 0.72, vn2(vec2((p.x - iz) * 90.0 + S.x * 50.0, hh * 4.5 - uTime * 1.5)));
        float ni = vn2(vec2(u * 2.5 + S.x * 7.0, hh * 9.0 - uTime * 3.0));
        float v = S.y * prof * zat * (0.16 + 0.84 * pol) * (0.40 + 0.80 * ni);
        float fon = Bp.w * S.y * exp(-hh / 0.050) * smoothstep(0.0, 0.5, prof);
        v = max(v, fon);
        if (v > 0.02){
          lum = max(lum, v); cv = max(cv, 0.28 + 0.62 * v); tint = 1.0;
          heat = max(heat, mix(0.45, 1.0, max(fon, exp(-hh / 0.45)))); glow = max(glow, 0.10 * S.y * prof * zat + 0.5 * fon);
        }
      }
      // клубы жара под уступом
      float kv = klub * (0.25 + 1.0 * vn2(vec2(p.x * 13.0 - uTime * 0.7, p.y * 55.0)));
      if (kv > 0.03){ lum = max(lum, kv); cv = max(cv, 0.30 + 0.60 * kv); heat = max(heat, 0.85 * klub); tint = 1.0; glow = max(glow, 0.16 * klub); }
      // столб извержения: всё жерло в огне
      if (uIzv.y > 0.0 && p.y < uIzv.x){
        float pol = smoothstep(0.25, 0.75, vn2(vec2(p.x * 40.0, p.y * 3.0 - uTime * 6.0)));
        float v = uIzv.y * smoothstep(0.0, 0.25, uIzv.x - p.y) * (0.25 + 0.75 * pol) * (0.55 + 0.45 * smoothstep(0.0, 0.2, -ds));
        lum = max(lum, v); cv = max(cv, 0.30 + 0.70 * v); heat = max(heat, 0.5 + 0.5 * v); tint = 1.0; glow = max(glow, 0.35 * v);
      }
      // пузыри: купол из лавы, на нём растянутая корка
      for (int i = 0; i < 2; i++){
        if (uPuz[i].y <= 0.0) continue;
        float R = uPuz[i].y;
        vec2 q = (p - vec2(uPuz[i].x, uLava)) / vec2(R, R * 0.80 * uPuz[i].z);
        float rq = length(q);
        if (rq < 1.0){
          vec2 pc = plity(q * 2.1 * max(1.0, R / 0.088) + 3.0);
          bool kor = pc.x > 0.22 && rq < 0.86;
          lum = kor ? 0.80 : 1.0; cv = kor ? 0.18 + 0.10 * pc.y : 1.0; heat = kor ? 0.06 : 1.0; tint = 1.0; glow = kor ? 0.16 : 0.75;
          if (rq > 1.0 - aa * 3.4 / R){ lum = 1.0; cv = 1.0; heat = 0.50; tint = 0.40; glow = 0.85; }
          if (length(q - vec2(-0.40, 0.50)) < 0.13 * min(1.0, 0.088 / R * 2.0)){ lum = 1.0; cv = 1.0; heat = 0.0; tint = 0.0; glow = 0.9; }      // блик
        } else if (rq < 2.2){
          float e = exp(-(rq - 1.0) / 0.34);
          lum += 0.20 * e; cv = max(cv, 0.45 * e); heat = max(heat, 0.85 * e); glow = max(glow, 0.50 * e);
        }
      }
    }
    bool on = lum > 0.05 + 0.85 * hs;
    // --- огонёк, искры, брызги, камни - поверх воздуха и неба
    if (A.r > 0.02 && (vozduh || nebo)){
      float por = mix(0.42, 0.05 + 0.85 * hs, B.b);
      on = A.r > por; lum = A.r; cv = A.g; heat = A.b; tint = B.r; glow = B.g;
    } else glow = max(glow, B.g * (vozduh || nebo ? 1.0 : 0.5));
    bool ogon = plamya(p - uIskra.xy, k, on, cv, tint, heat, glow);
    // Подхват огонька из туннеля: окружающая порода проявляется после него.
    float vid = uV.z > 0.0 && (ogon || A.r > 0.02) ? 1.0 : uVid;
    if (on && hash12(zr_ + 71.0) < vid){ m |= 1 << k; nC += 1.0; sC += cv; sT += tint * max(cv, 0.02); wT += max(cv, 0.02); sH += heat; }
    sG += glow * vid;
  }
  float n = max(nC, 1.0);
  // Весь кадр непрозрачный, включая пустые знаки неба. RAZBOR пропускает ячейки с нулевой альфой.
  vec4 o0 = vec4(clamp(sC / n, 0.0, 1.0), clamp(sT / max(wT, 1e-4), 0.0, 1.0), clamp(sG / 8.0, 0.0, 1.0), 1.0);
  vec4 o1 = vec4(float(m) / 255.0, 0.0, clamp(sH / n, 0.0, 1.0), 1.0);
  oP = uvec4(o0 * 255.0 + 0.5) | (uvec4(o1 * 255.0 + 0.5) << 8u);
}`;

// Сборка шейдеров в фоне; одна цель вывода RGBA16UI и раскладка RAZBOR - как у мира игры (см. «Грабли» в передаче)
let sb = null;
export function progret(gl) {
  if (sb && sb.gl === gl) return sb;
  const S = sloi(gl, FS, ['uIskra', 'uSvetIskry', 'uA', 'uB', 'uCell', 'uGrid', 'uK', 'uTime', 'uLava', 'uVid', 'uKorka', 'uSdvT', 'uV', 'uPolka', 'uOg', 'uGor', 'uUst', 'uUstG', 'uNU', 'uStr', 'uStrB', 'uNS', 'uPuz', 'uKr', 'uIzv']);
  gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  return (sb = S);
}

// ---------------------------------------------------------------------
//  ЭТАП. iz: N - настройки (NASTR игры), opt - { bessmert }, zv - звук, podpis(text, sek, y), ubrat() - убрать подпись,
//  uroven - с какого места начать (0 - начало, 1 - перед горлом, 2 - перед тишиной), konec() - этап пройден
// ---------------------------------------------------------------------
export function sozdat(G, iz) {
  const { world } = G, N = iz.N, zv = iz.zv;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const NOLI = new Uint32Array(4);
  const st = { uroven: 0, faza: 'idet', T: 0, vid: 0, gibelej: 0, oshibka: '', opyt: {}, ms: 0, konec: false };
  let D = null, akt = true, port = false, K = 1, Wv = 2, Hv = 1.15, t0 = 0;
  let gotovo = false;      // шейдер собран и рисует: до этого этап стоит (иначе при входе сразу в этап игра шла бы вслепую)
  let xK = 0, yK = 0, tryas = 0, chast = [], gul = 0, tihoT = -1;
  const pod = (text, sek) => iz.podpis(text, sek, port ? 0.115 : 0.075);   // подписи сверху: внизу лава и пузыри; на телефоне - ниже кнопки звука
  const odin = (k, text, sek) => { if (!st.opyt[k]) { st.opyt[k] = true; pod(text, sek); } };
  const vhod = () => D.faza === 'hod';
  const poDuge = () => D.izv.T - D.izv.doKromki;
  const raskl = () => {
    const { VW, VH } = G.view();
    port = VW < VH * 0.8;
    K = port ? VW / 0.95 : VH / 1.15;
    if (D.izv) {
      // Вместе с искрой выходим из шахты. В полёте в кадре и жерло, и место посадки.
      const a = poDuge(), vylet = sst(-0.45, 0.60, a), blizko = sst(0.9, POLET + 1.25, a);
      const obshij = Math.min(VW / 1.82, VH / 1.42);
      K = lerp(K, lerp(obshij, port ? VW / 1.22 : VH / 1.10, blizko), vylet);
    }
    Wv = VW / K; Hv = VH / K;
  };
  const seredina = () => {
    if (vhod()) {
      // Ведём за искрой, не обгоняя её в узком портретном кадре.
      const polka = TR.ust[0][0] - 0.09;
      return D.o.x - polka * sst(0.34, TR.hod.vremya, D.T);
    }
    if (D.izv) {
      const a = poDuge();
      return 0.36 * sst(-0.30, 0.85, a) + 0.90 * sst(0.52, POLET + 0.66, a);
    }
    return 0;
  };
  const nizKadra = () => {
    const niz = port ? 0.24 : 0.16;
    if (vhod()) {
      // В портретном кадре сначала открываем шахту, затем держим камеру,
      // иначе подъём камеры съедает видимый подъём лавы.
      const k = port ? sst(0.12, 1.50, D.T) : sst(0.4, TR.hod.vremya, D.T);
      return lerp(TR.ust[0][1] + .026 * (port ? 1.25 : 1) - Hv * .5, -niz, k);
    }
    if (D.izv) {
      const a = poDuge(), sled = Math.max(D.o.y - Hv * 0.54, D.lava - niz);
      const polka = TR.krat + TR.polka.y - Hv * (port ? 0.44 : 0.35);
      return lerp(sled, polka, sst(0.54, POLET, a));
    }
    return D.lava - niz + (port ? 0 : clamp((D.o.y - D.lava - 0.72) * 0.8, 0, 0.12));
  };
  const naMesto = (chek) => {
    D = nachaloV(chek, N); chast = []; st.vid = 0;
    raskl(); xK = seredina(); yK = nizKadra();
  };

  // --- управление: только влево и вправо. ПК - стрелки или A/D, телефон - левая или правая половина экрана
  const kl = new Set(), pal = [];
  const KEYS = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 };
  const kd = (e) => { if (!akt || !KEYS[e.code] || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); kl.add(e.code); };
  const ku = (e) => { if (kl.delete(e.code)) { e.preventDefault(); e.stopPropagation(); } };
  const pd = (e) => { if (!akt || e.target.closest('#ask,#snd,#razrab,button')) return; pal.push({ id: e.pointerId, x: e.clientX }); };
  const pm = (e) => { const p = pal.find((q) => q.id === e.pointerId); if (p) p.x = e.clientX; };
  const pu = (e) => { const i = pal.findIndex((q) => q.id === e.pointerId); if (i >= 0) pal.splice(i, 1); };
  const blur = () => { kl.clear(); pal.length = 0; };
  const cm = (e) => { if (akt && !e.target.closest('#razrab')) e.preventDefault(); };
  const SL = [['keydown', kd], ['keyup', ku], ['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['contextmenu', cm]];
  const vvod = () => {
    let x = 0; for (const c of kl) x += KEYS[c];
    if (x || !pal.length) return Math.sign(x);
    return pal[pal.length - 1].x < G.view().VW / 2 ? -1 : 1;
  };

  // --- брызги и осколки: летят по дуге и гаснут
  const bryzgi = (x, y, n, sila, zhizn = 0.6) => { for (let i = 0; i < n && chast.length < 260; i++) { const ug = (Math.random() - 0.5) * 1.8, v = sila * (0.4 + 0.6 * Math.random()); chast.push({ x, y, vx: Math.sin(ug) * v * 0.6, vy: Math.cos(ug) * v, t: 0, T: zhizn * (0.5 + 0.7 * Math.random()), b: Math.random() < 0.3 ? 2 : 1 }); } };
  const sobytiya = () => {
    for (const [im, x, y] of D.sob) {
      if (im === 'vyhod') {
        st.T = 0; zv.shum(0.65, 260, 100, 0.12);
      } else if (im === 'posadka') {
        tryas = 0.014; bryzgi(x, y + 0.012, 28, 0.63, 0.54);
        zv.ton(140, 50, 0.28, 0.24); zv.shum(0.36, 1050, 110, 0.25);
        zv.shum(2.4, 190, 450, 0.055, 'bandpass');
      } else if (im === 'puzyr') { zv.ton(60, 95, 0.6, 0.05); }
      else if (im === 'struya') { zv.shum(0.6, 500, 2600, 0.09, 'bandpass', 0.7); iz.muz?.sob('struya', x) || zv.ton(120, 55, 0.22, 0.14); bryzgi(x, y + 0.01, 16, 0.75); }
      else if (im === 'chek') { zv.ton(520, 780, 0.22, 0.06, 'triangle'); zv.ton(780, 1040, 0.32, 0.045, 'triangle'); }
      else if (im === 'lava') { pod('Лава поднимается.', 3); zv.ton(42, 60, 1.6, 0.30, 'sawtooth'); zv.shum(1.6, 90, 240, 0.16); tryas = Math.max(tryas, 0.008); }
      else if (im === 'gibel') { st.gibelej++; zv.smert(); bryzgi(x, y + 0.01, 38, 1.05, 0.9); tryas = Math.max(tryas, 0.010); }
      else if (im === 'kamen') { for (let i = 0; i < 3; i++) setTimeout(() => { if (akt) zv.tresk(1); }, i * 130); odin('kam', 'Сверху сыплется - сейчас упадёт камень.', 3.2); }
      else if (im === 'upor') odin('upor', 'Отпусти - жар вынесет.', 2.6);
      else if (im === 'sbit') { iz.muz?.sob('sbit'); zv.shum(0.3, 1800, 200, 0.30); zv.ton(160, 60, 0.25, 0.30); tryas = Math.max(tryas, 0.012); bryzgi(x, y, 10, 0.5, 0.4); }
      else if (im === 'vsplesk') { zv.shum(0.4, 900, 150, 0.16); zv.ton(90, 45, 0.3, 0.18); bryzgi(x, y + 0.01, 18, 0.9); }
      else if (im === 'kroshka') { zv.shum(0.2, 2200, 600, 0.14); bryzgi(x, y, 8, 0.4, 0.4); }
      else if (im === 'tishina') { tihoT = st.T + 1.5; }
      else if (im === 'gul') { zv.ton(36, 72, 2.4, 0.38, 'sawtooth'); zv.shum(2.5, 70, 320, 0.26); }
      else if (im === 'izv') {
        zv.udar(); zv.shum(3.4, 2600, 70, 0.6); zv.ton(55, 30, 2.8, 0.5, 'sawtooth');
        world.flash = 0.9; tryas = 0.035; tihoT = -1; iz.ubrat();
        for (let i = 0; i < 70; i++) chast.push({ x: (Math.random() - 0.5) * 0.6, y: D.lava + Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.9, vy: 2.0 + 2.2 * Math.random(), t: 0, T: 1.6 + 1.6 * Math.random(), b: 2 + (Math.random() < 0.3 ? 1 : 0), g: 1.3 });
      }
    }
  };
  const shag = (dt, t) => {
    try {
      raskl(); t0 = t; if (!gotovo) return;
      dt = Math.min(dt, 0.05); st.T += dt;
      shagV(D, dt, st.T < 0.9 || D.faza === 'gibel' ? 0 : vvod(), N, !!iz.opt.bessmert);
      sobytiya();
      const o = D.o;
      // Текст не привязан к каждому пузырю: на первой струе ещё читают управление.
      if (vhod()) {
        if (D.T > 0.86 && !st.opyt.gul) {
          st.opyt.gul = true; zv.ton(42, 75, 1.85, 0.18); zv.shum(2.05, 120, 470, 0.11);
        }
        tryas = Math.max(tryas, 0.004 * sst(0.7, 1.5, D.T) * (1 - sst(2.1, 2.85, D.T)));
      }
      if (D.faza === 'ucheba') {
        if (st.T >= 0.5) odin('kak', coarse ? 'Держи слева или справа. Лети к пузырю.' : '← →  Лети к пузырю.', 3.2);
        if (st.T >= 3.8) odin('zhar', 'Струя поднимет тебя. Вне струи ты падаешь.', 4);
      }
      if (tihoT > 0 && st.T > tihoT) { tihoT = -1; pod('Тихо.', 2.4); }
      // гул жерла и шипение, пока огонёк в струе
      if ((gul -= dt) < 0 && D.faza !== 'tishina' && !D.izv && !vhod()) { gul = 0.9 + 0.8 * Math.random(); zv.shum(1.5, 110, 55, 0.045 + 0.03 * (D.faza === 'podem' ? 1 : 0)); if (o.zhar > 0.5) zv.shum(0.5, 1500, 2600, 0.02, 'bandpass', 0.6); }
      if (D.faza === 'tishina' && D.puz) tryas = Math.max(tryas, 0.010 * D.puz.nad);
      if (D.izv && D.izv.T < 3.5 && chast.length < 240 && Math.random() < dt * 40) chast.push({ x: (Math.random() - 0.5) * 0.5, y: Math.min(D.izv.front, TR.krat) - 0.2 * Math.random(), vx: (Math.random() - 0.5) * 0.9, vy: 1.2 + 1.6 * Math.random(), t: 0, T: 1.2 + 1.2 * Math.random(), b: 1 + (Math.random() < 0.4 ? 1 : 0), g: 1.3 });
      // гибель: новый огонёк на отметке
      if (D.faza === 'gibel' && D.gT > N.vkVozr) { const c = D.chek; naMesto(c); iz.ubrat(); }
      st.vid = clamp(st.vid + (D.faza === 'gibel' && D.gT > 0.8 ? -dt / 0.6 : dt / 0.9), 0, 1);
      // камера
      xK = seredina();
      const cel = nizKadra();
      yK += (cel - yK) * (1 - Math.exp(-dt * (vhod() ? 10 : 7)));
      tryas *= Math.exp(-dt * (D.izv ? 1.2 : 5));
      for (const k of chast) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vy -= (k.g || 2.0) * dt; }
      chast = chast.filter((k) => k.t < k.T && k.y > D.lava - 0.02);
      st.uroven = D.faza === 'tishina' || D.izv || D.lava > TR.fin - 0.55 ? 2 : D.chek >= 3 ? 1 : 0;
      st.faza = D.faza;
      if (D.faza === 'konec' && !st.konec) { st.konec = true; iz.konec(); }
    } catch (e) { st.oshibka = String(e && e.stack || e); console.error('вулкан:', e); }
  };

  // --- рисование сразу в оба холста; мир -> точки Брайля
  const oA = document.createElement('canvas'), oB = document.createElement('canvas');      // OffscreenCanvas с 2D есть не на всех телефонах
  const cA = oA.getContext('2d', { alpha: false, willReadFrequently: true }), cB = oB.getContext('2d', { alpha: false, willReadFrequently: true });
  let nx = 2, ny = 2, MX = 1, MY = 1, xL = 0, yB = 0;
  const E = (x, y) => [(x - xL) * MX, ny - (y - yB) * MY];
  const b8 = (v) => Math.round(clamp(v, 0, 1) * 255);
  const kraska = (k) => [`rgb(${b8(k.f ?? 1)},${b8(k.y ?? 0.5)},${b8(k.h ?? 0)})`, `rgb(${b8(k.t ?? 0.2)},${b8(k.g ?? 0)},${b8(k.m ?? 0)})`];
  const oba = (k, f) => { const [a, b] = kraska(k); for (const [c, s] of [[cA, a], [cB, b]]) { c.fillStyle = s; c.strokeStyle = s; f(c); } };
  const krug = (x, y, r, k) => oba(k, (c) => { const [px, py] = E(x, y); c.beginPath(); c.ellipse(px, py, Math.max(0.6, r * MX), Math.max(0.6, r * MY), 0, 0, 7); c.fill(); });
  const liniya = (tt, k, lw = 1.2) => oba(k, (c) => { c.lineWidth = lw; c.beginPath(); tt.forEach(([x, y], i) => { const [px, py] = E(x, y); if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); });
  // штрих вверх на n точек (n = 1 - одна точка)
  const shtrih = (x, y, n, k) => oba(k, (c) => { const [px, py] = E(x, y); c.fillRect(Math.floor(px), Math.floor(py) - n + 1, 1, n); });
  // искры струи: бегут вверх, выше - длиннее штрих
  const risStruyu = (x, y0, y1, w0, wk, gasnet, sila, id, n, t) => {
    const dl = y1 - y0; if (dl < 0.02) return;
    for (let q = 0; q < n; q++) {
      const f = (h1(id * 13.7 + q * 1.31) + t * (0.55 + 0.5 * h1(q * 3.3 + 1))) % 1, hh = dl * Math.pow(f, 1.2), w = w0 + wk * hh;
      const iz = 0.020 * Math.sin(hh * 8.0 - t * 2.0 + x * 20.0) * sst(0, 0.35, hh), d = h1(q * 7.7 + id) + h1(q * 2.9 + id * 3) - 1;
      const s = sila * (gasnet ? Math.pow(Math.max(0, 1 - hh / dl), 0.75) : 1) * (1 - 0.5 * Math.abs(d));
      shtrih(x + iz + d * w * 0.92, y0 + hh, 2 + Math.floor(h1(q * 5.1) * 3.2 * (0.35 + Math.min(1, hh * 1.6))), { y: 0.55 + 0.45 * s, h: 0.50 + 0.50 * s * Math.exp(-hh / 0.6), t: 1, g: 0.30 * s });
    }
  };

  const scena = (t) => {
    const o = D.o, MO = port ? 1.25 + 0.36 * (D.izv ? sst(-0.4, 0.6, poDuge()) : 0) : 1, lava = D.lava, zhiv = 1 - D.korka, verh = yB + Hv + 0.05;
    const gib = D.faza === 'gibel' ? clamp(D.gT / 0.35, 0, 1) : 0;
    const naSkale = D.izv?.posadka != null;
    const udar = naSkale ? Math.exp(-D.izv.posadka * 9) : 0;
    const mas = MO * (1 - .26 * udar) * (1 - .7 * gib) * (o.sbit > 0 ? .8 : 1);
    const oy = o.y - R_OG + .026 * mas - gib * .05;
    st.iskra = [o.x, oy, gib < 1 ? mas : 0, 0];
    if (D.faza === 'gibel' && D.gT < 0.48) {
      // Короткая вспышка на самой лаве, без засветки всего экрана.
      const k = D.gT / 0.48;
      krug(o.x, lava, 0.035 + 0.15 * k, { f: 0, g: 0.85 * (1 - k) });
      krug(o.x, lava, 0.065 * (1 - k), { f: 1 - k, y: 1, t: 0.2, g: 1 - k, m: 1 });
    }
    // пепел: редкие тусклые точки по всему жерлу, медленно поднимаются
    for (let i = 0; i < 80; i++) { const yy = h1(i * 7.3) * 2.6 + t * 0.03 * (0.5 + h1(i * 1.7)); shtrih((h1(i * 3.9 + 0.2) * 2 - 1) * 0.44, yB + (((yy - yB) % 2.6) + 2.6) % 2.6 - 0.2, 1, { y: 0.30 + 0.25 * h1(i * 2.3), t: 0.55, h: 0.15 * h1(i) }); }
    // искры над лавой: чем выше, тем реже и тусклее
    if (zhiv > 0.05) {
      const sd = Math.floor(t * 9);
      for (let i = 0; i < 150; i++) {
        const x = (h1(i * 3.1 + sd * 0.77) * 2 - 1) * 0.44, h = -Math.log(1 - h1(i * 5.3 + sd * 1.31) * 0.985) * 0.070, e = Math.exp(-h / 0.12) * zhiv;
        if (D.str.some((j) => j.t < N.vkPuzyr && Math.abs(x - j.x) < 0.12 && h < 0.12)) continue;      // у пузыря чисто: виден его контур
        shtrih(x, lava + 0.012 + h, h1(i * 9.1 + sd) < 0.3 ? 2 : 1, { y: 0.40 + 0.50 * e, h: 0.45 + 0.50 * e, t: 1, g: 0.20 * e });
      }
    }
    // струи и струйки из-под уступов; над пузырём - первые искры
    for (const j of D.str) {
      const k = silaT(j, N);
      if (j.t < N.vkPuzyr) { const q = j.t / N.vkPuzyr; if (q > 0.45) for (let i = 0; i < 14; i++) { const e = (h1(i * 4.1 + j.id) + t * 1.3) % 1; shtrih(j.x + (h1(i * 2.2 + j.id) - 0.5) * 0.11 * (1 - 0.5 * e), lava + 0.088 * q + 0.012 + e * 0.15, 1 + Math.floor(h1(i * 6.3) * 2), { y: 0.95 - 0.4 * e, h: 0.9 - 0.3 * e, t: 1, g: 0.4 * (1 - e) }); } continue; }
      if (k < 0.05) continue;
      risStruyu(j.x, lava, j.top, 0.034, 0.050, j.ust < 0, k, j.id, Math.round((60 * Math.min(1, (j.top - lava) / 0.6) + 24) * k), t);
      if (j.ust >= 0) { const q = vtor(j, lava); risStruyu(q.x, q.y0, q.y1, 0.016, 0.034, true, 0.6 * k, j.id + 0.5, Math.round(26 * k), t); }
    }
    // камни: сперва сыплется крошка, потом летит камень
    for (const k of D.kam) {
      // на высоком экране место, откуда камень начинает падать, видно: рисуем его ещё на подлёте, если над ним нет уступа
      const ot = lava + 1.15, y = k.y ?? ot + N.vkKamSkor * (N.vkKamPred - k.t);
      if (k.y == null && (y > verh + 0.06 || TR.ust.some((u) => (k.x - u[0]) * storona(u) > 0 && u[1] > ot - 0.05 && u[1] < y + 0.1))) { for (let i = 0; i < 9; i++) { const f = (h1(i * 3.3 + k.id) + t * 0.9) % 1; shtrih(k.x + (h1(i * 5.9 + k.id) - 0.5) * 0.07, verh - 0.05 - f * 0.55, 1 + (i % 2), { y: 0.75 - 0.3 * f, t: 0.45, h: 0.1 }); } continue; }
      krug(k.x, y, 0.052, { f: 0.1 }); krug(k.x, y, 0.043, { f: 0.50, y: 0.34, t: 0.70, h: 0.12, m: 1 }); krug(k.x - 0.012, y + 0.014, 0.014, { f: 0.9, y: 0.55, t: 0.5, m: 0.6 });
      liniya([[k.x - 0.03, y - 0.030], [k.x, y - 0.043], [k.x + 0.03, y - 0.030]], { f: 1, y: 0.8, h: 0.8, t: 1, g: 0.2 }, 1.2);
      for (let i = 0; i < 4; i++) shtrih(k.x + (h1(i + k.id) - 0.5) * 0.06, y + 0.07 + 0.10 * h1(i * 3 + k.id + Math.floor(t * 20)), 2, { y: 0.5, t: 0.5 });
    }
    // Угли остаются позади на бегу и в полёте. После касания ветер несёт пепел дальше.
    if (vhod() || (D.izv && poDuge() > 0 && !naSkale)) {
      for (let i = 0; i < 12; i++) {
        const f = (h1(13 * i) + t * 3.8) % 1;
        const a = f * 0.25, x = o.x - o.vx * a, y = oy - o.vy * a - (vhod() ? 0 : 0.5 * GRAV * a * a);
        shtrih(x, y + 0.018 + (h1(i + 11) - 0.5) * 0.070 * f, 1 + (i % 2), { y: 1 - 0.75 * f, h: 0.9 - 0.6 * f, t: 1, g: 0.42 * (1 - f) });
      }
    }
    if (D.izv && poDuge() > 0.25) {
      for (let i = 0; i < 36; i++) {
        const f = (h1(4 * i) + t * (0.11 + 0.20 * h1(18 + i))) % 1;
        const x = 0.42 + f * 2.3, y = TR.krat + 0.11 + 0.78 * h1(i + 42) + 0.055 * Math.sin(9 * f + i);
        const b = Math.sin(f * Math.PI) * (0.15 + 0.55 * h1(15 + i));
        shtrih(x, y, 1, { y: b, t: 1, h: 0.62, g: b * 0.27 });
      }
    }
    // Над кратером несколько снопов искр расходятся по дугам. Хвост остывает быстрее ядра.
    if (D.izv && D.izv.T < 5.2) {
      for (let i = 0; i < 10; i++) {
        const a = D.izv.T - 0.94 - h1(i + 3) * 2.45;
        if (a < 0 || a > 1.8) continue;
        const sd = i % 2 ? 1 : -1;
        const vx = 0.34 + 0.36 * h1(5 * i + 1), vy = 1.02 + 0.66 * h1(7 * i + 2);
        for (let j = 0; j < 11; j++) {
          const u = a - j * 0.016;
          if (u < 0) break;
          const x = sd * (0.18 + u * (vx + 0.080 * (h1(i + j * 39) - 0.5)));
          const y = TR.krat + u * (vy - 1.06 * u + 0.075 * (h1(i + j * 5) - 0.5));
          if (y < TR.krat || y > verh || x < xL || x > xL + Wv) continue;
          const sv = (1 - j / 12) * (1 - sst(0.95, 1.55, u));
          if (sv > 0.1) shtrih(x, y, j < 2 ? 2 : 1, { y: 0.16 + 0.82 * sv, t: 1, h: sv, g: 0.55 * sv });
        }
      }
    }
    // брызги
    for (const kr of [0, 1]) oba(kr ? { y: 0.95, h: 0.95, t: 1, g: 0.45 } : { y: 0.50, h: 0.45, t: 1, g: 0.12 }, (c) => { for (const q of chast) { const zh = 1 - q.t / q.T; if ((zh > 0.45) !== !!kr) continue; const [x, y] = E(q.x, q.y); c.fillRect(Math.floor(x), Math.floor(y), q.b > 2 ? 2 : 1, q.b); } });
    // огонёк
    if (gib < 1) {
      const fh = (.052 + .026 * o.zhar) * mas;
      // искры, которые поток срывает с огонька вверх
      if (o.zhar > 0.3) for (let j = 0; j < 9; j++) { const f = (h1(j * 4.7) + t * 1.6) % 1; shtrih(o.x + (h1(j * 2.1) - 0.5) * 0.05, oy + fh * (0.75 + 0.9 * f), 1 + (j % 2), { y: 0.95, h: 0.9, t: 1, g: 0.45 * (1 - f) }); }
    } else if (D.gT < 1.1) {
      // огонь пропал в огне: по лаве расходится светлая рябь
      const q = (D.gT - 0.35) / 0.75, r = 0.03 + 0.16 * Math.sqrt(q);
      for (const s of [-1, 1]) liniya([[o.x + s * r, lava + 0.012], [o.x + s * (r + 0.03), lava + 0.012]], { f: 1, y: 1, h: 0.6, t: 0.6, g: 0.6 * (1 - q) }, 2);
    }
  };

  const sklon = sklonVulkana();
  const draw = (gl, I) => {
    const S = progret(gl);
    if (!S.proveren()) { if (S.oshibka && !st.oshibka) { st.oshibka = S.oshibka; console.warn('вулкан:', S.oshibka); } return; }
    if (!D) return;
    gotovo = true;
    const n0 = performance.now();
    raskl();
    const d = I.W / I.VW, Kd = K * d, cel = gl.getParameter(gl.FRAMEBUFFER_BINDING), u = S.u, o = D.o;
    if (nx !== I.cols * 2 || ny !== I.rows * 4) { nx = I.cols * 2; ny = I.rows * 4; for (const c of [oA, oB]) { c.width = nx; c.height = ny; } }
    MX = Kd / (I.cw / 2); MY = Kd / (I.ch / 4);
    // камера - ровно по точкам, чтобы зерно камня ехало вместе с ним
    const ty = Math.round((yK + tryas * Math.sin(t0 * 73)) * MY), tx = Math.round((xK + tryas * Math.cos(t0 * 61)) * MX);
    yB = ty / MY; xL = -Wv / 2 + tx / MX;
    for (const c of [cA, cB]) { c.fillStyle = '#000'; c.fillRect(0, 0, nx, ny); c.lineCap = c.lineJoin = 'round'; }
    scena(t0);
    // Как только камера видит поверхность, рисуем тот же склон, что и в IV.
    // После затухания фонтана лишний проход по жерлу уже не нужен.
    const t = D.izv ? poDuge() - POLET : 0;
    const sila = 1 - sst(.34, 1.95, t);
    const poverhnost = D.izv && yB + Hv > TR.krat - 1.9;
    const risSklon = () => sklon(gl, I, {
      tex:S.tex, sila, t:t-PAUZA, K, Wv, scale:st.iskra[2],
      oporaX:OSTANOVKA, oporaY:TR.krat+TR.polka.y,
      cx:xK+sila*tryas*Math.cos(t0*61), cy:yK+Hv*.5+sila*tryas*Math.sin(t0*73),
      x:o.x, y:o.y-R_OG, iskry:chast
    });
    if (poverhnost && !sila && risSklon()) return;
    S.razmer(I.cols, I.rows);
    gl.useProgram(S.p);
    for (const [e, tex, cv] of [[8, S.tA, oA], [9, S.tB, oB]]) { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
    gl.uniform1i(u.uA, 8); gl.uniform1i(u.uB, 9); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform2f(u.uGrid, I.cols, I.rows);
    gl.uniform1f(u.uK, Kd); gl.uniform1f(u.uTime, t0); gl.uniform4f(u.uV, xL, yB, vhod() ? 1 : 0, TR.ust[0][1]);
    gl.uniform2f(u.uPolka, TR.polka.y, TR.polka.konec);
    gl.uniform1f(u.uLava, D.lava); gl.uniform1f(u.uVid, st.vid); gl.uniform1f(u.uKorka, D.korka); gl.uniform2f(u.uSdvT, tx, ty);
    const gib = D.faza === 'gibel' ? clamp(D.gT / 0.35, 0, 1) : 0;
    gl.uniform4fv(u.uIskra, st.iskra);
    gl.uniform2f(u.uSvetIskry, I.t, 1 - gib);
    gl.uniform4f(u.uOg, o.x, o.y + 0.02, (1 - gib) * (0.75 + 0.25 * o.zhar), 0.16);
    gl.uniform4f(u.uGor, TR.gor[0], TR.gor[1], TR.gor[2], TR.krat);
    // уступы в кадре и что греет каждый снизу
    const U = new Float32Array(24), UG = new Float32Array(24), ST = new Float32Array(24), SB = new Float32Array(24), PZ = new Float32Array(8);
    let nu = 0, ns = 0, np = 0;
    TR.ust.forEach((q, i) => {
      if (nu >= 6 || q[1] < yB - 0.25 || q[1] > yB + Hv + 0.2) return;
      const j = D.str.find((s) => s.ust === i && silaT(s, N) > 0.02);
      U.set(q, nu * 4); UG.set(j ? [j.x, silaT(j, N), 0, 0] : [9, 0, 0, 0], nu * 4); nu++;
    });
    for (const j of D.str) {
      const k = silaT(j, N);
      if (j.t < N.vkPuzyr) { if (np < 2) { const q = j.t / N.vkPuzyr; PZ.set([j.x, 0.088 * (0.25 + 0.75 * ease(q)), 0.5 + 0.8 * q, 0], 4 * np++); } continue; }
      if (k < 0.02) continue;
      if (ns < 6) { ST.set([j.x, k, D.lava, j.top], ns * 4); SB.set([0.034, 0.050, j.ust < 0 ? 1 : 0, 1], ns * 4); ns++; }
      if (j.ust >= 0 && ns < 6) { const q = vtor(j, D.lava); ST.set([q.x, 0.5 * k, q.y0, q.y1], ns * 4); SB.set([0.016, 0.034, 1, 0], ns * 4); ns++; }
    }
    if (D.puz) PZ.set([D.puz.x, D.puz.r, D.puz.nad, 0], 0);
    gl.uniform4fv(u.uUst, U); gl.uniform4fv(u.uUstG, UG); gl.uniform1i(u.uNU, nu);
    gl.uniform4fv(u.uStr, ST); gl.uniform4fv(u.uStrB, SB); gl.uniform1i(u.uNS, ns);
    gl.uniform4fv(u.uPuz, PZ);
    gl.uniform2f(u.uKr, TR.krat - 2.4, TR.krat - 0.5);
    if (D.izv) gl.uniform2f(u.uIzv, D.izv.front, lerp(1, 0.32, sst(2.2, 5.5, D.izv.T))); else gl.uniform2f(u.uIzv, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.clearBufferuiv(gl.COLOR, 0, NOLI);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel);
    if (!(poverhnost && sila && risSklon())) {
      gl.useProgram(S.raz);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7); gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!D.izv && yB < KAMEN.y + KAMEN.h) stela(gl, I, { x: (kamX() - xL) * Kd, y: (KAMEN.y - yB) * Kd, w: KAMEN.w * Kd, h: KAMEN.h * Kd },
      { t: I.t, ryadom: uKamnya(), yark: st.vid, zerno: 5.2, iskra: [(st.iskra[0] - xL) * Kd, (st.iskra[1] - yB) * Kd, st.iskra[2] * Kd, st.iskra[3]], ya: 1 - gib });
    st.ms = st.ms * 0.95 + (performance.now() - n0) * 0.05;
  };

  const stop = () => { akt = false; for (const [n, f] of SL) removeEventListener(n, f, true); removeEventListener('blur', blur); };
  // с какого места: 0 - начало, 1 - отметка перед горлом, 2 - лава под самой тишиной, огонёк в струе
  const naUroven = (i) => {
    iz.ubrat(); st.konec = false; st.opyt = {}; tihoT = -1; st.T = i ? 1 : 0;
    naMesto(i === 1 ? 3 : i >= 2 ? 4 : 0);
    if (!i) { voiti(D); xK = seredina(); yK = nizKadra(); }
    if (i >= 2) { D.lava = TR.fin - 0.5; D.zhdet = 0; D.sled = 9; Object.assign(D.o, { x: 0, y: D.lava + 0.5, na: -1 }); D.str.push({ x: 0, t: N.vkPuzyr + 0.3, top: D.lava, ust: -1, id: D.id++ }); yK = nizKadra(); }
    st.uroven = i;
  };
  // Меняется только управление. Сохраняем положение камеры до округления по сетке.
  // камень с посланием на нижнем уступе, у стены: лава здесь ещё стоит
  const kamX = () => (port ? KAMEN.xPort : KAMEN.x);
  const uKamnya = () => D.faza === 'ucheba' && D.o.zhiv && D.o.na === 0;
  const kamen = () => {
    if (D.faza !== 'ucheba' && D.faza !== 'hod' && D.faza !== 'podem' || yK > KAMEN.y + KAMEN.h) return null;
    return { k: 'vulkan', x: (kamX() - xK + Wv / 2) * K, y: G.view().VH - (KAMEN.y - yK) * K, w: KAMEN.w * K, h: KAMEN.h * K, ryadom: uKamnya(), stoit: Math.abs(D.o.vx) < 0.03 };
  };
  const krater = () => ({
    x: .5 + (OSTANOVKA - xK) / Wv, y: (TR.krat + TR.polka.y - yK) / Hv
  });
  naUroven(iz.uroven || 0);
  for (const [n, f] of SL) addEventListener(n, f, true);
  addEventListener('blur', blur);
  if (iz.derzhu) { const n = iz.derzhu(); for (const k of n.kl) if (KEYS[k]) kl.add(k); for (const [id, x] of n.pal) pal.push({ id, x }); }
  return { st, shag, draw, stop, kl, naUroven, naMesto, kamen, krater, doStrui: () => D.sled + N.vkPuzyr, ritm: () => N.vkRitm, vKadr: () => { xK = seredina(); yK = nizKadra(); }, get D() { return D; }, get vid() { return { port, K, Wv, Hv, xK, yK }; } };
}
