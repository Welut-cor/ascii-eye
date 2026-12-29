// Этап 2 - «паутина над провалом». Вид сверху: огонёк бежит по нитям, и они под ним горят; паук ходит по целым нитям,
// а через сгоревшие плетёт новые (медленно). Грузит и ведёт этап igra.js; управление, подписи и звук - его же.
// После большой паутины паук прыгает следом и начинается побег по туннелю: правила, трасса и шейдер туннеля - pogonya.js.
// Файл из двух частей: правила (чистый расчёт, без страницы - его проверяет _igra/proverka/pautina_raschet.mjs) и картинка.
// Мир: a - вдоль пути (вход -> выход), c - поперёк. ПК: a вправо, c вверх; телефон: a вверх, c влево. Единица - высота экрана ПК.
import { VS, RAZBOR } from './igra.js';
import { stela } from './kamen.js';
import { PUT, KAM, SUH, KOK, os as osT, nachaloP, shagP, FS_TUNNEL } from './pogonya.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const h1 = (x) => { const s = Math.sin(x * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------
//  ПРАВИЛА
// ---------------------------------------------------------------------
// Уровни. dol - кольца (доли луча от середины к краю); polLuchi - нечётные лучи начинаются со второго кольца, чтобы у
// середины не было каши; dyry - нити, которых нет с самого начала [луч, кольцо, 'k' - кольцевая | 'l' - к следующему кольцу];
// kokony - узлы [луч, кольцо]
export const UROVNI = [
  { im: 'Паутина', luch: 8, dol: [0.40, 0.78], razm: [0.66, 0.74], zerno: 23, pauk: false, polLuchi: false,
    dyry: [[4, -1, 'l'], [0, -1, 'l'], [2, 0, 'k'], [5, 1, 'k']], kokony: [[6, 1]] },
  { im: 'Паук', luch: 12, dol: [0.25, 0.46, 0.67, 0.87], razm: [1, 1], zerno: 41, pauk: true, polLuchi: true,
    dyry: [[1, 3, 'k'], [8, 2, 'k'], [10, 3, 'k'], [4, 1, 'k']], kokony: [[2, 2], [9, 2], [10, 1], [7, 3]] },
];
// край провала: та же формула, что в шейдере (yama)
const krai = (an) => 0.050 * Math.sin(an * 2 - 1.3) + 0.045 * Math.sin(an * 4 - 1.4) + 0.030 * Math.sin(an * 7 + 2) + 0.016 * Math.sin(an * 13 + 0.7) + 0.012 * Math.sin(an * 23);

// Граф: узлы и нити. Связи от размера экрана не зависят, координаты считает razmetka().
export function sozdatGraf(nom) {
  const U = UROVNI[nom], r = rnd(U.zerno), LU = U.luch, KO = U.dol.length;
  const uz = [], nt = [], S = [];
  const dob = (o) => { uz.push({ a: 0, c: 0, sv: [], ...o }); return uz.length - 1; };
  const net = new Set(U.dyry.map(([i, k, v]) => `${i},${k},${v}`));
  const nit = (i, j, vid, prov = 0, dop = {}) => { nt.push({ i, j, vid, prov, dl: 0, ...dop }); uz[i].sv.push(nt.length - 1); uz[j].sv.push(nt.length - 1); };
  const hub = dob({ u: 0, d: 0 });
  for (let i = 0; i < LU; i++) {
    const gl = i % (LU / 2) === 0;       // входной и выходной лучи ведут прямо к ходам
    const u = (i + (gl ? 0 : 0.36 * (r() - 0.5))) / LU * 2 * Math.PI;
    S.push(U.dol.map((d, k) => { const sb = gl ? 0 : 0.07 * (r() - 0.5); return k === 0 && U.polLuchi && i % 2 ? -1 : dob({ u, d: d + sb }); }));
    S[i].push(dob({ u, d: 1, kr: true, kamen: gl }));
  }
  for (let i = 0; i < LU; i++) {
    if (S[i][0] >= 0 && !net.has(`${i},-1,l`)) nit(hub, S[i][0], 'luch');
    for (let k = 0; k < KO; k++) {
      if (S[i][k] < 0) continue;
      const kr = k === KO - 1, gl = i % (LU / 2) === 0;
      if (!net.has(`${i},${k},l`)) nit(S[i][k], S[i][k + 1], 'luch', 0, { opora: kr && !gl, posled: kr && i === 0, pervaya: kr && i === LU / 2 });
      if (!net.has(`${i},${k},k`)) { let j = (i + 1) % LU; if (S[j][k] < 0) j = (i + 2) % LU; nit(S[i][k], S[j][k], 'kolco', 0.09 + 0.06 * r()); }
    }
  }
  return { nom, U, uz, nt, S, hub, start: S[LU / 2][KO], vyhod: S[0][KO], predvyhod: S[0][KO - 1], yam: null, cen: null,
    kokony: U.kokony.map(([i, k]) => S[i][k]) };
}
// координаты под размер экрана: L - длина, W - ширина
export function razmetka(G, L, W, port) {
  const { U, uz, nt } = G;
  const yam = G.yam = { a: L * 0.5, c: 0, ra: Math.min(L * 0.5 - (port ? 0.26 : 0.20), 1.0) * U.razm[0], rc: (W * 0.5 - (port ? 0.045 : 0.085)) * U.razm[1] };
  const cen = G.cen = { a: yam.a + 0.02, c: 0.012 };
  for (const q of uz) {
    const cu = Math.cos(q.u), su = Math.sin(q.u);
    const m = Math.pow(Math.pow(Math.abs(cu), 2.7) + Math.pow(Math.abs(su), 2.7), -1 / 2.7) * 1.03 * (1 + krai(Math.atan2(su, cu)));
    q.a = lerp(cen.a, yam.a + yam.ra * m * cu, q.d); q.c = lerp(cen.c, yam.c + yam.rc * m * su, q.d);
  }
  for (const n of nt) { let d = 0, p = tochka(G, n, 0); for (let i = 1; i <= 8; i++) { const q = tochka(G, n, i / 8); d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } n.dl = d; }
}
// точка на нити: дуга, провисающая к середине паутины
export function tochka(G, n, t) {
  const p = G.uz[n.i], q = G.uz[n.j], ma = (p.a + q.a) / 2, mc = (p.c + q.c) / 2, s = 1 - t;
  const ga = lerp(ma, G.cen.a, n.prov * 1.6), gc = lerp(mc, G.cen.c, n.prov * 1.6);
  return [s * s * p.a + 2 * s * t * ga + t * t * q.a, s * s * p.c + 2 * s * t * gc + t * t * q.c];
}
const otUzla = (G, i, uzel, t) => { const n = G.nt[i]; return tochka(G, n, n.i === uzel ? t : 1 - t); };
const drugoj = (n, uzel) => (n.i === uzel ? n.j : n.i);

// Состояние - простой объект (его можно копировать): cel - цела ли нить, gor - как горела [когда, от какого узла, сколько]
export function nachalo(G) {
  return { T: 0, cel: G.nt.map(() => true), gor: G.nt.map(() => null), svob: G.kokony.map(() => -1), shagov: 0, sob: [],
    o: { uzel: G.start, n: -1, t: 0, kuda: -1, stoit: 0, hod: 0, faza: 'zhiv', T: 0 },
    p: G.U.pauk ? { uzel: G.hub, n: -1, t: 0, kuda: -1, plet: false, spit: true, vstal: 0 } : null };
}
export const mesto = (G, x) => (x.n < 0 ? [G.uz[x.uzel].a, G.uz[x.uzel].c] : otUzla(G, x.n, x.uzel, x.t));

// какую нить выбрать у узла, если тянут в сторону (da, dc): ближайшая по углу целая нить, не дальше ~70 градусов
export function vybrat(G, D, uzel, da, dc) {
  const l = Math.hypot(da, dc); if (l < 1e-6) return -1;
  let luch = -1, lk = 0.35;
  for (const i of G.uz[uzel].sv) {
    const n = G.nt[i];
    if (!D.cel[i] || n.opora) continue;
    const p = otUzla(G, i, uzel, 0), q = otUzla(G, i, uzel, 0.6), x = q[0] - p[0], y = q[1] - p[1];
    const k = (x * da + y * dc) / (l * Math.hypot(x, y));
    if (k > lk) { lk = k; luch = i; }
  }
  return luch;
}
// куда идти пауку: кратчайшая по времени дорога; сгоревшую нить он заплетает заново, это дольше
function putPauka(G, D, ot, k, N) {
  const n = G.uz.length, d = new Array(n).fill(Infinity), cherez = new Array(n).fill(-1), gotov = new Array(n).fill(false);
  d[k] = 0;   // считаем от цели - у паука сразу видна первая нить
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!gotov[i] && d[i] < (u < 0 ? Infinity : d[u])) u = i;
    if (u < 0 || u === ot) break;
    gotov[u] = true;
    for (const i of G.uz[u].sv) {
      const e = G.nt[i];
      if (e.opora || e.pervaya || e.posled || i === D.o.n) continue;
      const v = drugoj(e, u), w = d[u] + e.dl / (D.cel[i] ? N.ptPauk : N.ptPletet);
      if (w < d[v]) { d[v] = w; cherez[v] = i; }
    }
  }
  return ot === k ? -1 : cherez[ot];
}

// Шаг правил. napr - куда тянет игрок [a, c] или null. События копятся в D.sob
export function shagPravil(G, D, dt, napr, N, bessmert) {
  D.T += dt;
  const o = D.o, p = D.p;
  if (o.faza !== 'zhiv') return;
  // --- огонёк: решения - только в узлах, по нити бежит сам; нить за ним горит
  let put = N.ptBeg * dt;
  for (let i = 0; i < 4 && put > 0; i++) {
    if (o.n >= 0) {
      const n = G.nt[o.n], ost = (1 - o.t) * n.dl;
      if (put < ost) { o.t += put / n.dl; put = 0; break; }
      put -= ost; o.uzel = o.kuda; o.n = -1; o.t = 0; o.stoit = 0; D.shagov++;
      const k = G.kokony.indexOf(o.uzel); if (k >= 0 && D.svob[k] < 0) { D.svob[k] = D.T; D.sob.push('kokon'); }
      if (o.uzel === G.vyhod) { o.faza = 'vyshel'; o.T = D.T; D.sob.push('vyshel'); return; }
    }
    const i1 = napr ? vybrat(G, D, o.uzel, napr[0], napr[1]) : -1;
    if (i1 < 0) break;
    const n = G.nt[i1];
    o.n = i1; o.t = 0; o.kuda = drugoj(n, o.uzel); o.stoit = 0;
    if (!n.posled) { D.cel[i1] = false; D.gor[i1] = [D.T, o.uzel, n.dl / N.ptBeg]; }
    D.sob.push('nit');
  }
  const m = mesto(G, o);
  if (o.n >= 0) { const q = otUzla(G, o.n, o.uzel, Math.min(1, o.t + 0.08)), r = otUzla(G, o.n, o.uzel, Math.max(0, o.t - 0.02)); o.hod = Math.atan2(q[1] - r[1], q[0] - r[0]); }
  else if (!G.uz[o.uzel].kamen) {
    o.stoit += dt;
    // в режиме помощи узел не рвётся - и если вокруг всё сгорело, с него уже не уйти: нити возвращаются
    if (bessmert && o.stoit > N.ptUzel) { for (const i of G.uz[o.uzel].sv) if (!G.nt[i].pervaya && !D.cel[i]) { D.cel[i] = true; D.gor[i] = null; } }
    if (o.stoit > N.ptUzel * (p ? 1 : 1.4) && !bessmert) {
      o.faza = 'padaet'; o.T = D.T; D.sob.push('padaet');
      for (const i of G.uz[o.uzel].sv) if (D.cel[i] && !G.nt[i].opora) { D.cel[i] = false; D.gor[i] = [D.T, o.uzel, 0.5]; }
      return;
    }
  }
  // --- паук
  if (!p) return;
  if (p.spit) {
    if (!p.vstal && D.shagov >= N.ptSon) { p.vstal = D.T + 0.8; D.sob.push('prosnulsya'); }
    if (p.vstal && D.T >= p.vstal) p.spit = false;
  } else {
    let ost = dt;
    for (let i = 0; i < 3 && ost > 0; i++) {
      if (p.n < 0) {
        const k = o.n >= 0 ? o.kuda : o.uzel;
        const e = putPauka(G, D, p.uzel, k === G.vyhod ? G.predvyhod : k, N);
        if (e < 0) break;
        p.n = e; p.t = 0; p.kuda = drugoj(G.nt[e], p.uzel); p.plet = !D.cel[e];
        if (p.plet) D.sob.push('pletet');
      }
      const v = (p.plet ? N.ptPletet : N.ptPauk) / G.nt[p.n].dl, nado = (1 - p.t) / v;
      if (ost < nado) { p.t += v * ost; break; }
      ost -= nado;
      if (p.plet) { D.cel[p.n] = true; D.gor[p.n] = null; }
      p.uzel = p.kuda; p.n = -1; p.t = 0; p.plet = false;
    }
  }
  const q = mesto(G, p);
  if (!bessmert && Math.hypot(q[0] - m[0], q[1] - m[1]) < N.ptHvat) { o.faza = 'pojman'; o.T = D.T; D.sob.push('pojman'); }
}

// ---------------------------------------------------------------------
//  КАРТИНКА
// ---------------------------------------------------------------------
// Нити, паук, коконы и пламя рисуются 2D-холстом: точка холста = точка Брайля (2x4 на знак). Два холста: A - форма,
// яркость краски, накал; B - оттенок, свечение, мягкость (0 - сплошное, 1 - россыпью). Камень и глубину считает шейдер.
const SHUM = `float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
vec2 plity(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)), o = vec2(hash12(i + g + 1.7), hash12(i + g + 9.2));
    float d = length(g + o - f);
    if (d < d1){ d2 = d1; d1 = d; id = hash12(i + g + 4.4); } else if (d < d2) d2 = d;
  }
  return vec2(d2 - d1, id);
}
float vys(vec2 p){ return 0.6 * vn2(p * 22.0) + 0.4 * vn2(p * 55.0 + 7.0); }
`;
const FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uA, uB;
uniform vec2 uCell, uGrid;
uniform float uK, uTime;
uniform vec4 uW;              // длина пути, ширина, телефон ли (1), полуширина хода
uniform vec4 uYam;            // провал: центр a, c, полуоси
uniform vec4 uOg[12];         // огни: a, c, сила, радиус
uniform int uNO;
uniform vec4 uIris;           // видимый круг: a, c, радиус
uniform vec2 uSdv, uSdvT;     // сдвиг камеры: в мире и в точках
uniform float uSvet;          // свет выхода (гаснет, когда начинается побег)
layout(location = 0) out uvec4 oP;
${SHUM}// край провала: сглаженный прямоугольник с неровной кромкой; < 0 - внутри. Неровность - та же, что krai() в JS
float yama(vec2 p, float k, float sh){
  vec2 q = (p - uYam.xy) / (uYam.zw * k);
  float an = atan(q.y, q.x);
  float m = pow(pow(abs(q.x), 2.7) + pow(abs(q.y), 2.7), 1.0 / 2.7);
  float b = 0.050 * sin(an * 2.0 - 1.3 + sh) + 0.045 * sin(an * 4.0 - 1.4 + sh * 1.3) + 0.030 * sin(an * 7.0 + 2.0 + sh * 1.7) + 0.016 * sin(an * 13.0 + 0.7 + sh) + 0.012 * sin(an * 23.0 + sh);
  return (m - 1.0 - b) * min(uYam.z, uYam.w) * k;
}
// стены: всё, кроме двух ходов и площадок у них. Вокруг провала камня нет - обойти паутину нельзя
float stena(vec2 p, float dy){
  vec2 q = (p - uYam.xy) / uYam.zw;
  float kon = smoothstep(0.86, 0.97, abs(q.x) / max(length(q), 1e-3));
  float ust = dy - kon * (0.055 + 0.030 * vn2(p * 7.0 + 4.0)) + (1.0 - kon) * 0.03;
  float hod = abs(p.y + 0.020 * sin(p.x * 14.0)) - uW.w - 0.030 * (vn2(p * 13.0) - 0.5);
  return min(ust, hod);       // < 0 - пол
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy);
  float sT = 0.0, wT = 0.0, sG = 0.0, sH = 0.0, sC = 0.0, nC = 0.0;
  int m = 0;
  float aa = uCell.x / uK * 0.5;
  vec2 pc = (cell + 0.5) * uCell / uK;
  pc = (uW.z > 0.5 ? vec2(pc.y, uW.y * 0.5 - pc.x) : vec2(pc.x, pc.y - uW.y * 0.5)) + uSdv;
  // свет огней - один на знак
  float sv = 0.0;
  for (int i = 0; i < 12; i++){ if (i >= uNO) break; vec4 o = uOg[i]; float d = length(pc - o.xy) / o.w; sv += o.z / (1.0 + 5.0 * d * d) * smoothstep(2.4, 0.6, d); }
  sv = min(sv, 1.1);
  float vid = smoothstep(uIris.z, uIris.z - 0.14, length(pc - uIris.xy) + 0.10 * (vn2(pc * 18.0) - 0.5));
  for (int k = 0; k < 8; k++){
    int cx = k & 1, ry = k >> 1;
    vec2 off = vec2(float(cx) * 0.5 - 0.25, 0.5 - (float(ry) + 0.5) / 4.0);
    vec2 ps = (cell + 0.5 + off) * uCell / uK;
    vec2 p = (uW.z > 0.5 ? vec2(ps.y, uW.y * 0.5 - ps.x) : vec2(ps.x, ps.y - uW.y * 0.5)) + uSdv;
    vec2 tk = vec2(cell.x * 2.0 + float(cx), (uGrid.y - 1.0 - cell.y) * 4.0 + float(ry));
    vec2 uv = (tk + 0.5) / (uGrid * vec2(2.0, 4.0));
    vec3 A = texture(uA, uv).rgb, B = texture(uB, uv).rgb;
    float hs = hash12(tk + uSdvT);
    float lum = 0.0, cv = 0.0, tint = 0.8, heat = 0.0, glow = 0.0;
    bool on;
    if (A.r > 0.02){
      on = A.r > mix(0.42, 0.05 + 0.85 * hash12(tk), B.b); cv = A.g; heat = A.b; tint = B.r; glow = B.g;
    } else {
      float dy = yama(p, 1.0, 0.0), ds = dy < 0.0 ? 1.0 : stena(p, dy);
      if (dy < 0.0){
        // глубина: те же края, но меньше и темнее - уступы, уходящие вниз
        float gl1 = 0.0;
        for (int i = 1; i < 4; i++){
          float fi = float(i), d = yama(p, 1.0 - 0.115 * fi, fi * 1.9), sil = 0.62 * exp(-0.55 * (fi - 1.0));
          if (d > 0.0) gl1 = max(gl1, sil * 0.42 * exp(-d / 0.026) * (0.3 + 1.1 * vn2(p * 34.0 + fi)));
          if (abs(d) < aa * 1.1) gl1 = max(gl1, sil * (0.35 + 0.9 * vn2(p * 14.0 + fi * 5.0)));
        }
        float st = exp(dy / 0.035);       // отвесная стена сразу под кромкой
        lum = gl1 + st * (0.10 + 0.22 * sv) + 0.05 * sv; cv = 0.05 + 0.17 * gl1 + st * 0.22 * sv + 0.10 * sv; heat = 0.5 * st * smoothstep(0.1, 0.8, sv);
      } else if (ds < 0.0){
        float h = vys(p); vec2 pl = plity(p * 17.0);
        lum = 0.26 + 0.24 * h + 0.16 * pl.y + 0.55 * sv * (0.5 + 0.5 * h); cv = 0.18 + 0.10 * h + 0.06 * pl.y + 0.40 * sv; tint = 0.62; heat = 0.55 * smoothstep(0.15, 0.9, sv);
        if (pl.x < 0.07) lum *= 0.25;
        if (ds > -0.016) lum *= 0.35;                                                  // тень у стены
        if (dy < aa * 2.2){ lum = 0.95; cv = 0.34 + 0.45 * sv; }                       // кромка провала
      } else {
        float h = vys(p * 0.8); vec2 pl = plity(p * 8.0 + 0.5 * vn2(p * 12.0));
        float bl = exp(-min(ds, dy) / 0.10);                                           // к краю светлее, дальше темнота
        lum = 0.03 + (0.12 * h + 0.22 * pl.y * h) * (0.35 + 0.9 * bl) + 0.16 * sv; cv = 0.05 + 0.10 * bl * (0.4 + pl.y) + 0.15 * sv; tint = 0.9;
        if (pl.x < 0.06) lum = 0.50 * bl * step(0.35, vn2(p * 20.0));
        if (dy < aa * 2.2 || ds < aa * 2.0){ lum = 0.92; cv = 0.28 + 0.42 * sv; }      // ребро стены
        heat = 0.4 * smoothstep(0.25, 0.9, sv);
      }
      // выход: в ход заглядывает бледный свет снаружи
      if (dy >= 0.0 && p.x > uYam.x){
        float ras = smoothstep(uYam.x + uYam.z * 0.98, uW.x + 0.02, p.x);
        float v = ras * exp(-pow(p.y / (uW.w * mix(1.5, 0.8, ras)), 2.0)) * (ds < 0.0 ? 1.0 : 0.10) * (0.70 + 0.45 * vn2(vec2(p.x * 4.0 - uTime * 0.15, p.y * 60.0)));
        v *= uSvet; lum = max(lum, 0.10 * uSvet + 0.62 * v); cv = max(cv, 0.58 * v); tint = mix(tint, 0.0, clamp(v * 3.0, 0.0, 1.0)); glow = 0.05 * v; heat *= 1.0 - clamp(v * 2.0, 0.0, 1.0);
      }
      on = lum > 0.05 + 0.85 * hs;
    }
    // Свет героя остаётся виден, пока в темноте меняется ракурс.
    float pokaz = A.r > .02 && B.g > .28 && distance(p, uIris.xy) < .13 ? 1. : vid;
    if (on && pokaz > 0.02 + 0.96 * hash12(tk + 71.0)){ m |= 1 << k; nC += 1.0; sC += cv; sT += tint * max(cv, 0.02); wT += max(cv, 0.02); sH += heat; }
    sG += glow * pokaz;
  }
  float n = max(nC, 1.0);
  vec4 o0 = vec4(clamp(sC / n, 0.0, 1.0), clamp(sT / max(wT, 1e-4), 0.0, 1.0), clamp(sG / 8.0, 0.0, 1.0), 1.0);
  vec4 o1 = vec4(float(m) / 255.0, 0.0, clamp(sH / n, 0.0, 1.0), 1.0);
  oP = uvec4(o0 * 255.0 + 0.5) | (uvec4(o1 * 255.0 + 0.5) << 8u);
}`;

// Сборка шейдеров в фоне; одна цель вывода RGBA16UI и раскладка RAZBOR - как у мира игры (см. «Грабли» в передаче)
let sb = null;
export function progret(gl) {
  if (sb && sb.gl === gl) return sb;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const P = (fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([v, s]) => { const o = gl.createShader(v); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    gl.linkProgram(p); return { p, sh };
  };
  const a = P(FS), b = P(RAZBOR), v = P(FS_TUNNEL(SHUM)), S = { gl, p: a.p, p2: v.p, raz: b.p, u: {}, u2: {}, gotov: false, oshibka: '', w: 0, h: 0, tex: null, fbo: null, tA: null, tB: null };
  const tx = (unit) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  S.razmer = (w, h) => {
    if (S.w === w && S.h === h) return;
    if (S.tex) gl.deleteTexture(S.tex);
    if (!S.fbo) { S.fbo = gl.createFramebuffer(); S.tA = tx(8); S.tB = tx(9); }
    S.tex = tx(7); S.w = w; S.h = h;
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16UI, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex, 0);
  };
  S.proveren = () => {
    if (S.gotov) return true;
    if (S.oshibka || gl.isContextLost()) return false;
    if (par && ![a, b, v].every((x) => gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR))) return false;
    for (const x of [a, b, v]) if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) { S.oshibka = x.sh.map((o) => gl.getShaderInfoLog(o) || '').join(' ') + ' ' + (gl.getProgramInfoLog(x.p) || ''); return false; }
    const OB = ['uA', 'uB', 'uCell', 'uGrid', 'uK', 'uTime', 'uW', 'uOg', 'uNO', 'uIris', 'uSdv', 'uSdvT'];
    for (const n of [...OB, 'uYam', 'uSvet']) S.u[n] = gl.getUniformLocation(a.p, n);
    for (const n of [...OB, 'uShag', 'uStk', 'uKam', 'uNK', 'uKon']) S.u2[n] = gl.getUniformLocation(v.p, n);
    S.uP = gl.getUniformLocation(b.p, 'uP');
    return (S.gotov = true);
  };
  gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  return (sb = S);
}

// ---------------------------------------------------------------------
//  ЭТАП. iz: N - настройки (NASTR игры), opt - { bessmert }, zv - звук, podpis(text, sek, y), ubrat() - убрать подпись, muz - музыка,
//  uroven - с какого начать, konec() - этап пройден
// ---------------------------------------------------------------------
const KAMEN = { w: 0.10, h: 0.150 };
export function sozdat(G, iz) {
  const { world } = G, N = iz.N, zv = iz.zv;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const NOLI = new Uint32Array(4);
  const st = { uroven: 0, faza: 'otkryt', T: 0, iris: 0, padenij: 0, pojman: 0, oshibka: '', opyt: {}, ms: 0 };
  let Gr = null, D = null, akt = true, port = false, L = 0, W = 1, K = 1, t0 = 0;
  let chast = [], dushi = [], nogi = null, pau = null, beg = 0, vhA = 0;      // искры, отпущенные огоньки, лапы, вид паука
  // камера: kA, kC - где она, KA, KC - то же, но ровно по точкам; tryas - тряска; pob - состояние побега; pv - поза паука
  let kA = 0, kPrev = 0, kRaz = 0, KA = 0, KC = 0, tryas = 0, svet = 1, pob = null, kolco = null, shagZv = 0;
  const pv = { prised: 0, letit: false, zastr: false };
  const A0 = () => Gr.uz[Gr.vyhod].a, yakor = () => (port ? 0.62 : Math.min(0.80, L * 0.45)), predel = () => Math.max(PUT.stena - 0.50, PUT.prival - L * 0.80);
  const vidnaVeb = () => !pob || kA < A0() + 0.12;      // паутина ещё в кадре - рисуем её, иначе туннель
  const kamShag = (dt, a) => { const cel = a - yakor(); kRaz = Math.min(1, kRaz + dt / 0.9); kA = cel + (kA - kPrev) * Math.exp(-dt * 3 * ease(kRaz)); kPrev = cel; kA = clamp(kA, 0, A0() + predel()); };
  const tryahnut = (k) => { tryas = Math.max(tryas, k); };
  const pod = (text, sek) => iz.podpis(text, sek, port ? 0.055 : 0.955);   // телефон: сверху, внизу рука и паук за спиной
  const odin = (k, text, sek) => { if (!st.opyt[k]) { st.opyt[k] = true; pod(text, sek); } };

  // --- раскладка под экран: связи нитей не меняются, только места
  const raskl = () => {
    const { VW, VH } = G.view(), p = VW < VH * 0.8, k = p ? Math.min(VH, VW / 0.95) : VH;
    const l = (p ? VH : VW) / k, w = (p ? VW : VH) / k;
    if (p === port && Math.abs(l - L) < 1e-4 && Math.abs(w - W) < 1e-4 && Gr.yam) { K = k; return; }
    port = p; L = l; W = w; K = k; nogi = null;
    razmetka(Gr, L, W, port);
    if (pob) { kPrev = A0() + pob.s - yakor(); kA = clamp(kPrev, 0, A0() + predel()); pau = null; }
  };
  // Вход с равнины и проход между сетями. В темноте огонёк остаётся в центре.
  let izPolya = !!iz.perehod;
  const izHoda = (k) => {
    const m = mesto(Gr, D.o);
    vhA = -.11 * (1 - k);
    kA = (m[0] - .11 - L * .5) * (1 - k);
    st.ogon = [m[0] + vhA, m[1]];
    st.iris = .04 + 2.86 * k * k;
  };
  const otkryt = (uroven, bystro) => {
    pob = st.pob = null; kA = kPrev = kRaz = tryas = 0; svet = 1; kolco = null; pv.prised = 0; pv.letit = pv.zastr = false;
    st.uroven = uroven; Gr = sozdatGraf(uroven); Gr.yam = null; raskl();
    D = nachalo(Gr); chast = []; dushi = []; nogi = null; pau = null; beg = 0;
    st.faza = 'otkryt'; st.T = bystro ? 0.7 : 0; st.iris = 0; st.fin = null; st.paukMesto = null;
    st.ogon = mesto(Gr, D.o);      // кадр может нарисоваться раньше первого шага
    if (izPolya) izHoda(0);
  };

  // --- управление
  const kl = new Set(), paly = []; let pal = null;      // ведёт последний палец; подняли его - ведёт тот, что остался
  const KEYS = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
  const kd = (e) => { if (!akt || !KEYS[e.code] || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); kl.add(e.code); };
  const ku = (e) => { if (kl.delete(e.code)) { e.preventDefault(); e.stopPropagation(); } };
  const pd = (e) => { if (!akt || e.target.closest('#ask,#snd,#razrab,button')) return; paly.push(pal = { id: e.pointerId, x: e.clientX, y: e.clientY }); };
  const pm = (e) => { const p = paly.find((q) => q.id === e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; } };
  const pu = (e) => { const i = paly.findIndex((q) => q.id === e.pointerId); if (i >= 0) { paly.splice(i, 1); pal = paly.at(-1) ?? null; } };
  const blur = () => { kl.clear(); paly.length = 0; pal = null; };
  const cm = (e) => { if (akt && !e.target.closest('#razrab')) e.preventDefault(); };
  const SL = [['keydown', kd], ['keyup', ku], ['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['contextmenu', cm]];
  // куда тянет игрок, в координатах мира
  const napr = () => {
    let x = 0, y = 0;
    for (const c of kl) { x += KEYS[c][0]; y += KEYS[c][1]; }
    if (x || y) return port ? [y, -x] : [x, y];
    if (!pal) return null;
    const { VH } = G.view(), sx = pal.x / K, sy = (VH - pal.y) / K, m = mesto(Gr, D.o);
    const d = port ? [sy - m[0], W / 2 - sx - m[1]] : [sx - m[0], sy - W / 2 - m[1]];
    return Math.hypot(d[0], d[1]) > 0.035 ? d : null;
  };

  // --- искры: отрываются от огня и падают в провал (стягиваются к его середине и гаснут)
  const iskra = (a, c, va, vc, T) => { if (chast.length < 140) chast.push({ a, c, va, vc, t: 0, T, k: pob ? 0 : 0.10 }); };
  const iskryShag = (dt) => {
    for (const k of chast) { k.t += dt; k.a += (k.va + (Gr.yam.a - k.a) * k.k) * dt; k.c += (k.vc + (Gr.yam.c - k.c) * k.k) * dt; k.va *= 1 - 1.5 * dt; k.vc *= 1 - 1.5 * dt; }
    chast = chast.filter((k) => k.t < k.T);
    for (const d of dushi) d.t += dt;
    dushi = dushi.filter((d) => d.t < 3.2);
  };
  const osvobodit = (q) => { dushi.push({ a: q.a, c: q.c, t: 0, f: 6.28 * Math.random(), ka: pob ? q.a + 3.4 : L + 0.05 }); for (let i = 0; i < 12; i++) { const u = 6.28 * Math.random(); iskra(q.a, q.c, 0.10 * Math.cos(u), 0.10 * Math.sin(u), 0.6 + 0.6 * Math.random()); } };

  // --- паук на экране: тело плавно поворачивается, лапы переступают с нити на нить
  // куда паук ставит лапы (вперёд, вбок): веером, как у настоящего - пары I-IV под ~36°, 70°, 110°, 143° от головы
  const LAPY = [[0.170, 0.122], [0.068, 0.192], [-0.062, 0.176], [-0.164, 0.124]];
  // в туннеле лапы не заходят в камень: упираются в стену изнутри. sdvig - изгиб узкого хода (та же формула в шейдере)
  const sdvig = (a, w) => { const g = (x, y, v) => { const k = clamp((v - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); }; return 0.020 * Math.sin(a * 14) * g(0.16, 0.085, w) * (w >= 0.06 ? 1 : 0); };
  const vHode = (a, c, z = 0.016) => {
    const s = a - A0();
    if (!(pob || st.faza === 'final') || s < -0.06) return c;
    const [c0, w] = osT(Math.max(0, s)), q = c0 - sdvig(a, w), l = Math.max(0.003, w - z + 3 * Math.max(0, 0.05 - s));
    return clamp(c, q - l, q + l);
  };
  const naNiti = (a, c) => {
    if (pob) return [a, vHode(a, c)];           // в туннеле под лапами камень
    let best = [a, c], bd = 0.085;
    for (let i = 0; i < Gr.nt.length; i++) if (D.cel[i]) for (let k = 0; k <= 6; k++) { const p = tochka(Gr, Gr.nt[i], k / 6), d = Math.hypot(p[0] - a, p[1] - c); if (d < bd) { bd = d; best = p; } }
    return best;
  };
  const paukShag = (dt) => {
    const p = D.p; if (!p) return;
    const m = st.paukMesto || mesto(Gr, p), o = pob || st.faza === 'final' ? st.ogon || mesto(Gr, D.o) : mesto(Gr, D.o), spit = !pob && p.spit;
    if (!pau) pau = { a: m[0], c: m[1], dir: pob ? 0 : Math.PI, m: 1, f: 0 };
    const va = m[0] - pau.a, vc = m[1] - pau.c, sk = Math.hypot(va, vc) / Math.max(dt, 1e-3);
    pau.a = m[0]; pau.c = m[1];
    // смотрит, куда идёт; стоит - на огонёк
    const k = pv.zastr ? 0 : spit && !p.vstal ? null : sk > 0.03 ? Math.atan2(vc, va) : Math.atan2(o[1] - m[1], o[0] - m[0]);
    if (k != null) { let d = k - pau.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); pau.dir += d * (1 - Math.exp(-dt * 7)); }
    const os = [Math.cos(pau.dir), Math.sin(pau.dir)], bl = Math.hypot(o[0] - m[0], o[1] - m[1]);
    const cel = (i, sd) => {
      let [l, w] = LAPY[i]; if (spit && !p.vstal) { l *= 0.70; w *= 0.88; }    // спит - лапы поджаты
      // застрял в щели: передние лапы шарят снаружи
      if (i === 0 && pv.zastr) return [m[0] + 0.37 + 0.05 * Math.sin(st.T * 5 + sd), m[1] + sd * (0.030 + 0.035 * Math.abs(Math.sin(st.T * 3.1 + sd * 1.3))), true];
      if (i === 0 && bl < 0.26 && (pob || D.o.faza !== 'vyshel')) return [o[0] + 0.02 * sd * -os[1], o[1] + 0.02 * sd * os[0], true];   // тянется к огоньку
      const u = clamp(sk * 0.12, 0, pob ? 0.08 : 0.04);
      const q = (dl) => [m[0] + (l + u + dl) * os[0] - w * sd * os[1], m[1] + (l + u + dl) * os[1] + w * sd * os[0], false], q0 = q(0);
      // тесно: стена не пускает лапу вбок - он ставит её дальше вперёд или назад
      const tesno = Math.abs(q0[1] - vHode(q0[0], q0[1]));
      return tesno > 0.004 ? q(Math.sign(l) * Math.min(0.075, 0.6 * tesno)) : q0;
    };
    if (!nogi) { nogi = []; for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const q = cel(i, sd), f = naNiti(q[0], q[1]); nogi.push({ i, sd, a: f[0], c: f[1], iz: f, v: f, k: 1 }); } }
    nogi.forEach((n, j) => {
      if (n.k < 1) { n.k = Math.min(1, n.k + dt / (pob ? 0.075 : 0.11)); const e = ease(n.k); n.a = lerp(n.iz[0], n.v[0], e); n.c = lerp(n.iz[1], n.v[1], e); return; }
      const q = cel(n.i, n.sd), d = Math.hypot(q[0] - n.a, q[1] - n.c);
      const sosed = nogi[j ^ 1], para = nogi[(j + 4) % 8];
      if (d > (q[2] ? 0.02 : 0.055) && ((sosed.k >= 1 && para.k >= 1) || d > 0.12)) { n.iz = [n.a, n.c]; n.v = q[2] ? [q[0], q[1]] : naNiti(q[0], q[1]); if (Math.hypot(n.v[0] - n.a, n.v[1] - n.c) > 0.012) n.k = 0; }
    });
  };

  // --- шаг этапа
  const sobytiya = () => {
    for (const s of D.sob) {
      if (s === 'nit') { zv.tresk(1); iz.muz?.sob('nit'); if (st.uroven === 0 && D.shagov === 0) odin('gorit', 'Ты огонь. Нить под тобой горит.', 3.2); }
      else if (s === 'kokon') { osvobodit(Gr.uz[D.o.uzel]); iz.muz?.sob('kokon') || zv.ton(420, 1250, 0.7, 0.07, 'triangle'); odin('kokon', 'Внутри был огонёк. Такой же, как ты.', 3); }
      else if (s === 'prosnulsya') { zv.ton(46, 90, 0.9, 0.35, 'sawtooth'); zv.shum(0.8, 500, 120, 0.22); odin('prosn', 'Проснулся.', 2); }
      else if (s === 'pletet') odin('pletet', 'Сгоревшую нить он плетёт заново. Это медленно.', 3.2);
      else if (s === 'padaet') { zv.ton(520, 60, 1.1, 0.14, 'triangle'); zv.shum(0.9, 1400, 120, 0.10); st.padenij++; st.faza = 'gibel'; st.T = 0; const q = mesto(Gr, D.o); for (let i = 0; i < 18; i++) iskra(q[0], q[1], 0.16 * (Math.random() - 0.5), 0.16 * (Math.random() - 0.5), 0.5 + 0.8 * Math.random()); odin('upal', 'Узел прогорел. Не стой на месте.', 3); }
      else if (s === 'pojman') { zv.shum(0.35, 5000, 700, 0.28, 'highpass'); zv.ton(160, 50, 0.7, 0.22, 'sawtooth'); st.pojman++; st.faza = 'gibel'; st.T = 0; odin('pojman', 'Жги нити перед ним - обойди стороной.', 3.4); }
      else if (s === 'vyshel') { st.faza = D.p ? 'final' : 'proshel'; st.T = 0; st.fin = null; iz.ubrat(); }
    }
    D.sob.length = 0;
  };
  // паук бросается следом, последняя нить догорает - и он прыгает с неё на камень; огонь расходится по всей паутине
  const finalShag = (dt) => {
    const f = st.fin || (st.fin = { ot: mesto(Gr, D.p), T: 0, pozhar: -1, pryzh: -1, v: 0, x: 0 });
    f.T += dt;
    const n = Gr.nt.findIndex((e) => e.posled), P = (k) => otUzla(Gr, n, Gr.predvyhod, k);
    if (f.pozhar < 0) {
      // бежит напролом: сначала к предпоследнему узлу, потом на саму нить
      const k1 = clamp(f.T / 1.0, 0, 1), k2 = clamp((f.T - 1.0) / 0.45, 0, 1), q = P(0);
      st.paukMesto = k1 < 1 ? [lerp(f.ot[0], q[0], ease(k1)), lerp(f.ot[1], q[1], ease(k1))] : P(0.35 * k2);
      if (f.T > 1.55) {
        f.pozhar = D.T; f.iz = st.paukMesto;
        const z = P(0.6);
        Gr.nt.forEach((e, i) => {
          if (!D.cel[i]) return;
          const di = Math.hypot(Gr.uz[e.i].a - z[0], Gr.uz[e.i].c - z[1]), dj = Math.hypot(Gr.uz[e.j].a - z[0], Gr.uz[e.j].c - z[1]), t1 = Math.min(di, dj) / 0.85, t2 = Math.max(di, dj) / 0.85;
          D.gor[i] = [D.T + (i === n ? 0 : t1), i === n ? Gr.vyhod : di < dj ? e.i : e.j, i === n ? 0.35 : Math.max(0.15, t2 - t1)];
        });
        f.kok = Gr.kokony.map((u) => D.T + Math.hypot(Gr.uz[u].a - z[0], Gr.uz[u].c - z[1]) / 0.85);
        zv.vspyh(); zv.shum(2.2, 300, 1800, 0.20, 'bandpass', 0.7);
      }
    } else {
      const t = D.T - f.pozhar;
      pv.prised = clamp(t / 0.35, 0, 1);
      if (t > 0.25) { f.v += (N.pgBeg - f.v) * (1 - Math.exp(-dt * 7)); f.x += f.v * dt; svet = Math.max(0, svet - dt / 0.9); }
      if (t > 0.42 && f.pryzh < 0) { f.pryzh = D.T; zv.ton(70, 210, 0.45, 0.30, 'sawtooth'); zv.shum(0.45, 400, 1600, 0.14); }
      if (f.pryzh >= 0) {
        const k = clamp((D.T - f.pryzh) / 0.5, 0, 1);
        pv.prised = 0; pv.letit = k < 1; st.paukMesto = [lerp(f.iz[0], A0() + 0.075, k), lerp(f.iz[1], 0, k)]; st.mash = 1 + 0.38 * Math.sin(Math.PI * k);
        if (k >= 1) naPobeg(vhA, 0.075, 0, false);
      }
    }
  };
  const pozharShag = () => { const f = st.fin; if (f && f.kok) f.kok.forEach((T, i) => { if (D.svob[i] < 0 && D.T > T) { D.svob[i] = D.T; osvobodit(Gr.uz[Gr.kokony[i]]); zv.ton(420 + 90 * i, 1250 + 120 * i, 0.7, 0.05, 'triangle'); } }); };
  // --- побег: s - где огонёк, ps - где паук, chek - отметка; zanovo - после поимки (сразу в туннеле)
  const udarOZemlyu = (a, c, k) => { tryahnut(0.022 * k); kolco = { a, c, t: 0 }; zv.shum(0.5, 260, 40, 0.45 * k); zv.ton(70, 32, 0.45, 0.40 * k, 'sine'); for (let i = 0; i < 16; i++) { const u = 6.28 * Math.random(); iskra(a + 0.06 * Math.cos(u), c + 0.06 * Math.sin(u), 0.3 * Math.cos(u), 0.3 * Math.sin(u), 0.3 + 0.4 * Math.random()); } };
  const naPobeg = (s, ps, chek, zanovo) => {
    pob = st.pob = nachaloP(s, ps, chek); st.uroven = 2; st.faza = 'pobeg'; st.T = 0; st.mash = 1; pv.prised = 0; pv.letit = pv.zastr = false; vhA = 0; svet = 0; st.sh = null;
    if (zanovo) { kRaz = 1; kPrev = kA = A0() + s - yakor(); nogi = null; pau = null; chast = []; dushi = []; kolco = null; tryas = 0; st.iris = 0.12; st.fin = null; }
    else { pob.p.rez = 'oglush'; udarOZemlyu(A0() + ps, 0, 1); pod('Беги!', 1.5); }
  };
  const uprav = () => {
    if (pal) { const { VH } = G.view(); return { cel: (port ? W / 2 - pal.x / K : (VH - pal.y) / K - W / 2) }; }
    let v = 0; for (const c of kl) v += port ? -KEYS[c][0] : KEYS[c][1];
    return { v: Math.sign(v) };
  };
  const pobegSob = () => {
    const p = pob.p, a = A0() + p.s;
    for (const s of pob.sob) {
      if (s === 'udar') { tryahnut(0.010); zv.shum(0.16, 900, 160, 0.30); for (let i = 0; i < 14; i++) iskra(st.ogon[0] + 0.02, st.ogon[1], -0.25 * Math.random(), 0.4 * (Math.random() - 0.5), 0.3 + 0.4 * Math.random()); odin('kamen', 'Камни сбивают с ног.', 2); }
      else if (s === 'suh') { zv.vspyh(); pob.vsp = pob.T; for (let i = 0; i < 26; i++) iskra(st.ogon[0], st.ogon[1], -0.10 - 0.45 * Math.random(), 0.55 * (Math.random() - 0.5), 0.4 + 0.7 * Math.random()); odin('suh', 'Горит! Он отстал.', 2.4); }
      else if (s === 'kokon') { osvobodit({ a: A0() + KOK[pob.posl].s, c: KOK[pob.posl].c }); iz.muz?.sob('kokon') || zv.ton(420, 1250, 0.7, 0.07, 'triangle'); }
      else if (s === 'prised') { zv.shum(0.45, 2400, 5200, 0.16, 'bandpass', 2); odin('pryzh', 'Уйди из круга!', 2); }
      else if (s === 'pryzhok') { zv.ton(70, 210, 0.45, 0.28, 'sawtooth'); zv.shum(0.45, 400, 1600, 0.12); }
      else if (s === 'prizeml') udarOZemlyu(a, p.c, 0.9);
      else if (s === 'zhdet') zv.ton(120, 60, 0.4, 0.18, 'sawtooth');
      else if (s === 'pojman') { zv.shum(0.35, 5000, 700, 0.28, 'highpass'); zv.ton(160, 50, 0.7, 0.22, 'sawtooth'); st.pojman++; st.faza = 'gibel'; st.T = 0; }
      else if (s === 'finish') { st.faza = 'shchel'; st.T = 0; st.sh = { pr: -1, T: 0 }; pv.prised = 0; pv.letit = false; }
    }
    pob.sob.length = 0;
  };
  const pobegShag = (dt) => {
    // шаг около 1/180 с при любой частоте кадров (на 180 Гц погоню и принимали): иначе на 60 и 144 кадрах у паука разная сложность
    for (let i = 0, n = Math.max(1, Math.round(dt * 180)), u = uprav(); i < n; i++) shagP(pob, dt / n, u, N, !!iz.opt.bessmert);
    const p = pob.p;
    pv.prised = p.rez === 'prised' ? clamp(p.t / N.pgPrised, 0, 1) : p.rez === 'zhdet' ? 0.6 : 0; pv.letit = p.rez === 'letit';
    st.mash = pv.letit ? 1 + 0.38 * Math.sin(Math.PI * clamp(p.t / N.pgMetka, 0, 1)) : 1;
    pobegSob();
    if (st.faza !== 'pobeg') return;
    if (!st.opyt.vbok && st.T > 1.6) odin('vbok', coarse ? (port ? 'Веди пальцем влево и вправо.' : 'Веди пальцем вверх и вниз.') : port ? 'Влево и вправо - уворачивайся.' : 'Вверх и вниз - уворачивайся.', 3);
    if (pob.s > 4.6 && pob.s < SUH[0].s) odin('suh0', 'Жги сухую паутину - он отстанет.', 3);
    // сухая паутина впереди тлеет: видно, что это топливо, а не липкая сеть
    for (const [i, k] of SUH.entries()) if (pob.gor[i] < 0 && k.s > pob.s - .1 && k.s < pob.s + 1.7 && Math.random() < dt * 16) { const u = 6.283 * Math.random(), r = .07 * Math.sqrt(Math.random()); iskra(A0() + k.s + r * Math.cos(u), k.c + r * Math.sin(u), 0.03 * (Math.random() - 0.5), 0.03 * (Math.random() - 0.5), 0.5 + 0.7 * Math.random()); }
    if (Math.random() < dt * 34) iskra(st.ogon[0], st.ogon[1], 0.10 * (Math.random() - 0.5), 0.14 * (Math.random() - 0.5), 0.4 + 0.7 * Math.random());
    shagZv -= dt; if (shagZv < 0 && p.rez === 'bezhit') { shagZv = 0.085 + 0.03 * Math.random(); zv.shum(0.05, 420, 120, 0.05 + 0.10 * clamp(1 - (pob.s - p.s) / 0.5, 0, 1)); }
  };
  // щель: огонёк проскакивает, паук прыгает следом и застревает
  const shchelShag = (dt) => {
    const h = st.sh, p = pob.p, [c0] = osT(Math.min(pob.s + 0.10, PUT.shchel + 0.1));
    pob.T += dt;
    const ost = PUT.prival - pob.s; pob.v = Math.min(N.pgBeg, Math.max(0, ost * 3)); pob.s += pob.v * dt; pob.c += (c0 - pob.c) * (1 - Math.exp(-dt * 11));
    if (h.pr < 0) {
      const cel = Math.min(PUT.shchel - 0.75, pob.s - 0.30);
      p.rez = 'bezhit'; p.s += Math.max(0, Math.min(N.pgBeg * 1.2, (cel - p.s) * 5)) * dt; p.c += (0 - p.c) * (1 - Math.exp(-dt * 5));
      pv.prised = clamp((pob.s - PUT.shchel + 0.12) / 0.22, 0, 1);
      if (pob.s > PUT.shchel + 0.10) { h.pr = st.T; h.iz = [p.s, p.c]; pv.prised = 0; zv.ton(70, 210, 0.45, 0.30, 'sawtooth'); }
    } else {
      const k = clamp((st.T - h.pr) / 0.42, 0, 1); p.s = lerp(h.iz[0], PUT.stena, k); p.c = lerp(h.iz[1], 0, k); pv.letit = k < 1; st.mash = 1 + 0.30 * Math.sin(Math.PI * k);
      if (k >= 1 && !pv.zastr) { pv.zastr = true; h.T = st.T; udarOZemlyu(A0() + PUT.stena + 0.06, 0, 1.6); odin('shchel', 'Щель для искры. Не для паука.', 2.8); }
      if (pv.zastr && Math.random() < dt * 1.6) { tryahnut(0.007); zv.shum(0.2, 300, 60, 0.22); }
      if (pv.zastr && st.T - h.T > 2.45) {
        st.faza = 'uhod'; st.T = 0; h.s = pob.s;
        zv.shum(3.2, 60, 170, 0.12); zv.ton(44, 66, 2.5, 0.09);
      }
    }
  };
  const shag = (dt, t) => {
    try {
      raskl(); t0 = t; dt = Math.min(dt, 0.05);
      st.T += dt;
      tryas *= Math.exp(-dt * 6); if (kolco && (kolco.t += dt) > 0.5) kolco = null;
      if (['idet', 'otkryt'].includes(st.faza)) {
        const n = st.faza === 'idet' ? napr() : null;
        st.napr = n;
        shagPravil(Gr, D, dt, n, N, !!iz.opt.bessmert);
        sobytiya();
      } else D.T += dt;
      const o = D.o, m = mesto(Gr, o), be = o.faza === 'zhiv' && o.n >= 0 ? 1 : 0;
      beg += ((pob ? +(pob.v > 0.1) : be) - beg) * (1 - Math.exp(-dt * 12));
      if (st.faza === 'otkryt') {
        // огонёк вбегает из хода на край провала, вокруг проступает пещера
        const k = clamp(st.T / 1.5, 0, 1);
        o.hod = 0; beg = 1 - k;
        if (izPolya) izHoda(ease(k));
        else {
          vhA = -(1 - ease(k)) * (m[0] + 0.05);
          st.iris = .22 * clamp(st.T / .7, 0, 1) + 2.6 * ease(clamp((st.T - .7) / 1.7, 0, 1));
        }
        if (st.T > 1.5) {
          izPolya = false;
          st.faza = 'idet'; vhA = 0;
          if (st.uroven === 0) odin('kak', coarse ? 'Веди пальцем - огонёк побежит по нитям.' : 'Стрелки - бежать по нитям.', 5);
          else odin('spit', 'Тише. Он спит.', 2.6);
        }
      } else if (st.faza === 'idet') {
        st.iris = Math.min(2.9, st.iris + dt * 2);
        if (be && Math.random() < dt * 26) iskra(m[0], m[1], -0.07 * Math.cos(o.hod) + 0.09 * (Math.random() - 0.5), -0.07 * Math.sin(o.hod) + 0.09 * (Math.random() - 0.5), 0.5 + 0.8 * Math.random());
        if (!be && o.stoit > 0.4 && Math.random() < dt * 30 * o.stoit) { iskra(m[0], m[1], 0.12 * (Math.random() - 0.5), 0.12 * (Math.random() - 0.5), 0.4 + 0.5 * Math.random()); if (Math.random() < 0.3) zv.tresk(0.7); }
      } else if (st.faza === 'gibel') {
        st.iris = 2.9 * (1 - ease(clamp((st.T - 0.9) / 0.8, 0, 1)));
        if (st.T > 1.9) { if (pob) naPobeg(PUT.chek[pob.chek], PUT.chek[pob.chek] - 0.42, pob.chek, true); else otkryt(st.uroven, true); }
      } else if (st.faza === 'proshel') {
        const k = ease(clamp(st.T / 1.55, 0, 1));
        vhA = .16 * k; o.hod = 0; beg = 1;
        kA = (m[0] + vhA - L * .5) * k;
        st.iris = .04 + 2.86 * (1 - k) ** 2;
        if (st.T >= 1.55) { izPolya = true; otkryt(1); return; }
      } else if (st.faza === 'uhod') {
        // За поворотом темнеет только порода. Искра остаётся на оси кадра при смене ракурса.
        const u = clamp(st.T / 1.65, 0, 1), t = 1.65 * u;
        pob.v = 0.61 * (1 - Math.exp(-t * 6));
        pob.s = st.sh.s + 0.61 * t - pob.v / 6;
        pob.c = 0; pob.vc = 0;
        st.iris = lerp(2.9, 0.22, ease(u));
        if (u >= 1) { st.faza = 'vse'; iz.konec(); return; }
      } else if (st.faza === 'final') {
        // отбегает от края и оборачивается; паук присел - снова бежит, и камера за ним
        finalShag(dt);
        if (!pob) { const f = st.fin; vhA = 0.12 * ease(clamp(st.T / 0.5, 0, 1)) + f.x; o.hod = st.T < 0.5 || f.x > 0 ? 0 : Math.PI; beg = st.T < 0.5 || f.x > 0 ? 1 : 0; }
      } else if (st.faza === 'pobeg') {
        st.iris = Math.min(2.9, st.iris + dt * 3); pobegShag(dt);
      } else if (st.faza === 'shchel') shchelShag(dt);
      st.ogon = pob ? [A0() + pob.s, pob.c] : [m[0] + vhA, m[1]];
      if (pob) { o.hod = pv.zastr && pob.v < 0.15 ? Math.PI : Math.atan2(pob.vc, Math.max(0.2, pob.v)); const a = A0() + pob.p.s; st.paukMesto = [a, pob.p.c - sdvig(a - 0.05, osT(pob.p.s)[1])]; }
      if (pob || (st.fin && st.fin.x > 0)) {
        pozharShag();
        if (st.faza === 'uhod') {
          const u = ease(clamp(st.T / 1.55, 0, 1));
          kA = lerp(A0() + predel(), st.ogon[0] - L * 0.5, u);
        } else if (st.faza !== 'gibel') kamShag(dt, st.ogon[0]);
      } else kPrev = st.ogon[0] - yakor();
      if (st.faza !== 'final' && !pob) st.paukMesto = null;
      if (D.p) { paukShag(dt); if (pau) pau.m = pv.letit ? st.mash : 1; }
      iskryShag(dt);
    } catch (e) { st.oshibka = String(e && e.stack || e); console.error('паутина:', e); }
  };

  // --- рисование в оба холста
  const oA = document.createElement('canvas'), oB = document.createElement('canvas');
  const cA = oA.getContext('2d', { alpha: false, willReadFrequently: true }), cB = oB.getContext('2d', { alpha: false, willReadFrequently: true });
  let nx = 0, ny = 0, MX = 1, MY = 1;
  const E = (a, c) => { a -= KA; c -= KC; return [(port ? W / 2 - c : a) * MX, ny - (port ? a : W / 2 + c) * MY]; };
  const b8 = (v) => Math.round(clamp(v, 0, 1) * 255);
  // k: f - форма, y - яркость, h - накал, t - оттенок (0 белый, 1 красный), g - свечение, m - россыпью
  const oba = (k, f) => {
    const a = `rgb(${b8(k.f ?? 1)},${b8(k.y ?? 0.5)},${b8(k.h ?? 0)})`, b = `rgb(${b8(k.t ?? 0.2)},${b8(k.g ?? 0)},${b8(k.m ?? 0)})`;
    cA.fillStyle = cA.strokeStyle = a; f(cA); cB.fillStyle = cB.strokeStyle = b; f(cB);
  };
  const put = (c, tt, zamk) => { tt.forEach(([a, b], i) => { const [x, y] = E(a, b); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (zamk) c.closePath(); };
  const liniya = (tt, w, k) => oba(k, (c) => { c.lineWidth = w; c.beginPath(); put(c, tt); c.stroke(); });
  const krug = (a, b, r, k) => oba(k, (c) => { const [x, y] = E(a, b); c.beginPath(); c.ellipse(x, y, Math.max(0.6, r * MX), Math.max(0.6, r * MY), 0, 0, 7); c.fill(); });
  const figura = (tt, k) => oba(k, (c) => { c.beginPath(); put(c, tt, true); c.fill(); });
  const oval = (a, b, rl, rw, dir, k) => { const tt = [], cs = Math.cos(dir), sn = Math.sin(dir); for (let i = 0; i < 22; i++) { const q = i / 22 * 6.2832, l = rl * Math.cos(q), w = rw * Math.sin(q); tt.push([a + l * cs - w * sn, b + l * sn + w * cs]); } figura(tt, k); };

  const risNiti = (t, og) => {
    // целые нити - пачками по яркости: так холст рисует их за десяток проходов
    const pach = new Map();
    const vPach = (tt, w, k) => { const key = [w, b8(k.y) >> 4, b8(k.h || 0) >> 4, b8(k.t) >> 4].join(); if (!pach.has(key)) pach.set(key, { w, k, l: [] }); pach.get(key).l.push(tt); };
    const gorit = [];
    const pozhar = st.faza === 'final' || !!pob, o = D.o, idet = st.faza === 'idet', stoit = idet && o.n < 0 && !Gr.uz[o.uzel].kamen ? clamp(o.stoit / N.ptUzel, 0, 1) : 0;
    Gr.nt.forEach((n, i) => {
      const g = D.gor[i];
      if (g && (!D.cel[i] || D.T >= g[0])) { gorit.push([n, i, g]); return; }
      if (!D.cel[i]) return;
      // дрожь: рядом с огоньком и пауком нити чуть колышутся
      const tt = []; for (let k = 0; k <= 8; k++) tt.push(tochka(Gr, n, k / 8));
      const m = tt[4], d = Math.hypot(m[0] - og[0], m[1] - og[1]), bl = Math.exp(-d * d / 0.030);
      const dr = 0.0035 * bl * Math.sin(t * 31 + i * 2.1) * (o.n >= 0 ? 1 : 0.3);
      if (dr) { const va = tt[8][0] - tt[0][0], vc = tt[8][1] - tt[0][1], l = Math.hypot(va, vc) || 1; for (let k = 1; k < 8; k++) { const s = Math.sin(k / 8 * Math.PI); tt[k][0] -= vc / l * dr * s; tt[k][1] += va / l * dr * s; } }
      const tl = n.posled && (pozhar || (o.n === i)) ? 0.6 + 0.3 * h1(Math.floor(t * 12)) : 0;
      const u = stoit && (n.i === o.uzel || n.j === o.uzel) ? stoit : 0;
      vPach(tt, n.vid === 'luch' ? 1.15 : 1, { y: (n.opora ? 0.22 : n.vid === 'luch' ? 0.50 : 0.40) + 0.35 * bl + 0.3 * tl, h: Math.max(0.30 * bl, tl, 0.8 * u * bl), t: 0.08 + 0.6 * u });
    });
    for (const { w, k, l } of pach.values()) oba(k, (c) => { c.lineWidth = w; c.beginPath(); for (const tt of l) put(c, tt); c.stroke(); });
    // узлы
    oba({ y: 0.55, t: 0.05 }, (c) => { for (const q of Gr.uz) { if (q.kr || !q.sv.some((i) => D.cel[i])) continue; const [x, y] = E(q.a, q.c); c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); } });
    // куда побежит: нить, которую сейчас выберет направление игрока
    if (idet && st.napr) { const u = o.n >= 0 ? o.kuda : o.uzel, i = vybrat(Gr, D, u, st.napr[0], st.napr[1]); if (i >= 0) { const tt = []; for (let k = 0; k <= 6; k++) tt.push(otUzla(Gr, i, u, 0.08 + 0.62 * k / 6)); liniya(tt, 1.5, { y: 0.95, h: 0.55, t: 0.3, g: 0.10 }); } }
    // паук плетёт: новая нить тянется за ним
    if (D.p && D.p.n >= 0 && D.p.plet) { const tt = []; for (let k = 0; k <= 6; k++) tt.push(otUzla(Gr, D.p.n, D.p.uzel, D.p.t * k / 6)); liniya(tt, 1.2, { y: 0.8, t: 0 }); }

    // горящее и сгоревшее
    const ogni = [];
    for (const [n, i, [T, ot, dur]] of gorit) {
      const proshlo = D.T - T, front = o.n === i && !pozhar ? o.t : clamp(proshlo / dur, 0, 1);
      const P = (k) => tochka(Gr, n, n.i === ot ? k : 1 - k);
      if (front < 1 && (o.n === i || pozhar)) { const tt = []; for (let k = 0; k <= 8; k++) tt.push(P(lerp(front, 1, k / 8))); liniya(tt, n.vid === 'luch' ? 1.15 : 1, { y: 0.6, h: 0.25, t: 0.1 }); }
      if (proshlo > 0.45) {
        // оборванные концы свисают в провал и остывают
        const vse = pozhar, os = clamp((proshlo - 0.45) / (vse ? 2.2 : 5), 0, 1), kon = [];
        for (const [k0, k1] of [[0, 0.05 + 0.15 * h1(i * 3.3)], [1, 0.95 - 0.15 * h1(i * 5.9)]]) {
          if (k0 === 1 && front < 1) continue;
          const tt = []; for (let j = 0; j <= 4; j++) { const p = P(lerp(k0, k1, j / 4)), s = 0.10 * (j / 4) * (j / 4); tt.push([lerp(p[0], Gr.yam.a, s), lerp(p[1], Gr.yam.c, s)]); }
          kon.push(tt);
        }
        for (const tt of kon) { liniya(tt, 1, { y: lerp(0.42, vse ? 0.04 : 0.16, os), t: 0.9, h: 0.30 * (1 - os) }); if (os < 0.6) krug(tt[4][0], tt[4][1], 0.0035, { y: 0.8 - os, h: 0.8 - os, t: 1, g: 0.3 * (1 - os) }); }
      }
      // живой огонь: держится на каждой точке ~0,5 с после того, как её прошли
      const sh = Math.max(3, Math.round(n.dl / 0.013)); let sila = 0;
      for (let j = 0; j <= sh; j++) {
        const k = j / sh; if (k > front) break;
        const v = proshlo - k * dur, z = 0.42 + 0.25 * h1(i * 7.3 + j); if (v < 0 || v > z) continue;
        const s = 1 - v / z, f = h1(i * 3.1 + j * 1.7 + Math.floor(t * 15)), p = P(k);
        krug(p[0] + 0.012 * (f - 0.5), p[1] + 0.012 * (h1(f * 91) - 0.5), (0.005 + 0.010 * f) * (0.35 + 0.65 * s), { y: 0.5 + 0.45 * s, h: 0.35 + 0.6 * s * f, t: 1, g: 0.35 * s });
        sila += s;
        if (pozhar && Math.random() < 0.02) iskra(p[0], p[1], 0.1 * (Math.random() - 0.5), 0.1 * (Math.random() - 0.5), 0.5 + 0.9 * Math.random());
      }
      if (sila > 0.8) { const v = P(clamp(front - 0.35, 0, 1)); ogni.push([v[0], v[1], Math.min(0.45, sila * 0.05), 0.11]); }
    }
    // узел под стоящим огоньком прогорает: жар расползается, в конце мигает
    if (stoit > 0.12) { const q = Gr.uz[o.uzel], mig = stoit > 0.6 ? 0.6 + 0.4 * Math.sin(t * 40) : 1; oba({ f: 0.5 * mig, y: 0.8, h: 0.4 + 0.3 * stoit, t: 1, g: 0.25 * stoit, m: 1 }, (c) => { const [x, y] = E(q.a, q.c), r = 0.020 + 0.050 * stoit; c.beginPath(); c.ellipse(x, y, r * MX, r * MY, 0, 0, 7); c.fill(); }); }
    return ogni;
  };
  const kokon = (a, c, ug, m = 1, yar = 1) => {
    const rl = 0.034 * m, rw = 0.019 * m, cs = Math.cos(ug), sn = Math.sin(ug);
    oval(a, c, rl + 0.006, rw + 0.006, ug, { f: 0 });
    oval(a, c, rl, rw, ug, { f: 0.55, y: 0.42 * yar, t: 0.10, m: 1 });
    oba({ y: 0.74 * yar, t: 0.05 }, (x) => { x.lineWidth = 1; x.beginPath(); for (let i = -3; i <= 3; i++) { const l = i / 3.4 * rl, w = rw * Math.sqrt(Math.max(0, 1 - (l / rl) ** 2)) * 1.05; put(x, [[a + l * cs - w * sn, c + l * sn + w * cs], [a + (l + 0.008) * cs + w * sn, c + (l + 0.008) * sn - w * cs]]); } x.stroke(); });
  };
  const risPauk = (t) => {
    const p = D.p; if (!p || !pau) return;
    const m = pau.m, spit = !pob && p.spit && !p.vstal, pr = pv.prised;
    const os = [Math.cos(pau.dir), Math.sin(pau.dir)], pp = [-os[1], os[0]], dy = spit ? 1 + 0.02 * Math.sin(t * 1.8) : 1, MS = (port ? 0.92 : 0.88) * m;
    const M = (l, w) => [pau.a + MS * ((l - 0.030 * pr) * os[0] + w * pp[0]), pau.c + MS * ((l - 0.030 * pr) * os[1] + w * pp[1])];      // присел - подался назад
    const y = (v) => v, tolsh = Math.max(2.2, 0.0105 * MX) * Math.max(0.4, m);
    for (const n of nogi || []) {
      const ko = M(0.040 - 0.020 * n.i, 0.022 * n.sd);
      let f = [n.a, n.c];
      if (pv.letit) { const [l, w] = LAPY[n.i]; f = M(l * 1.02 + 0.03, w * n.sd * 1.08); n.a = f[0]; n.c = f[1]; n.k = 1; }   // в прыжке лапы раскинуты
      f = [f[0], vHode(f[0], f[1])];
      const va = f[0] - ko[0], vc = f[1] - ko[1], l = Math.hypot(va, vc) || 1;
      // колено всегда снаружи, в сторону от тела (сверху у паука лапа - дуга наружу)
      let na = -vc / l, nc = va / l; if ((na * pp[0] + nc * pp[1]) * n.sd < 0) { na = -na; nc = -nc; }
      const pod = (0.045 + 0.022 * pr) * m + (n.k < 1 ? 0.018 * Math.sin(n.k * Math.PI) : 0);
      const kol = [ko[0] + va * 0.46 + na * pod, ko[1] + vc * 0.46 + nc * pod], gol = [ko[0] + va * 0.82 + na * pod * 0.75, ko[1] + vc * 0.82 + nc * pod * 0.75];
      kol[1] = vHode(kol[0], kol[1], 0.022); gol[1] = vHode(gol[0], gol[1], 0.018);
      for (const [dob, k] of [[2.2, { f: 0 }], [0, { y: y(0.66), t: 1, h: n.i === 0 ? 0.15 : 0 }]]) { liniya([ko, kol], tolsh * 1.1 + dob, k); liniya([kol, gol], tolsh * 0.8 + dob, k); liniya([gol, f], Math.max(1.1, tolsh * 0.42) + dob, k); }
      krug(kol[0], kol[1], 0.0080 * m, { y: y(0.95), t: 0.7 });
    }
    const br = M(-0.088, 0), gr = M(0.026, 0);
    oval(br[0], br[1], 0.093 * MS * dy, 0.071 * MS * dy, pau.dir, { f: 0 }); oval(br[0], br[1], 0.086 * MS * dy, 0.064 * MS * dy, pau.dir, { y: y(0.62), t: 1 });
    oval(br[0] - 0.004 * os[0], br[1] - 0.004 * os[1], 0.075 * MS * dy, 0.053 * MS * dy, pau.dir, { f: 0.62, y: y(0.26), t: 1, m: 1 });
    for (let i = 0; i < 4; i++) { const l = -0.048 - 0.026 * i, w = 0.034 - 0.006 * i; liniya([M(l - 0.014, -w), M(l + 0.005, 0), M(l - 0.014, w)], Math.max(1.3, 0.0050 * MX * m), { y: y(0.85), t: 0.6 }); }
    oval(gr[0], gr[1], 0.054 * MS, 0.043 * MS, pau.dir, { f: 0 }); oval(gr[0], gr[1], 0.048 * MS, 0.037 * MS, pau.dir, { y: y(0.60), t: 1 });
    oval(gr[0] + 0.004 * os[0], gr[1] + 0.004 * os[1], 0.040 * MS, 0.029 * MS, pau.dir, { f: 0.30, y: 0.14, t: 1, m: 1 });
    const zh = spit ? 0 : 0.004 * Math.sin(t * 9);
    for (const sd of [-1, 1]) liniya([M(0.068, 0.013 * sd), M(0.096, (0.019 + zh) * sd), M(0.112, (0.006 + zh) * sd)], Math.max(1.6, 0.0065 * MX * m), { y: y(0.9), t: 0.7 });
    // глаза: спит - закрыты; на телефоне два больших и два малых (восемь слипаются в пятно)
    const GL = port ? [[0.054, 0.0160, 0.0105], [0.030, 0.0250, 0.0060]] : [[0.056, 0.0130, 0.0092], [0.040, 0.0290, 0.0046], [0.028, 0.0125, 0.0046], [0.016, 0.0270, 0.0040]];
    const otkr = spit ? 0 : !pob && p.spit ? clamp(1 - (p.vstal - D.T) / 0.5, 0, 1) : 1, gas = 1;
    for (const [l, w, rr] of GL) for (const sd of [-1, 1]) { const q = M(l, w * sd); krug(q[0], q[1], (rr + 0.0045) * MS, { f: 0 }); if (otkr > 0.1) krug(q[0], q[1], rr * MS * otkr, { y: gas, h: 0.9 - 0.5 * pr, t: 1 - 0.6 * pr, g: 0.5 + 0.4 * pr }); else krug(q[0], q[1], rr * 0.5 * MS, { y: 0.30, t: 1 }); }
  };
  // огонёк сверху: раскалённая середина и языки; на бегу сдуты назад, стоит - во все стороны
  const YAZ = [[Math.PI, 0.078, 0.017], [Math.PI - 0.62, 0.060, 0.014], [Math.PI + 0.55, 0.064, 0.014], [Math.PI - 1.25, 0.043, 0.012], [Math.PI + 1.20, 0.045, 0.012], [0.55, 0.030, 0.011], [-0.70, 0.029, 0.011]];
  const risOgon = (a, c, hod, t, m, yar) => {
    const plamya = (s, dob, k) => {
      krug(a, c, 0.021 * s + dob, k);
      for (let j = 0; j < YAZ.length; j++) {
        const [q0, dl, sh] = YAZ[j], q = lerp(j / YAZ.length * 6.283 + 0.4, q0, beg), l = lerp(0.040, dl, beg) * s * (0.78 + 0.44 * h1(j * 5.1 + Math.floor(t * 13 + j * 0.37))) + dob, w = sh * s + dob;
        const e = [Math.cos(hod + q), Math.sin(hod + q)], z = 0.22 * l * Math.sin(t * 13 + j * 2.3);
        figura([[0, w], [l * 0.55, w * 0.62 + z * 0.4], [l, z], [l * 0.55, -w * 0.62 + z * 0.4], [0, -w]].map(([u, v]) => [a + u * e[0] - v * e[1], c + u * e[1] + v * e[0]]), k);
      }
    };
    plamya(m, 0.005 * m, { f: 0 });
    plamya(m, 0, { y: 0.70 * yar, h: 0.55, t: 1, g: 0.45 * yar });
    plamya(0.70 * m, 0, { y: 0.95 * yar, h: 0.95, t: 1, g: 0.7 * yar });
    krug(a, c, 0.0150 * m, { y: yar, h: 0.45, t: 0, g: 0.9 * yar });
    krug(a, c, 0.0095 * m, { y: yar, h: 0, t: 0, g: yar });
  };

  // туннель: сухая паутина, огонь поперёк хода, коконы, метка прыжка
  const risTunnel = (t, ogni) => {
    const a0 = A0(), vid = (s, z = 0.2) => a0 + s > KA - z && a0 + s < KA + L + z;
    SUH.forEach((k, i) => {
      if (!vid(k.s)) return;
      const T = pob.gor[i], a = a0 + k.s, v = T < 0 ? -1 : pob.T - T;
      if (v < 0.5) {
        const [c0, w] = osT(k.s), st1 = k.c > c0 ? c0 + w : c0 - w, sp = [], kr = [[], []], lu = 9;
        for (let j = 0; j < lu; j++) { const u = j / lu * 6.283 + 0.5 * h1(i * 9 + j), r = k.r * 0 + 0.074 * (0.8 + 0.45 * h1(i * 5 + j * 3)), e = [a + r * Math.cos(u), k.c + r * Math.sin(u)]; sp.push([[a, k.c], e]); for (const [q, f] of [[0, 0.42], [1, 0.78]]) kr[q].push([lerp(a, e[0], f), lerp(k.c, e[1], f)]); }
        sp.push([[a - 0.05, k.c], [a - 0.09, st1]], [[a + 0.05, k.c], [a + 0.08, st1]]);
        // цвет углей, а не белой паутины: волна жара идёт по нитям от середины
        const zhar = 0.5 + 0.5 * Math.sin(t * 5 - i * 1.7), kk = v < 0 ? { y: 0.62 + 0.24 * zhar, h: 0.42 + 0.34 * zhar, t: 1, g: 0.10 + 0.22 * zhar } : { y: 0.95, h: 0.9, t: 1, g: 0.5 };
        oba(kk, (c) => { c.lineWidth = 1.1; c.beginPath(); for (const q of sp) put(c, q); for (const q of kr) put(c, q, true); c.stroke(); });
        if (v < 0) { krug(a, k.c, 0.012 + 0.004 * zhar, { y: 0.95, h: 0.95, t: 1, g: 0.6 }); ogni.push([a, k.c, 0.16 + 0.12 * zhar, 0.10]); }
      }
      if (v >= 0 && v < 1.7) {
        // огонь разбегается поперёк хода и держит паука
        const [c0, w] = osT(k.s), sh = 0.013, r = 0.9 * v, zh = clamp((1.7 - v) / 0.6, 0, 1);
        for (let c = c0 - w; c < c0 + w; c += sh) { if (Math.abs(c - k.c) > r) continue; const f = h1(c * 311 + Math.floor(t * 15)), g = h1(c * 97 + Math.floor(t * 11)); krug(a + 0.030 * (g - 0.5), c, (0.006 + 0.013 * f) * (0.3 + 0.7 * zh), { y: 0.5 + 0.45 * zh, h: 0.35 + 0.6 * f * zh, t: 1, g: 0.35 * zh }); }
        ogni.push([a, k.c, 0.6 * zh, 0.16]);
      }
    });
    KOK.forEach((k, i) => { if (pob.svob[i] >= 0 || !vid(k.s)) return; const a = a0 + k.s; kokon(a, k.c, 0.5 + i * 1.7, port ? 1.15 : 1); krug(a, k.c, 0.0065, { y: 0.60 + 0.25 * Math.sin(t * 2 + i), h: 0.55, t: 1, g: 0.35 }); });
    // метка: пока паук присел, круг идёт за огоньком; прыгнул - круг замер, тень внутри растёт до самого удара
    const p = pob.p;
    if (st.faza === 'pobeg' && (p.rez === 'prised' || p.rez === 'letit')) {
      const leti = p.rez === 'letit', k = leti ? p.t / N.pgMetka : 0, a = a0 + p.cel[0], c = p.cel[1], R = N.pgUdar, kr = [];
      for (let i = 0; i < 28; i++) { const u = i / 28 * 6.283; kr.push([a + R * Math.cos(u), c + R * Math.sin(u)]); }
      if (leti) krug(a, c, R * (0.25 + 0.75 * k), { f: 0.03 });
      const mig = leti ? 1 : 0.5 + 0.5 * Math.sin(t * 22);
      if (leti) risPauk(t);          // паук в воздухе - над тенью, но круг и огонёк всегда видны поверх него
      oba({ y: leti ? 1 : 0.55 + 0.3 * mig, h: leti ? 0.9 : 0.3, t: 1, g: leti ? 0.6 : 0.2 }, (x) => { x.lineWidth = leti ? 2.4 : 1.3; x.beginPath(); if (leti) put(x, kr, true); else for (let i = 0; i < 28; i += 4) put(x, kr.slice(i, i + 3)); x.stroke(); });
    }
  };

  const scena = (t) => {
    const o = D.o, og = st.ogon, MO = port ? 1.3 : 1;
    const veb = vidnaVeb(), ogni = veb ? risNiti(t, og) : [];
    if (veb) Gr.kokony.forEach((u, i) => {
      if (D.svob[i] >= 0) return;
      const q = Gr.uz[u]; kokon(q.a, q.c, 0.5 + i * 1.7, port ? 1.15 : 1); krug(q.a, q.c, 0.0065, { y: 0.60 + 0.25 * Math.sin(t * 2 + i), h: 0.55, t: 1, g: 0.35 });
    });
    if (pob) risTunnel(t, ogni);
    const padaet = !pob && o.faza === 'padaet', poj = pob ? pob.faza === 'pojman' : o.faza === 'pojman', k = padaet || poj ? clamp(st.T / 1.2, 0, 1) : 0;
    if (kolco) { const q = kolco.t / 0.5; oba({ f: 0.75 * (1 - q), y: 0.55, t: 0.35, m: 1 }, (c) => { const [x, y] = E(kolco.a, kolco.c), r = 0.07 + 0.20 * Math.sqrt(q); c.lineWidth = 9 * (1 - q) + 2; c.beginPath(); c.ellipse(x, y, r * MX, r * MY, 0, 0, 7); c.stroke(); }); }
    if (!pv.letit || st.faza !== 'pobeg') risPauk(t);
    if (chast.length) for (const kr of [0, 1]) oba(kr ? { y: 0.95, h: 0.75, t: 1, g: 0.35 } : { y: 0.42, h: 0.35, t: 1, g: 0.1 }, (c) => { for (const q of chast) { const zh = 1 - q.t / q.T; if ((zh > 0.5) !== !!kr) continue; const [x, y] = E(q.a, q.c); c.fillRect(Math.floor(x), Math.floor(y), zh > 0.8 ? 2 : 1, zh > 0.8 ? 2 : 1); } });
    // отпущенные огоньки улетают вперёд, к выходу
    for (const d of dushi) { const q = d.t / 3.2, e = q * q, a = lerp(d.a, d.ka, e), c = lerp(d.c, 0, e) + 0.03 * Math.sin(d.t * 3 + d.f) * (1 - q), s = 1 - 0.5 * q; krug(a, c, 0.017 * s, { y: 0.8, h: 0.6, t: 1, g: 0.6 }); krug(a, c, 0.009 * s, { y: 1, h: 0.05, t: 0, g: 0.9 }); ogni.push([a, c, 0.35, 0.10]); }
    if (st.faza !== 'vse') {
      if (poj) { const z = clamp(st.T / 0.7, 0, 1); if (z < 1) risOgon(og[0], og[1], o.hod, t, MO * (1 - 0.6 * z), 1 - 0.6 * z); kokon(og[0], og[1], 0.6 + st.T, 0.4 + 0.75 * z, 1); krug(og[0], og[1], 0.0065, { y: 0.9 - 0.4 * k, h: 0.6, t: 1, g: 0.4 }); }
      else if (padaet) { if (k < 1) risOgon(lerp(og[0], Gr.yam.a, 0.16 * k), lerp(og[1], Gr.yam.c, 0.16 * k), o.hod + 3 * k, t, MO * lerp(1, 0.12, k), 1 - 0.75 * k); }
      else { const vs = pob?.vsp != null ? Math.max(0, 1 - (pob.T - pob.vsp) / 0.7) : 0; risOgon(og[0], og[1], o.hod, t, MO * (1 + 0.45 * vs * vs), 1); }      // съел паутину - вспыхнул
    }
    return [[og[0], og[1], 1 - 0.85 * k, lerp(0.19, 0.30, pob ? clamp(pob.T / 0.8, 0, 1) : 0)], ...ogni.sort((a, b) => b[2] - a[2]).slice(0, 11)];
  };

  const draw = (gl, I) => {
    const S = progret(gl);
    if (!S.proveren()) { if (S.oshibka && !st.oshibka) { st.oshibka = S.oshibka; console.warn('паутина:', S.oshibka); } return; }
    if (!Gr) return;
    const n0 = performance.now();
    raskl();
    const d = I.W / I.VW, Kd = K * d, cel = gl.getParameter(gl.FRAMEBUFFER_BINDING), veb = vidnaVeb(), u = veb ? S.u : S.u2;
    if (nx !== I.cols * 2 || ny !== I.rows * 4) { nx = I.cols * 2; ny = I.rows * 4; for (const o of [oA, oB]) { o.width = nx; o.height = ny; } }
    MX = Kd / (I.cw / 2); MY = Kd / (I.ch / 4);
    // камера - ровно по точкам, чтобы зерно пола ехало вместе с ним
    const sa = port ? MY : MX, sc = port ? MX : MY, ta = Math.round((kA + tryas * Math.cos(t0 * 61)) * sa), tc = Math.round(tryas * Math.sin(t0 * 73) * sc);
    KA = ta / sa; KC = tc / sc;
    for (const c of [cA, cB]) { c.fillStyle = '#000'; c.fillRect(0, 0, nx, ny); c.lineCap = c.lineJoin = 'round'; }
    const ogni = scena(t0);
    S.razmer(I.cols, I.rows);
    gl.useProgram(veb ? S.p : S.p2);
    for (const [e, tx, cv] of [[8, S.tA, oA], [9, S.tB, oB]]) { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
    gl.uniform1i(u.uA, 8); gl.uniform1i(u.uB, 9); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform2f(u.uGrid, I.cols, I.rows);
    gl.uniform1f(u.uK, Kd); gl.uniform1f(u.uTime, I.t); gl.uniform4f(u.uW, L, W, port ? 1 : 0, 0.085);
    gl.uniform2f(u.uSdv, KA, KC); if (port) gl.uniform2f(u.uSdvT, -tc, -ta); else gl.uniform2f(u.uSdvT, ta, -tc);
    if (veb) { gl.uniform4f(u.uYam, Gr.yam.a, Gr.yam.c, Gr.yam.ra, Gr.yam.rc); gl.uniform1f(u.uSvet, svet); } else {
      const a0 = A0(), ot = KA - 0.15, sh = (L + 0.3) / 127, F = new Float32Array(256), Q = new Float32Array(64); let n = 0;
      for (let i = 0; i < 128; i++) { const [c, w] = osT(ot + i * sh - a0); F[i * 2] = c - w; F[i * 2 + 1] = c + w; }
      KAM.forEach((k, i) => { const a = a0 + k.s; if (n < 16 && a > KA - 0.12 && a < KA + L + 0.12) Q.set([a, k.c, k.r, h1(i + 2)], 4 * n++); });
      gl.uniform2f(u.uShag, ot, sh); gl.uniform4fv(u.uStk, F); gl.uniform4fv(u.uKam, Q); gl.uniform1i(u.uNK, n); gl.uniform1f(u.uKon, a0 + PUT.shchel);
    }
    const F = new Float32Array(48); ogni.forEach((s, i) => F.set(s, i * 4));
    gl.uniform4fv(u.uOg, F); gl.uniform1i(u.uNO, ogni.length);
    gl.uniform4f(u.uIris, st.ogon[0], st.ogon[1], st.iris, st.faza === 'uhod' ? ease(clamp((st.T - 0.85) / 0.78, 0, 1)) : 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.clearBufferuiv(gl.COLOR, 0, NOLI);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel);
    gl.useProgram(S.raz);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7); gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const km = mestoKamnya();
    if (km) {
      const X = (a, c) => (port ? W / 2 - c + KC : a - KA) * Kd, Y = (a, c) => (port ? a - KA : c - KC + W / 2) * Kd;
      stela(gl, I, { x: X(...km), y: Y(...km), w: KAMEN.w * Kd, h: KAMEN.h * Kd }, { t: I.t, ryadom: uKamnya(), zerno: st.uroven ? 5.2 : 7.4, krug: [X(...st.ogon), Y(...st.ogon), st.iris * Kd, 0.14 * Kd] });
    }
    st.ms = st.ms * 0.95 + (performance.now() - n0) * 0.05;
  };
  // камень с посланием у входа в каждую паутину: в первой - о нитях, во второй - о пауке
  const mestoKamnya = () => (pob || st.uroven > 1 || st.faza === 'uhod' ? null : [Gr.uz[Gr.start].a - (port ? 0.20 : 0.10), port ? -0.17 : 0.075]);
  const uKamnya = () => !!D && D.o.uzel === Gr.start && D.o.n < 0 && D.o.faza === 'zhiv' && st.faza === 'idet';
  const kamen = () => {
    const m = mestoKamnya(); if (!m || !['otkryt', 'idet'].includes(st.faza)) return null;
    const { VH } = G.view();
    return { k: st.uroven ? 'pauk' : 'pautina', x: (port ? W / 2 - m[1] : m[0] - kA) * K, y: VH - (port ? m[0] - kA : m[1] + W / 2) * K, w: KAMEN.w * K, h: KAMEN.h * K, ryadom: uKamnya(), stoit: true, verh: port ? 0.13 : 0.03 };
  };

  const stop = () => { akt = false; for (const [n, f] of SL) removeEventListener(n, f, true); removeEventListener('blur', blur); };
  // с прыжка паука: огонёк уже у выхода большой паутины
  const sPryzhka = () => { otkryt(1, true); D.o.uzel = Gr.vyhod; D.o.faza = 'vyshel'; D.p.spit = false; vhA = 0; st.faza = 'final'; st.T = 0; st.iris = 2.9; st.ogon = mesto(Gr, D.o); };
  const naUroven = (i) => { izPolya = false; iz.ubrat(); if (i >= 2) sPryzhka(); else otkryt(i, true); };
  if (iz.uroven >= 2) {
    sPryzhka();
    if (iz.opt.shchel) {
      iz.opt.shchel = false;
      naPobeg(PUT.fin, PUT.fin - 0.45, PUT.chek.length - 1, true);
      st.iris = 2.9;
    }
  } else otkryt(iz.uroven || 0);
  for (const [n, f] of SL) addEventListener(n, f, true);
  addEventListener('blur', blur);
  if (iz.derzhu) { const n = iz.derzhu(); for (const k of n.kl) if (KEYS[k]) kl.add(k); for (const [id, x, y] of n.pal) paly.push(pal = { id, x, y }); }
  // для музыки: далеко ли паук от огонька и с какой стороны экрана (меньше нуля - слева)
  const doPauka = () => { const m = st.ogon || mesto(Gr, D.o), q = st.paukMesto || mesto(Gr, D.p); return [Math.hypot(q[0] - m[0], q[1] - m[1]), port ? m[1] - q[1] : q[0] - m[0]]; };
  return { st, shag, draw, stop, kl, naUroven, kamen, doPauka, get D() { return D; }, get Gr() { return Gr; }, get pob() { return pob; },
    sMesta: (s, chek = 0) => { if (!pob) sPryzhka(); naPobeg(s, s - 0.42, chek, true); st.iris = 2.9; } };   // для кадров: сразу в нужном месте туннеля
}
