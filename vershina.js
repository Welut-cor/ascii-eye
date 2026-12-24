// VII, часть 2. Вершина: подъём сквозь пролом, вид на весь путь, злодей и четыре дара, исполнение желания, полёт по взгляду Глаза, титры.
// ЧЕРНОВИК 24.12: в обычный ход игры не вставлен, открывается по ?igra&scena=vershina и из панели ?dev. Три ложных конца - только заглушка: сначала кадры.
// Вид - принятые кадры _igra/maket6 (put, vybor, padenie). Даль и площадка - рельеф, посчитанный put_karta.py (media/vershina-*.png), не рисунок кодом.
// Камера стоит за спиной огонька. Глаз настоящий, из ядра: слой там, где пусто, его не закрывает.
import { sloi } from './igra.js';
import { ZLODEJ } from './boj.js';

const { sin, cos, PI, min, max, abs, hypot, floor, ceil, round, atan2, exp } = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const h1 = (x) => { const s = sin(x * 127.1 + 3.7) * 43758.5453; return s - floor(s); };
let zr = 7; const rnd = () => (zr = (zr * 16807) % 2147483647) / 2147483647, r2 = (a, b) => a + (b - a) * rnd();
const cv = (y, t = 1, h = 0) => `rgb(${floor(255 * cl(y))},${floor(255 * cl(t))},${floor(255 * cl(h))})`;

// =====================================================================
//  ПРАВИЛА (без картинки)
// =====================================================================
export const DARY = [['zoloto', 'Богатство'], ['glaz', 'Власть'], ['ogni', 'Уважение'], ['blik', 'Он']];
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
];
export const T = { vid: 7.5, zlo: 13, dary: 12.8, isp: 25, lozh: 5.2, polet: 21, titry: 21, cepi: 1.5, rassyp: 20.4, drozh: 21.2, doletel: 6.2 };
const SLED = { podem: 'vid', vid: 'zlo', zlo: 'dary', dary: 'vybor', isp: 'polet', lozh: 'vybor', polet: 'titry', titry: 'vse' };

export function nachaloV(faza = 'podem', tel = false) {
  const q = PLO[tel ? 'tel' : 'pk'];
  return { faza, T: 0, tel, o: { X: 0, z: q.zb, vx: 0, vz: 0 }, dar: -1, nal: 0, vybor: -1, sob: [faza === 'podem' ? 'podem' : ''].filter(Boolean) };
}
// экран повернули: огонёк остаётся у того же места площадки
export function podEkran(D, tel) { if (D.tel === tel) return; const a = PLO[D.tel ? 'tel' : 'pk'], b = PLO[tel ? 'tel' : 'pk']; D.o.X *= b.rad / a.rad; D.o.z = b.zb + (D.o.z - a.zb) * b.rad / a.rad; D.o.vx = D.o.vz = 0; D.tel = tel; }
const faza = (D, f) => { D.faza = f; D.T = 0; D.sob.push(f); };
// napr: { x, z } - клавиши (-1..1) или { cel: [X, z] } - палец; pomosh здесь не нужен: погаснуть на вершине нельзя
export function shagV(D, dt, napr) {
  D.sob.length = 0; const q = PLO[D.tel ? 'tel' : 'pk'], t0 = D.T, o = D.o; D.T += dt;
  for (const [f, t] of RECH) if (f === D.faza && t0 < t && D.T >= t) D.sob.push('rech' + RECH.findIndex((r) => r[0] === f && r[1] === t));
  // ходить можно, как только увидел дорогу; когда желание названо - стоит и слушает
  let ux = 0, uz = 0;
  if (['vid', 'zlo', 'dary', 'vybor'].includes(D.faza) && napr) {
    if (napr.cel) { const dx = napr.cel[0] - o.X, dz = napr.cel[1] - o.z, l = hypot(dx, dz); if (l > .04 * q.zb / 4) { const s = min(1, l / (.12 * q.zb)); ux = dx / l * s; uz = dz / l * s; } }
    else { const l = hypot(napr.x, napr.z) || 1; ux = napr.x / max(1, l); uz = napr.z / max(1, l); }
  }
  const e = 1 - exp(-dt * 11); o.vx += (ux * q.skor - o.vx) * e; o.vz += (uz * q.skor * .62 - o.vz) * e; o.X += o.vx * dt; o.z += o.vz * dt;
  // край площадки и края кадра
  o.z = max(q.zmin, o.z); const r = hypot(o.X, o.z - q.zc); if (r > q.R) { o.X *= q.R / r; o.z = q.zc + (o.z - q.zc) * q.R / r; } const mx = (q.cx - (q.tel ? 46 : 70)) / q.f * o.z; o.X = cl(o.X, -mx, mx);
  // дары: в сам дар не войти, рядом - можно отдать пламя
  let dar = -1; if (['dary', 'vybor', 'isp'].includes(D.faza)) q.md.forEach(([X, z], i) => { const dx = o.X - X, dz = o.z - z, l = hypot(dx, dz) || .01, st = q.rad * .52; if (l < st) { o.X = X + dx / l * st; o.z = z + dz / l * st; } if (l < q.rad) dar = i; });
  if (D.faza === 'vybor') {
    if (dar !== D.dar) { D.dar = dar; if (dar >= 0) D.sob.push('ryadom' + dar); else D.sob.push('otoshel'); }
    const stoit = dar >= 0 && hypot(o.vx, o.vz) < q.skor * .35; D.nal = cl(D.nal + (stoit ? dt / NALIT : -dt * 1.6)); if (dar < 0 && D.nal > .4) D.nal = .4;
    if (D.nal >= 1) { D.vybor = dar; D.nal = 0; faza(D, dar === 3 ? 'isp' : 'lozh'); return; }
  } else if (D.faza === 'isp') {
    for (const [t, s] of [[T.cepi, 'cepi'], [T.rassyp, 'rassyp'], [T.drozh, 'drozh']]) if (t0 < t && D.T >= t) D.sob.push(s);
  } else if (D.faza === 'polet') { if (t0 < T.doletel && D.T >= T.doletel) D.sob.push('nota'); }
  const dl = D.faza === 'podem' ? PODEM : T[D.faza];
  if (dl && D.T >= dl) { const f = SLED[D.faza]; if (D.faza === 'lozh') { o.X = 0; o.z = q.zb; D.dar = -1; } faza(D, f); }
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
const zagruzit = (e) => (zaprosy[e] ||= Promise.all(IMENA[e].flatMap((n) => [n, n + '-ton'].map(async (q) => { if (KARTY[q]) return; const i = new Image(); i.src = new URL(`./media/vershina-${q}.png`, import.meta.url); await i.decode(); KARTY[q] = i; }).concat(n.startsWith('pl-') ? [] : [(async () => { MESTA[n] = await (await fetch(new URL(`./media/vershina-${n}.json`, import.meta.url))).json(); })()]))).then(() => { zaprosy[e].est = true; }, (err) => { sbojKart = 'карты вершины: ' + err; }));

const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uA, uB, uC; uniform vec2 uGrid, uGs;
uniform vec4 uZl;            // злодей: откуда рассыпается (точки), насколько широк, сколько осталось
uniform float uTma;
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
  vec4 a0=vec4(s.x,n>0.?s.y:.5,min(1.,sv+.10*s.x*n/8.),1.), a1=vec4(float(m)/255.,0.,n>0.?s.z:.6,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5)|(uvec4(clamp(a1,0.,1.)*255.+.5)<<8u);
}`;
let sb;
export function progret(gl) {
  if (!sb || sb.gl !== gl) {
    ZLODEJ.zagruzit(); const e = innerWidth < innerHeight * .8 ? 'tel' : 'pk'; zagruzit(e);
    const S = sb = sloi(gl, FS, ['uA', 'uB', 'uC', 'uGs', 'uGrid', 'uZl', 'uTma']), p = S.proveren;
    S.proveren = () => { if (sbojKart) S.oshibka ||= sbojKart; return !!ZLODEJ.KARTY.est && p(); };
    gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  }
  return sb;
}

// меры кадра - как в макете: ПК 1600 на 900, телефон 780 на 1688. Глаз: [x, y, размер] на виде, при злодее и в полёте
const MER = {
  pk: { W: 1600, H: 900, vys: 136, zl: [800, 320, .46, 800], oko: { vid: [800, 112, 150], zlo: [800, 66, 96], polet: [800, 186, 240] }, dar: [.80, .66, .66], blik: [142, 84, 134, 18], luch: [430, 1], dal: ['put-a', 'pl-a', 'put-b'], predel: 585, og: [800, 706, 1.4] },
  tel: { W: 780, H: 1688, vys: 178, zl: [390, 640, .62, 760], oko: { vid: [390, 380, 240], zlo: [390, 232, 140], polet: [390, 420, 300] }, dar: [.72, .56, .56], blik: [118, 56, 84, 14], luch: [800, 1.5], dal: ['put-at', 'pl-at', 'put-bt'], predel: 940, og: [390, 1290, 1.7] },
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
    const p = pal.at(-1); if (!p) return null; const q = PLO[e_], [X, Z] = vMir(q, p.x / k + X0, max(q.gor + 60, p.y / k + Y0)); return { cel: [X, min(q.zc + q.R, Z)] };
  };
  const mera = () => {
    const { VW, VH } = G.view(), tel = VW < VH * .8; e_ = tel ? 'tel' : 'pk'; M = MER[e_]; if (!zaprosy[e_]) zagruzit(e_);
    // кадр заполняет экран целиком: лишнее по краям уходит за него, но не больше, чем можно отрезать без вреда дарам
    k = tel ? VW / 780 : min(max(VW / 1600, VH / 900), min(VW / 1600, VH / 900) * 1.13); const vh = VH / k; X0 = (M.W - VW / k) / 2;
    Y0 = M.H - vh > 0 ? M.H - vh : (M.H - vh) / 2; sm = Y0 > 0 ? Y0 * (tel ? .62 : .5) : 0;          // низкий экран: площадка у нижнего края, даль и Глаз опускаются к ней
    if (D) podEkran(D, tel); return tel;
  };

  const iskra = (x, y, vx, vy, T_, o = {}) => { if (chast.length < 420) chast.push({ x, y, vx, vy, t: 0, T: T_, ya: 1, te: .9, he: .9, g: 0, ...o }); };
  const vspleskK = (x, y, n, v, o) => { for (let i = 0; i < n; i++) { const a = 6.283 * Math.random(), q = v * (.3 + .7 * Math.random()); iskra(x, y, q * cos(a), q * sin(a), .4 + .7 * Math.random(), o); } };
  const gde = () => vKadr(PLO[e_], D.o.X, D.o.z), blikGde = () => { const [x, y] = PLO[e_].dary[3]; return [x, y - M.blik[0]]; };
  const mestoZl = () => { const u = D.faza === 'zlo' ? ss(.2, 2.5, D.T) : 1; return [M.zl[0], M.zl[1] + sm * .8 + (1 - u) * (D.tel ? 620 : 470), M.zl[2]]; };
  const okoGde = () => { const a = M.oko.vid, b = M.oko.zlo, u = D.faza === 'zlo' ? ss(0, 2.6, D.T) : D.faza === 'vid' || D.faza === 'podem' ? 0 : 1; if (D.faza === 'polet') { const v = ss(0, 5, D.T); return [M.oko.polet[0], M.oko.polet[1] + sm * .7 + 26 * (1 - v), M.oko.polet[2] * (.9 + .1 * v)]; } return [mix(a[0], b[0], u), mix(a[1], b[1], u) + sm, mix(a[2], b[2], u)]; };

  const MESTO = ['podem', 'vid', 'zlo', 'vybor', 'isp', 'polet', 'titry'];
  function naUroven(n) {
    D = nachaloV(MESTO[n] || 'podem', mera()); hint = {}; chast = []; tryas = vsp = zev = 0; tma = 0; if (n >= 4) { const q = PLO[e_]; D.vybor = D.dar = 3; D.o.X = q.md[3][0] - q.rad * .7; D.o.z = q.md[3][1] - .1; }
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
    else if (s === 'isp' || s === 'lozh') { zv.ton(330, 990, 1.1, .10, 'triangle'); zv.shum(.9, 400, 2600, .14); }
    if (s.startsWith('rech')) { const r = RECH[+s.slice(4)]; pod(r[2], r[3]); if (r[0] === 'dary' && +s.slice(4) < 9) { vsp = .8; } }
    else if (s === 'vid') odin('vid', 'VII. Вершина', 2.2);
    else if (s === 'vybor') { iz.ubrat(); if (D.vybor < 0) pod(touch ? 'Подойди к дару и постой - отдай ему пламя.' : 'Подойди к дару и постой рядом - отдай ему пламя.', 4.5); }
    else if (s.startsWith('ryadom')) pod(DARY[+s[6]][1] + '.', 3);
    else if (s === 'cepi') { const [x, y] = blikGde(); tryas = 9; vsp = 1; vspleskK(x, y, 60, 420, { te: .1, he: .2 }); }
    else if (s === 'lozh') { vsp = 1; pod(DARY[D.vybor][1] + ': этот конец ещё не собран.', 3.8); }
    else if (s === 'rassyp') { tryas = 3; }
    else if (s === 'drozh') tryas = 14;
    else if (s === 'polet') { iz.ubrat(); chast = []; tryas = 12; }
    else if (s === 'nota') { vsp = 1; const [x, y] = okoGde(); vspleskK(x, y, 70, 330, { te: .1, he: .3 }); }
    else if (s === 'titry') iz.ubrat();
    else if (s === 'vse') { st.konec = true; iz.konec(); }
  };
  const govorit = (dt) => { let z = .12; const S = G.say; if (S && EGO.has(S.text) && S.shown > 0 && S.shown < S.text.length) { const q = S.text[S.shown - 1].toLowerCase(); z = 'аоэя'.includes(q) ? .62 : 'уыеёию'.includes(q) ? .42 : /[а-я]/.test(q) ? .2 : .08; } zev += (z - zev) * (1 - exp(-dt * (z > zev ? 24 : 13))); };

  const shag = (dt, t) => {
    if (!akt || dt <= 0 || st.konec) return; dt = min(.085, dt); t0 = t; mera(); if (!zaprosy[e_]?.est) return;
    shagV(D, dt, napr()); st.T = D.T; st.faza = D.faza; st.uroven = max(0, MESTO.indexOf(D.faza === 'dary' ? 'zlo' : D.faza === 'lozh' ? 'vybor' : D.faza));
    for (const s of [...D.sob]) { zvuk(s); if (st.konec) return; }
    vsp *= exp(-dt * 3); tryas *= exp(-dt * (D.faza === 'isp' && D.T > T.drozh ? .25 : 7)); govorit(dt);
    const [x, y, m] = gde();
    if (D.faza === 'vybor' && D.nal > .03 && D.dar >= 0) { const [gx, gy] = D.dar === 3 ? blikGde() : [PLO[e_].dary[D.dar][0], PLO[e_].dary[D.dar][1] - 180 * M.dar[min(2, D.dar)]]; for (let i = 0; i < 3; i++) { const T_ = .45 + .3 * Math.random(), a = x + r2(-12, 12), b = y - M.vys * m * .5; iskra(a, b, (gx - a) / T_ + r2(-40, 40), (gy - b) / T_ - 90, T_, { te: .5, g: 180 }); } }
    if (t > iskT && ['vid', 'zlo', 'dary', 'vybor'].includes(D.faza)) { iskT = t + .08; iskra(x + r2(-10, 10), y - M.vys * m, r2(-14, 14) - D.o.vx * 16, r2(-70, -30), .5 + .5 * Math.random()); }
    if (D.faza === 'isp' && D.T > T.rassyp && D.T < T.rassyp + 3.6) { const [zx, zy, s] = mestoZl(), u = 1 - (D.T - T.rassyp) / 3.6; for (let i = 0; i < 5; i++) { const a = r2(0, 6.28), r = 520 * s * u * Math.sqrt(rnd()); iskra(zx + r * cos(a), zy + 180 * s + r * sin(a), r2(-26, 60), r2(-20, 60), 1 + 1.4 * rnd(), { te: rnd() < .4 ? .2 : 1, he: .3, g: 120 }); } }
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
    ris(); [c, g, f, KX, TON] = s; return { a: a.canvas, b: b.canvas, m: m.canvas, w, h };
  };
  const tochkami = (ris) => { for (const q of [c, g, f]) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = q === g; } ris(); for (const q of [c, g, f]) q.restore(); };
  const poloz = (l, dx = 0, dy = 0, al = 1) => { if (al <= .004) return; const X = round(dx * kx), Y = round(dy * ky); tochkami(() => { for (const [q, i, m] of [[c, l.a, 1], [g, l.b, SG], [f, l.m, 1]]) { q.globalAlpha = al; q.drawImage(i, X / m, Y / m); } }); };
  const pixeli = (im, w, h, zerk) => { const q = holst(w, h); q.imageSmoothingQuality = 'high'; if (zerk) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(im, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
  // рассеивание ошибки: точки складываются в штрихи карты
  const karta = (n, x, y, w0, h0, ya = 1, zerk = false) => {
    const w = round(w0 * kx), h = round(h0 * ky), A = pixeli(KARTY[n], w, h, zerk), Q = pixeli(KARTY[n + '-ton'], w, h, zerk), v = new Float32Array(w * h), I = new ImageData(w, h), Z = new ImageData(w, h), N = new ImageData(w, h), pl = n.startsWith('pl');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (at, bt) => A[4 * (cl(j + bt, 0, h - 1) * w + cl(i + at, 0, w - 1))], z = a(0, 0); v[j * w + i] = cl((z + .8 * (z - (a(-1, 0) + a(1, 0) + a(0, -1) + a(0, 1)) / 4)) / 255 * 1.12); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i, on = v[q] > .5 ? 1 : 0, e = (v[q] - on) * .92; if (i < w - 1) v[q + 1] += e * .42; if (j < h - 1) { if (i) v[q + w - 1] += e * .18; v[q + w] += e * .30; if (i < w - 1) v[q + w + 1] += e * .06; }
      const al = pl ? Q[4 * q + 2] : 255; I.data[4 * q + 3] = N.data[4 * q + 3] = on ? 255 : al; Z.data[4 * q + 3] = on ? 255 : al; Z.data[4 * q] = Q[4 * q + 1] * ya * .8;
      if (on) { I.data[4 * q] = 255 * ya * (.30 + .70 * (Q[4 * q] / 255) ** .8); I.data[4 * q + 1] = A[4 * q + 1]; I.data[4 * q + 2] = A[4 * q + 2]; N.data[4 * q + 1] = 255; }
    }
    const T_ = c.getTransform(), X = round(x * T_.a + T_.e), Y = round(y * T_.d + T_.f), [a, b, m] = [I, Z, N].map((d) => { const q = holst(w, h); q.putImageData(d, 0, 0); return q.canvas; });
    tochkami(() => { c.drawImage(a, X, Y); f.drawImage(m, X, Y); g.imageSmoothingQuality = 'high'; g.drawImage(b, X / SG, Y / SG, w / SG, h / SG); }); return { I, w, h, X, Y };
  };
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
    if (n === 'glaz') { const p = P([[-86, -222], [0, -300, 86, -222], [0, -146, -86, -222]]); zal(p, cv(.05)); kont(p, cv(.95, .2, .1), 3); krug(0, -222, 32, cv(.7, 1, .1)); c.strokeStyle = cv(.95, .5, .2); c.lineWidth = 2.6 / KX; c.beginPath(); c.arc(0, -222, 32, 0, 7); c.stroke(); krug(0, -222, 14, cv(0)); }
    c.restore(); g.restore(); KX = 1; karta('pl-chasha', x - 132 * s, y - 172 * s, 264 * s, 178 * s, 1, i === 2);
  };
  const zagotovit = (I) => {
    const dx = I.cw * .5 / (k * I.W / I.VW), dy = I.ch * .25 / (k * I.H / I.VH), kl_ = [e_, I.cols, I.rows, dx.toFixed(5), dy.toFixed(5), X0.toFixed(2), Y0.toFixed(2)].join(), pol = D.faza === 'polet' || D.faza === 'titry' || (D.faza === 'isp' && D.T > 10);
    if (L?.kl !== kl_) {
      nx = I.cols * 2; ny = I.rows * 4; kx = 1 / dx; ky = 1 / dy; for (const q of [osnA, osnB]) { q.canvas.width = nx; q.canvas.height = ny; } osnG.canvas.width = ceil(nx / SG); osnG.canvas.height = ceil(ny / SG); for (const n of Object.keys(rty)) delete rty[n];
      zr = 7; const [a, p] = M.dal, W = M.W, H = M.H; L = { kl: kl_ }; let lava;
      // запас сверху и снизу: слои ездят относительно друг друга
      L.dal = sloj(false, () => { lava = karta(a, 0, 0, W, H, 1); pautinaV(a, 1); }); L.tusk = sloj(false, () => { karta(a, 0, 0, W, H, .55); pautinaV(a, .55); });
      L.lava = []; { const { I: q, w, h, X, Y } = lava; for (let j = 0; j < h * .5; j++) for (let i = 0; i < w; i++) { const n = 4 * (j * w + i); if (q.data[n] > 90 && q.data[n + 2] > 150) L.lava.push(X + i, Y + j); } }
      L.pl = [null, null, sloj(true, () => karta(p, 0, 0, W, H, 1)), null, null]; L.dary = [0, 1, 2].map((i) => sloj(true, () => dar(i))); L.zl = [1, 0].map((q) => zlodejT(M.zl[2], q)); for (let q = 0; q <= POZ; q++) rot(M.zl[2], q);
      const vse = MESTA[a].ogni.map((q, i) => [q, h1(i * 3.3)]).filter(([q]) => q[0] > 40 && q[0] < W - 40 && q[1] < H * (D.tel ? .72 : .82)).sort((u, v) => u[1] - v[1]); L.ogni = vse.slice(0, ogney).map((q) => q[0]);
    }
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
  // огонёк: профиль тот же, что у сторожей на равнине; b - сколько в нём пламени
  const plamya = (x, y, vys, nk, b = 1, ten = true) => {
    if (ten) { const w = vys * .47, p = P([[x - w, y - vys * .36], [x - w * .9, y - vys * .74, x + 4, y - vys * 1.24], [x + w * .9, y - vys * .74, x + w, y - vys * .36], [x + w, y + vys * .10, x, y + vys * .10], [x - w, y + vys * .10, x - w, y - vys * .36]]); c.fillStyle = g.fillStyle = f.fillStyle = '#000'; c.fill(p); g.fill(p); f.fill(p); svet(x, y - vys * .3, vys * 1.7, .30 * b); }
    else { oreol(x, y - vys * .32, vys * 1.25, [.42, .16, .40], b); svet(x, y - vys * .3, vys * 1.7, .55 * b); }
    const fw = vys / 3, q = [], n = 12; for (let i = 0; i <= n; i++) { const a = PI * i / n; q.push([x + fw * cos(a), y - fw + fw * sin(a)]); } for (const zn of [-1, 1]) for (let i = 0; i <= 8; i++) { const u = (zn < 0 ? i : 8 - i) / 8; q.push([x + zn * fw * (1 - u) ** .9 + nk * fw * u * u, y - fw - (vys - fw) * u]); }
    zal(P(q), cv(.9 * b, .75, .95)); krug(x, y - fw * 1.15, fw * .72, cv(b, .9, .62)); krug(x, y - fw * 1.05, fw * .42, cv(b, .2, .45));
  };
  const YAZ = [[PI, 78, 17], [PI - .62, 60, 14], [PI + .55, 64, 14], [PI - 1.25, 43, 12], [PI + 1.2, 45, 12], [.55, 30, 11], [-.7, 29, 11]];
  const letit = (x, y, m, hod, b = 1) => {      // огонёк в полёте: язычки сорваны назад
    oreol(x, y, 118 * m, [.36, .14, .36], .8 * b); svet(x, y, 150 * m, .6 * b);
    const pl = (s, dob, col) => { krug(x, y, (21 * s + dob) * m, col); YAZ.forEach(([q0, dl, sh], j) => { const q = q0 + hod, l = (dl * s * (.8 + .4 * h1(j * 5.1 + floor(t0 * 13 + j * .37))) + dob) * m, w = (sh * s + dob) * m, e = [cos(q), sin(q)], z = .2 * l * sin(t0 * 13 + j * 2.3); zal(P([[0, w], [l * .55, w * .62 + z * .4], [l, z], [l * .55, -w * .62 + z * .4], [0, -w]].map(([u, v]) => [x + u * e[0] - v * e[1], y + u * e[1] + v * e[0]])), col); }); };
    pl(1, 5, cv(0)); pl(1, 0, cv(.78 * b, 1, .60)); pl(.7, 0, cv(.95 * b, .9, .92)); krug(x, y, 15 * m, cv(b, 0, .45)); krug(x, y, 9 * m, cv(b, 0, 0));
  };
  const zvezda = (x, y, s, ya = 1) => { if (s < 1) return; oreol(x, y, s * 1.5, [.40, .02, .10], ya); svet(x, y, s * 2, .8 * ya); for (const [a, l] of [[0, .72], [PI / 2, 1]]) { const e = [cos(a) * l * s, sin(a) * l * s], n = [-sin(a) * .1 * s, cos(a) * .1 * s]; zal(P([[x + e[0], y + e[1]], [x + n[0], y + n[1]], [x - e[0], y - e[1]], [x - n[0], y - n[1]]]), cv(ya, 0, .06)); } krug(x, y, .20 * s, cv(ya, 0, 0)); };
  const cep = (a, b, d, e, l, pad, j0) => { const dl = hypot(d - a, e - b), n = max(2, round(dl / l)), ug = atan2(e - b, d - a), p = new Path2D(), r = l * .62; for (let i = 0; i < n; i++) { const q = (i + .5) / n, u = h1(i * 7.1 + j0), x = mix(a, d, q) + pad * (u - .5) * 190, y = mix(b, e, q) + pad * pad * (150 + 160 * u) - pad * 60 * u, v = ug + pad * 9 * (u - .5); if (u < (pad - .6) * 2.5) continue; if (i % 2) { p.moveTo(x - r * cos(v), y - r * sin(v)); p.lineTo(x + r * cos(v), y + r * sin(v)); } else { p.moveTo(x + r * cos(v), y + r * sin(v)); p.ellipse(x, y, r, l * .36, v, 0, 6.3); } } kont(p, cv(.95 - .5 * pad, .2, .15), 3); };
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
    const vz = D.faza === 'isp' && D.T > 12.6 && D.T < 18.6 ? [0, -.2] : [cl((gde()[0] - x) / (M.W * .45), -1, 1), .8], gl = vid > .55 ? (vid - .55) / .45 : 0; if (gl) for (const a of [-83, 88]) { const X_ = x + (a + 27 * vz[0]) * s, Y_ = y + (23 * vz[1] - 4) * s; krug(X_, Y_, 17 * s * (.7 + .3 * gl), cv(gl, .1, .75)); svet(X_, Y_, 120 * s, .8 * gl); }
    for (const a of [419, 692]) svet(x + (a - 566) * s, y + 453 * s, 120 * s, .27 * vid); svet(x, y + 233 * s, 330 * s, .1 * vid); if (gor) svet(x - 9 * s, y - 277 * s, 200 * s, .22 + .05 * sin(t0 * 3));
  };
  const blik = () => {      // в цепях, потом свободен и уходит к зрачку
    const F = D.faza, [x, y] = blikGde(), [, s, d, l] = M.blik, vid = F === 'dary' ? ss(6.1, 7.6, D.T) : 1, nal = D.dar === 3 && F === 'vybor' ? D.nal : 0, pad = F === 'isp' ? cl((D.T - T.cepi) / 1.3) : 0, zem = PLO[e_].dary[3][1]; if (vid <= .02) return;
    const dr = nal * 5 * sin(t0 * 60); if (pad < 1) for (const [j, [u, v]] of [[-1, 1], [1, 1], [-.95, -.9], [.95, -.9]].entries()) { const x2 = x + u * d, y2 = y + v * (v > 0 ? zem - y : d); c.globalAlpha = vid; cep(x2, y2, x + (x2 - x) * .26 + dr, y + (y2 - y) * .26, l, pad, j * 31); c.globalAlpha = 1; }
    const uh = F === 'isp' ? ss(T.cepi + .4, 4.5, D.T) : 0, X = x + 14 * uh * sin(t0 * 1.3), Y = y - uh * (D.tel ? 190 : 120) + 7 * sin(t0 * 1.9); zvezda(X + dr, Y, s * vid * (1 + .10 * sin(t0 * 2.6) + .35 * nal + .35 * uh), vid * (.75 + .25 * max(nal, uh)));
    for (const a of [.35, -.4]) { if (uh > .05) break; c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = cv(.95 * vid, .2, .2); c.lineWidth = 3; c.setLineDash([9, 6]); c.lineDashOffset = -t0 * 14; c.beginPath(); c.ellipse(0, 0, s * .94, s * .42, 0, .5, 2.7); c.stroke(); c.restore(); }
  };
  const podsvetka = (i) => {      // дар светится; сильнее, когда к нему подошли и отдают пламя
    const [x, y] = PLO[e_].dary[i], s = M.dar[i], b = D.dar === i ? .3 + .7 * D.nal : 0, Y = y - 200 * s; if (i === 2) for (const [X, h] of [[-72, 40], [-48, 54], [-24, 60], [0, 70], [24, 60], [48, 54], [72, 40]]) plamya(x + X * s, y - 160 * s, h * s * drozhit(X), .3 * sin(t0 * 4 + X), .8, false);
    oreol(x, Y, 120 * s * (1 + b), i ? [.2, .2, .2] : [.25, .1, .35], .7 + .3 * sin(t0 * 2 + i) + b); svet(x, Y, 150 * s * (1 + .8 * b), .45 + .4 * b);
  };
  const krugNal = () => { if (D.nal < .02 || D.dar < 0) return; const [x, y, m] = gde(), R = M.vys * m * .62, p = new Path2D(); p.ellipse(x, y - 2, R, R * .3, 0, -PI / 2, -PI / 2 + 2 * PI * D.nal); kont(p, cv(1, .2, .6), 4); svet(x, y, R * 1.6, .4 * D.nal); };

  const ploshch = (dy) => {
    const F = D.faza, est = ['dary', 'vybor', 'isp', 'lozh'].includes(F), [x, y, m] = gde(), vidD = (i) => (F === 'dary' ? ss(.3 + 1.8 * i, 1.5 + 1.8 * i, D.T) : F === 'isp' ? 1 - ss(1, 3, D.T) : 1), risD = (i) => { if (i === 3) return blik(); const a = vidD(i); if (a <= .02) return; poloz(L.dary[i], 0, dy, a); if (a > .6) podsvetka(i); };
    const por = est ? [0, 1, 2, 3].sort((a, b) => PLO[e_].md[b][1] - PLO[e_].md[a][1]) : [], za = por.filter((i) => PLO[e_].md[i][1] >= D.o.z), pered = por.filter((i) => PLO[e_].md[i][1] < D.o.z);
    za.forEach(risD); if (F !== 'lozh' || D.T < .6) { krugNal(); const b = 1 - .5 * D.nal, u = F === 'podem' ? ss(1.1, 2.9, D.T) : 1; plamya(x, y + dy + (1 - u) * (D.tel ? 760 : 420) - 60 * sin(PI * u) * (u < 1 ? 1 : 0), M.vys * m * drozhit(1) * (.72 + .28 * b), .12 - D.o.vx * .16 + .12 * sin(t0 * 4.3), .55 + .45 * b); } pered.forEach(risD);
  };
  const KADR = {
    ploshchadka() {
      const F = D.faza, P_ = F === 'podem' ? 1 - ss(.7, 3.1, D.T) : 0, tusk = F === 'zlo' ? ss(0, 2.6, D.T) : F === 'vid' || F === 'podem' ? 0 : F === 'isp' ? 1 - .75 * ss(12, 14.5, D.T) : 1, dx = round(-D.o.X * 2.2 * kx) / kx, sx = tryas * sin(t0 * 61) * .7, sy = tryas * cos(t0 * 73) * .7, dY = sm - 46 * P_ + sy * .3;
      tma = F === 'podem' ? ss(.3, 1.9, D.T) : F === 'isp' ? 1 - ss(T.isp - 1.6, T.isp - .1, D.T) : F === 'lozh' ? 1 - ss(.2, 1.2, D.T) + ss(T.lozh - .7, T.lozh, D.T) : 1;
      if (tusk < .996) poloz(L.dal, dx, dY); poloz(L.tusk, dx, dY, tusk < .996 ? tusk : 1); zhivaya(M.dal[0], dx, dY, 1 - .45 * tusk, L.ogni, tusk > .5 ? M.predel : 1e9);
      zl.vid = 0; if (['zlo', 'dary', 'vybor', 'isp', 'lozh'].includes(F)) { const u = F === 'isp' ? 1 - ss(T.rassyp, T.rassyp + 3.6, D.T) : 1; zlodej(u, F !== 'isp' || D.T < T.rassyp + .5); }
      const dp = (D.tel ? 420 : 250) * P_ + sy; { const u = cl(D.o.X / PLO[e_].sv + 2, 0, 4), i = min(3, floor(u)), a = L.pl[i] || L.pl[2], b = L.pl[i + 1] || L.pl[2]; poloz(a, sx, dp); if (b !== a) poloz(b, sx, dp, u - i); } ploshch(dp);
    },
    polet() {
      const u = D.T, [ox, oy] = okoGde(), W = M.W, H = M.H, dy = sm * .7 + 26 * (1 - ss(0, 5, u)) - 24 * ss(5, 21, u), lu = ss(T.doletel - .4, T.doletel + 1.4, u), sx = W / 1600; tma = ss(0, 1.4, u) * (1 - ss(T.polet - 2.6, T.polet - .1, u)); zl.vid = 0;
      poloz(L.pol, 0, dy); zhivaya(M.dal[2], 0, dy, .8, null, 1e9);
      if (lu > .01) poloz(L.luch[floor(t0 * 11) % 3], 0, dy - sm * .7, lu * (.8 + .2 * sin(t0 * 6)));
      const KR = [[700, 420, .16], [872, 404, .15], [764, 462, .20], [930, 486, .24], [640, 520, .27], [860, 548, .30], [1010, 590, .36], [560, 632, .40], [720, 590, .32], [1086, 716, .50], [470, 760, .54], [930, 706, .42]], za = (1 - ss(1.2, 5.5, u)) * H * .55, vper = 1 - .18 * ss(9, 21, u);
      KR.slice(0, ogney).forEach(([x, y, m], i) => { const X = W / 2 + (x - 800) * (D.tel ? .74 : 1) * vper + 9 * sin(t0 * 1.1 + i * 2), Y = mix(oy + 30, y * H / 900 + (D.tel ? 40 : 0), vper) + 7 * sin(t0 * 1.7 + i) + za * (.6 + h1(i)); letit(X, Y, m * (D.tel ? 1.35 : 1) * vper, -PI / 2 + (W / 2 - X) * .0011); });
      const [gx, gy, gm] = M.og, X = gx + 16 * sin(t0 * .8), Y = gy + 10 * sin(t0 * 1.3) + za * 1.1; { const p = new Path2D(); p.ellipse(X, Y + 24, 66 * gm / 1.4, 104 * gm / 1.4, 0, 0, 7); c.fillStyle = g.fillStyle = f.fillStyle = '#000'; c.fill(p); g.fill(p); f.fill(p); } letit(X, Y, gm, -PI / 2);
      // Блик летит от плеча огонька в зрачок и остаётся в нём
      const b = ss(.8, T.doletel, u), bx = mix(gx + 120 * sx, ox, b) + 90 * sin(PI * b) * (D.tel ? .6 : 1), by = mix(gy - 160, oy + 8, b), vsp_ = exp(-max(0, u - T.doletel) * 1.6) * (u > T.doletel ? 1 : 0); zvezda(bx, by, mix(M.blik[1] * 1.3, D.tel ? 46 : 36, b) * (1 + .08 * sin(t0 * 3) + 1.6 * vsp_), 1); if (vsp_ > .02) svet(ox, oy, 90, .9 * vsp_);      // шире нельзя: в свечении Глаз не виден
      // башня осыпается вокруг камеры
      L.glyby.forEach(({ x, y, q, s }, i) => { const v = (u - .4 - 13 * h1(i * 3 + 1) * (q > 60 ? .8 : 1)) * (.5 + q / 70), Y_ = y - H * .75 + (D.tel ? 260 : 150) * v + 26 * v * v, X_ = x + (x < W / 2 ? -1 : 1) * 12 * v; if (v > 0 && Y_ < H + q * 2) poloz(s, X_ - q * 1.6 - X0, Y_ - q * 1.6 - Y0); });
      if (lu > .01) for (let j = 1; j < 9; j++) svet(W / 2, oy + M.luch[0] * 1.1 * j / 8, 50 + 24 * j, .10 * lu);
      for (let i = 0; i < 700; i++) { const zn = i % 2 ? 1 : -1, v = (h1(i * 2.3) + t0 * (.10 + .16 * h1(i))) % 1, a = h1(i * 7.7) ** 1.6; c.fillStyle = cv(.2 + .4 * h1(i * 9.1), .95, .25); c.fillRect(W / 2 + zn * (W * .52 - W * .24 * a), H * (.35 + .75 * v), 1.4 / kx, 1.4 / ky); }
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
    (KADR[D.faza === 'vse' ? 'titry' : D.faza] || KADR.ploshchadka)(); if (chast.length && tma > .02) tochki();
    // Глаз ядра: стоит на своём месте кадра, смотрит на огонька; в темноте его нет
    const e = G.eyes()[0]; if (e) { const [x, y, s] = okoGde(), vid = tma > .05 && D.faza !== 'titry' && D.faza !== 'vse', [hx, hy] = gde(); e.x = vid ? (x - X0) * k : -4000; e.y = vid ? (y - Y0) * k : -4000; e.s = s * k; if (D.faza === 'polet') e.nextBlink = G.now() + 4; const tx = (hx - X0) * k, ty = ((D.faza === 'polet' ? M.og[1] : hy) - Y0) * k; G.world.debugTarget = vid ? { x: e.x + (D.faza === 'polet' ? 0 : (tx - e.x) * .5), y: e.y + (ty - e.y) * (D.faza === 'polet' ? .12 : .9) } : null; }
    const cel = gl.getParameter(gl.FRAMEBUFFER_BINDING), u = S.u; S.razmer(I.cols, I.rows); gl.useProgram(S.p);
    if (!S.tC) { S.tC = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, S.tC); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); }
    for (const [n, tx, h, un] of [[8, S.tA, osnA, 'uA'], [9, S.tB, osnB, 'uB'], [10, S.tC, osnG, 'uC']]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, h.canvas); gl.uniform1i(u[un], n); }
    gl.uniform2f(u.uGrid, nx, ny); gl.uniform2f(u.uGs, 1 / SG / osnG.canvas.width, 1 / SG / osnG.canvas.height); gl.uniform4f(u.uZl, (zl.x - X0) * kx, (zl.y - Y0) * ky, 1000 * M.zl[2] * kx, zl.vid); gl.uniform1f(u.uTma, tma);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.clearBufferuiv(gl.COLOR, 0, new Uint32Array(4)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel); gl.useProgram(S.raz); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const ms = performance.now() - n0; st.ms = st.ms ? st.ms * .95 + ms * .05 : min(ms, 5); st.pik = max(st.pik || 0, D.T > .5 ? ms : 0);
  };
  naUroven(iz.uroven ?? 0);
  for (const [n, f_] of SL) addEventListener(n, f_, true);
  if (iz.derzhu) { const n = iz.derzhu(); for (const q of n.kl) if (KEYS[q]) kl.add(q); for (const [id, x, y] of n.pal) pal.push({ id, x, y }); }
  return { st, kl, shag, draw, naUroven, kamen: () => null, get D() { return D; }, naEkran: (X, z) => { const [x, y] = vKadr(PLO[e_], X, z); return [(x - X0) * k, (y - Y0) * k]; },
    stop() { akt = false; blur(); G.world.debugTarget = null; for (const [n, f_] of SL) removeEventListener(n, f_, true); },
    vFazu(f_, T_ = 0) { D.faza = f_; D.T = T_; D.sob.length = 0; if (['isp', 'polet', 'titry'].includes(f_)) D.vybor = D.dar = 3; } };      // для кадров и проверок
}
