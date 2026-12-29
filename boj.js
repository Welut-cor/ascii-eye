// VII, часть 1. Зал с органом и бой: картинка, управление, подписи, звуки. Правила и числа - boj-pravila.js, музыка - muzyka-boj.js.
// Вид - принятые кадры _igra/maket6 (zal, svet, klavishi, cepi, kolca). Рисуется на двух холстах размером с сетку точек: яркость, оттенок, жар и свечение.
// Злодей - ИЗ РИСУНКА пользователя (media/zlodej-*.png, в git не класть): раскладывается на точки один раз при загрузке и смене экрана,
// двигается на целое число точек. Живое в нём - глаза, свечение короны и плаща, тающие зубцы.
import { sloi } from './igra.js';
import { PLAMYA } from './iskra.js';
import { ZAL, KON, DLIT, VSTUP, DOL, PRED, GOR, KORONA, SH, ZHIZN, legche, nachalo, shagBoj, podEkran, propustit, radius, polshcheli, ugolKolca } from './boj-pravila.js';

const { sin, cos, PI, min, max, abs, hypot, floor, ceil, round, atan2, exp } = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const h1 = (x) => { const s = sin(x * 127.1 + 3.7) * 43758.5453; return s - floor(s); };
let zr = 7; const rnd = () => (zr = (zr * 16807) % 2147483647) / 2147483647, r2 = (a, b) => a + (b - a) * rnd();
const cv = (y, t = 1, h = 0) => `rgb(${floor(255 * cl(y))},${floor(255 * cl(t))},${floor(255 * cl(h))})`;

// --- кисти макета: c - рисунок (яркость, оттенок, жар); g - свечение, холст в четверть сетки: оно мягкое, а красит больше всех;
// f - метки: точки злодея (зелёный), «не темнеть» (синий)
let c, g, f, KX = 1, TON = 0; const SG = 4;      // TON - тоньше живую линию не вести (одна точка сетки); у заготовок - ноль
const s_ = (x, y, s, f) => { c.save(); g.save(); for (const q of [c, g]) { q.translate(x, y); q.scale(s, s); } const k0 = KX; KX *= s; f(); KX = k0; c.restore(); g.restore(); };
const P = (pts, zamk = true) => { const p = new Path2D(); pts.forEach((q, i) => { if (!i) p.moveTo(q[0], q[1]); else if (q.length === 4) p.quadraticCurveTo(...q); else p.lineTo(q[0], q[1]); }); if (zamk) p.closePath(); return p; };
const zal = (p, col) => { c.fillStyle = col; c.fill(p); if (+col.slice(4).split(',')[0] < 22) { g.fillStyle = 'rgba(0,0,0,.92)'; g.fill(p); } };
const kont = (p, col, w = 2.4, rovno = false) => { c.strokeStyle = col; c.lineWidth = max(w, TON) / KX; c.lineJoin = rovno ? 'bevel' : 'round'; c.lineCap = rovno ? 'butt' : 'round'; c.stroke(p); };      // rovno - без круглых концов: для сотен мелких чёрточек втрое дешевле
const lin = (pts, col, w = 2.4) => kont(P(pts, false), col, w);
const krug = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
// мягкие пятна: одно готовое на цвет, дальше только растягивается
const pyatna = new Map();
const pyatno = (kl, stupeni) => { let q = pyatna.get(kl); if (!q) { q = document.createElement('canvas'); q.width = q.height = 96; const z = q.getContext('2d', { willReadFrequently: true }), gr = z.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [u, col] of stupeni) gr.addColorStop(u, col); z.fillStyle = gr; z.fillRect(0, 0, 96, 96); pyatna.set(kl, q); } return q; };
const svet = (x, y, r, sila, rx = 1) => { if (sila < .01) return; const a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * min(1, sila); g.drawImage(pyatno('s', [[0, 'rgba(255,0,0,1)'], [.4, 'rgba(255,0,0,.38)'], [1, 'rgba(255,0,0,0)']]), x - r * rx, y - r, 2 * r * rx, 2 * r); g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; };
const oreol = (x, y, r, col, sila = 1) => { if (sila < .02) return; const m = col.map((v) => floor(255 * v)), a = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * min(1, sila); c.drawImage(pyatno(m.join(), [[0, 1], [.3, .55], [.6, .2], [1, 0]].map(([u, k]) => [u, `rgb(${m.map((v) => floor(v * k)).join()})`])), x - r, y - r, 2 * r, 2 * r); c.globalAlpha = a; c.globalCompositeOperation = 'source-over'; };
const zarevo = (p, w, sila) => { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [k, s] of [[1, .4], [.55, .6]]) { g.strokeStyle = `rgba(255,0,0,${sila * s})`; g.lineWidth = w * k; g.stroke(p); } g.restore(); };
function shtrih(p, [x0, y0, x1, y1], ang, shag, dl, ya, cvet, w = 2.2) {
  c.save(); c.clip(p); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = hypot(x1 - x0, y1 - y0) / 2, st = max(shag, 3.6 / KX), D = max(dl, 9 / KX);
  for (let u = -R; u < R; u += st) for (let v = -R; v < R; v += D) {
    const x = cx - sin(ang) * u + cos(ang) * v + r2(-D, D) * .3, y = cy + cos(ang) * u + sin(ang) * v + r2(-st, st) * .3; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const b = ya(x, y); if (b <= .03 || rnd() > .25 + b) continue;
    const a = ang + r2(-.12, .12), l = D * r2(.35, .8); lin([[x - cos(a) * l, y - sin(a) * l], [x + cos(a) * l, y + sin(a) * l]], cvet(x, y, b), w * r2(.7, 1.15));
  }
  c.restore();
}
// орган: башни труб без огня; что поёт, рисуется каждый кадр (poyut)
function organ(cx, niz, W, n, vys, ya = 1) {
  const tr = [];
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n * 2 - 1, w = W * 2 / n, X = cx + u * W, T = niz - vys(u, i), rot = niz - 46 - vys(u, i) * .10, x0 = X - w * .43, x1 = X + w * .43;
    const p = P([[x0, niz - 26], [x0, T + 6], [X, T - 7, x1, T + 6], [x1, niz - 26], [X + w * .10, niz], [X - w * .10, niz]]);
    zal(p, cv(.02, 1, 0)); shtrih(p, [X - w * .5, T - 8, X + w * .5, niz], PI / 2, w * .13, 34, (x, y) => ya * (.07 + .32 * ss(.05, -.36, (x - X) / w) + .22 * ss(.30, .43, (x - X) / w) + .42 * exp(-abs(y - rot) / 60)), (x, y, b) => cv(b, .87, .36 * exp(-abs(y - rot) / 90)), 2.1);
    lin([[x0, niz - 26], [x0, T + 6]], cv(.58 * ya, .85, .15), 2.2); lin([[x1, niz - 26], [x1, T + 6]], cv(.30 * ya, 1, .1), 2); lin([[x0, T + 6], [X, T - 7, x1, T + 6]], cv(.75 * ya, .6, .2), 2.4);
    zal(P([[X - w * .28, rot + 9], [X, rot - 15, X + w * .28, rot + 9]]), cv(0)); lin([[X - w * .28, rot + 9], [X, rot - 15, X + w * .28, rot + 9]], cv(.62 * ya, .5, .9), 2.4); lin([[X - w * .28, rot + 10], [X + w * .28, rot + 10]], cv(.83 * ya, .3, .95), 2.6);
    svet(X, rot, w * 1.7, .19 * ya); tr.push([X, T, rot, w]);
  }
  return tr;
}
const kamni = (p, b, ya, sh = 70, vy = 34) => { c.save(); c.clip(p); let r = 0; for (let y = b[1]; y < b[3]; y += vy, r++) { lin([[b[0], y], [b[2], y]], cv(ya(y) * .6, 1, .05), 2); for (let x = b[0] - (r % 2 ? sh / 2 : 0); x < b[2]; x += sh) { const q = x + r2(-8, 8); if (rnd() < .8) lin([[q, y], [q, y + vy]], cv(ya(y) * .7, 1, .05), 2); } } c.restore(); };

// --- картинки злодея
const KARTY = {}; let zapros = null, sbojKart = '';
const zagruzit = () => (zapros ||= Promise.all(['lico', 'maska', 'spina', 'spina-maska'].map(async (n) => {
  const i = new Image(); i.src = new URL(`./media/zlodej-${n}.png`, import.meta.url); await i.decode();
  const k = document.createElement('canvas'); k.width = i.width >> 1; k.height = i.height >> 1; const q = k.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, k.width, k.height); KARTY[n] = k;
})).then(() => { const [a, ubA] = vyrezat(CHEL), [b, ubB] = vyrezat(YAZYK); KARTY.chel = a; KARTY.yaz = b; ubA(); ubB(); KARTY.est = true; }, (e) => { sbojKart = 'рисунок злодея: ' + e; }));

// Рот: нижняя челюсть и язык вырезаны из того же рисунка (на нём он распахнут). Меры - точки рисунка. Челюсть ходит вверх на HOD: ветви у щёк сжимаются, зубы и подбородок едут целиком
const CHEL = [[463, 688], [462, 730], [460, 770], [458, 800], [462, 838], [478, 862], [560, 868], [625, 862], [650, 858], [656, 810], [664, 775], [668, 740], [678, 700], [692, 660], [697, 636], [694, 626], [668, 640], [655, 660], [642, 690], [625, 722], [612, 752], [600, 774], [530, 774], [515, 758], [503, 735], [485, 705], [476, 688]];
const YAZYK = [[500, 671], [620, 671], [616, 700], [565, 766], [558, 766], [512, 712]], ROT = [440, 600, 262, 284], VERH = 628, SGIB = 774, HOD = 106, POZ = 8;
const vyrezat = (pts) => { const k = document.createElement('canvas'), l = KARTY.lico, put = (q) => { q.setTransform(.5, 0, 0, .5, 310, 0); q.beginPath(); pts.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)); q.closePath(); }; k.width = l.width; k.height = l.height; const q = k.getContext('2d', { willReadFrequently: true }); put(q); q.clip(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(l, 0, 0); return [k, () => { const b = l.getContext('2d'); put(b); b.fillStyle = '#000'; b.fill(); b.setTransform(1, 0, 0, 1, 0, 0); }]; };

// вершине (vershina.js) нужен тот же рисунок и тот же рот
export const ZLODEJ = { KARTY, zagruzit, ROT, VERH, SGIB, HOD, POZ, get ZUB() { return ZUB; }, get POR() { return POR; } };

const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uA, uB, uC; uniform vec2 uGrid, uGs;
uniform vec4 uCam, uZl;      // мера кадра: угол и шаг точки; злодей: откуда проступает (точки), насколько далеко, проявлен ли
uniform float uTma;          // темнота: 1 - светло
${PLAMYA}
layout(location=0) out uvec4 oP;
float hash(vec2 p){ vec3 v=fract(p.xyx*.1031); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z); }
void main(){
  ivec2 q=ivec2(gl_FragCoord.xy); int m=0; vec3 s=vec3(0.); float n=0., sv=0.;
  for(int k=0;k<8;k++){
    ivec2 gp=ivec2(2*q.x+(k&1),int(uGrid.y)-4*(q.y+1)+(k>>1)); vec4 a=texelFetch(uA,gp,0), b=texelFetch(uB,gp,0);
    float z=hash(vec2(gp)+vec2(31.7,8.3)), T=b.b>.5?1.:uTma, lum=a.r, t=a.g, he=a.b, gl=texture(uC,(vec2(gp)+.5)*uGs).r*T;
    bool on=b.g>.5&&a.r>.04 ? z<clamp(uZl.w*2.4-1.4*distance(vec2(gp),uZl.xy)/uZl.z,0.,1.) : a.r>.05+.80*hash(vec2(gp));
    if(z>T*1.001) on=false;
    vec2 p=uCam.xy+(vec2(gp)+.5)*uCam.zw;
    plamya(vec2(p.x-uIskra.x,uIskra.y-p.y),k,on,lum,t,he,gl);
    if(on){ m|=1<<k; n+=1.; s+=vec3(lum,t,he); }
    sv+=gl;
  }
  s/=max(1.,n); sv/=8.;
  vec4 a0=vec4(s.x,n>0.?s.y:.5,min(1.,sv+.10*s.x*n/8.),1.), a1=vec4(float(m)/255.,0.,n>0.?s.z:.6,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5)|(uvec4(clamp(a1,0.,1.)*255.+.5)<<8u);
}`;
let sb;
export function progret(gl) {
  if (!sb || sb.gl !== gl) {
    zagruzit(); sb = sloi(gl, FS, ['uA', 'uB', 'uC', 'uGs', 'uGrid', 'uCam', 'uZl', 'uTma', 'uIskra', 'uSvetIskry']);
    const p = sb.proveren, S = sb; S.proveren = () => { if (sbojKart) S.oshibka ||= sbojKart; return !!KARTY.est && p(); };
    gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  }
  return sb;
}

// Где что стоит. Меры макета: ПК 1600 на 900, телефон 780 на 1688
const MESTA = {
  pk: { W: 1600, H: 900, ac: [800, 662], ak: [800, 604], zl: { svet: [800, 352, .79], boj: [800, 214, .51], kol: [800, 158, .37] }, zal: [0, 0, 1], og: [-70, 236], m: .84, pot: 92 },
  tel: { W: 780, H: 1688, ac: [390, 1180], ak: [390, 1130], zl: { svet: [390, 640, .80], boj: [390, 352, .80], kol: [390, 318, .70] }, zal: [390 - 800 * .66, 1150 - 768 * .66, .66], og: [150, 310], m: .98, pot: 250 },
};
const ZUB = [380, 414, 460, 515, 600, 652, 698, 745], POR = [6, 0, 5, 1, 4, 2, 3];     // границы зубцов на рисунке и порядок, в котором они гаснут; последний - средний
let videl = false; try { videl = !!localStorage.getItem('glaz.igra.zal'); } catch (e) { /* пусто */ }

export function sozdat(G, iz) {
  const { zv } = iz, touch = matchMedia('(pointer:coarse)').matches;
  const st = { uroven: 0, faza: 'zal', konec: false, T: 0, ms: 0, oshibka: '' };
  let D, L = null, M = MESTA.pk, akt = true, k = 1, X0 = 0, Y0 = 0, sm = 0, hint = {}, t0 = 0;       // k - css px в единице; X0, Y0 - левый верхний угол; sm - сдвиг злодея на низком экране
  let chast = [], vsp = 0, tryas = 0, iskT = 0, gorit = 7, udarT = -9, peplo = [];
  // взгляд (-1..1: вправо и вниз), наклон за огоньком, рот (0 закрыт, 1 распахнут); krik - крик или щелчок челюстью, smeh - до какого времени смеётся
  const vz = { x: 0, y: 0, kren: 0 }, krik = { do: -9, dl: 1, sila: 0 }; let zev = 0, smeh = -9;
  const kriknut = (sila, dl) => { if (t0 > krik.do || sila >= krik.sila) Object.assign(krik, { sila, dl, do: t0 + dl }); };
  const EGO = new Set([...ZAL.rech.map((r) => r[2]), 'Ещё раз.']);        // его слова: челюсть идёт за буквами подписи, на гласных шире
  const pod = (msg, sek, y) => iz.podpis(msg, sek, y ?? (M === MESTA.tel ? .955 : .475));
  const odin = (im, msg, sek) => { if (!hint[im]) { hint[im] = true; pod(msg, sek); } };

  // --- управление: как в паутине - стрелки или WASD, палец ведёт. Палец закрывал бы огонька, поэтому огонёк держится чуть выше него
  const kl = new Set(); let pal = null;
  const KEYS = { ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const propusk = () => { if (videl && D.faza === 'zal' && D.T > .8 && propustit(D)) { iz.ubrat(); iz.muz?.sob('propusk'); return true; } };
  const kd = (e) => { if (!akt || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('#razrab input')) return; const d = KEYS[e.code]; if (!e.repeat && (d || ['Space', 'Enter'].includes(e.code)) && propusk()) e.preventDefault(); if (!d) return; e.preventDefault(); e.stopPropagation(); kl.add(e.code); };
  const ku = (e) => { if (kl.delete(e.code)) { e.preventDefault(); e.stopPropagation(); } };
  const pd = (e) => { if (!akt || e.target.closest('#ask,#snd,#razrab,#zagruzka,button')) return; propusk(); pal = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.pointerType === 'touch' }; };
  const pm = (e) => { if (pal?.id === e.pointerId) { pal.x = e.clientX; pal.y = e.clientY; } };
  const pu = (e) => { if (pal?.id === e.pointerId) pal = null; };
  const blur = () => { kl.clear(); pal = null; };
  const cm = (e) => { if (akt && !e.target.closest('#razrab')) e.preventDefault(); };
  const SL = [['keydown', kd], ['keyup', ku], ['pointerdown', pd], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['contextmenu', cm], ['blur', (e) => { if (e.target === window) blur(); }]];
  for (const [n, f] of SL) addEventListener(n, f, true);
  const centr = () => { const q = D.n === 4 ? ss(-VSTUP, -.9, D.t) : D.n > 4 ? 1 : 0; return [mix(M.ac[0], M.ak[0], q), mix(M.ac[1], M.ak[1], q)]; };
  const napr = () => {
    let x = 0, y = 0; for (const q of kl) { x += KEYS[q][0]; y += KEYS[q][1]; }
    if (x || y) return { x, y }; if (!pal) return null;
    const [cx, cy] = centr(), otst = pal.t ? 46 * cl((G.view().VH - pal.y) / 60) : 0;      // у нижнего края экрана отступ тает: иначе низ площадки пальцем не достать
    return { cel: [pal.x / k + X0 - cx, (pal.y - otst) / k + Y0 - cy] };
  };
  const mera = () => {
    const { VW, VH } = G.view(), tel = VW < VH * .8; M = MESTA[tel ? 'tel' : 'pk']; k = tel ? min(VW / 780, VH / 1500) : min(VW / 1600, VH / 900);
    const vh = VH / k; X0 = (M.W - VW / k) / 2; Y0 = tel && vh < M.H ? M.H - vh : (M.H - vh) / 2; sm = tel && vh < M.H ? Y0 * .8 : 0;
    if (D && D.tel !== tel) podEkran(D, tel); return tel;
  };

  // --- искры: одна точка сетки
  const iskra = (x, y, vx, vy, T, o = {}) => { if (chast.length < 170) chast.push({ x, y, vx, vy, t: 0, T, ya: 1, te: .9, he: .9, g: 0, ...o }); };
  const vspleskK = (x, y, n, v, o) => { for (let i = 0; i < n; i++) { const a = 6.283 * Math.random(), q = v * (.3 + .7 * Math.random()); iskra(x, y, q * cos(a), q * sin(a), .35 + .5 * Math.random(), o); } };
  const yPot = () => M.pot + (sm ? Y0 : 0);       // где в потолке будет пролом
  const mestoZl = (im) => { const [x, y, s] = M.zl[im]; return [x, y + sm, s]; };

  function naUroven(n) {
    D = nachalo(n, mera(), Math.random); hint = {}; chast = []; peplo = []; vsp = tryas = 0; gorit = KORONA[min(5, D.n)]; Object.assign(vz, { x: 0, y: 0, kren: 0 }); krik.do = smeh = -9; zev = 0; udarT = -9;
    Object.assign(st, { uroven: n, konec: false, T: 0, faza: D.faza }); iz.ubrat(); if (n) blur();
  }
  const PODSK = { klavishi: ['Пунктир - сейчас ударит.', 3], vzglyad: ['Волну пропускает только разрыв.', 3.2], cepi: ['Цепи остаются.', 2.6], pepel: ['Смотри на тени.', 2.6], kolca: ['В каждом кольце есть проход.', 3.2] };
  // дорогие звуки играет музыка (muzyka-boj.js); простые тоны - запасные, пока записи не загрузились
  const tiho = Object.fromEntries(['ton', 'shum', 'udar', 'smert', 'rozhd'].map((n) => [n, () => {}]));
  const zvuk = (s) => {
    const est = iz.muz?.sob(s, D), z = ['klavishi', 'vzglyad', 'cepi', 'pepel', 'kolca'][D.n], Z = est ? tiho : zv;
    if (s.startsWith('rech')) pod(ZAL.rech[+s[4]][2], ZAL.rech[+s[4]][1] - .2, D.T > ZAL.glaza ? .915 : M === MESTA.tel ? .2 : .09);
    else if (s === 'obryv') { Z.ton(494, 480, 1.4, .05, 'triangle'); }
    else if (s === 'vstal') { Z.shum(1.1, 260, 90, .16); Z.ton(52, 38, 1.4, .16); }
    else if (s === 'glaza') { Z.ton(41, 62, 1.8, .18, 'sawtooth'); Z.shum(1.6, 90, 420, .10); }
    else if (s === 'svet') { vsp = 1; tryas = 7; kriknut(1, 1.7); Z.udar(); }
    else if (s === 'boj') { videl = true; try { localStorage.setItem('glaz.igra.zal', '1'); } catch (e) { /* пусто */ } if (touch) pod('Веди пальцем - уворачивайся.', 1.4); else pod('Стрелки - уворачивайся.', 1.4); }
    else if (s === 'gotov') { if (PODSK[z]) odin(z, ...PODSK[z]); if (z === 'cepi') Z.ton(1500, 1900, .07, .02, 'square'); else if (z === 'vzglyad') Z.ton(90, 190, PRED, .07, 'sawtooth'); }
    else if (s === 'udar') {
      vsp = max(vsp, .55); udarT = t0; kriknut(.3, .24);
      if (z === 'klavishi') { Z.shum(.5, 2600, 200, .22); tryas = max(tryas, 3); }
      else if (z === 'vzglyad') { Z.shum(.8, 1800, 160, .24); tryas = max(tryas, 3); }
      else if (z === 'cepi') { Z.shum(.16, 5200, 900, .2, 'bandpass', 2); Z.ton(820, 240, .16, .07, 'square'); tryas = max(tryas, 4); }
      else if (z === 'pepel') { Z.shum(.4, 700, 60, .3); tryas = max(tryas, 3); const [cx, cy] = centr(); for (const u of D.ud) if (u.vid === 'kamen' && abs(D.t - u.h) < .12 && !u.br) { u.br = 1; vspleskK(cx + u.x, cy + u.y, 12, 190); } }
      else { Z.ton(70, 40, 1.2, .3); tryas = max(tryas, 5); }
    } else if (s === 'somknulos') { const [cx, cy] = centr(); vsp = max(vsp, .5); vspleskK(cx, cy, 14, 170); Z.ton(130, 60, .4, .16); }
    else if (s === 'popal') { const [cx, cy] = centr(); tryas = 9; smeh = t0 + .95; vspleskK(cx + D.o.x, cy + D.o.y, 24, 260); Z.shum(.35, 5200, 700, .3, 'bandpass', 1); Z.ton(320, 90, .3, .16, 'triangle'); if (D.faza === 'boj' && !iz.opt.bessmert) odin('zhizn', 'Ещё одно попадание - и погаснешь.', 2.8); }
    else if (s === 'pogas') { Z.smert(); iz.ubrat(); const [cx, cy] = centr(); vspleskK(cx + D.o.x, cy + D.o.y, 46, 150, { T: 1.4 }); }
    else if (s === 'snova') { Z.rozhd(); pod('Ещё раз.', 1.5); }
    else if (s === 'vystoyal') { const [x, y, sc] = mestoZl(D.n >= 4 ? 'kol' : 'boj'), n = KORONA[D.n > 4 ? 5 : D.n]; for (const q of POR.slice(7 - gorit, 7 - n)) { const X = x + ((ZUB[q] + ZUB[q + 1]) / 2 - 566) * sc; for (let i = 0; i < (q === 3 ? 46 : 22); i++) iskra(X + r2(-14, 14), y - (q === 3 ? 330 - 9 * (i % 20) : 230) * sc, r2(-60, 60), r2(-90, 20), .7 + Math.random(), { te: .2, he: .5, g: 260 }); } gorit = n; vsp = 1; tryas = 6; kriknut(.95, 1.1); Z.ton(980, 220, .9, .10, 'triangle'); Z.shum(.7, 3600, 300, .14); iz.ubrat(); }
    else if (s === 'zamerli') { smeh = t0 + 1.1; Z.ton(70, 110, 1.1, .14, 'sawtooth'); }
    else if (s === 'shlop') { const [cx, cy] = centr(); tryas = 9; vsp = .9; vspleskK(cx, cy, 34, 330); Z.ton(120, 34, .5, .3); }
    else if (s === 'vspyshka') { const [cx, cy] = centr(); tryas = 16; vsp = 1; kriknut(1, 1.3); vspleskK(cx, cy, 60, 520, { T: .9 }); Z.udar(); Z.shum(1.8, 300, 2600, .3); }
    else if (s === 'prolom') { tryas = 15; vsp = 1; const [x0, y0] = [M.W / 2, yPot()]; for (let i = 0; i < 70; i++) iskra(x0 + r2(-150, 150), y0 + r2(-20, 40), r2(-110, 110), r2(-40, 120), .9 + 1.2 * Math.random(), { te: .5, he: .2, g: 620 }); Z.udar(); Z.shum(2.2, 500, 50, .4); }
    else if (s === 'vverh') { Z.shum(1.8, 200, 2400, .10, 'bandpass', .8); }
    else if (s === 'konec') { st.konec = true; iz.konec(); }
  };
  const licom = (dt) => {
    const k = (sk) => 1 - exp(-dt * sk), F = D.faza, boj = F === 'boj' || F === 'gibel'; let x = 0, y = .1, z = 0;
    if (boj) { const [cx, cy] = centr(), [ex, ey] = mestoZl(D.n === 4 ? 'kol' : 'boj'); x = cl((cx + D.o.x - ex) / (D.P[0] * .36), -1, 1); y = cl(.55 + 1.0 * D.o.y / D.P[1], .1, 1); }
    else if (F === 'zal') { x = -.95 * (1 - ss(ZAL.glaza + .5, ZAL.glaza + .8, D.T)); y = .5 * -x + .08; } else y = D.T < KON.vspyh ? 1 : -1;      // открыл глаза - нашёл взглядом того, кто вошёл; в конце смотрит вверх
    vz.x += (x - vz.x) * k(11); vz.y += (y - vz.y) * k(11); vz.kren += ((boj ? vz.x * (D.n === 1 ? 8 : 20) : 0) - vz.kren) * k(2.2);
    if (t0 < krik.do) z = krik.sila * (1 - ss(krik.dl * .45, krik.dl, krik.dl - krik.do + t0));
    if (t0 < smeh) z = max(z, .14 + .46 * abs(sin((smeh - t0) * 13)));
    if (F === 'boj' && D.t > -2.15 && D.t < -.87) z = max(z, .1 + .46 * abs(sin((D.t + 2.15) * PI / .32)));       // произносит заклинание
    const S = G.say; if (S && EGO.has(S.text) && S.shown > 0 && S.shown < S.text.length) { const q = S.text[S.shown - 1].toLowerCase(); z = max(z, 'аоэя'.includes(q) ? .66 : 'уыеёию'.includes(q) ? .44 : /[а-я]/.test(q) ? .18 : .04); }
    zev += (z - zev) * k(z > zev ? 26 : 15);
  };
  const shag = (dt, t) => {
    if (!akt || dt <= 0 || st.konec) return; dt = min(.085, dt); t0 = t; mera();
    shagBoj(D, dt, D.faza === 'boj' ? napr() : null, !!iz.opt.bessmert);
    st.T = D.T; st.faza = D.faza; st.uroven = D.faza === 'zal' ? 0 : D.n > 4 ? 6 : D.n + 1;
    for (const s of [...D.sob]) { zvuk(s); if (st.konec) return; }
    // правила - до удара, чтобы их успели прочесть
    if (D.faza === 'boj' && D.n === 0 && D.t > -1) odin('klavishi', ...PODSK.klavishi); if (D.faza === 'boj' && D.n === 4 && D.t > -1.5) odin('kolca', ...PODSK.kolca);
    if (D.faza === 'zal') odin('zal', 'VII. Орган', 2.2); if (D.faza === 'zal' && videl && D.T > 2.6 && D.T < 5) odin('prop', touch ? 'Тронь экран, чтобы пропустить.' : 'Пробел - пропустить.', 3);
    vsp *= exp(-dt * 3.6); tryas *= exp(-dt * 9);
    licom(dt);
    const [cx, cy] = D.n >= 0 ? centr() : [0, 0];
    if (D.faza === 'boj' && D.o.beg > .4 && t > iskT) { iskT = t + .045; iskra(cx + D.o.x - 20 * cos(D.o.hod), cy + D.o.y - 20 * sin(D.o.hod), -60 * cos(D.o.hod) + r2(-40, 40), -60 * sin(D.o.hod) + r2(-40, 40), .3 + .4 * Math.random()); }
    // искры летят вверх вместе со столбом огня
    if (D.faza === 'konec' && D.T > KON.vspyh && D.T < KON.vverh + .9 && chast.length < 120) for (let i = 0; i < 2; i++) { const e_ = ss(0, 1, (D.T - KON.vverh) / 1.25), sh = D.T < KON.vverh ? 260 : 60; iskra(cx + (Math.random() - .5) * sh, mix(cy - Math.random() * 260, yPot() + 40, e_), (Math.random() - .5) * 160, D.T < KON.vverh ? -260 - 520 * Math.random() : 120 * Math.random(), .4 + .6 * Math.random(), { te: .4 }); }
    // пепел: летит по ветру через площадку
    if (D.n === 3 && D.faza === 'boj' && D.t > -1.4 && peplo.length < 110) for (let i = 0; i < 3; i++) { const zn = D.veter ? Math.sign(D.veter) : 1; peplo.push({ x: Math.random() < .55 ? -zn * D.P[0] / 2 : (Math.random() - .5) * D.P[0], y: (Math.random() - .5) * D.P[1], v: .8 + 1.2 * Math.random(), t: 0, T: 1 + 1.5 * Math.random(), z: Math.random() }); }
    for (const p of peplo) { p.t += dt; p.x += (D.veter * 1.9 * p.v + 14) * dt; p.y += (18 * p.v + 22 * sin(p.t * 5 + p.z * 9)) * dt; } peplo = peplo.filter((p) => p.t < p.T && abs(p.x) < D.P[0] / 2 && abs(p.y) < D.P[1] / 2 && D.n === 3 && D.faza === 'boj');
    for (const p of chast) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.4 * dt; p.vy *= 1 - (p.g ? .4 : 1.4) * dt; } chast = chast.filter((p) => p.t < p.T);
  };

  // --- заготовки под текущую сетку: фоны, злодей, столбы
  let nx = 0, ny = 0, kx = 1, ky = 1; const holst = (w, h, alpha = true) => { const q = document.createElement('canvas'); q.width = max(1, w); q.height = max(1, h); return q.getContext('2d', { alpha, willReadFrequently: true }); };
  const osnA = holst(1, 1, false), osnB = holst(1, 1, false), osnG = holst(1, 1, false);        // непрозрачные: иначе передача в видеокарту втрое дороже
  const naHolst = (a, b, x, y, f) => { const s = [c, g, KX, TON]; c = a; g = b; KX = 1; TON = 0; a.setTransform(kx, 0, 0, ky, -x * kx, -y * ky); b.setTransform(kx / SG, 0, 0, ky / SG, -x * kx / SG, -y * ky / SG); f(); [c, g, KX, TON] = s; };
  const sloj = (f) => { const a = holst(nx, ny, false), b = holst(ceil(nx / SG), ceil(ny / SG), false); for (const q of [a, b]) { q.fillStyle = '#000'; q.fillRect(0, 0, nx, ny); } let r; naHolst(a, b, X0, Y0, () => { r = f(); }); return { a: a.canvas, b: b.canvas, r }; };
  const kusok = (w, h, f) => { const W = round(w * kx), H = round(h * ky), a = holst(W, H), b = holst(ceil(W / SG), ceil(H / SG)); naHolst(a, b, 0, 0, f); return { a: a.canvas, b: b.canvas, w: W, h: H }; };
  // метки копятся за кадр и рисуются, только если стали другими: злодей сдвигается на точку несколько раз в секунду, а то и реже
  let mSp = [], mKl = '', mByl = ''; const metka = (kl_, ris) => { mKl += kl_ + ';'; mSp.push(ris); };
  const poTochkam = (ris) => { for (const q of [c, g]) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = q === g; } ris(); c.restore(); g.restore(); };
  const fon = (l, al = 1) => { if (al <= 0) return; poTochkam(() => { for (const [q, i] of [[c, l.a], [g, l.b]]) { q.globalAlpha = al; q.drawImage(i, 0, 0); } }); };
  // рисунок -> точки: рассеивание ошибки, чтобы точки складывались в штрихи. Погасшие зубцы - ткань, она красная
  const osnovy = {}, rastry = {};
  const rastr = (im, s, gor) => {
    const kl_ = im + s + '/' + gor; if (rastry[kl_]) return rastry[kl_]; const w = round(2320 * s * kx), h = round(1439 * s * ky), kO = im + s; zr = 7;
    if (!osnovy[kO]) {
      const vz = (n) => { const q = holst(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(KARTY[n], 0, 0, w, h); return q.getImageData(0, 0, w, h).data; }, A = vz(im), v = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (x, y) => A[4 * (cl(y, 0, h - 1) * w + cl(x, 0, w - 1))], z = a(i, j); v[j * w + i] = cl((z + .9 * (z - (a(i - 1, j) + a(i + 1, j) + a(i, j - 1) + a(i, j + 1)) / 4)) / 255 * 1.55) * (1 - ss(881, 1130, abs(i / w * 2320 - 1186))); }
      osnovy[kO] = { A, Q: vz(im === 'lico' ? 'maska' : 'spina-maska'), v };
    }
    const { A, Q, v: v0 } = osnovy[kO], v = v0.slice(), I = new ImageData(w, h), Z = new ImageData(w, h), N = new ImageData(w, h), gas = new Set(POR.slice(0, 7 - gor));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = j * w + i, X = i / w * 2320 - 620, Y = j / h * 1439; let yar = 1, t = A[4 * n + 1], z = A[4 * n + 2];
      if (gas.size && t < 130 && Y < 296 + 22 * (1 - ((X - 560) / 178) ** 2)) { let q = 0; while (q < 6 && X > ZUB[q + 1]) q++; if (gas.has(q)) { v[n] *= .86; yar = .46; t = 255; z = 20; } }
      const on = v[n] > .5 - .10 * (rnd() - .5) ? 1 : 0, e = v[n] - on; if (i < w - 1) v[n + 1] += e * .42; if (j < h - 1) { if (i) v[n + w - 1] += e * .18; v[n + w] += e * .30; if (i < w - 1) v[n + w + 1] += e * .06; }
      const m = Q[4 * n] * (1 - ss(881, 1130, abs(X - 566))), l = yar * cl(.72 + .48 * A[4 * n] / 255), da = on && l > .05 + .8 * rnd() && !(im === 'lico' && min(hypot(X - 483, Y - 467), hypot(X - 654, Y - 467)) < 27);
      I.data.set(da ? [255 * l, t, z, 255] : [0, 0, 0, m], 4 * n); Z.data.set(da ? [0, 255, 0, 255] : [0, 0, 0, m], 4 * n); N.data[4 * n + 3] = .94 * m;
    }
    const [a, b, m] = [I, Z, N].map((d) => { const q = holst(d.width, d.height); q.putImageData(d, 0, 0); return q.canvas; }), t = holst(ceil(w / SG), ceil(h / SG)); t.drawImage(m, 0, 0, w / SG, h / SG); return (rastry[kl_] = { a, b, m: t.canvas, s, im, gor });
  };
  // рот в позе p: 0 - закрыт, POZ - распахнут, как на рисунке. Раскладывается на точки сам по себе и кладётся на череп
  const rot = (s, p) => {
    const kl_ = 'rot' + s + '/' + p; if (rastry[kl_]) return rastry[kl_]; const S = HOD * (1 - p / POZ), X = round((ROT[0] + 620) * s * kx), Y = round(ROT[1] * s * ky), w = round(ROT[2] * s * kx), h = round(ROT[3] * s * ky), q = holst(w, h); zr = 7;
    q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.imageSmoothingQuality = 'high'; q.setTransform(s * kx, 0, 0, s * ky, 620 * s * kx - X, -Y);
    const kus = (i, ya, yb, da, db) => q.drawImage(i, (ROT[0] + 620) / 2, ya / 2, ROT[2] / 2, (yb - ya) / 2, ROT[0], da, ROT[2], db - da);
    q.save(); q.beginPath(); q.rect(ROT[0], 669, ROT[2], 300); q.clip(); kus(KARTY.yaz, 660, 780, 660 - S, 780 - S); q.restore();
    kus(KARTY.chel, VERH, SGIB, VERH, SGIB - S); kus(KARTY.chel, SGIB, 880, SGIB - S, 880 - S);
    const A = q.getImageData(0, 0, w, h).data, v = new Float32Array(w * h), I = new ImageData(w, h), Z = new ImageData(w, h), a = (x, y) => A[4 * (cl(y, 0, h - 1) * w + cl(x, 0, w - 1))];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const z = a(i, j); v[j * w + i] = cl((z + .9 * (z - (a(i - 1, j) + a(i + 1, j) + a(i, j - 1) + a(i, j + 1)) / 4)) / 255 * 1.55); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, on = v[n] > .5 - .10 * (rnd() - .5) ? 1 : 0, e = v[n] - on; if (i < w - 1) v[n + 1] += e * .42; if (j < h - 1) { if (i) v[n + w - 1] += e * .18; v[n + w] += e * .30; if (i < w - 1) v[n + w + 1] += e * .06; } const l = cl(.72 + .48 * A[4 * n] / 255); if (on && l > .05 + .8 * rnd()) { I.data.set([255 * l, A[4 * n + 1], A[4 * n + 2], 255], 4 * n); Z.data.set([0, 255, 0, 255], 4 * n); } }
    const [i, m] = [I, Z].map((d) => { const k_ = holst(w, h); k_.putImageData(d, 0, 0); return k_.canvas; }); return (rastry[kl_] = { a: i, b: m, X, Y, p });
  };
  const RAS = (im) => rastr('lico', M.zl[im][2], im === 'svet' ? 7 : im === 'kol' ? min(1, gorit) : max(3, gorit));
  const zagotovit = (I) => {
    const dx = I.cw * .5 / (k * I.W / I.VW), dy = I.ch * .25 / (k * I.H / I.VH), kl_ = [I.cols, I.rows, dx.toFixed(5), dy.toFixed(5), X0.toFixed(2), Y0.toFixed(2)].join(); if (L?.kl === kl_) return;
    nx = I.cols * 2; ny = I.rows * 4; kx = 1 / dx; ky = 1 / dy; for (const q of [osnA, osnB]) { q.canvas.width = nx; q.canvas.height = ny; } osnG.canvas.width = ceil(nx / SG); osnG.canvas.height = ceil(ny / SG);
    for (const o of [osnovy, rastry]) for (const n of Object.keys(o)) delete o[n];
    L = { kl: kl_ }; zr = 7; const tel = D.tel, W = M.W, n = tel ? 15 : 31, g_ = D.g;
    L.zal = sloj(() => { let r; s_(...M.zal, () => { r = fonZala(); }); return r.map(([x, y, z, w]) => [M.zal[0] + x * M.zal[2], M.zal[1] + y * M.zal[2], M.zal[1] + z * M.zal[2], w * M.zal[2]]); });
    // остальное - по одной вещи, см. dodelat; порядок и случайные числа те же, что были при сборке разом
    L.zr = zr; L.ochered = []; L.kogda = 2.5; const delo = (f) => L.ochered.push(f);
    delo(() => { L.svet = sloj(() => organ(W / 2, tel ? 1250 : 900, tel ? 620 : 960, tel ? 21 : 30, (u) => (tel ? 800 : 560) + 330 * abs(u) ** .8 + 40 * sin(u * 21), .75)); });
    const boj = (kol) => sloj(() => organ(W / 2, (tel ? 800 : kol ? 320 : 440) + sm, W / 2 * (tel ? 1 : 1.3), tel ? n : 41, (u, i) => (tel ? 560 : kol ? 230 : 330) + (tel ? 200 : 110) * abs(u) + 24 * sin(i * 1.7), .5));
    delo(() => { L.boj = boj(false); }); delo(() => { L.kol = boj(true); }); delo(() => { L.prolom = sloj(() => { fon(L.kol, .55); fonProloma(); }); });
    delo(() => { const w = 300, h = M.ak[1] - yPot(), v = (y, n, f_) => sin(y / h * 2 * PI * n + f_); L.ogon = kusok(w, h, () => { const pr = P([[0, 0], [w, 0], [w, h], [0, h]]), kr = (x, y) => abs(x - w / 2) / (w / 2) / (.80 + .12 * v(y, 3, x < w / 2 ? 0 : 2) + .08 * v(y, 7, x < w / 2 ? 1 : 4)); zal(P([[60, 0], [w - 60, 0], [w - 60, h], [60, h]]), cv(0)); shtrih(pr, [0, 0, w, h], PI / 2, 5, 30, (x, y) => 1.2 - 1.2 * kr(x, y) ** 2, (x, y) => { const q = kr(x, y); return cv(.96, q < .3 ? .04 : q < .6 ? .4 : .95, q < .3 ? .3 : .95 - .5 * max(0, q - .6)); }, 3); for (let y = 0; y < h; y += 50) svet(w / 2, y, 190, .34); }); });
    const w = g_.pole[0] / g_.klav, h = g_.pole[1];
    L.stolb = []; for (let i = 0; i < 3; i++) delo(() => { L.stolb.push(kusok(w, h, () => { const p = P([[4, 0], [w - 4, 0], [w - 4, h], [4, h]]); shtrih(p, [0, 0, w, h], PI / 2, 5, 26, (x) => 1.1 - 1.1 * abs(x - w / 2) / w, (x) => { const q = abs(x - w / 2) / w; return cv(.95, q < .2 ? .05 : .5, q < .2 ? .35 : .95); }, 3); for (const x of [4, w - 4]) lin([[x, 0], [x, h]], cv(.95, .4, .9), 3); for (let y = 30; y < h; y += 60) svet(w / 2, y, w * 1.1, .24); })); });
    delo(() => { L.nakal = kusok(w, h, () => shtrih(P([[9, 8], [w - 9, 8], [w - 9, h - 8], [9, h - 8]]), [0, 0, w, h], PI / 2, 9, 12, () => .42, (x, y, b) => cv(b, 1, .55), 2.2)); });
    // злодея готовим до боя: внутри боя новых раскладок нет
    rastr('spina', .39 * M.zal[2], 7); for (const im of ['svet', 'boj', 'kol']) for (const q of im === 'svet' ? [7] : im === 'kol' ? [1, 0] : [7, 6, 5, 3]) delo(() => rastr('lico', M.zl[im][2], q)); for (const im of ['svet', 'boj', 'kol']) delo(() => { for (let p = 0; p <= POZ; p++) rot(M.zl[im][2], p); });
  };
  // разом выходило полсекунды стоячего кадра на пороге зала. Пока злодей сидит спиной - одна вещь в 0,4 с; к его словам и вне зала готово всё
  const dodelat = () => {
    if (!L.ochered.length) return; const vse = D.faza !== 'zal' || D.T > 11.5; if (!vse && D.T < L.kogda) return; L.kogda = D.T + .4;
    do { const s = zr; zr = L.zr; L.ochered.shift()(); L.zr = zr; zr = s; } while (vse && L.ochered.length);
  };
  function fonZala() {
    const vys = (u) => { const a = abs(u); return a < .12 ? 640 - 700 * a : a < .42 ? 470 - 570 * abs(a - .30) : a < .58 ? 590 - 900 * abs(a - .5) : 400 - 330 * (a - .58); }, l = -400, r = 2000;
    for (const zn of [-1, 1]) for (let i = 0; i < 4; i++) lin([[800 + zn * (700 + i * 34), 770], [800 + zn * (690 + i * 30), 260, 800 + zn * 60 * i, -60 - i * 20]], cv(.22 - .03 * i, 1, 0), 2.4);
    for (const zn of [-1, 1]) { const a = zn < 0 ? l : 1440, b = zn < 0 ? 160 : r; kamni(P([[a, 0], [b, 0], [b, 772], [a, 772]]), [a, 0, b, 772], (y) => .34 * ss(0, 600, y) + .1); }
    const tr = organ(800, 640, 560, 33, vys);
    const kor = P([[250, 640], [1350, 640], [1350, 690], [250, 690]]); zal(kor, cv(.05)); shtrih(kor, [250, 640, 1350, 690], 0, 9, 30, (x) => .28 + .3 * exp(-abs(x - 800) / 260), (x, y, b) => cv(b, .9, .5 * b), 2.2); lin([[250, 640], [1350, 640]], cv(.8, .5, .45), 3); lin([[250, 690], [1350, 690]], cv(.55, .9, .3), 2.4);
    for (let j = 0; j < 3; j++) { const y = 604 + j * 18, w = 190 + j * 12; zal(P([[800 - w, y], [800 + w, y], [800 + w + 6, y + 14], [800 - w - 6, y + 14]]), cv(.85, .1, .45)); for (let i = 0; i < 40; i++) { const x = 800 - w + (i + .5) * w / 20; lin([[x, y], [x, y + (i % 7 === 2 || i % 7 === 6 ? 14 : 9)]], cv(0), 2.6); } }
    svet(800, 620, 420, .5, 1.3);
    for (let i = 0; i < 4; i++) { const y = 712 + i * 18, w = 420 + i * 60, p = P([[800 - w, y - 18], [800 + w, y - 18], [800 + w, y], [800 - w, y]]); zal(p, cv(.04)); shtrih(p, [800 - w, y - 18, 800 + w, y], 0, 7, 20, (x) => .12 + .38 * exp(-abs(x - 800) / 300), (x, y, b) => cv(b, .95, .5 * b), 2); lin([[800 - w, y - 18], [800 + w, y - 18]], cv(.62, .7, .35), 2.6); }
    const pol = P([[l, 768], [r, 768], [r, 1000], [l, 1000]]); shtrih(pol, [l, 768, r, 1000], 0, 11, 34, (x, y) => .07 + .34 * exp(-hypot((x - 800) / 420, (y - 768) / 90)), (x, y, b) => cv(b, .9, .2), 2.2); lin([[l, 768], [r, 768]], cv(.55, .9, .15), 2.6);
    return tr;
  }
  // пролом в потолке: рваный край, трещины, свет столбом
  function fonProloma() {
    const x = M.W / 2, y = yPot(), n = 26, kr = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, q = (i % 2 ? .8 : 1.06) + r2(-.1, .1); return [x + 205 * q * cos(a), y + 64 * q * sin(a)]; }), p = P(kr);
    for (let i = 0; i < 230; i++) { const u = r2(-1, 1), y0 = y + 40 + r2(0, 520) * rnd(), l = r2(20, 80), q = (y0 - y) / 520, X = x + u * (170 + 130 * q); lin([[X, y0], [X + u * l * .25, y0 + l]], cv(.62 * (1 - q) * (1 - .5 * abs(u)) + .05, .15, .2), 2.2); }
    svet(x, y + 30, 420, .6); svet(x, y + 260, 460, .22);
    for (let i = 0; i < 15; i++) { let a = i / 15 * 2 * PI + r2(-.15, .15), X = x + 210 * cos(a), Y = y + 66 * sin(a); const t = [[X, Y]]; for (let j = 0; j < 4; j++) { X += r2(20, 52) * cos(a); Y += r2(8, 26) * sin(a) + r2(-9, 9); t.push([X, Y]); } lin(t, cv(.7, .7, .3), 2.2); }
    zal(p, cv(.0)); shtrih(p, [x - 230, y - 80, x + 230, y + 80], .1, 7, 16, (X, Y) => .95 - .5 * hypot((X - x) / 210, (Y - y) / 70), (X, Y, b) => cv(.55 + .45 * b, .03, .12), 2.6); kont(p, cv(1, .1, .3), 4); svet(x, y, 230, .9, 1.4);
  }

  // --- живое
  const poyut = (tr, sila, takt, dolya = .2) => { const N = tr.length; for (let i = 0; i < N; i++) { const q = h1(i * 3.7 + floor(takt) * 17.3); if (q > dolya) continue; const [X, T, rot, w] = tr[i], z = sila * (.75 + .25 * sin(t0 * 9 + i)); oreol(X, T - 16, w * 1.5, [.42, .3, .42], z); svet(X, T - 14, w * 2.2, .35 * z); svet(X, rot, w * 2, .36 * z); } };
  const zl = { x: 0, y: 0, s: 1, vid: 0 };        // где сейчас глаза и насколько проявлено тело - уходит в шейдер
  function zlodej(r, x, y, vid, o = {}) {
    const s = r.s, dy = round(sin(t0 * .9) * 5 * s * ky * (o.stoit ? 0 : 1.6)) / ky, dx = round(sin(t0 * .53 + 1) * 6 * s * kx * (o.stoit ? 0 : 1)) / kx; x += dx; y += dy; Object.assign(zl, { x, y, s, vid });
    const X = round((x - 1186 * s - X0) * kx), Y = round((y - 467 * s - Y0) * ky);
    const R = r.im === 'lico' ? rot(s, round(cl(zev) * POZ)) : null;
    poTochkam(() => { if (R) c.globalAlpha = o.ten ?? 1; for (const [q, i, m] of [[c, r.a, 1], [g, r.m, SG]]) { q.globalAlpha = o.ten ?? 1; q.drawImage(i, X / m, Y / m); } if (R) c.drawImage(R.a, X + R.X, Y + R.Y); });
    metka([X, Y, r.im, s, r.gor, o.ten ?? 1, R ? R.p : ''], () => { f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = o.ten ?? 1; f.drawImage(r.b, X, Y); if (R) f.drawImage(R.b, X + R.X, Y + R.Y); f.globalAlpha = 1; });
    const T = (a, b) => [x + (a - 566) * s, y + (b - 467) * s];
    if (r.im === 'lico') { for (const a of [419, 692]) svet(...T(a, 920), 120 * s, .45 * vid); svet(...T(566, 700), 330 * s, .16 * vid); for (const zn of [-1, 1]) svet(...T(566 + zn * 560, 900), 420 * s, (.05 + .16 * vsp) * vid); }
    if (o.gor) svet(...T(557, 190), 240 * s, (.24 + .06 * sin(t0 * 3.1) + .2 * vsp) * vid * (.4 + .6 * min(1, o.gor / 3)));
  }
  function glaza(x, y, s, sila = 1, nakal = 0) {
    if (sila <= .02) return; const bl = 1 + .06 * sin(t0 * 7.3) + .35 * nakal;
    for (const a of [-83, 88]) { const X = x + a * s, Y = y; if (sila < 1 || o_tma < 1) metka([X, Y, s], () => { f.setTransform(kx, 0, 0, ky, -X0 * kx, -Y0 * ky); f.fillStyle = 'rgb(0,0,255)'; f.beginPath(); f.arc(X, Y, 74 * s, 0, 7); f.fill(); }); const zx = X + vz.x * 27 * s, zy = Y + (vz.y * 23 - 4) * s; krug(zx, zy, max(1.3 / kx, 16.5 * s * sila * bl), cv(1, .1, .75 - .5 * nakal)); svet(zx, zy, 112 * s * bl, .85 * sila); }
  }
  let o_tma = 1;
  // огонёк сверху - семь язычков паутины; b - сколько в нём пламени
  const YAZ = [[PI, 78, 17], [PI - .62, 60, 14], [PI + .55, 64, 14], [PI - 1.25, 43, 12], [PI + 1.20, 45, 12], [.55, 30, 11], [-.70, 29, 11]];
  function ogonek(x, y, m, hod, beg, yar) {
    oreol(x, y, 118 * m, [.36, .14, .36], yar); svet(x, y, 150 * m, .6 * yar);
    const pl = (s, dob, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, (21 * s + dob) * m, 0, 7); c.fill(); YAZ.forEach(([q0, dl, sh], j) => { const q = mix(j / 7 * 6.283 + .4, q0, beg) + hod, l = (mix(40, dl, beg) * s * (.78 + .44 * h1(j * 5.1 + floor(t0 * 13 + j * .37))) + dob) * m, w = (sh * s + dob) * m, e = [cos(q), sin(q)], z = .22 * l * sin(t0 * 13 + j * 2.3);
      c.beginPath(); [[0, w], [l * .55, w * .62 + z * .4], [l, z], [l * .55, -w * .62 + z * .4], [0, -w]].forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](x + u * e[0] - v * e[1], y + u * e[1] + v * e[0])); c.closePath(); c.fill(); }); };
    pl(1, 5, cv(0)); pl(1, 0, cv(.78 * yar, 1, .60)); pl(.7, 0, cv(.95 * yar, .9, .92)); krug(x, y, 15 * m, cv(yar, 0, .45)); krug(x, y, 9 * m, cv(yar, 0, 0));
  }
  const tochki = (sp) => poTochkam(() => { for (const p of sp) { const q = 1 - p.t / p.T, X = floor((p.x - X0) * kx), Y = floor((p.y - Y0) * ky); c.fillStyle = cv(p.ya * min(1, .35 + 1.1 * q), p.te, p.he * q); c.fillRect(X, Y, q > .75 ? 2 : 1, q > .75 ? 2 : 1); if (q > .5) { g.fillStyle = 'rgba(255,0,0,.3)'; g.fillRect(X / SG - .5, Y / SG - .5, 1, 1); } } });
  const spr = (q, x, y, al, dolyaH = 1) => poTochkam(() => { const X = round((x - X0) * kx), Y = round((y - Y0) * ky), h = max(1, round(q.h * dolyaH)); for (const [z, i, m] of [[c, q.a, 1], [g, q.b, SG]]) { z.globalAlpha = al; if (z === g) z.globalCompositeOperation = 'lighter'; z.drawImage(i, 0, 0, q.w / m, h / m, X / m, Y / m, q.w / m, h / m); } });
  // столб огня от yn вверх до yv, pol - видимая полуширина
  const stolbOgnya = (x, yn, yv, pol) => poTochkam(() => { const q = L.ogon, X = round((x - X0) * kx - q.w / 2), A = round((yv - Y0) * ky), B = round((yn - Y0) * ky), pp = min(q.w / 2, pol * kx), sd = floor(t0 * 1500 * ky) % q.h; if (B <= A) return;
    for (const [z, i, m] of [[c, q.a, 1], [g, q.b, SG]]) { z.save(); z.beginPath(); { const L_ = X + q.w / 2 - pp, n = 14; z.moveTo(L_ / m, A / m); for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, d = (1 - u * u) * .34 * q.w + (j % 2 ? .10 : 0) * q.w * h1(j + floor(t0 * 14)); z.lineTo((L_ + 2 * pp * j / n) / m, (B - .30 * q.w + d) / m); } z.lineTo((L_ + 2 * pp) / m, A / m); z.closePath(); z.clip(); } if (z === g) z.globalCompositeOperation = 'lighter'; for (let y = A - sd; y < B; y += q.h) z.drawImage(i, X / m, y / m); z.restore(); } });
  const punktir = (p, q, w = 3, sh = [15, 9]) => { c.save(); c.setLineDash(sh); c.lineDashOffset = -t0 * 46; kont(p, cv(.55 + .4 * q + (q > .75 ? .1 * sin(t0 * 40) : 0), .85, .6), w); c.restore(); };

  const RIS = {
    klav(u, x0, y0, w, h, t) {
      const W = w / D.g.klav;
      for (const i of u.k) { const X = x0 + i * W;
        if (t < u.h) { const q = (t - u.t0) / PRED; spr(L.nakal, X, y0, .35 + .65 * q); punktir(P([[X + 9, y0 + 8], [X + W - 9, y0 + 8], [X + W - 9, y0 + h - 8], [X + 9, y0 + h - 8]]), q); if (q > .7) svet(X + W / 2, y0, W, .5 * (q - .7) / .3); }
        else { const v = t - u.h, a = 1 - ss(GOR - .1, GOR + .13, v); if (a > 0) spr(L.stolb[(floor(t * 15) + i) % 3], X, y0, a, ss(0, .07, v)); } }
    },
    volna(u, x0, y0, w, h, t) {
      const ex = x0 + w / 2 + u.x0, ey = y0 + h / 2 - D.g.glaz, A = 1.45, kr = [...u.a].sort((a, b) => a - b), chastiD = []; let a0 = -A; for (const a of kr) { chastiD.push([a0, a - u.pol]); a0 = a + u.pol; } chastiD.push([a0, A]);
      const duga = (R) => { const p = new Path2D(); for (const [a, b] of chastiD) { p.moveTo(ex + R * sin(b), ey + R * cos(b)); p.arc(ex, ey, R, PI / 2 - b, PI / 2 - a); } return p; };
      if (t < u.h) { const q = (t - u.t0) / PRED; for (let j = 0; j < 5; j++) punktir(duga(u.r0 + 26 + (j + .5 * ((t * 1.2) % 1)) * h / 4.6), q * (1 - .06 * j), 2.8, [13, 13]); return; }
      const R = u.r0 + D.g.volna * (t - u.h), p = duga(R);
      zarevo(p, 74, .34); kont(p, cv(1, .02, .2), 7); kont(duga(R - 9), cv(.95, .3, .6), 4); for (const [d, y] of [[20, .8], [33, .6], [50, .42], [70, .28]]) { c.save(); c.setLineDash([9 + d * .2, 6 + d * .3]); c.lineDashOffset = d * 3; kont(duga(max(2, R - d)), cv(y, .8, .8), 2.6); c.restore(); }
      for (const a of kr) for (const zn of [-1, 1]) { const q = a + zn * u.pol, e = [sin(q), cos(q)]; lin([[ex + e[0] * (R - 26), ey + e[1] * (R - 26)], [ex + e[0] * (R + 8), ey + e[1] * (R + 8)]], cv(1, 0, .1), 5); svet(ex + e[0] * R, ey + e[1] * R, 46, .6); }
    },
    cep(u, x0, y0, w, h, t) {
      const [a, b, d, e] = u.l.map((q, i) => q + (i % 2 ? y0 + h / 2 : x0 + w / 2)), let_ = u.h - .11;
      if (t < let_) { punktir(P([[a, b], [d, e]], false), (t - u.t0) / PRED); svet(a, b, 50, .5 * (t - u.t0) / PRED); return; }
      const u1 = cl((t - let_) / .11), dl = hypot(d - a, e - b), Lz = D.tel ? 26 : 22, n = max(2, round(dl / Lz)), ug = atan2(e - b, d - a), pad = cl((t - u.kon) / .45), p = new Path2D(), ost = u.kon - t, dr = t - u.h < .3 ? 5 * sin(t * 70) * exp(-(t - u.h) * 12) : 0;
      if (pad >= 1) return;
      for (let i = 0; i < n; i++) { const q = (i + .5) / n; if (q > u1 || h1(i * 7.1 + a) < pad) continue; const s = dr * sin(q * PI) + pad * 26 * (h1(i + 3) - .5), x = mix(a, d, q) - s * sin(ug), y = mix(b, e, q) + s * cos(ug) + pad * pad * 30, r = Lz * .62; if (i % 2) { p.moveTo(x - r * cos(ug), y - r * sin(ug)); p.lineTo(x + r * cos(ug), y + r * sin(ug)); } else { p.moveTo(x + r * cos(ug), y + r * sin(ug)); p.ellipse(x, y, r, Lz * .36, ug, 0, 6.3); } }
      kont(p, cv(.95 - .4 * pad, .15 + (ost < .5 ? .5 : 0), .25), 3.6); zarevo(P([[a, b], [mix(a, d, u1), mix(b, e, u1)]], false), 46, (.22 + .4 * exp(-max(0, t - u.h) * 6)) * (1 - pad)); if (u1 < 1) svet(mix(a, d, u1), mix(b, e, u1), 70, .9);
    },
    kamen(u, x0, y0, w, h, t) {
      const x = x0 + w / 2 + u.x, y = y0 + h / 2 + u.y, R = D.g.kamen, okr = (r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
      if (t < u.h) {
        const q = (t - u.t0) / PRED; for (let i = 0; i < 46 * q; i++) { const a = 6.283 * h1(i * 2.3 + u.x), r = R * .92 * Math.sqrt(h1(i * 5.9 + u.y)) * (.35 + .65 * q); c.fillStyle = cv(.86, 1, .25 + .5 * q); c.fillRect(x + r * cos(a), y + r * sin(a), 1.1 / kx, 1.1 / ky); }
        punktir(okr(R - 3), q, 3, [12, 8]);
        if (q > .66) { const v = (q - .66) / .34, m = mix(1.5, .72, v), Y = y - 230 * (1 - v) ** 1.5 * (D.tel ? 1.3 : 1); glyba(x, Y, R * m, u.x, .5 + .5 * v); }
      } else { const v = (t - u.h) / .5; if (v < 1) { kont(okr(R * (.55 + .7 * Math.sqrt(v))), cv(1 - .6 * v, .3 + .6 * v, .8), 5 * (1 - v) + 2); svet(x, y, R * 2, .8 * (1 - v)); if (v < .35) glyba(x, y, R * .72 * (1 - v), u.x, 1); } }
    },
  };
  function oblomok(x, y, r, z, ug) {
    const n = 5, kr = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + ug, q = r * (.62 + .62 * h1(i * 4.7 + z)); return [x + q * cos(a), y + .8 * q * sin(a)]; }), p = P(kr);
    zal(p, cv(0)); c.save(); c.clip(p); for (let i = -2; i < 3; i++) { const d = i * r * .36, e = [cos(ug + .5), sin(ug + .5)]; lin([[x - r * e[0] - d * e[1], y - r * e[1] + d * e[0]], [x + r * e[0] - d * e[1], y + r * e[1] + d * e[0]]], cv(.34 + .12 * h1(i + z), .95, .1), 2.2); } c.restore(); kont(p, cv(.9, .55, .3), 3.2);
  }
  function glyba(x, y, r, z, zhar) {
    const n = 9, kr = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + z, q = r * (.78 + .34 * h1(i * 3.1 + z)); return [x + q * cos(a), y + q * sin(a)]; }), p = P(kr); zal(p, cv(.0)); svet(x, y, r * 2.1, .55 * zhar);
    for (let i = 0; i < n; i += 2) lin([[x + r * .1 * cos(i), y + r * .1 * sin(i)], [mix(x, kr[i][0], .5) + r * .12 * h1(i + z), mix(y, kr[i][1], .5)], kr[i]], cv(.95, .55, .95), 3); kont(p, cv(.95, .35, .8), 3.6); krug(x, y, r * .2, cv(1, .2, .7));
  }
  // кольцо с рунами: sq - насколько лежит (1 - видно сверху), pol - половина прохода
  const RUNY = Array.from({ length: 2048 }, (_, j) => h1(j * 1.37 + 2)), runa = (i, j, m) => RUNY[(i * 311 + j * 4 + m) & 2047];
  // pw, ph - полуразмеры площадки: чего за ней не видно, то не рисуем
  function kolco(x, y, R, sq, a, pol, i, tl, yar = 1, pw = 1e9, ph = 1e9) {
    const a0 = a + pol, a1 = a - pol + 2 * PI, el = (r) => { const p = new Path2D(); p.ellipse(x, y, max(1, r), max(1, r * sq), 0, a0, a1); return p; }, r = R - tl;
    if (R < 14) return; if (r > 4) kont(el(r), cv(.9 * yar, .1, .4), 2.8); kont(el(R), cv(yar, .04, .25), 4); zarevo(el(R - tl / 2), 62, .2 * yar);
    const n = floor(R * 2 * PI / 19), p = new Path2D(), T = (e, f, u, v) => [x + e[0] * (r + tl * u) + f[0] * v, y + (e[1] * (r + tl * u) + f[1] * v) * sq], kr = i * 1.7 + t0 * (i % 2 ? .10 : -.10);
    for (let j = 0; j < n; j++) { const q = ((j / n * 2 * PI + kr - a0) % (2 * PI) + 2 * PI) % (2 * PI) + a0; if (q > a1) continue; const e = [cos(q), sin(q)]; if (abs(e[0]) * r > pw || abs(e[1]) * r > ph) continue; const f = [-e[1], e[0]]; p.moveTo(...T(e, f, .2, 0)); p.lineTo(...T(e, f, .82, 0)); if (runa(i, j, 1) < .75) { p.moveTo(...T(e, f, .4 + .4 * runa(i, j, 2), 0)); p.lineTo(...T(e, f, .2 + .6 * runa(i, j, 3), 6)); } }
    kont(p, cv(.85 * yar, .7, .75), 2, true);
    if (pol > .01) for (const q of [a0, a1]) { const e = [cos(q), sin(q)]; lin([[x + e[0] * (r - 5), y + e[1] * (r - 5) * sq], [x + e[0] * (R + 6), y + e[1] * (R + 6) * sq]], cv(yar, 0, .1), 5); svet(x + e[0] * (R - tl / 2), y + e[1] * (R - tl / 2) * sq, 46, .6 * yar); }
    if (i % 2 && r > 60) { const m = i % 4 === 1 ? 12 : 8, sh = m === 12 ? 5 : 3, z = new Path2D(); for (let j = 0; j < m; j++) { const A = 2 * PI * j / m - kr, B = 2 * PI * (j + sh) / m - kr; z.moveTo(x + (r - 3) * cos(A), y + (r - 3) * sin(A) * sq); z.lineTo(x + (r - 3) * cos(B), y + (r - 3) * sin(B) * sq); } kont(z, cv(.36 * yar, 1, .35), 2.2, true); }
  }
  function ploshchadka(cx, cy, yar = 1) {
    const [w, h] = D.P, x0 = cx - w / 2, y0 = cy - h / 2, t = D.t, pl = P([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]);
    const zakr = (q) => { q.fillStyle = '#000'; q.globalAlpha = yar; q.fillRect(x0 - 16, y0 - 16, w + 32, h + 32); q.globalAlpha = 1; }; zakr(c); zakr(g); metka([x0, y0, w, h, yar], () => { f.setTransform(kx, 0, 0, ky, -X0 * kx, -Y0 * ky); zakr(f); });
    if (D.faza === 'boj' || D.faza === 'gibel') {
      const gas = D.faza === 'gibel' ? 1 - ss(.1, 1, D.T) : 1; c.save(); g.save(); c.clip(pl); g.clip(pl);
      if (D.n === 0) { const a = ss(-VSTUP + .3, -.6, t) * (1 - ss(DLIT - .5, DLIT, t)) * gas; for (let i = 1; i < D.g.klav; i++) lin([[x0 + i * w / D.g.klav, y0], [x0 + i * w / D.g.klav, y0 + h * a]], cv(.42, .9, .1), 2.2); }
      if (D.n === 3) poTochkam(() => { for (const p of peplo) { const q = min(1, 5 * p.t, 4 * (p.T - p.t)), X = floor((cx + p.x - X0) * kx), Y = floor((cy + p.y - Y0) * ky), n = 1 + round(abs(D.veter) * .022 * p.v); c.fillStyle = cv((.35 + .4 * p.z) * q, 1, p.z > .6 ? .8 : .15); c.fillRect(X - (D.veter > 0 ? n : 0), Y, n, 1); } });
      if (gas > .02) { if (gas < 1) c.globalAlpha = g.globalAlpha = gas; for (const u of D.ud) RIS[u.vid](u, x0, y0, w, h, t); }
      if (D.n === 4) {
        const vh = ss(-PRED, -.05, t); if (vh > 0 && gas > .02) { for (const q of D.kol) { const R = radius(D, q); if (R < 14 || R - D.g.tl > hypot(w, h) / 2) continue; if (t < 0) { const p = new Path2D(), po = polshcheli(R, legche(D)), a = ugolKolca(q, 0); for (const r of [R, R - D.g.tl]) if (r > 0) { p.moveTo(cx + r * cos(a + po), cy + r * sin(a + po)); p.arc(cx, cy, r, a + po, a - po + 2 * PI); } punktir(p, vh); } else kolco(cx, cy, R, 1, ugolKolca(q, t), R < 46 ? 0 : polshcheli(R, legche(D)), q.i, min(D.g.tl, R * .5), min(1, .55 + 3 * t) * (R < 46 ? R / 46 : 1) * gas, w / 2, h / 2); }
          krug(cx, cy, 12 + 5 * vsp, cv(1, 0, .2)); svet(cx, cy, 120, .5 + .4 * vsp); }
      }
      c.restore(); g.restore();
    }
    // рамка: прочерчивается от середины верха в обе стороны
    const z = D.faza === 'boj' && !D.n ? ss(-VSTUP, -VSTUP + .9, t) : 1, ob = (p, col, sh, dl) => { c.save(); if (z < 1) { c.setLineDash([dl * z, dl * 2]); } kont(p, col, sh); c.restore(); }, o = popalo();
    for (const zn of z < 1 ? [-1, 1] : [1]) { const r = (d) => P([[cx, y0 - d], [cx + zn * (w / 2 + d), y0 - d], [cx + zn * (w / 2 + d), y0 + h + d], [cx - (z < 1 ? 0 : zn * (w / 2 + d)), y0 + h + d], ...(z < 1 ? [] : [[cx - zn * (w / 2 + d), y0 - d], [cx, y0 - d]])], false); ob(r(0), cv(.95 * yar, .15 + .6 * o, .2 + .5 * o), 5, w + h + 20); ob(r(11), cv(.6 * yar, .8, .2), 2.4, w + h + 50); }
  }
  const tryaska = () => [round(tryas * sin(t0 * 61) * .7 * kx) / kx, round(tryas * cos(t0 * 73) * .7 * ky) / ky];      // целыми точками
  const popalo = () => (D.faza === 'boj' ? cl(1 - D.celT / .35) : 0);

  const KADR = {
    zal() {
      const T = D.T, v = D.T >= ZAL.glaza ? 1 : 0;
      if (!v) {
        const igr = T < ZAL.obryv ? 1 : max(0, 1 - (T - ZAL.obryv) / .5), up = ss(ZAL.vstal, ZAL.ischez + .4, T), [x, y, s] = [M.zal[0] + 800 * M.zal[2], M.zal[1] + 392 * M.zal[2], .39 * M.zal[2]];
        o_tma = 1 - .35 * (1 - igr) - .65 * ss(ZAL.vstal + .2, ZAL.glaza - .25, T); fon(L.zal); poyut(L.zal.r, igr, T / DOL, .22); zlodej(rastr('spina', s, 7), x, y - 74 * up * M.zal[2], 1 - ss(ZAL.ischez - .3, ZAL.glaza - .2, T), { gor: 7, stoit: T < ZAL.vstal });
        s_(...M.zal, () => { const lav = P([[620, 742], [980, 742], [980, 758], [620, 758]]); zal(lav, cv(.03)); kont(lav, cv(.6, .8, .4), 2.6); });
        const X = mix(M.og[0], M.og[1], 1 - (1 - cl(T / ZAL.voshel)) ** 2), Z = M.zal[0] + X * M.zal[2], pol = M.zal[1] + 768 * M.zal[2], sc = 900 * (D.tel ? .95 : .92); oreol(Z, pol + 8, 120, [.30, .30, .34]); svet(Z, pol - 20, 110, .4); return { iskra: [Z, pol - .026 * sc, sc, -.05 * (1 - ss(ZAL.voshel - .7, ZAL.voshel, T))] };
      }
      const [x, y, s] = mestoZl('svet'), uh = ss(ZAL.boj - .8, ZAL.boj - .05, T), vid = ss(ZAL.svet, ZAL.svet + 1.5, T) * (1 - uh); o_tma = .22 + .78 * ss(ZAL.svet - .5, ZAL.svet + .5, T);
      fon(L.svet); fon(L.boj, uh); poyut(L.svet.r, ss(ZAL.glaza, ZAL.svet, T) * (1 - uh) * (.6 + .6 * vsp), T / DOL / 2, .25); zlodej(RAS('svet'), x, y, vid, { gor: 7, ten: 1 - uh }); const [x2, y2, s2] = mestoZl('boj'); glaza(mix(zl.x, x2, uh), mix(zl.y, y2, uh), mix(s, s2, uh), ss(ZAL.glaza, ZAL.glaza + .35, T), vsp * .6); return {};
    },
    boj() {
      const t = D.t, kol = D.n === 4, u = kol ? ss(-2, -1.2, t) : 1, im = kol && t > -1.6 ? 'kol' : 'boj', A = mestoZl('boj'), B = mestoZl('kol'), q = kol ? u : 0, vid = kol ? (im === 'kol' ? ss(-1.6, -.8, t) : 1 - ss(-2.35, -1.7, t)) : D.n === 0 ? ss(-VSTUP, -VSTUP + 1.1, t) : 1;
      o_tma = 1; fon(kol ? L.kol : L.boj); if (kol && u < 1) fon(L.boj, 1 - u); poyut((kol ? L.kol : L.boj).r, (.55 + .5 * vsp) * (D.faza === 'gibel' ? .35 : 1), t / DOL + 40, .2);
      const [x, y] = im === 'kol' ? B : A; zlodej(RAS(im), x + vz.kren, y, vid, { gor: gorit });
      const bl = D.ud.reduce((m, z) => (z.vid === 'volna' && t < z.h + .15 ? max(m, (t - z.t0) / PRED) : m), 0); glaza(mix(A[0], B[0], q) + zl.x - x, mix(A[1], B[1], q) + zl.y - y, mix(A[2], B[2], q), 1, max(vsp * .5, bl));
      const [cx, cy] = centr(), [sx, sy] = tryaska(); ploshchadka(cx + sx, cy + sy);
      const b = D.zh / ZHIZN, mig = D.neuyaz > 0 && floor(t0 * 16) % 2 ? .55 : 1; if (D.faza === 'boj') ogonek(cx + D.o.x + sx, cy + D.o.y + sy, M.m * (.42 + .58 * b) * (D.n === 0 ? ss(-VSTUP + .2, -VSTUP + 1, t) : 1), D.o.hod, D.o.beg, (.5 + .5 * b) * mig);
      else { const z = D.T; if (z < .7) ogonek(cx + D.o.x, cy + D.o.y, M.m * .56 * (1 - z / .7), D.o.hod, 0, .8 - z); else if (z > 1.35) ogonek(cx + D.o.x, cy + D.o.y, M.m * ss(1.35, 1.9, z), D.o.hod, 0, 1); }
      return {};
    },
    konec() {
      const T = D.T, K = KON, [cx, cy] = M.ak, [sx, sy] = tryaska(), [x, y, s] = mestoZl('kol'), yp = yPot(), sc = 900 * (D.tel ? 1.15 : 1), og = (X, Y, m, nk = 0) => ({ iskra: [X, Y - .026 * sc * m, sc * m, nk] });
      if (T < K.shlop + .12) {      // кольца дрожат и схлопываются, огонька стягивает к середине
        const u = ss(.1, K.shlop, T), dr = 5 * ss(0, .5, T); o_tma = 1 - ss(K.shlop - .03, K.shlop + .1, T); fon(L.kol); poyut(L.kol.r, .5, T / DOL + 40, .2);
        zlodej(RAS('kol'), x, y, 1); glaza(zl.x, zl.y, s, 1, .4 + .6 * u); ploshchadka(cx + sx, cy + sy);
        const [w, h] = D.P; c.save(); g.save(); const p = P([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]); c.clip(p); g.clip(p);
        D.zamerli.forEach((q, j) => { const v = ss(.28 + .05 * j, K.shlop - .04 * (D.zamerli.length - 1 - j), T) ** 2, R = mix(q.R, 12, v); if (R < 15) return; kolco(cx + dr * sin(t0 * 71 + j * 2), cy + dr * cos(t0 * 83 + j), R, 1, q.a + 2.6 * v * (j % 2 ? 1 : -1), polshcheli(q.R, legche(D)) * (1 - ss(.1, .6, v)), q.i, min(D.g.tl, R * .5), .85 + .15 * v, w / 2, h / 2); });
        c.restore(); g.restore(); svet(cx, cy, 90 + 260 * u, .9 * u * u);
        const e = 1 - ss(.25, .95, T); ogonek(cx + D.o.x * e + sx, cy + D.o.y * e + sy, M.m * (.42 + .58 * D.zh / ZHIZN) * (1 - .8 * ss(.8, K.shlop, T)), D.o.hod, 0, 1); return {};
      }
      if (T < K.vspyh) {            // темно: искра внизу и его глаза над ней
        const u = T - K.shlop; o_tma = 0; zl.vid = 0; glaza(x, y, s, ss(.2, .5, u), .3 * ss(.7, 1.15, u)); return u > .3 ? og(cx, cy, (.26 + .03 * sin(t0 * 17)) * ss(.3, .55, u) * (1 - .45 * ss(.95, 1.18, u))) : {};
      }
      const v = T - K.vspyh, vz_ = cl((T - K.vverh) / 1.25), e = vz_ * vz_ * (3 - 2 * vz_), Y = mix(cy, yp - 30, e), pr = T >= K.prolom;
      o_tma = 1 - ss(K.vverh + 1.2, K.vse - .15, T); fon(pr ? L.prolom : L.kol); ploshchadka(cx + sx, cy + sy, .6 * (1 - ss(K.vverh, K.vverh + .9, T)));
      if (v < .7) { const up = cl(v / .5); zlodej(RAS('kol'), x, y - 640 * up * up, 1 - ss(.38, .6, v), { ten: 1 - ss(.45, .62, v) }); glaza(zl.x, zl.y, s, 1 - ss(.4, .6, v), 1); } else zl.vid = 0;
      const niz = cy + 14, pol = 150 * ss(0, .09, v) * (1 - ss(.02, .42, vz_)); if (pol > 3) stolbOgnya(cx + sx, niz, mix(cy, yp, ss(0, .16, v)), pol);
      svet(cx, cy, 460, (.5 + .5 * exp(-v * 3)) * (1 - e), 1.3); svet(cx, yp, 420, .7 * ss(.1, .3, v)); if (v < .6) { const R = 60 + 900 * v, a = 1 - v / .6, el = new Path2D(); el.ellipse(cx, cy, R, R * .5, 0, 0, 7); kont(el, cv(a, .1, .4), 5); zarevo(el, 70, .5 * a); }
      if (pr) for (let i = 0; i < 11; i++) { const t = T - K.prolom - .07 * i; if (t < 0 || t > 1.7) continue; const zn = i % 2 ? 1 : -1; oblomok(cx + zn * (130 + 90 * h1(i + 1)) + zn * 150 * h1(i + 5) * t, yp + 26 + 40 * t + (D.tel ? 900 : 640) * t * t, 15 + 26 * h1(i * 3 + 2), i * 3.1, i * 1.3 + zn * 2.4 * t); }
      for (let j = 1; j < 7; j++) if (vz_ > .04 && vz_ < 1) svet(cx, Y + 34 * j, 74 - 8 * j, .42 * (1 - j / 7));
      return vz_ < 1 ? og(cx + 9 * sin(t0 * 5) * e, Y, mix(mix(.2, 2, ss(0, .28, v)), 1.35, ss(1.1, 1.9, v)) * (1 - .55 * ss(.72, 1, vz_)), 0) : {};
    },
  };
  const draw = (gl, I) => {
    const S = progret(gl); if (!S.proveren()) { if (S.oshibka && !st.oshibka) { st.oshibka = S.oshibka; console.warn('бой:', S.oshibka); } return; }
    const n0 = performance.now(); mera(); if (!D.P[0]) return; zagotovit(I); dodelat();
    c = osnA; f = osnB; g = osnG; KX = 1; TON = 1.15 / kx; mSp = []; mKl = L.kl + ';'; for (const q of [c, g]) { const m = q === g ? SG : 1; q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, nx, ny); q.setTransform(kx / m, 0, 0, ky / m, -X0 * kx / m, -Y0 * ky / m); }
    const im = D.faza === 'zal' ? 'zal' : D.n > 4 ? 'konec' : 'boj', r = KADR[im]() || {}; if (chast.length) tochki(chast);
    const novM = mKl !== mByl || S.metki !== osnB; if (novM) { f.setTransform(1, 0, 0, 1, 0, 0); f.fillStyle = '#000'; f.fillRect(0, 0, nx, ny); for (const ris of mSp) ris(); mByl = mKl; S.metki = osnB; }
    const cel = gl.getParameter(gl.FRAMEBUFFER_BINDING), u = S.u; S.razmer(I.cols, I.rows); gl.useProgram(S.p);
    if (!S.tC) { S.tC = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, S.tC); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); }
    for (const [e, tx, h, un] of [[8, S.tA, osnA, 'uA'], [9, S.tB, osnB, 'uB'], [10, S.tC, osnG, 'uC']]) { gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (e !== 9 || novM) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, h.canvas); gl.uniform1i(u[un], e); }
    gl.uniform2f(u.uGrid, nx, ny); gl.uniform2f(u.uGs, 1 / SG / osnG.canvas.width, 1 / SG / osnG.canvas.height); gl.uniform4f(u.uCam, X0, Y0, 1 / kx, 1 / ky); gl.uniform4f(u.uZl, (zl.x - X0) * kx, (zl.y - Y0) * ky, 1250 * zl.s * kx, zl.vid); gl.uniform1f(u.uTma, o_tma);
    gl.uniform4f(u.uIskra, ...(r.iskra || [0, 0, 0, 0])); gl.uniform2f(u.uSvetIskry, I.t, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.clearBufferuiv(gl.COLOR, 0, new Uint32Array(4)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel); gl.useProgram(S.raz); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const ms = performance.now() - n0; st.ms = st.ms ? st.ms * .95 + ms * .05 : min(ms, 3); st.pik = max(st.pik || 0, D.T > .5 ? ms : 0);
  };
  naUroven(iz.uroven ?? 0);
  return { st, kl, shag, draw, naUroven, kamen: () => null, stop() { akt = false; blur(); for (const [n, f] of SL) removeEventListener(n, f, true); }, get D() { return D; }, naEkran: (x, y) => { const [cx, cy] = centr(); return [(cx + x - X0) * k, (cy + y - Y0) * k]; },
    // для кадров и проверок: прожить столько секунд сразу, без попаданий
    vpered(sek, upr = null) { for (let t = 0; t < sek; t += 1 / 60) { shagBoj(D, 1 / 60, typeof upr === 'function' ? upr(D) : upr, true); t0 += 1 / 60; if (D.sob.includes('vystoyal')) gorit = KORONA[min(5, D.n)]; } st.faza = D.faza; } };
}
