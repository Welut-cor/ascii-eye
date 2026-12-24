// Глава VII, часть 1: зал с органом и бой. Здесь только правила и числа (без страницы и картинки), их проверяют _igra/proverka/boj.mjs и boj_raschet.mjs.
// Площадка сверху: начало координат в её середине, x вправо, y вниз. Мера - единица макета (ПК 1600 на 900, телефон 780 на 1688).
// Орган ведёт счёт: доля 0,6 с. У заклинания такт вступления и семь тактов ударов, все удары приходятся на доли.
// Пунктир всегда значит одно: сюда сейчас ударит. От пунктира до удара - две доли, 1,2 с.
const { min, max, abs, sin, cos, hypot, atan2, PI, floor, sign, exp } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const DOL = .6, TAKT = 4 * DOL, VSTUP = TAKT, DLIT = 28 * DOL, PRED = 2 * DOL;
export const ZAKL = ['klavishi', 'vzglyad', 'cepi', 'pepel', 'kolca'];
export const KORONA = [7, 6, 5, 3, 1, 0];          // сколько зубцов горит, когда выдержано 0, 1 ... 5 заклинаний; последним гаснет средний
// pole - площадка, kol - она же для колец; klav - сколько клавиш; skor - бег; glaz - от его глаз до середины площадки; volna - скорость волны;
// prohod - полширины разрыва в волне; kamen - радиус удара камня; tl - толщина кольца
export const POLE = {
  pk: { pole: [760, 420], kol: [940, 548], klav: 12, skor: 350, glaz: 448, oko: 44, volna: 430, prohod: 66, kamen: 52, tl: 25 },
  tel: { pole: [680, 720], kol: [700, 860], klav: 7, skor: 420, glaz: 828, oko: 69, volna: 640, prohod: 82, kamen: 68, tl: 30 },
};
export const R_OG = 13, GOR = .7, NEUYAZ = 1, ZHIZN = 2;       // радиус огонька; сколько горит клавиша; передышка после попадания; какое попадание гасит (решение пользователя 24.12: второе)
// Внутри заклинания пламя не отрастает, новое начинается с полного (решение пользователя 24.12)
// Погас - то же заклинание становится чуть мягче, до MILOST раз: дольше передышка, шире проходы, меньше клавиш и цепей. Первая попытка - всегда в полную силу
export const MILOST = 4;
export const legche = (D) => D.milost / MILOST;
export const ZHIV_CEP = 7 * DOL, SH = 122, CENTR = 16;         // сколько держится цепь; промежуток между кольцами; раскалённая середина

// Сцена в зале, секунды
export const ZAL = { voshel: 2.4, obryv: 6, vstal: 12.3, ischez: 13.3, glaza: 14.3, svet: 16.4, boj: 21.6,
  rech: [[7, 3.3, 'Не хватает одной ноты. Всегда одной.'], [10.7, 1.9, 'Ну надо же.'], [14.7, 2, 'Многие шли.'], [18.3, 2.9, 'Посмотрим, чего ты стоишь.']] };
// Конец (решение пользователя 24.12: «огонёк вспыхивает», ступеней нет): кольца схлопываются на огоньке, темнота, столб огня, пролом, взлёт
export const KON = { shlop: 1.2, vspyh: 2.4, prolom: 2.62, vverh: 4.2, vse: 6.4 };
const POGAS = 1.9;

export function nachalo(mesto = 0, tel = false, sluch = Math.random) {
  const D = { T: 0, t: 0, n: 0, faza: 'zal', tel, g: POLE[tel ? 'tel' : 'pk'], P: [0, 0], o: { x: 0, y: 0, vx: 0, vy: 0, hod: -PI / 2, beg: 0 }, zh: ZHIZN, neuyaz: 0, celT: 9,
    ud: [], kol: [], plan: [], sl: 0, veter: 0, popad: 0, gibelej: 0, milost: 0, zamerli: null, sob: [], sluch };
  if (mesto >= 1 && mesto <= 5) naZakl(D, mesto - 1); else if (mesto >= 6) { naZakl(D, 4); D.t = DLIT - 1e-6; D.kol.forEach((k) => { k.r = radius(D, k); }); }
  D.P = razmer(D); if (mesto <= 1) D.o.y = D.P[1] * .22;
  return D;
}
export const razmer = (D) => { const a = D.g.pole, b = D.g.kol, k = D.n === 4 ? ss(-VSTUP, -.9, D.t) : D.n > 4 ? 1 : 0; return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; };
function naZakl(D, n) { Object.assign(D, { faza: 'boj', n, t: -VSTUP, T: 0, ud: [], kol: [], sl: 0, veter: 0, zh: ZHIZN, neuyaz: 0, celT: 9 }); D.plan = PLAN[ZAKL[n]](D); }
// повернули телефон: площадка другая, заклинание начинается заново
export function podEkran(D, tel) {
  if (D.tel === tel) return;
  const byl = D.g; D.tel = tel; D.g = POLE[tel ? 'tel' : 'pk']; D.o.x *= D.g.pole[0] / byl.pole[0]; D.o.y *= D.g.pole[1] / byl.pole[1];
  if (D.faza === 'boj' || D.faza === 'gibel') naZakl(D, D.n); D.P = razmer(D);
}
export const radiusOgnya = (D) => R_OG * (.55 + .45 * D.zh / ZHIZN);

// --- где сейчас кольцо: сжимаются все вместе и понемногу быстрее
const proshlo = (D, t = D.t) => (t <= 0 ? 0 : (47 * t + .45 * t * t) * (1 - .3 * legche(D)));
export const radius = (D, k) => k.r0 - proshlo(D);
const ugol = (a) => atan2(sin(a), cos(a));
export const polshcheli = (R, l = 0) => (1 + .5 * l) * max(.33 * (1 + 26 / R), min(1.2, 56 / R));      // l - поблажка (legche)
export const ugolKolca = (k, t) => k.a + k.om * max(0, t);

// --- бьёт ли в точке (x, y) в миг t то, что уже видно. Этой же функцией пользуются проверки, когда ищут безопасный путь
export function opasno(D, x, y, t, r = radiusOgnya(D), znaet = 1e9) {
  for (const u of D.ud) {
    if (u.t0 > znaet) continue;
    if (u.vid === 'klav') {
      if (t < u.h || t > u.h + GOR) continue;
      const W = D.P[0] / D.g.klav; for (const k of u.k) if (abs(x - (k + .5) * W + D.P[0] / 2) < W / 2 - 1 + r * .35) return u;
    } else if (u.vid === 'volna') {
      if (t < u.h) continue;
      const dx = x - u.x0, dy = y + D.g.glaz, d = hypot(dx, dy), R = u.r0 + D.g.volna * (t - u.h);
      if (abs(d - R) < 9 + r * .5) { const a = atan2(dx, dy); if (!u.a.some((q) => abs(a - q) < u.pol - r * .4 / d)) return u; }
    } else if (u.vid === 'cep') {
      if (t >= u.h && t <= u.kon && doLinii(x, y, u.l) < 8 + r * .6) return u;
    } else if (u.vid === 'kamen') {
      if (t >= u.h && t <= u.h + .1 && hypot(x - u.x, y - u.y) < D.g.kamen + r * .4) return u;
    }
  }
  if (D.kol.length && t >= 0) {
    const d = hypot(x, y); if (d < CENTR + r * .5) return D.kol;
    const S = proshlo(D, t), a = atan2(y, x);
    for (const k of D.kol) { const R = k.r0 - S; if (R > 46 && abs(d - R + D.g.tl / 2) < D.g.tl / 2 + r * .5 && abs(ugol(a - ugolKolca(k, t))) > polshcheli(R, legche(D)) - r * .4 / R) return k; }
  }
  return null;
}
export function doLinii(x, y, [a, b, c, d]) { const vx = c - a, vy = d - b, k = clamp(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy || 1)); return hypot(x - a - vx * k, y - b - vy * k); }

// --- заклинания: что и когда появляется. t - когда виден пунктир, удар через PRED
const pered = (D, a) => { for (let i = a.length - 1; i > 0; i--) { const j = floor(D.sluch() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dolyami = (spis, f) => spis.map((d, i) => ({ t: d * DOL, f: (D, t) => f(D, t + PRED, i, d) }));
const ryad = (n, sh = 1, ot = 0) => Array.from({ length: n }, (_, i) => ot + i * sh);
const rezhe = (D, spis) => (legche(D) > .4 ? spis.filter((d, i) => i % 3 !== 2) : spis);      // с третьего повтора каждый третий удар пропущен
const PLAN = {
  // I. Пол - клавиши. Своя клавиша огонька бьёт всегда, соседняя хотя бы с одной стороны цела; дальше - через одну, как трель
  klavishi: (D) => dolyami(rezhe(D, ryad(13, 2)), (D, h, i) => {
    const N = D.g.klav, W = D.P[0] / N, sv = clamp(floor((D.o.x + D.P[0] / 2) / W), 0, N - 1), k = new Set([sv]);
    if (i % 6 >= 3 + 2 * legche(D)) for (let j = sv % 2; j < N; j += 2) k.add(j);
    else {
      const skolko = max(2, (D.tel ? (i < 4 ? 2 : 3) : i < 3 ? 3 : i < 7 ? 4 : 5) - floor(3 * legche(D)));
      for (const j of pered(D, ryad(N))) { if (k.size >= skolko) break; k.add(j); if (![sv - 1, sv + 1].some((q) => q >= 0 && q < N && !k.has(q))) k.delete(j); }
    }
    D.ud.push({ vid: 'klav', t0: h - PRED, h, k: [...k].sort((a, b) => a - b), kon: h + GOR });
  }),
  // II. Кольца волны из его глаз. Разрыв всегда не там, где стоишь, но туда можно успеть
  vzglyad: (D) => dolyami(legche(D) > .4 ? [0, 4, 8, 12, 16, 20, 24] : [0, 4, 8, 10, 12, 14, 16, 18, 20, 22, 24], (D, h, i) => {
    const g = D.g, x0 = i % 2 ? g.oko : -g.oko, kraj = D.P[0] / 2 - g.prohod - 6, dal = g.skor * (i < 3 ? 4 : 2) * DOL * .5;
    const mesta = [], vzyat = (zn) => { const x = D.o.x + zn * mix(g.prohod * 2 + 6, max(dal, g.prohod * 2 + 30), D.sluch()); return abs(x) <= kraj ? x : null; };
    const zn = D.sluch() < .5 ? -1 : 1, a = vzyat(zn) ?? vzyat(-zn) ?? (D.o.x > 0 ? -1 : 1) * kraj * .3; mesta.push(a);
    if (i < 2) { const b = vzyat(a > D.o.x ? -1 : 1); if (b != null) mesta.push(b); }
    const r0 = g.glaz - D.P[1] / 2 - 6, ug = mesta.map((x) => atan2(x - x0, g.glaz)), on = atan2(D.o.x - x0, g.glaz + D.o.y), pr = g.prohod / g.glaz;
    const pol = clamp(min(...ug.map((a) => abs(a - on))) - .05, pr, pr * (1 + .6 * legche(D)));      // поблажка расширяет разрыв, но не до того места, где стоит огонёк
    D.ud.push({ vid: 'volna', t0: h - PRED, h, x0, r0, a: ug, pol, kon: h + (D.P[1] + 90) / g.volna + .1 });
  }),
  // III. Цепи бьют насквозь через огонька и остаются
  cepi: (D) => dolyami(rezhe(D, ryad(13, 2)), (D, h, i) => {
    const novye = [];
    for (let j = 0; j < (i > 2 && i % 2 && i / 13 > legche(D) ? 2 : 1); j++) for (let raz = 0; raz < 40; raz++) {
      const px = j ? (D.sluch() - .5) * D.P[0] * .8 : D.o.x + (D.sluch() - .5) * 8, py = j ? (D.sluch() - .5) * D.P[1] * .8 : D.o.y + (D.sluch() - .5) * 8;
      const l = poperyok(D.P, px, py, PI * D.sluch());
      if (hypot(l[2] - l[0], l[3] - l[1]) < D.P[1] * .5 || !estKuda(D, [...novye, l], h)) continue;
      novye.push(D.sluch() < .5 ? l : [l[2], l[3], l[0], l[1]]); break;
    }
    for (const l of novye) D.ud.push({ vid: 'cep', t0: h - PRED, h, l, kon: min(h + ZHIV_CEP * (1 - .5 * legche(D)), DLIT - .15) });
  }),
  // IV. Ветер сносит, сверху падают горящие камни: видна тень. Каждый второй - туда, куда огонька снесёт, если ничего не делать
  pepel: () => dolyami(ryad(25), (D, h, i) => {
    const kamen = (x, y) => { const kx = D.P[0] / 2 - 20, ky = D.P[1] / 2 - 20; D.ud.push({ vid: 'kamen', t0: h - PRED, h, x: clamp(x, -kx, kx), y: clamp(y, -ky, ky), kon: h + .6 }); };
    if (i % 2 === 0) kamen(D.o.x + D.o.vx * .12 + D.veter * PRED * .92 + (D.sluch() - .5) * 16, D.o.y + D.o.vy * .12 + (D.sluch() - .5) * 16);
    else { const a = 2 * PI * D.sluch(), r = D.g.kamen * (1.7 + 1.6 * D.sluch()); kamen(D.o.x + r * cos(a), D.o.y + r * sin(a)); }
    if (i > 1) for (let j = 0; j < (i > 13 ? 3 : i > 6 ? 2 : 1); j++) kamen((D.sluch() - .5) * D.P[0], (D.sluch() - .5) * D.P[1]);
  }),
  // V. «Дезинтеграция»: кольца сжимаются к середине одно за другим, проходы у соседних - в разных сторонах
  kolca: (D) => {
    let a = D.sluch() * 2 * PI, zn = D.sluch() < .5 ? -1 : 1;
    D.kol = ryad(17).map((i) => { if (D.sluch() < .4) zn = -zn; a += zn * (.8 + .55 * D.sluch()); return { i, r0: 96 + i * SH, a, om: (i % 2 ? 1 : -1) * .09 }; }); D.kol = rezhe(D, D.kol);
    return [];
  },
};
export const VETER = [1, -1, 1, -1];                                           // куда дует: меняется каждые семь долей, сильнее с каждым разом
const sila = (D) => { if (D.n !== 3 || D.t < -DOL) return 0; const i = clamp(floor(D.t / (7 * DOL)), 0, 3), u = D.t - i * 7 * DOL; return VETER[i] * (120 + 32 * i) * ss(0, .5, i ? u : u + DOL) * (1 - ss(DLIT - .6, DLIT, D.t)); };
// отрезок через (x, y) под углом a от края до края площадки
function poperyok([w, h], x, y, a) {
  const e = [cos(a), sin(a)]; let t0 = -1e9, t1 = 1e9;
  for (const [p, d, l] of [[x, e[0], w / 2], [y, e[1], h / 2]]) if (abs(d) > 1e-6) { const q = [(-l - p) / d, (l - p) / d].sort((u, v) => u - v); t0 = max(t0, q[0]); t1 = min(t1, q[1]); }
  return [x + e[0] * t0, y + e[1] * t0, x + e[0] * t1, y + e[1] * t1];
}
// есть ли рядом место, куда уйти от новых цепей, не задев тех, что уже висят
function estKuda(D, novye, h) {
  const stoit = D.ud.filter((u) => u.vid === 'cep' && u.kon > D.t).map((u) => u), r = R_OG; let n = 0;
  for (let i = 0; i < 16; i++) for (const d of [48, 84, 120, 165, 215]) {
    const a = i * PI / 8, x = D.o.x + d * cos(a), y = D.o.y + d * sin(a);
    if (abs(x) > D.P[0] / 2 - r || abs(y) > D.P[1] / 2 - r) continue;
    if (novye.some((l) => doLinii(x, y, l) < 32) || stoit.some((u) => u.kon > h - .1 && doLinii(x, y, u.l) < 32)) continue;
    let chisto = true; for (let k = 1; k <= 8 && chisto; k++) chisto = !stoit.some((u) => doLinii(mix(D.o.x, x, k / 8), mix(D.o.y, y, k / 8), u.l) < 8 + r);
    if (chisto && ++n >= 3) return true;
  }
  return false;
}

// --- шаг. upr: { x, y } - клавиши, { cel: [x, y] } - палец; bess - режим помощи; propusk - пропустить сцену
function dvigat(D, dt, upr) {
  const o = D.o, V = D.g.skor; let cx = 0, cy = 0;
  if (upr?.cel) { const dx = upr.cel[0] - o.x, dy = upr.cel[1] - o.y, d = hypot(dx, dy), v = min(V * 1.08, d * 11); if (d > 3) { cx = dx / d * v; cy = dy / d * v; } }
  else if (upr && (upr.x || upr.y)) { const d = hypot(upr.x, upr.y); cx = upr.x / d * V; cy = upr.y / d * V; }
  const k = 1 - exp(-dt * (cx || cy ? 15 : 19)); o.vx += (cx - o.vx) * k; o.vy += (cy - o.vy) * k;
  D.veter = sila(D); o.x += (o.vx + D.veter) * dt; o.y += o.vy * dt;
  D.P = razmer(D); const lx = D.P[0] / 2 - R_OG - 3, ly = D.P[1] / 2 - R_OG - 3; o.x = clamp(o.x, -lx, lx); o.y = clamp(o.y, -ly, ly);
  const sk = hypot(o.vx, o.vy); if (sk > 40) { const q = atan2(o.vy, o.vx); o.hod += ugol(q - o.hod) * (1 - exp(-dt * 18)); }
  o.beg += ((sk > 60 ? 1 : 0) - o.beg) * (1 - exp(-dt * 12));
}
function shag(D, dt, upr, bess) {
  const bylo = D.T; D.T += dt; const v = (t) => bylo < t && D.T >= t;
  if (D.faza === 'zal') {
    if (v(ZAL.obryv)) D.sob.push('obryv');
    ZAL.rech.forEach((r, i) => { if (v(r[0])) D.sob.push('rech' + i); });
    for (const k of ['vstal', 'glaza', 'svet']) if (v(ZAL[k])) D.sob.push(k);
    if (D.T >= ZAL.boj) { naZakl(D, 0); D.P = razmer(D); D.o.x = 0; D.o.y = D.P[1] * .22; D.sob.push('boj'); }
  } else if (D.faza === 'boj') {
    const t0 = D.t; D.t += dt; dvigat(D, dt, upr);
    while (D.sl < D.plan.length && D.t >= D.plan[D.sl].t) { const p = D.plan[D.sl++]; p.f(D, p.t); D.sob.push('gotov'); }
    for (const u of D.ud) if (t0 < u.h && D.t >= u.h) D.sob.push('udar');
    if (D.n === 4 && t0 < 0 && D.t >= 0) D.sob.push('udar');
    if (D.n === 4) for (const k of D.kol) if (k.r0 - proshlo(D, t0) > 46 && k.r0 - proshlo(D) <= 46) D.sob.push('somknulos');
    D.ud = D.ud.filter((u) => D.t < u.kon + .5);
    D.neuyaz = max(0, D.neuyaz - dt); D.celT += dt;
    if (!D.neuyaz && opasno(D, D.o.x, D.o.y, D.t)) {
      D.neuyaz = NEUYAZ + .8 * legche(D); D.celT = 0; D.popad++; D.zh = max(bess ? 1 : 0, D.zh - 1); D.sob.push('popal');
      if (D.zh < .5) { D.zh = 0; D.faza = 'gibel'; D.T = 0; D.gibelej++; D.milost = min(MILOST, D.milost + 1); D.sob.push('pogas'); return; }
    }
    if (D.t >= DLIT) {
      D.sob.push('vystoyal');
      D.milost = 0; if (D.n < 4) naZakl(D, D.n + 1);
      else { D.zamerli = D.kol.map((k) => ({ R: radius(D, k), a: ugolKolca(k, D.t), i: k.i })).filter((k) => k.R > 60).sort((a, b) => b.R - a.R).slice(-5); D.n = 5; D.faza = 'konec'; D.T = 0; D.o.vx = D.o.vy = 0; D.sob.push('zamerli'); }
    }
  } else if (D.faza === 'gibel') {
    if (D.T >= POGAS) { const n = D.n, o = D.o; naZakl(D, n); D.P = razmer(D); o.vx = o.vy = o.beg = 0; o.x = clamp(o.x, R_OG + 3 - D.P[0] / 2, D.P[0] / 2 - R_OG - 3); o.y = clamp(o.y, R_OG + 3 - D.P[1] / 2, D.P[1] / 2 - R_OG - 3); D.sob.push('snova'); }
  } else if (D.faza === 'konec') {
    for (const [k, im] of [['shlop', 'shlop'], ['vspyh', 'vspyshka'], ['prolom', 'prolom'], ['vverh', 'vverh']]) if (v(KON[k])) D.sob.push(im);
    if (D.T >= KON.vse) { D.faza = 'vse'; D.sob.push('konec'); }
  }
}
export function shagBoj(D, dt, upr, bess = false) {
  D.sob.length = 0;
  for (let t = min(dt, .1); t > 1e-8; t -= 1 / 120) shag(D, min(t, 1 / 120), upr, bess);
}
export function propustit(D) { if (D.faza !== 'zal' || D.T >= ZAL.boj - 1.7) return false; D.T = ZAL.boj - 1.7; return true; }
