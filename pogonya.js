// Этап 2, вторая половина - «побег»: паук прыгает с горящей паутины и гонится за огоньком по туннелю. Вид сверху.
// Здесь только правила и трасса (чистый расчёт - его проверяет _igra/proverka/pobeg_raschet.mjs) и шейдер туннеля;
// рисует и ведёт этап pautina.js. s - путь по туннелю от края провала, c - поперёк. От экрана правила не зависят.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

// Трасса. os - ось и полуширина [s, c, w]; камни, сухая паутина, коконы - [s, доля полуширины -1..1, радиус];
// pryzh - где паук готовит прыжок; chek - откуда начинать заново; fin - дальше всё само; shchel - щель в конце.
// До s = 2.2 туннель прямой и узкий: там картинка паутины незаметно сменяется картинкой туннеля.
export const PUT = {
  os: [[0, 0, .085], [2.2, 0, .085], [2.8, .02, .15], [3.7, .08, .19], [4.7, -.06, .19], [5.7, .10, .20], [6.7, .16, .17], [7.7, 0, .21], [8.7, -.14, .18], [9.5, -.10, .16],
    [10.5, .08, .20], [11.5, .18, .17], [12.5, .02, .20], [13.5, -.16, .19], [14.5, -.04, .22], [15.5, .14, .20], [16.5, .10, .17], [17.5, -.10, .20], [18.5, -.18, .17], [19.5, 0, .21],
    [20.5, .16, .19], [21.5, .04, .22], [22.5, -.08, .20], [23.3, 0, .17], [23.9, 0, .115], [24.24, 0, .022], [24.42, 0, .022], [24.80, 0, .20], [26.5, 0, .32], [30, 0, .32]],
  kam: [[4.1, .55, .050], [4.8, -.50, .055], [5.4, 0, .050], [6.5, -.60, .060], [7.2, .60, .050], [8.5, 0, .045],
    [9.8, -.60, .050], [9.8, .78, .040], [10.4, .30, .055], [10.9, -.50, .055], [11.45, -.78, .045], [12.5, .50, .050], [12.9, -.40, .060], [13.4, .45, .050], [14.2, 0, .065], [15.2, -.55, .050], [15.6, .40, .055],
    [17.3, 0, .055], [17.8, .60, .050], [18.1, -.55, .050], [18.5, .35, .055], [19.8, -.50, .060], [20.2, .50, .060], [20.6, -.10, .050], [21.7, 0, .060], [22.1, -.60, .055], [22.1, .65, .050]],
  suh: [[6.1, .50], [11.3, -.20], [13.9, .70], [18.9, -.60], [21.5, .62]],
  kok: [[7.2, -.72], [12.9, .74], [20.2, -.74]],
  pryzh: [7.4, 11.6, 14.4, 15.75, 19.1, 20.65, 22.2],
  chek: [2.0, 8.9, 16.3],
  fin: 23.4, shchel: 24.32, stena: 24.08, prival: 24.95,   // stena - где застревает паук, prival - где останавливается огонёк
};
export const R_OG = .018, R_SUH = .065, R_PAUK = .082;   // R_PAUK - полутуловище паука с запасом на неровность стены

// ось и полуширина в точке s
export function os(s) {
  const O = PUT.os; let i = 0; while (i < O.length - 2 && s > O[i + 1][0]) i++;
  const p = O[i], q = O[i + 1], t = clamp((s - p[0]) / (q[0] - p[0]), 0, 1), e = t * t * (3 - 2 * t);
  const n = (j) => { const a = O[Math.max(0, j - 1)], b = O[Math.min(O.length - 1, j + 1)]; return (b[1] - a[1]) / Math.max(1e-6, b[0] - a[0]); };
  const d = q[0] - p[0], t2 = t * t, t3 = t2 * t;
  const c = (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * d * n(i) + (-2 * t3 + 3 * t2) * q[1] + (t3 - t2) * d * n(i + 1);
  return [c, lerp(p[2], q[2], e)];
}
// где может быть середина паука: тело длинное (брюхо сзади), поэтому стены смотрим по всей его длине и с поправкой на
// наклон хода. Огонёк протискивается у самой стены, паук туда не лезет
export function vmestit(s, c, r = R_PAUK) {
  if (s < .1) return c;
  const n = (os(s + .05)[0] - os(Math.max(0, s - .13))[0]) / .18;
  let lo = -1e9, hi = 1e9;
  for (const d of [-.14, -.09, -.04, .03]) { const [c0, w] = os(Math.max(0, s + d)), l = Math.max(0, w - r); lo = Math.max(lo, c0 - d * n - l); hi = Math.min(hi, c0 - d * n + l); }
  return lo < hi ? clamp(c, lo, hi) : (lo + hi) / 2;
}
const mest = ([s, f, r = 0]) => { const [c, w] = os(s); return { s, c: c + f * w, r }; };
export const KAM = PUT.kam.map(mest), SUH = PUT.suh.map(mest), KOK = PUT.kok.map(mest);

// Состояние. s, ps - где огонёк и паук; chek - с какой отметки
export function nachaloP(s, ps, chek = 0) {
  return { T: 0, s, c: os(s)[0], v: .62, vc: 0, spot: 0, chek, faza: 'bezhit', zad: {}, zhdal: {}, gor: SUH.map(() => -1), svob: KOK.map(() => -1), sled: [], sob: [],
    pr: PUT.pryzh.findIndex((x) => x > s + .4),
    p: { s: ps, c: os(Math.max(0, ps))[0], rez: 'bezhit', t: 0, iz: [0, 0], cel: [0, 0] } };
}
const sledC = (D, s) => { const S = D.sled; for (let i = S.length - 1; i >= 0; i--) if (S[i][0] <= s) return S[i][1]; return S.length ? S[0][1] : D.c; };

// Шаг. upr: { v: -1..1 } - клавиши, { cel: c } - палец. События - в D.sob
export function shagP(D, dt, upr, N, bess) {
  if (D.faza !== 'bezhit') return;
  D.T += dt;
  const p = D.p, pred = D.s;
  // --- огонёк: вперёд бежит сам, игрок уводит вбок
  D.spot = Math.max(0, D.spot - dt);
  D.v += ((D.spot > 0 ? .35 : 1) * N.pgBeg - D.v) * (1 - Math.exp(-dt * (D.spot > 0 ? 16 : 5)));
  const vc = upr.cel != null ? clamp((upr.cel - D.c) * 10, -1.25 * N.pgBok, 1.25 * N.pgBok) : (upr.v || 0) * N.pgBok;
  D.vc += (vc - D.vc) * (1 - Math.exp(-dt * 18));
  D.c += D.vc * dt; D.s += D.v * dt;
  const stenka = () => { const [c0, w] = os(D.s), l = Math.max(.004, w - R_OG - .006); if (Math.abs(D.c - c0) > l) D.c = c0 + Math.sign(D.c - c0) * l; };
  stenka();
  KAM.forEach((k, i) => {
    const R = k.r + R_OG, dx = D.s - k.s, dy = D.c - k.c;
    if (Math.abs(dx) >= R || dx * dx + dy * dy >= R * R) return;
    // споткнулся: теряет ход и соскальзывает в ту сторону, где есть проход
    const [c0, w] = os(k.s), vverh = c0 + w - (k.c + k.r), vniz = k.c - k.r - (c0 - w);
    const st = (dy >= 0 ? vverh : vniz) > 2 * R_OG + .01 ? (dy >= 0 ? 1 : -1) : vverh > vniz ? 1 : -1;
    if (dx < 0 && !D.zad[i] && Math.abs(dy) < R * .88) { D.zad[i] = 1; D.spot = .28; D.sob.push('udar'); }
    const nado = Math.sqrt(Math.max(0, R * R - dx * dx)) - dy * st;
    D.c += st * Math.min(nado, .55 * dt + Math.abs(D.vc) * dt);
    const dy2 = D.c - k.c;
    if (D.s - k.s < 0 && Math.abs(dy2) < R) D.s = Math.max(pred, Math.min(D.s, k.s - Math.sqrt(R * R - dy2 * dy2)));
  });
  stenka();
  SUH.forEach((k, i) => { if (D.gor[i] < 0 && Math.hypot(D.s - k.s, D.c - k.c) < R_SUH + R_OG) { D.gor[i] = D.T; D.sob.push('suh'); } });
  KOK.forEach((k, i) => { if (D.svob[i] < 0 && Math.hypot(D.s - k.s, D.c - k.c) < .055) { D.svob[i] = D.T; D.posl = i; D.sob.push('kokon'); } });
  while (D.chek < PUT.chek.length - 1 && D.s > PUT.chek[D.chek + 1]) D.chek++;
  if (!D.sled.length || D.s - D.sled[D.sled.length - 1][0] > .015) { D.sled.push([D.s, D.c]); if (D.sled.length > 90) D.sled.shift(); }
  if (D.s >= PUT.fin) { D.faza = 'finish'; D.sob.push('finish'); return; }

  // --- паук: держится за спиной, по меткам трассы прыгает туда, где огонёк окажется
  p.t += dt;
  const gap = D.s - p.s;
  if (D.pr >= 0 && D.pr < PUT.pryzh.length && D.s >= PUT.pryzh[D.pr]) { D.pr++; if (p.rez === 'bezhit') { p.rez = 'prised'; p.t = 0; D.sob.push('prised'); } }
  if (p.rez === 'bezhit') {
    const o = SUH.findIndex((k, i) => !D.zhdal[i] && D.gor[i] >= 0 && D.T - D.gor[i] < 1.6 && k.s > p.s && k.s - p.s < .17);
    if (o >= 0) { D.zhdal[o] = 1; p.rez = 'zhdet'; p.t = 0; D.sob.push('zhdet'); } else {
      p.s += N.pgBeg * (1 + clamp((gap - N.pgGap) * .9, -.06, .55)) * dt;
      p.c += (vmestit(p.s, sledC(D, p.s)) - p.c) * (1 - Math.exp(-dt * 9));
      if (!bess && gap < N.pgHvat) { D.faza = 'pojman'; D.sob.push('pojman'); }
    }
  } else if (p.rez === 'prised') {
    p.s += N.pgBeg * .75 * dt; p.c += (vmestit(p.s, sledC(D, p.s)) - p.c) * (1 - Math.exp(-dt * 9));
    const sU = D.s + D.v * (Math.max(0, N.pgPrised - p.t) + N.pgMetka); p.cel = [sU, vmestit(sU, D.c)];
    if (p.t >= N.pgPrised) { p.rez = 'letit'; p.t = 0; p.iz = [p.s, p.c]; D.sob.push('pryzhok'); }
  } else if (p.rez === 'letit') {
    const k = clamp(p.t / N.pgMetka, 0, 1); p.s = lerp(p.iz[0], p.cel[0], k); p.c = lerp(p.iz[1], p.cel[1], k);
    p.c = vmestit(p.s, p.c);          // ход изгибается - в прыжке тоже не сквозь стену
    if (k >= 1) {
      p.rez = 'oglush'; p.t = 0; D.sob.push('prizeml');
      if (!bess && Math.hypot(D.s - p.s, D.c - p.c) < N.pgUdar + R_OG * .5) { D.faza = 'pojman'; D.sob.push('pojman'); }
    }
  } else if (p.t >= (p.rez === 'zhdet' ? N.pgOgon : .5) && gap > .17) { p.rez = 'bezhit'; p.t = 0; }
  if (p.rez !== 'letit') p.c = vmestit(p.s, p.c);
}

// --- шейдер туннеля: пол и стены - те же формулы, что у хода в pautina.js (иначе будет виден стык); shum - общие функции шума
export const FS_TUNNEL = (shum) => `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uA, uB;
uniform vec2 uCell, uGrid, uSdv, uSdvT, uShag;   // сдвиг камеры: в мире и в точках; стены: где первая проба и шаг
uniform float uK, uTime;
uniform vec4 uW, uOg[12], uIris, uStk[64], uKam[16];
uniform int uNO, uNK;
uniform float uKon;           // где щель
layout(location = 0) out uvec4 oP;
${shum}
vec2 steny(float a){
  float x = clamp((a - uShag.x) / uShag.y, 0.0, 126.9); int i = int(x); vec4 v = uStk[i >> 1], w = uStk[(i + 1) >> 1];
  return mix((i & 1) == 0 ? v.xy : v.zw, ((i + 1) & 1) == 0 ? w.xy : w.zw, fract(x));
}
float kamen(vec2 q, float r, float z){ float an = atan(q.y, q.x); return length(q) - r * (1.0 + 0.13 * sin(an * 3.0 + z * 9.0) + 0.08 * sin(an * 5.0 + z * 23.0)); }
void main(){
  vec2 cell = floor(gl_FragCoord.xy);
  float sT = 0.0, wT = 0.0, sG = 0.0, sH = 0.0, sC = 0.0, nC = 0.0;
  int m = 0;
  float aa = uCell.x / uK * 0.5;
  vec2 pc = (cell + 0.5) * uCell / uK;
  pc = (uW.z > 0.5 ? vec2(pc.y, uW.y * 0.5 - pc.x) : vec2(pc.x, pc.y - uW.y * 0.5)) + uSdv;
  // тени камней от огонька и свет - по одному на знак
  vec2 lo = uOg[0].xy, r0 = pc - lo; float ten = 1.0, l2 = max(dot(r0, r0), 1e-5);
  for (int i = 0; i < 16; i++){ if (i >= uNK) break; vec4 k = uKam[i]; float t = dot(k.xy - lo, r0) / l2; if (t > 0.0 && t < 1.0) ten = min(ten, smoothstep(k.z * 0.70, k.z * 1.05, length(lo + r0 * t - k.xy))); }
  float sv = 0.0;
  for (int i = 0; i < 12; i++){ if (i >= uNO) break; vec4 o = uOg[i]; float d = length(pc - o.xy) / o.w; sv += o.z / (1.0 + 5.0 * d * d) * smoothstep(2.4, 0.6, d) * (i == 0 ? mix(0.15, 1.0, ten) : 1.0); }
  sv = min(sv, 1.1);
  float tenB = mix(1.0, ten, 0.55 * smoothstep(0.75, 0.15, sqrt(l2)));
  float vid = smoothstep(uIris.z, uIris.z - 0.14, length(pc - uIris.xy) + 0.10 * (vn2(pc * 18.0) - 0.5));
  for (int k = 0; k < 8; k++){
    int cx = k & 1, ry = k >> 1;
    vec2 off = vec2(float(cx) * 0.5 - 0.25, 0.5 - (float(ry) + 0.5) / 4.0);
    vec2 ps = (cell + 0.5 + off) * uCell / uK;
    vec2 p = (uW.z > 0.5 ? vec2(ps.y, uW.y * 0.5 - ps.x) : vec2(ps.x, ps.y - uW.y * 0.5)) + uSdv;
    vec2 tk = vec2(cell.x * 2.0 + float(cx), (uGrid.y - 1.0 - cell.y) * 4.0 + float(ry));
    vec2 uv = (tk + 0.5) / (uGrid * vec2(2.0, 4.0));
    vec3 A = texture(uA, uv).rgb, B = texture(uB, uv).rgb;
    float hs = hash12(tk + uSdvT);          // зерно едет вместе с полом, иначе пол рябит
    float lum = 0.0, cv = 0.0, tint = 0.8, heat = 0.0, glow = 0.0;
    bool on;
    if (A.r > 0.02){
      on = A.r > mix(0.42, 0.05 + 0.85 * hash12(tk), B.b); cv = A.g; heat = A.b; tint = B.r; glow = B.g;
    } else {
      vec2 st = steny(p.x); float y = p.y + 0.020 * sin(p.x * 14.0) * smoothstep(0.16, 0.085, 0.5 * (st.y - st.x)) * step(0.06, 0.5 * (st.y - st.x));
      float ds = max(st.x - y, y - st.y) - 0.030 * (vn2(p * 13.0) - 0.5);
      float dk = 9.0; vec4 kk = vec4(0.0);
      for (int i = 0; i < 16; i++){ if (i >= uNK) break; vec4 q = uKam[i]; vec2 e = p - q.xy; if (dot(e, e) > 0.012) continue; float d = kamen(e, q.z, q.w); if (d < dk){ dk = d; kk = q; } }
      if (dk < 0.0 && ds < 0.02){
        // камень: выпуклый, светлее со стороны огонька
        vec2 e = (p - kk.xy) / kk.z; float h = sqrt(max(0.0, 1.0 - min(1.0, dot(e, e)))), v = vys(p * 1.3);
        float lit = max(0.0, dot(normalize(vec3(e, h + 0.15)), normalize(vec3(lo - p, 0.09)))) / (1.0 + 7.0 * dot(lo - p, lo - p));
        lum = 0.10 + 0.14 * v + 0.95 * lit; cv = 0.16 + 0.12 * h + 0.65 * lit; tint = 0.45; heat = 0.5 * smoothstep(0.35, 0.9, lit);
        if (dk > -aa * 2.6){ lum = 0.95; cv = 0.42 + 0.45 * lit; }
      } else if (ds < 0.0){
        float h = vys(p); vec2 pl = plity(p * 17.0);
        lum = (0.26 + 0.24 * h + 0.16 * pl.y) * tenB + 0.55 * sv * (0.5 + 0.5 * h); cv = (0.18 + 0.10 * h + 0.06 * pl.y) * tenB + 0.40 * sv; tint = 0.62; heat = 0.55 * smoothstep(0.15, 0.9, sv);
        if (pl.x < 0.07) lum *= 0.25;
        if (ds > -0.016 || dk < 0.012) lum *= 0.35;
      } else {
        float h = vys(p * 0.8); vec2 pl = plity(p * 8.0 + 0.5 * vn2(p * 12.0));
        float bl = exp(-ds / 0.10);
        lum = 0.03 + (0.12 * h + 0.22 * pl.y * h) * (0.35 + 0.9 * bl) + 0.16 * sv; cv = 0.05 + 0.10 * bl * (0.4 + pl.y) + 0.15 * sv; tint = 0.9;
        if (pl.x < 0.06) lum = 0.50 * bl * step(0.35, vn2(p * 20.0));
        if (ds < aa * 2.0){ lum = 0.92; cv = 0.28 + 0.42 * sv; }
        heat = 0.4 * smoothstep(0.25, 0.9, sv);
      }
      // из щели тянется тёплый отсвет лавы, за поворотом стены уходят во тьму
      float dz = uKon - p.x;
      if (dz < 1.9){
        float v = dz > 0.0 ? (1.0 - dz / 1.9) * exp(-pow(p.y / (0.030 + 0.17 * dz), 2.0)) : 1.0;
        v *= (ds < 0.0 ? (dk < 0.0 ? 0.5 : 1.0) : 0.10) * (0.70 + 0.45 * vn2(vec2(p.x * 4.0 - uTime * 0.15, p.y * 60.0)));
        float zhar = smoothstep(-0.45, 0.65, -dz);
        lum = max(lum, 0.58 * v); cv = max(cv, 0.48 * v);
        tint = mix(tint, 0.95, clamp(v * 2.5, 0.0, 1.0));
        heat = max(heat, (0.25 + 0.65 * zhar) * v); glow = 0.10 * v;
      }
      on = lum > 0.05 + 0.85 * hs;
    }
    float vidim = A.r > 0.02 ? vid : vid * (1.0 - uIris.w);
    if (on && vidim > 0.02 + 0.96 * hash12(tk + 71.0)){ m |= 1 << k; nC += 1.0; sC += cv; sT += tint * max(cv, 0.02); wT += max(cv, 0.02); sH += heat; }
    sG += glow * vidim;
  }
  float n = max(nC, 1.0);
  vec4 o0 = vec4(clamp(sC / n, 0.0, 1.0), clamp(sT / max(wT, 1e-4), 0.0, 1.0), clamp(sG / 8.0, 0.0, 1.0), 1.0);
  vec4 o1 = vec4(float(m) / 255.0, 0.0, clamp(sH / n, 0.0, 1.0), 1.0);
  oP = uvec4(o0 * 255.0 + 0.5) | (uvec4(o1 * 255.0 + 0.5) << 8u);
}`;
