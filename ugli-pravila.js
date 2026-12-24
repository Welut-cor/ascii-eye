// V. Те, кто не дошёл: правила главы без картинки (их же считает _igra/proverka/ugli.mjs).
// Поле - продолжение равнины: тот же бег, те же камни, тот же поиск, замах и волна (igra.js, глава I). Новое правило одно:
// Глаз смотрит на самого яркого. Огонёк пригибается к холодным углям и отдаёт им пламя - они вспыхивают и бегут к башне,
// он тускнеет, и взгляд уходит за ними. Сильное пламя уводит взгляд дольше, а отрастает оно быстрее всего за камнем.
// Единица - высота экрана, как на равнине, y вверх. У ворот картинка считает в долях 1/900 (ED) от порога.
import { NASTR, gH, skryta } from './igra.js';
import { novoe } from './ispytanie.js';

const { sin, min, max, abs, exp, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const mix = (x, y, k) => x + (y - x) * k;
export function ss(a, b, x) { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
export function ease(a, b, x) { const t = clamp((x - a) / (b - a)); return t * t * t * (10 + t * (-15 + 6 * t)); }
export const sled = (x, y, dt, k) => mix(x, y, 1 - exp(-dt * k));

export const ED = 900;
export const VOROTA = 20.4, YV = 96 / ED;      // ворота башни: где стоят и на какой высоте порог
export const LEST = VOROTA - 1000 / ED;        // отсюда ровное место перед ступенями
export const TEN = 18;                         // отсюда Глаз не видит: башня заслоняет его самого
export const U_VOROT = VOROTA - 30 / ED;       // здесь огонёк останавливается перед сторожами
const VOZROD = VOROTA - 600 / ED;              // после ошибки в загадке - снова у ступеней
// Камни: x, полуширина, высота, низкий ли. Первый - с посланием, за ним огонёк появляется.
export const KAMNI = [
  [0.208, 0.067, 0.255, 0], [2.35, 0.076, 0.152, 0], [4.75, 0.098, 0.055, 1],
  [7.85, 0.070, 0.146, 0], [10.2, 0.101, 0.055, 1], [13.3, 0.080, 0.150, 0],
];
// Рубежи - высокие камни: за ними огонёк появляется после гибели. Угли до рубежа остаются горевшими.
export const RUB = [
  { x: 0.1, ugli: [0.95] },                                  // урок: один уголь
  { x: 2.335, ugli: [2.9, 5.3, 6.45] },
  { x: 7.836, ugli: [8.4, 10.75, 11.9] },
  { x: 13.284, ugli: [13.85, 14.75, 15.65, 16.55, 17.45] },  // до башни камней нет: только угли, один за другим
];
export const UGLI = RUB.flatMap((r) => r.ugli);
export const RYADOM = 0.075;                   // на каком расстоянии от углей можно отдать пламя
// Дошедшие взбегают по стене и горят наверху, на площадке под Глазом. Всё - в долях 1/900 от порога, y вверх.
export const PODNOZHIE = VOROTA - 640 / ED;    // отсюда они бегут по стене
export const PODYOM = 2.6;                     // сколько секунд
export const VERH = 2298;
const KARNIZY = [[218, 2144], [246, 1960], [278, 1748]];   // концы карнизов под площадкой: полуширина, высота
// Место наверху: r - которым дошёл, n - сколько их всего. До четырёх стоят на площадке ровным рядом, первый - в середине.
// Дальше расходятся парами и по карнизам под ней: каждый огонь виден отдельно, и их можно пересчитать.
export function mestoNaverhu(r, n) {
  const par = n < 5 ? 0 : n < 8 ? 1 : n < 10 ? 2 : 3, m = n - 2 * par, sila = 1.28 - 0.022 * n;
  if (r >= m) { const [x, y] = KARNIZY[(r - m) >> 1]; return { x: (r - m) % 2 ? x : -x, y, sila }; }
  const L = Math.floor(m / 2), i = r % 2 ? L - (r + 1) / 2 : L + r / 2;
  return { x: (i - (m - 1) / 2) * min(96, 350 / (m - 1 || 1)), y: VERH, sila };
}
export const UGADAN = 2.5, VYDOH = 1.25;       // верно: сторожа удивляются, выдыхают (с VYDOH) и гаснут
// Ошибка: оба огня разгораются, переливаются из чаш и по земле сходятся на огоньке. TECHET - доля времени, когда огонь потёк.
export const TECHET = 0.44;
export const razgar = (D) => (D.oshibok ? 2.2 : 3.4);   // за сколько секунд доходят до огонька: впервые - дольше, потом быстрее
export const POSLE_OGNYA = 1.6;
export const golosT = (i, n) => 4.55 - 0.24 * (n - 1 - i);   // последний взгляд: когда вспыхивает i-й огонь наверху
export const SLAB = 0.25, HVATIT = 0.45;       // яркость после отдачи; с какой яркости можно отдавать

export function stupeni(x) {
  let y = 0; const u = 1000 - abs(x - VOROTA) * ED;
  for (let i = 0; i < 8; i++) y += 12 / ED * ss(436 + 42 * i, 455 + 42 * i, u);
  return y;
}
// та же формула в шейдере (ugli.js, вставка zemlya)
export const zem = (x) => gH(x) * (1 - ss(LEST - 1.2, LEST - 0.1, x)) + stupeni(x);

// Откуда смотрит Глаз и какой кусок земли в кадре. Картинка передаёт своё; это - обычный экран 16:9.
export const obzor = (x) => ({ ex: x + 0.75, ey: 0.56, v0: x - 0.64, v1: x + 0.69, rmax: 1.75 });

const glazZanovo = (D, x) => {
  D.g = { rezhim: 'otdyh', t: 0, otdyhD: NASTR.peredyshka, sx: x + 0.6, cel: x + 0.6, verX: x + 0.5, verT: 0, sledT: 0, tp: 0, na: 0,
    zamahD: 0.4, R: 0, prev: 0, Rmax: 1, sila: 0, dp: 0, svet: 0, rage: 0, vidit: false };
};
function rubezh(D, n) {
  const r = RUB[n], ot = RUB.slice(0, n).reduce((s, q) => s + q.ugli.length, 0);
  Object.assign(D, { rub: n, b: 1, otd: 0, uUglej: -1, rodT: D.T });
  D.og = D.og.filter((o) => o.i < ot);
  D.goreli = D.goreli.map((q, i) => (i < ot ? q : false));
  Object.assign(D.o, { x: r.x, y: zem(r.x), prisev: 0, idet: 0, zhiv: true });
  glazZanovo(D, r.x);
}
const naverhu = (i) => ({ i, x: PODNOZHIE, b: SLAB, T: 0, t: 99, tut: true, m: i, v: 1 });
// Уровни панели: начало, длинный разрыв, у башни, сторожа. rnd - откуда брать случай (проверкам нужен повторяемый).
export function nachalo(n = 0, rnd = Math.random) {
  const D = { faza: 'put', t: 0, T: 0, rnd, o: { x: 0, y: 0, prisev: 0, idet: 0, zhiv: true }, og: [], goreli: UGLI.map(() => false), sob: [],
    prov: 0, sgorel: 0, polnyj: n === 0, isp: null, vybor: '', oshibok: 0, glub: 0, golosov: 0, razgar: 3.4, zaKamnem: true, smX: 0, smY: 0 };
  const r = [0, 1, 3, 3][n] ?? 0, ot = n === 3 ? UGLI.length : RUB.slice(0, r).reduce((s, q) => s + q.ugli.length, 0);
  for (let i = 0; i < ot; i++) { D.goreli[i] = true; D.og.push(naverhu(i)); }
  rubezh(D, r);
  if (n === 3) {
    D.og = D.goreli.map((_, i) => naverhu(i)); D.goreli.fill(true);
    D.g.rezhim = 'slep'; D.o.x = U_VOROT; D.o.y = stupeni(D.o.x); D.faza = 'pechat';
  }
  return D;
}
// Вход с ветром из главы IV: огонёк ещё в воздухе и садится у первого камня. vx, vy - его скорость там (доли экрана в секунду, y вверх).
// Путь - плавная дуга без скачка скорости. У земли его уже можно отклонить, после касания он бежит сразу.
export const SPUSK = { T: 4.3, vys: 1.5, put: 0.80 };
export function spustit(D, vx, vy) {
  D.sp = { x0: RUB[0].x - SPUSK.put, vx, vy, sm: 0 }; D.g.svet = 0;
  faza(D, 'spusk'); D.sob.length = 0; shagSpuska(D, 0, 0);
}
const duga = (a, va, b, vb, T, t) => { const u = min(1, t / T), q = u * u, w = q * u; return (2 * w - 3 * q + 1) * a + (w - 2 * q + u) * T * va + (3 * q - 2 * w) * b + (w - q) * T * vb; };
function shagSpuska(D, dt, dir) {
  const s = D.sp, o = D.o, { T } = SPUSK, x1 = RUB[0].x;
  s.sm = clamp(s.sm + dir * 0.13 * dt * ss(0.45 * T, 0.8 * T, D.t), -0.12, 0.012);   // вправо почти нельзя: там камень, огонёк сел бы за ним
  o.x = duga(s.x0, s.vx, x1, 0.07, T, D.t) + s.sm; o.idet = 0;
  o.y = duga(SPUSK.vys, s.vy, zem(x1), -0.13, T, D.t) + (zem(o.x) - zem(x1)) * ss(0.7 * T, T, D.t);
  if (D.t < T) return;
  o.y = zem(o.x); glazZanovo(D, o.x); D.rodT = D.T - 0.06; faza(D, 'put'); D.sob[D.sob.length - 1] = 'sel';
}
export const zazhzheno = (D) => D.og.length;
function faza(D, k) { D.faza = k; D.t = 0; D.sob.push(k); }
// Ближайшие холодные угли, до которых дотягивается огонёк.
export function rydom(D) {
  let n = -1, d = RYADOM;
  UGLI.forEach((x, i) => { const r = abs(x - D.o.x); if (!D.goreli[i] && r < d) { d = r; n = i; } });
  return n;
}
// Сколько секунд отданный огонь держит взгляд: зависит от того, каким сильным было пламя.
export const srokOgnya = (b) => (NASTR.ugDolgo ?? 4.6) * b * b + 0.9;
// Каким огонёк виден сейчас: пока он отдаёт пламя, оно перетекает из него в угли.
export const vidno = (D) => mix(D.b, SLAB, D.otd);
// Размер пламени: полный огонёк - как на равнине.
export const razmer = (b) => 0.70 + 0.30 * b;

function otdat(D, i) {
  D.goreli[i] = true;
  D.og.push({ i, x: UGLI[i], b: D.b, T: srokOgnya(D.b), t: 0, tut: false, m: D.og.length, v: 0 });
  D.b = SLAB; D.otd = 0; D.sob.push('otdal');
}
// Камень между Глазом и огоньком. Огонёк проверяется целиком, как на равнине (igra.js, zaKamnem).
export function zaKamnem(D, E) {
  const { x, prisev } = D.o, y0 = zem(x), r = razmer(vidno(D)), h = mix(0.078, 0.036, prisev) * r, w = mix(0.022, 0.008, prisev) * r, verh = mix(1.12, 0.85, prisev);
  const s = (px, py) => skryta(px, py, E.ex, E.ey, KAMNI, zem);
  return s(x - w, y0 + 0.30 * h) && s(x + w, y0 + 0.30 * h) && s(x, y0 + verh * h);
}
const gauss = (rnd) => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 0.577; };

// Глаз: поиск рывками, замах, волна и отдых - как на равнине. Новое - режим sled: смотрит на зажжённого, пока тот ярче.
function glaz(D, dt, E, pomosh) {
  const g = D.g, o = D.o, N = NASTR, put = clamp(0.3 + 0.7 * o.x / TEN), poP = (a, b) => mix(a, b, put), pod = o.x >= TEN;
  D.zaKamnem = o.zhiv && zaKamnem(D, E);
  g.vidit = o.zhiv && !D.zaKamnem && !pod;
  if (g.vidit) { g.verX = o.x; g.verT = 0; } else g.verT += dt;
  g.t += dt;
  const rezhim = (k) => { g.rezhim = k; g.t = 0; g.na = 0; };
  let kto = null;
  for (const q of D.og) if (!q.tut && q.t > 0.22 && q.t < q.T && q.x < TEN && (!kto || q.b >= kto.b)) kto = q;
  if (pod && g.rezhim !== 'slep') { rezhim('slep'); D.sob.push('poteryal'); }
  else if (!pod && g.rezhim === 'slep') { rezhim('otdyh'); g.otdyhD = 0.6; g.cel = g.sx; }      // вышел из-под башни назад - Глаз снова ищет
  else if (kto && ['otdyh', 'poisk', 'zamah'].includes(g.rezhim)) { rezhim('sled'); D.sob.push('ushel'); }
  let rage = 0, svet = 1, cel = g.sx, bystro = 3;
  if (g.rezhim === 'otdyh') {
    svet = 0.35; cel = g.cel;
    if (g.t > g.otdyhD) { rezhim('poisk'); g.sledT = 0; g.tp = 0; }
  } else if (g.rezhim === 'poisk') {
    bystro = 9; g.tp += dt;
    if (D.T >= g.sledT) {
      const sig = clamp(0.65 * exp(-g.tp / 6) + 0.35 * min(1, g.verT / 5), 0.12, 0.9);
      g.cel = clamp(g.verX + gauss(D.rnd) * sig, E.v0, E.v1);
      g.sledT = D.T + poP(N.shag, N.shagKonec) * (0.6 + 0.8 * D.rnd()) * (D.goreli[0] ? 1 : 1.5);
    }
    cel = g.cel;
    g.na = g.vidit && abs(g.sx - o.x) < N.pyatno * 0.9 ? g.na + dt : 0;
    // тусклого замечает не сразу; на уроке и после неудач - ещё медленнее
    if (g.na >= mix(0.5, N.zamechaet, vidno(D)) * (D.goreli[0] ? 1 : 2) * (1 + 0.15 * min(4, D.prov))) {
      rezhim('zamah'); g.zamahD = poP(N.zamah, N.zamahKonec); D.sob.push('zamah');
    }
  } else if (g.rezhim === 'sled') {
    bystro = 9; rage = 0.12;
    if (kto) cel = kto.x;
    else { rezhim('otdyh'); g.otdyhD = 0.35; g.cel = g.sx; if (o.zhiv) D.sob.push('vernulsya'); }
  } else if (g.rezhim === 'zamah') {
    bystro = 10; cel = o.zhiv ? (g.vidit ? o.x : g.verX) : g.sx; rage = clamp(g.t / g.zamahD);
    if (g.t >= g.zamahD) {
      rezhim('udar'); g.R = g.prev = 0; g.sila = 1; g.Rmax = E.rmax;
      g.dp = hypot(E.ex - o.x, E.ey - zem(o.x) - 0.03); D.sob.push('volna');
    }
  } else if (g.rezhim === 'udar') {
    rage = 1; svet = 0.6; g.prev = g.R; g.R = g.t / max(0.05, N.volna) * g.Rmax;
    if (o.zhiv && g.prev < g.dp && g.R >= g.dp && !D.zaKamnem && !pomosh && !pod) {
      o.zhiv = false; D.otd = 0; D.smX = o.x; D.smY = zem(o.x); D.sgorel++; D.prov++; faza(D, 'sgorel');
    }
    if (g.R > g.Rmax) {
      g.sila = max(0, 1 - (g.R - g.Rmax) / g.Rmax * 3);
      if (g.sila <= 0) { rezhim('otdyh'); g.R = 0; g.otdyhD = poP(N.otdyh, N.otdyhKonec); g.cel = clamp(g.sx + gauss(D.rnd) * 0.3, E.v0, E.v1); }
    }
  } else { svet = 0; g.sila = 0; g.R = 0; }              // slep: под башней не видит
  g.sx = sled(g.sx, cel, dt, bystro);
  g.svet = sled(g.svet, svet, dt, 6); g.rage = rage;
}
function begushchie(D, dt) {
  for (const g of D.og) {
    g.t += dt;
    if (g.tut && g.v < 1) { g.v = min(1, g.v + dt / PODYOM); if (g.v === 1) D.sob.push('doshel'); }
    if (g.t < 0.3 || g.tut) continue;                    // сначала разгорается на месте
    g.x += (NASTR.ugBegun ?? 0.62) * ss(0.3, 0.95, g.t) * dt;
    if (g.x >= PODNOZHIE) { g.x = PODNOZHIE; g.tut = true; }
    if (g.t > g.T) g.b = max(SLAB, g.b - 1.1 * dt);
  }
}
function shag(D, dt, dir, pris, E, pomosh) {
  D.T += dt; D.t += dt;
  const o = D.o, F = D.faza, N = NASTR;
  if (F === 'konec') return;
  if (F === 'spusk') { shagSpuska(D, dt, dir); return; }
  if (F === 'put' || F === 'sgorel') {
    if (F === 'put') {
      o.prisev = sled(o.prisev, pris ? 1 : 0, dt, 14); o.idet = dir;
      o.x = max(RUB[D.rub].x - 0.25, o.x + dir * (pris ? N.begPrisev : N.beg) * dt * min(1, (D.T - D.rodT) / 0.3));
      if (!D.goreli[0] && o.x > UGLI[0] + 0.045) o.x = UGLI[0] + 0.045;     // урок: мимо первых углей не пройти, пока они холодные
      o.y = zem(o.x);
      D.b = min(1, D.b + (D.zaKamnem ? N.ugRostKam ?? 0.36 : N.ugRost ?? 0.14) * dt);
      // Пригнулся у холодных углей - пламя перетекает к ним. Поднялся раньше - осталось у него.
      const i = rydom(D);
      if (i !== D.uUglej) { D.uUglej = i; D.slabo = false; D.otd = 0; }
      if (i >= 0 && o.prisev > 0.55 && D.b >= HVATIT) {
        if (!D.otd) D.sob.push('otdayu');
        D.otd += dt / max(0.05, N.ugOtdat ?? 0.42);
        if (D.otd >= 1) otdat(D, i);
      } else {
        D.otd = max(0, D.otd - 4 * dt);
        if (i >= 0 && o.prisev > 0.55 && !D.slabo) { D.slabo = true; D.sob.push('slabo'); }
      }
      if (D.rub < RUB.length - 1 && o.x >= RUB[D.rub + 1].x) { D.rub++; D.prov = 0; D.sob.push('rubezh'); }
    }
    begushchie(D, dt); glaz(D, dt, E, pomosh);
    if (D.faza === 'put' && o.x >= U_VOROT) { o.x = U_VOROT; o.y = stupeni(o.x); o.prisev = o.idet = 0; faza(D, 'pechat'); }
    if (D.faza === 'sgorel' && D.t >= N.vozrozhdenie) { rubezh(D, D.rub); D.faza = 'put'; D.t = 0; D.sob.push('vozvrat'); }
    return;
  }
  // У ворот: сторожа просыпаются, ждут вопросов, D.vybor ставит панель.
  begushchie(D, dt);
  o.prisev = sled(o.prisev, 0, dt, 14); D.b = min(1, D.b + 0.25 * dt); D.g.svet = sled(D.g.svet, 0, dt, 4); D.g.rage = 0;
  if (F === 'pechat') { if (D.t >= 1.38) { D.isp = novoe(D, pomosh, D.rnd); D.vybor = ''; faza(D, 'duhi'); } return; }
  if (F === 'duhi') { if (D.t >= 2.3) faza(D, 'ispytanie'); return; }
  if (F === 'ispytanie') { if (D.vybor) { D.razgar = razgar(D); faza(D, D.vybor === 'verno' ? 'ugadal' : 'pozhar'); } return; }
  // Лжеца узнали: сторожа удивлены, выдыхают и гаснут, остаются тлеющие чаши.
  if (F === 'ugadal') { if (D.t >= VYDOH && D.t - dt < VYDOH) D.sob.push('vydoh'); if (D.t >= UGADAN) faza(D, 'vrata'); return; }
  if (F === 'vrata') { if (D.t >= 3.3) { D.ot = { x: o.x, y: o.y }; faza(D, 'vhod'); } return; }
  if (F === 'vhod') {
    D.glub = ss(0, 2.2, D.t); o.x = mix(D.ot.x, VOROTA, ss(0, 1.1, D.t)); o.y = D.ot.y + 46 / ED * D.glub;
    if (D.t >= 2.6) faza(D, 'vzglyad');
    return;
  }
  if (F === 'pozhar') {
    const M = D.razgar;
    if (D.t >= TECHET * M && D.t - dt < TECHET * M) D.sob.push('potek');
    if (D.t >= M && D.t - dt < M) D.sob.push('sozhgli');
    if (D.t >= M + POSLE_OGNYA) {                            // снова у начала ступеней; роли и вопросы будут новыми
      D.isp = null; D.oshibok++; o.x = VOZROD; o.y = stupeni(o.x); D.b = 1; D.rodT = D.T;
      D.sob.push('vozrozhd'); D.faza = 'put'; D.t = 0;
    }
    return;
  }
  // Камера поднимается к Глазу. Огни наверху вспыхивают один за другим.
  if (F === 'vzglyad') {
    const n = D.og.length;
    while (D.golosov < n && D.t >= golosT(D.golosov, n)) { D.golosov++; D.sob.push('golos'); }
    if (D.t >= 9.05) faza(D, 'konec');
  }
}
// dir - куда бежит (-1, 0, 1), pris - пригнулся, E - откуда смотрит Глаз (obzor), pomosh - не гибнуть.
export function shagUgli(D, dt, dir, pris = false, E = obzor(D.o.x), pomosh = false) {
  D.sob.length = 0;
  for (let t = min(dt, 0.085); t > 1e-8; t -= 1 / 120) shag(D, min(t, 1 / 120), dir, pris, E, pomosh);
}
