// Камни с посланием. Перед каждой главой стоит камень с оранжевыми строчками: подойди и постой, нажми E или коснись его -
// сверху откроется окошко с тем, что написали прошедшие здесь раньше. Игра при этом не останавливается.
// Глава отдаёт kamen() - где камень на экране и рядом ли огонёк. В главах I и V камень стоит в самом мире (шейдер
// равнины), в остальных его рисует поверх картинки маленький проход stela() ниже.
import { PLAMYA } from './iskra.js';

// Строчки на камне. q: x от -1 до 1 по полуширине камня, y от 0 у земли до 1 у вершины. Возвращает яркость, 0 - чистый камень.
export const NADPIS = `
float zernoN(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float nadpis(vec2 q, float t){
  float v = (0.82 - q.y) / 0.135, r = floor(v), f = fract(v);
  if (r < 0.0 || r > 3.0 || f > 0.68) return 0.0;
  float kray = 0.70 - 0.12 * zernoN(r * 3.7 + 2.0) - (r > 2.5 ? 0.26 : 0.0);
  float u = (q.x + 0.70) / 0.235, g = floor(u), x = fract(u), y = f / 0.68;
  if (q.x < -0.70 || q.x > kray || x > 0.80) return 0.0;
  float k = zernoN(r * 17.3 + g * 5.1 + 1.0);
  bool l = x < 0.27, p = x > 0.53;
  bool on = (l && k > 0.12) || (p && fract(k * 7.0) > 0.35 && (y < 0.5 || fract(k * 13.0) > 0.4))
    || (y < 0.26 && fract(k * 23.0) > 0.42) || (abs(y - 0.52) < 0.14 && fract(k * 31.0) > 0.5) || (y > 0.76 && fract(k * 41.0) > 0.55);
  return on ? 0.72 + 0.28 * sin(t * 1.5 - r * 1.1 - q.x * 1.6) : 0.0;
}`;

// Голоса тех, кто шёл раньше. Каждый камень говорит правду о своей главе.
export const KAMNI_TEKST = {
  ravnina: { im: 'Равнина', stroki: ['Глаз ищет огонь.', 'За камнем он не видит, и волна не достаёт.', 'За низким камнем - пригнись.', 'Беги, когда луч ушёл.'] },
  pautina: { im: 'Паутина', stroki: ['Нить под тобой горит. Назад дороги нет.', 'Смотри, куда ведёт следующая.'] },
  pauk: { im: 'Паук', stroki: ['Он спит в середине.', 'Третья нить его разбудит.', 'Сгоревшую нить он плетёт заново.'] },
  vulkan: { im: 'Вулкан', stroki: ['Где вздулся пузырь - ударит струя.', 'Лети к нему - струя поднимет.', 'С первой полки лава пойдёт за тобой.', 'Упёрся в полку - отпусти, жар вынесет.'] },
  veter: { im: 'Спуск по ветру', stroki: ['Сначала взлетает пепел, потом - ветер.', 'Шагни в начале порыва - он перенесёт.', 'Без ветра разрыв не перейти.', 'Первый разрыв вернёт. Дальше - нет.'] },
  ugli: { im: 'Те, кто не дошёл', stroki: ['Здесь погасли те, кто шёл до тебя.', 'Глаз смотрит на самого яркого.', 'Отдай углям пламя - он уйдёт за ними.', 'Их волна уже не берёт. Тебя - берёт.'] },
  lestnica: { im: 'Лестница', stroki: ['Здесь он не смотрит.', 'Иди вверх и гляди на стены.', 'Старые добрые воспоминания.'] },
};

// Камень поверх готовой картинки главы: те же два слоя, что и у сцены, непустые клетки перекрывают то, что под ними.
// Огонёк, который стоит перед камнем, проход рисует заново - той же функцией и тем же зерном, что и глава.
const VS_ST = `#version 300 es
void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_ST = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
uniform vec2 uCell;
uniform vec4 uKam;     // середина основания, полуширина, высота; точки экрана, y вверх
uniform vec4 uVid;     // яркость надписи, время, яркость камня, зерно формы
uniform vec4 uKrug;    // видимый круг: середина, радиус, ширина края
${PLAMYA}
${NADPIS}
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
// плита со скошенным верхом, как у камней равнины; меньше нуля - внутри
float plita(vec2 q){
  q.y = (q.y + 0.2) / 1.2; q.y += 0.20 * q.x * (fract(uVid.w * 0.37) > 0.5 ? 1.0 : -1.0);
  float a = atan(q.y, q.x); vec2 b = abs(q);
  return pow(pow(b.x, 3.4) + pow(b.y, 3.4), 1.0 / 3.4) - 1.0 - 0.03 * sin(a * 11.0 + uVid.w * 5.0);
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy), c = (cell + 0.5) * uCell - uKam.xy;
  if (abs(c.x) > uKam.z * 1.3 + uCell.x || c.y < -uCell.y || c.y > uKam.w * 1.35 + uCell.y) discard;
  float sL = 0.0, sT = 0.0, wT = 0.0, sG = 0.0, sH = 0.0, sC = 0.0, nC = 0.0; int m = 0, v = 0;
  for (int k = 0; k < 8; k++){
    vec2 gp = cell * vec2(2.0, 4.0) + vec2(float(k & 1), float(3 - (k >> 1))), p = (gp + 0.5) * uCell * vec2(0.5, 0.25), q = (p - uKam.xy) / uKam.zw;
    float por = 0.05 + 0.85 * h12(gp), lum = 0.0, cv = -1.0, tint = 0.0, heat = 0.0, glow = 0.0; bool on = false;
    float d = plita(q);
    bool vnutri = q.y >= 0.0 && d < 0.0 && smoothstep(uKrug.z, uKrug.z - uKrug.w, distance(p, uKrug.xy)) > 0.5 * h12(gp + 7.0);
    if (vnutri){
      v++;
      lum = 0.15 + 0.12 * clamp(q.y, 0.0, 1.0) + 0.06 * vn(q * vec2(4.0, 10.0) + uVid.w) + 0.05 * step(0.86, h12(floor(q * vec2(6.0, 18.0)) + uVid.w)); tint = 0.28;
      if (plita(q + vec2(sign(q.x) * uCell.x * 0.6, uCell.y * 0.3) / uKam.zw) > 0.0) lum = 0.46;
      else { float b = nadpis(q, uVid.y); if (b > 0.0){ lum = 0.96; cv = b * uVid.x * uVid.z; heat = 0.85; tint = 0.6; glow = 0.30 * b * uVid.x; } }
      lum *= uVid.z; on = lum > por;
    }
    float cp = max(cv, lum);
    if (plamya(p - uIskra.xy, k, on, cp, tint, heat, glow)) { cv = cp; lum = cp; }
    if (on) m |= 1 << k;
    if (on && cv >= 0.0){ sC += cv; nC += 1.0; }
    float w = max(lum, 0.02); sL += lum; sT += tint * w; wT += w; sG += glow; sH += heat;
  }
  if (v == 0) discard;
  float l = sL / 8.0; if (nC > 0.5) l = mix(l, sC / nC, min(1.0, nC * 0.5));
  o0 = vec4(clamp(l, 0.0, 1.0), clamp(sT / wT, 0.0, 1.0), clamp(sG / 8.0, 0.0, 1.0), 1.0);
  o1 = vec4(float(m) / 255.0, 0.0, clamp(sH / 8.0, 0.0, 1.0), 1.0);
}`;
let st = null;
// Собирается в фоне: до готовности камень просто не рисуется
export function progretStely(gl) {
  if (st?.gl === gl) return st;
  const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS_ST], [gl.FRAGMENT_SHADER, FS_ST]].map(([v, s]) => { const o = gl.createShader(v); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
  gl.linkProgram(p);
  st = { gl, p, sh, par: gl.getExtension('KHR_parallel_shader_compile'), u: null, oshibka: '' };
  gl.canvas.addEventListener('webglcontextrestored', () => { st = null; }, { once: true });
  return st;
}
// k: { x, y - середина основания, w - ширина, h - высота } в точках экрана от левого нижнего угла сетки, y вверх.
// o: t - время, ryadom - огонёк рядом, iskra: [x, y, масштаб, наклон], ya - яркость огонька, yark - яркость камня, krug: [x, y, r, край], zerno
export function stela(gl, I, k, o) {
  if (!k || k.x + k.w < 0 || k.x - k.w > I.cols * I.cw || k.y > I.rows * I.ch || k.y + k.h * 1.4 < 0) return false;
  const S = progretStely(gl);
  if (!S.u) {
    if (S.oshibka || S.par && !gl.getProgramParameter(S.p, S.par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(S.p, gl.LINK_STATUS)) { S.oshibka = S.sh.map((q) => gl.getShaderInfoLog(q) || '').join(' '); console.warn('камень:', S.oshibka); return false; }
    S.u = {}; for (const n of ['uCell', 'uKam', 'uVid', 'uKrug', 'uIskra', 'uSvetIskry']) S.u[n] = gl.getUniformLocation(S.p, n);
  }
  const u = S.u, is = o.iskra || [0, 0, 0, 0];
  gl.useProgram(S.p);
  gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform4f(u.uKam, k.x, k.y, k.w / 2, k.h);
  gl.uniform4f(u.uVid, o.ryadom ? 1 : 0.78, o.t, o.yark ?? 1, o.zerno ?? 1);
  gl.uniform4fv(u.uKrug, o.krug || [0, 0, 1e6, 1]);
  gl.uniform4f(u.uIskra, is[0], is[1], (o.ya ?? 1) > 0 ? is[2] : 0, is[3] || 0); gl.uniform2f(u.uSvetIskry, o.t, o.ya ?? 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return true;
}

const CSS = `
#poslanie,#poslanie-e{--sh:Consolas,'DejaVu Sans Mono',Menlo,'Liberation Mono','Courier New',monospace;position:fixed;z-index:5;left:0;top:0;font:bold 16px/1.42 var(--sh);color:#ffa14a;text-shadow:0 0 8px rgba(255,110,20,.75),0 0 2px #000;opacity:0;visibility:hidden;transition:opacity .28s,visibility .28s;user-select:none;-webkit-user-select:none}
#poslanie{box-sizing:border-box;width:max-content;max-width:min(460px,calc(100vw - 20px));padding:12px 20px 14px;background:rgba(9,3,2,.88);border:1px solid rgba(255,130,45,.55);box-shadow:0 0 22px rgba(255,90,15,.16),inset 0 0 26px rgba(255,90,15,.07);cursor:pointer;touch-action:manipulation}
#poslanie.vid,#poslanie-e.vid{opacity:1;visibility:visible}
#poslanie b{display:block;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#c8602a;margin-bottom:5px}
#poslanie p{margin:0;opacity:0}
#poslanie.vid p{animation:stroka .5s ease-out forwards;animation-delay:calc(.12s + var(--n)*.3s)}
#poslanie-e{pointer-events:none;font-size:13px;padding:2px 8px;background:rgba(9,3,2,.78);white-space:nowrap}
@keyframes stroka{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:none}}
@media (min-width:1500px) and (min-height:850px){#poslanie{font-size:19px;max-width:560px;padding:15px 24px 17px}#poslanie b{font-size:14px}#poslanie-e{font-size:15px}}
@media (max-width:600px){#poslanie{font-size:14.5px;padding:10px 14px 11px}}
@media (max-height:480px){#poslanie{font-size:13px;line-height:1.28;padding:7px 14px 8px}#poslanie b{margin-bottom:2px}}
@media (prefers-reduced-motion:reduce){#poslanie.vid p{animation:none;opacity:1}}`;
const STOYAT = 0.7;   // сколько постоять рядом, чтобы послание открылось само, с

export function sozdatKamen() {
  const el = (teg, id) => { const e = document.createElement(teg); if (id) e.id = id; return e; };
  const css = el('style'), okno = el('div', 'poslanie'), klav = el('div', 'poslanie-e');
  const touch = matchMedia('(pointer: coarse)').matches;
  css.textContent = CSS; okno.setAttribute('role', 'status'); okno.setAttribute('aria-live', 'polite');
  klav.textContent = touch ? 'Коснись камня' : 'E - прочесть';
  document.head.append(css); document.body.append(okno, klav);
  let kam = null, otkryto = false, chej = '', stoit = 0, sam = false, vdali = 0, srok = 0.5, tychok = null, podp = 0;
  const otkryt = () => {
    if (!kam || otkryto) return;
    const t = KAMNI_TEKST[kam.k]; if (!t) return;
    if (chej !== kam.k) {
      const im = el('b'); im.textContent = t.im;
      okno.replaceChildren(im, ...t.stroki.map((s, n) => { const p = el('p'); p.textContent = s; p.style.setProperty('--n', n); return p; }));
      chej = kam.k;
    }
    otkryto = true; vdali = 0; srok = kam.ryadom ? 0.5 : 7;   // открыл издали - успеть прочесть
    okno.classList.add('vid'); mesto();
  };
  const zakryt = () => { otkryto = false; podp = 0; okno.classList.remove('vid'); };
  const mesto = () => {
    if (!kam) return;
    const W = innerWidth, H = innerHeight, port = W < H * 0.8;
    const w = okno.offsetWidth, x = Math.max(10, Math.min(W - w - 10, (port ? W / 2 : kam.x) - w / 2));
    // окошко сверху, под подписью; если накрывает камень - поднять, сколько можно
    const y = Math.max(podp, H * (kam.verh ?? 0.118), Math.min(H * (port ? 0.165 : 0.155), kam.y - kam.h * 1.16 - okno.offsetHeight - 10));
    okno.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    // ярлык у края экрана не обрезается, а с ушедшим камнем уезжает и он
    const pol = klav.offsetWidth / 2 + 8, kx = kam.x + Math.max(0, Math.min(pol, pol - kam.x)) - Math.max(0, Math.min(pol, kam.x - W + pol));
    klav.style.transform = `translate(${Math.round(kx)}px,${Math.round(kam.y - kam.h - 30)}px) translateX(-50%)`;
  };
  // точка на камне или на открытом окошке
  const naKamne = (x, y) => kam && Math.abs(x - kam.x) < kam.w / 2 + 14 && y > kam.y - kam.h - 14 && y < kam.y + 14;
  const klavisha = (e) => {
    if (e.code !== 'KeyE' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('#razrab input') || !kam?.ryadom) return;
    e.preventDefault(); e.stopImmediatePropagation(); sam = true; otkryto ? zakryt() : otkryt();
  };
  const najatie = (e) => {
    if (e.target.closest?.('#ask,#snd,#razrab,button')) return;
    const v = otkryto && okno.contains(e.target);
    if (!v && !naKamne(e.clientX, e.clientY)) return;
    // палец на камне может и вести огонька: касание не отнимаем, камень открывает только короткий тычок
    if (!v && e.pointerType === 'touch') { tychok = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; return; }
    e.preventDefault(); e.stopImmediatePropagation(); sam = true; otkryto ? zakryt() : otkryt();
  };
  const otpuskanie = (e) => {
    const q = tychok; if (!q || e.pointerId !== q.id) return;
    tychok = null;
    if (e.type === 'pointerup' && performance.now() - q.t < 220 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14) { sam = true; otkryto ? zakryt() : otkryt(); }
  };
  addEventListener('keydown', klavisha, true); addEventListener('pointerdown', najatie, true);
  addEventListener('pointerup', otpuskanie, true); addEventListener('pointercancel', otpuskanie, true);
  return {
    // k - чей камень, x, y - середина его основания (px экрана), w, h - размер, ryadom - огонёк у камня, stoit - не бежит
    // niz - где кончается подпись над окошком, px; пока окошко открыто, вверх за ушедшей подписью оно не прыгает
    shag(dt, k, niz = 0) {
      if (!k || k.k !== kam?.k) { stoit = 0; sam = false; vdali = 0; if (otkryto) zakryt(); }
      kam = k || null; podp = Math.max(otkryto ? podp : 0, niz);
      if (kam) {
        if (kam.ryadom) {
          vdali = 0; stoit = kam.stoit ? stoit + dt : 0;
          if (stoit > STOYAT && !otkryto && !sam) { sam = true; otkryt(); }
        } else { stoit = 0; vdali += dt; if (otkryto && vdali > srok) zakryt(); if (!otkryto && vdali > 1.5) sam = false; }
        mesto();
      }
      klav.classList.toggle('vid', !!kam?.ryadom && !otkryto);
    },
    get otkryto() { return otkryto; },
    get kam() { return kam; },
    stop() {
      removeEventListener('keydown', klavisha, true); removeEventListener('pointerdown', najatie, true);
      removeEventListener('pointerup', otpuskanie, true); removeEventListener('pointercancel', otpuskanie, true);
      css.remove(); okno.remove(); klav.remove();
    },
  };
}
