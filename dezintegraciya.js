// «Дезинтеграция»: стопка колец над огоньком, нити, цепи и столб. Сейчас в игре НЕ показывается - отложена для другого момента (решение 23.12.2026).
// Рабочая версия, где её собирали сторожа у ворот, со звуком, лицами и красным небом: _Архив/2026-12-23-dezintegraciya, как вернуть - там же, в 00 КАК ВЕРНУТЬ.md.
// Свой проход поверх готовой картинки главы, теми же точками Брайля, что и камень (kamen.js, stela). Считается только в эту фазу.
// Меры - единицы ворот (900 на высоту мира), от подножия огонька, y вверх. Кольца лежат плашмя: эллипс, k - насколько он раскрыт.
// Нижний круг виден сверху, остальные - снизу, и чем выше, тем шире раскрыты.
import { sloi } from './igra.js';

// Доли времени до удара: когда встаёт каждое из пяти колец и когда падают цепи. Те же доли - в записях ugli-sborb.mp3 (5 с) и ugli-sborm.mp3 (2,5 с).
export const KOLCA = [0.125, 0.25, 0.375, 0.5, 0.625], CEPI = 0.75;

const { min, max, sin, cos, exp, PI } = Math;
const clamp = (x) => max(0, min(1, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
// [высота, радиус, раскрытие, оборотов в секунду]: круг на земле, широкое кольцо, малый диск, главная печать, корона
const STOPKA = {
  pk: [[-6, 330, .20, .030], [345, 292, .20, -.045], [492, 142, .34, .085], [715, 410, .37, -.026], [945, 226, .42, .055]],
  tel: [[-6, 400, .22, .030], [700, 400, .24, -.045], [905, 190, .40, .085], [1225, 560, .42, -.026], [1590, 310, .48, .055]],
};
const DLIT = .125;                       // сколько встаёт одно кольцо (доля сборки); к KOLCA[i] оно почти замкнулось

const VS = `#version 300 es
void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) out uvec4 oP;
uniform vec2 uCell;
uniform vec4 uC;        // подножие огонька (точки экрана, y вверх), точек в единице, время
uniform vec4 uKol[5];   // высота, радиус, раскрытие, поворот
uniform vec4 uKolB[5];  // сколько уже встало, вспышка замыкания, откуда ведут
uniform vec4 uHod;      // нити и цепи, накал, высота съезжающего кольца (меньше -90 - нет), половина ширины столба
uniform vec4 uRasp;     // распад, полуширина и высота огонька, верх столба
uniform int uNol;       // всегда 0: с ним Direct3D не разворачивает циклы, и шейдер собирается быстро
uniform vec4 uRuki[2], uRuki2[2];   // пламя сторожей: откуда, куда; толщина, тепло, хвост
const float PI = 3.14159265;
bool on; float L, T, H; vec2 gPx; float px;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
void kr(float l, float t, float h){ on = true; L = l; T = t; H = h; }
const vec3 BEL = vec3(1.0, 0.0, 0.22), ZHEL = vec3(0.98, 0.10, 0.72), ORAN = vec3(0.90, 0.80, 0.62);
void kr(vec3 c){ kr(c.x, c.y, c.z); }
// линия в плоскости кольца: f - расстояние, n - его направление; тоньше точки экрана не бывает
bool lin(float f, vec2 n, float w){ return abs(f) < max(w, 0.52 * length(n * gPx)); }
bool krug(vec2 q, float r, float R, float w){ return lin(r - R, q / max(r, 1e-3), w); }
// звезда {n/m} из хорд; m = 1 - многоугольник
bool zvezda(vec2 q, float r, float a, float pov, float n, float m, float R, float w){
  float c = R * cos(PI * m / n), st = 2.0 * PI / n;
  if (r < c - 0.06 || r > R * 1.03) return false;
  float b = acos(clamp(c / max(r, 1e-3), 0.0, 1.0));
  for (int s = 0; s < 2 + uNol; s++){
    float th = pov + floor((a - pov + (s == 0 ? b : -b)) / st + 0.5) * st; vec2 e = vec2(cos(th), sin(th));
    if (lin(dot(q, e) - c, e, w)) return true;
  }
  return false;
}
bool luch(vec2 q, float a, float pov, float n, float w){
  float st = 2.0 * PI / n, th = pov + floor((a - pov) / st + 0.5) * st; vec2 e = vec2(-sin(th), cos(th));
  return lin(dot(q, e), e, w);
}
float otr(vec2 p, vec2 a, vec2 b){ vec2 v = b - a; return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0)); }
// пояс рун: условные знаки - черта и две косые; считается в точках экрана, поэтому не тоньше и не гуще точки
bool runy(vec2 q, float r, float a, float pov, float n, float r0, float r1, float sem){
  float u = (a - pov) / (2.0 * PI) * n, id = floor(u); u -= id;
  vec2 e = q / r; float fr = length(e * gPx), ft = length(vec2(-e.y, e.x) * gPx);
  vec2 M = vec2(2.0 * PI * r / n / ft, (r1 - r0) / fr), p = vec2(u, (r - r0) / (r1 - r0)) * M;
  float w = max(0.56, 0.055 * M.y), h = h12(vec2(mod(id, n), sem)), st = h < 0.5 ? 0.28 : 0.5;
  float d = otr(p, vec2(st, 0.10) * M, vec2(st, 0.90) * M);
  if (M.y > 4.2){
    int v = int(h * 40.0) % 5;
    vec2 A = vec2(st, v == 0 ? 0.88 : v == 1 ? 0.55 : v == 2 ? 0.88 : v == 3 ? 0.30 : 0.62), B = vec2(0.82, v == 0 ? 0.62 : v == 1 ? 0.86 : v == 2 ? 0.45 : v == 3 ? 0.62 : 0.30);
    d = min(d, otr(p, A * M, B * M));
    if (h > 0.3) d = min(d, otr(p, vec2(st, 0.48) * M, vec2(0.84, h > 0.7 ? 0.14 : 0.34) * M));
    if (h < 0.4) d = min(d, otr(p, vec2(0.12, 0.70) * M, vec2(st, 0.50) * M));
  }
  return d < w;
}
// знак лицом к нам на ободе: четырёхлучевая звезда или крест
vec2 naObode(vec2 q, float a, float pov, float n, float R, vec2 mas){
  float st = 2.0 * PI / n, th = pov + floor((a - pov) / st + 0.5) * st; return (q - R * vec2(cos(th), sin(th))) * mas;
}
void kolco(int i, vec2 P){
  vec4 K = uKol[i], B = uKolB[i]; if (B.x <= 0.0) return;
  vec2 mas = vec2(K.y, K.y * K.z), q = (P - vec2(0.0, K.x)) / mas; float r = length(q);
  if (r > 1.5) return;
  gPx = px / mas; float a = atan(q.y, q.x), nak = uHod.y, pov = K.w;
  float pr = B.x, u = fract((a - B.z) / (2.0 * PI)); if (u > pr) return;      // кольцо ведут от сторожа по кругу
  bool ost = pr < 1.0 && u > pr - 0.07, svet = false; vec3 c = vec3(0.0);
  #define RIS(usl, cvet) if (usl){ c = cvet; svet = true; }
  if (i == 0){        // круг на земле
    RIS(r > 0.20 && r < 0.62 && luch(q, a, pov, 24.0, 0.004), ZHEL)
    RIS(krug(q, r, 0.30, 0.006), ZHEL)
    RIS(krug(q, r, 0.64, 0.010) || krug(q, r, 0.72, 0.006), BEL)
    RIS(r > 0.73 && zvezda(q, r, a, -pov, 16.0, 3.0, 0.97, 0.006), ZHEL)
    RIS(zvezda(q, r, a, pov, 12.0, 1.0, 1.0, 0.014), BEL)
    RIS(r > 0.96 && r < 1.10 && luch(q, a, pov, 12.0, 0.02), ZHEL)
    if (!svet && r < 1.0 && h12(floor(P / px) + floor(uC.w * 9.0)) < 0.10 + 0.5 * nak){ c = ORAN; svet = true; }
  } else if (i == 1){ // широкое кольцо над целью
    RIS(zvezda(q, r, a, pov, 6.0, 1.0, 0.56, 0.012), BEL)
    RIS(r > 0.58 && r < 0.70 && luch(q, a, -pov, 36.0, 0.004), ZHEL)
    RIS(r > 0.73 && r < 0.95 && runy(q, r, a, pov, 30.0, 0.73, 0.95, 3.0), ORAN)
    RIS(krug(q, r, 0.71, 0.009) || krug(q, r, 0.97, 0.013), BEL)
    vec2 d = abs(naObode(q, a, pov, 4.0, 1.0, mas)) / max(46.0, 6.5 * px);
    if (d.x + d.y < 1.2) svet = false;
    RIS(sqrt(d.x) + sqrt(d.y) < 1.0, BEL)
  } else if (i == 2){ // малый диск
    RIS(r > 0.16 && r < 0.90 && luch(q, a, pov, 8.0, 0.012), ZHEL)
    RIS(zvezda(q, r, a, pov, 8.0, 3.0, 0.90, 0.012), ORAN)
    RIS(zvezda(q, r, a, pov, 8.0, 1.0, 1.0, 0.03), BEL)
    RIS(krug(q, r, 0.18, 0.03), BEL)
  } else if (i == 3){ // главная печать
    RIS(zvezda(q, r, a, -pov, 12.0, 5.0, 0.60, 0.004), ZHEL)
    RIS(zvezda(q, r, a, pov, 6.0, 1.0, 0.61, 0.008) || zvezda(q, r, a, pov + PI / 6.0, 6.0, 1.0, 0.61, 0.008), ORAN)
    if (r < 0.27) svet = false;
    RIS(krug(q, r, 0.27, 0.010) || krug(q, r, 0.62, 0.007), BEL)
    float s = 0.026 * sin(26.0 * (a - pov)), ds = 0.026 * 26.0 * cos(26.0 * (a - pov)) / max(r, 0.1);        // витая цепь
    vec2 e = q / max(r, 1e-3), g = vec2(-e.y, e.x); float nn = sqrt(1.0 + ds * ds);
    RIS(lin((r - 0.70 - s) / nn, (e - g * ds) / nn, 0.005) || lin((r - 0.70 + s) / nn, (e + g * ds) / nn, 0.005), ORAN)
    RIS(r > 0.79 && r < 0.95 && runy(q, r, a, -pov, 40.0, 0.79, 0.95, 11.0), ORAN)
    RIS(krug(q, r, 0.77, 0.007) || krug(q, r, 0.97, 0.012), BEL)
    float th = pov + floor((a - pov) / (PI / 4.0) + 0.5) * PI / 4.0; vec2 d = q - 0.70 * vec2(cos(th), sin(th)); float rd = length(d);   // малые печати
    if (rd < 0.115){ svet = false; RIS(lin(rd - 0.10, d / max(rd, 1e-3), 0.010), BEL) RIS(rd < 0.045, ZHEL) }
  } else {            // корона
    float w = 0.075 * sin(10.0 * (a - pov)), dw = 0.75 * cos(10.0 * (a - pov)) / max(r, 0.1); vec2 e = q / max(r, 1e-3), g = vec2(-e.y, e.x); float nn = sqrt(1.0 + dw * dw);
    RIS(r > 0.52 && r < 0.78 && luch(q, a, pov, 20.0, 0.008), ORAN)
    RIS(krug(q, r, 0.50, 0.016), BEL)
    RIS(lin((r - 0.86 - w) / nn, (e - g * dw) / nn, 0.016), BEL)
    vec2 d = naObode(q, a, pov + PI / 20.0, 10.0, 0.96, mas) / max(1.0, px / 7.0); d.y -= 14.0; float t1 = max(4.0, 0.6 * px);
    RIS((abs(d.x) < t1 && abs(d.y) < 27.0) || (abs(d.y - 9.0) < t1 && abs(d.x) < 15.0), ZHEL)
  }
  #undef RIS
  if (ost && r > 0.4 && r < 1.05 && h12(floor(P / px) + uC.w) < 0.55){ c = BEL; svet = true; }
  if (!svet) return;
  c = mix(c, vec3(1.0, 0.0, 0.40), max(0.8 * nak, B.y));
  kr(c);
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy), c = ((cell + 0.5) * uCell - uC.xy) / uC.z; px = 0.5 * uCell.x / uC.z;
  float R3 = uKol[3].y, y3 = uKol[3].x, R0 = uKol[0].y, y0 = uKol[0].x, ras = uRasp.x;
  float sL = 0.0, sT = 0.0, sH = 0.0, nn = 0.0; int m = 0;
  for (int k = 0; k < 8 + uNol; k++){
    vec2 gp = cell * vec2(2.0, 4.0) + vec2(float(k & 1), float(3 - (k >> 1))), P = ((gp + 0.5) * uCell * vec2(0.5, 0.25) - uC.xy) / uC.z;
    float h = h12(gp), z = h12(gp + 31.7), nak = uHod.y; on = false; L = T = H = 0.0;
    if (ras > 0.0) P.y -= ras * ras * 260.0 * h12(vec2(floor(gp.x / 3.0), 5.0));                                        // распад: всё уносит вверх
    bool telo = abs(P.x) < uRasp.y * (1.0 - 0.5 * P.y / uRasp.z) && P.y > 0.0 && P.y < uRasp.z;                         // огонёк стоит внутри круга, а не под ним
    for (int i = 0; i < 5 + uNol; i++){
    kolco(i, P); if (i > 0) continue;
    // нити от главной печати к кругу на земле
    if (uHod.x > 0.0 && P.y < y3 && P.y > y0 - 0.2 * R0){
      float f = clamp((P.y - y0) / (y3 - y0), 0.0, 1.0), Ry = mix(R0 * 0.94, R3 * 0.90, f), n = 30.0, cs = P.x / Ry;
      if (abs(cs) < 1.0 && f > 1.0 - uHod.x){
        float th = (floor(acos(cs) / PI * n) + 0.5) * PI / n, hz = h12(vec2(th * 77.0, 2.0));
        if (abs(P.x - Ry * cos(th)) < 0.52 * px && fract(P.y / 190.0 + uC.w * (1.1 + hz) + hz * 7.0) < 0.62 + 0.38 * nak) kr(0.55 + 0.4 * z, 0.95, (hz < 0.45 ? 0.12 : 0.62) + 0.3 * nak);
      }
      if (nak > 0.0 && abs(cs) < 1.0 && h < 0.30 * nak * nak * (0.4 + 0.9 * vn(vec2(P.x * 0.035, uC.w * 2.0)))) kr(0.75 + 0.25 * z, 0.35, 0.85);
    }
    // цепи наискось: звено плашмя, звено ребром
    if (uHod.x > 0.0) for (int c = 0; c < 4 + uNol; c++){
      float sg = (c & 1) == 0 ? -1.0 : 1.0; bool dal = c < 2;
      vec2 A = vec2(sg * R3 * (dal ? 0.86 : 0.50), y3 - (dal ? 0.18 : 0.30) * R3 * uKol[3].z * 2.0), E = vec2(-sg * R0 * (dal ? 0.62 : -0.86), y0 + (dal ? -0.05 : 0.02) * R0), v = E - A;
      float len = length(v); v /= len; float s = dot(P - A, v), pp = dot(P - A, vec2(-v.y, v.x)) + sg * 26.0 * sin(PI * clamp(s / len, 0.0, 1.0)) + 5.0 * sin(s * 0.02 - uC.w * 5.0);
      if (s < 0.0 || s > len * min(1.0, uHod.x * (1.35 - 0.12 * float(c))) || abs(pp) > 60.0) continue;
      float Z = max(56.0, 6.6 * px), lo = mod(s, 2.0 * Z), a1 = lo - 0.5 * Z, d1 = length(vec2(max(abs(a1) - 0.34 * Z, 0.0), pp)) - 0.29 * Z;
      if (d1 < 0.7 * px && !telo) on = false;
      if (abs(d1) < max(3.4, 0.56 * px) || (abs(lo - 1.5 * Z) < 0.62 * Z && abs(pp) < max(4.5, 0.6 * px))) { if (!telo) kr(0.95, 0.42, 0.88); }
    }
    }
    // кольцо, что съезжает по столбу
    if (uHod.z > -90.0){ vec2 mas = vec2(0.42 * R0, 0.085 * R0), q = (P - vec2(0.0, uHod.z)) / mas; float r = length(q); gPx = px / mas; if (r > 0.6 && r < 1.3 && (krug(q, r, 1.0, 0.05) || krug(q, r, 0.80, 0.02))) kr(BEL); }
    if (telo) on = false;
    // столб
    float W = uHod.w;
    if (W > 0.0 && P.y > y0 - 0.10 * W && P.y < uRasp.w){
      float x = abs(P.x) / W, pol = vn(vec2(P.x * 0.09, P.y * 0.004 - uC.w * 9.0));
      if (x < 1.0 && (x < 0.72 || h < 0.75)) kr(1.0, 0.0, x < 0.6 ? 0.10 + 0.25 * pol : 0.75);
      else if (x < 2.2 && h < 0.55 * (2.2 - x) * pol) kr(0.8, 0.3, 0.95);
    }
    // пламя сторожей, которым они ведут кольца
    for (int j = 0; j < 2 + uNol; j++) if (uRuki2[j].x > 0.0){
      vec2 A = uRuki[j].xy, v = uRuki[j].zw - A; float s = clamp(dot(P - A, v) / dot(v, v), 0.0, 1.0);
      vec2 pt = A + v * s + vec2(0.0, 90.0 * s * (1.0 - s)) + 26.0 * s * (1.0 - s) * 4.0 * (vn(vec2(s * 5.0 - uC.w * 5.0, float(j) * 9.0)) - 0.5) * vec2(0.4, 1.0);
      float d = length(P - pt), w = max(uRuki2[j].x * (1.15 - 0.75 * s) * (0.6 + 0.8 * vn(vec2(s * 16.0 - uC.w * 13.0, 3.0 + float(j)))), 0.9 * px);
      if (d < w && s > uRuki2[j].z && h < 1.05 - 0.55 * d / w){ if (uRuki2[j].y > 0.5) kr(1.0 - 0.3 * d / w, 0.15 + 0.5 * d / w, 0.6 + 0.35 * d / w); else kr(1.0 - 0.45 * d / w, 0.12, 0.0); }
    }
    if (ras > 0.0){
      if (z < ras * 1.35) on = false;
      // искры: сыплются вверх и в стороны из круга, где стоял столб
      float S = 1.05 * px, tt = ras * 0.95; vec2 P0 = P + vec2(0.0, ras * ras * 260.0 * h12(vec2(floor(gp.x / 3.0), 5.0)));
      float kol = floor(P0.x / S / (1.0 + 1.3 * tt)), sk = 260.0 + 620.0 * h12(vec2(kol, 9.0)), r = abs(P0.x) / (R0 * (0.35 + 1.1 * tt));
      if (r < 1.0 && P0.y > 0.0 && P0.y < 300.0 + 900.0 * tt && h12(vec2(kol, floor((P0.y - sk * tt) / (2.4 * S)))) < 0.10 * (1.0 - r * r) * (1.0 - ras)) kr(1.0, 0.25, 0.55 + 0.4 * z);
    }
    if (on){ m |= 1 << k; sL += L; sT += T; sH += H; nn += 1.0; }
  }
  if (m == 0) discard;
  vec4 o0 = vec4(sL / nn, sT / nn, min(1.0, (0.10 + 0.22 * uHod.y) * nn / 4.0), 1.0);
  vec4 o1 = vec4(float(m) / 255.0, 0.0, sH / nn, 1.0);
  oP = uvec4(clamp(o0, 0.0, 1.0) * 255.0 + 0.5) | (uvec4(clamp(o1, 0.0, 1.0) * 255.0 + 0.5) << 8u);
}`;

const U = ['uCell', 'uC', 'uKol', 'uKolB', 'uHod', 'uRasp', 'uRuki', 'uRuki2', 'uNol'], NOLI = new Uint32Array(4);
let S = null;
// Собирается в фоне, пока идёт поле. Выход один, упакованный (sloi из igra.js): шейдер с двумя выходами Direct3D собирал бы второй раз
// при первом показе - полторы секунды стоп-кадра в начале заклинания.
export function progretDez(gl) {
  if (S?.gl === gl) return S;
  S = sloi(gl, FS, U);
  gl.canvas.addEventListener('webglcontextrestored', () => { S = null; }, { once: true });
  return S;
}
const KA = new Float32Array(20), KB = new Float32Array(20), RA = new Float32Array(8), RB = new Float32Array(8);

// o: x, y - подножие огонька в точках экрана (y вверх), k - точек экрана в единице, t - время картинки, port - телефон,
// D - сцена (t, sborka), teplo: у какого сторожа тёплый огонь, M - размер сторожей, STRAZH - где они стоят, og: [полуширина, высота] огонька
export function dezintegraciya(gl, I, o) {
  const Q = progretDez(gl);
  if (!Q.proveren()) { if (Q.oshibka && !Q.skazano) { Q.skazano = true; console.warn('дезинтеграция:', Q.oshibka); } return false; }
  const { D } = o, M = D.sborka, f = D.t / M, posle = D.t - M, st = STOPKA[o.port ? 'tel' : 'pk'];
  if (posle > 1.2) return false;
  RB.fill(0);
  st.forEach(([y, R, k, ob], i) => {
    // нижние два ведёт тёплый сторож, верхние три - холодный; каждый начинает со своей стороны
    const j = i < 2 ? o.teplo : 1 - o.teplo, ot = j ? 0 : PI, a = KOLCA[i] - DLIT + .02, pr = clamp((f - a) / DLIT);
    const pod = i ? (1 - ss(0, 1, pr)) * -34 : 0;
    KA.set([y + pod, R, k, (2 * PI * ob * D.t * mix(1, 2.4, ss(.6, 1, f))) % (2 * PI)], 4 * i);
    KB.set([pr >= 1 ? 1.01 : pr, pr >= 1 ? exp(-(f - a - DLIT) * M * 5) : 0, ot, 0], 4 * i);
    if (pr > 0 && f < a + DLIT * 1.12) {
      const th = ot + 2 * PI * min(1, pr), hv = clamp((f - a - DLIT) / (.12 * DLIT));
      RA.set([(j ? 1 : -1) * (o.STRAZH - 30 * o.M), 265 * o.M, .95 * R * cos(th), y + pod + .95 * R * k * sin(th)], 4 * j);
      RB.set([20 * o.M * ss(0, .1, pr) * (1 - hv), i < 2 ? 1 : 0, hv, 0], 4 * j);
    }
  });
  const y3 = st[3][0], nak = posle > 0 ? 1 - ss(0, .7, posle) : ss(CEPI - .03, .97, f), stolb = posle > 0 ? 1 - ss(.10, .5, posle) : .13 * ss(.84, .87, f) + .87 * ss(.93, 1, f);
  const u = Q.u, cel = gl.getParameter(gl.FRAMEBUFFER_BINDING); Q.razmer(I.cols, I.rows); gl.useProgram(Q.p);
  gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform4f(u.uC, o.x, o.y, o.k, o.t % 1000);
  gl.uniform4fv(u.uKol, KA); gl.uniform4fv(u.uKolB, KB);
  gl.uniform4f(u.uHod, ss(CEPI - .07, CEPI + .05, f), nak, f > .82 && f < .985 ? mix(y3, 0, ((f - .82) / .165) ** 1.6) : -999, stolb * (o.og[0] * 1.9));
  gl.uniform4f(u.uRasp, posle > 0 ? ss(0, .95, posle) : 0, o.og[0], o.og[1], st[4][0] + 60);
  gl.uniform4fv(u.uRuki, RA); gl.uniform4fv(u.uRuki2, RB);
  gl.uniform1i(u.uNol, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, Q.fbo); gl.clearBufferuiv(gl.COLOR, 0, NOLI); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cel); gl.useProgram(Q.raz);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, Q.tex); gl.uniform1i(Q.uP, 7); gl.activeTexture(gl.TEXTURE0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return true;
}
