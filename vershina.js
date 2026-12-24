// VII, часть 2. Вершина: подъём сквозь пролом, вид на весь путь, злодей и четыре дара, исполнение желания, полёт по взгляду Глаза, титры.
// Идёт сразу после боя (boj.js). Четыре желания: Блик - настоящий конец с титрами, богатство, власть и уважение - ложные, после них снова выбор.
// Вид - принятые кадры _igra/maket6 (put, vybor, padenie). Даль и площадка - рельеф, посчитанный put_karta.py (media/vershina-*.png), не рисунок кодом.
// Камера стоит за спиной огонька. Глаз настоящий, из ядра: слой там, где пусто, его не закрывает.
import { sloi } from './igra.js';
import { ZLODEJ } from './boj.js';

const { sin, cos, PI, min, max, abs, hypot, floor, ceil, round, atan2, exp } = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const sqrt_ = Math.sqrt, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const h1 = (x) => { const s = sin(x * 127.1 + 3.7) * 43758.5453; return s - floor(s); };
let zr = 7; const rnd = () => (zr = (zr * 16807) % 2147483647) / 2147483647, r2 = (a, b) => a + (b - a) * rnd();
const cv = (y, t = 1, h = 0) => `rgb(${floor(255 * cl(y))},${floor(255 * cl(t))},${floor(255 * cl(h))})`;

// =====================================================================
//  ПРАВИЛА (без картинки)
// =====================================================================
export const DARY = [['zoloto', 'Богатство'], ['korona', 'Власть'], ['ogni', 'Уважение'], ['blik', 'Он']];
// площадка в мерах башни: f, gor, kam - камера put_karta.py (pl-a, pl-at); zc, R - середина и край; zb - где огонёк стоит вначале
export const PLO = {
  pk: { f: 1100, gor: 230, kam: 4.7, cx: 800, zc: 1.9, R: 8.75, zb: 9.1, sv: 1.9, zmin: 8.25, skor: 3.5, rad: .98, tel: false, dary: [[300, 832], [556, 768], [1044, 768], [1300, 832]] },
  tel: { f: 640, gor: 560, kam: 5.4, cx: 390, zc: -1, R: 6.05, zb: 4.15, sv: .95, zmin: 3.78, skor: 1.75, rad: .54, tel: true, dary: [[104, 1352], [262, 1258], [518, 1258], [676, 1352]] },
};
export const vMir = (q, x, y) => { const z = q.f * q.kam / max(30, y - q.gor); return [(x - q.cx) / q.f * z, z]; };
export const vKadr = (q, X, z) => [q.cx + q.f * X / z, q.gor + q.f * q.kam / z, q.zb / z];
for (const q of Object.values(PLO)) q.md = q.dary.map(([x, y]) => vMir(q, x, y));
export const PODEM = 3.2, NALIT = 2.3;       // подъём; сколько отдавать пламя, чтобы выбрать
// реплики: [фаза, миг, слова, сколько висят]
export const RECH = [
  ['vid', 2.6, 'Вот она, твоя дорога.', 3],
  ['zlo', 2.3, 'Хватит.', 1.7], ['zlo', 4.5, 'Башня стоит, пока я жив.', 2.7], ['zlo', 7.6, 'А кто выстоит - тому одно желание.', 2.8], ['zlo', 10.6, 'Таков уговор.', 1.9],
  ['dary', .3, 'Богатство.', 1.5], ['dary', 2.1, 'Власть.', 1.5], ['dary', 3.9, 'Уважение.', 1.6], ['dary', 6.3, '...Или он.', 2.1], ['dary', 9.0, 'Исполню любое. Это последнее, что я сделаю.', 3.4],
  ['isp', 3.2, 'Его. Из всего, что есть на свете.', 3], ['isp', 6.8, 'Я собирал всё, что светит.', 2.6], ['isp', 9.8, 'И всё равно было темно.', 2.6], ['isp', 13.2, 'Красиво.', 1.8], ['isp', 15.6, 'А я всё время только искал.', 2.8], ['isp', 19.2, 'Иди.', 1.6],
  // ложные желания: zhel - он исполняет, Блик гаснет вместе с ним; kon - что из этого вышло. Цифра - номер дара
  ['zhel0', 1.2, 'Золото. Бери всё, я не считал.', 2.8], ['zhel1', 1.2, 'Власть. Она тяжёлая. Привыкнешь.', 2.8], ['zhel2', 1.2, 'Уважение. Меня тоже уважали.', 2.8],
  ...[0, 1, 2].flatMap((i) => [['zhel' + i, 4.6, 'Только он погаснет вместе со мной.', 3], ['zhel' + i, 9, 'Таков уговор.', 1.8]]),
  ['kon0', 1.9, 'Всё становится золотом.', 2.4], ['kon0', 10.2, 'Всё это твоё.', 2.2], ['kon0', 13.6, 'И оно всё прибывает.', 2.4], ['kon0', 19.6, 'Золото не светит. Светил ты.', 3.2],
  ['kon1', 11.6, 'Башня теперь держится на тебе.', 2.7], ['kon1', 14.8, 'И взгляд теперь твой.', 2.4], ['kon1', 18, 'По равнине снова кто-то бежит.', 3],
  ['kon2', 1.6, 'Тебя встречают все, кто шёл этой дорогой.', 3], ['kon2', 11.4, 'Все смотрят.', 2.2], ['kon2', 15.5, 'Но не на тебя.', 2.6], ['kon2', 20.6, 'Никто не заметил.', 2.8],
];
export const T = { vid: 7.5, zlo: 13, dary: 12.8, isp: 27.4, polet: 21, titry: 21, cepi: 1.5, rassyp: 20.4, drozh: 21.2, doletel: 6.2,
  zhel0: 14.8, zhel1: 14.8, zhel2: 14.8, gasnet: 7.2, rasZ: 11, kon0: 23.2, kon1: 33.6, kon2: 24.4, korona: 10.9, begun: 17.4, bezhit: 11.5, posle: 4.8, vnesh: 22.6 };
// первые секунды ложного конца башня видна издалека: сколько это длится и что когда случается. 3 - Блик, от T.vnesh
export const VNESH = [9, 8.6, 9.2, 4.8];
export const SBOR = 1.95;      // «Власть»: столько корона собирается из искр над огоньком, готова в T.korona (той же длины нарастание у звука sobir в vershina_zvuki.py)
export const ZAVAL = 8.2;      // «Богатство»: на этой секунде крупного плана золотая верхушка башни падает на огонька
const SOB_VN = [[[1.2, 'zolot'], [4.4, 'rushit'], [8.0, 'lavina'], [11.4, 'sypat'], [9 + ZAVAL, 'zaval']], [[1.5, 'treshch'], [4.3, 'zamerlo'], [5.2, 'kolco'], [5.35, 'sborka']], [[.5, 'ogni'], [4.6, 'rushit'], [5.6, 'sborka'], [7.7, 'vstal'], [21.3, 'ugas']], [[.9, 'vzryv']]];
const SLED = { podem: 'vid', vid: 'zlo', zlo: 'dary', dary: 'vybor', isp: 'polet', zhel: 'kon', kon: 'vybor', polet: 'titry', titry: 'vse' };

// «Богатство»: насколько башня осела (0..1). Оседает рывками - этаж за этажом
export const osela = (u) => { const v = ss(4.4, 8.4, u); return v - .028 * sin(31.4 * v); };
// Куча монет: сетка высот n на m с ячейкой d, dno - земля под ней. С крутизны монеты скатываются к соседу пониже: стоит круче, чем течёт, поэтому сползает оползнями.
// Лежащее с места не сдвигается, гора растёт только от того, что легло сверху. novye - ячейки, где за шаг лёг новый слой
export function kucha(n, m, d, { dno = () => 0, stoit = .66, techet = .42, mel = 6, obryv = false } = {}) {
  const N = n * m, h = new Float32Array(N), e = new Float32Array(N), verh = new Float32Array(N), pot = new Float32Array(N), nerov = new Float32Array(N), novye = [], SX = [1, -1, 0, 0, 1, -1, 1, -1], SZ = [0, 0, 1, -1, 1, 1, -1, -1], SD = SX.map((a, s) => a + SZ[s] * n), SL = SX.map((a, s) => hypot(a, SZ[s]) * d);
  let z = 4217; const sl = () => (z = z * 16807 % 2147483647) / 2147483647; for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { e[k * n + i] = dno(i, k); nerov[k * n + i] = .80 + .40 * sl(); }
  const K = { n, m, d, h, e, pot, novye, sl, vsego: 0,
    dob(i, k, v) { i = round(i); k = round(k); if (i < 1 || k < 0 || i > n - 2 || k > m - 1) return; const c = k * n + i; h[c] += v; e[c] += v; K.vsego += v; },
    shag(raz = 3) {
      for (let c = 0; c < N; c++) pot[c] *= .72;
      for (let r = 0; r < raz; r++) { const vl = r & 1; for (let k_ = 0; k_ < m; k_++) { const k = vl ? k_ : m - 1 - k_; for (let i_ = 1; i_ < n - 1; i_++) {
        const i = vl ? i_ : n - 1 - i_, c = k * n + i, hc = h[c]; if (hc < .4) continue; const por = (pot[c] > .6 ? techet : stoit) * nerov[c], ec = e[c]; let luch = 0, kuda = -1;
        for (let s = 0; s < 8; s++) { const kk = k + SZ[s]; if (kk < 0 || kk >= m) continue; let v = ec - e[c + SD[s]] - por * SL[s]; if (v > luch * .8 && (v *= .75 + .5 * sl()) > luch) { luch = v; kuda = c + SD[s]; } }
        if (kuda < 0) continue; const q = min(hc, luch * .42); h[c] -= q; e[c] -= q; h[kuda] += q; e[kuda] += q; pot[c] += q; pot[kuda] += q * .6;
      } } }
      for (let k = 0; k < m; k++) for (const c of [k * n, k * n + n - 1]) { e[c] -= h[c]; h[c] = 0; } if (obryv) for (let c = 0; c < n; c++) { e[c] -= h[c]; h[c] = 0; }      // за край ссыпается насовсем
      novye.length = 0; for (let c = 0; c < N; c++) { const v = h[c] - verh[c]; if (v > mel || (pot[c] > 2.5 && h[c] > 2 && sl() < .10)) { verh[c] = h[c]; novye.push(c); } else if (v < -mel) verh[c] = h[c]; }
      return novye;
    } };
  return K;
}

// что происходит в ложном конце: x - где огонёк (-1..1); l - куда смотрит взгляд на равнине [вбок -1..1, вглубь 0..1]; b - бегущий огонёк; kon - когда всё кончится
const konecN = () => ({ x: 0, v: 0, l: [-.42, .62], b: { st: 0, q: 0, u: -1, v: 0, zhar: 0, t: 0 }, kon: 0 });
export const begun = (q) => [-1.02 + 1.12 * q + .07 * sin(q * 11), .06 + .80 * q + .05 * sin(q * 7 + 1)];
export const PYATNO = [.15, .17];      // пятно взгляда на равнине: вбок и вглубь
export const klyuch = (D) => (D.faza === 'zhel' || D.faza === 'kon' ? D.faza + D.vybor : D.faza);
function shagKonca(D, dt, t0, napr) {
  const k = D.k, b = k.b, i = D.vybor; for (const [t, s] of SOB_VN[i]) if (t0 < t && D.T >= t) D.sob.push(s); let ux = 0, uz = 0, e = napr?.ekr; if (napr && !e) { ux = napr.x; uz = napr.z; }
  if (i !== 1) {      // пройтись можно, уйти некуда
    const cel = e ? cl((e[0] - k.x) * 5, -1, 1) : ux, vol = D.T < VNESH[i] ? 0 : i ? .5 * (1 - .85 * ss(16.5, 20.5, D.T)) : .5 * (1 - .55 * ss(11, 16.5, D.T)) * (D.T < VNESH[0] + ZAVAL ? 1 : 0); k.v += (cel * vol - k.v) * (1 - exp(-dt * 7)); k.x = cl(k.x + k.v * dt, -1, 1); return;
  }
  for (const [t, s] of [[T.korona - SBOR, 'sobir'], [T.korona, 'korona']]) if (t0 < t && D.T >= t) D.sob.push(s);
  if (D.T > T.korona + .6 && b.st < 3) {      // взгляд ведёт игрок; пока не взялся - взгляд бродит сам
    if (e) { const s = 1 - exp(-dt * 6); k.l[0] += (e[0] * 1.1 - k.l[0]) * s; k.l[1] += (e[1] - k.l[1]) * s; k.vzyal = true; }
    else if (ux || uz) { const l = max(1, hypot(ux, uz)); k.l[0] += ux / l * .95 * dt; k.l[1] -= uz / l * .95 * dt; k.vzyal = true; }
    else if (!k.vzyal) { const s = 1 - exp(-dt * .8); k.l[0] += (-.25 + .5 * sin(D.T * .55) - k.l[0]) * s; k.l[1] += (.6 + .25 * sin(D.T * .8) - k.l[1]) * s; }
    k.l[0] = cl(k.l[0], -1, 1); k.l[1] = cl(k.l[1]);
  }
  if (!b.st && D.T >= T.begun) { b.st = 1; D.sob.push('begun'); }
  if (b.st === 1) {
    const vid = hypot((k.l[0] - b.u) / PYATNO[0], (k.l[1] - b.v) / PYATNO[1]) < 1 && D.T > T.begun + 1; b.zhar = cl(b.zhar + dt * (vid ? 1.5 : -.8)); b.q += dt / T.bezhit * (vid ? 1.7 : 1); [b.u, b.v] = begun(b.q);
    if (b.zhar >= 1) { b.st = 2; k.kon = D.T + T.posle; D.sob.push('pojman'); } else if (b.q >= 1) { b.st = 3; k.kon = D.T + T.posle; D.sob.push('ushyol'); }
  } else if (b.st) b.t += dt;
}

export function nachaloV(faza = 'podem', tel = false) {
  const q = PLO[tel ? 'tel' : 'pk'];
  return { faza, T: 0, tel, o: { X: 0, z: q.zb, vx: 0, vz: 0 }, dar: -1, nal: 0, vybor: -1, byl: -1, k: konecN(), sob: [faza === 'podem' ? 'podem' : ''].filter(Boolean) };
}
// экран повернули: огонёк остаётся у того же места площадки
export function podEkran(D, tel) { if (D.tel === tel) return; const a = PLO[D.tel ? 'tel' : 'pk'], b = PLO[tel ? 'tel' : 'pk']; D.o.X *= b.rad / a.rad; D.o.z = b.zb + (D.o.z - a.zb) * b.rad / a.rad; D.o.vx = D.o.vz = 0; D.tel = tel; }
export const dlina = (D) => (D.faza === 'podem' ? PODEM : D.faza === 'kon' && D.k.kon ? D.k.kon : T[klyuch(D)]);
const faza = (D, f) => { D.faza = f; D.T = 0; D.sob.push(f); };
// napr: { x, z } - клавиши (-1..1) или { cel: [X, z] } - палец; pomosh здесь не нужен: погаснуть на вершине нельзя
export function shagV(D, dt, napr) {
  D.sob.length = 0; const q = PLO[D.tel ? 'tel' : 'pk'], t0 = D.T, o = D.o; D.T += dt;
  const kl_ = klyuch(D); for (const [f, t] of RECH) if (f === kl_ && t0 < t && D.T >= t) D.sob.push('rech' + RECH.findIndex((r) => r[0] === f && r[1] === t));
  // ходить можно, как только увидел дорогу; когда желание названо - стоит и слушает
  let ux = 0, uz = 0;
  if (['vid', 'zlo', 'dary', 'vybor'].includes(D.faza) && napr) {
    if (napr.cel) { const dx = napr.cel[0] - o.X, dz = napr.cel[1] - o.z, l = hypot(dx, dz); if (l > .04 * q.zb / 4) { const s = min(1, l / (.12 * q.zb)); ux = dx / l * s; uz = dz / l * s; } }
    else { const l = hypot(napr.x, napr.z) || 1; ux = napr.x / max(1, l); uz = napr.z / max(1, l); }
  }
  if (D.faza === 'kon') shagKonca(D, dt, t0, napr);
  const e = 1 - exp(-dt * 11); o.vx += (ux * q.skor - o.vx) * e; o.vz += (uz * q.skor * .62 - o.vz) * e; o.X += o.vx * dt; o.z += o.vz * dt;
  // край площадки и края кадра
  o.z = max(q.zmin, o.z); const r = hypot(o.X, o.z - q.zc); if (r > q.R) { o.X *= q.R / r; o.z = q.zc + (o.z - q.zc) * q.R / r; } const mx = (q.cx - (q.tel ? 46 : 70)) / q.f * o.z; o.X = cl(o.X, -mx, mx);
  // дары: в сам дар не войти, рядом - можно отдать пламя
  let dar = -1; if (['dary', 'vybor', 'isp', 'zhel'].includes(D.faza)) q.md.forEach(([X, z], i) => { const dx = o.X - X, dz = o.z - z, l = hypot(dx, dz) || .01, st = q.rad * .52; if (l < st) { o.X = X + dx / l * st; o.z = z + dz / l * st; } if (l < q.rad) dar = i; });
  if (D.faza === 'vybor') {
    if (dar !== D.dar) { D.dar = dar; if (dar >= 0) D.sob.push('ryadom' + dar); else D.sob.push('otoshel'); }
    const stoit = dar >= 0 && hypot(o.vx, o.vz) < q.skor * .35; D.nal = cl(D.nal + (stoit ? dt / NALIT : -dt * 1.6)); if (dar < 0 && D.nal > .4) D.nal = .4;
    if (D.nal >= 1) { D.vybor = dar; D.nal = 0; faza(D, dar === 3 ? 'isp' : 'zhel'); return; }
  } else if (D.faza === 'isp') {
    for (const [t, s] of [[T.cepi, 'cepi'], [T.rassyp, 'rassyp'], [T.drozh, 'drozh'], [T.vnesh, 'vnesh'], [T.vnesh + SOB_VN[3][0][0], 'vzryv']]) if (t0 < t && D.T >= t) D.sob.push(s);
  } else if (D.faza === 'zhel') {
    for (const [t, s] of [[T.gasnet, 'gasnet'], [T.rasZ, 'rassyp']]) if (t0 < t && D.T >= t) D.sob.push(s);
  } else if (D.faza === 'polet') { if (t0 < T.doletel && D.T >= T.doletel) D.sob.push('nota'); }
  const dl = dlina(D);
  if (dl && D.T >= dl) { const f = SLED[D.faza]; if (D.faza === 'zhel') { D.k = konecN(); o.X = 0; o.z = q.zb; o.vx = o.vz = 0; } if (D.faza === 'kon') { o.X = 0; o.z = q.zb; o.vx = o.vz = 0; D.dar = -1; D.byl = D.vybor; D.vybor = -1; } faza(D, f); }
}

// =====================================================================
//  КАРТИНКА
// =====================================================================
let c, g, f, KX = 1, TON = 0; const SG = 4;
const P = (pts, zamk = true) => { const p = new Path2D(); pts.forEach((q, i) => { if (!i) p.moveTo(q[0], q[1]); else if (q.length === 4) p.quadraticCurveTo(...q); else p.lineTo(q[0], q[1]); }); if (zamk) p.closePath(); return p; };
const zal = (p, col) => { c.fillStyle = col; c.fill(p); if (+col.slice(4).split(',')[0] < 22) { g.fillStyle = 'rgba(0,0,0,.92)'; g.fill(p); } };
const kont = (p, col, w = 2.4) => { c.strokeStyle = col; c.lineWidth = max(w, TON) / KX; c.lineJoin = c.lineCap = 'round'; c.stroke(p); };
const lin = (pts, col, w = 2.4) => kont(P(pts, false), col, w);
const krug = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const pyatna = new Map();
const pyatno = (kl, st) => { let q = pyatna.get(kl); if (!q) { q = document.createElement('canvas'); q.width = q.height = 96; const z = q.getContext('2d', { willReadFrequently: true }), gr = z.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [u, col] of st) gr.addColorStop(u, col); z.fillStyle = gr; z.fillRect(0, 0, 96, 96); pyatna.set(kl, q); } return q; };
const svet = (x, y, r, sila, rx = 1) => { if (sila < .01) return; const a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * min(1, sila); g.drawImage(pyatno('s', [[0, 'rgba(255,0,0,1)'], [.4, 'rgba(255,0,0,.38)'], [1, 'rgba(255,0,0,0)']]), x - r * rx, y - r, 2 * r * rx, 2 * r); g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; };
const oreol = (x, y, r, col, sila = 1) => { if (sila < .02) return; const m = col.map((v) => floor(255 * v)), a = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * min(1, sila); c.drawImage(pyatno(m.join(), [[0, 1], [.3, .55], [.6, .2], [1, 0]].map(([u, k]) => [u, `rgb(${m.map((v) => floor(v * k)).join()})`])), x - r, y - r, 2 * r, 2 * r); c.globalAlpha = a; c.globalCompositeOperation = 'source-over'; };
function shtrih(p, [x0, y0, x1, y1], ang, shag, dl, ya, cvet, w = 2.2) {
  c.save(); c.clip(p); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = hypot(x1 - x0, y1 - y0) / 2;
  for (let u = -R; u < R; u += shag) for (let v = -R; v < R; v += dl) {
    const x = cx - sin(ang) * u + cos(ang) * v + r2(-dl, dl) * .3, y = cy + cos(ang) * u + sin(ang) * v + r2(-shag, shag) * .3; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const b = ya(x, y); if (b <= .03 || rnd() > .25 + b) continue; const a = ang + r2(-.12, .12), l = dl * r2(.35, .8); lin([[x - cos(a) * l, y - sin(a) * l], [x + cos(a) * l, y + sin(a) * l]], cvet(x, y, b), w * r2(.7, 1.15));
  }
  c.restore();
}

// --- карты дали: штрихи (R - свет, G - оттенок, B - жар) и тон (R - яркость, G - свечение, B - что закрывает)
const SVET5 = (n) => [n + '1', n + '2', n, n + '3', n + '4'];      // площадка, когда огонёк слева, левее середины, в середине, правее, справа
const IMENA = { pk: ['put-a', ...SVET5('pl-a'), 'put-b', 'pl-chasha'], tel: ['put-at', ...SVET5('pl-at'), 'put-bt', 'pl-chasha'] };
const KARTY = {}, MESTA = {}; let sbojKart = ''; const zaprosy = {};
const zagruzit = (e) => (zaprosy[e] ||= Promise.all([(async () => { if (KARTY.bashnya) return; const i = new Image(); i.src = new URL('./media/bashnya.png', import.meta.url); await i.decode(); KARTY.bashnya = i; })(), ...IMENA[e].flatMap((n) => [n, n + '-ton'].map(async (q) => { if (KARTY[q]) return; const i = new Image(); i.src = new URL(`./media/vershina-${q}.png`, import.meta.url); await i.decode(); KARTY[q] = i; }).concat(n.startsWith('pl-') ? [] : [(async () => { MESTA[n] = await (await fetch(new URL(`./media/vershina-${n}.json`, import.meta.url))).json(); })()]))]).then(() => { zaprosy[e].est = true; }, (err) => { sbojKart = 'карты вершины: ' + err; }));

const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uA, uB, uC; uniform vec2 uGrid, uGs;
uniform vec4 uZl;            // злодей: откуда рассыпается (точки), насколько широк, сколько осталось
uniform float uTma;
uniform vec4 uOko;           // Глаз: середина и полуоси в точках. Свечение на нём складывается с ним, а не закрывает
layout(location=0) out uvec4 oP;
float hash(vec2 p){ vec3 v=fract(p.xyx*.1031); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z); }
void main(){
  ivec2 q=ivec2(gl_FragCoord.xy); int m=0; vec3 s=vec3(0.); float n=0., sv=0.;
  for(int k=0;k<8;k++){
    ivec2 gp=ivec2(2*q.x+(k&1),int(uGrid.y)-4*(q.y+1)+(k>>1)); vec4 a=texelFetch(uA,gp,0), b=texelFetch(uB,gp,0);
    float z=hash(vec2(gp)+vec2(31.7,8.3)), gl=texture(uC,(vec2(gp)+.5)*uGs).r*uTma;
    bool on=b.g>.5 ? a.r>.04 : a.r>.05+.80*hash(vec2(gp));
    if(b.r>.5&&z>clamp(uZl.w*2.4-1.4*distance(vec2(gp),uZl.xy)/uZl.z,0.,1.)) on=false;
    if(z>uTma*1.001) on=false;
    if(on){ m|=1<<k; n+=1.; s+=a.rgb; }
    sv+=gl;
  }
  s/=max(1.,n); sv/=8.;
  if(m==0&&sv<.012){ oP=uvec4(0u); return; }          // пусто - виден Глаз из ядра
  if(m==0&&length((vec2(2*q.x+1,int(uGrid.y)-4*q.y-2)-uOko.xy)/uOko.zw)<1.){ oP=uvec4(0u,0u,uint(min(1.,sv)*255.+.5),0u); return; }
  vec4 a0=vec4(s.x,n>0.?s.y:.5,min(1.,sv+.10*s.x*n/8.),1.), a1=vec4(float(m)/255.,0.,n>0.?s.z:.6,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5)|(uvec4(clamp(a1,0.,1.)*255.+.5)<<8u);
}`;
// второй проход: только свечение, прибавляется к тому, что уже нарисовало ядро
const SVET_FS = `#version 300 es
precision highp float; precision highp int;
uniform highp usampler2D uP; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ uvec4 p=texelFetch(uP,ivec2(gl_FragCoord.xy),0); if((p.w&255u)!=0u||p.z==0u) discard; o0=vec4(0.,0.,float(p.z&255u)/255.,0.); o1=vec4(0.); }`;
let sb;
export function progret(gl) {
  if (!sb || sb.gl !== gl) {
    ZLODEJ.zagruzit(); const e = innerWidth < innerHeight * .8 ? 'tel' : 'pk'; zagruzit(e);
    const S = sb = sloi(gl, FS, ['uA', 'uB', 'uC', 'uGs', 'uGrid', 'uZl', 'uTma', 'uOko']), p = S.proveren, sv = S.sv = sloi(gl, SVET_FS, ['uP'], SVET_FS);
    S.proveren = () => { if (sbojKart) S.oshibka ||= sbojKart; const est = p(), est2 = sv.proveren(); if (sv.oshibka) S.oshibka ||= sv.oshibka; return !!ZLODEJ.KARTY.est && est && est2; };
    gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  }
  return sb;
}

// меры кадра - как в макете: ПК 1600 на 900, телефон 780 на 1688. Глаз: [x, y, размер] на виде, при злодее и в полёте
const MER = {
  pk: { W: 1600, H: 900, vys: 136, zl: [800, 320, .46, 800], oko: { vid: [800, 112, 150], zlo: [800, 66, 96], polet: [800, 186, 240] }, dar: [.80, .66, .66], blik: [158, 150, 150, 17], luch: [430, 1], dal: ['put-a', 'pl-a', 'put-b'], predel: 585, og: [800, 706, 1.4], bs: { y: 772, h: 520, oko: [118, 120] },
    k0: { Y: 612, A: 250, v: 96, gx: .15, h: 830 }, k1: { y0: 452, y1: 672, dl: 1.18 }, k2: { Yh: 470, Y: 712, rx: 430, ry: 158, v: 88, s: 52, h: 620, sh: .19 } },
  tel: { W: 780, H: 1688, vys: 178, zl: [390, 640, .62, 760], oko: { vid: [390, 380, 240], zlo: [390, 232, 140], polet: [390, 420, 300] }, dar: [.72, .56, .56], blik: [116, 108, 88, 13], luch: [800, 1.5], dal: ['put-at', 'pl-at', 'put-bt'], predel: 940, og: [390, 1290, 1.7], bs: { y: 1290, h: 690, oko: [390, 190] },
    k0: { Y: 1130, A: 170, v: 130, gx: .19, h: 1010 }, k1: { y0: 800, y1: 1120, dl: 1.12 }, k2: { Yh: 860, Y: 1230, rx: 300, ry: 210, v: 118, s: 74, h: 640, sh: .25 } },
};

export function sozdat(G, iz) {
  const { zv } = iz, touch = matchMedia('(pointer:coarse)').matches;
  const st = { uroven: 0, faza: 'podem', konec: false, T: 0, ms: 0, oshibka: '' };
  let D, L = null, M = MER.pk, e_ = 'pk', akt = true, k = 1, X0 = 0, Y0 = 0, sm = 0, t0 = 0, chast = [], tryas = 0, vsp = 0, hint = {}, zev = 0, tma = 0, iskT = 0;
  const ogney = cl(iz.ogney ?? 12, 0, 12), EGO = new Set(RECH.map((r) => r[2]));
  const pod = (msg, sek) => iz.podpis(msg, sek, D.tel ? .955 : .945);
  const odin = (im, msg, sek) => { if (!hint[im]) { hint[im] = true; pod(msg, sek); } };

  // --- управление: стрелки или WASD; палец - куда идти
  const kl = new Set(), pal = [];
  const KEYS = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
  const kd = (e) => { if (!akt || e.ctrlKey || e.metaKey || e.altKey || !KEYS[e.code] || e.target.closest?.('#razrab input')) return; e.preventDefault(); e.stopPropagation(); kl.add(e.code); };
  const ku = (e) => { if (kl.delete(e.code)) { e.preventDefault(); e.stopPropagation(); } };
  const pd = (e) => { if (!akt || e.target.closest('#ask,#snd,#razrab,#zagruzka,button')) return; pal.push({ id: e.pointerId, x: e.clientX, y: e.clientY }); };
  const pm = (e) => { const p = pal.find((q) => q.id === e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; } };
  const pu = (e) => { const i = pal.findIndex((q) => q.id === e.pointerId); if (i >= 0) pal.splice(i, 1); };
  const blur = () => { kl.clear(); pal.length = 0; }, cm = (e) => { if (akt && !e.target.closest('#razrab')) e.preventDefault(); };
  const SL = [['keydown', kd], ['keyup', ku], ['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['contextmenu', cm], ['blur', (e) => { if (e.target === window) blur(); }]];
  const napr = () => {
    let x = 0, z = 0; for (const q of kl) { x += KEYS[q][0]; z += KEYS[q][1]; } if (x || z) return { x, z };
    const p = pal.at(-1); if (!p) return null; if (D.faza === 'kon') { const m = M.k1; return { ekr: [2 * (p.x / k + X0) / M.W - 1, cl((p.y / k + Y0 - sm - m.y0) / (m.y1 - m.y0))] }; } const q = PLO[e_], [X, Z] = vMir(q, p.x / k + X0, max(q.gor + 60, p.y / k + Y0)); return { cel: [X, min(q.zc + q.R, Z)] };
  };
  const mera = () => {
    const { VW, VH } = G.view(), tel = VW < VH * .8; e_ = tel ? 'tel' : 'pk'; M = MER[e_]; if (!zaprosy[e_]) zagruzit(e_);
    // кадр заполняет экран целиком: лишнее по краям уходит за него, но не больше, чем можно отрезать без вреда дарам
    k = tel ? VW / 780 : min(max(VW / 1600, VH / 900), min(VW / 1600, VH / 900) * 1.13); const vh = VH / k; X0 = (M.W - VW / k) / 2;
    Y0 = M.H - vh > 0 ? M.H - vh : (M.H - vh) / 2; sm = Y0 > 0 ? Y0 * (tel ? .62 : .5) : 0;          // низкий экран: площадка у нижнего края, даль и Глаз опускаются к ней
    if (D) podEkran(D, tel); return tel;
  };

  const iskra = (x, y, vx, vy, T_, o = {}) => { if (chast.length < (D.faza === 'kon' ? 1100 : 420)) chast.push({ x, y, vx, vy, t: 0, T: T_, ya: 1, te: .9, he: .9, g: 0, ...o }); };
  const vspleskK = (x, y, n, v, o) => { for (let i = 0; i < n; i++) { const a = 6.283 * Math.random(), q = v * (.3 + .7 * Math.random()); iskra(x, y, q * cos(a), q * sin(a), .4 + .7 * Math.random(), o); } };
  const gde = () => vKadr(PLO[e_], D.o.X, D.o.z), blikGde = () => { const [x, y] = PLO[e_].dary[3]; return [x, y - M.blik[0]]; };
  const mestoZl = () => { const u = D.faza === 'zlo' ? ss(.2, 2.5, D.T) : 1; return [M.zl[0], M.zl[1] + sm * .8 + (1 - u) * (D.tel ? 620 : 470), M.zl[2]]; };
  const vneshT = () => (D.faza === 'isp' ? D.T - T.vnesh : -1);
  const okoGde = () => { const a = M.oko.vid, b = M.oko.zlo, u = D.faza === 'zlo' ? ss(0, 2.6, D.T) : D.faza === 'vid' || D.faza === 'podem' ? 0 : 1; if (D.faza === 'kon' || vneshT() >= 0) { const q = D.vybor, e = [M.W / 2, M.bs.oko[0] + sm, M.bs.oko[1]]; if (q === 3) return e; if (q === 1) return D.T < VNESH[1] ? e : [a[0], a[1] + sm, a[2]]; const u = D.T < VNESH[q] ? 0 : 1; return [M.W / 2 + (q ? (D.tel ? 0 : .28) : -M.k0.gx) * M.W * u, mix(e[1], (D.tel ? 420 : 150) + sm, u), mix(e[2], a[2] * .8, u)]; } if (D.faza === 'polet') { const v = ss(0, 5, D.T); return [M.oko.polet[0], M.oko.polet[1] + sm * .7 + 26 * (1 - v), M.oko.polet[2] * (.9 + .1 * v)]; } return [mix(a[0], b[0], u), mix(a[1], b[1], u) + sm, mix(a[2], b[2], u)]; };

  const MESTO = ['podem', 'vid', 'zlo', 'vybor', 'isp', 'polet', 'titry', 'kon', 'kon', 'kon'];
  const naRavnine = (u, v) => [M.W / 2 + u * M.W * (.36 + .13 * v), mix(M.k1.y0, M.k1.y1, v) + sm];      // место на равнине в «Власти»
  const gora = (x) => M.k0.Y + M.k0.A * abs(x / M.W * 2 - 1) ** 1.25 + 16 * sin(x * .013) + 9 * sin(x * .041 + 1);      // золотая гора
  function naUroven(n) {
    D = nachaloV(MESTO[n] || 'podem', mera()); hint = {}; chast = []; tryas = vsp = zev = 0; tma = 0; if (n > 6) D.vybor = n - 7; else if (n >= 4) { const q = PLO[e_]; D.vybor = D.dar = 3; D.o.X = q.md[3][0] - q.rad * .7; D.o.z = q.md[3][1] - .1; }
    Object.assign(st, { uroven: n, konec: false, T: 0, faza: D.faza }); iz.ubrat(); if (n) blur();
  }

  // --- звуки: простые тоны, пока для вершины нет записей. Последняя нота мелодии Блика (ля) звучит здесь впервые за игру
  const MEL = [329.6, 493.9, 740, 987.8, 880], shkat = (hz, dl = 1.8, gr = .06) => { zv.ton(hz, hz, dl, gr, 'triangle'); zv.ton(hz * 2, hz * 2, dl * .6, gr * .4, 'sine'); };
  const zvuk = (s) => {
    if (iz.muz?.sob(s, D)) { /* сыграла запись */ }
    else if (s === 'podem') zv.shum(2.4, 200, 2200, .10, 'bandpass', .8);
    else if (s === 'zlo') { zv.ton(41, 62, 2.4, .16, 'sawtooth'); zv.shum(2.2, 90, 380, .09); }
    else if (s === 'cepi') { zv.shum(.3, 5200, 900, .24, 'bandpass', 2); zv.ton(820, 200, .3, .08, 'square'); zv.udar(); }
    else if (s === 'rassyp') zv.shum(3.4, 2400, 160, .16);
    else if (s === 'drozh') { zv.ton(38, 30, 3.6, .3, 'sawtooth'); zv.shum(3.6, 60, 260, .3); }
    else if (s === 'polet') { zv.udar(); zv.shum(6, 180, 900, .12, 'bandpass', .6); }
    else if (s === 'nota') MEL.forEach((hz, i) => setTimeout(() => { if (akt && D.faza === 'polet') shkat(hz, i === 4 ? 4.5 : 1.8, i === 4 ? .10 : .055); }, i * 520));
    else if (s.startsWith('ryadom')) zv.ton(520, 780, .25, .05, 'triangle');
    else if (s === 'sobir') { zv.shum(SBOR, 300, 5200, .10, 'bandpass', 1.2); zv.ton(220, 660, SBOR, .05, 'triangle'); }
    else if (s === 'korona') zv.ton(660, 640, 1.8, .07, 'triangle');
    else if (s === 'gasnet') zv.ton(880, 220, 2.6, .05, 'sine');
    else if (s === 'pojman') { zv.vspyh?.(); zv.ton(440, 90, .8, .08, 'triangle'); }
    else if (s === 'isp' || s === 'zhel') { zv.ton(330, 990, 1.1, .10, 'triangle'); zv.shum(.9, 400, 2600, .14); }
    if (s.startsWith('rech')) { const r = RECH[+s.slice(4)]; pod(r[2], r[3]); if (r[0] === 'dary' && +s.slice(4) < 9) { vsp = .8; } if (r[0] === 'kon1' && r[1] > 6 && r[1] < 7) hint.luch = false; }
    else if (s === 'vid') odin('vid', 'VII. Вершина', 2.2);
    else if (s === 'vybor') { iz.ubrat(); chast = []; if (D.byl >= 0) pod('Это и было твоё желание?', 3.2); else pod(touch ? 'Подойди к дару и постой - отдай ему пламя.' : 'Подойди к дару и постой рядом - отдай ему пламя.', 4.5); }
    else if (s.startsWith('ryadom')) pod(DARY[+s[6]][1] + '.', 3);
    else if (s === 'cepi') { const [x, y] = blikGde(); tryas = 9; vsp = 1; vspleskK(x, y, 60, 420, { te: .1, he: .2 }); }
    else if (s === 'zhel') { vsp = 1; iz.ubrat(); }
    else if (s === 'kon') { iz.ubrat(); chast = []; tryas = D.vybor === 1 ? 5 : 0; }
    else if (s === 'zolot') vsp = .5;
    else if (s === 'rushit') { tryas = D.vybor ? 9 : 4; vsp = .5; }
    else if (s === 'lavina') tryas = 8;
    else if (s === 'zaval') { tryas = 16; vsp = .8; }
    else if (s === 'treshch') tryas = 6;
    else if (s === 'zamerlo') tryas = 0;
    else if (s === 'kolco') { tryas = 7; vsp = 1; }
    else if (s === 'vstal') { tryas = 8; vsp = .5; }
    else if (s === 'vnesh') { iz.ubrat(); chast = []; tryas = 5; }
    else if (s === 'vzryv') { tryas = 14; vsp = 1; }
    else if (s === 'korona') { tryas = 1.5; vsp = 1; const [x, y] = golova(); vspleskK(x, y - 20, 34, 170, { te: .1, he: .6, g: -50 }); }
    else if (s === 'pojman') { vsp = 1; const b = D.k.b, [x, y] = naRavnine(b.u, b.v); vspleskK(x, y - 14, 40, 150, { te: .7, he: .8, g: -60 }); pod('Я замечаю всё, что светит.', 3.4); }
    else if (s === 'ushyol') pod('Однажды он дойдёт и до тебя.', 3.4);
    else if (s === 'rassyp') { tryas = 3; }
    else if (s === 'drozh') tryas = 14;
    else if (s === 'polet') { iz.ubrat(); chast = []; tryas = 12; }
    else if (s === 'nota') { vsp = 1; const [x, y] = okoGde(); vspleskK(x, y, 70, 330, { te: .1, he: .3 }); }
    else if (s === 'titry') iz.ubrat();
    else if (s === 'vse') { st.konec = true; iz.konec(); }
  };
  // во «Власти» корона собирается на пламени: где у огонька голова
  const golova = () => { const [x, y, m] = gde(); return [x, y - M.vys * m * M.k1.dl * .47]; }, rassypT = () => (D.faza === 'isp' ? T.rassyp : D.faza === 'zhel' ? T.rasZ : 1e9);
  const govorit = (dt) => { let z = .12; const S = G.say; if (S && EGO.has(S.text) && S.shown > 0 && S.shown < S.text.length) { const q = S.text[S.shown - 1].toLowerCase(); z = 'аоэя'.includes(q) ? .62 : 'уыеёию'.includes(q) ? .42 : /[а-я]/.test(q) ? .2 : .08; } zev += (z - zev) * (1 - exp(-dt * (z > zev ? 24 : 13))); };

  const shag = (dt, t) => {
    if (!akt || dt <= 0 || st.konec) return; dt = min(.085, dt); t0 = t; mera(); if (!zaprosy[e_]?.est) return;
    shagV(D, dt, napr()); st.T = D.T; st.faza = D.faza; st.uroven = max(0, MESTO.indexOf(D.faza === 'dary' ? 'zlo' : D.faza === 'zhel' ? 'vybor' : D.faza)) + (D.faza === 'kon' ? D.vybor : 0);
    for (const s of [...D.sob]) { zvuk(s); if (st.konec) return; }
    vsp *= exp(-dt * 3); tryas *= exp(-dt * (D.faza === 'isp' && D.T > T.drozh ? .25 : 7)); govorit(dt);
    const [x, y, m] = gde();
    if (D.faza === 'vybor' && D.nal > .03 && D.dar >= 0) { const [gx, gy] = D.dar === 3 ? blikGde() : [PLO[e_].dary[D.dar][0], PLO[e_].dary[D.dar][1] - 180 * M.dar[min(2, D.dar)]]; for (let i = 0; i < 3; i++) { const T_ = .45 + .3 * Math.random(), a = x + r2(-12, 12), b = y - M.vys * m * .5; iskra(a, b, (gx - a) / T_ + r2(-40, 40), (gy - b) / T_ - 90, T_, { te: .5, g: 180 }); } }
    if (t > iskT && ['vid', 'zlo', 'dary', 'vybor'].includes(D.faza)) { iskT = t + .08; iskra(x + r2(-10, 10), y - M.vys * m, r2(-14, 14) - D.o.vx * 16, r2(-70, -30), .5 + .5 * Math.random()); }
    if (D.T > rassypT() && D.T < rassypT() + 3.6) { const [zx, zy, s] = mestoZl(), u = 1 - (D.T - rassypT()) / 3.6; for (let i = 0; i < 5; i++) { const a = r2(0, 6.28), r = 520 * s * u * Math.sqrt(rnd()); iskra(zx + r * cos(a), zy + 180 * s + r * sin(a), r2(-26, 60), r2(-20, 60), 1 + 1.4 * rnd(), { te: rnd() < .4 ? .2 : 1, he: .3, g: 120 }); } }
    // исполняет желание: золото сыплется из чаши, огни встают из неё столбом
    if (D.faza === 'zhel' && D.T > .8 && D.T < T.rasZ && D.vybor !== 1) { const [a, b] = PLO[e_].dary[D.vybor], s = M.dar[D.vybor], X = a + r2(-80, 80) * s, Y = b - 190 * s; if (D.vybor) iskra(X, Y, r2(-30, 30), r2(-260, -90), .6 + .9 * rnd(), { te: .7 }); else for (let i = 0; i < 2; i++) iskra(X, Y, r2(-120, 120), r2(-190, -40), .8 + .6 * rnd(), { te: .15, he: 1, g: 620 }); }
    if (D.faza === 'kon' && D.vybor === 1 && D.k.b.st === 2 && D.k.b.t < 1.2) { const [bx, by] = naRavnine(D.k.b.u, D.k.b.v); iskra(bx + r2(-6, 6), by - 10, r2(-14, 14), r2(-70, -25), .8 + rnd(), { te: .8 }); }
    if (D.faza === 'polet' && chast.length < 260) for (let i = 0; i < 2; i++) { const a = r2(-1, 1) * .3, l = r2(.2, 1); iskra(M.og[0] + a * M.luch[0] * l * 1.4, okoGde()[1] + M.luch[0] * l * 1.1, a * 60, r2(20, 120), .4 + .6 * rnd(), { te: .2, he: .3 }); }
    for (const p of chast) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.2 * dt; } chast = chast.filter((p) => p.t < p.T);
  };

  // --- заготовки под сетку точек
  let nx = 0, ny = 0, kx = 1, ky = 1; const holst = (w, h, alpha = true, chitat = true) => { const q = document.createElement('canvas'); q.width = max(1, w); q.height = max(1, h); return q.getContext('2d', { alpha, willReadFrequently: chitat }); };
  const osnA = holst(1, 1, false, false), osnB = holst(1, 1, false, false), osnG = holst(1, 1, false, false);
  // слой: цвет, свечение (в четверть), метки. Прозрачный, если prozr. Рисуется в мерах кадра
  const sloj = (prozr, ris, ox = X0, oy = Y0, w = nx, h = ny) => {
    const a = holst(w, h, true, false), b = holst(ceil(w / SG), ceil(h / SG), true, false), m = holst(w, h, true, false), s = [c, g, f, KX, TON]; [c, g, f, KX, TON] = [a, b, m, 1, 0];
    if (!prozr) for (const q of [a, b, m]) { q.fillStyle = '#000'; q.fillRect(0, 0, q.canvas.width, q.canvas.height); }
    a.setTransform(kx, 0, 0, ky, -ox * kx, -oy * ky); b.setTransform(kx / SG, 0, 0, ky / SG, -ox * kx / SG, -oy * ky / SG); m.setTransform(kx, 0, 0, ky, -ox * kx, -oy * ky);
    ris(); [c, g, f, KX, TON] = s; return { a: a.canvas, b: b.canvas, m: m.canvas, w, h, q: [a, b, m] };
  };
  const dopis = (l, ris) => { const s = [c, g, f, KX, TON]; [c, g, f, KX, TON] = [...l.q, 1, 0]; ris(); [c, g, f, KX, TON] = s; };
  const tochkami = (ris) => { for (const q of [c, g, f]) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = q === g; } ris(); for (const q of [c, g, f]) q.restore(); };
  const poloz = (l, dx = 0, dy = 0, al = 1) => { if (al <= .004) return; const X = round(dx * kx), Y = round(dy * ky); tochkami(() => { for (const [q, i, m] of [[c, l.a, 1], [g, l.b, SG], [f, l.m, 1]]) { q.globalAlpha = al; q.drawImage(i, X / m, Y / m); } }); };
  // --- осыпь: монета, которая легла, печатается в слой один раз и больше не двигается; пока катится - рисуется отдельно
  // лист монет: строка - размер (0 - горсть издалека), в ней 8 видов по 5 яркостей; под каждой чёрная подложка, чтобы закрыть то, что ниже
  const LM = { w: 18, h: 14, V: 8, B: [.30, .48, .66, .84, 1.02], R: [0, 5.4, 6.8, 8.4, 10.5, 5.4, 6.8] }, DK = 1 / 30;
  const listMonet = () => {
    const a = holst(LM.w * LM.V * 5, LM.h * LM.R.length), m = holst(a.canvas.width, a.canvas.height); a.fillStyle = m.fillStyle = '#000';
    LM.R.forEach((R, s) => { for (let v = 0; v < LM.V; v++) { const u = v / LM.V * PI, vid = .30 + .55 * abs(cos(u * 1.7 + .3)), nk = .9 * sin(v * 2.4), tk = [0, 1, 2].map(() => [floor(r2(-2, 2)), floor(r2(-1.4, 1.6)), rnd() < .45 ? 2 : 1]); LM.B.forEach((sv, b) => { const X = (v * 5 + b + .5) * LM.w, Y = (s + .5) * LM.h, cvet = cv(sv, .18 + .42 * (1 - sv), 1);
      if (!s) { a.fillStyle = '#000'; for (const q of [a, m]) q.fillRect(X - 2, Y - 1, 5, 3); a.fillStyle = cvet; tk.forEach(([x, y, w], j) => { if (j < 1 + b * .6) a.fillRect(X + x, Y + y, w, 1); }); return; }
      const el = (q, r) => { q.beginPath(); q.ellipse(X, Y, r * kx, max(.5, r * vid * ky), nk, 0, 7); }; a.fillStyle = '#000'; for (const q of [a, m]) { el(q, R + (s > 4 ? 1 : 3)); q.fill(); } a.fillStyle = cvet; el(a, R); a.fill(); if (vid > .5) { a.strokeStyle = cv(sv * .30, .9, .8); a.lineWidth = .8; el(a, R * .52); a.stroke(); } }); } });
    return { a: a.canvas, m: m.canvas };
  };
  const moneta = (l, x, y, s, v, b) => { const X = (v * 5 + b) * LM.w, Y = s * LM.h, a = round((x - X0) * kx) - LM.w / 2, e = round((y - Y0) * ky) - LM.h / 2; c.drawImage(l.a, X, Y, LM.w, LM.h, a, e, LM.w, LM.h); f.drawImage(l.m, X, Y, LM.w, LM.h, a, e, LM.w, LM.h); };
  // x0, z0 - угол сетки, kz - насколько глубина опускает точку на экране, zem(x) - земля при z = 0, ko - с этого ряда монеты ближе огонька; ist - откуда сыплется, yark - свет, kl - размер
  const osyp = ({ x0, z0 = 0, n, m, d, kz, zem, ko = 0, mel, obryv, raz = 3, ist, yark, kl, skor = 1 }) => {
    const Z = Float32Array.from({ length: n }, (_, i) => zem(x0 + i * d)), kray = new Float32Array(n), pered = new Float32Array(n), blizh = new Float32Array(n * m), l = L.monety ||= listMonet(); let K;
    const Q = { t: 0, kat: [], sl: [0, 1].map((i) => (i || ko ? sloj(true, () => {}) : null)), kray, d, x0, xo: M.W / 2,
      snachala() { K = Q.K = kucha(n, m, d, { dno: (i) => -Z[i], mel, obryv }); Q.t = 0; Q.kat = []; Q.nov = {}; for (const s of Q.sl) if (s) for (const q of s.q) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, q.canvas.width, q.canvas.height); q.restore(); } krai(); },
      dob: (x, z, v) => K.dob((x - x0) / d, (z - z0) / d, v),
      kl: (x, z) => cl(round((z - z0) / d), 0, m - 1) * n + cl(round((x - x0) / d), 0, n - 1),
      vys: (x, z) => { const u = cl((x - x0) / d, 0, n - 1.001), i = floor(u), k = cl(round((z - z0) / d), 0, m - 1) * n; return mix(K.h[k + i], K.h[k + i + 1], u - i); },
      y: (x, z) => zem(x) + z * kz - Q.vys(x, z),
      verhu: (x, A = kray) => { const u = cl((x - x0) / d, 0, n - 1.001), i = floor(u); return mix(A[i], A[i + 1], u - i); },
      // досыпать до мгновения u; время пошло назад - насыпать заново
      do_(u) { if (!K || u < Q.t - .3) Q.snachala(); while (Q.t + DK <= u) { ist(Q.t, Q); K.shag(raz); krai(); pechat(); Q.t += DK; } },
      katit(dt) {
        const g_ = 1500 * skor; for (const p of Q.kat) { p.t += dt; const i = cl(round((p.x - x0) / d), 1, n - 2), k = cl(round((p.z - z0) / d), 0, m - 1), q = k * n + i, a = (K.e[q + 1] - K.e[q - 1]) / (2 * d), b = m < 2 ? 0 : (K.e[min(m - 1, k + 1) * n + i] - K.e[max(0, k - 1) * n + i]) / (2 * d); p.vx += (-a * g_ - p.vx * 3) * dt; p.vz += (-b * g_ - p.vz * 3) * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.v = hypot(p.vx, p.vz); }
        Q.kat = Q.kat.filter((p) => p.t < p.T && (p.t < .2 || p.v > 26 * skor) && p.z > z0 - d / 2 && p.z < z0 + m * d && p.x > x0 && p.x < x0 + n * d);      // укатилась за край сетки - её не видно
      },
      // катящиеся: подскакивают и переворачиваются; za - те, что дальше огонька
      kati(za, dy) { tochkami(() => { for (const p of Q.kat) { const k = round((p.z - z0) / d); if ((k < ko) !== za) continue; const y = Q.y(p.x, p.z); if (y > blizh[Q.kl(p.x, p.z)] + 2) continue; const hop = p.h * abs(sin(p.t * p.w)) * min(1, p.v / 160); moneta(l, p.x, y - 3 - hop + dy, p.s, floor(p.t * 17 + p.f) % LM.V, p.f > 5 ? 4 : 3); } }); },
      // слой: 0 - за огоньком, 1 - перед ним. Обрезан по кромке: сползшая сверху монета не висит в воздухе
      polozh(i, dx, dy) { const A = i ? (ko ? pered : kray) : kray, p = [[x0 - 40, M.H + 60]]; for (let j = 0; j < n; j++) p.push([x0 + j * d, A[j] + dy - 5]); p.push([x0 + n * d + 40, M.H + 60]); const q = P(p); if (!i || !ko) { const r = []; for (let j = 0; j < n; j++) r.push([x0 + j * d, A[j] + dy]); for (let j = n - 1; j >= 0; j--) r.push([x0 + j * d, Q.podoshva(j) + dy]); g.fillStyle = 'rgba(0,0,0,.88)'; g.fill(P(r)); } for (const v of [c, f]) { v.save(); v.clip(q); } poloz(Q.sl[i], dx, dy); for (const v of [c, f]) v.restore(); },
      podoshva(j) { for (let k = m - 1; k >= 0; k--) if (K.h[k * n + j] > 1) return Z[j] + (z0 + k * d) * kz; return kray[j]; } };
    const krai = () => { for (let i = 0; i < n; i++) { let v = 1e9; pered[i] = 1e9; for (let k = m - 1; k >= 0; k--) { const q = k * n + i; blizh[q] = v; if (K.h[q] > 1) v = min(v, Z[i] + (z0 + k * d) * kz - K.h[q]); if (k === ko) pered[i] = v; } kray[i] = min(v, Z[i] + 10); pered[i] = min(pered[i], 1e4); } };
    const pechat = () => {
      const sl = K.sl; for (const [i, s] of Q.sl.entries()) if (s) dopis(s, () => tochkami(() => { for (const q of K.novye) { const k = floor(q / n), i_ = q - k * n; if ((k >= ko ? 1 : 0) !== i) continue; const x = x0 + (i_ + sl() - .5) * d, z = z0 + (k + sl() - .5) * d, y = Z[i_] + (z0 + k * d) * kz - K.h[q]; if (y > blizh[q] + 3) continue; const a = i_ && i_ < n - 1 ? (K.e[q + 1] - K.e[q - 1]) / (2 * d) : 0, b = (K.e[min(m - 1, k + 1) * n + i_] - K.e[max(0, k - 1) * n + i_]) / (2 * d); moneta(l, x, y + (z - z0 - k * d) * kz, kl(x, z), floor(sl() * LM.V), cl(round((yark(x, z, y, a, b, Q) * (.72 + .5 * sl()) - .30) / .18), 0, 4)); } }));
      for (const q of K.novye) if (K.pot[q] > 1.5 && Q.kat.length < 460 && sl() < .30) { const k = floor(q / n), i_ = q - k * n; Q.kat.push({ x: x0 + (i_ + sl() - .5) * d, z: z0 + (k + sl() - .5) * d, vx: 0, vz: 0, v: 0, t: 0, T: .5 + 1.0 * sl(), w: 9 + 9 * sl(), h: (3 + 9 * sl()) * skor, f: 8 * sl(), s: kl(0, z0 + k * d) }); }
    };
    Q.snachala(); return Q;
  };
  const pixeli = (im, w, h, zerk) => { const q = holst(w, h); q.imageSmoothingQuality = 'high'; if (zerk) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(im, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
  // рассеивание ошибки: точки складываются в штрихи карты. По частям (yield) - чтобы большая карта не останавливала кадр; karta - вся сразу
  const karta = (...a) => { const q = kartaPo(...a); for (;;) { const r = q.next(); if (r.done) return r.value; } };
  function* kartaPo(n, x, y, w0, h0, ya = 1, zerk = false) {
    const w = round(w0 * kx), h = round(h0 * ky), A = pixeli(KARTY[n], w, h, zerk); yield; const Q = pixeli(KARTY[n + '-ton'], w, h, zerk); yield; const chast_ = ceil(h / 6), v = new Float32Array(w * h), I = new ImageData(w, h), Z = new ImageData(w, h), N = new ImageData(w, h), pl = n.startsWith('pl');
    for (let j = 0; j < h; j++) { if (j % chast_ === chast_ - 1) yield; for (let i = 0; i < w; i++) { const a = (at, bt) => A[4 * (cl(j + bt, 0, h - 1) * w + cl(i + at, 0, w - 1))], z = a(0, 0); v[j * w + i] = cl((z + .8 * (z - (a(-1, 0) + a(1, 0) + a(0, -1) + a(0, 1)) / 4)) / 255 * 1.12); } }
    for (let j = 0; j < h; j++) { if (j % chast_ === chast_ - 1) yield; for (let i = 0; i < w; i++) {
      const q = j * w + i, on = v[q] > .5 ? 1 : 0, e = (v[q] - on) * .92; if (i < w - 1) v[q + 1] += e * .42; if (j < h - 1) { if (i) v[q + w - 1] += e * .18; v[q + w] += e * .30; if (i < w - 1) v[q + w + 1] += e * .06; }
      const al = pl ? Q[4 * q + 2] : 255; I.data[4 * q + 3] = N.data[4 * q + 3] = on ? 255 : al; Z.data[4 * q + 3] = on ? 255 : al; Z.data[4 * q] = Q[4 * q + 1] * ya * .8;
      if (on) { I.data[4 * q] = 255 * ya * (.30 + .70 * (Q[4 * q] / 255) ** .8); I.data[4 * q + 1] = A[4 * q + 1]; I.data[4 * q + 2] = A[4 * q + 2]; N.data[4 * q + 1] = 255; }
    } } yield;
    const T_ = c.getTransform(), X = round(x * T_.a + T_.e), Y = round(y * T_.d + T_.f), [a, b, m] = [I, Z, N].map((d) => { const q = holst(w, h); q.putImageData(d, 0, 0); return q.canvas; });
    tochkami(() => { c.drawImage(a, X, Y); f.drawImage(m, X, Y); g.imageSmoothingQuality = 'high'; g.drawImage(b, X / SG, Y / SG, w / SG, h / SG); }); return { I, w, h, X, Y };
  }
  // паутина в пещере неподвижна - запекаем в даль
  const pautinaV = (n, ya) => {
    const [px, py, s] = MESTA[n].pesch, C = [px, py - 34 * s]; for (let i = 0; i < 9; i++) { const a = PI * (1.04 + i / 8 * .92); lin([C, [C[0] + cos(a) * 50 * s, C[1] + sin(a) * 50 * s]], cv(.95 * ya, .04, 0), 2); }
    for (const r of [14, 26, 38, 49]) for (let i = 0; i < 8; i++) { const a = PI * (1.04 + i / 8 * .92), b = a + PI * .115, q = (a + b) / 2; lin([[C[0] + cos(a) * r * s, C[1] + sin(a) * r * s], [C[0] + cos(q) * r * .86 * s, C[1] + sin(q) * r * .86 * s, C[0] + cos(b) * r * s, C[1] + sin(b) * r * s]], cv(.85 * ya, .04, 0), 1.8); } svet(C[0], C[1] - 20 * s, 70 * s, .22 * ya);
  };
  // злодей: из рисунка, ослабший - края осыпаются (slab), горит только средний зубец
  const { KARTY: ZK, ROT, VERH, SGIB, HOD, POZ, ZUB, POR } = ZLODEJ;
  const zlodejT = (s, gor, slab = .35) => {
    const w = round(2320 * s * kx), h = round(1439 * s * ky), A = pixeli(ZK.lico, w, h), Q = pixeli(ZK.maska, w, h), v = new Float32Array(w * h), I = new ImageData(w, h), Z = new ImageData(w, h), N = new ImageData(w, h), gas = new Set(POR.slice(0, 7 - gor)), shir = M.zl[3]; zr = 7;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (x, y) => A[4 * (cl(y, 0, h - 1) * w + cl(x, 0, w - 1))], z = a(i, j); v[j * w + i] = cl((z + .9 * (z - (a(i - 1, j) + a(i + 1, j) + a(i, j - 1) + a(i, j + 1)) / 4)) / 255 * 1.55); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = j * w + i, X = i / w * 2320 - 620, Y = j / h * 1439, u = ss(520, 1150, X + .35 * (Y - 500)); let yar = 1, t = A[4 * n + 1], z = A[4 * n + 2], q_ = 1 - ss(.78 * shir, shir, abs(X - 566));
      if (t < 130 && Y < 296 + 22 * (1 - ((X - 560) / 178) ** 2)) { let q = 0; while (q < 6 && X > ZUB[q + 1]) q++; if (gas.has(q)) { v[n] *= .86; yar = .46; t = 255; z = 20; } }
      if (rnd() < slab * u) v[n] = 0; v[n] *= 1 - .25 * slab; q_ *= 1 - .5 * u; v[n] *= q_;
      const on = v[n] > .5 - .10 * (rnd() - .5) ? 1 : 0, e = v[n] - on; if (i < w - 1) v[n + 1] += e * .42; if (j < h - 1) { if (i) v[n + w - 1] += e * .18; v[n + w] += e * .30; if (i < w - 1) v[n + w + 1] += e * .06; }
      const m = Q[4 * n] * q_, glz = min(hypot(X - 483, Y - 467), hypot(X - 654, Y - 467)) < 27, l = yar * cl(.72 + .48 * A[4 * n] / 255), da = on && !glz && l > .05 + .8 * rnd();
      I.data.set(da ? [255 * l, t, z, 255] : [0, 0, 0, m], 4 * n); Z.data.set(da ? [255, 255, 0, 255] : [0, 0, 0, m], 4 * n); N.data[4 * n + 3] = .94 * m;
    }
    const [a, m, b] = [I, Z, N].map((d) => { const q = holst(w, h); q.putImageData(d, 0, 0); return q.canvas; }), t = holst(ceil(w / SG), ceil(h / SG)); t.drawImage(b, 0, 0, w / SG, h / SG); return { a, b: t.canvas, m, s };
  };
  const rty = {}, rot = (s, p) => {      // рот: 0 - закрыт, POZ - распахнут, как на рисунке (то же, что в boj.js)
    if (rty[p]) return rty[p]; const S = HOD * (1 - p / POZ), X = round((ROT[0] + 620) * s * kx), Y = round(ROT[1] * s * ky), w = round(ROT[2] * s * kx), h = round(ROT[3] * s * ky), q = holst(w, h); zr = 7;
    q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.imageSmoothingQuality = 'high'; q.setTransform(s * kx, 0, 0, s * ky, 620 * s * kx - X, -Y); const kus = (i, ya, yb, da, db) => q.drawImage(i, (ROT[0] + 620) / 2, ya / 2, ROT[2] / 2, (yb - ya) / 2, ROT[0], da, ROT[2], db - da);
    q.save(); q.beginPath(); q.rect(ROT[0], 669, ROT[2], 300); q.clip(); kus(ZK.yaz, 660, 780, 660 - S, 780 - S); q.restore(); kus(ZK.chel, VERH, SGIB, VERH, SGIB - S); kus(ZK.chel, SGIB, 880, SGIB - S, 880 - S);
    const A = q.getImageData(0, 0, w, h).data, v = new Float32Array(w * h), I = new ImageData(w, h), Z = new ImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = cl(A[4 * (j * w + i)] / 255 * 1.5);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, on = v[n] > .5 - .10 * (rnd() - .5) ? 1 : 0, e = v[n] - on; if (i < w - 1) v[n + 1] += e * .42; if (j < h - 1) { if (i) v[n + w - 1] += e * .18; v[n + w] += e * .30; if (i < w - 1) v[n + w + 1] += e * .06; } const l = cl(.72 + .48 * A[4 * n] / 255); if (on && l > .05 + .8 * rnd()) { I.data.set([255 * l, A[4 * n + 1], A[4 * n + 2], 255], 4 * n); Z.data.set([255, 255, 0, 255], 4 * n); } }
    const [a, m] = [I, Z].map((d) => { const z = holst(w, h); z.putImageData(d, 0, 0); return z.canvas; }); return (rty[p] = { a, m, X, Y });
  };
  // глыба башни: повёрнутый брус, грани освещены от середины кадра
  const glyba = (x, y, q, cx, cy) => {
    const [a, b, d] = [r2(0, 6), r2(0, 6), r2(0, 6)], S = [q * r2(.8, 1.15), q * r2(.55, .8), q * r2(.6, .9)], vr = ([u, v, w]) => { [u, v] = [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)]; [v, w] = [v * cos(b) - w * sin(b), v * sin(b) + w * cos(b)]; [u, w] = [u * cos(d) + w * sin(d), -u * sin(d) + w * cos(d)]; return [u, v, w]; }, sr = hypot(cx - x, cy - y) + 1, l = [(cx - x) / sr * .8, (cy - y) / sr * .8, .45];
    for (const o of [0, 1, 2]) for (const zn of [-1, 1]) {
      const n0 = [0, 0, 0]; n0[o] = zn; const N = vr(n0); if (N[2] <= .02) continue; const [i, j] = [(o + 1) % 3, (o + 2) % 3], p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const t = [0, 0, 0]; t[o] = zn * S[o]; t[i] = u * S[i]; t[j] = v * S[j]; const e = vr(t); return [q * 1.6 + e[0], q * 1.6 + e[1]]; }), p0 = P(p), sv = cl(.10 + .95 * max(0, N[0] * l[0] + N[1] * l[1] + N[2] * l[2])), xs = p.map((t) => t[0]), ys = p.map((t) => t[1]);
      zal(p0, cv(.02)); shtrih(p0, [min(...xs), min(...ys), max(...xs), max(...ys)], atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), max(4.5, q * .075), max(10, q * .22), () => sv, (u, v, t) => cv(.35 + .65 * t, .85, .30), 2.2); kont(p0, cv(.55 + .45 * sv, .6, .30), 2.4);
    }
  };
  const GLYBY = [[330, 246, 15], [412, 420, 13], [1246, 236, 16], [1180, 410, 12], [262, 388, 26], [1370, 402, 28], [500, 330, 9], [1108, 320, 9], [96, 262, 34], [1520, 214, 36], [372, 600, 30], [1262, 628, 34], [180, 540, 62], [1470, 566, 70], [70, 790, 128], [1530, 830, 138], [330, 842, 66], [1262, 868, 58]];
  const dar = (i) => {      // чаша и то, что в ней; для Блика - только пустое место, он живой
    const [x, y] = PLO[e_].dary[i], s = M.dar[i], n = DARY[i][0]; c.save(); g.save(); for (const q of [c, g]) { q.translate(x, y); q.scale(s, s); } KX = s;
    if (n === 'zoloto') for (let j = 0; j < 90; j++) { const a = r2(-1, 1), X = a * 92, Y = -166 - (1 - a * a) * 62 * rnd(); c.save(); c.translate(X, Y); c.fillStyle = cv(r2(.7, 1), .15, 1); c.beginPath(); c.ellipse(0, 0, 11, 5.5, r2(-.5, .5), 0, 7); c.fill(); c.strokeStyle = cv(.2, 1, .8); c.lineWidth = 1.6 / KX; c.stroke(); c.restore(); }
    c.restore(); g.restore(); KX = 1; karta('pl-chasha', x - 132 * s, y - 172 * s, 264 * s, 178 * s, 1, i === 2);
  };
  // корона - прямо из его рисунка (карта злодея): линии светятся, между ними тёмное золото, вокруг темно. shir - ширина обода в мерах кадра
  const koronaT = (shir) => {
    const i_ = ZK.lico, r = i_.width / 2320, s = shir / 358, K1 = 2, w0 = round(shir * kx), h0 = round(274 * s * ky), w = w0 + 2 * K1, h = h0 + 2 * K1, N = 3, q = holst(w * N, h * N), est = new Uint8Array(w * h); q.imageSmoothingQuality = 'high'; q.fillStyle = '#0f0'; q.fillRect(0, 0, w * N, h * N); q.drawImage(i_, 1000 * r, 56 * r, 358 * r, 274 * r, K1 * N, K1 * N, w0 * N, h0 * N);
    const A = q.getImageData(0, 0, w * N, h * N).data, I = new ImageData(w, h), Z = new ImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let mx = 0, nu = 0, t = 0; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const n = 4 * ((j * N + b) * w * N + i * N + a); if (A[n + 1] < 130) { nu++; if (A[n] > mx) { mx = A[n]; t = A[n + 1]; } } }
      if (nu < 4) continue; est[j * w + i] = 1; const n = 4 * (j * w + i), da = mx > 175; I.data.set(da ? [255, t, 110, 255] : [120, 190, 215, 255], n); Z.data.set([0, 255, 0, 255], n);
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (a, b) => a >= 0 && b >= 0 && a < w && b < h && est[b * w + a]; if (!est[j * w + i] && (e(i - 1, j) || e(i + 1, j) || e(i, j - 1) || e(i, j + 1) || e(i - 1, j - 1) || e(i + 1, j - 1) || e(i, j - 2) || e(i - 2, j) || e(i + 2, j))) { I.data.set([0, 0, 0, 255], 4 * (j * w + i)); Z.data.set([0, 0, 0, 255], 4 * (j * w + i)); } }
    // порядок сборки: обод от середины в стороны, потом зубцы вверх, последним - высокий средний. k - когда точка встаёт (0..1), h - её случайность
    const toch = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = 4 * (j * w + i); if (!I.data[n + 3]) continue; const v = cl(1 - (j - K1) / h0), e = abs(i + .5 - w / 2) / (w / 2), q = h1(j * 91.7 + i * 3.1); toch.push({ i, j, est: est[j * w + i], t: I.data[n + 1] / 255, b: I.data[n + 2] / 255, r: I.data[n] / 255, k: cl(.36 + .58 * v ** .7 + .16 * e * (1 - v) + .08 * (q - .5), .34, .985), h: q }); }
    const [a, m] = [I, Z].map((d) => { const z = holst(w, h); z.putImageData(d, 0, 0); return z.canvas; }), t = holst(ceil(w / SG), ceil(h / SG)); t.drawImage(m, 0, 0, w / SG, h / SG); t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgba(0,0,0,.8)'; t.fillRect(0, 0, w, h); return { a, m, b: t.canvas, w, h, shir, toch };
  };
  // x, y - середина обода снизу
  const korona = (q, x, y, al = 1, sila = 1) => {
    if (!q || al <= .02) return; const X = round((x - X0) * kx - q.w / 2), Y = round((y - Y0) * ky - q.h * .985);
    tochkami(() => { for (const [z, i, m] of [[c, q.a, 1], [g, q.b, SG], [f, q.m, 1]]) { z.globalAlpha = al; z.drawImage(i, X / m, Y / m); } }); svet(x, y - q.shir * .22, q.shir * .95, .26 * sila * al);
  };
  // та же корона, пока собирается: q 0..1. Искры поднимаются из пламени (nx_, ny_ - его середина, r_ - размах), кружат и встают на свои места, вспыхнув
  const koronaSbor = (K, x, y, q, nx_, ny_, r_) => {
    if (!K || q <= 0) return; const X = round((x - X0) * kx - K.w / 2), Y = round((y - Y0) * ky - K.h * .985), Sx = (nx_ - X0) * kx, Sy = (ny_ - Y0) * ky, R = r_ * kx, LET = .34, chern = [], stoit = [];
    tochkami(() => {
      for (const p of K.toch) { if (p.est || q < p.k) continue; chern.push(p); } for (const z of [c, f]) { z.fillStyle = '#000'; for (const p of chern) z.fillRect(X + p.i, Y + p.j, 1, 1); }
      for (const p of K.toch) {
        if (!p.est) continue; const u = (q - p.k + LET) / LET; if (u <= 0) continue;
        if (u >= 1) { const e = exp(-(q - p.k) * 11); c.fillStyle = cv(mix(p.r, 1, e), mix(p.t, .02, e), mix(p.b, .3, e)); c.fillRect(X + p.i, Y + p.j, 1, 1); stoit.push(p); continue; }
        const e = u * u * (3 - 2 * u), a = 6.283 * (p.h * 7 + .8 * u), o = R * (1 - e) * (.25 + 1.5 * sin(PI * min(1, u * 1.15))) * (.6 + .7 * p.h); c.fillStyle = cv(.35 + .65 * ss(0, .3, u), .75 - .6 * u, 1 - .5 * u);
        c.fillRect(round(mix(Sx, X + p.i, e) + o * cos(a)), round(mix(Sy, Y + p.j, e) + .55 * o * sin(a) - .25 * o), p.h > .6 ? 2 : 1, 1);
      }
      f.fillStyle = '#0f0'; for (const p of stoit) f.fillRect(X + p.i, Y + p.j, 1, 1);
    }); svet(x, y - K.shir * .22, K.shir * (.95 + .5 * sin(PI * q)), .10 + .45 * q);
  };
  // башня издалека: общий рисунок media/bashnya.png раскладывается на точки (обычная и золотая) и колется на осколки. Осколки лежат в одном листе
  // xc, yn - середина и низ башни, vys_ - высота, ot - с какой доли высоты брать, cs - размер осколка в точках
  function* bashPo(kuda = (B) => { L.b = B; }, { xc = M.W / 2, yn = M.bs.y, vys_ = M.bs.h, ot = 0, cs = D.tel ? 9 : 11, kart = KARTY.bashnya, kamen = false } = {}) {
    const s = vys_ / 1149, w = round(1152 * s * kx), hh = round(1360 * s * ky), h = min(hh, ceil((1160 - 1149 * ot) * s * ky)), q = holst(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(kart, 0, 40, 1152, 1360, 0, 0, w, hh); const A = q.getImageData(0, 0, w, h).data, l = new Float32Array(w * h), est = new Uint8Array(w * h); yield; zr = 23;
    for (let j = 0; j < h; j++) { const py = 2 * (40 + j / hh * 1360) - 2401, ug = 1 - ss(145, 520, py), vh = ss(630, 1900, -py); for (let i = 0; i < w; i++) { const n = j * w + i, z = A[4 * n + 1] / 255 * ug; if (z > .3 + .4 * (ug < .98 ? rnd() : .5)) { est[n] = 1; l[n] = cl((A[4 * n] * 1.22 + A[4 * n + 2] * .2) / 255 + .05 * vh); } } } yield;
    const raskl = (sila, dob) => { const v = new Float32Array(w * h), on = new Uint8Array(w * h); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i; if (est[n]) v[n] = cl(dob + (l[n] + 1.1 * (l[n] - (l[n - 1] + l[n + 1] + l[n - w] + l[n + w]) / 4)) * sila); } for (let j = 0; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i; if (!est[n]) continue; on[n] = v[n] > .5 - .08 * (rnd() - .5) ? 1 : 0; const e = v[n] - on[n]; v[n + 1] += e * .42; v[n + w - 1] += e * .18; v[n + w] += e * .30; v[n + w + 1] += e * .06; } return on; };
    const O = raskl(1.55, 0); yield; const Z = raskl(1.7, .22); yield;
    const nxk = ceil(w / cs) + 1, nyk = ceil(h / cs) + 1, sx = [], sy = []; for (let j = 0; j < nyk; j++) for (let i = 0; i < nxk; i++) { sx.push((i + rnd()) * cs); sy.push((j + rnd()) * cs); }
    const K = new Map(), nom = new Int32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i; if (!est[n]) continue; const a = floor(i / cs), b = floor(j / cs); let mn = 1e9, k_ = 0; for (let y = max(0, b - 1); y <= min(nyk - 1, b + 1); y++) for (let x = max(0, a - 1); x <= min(nxk - 1, a + 1); x++) { const m = y * nxk + x, d = (sx[m] - i) ** 2 + (sy[m] - j) ** 2; if (d < mn) { mn = d; k_ = m; } } nom[n] = k_ + 1; let o = K.get(k_); if (!o) K.set(k_, o = { x0: i, x1: i, y0: j, y1: j }); o.x0 = min(o.x0, i); o.x1 = max(o.x1, i); o.y1 = j; } yield;
    const LW = 1024; let X = 0, Y = 0, R = 0; for (const o of K.values()) { o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; if (X + o.w > LW) { X = 0; Y += R + 1; R = 0; } o.ax = X; o.ay = Y; X += o.w + 1; R = max(R, o.h); } const LH = Y + R + 1, [a, z, m] = [0, 0, 0].map(() => new ImageData(LW, LH));
    for (const [k_, o] of K) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const n = (o.y0 + j) * w + o.x0 + i; if (nom[n] !== k_ + 1) continue; const p = 4 * ((o.ay + j) * LW + o.ax + i), v = l[n], b = A[4 * n + 2] / 255; a.data.set(O[n] ? kamen ? [255 * cl(.26 + 1.0 * v), 255 * cl(.40 - .30 * v, .06), 0, 255] : [255 * cl(.22 + 1.05 * v), 255 * cl(.90 - .37 * b - .33 * v, .07), 60 * b, 255] : [0, 0, 0, 255], p); z.data.set(Z[n] ? [255 * cl(.40 + .95 * v), 255 * cl(.42 - .55 * v, .04), 255, 255] : [0, 0, 0, 255], p); m.data.set([0, 255, 0, 255], p); }
      Object.assign(o, { x: xc + ((o.x0 + o.w / 2) / kx - 576.5 * s), y: yn + ((o.y0 + o.h / 2) / ky - 1160 * s), r1: rnd(), r2: rnd(), r3: rnd() }); o.v = cl((yn - o.y) / vys_); }
    const [la, lz, lm] = [a, z, m].map((d) => { const t = holst(LW, LH, true, false); t.putImageData(d, 0, 0); return t.canvas; }); kuda({ a: la, z: lz, m: lm, k: [...K.values()] });
  }
  // памятник огоньку: кладка самой башни натянута на каменное пламя, постамент - её цоколь. Мера та же, что у bashnya.png: низ на 1200, середина 576.5
  const PAM = { niz: 1052, vys: 965, fw: 282, nk: 74, pl: [330, 1030] };      // пламя: низ, рост, радиус, наклон кончика; постамент: полуширина и верх
  const pamR = (y) => { const Y = PAM.niz - y, r = PAM.fw; if (Y <= 0 || Y >= PAM.vys) return [0, 0]; if (Y < r) return [0, sqrt_(r * r - (r - Y) ** 2)]; const u = (Y - r) / (PAM.vys - r); return [PAM.nk * u * u, r * (1 - u) ** .9]; };
  const pamSh = (v) => { const y = 1200 - v * 1149; return y > PAM.pl[1] ? PAM.pl[0] * (y > PAM.pl[1] + 78 ? 1 : .8) / 1149 : pamR(y)[1] / 1149; };      // полуширина памятника на доле высоты v
  const bashSh = (v) => { const q = [[0, .333], [.2, .30], [.3, .235], [.5, .17], [1, .087]]; for (let i = 1; i < 5; i++) if (v <= q[i][0]) return mix(q[i - 1][1], q[i][1], (v - q[i - 1][0]) / (q[i][0] - q[i - 1][0])); return .087; };
  function* pamPo(K) {
    const w = 1152, im = KARTY.bashnya, q = holst(w, im.height); q.drawImage(im, 0, 0); const A = q.getImageData(0, 0, w, im.height).data; yield; const z = holst(w, 1400), o = z.createImageData(w, 1400), v0 = PAM.niz - PAM.vys;
    const ryad = 98, nisha = .37;      // высота ряда кладки; пустая ниша там, где у живого горит сердцевина
    for (let y = v0 + 1; y < PAM.niz; y++) {
      const kr = floor((PAM.niz - y) / ryad), vr = PAM.niz - y - kr * ryad, [dx, R0] = pamR(y), R = R0 * (1 + .05 * (h1(kr * 5.3) - .5)); if (R < 2) continue; const hy = (PAM.niz - y) / PAM.vys, ys = floor(62 + (y - v0) / PAM.vys * 790), Rt = mix(92, 226, (ys - 60) / 800), X = 576.5 + dx + 8 * (h1(kr * 9.1) - .5), bl = 205 / R, [nd, nr] = pamR(PAM.niz - (PAM.niz - 118 - y) / nisha);
      for (let x = ceil(X - R); x < X + R; x++) {
        const u = (x - X) / R, us = .55 * u + .2865 * Math.asin(cl(u, -1, 1)), n = 4 * (ys * w + round(576.5 + us * Rt)), l = A[n] / 255 * 1.22 + A[n + 2] / 255 * .2, q = us / bl + .5 * (kr % 2) + .3 * h1(kr * 2.9), kb = floor(q), ub = (q - kb) * 205;
        let L = (l * 1.75 + .11) * (.66 + .62 * h1(kr * 17.3 + kb * 3.7)) * (.34 + .84 * sqrt_(max(0, 1 - u * u)) - .24 * u) * mix(1.45, .52, hy); if ((1 - abs(u)) * R < 9) L = max(L, (.52 - .22 * u) * mix(1.1, .7, hy)); if (vr < 5 || ub < 5) L = .02; else if (vr > ryad - 10) L += .16 * mix(1.2, .6, hy);
        if (nr > 3) { const e = abs(x - 576.5 - nd * nisha) - nr * nisha; if (e < 0) L = e > -26 && x > 576.5 ? .22 : 0; else if (e < 12) L = .74; }
        const p = 4 * (y * w + x); o.data[p] = 255 * cl(L / 1.22); o.data[p + 1] = 255; o.data[p + 3] = 255;
      } if (y % 190 === 0) yield;
    }
    z.putImageData(o, 0, 0); const [pw, py] = PAM.pl, st = (pw_, y0, y1, sy) => { z.drawImage(im, 75, sy, 1020, 120, 576.5 - pw_, y0, 2 * pw_, y1 - y0); z.globalCompositeOperation = 'lighter'; for (let i = 0; i < 1; i++) z.drawImage(im, 75, sy, 1020, 120, 576.5 - pw_, y0, 2 * pw_, y1 - y0); z.fillStyle = 'rgb(150,0,0)'; z.fillRect(576.5 - pw_, y0, 2 * pw_, 9); z.globalCompositeOperation = 'source-over'; }; st(pw * .80, py, py + 78, 1240); st(pw, py + 78, 1200, 1300); K.pamK = z.canvas;
  }
  // --- ложные концы готовятся по одной вещи за вызов, пока злодей исполняет желание; true - готово
  const gotovitKonec = () => {
    const i = D.vybor, W = M.W, H = M.H; if (L.kon?.i !== i) L.kon = { i, n: 0 }; const K = L.kon; if (i === 1 && !K.a) { K.a = sloj(false, () => {}); K.po = kartaPo(M.dal[2], 0, 0, W, H, .42); return false; } if (K.po) { dopis(K.a, () => { if (K.po.next().done) K.po = null; }); return false; } const n = K.n++; if (i === 1) { K.kor ||= koronaT(M.vys * M.k1.dl * .80); return n > 0; }
    zr = 11 + 37 * n;
    if (i === 0) {
      if (!n) { K.a = sloj(false, () => {}); K.po = kartaPo(M.dal[2], 0, 0, W, H, .38); return false; }
      if (n === 1) {      // гора и обломки башни - отдельный слой, он поднимается снизу
        K.gora = sloj(true, () => {
          const p = [[-20, H + 20]]; for (let x = -20; x <= W + 20; x += 20) p.push([x, gora(x) + 8]); p.push([W + 20, H + 20]); const q = P(p); c.fillStyle = f.fillStyle = g.fillStyle = '#000'; c.fill(q); f.fill(q); g.fill(q);
          for (const [u, h, w, nak] of [[.831, 210, 78, .13], [.932, 130, 54, .3], [.06, 120, 50, -.34]]) { const x = u * W, y = gora(x) + 40, q = P([[x - w / 2, y], [x - w * .42 + nak * h, y - h], [x - w * .1 + nak * h, y - h - 18], [x + w * .1 + nak * h, y - h + 10], [x + w * .44 + nak * h, y - h - 8], [x + w / 2, y]]); c.fill(q); f.fill(q); g.fill(q); shtrih(q, [x - w - 60, y - h - 20, x + w + 60, y], PI / 2 - nak, 7, 22, (X) => .10 + .5 * ss(60, -30, abs(X - W / 2) - abs(x - W / 2)), (X, Y, b) => cv(b, .9, .25), 2.2); kont(q, cv(.62, .8, .25), 2.4); }
        }); K.m = []; const vs = D.tel ? 15000 : 9000; for (let j = 0; j < vs; j++) { const x = r2(-20, W + 20), y0 = gora(x), y = y0 + 4 + rnd() ** 1.35 * (H + 5 - y0); K.m.push([x, y]); } K.m.sort((a, b) => a[1] - b[1]); return false;
      }
      const chast_ = K.m.length / 6; if (n < 8) { dopis(K.gora, () => { for (const [x, y] of K.m.slice((n - 2) * chast_, (n - 1) * chast_)) { const d = hypot(x - W / 2, (y - M.k0.Y + 12) * 1.6), sv = cl(.50 + exp(-d / 420)), r = 4.6 + 8 * ss(M.k0.Y, H, y); c.fillStyle = cv(sv * r2(.55, 1.1), .18 + .5 * (1 - sv), 1); c.strokeStyle = cv(.03, 1, .6); c.lineWidth = 1.7; c.beginPath(); c.ellipse(x, y, r, r * r2(.35, .6), r2(-.45, .45), 0, 7); c.fill(); c.stroke(); } }); return false; }
      // завеса - лавина монет перед самой камерой; мелкая россыпь - для горы издалека; верхушка - крупная золотая башня за спиной
      if (n === 8) {
        K.sht = sloj(true, () => {}, X0, Y0, nx, round(ny * 1.8)); const vh = ny / ky, Hc = 1.8 * vh; K.sm = []; dopis(K.sht, () => { c.fillStyle = f.fillStyle = g.fillStyle = '#000'; for (const q of [c, f, g]) q.fillRect(X0 - 5, Y0 + .16 * Hc, nx / kx + 10, .68 * Hc); });
        for (let j = 0; j < (D.tel ? 5200 : 6400); j++) { const v = rnd(); if (rnd() > ss(0, .2, v) * ss(0, .2, 1 - v) + .05) continue; K.sm.push([X0 + rnd() * nx / kx, Y0 + v * Hc]); } return false;
      }
      if (n < 13) { const q = K.sm.length / 4; dopis(K.sht, () => { for (const [x, y] of K.sm.slice((n - 9) * q, (n - 8) * q)) { const r = r2(7, 15), k_ = r2(.25, .9), a = r2(-1, 1), sv = r2(.45, 1.05); for (const q_ of [c, f]) { q_.fillStyle = '#000'; q_.beginPath(); q_.ellipse(x, y, r + 3, r * k_ + 3, a, 0, 7); q_.fill(); } c.fillStyle = cv(sv, .42 - .34 * sv, 1); c.beginPath(); c.ellipse(x, y, r, r * k_, a, 0, 7); c.fill(); if (r > 10) { c.strokeStyle = cv(sv * .45, .8, .9); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * .6, r * k_ * .6, a, 0, 7); c.stroke(); } } }); return false; }
      if (n === 13) {      // гора издалека: сыплется вдоль стен, пока башня оседает
        const h = M.bs.h, cx = W / 2, d = h / 48, nn = 2 * ceil(min(h * 1.12, W * .62) / d) + 1, H_ = .43 * h, OB = PI / 6 * (H_ / .55) ** 2 * H_ / (d * d) * .62, ob = (u) => OB * (.06 * ss(2.2, 4.4, u) + .94 * osela(u));
        K.ku0 = osyp({ x0: cx - (nn - 1) / 2 * d, n: nn, m: ceil(h * .92 / d), d, kz: .20, zem: () => M.bs.y + 4, mel: 5.5, raz: 7, skor: h / 520, kl: () => 0, yark: (x, z, y, a, b) => .36 + .92 * max(0, (.55 * a - .40 * b + .74) / hypot(a, b, 1)) * (.62 + .38 * exp(-abs(x - cx) / h * 2.2)),
          ist: (t, Q) => { const v = ob(t + DK) - ob(t); if (v <= 0) return; const sl = Q.K.sl, zal_ = h1(floor(t * 2.3) * 3.1 + 1), sdv = .10 * h * ss(6.6, 8.3, t), q = (.52 * h * osela(t) + Q.vys(cx, 0)) / h, w = mix(h * .30, h * .10, cl(q)), N_ = min(170, ceil(v / 11)); for (let j = 0; j < N_; j++) { const a = sl() < .5 ? PI * sl() : PI * cl(zal_ + .5 * (sl() - .5)), r = w * (sl() < .72 ? .85 + .40 * sl() : sqrt_(sl())); Q.dob(cx + sdv + r * cos(a), r * sin(a), v / N_); } } }); return false;
      }
      if (!K.gol) { const xb = W / 2 - W * M.k0.gx, yb = gora(xb) + 26; K.gPo ||= bashPo((B) => { K.gol = B; }, { xc: xb, yn: yb + .56 * M.k0.h, vys_: M.k0.h, ot: .38, cs: D.tel ? 14 : 16 }); K.gPo.next(); return false; }
      if (!K.ku1) {      // куча вокруг огонька: сперва течёт с башни, потом башня падает на него целиком
        const F = ZAVAL, V = M.k0.v, mv = V / 96, d = 10 * mv, xb = W / 2 - W * M.k0.gx, yb = gora(xb) + 26, x0 = max(-60, W / 2 - 660), nn = ceil((min(W + 60, W / 2 + 620) - x0) / d), kz = .40, zem = (x) => gora(x) + 16, pov = (rx, ry, a) => [xb + rx * cos(a) - ry * sin(a), yb + rx * sin(a) + ry * cos(a)];
        const pad = K.gol.k.map((b) => { const tf = b.r3 < .30 ? 1 + 6.6 * b.r3 / .30 : F + .10 * b.r1 + .12 * (1 - b.v), rx = b.x - xb, ry = b.y - yb, [X, Y] = pov(rx, ry, ugolB(tf)), vse = b.r3 >= .30; for (let t = 0; t < 3; t += .02) { const x = X + (vse ? -ry * 1.25 * (.75 + .5 * b.r2) : 30 + 130 * b.r1) * t; if (Y + (vse ? 60 : 0) * t + 470 * t * t > gora(x) + 4) return [tf + t, x, vse]; } return [tf + 3, X, vse]; }).sort((a, b) => a[0] - b[0]), nv = pad.filter((q) => q[2]).length || 1, sila = (t) => .20 * t + .80 * 7 * ss(.2, 7.2, t) ** 2 * .42;
        K.ku1 = osyp({ x0, z0: -5 * d, n: nn, m: 36, d, kz, ko: 6, zem, mel: 6 * mv, obryv: true, skor: mv, raz: 5, kl: (x, z) => (z < 20 * d * .4 ? 1 : z < 14 * d ? 2 : 3),
          yark: (x, z, y, a, b, Q) => { const X = Q.xo - x, Z_ = -z, r = hypot(X, Z_, 60) || 1; return (.50 + exp(-r / (420 * mv))) * (.62 + .52 * max(0, (-a * X / r - b * Z_ / r + .62) / hypot(a, b, 1))); },
          ist: (t, Q) => { const sl = Q.K.sl, krug_ = (x, z, r, v, N_) => { for (let j = 0; j < N_; j++) { const a = 6.283 * sl(), q = r * sqrt_(sl()); Q.dob(x + q * cos(a), max(-4 * d, z + q * sin(a)), v / N_); } };
            if (t < F) { const v = 5200 * mv * (sila(t + DK) - sila(t)), N_ = max(4, min(60, ceil(v / 9))), a = ugolB(t); for (let j = 0; j < N_; j++) { const q = .08 + .92 * sl(), st = 2 * sl() - 1, [xs, ys] = pov(st * mix(M.k0.h * .20, M.k0.h * .07, q), -q * M.k0.h * .44, a), vb = (sl() < .80 ? 1 : -1) * (24 + 250 * mv * sl() ** 1.6), tc = sqrt_(max(0, gora(xs) - ys) / 330); Q.dob(xs + vb * tc, (-3 + 15 * sl() ** 1.4) * d, v / N_); } }
            while (Q.nov.n === undefined || (pad[Q.nov.n] && pad[Q.nov.n][0] <= t)) { if (Q.nov.n === undefined) { Q.nov.n = 0; continue; } const [, x, vse] = pad[Q.nov.n++]; krug_(x, 4 * d * sl(), vse ? 60 * mv : 26 * mv, vse ? 92000 * mv / nv : 700 * mv, vse ? 90 : 16); }
            if (t > F + .35 && t < F + 2.2) { const nado = 1.50 * V - Q.vys(Q.xo, 2 * d); if (nado > 0) krug_(Q.xo + 40 * (2 * sl() - 1), 2 * d, 90 * mv, nado * 26, 70); } } }); return false;
      }
      K.bl ||= Array.from({ length: 46 }, () => { const x = W / 2 + r2(-1, 1) * W * .39; return [x, gora(x) + r2(6, D.tel ? 380 : 210), r2(0, 6.28)]; }); return true;
    }
    const m = M.k2, X = W / 2, dal = (d) => (d > 0 ? m.Y + d : m.Yh + 10 + (m.Y - m.Yh - 10) * exp(d / (m.Y - m.Yh - 10)));      // дальняя сторона круга сжимается к горизонту
    if (!n) { K.a = sloj(false, () => {}); K.po = kartaPo(M.dal[2], 0, 0, W, H, .38); return false; }
    if (n === 1) { K.zemlya = sloj(true, () => { const y0 = m.Yh - 60, y1 = m.Yh + 90; for (const [q, a] of [[c, .92], [f, .92], [g, .75]]) { const gr = q.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); q.fillStyle = gr; q.fillRect(-400, y0, W + 800, H + 60 - y0); } }); return false; }
    if (n === 2) {      // земля вокруг памятника; пятно света у ног огонька - отдельно, оно ходит с ним и гаснет
    K.zem = sloj(true, () => {
      for (let i_ = 0; i_ < 1500; i_++) { const a = r2(0, 2 * PI), q = 1 + rnd() ** 1.5 * 1.5, x = X + m.rx * q * cos(a), y = dal(m.ry * q * sin(a)); if (y > H + 5 || y < m.Yh + 6) continue; lin([[x - r2(6, 18), y], [x + r2(6, 18), y + r2(-1, 1)]], cv(.55 / q, 1, .25), 2); }
    }); K.sv = sloj(true, () => {
      for (let i_ = 0; i_ < 300; i_++) { const a = r2(0, 2 * PI), q = rnd() ** .7, x = X + m.rx * .52 * q * cos(a), y = m.Y + m.ry * .52 * q * sin(a), e = [x - X, (y - m.Y) * 1.6], l = hypot(...e) + 1; lin([[x, y], [x + e[0] / l * r2(8, 22), y + e[1] / l * r2(4, 10)]], cv(.80 * (1 - q) ** 1.1 + .06, .95, .30), 2.1); }
    });
    K.og = []; for (let r = 0; r < 5; r++) { const kol = (D.tel ? 17 : 24) + (D.tel ? 7 : 11) * r, q = 1 + .26 * r + .07 * r * r; for (let j = 0; j < kol; j++) K.og.push({ a: 2 * PI * (j + .5 * (r % 2)) / kol + r2(-.05, .05), q, r, j: K.og.length, v: r2(.85, 1.15) }); } K.dal = dal; return false; }
    if (!K.pamK) { K.pP ||= pamPo(K); K.pP.next(); return false; }
    if (!K.st) { K.sP ||= bashPo((B) => { K.st = B; }, { kart: K.pamK, kamen: true }); K.sP.next(); return false; }      // издалека - осколками: они встают на место
    if (!K.bl) { K.bP ||= bashPo((B) => { K.bl = B; }, { kart: K.pamK, kamen: true, yn: m.Y - 34, vys_: m.h, cs: 24 }); K.bP.next(); return false; }
    if (!K.pam) { K.pam = sloj(true, () => {}); dopis(K.pam, () => skol(() => [0, -sm, 0, 0], K.bl));
      // какому осколку башни куда лететь: снизу вверх, чтобы камня на каждой высоте хватало
      const nakop = (f_) => { const q = [0]; for (let i = 0; i < 80; i++) q.push(q[i] + f_((i + .5) / 80)); return q.map((v) => v / q[80]); }, a = nakop(bashSh), b = nakop(pamSh); K.cel = new Map(L.b.k.map((o) => { const i = min(79, floor(o.v * 80)), d = mix(a[i], a[i + 1], o.v * 80 - i); let j = 0; while (j < 79 && b[j + 1] < d) j++; const v = (j + (d - b[j]) / max(1e-6, b[j + 1] - b[j])) / 80, u = cl((o.x - X) / (bashSh(o.v) * M.bs.h), -1, 1), y = 1200 - v * 1149; return [o, [X + (u * pamSh(v) * .94 + (y < PAM.pl[1] ? pamR(y)[0] / 1149 : 0)) * M.bs.h, M.bs.y - v * M.bs.h, v]]; })); return false; }
    return true;
  };
  const zagotovit = (I) => {
    const dx = I.cw * .5 / (k * I.W / I.VW), dy = I.ch * .25 / (k * I.H / I.VH), kl_ = [e_, I.cols, I.rows, dx.toFixed(5), dy.toFixed(5), X0.toFixed(2), Y0.toFixed(2)].join(), pol = D.faza === 'polet' || D.faza === 'titry' || (D.faza === 'isp' && D.T > 10);
    if (L?.kl !== kl_) {
      nx = I.cols * 2; ny = I.rows * 4; kx = 1 / dx; ky = 1 / dy; for (const q of [osnA, osnB]) { q.canvas.width = nx; q.canvas.height = ny; } osnG.canvas.width = ceil(nx / SG); osnG.canvas.height = ceil(ny / SG); for (const n of Object.keys(rty)) delete rty[n];
      zr = 7; const [a, p] = M.dal, W = M.W, H = M.H; L = { kl: kl_ }; let lava;
      // запас сверху и снизу: слои ездят относительно друг друга
      L.dal = sloj(false, () => { lava = karta(a, 0, 0, W, H, 1); pautinaV(a, 1); }); L.tusk = sloj(false, () => { karta(a, 0, 0, W, H, .55); pautinaV(a, .55); });
      L.lava = []; { const { I: q, w, h, X, Y } = lava; for (let j = 0; j < h * .5; j++) for (let i = 0; i < w; i++) { const n = 4 * (j * w + i); if (q.data[n] > 90 && q.data[n + 2] > 150) L.lava.push(X + i, Y + j); } }
      L.pl = [null, null, sloj(true, () => karta(p, 0, 0, W, H, 1)), null, null]; L.kor = koronaT(D.tel ? 128 : 150); L.dary = [0, 1, 2].map((i) => sloj(true, () => dar(i))); L.zl = [1, 0].map((q) => zlodejT(M.zl[2], q)); for (let q = 0; q <= POZ; q++) rot(M.zl[2], q);
      const vse = MESTA[a].ogni.map((q, i) => [q, h1(i * 3.3)]).filter(([q]) => q[0] > 40 && q[0] < W - 40 && q[1] < H * (D.tel ? .72 : .82)).sort((u, v) => u[1] - v[1]); L.ogni = vse.slice(0, ogney).map((q) => q[0]);
    }
    if (!L.b && (D.faza === 'kon' || (D.faza === 'zhel' && D.T > .4) || (D.faza === 'isp' && D.T > 3))) { L.bPo ||= bashPo(); do { if (L.bPo.next().done) L.bPo = null; } while (!L.b && (D.faza === 'kon' || D.T > T.vnesh - .3)); }
    const netKonca = () => !(L.kon?.i === D.vybor && L.kon.est), shagKon = () => { const est = gotovitKonec(); L.kon.est = est; }; if (D.faza === 'kon') while (netKonca()) shagKon(); else if (D.faza === 'zhel' && L.b && netKonca()) shagKon();
    // остальные четыре - по одной за кадр, пока огонёк поднимается
    const net = D.T > .1 || D.faza !== 'podem' ? [1, 3, 0, 4].find((i) => !L.pl[i]) : undefined; if (net !== undefined) L.pl[net] = sloj(true, () => karta(SVET5(M.dal[1])[net], 0, 0, M.W, M.H, 1));
    // полёт готовится по частям, пока злодей прощается: по одной вещи за кадр; понадобилось раньше - всё сразу
    const srazu = D.faza === 'polet' || D.faza === 'titry';
    if (pol) for (let raz = 0; raz < (srazu ? 99 : 1) && !(L.pol && L.glyby.length === GLYBY.length && L.luch?.length === 3); raz++) {
      const n = M.dal[2], W = M.W, H = M.H, sx = W / 1600, sy = H / 900; zr = 7 + (L.glyby?.length || 0) * 13 + (L.luch?.length || 0);
      if (!L.pol) { L.glyby = []; L.luch = []; L.pol = sloj(false, () => { karta(n, 0, 0, W, H, .8); pautinaV(n, .8); }); continue; }
      if (L.glyby.length < GLYBY.length) { let [x, y, q] = GLYBY[L.glyby.length]; q *= D.tel ? .8 : 1; const X = x * sx, Y = y * sy, r = 3.2 * q; L.glyby.push({ x: X, y: Y, q, s: sloj(true, () => glyba(X, Y, q, W / 2, H * .46), 0, 0, round(r * kx), round(r * ky)) }); continue; }
      const [, ly] = M.oko.polet, dl = M.luch[0], sh = M.luch[1]; L.luch.push(sloj(true, () => { const E = [W / 2, ly + sm * .7 + 20], l = (n_, a0, col, w) => { for (let i = 0; i < n_; i++) { const a = r2(-1, 1) * a0 * (.35 + .65 * rnd()), l0 = mix(30, dl, rnd() ** .7), q = r2(24, 90) * (.4 + l0 / 400), X = sin(a), Y = cos(a); lin([[E[0] + X * l0, E[1] + Y * l0], [E[0] + X * (l0 + q), E[1] + Y * (l0 + q)]], col(), w); } }; l(300 * sh, .40, () => cv(r2(.45, .95), .30, .40), 2.2); l(120 * sh, .20, () => cv(r2(.7, 1), .08, .25), 2.4); for (let u = .06; u < 1; u += .08) svet(E[0], E[1] + dl * 1.1 * u, 50 + 190 * u, .13); }));
    }
  };

  // --- живое
  const drozhit = (j) => .86 + .14 * sin(t0 * 11 + j * 2.7) + .08 * sin(t0 * 23 + j);
  // огонёк игрока спокоен, как в прежних главах (iskra.js): дышит чуть-чуть, качается только кончик. Отзыв 24.12: «слишком сильно танцует»
  const plavno = (x) => { const i = floor(x), u = x - i; return mix(h1(i), h1(i + 1), u * u * (3 - 2 * u)); };
  const dysh = () => 1 + .016 * sin(t0 * 2.1) + .008 * sin(t0 * 3.7), kach = () => .55 * (plavno(t0 * 1.1) - .5) + .04 * sin(t0 * 4.7);
  // обводка: чёрная полоска в OBV точки по самому силуэту, больше вокруг ничего не темнеет
  const OBV = 2, obvodka = (p) => { for (const q of [c, f]) { q.strokeStyle = q.fillStyle = '#000'; q.lineWidth = 2 * OBV / kx; q.lineJoin = 'round'; q.stroke(p); q.fill(p); } };
  // огонёк: профиль тот же, что у сторожей на равнине; b - сколько в нём пламени
  const plamya = (x, y, vys, nk, b = 1, ten = true, sv = .55) => {
    if (ten) svet(x, y - vys * .3, vys * 1.7, .30 * b);
    else { oreol(x, y - vys * .32, vys * 1.25, [.42, .16, .40], b); svet(x, y - vys * .3, vys * 1.7, sv * b); }
    const fw = vys / 3, q = [], n = 12; for (let i = 0; i <= n; i++) { const a = PI * i / n; q.push([x + fw * cos(a), y - fw + fw * sin(a)]); } for (const zn of [-1, 1]) for (let i = 0; i <= 8; i++) { const u = (zn < 0 ? i : 8 - i) / 8; q.push([x + zn * fw * (1 - u) ** .9 * (ten ? 1 + .05 * sin(t0 * 7 - u * 7 + zn) * u * 2 : 1) + nk * fw * u * u, y - fw - (vys - fw) * u]); }
    const kontur = P(q); if (ten) obvodka(kontur); zal(kontur, cv(.9 * b, .75, .95)); krug(x, y - fw * 1.15, fw * .72, cv(b, .9, .62)); krug(x, y - fw * 1.05, fw * .42, cv(b, .2, .45));
  };
  const YAZ = [[PI, 78, 17], [PI - .62, 60, 14], [PI + .55, 64, 14], [PI - 1.25, 43, 12], [PI + 1.2, 45, 12], [.55, 30, 11], [-.7, 29, 11]];
  const letit = (x, y, m, hod, b = 1, obv = false) => {      // огонёк в полёте: язычки сорваны назад; obv - обводка по силуэту
    oreol(x, y, 118 * m, [.36, .14, .36], .8 * b); svet(x, y, 150 * m, .6 * b);
    const pl = (s, dob, col, ris = zal) => { { const p = new Path2D(); p.arc(x, y, (21 * s + dob) * m, 0, 7); ris(p, col); } YAZ.forEach(([q0, dl, sh], j) => { const q = q0 + hod, l = (dl * s * (.8 + .4 * h1(j * 5.1 + floor(t0 * 13 + j * .37))) + dob) * m, w = (sh * s + dob) * m, e = [cos(q), sin(q)], z = .2 * l * sin(t0 * 13 + j * 2.3); ris(P([[0, w], [l * .55, w * .62 + z * .4], [l, z], [l * .55, -w * .62 + z * .4], [0, -w]].map(([u, v]) => [x + u * e[0] - v * e[1], y + u * e[1] + v * e[0]])), col); }); };
    if (obv) pl(1, 0, 0, obvodka); else pl(1, 5, cv(0)); pl(1, 0, cv(.78 * b, 1, .60)); pl(.7, 0, cv(.95 * b, .9, .92)); krug(x, y, 15 * m, cv(b, 0, .45)); krug(x, y, 9 * m, cv(b, 0, 0));
  };
  const zvezda = (x, y, s, ya = 1) => { if (s < 1) return; svet(x, y, s * 2, .8 * ya); for (const [a, l] of [[0, .72], [PI / 2, 1]]) { const e = [cos(a) * l * s, sin(a) * l * s], n = [-sin(a) * .1 * s, cos(a) * .1 * s]; zal(P([[x + e[0], y + e[1]], [x + n[0], y + n[1]], [x - e[0], y - e[1]], [x - n[0], y - n[1]]]), cv(ya, 0, .06)); } krug(x, y, .20 * s, cv(ya, 0, 0)); };
  // цепь по кривой toch(0..1): звено плашмя, звено ребром; pad - порвалась и падает. ten - под ней темно (лежит на светлом)
  const zvenya = (toch, dlina_, l, pad, j0, ten = false) => {
    const n = max(2, round(dlina_ / l)), p = new Path2D(), r = l * .62; if (ten && pad < .1) { const s = new Path2D(); for (let i = 0; i <= 12; i++) { const [x, y] = toch(i / 12); if (i) s.lineTo(x, y); else s.moveTo(x, y); } kont(s, cv(0), l * 1.25); }
    for (let i = 0; i < n; i++) { const q = (i + .5) / n, u = h1(i * 7.1 + j0), [x0, y0] = toch(q), [xa, ya] = toch(q - .02), [xb, yb] = toch(q + .02), x = x0 + pad * (u - .5) * 190, y = y0 + pad * pad * (150 + 160 * u) - pad * 60 * u, v = atan2(yb - ya, xb - xa) + pad * 9 * (u - .5); if (u < (pad - .6) * 2.5) continue; if (i % 2) { p.moveTo(x - r * cos(v), y - r * sin(v)); p.lineTo(x + r * cos(v), y + r * sin(v)); } else { p.moveTo(x + r * cos(v), y + r * sin(v)); p.ellipse(x, y, r, l * .36, v, 0, 6.3); } }
    kont(p, cv(.95 - .5 * pad, .2, .15), 3);
  };
  // --- Блик - тот же, что в событии (sobytie.js, DUH_FS): forma 1 - существо с ушами и хвостом, 0 - звезда, блик на зрачке. s - размер, y вверх
  const kor_ = sqrt_, smin = (a, b, k_) => { const h = cl(.5 + .5 * (b - a) / k_); return b + (a - b) * h - k_ * h * (1 - h); };
  const seg = (px, py, ax, ay, bx, by, ra, rb) => { const dx = bx - ax, dy = by - ay, h = cl(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)), ex = px - ax - dx * h, ey = py - ay - dy * h; return kor_(ex * ex + ey * ey) - ra - (rb - ra) * h; };
  const romb = (x, y, bx, by) => { x = abs(x); y = abs(y); const h = cl(((bx - 2 * x) * bx - (by - 2 * y) * by) / (bx * bx + by * by), -1, 1), ex = x - .5 * bx * (1 - h), ey = y - .5 * by * (1 + h); return kor_(ex * ex + ey * ey) * Math.sign(x * by + y * bx - bx * by); };
  let bh = null;
  const blikT = (x, y, s, { forma = 1, veki = 0, rad = 0, rt = null, gr = 0, lx = 0, ly = 0, nak = 0, ya = 1, or = 1 } = {}) => {
    if (ya < .03 || s < 8) return; oreol(x, y, s * mix(.62, 1.15, forma), [.34, .03, .09], .85 * ya * or); svet(x, y, s * mix(.85, 1.35, forma), .55 * ya);
    const X = floor((x - .70 * s - X0) * kx), Y = floor((y - .76 * s - Y0) * ky), w = ceil(1.5 * s * kx), h = ceil(1.86 * s * ky); if (!bh || bh[0].canvas.width !== w || bh[0].canvas.height !== h) bh = [holst(w, h), holst(w, h)];
    const cn = cos(nak * forma), sn = sin(nak * forma), fk = ss(.72, 1, forma), vk = max(veki, 1 - fk), ey = mix(.128, .016, vk), Lx = lx * .062, Ly = ly * .040;      // rt - рот: o - раскрыт, w - полуширина, u - уголки (1 - улыбка, -1 - вниз); gr - брови: 1 - грусть, -1 - настороже
    if (!(t0 - bh.t < .015 && t0 >= bh.t)) { bh.t = t0; const I = new ImageData(w, h), N = new ImageData(w, h), uh = .03 * sin(t0 * 1.7), lp = .025 * sin(t0 * 2.1), kr = 1.15 / (s * kx), ex = .082, hv = [[0, -.24, .25]];
    for (let i = 1; i < 6; i++) hv.push([.02 * i * i + .04 * i * sin(t0 * 2.3 - i * .85), -.24 - .14 * i, .25 * (1 - i / 5.3) ** 1.05]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = ((X + i + .5) / kx + X0 - x) / s, py = -((Y + j + .5) / ky + Y0 - y) / s, qx = cn * px + sn * py, qy = -sn * px + cn * py; let d = 0;
      if (forma < .999) { d = smin(romb(qx, qy, .052, .40), romb(qx, qy, .30, .042), .03); d = smin(d, kor_(qx * qx + qy * qy) - .085, .05); }
      if (forma > .001) { let b = kor_(qx * qx + 1.145 * qy * qy) - .40; const zn = qx < 0 ? -1 : 1, aq = abs(qx); if (qy > 0) b = smin(b, seg(aq, qy, .20, .24, .36 + uh, .63, .165, .018), .06); else if (aq > .25 && qy > -.4) { const a = aq - .44, e = qy + .12 + zn * lp; b = smin(b, kor_(a * a + e * e) - .07, .06); } if (qy < .1 && b > -.12) for (let e = 1; e < 6; e++) b = smin(b, seg(qx, qy, hv[e - 1][0], hv[e - 1][1], hv[e][0], hv[e][1], hv[e - 1][2], hv[e][2]), .05); d += (b - d) * forma; }
      if (d > 0) continue; const n = 4 * (j * w + i), kraj = d > -kr; let lico = false, yaz = false;
      if (fk > .5) { for (const zn of [-.17, .17]) { const ax = qx - zn - Lx, ay = qy - .02 - Ly, nar = (ax * (zn < 0 ? -1 : 1) / ex + 1) / 2; if (ay < ey * (1.05 - 1.35 * (gr > 0 ? gr * nar : -gr * (1 - nar))) && (ax / ex) ** 2 + (ay / ey) ** 2 < 1 && !(rad > .5 && ax * ax + (ay + .1) ** 2 < .0156) && !(vk < .4 && (ax - .026) ** 2 + (ay - .052) ** 2 < .0009)) lico = true; } if (rt && rt.w > .01) { const m_ = (qx - Lx * .8) / rt.w; if (m_ > -1 && m_ < 1) { const v = 1 - m_ * m_, y0 = -.190 + Ly * .7 + rt.u * .070 * (m_ * m_ - .45), vr = y0 + .011 + .030 * rt.o * v * (rt.u > 0 ? .4 : 1.2), nz = y0 - .011 - .145 * rt.o * v ** .6; if (qy < vr && qy > nz) { lico = true; yaz = rt.o > .3 && qy < nz + .045 * rt.o * v; } } } }
      const l = yaz ? .55 : lico ? 0 : kraj ? 1 : mix(1, .62 + .30 * ss(-.95, .35, qy) + .10 * (1 - exp(d * 9)), forma); I.data[n] = 255 * l * ya; I.data[n + 1] = yaz ? 150 : 30; I.data[n + 3] = N.data[n + 3] = 255; N.data[n + 1] = !lico && kraj && ya > .5 ? 255 : 0;
    }
    bh[0].putImageData(I, 0, 0); bh[1].putImageData(N, 0, 0); }
    tochkami(() => { c.drawImage(bh[0].canvas, X, Y); f.drawImage(bh[1].canvas, X, Y); });
    if (fk > .5 && vk < .8 && rad < .5) { g.fillStyle = 'rgba(0,0,0,.95)'; for (const zn of [-.17, .17]) { const a = zn + Lx, b = .02 + Ly; g.beginPath(); g.ellipse(x + (cn * a - sn * b) * s, y - (sn * a + cn * b) * s, .098 * s, (.015 + ey) * s, 0, 0, 7); g.fill(); } }
  };
  const tochki = () => tochkami(() => { for (const p of chast) { const q = 1 - p.t / p.T, X = floor((p.x - X0) * kx), Y = floor((p.y - Y0) * ky); c.fillStyle = cv(p.ya * min(1, .35 + 1.1 * q), p.te, p.he * q); const r = q > .75 ? 2 : 1; c.fillRect(X, Y, r, r); if (q > .5) { g.fillStyle = 'rgba(255,0,0,.3)'; g.fillRect(X / SG - .5, Y / SG - .5, 1, 1); } } });
  // лава течёт, дым поднимается, ветер метёт
  const zhivaya = (n, dx, dy, ya, ogni, predel) => {
    const m = MESTA[n], [kx_, ky_, kk] = m.krater;
    if (L.lava && n === M.dal[0]) tochkami(() => { const q = L.lava, Y = round(dy * ky), v = t0 * 26 * ky, per = 34 * ky; c.fillStyle = cv(ya, .35, 1); for (let i = 0; i < q.length; i += 2) { const u = ((q[i + 1] - v + 9 * sin(q[i] * .21)) % per + per) % per; if (u < per * .16) c.fillRect(q[i], q[i + 1] + Y, 1, 1); } });
    svet(kx_ + dx, ky_ + dy, 90 * kk, (.20 + .06 * sin(t0 * 2.3)) * ya);
    for (let i = 0; i < 90; i++) { const u = (h1(i * 1.9) + t0 * (.045 + .03 * h1(i))) % 1, y = ky_ + dy - 210 * u * kk, x = kx_ + dx + (30 * u * u + 22 * sin(u * 7 + t0 * .4) * u + (h1(i * 5.7) - .5) * (30 + 90 * u)) * kk; c.fillStyle = cv((.75 - .7 * u) * ya, 1, .7 * (1 - u)); c.fillRect(x, y, 1.3 / kx, 1.3 / ky); }
    m.veter.forEach(([x, y, q], i) => { for (let j = 0; j < 2; j++) { const u = (t0 * .22 + i * .31 + j * .5) % 1, a = sin(PI * u) * ya, X = x + dx + (u - .5) * 120 * q, Y = y + dy - (6 + 7 * j) * q, l = (j ? 20 : 27) * q; if (a > .08) lin([[X - l, Y], [X + l * .1, Y - 1.5 * q, X + l * .7, Y - q], [X + l * 1.15, Y - 2 * q, X + l, Y - 5.5 * q], [X + l * .85, Y - 8 * q, X + l * .66, Y - 5 * q]], cv(.95 * a, .03, 0), 2.2); } });
    ogni?.forEach(([x, y, q], i) => { if (y < predel) plamya(x + dx, y + dy + 1.2 * q, max(D.tel ? 34 : 0, 8.6 * q) * drozhit(i), .12 + .3 * sin(t0 * 5 + i * 1.7), .95 * ya, false); });
  };
  const zl = { x: 0, y: 0, vid: 0 };
  const zlodej = (vid, gor) => {
    const [x0, y0, s] = mestoZl(), x = x0 + round(sin(t0 * .53) * 5 * s * kx) / kx, y = y0 + round(sin(t0 * .9) * 9 * s * ky) / ky; Object.assign(zl, { x, y, vid }); if (vid <= 0) return;
    const r = L.zl[gor ? 0 : 1], X = round((x - 1186 * s - X0) * kx), Y = round((y - 467 * s - Y0) * ky), R = rot(s, round(cl(zev) * POZ));
    // гаснет - вместе с ним светлеет и то, что он закрывал
    tochkami(() => { const al = ss(0, .35, vid); for (const [q, i, m] of [[c, r.a, 1], [g, r.b, SG], [f, r.m, 1]]) { q.globalAlpha = al; q.drawImage(i, X / m, Y / m); } if (vid > .7) { c.drawImage(R.a, X + R.X, Y + R.Y); f.drawImage(R.m, X + R.X, Y + R.Y); } });
    const vz = D.faza === 'isp' && D.T > 12.6 && D.T < 18.6 ? [0, -.2] : D.faza === 'zhel' && D.T > 4.4 && D.T < 8.6 ? [.95, .8] : [cl((gde()[0] - x) / (M.W * .45), -1, 1), .8], gl = vid > .55 ? (vid - .55) / .45 : 0; if (gl) for (const a of [-83, 88]) { const X_ = x + (a + 27 * vz[0]) * s, Y_ = y + (23 * vz[1] - 4) * s; krug(X_, Y_, 17 * s * (.7 + .3 * gl), cv(gl, .1, .75)); svet(X_, Y_, 120 * s, .8 * gl); }
    for (const a of [419, 692]) svet(x + (a - 566) * s, y + 453 * s, 120 * s, .27 * vid); svet(x, y + 233 * s, 330 * s, .1 * vid); if (gor) svet(x - 9 * s, y - 277 * s, 200 * s, .22 + .05 * sin(t0 * 3));
  };
  // что у Блика на лице: [с какой секунды, рот раскрыт, полуширина, уголки, брови, большие глаза]. Берётся последняя строка, до которой дошло время
  const LICO = {
    dary: [[0, 0, .045, -.5, .35, 0], [9, .10, .045, -.7, .5, 0]],
    isp: [[0, .30, .055, .3, 0, 1], [T.cepi, .85, .100, .8, 0, 1], [3.1, 0, .060, -.5, -.35, 0], [6.2, .06, .055, -.2, 0, 0], [6.8, .12, .060, -.8, -.2, 0], [9.6, .05, .060, -1, .65, 0], [13.1, .50, .048, 0, 0, 0], [14.6, .05, .070, .7, .2, 0], [15.6, .12, .055, -.7, .75, 0], [19.1, .28, .050, -.3, .6, 0], [T.rassyp + .3, .55, .062, -.7, .8, 0], [T.drozh + .5, .75, .080, -.2, 0, 1]],
    zhel: [[0, .22, .050, -.4, .3, 0], [1.2, .05, .055, -.8, .55, 0], [4.5, .55, .055, -.9, .7, 0], [6.3, .05, .060, -1, 1, 0], [T.gasnet, 0, .070, .8, .5, 0]],
  };
  const lb = { t: -9, o: 0, w: .045, u: -.5, gr: .35, rad: 0, zl: 0 };
  const chuvstvo = (nal) => {      // лицо меняется плавно; пока злодей говорит, взгляд на нём
    const F = D.faza, kl_ = klyuch(D), stroki = LICO[F]; let q = [0, .10 + .45 * nal, .045 + .05 * nal, -.5 + 1.5 * nal, .35 * (1 - nal), nal > .4 ? 1 : 0]; if (stroki) for (const r of stroki) if (D.T >= r[0]) q = r;
    const zl_ = F !== 'vybor' && RECH.some((r) => r[0] === kl_ && D.T > r[1] - .15 && D.T < r[1] + r[3] + .25) ? 1 : 0, dt = t0 - lb.t, e = dt < 0 || dt > .5 ? 1 : 1 - exp(-dt * 9); lb.t = t0; for (const [n, v] of [['o', q[1]], ['w', q[2]], ['u', q[3]], ['gr', q[4]], ['rad', q[5]], ['zl', zl_]]) lb[n] += (v - lb[n]) * e;
    // губы не застывают: дрожат, когда грустно, и чуть дышат
    return { o: cl(lb.o + (lb.o > .08 ? .05 * sin(t0 * 6.1) : 0)), w: 1.42 * lb.w * (1 + .05 * sin(t0 * 2.3)), u: lb.u + (lb.gr > .5 ? .22 * sin(t0 * 17) * sin(t0 * 2.9) : 0) };
  };
  const blik = () => {      // прикован к камню и рвётся вверх; свободен - взлетает; выбрали не его - закрывает глаза, снова становится звездой и гаснет
    const F = D.faza, [x, y] = blikGde(), [, S, d, l] = M.blik, vid = F === 'dary' ? ss(6.1, 7.6, D.T) : 1, nal = D.dar === 3 && F === 'vybor' ? D.nal : 0, gas = F === 'zhel' ? D.T - T.gasnet : -1, pad = F === 'isp' ? cl((D.T - T.cepi) / 1.3) : gas > 2.4 ? cl((gas - 2.4) / 1.3) : 0, zem = PLO[e_].dary[3][1]; if (vid <= .02) return;
    const uh = F === 'isp' ? ss(T.cepi + .3, 4.5, D.T) : 0, ryv = pad || gas > 0 ? 0 : max(0, sin(t0 * 1.3)) ** 10 * (1 - nal), dr = nal * 4 * sin(t0 * 60), X = x + dr + 14 * uh * sin(t0 * 1.3) + 3 * ryv * sin(t0 * 47), Y = y - uh * (D.tel ? 130 : 86) + (pad ? 7 : 3) * sin(t0 * 1.9) - 9 * ryv;
    const [gx, gy] = gde(), al = c.globalAlpha; c.globalAlpha = vid; if (pad < 1) for (const zn of [-1, 1]) { const a = x + zn * d, bx = x + dr + zn * .30 * S, by = y + .30 * S - 9 * ryv; zvenya((q) => [mix(a, bx, q), mix(zem, by, q) + 15 * (1 - ryv) * 4 * q * (1 - q)], hypot(a - bx, zem - by), l, pad, 40 + zn * 9); if (!pad) { krug(a, zem, l * .7, cv(0)); lin([[a - l * .8, zem + 3], [a - l * .5, zem - l * .7], [a + l * .5, zem - l * .7], [a + l * .8, zem + 3]], cv(.9, .5, .3), 3); } }
    c.globalAlpha = al; const mig = t0 % 4.1 < .13 ? 1 : 0, rt = chuvstvo(nal), radT = lb.rad > .5 ? 1 : 0, sp = F === 'vybor' || F === 'dary' ? .30 * (1 - nal) * (1 - .7 * lb.zl) : 0, [zx, zy] = mestoZl(), vx = mix(cl((gx - X) / 260, -1, 1), cl((zx - X) / 260, -1, 1), lb.zl), vy = mix(gas > -2 && F === 'zhel' ? .2 : cl((Y - gy) / 160, -1, 1), cl((Y - zy) / 160, -1, 1), lb.zl);
    blikT(X, Y, S * (1 - .25 * (gas > 0 ? ss(0, 1.7, gas) : 0)), { forma: gas > 0 ? 1 - ss(1.1, 2.1, gas) : 1, veki: gas > 0 ? ss(0, .7, gas) : radT ? 0 : max(mig, sp), rad: gas > 0 ? 0 : radT, rt, gr: gas > 0 ? 0 : lb.gr, lx: vx, ly: vy, nak: .06 * sin(t0 * 1.1) + (radT ? .10 * sin(t0 * 5) : -.06) - .13 * lb.zl, ya: vid * (gas > 0 ? 1 - ss(2.1, 3.3, gas) : .88 + .12 * max(nal, uh)) });
    c.globalAlpha = vid; if (pad < 1) for (const [cy_, rx, ry, nk, j] of [[.24, .37, .10, .16, 3], [.47, .27, .075, -.20, 17]]) zvenya((q) => { const a = PI * (1.04 - 1.08 * q), u = rx * S * cos(a), v = ry * S * sin(a); return [X + u * cos(nk) - v * sin(nk), Y + cy_ * S + u * sin(nk) + v * cos(nk)]; }, PI * .62 * rx * S * 1.1, l * .86, pad, j, true); c.globalAlpha = al;
  };
  const podsvetka = (i) => {      // дар светится; сильнее, когда к нему подошли и отдают пламя
    const [x, y] = PLO[e_].dary[i], s = M.dar[i], b = D.dar === i ? .3 + .7 * D.nal : 0, Y = y - 200 * s; if (i === 2) for (const [X, h] of [[-72, 40], [-48, 54], [-24, 60], [0, 70], [24, 60], [48, 54], [72, 40]]) plamya(x + X * s, y - 160 * s, h * s * drozhit(X), .3 * sin(t0 * 4 + X), .8, false);
    if (i === 1) { const u = D.faza === 'zhel' ? ss(.8, 4.5, D.T) : 0; korona(L.kor, mix(x, M.W / 2, u), mix(y - 150 * s, M.zl[1] + M.H * (D.tel ? .30 : .36), u) - 10 - 5 * sin(t0 * 1.6), 1, 1 + b + u); if (u) return; }
    oreol(x, Y, 120 * s * (1 + b), i ? [.2, .2, .2] : [.25, .1, .35], (i === 1 ? .35 : .7) + .3 * sin(t0 * 2 + i) + b); svet(x, Y, 150 * s * (1 + .8 * b), .45 + .4 * b);
  };
  const krugNal = () => { if (D.nal < .02 || D.dar < 0) return; const [x, y, m] = gde(), R = M.vys * m * .62, p = new Path2D(); p.ellipse(x, y - 2, R, R * .3, 0, -PI / 2, -PI / 2 + 2 * PI * D.nal); kont(p, cv(1, .2, .6), 4); svet(x, y, R * 1.6, .4 * D.nal); };

  const ploshch = (dy) => {
    const F = D.faza, est = ['dary', 'vybor', 'isp', 'zhel'].includes(F), [x, y, m] = gde(), vidD = (i) => (F === 'dary' ? ss(.3 + 1.8 * i, 1.5 + 1.8 * i, D.T) : F === 'isp' || (F === 'zhel' && i !== D.vybor) ? 1 - ss(1, 3, D.T) : 1), risD = (i) => { if (i === 3) return blik(); const a = vidD(i); if (a <= .02) return; poloz(L.dary[i], 0, dy, a); if (a > .6) podsvetka(i); };
    const por = est ? [0, 1, 2, 3].sort((a, b) => PLO[e_].md[b][1] - PLO[e_].md[a][1]) : [], za = por.filter((i) => PLO[e_].md[i][1] >= D.o.z), pered = por.filter((i) => PLO[e_].md[i][1] < D.o.z);
    za.forEach(risD); { krugNal(); const b = 1 - .5 * D.nal, u = F === 'podem' ? ss(1.1, 2.9, D.T) : 1; plamya(x, y + dy + (1 - u) * (D.tel ? 760 : 420) - 60 * sin(PI * u) * (u < 1 ? 1 : 0), M.vys * m * dysh() * (.72 + .28 * b), kach() - D.o.vx * .16, .55 + .45 * b); } pered.forEach(risD);
  };
  // осколки башни: f_ для каждого даёт сдвиг, поворот и «золотой ли», null - его уже нет
  const skol = (f_, B = L.b) => { const pr = []; for (const b of B.k) { const p = f_(b); if (p) pr.push([b, p]); } tochkami(() => { for (const [q, kart] of [[c, 0], [f, 1]]) { for (const [b, [dx, dy, a, z]] of pr) { const X = (b.x + dx - X0) * kx, Y = (b.y + sm + dy - Y0) * ky, im = kart ? B.m : z ? B.z : B.a; if (a) { const e = cos(a), s = sin(a); q.setTransform(e, s, -s, e, X, Y); q.drawImage(im, b.ax, b.ay, b.w, b.h, -b.w / 2, -b.h / 2, b.w, b.h); } else { q.setTransform(1, 0, 0, 1, round(X - b.w / 2), round(Y - b.h / 2)); q.drawImage(im, b.ax, b.ay, b.w, b.h, 0, 0, b.w, b.h); } } q.setTransform(1, 0, 0, 1, 0, 0); } }); };
  // лавина монет проносится перед камерой и прячет переход от дальнего вида к крупному
  const zanaves = (T_) => { const q = (T_ - 8) / 1.8, l = L.kon?.sht; if (q <= 0 || q >= 1 || !l) return; const vh = ny / ky; poloz(l, 0, mix(-1.8, 1, q ** 1.3) * vh); svet(M.W / 2, Y0 + vh / 2, M.W * .5, .45 * sin(PI * q), 1.4);
    for (let j = 0; j < 300; j++) { const v = 1.5 + 1.5 * h1(j * 2.7), y = Y0 + vh * ((q - .10 - .62 * h1(j * 5.3)) * v * 1.9 + .0) - 40, r = (7 + 5.5 * (v - 1.5) * 2) * (D.tel ? 1.3 : 1); if (y < Y0 - 30 || y > Y0 + vh + 30) continue; const x = X0 + h1(j * 1.9) * nx / kx + 60 * (h1(j * 7.7) - .5) * q, k_ = max(.12, abs(cos(t0 * (7 + 8 * h1(j * 3.9)) + j))), a = 1.2 * (h1(j * 9.1) - .5) + t0 * (h1(j) - .5) * 3, sv = .62 + .45 * k_; for (const q_ of [c, f]) { q_.fillStyle = '#000'; q_.beginPath(); q_.ellipse(x, y, r + 3, r * k_ + 3, a, 0, 7); q_.fill(); } c.fillStyle = cv(sv, .42 - .34 * sv, 1); c.beginPath(); c.ellipse(x, y, r, r * k_, a, 0, 7); c.fill(); if (r > 11 && k_ > .4) { c.strokeStyle = cv(sv * .4, .8, .9); c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y, r * .6, r * k_ * .6, a, 0, 7); c.stroke(); } } };
  const ugolB = (t) => .05 + .08 * ss(.5, 6, t) + .46 * ss(5.6, ZAVAL + .2, t) ** 2;      // как клонится золотая верхушка
  const KADR = {
    ploshchadka() {
      const F = D.faza, P_ = F === 'podem' ? 1 - ss(.7, 3.1, D.T) : 0, tusk = F === 'zlo' ? ss(0, 2.6, D.T) : F === 'vid' || F === 'podem' ? 0 : F === 'isp' ? 1 - .75 * ss(12, 14.5, D.T) : 1, dx = round(-D.o.X * 2.2 * kx) / kx, sx = tryas * sin(t0 * 61) * .7, sy = tryas * cos(t0 * 73) * .7, dY = sm - 46 * P_ + sy * .3;
      tma = F === 'podem' ? ss(.3, 1.9, D.T) : F === 'isp' ? 1 - ss(T.vnesh - .35, T.vnesh, D.T) : F === 'zhel' ? 1 - ss(dlina(D) - 1.6, dlina(D) - .1, D.T) : F === 'vybor' && D.byl >= 0 ? ss(.1, 1.5, D.T) : 1;
      if (tusk < .996) poloz(L.dal, dx, dY); poloz(L.tusk, dx, dY, tusk < .996 ? tusk : 1); zhivaya(M.dal[0], dx, dY, 1 - .45 * tusk, L.ogni, tusk > .5 ? M.predel : 1e9);
      zl.vid = 0; if (['zlo', 'dary', 'vybor', 'isp', 'zhel'].includes(F)) { const r = rassypT(); zlodej(1 - ss(r, r + 3.4, D.T), D.T < r + .5); }
      const dp = (D.tel ? 420 : 250) * P_ + sy; { const u = cl(D.o.X / PLO[e_].sv + 2, 0, 4), i = min(3, floor(u)), a = L.pl[i] || L.pl[2], b = L.pl[i + 1] || L.pl[2]; poloz(a, sx, dp); if (b !== a) poloz(b, sx, dp, u - i); } ploshch(dp);
    },
    polet() {
      const u = D.T, [ox, oy] = okoGde(), W = M.W, H = M.H, dy = sm * .7 + 26 * (1 - ss(0, 5, u)) - 24 * ss(5, 21, u), lu = ss(T.doletel - .4, T.doletel + 1.4, u), sx = W / 1600; tma = ss(0, .8, u) * (1 - ss(T.polet - 2.6, T.polet - .1, u)); zl.vid = 0;
      poloz(L.pol, 0, dy); zhivaya(M.dal[2], 0, dy, .8, null, 1e9);
      if (lu > .01) poloz(L.luch[floor(t0 * 11) % 3], 0, dy - sm * .7, lu * (.8 + .2 * sin(t0 * 6)));
      const KR = [[700, 420, .16], [872, 404, .15], [764, 462, .20], [930, 486, .24], [640, 520, .27], [860, 548, .30], [1010, 590, .36], [560, 632, .40], [720, 590, .32], [1086, 716, .50], [470, 760, .54], [930, 706, .42]], za = (1 - ss(1.2, 5.5, u)) * H * .55, vper = 1 - .18 * ss(9, 21, u);
      KR.slice(0, ogney).forEach(([x, y, m], i) => { const X = W / 2 + (x - 800) * (D.tel ? .74 : 1) * vper + 9 * sin(t0 * 1.1 + i * 2), Y = mix(oy + 30, y * H / 900 + (D.tel ? 40 : 0), vper) + 7 * sin(t0 * 1.7 + i) + za * (.6 + h1(i)); letit(X, Y, m * (D.tel ? 1.35 : 1) * vper, -PI / 2 + (W / 2 - X) * .0011); });
      const [gx, gy, gm] = M.og, X = gx + 16 * sin(t0 * .8), Y = gy + 10 * sin(t0 * 1.3) + za * 1.1; letit(X, Y, gm, -PI / 2, 1, true);
      // Блик летит от плеча огонька в зрачок и остаётся в нём
      const b = ss(.8, T.doletel, u), bx = mix(gx + 120 * sx, ox, b) + 90 * sin(PI * b) * (D.tel ? .6 : 1), by = mix(gy - 160, oy + 8, b), vsp_ = exp(-max(0, u - T.doletel) * 1.6) * (u > T.doletel ? 1 : 0); const fm = 1 - ss(.50, .93, b), Sb = mix(M.blik[1] * .9, D.tel ? 115 : 90, b); if (fm > .02) blikT(bx, by, Sb, { forma: fm, rad: b < .3 ? 1 : 0, rt: { o: .45, w: .11, u: 1 }, ly: 1, nak: .35 * cos(PI * b), or: 1 - ss(.25, .55, b) }); else zvezda(bx, by, Sb * .4 * (1 + .08 * sin(t0 * 3) + 1.6 * vsp_), 1); if (vsp_ > .02) svet(ox, oy, 90, .9 * vsp_);
      // башня осыпается вокруг камеры
      L.glyby.forEach(({ x, y, q, s }, i) => { const v = (u - .4 - 13 * h1(i * 3 + 1) * (q > 60 ? .8 : 1)) * (.5 + q / 70), Y_ = y - H * .75 + (D.tel ? 260 : 150) * v + 26 * v * v, X_ = x + (x < W / 2 ? -1 : 1) * 12 * v; if (v > 0 && Y_ < H + q * 2) poloz(s, X_ - q * 1.6 - X0, Y_ - q * 1.6 - Y0); });
      if (lu > .01) for (let j = 1; j < 9; j++) svet(W / 2, oy + M.luch[0] * 1.1 * j / 8, 50 + 24 * j, .10 * lu);
      for (let i = 0; i < 700; i++) { const zn = i % 2 ? 1 : -1, v = (h1(i * 2.3) + t0 * (.10 + .16 * h1(i))) % 1, a = h1(i * 7.7) ** 1.6; c.fillStyle = cv(.2 + .4 * h1(i * 9.1), .95, .25); c.fillRect(W / 2 + zn * (W * .52 - W * .24 * a), H * (.35 + .75 * v), 1.4 / kx, 1.4 / ky); }
    },
    // башня издалека. Осколок живёт по своей формуле от времени, поэтому сцену можно открыть с любой секунды
    vnesh(i, u) {
      const W = M.W, H = M.H, cx = W / 2, yn = M.bs.y + sm, yv = yn - M.bs.h, K = L.kon, B = L.b, V = VNESH[i], tx = tryas * sin(t0 * 61) * .7, ty = tryas * cos(t0 * 73) * .7, m1 = D.tel ? 1.35 : 1; zl.vid = 0;
      if (i === 3) { poloz(L.pol, 0, sm); zhivaya(M.dal[2], 0, sm, .8, L.ogni && null, 1e9); } else { poloz(K.a, 0, sm); zhivaya(M.dal[2], 0, sm, .38, null, 1e9); }
      // пыль от обвала: расходится по земле и оседает
      const pyl = (v, te, he, sila = 1) => { if (v <= 0 || v > 7) return; const al = min(1, v * 3) * exp(-v * .42) * sila; for (let s = 0; s < 4; s++) { c.fillStyle = cv((.24 + .17 * s) * al, te, he); for (let j = s; j < 900; j += 4) { const e = h1(j * 1.3), r = (.12 + .95 * h1(j * 3.1)) * W * .52 * (1 - exp(-v * (.5 + e))), zn = j % 8 < 4 ? 1 : -1, x = cx + zn * r + 12 * sin(t0 * .7 + j), y = yn + 24 * h1(j * 7.7) - 210 * m1 * e * e * (1 - exp(-v * 1.1)) * (1 - .55 * r / W) + 26 * v * h1(j * 2.2); c.fillRect(x, y, (e > .5 ? 2 : 1) / kx, 1 / ky + .1); } } svet(cx, yn - 40, W * .32, .30 * al, 1.7); };
      const blesk = (x, y, s) => { if (s < .12) return; lin([[x - 9 * s, y], [x + 9 * s, y]], cv(s, 0, .3), 2); lin([[x, y - 9 * s], [x, y + 9 * s]], cv(s, 0, .3), 2); svet(x, y, 26, .45 * s); };
      const ogon = (x, y, v, nk, b) => { const fw = v / 3; zal(P([[x - fw, y - fw * 1.1], [x - fw * .8, y - v * .62, x + nk * fw, y - v], [x + fw * .8, y - v * .62, x + fw, y - fw * 1.1], [x + fw, y, x, y], [x - fw, y, x - fw, y - fw * 1.1]]), cv(.95 * b, .7, .95)); krug(x, y - fw * 1.05, fw * .5, cv(b, .1, .5)); svet(x, y - v * .3, v * 1.5, .3 * b); };
      if (i === 0) {      // золото стекает по башне сверху вниз, и вся она оседает в гору монет: сколько ушло от башни, столько прибыло в горе. Верхушка остаётся торчать
        const tO = 4.4, h = M.bs.h, Q = K.ku0, fr = 1.06 * (1 - ss(1.2, 4.2, u)) - .03, sk = osela(u), S = .52 * h * sk, hg = h * .36 * ss(tO, 8.3, u) ** .8, nk = .13 * ss(5.6, 8.4, u), droj = ss(3.6, tO, u) * 2.6 * (1 - .4 * sk), py = yn - hg, cn = cos(nk), sn = sin(nk), dt_ = cl(t0 - (K.tk || t0), 0, .05); K.tk = t0; const skach = abs(u - Q.t) > .3; if (u < Q.t - .3) K.leg = null; Q.do_(u); Q.katit(dt_);
        const verh = (x) => Q.verhu(x) + sm, pov = (x, y) => [cx + (x - cx) * cn - (y - py) * sn, py + (x - cx) * sn + (y - py) * cn], kuv = (x, y, bl) => { c.fillStyle = cv(.45 + .55 * bl, .35 - .3 * bl, 1); c.fillRect(x, y, (bl > .45 ? 2 : 1) / kx, (bl > .8 ? 2 : 1) / ky + .1); }; K.leg ||= new Map();
        // нижний ярус крошится о гору: часть осколков рассыпается в монеты на месте, часть отламывается, кувыркаясь наружу
        skol((b) => { const gold = b.v + .07 * (b.r2 - .5) > fr, o = K.leg.get(b); if (o) { const t = t0 - o.t, X = o.x + o.vx * t, Y = o.y + o.vy * t + 430 * t * t; if (!o.v || t > 1.8) return null; if (t > .1 && Y > verh(X) + o.gl) { o.v = 0; for (let j = 0; j < 5; j++) iskra(X + r2(-8, 8), Y - 3, r2(-150, 150), r2(-190, -30), .5 + .6 * rnd(), { te: .12, he: 1, g: 560 }); return null; } return [X - b.x, Y - b.y - sm, nk + o.w * t, 1]; }
          const [x, y] = pov(b.x, b.y + sm + S), d = verh(x) - y; if (u > tO && d < -10 + 34 * b.r1 * min(1, hg / 50)) { const zn = b.x < cx ? -1 : 1, ot = !skach && b.r3 < .42; K.leg.set(b, { t: t0, x, y, v: ot ? 1 : 0, vx: zn * (40 + 170 * b.r2) * m1, vy: -40 - 120 * b.r1, w: zn * (2 + 5 * b.r2), gl: 10 + 50 * b.r1 }); if (!ot && !skach) for (let j = 0; j < 3; j++) iskra(x + r2(-8, 8), min(y, verh(x)) - 3, r2(-150, 150), r2(-190, -30), .5 + .6 * rnd(), { te: .12, he: 1, g: 560 }); return ot ? [x - b.x, y - b.y - sm, nk, 1] : null; } return [x - b.x + tx + droj * sin(t0 * 57 + b.r1 * 9), y - b.y - sm + ty, nk < .004 ? 0 : nk, gold]; });
        if (fr > -.02 && fr < 1.02) { const y = yn - fr * h, w = mix(h * .34, h * .11, cl(fr)); svet(cx, y, w * 1.5, .55, 1.3); for (let j = 0; j < 3; j++) iskra(cx + r2(-w, w), y, r2(-30, 30), r2(20, 160), .5 + .7 * rnd(), { te: .12, he: 1, g: 420 }); }
        const sv = ss(1.6, 4.4, u); svet(cx, yn - h * .45 + S * .5, h * .60, .34 * sv); if (sv > .3) for (let j = 0; j < 22; j++) { const q = h1(j * 4.1), w = mix(h * .30, h * .09, q); if (q > fr) { const [x, y] = pov(cx + (h1(j * 9.3) * 2 - 1) * w, yn - q * h + S); if (y < verh(x) - 10) blesk(x, y, max(0, sin(t0 * 2.6 + j * 1.9)) ** 5 * sv); } }
        if (u > 2.2) { Q.polozh(1, tx * .4, sm + ty * .4); Q.kati(false, sm); svet(cx, yn - hg * .7, h * .40, .08 * ss(tO, 6.5, u), 1.3); for (let j = 0; j < 14; j++) { const x = cx + (h1(j * 5.7) * 2 - 1) * h * .5, z = h * .5 * h1(j * 8.1); if (Q.vys(x, z) > 8) blesk(x, Q.y(x, z) + sm, .8 * max(0, sin(t0 * 2.1 + j * 2.3)) ** 7); } }
        // монеты срываются со стен и падают на ближний склон
        for (let j = 0; j < 1000 * ss(2, 4.8, u); j++) { const v0 = .98 - .92 * h1(j * 4.7); if (v0 < fr) continue; const per = 1.1 + .7 * h1(j * 5.3), t = (h1(j * 2.9) + t0 / per) % 1 * per, zn = h1(j * 9.1) * 2 - 1, w = mix(h * .33, h * .10, v0), z = w * sqrt_(1 - zn * zn) + 40 * t * h1(j * 3.3), [xs, ys] = pov(cx + zn * w, yn - v0 * h + S), x = xs + zn * 46 * t, y = ys + z * .2 + 300 * t * t; if (y < Q.y(x, z) + sm - 2) kuv(x, y, .5 + .5 * sin(t0 * (14 + 9 * h1(j)) + j)); }
        pyl(u - tO, .15, 1, .55); const s = ss(7.6, 8.9, u), [xv, y0] = pov(cx, yv + 6 + S), xo = mix(xv, cx + .05 * W, s), yo = mix(y0, Q.y(cx + .05 * W, h * .16) + sm + 4, s * s) - 80 * sin(PI * s); svet(xo, yo - 10, 90 * m1, .4); plamya(xo, yo, mix(34, 78, s) * m1 * dysh(), kach() - .5 * sin(PI * s), 1); zanaves(u); return;
      }
      if (i === 1) {      // башня разваливается, осколки замирают - и встают обратно вокруг него
        K.leg ||= new Set(); const st_ = min(u, 4.3);
        skol((b) => { const t = st_ - 1.5 - 2 * (1 - b.v) - .3 * b.r1; if (t <= 0) return [tx, ty, 0, 0]; const e0 = 5.4 + 1.5 * b.v + .25 * b.r2, e = ss(e0, e0 + .8, u), ost = (1 - e) * (1 + .35 * sin(PI * cl(e))), vis = u > 4.3 ? 3 * sin(t0 * 1.6 + 9 * b.r1) : 0; if (e >= 1) { if (!K.leg.has(b)) { K.leg.add(b); if (b.r3 < .3) iskra(b.x, b.y + sm, r2(-60, 60), r2(-90, 20), .4, { te: .3, he: .8 }); } return [tx, ty, 0, 0]; }
          const dx = ((b.x - cx) * .75 + (b.r3 - .5) * 200 * m1) * (1 - exp(-t * .9)) * 1.7, dy = b.v * M.bs.h * (.10 + .62 * b.r2 * b.r2) * (1 - exp(-t * t * .9)) - 34 * t * b.r1; return [dx * ost + tx, (dy + vis) * ost + ty, (b.r1 - .5) * 3.4 * t * ost, 0]; });
        pyl(u - 2.6, .9, .2, .55 * (1 - ss(4.2, 5.2, u))); const v = u - 5.2; if (v > 0 && v < 1.5) for (const o of [0, .16]) { const r = (v - o) * W * .5; if (r > 4) { const q = new Path2D(); q.ellipse(cx, yv + 40, r, r * .30, 0, 0, 7); kont(q, cv(1 - (v - o) / 1.5, .15, .5), 3); } }
        const s = ss(1.7, 4.2, u) - ss(5.4, 7.3, u), yo = yv + 6 + 120 * m1 * s, sl = ss(5, 5.4, u) * (1 - .5 * ss(7, 8.4, u)); svet(cx, yo - 14, (100 + 30 * sl) * m1, .4 + .5 * sl); plamya(cx + 8 * s * sin(t0 * 2), yo, (36 + 16 * sl) * m1 * dysh(), kach(), 1, false); return;
      }
      if (i === 2) {      // огни со всей равнины встают кругом поодаль и кланяются; башня рассыпается, кружит и складывается в каменное пламя - памятник ему
        const tO = 4.6, h = M.bs.h, tS = (v) => 5.7 + 1.3 * v, R0 = min(h * .58, W * .40), RY = D.tel ? .30 : .20, gor = D.tel ? 900 : 440, KOL = [20, 28, 36, 44], zad = [], pered = [], yc = yn + 8;
        const VD = (r, e) => ss(3.6 + .12 * r + .2 * e, 4.2 + .12 * r + .2 * e, u) - ss(5.0 + .1 * r + .3 * e, 5.7 + .1 * r + .3 * e, u) + ss(7.7 + .09 * r + .15 * e, 8.2 + .09 * r + .15 * e, u);
        let j = 0; KOL.forEach((kol, r) => { for (let i_ = 0; i_ < kol; i_++, j++) { const t = u - .1 - 2.3 * h1(j * 2.3), a = 2 * PI * (i_ + .5 * (r % 2) + .3 * (h1(j * 6.1) - .5)) / kol, rx = R0 * (1 + .30 * r); if (t < 0) continue; const x1 = cx + rx * cos(a), y1 = yc + rx * RY * sin(a), beg = ss(0, 1.5, t), zn = cos(a) < 0 ? -1 : 1, x0 = sin(a) < -.3 ? cx + W * .42 * cos(a) : cx + zn * W * .56, y0 = sin(a) < -.3 ? gor + 20 + sm : y1 + (H * .97 + sm - y1) * max(0, sin(a)) * .8, x = mix(x0, x1, beg), y = mix(y0, y1, beg) - 14 * abs(sin(t * 9 + j)) * beg * (1 - beg) * 4, pk = VD(r, h1(j * 5.7)); if (x < -40 || x > W + 40) continue; (sin(a) < 0 ? zad : pered).push([x, y, 27 * m1 * (1 + .24 * sin(a) + .05 * r * sin(a)) * (.85 + .3 * h1(j * 8.3)) * (1 - .45 * pk), j, min(1, t * 4), (x < cx ? 1 : -1) * (.10 + 1.15 * pk)]); } }); pered.sort((a, b) => a[1] - b[1]);
        const vstali = (q) => { for (const [x, y, v, n, b, nk] of q) { c.fillStyle = f.fillStyle = '#000'; for (const z of [c, f]) { z.beginPath(); z.ellipse(x, y - v * .42, v * .38, v * .56, 0, 0, 7); z.fill(); } ogon(x, y, v * drozhit(n), nk + .12 * sin(t0 * 4 + n), b); } };
        // со всех сторон равнины к кругу текут реки огней
        const reki = (za) => { for (let j = 0; j < 260; j++) { const r = j % 5; if ((r < 3) !== za) continue; const [ax, ay] = [[.16, 0], [.50, 0], [.88, 0], [-.04, .86], [1.04, .80]][r], t = (u - .05 - 2.5 * h1(j * 2.9)) / (1.4 + .6 * h1(j * 4.4)); if (t <= 0 || t >= 1) continue; const y0 = mix(gor + 24, H * .98, ay) + sm, x1 = cx + [-.8, 0, .8, -1, 1][r] * R0 * 1.2, y1 = yc + (za ? -1 : .7) * R0 * RY, y = mix(y0, y1, t ** (ay ? .9 : 1.5)), x = mix(ax * W, x1, ss(0, 1, t) * .5 + t * .5) + W * .055 * sin(t * 5.2 + r * 1.9) * (1 - t) + (h1(j * 7.1) - .5) * 26, v = (6 + 17 * cl((y - sm - gor) / (H - gor))) * m1; ogon(x, y - 5 * abs(sin(t * 24 + j)), v * drozhit(j), .35 * (cx > x ? -1 : 1), min(1, t * 6) * min(1, (1 - t) * 5)); } };
        reki(true); vstali(zad);
        // вставшее на место - уже памятник; что ещё в воздухе - осколки башни: сперва расходятся, кружат вокруг оси, садятся снизу вверх
        if (u > tS(0)) skol((s) => (u > tS(s.v) + .62 + .12 * s.r1 ? [tx, ty, 0, 0] : null), K.st);
        skol((b) => { const t1 = tO + .55 * (1 - b.v) + .25 * b.r1, e1 = ss(t1, t1 + .7, u); if (e1 <= 0) return [tx + (u > 3.9 ? 1.6 * ss(3.9, tO, u) * sin(t0 * 59 + 9 * b.r1) : 0), ty, 0, 0]; if (b.r3 > .84) { const t = u - t1, dy = 260 * t * t - 40 * t; return b.y + sm + dy > yn + 16 ? null : [(b.x - cx) * .5 * t + (b.r2 - .5) * 120 * t, dy, (b.r1 - .5) * 5 * t, 0]; }      // лишний камень просто падает
          const [xt, yt, v] = K.cel.get(b), t2 = tS(v) + .12 * b.r2, e2 = ss(t2, t2 + .72, u); if (e2 >= 1) return null; const p = ss(t1, t2 + .5, u), vih = e1 * (1 - e2), r = (70 + 190 * b.r2) * m1 * vih, fi = (b.x < cx ? PI : 0) + 2 * PI * (.55 + .5 * b.r1) * p; return [mix(b.x, xt, p) - b.x + r * cos(fi), mix(b.y, yt, p) - b.y + r * .24 * sin(fi) - 46 * vih * b.r3, (b.r1 - .5) * 7 * vih, 0]; });
        pyl(u - tO - .35, .85, .15, .6); const gt = ss(7.5, 8, u); svet(cx, yn - h * .45, h * .5, .14 * ss(1.5, 4, u) + .16 * gt); reki(false); vstali(pered);
        // он спрыгивает с вершины и становится у подножия, маленький
        const s = ss(4.72, 6.5, u), xo = cx + 96 * m1 * sin(PI * s) * (1 - .3 * s), yo = mix(yv + 6, yc + R0 * RY * .52, s ** 1.7) - 46 * sin(PI * min(1, s * 1.5)); svet(xo, yo, 110 * m1, .36); plamya(xo, yo, 36 * m1 * dysh(), kach() - .6 * sin(PI * s), 1, s > 0); return;
      }
      // Блик выбран: башню изнутри рвёт белый свет, оба вылетают из неё
      const tV = .9, raz = ss(0, tV, u), b0 = 1 - ss(tV + .6, tV + 2.2, u);      // в сильном свечении Глаз не виден: шире нельзя
       skol((b) => { const t = u - tV - 1.25 * (1 - b.v) - .22 * b.r1; if (t <= 0) return [tx + 3 * raz * sin(t0 * 63 + 9 * b.r1), ty, 0, 0]; const zn = b.x < cx ? -1 : 1, dx = (zn * (50 + 250 * b.r2) * m1 + (b.x - cx) * 1.5) * t, dy = -(130 + 260 * b.r3) * t + .5 * 430 * t * t; if (b.y + sm + dy > yn + 30) return null; return [dx, dy, zn * (1 + 5 * b.r1) * t, 0]; });
      for (let j = 0; j < 9; j++) { const q = [], n = 9, dl_ = ss(.06 * j, .5 + .06 * j, u) * (1 - ss(tV + .5, tV + 1.6, u)); if (dl_ < .05) continue; for (let e = 0; e <= n * dl_; e++) { const v = 1 - e / n * (.5 + .5 * h1(j * 3)); if (v > 1.02 - (u - tV) / 1.25 && u > tV) continue; const w = mix(M.bs.h * .30, M.bs.h * .08, v); q.push([cx + w * (.9 * (h1(j * 7.1) * 2 - 1) * (e / n) ** .6 + .22 * (h1(j * 13 + e) - .5)), yn - v * M.bs.h]); } if (q.length > 1) lin(q, cv(1, 0, .1), 2.6); }
      svet(cx, yv + M.bs.h * .34, M.bs.h * (.2 + .26 * raz), .9 * raz * b0); if (u > tV && u < tV + 1.6) for (let j = 0; j < 7; j++) iskra(cx + r2(-50, 50), yv + M.bs.h * r2(0, .8) * ss(tV, tV + 1.5, u), r2(-420, 420), r2(-420, 60), .5 + .8 * rnd(), { te: .05, he: .15, g: 260 }); pyl(u - tV - 1, .8, .2, .8);
      const s = ss(tV - .1, V, u), dug = sin(PI * min(1, s * 1.15)) * 60 * m1, bx = mix(cx + 6, cx + 150 * m1, s), by = mix(yv - 4, H * .40 + sm, s ** 1.3) - dug; blikT(bx, by, mix(26, D.tel ? 150 : 128, s ** 1.4) , { rad: 1, rt: { o: .55, w: .115, u: 1 }, nak: .25 * sin(t0 * 3) }); letit(mix(cx - 6, cx - 90 * m1, s), mix(yv, H * .60 + sm, s ** 1.3) - dug, mix(.24, 1.25, s ** 1.4) * m1, -PI / 2);
    },
    kon() {
      const u0 = D.T, i = D.vybor, W = M.W, H = M.H, dl = dlina(D), K = L.kon, sy = tryas * cos(t0 * 73) * .7, V0 = VNESH[i], u = u0 - V0; tma = ss(.1, 1.1, u0) * (1 - ss(dl - 1.5, dl - .1, u0)); zl.vid = 0;
      if (i) tma *= 1 - ss(V0 - .55, V0 - .05, u0) + ss(V0, V0 + .8, u0); if (u < 0) return KADR.vnesh(i, u0);
      if (i === 0) {      // за спиной торчит золотая верхушка башни, клонится к нему и сыплет монетами; потом падает и заваливает. Он гаснет - и золото темнеет
        const F = ZAVAL, V = M.k0.v, x = W / 2 + D.k.x * W * .17, y = gora(x) + sm + 16, xb = W / 2 - W * M.k0.gx, yb = gora(xb) + sm + 26, h = M.k0.h * .44, tx = tryas * sin(t0 * 61) * .7, ty = tryas * cos(t0 * 73) * .7, prizh = ss(F - 1.2, F + .15, u), Q = K.ku1, dt_ = cl(t0 - (K.tk || t0), 0, .05), zh = 1 - ss(F + 1.1, F + 2.7, u), tem = ss(F + 1.4, F + 3.4, u), kuv = (X, Y, bl) => { c.fillStyle = cv(.40 + .60 * bl, .35 - .3 * bl, 1); c.fillRect(X, Y, (bl > .4 ? 2 : 1) / kx, (bl > .7 ? 2 : 1) / ky + .1); };
        K.tk = t0; const skach = abs(min(u, F + 6) - Q.t) > .3; if (u < Q.t - .3) K.leg2 = null; Q.xo = x; Q.do_(min(u, F + 6)); Q.katit(dt_); const verh = (X) => min(gora(X), Q.verhu(X)) + sm, ugol = (t) => ugolB(t) + .012 * sin(t0 * 1.3), th = ugol(u), pov = (rx, ry, a) => [xb + rx * cos(a) - ry * sin(a), yb + rx * sin(a) + ry * cos(a)]; poloz(K.a, 0, sm); zhivaya(M.dal[2], 0, sm, .38 * (1 - .5 * tem), null, 1e9); K.leg2 ||= new Set();
        skol((b) => {      // треть осколков отваливается по одному, остальное рушится разом
          const tf = b.r3 < .30 ? 1 + 6.6 * b.r3 / .30 : F + .10 * b.r1 + .12 * (1 - b.v), t = u - tf, rx = b.x - xb, ry = b.y + sm - yb; let a = t > 0 ? ugol(tf) : th, [X, Y] = pov(rx, ry, a);
          if (t > 0) { const vse = b.r3 >= .30; X += (vse ? -ry * 1.25 * (.75 + .5 * b.r2) : 30 + 130 * b.r1) * t; Y += (vse ? 60 : 0) * t + 470 * t * t; a += (b.r1 - .3) * 5 * t; if (Y > verh(X) + 4) { if (!K.leg2.has(b)) { K.leg2.add(b); if (!skach) for (let j = 0; j < 5; j++) iskra(X + r2(-14, 14), verh(X) - 4, r2(-210, 210), r2(-330, -60), .6 + .8 * rnd(), { te: .12, he: 1, g: 640 }); } return null; } }
          return [X - b.x + tx, Y - b.y - sm + ty, a, 1]; }, K.gol);
        if (u < F) svet(...pov(0, -h * .5, th), h * .55, .30);
        const sil = u < F ? mix(.20, 1, ss(.2, 7.2, u)) : 1 - ss(F, F + .7, u), pot_ = (za) => tochkami(() => { for (let j = 0; j < 820; j++) { if (h1(j * 3.7) > sil) continue; const z = (-3 + 15 * h1(j * 6.6) ** 1.4) * Q.d; if ((z < 0) !== za) continue; const per = 1.3 + .9 * h1(j * 5.1), t = (h1(j * 9.7) + t0 / per) % 1 * per, q = .08 + .92 * h1(j * 7.3), st = h1(j * 1.3) * 2 - 1, [xs, ys] = pov(st * mix(M.k0.h * .20, M.k0.h * .07, q), -h * q, th), vb = (h1(j * 8.8) < .80 ? 1 : -1) * (24 + 250 * V / 96 * h1(j * 2.2) ** 1.6), X = xs + vb * t, Y = ys + z * .4 * min(1, t * 2) + 330 * t * t; if (Y < Q.y(X, z) + sm - 3) moneta(L.monety, X, Y, j % 4 ? 5 : 6, floor(t * (12 + 12 * h1(j)) + j) % LM.V, 3 + j % 2); } }); pot_(true);
        poloz(K.gora, tx * .3, sm + ty * .3); for (const [X, Y, q] of K.bl) { const s = max(0, sin(t0 * 1.7 + q)) ** 6 * (1 - tem); if (s < .15) continue; lin([[X - 7 * s, Y + sm], [X + 7 * s, Y + sm]], cv(s, 0, .3), 2); lin([[X, Y - 7 * s + sm], [X, Y + 7 * s + sm]], cv(s, 0, .3), 2); svet(X, Y + sm, 22, .4 * s); }
        Q.polozh(0, tx * .3, sm + ty * .3); Q.kati(true, sm); svet(x, y + 14, W * .22, .30 * zh, 1.4); if (zh > .02) plamya(x, y, V * dysh() * (1 - .20 * prizh), kach() - D.k.v * .5 + .7 * prizh, .4 + .6 * zh);
        // монеты ложатся вокруг него: сначала по колено, после обвала - с головой. Идёт - расталкивает их
        const mh = Q.vys(x, 2 * Q.d); Q.polozh(1, tx * .3, sm + ty * .3); Q.kati(false, sm); pot_(false); if (abs(D.k.v) > .12 && mh > 6 && u < F) for (let j = 0; j < 2; j++) iskra(x + r2(-20, 20), y - r2(0, mh), D.k.v * r2(100, 320), r2(-150, -30), .4 + .4 * rnd(), { te: .12, he: 1, g: 560 });
        if (mh > V * .5) svet(x, y - mh * .45, 60 + 70 * zh, .85 * zh * (.8 + .2 * sin(t0 * 9)), 1.3); if (tem > .01) { c.fillStyle = `rgba(0,0,0,${.50 * tem})`; g.fillStyle = `rgba(0,0,0,${.70 * tem})`; for (const v of [c, g]) v.fillRect(X0 - 9, Y0 - 9, nx / kx + 18, ny / ky + 18); } zanaves(u0); return;
      }
      if (i === 2) {      // толпа кланяется камню и смотрит на камень. Он стоит у подножия, и его не видит никто
        const m = M.k2, sx = W / 2, x = sx + D.k.x * W * m.sh, y = m.Y + 62 + sm, yp = m.Y - 34 + sm, zh = 1 - ss(7.6, 12.2, u), VOL = (r, e) => 1 - ss(.9 + .10 * r + .3 * e, 1.7 + .10 * r + .3 * e, u) + ss(8.5 + .13 * r + .3 * e, 9.5 + .13 * r + .3 * e, u) - ss(13.2 + .08 * r + .3 * e, 14.1 + .08 * r + .3 * e, u); poloz(K.a, 0, sm); poloz(K.zemlya, 0, sm); zhivaya(M.dal[2], 0, sm, .3, null, 1e9); poloz(K.zem, 0, sm); poloz(K.sv, x - sx, y - m.Y, zh);
        K.tl ||= [0, 1, 2].map(() => sloj(true, () => {})); K.och ??= 0;
        // глаза: два тёмных зёрнышка в пламени. На словах «Все смотрят» открываются разом; kx_, ky_ - куда глядят
        const ochi = (X, Y, v, ot, kx_, ky_ = 0) => { if (ot < .15) return; const fw = v / 3, r = max(2.2, fw * .15), dx = cl(kx_, -1, 1) * fw * .24; c.fillStyle = '#000'; for (const zn of [-1, 1]) { c.beginPath(); c.ellipse(X + zn * fw * .36 + dx, Y - fw * (1.28 + .30 * ky_), r, r * 1.75 * ot, 0, 0, 7); c.fill(); } }, otkr = (n) => ss(2.15 + .1 * h1(n * 9), 2.3 + .1 * h1(n * 9), u) * ((t0 + 5 * h1(n * 2.2)) % (3.5 + 2 * h1(n)) < .12 ? 0 : 1);
        const shag_ = t0 - (K.t || 0), skolko = shag_ > .012 || !K.t ? 3 : shag_ > .0085 ? 2 : 1; K.t = t0; const og = K.og.map((o) => {
          // он заслонил кому-то камень - тот чуть отклоняется, чтобы видеть из-за него
          let X = sx + (m.rx + 8) * o.q * cos(o.a) + 3 * sin(t0 * 1.3 + o.j); const Y = K.dal(m.ry * o.q * sin(o.a)) + sm, d = X - x, mesh = sin(o.a) > .3 && o.r < 2 ? exp(-((d / (W * .055)) ** 2)) * ss(1.8, 2.6, u) : 0, zn = d < 0 ? -1 : 1; X += zn * mesh * 20; return [X, Y, o, zn * mesh * .55, VOL(o.r, h1(o.j * 5.7))]; }).filter(([X, Y]) => X > -40 && X < W + 40 && Y < H + 60).sort((a, b) => a[1] - b[1]);
        for (let j = 0; j < (D.tel ? 250 : 620); j++) { const q = h1(j * 3.1) ** .8, Y = m.Yh - (D.tel ? 40 : 66) + (D.tel ? 120 : 104) * q + sm, X = X0 + (h1(j * 1.7) + .012 * sin(t0 * .9 + j)) * nx / kx, pk = VOL(5 + 3 * (1 - q), h1(j * 5.1)), b_ = (.62 + .38 * q) * (.85 + .15 * sin(t0 * 5 + j * 1.3)) * (1 - .45 * pk), r = 1 + round(1.6 * q * h1(j * 2.6)); c.fillStyle = cv(b_, .55, .95); c.fillRect(X, Y, r / kx, max(1, round((r + 1) * (1 - .5 * pk))) / ky); if (j % 5 === 0) svet(X, Y, 16 + 14 * q, .30 * b_); }
        const kto = (Y, n) => (Y < yp - 6 ? 0 : n < og.length * .72 ? 1 : 2);      // 0 - за памятником
        for (let r = 0; r < skolko; r++) { const nom = K.och++ % 3, l = K.tl[nom]; for (const q of l.q) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, q.canvas.width, q.canvas.height); q.restore(); } dopis(l, () => { for (const [n_, [X, Y, o, mesh, pk]] of og.entries()) { if (kto(Y, n_) !== nom) continue; const s = .26 + 1.15 * ss(m.Yh, H, Y - sm), v = m.s * s * o.v * mix(drozhit(o.j), 1, .5), spina = sin(o.a) > .5; plamya(X, Y, v * (1 - .46 * pk), (X < sx ? 1 : -1) * (spina ? .5 : 1) * (.12 + 1.15 * pk) + .10 * sin(t0 * 3 + o.j) + mesh, (1.06 - .05 * o.r) * (.95 + .05 * sin(t0 * 2 + o.j * 1.7)) * (1 - .14 * pk), false, .30); if (!spina && o.r < 3 && v > 19) ochi(X, Y, v, otkr(o.j) * (1 - ss(.15, .5, pk)), (sx - X) / 200, 1); } }); }
        const svetlo = (...q) => { c.globalCompositeOperation = 'lighten'; for (const l of q) poloz(l); c.globalCompositeOperation = 'source-over'; };      // ореолы в слоях непрозрачные: обычным наложением они срезали бы соседей
        svetlo(K.tl[0]); poloz(K.pam, 0, sm); const klan = VOL(1, .5), yar = .30 * zh * (1 - .5 * klan); if (yar > .01) { const p = [], e = m.h / 1149; for (let q = PAM.niz; q > PAM.niz - PAM.vys; q -= 24) { const [d, r] = pamR(q); p.push([sx + (d + r) * e, yp - (1200 - q) * e]); p.unshift([sx + (d - r) * e, yp - (1200 - q) * e]); } c.fillStyle = `rgba(0,0,0,${yar})`; c.fill(P(p)); }      // чем слабее он, тем светлее камень
        svet(sx, yp - m.h * .30, m.h * .52, .12 + .10 * klan + .10 * (1 - zh)); svetlo(K.tl[1], K.tl[2]);
        // один маленький бежит прямо к нему. Останавливается, смотрит - и обходит: он шёл поклониться камню
        const idt = ss(3.1, 4.9, u), ob = ss(6.2, 7.5, u), a = .30 * PI, xr = sx + (m.rx + 8) * cos(a), yr = m.Y + m.ry * sin(a) + sm, st = xr > x ? 1 : -1, x1 = x + st * W * (D.tel ? .10 : .046), y1 = y + 10, kr_ = x > sx + 20 ? -1 : 1, x2 = sx + kr_ * m.h * .19, y2 = yp + 34, begi = 4 * (idt * (1 - idt) + ob * (1 - ob)), X = mix(mix(xr, x1, idt), x2, ob) + st * 40 * sin(PI * ob), Y = mix(mix(yr, y1, idt), y2, ob) - 12 * min(1, begi * 2) * abs(sin(t0 * 10)), nad = ss(4.6, 5.2, u) - ss(5.9, 6.5, u), pk = u < 3 ? VOL(0, .5) : ss(7.6, 8.2, u) - ss(13.2, 14.1, u), v = m.s * 1.18 * dysh() * mix(1, .86, ob);
        const on = () => { svet(x, y, m.rx * .55, .03 + .23 * zh, 1.3); plamya(x, y, m.v * dysh() * (.48 + .52 * zh) * (1 + .14 * nad), (kach() * (.3 + .7 * zh) - D.k.v * .5) + .45 * nad * st, (.46 + .54 * zh) * (zh < .02 ? .8 + .2 * sin(t0 * 3) : 1)); if (zh < .5 && zh > .01) for (let j = 0; j < 7; j++) { const q = (t0 * .32 + h1(j * 3.3)) % 1; c.fillStyle = cv(.34 * (1 - q) * (1 - zh), .2, 0); c.fillRect(x + 9 * sin(q * 7 + j) + 5 * (h1(j) - .5), y - m.v * (.42 + .9 * q), 1.4 / kx, 1.4 / ky); } };      // слабеет: дымок над головой
        const mal = () => { plamya(X, Y, v * (1 - .46 * pk), (X < (u < 5.6 ? x : sx) ? 1 : -1) * (.10 + 1.1 * pk), 1 - .2 * pk); ochi(X, Y, v, otkr(77) * (1 - ss(.15, .5, pk)) * (1 - ss(.35, .6, ob)), u < 5.5 ? (x - X) / 60 : (sx - X) / 90, u < 5.5 ? 0 : 1.3 * ss(5.5, 5.8, u)); }; if (Y < y) { mal(); on(); } else { on(); mal(); } return;
      }
      // власть: корона собирается над ним из его же искр, пламя горит в ней, взгляд Глаза ведёт он, а внизу бежит новый огонёк
      const [x, y, m_] = gde(), b = D.k.b, dY = sm + sy * .3, tk = T.korona - V0, sb_ = cl((u - tk + SBOR) / SBOR), sel = ss(0, 1, sb_), vk = ss(tk + .2, tk + 1.6, u), [lx, ly] = naRavnine(...D.k.l), [ox, oy, es] = okoGde(), oko = G.eyes()[0], ex = ox + es * .8 * sin(oko?.yaw || 0) * cos(oko?.pitch || 0), ey = oy - es * (.04 + .8 * sin(oko?.pitch || 0)); poloz(L.tusk, 0, dY); zhivaya(M.dal[0], 0, dY, .6, null, 1e9);
      if (vk > .02) {
        // пятно света: внутри него видна сама земля, ярче всего в середине. Дальше от нас - меньше
        const RX = M.W * (D.tel ? .135 : .078) * (.66 + .50 * D.k.l[1]), RY = RX * .30, el = new Path2D(); el.ellipse(lx, ly, RX, RY, 0, 0, 7); for (const q of [c, f, g]) { q.save(); q.clip(el); } poloz(L.dal, 0, dY, vk); for (const q of [c, f, g]) q.restore();
        const zem = [0, 1, 2, 3].map(() => new Path2D()), SH = D.tel ? 5200 : 6400; for (let j = 0; j < SH; j++) { const X = h1(j * 1.31) * M.W, Y = mix(M.k1.y0 - 24, M.k1.y1 + 24, h1(j * 2.77)) + dY, r = hypot((X - lx) / RX, (Y - ly) / RY); if (r > 1) continue; const l = (3 + 9 * h1(j * 4.1)) * (.6 + .4 * D.k.l[1]), q = zem[min(3, floor(4 * r * r))]; q.moveTo(X - l, Y); q.lineTo(X + l, Y + 1.5 * (h1(j * 6.3) - .5)); } zem.forEach((q, n) => kont(q, cv((1 - .17 * n) * vk, .06 + .05 * n, .30), 2.4)); kont(el, cv(.62 * vk, .16, .28), 2.2);
        // лучи: каждый кончается в своей точке этого круга, поэтому края света - касательные к нему, а низ лежит на земле
        const puch = [0, 1, 2, 3].map(() => new Path2D()); for (let j = 0; j < 270; j++) { const r = sqrt_(h1(j * 4.3)), a = 6.283 * h1(j * 7.9), X = lx + RX * r * cos(a), Y = ly + RY * r * sin(a), xs = ex + es * .07 * r * cos(a), ys = ey + es * .07 * r * sin(a), q = (h1(j * 1.7) + t0 * (.13 + .10 * h1(j))) % 1, q1 = min(1, q + .035 + .07 * h1(j * 8.3)), pp = puch[min(3, floor(4 * h1(j * 2.9) * (1 - .35 * r)))]; pp.moveTo(mix(xs, X, q), mix(ys, Y, q)); pp.lineTo(mix(xs, X, q1), mix(ys, Y, q1)); } puch.forEach((q, n) => kont(q, cv((.30 + .15 * n) * vk, .22, .22), 2.1));
        for (let q = .06; q < .98; q += .10) svet(mix(ex, lx, q), mix(ey, ly, q), 16 + RX * .85 * q, .20 * vk); svet(lx, ly, RY * 2.4, .75 * vk, RX / RY / 2);
      }
      if (b.st === 1) { const [bx, by] = naRavnine(b.u, b.v), v = (D.tel ? 50 : 36) * (.75 + .4 * b.v) * (1 - .35 * b.zhar); for (let j = 1; j < 6; j++) krug(bx - 11 * j, by - 3 - 4 * h1(j + floor(t0 * 9)), 1.8, cv(.8 - .13 * j, .6, .9)); plamya(bx, by + 4 - 5 * abs(sin(t0 * 9)), v * drozhit(3), -.5, 1, false); }
      poloz(L.pl[2], 0, sy);
      // он теперь сам хозяин башни: пламя выше, под короной темнее, за спиной тянется мантия
      const V = M.vys * m_ * mix(1, M.k1.dl, sel), Vk = V * dysh() * (1 - .06 * exp(-max(0, u - tk) * 5) * (u > tk ? 1 : 0)); plamya(x, y + sy, Vk, kach() * (1 - .7 * sel), 1); if (sb_ < 1) koronaSbor(K.kor, x, y - V * .47 + sy, sb_, x, y - V * .42 + sy, V * .75); else korona(K.kor, x, y - V * .47 + sy, 1, 1 + .5 * vk + 1.2 * vsp);
    },
    titry() { tma = 0; zl.vid = 0; },
  };
  // титры - обычным текстом поверх темноты
  const TITRY = [['Блик вернулся в зрачок.', 1.2], ['Последняя нота прозвучала.', 4.6], ['ASCII-глаз', 8.2], ['Оркестр - VSCO 2, Versilian Studios', 11.4], ['Хор - Sonatina, Mattias Westlund', 14.6], ['Спасибо за свет.', 17.8]];
  const titry = () => { for (const [i, [s, t]] of TITRY.entries()) if (D.faza === 'titry' && D.T > t && !hint['t' + i]) { hint['t' + i] = true; iz.podpis(s, 2.9, .46); } };

  const draw = (gl, I) => {
    const S = progret(gl); mera(); if (!S.proveren() || !zaprosy[e_]?.est) { if ((S.oshibka || sbojKart) && !st.oshibka) { st.oshibka = S.oshibka || sbojKart; console.warn('вершина:', st.oshibka); } return; }
    const n0 = performance.now(); zagotovit(I); titry();
    [c, f, g, KX, TON] = [osnA, osnB, osnG, 1, 1.15 / kx]; for (const q of [c, g, f]) { const m = q === g ? SG : 1; q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, nx, ny); q.setTransform(kx / m, 0, 0, ky / m, -X0 * kx / m, -Y0 * ky / m); }
    if (vneshT() >= 0) { const u = vneshT(); tma = ss(0, .3, u) * (1 - ss(VNESH[3] - .4, VNESH[3] - .02, u)); KADR.vnesh(3, u); } else (KADR[D.faza === 'vse' ? 'titry' : D.faza] || KADR.ploshchadka)(); if (chast.length && tma > .02) tochki();
    // Глаз ядра: стоит на своём месте кадра, смотрит на огонька; в темноте его нет
    const e = G.eyes()[0]; if (e) { const [x, y, s] = okoGde(), vid = tma > .05 && D.faza !== 'titry' && D.faza !== 'vse', [hx, hy] = gde(); e.x = vid ? (x - X0) * k : -4000; e.y = vid ? (y - Y0) * k : -4000; e.s = s * k; if (D.faza === 'polet') e.nextBlink = G.now() + 4; const tx = (hx - X0) * k, ty = ((D.faza === 'polet' ? M.og[1] : hy) - Y0) * k; const izd = vneshT() >= 0 || (D.faza === 'kon' && D.T < VNESH[D.vybor]), vK = vid && izd ? [M.W / 2, M.bs.y - M.bs.h * .4 + sm] : vid && D.faza === 'kon' ? (D.vybor === 1 ? naRavnine(...D.k.l) : D.vybor ? [M.W / 2, M.k2.Y - M.k2.h * .5 + sm] : [M.W * .24, 60]) : null; G.world.debugTarget = vK ? { x: (vK[0] - X0) * k, y: (vK[1] - Y0) * k } : vid ? { x: e.x + (D.faza === 'polet' ? 0 : (tx - e.x) * .5), y: e.y + (ty - e.y) * (D.faza === 'polet' ? .12 : .9) } : null; }
    const cel = gl.getParameter(gl.FRAMEBUFFER_BINDING), u = S.u; S.razmer(I.cols, I.rows); gl.useProgram(S.p);
    if (!S.tC) { S.tC = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, S.tC); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); }
    for (const [n, tx, h, un] of [[8, S.tA, osnA, 'uA'], [9, S.tB, osnB, 'uB'], [10, S.tC, osnG, 'uC']]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, h.canvas); gl.uniform1i(u[un], n); }
    gl.uniform2f(u.uGrid, nx, ny); gl.uniform2f(u.uGs, 1 / SG / osnG.canvas.width, 1 / SG / osnG.canvas.height); gl.uniform4f(u.uZl, (zl.x - X0) * kx, (zl.y - Y0) * ky, 1000 * M.zl[2] * kx, zl.vid); gl.uniform1f(u.uTma, tma); { const [x, y, s] = okoGde(); gl.uniform4f(u.uOko, (x - X0) * kx, (y - Y0) * ky, 1.55 * s * kx, 1.0 * s * ky); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.clearBufferuiv(gl.COLOR, 0, new Uint32Array(4)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel); gl.useProgram(S.raz); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(S.sv.p); gl.uniform1i(S.sv.u.uP, 7); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    const ms = performance.now() - n0; st.ms = st.ms ? st.ms * .95 + ms * .05 : min(ms, 5); st.pik = max(st.pik || 0, D.T > .5 ? ms : 0);
  };
  naUroven(iz.uroven ?? 0);
  for (const [n, f_] of SL) addEventListener(n, f_, true);
  if (iz.derzhu) { const n = iz.derzhu(); for (const q of n.kl) if (KEYS[q]) kl.add(q); for (const [id, x, y] of n.pal) pal.push({ id, x, y }); }
  return { st, kl, shag, draw, naUroven, kamen: () => null, naRavnine: (u, v) => { const [x, y] = naRavnine(u, v); return [(x - X0) * k, (y - Y0) * k]; }, get D() { return D; }, naEkran: (X, z) => { const [x, y] = vKadr(PLO[e_], X, z); return [(x - X0) * k, (y - Y0) * k]; },
    stop() { akt = false; blur(); G.world.debugTarget = null; for (const [n, f_] of SL) removeEventListener(n, f_, true); },
    vFazu(f_, T_ = 0, v_ = 3) { D.faza = f_; D.T = T_; D.sob.length = 0; if (['zhel', 'kon'].includes(f_)) D.vybor = v_; if (['isp', 'polet', 'titry'].includes(f_)) D.vybor = D.dar = 3; } };      // для кадров и проверок
}
