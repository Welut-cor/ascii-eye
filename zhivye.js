// Живые картины лестницы (lestnica.js). Линии и снимок - из файла данных, здесь только движение; слов и рисунков в коде нет.
// Данные: на сайте media/kartiny.dat, зашифрован ключом из личной ссылки (#s=, как sobytie.dat); на своём компьютере - открытый media/kartiny.json, его в git нет.
// Собирают их _igra/lestnica/upakovat.py и страница _sobytie/podgotovka.html. Нет файла или ключа - рамы пустые, игра идёт.
// Картина - функция от времени: t - сколько секунд к ней уже подошли (0 - вид издалека), T - часы для тихой жизни. Память между кадрами не нужна,
// поэтому пауза, повтор и съёмка любого мгновения получаются сами. Рисуется в скрытый холст, оттуда - в слой текстуры.
// Каналы холста: R - яркость, G - цвет (0 - обычный, 0,5 - золото, 1 - красный), B - свечение, A - есть ли точка (больше половины).
const { sin, cos, PI, min, max, abs, floor, exp, sqrt, cbrt, atan2, hypot } = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ot = (t, a, d) => cl((t - a) / d);                                             // доля: с секунды a за d секунд
const sl = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const pruzh = (t) => t <= 0 ? 0 : 1 - exp(-6.5 * t) * cos(12 * t);                    // встаёт на место с перелётом
const padenie = (u) => u < .62 ? (u / .62) ** 2 : 1 - .07 * sin(PI * (u - .62) / .38); // падает и один раз подпрыгивает
const mig = (T, n = 0, per = 3.4) => { const q = (T + 1.7 * n) % per; return q < .17 ? abs(q / .085 - 1) : 1; };   // моргание: 1 - глаза открыты
const stuk = (T) => { const q = T % 1.15; return exp(-((q - .12) ** 2) / .004) + .6 * exp(-((q - .38) ** 2) / .006); };   // удар сердца
export const TOCH = 768;

/** Данные -> части с длинами линий и рамками. */
export function podgotovit(dan) {
  const out = {};
  for (const [n, chasti] of Object.entries(dan)) {
    const o = out[n] = {};
    for (const [k, q] of Object.entries(chasti)) {
      if (k === '_') { o._ = q; continue; }
      let d = 0; const bb = [1e9, 1e9, -1e9, -1e9];
      const sh = q.map((p) => {
        const L = [0];
        for (let i = 0; i < p.length; i += 2) {
          if (i) L.push(L[i / 2 - 1] + hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
          bb[0] = min(bb[0], p[i]); bb[1] = min(bb[1], p[i + 1]); bb[2] = max(bb[2], p[i]); bb[3] = max(bb[3], p[i + 1]);
        }
        const dl = max(6, L[L.length - 1]); d += dl; return { p, L, d: dl };
      });
      o[k] = { sh, d, bb, cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2 };
    }
  }
  return out;
}

export class Kist {
  constructor() { this.c = document.createElement('canvas'); this.c.width = this.c.height = TOCH; this.q = this.c.getContext('2d', { willReadFrequently: true }); }
  /** w, h - полотно; tch - сколько единиц в одной точке экрана: линия всегда в одну точку. */
  nachat(w, h, tch) {
    const q = this.q; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, TOCH, TOCH);
    q.setTransform(TOCH / w, 0, 0, TOCH / h, 0, 0); q.lineCap = q.lineJoin = 'round'; q.lineWidth = 1.2 * tch; this.tch = tch; this.cvet();
  }
  cvet(yark = 1, cv = 0, svech = 0) { const f = (x) => floor(cl(x) * 255); this.q.strokeStyle = this.q.fillStyle = `rgb(${f(yark)},${f(cv)},${f(svech)})`; }
  put(p, m) { const q = this.q; q.beginPath(); for (let i = 0; i < p.length; i += 2) { const [x, y] = m(p[i], p[i + 1]); i ? q.lineTo(x, y) : q.moveTo(x, y); } }
  /** Часть рисунка: m - куда ложится точка исходника, k - какая доля написана. */
  lin(ch, m, k = 1) {
    if (k <= 0) return;
    const q = this.q; let ost = k * ch.d;
    for (const { p, L, d } of ch.sh) {
      if (ost <= 0) break;
      if (p.length < 5 && d <= 6) { const [x, y] = m(p[0], p[1]); this.tochka(x, y); ost -= d; continue; }
      q.beginPath(); let [x, y] = m(p[0], p[1]); q.moveTo(x, y);
      for (let i = 1; i < L.length; i++) {
        if (L[i] <= ost) { [x, y] = m(p[2 * i], p[2 * i + 1]); q.lineTo(x, y); continue; }
        const f = (ost - L[i - 1]) / (L[i] - L[i - 1]); [x, y] = m(mix(p[2 * i - 2], p[2 * i], f), mix(p[2 * i - 1], p[2 * i + 1], f)); q.lineTo(x, y); break;
      }
      q.stroke(); ost -= d;
    }
  }
  otr(...p) { const q = this.q; q.beginPath(); q.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.stroke(); }
  tolsh(k = 1) { this.q.lineWidth = 1.2 * k * this.tch; }   // красное и главное - в две точки
  tochka(x, y, r = max(1.15 * this.tch, 1.7)) { this.krug(x, y, r); }
  krug(x, y, r, ry = r, ug = 0) { const q = this.q; q.beginPath(); q.ellipse(x, y, max(.01, r), max(.01, ry), ug, 0, 2 * PI); q.fill(); }
  kolco(x, y, r, ry = r) { const q = this.q; q.beginPath(); q.ellipse(x, y, max(.01, r), max(.01, ry), 0, 0, 2 * PI); q.stroke(); }
  steret(f) { const q = this.q; q.globalCompositeOperation = 'destination-out'; f(); q.globalCompositeOperation = 'source-over'; }
}
// Куда кладётся часть: левый верхний угол исходника (px, py) - в точку (X, Y).
const ug = (px, py, X, Y, s) => (x, y) => [X + (x - px) * s, Y + (y - py) * s];
// То же от середины, с поворотом и сжатием.
const sr = (ch, X, Y, s, a = 0, sy = s) => { const c = cos(a), n = sin(a); return (x, y) => { const u = (x - ch.cx) * s, v = (y - ch.cy) * sy; return [X + u * c - v * n, Y + u * n + v * c]; }; };
const iskry = (K, X, Y, t, n, R, zerno = 0, cv = .5) => {   // вспышка: точки разлетаются и гаснут
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < n; i++) { const a = 2 * PI * sl(i, zerno), r = R * (.35 + .65 * sl(i, zerno + 3)) * (1 - (1 - t) ** 2.4); if (sl(i, zerno + 9) > t * .9) { K.cvet(1 - .6 * t, cv, .5 * (1 - t)); K.tochka(X + r * cos(a), Y + r * sin(a) + 14 * t * t, .72 * K.tch); } }
};
// Строка цифр его рукой: середина (x, y), высота h, шаг знака sh.
function chislo(K, C, str, x, y, h, sh) {
  const zn = [...str], shir = (c) => c === '.' || c === ',' ? .5 : c === '1' ? .8 : 1, W = zn.reduce((a, c) => a + shir(c), 0) * sh; let X = x - W / 2;
  for (const c of zn) {
    const w = shir(c) * sh, cx = X + w / 2; X += w;
    if (c === '.') K.tochka(cx, y + h / 2 - 1);
    else if (c === ',') K.otr(cx + 1, y + h / 2 - 2, cx - 1, y + h / 2 + 4);
    else if (c === '-') K.otr(cx - sh * .32, y, cx + sh * .32, y);
    else { const g = C[c], s = h / (g.bb[3] - g.bb[1]), sx = c === '1' ? s : min(sh * .72, max(h * .5, s * (g.bb[2] - g.bb[0]))) / (g.bb[2] - g.bb[0]); K.lin(g, (a, b) => [cx + (a - g.cx) * sx, y + (b - g.cy) * s]); }
  }
}

const RISUY = [tablica, chaj, krivaya, pazly, prividenie, drakosha];   // седьмая - снимок: его рисует видеокарта, здесь только ход проявления
/** Доля проявления снимка. */
export const proyav = (t) => ss(0, 1, ot(t, .3, 5.8));

/** Мгновение картины i (с нуля) на кисти K; D - podgotovit(данные), w, h - полотно, t - время у картины, T - часы, tch - единиц в точке экрана. */
export function kadr(K, D, i, w, h, t, T, tch) { K.nachat(w, h, tch); RISUY[i]?.(K, D[i + 1], max(0, t), T, D); }

const SVOJ = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
/** Данные картин: { dan, foto } или null - нет файла либо ключа. Сеть подвела - ошибка, можно пробовать ещё. */
export async function zagruzit() {
  const vzyat = async (im) => { const r = await fetch(new URL('./media/' + im, import.meta.url)); if (r.status === 404) return null; if (!r.ok) throw new Error('картины: ' + r.status); return r.json(); };
  let o = SVOJ ? await vzyat('kartiny.json') : null;
  const klyuch = /^#s=([^&]+)/.exec(location.hash)?.[1];
  if (!o && klyuch) {
    const f = await vzyat('kartiny.dat'); if (!f) return null;
    try {
      const key = await crypto.subtle.importKey('raw', unb64(klyuch), 'AES-GCM', false, ['decrypt']);
      o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, key, unb64(f.ct))));
    } catch (e) { return null; }   // ключ от другого файла
  }
  if (!o) return null;
  const foto = new Image(); foto.src = 'data:image/png;base64,' + o.foto; await foto.decode();
  return { dan: podgotovit(o.risunki), foto };
}

// 1. Клетки падают по одной, цифры перебираются и замирают, буквы вспыхивают по порядку.
function tablica(K, P, t, T, D) {
  const KL = P._, W = 148, H = 104, por = [3, 4, 5, 1, 2, 0], q = K.q;
  const smes = [[300, 58], [394, 46], [444, 170], [52, 52], [60, 160], [32, 372], [430, 352]];
  smes.forEach(([x, y], i) => {
    const s = P['sm' + i], mg = mig(T, i, 4.1), pr = max(0, sin(T * 2.1 + i * 1.9)) ** 8 * 5; K.cvet(.85, 0);
    K.lin({ sh: s.sh.slice(0, 2), d: 1e9 }, (a, b) => [x + (a - s.cx) * .82, y - pr + ((b - s.bb[1] - 14) * (.15 + .85 * mg) + s.bb[1] + 14 - s.cy) * .82]);
    K.lin({ sh: s.sh.slice(2), d: 1e9 }, (a, b) => [x + (a - s.cx) * .82, y - pr + (b - s.cy) * .82]);
  });
  por.forEach((n, j) => {
    const [im, x, y, per, nom, ves] = KL[n], nach = j ? .25 + (j - 1) * .5 : -9, u = ot(t, nach, .55); if (u <= 0) return;
    const Y = y - (y + H + 20) * (1 - padenie(u)), zam = (j ? nach + .75 : .5), S = (a, b) => 1.6 * (sl(a + n * 7, b) - .5);
    // клетка от руки: углы чуть гуляют, стороны не идеально прямые
    const ug4 = [[x + S(1, 1), Y + S(1, 2)], [x + W + S(2, 1), Y + S(2, 2)], [x + W + S(3, 1) - 1, Y + H + S(3, 2)], [x + S(4, 1) - 1, Y + H + S(4, 2)]];
    K.steret(() => { q.beginPath(); ug4.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.fill(); });
    K.cvet(.8, .12); q.beginPath();
    ug4.forEach((p, i) => { const r = ug4[(i + 1) % 4]; i || q.moveTo(...p); q.quadraticCurveTo((p[0] + r[0]) / 2 + S(i, 5), (p[1] + r[1]) / 2 + S(i, 6), ...r); }); q.stroke();
    if (j) iskry(K, x + W / 2, y + H, ot(t, nach + .34, .5), 10, 70, n, .3);
    // цифры: пока не замерли, на каждом месте мелькает случайная
    const kr = (str, m) => [...str].map((c, i) => c === '.' || t > zam + (m + i) * .075 ? c : String(floor(sl(floor(t * 17) + i * 3, n + m) * 10))).join('');
    K.cvet(.95, .2); chislo(K, D[0], kr(per, 0), x + 17, Y + 19, 21, 15); chislo(K, D[0], kr(nom, 1), x + W - 24, Y + 19, 21, 16);
    chislo(K, D[0], kr(ves, 3), x + W / 2, Y + H - 16, 21, min(16.4, (W - 6) / (ves.length - .5)));
    const b = P[im], s = 50 / (b.bb[3] - b.bb[1]), vs = 4.55 + n * .3 + (n > 0) * .22 + (n > 2) * .22, zh = ss(0, .16, t - vs), puls = t > 7.4 ? max(0, sin(T * 1.7 - n * .55)) ** 6 : 0;
    const rost = 1 + .22 * exp(-(((t - vs - .12) / .14) ** 2)) + .06 * puls;
    K.cvet(1, zh, zh * (.35 + .5 * exp(-max(0, t - vs) * 2.2) + .3 * puls)); K.tolsh(1 + .75 * zh); K.lin(b, sr(b, x + W / 2 - 3, Y + 43, s * rost), ss(0, 1, ot(t, zam + .15, .5))); K.tolsh();
  });
  // мурчание: волна бежит по буквам
  const M = P.mur, dr = t > 7 ? 1 : 0; K.cvet(.95, .25, .1);
  K.lin(M, (a, b) => [72 + (a - 726) * .74 + dr * .7 * sin(T * 31), 356 + (b - 974) * .9 + dr * 2.2 * sin(T * 6 - a * .035)], ot(t, 6.3, 1.4));
}

// 2. Мешочек качается на нитке, внутрь падают сердечки, пишется подпись, идёт пар.
function chaj(K, P, t, T) {
  const q = K.q, kach = .05 * sin(T * 1.25), X0 = 106, Y0 = 122, s = .55, c = cos(kach), n = sin(kach);
  const vm = (x, y) => { const u = (x - 442) * s, v = (y - 319) * s; return [X0 + u * c - v * n, Y0 + u * n + v * c]; };
  // ярлык качается в другую сторону
  const yk = .03 * sin(T * 1.25 + 2.2), yc = cos(yk), yn = sin(yk), ym = (x, y) => { const u = (x - 943) * 1.08, v = (y - 105) * 1.08; return [226 + u * yc - v * yn, 50 + u * yn + v * yc]; };
  K.cvet(.85, .1); K.lin(P.yarlyk, ym); K.cvet(1, .3); K.lin(P.ot, ym, ot(t, .2, 1.1)); K.lin(P.chert, ym, ot(t, 1.2, .3));
  K.cvet(.8, 0); K.lin(P.nit, (x, y) => { const u = (x - 440) / 503, d = y - (320 - 214 * u); return [mix(X0, 226, u), mix(Y0, 50, u) + d * .3 + 9 * u * (1 - u) * sin(T * 1.7 + u * 5)]; });
  K.steret(() => { K.put(P.meshok.sh[0].p, vm); q.closePath(); q.fill(); });   // нитка уходит за мешочек
  // сердечки: снизу вверх, верхние ложатся поверх нижних; два последних парят, как на рисунке
  const M = [[297, 762, -.3], [352, 768, .2], [408, 766, -.1], [464, 770, .3], [521, 768, -.25], [577, 772, .1], [296, 716, .25], [343, 718, -.35], [394, 716, .1], [447, 722, -.2], [499, 720, .3], [551, 722, -.1], [590, 716, .35],
    [306, 664, -.1], [381, 668, .15], [441, 676, -.3], [545, 676, .05], [588, 664, -.35], [350, 578, .1], [466, 572, -.05]];
  q.save(); K.put(P.meshok.sh[0].p, vm); q.closePath(); q.clip();
  M.forEach(([x, y, a], i) => {
    const nach = .7 + i * .13, u = ot(t, nach, .6 + (y - 560) / 900); if (u <= 0) return;
    const par = i > 17, f = P['s' + (par ? i - 18 : [1, 0, 2, 1, 1, 2, 0][i % 7])], Y = y - (y - 330) * (1 - padenie(u)) + (par ? 7 * sin(T * 1.6 + i * 2) : 0), pov = kach + (par ? .12 * sin(T * 1.3 + i) : a) + (1 - u) * 2.4 * (sl(i) - .5);
    const [X, YY] = vm(x, Y), raz = (par ? .6 : .6) * (1 + .05 * stuk(T + i * .13)), m = sr(f, X, YY, raz, pov);
    K.steret(() => { K.put(f.sh[0].p, m); q.closePath(); q.fill(); });
    K.cvet(par ? 1 : .9, 1, par ? .35 : .12); K.put(f.sh[0].p, m); q.closePath(); q.stroke();
  });
  q.restore();
  K.cvet(.95, .12); K.lin(P.meshok, vm); K.lin(P.prorez, vm);
  // пар: волнистые струйки поднимаются от плеч и тают
  const pr = ot(t, 3, 1.4); for (let j = 0; j < 3 && pr > 0; j++) for (let i = 0; i < 34; i++) {
    const v = (i / 34 + T * .16 + j * .31) % 1, a = sin(PI * v) * pr; if (a < .22 || sl(i, j) > .35 + .65 * a) continue;
    K.cvet(.35 + .6 * a, 0, .1); K.tochka(34 + j * 27 + 8 * sin(v * 9 + T * .9 + j * 2) * (.4 + v), 112 - j * 8 - v * 98, .6 * K.tch);
  }
  K.cvet(1, .25); K.lin(P.podpis, ug(818, 907, 215, 280, .655), ot(t, 3.2, 1.9));
  K.cvet(1, .5, .15); const st = max(0, sin(T * 2.4)) * 5; K.lin(P.strelka, ug(727, 911, 232 - st, 228 - st * .8, .76), ot(t, 5, .5));
}

// 3. Из формулы вырастают оси, точка ведёт кривую, потом она бьётся.
function krivaya(K, P, t, T, D) {
  const X0 = 230, Y0 = 322, U = 122, ST = 4.6, bj = t > ST ? stuk(T) : 0, zam = ot(t, 1.9, 2.6);
  K.cvet(1, .3 + .2 * bj, .15 * bj); K.lin(P.formula, ug(755, 22, 12, 10, 1.12));
  K.cvet(.62, 0); const o = ss(0, 1, ot(t, .25, .8)); if (o > 0) { K.otr(X0 - 198 * o, Y0 - 2 * o, X0 + 198 * o, Y0 + 2 * o); K.otr(X0 + 1.5 * o, Y0 - 1.72 * U * o, X0 - 1.5 * o, Y0 + 1.24 * U * o); }
  for (let i = -16; i <= 17; i++) {
    const v = pruzh(ot(t, .85 + abs(i) * .04, .5)); if (!i || v <= 0) continue; const d = (i % 5 ? 4 : 7.5) * v;
    if (abs(i) < 16) K.otr(X0 + i * U / 10, Y0 + i * .12 - d, X0 + i * U / 10 + .6, Y0 + i * .12 + d);
    if (i > -13) K.otr(X0 - d, Y0 - i * U / 10 + .5, X0 + d, Y0 - i * U / 10 - .5);
  }
  K.cvet(.85, .1);
  [['-1,0', X0 - U - 4, Y0 + 20], ['-0,5', X0 - U / 2 - 1, Y0 - 19], ['0,5', X0 + U / 2, Y0 - 18], ['1,0', X0 + U, Y0 + 22], ['0,5', X0 + 29, Y0 - U / 2 - 2], ['1,0', X0 + 29, Y0 - U + 5], ['1,5', X0 + 29, Y0 - 1.5 * U - 7], ['-0,5', X0 - 31, Y0 + U * .37], ['-1,0', X0 - 34, Y0 + U + 1]]
    .forEach(([str, x, y], i) => { if (t > 1.3 + i * .08) chislo(K, D[0], str, x, y, 18, 13); });
  K.lin(P.osY, sr(P.osY, X0 - 20, Y0 - 1.66 * U, .5), ot(t, 1.2, .3)); K.lin(P.osX, sr(P.osX, X0 + 208, Y0 + 24, .56), ot(t, 1.3, .3));
  // x = sin a, y = cos a + кубический корень из x²
  const f = (a) => { const x = sin(a); return [x, cos(a) + cbrt(x * x)]; }, N = 260;
  const krug = (raz, dolya) => { K.q.beginPath(); for (let i = 0; i <= N * dolya; i++) { const [x, y] = f(2 * PI * i / N), X = X0 + x * U * raz, Y = Y0 - .25 * U - (y - .25) * U * raz; i ? K.q.lineTo(X, Y) : K.q.moveTo(X, Y); } K.q.stroke(); };
  if (zam > 0) {
    const k = ss(0, 1, zam), gor = ot(t, ST - .1, .4);
    if (t > ST) { const v = ((T - .12) % 1.15 + 1.15) % 1.15 / .8; if (v < 1) { K.cvet(.75 * (1 - v), 1, 0); if (1 - v > .3) krug(1 + .16 * v + .03, 1); } }
    K.cvet(1, gor, .1 + .25 * gor + .4 * bj); K.tolsh(1 + .75 * gor); krug(1 + .045 * bj, k); K.tolsh();
    if (zam < 1) {
      const a = 2 * PI * k; for (let i = 1; i < 16; i++) { const [x, y] = f(a - i * .022); K.cvet(1 - i / 17, .5, .5 * (1 - i / 16)); K.tochka(X0 + x * U + (sl(i, floor(T * 20)) - .5) * i * .9, Y0 - y * U + (sl(i, floor(T * 20) + 5) - .5) * i * .9, .8 * K.tch); }
      const [x, y] = f(a); K.cvet(1, .5, 1); K.krug(X0 + x * U, Y0 - y * U, 2.1 * K.tch);
    }
    iskry(K, X0, Y0 - U, ot(t, ST - .1, .7), 26, 90, 1, 1);
  }
  [[36, 170, 1], [424, 178, 2], [60, 404, 5], [404, 412, 4], [118, 452, 7], [346, 456, 8], [30, 288, 3], [434, 268, 6]].forEach(([x, y, j], i) => {
    const v = pruzh(ot(t, ST + .2 + i * .09, .5)); if (v > 0) { K.cvet(.45 + .4 * max(0, sin(T * 2.3 + i * 2.4)), .15); K.lin(P['z' + j], sr(P['z' + j], x, y, .42 * v)); }
  });
}

// 4. Два кусочка порознь косятся, съезжаются, щёлкают и улыбаются.
function pazly(K, P, t, T) {
  const s = .4, q = K.q, sj = ss(0, 1, ot(t, 1.35, 1)), SCH = 2.35, sch = t > SCH ? exp(-(t - SCH) * 5) * sin((t - SCH) * 26) : 0, vm = t > 3 ? sin(T * 1.5) : 0;
  const hod = sj > 0 && sj < 1 ? abs(sin(sj * PI * 3)) * 7 : 0, zhdut = t > .3 ? 0 : 1;
  const dl = -58 * (1 - sj) + sch * 3, dp = 26 * (1 - sj) - sch * 3, pov = (st) => .02 * vm + (1 - sj) * .05 * st * sin(T * 1.8 + st);
  const mk = (dx, st, X, Y) => { const a = pov(st), c = cos(a), n = sin(a), cx = 8 + X * s, cy = 46 + (Y - 118) * s; return (x, y) => { const u = (x - X) * s, v = (y - Y) * s; return [cx + dx + u * c - v * n, cy - hod - 2 * abs(vm) + u * n + v * c]; }; };
  const mL = mk(dl, -1, 555, 450), mP = mk(dp, 1, 555, 450);
  const schast = ot(t, SCH + .1, .45), zol = t > SCH ? exp(-(t - SCH) * 2.2) : 0;
  K.cvet(1, .1 + .4 * zol, .1 + .7 * zol); K.lin(P.lev, mL); K.otr(...mL(2, 437), ...mL(-160, 437)); K.otr(...mL(2, 521), ...mL(-160, 521)); K.lin(P.prav, mP);
  // глаза: залиты, тёмный блик смотрит туда, куда глядит кусочек
  const vz = t < .35 ? -.9 : t < 2.4 ? 1 : t < 3.4 ? .8 : sin(T * .55) > -.2 ? .9 : -.1, vv = (st) => vz * st;
  const glaz = (m, x, y, r, st, n) => {
    const [X, Y] = m(x, y), R = r * s * 1.12, o = mig(T, n, 3.6), o2 = max(.08, o * (1 - .0 * st)); K.cvet(1, .15, .25);
    if (o < .3) K.otr(X - R, Y, X, Y + 2, X + R, Y); else { K.krug(X, Y, R, R * o2); K.steret(() => K.krug(X + vv(st) * R * .42, Y - R * .3 * o2 + (zhdut ? R * .5 : 0), R * .36, R * .36 * o2)); }
    return [X, Y, R, o2];
  };
  glaz(mL, 223, 395, 30, 1, 0); glaz(mL, 475, 407, 33, 1, 0);
  for (const [x, y, r] of [[707, 397, 29], [924, 395, 31]]) { const [X, Y, R, o] = glaz(mP, x, y, r, -1, 1); for (const [a, d] of [[-.95, 1.5], [-.5, 1.6], [-.08, 1.55]]) K.otr(X + R * cos(a), Y + R * sin(a) * o, X + R * d * cos(a - .12), Y + R * d * sin(a - .12) * (.4 + .6 * o)); }
  // рот: сперва почти прямой, после щелчка - улыбка с рисунка
  const r = (ch, m, raz) => { const k = mix(-.35, 1.25, pruzh(schast)); K.cvet(1, .15 + .3 * schast, .2); K.lin(ch, (x, y) => m(ch.cx + (x - ch.cx) * raz, ch.cy + (y - ch.cy) * k * raz)); }; r(P.rotL, mL, 1.35); r(P.rotP, mP, 1.2);
  const [Sx] = mL(557, 450); iskry(K, Sx, 178, ot(t, SCH, .7), 34, 95, 2, .5);
  if (t > SCH && t < SCH + .35) { const u = (t - SCH) / .35; K.cvet(1 - u, .5, .6); for (const Y of [116, 246]) for (let i = -2; i <= 2; i++) K.otr(Sx + i * 9 * (1 + u), Y + (Y < 180 ? -1 : 1) * (6 + 14 * u), Sx + i * 14 * (1 + u), Y + (Y < 180 ? -1 : 1) * (14 + 24 * u)); }
  K.cvet(1, .3 + .2 * max(0, vm), .1); K.lin(P.podpis, (x, y) => [11 + (x - 459) * .622, 318 + (y - 791) * .62 + 1.6 * sin(T * 2 - x * .012)], ot(t, 2.9, 2));
  const z = ot(t, 3.6, 2), vol = (x) => 1.5 * sin(T * 1.1 + x * .03); K.cvet(.6, 0);
  K.lin(P.uz0, (x, y) => [x * .36, y * .36 + vol(x)], z); K.lin(P.uz1, (x, y) => [x * .36, y * .36 + vol(x)], z); K.lin(P.uz2, (x, y) => [460 - (1280 - x) * .36, y * .36 + vol(x)], z);
  K.lin(P.uz3, (x, y) => [10 + (x - 278) * .5, 440 - (1028 - y) * .33 + vol(x)], z);
  q.save(); q.beginPath(); q.rect(330, 402, 130, 40); q.clip(); K.lin(P.uz4, (x, y) => [460 - (1280 - x) * .42, 440 - (1028 - y) * .33 + vol(x)], z); q.restore();
}

// 5. Привидение качается и говорит, надпись переворачивается и читается иначе.
function prividenie(K, P, t, T) {
  const s = .5, q = K.q, plyv = 5 * sin(T * 1.3), kol = (y) => ((y - 440) / 480) ** 1.4;
  const m = (x, y) => { const k = kol(max(440, y)); return [10 + (x - 80 + 15 * k * sin(T * 1.9 - y * .009)) * s, 224 + plyv + (y - 440 + (y > 840 ? 7 * sin(T * 3.1 + x * .06) : 0)) * s]; };
  const govorit = t > 1.1 && t < 2.8;
  K.cvet(1, .08, .1); K.lin(P.telo, m); K.cvet(.6, 0); for (const { p } of P.pyat.sh) { const [x, y] = m(p[0], p[1]); K.tochka(x, y, .74 * K.tch); }
  // глаза: веки с рисунка, зрачок-колечко ходит под ними
  const o = mig(T, 2, 4.4), vzgl = t > .4 && t < 3 ? .8 : t < 3.8 ? .9 * cos(T * .7) : -.2, vv = t > 3 && t < 5.4 ? -9 : 0;
  for (const [v, x, y] of [[P.vekoL, 205, 571], [P.vekoP, 312, 583]]) {
    const niz = v.bb[3] - 8, mv = (a, b) => m(a, niz - (niz - b) * (b < niz ? max(.08, o) : 1));
    K.steret(() => { K.put(v.sh[0].p, m); q.closePath(); q.fill(); });
    if (o > .35) { q.save(); K.put(v.sh[0].p, mv); q.closePath(); q.clip(); const [X, Y] = m(x + 11 * vzgl, y + vv * .5); K.cvet(1, .5, .6); K.krug(X, Y, 8.6); K.steret(() => K.krug(X + 1.6 * vzgl, Y, 3.6)); q.restore(); }
    K.cvet(1, .15, .1); K.lin(v, mv);
  }
  const ro = govorit ? .55 + .6 * abs(sin(T * 11)) : 1, mr = (x, y) => m(240 + (x - 240) * 1.12, 668 + (y - 668) * 1.12 * ro); K.cvet(1, .3, .2); K.lin(P.rot, mr); if (ro > .7) { K.cvet(.75, .3); K.lin(P.rotV, mr); }
  // облачко привязано хвостиком ко рту
  K.cvet(.85, .05); K.lin(P.oblako, (x, y) => { const w = 1 - ss(338, 470, x), [gx, gy] = m(345, 585); return [mix(140, gx, w) + (x - 343) * .42, mix(294, gy, w) + (y - 583) * .5 + (1 - w) * 2 * sin(T * 1.1)]; }, ot(t, .3, .9));
  K.cvet(1, .4, .15); K.lin(P.repl, (x, y) => [305 + (x - 741) * .545, 246 + (y - 500) * .66 + 2 * sin(T * 1.1)], ot(t, 1.1, 1.6));
  // приписка: стрелки крутятся
  const zm = ug(602, 260, 232, 118, .63), kk = ot(t, 2.7, .9); K.cvet(.95, .1); K.lin(P.zap, zm, kk); if (kk >= 1) K.lin(P.zapK, zm);
  if (kk > .8) { const [X, Y] = zm(891, 315), a = t > 3.5 ? T * 2.2 : 0, c = P.krug; K.cvet(1, .5, .3); K.lin(c, (x, y) => { const u = (x - c.cx) * .6, v = (y - c.cy) * .6; return [X + u * cos(a) - v * sin(a), Y + u * sin(a) + v * cos(a)]; }); K.lin(P.strel, sr(P.strel, 372, 109 - 3 * abs(sin(T * 3)), .63)); }
  // надпись: знаки поворачиваются вместе, восклицательный остаётся справа
  const PV = 4, v = t > PV ? 1 - exp(-4.2 * (t - PV)) * cos(5.2 * (t - PV)) : 0, a = PI * v + (t > 6 ? .035 * sin(T * 1.4) : 0), c = cos(a), n = sin(a), gor = ss(0, .5, t - PV - .55), pu = gor * .5 * stuk(T);
  const mg = (x, y) => { const u = (x - 431) * .62 * (1 + .04 * pu), w = (y - 154) * .62 * (1 + .04 * pu); return [168 + u * c - w * n, 60 + u * n + w * c]; };
  K.cvet(1, mix(.2, 1, gor), .1 + .3 * gor + .4 * pu); K.tolsh(1 + .6 * gor); for (let i = 0; i < 5; i++) K.lin(P['g' + i], mg);
  const pg = 14 * max(0, sin(PI * ot(t, PV + .5, .4))); K.lin(P.g5, (x, y) => [168 + (x - 431) * .62 + 10, 60 - pg + (y - 154) * .62]); K.tolsh();
  iskry(K, 168, 60, ot(t, PV + .55, .8), 30, 150, 4, 1);
  K.cvet(.5, 0); const z = ot(t, 1.6, 2.4);
  [['k0', 414, 40, .62], ['k2', 412, 398, .5], ['k3', 262, 418, .5], ['v3', 84, 146, .55], ['v4', 74, 184, .5], ['v5', 430, 330, .42], ['v6', 336, 352, .55], ['v7', 356, 444, .5], ['v2', 408, 92, .6]].forEach(([k, x, y, r], i) => K.lin(P[k], sr(P[k], x + 3 * sin(T * .6 + i), y + 3 * cos(T * .5 + 2 * i), r), z));
}

// 6. Динозаврик идёт, останавливается, поворачивает голову к зрителю.
function drakosha(K, P, t, T) {
  const s = .5, idet = 1 - ss(2.9, 3.2, t), hod = -64 * (1 - ot(t, .2, 2.9)), sh = t > .2 ? t * 7.6 : 0, zh = t > 7 ? T : 0, cik = (T % 9) / 9;
  const pov = max(0, min(1, ss(3.55, 4, t) - (t > 9 ? ss(.05, .1, cik) - ss(.42, .47, cik) : 0)));   // 0 - боком, как нарисован, 1 - к зрителю
  const noga = (x) => x < 128 ? 0 : x < 200 ? PI : x < 378 ? null : x < 437 ? PI : x < 500 ? 0 : null;
  const xv = .2 * sin(T * 4.2) * (.5 + .5 * idet) + .08 * sin(T * 1.7), kiv = -.05 * sin(sh) * idet - .10 * sin(PI * ot(t, 4.1, .5)) + .03 * sin(T * 1.3);
  const m0 = (x, y) => {
    let X = x, Y = y;
    if (y > 650) { const f = noga(x), k = ss(660, 740, y); if (f !== null) { X += 20 * sin(sh + f) * k * idet; Y -= 16 * max(0, cos(sh + f)) * k * idet; } }
    const w = ss(190, 70, x) * ss(590, 500, y); if (w > 0) { const a = xv * w, u = X - 160, v = Y - 510; X = 160 + u * cos(a) - v * sin(a); Y = 510 + u * sin(a) + v * cos(a); }
    const g = ss(400, 250, y) * ss(430, 520, x); if (g > 0) { const a = kiv * g, u = X - 520, v = Y - 380; X = 520 + u * cos(a) - v * sin(a); Y = 380 + u * sin(a) + v * cos(a); }
    if (y < 650) Y += 4 * abs(sin(sh)) * idet - 2.5 * sin(T * 1.9) * (1 - idet) * ss(650, 420, y);   // шаг и дыхание
    return [X, Y];
  };
  const m = (x, y) => { const [X, Y] = m0(x, y); return [16 + hod + (X - 57) * s, 138 + (Y - 145) * s]; };
  K.cvet(1, .12, .1); K.lin(P.telo, m);
  // глаз и рот переезжают по голове, из-за края выходит второй глаз
  const o = max(.1, mig(T, 3, 3.9)), glaz = (x, y, r) => { const [X, Y] = m(x, y); K.cvet(1, .2, .4); if (o < .3) K.otr(X - r, Y, X + r, Y); else { K.krug(X, Y, r, r * .86 * o); K.steret(() => K.krug(X + r * .3, Y - r * .28, r * .3)); } };
  glaz(mix(664, 610, pov), 214, 9.2); if (pov > .15) glaz(mix(738, 694, pov), 216, 9.2 * ss(.15, .7, pov));
  K.cvet(1, .25, .2); if (pov < .5) K.lin(P.rot, (x, y) => m(x - 60 * pov, y)); else { K.q.beginPath(); for (let i = -6; i <= 6; i++) { const [X, Y] = m(654 + i * 4.6 * pov, 262 - i * i * .36); i > -6 ? K.q.lineTo(X, Y) : K.q.moveTo(X, Y); } K.q.stroke(); }
  // подпись на рисунке наклонная: здесь почти выпрямлена, чтобы стать крупнее
  const a = .30, c = cos(a), n = sin(a), pd = P.podpis; K.cvet(1, .2, .05);
  K.lin(pd, (x, y) => { const u = (x - pd.cx) * .84, v = (y - pd.cy) * .84; return [222 + u * c - v * n, 58 + u * n + v * c]; }, ot(t, .4, 2.3));
  K.cvet(.95, .4, .1); const sk = 4 * max(0, sin(T * 2.6)); K.lin(P.strelka, ug(260, 291, 42 + sk * .6, 128 + sk * .5, .84), ot(t, 2.7, .3));
  const nk = pruzh(ot(t, 4.15, .9) * 1.2); if (nk > 0) { K.cvet(1, .5, .35); K.lin(P.no, sr(P.no, 406, 180, .64 * nk)); }
  K.cvet(1, .3, .1); K.lin(P.ty, (x, y) => [245 + (x - 749) * .735, 262 + (y - 271 + (x - 749) * .1) * .8 + 1.4 * sin(T * 2 - x * .03)], ot(t, 4.8, 1.1));
  const sk2 = pruzh(ot(t, 6, .9) * 1.2); if (sk2 > 0) { const b = stuk(T); K.cvet(1, 1, .4 + .5 * b); K.tolsh(1.75); K.lin(P.serdce, sr(P.serdce, 350, 384, 1.75 * sk2 * (1 + .07 * b), -.1)); K.tolsh(); iskry(K, 350, 384, ot(t, 6, .7), 24, 90, 6, 1); }
}
