import { RIS_BASH, sKartami, KARTY_BASH } from './bashnya.js';
import { ISKRA } from './iskra.js';
import { sozdatMuzyku } from './muzyka.js';
import { NADPIS, sozdatKamen } from './kamen.js';
import { sozdatPauzu } from './pauza.js';
import { poryadok, nomer, prochest, zapisat, steret, koncy, zapisatKonec } from './mesto.js';
import { naushniki } from './naushniki.js';
// Игра «к вулкану» - первый этап. Огонёк бежит к вулкану, глаз сайта с башни ищет его пятном света
// и бьёт ударной волной; камни заслоняют от волны, трава прячет от взгляда (но горит, если бежать по ней в рост). Грузится из index.html по адресу ?igra.
// Мир рисуется в сетку знаков сайта через хук ev.draw: свой шейдер пишет в те же два слоя сцены, что и глаз,
// поэтому знаки, палитра, свечение и наборы символов (в том числе Блоки и Брайль) - общие с сайтом.
// Глаз на башне - настоящий глаз сайта: модуль переносит и уменьшает его, задаёт, куда смотреть и насколько он зол.

// ---------------------------------------------------------------------
//  Настройки: все тайминги и скорости - здесь. Любую можно задать в адресе: ?igra&zamah=0.4&volna=0.3
// ---------------------------------------------------------------------
export const NASTR = {
  zamah: 0.5,          // замах перед ударом (зрачок сужается, глаз краснеет, гул), с - в начале пути
  zamahKonec: 0.3,     // замах у вулкана, с
  zamahPerv: 0.93,     // самый первый замах за игру, с (с полётом волны - 1,1)
  volna: 0.3,          // за сколько ударная волна проходит экран, с
  otdyh: 1.6,          // пауза глаза после удара, с - в начале пути
  otdyhKonec: 0.8,     // пауза после удара у вулкана, с
  shag: 0.8,           // пауза между рывками пятна при поиске, с - в начале пути
  shagKonec: 0.45,     // то же у вулкана
  pyatno: 0.075,       // радиус пятна света (в высотах экрана)
  zamechaet: 0.2,      // сколько пятно должно продержаться на огоньке, чтобы глаз заметил, с
  ritm: 2.0,           // период ударов по ритму (цепочка у вулкана), с
  ritmKonec: 1.0,      // период у самой пещеры, с
  beg: 0.38,           // скорость бега (высот экрана в секунду)
  begPrisev: 0.16,     // скорость, если красться пригнувшись
  travaVspyh: 0.25,    // сколько можно идти по траве в рост, пока она не вспыхнет, с
  ognyaSkor: 0.30,     // скорость огня по траве (высот экрана в секунду)
  pozhar: 1.0,         // сколько глаз разглядывает пожар, прежде чем ударить по нему, с
  vozrozhdenie: 1.3,   // от гибели до нового огонька, с
  peredyshka: 1.5,     // после появления огонька глаз не ищет, с
  dlina: 15.5,           // длина пути до пещеры (в высотах экрана)
  sboj: 0.12,          // предел сбоев картинки при замахе (0 - без сбоев)
  // этап 2, паутина (pautina.js)
  ptBeg: 0.30,         // скорость огонька по нити (высот экрана в секунду)
  ptUzel: 1.6,         // сколько можно стоять на узле, пока он не прогорит, с (без паука - в 1,4 раза дольше)
  ptPauk: 0.16,        // скорость паука по целой нити
  ptPletet: 0.05,      // скорость паука там, где нить сгорела: плетёт новую
  ptSon: 3,            // через сколько пройденных нитей паук просыпается
  ptHvat: 0.065,       // с какого расстояния хватает
  // этап 2, побег от паука (pogonya.js)
  pgBeg: 0.62,         // скорость огонька вперёд (бежит сам)
  pgBok: 0.60,         // скорость вбок
  pgGap: 0.34,         // на каком расстоянии паук держится за спиной
  pgHvat: 0.13,        // с какого расстояния хватает сзади
  pgPrised: 0.50,      // сколько паук приседает перед прыжком, с (метка ещё идёт за огоньком)
  pgMetka: 0.60,       // сколько метка стоит на месте до удара, с
  pgUdar: 0.08,        // радиус удара прыжка (число пользователя 17.12)
  pgOgon: 0.60,        // сколько паук ждёт у горящей паутины, с
  // этап 3, вулкан (vulkan.js)
  vkBok: 0.55,         // скорость огонька вбок
  vkUskor: 3.0,        // разгон вбок (чем меньше, тем больше инерция)
  vkPod: 0.42,         // подъём в струе жара
  vkPad: 0.30,         // падение в холодном воздухе
  vkVys: 0.80,         // высота струи над лавой
  vkPuzyr: 1.1,        // сколько вздувается пузырь перед струёй, с
  vkStruya: 2.6,       // сколько бьёт струя, с
  vkRitm: 1.5,         // через сколько появляется новый пузырь, с
  vkLava: 0.16,        // скорость подъёма лавы
  vkLavaGorlo: 0.185,  // то же в горле
  vkKamen: 2.4,        // как часто падают камни в горле, с
  vkKamPred: 0.9,      // сколько сыплется крошка перед камнем, с
  vkKamSkor: 1.3,      // скорость камня
  vkVozr: 1.7,         // от гибели до нового огонька на отметке, с
  // глава IV, спуск по ветру (veter.js)
  veTyaga: 0.42,       // какой силы порыв подхватывает огонёк (0..1)
  veShag: 228,         // скорость по склону
  veLet: 317,          // скорость полёта вперёд с нажатием
  veGrav: 196,         // тяжесть в полёте
  // глава V, те, кто не дошёл (ugli-pravila.js)
  // бег, камни, взгляд и волна - те же, что на равнине
  ugBegun: 0.62,       // скорость зажжённого огня (высот экрана в секунду)
  ugRost: 0.14,        // как быстро отрастает отданное пламя на бегу (доля в секунду)
  ugRostKam: 0.36,     // то же за камнем
  ugDolgo: 4.6,        // сколько горит ярче тебя отданное полное пламя, с
  ugOtdat: 0.42,       // сколько надо пригибаться к углям, чтобы отдать пламя, с
};
// участки пути: у каждого своё правило. x0 - откуда начинать, если перейти сюда из панели разработчика
export const UCH = [
  { im: 'Высокие камни', x0: 0.1 },       // прячут и стоя
  { im: 'Низкие камни', x0: 4.25 },       // прячут, только если пригнуться
  { im: 'Трава', x0: 7.85 },              // прячет от взгляда, от волны - нет; побежишь в рост - загорится
  { im: 'Цепочка у вулкана', x0: 11.87 }, // глаз бьёт по ритму, камни вперемешку; x0 - за камнем: сюда ставит «Продолжить»
];
// V - высокий камень, N - низкий
const PUT = [
  [0.85, 'V'], [1.40, 'V'], [1.98, 'V'], [2.52, 'V'], [3.12, 'V'], [3.68, 'V'], [4.22, 'V'],
  [4.80, 'N'], [5.32, 'N'], [5.88, 'V'], [6.40, 'N'], [6.86, 'N'], [7.30, 'N'], [7.82, 'V'],
  [9.02, 'V'], [10.42, 'V'], [11.88, 'V'],      // 10.42 высокий: отметка посреди травы, от неё начинаешь заново
];
export const TRAVA = [[8.06, 8.86], [9.22, 10.24], [10.60, 11.68]];   // поля высокой травы
const RITM_NACH = 12.40, CEPOCHKA = 'VNVNNVV';   // первый камень цепочки (с него ритм) и камни после него до пещеры
// камни-укрытия: x, полуширина, высота (в высотах экрана), низкий ли. Раскладка одна и та же при каждом запуске.
let KAMNI = [], RITM_X = RITM_NACH;   // RITM_X - первый камень цепочки у вулкана: с него глаз бьёт по ритму
const sobratKamni = () => {
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const out = [];
  const kamen = (x, vid) => out.push(vid === 'N'
    ? [+x.toFixed(3), +(0.085 + 0.02 * r()).toFixed(3), +(0.051 + 0.005 * r()).toFixed(3), 1]
    : [+x.toFixed(3), +(0.055 + 0.03 * r()).toFixed(3), +(0.15 - 0.030 * x / NASTR.dlina + 0.015 * (r() - 0.5)).toFixed(3), 0]);
  for (const [x, vid] of PUT) kamen(x, vid);
  // у вулкана - цепочка частых камней: с её первого камня глаз бьёт по ритму (решение пользователя 17.12),
  // последний - у самого входа в пещеру; шаг - не дальше, чем огонёк пробегает между ударами
  kamen(RITM_NACH, 'V');
  const xKonec = NASTR.dlina - 0.3, n = CEPOCHKA.length;
  for (let i = 1; i <= n; i++) kamen(RITM_NACH + (xKonec - RITM_NACH) * i / n, CEPOCHKA[i - 1]);
  // Стартовое укрытие добавляем после расчёта прочих камней, чтобы не сдвигать их.
  out.unshift([0.208, 0.067, 0.255, 0]);
  return out;
};

// ---------------------------------------------------------------------
//  Трава: клетки вдоль пути. Высота 1 - в ней можно прятаться, до 0.3 - просто травинки для вида.
//  Огонь ползёт от клетки к клетке, сгоревшее остаётся стернёй.
// ---------------------------------------------------------------------
const TS = 0.02;   // ширина клетки
function sozdatTravu() {
  const n = Math.ceil((NASTR.dlina + 3) / TS);
  const T = { n, vys0: new Float32Array(n), vys: new Float32Array(n), t: new Float32Array(n), ogn: new Float32Array(n), massa: 0, centr: 0 };
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * TS;
    let v = 0.30 * Math.max(0, Math.min(1, 0.5 * Math.sin(x * 3.7) + 0.5 * Math.sin(x * 9.1 + 1.0) + 0.25 * Math.sin(x * 23.0)));
    for (const [a, b] of TRAVA) if (x > a && x < b) v = Math.max(v, Math.min(1, 0.45 + Math.min(x - a, b - x) / 0.05));
    if (x > NASTR.dlina - 0.12) v = 0;
    T.vys0[i] = v;
  }
  const kl = (x) => Math.floor(x / TS);
  T.zanovo = () => { T.vys.set(T.vys0); T.t.fill(-1); T.ogn.fill(0); T.massa = 0; };
  T.vysNa = (x) => T.vys[kl(x)] || 0;
  T.ognNa = (x) => T.ogn[kl(x)] || 0;
  T.gusto = (x) => (T.vys0[kl(x)] || 0) > 0.6 && T.vysNa(x) > 0.55 && T.ognNa(x) < 0.3;   // здесь можно спрятаться
  T.podzhech = (x) => { const i = kl(x); if (i >= 0 && i < n && T.t[i] < 0 && T.vys0[i] > 0.6) { T.t[i] = 0; return true; } return false; };
  // волна сбивает огонь на отрезке мира
  T.sbit = (a, b) => { for (let i = Math.max(0, kl(a)); i <= Math.min(n - 1, kl(b)); i++) if (T.t[i] >= 0 && T.t[i] < 1.9) T.t[i] = 1.9; };
  T.shag = (dt, x0, x1) => {
    const novye = [], d = TS / Math.max(0.02, NASTR.ognyaSkor);
    let m = 0, mx = 0;
    for (let i = 0; i < n; i++) {
      if (T.t[i] < 0) continue;
      const a = (T.t[i] += dt);
      T.ogn[i] = a < 0.2 ? a / 0.2 : a < 1.5 ? 1 : Math.max(0, 1 - (a - 1.5) / 0.8);
      T.vys[i] = T.vys0[i] * (1 - 0.90 * Math.max(0, Math.min(1, (a - 0.3) / 1.2)));
      // огонь перекидывается на соседей; за большой шаг времени - сразу на несколько клеток
      if (a > d && a < 1.7) for (let k = 1; k <= Math.min(6, Math.ceil(dt / d)); k++) novye.push(i - k, i + k);
      const x = (i + 0.5) * TS;
      if (a < 1.9 && x > x0 && x < x1) { m += T.ogn[i]; mx += T.ogn[i] * x; }   // сбитое волной (1.9) дотлевает: это уже не пожар
    }
    for (const j of novye) if (j >= 0 && j < n && T.t[j] < 0 && T.vys0[j] > 0.6) T.t[j] = 0;
    T.massa = m; if (m > 0.01) T.centr = mx / m;
  };
  T.zanovo();
  return T;
}
export const PAUT = ['Паутина', 'Паук', 'Побег'];   // этап 2: уровни pautina.js (для панели)
export const VULK = ['Вулкан', 'Горло', 'Извержение'];   // этап 3: места vulkan.js (для панели)
export const NEDOSHLI = ['Те, кто не дошёл', 'Второй разрыв', 'У башни', 'Сторожа'];
export const VETER = ['Спуск по ветру', 'Встречный ветер', 'Две струи', 'Нырок', 'Обломок'];
export const LESTNICA = ['Лестница', 'Середина', 'Верх'];   // глава VI: места lestnica.js (для панели)
export const BOJ = ['Орган', 'Клавиши', 'Взгляд', 'Цепи', 'Пепел и ветер', 'Дезинтеграция', 'Пролом'];   // глава VII: места boj.js (для панели)
export const VERSHINA = ['Подъём', 'Вид на путь', 'Злодей', 'Выбор', 'Желание', 'Полёт', 'Титры', 'Богатство', 'Власть', 'Уважение'];   // вершина: места vershina.js (для панели)
// главы по порядку для «Продолжить» (mesto.js). На вершине место не дальше выбора: после него игра почти кончена
const GLAVY = poryadok([['igra', UCH.length, 'Равнина'], ['pautina', PAUT.length, ['Паутина', 'Паук', 'Побег']], ['vulkan', VULK.length, 'Вулкан'], ['veter', VETER.length, 'Спуск по ветру'],
  ['ugli', NEDOSHLI.length, 'Те, кто не дошёл'], ['lestnica', LESTNICA.length, 'Лестница'], ['boj', BOJ.length, 'Зал с органом'], ['vershina', 4, 'Вершина']]);
// где остановились в прошлый раз: { uch, naz, ogney } для start() или null
export const sohranyonnoe = () => prochest(GLAVY);
const MAXK = 12, MAXI = 14;
// вид на время игры (решение пользователя 16.12): «Кровь», все знаки Брайлем, почти самый мелкий знак (4 - самый),
// остальное - как по умолчанию у сайта. Настройки посетителя не затираются и возвращаются при выходе.
export const VID = { palette: 'krov', glyphs: 'brail', density: 4.5, glow: 0.35, glitch: true, crt: false };

// рельеф - та же формула, что в шейдере (gH)
export const gH = (x) => 0.028 * Math.sin(1.1 * x + 0.3) + 0.016 * Math.sin(2.9 * x + 1.7) + 0.007 * Math.sin(7.3 * x);
export const kamenGeo = (r, k = 1, gH_ = gH) => ({ cx: r[0], cy: gH_(r[0]) - 0.2 * r[2], rx: r[1] * k, ry: 1.2 * r[2] * k });
// точка внутри камня или камень стоит между ней и глазом
export function skryta(px, py, ex, ey, kamni = KAMNI, gH_ = gH) {
  for (const r of kamni) {
    const g = kamenGeo(r, 0.96, gH_);
    const ax = (px - g.cx) / g.rx, ay = (py - g.cy) / g.ry;
    const C = ax * ax + ay * ay - 1;
    if (C < 0) return true;
    const dx = (ex - g.cx) / g.rx - ax, dy = (ey - g.cy) / g.ry - ay;
    const A = dx * dx + dy * dy, B = ax * dx + ay * dy, D = B * B - A * C;
    if (D <= 0) continue;
    const t = (-B - Math.sqrt(D)) / A;
    if (t > 0 && t < 1) return true;
  }
  return false;
}

// ---------------------------------------------------------------------
//  Шейдер мира: тот же формат сцены, что у глаза (o0 - яркость, оттенок, свечение; o1 - штрих или маска, накал)
// ---------------------------------------------------------------------
// башня (в размерах глаза eyeS): ярусов, полуширина низа и верхнего яруса, на сколько ниже центра глаза верх площадки.
// Низ оправы глаза - 0.66 размера, остальное до площадки - пустое место (там потом будет герой).
export const BASH = { yarusy: 6, niz: 0.68, vershina: 0.30, verh: 1.25 };
export const UNIF = ['uBash', 'uCell', 'uRes', 'uTime', 'uK', 'uSub', 'uNR', 'uCam', 'uEye', 'uR', 'uFire', 'uDust', 'uSpot', 'uWave', 'uStage', 'uLvl', 'uKadr', 'uTr', 'uTrO', 'uIsk', 'uNI', 'uNol', 'uNad'];
export const VS = `#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// Помеченные куски (//<имя ... //>) глава V заменяет своими: поле у неё рисует этот же шейдер.
// Вставка - строка или функция от прежнего куска.
export const sVstavkami = (vst) => {
  const zhdut = new Set(Object.keys(vst));
  const s = FS.replace(/\/\/<(\w+)\n([\s\S]*?)\/\/>\n/g, (vse, im, bylo) => {
    if (!zhdut.delete(im)) return bylo;
    return (typeof vst[im] === 'function' ? vst[im](bylo) : vst[im]) + '\n';
  });
  if (zhdut.size) throw new Error('нет метки в шейдере равнины: ' + [...zhdut]);
  return s;
};
const FS = `#version 300 es
precision highp float;
precision highp int;
#define PI 3.14159265
uniform vec2 uCell, uRes;
uniform float uTime, uK;
uniform int uSub, uNR;
uniform vec2 uCam;      // мир в левом нижнем углу экрана
uniform vec4 uEye;      // центр глаза (px, y вверх), размер глаза (px), окно под глаз (доля)
uniform vec4 uR[${MAXK}];      // камни: x, полуширина, высота, низкий ли
uniform vec4 uTr[64];   // трава: 128 точек по ширине экрана, в каждой - высота и огонь
uniform vec2 uTrO;      // трава: x первой точки, шаг
uniform vec4 uIsk[${MAXI}];   // искры: x, y, яркость
uniform int uNI;
uniform int uNol;       // всегда 0: граница цикла с ним не константа, и сборщик Direct3D не разворачивает цикл
uniform vec4 uFire;     // огонёк: x, y основания, яркость, присед 0..1
uniform vec4 uDust;     // гибель: x, y, сколько прошло (с; < 0 - нет), рождение 0..1
uniform vec4 uSpot;     // пятно: x, y, радиус, сила
uniform vec4 uWave;     // волна: радиус (px), сила, замах 0..1, 0
uniform vec3 uStage;    // проявление, путь, темнота пещеры
uniform vec4 uLvl;      // x пещеры; место глаза на башне: y (px, y вверх), x (px), размер (px)
uniform vec2 uNad;      // камень с надписью: x, яркость строк
uniform vec4 uKadr;     // показ башни вблизи: во сколько раз ближе, сдвиг (px), проявление башни: 0 - обычное, > 0 - снизу, < 0 - сверху
// Один выход на оба слоя: под две цели вывода ANGLE собирает шейдер второй раз, уже на первом кадре и с остановкой
// браузера секунд на десять (замер 17.12). Слои упакованы по 8 бит, раскладывает их маленький шейдер RAZBOR.
layout(location = 0) out uvec4 oP;
vec4 o0, o1;

${ISKRA}
${NADPIS}
${RIS_BASH}
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash11(i), hash11(i + 1.0), f); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
//<zemlya
float gH(float x){ return 0.028 * sin(1.1 * x + 0.3) + 0.016 * sin(2.9 * x + 1.7) + 0.007 * sin(7.3 * x); }
//>
vec2 strokeV(float th, float k){ return k * vec2(cos(2.0 * th), sin(2.0 * th)); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }

float sdRock(vec2 p, int i){
  vec4 r = uR[i];
  vec2 c = vec2(r.x, gH(r.x) - 0.2 * r.z), R = vec2(r.y, 1.2 * r.z);
  vec2 q = (p - c) / R;
  float vid = hash11(r.x * 7.7 + 0.3), zn = vid > 0.5 ? 1.0 : -1.0;
  float a = atan(q.y, q.x);
  if (r.w > 0.5){                       // низкий: плоская глыба с ровным верхом
    vec2 b = abs(q);
    float m = pow(b.x * b.x * b.x + b.y * b.y * b.y, 1.0 / 3.0);
    return (m - 1.0 - 0.03 * sin(a * 7.0 + r.x * 11.0)) * min(R.x, R.y);
  }
  if (vid > 0.62){                      // плита: прямые бока, скошенный верх
    q.y += 0.22 * q.x * (vid > 0.81 ? 1.0 : -1.0);
    vec2 b = abs(q);
    float m = pow(pow(b.x, 3.4) + pow(b.y, 3.4), 1.0 / 3.4);
    return (m - 1.0 - 0.03 * sin(a * 11.0 + r.x * 5.0)) * min(R.x, R.y);
  }
  if (vid > 0.30){                      // обломок: острый зубец сбоку
    float bump = 0.05 * sin(a * 5.0 + r.x * 13.0) + 0.20 * exp(-pow((a - 1.57 - 0.55 * zn) / 0.30, 2.0)) - 0.06;
    return (length(q) - 1.0 - bump) * min(R.x, R.y);
  }
  float bump = 0.07 * sin(a * 5.0 + r.x * 13.0) + 0.04 * sin(a * 9.0 + r.x * 7.0);   // валун
  return (length(q) - 1.0 - bump) * min(R.x, R.y);
}
// трава в точке x: высота 0..1 и огонь 0..1
float zhN(vec2 p){ return vn2(p * vec2(3.4, 5.2) + vec2(3.0, 9.0) + 0.35 * vn2(p * 14.0)) - 0.5; }
float zhila(vec2 p){ const float e = 0.006; float v = zhN(p); vec2 g = vec2(zhN(p + vec2(e, 0.0)) - v, zhN(p + vec2(0.0, e)) - v) / e; return abs(v) / max(length(g), 0.35); }
vec2 trT(int i){ vec4 v = uTr[i >> 1]; return (i & 1) == 0 ? v.xy : v.zw; }
vec2 tr(float x){
  float f = (x - uTrO.x) / uTrO.y;
  int i = int(floor(f));
  if (i < 0 || i > 126) return vec2(0.0);
  return mix(trT(i), trT(i + 1), fract(f));
}
// подножие вулкана у пещеры и сама пещера
// у входа склон невысокий - глаз впереди виден до конца; дальше гора встаёт стеной и заслоняет его
float wallTop(float x){ float x0 = uLvl.x;
  return gH(x) + 0.23 * smoothstep(x0 - 0.30, x0 + 0.02, x) + 0.85 * pow(smoothstep(x0 + 0.16, x0 + 1.05, x), 0.8) + 0.010 * sin(x * 37.0) * step(x0 - 0.3, x); }
float sdMouth(vec2 p){ float x0 = uLvl.x; vec2 m = (p - vec2(x0 + 0.06, gH(x0) - 0.01)) / vec2(0.095, 0.135); return (length(m) - 1.0) * 0.095; }
// камень между точкой и глазом (точка внутри камня - не в тени: это его освещённая поверхность)
bool occl(vec2 p, vec2 e){
  for (int i = 0; i < uNR; i++){
    vec4 r = uR[i];
    vec2 c = vec2(r.x, gH(r.x) - 0.2 * r.z), R = vec2(r.y, 1.2 * r.z) * 0.96;
    vec2 a = (p - c) / R, d = (e - c) / R - a;
    float A = dot(d, d), B = dot(a, d), C = dot(a, a) - 1.0;
    if (C < 0.0) continue;
    float D = B * B - A * C;
    if (D <= 0.0) continue;
    float t = (-B - sqrt(D)) / A;
    if (t > 0.0 && t < 1.0) return true;
  }
  return false;
}

// cv - яркость краски отдельно от формы (< 0 - обычно, по lum): тонкий стебель иначе рассыпается в точки или тускнеет
struct Smp { float lum; float tint; float glow; float heat; vec2 dir; float al; float cv; };

//<obyavl
//>
Smp smp(vec2 fp){
  vec2 cellId = floor(fp / uCell);
  fp = fp / uKadr.x + uKadr.yz;      // камера ближе: дальше всё считается как обычно, тонкие линии остаются в одну клетку
  vec2 ps = fp / uK;                 // экран в мировых единицах
  vec2 p = uCam + ps;                // мир
  float vw = uRes.x / uK, vh = uRes.y / uK;
  float aa = uCell.x / uK / uKadr.x; // ширина клетки в мире
  float aaG = uCell.x / uK;          // она же без приближения: по ней размеры деталей башни, чтобы вблизи она была той же
  float rev = uStage.x, prog = uStage.y, dark = uStage.z;
  float revT = clamp(rev / 0.55, 0.0, 1.0), revL = clamp((rev - 0.30) / 0.70, 0.0, 1.0);
  float landOn = step(ps.x / vw, revL * 1.25 - 0.12 + 0.10 * hash12(cellId));
  float front = landOn * (1.0 - step(ps.x / vw, revL * 1.25 - 0.17 + 0.10 * hash12(cellId)));
  float yW = p.y;

//<mas
  float mas = 1.0;
//>
  // --- небо
  float lum = 0.012 + 0.035 * clamp(1.0 - ps.y / vh, 0.0, 1.0);
  float tint = 0.35, glow = 0.0, heat = 0.0;
  vec2 dir = vec2(0.0);
  bool solid = false, surf = false, dal = true;   // dal - даль: по ней виден луч глаза
  vec2 E = uCam + uEye.xy / uK;
  {
    vec2 q = ps / mas + vec2(uCam.x * 0.02, 0.0);
    vec2 sc = floor(q / 0.045);
    float hs = hash12(sc);
    if (hs > 0.90 && ps.y > 0.25){
      vec2 sp = (sc + 0.5 + 0.6 * (vec2(hash12(sc + 1.3), hash12(sc + 2.7)) - 0.5)) * 0.045;
      float tw = 0.55 + 0.45 * sin(uTime * (0.8 + 2.5 * hs) + hs * 40.0);
      float st = (1.0 - smoothstep(aa / mas * 0.3, aa / mas * 0.9, length(q - sp))) * tw * revT;
      lum = max(lum, st * (0.25 + 0.5 * (hs - 0.9) * 10.0)); if (st > 0.05) tint = 0.6;
    }
  }
//<gory
  // --- дальние горы
  {
    float mx = ps.x + uCam.x * 0.10;
    float mt = 0.05 + 0.13 * vn(mx * 2.6) + 0.05 * vn(mx * 7.0 + 3.0);
    if (yW < mt && landOn > 0.5){ lum = 0.05 + 0.025 * vn2(vec2(mx, yW) * 30.0); tint = 0.12; solid = true;
      if (mt - yW < aa * 0.9) lum = 0.15; }
  }
//>
  // --- башня под глазом. Одна карта с воротами главы V, здесь основание скрыто туманом.
  //     Положение площадки задаёт uLvl.yzw, от покачивания глаза оно не зависит.
  float holeA = 1.0, cv = -1.0, cvL = 0.0;
  {
    vec2 es = uEye.xy / uK;
    float eS = uEye.z / uK;
    float hole = uEye.w;
    vec2 bs = vec2(uLvl.z, uLvl.y) / uK;    // место глаза на башне (без покачивания)
    float bS = uLvl.w / uK;
//<bashnya
    float baseY = -0.01 - uCam.y;           // основание за ближними холмами
    float topT = bs.y - bS * ${BASH.verh.toFixed(3)};       // верх площадки
    float len = max(topT - baseY, 0.01);
    float dx = ps.x - bs.x;
    // Та же геометрия, что в конце шествия. Низ уходит за горизонт.
    float unit = bS / 604.8;
    vec2 bp = vec2(dx,topT-ps.y)/unit + vec2(0.,-2298.);
    float d = (ps.y-baseY)/len;
    float reveal = uKadr.w>0. ? uKadr.w-d : (uKadr.w<0. ? -uKadr.w : revT)-(1.-d);
    if(reveal>=0. && ps.y>baseY && bp.y>=-2320.){
      vec4 b = bashnya(bp,aa*.5/unit,hash12(floor(fp / max(aa*uK*.5,1.))),0.,0.,0.);
      if (b.w>0.) {
        float rise=smoothstep(.0,.11,d);
        lum=mix(lum,b.x+.12*uWave.z,rise*b.w);
        tint=mix(tint,b.y,b.w); glow=b.z+.12*uWave.z; heat=.14*uWave.z;
        solid=true;dir=vec2(0.);
        if(reveal*len<aa*.7 && (uKadr.w==0.?revT:abs(uKadr.w))<.999){lum=.9;glow=.45;}
      }
      float f=vn2(bp*vec2(.004,.012)+vec2(-.21*uTime,.063*uTime));
      float ribbon=bp.y+1328.+107.*sin(bp.x*.004+uTime*.25)+150.*(f-.5);
      float wisps=exp(-pow(abs(ribbon)/119.,2.))+.72*exp(-pow(abs(ribbon-439.)/96.,2.));
      float fog=min(1.,(wisps*.66+.7*(1.-smoothstep(.0,.33,d)))*f*(1.-smoothstep(270.,913.,abs(bp.x))));
      lum=mix(lum,.35,fog);tint=mix(tint,.41,fog);
    }
//>
    // оправа вокруг глаза (когтей больше нет: глаз парит над площадкой)
    vec2 qe = (ps - es) / eS * vec2(0.80, 1.35);
    float dE = length(qe);
    float rr = dE / hole;
    float edgeR = aa / (eS * hole);
    if (revT > 0.02){
      float ang = atan(qe.y, qe.x);
      float R0 = 1.12;
      // оправа
      if (rr > 1.0 && rr < R0){
        lum = 0.12 + 0.04 * vn2(vec2(ang * 9.0, rr * 30.0)); tint = 0.85; solid = true; dir = vec2(0.0);
        heat = uWave.z * 0.6; glow = 0.25 * uWave.z;
        if (rr < 1.0 + edgeR * 1.1){ lum = 0.45 + 0.4 * uWave.z; heat = uWave.z; dir = strokeV(ang + 0.5 * PI, 0.9); }
        else if (rr > R0 - edgeR * 0.9){ lum = 0.30; dir = strokeV(ang + 0.5 * PI, 0.8); }
      }
    }
    holeA = smoothstep(hole * 0.97, hole * 1.03, dE);
  }
//<vulkan
  // --- вулкан на горизонте: растёт по мере пути
  {
    float vx = vw * (vh > vw ? 0.42 : 0.54);          // между огоньком и башней, башня - за его склоном
    float Hv = mix(0.27, 0.48, prog) * clamp(vh / vw * 0.55, 1.0, 1.2);
    float Bv = Hv * 1.55;
    float dxv = (ps.x - vx) / Bv;
    float topY = 0.03 + Hv * 0.80;
    float vtop = min(0.03 + Hv * pow(max(0.0, 1.0 - abs(dxv)), 1.45), topY);
    vtop -= 0.025 * Hv * (1.0 - smoothstep(0.0, 0.10, abs(dxv))) * step(topY - 0.001, vtop);
    if (landOn > 0.5){
      if (yW < vtop){
        float rough = vn2(vec2(ps.x * 50.0, yW * 22.0));
        lum = 0.10 + 0.05 * rough + 0.05 * step(0.85, hash12(floor(vec2(ps.x, yW) * 110.0))); tint = 0.18; solid = true; dir = vec2(0.0); heat = 0.0; glow = 0.0;
        if (vtop - yW < aa * 1.2){ lum = 0.34; float sl = (vtop > topY - 0.002) ? 0.0 : -sign(dxv) * Hv / Bv * 1.45 * pow(max(0.0, 1.0 - abs(dxv)), 0.45); dir = strokeV(atan(sl), 0.9); }
        // потоки лавы из кратера
        for (int i = 0; i < 3; i++){
          float fi = float(i);
          float sx = vx + Bv * (-0.10 + 0.10 * fi) + 0.012 * sin(yW * 30.0 + fi * 2.0) + Bv * 0.35 * (fi - 1.0) * (topY - yW) / Hv;
          float len = topY - Hv * (0.35 + 0.18 * hash11(fi + 3.0));
          float on = (1.0 - smoothstep(aa * 0.4, aa * 1.2, abs(ps.x - sx))) * step(len, yW) * step(yW, vtop);
          float fl = 0.75 + 0.25 * sin(uTime * 2.0 + yW * 40.0 + fi);
          if (on > 0.0){ lum = max(lum, 0.45 * on * fl); heat = max(heat, 0.95 * on); glow = max(glow, 0.25 * on); tint = 0.6; }
        }
        float cr = (1.0 - smoothstep(0.0, 0.025, topY - yW)) * (1.0 - smoothstep(0.08, 0.14, abs(dxv)));
        if (cr > 0.0){ lum = max(lum, 0.55 * cr); heat = max(heat, cr); glow = max(glow, 0.35 * cr); }
      } else {
        // дым над кратером и зарево
        float h = yW - topY;
        float cx = vx + h * 0.35 + 0.03 * sin(h * 6.0 - uTime * 0.6);
        float w = 0.03 + h * 0.35;
        float sm = (1.0 - smoothstep(0.2, 1.0, abs(ps.x - cx) / w)) * vn2(vec2(ps.x * 9.0 - uTime * 0.2, h * 7.0 - uTime * 0.5)) * (1.0 - smoothstep(0.0, 0.9, h));
        lum += 0.09 * sm;
        float zr = exp(-length(vec2(ps.x - vx, h * 1.6)) / 0.09) * 0.16;
        lum += zr; heat = max(heat, smoothstep(0.02, 0.10, zr)); glow += 0.3 * zr;
      }
    }
  }
//>
//<holmy
  // --- ближние холмы
  {
    float hx = ps.x + uCam.x * 0.45;
    float ht = 0.03 + 0.06 * vn(hx * 4.0) + 0.025 * vn(hx * 11.0 + 7.0);
    if (yW < ht && landOn > 0.5){ lum = 0.075 + 0.05 * step(0.82, hash12(floor(vec2(hx, yW) * 120.0))); tint = 0.14; solid = true; dir = vec2(0.0); heat = 0.0; glow = 0.0;
      if (ht - yW < aa * 0.9){ lum = 0.24; } }
  }
//>
//<tverd
  bool tverd = true;
//>
  // --- земля, пещера, подножие вулкана, камни (мир)
  if (landOn > 0.5){
    float gy = gH(p.x);
    float sg = p.y - gy;
    if (sg < 0.0 && tverd){
      float dep = -sg;
      lum = (0.085 + 0.07 * step(0.78, hash12(floor(p * vec2(110.0, 140.0)))) + 0.03 * vn2(p * 25.0)) * mix(1.0, 0.45, smoothstep(0.03, 0.30, dep));
      tint = 0.18; heat = 0.0; glow = 0.0; dir = vec2(0.0); solid = true; dal = false;
      // пласты
      float pl = fract((p.y + 0.030 * sin(p.x * 1.7) + 0.012 * sin(p.x * 5.3 + 1.0)) * 11.0);
      if (pl < 0.09 && dep > 0.03 && vn(p.x * 6.0 + floor(p.y * 11.0) * 3.7) > 0.42) lum = max(lum, 0.17);
      // жилы лавы
      float zs = smoothstep(0.05, 0.11, dep) * mix(0.10, 1.0, smoothstep(0.10, 1.0, prog)) * (0.65 + 0.35 * sin(uTime * 0.8 + p.x * 4.0 + p.y * 9.0));
      float zv = zs > 0.03 ? (1.0 - smoothstep(0.0025, 0.0065, zhila(p))) * zs : 0.0;
      if (zv > 0.02){ lum = max(lum, 0.62 * zv); heat = max(heat, 0.95 * smoothstep(0.0, 0.3, zv)); glow = max(glow, 0.30 * zv); tint = mix(tint, 0.8, zv); }
      if (sg > -aa * 1.3){
        float sl = (gH(p.x + 0.01) - gH(p.x - 0.01)) / 0.02;
        lum = 0.40; dir = strokeV(atan(sl), 1.0); surf = true;
      }
    }
//<peshera
    // пещера: внутри темно, глубоко внутри тлеет
    float dm = sdMouth(p);
    if (dm < 0.0 && p.y > gy - 0.005){
      float deep = clamp(-dm / 0.06, 0.0, 1.0);
      lum = 0.006; tint = 0.2; dir = vec2(0.0); glow = 0.0; heat = 0.0;
      float emb = exp(-length((p - vec2(uLvl.x + 0.10, gy + 0.02)) * vec2(1.0, 2.0)) / 0.03) * 0.25 * (0.8 + 0.2 * sin(uTime * 1.7));
      lum += emb * deep; heat = deep * smoothstep(0.02, 0.08, emb);
      solid = true; dal = false; holeA = 1.0;
    }
    float wt = wallTop(p.x);
    if (p.x > uLvl.x - 0.30 && p.y < wt && dm > 0.0 && p.y > gy - 0.02){
      lum = 0.10 + 0.05 * vn2(p * vec2(40.0, 60.0)) + 0.06 * step(0.85, hash12(floor(p * 90.0)));
      tint = 0.2; heat = 0.0; glow = 0.0; solid = true; dir = vec2(0.0); dal = false; holeA = 1.0;
      if (wt - p.y < aa * 1.3){ float sl = (wallTop(p.x + 0.01) - wallTop(p.x - 0.01)) / 0.02; lum = 0.42; dir = strokeV(atan(sl), 1.0); surf = true; }
      if (dm < aa * 1.2){ lum = 0.40; vec2 m = (p - vec2(uLvl.x + 0.06, gH(uLvl.x))) / vec2(0.095, 0.135); dir = strokeV(atan(m.y, m.x) + 0.5 * PI, 0.9); surf = true; }
    }
//>
  }
  // огонёк - за камнями: камень, за которым он прячется, закрывает его
  vec2 F = vec2(uFire.x, uFire.y);
  float fb = uFire.z, cr = uFire.w;
  float fh = mix(0.078, 0.036, cr), fw = mix(0.026, 0.032, cr);
//<razmer
//>
  float flameD = 1.0;
  vec4 og = vec4(0.);
  if (fb > 0.001 && landOn > 0.5){
    // Пока исчезает земля, берём огонёк в центр. Там его подхватит паутина.
    vec2 q = mix(p - F - vec2(0., fw), ps - .5 * vec2(vw,vh), dark);
    flameD = konturIskry(q, uTime, fw, fh, 0., og) / fb;
    if (flameD < 0.0){
      lum = og.x * fb; tint = og.y; heat = og.z * fb; glow = og.w * fb; dir = vec2(0.0); solid = false; surf = false; dal = false;
    }
  }
//<ogni
//>
  if (landOn > 0.5){
    for (int i = 0; i < uNR; i++){
      float d = sdRock(p, i);
      if (d < 0.0 && p.y > gH(p.x) - aa * 0.6){
        vec4 r = uR[i];
        float yy = (p.y - gH(r.x)) / max(r.z, 1e-3);
        lum = 0.15 + 0.12 * clamp(yy, 0.0, 1.0) + 0.06 * vn2(p * 70.0) + 0.05 * step(0.86, hash12(floor(p * 120.0)));
        tint = 0.28; heat = 0.0; glow = 0.0; dir = vec2(0.0); solid = true; surf = false; dal = false;
        if (d > -aa * 1.2){
          float h = 0.004;
          vec2 g = vec2(sdRock(p + vec2(h, 0.0), i) - d, sdRock(p + vec2(0.0, h), i) - d);
          lum = 0.46; dir = strokeV(atan(g.x, -g.y), 1.0); surf = true;
        }
        else if (abs(r.x - uNad.x) < 0.001){
          float b = nadpis(vec2((p.x - r.x) / r.y, yy), uTime);
          if (b > 0.0){ lum = 0.96; cvL = 0.96; cv = b * uNad.y; heat = 0.85; tint = 0.6; glow = 0.30 * b * uNad.y; }
        }
      }
    }
  }
  // --- трава: отдельные листья, качаются от ветра, расступаются у огонька и ложатся под волной
  if (landOn > 0.5){
    float sg = p.y - gH(p.x);
    if (sg > -0.010 && sg < 0.130){
      const float SP = 0.0135;
      float ib = floor(p.x / SP);
      float best = -1.0, bu = 0.0, ban = 0.0, bh = 0.0, bo = 0.0;
      for (int j = -5; j <= 5 + uNol; j++){
        float id = ib + float(j);
        float h1 = hash11(id * 1.31 + 0.7), h2 = hash11(id * 2.17 + 3.1);
        float rx = (id + 0.15 + 0.7 * h1) * SP;
        vec2 g = tr(rx);
        if (g.x < 0.06) continue;
        float H = (0.040 + 0.046 * h2) * g.x, y = p.y - gH(rx);
        if (y < -0.008 || y > H) continue;
        float u1 = clamp(y / H, 0.0, 1.0);
        float ln = 0.28 * sin(uTime * 1.1 + rx * 5.0) + 0.16 * sin(uTime * 2.7 + rx * 17.0 + h1 * 6.0) + 0.5 * (h1 - 0.5);
        if (uWave.y > 0.001){
          float dw = length(vec2(rx, gH(rx)) - E) * uK - uWave.x;      // < 0 - волна уже прошла
          ln -= 1.9 * uWave.y * (dw < 0.0 ? exp(dw / (0.40 * uRes.y)) : exp(-pow(dw / (0.05 * uRes.y), 2.0)));
        }
        float df = rx - uFire.x;
        if (uFire.z > 0.0) ln += 0.7 * sign(df) * exp(-df * df / 0.0012) * uFire.z;
        float bx = rx + ln * H * u1 * u1;
        float w = max(mix(0.0032, 0.0014, u1), aa * 0.25);
        if (abs(p.x - bx) < w && h2 > best){ best = h2; bu = u1; ban = atan(1.0, 2.0 * ln * u1); bh = H; bo = g.y; }
      }
      if (best >= 0.0){
        lum = 0.96; cvL = 0.96; cv = mix(0.06, 0.62, bu) * mix(0.45, 1.0, best); tint = 0.22 + 0.35 * (1.0 - best);
        heat = 0.0; glow = 0.0; dir = strokeV(ban, 0.9); solid = true; surf = false; dal = false;
        if (bo > 0.02){ cv = max(cv, 0.6 * bo); heat = bo; tint = 0.9; }
        else if (bh < 0.024) cv *= 0.55;                 // редкие травинки - тусклее: в них не спрячешься
      } else if (sg > 0.004 && flameD > 0.0 && tr(p.x).x > 0.5 && sg < 0.060) lum *= 0.35;   // между стеблями темно
      // пламя над горящей травой
      vec2 g = tr(p.x);
      if (g.y > 0.02 && sg > -0.004){
        // языки: у каждого столбика своя высота, она дрожит; внутри - жёлтая сердцевина и тёмные прогалы
        float yz = 0.45 + 0.55 * vn(p.x * 34.0 + 2.0 * sin(uTime * 2.3 + p.x * 9.0)) * (0.75 + 0.25 * sin(uTime * 11.0 + p.x * 60.0));
        float n1 = vn2(vec2(p.x * 80.0 + 0.6 * sin(uTime * 4.0 + p.y * 50.0), p.y * 42.0 - uTime * 5.5));
        float hy = sg / (0.105 * g.y * yz);                    // 0 у земли, 1 - кончик языка
        float v = 1.0 - hy - 0.45 * n1 * smoothstep(0.0, 0.6, hy);
        if (v > 0.0){
          float yadro = clamp(v * 1.5 - 0.35 * n1, 0.0, 1.0);
          cv = -1.0; lum = mix(0.30, 0.98, yadro) * mix(1.0, 0.55, smoothstep(0.45, 0.75, n1)); heat = mix(0.45, 1.0, smoothstep(0.05, 0.45, yadro)); tint = 1.0;
          glow = 0.10 + 0.16 * yadro; dir = vec2(0.0); solid = false; surf = false; dal = false;
        }
      }
    }
    // дым от горящей травы
    float og = tr(p.x - 0.10 * max(0.0, sg)).y;
    if (og > 0.02 && sg > 0.04 && sg < 0.55){
      float dm = og * vn2(vec2(p.x * 16.0 - uTime * 0.3, p.y * 11.0 - uTime * 1.1)) * smoothstep(0.04, 0.14, sg) * (1.0 - smoothstep(0.15, 0.55, sg));
      lum += 0.16 * dm; heat = max(heat, 0.5 * dm * (1.0 - smoothstep(0.04, 0.22, sg)));
    }
  }
  // отсвет огонька на землю и камни
  if (fb > 0.001 && solid){
    float fl = exp(-length((p - F - vec2(0.0, 0.02)) * vec2(1.0, 1.4)) / 0.06) * fb * (0.85 + 0.15 * sin(uTime * 13.0));
    lum += 0.22 * fl; heat = max(heat, 0.7 * smoothstep(0.05, 0.4, fl));
  }

  // --- свет глаза: пятно, луч, волна. Камни отбрасывают тень (луч от глаза к точке).
  vec2 S = uSpot.xy;
  float wz = uWave.z;
  float pool = 0.0, beam = 0.0;
  if (uSpot.w > 0.001){
    pool = (1.0 - smoothstep(0.55, 1.0, length((p - S) / vec2(uSpot.z, uSpot.z * 0.6)))) * uSpot.w;
    vec2 SE = S - E;
    float t = clamp(dot(p - E, SE) / dot(SE, SE), 0.0, 1.0);
    float w = mix(uEye.z / uK * 0.12, uSpot.z * 0.75, t) * (1.0 + 0.6 * wz);
    beam = (1.0 - smoothstep(w * 0.35, w, length(p - E - SE * t))) * step(0.08, t) * uSpot.w;
  }
  float ring = 0.0;
  if (uWave.y > 0.001){
    float dd = length(fp - uEye.xy);
    float th = 0.030 * uRes.y;
    ring = exp(-pow((dd - uWave.x) / th, 2.0)) + (dd < uWave.x ? 0.35 * exp(-(uWave.x - dd) / (0.18 * uRes.y)) : 0.0);
    ring *= uWave.y;
  }
  if (pool + beam + ring > 0.003){
    bool sh = occl(p, E);
    if (!sh){
      if (dal && beam > 0.003){ lum += (0.24 + 0.14 * wz) * beam * (0.8 + 0.2 * sin(uTime * 9.0 - length(p - E) * 60.0)); tint = mix(tint, 0.9, beam); heat = max(heat, wz * beam * 0.9); glow += 0.12 * beam; }
      if (solid) { lum = mix(lum, 0.92, pool * 0.85); tint = mix(tint, 0.95, pool); heat = max(heat, wz * pool); glow += 0.25 * pool; }
      float rg = ring * (solid && !surf ? 0.22 : 1.0);
      lum += 0.75 * rg; glow += 0.55 * rg; tint = mix(tint, 1.0, clamp(rg, 0.0, 1.0)); heat = max(heat, 0.35 * clamp(rg, 0.0, 1.0));
    } else if (ring > 0.003) {
      lum *= 1.0 - 0.35 * clamp(ring * 2.0, 0.0, 1.0);    // тень за камнем видна, пока идёт волна
    }
  }

  // --- гибель: вспышка и пылинки, которые поднимаются и гаснут
  if (uDust.z >= 0.0 && uDust.z < 2.6 && landOn > 0.5){
    float age = uDust.z;
    vec2 D = uDust.xy;
    float fl = exp(-length(p - D - vec2(0.0, 0.03)) / 0.07) * max(0.0, 1.0 - age / 0.25);
    lum += 0.9 * fl; glow += 0.8 * fl; heat = max(heat, fl);
    if (length(p - D - vec2(0.0, 0.08 + 0.12 * age)) < 0.12 + 0.25 * age){
      for (int i = 0; i < 40 + uNol; i++){
        float fi = float(i);
        float h1 = hash11(fi * 1.37 + 0.2), h2 = hash11(fi * 2.11 + 5.0), h3 = hash11(fi * 3.7 + 9.0);
        float a = age * (0.7 + 0.6 * h3);
        vec2 pos = D + vec2(0.0, 0.035) + vec2((h1 - 0.5) * 0.22 * a + 0.025 * sin(a * 3.0 + h3 * 6.3), (0.06 + h2 * 0.12) * a + 0.07 * a * a);
        float br = pow(max(0.0, 1.0 - a / (1.3 + 0.8 * h2)), 0.7) * (0.7 + 0.3 * h3);
        float dd = length(p - pos);
        if (br > 0.0 && dd < aa * (1.1 + 0.9 * h1) * (1.0 - 0.3 * min(a, 1.5))){ lum = max(lum, br); heat = max(heat, br * 0.9); glow = max(glow, 0.5 * br); tint = 1.0; dir = vec2(0.0); }
      }
    }
  }
  // ореол огонька поверх всего (камень не гасит свечение)
  if (fb > 0.001 && flameD > 0.0 && landOn > 0.5){
    float halo = exp(-flameD / 0.035) * 0.28 * fb;
    lum += halo; heat = max(heat, 0.8 * smoothstep(0.03, 0.2, halo)); glow += 0.6 * halo;
  }
  // искры за огоньком и от пожара
  for (int i = 0; i < uNI; i++){
    vec4 k = uIsk[i];
    if (abs(p.x - k.x) < aa * 0.55 && abs(p.y - k.y) < aa * 0.55){ lum = max(lum, k.z); heat = max(heat, 0.9 * k.z); glow = max(glow, 0.55 * k.z); tint = 1.0; dir = vec2(0.0); cv = -1.0; }
  }
  // пепел: к вулкану гуще
  for (int l = 0; l < 2; l++){
    float fl = float(l);
    vec2 q = ps / mas + vec2(uCam.x * (0.25 + 0.5 * fl) + uTime * (0.018 + 0.022 * fl) + 0.02 * sin(uTime * 0.6 + ps.y * 7.0), uTime * (0.030 + 0.024 * fl));
    vec2 ac = floor(q / 0.085);
    float ha = hash12(ac + 17.0 * fl + 3.0);
    if (ha > 1.0 - mix(0.05, 0.22, prog) * revL){
      vec2 ap = (ac + 0.15 + 0.7 * vec2(hash12(ac + 5.1), hash12(ac + 8.7))) * 0.085;
      if (length(q - ap) < aa / mas * (0.45 + 0.25 * fl) && flameD > 0.0){ lum = max(lum, 0.30 + 0.20 * fl); heat = max(heat, step(0.97, fract(ha * 91.7)) * 0.9); dir = vec2(0.0); }
    }
  }
//<pered
  // передний план: тёмные бугры и стебли у самого низа кадра, бегут быстрее земли
  {
    float G0 = -uCam.y;                                  // высота земли в кадре
    float fx = ps.x + uCam.x * 1.7;
    float bug = G0 * (0.10 + 0.24 * vn(fx * 1.9) + 0.05 * vn(fx * 9.0));
    bool tem = ps.y < bug, krom = tem && bug - ps.y < aa * 1.1, steb = false;
    float uS = 0.0;
    if (!tem && ps.y < G0 * 0.78){
      float SF = 0.030, ibf = floor(fx / SF);
      for (int j = -3; j <= 3 + uNol; j++){
        float id = ibf + float(j), h1 = hash11(id * 1.73 + 2.0), h2 = hash11(id * 3.11 + 4.0);
        float rx = (id + h1) * SF;
        float gus = smoothstep(0.45, 0.62, vn(rx * 1.3 + 4.0));           // растут купами
        float y0 = G0 * (0.08 + 0.24 * vn(rx * 1.9)), H = min(G0, 0.34) * (0.22 + 0.40 * h2) * gus;
        float y = ps.y - y0;
        if (H < 0.01 || y < 0.0 || y > H) continue;
        float u1 = y / H;
        float ln = 0.10 * sin(uTime * 0.9 + rx * 3.0) + 0.35 * (h1 - 0.5);
        float w = max(mix(0.0090, 0.0016, u1), aa * 0.3);
        float d = abs(fx - rx - ln * H * u1 * u1);
        if (d < w){ tem = true; steb = true; uS = max(uS, u1); }
      }
    }
    if (tem && landOn > 0.5){
      lum = 0.0; tint = 0.5; heat = 0.0; glow = 0.0; dir = vec2(0.0); cv = -1.0;
      if (steb || krom){ lum = 0.96; cvL = 0.96; cv = steb ? mix(0.03, 0.13, uS * uS) : 0.09; }
    }
  }
//>
  // строка проявления ландшафта
  if (front > 0.5 && rev < 0.999){ lum = max(lum, 0.7); tint = 1.0; glow = 0.4; }

//<konec
//>
  // Уходит свет равнины, но не сам герой.
  if (dark > 0.0){
    lum = mix(lum, og.x, dark); glow = mix(glow, og.w, dark);
    tint = mix(tint, og.y, dark); heat = mix(heat, og.z, dark);
    if (dark > .5) cv = -1.;
  }
  Smp s;
  s.lum = clamp(lum, 0.0, 1.0); s.tint = clamp(tint, 0.0, 1.0); s.glow = clamp(glow, 0.0, 1.0); s.heat = clamp(heat, 0.0, 1.0); s.dir = dir;
  s.al = mix(holeA, 1.0, dark) * smoothstep(0.0, 0.06, rev);
  s.cv = cv < 0.0 ? -1.0 : clamp(cv * (1.0 - dark) + max(lum - cvL, 0.0), 0.0, 1.0);
  return s;
}

void mir(){
  vec2 cell = floor(gl_FragCoord.xy);
  int ns = uSub == 2 ? 8 : 4;
  float nRow = float(ns / 2);
  float sL = 0.0, sT = 0.0, wT = 0.0, sG = 0.0, sH = 0.0, sA = 0.0, sC = 0.0, nC = 0.0;
  vec2 sD = vec2(0.0);
  float sub[8];
  for (int k = 0; k < ns; k++){
    vec2 off = uSub > 0 ? vec2(float(k & 1) * 0.5 - 0.25, 0.5 - (float(k >> 1) + 0.5) / nRow)
      : (k == 0 ? vec2(-0.125, -0.375) : k == 1 ? vec2(0.375, -0.125) : k == 2 ? vec2(0.125, 0.375) : vec2(-0.375, 0.125));
    Smp s = smp((cell + 0.5 + off) * uCell);
    float w = max(s.lum, 0.02);
    sL += s.lum; sT += s.tint * w; wT += w; sG += s.glow; sH += s.heat; sA += s.al; sD += s.dir;
    sub[k] = s.lum;
    if (s.cv >= 0.0){ sC += s.cv; nC += 1.0; }
  }
  float n = float(ns), al = sA / n, lum = sL / n;
  if (al < 0.004) discard;
  if (nC > 0.5) lum = mix(lum, sC / nC, min(1.0, nC * 0.5));
  o0 = vec4(clamp(lum, 0.0, 1.0), clamp(sT / max(wT, 1e-4), 0.0, 1.0), clamp(sG / n, 0.0, 1.0), al);
  if (uSub > 0){
    int rowsC = uSub == 1 ? 2 : 4, m = 0;
    ivec2 ic = ivec2(cell);
    for (int k = 0; k < 8; k++){
      if (k >= rowsC * 2) break;
      int cx = k & 1, ry = k >> 1;
      ivec2 gp = ivec2(ic.x * 2 + cx, ic.y * rowsC + (rowsC - 1 - ry));
      if (sub[k] > 0.05 + 0.85 * hash12(vec2(gp))) m |= 1 << k;
    }
    o1 = vec4(float(m) / 255.0, 0.0, clamp(sH / n, 0.0, 1.0), al);
    return;
  }
  vec2 dd = sD / n;
  float str = length(dd);
  float ang = str > 1e-4 ? 0.5 * atan(dd.y, dd.x) : 0.0;
  if (ang < 0.0) ang += PI;
  o1 = vec4(clamp(str, 0.0, 1.0), ang / PI, clamp(sH / n, 0.0, 1.0), al);
}
void main(){
  mir();
  oP = uvec4(o0 * 255.0 + 0.5) | (uvec4(o1 * 255.0 + 0.5) << 8u);
}`;
export const razborFS = (uniformy = '', perehod = '') => `#version 300 es
precision highp float;
precision highp int;
uniform highp usampler2D uP;
${uniformy}
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
void main(){
  uvec4 p = texelFetch(uP, ivec2(gl_FragCoord.xy), 0);
  ${perehod}
  if ((p.w & 255u) == 0u) discard;
  o0 = vec4(p & 255u) / 255.0;
  o1 = vec4(p >> 8u) / 255.0;
}`;

export const RAZBOR = razborFS();

// Общий для вулкана и спуска проход в RGBA16UI, затем RAZBOR в два слоя ядра.
export function sloi(gl, fs, uniforms, razbor = RAZBOR) {
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const P = (fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([v, s]) => { const o = gl.createShader(v); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    gl.linkProgram(p); return { p, sh };
  };
  const a = P(fs), b = P(razbor), S = { gl, p: a.p, raz: b.p, u: {}, gotov: false, oshibka: '', w: 0, h: 0, tex: null, fbo: null, tA: null, tB: null };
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
    if (par && ![a, b].every((x) => gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR))) return false;
    for (const x of [a, b]) if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) { S.oshibka = x.sh.map((o) => gl.getShaderInfoLog(o) || '').join(' ') + ' ' + (gl.getProgramInfoLog(x.p) || ''); return false; }
    for (const n of uniforms) S.u[n] = gl.getUniformLocation(a.p, n);
    S.uP = gl.getUniformLocation(b.p, 'uP');
    return (S.gotov = true);
  };
  return S;
}

// Сборка большого шейдера на холодном кэше - около 8 с (RTX 2060, ANGLE). Идёт в фоне: статус не спрашиваем, пока
// видеокарта не скажет «готово», иначе страница встанет. Зовут заранее: progret() - из события и в начале игры.
let sborka = null;
export function progret(gl) {
  if (sborka && sborka.gl === gl) return sborka;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const nachat = (fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([vid, src]) => {
      const o = gl.createShader(vid); gl.shaderSource(o, src); gl.compileShader(o); gl.attachShader(p, o); return o;
    });
    gl.linkProgram(p);
    return { p, sh };
  };
  const proverit = (x) => {
    if (gl.getProgramParameter(x.p, gl.LINK_STATUS)) return;
    throw new Error(x.sh.map((o) => gl.getShaderInfoLog(o) || '').join(' ') + ' ' + (gl.getProgramInfoLog(x.p) || ''));
  };
  const mir = nachat(FS), raz = nachat(RAZBOR);
  const S = { gl, p: mir.p, raz: raz.p, u: {}, gotov: false, oshibka: '', tex: null, fbo: null, w: 0, h: 0 };
  // цель под упакованный мир
  S.razmer = (w, h) => {
    if (S.w === w && S.h === h) return;
    if (S.tex) gl.deleteTexture(S.tex);
    if (!S.fbo) S.fbo = gl.createFramebuffer();
    S.tex = gl.createTexture(); S.w = w; S.h = h;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16UI, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex, 0);
  };
  // можно ли рисовать. Спрашивать каждый кадр; сборку не ждёт
  S.proveren = () => {
    if (S.gotov) return true;
    if (S.oshibka || gl.isContextLost()) return false;
    if (par && !(gl.getProgramParameter(mir.p, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(raz.p, par.COMPLETION_STATUS_KHR))) return false;
    try { proverit(mir); proverit(raz); } catch (e) { S.oshibka = String(e && e.message || e); return false; }
    for (const n of UNIF) S.u[n] = gl.getUniformLocation(mir.p, n);
    S.uP = gl.getUniformLocation(raz.p, 'uP');
    return (S.gotov = true);
  };
  gl.canvas.addEventListener('webglcontextrestored', () => { sborka = null; }, { once: true });   // видеокарту отбирали - собрать заново
  return (sborka = sKartami(gl,S,KARTY_BASH));
}

// ---------------------------------------------------------------------
//  Игра
// ---------------------------------------------------------------------
const NOLI = new Uint32Array(4);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, to, dt, rate) => v + (to - v) * (1 - Math.exp(-dt * rate));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) / 0.577; };

// iz.sobytie - игра идёт сразу после пролога события: без приглашения, глаз уже на башне, мир проявляется из темноты
// iz.uch - с какого места начать (счёт панели разработчика), iz.ogney - сколько огней уже зажжено
export async function start(G, iz = {}) {
  window.__igra?.vyhod?.();      // запустили второй раз - прежняя игра закрывается вместе с музыкой и клавишами
  const { ev, world, sound } = G;
  const q = new URLSearchParams(location.search);
  for (const k of Object.keys(NASTR)) if (q.has(k) && Number.isFinite(parseFloat(q.get(k)))) NASTR[k] = parseFloat(q.get(k));
  const opt = { bessmert: q.has('bessmert'), srazu: q.has('srazu') || !!iz.sobytie || !!iz.srazu, uch: iz.uch, put: clamp(parseFloat(q.get('put')) || 0, 0, 0.98), sobytie: !!iz.sobytie };
  KAMNI = sobratKamni();
  const TRV = sozdatTravu();
  const coarse = matchMedia('(pointer: coarse)').matches;
  const $ = (s) => document.querySelector(s);
  const bY = $('#askY'), bN = $('#askN');
  const caveX = NASTR.dlina;

  // --- состояние (для проверок - window.__igra)
  const st = {
    faza: 'priglashenie', T: 0, rev: 0, camX: 0, prog: 0, smertej: 0, opyt: { zamah: false, smert: false, ritm: false, nizkij: false, trava: false, pozhar: false, tut: -1 }, iskry: [],
    ogon: { x: 0.1, prisev: 0, zhiv: false, yark: 0, rodT: -9, smertT: -9, smertX: 0, smertY: 0, chek: 0.1, skryt: false, zaKamnem: false, vTrave: false, zhar: 0, vpravo: 0 },
    glaz: { rezhim: 'pokoj', t: 0, sx: 0.8, cel: 0.8, sled: 0, verX: 0.1, verT: 0, zamahD: 0.5, R: 0, Rmax: 1, sila: 0, prev: 0, dp: 0, vidit: false },
    vvod: { prav: false, lev: false, prisev: false, kas: new Map() },
    fin: { T: 0, temno: 0 },
    eye0: null, oshibka: '', ogney: iz.ogney,
  };
  window.__igra = { st, NASTR, KAMNI, TRV, UCH, RITM_X, gH, skryta, opt, OKNO: 0.80 };

  // музыка и громкость. Создаётся раньше обработчиков ввода: касание ползунков не должно доставаться огоньку
  const muz = sozdatMuzyku(G, st, { ritmX: RITM_X, konecX: caveX, opt, bezVhoda: () => opt.uch > 0 || opt.put > 0, scena: () => etap?.gotov ? etap.scena : null, kartin: () => lestnica.m?.KARTINY.length });
  window.__igra.muz = muz;
  // пауза: раньше камней, управления и глав - пока игра стоит, им не достаётся ни одного нажатия
  const pauza = window.__igra.pauza = sozdatPauzu(G, {
    sama: !q.has('dev'), kamen: () => kam, vyhod: () => vyhod(),
    mozhno: () => document.body.classList.contains('igra') && !ev.ask && !ev.answer && $('#zagruzka').hidden && (etap ? etap.gotov : st.mirGotov),
  });
  // камни с посланием: тоже раньше обработчиков ввода - касание камня не должно становиться бегом
  const kam = window.__igra.kam = sozdatKamen();

  // --- раскладка: масштаб мира, где глаз, где земля
  const raskl = () => {
    const { VW, VH } = G.view();
    const port = VW < VH * 0.8;
    const k = Math.min(VH, VW / 0.95);              // CSS px на единицу мира (единица - высота экрана на ПК)
    const vw = VW / k, vh = VH / k;
    const camY = -(port ? 0.40 : 0.22) * vh;   // на телефоне земля выше: внизу остаётся место под пальцы
    // 17.12: башня - впереди, за вулканом (цель игры), глаз смотрит навстречу; тень камня ложится к огоньку.
    // По мере пути башня растёт. Доля пути - по камере (она идёт плавно), поэтому глаз не прыгает при возрождении
    const anchor = port ? 0.27 : 0.38;
    const pk = clamp((st.camX + anchor * vw) / caveX, 0, 1);
    const eyeS = port ? lerp(0.125, 0.145, pk) : lerp(0.135, 0.172, pk);
    const eyeX = port ? 0.755 : Math.min(0.80 * vw, anchor * vw + 0.80);
    const eyeY = port ? lerp(0.50, 0.58, pk) : lerp(0.52, 0.595, pk);
    return { VW, VH, port, k, vw, vh, camY, anchor, eyeX, eyeY, eyeS };
  };
  let R = raskl();
  const naEkran = (x, y) => ({ x: (x - st.camX) * R.k, y: R.VH - (y - R.camY) * R.k });
  const glazMir = () => ({ x: st.camX + R.eyeX, y: R.eyeY });
  const prog = () => clamp(st.ogon.x / caveX, 0, 1);
  // --- показ башни вблизи: z - во сколько раз ближе, ox, oy - сдвиг общего кадра (css px, y вверх), rb - проявление башни.
  //     Кадр задаём местом глаза: где он на экране (доли, y вверх) и какого размера. Работает только на входе
  const kadr = { z: 1, ox: 0, oy: 0, rb: 0 };
  const glazOsn = () => [R.eyeX * R.k, (R.eyeY - R.camY) * R.k];
  const navesti = (z, sx, sy) => { const [x, y] = glazOsn(); kadr.z = z; kadr.ox = x - sx / z; kadr.oy = y - sy / z; };
  const obshij = () => { kadr.z = 1; kadr.ox = kadr.oy = kadr.rb = 0; };
  // верхушка крупно: глаз вверху кадра, под ним площадка и ярусы. otk - отъезд 0..1 к общему кадру вокруг неподвижной точки
  const KR = () => (R.port ? { z: 3.3, zn: 4.7, x: 0.5, y: 0.70, yn: 0.20 } : { z: 2.9, zn: 4.9, x: 0.5, y: 0.80, yn: 0.12 });
  const verhushka = (otk = 0) => {
    const k = KR(); navesti(k.z, k.x * R.VW, k.y * R.VH);
    if (otk <= 0) return;
    const px = kadr.ox / (1 - 1 / k.z), py = kadr.oy / (1 - 1 / k.z), z = Math.exp(Math.log(k.z) * (1 - otk));
    kadr.z = z; kadr.ox = px * (1 - 1 / z); kadr.oy = py * (1 - 1 / z);
  };
  // подъём вдоль башни: u 0 - нижние ярусы, 1 - верхушка; башня дорисовывается вверх чуть впереди камеры
  const podyom = (u, K) => {
    const k = KR(), z = Math.exp(lerp(Math.log(k.zn), Math.log(k.z), u)), vis = R.vh / z;
    const niz = k.yn, verh = R.eyeY - (k.y - 0.5) * R.vh / k.z, yc = lerp(niz, verh, u);      // середина кадра в мире
    navesti(z, k.x * R.VW, (0.5 + (R.eyeY - yc) / vis) * R.VH);
    const len = R.eyeY - BASH.verh * R.eyeS + 0.01;
    kadr.rb = clamp((yc + lerp(0.22, 0.5, u) * vis + 0.01) / len * ease(clamp(K / 1.1, 0, 1)), 0.001, 1);
  };
  const poPuti = (a, b) => lerp(a, b, prog());

  // --- звук (если включён кнопкой ♪)
  const zv = {
    ok: () => sound.on && sound.ctx?.state === 'running',      // часы звука стоят - звуки не копим: проснувшись, они ударили бы все разом
    shum(dur, f0, f1, g, type = 'lowpass', q = 0.8) {
      if (!this.ok()) return;
      const c = sound.ctx, t0 = c.currentTime;
      const src = c.createBufferSource(); src.buffer = sound.noise;
      const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      const a = c.createGain(); a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g, t0 + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(a); a.connect(sound.master); a.connect(sound.verb);
      src.start(t0, Math.random() * 1.2); src.stop(t0 + dur + 0.05);
    },
    ton(f0, f1, dur, g, type = 'sine') {
      if (!this.ok()) return;
      const c = sound.ctx, t0 = c.currentTime;
      const o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      const a = c.createGain(); a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g, t0 + Math.min(0.05, dur * 0.3)); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(a); a.connect(sound.master); o.start(t0); o.stop(t0 + dur + 0.05);
    },
    zamah(d) { this.ton(70, 150, d + 0.05, 0.18, 'sawtooth'); this.ton(140, 300, d + 0.05, 0.06, 'square'); },
    udar() { this.shum(0.7, 3000, 90, 0.55); this.ton(95, 32, 0.6, 0.5); },
    smert() { this.shum(0.45, 7000, 1800, 0.22, 'highpass'); this.shum(1.2, 900, 200, 0.12, 'bandpass', 2); this.ton(600, 1800, 0.25, 0.05, 'triangle'); },
    rozhd() { this.shum(0.4, 250, 1800, 0.10, 'bandpass', 1.5); },
    shoroh(k) { this.shum(0.16 + 0.10 * Math.random(), 2600 + 1500 * Math.random(), 1500, 0.035 * k, 'bandpass', 0.9); },
    tresk(k) { this.shum(0.02 + 0.04 * Math.random(), 1800 + 3500 * Math.random(), 900, 0.10 * k * (0.4 + 0.6 * Math.random()), 'bandpass', 3); },
    vspyh() { this.shum(0.7, 300, 2400, 0.16, 'bandpass', 0.8); this.shum(0.9, 900, 160, 0.12); },
  };

  // --- подпись внизу или вверху (сетка знаков сайта)
  let podpisDo = -1;
  const podpis = (text, sek, y) => {
    ev.cap = true; ev.capY = y ?? (R.port ? 0.135 : 0.1);
    G.sayText(text, true); podpisDo = sek ? G.now() + sek : -1;
  };
  const btns = (a, b) => {
    bY.textContent = a; bN.textContent = b;
    bY.setAttribute('aria-label', a); bN.setAttribute('aria-label', b);
  };
  const otvet = (text) => new Promise((res) => {
    ev.answer = (y) => { ev.answer = null; ev.ask = false; res(y); };
    const wait = () => { if (ev.answer && !ev.ask && G.say.shown >= text.length) ev.ask = true; if (ev.answer) requestAnimationFrame(wait); };
    wait();
  });

  // --- управление: ПК - стрелки/WASD, пригнуться - ↓ / S / пробел; телефон - правая половина бежать, левая пригнуться, обе - красться
  const kl = new Set();
  window.__igra.kl = kl;
  const onKey = (e, down) => {
    if (st.faza !== 'igra') return;
    const c = e.code;
    if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Space', 'KeyD', 'KeyA', 'KeyS'].includes(c)) {
      e.preventDefault(); e.stopPropagation();
      if (down) kl.add(c); else kl.delete(c);
    }
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  const pd = (e) => {
    if (!['igra', 'vhod'].includes(st.faza) || e.target.closest('#ask,#snd,#razrab,button')) return;      // палец, поставленный в конце входа, тоже считается
    st.vvod.kas.set(e.pointerId, e.clientX > R.VW * 0.5 ? 'prav' : 'lev');
  };
  const pu = (e) => st.vvod.kas.delete(e.pointerId);
  const cm = (e) => { if (st.faza === 'igra') e.preventDefault(); };
  // M - звук: клавиши сайта в игре молчат (ev.lock)
  const zvukM = (e) => { if (e.code === 'KeyM' && ev.lock && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) document.getElementById('snd').click(); };
  const blur = () => { kl.clear(); st.vvod.kas.clear(); };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('keydown', zvukM, true);
  addEventListener('pointerdown', pd, true); addEventListener('pointerup', pu, true); addEventListener('pointercancel', pu, true);
  addEventListener('contextmenu', cm, true); addEventListener('blur', blur);
  // что игрок держит прямо сейчас: новая глава принимает это на стыке, даже если грузилась и палец за это время сменился
  const derzhu = { kl: new Set(), pal: new Map() };
  const DS = [['keydown', (e) => derzhu.kl.add(e.code)], ['keyup', (e) => derzhu.kl.delete(e.code)], ['pointerdown', (e) => { if (!e.target.closest('#ask,#snd,#razrab,#zagruzka,button')) derzhu.pal.set(e.pointerId, [e.clientX, e.clientY]); }],
    ['pointermove', (e) => { if (derzhu.pal.has(e.pointerId)) derzhu.pal.set(e.pointerId, [e.clientX, e.clientY]); }], ['pointerup', (e) => derzhu.pal.delete(e.pointerId)], ['pointercancel', (e) => derzhu.pal.delete(e.pointerId)],
    ['blur', (e) => { if (e.target === window) { derzhu.kl.clear(); derzhu.pal.clear(); } }]];
  for (const [n, f] of DS) addEventListener(n, f, true);
  // видеокарту отбирали: пока шейдеры собираются заново, игра стоит, а не идёт вслепую
  const holst = document.getElementById('c'), vernuli = () => { st.mirGotov = false; if (etap) etap.gotov = false; };
  holst?.addEventListener('webglcontextrestored', vernuli);
  let zhiva = true;
  const css = document.createElement('style');
  css.textContent = '.igra #hud,.igra #menu,.igra #panel,.igra #hint,.igra #rec{display:none!important}.igra canvas{cursor:default;touch-action:none}.igra #snd{right:12px}.igra #ask button:not(:hover,:focus-visible,:active){background:rgba(6,1,2,.90)}.igra{user-select:none;-webkit-user-select:none}';
  document.head.appendChild(css);

  // --- отрисовка (хук ev.draw ядра)
  let prog_ = null, kletka = 8;      // kletka - высота клетки сетки, css px
  const draw = (gl, I) => {
    kletka = I.ch * I.VH / I.H;
    if (etap) {
      // Не оставляем на экране нижний слой сайта, пока сцена ещё не рисует.
      if (!etap.gotov) {
        gl.clearBufferfv(gl.COLOR, 0, temno);
        gl.clearBufferfv(gl.COLOR, 1, temno);
        if (etap.sboj) return;
        const sh = etap.scena && etap.modul.m.progret(gl);
        if (!sh || !sh.proveren()) {
          // При медленной сборке сохраняем последний кадр без чтения с видеокарты.
          const p = etap.pred;
          if (p && p.w === I.cols && p.h === I.rows && gl.isTexture(p.tex)) {
            gl.useProgram(p.raz);
            gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, p.tex);
            gl.uniform1i(p.uP, 7); gl.activeTexture(gl.TEXTURE0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
          if (sh?.oshibka) sbojEtapa(etap, sh.oshibka);
          return;
        }
        ubrat(); etap.gotov = true; etap.sh = sh; etap.pred = null;
      }
      etap.scena.draw(gl, I);
      if (etap.ozhidaet) { etap.ozhidaet(); etap.ozhidaet = null; G.startGotov(); }
      const sled = etap.modul.sled;
      if (sled?.m) etap.sledGotov = sled.m.progret(gl).proveren();
      // При прямом входе через панель сначала собираем выбранную сцену, потом равнину для повтора.
      if (!st.mirGotov) st.mirGotov = progret(gl).proveren();
      return;
    }
    prog_ = progret(gl); prog_.proveren(); st.mirGotov = prog_.gotov;
    if (pautina.m && (st.faza === 'peshera' || st.faza === 'igra')) pautina.m.progret(gl).proveren();
    if (st.mirGotov || prog_.oshibka) skrytZastavku();
    else if (st.faza === 'vhod' && !gotovMir) gotovMir = G.zagruzka();
    if (prog_.oshibka) { sbojMira(prog_.oshibka); return; }
    if (st.rev <= 0.0005) return;
    if (!prog_ || !prog_.gotov) return;
    const cel = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    prog_.razmer(I.cols, I.rows);
    const u = prog_.u, d = I.W / I.VW, K = R.k * d;
    const e = G.eyes()[0];
    gl.useProgram(prog_.p); prog_.karty();
    gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform2f(u.uRes, I.W, I.H);
    gl.uniform1f(u.uTime, I.t); gl.uniform1f(u.uK, K); gl.uniform1i(u.uSub, I.sub);
    gl.uniform2f(u.uCam, st.camX, R.camY);
    const kd = st.faza === 'vhod' ? kadr : { z: 1, ox: 0, oy: 0, rb: 0 };
    gl.uniform4f(u.uKadr, kd.z, kd.ox * d, kd.oy * d, kd.rb);
    gl.uniform4f(u.uEye, e ? (e.x / kd.z + kd.ox) * d : 0, e ? ((I.VH - e.y) / kd.z + kd.oy) * d : 0, e ? e.s / kd.z * d : 1, window.__igra.OKNO);
    const vis = KAMNI.filter((r) => r[0] > st.camX - 0.3 && r[0] < st.camX + R.vw + 0.3).slice(0, MAXK);
    const RA = new Float32Array(MAXK * 4);
    vis.forEach((r, i) => { RA[i * 4] = r[0]; RA[i * 4 + 1] = r[1]; RA[i * 4 + 2] = r[2]; RA[i * 4 + 3] = r[3]; });
    gl.uniform4fv(u.uR, RA); gl.uniform1i(u.uNR, vis.length);
    // трава: 128 точек по ширине экрана с запасом
    const TA = new Float32Array(256), tx0 = Math.floor((st.camX - 0.06) / TS) * TS, tsh = Math.max(TS, Math.ceil((R.vw + 0.14) / 127 / TS * 4) / 4 * TS);
    for (let i = 0; i < 128; i++) {
      const f = (tx0 + i * tsh) / TS - 0.5, a = Math.floor(f), k = f - a;
      if (a < 0 || a + 1 >= TRV.n) continue;
      TA[i * 2] = lerp(TRV.vys[a], TRV.vys[a + 1], k); TA[i * 2 + 1] = lerp(TRV.ogn[a], TRV.ogn[a + 1], k);
    }
    gl.uniform4fv(u.uTr, TA); gl.uniform2f(u.uTrO, tx0, tsh);
    const IA = new Float32Array(MAXI * 4);
    st.iskry.forEach((k, i) => { IA[i * 4] = k.x; IA[i * 4 + 1] = k.y; IA[i * 4 + 2] = Math.max(0, 1 - k.t / k.T) * k.yark; });
    gl.uniform4fv(u.uIsk, IA); gl.uniform1i(u.uNI, st.iskry.length); gl.uniform1i(u.uNol, 0);
    const o = st.ogon;
    gl.uniform2f(u.uNad, KAMNI[0][0], uKamnya() ? 1 : 0.78);
    gl.uniform4f(u.uFire, o.x, gH(o.x), o.zhiv || st.faza === 'peshera' ? o.yark : 0, o.prisev);
    gl.uniform4f(u.uDust, o.smertX, o.smertY, o.zhiv ? -1 : I.t - o.smertT, 0);
    const g = st.glaz;
    gl.uniform4f(u.uSpot, g.sx, gH(g.sx), NASTR.pyatno * (g.rezhim === 'zamah' ? 0.8 : 1), g.svet || 0);
    const zk = g.rezhim === 'zamah' ? clamp(g.t / g.zamahD, 0, 1) : 0;
    gl.uniform4f(u.uWave, g.R * d, g.sila, zk, 0);
    gl.uniform3f(u.uStage, st.rev, prog(), st.fin.temno);
    gl.uniform4f(u.uLvl, caveX, I.H - (R.VH - (R.eyeY - R.camY) * R.k) * d, R.eyeX * R.k * d, R.eyeS * R.k * d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, prog_.fbo);
    gl.clearBufferuiv(gl.COLOR, 0, NOLI);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // раскладка по двум слоям сцены, поверх глаза
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel);
    gl.useProgram(prog_.raz);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, prog_.tex); gl.uniform1i(prog_.uP, 7); gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  };

  // --- глаз: где он и куда смотрит
  const glazNaBashne = () => {
    const e = G.eyes()[0];
    if (!e) return;
    // парит над площадкой: чуть покачивается (на игру не влияет - glazMir() берёт место без покачивания)
    const v = st.faza === 'vhod', z = v ? kadr.z : 1, ox = v ? kadr.ox : 0, oy = v ? kadr.oy : 0;
    e.x = (R.eyeX * R.k - ox) * z; e.y = R.VH - ((R.eyeY - R.camY + 0.035 * R.eyeS * Math.sin(G.now() * 1.9)) * R.k - oy) * z; e.s = R.eyeS * R.k * z;
  };
  // взгляд на точку экрана; цель подтянута к глазу, иначе радужка упирается в край (глаз маленький, цель далеко)
  const smotret = (x, y, k = 0.4) => {
    const e = G.eyes()[0];
    world.debugTarget = e ? { x: e.x + (x - e.x) * k, y: e.y + (y - e.y) * k } : { x, y };
  };

  // --- огонёк
  const rodit = (t, x) => {
    const o = st.ogon;
    Object.assign(o, { x, prisev: 0, zhiv: true, yark: 0, rodT: t, zhar: 0 });
    TRV.zanovo();   // трава снова цела - иначе после гибели прятаться было бы негде
    zv.rozhd();
    const g = st.glaz;
    Object.assign(g, { rezhim: 'otdyh', t: 0, otdyhD: NASTR.peredyshka, sila: 0, R: 0, svet: 0, naPozhar: false, na: 0 });
    g.sx = st.camX + R.eyeX - 0.16 * Math.random(); g.cel = g.sx; g.verX = x + 0.5; g.verT = 0;
  };
  const sgoret = (t) => {
    const o = st.ogon;
    o.zhiv = false; o.smertT = t; o.smertX = o.x; o.smertY = gH(o.x); st.smertej++;
    world.flash = Math.max(world.flash, 0.5);
    zv.smert();
    const vTrave = TRAVA.some(([a, b]) => o.x > a - 0.05 && o.x < b + 0.05);
    if (vTrave && !st.opyt.travaSmert) { st.opyt.travaSmert = true; podpis('Трава прячет от взгляда, но не от волны.', 4); }
    else if (!st.opyt.smert) { st.opyt.smert = true; podpis(coarse ? 'Камень гасит волну. Низкий - пригнись: левая половина.' : 'Камень гасит волну. Низкий - пригнись ↓', 4.5); }
  };
  // камень между глазом и огоньком: заслоняет и от взгляда, и от волны
  const zaKamnem = (x, prisev) => {
    // огонёк проверяется целиком, а не по оси (17.12, замечание пользователя: «за камнем, но не полностью»):
    // хоть край пламени торчит - виден. Стоя надо зайти за камень, пригнувшись хватает и его тени
    const E = glazMir(), y0 = gH(x), h = lerp(0.078, 0.036, prisev), w = lerp(0.022, 0.008, prisev), verh = lerp(1.12, 0.85, prisev);
    return skryta(x - w, y0 + 0.30 * h, E.x, E.y) && skryta(x + w, y0 + 0.30 * h, E.x, E.y) && skryta(x, y0 + verh * h, E.x, E.y);
  };
  const iskra = (x, y, vx, vy, T, yark) => { if (st.iskry.length < MAXI) st.iskry.push({ x, y, vx, vy, t: 0, T, yark }); };
  const iskryShag = (dt) => {
    for (const k of st.iskry) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 1 - 1.2 * dt; }
    st.iskry = st.iskry.filter((k) => k.t < k.T);
  };

  // первый камень - с посланием (kamen.js)
  const uKamnya = () => st.faza === 'igra' && st.ogon.zhiv && Math.abs(st.ogon.x - KAMNI[0][0]) < 0.19;
  const kamen = () => {
    if (etap) return etap.gotov && etap.scena.kamen ? etap.scena.kamen() : null;
    const [x, w, h] = KAMNI[0];
    if (st.faza !== 'igra' || x < st.camX - w || x > st.camX + R.vw + w) return null;
    const e = naEkran(x, gH(x));
    return { k: 'ravnina', x: e.x, y: e.y, w: 2 * w * R.k, h: h * R.k, ryadom: uKamnya(), stoit: !idetSejchas() };
  };
  const idetSejchas = () => ['ArrowRight', 'KeyD', 'ArrowLeft', 'KeyA'].some((c) => kl.has(c)) || [...st.vvod.kas.values()].includes('prav');
  const kamKonec = () => caveX + 0.34 - R.vw * (R.port ? 0.62 : 0.60);
  // подсказка нового правила - когда оно понадобилось, по одному разу
  const uchastok = (x = st.ogon.x) => { let n = 0; UCH.forEach((u, i) => { if (x >= u.x0) n = i; }); return n; };
  const podskazki = () => {
    const o = st.ogon, op = st.opyt;
    if (!o.zhiv) return;
    if (!op.nizkij && o.x > 4.34 && o.x < 7.2) { op.nizkij = true; podpis(coarse ? 'Камни ниже. Пригнись - левая половина экрана.' : 'Камни ниже. Пригнись - ↓', 3.5); }
    if (!op.trava && o.x > 7.80 && o.x < 11) { op.trava = true; podpis(coarse ? 'Трава прячет от взгляда. Крадись - держи обе половины.' : 'Трава прячет от взгляда. Крадись ↓', coarse ? 5 : 4); }
  };
  // --- шаг игры
  const igraShag = (dt, t) => {
    const o = st.ogon, g = st.glaz, v = st.vvod;
    // ввод
    let prav = kl.has('ArrowRight') || kl.has('KeyD'), lev = kl.has('ArrowLeft') || kl.has('KeyA');
    let pris = kl.has('ArrowDown') || kl.has('KeyS') || kl.has('Space');
    for (const s of v.kas.values()) { if (s === 'prav') prav = true; else pris = true; }
    if (!pautina.zapros && o.x > caveX - 3) zagruzit(pautina);
    if (o.zhiv) {
      o.yark = Math.min(1, (t - o.rodT) / 0.5);
      o.prisev = approach(o.prisev, pris ? 1 : 0, dt, 14);
      const sp = pris ? NASTR.begPrisev : NASTR.beg;
      o.x += ((prav ? 1 : 0) - (lev ? 1 : 0)) * sp * dt * Math.min(1, (t - o.rodT) / 0.3);
      o.x = Math.max(-0.15, o.x);
      const idet = (prav ? 1 : 0) - (lev ? 1 : 0);
      // новая точка появления - высокий камень, до которого добежал (за низким новый огонёк сгорел бы сразу)
      for (const r of KAMNI) if (!r[3] && o.x > r[0] - 0.02 && r[0] - r[1] * 0.2 > o.chek) o.chek = r[0] - r[1] * 0.2;
      // трава: пригнувшись - не видно; в рост - скоро вспыхнет
      const gusto = TRV.gusto(o.x);
      o.zhar = gusto && o.prisev < 0.5 ? o.zhar + dt : Math.max(0, o.zhar - dt * 2);
      if (o.zhar >= NASTR.travaVspyh && TRV.podzhech(o.x)) { if (TRV.massa < 1) zv.vspyh(); }
      if (gusto && idet && t > (st.shorohT || 0)) { st.shorohT = t + (pris ? 0.30 : 0.16); zv.shoroh(pris ? 0.6 : 1); }
      // искры летят за бегущим
      if (idet && !pris && t > (st.iskraT || 0)) { st.iskraT = t + 0.07; iskra(o.x - idet * 0.012, gH(o.x) + 0.035 + 0.035 * Math.random(), -idet * 0.05 * Math.random(), 0.05 + 0.09 * Math.random(), 0.5 + 0.5 * Math.random(), 0.9); }
      if (o.x >= caveX - 0.02) { finish(t); return; }
    } else if (t - o.smertT > NASTR.vozrozhdenie) rodit(t, o.chek);
    // огонь по траве
    TRV.shag(dt, st.camX, st.camX + R.vw);
    if (TRV.massa > 0.5) {
      if (Math.random() < dt * 14) zv.tresk(Math.min(1, TRV.massa / 12));
      if (Math.random() < dt * 10) iskra(TRV.centr + (Math.random() - 0.5) * TRV.massa * TS, gH(TRV.centr) + 0.05, 0.10 * (Math.random() - 0.3), 0.10 + 0.14 * Math.random(), 0.8 + 0.6 * Math.random(), 1);
    }
    iskryShag(dt);
    // камера: у пещеры останавливается так, чтобы глаз был виден до последнего камня
    const camT = Math.min(o.x - R.anchor * R.vw, kamKonec());
    st.camX = approach(st.camX, camT, dt, 5);
    // глаз
    const p = prog();
    o.zaKamnem = o.zhiv && zaKamnem(o.x, o.prisev);
    o.vTrave = o.zhiv && o.prisev > 0.5 && TRV.gusto(o.x);
    o.skryt = o.zhiv ? o.zaKamnem || o.vTrave : true;
    g.vidit = o.zhiv && !o.skryt;
    podskazki();
    if (g.vidit) { g.verX = o.x; g.verT = 0; } else g.verT += dt;
    g.t += dt;
    // по ритму - с первого камня цепочки у вулкана (решение пользователя 17.12), до него глаз ищет
    const ritm = o.x >= RITM_X - 0.02;
    // дошёл до него - глаз сразу замахивается: дальше от камня к камню между ударами
    // пересёк черту под замахом или волной - это и есть первый удар ритма: второго без отдыха не будет
    if (ritm && o.zhiv && (g.rezhim === 'zamah' || g.rezhim === 'udar')) g.ritmNachat = true;
    if (ritm && o.zhiv && !g.ritmNachat && (g.rezhim === 'poisk' || g.rezhim === 'otdyh')) {
      g.ritmNachat = true;
      g.rezhim = 'zamah'; g.t = 0; g.zamahD = poPuti(NASTR.zamah, NASTR.zamahKonec); zv.zamah(g.zamahD);
      if (!st.opyt.ritm) { st.opyt.ritm = true; podpis('Он больше не ищет. Бьёт по ритму.', 3); }
    } else if (ritm && o.zhiv && g.rezhim === 'poisk') { g.rezhim = 'otdyh'; g.t = 0; g.otdyhD = 0.5; }
    const vis0 = st.camX + 0.02 * R.vw, vis1 = st.camX + R.eyeX - 0.06;
    // пожар отвлекает: глаз бросает искать и смотрит на огонь, потом бьёт по нему
    if (!ritm && TRV.massa > 1.5 && (g.rezhim === 'poisk' || g.rezhim === 'otdyh')) {
      g.rezhim = 'pozhar'; g.t = 0; g.na = 0;
      if (!st.opyt.pozhar) { st.opyt.pozhar = true; podpis('Он смотрит на огонь. Недолго.', 2.6); }
    }
    let rage = 0, svet = 1, cel = g.sx;
    if (g.rezhim === 'otdyh') {
      svet = 0.35; rage = 0;
      cel = g.cel;
      if (g.t > (g.otdyhD ?? NASTR.otdyh)) {
        g.t = 0;
        if (ritm && o.zhiv) {
          g.rezhim = 'zamah'; g.zamahD = poPuti(NASTR.zamah, NASTR.zamahKonec); zv.zamah(g.zamahD);
          if (!st.opyt.ritm) { st.opyt.ritm = true; podpis('Он больше не ищет. Бьёт по ритму.', 3); }
        } else { g.rezhim = 'poisk'; g.sled = 0; g.tp = 0; }
      }
    } else if (g.rezhim === 'poisk') {
      g.tp += dt;
      if (t >= g.sled) {
        // ищет вокруг того места, где видел огонёк последний раз; чем дольше не видит, тем шире
        const sig = clamp(0.65 * Math.exp(-g.tp / 6) + 0.35 * Math.min(1, g.verT / 5), 0.12, 0.9);
        g.cel = clamp(g.verX + gauss() * sig, vis0, vis1);
        g.sled = t + poPuti(NASTR.shag, NASTR.shagKonec) * (0.6 + 0.8 * Math.random());
      }
      cel = g.cel;
      g.na = o.zhiv && g.vidit && Math.abs(g.sx - o.x) < NASTR.pyatno * 0.9 ? (g.na || 0) + dt : 0;
      if (g.na >= NASTR.zamechaet) {
        g.na = 0;
        // самый первый замах длиннее: иначе волна приходит раньше, чем допечатана подпись «Заметил!»
        g.rezhim = 'zamah'; g.t = 0; g.zamahD = st.opyt.zamah ? poPuti(NASTR.zamah, NASTR.zamahKonec) : Math.max(NASTR.zamahPerv, poPuti(NASTR.zamah, NASTR.zamahKonec)); zv.zamah(g.zamahD);
        if (!st.opyt.zamah) { st.opyt.zamah = true; podpis('Заметил! Прячься за камень!', 2.5); }
      }
    } else if (g.rezhim === 'pozhar') {
      rage = 0.25; svet = 1;
      if (TRV.massa > 0.5) g.cel = clamp(TRV.centr, vis0, vis1);
      cel = g.cel;
      // сам влез под луч - заметит и тут
      g.na = g.t > 0.6 && g.vidit && Math.abs(g.sx - o.x) < NASTR.pyatno * 0.8 ? (g.na || 0) + dt : 0;
      if (g.t >= NASTR.pozhar || g.na >= NASTR.zamechaet) {
        g.naPozhar = g.na < NASTR.zamechaet;
        g.rezhim = 'zamah'; g.t = 0; g.na = 0; g.zamahD = poPuti(NASTR.zamah, NASTR.zamahKonec); zv.zamah(g.zamahD);
      }
    } else if (g.rezhim === 'zamah') {
      // сквозь камень не видит: спрятался - смотрит туда, где видел последний раз
      cel = g.naPozhar ? g.cel : o.zhiv ? (g.vidit ? o.x : g.verX) : g.sx;
      rage = clamp(g.t / g.zamahD, 0, 1);
      svet = 1;
      if (g.t >= g.zamahD) {
        const E = naEkran(glazMir().x, glazMir().y);
        g.rezhim = 'udar'; g.t = 0; g.R = 0; g.prev = 0; g.sila = 1;
        g.Rmax = Math.hypot(Math.max(E.x, R.VW - E.x), Math.max(E.y, R.VH - E.y));
        const F = naEkran(o.x, gH(o.x) + 0.03);
        g.dp = Math.hypot(F.x - E.x, F.y - E.y);
        world.flash = Math.max(world.flash, 0.25);
        zv.udar();
      }
    } else if (g.rezhim === 'udar') {
      rage = 1; svet = 0.6; cel = g.sx;
      g.prev = g.R;
      g.R = g.t / Math.max(0.05, NASTR.volna) * g.Rmax;
      g.naPozhar = false;
      // волна сбивает огонь с травы: кольцо идёт от глаза влево
      if (TRV.massa > 0) { const ex = glazMir().x; TRV.sbit(ex - g.R / R.k, ex); }
      // от волны спасает только камень, трава - нет
      if (o.zhiv && g.prev < g.dp && g.R >= g.dp && !opt.bessmert && !o.zaKamnem) sgoret(t);
      if (g.R > g.Rmax) {
        g.sila = Math.max(0, 1 - (g.R - g.Rmax) / g.Rmax * 3);
        if (g.sila <= 0) {
          g.rezhim = 'otdyh'; g.t = 0; g.R = 0;
          g.otdyhD = ritm ? Math.max(0.3, poPuti(NASTR.ritm, NASTR.ritmKonec) - poPuti(NASTR.zamah, NASTR.zamahKonec) - NASTR.volna) : poPuti(NASTR.otdyh, NASTR.otdyhKonec);
          g.cel = clamp(g.sx + gauss() * 0.3, vis0, vis1);
        }
      }
    }
    g.sx = approach(g.sx, cel, dt, g.rezhim === 'zamah' ? 10 : g.rezhim === 'poisk' ? 9 : 3);
    g.sx = clamp(g.sx, vis0 - 0.1, vis1 + 0.1);
    g.svet = approach(g.svet || 0, svet, dt, 6);
    world.rage = rage * 0.85; world.rageHold = t + 0.2;
    const S = naEkran(g.sx, gH(g.sx));
    smotret(S.x, S.y);
  };

  // Равнина переходит в пещеру, глаз теряет огонёк.
  const finish = (t) => {
    st.faza = 'peshera'; st.fin.T = 0;
    kl.clear(); st.vvod.kas.clear();
    Object.assign(st.glaz, { rezhim: 'otdyh', t: 0, sila: 0, R: 0, otdyhD: 99 });
    st.ogon.prisev = 0; st.ogon.x = Math.max(st.ogon.x, caveX - 0.02); st.ogon.zhiv = true;
    podpis('Глаз потерял тебя.', 0);
    zagruzit(pautina);
  };

  // Вход в главу: модуль -> шейдер -> первый кадр -> управление.
  const vershina = { im: 'vershina', k: 'versh', sboj: 'Вершина не загрузилась.', ot: PAUT.length + VULK.length + VETER.length + NEDOSHLI.length + LESTNICA.length + BOJ.length };
  const boj = { im: 'boj', k: 'boj', sboj: 'Зал с органом не загрузился.', ot: PAUT.length + VULK.length + VETER.length + NEDOSHLI.length + LESTNICA.length, sled: vershina };
  const lestnica = { im: 'lestnica', k: 'lestnica', sboj: 'Лестница не загрузилась.', ot: PAUT.length + VULK.length + VETER.length + NEDOSHLI.length, sled: boj };
  const ugli = { im: 'ugli', k: 'ugli', sboj: 'Поле не загрузилось.', ot: PAUT.length + VULK.length + VETER.length, sled: lestnica };
  const veter = { im: 'veter', k: 'veter', sboj: 'Спуск не загрузился.', ot: PAUT.length + VULK.length, sled: ugli };
  const vulkan = { im: 'vulkan', k: 'vulk', sboj: 'Вулкан не загрузился.', ot: PAUT.length, sled: veter };
  const pautina = { im: 'pautina', k: 'paut', sboj: 'Пещера не загрузилась.', ot: 0, sled: vulkan };
  let gotovMir = null;
  const skrytZastavku = () => { gotovMir?.(); gotovMir = null; G.startGotov(); };
  const temno = new Float32Array(4);
  let etap = null;
  const ubrat = () => { G.sayStop(); ev.cap = false; podpisDo = -1; };
  const zagruzit = (modul, srochno = false) => {
    // Один запрос и для фоновой подготовки, и для фактического перехода. Сорвался - пробуем снова, но не каждый кадр.
    if (!modul.zapros) {
      if (!srochno && performance.now() < (modul.zhdat || 0)) return Promise.resolve(null);
      const suffix = modul.povtor ? '?retry=' + modul.povtor : '';
      modul.zapros = import('./' + modul.im + '.js' + suffix).then(
        (m) => (modul.m = m), (e) => { modul.oshibka = e; modul.povtor = (modul.povtor || 0) + 1; modul.zhdat = performance.now() + 2500; modul.zapros = null; return null; });
    }
    return modul.zapros;
  };
  const snyatEtap = () => {
    if (gotovMir) { gotovMir(); gotovMir = null; }
    if (!etap) return;
    etap.ozhidaet?.();
    etap.scena?.stop();
    window.__igra[etap.modul.k] = null;
    etap = null;
  };
  const sbojEtapa = (e, err) => {
    e.sboj = true; st.oshibka = String(err);
    console.warn(e.modul.im, err);
    e.ozhidaet?.(); skrytZastavku();
    const text = e.modul.sboj;
    podpis(text, 0, 0.5); btns('Повторить', 'Выйти');
    otvet(text).then((da) => {
      if (etap !== e) return;
      if (!da) return vyhod();
      const m = e.modul;
      m.povtor = (m.povtor || 0) + 1;
      m.zapros = m.m = m.oshibka = null;
      kEtapu(e.n);
    });
  };
  let sbojM = false;
  const sbojMira = (err) => {
    if (sbojM) return; sbojM = true; st.oshibka = String(err); console.warn('игра:', err);
    const text = 'Равнина не загрузилась.';
    podpis(text, 0, 0.5); btns('Повторить', 'Выйти');
    otvet(text).then((da) => { if (!da) return vyhod(); G.sayStop(); podpisDo = -1; st.oshibka = ''; sborka = null; sbojM = false; });
  };
  const konecEtapa = () => {
    if (etap.modul.sled) return kEtapu(etap.modul.sled.ot, true);
    if (pisat) steret(); zapisano = Infinity;      // титры прошли - продолжать нечего
    const vopros = (text, da, net, f) => { podpis(text, 0, R.port ? 0.86 : 0.88); btns(da, net); otvet(text).then(f); };
    const eshche = () => vopros('Конец. Сыграть ещё раз?', 'Ещё раз', 'Выйти', (y) => y ? zanovo() : vyhod());
    // «Богатство», «Власть» и «Уважение» - свои сцены: кто выбрал Блика сразу, о них не узнает
    if (etap.modul !== vershina || koncy().length > 2) return eshche();
    vopros('Есть и другие концы. Вернуться к выбору?', 'Да', 'Нет', (y) => { if (!y) return eshche(); G.sayStop(); ev.cap = false; podpisDo = -1; zapisano = 0; kEtapu(vershina.ot + 3); });
  };
  const kEtapu = async (n, perehod = false) => {
    const modul = n < vulkan.ot ? pautina : n < veter.ot ? vulkan : n < ugli.ot ? veter : n < lestnica.ot ? ugli : n < boj.ot ? lestnica : n < vershina.ot ? boj : vershina;
    const uroven = n - modul.ot;
    if (etap?.modul === modul && etap.gotov) { etap.scena.naUroven(uroven); return; }
    const krater = perehod && modul === veter ? etap.scena.krater() : null;
    const sklon = perehod && modul === ugli ? {sh:etap.sh,vid:etap.scena.vid,...etap.scena.D.o} : null;
    const pred = perehod ? (etap?.sh ?? prog_) : null;
    if (etap?.modul === ugli && etap.scena) st.ogney = etap.scena.D.og.length;      // сколько огней зажёг: столько их видно с вершины
    snyatEtap(); ubrat(); ev.lock = true;
    const e = { modul, n, pred, ozhidaet: G.zagruzka(), gotov: false };
    etap = e;
    st.faza = modul.im; st.oshibka = ''; kl.clear(); st.vvod.kas.clear(); st.iskry = [];
    if (modul.sled) zagruzit(modul.sled);
    const m = modul.m || await zagruzit(modul, true) || await zagruzit(modul, true);
    if (etap !== e) return;   // за время загрузки уже выбрали другой участок
    if (!m) return sbojEtapa(e, modul.oshibka);
    try {
      e.scena = window.__igra[modul.k] = m.sozdat(G, { N: NASTR, opt, zv, muz, uroven, perehod, derzhu: perehod ? () => ({ kl: [...derzhu.kl], pal: [...derzhu.pal].map(([i, p]) => [i, ...p]) }) : null, krater, sklon, ogney: st.ogney, sledGotov: () => !!e.sledGotov, podpis, ubrat, konec: konecEtapa, koncy });
    } catch (err) { sbojEtapa(e, err); }
  };
  const finShag = (dt, t) => {
    const f = st.fin, o = st.ogon, g = st.glaz;
    f.T += dt;
    o.x = caveX - 0.02 + 0.48 * (1 - Math.exp(-1.3 * f.T));
    o.yark = 1;
    if (f.T < 1.15 && t > (st.iskraT || 0)) {
      st.iskraT = t + .075; iskra(o.x - .02, gH(o.x) + .038, -.075, .05, .38, .85);
    }
    // глаз мечется: пятно скачет по всему экрану
    st.camX = approach(st.camX, o.x - .5 * R.vw, dt, 2.4);
    iskryShag(dt);
    if (t >= g.sled) { g.cel = st.camX + 0.05 + Math.random() * (R.eyeX - 0.2); g.sled = t + 0.25 + Math.random() * 0.3; }
    g.sx = approach(g.sx, g.cel, dt, 12); g.svet = approach(g.svet || 0, 1 - f.temno, dt, 4);
    world.rage = 0.3 * (1 - f.temno);
    const S = naEkran(g.sx, gH(g.sx)); smotret(S.x, S.y);
    f.temno = ease(clamp((f.T - .68) / 1.52, 0, 1));
    if (f.T >= 2.2) kEtapu(0, true);
  };

  // --- вход: глаз загорается, улетает вдаль, под ним проявляются башня и ландшафт
  const vhodShag = (dt, t) => {
    const e = G.eyes()[0];
    // мир ещё собирается: вход стоит на месте (после пролога злодей успевает договорить в темноте)
    if (!st.mirGotov && (opt.sobytie || st.T >= 0.5)) return;
    const T = (st.T += dt);
    // Разгораемся во время отъезда камеры, до передачи управления.
    const og = st.ogon;
    if (og.zhiv) {
      og.yark = ease(clamp((t - og.rodT) / .56, 0, 1));
      if (og.yark < .95 && t > (st.iskraT || 0)) {
        st.iskraT = t + .043;
        iskra(og.x + (Math.random() - .5) * .075, gH(og.x) + .006, -.018, .06 + Math.random() * .11, .48, .85);
      }
      iskryShag(dt);
    }
    if (st.mirGotov && st.gotovT == null) st.gotovT = T;
    const gT = st.gotovT ?? Infinity;
    if (opt.sobytie) {   // после пролога: глаз уже на башне, мир проявляется, злодей договаривает, огонёк загорается
      // 17.12: башню сначала видно вблизи - камера идёт вдоль неё вверх, к глазу, и только потом отъезжает, открывая вулкан и дорогу
      const K = T - Math.max(0.4, gT), rr = st.rech;
      if (K < 0) { obshij(); st.rev = 0; } else {
        if (st.otk == null && K > 5.0 && (!rr || rr.konec < Infinity || rr.i >= 2)) st.otk = T;      // «Многие шли...» - уже на отъезде
        if (st.otk == null) { podyom(ease(clamp(K / 4.8, 0, 1)), K); st.rev = 0.30 * clamp(K / 0.5, 0, 1); }
        else { const o = T - st.otk; verhushka(ease(clamp(o / 3.0, 0, 1))); kadr.rb = 1; st.rev = 0.30 + 0.70 * clamp((o - 0.5) / 2.3, 0, 1); }
      }
      glazNaBashne();
      const rech = iz.rech || [], r = st.rech || (st.rech = { i: -1, sled: 1.4, konec: rech.length ? Infinity : 0 });
      if (r.konec === Infinity && T >= r.sled) {
        r.i++;
        if (r.i < rech.length) { podpis(rech[r.i], 0, R.port ? 0.86 : 0.88); r.sled = T + 1.5 + rech[r.i].length * 0.065; }
        else { G.sayStop(); ev.cap = false; r.konec = T; }
      }
      const oT = st.otk ?? Infinity;
      // вблизи глаз смотрит вниз, на зрителя; на отъезде находит огонёк
      if (T > oT + 1.0) { const S = naEkran(st.ogon.x, gH(st.ogon.x)); smotret(S.x, S.y); } else if (T > 0.6) smotret(0.5 * R.VW, 0.95 * R.VH, 0.25);
      if (T > Math.max(r.konec + 0.3, oT + 2.8) && !st.ogon.zhiv) rodit(t, st.ogon.x);
      if (T > Math.max(r.konec + 1.1, oT + 3.6)) {
        obshij(); st.faza = 'igra'; st.rev = 1; ev.lock = true;
        podpis(coarse ? 'За камнем безопасно. Держи справа, чтобы бежать.' : 'За камнем безопасно.  →  Бежать', 4.5);
      }
      return;
    }
    if (!st.eye0 && e) st.eye0 = { x: e.x, y: e.y, s: e.s };
    const e0 = st.eye0;
    if (T < 0.6) { world.surprise = 1; world.rage = 0.25 * Math.sin(T / 0.6 * Math.PI); if (e0) smotret(e0.x, e0.y + 40, 1); }
    if (!(opt.uch > 0) && !(opt.put > 0) && e && e0) {
      // глаз ещё крупный: под ним рисуется верхушка башни, постояли рядом - и отъехали
      const k = KR(), u = ease(clamp((T - 0.5) / 1.2, 0, 1)), o = clamp((T - 3.6) / 2.6, 0, 1), zg = R.eyeS * R.k;
      if (o > 0) verhushka(ease(o));
      else navesti(Math.exp(lerp(Math.log(e0.s / zg), Math.log(k.z), u)), lerp(e0.x, k.x * R.VW, u), lerp(R.VH - e0.y, k.y * R.VH, u));
      kadr.rb = -clamp((T - 0.9) / 1.7, 0.001, 1);
      glazNaBashne();
      st.rev = 0.30 * clamp((T - 0.8) / 0.4, 0, 1) + 0.70 * clamp((T - 4.1) / 2.0, 0, 1);
      if (T > 4.6) { const S = naEkran(st.ogon.x, gH(st.ogon.x)); smotret(S.x, S.y); } else if (T > 0.6) smotret(0.5 * R.VW, 0.95 * R.VH, 0.25);
      if (T > 6.0 && !st.ogon.zhiv) rodit(t, st.ogon.x);
      if (T > 6.7) {
        obshij(); st.faza = 'igra'; st.rev = 1; ev.lock = true;
        podpis(coarse ? 'За камнем безопасно. Держи справа, чтобы бежать.' : 'За камнем безопасно.  →  Бежать', 4.5);
      }
      return;
    }
    const u = ease(clamp((T - 0.5) / 1.6, 0, 1));
    if (e && e0) {
      const tx = R.eyeX * R.k, ty = R.VH - (R.eyeY - R.camY) * R.k, ts = R.eyeS * R.k;
      e.x = lerp(e0.x, tx, u); e.y = lerp(e0.y, ty, u); e.s = Math.exp(lerp(Math.log(e0.s), Math.log(ts), u));
    }
    st.rev = clamp((T - 1.1) / 2.9, 0, 1);
    if (T > 0.6) { const S = naEkran(st.ogon.x, gH(st.ogon.x)); smotret(S.x, S.y); }
    if (T > 3.6 && !st.ogon.zhiv) rodit(t, st.ogon.x);
    if (T > 4.2) {
      st.faza = 'igra'; st.rev = 1; ev.lock = true;
      podpis(coarse ? 'За камнем безопасно. Держи справа, чтобы бежать.' : 'За камнем безопасно.  →  Бежать', 4.5);
    }
  };

  const zanovo = () => {
    snyatEtap(); zapisano = 0;
    G.sayStop(); ev.cap = false;
    Object.assign(st.fin, { T: 0, temno: 0 });
    st.ogon.chek = 0.1; st.ogon.zhiv = false; st.camX = 0.1 - R.anchor * R.vw; st.glaz.ritmNachat = false; st.iskry = [];
    st.faza = 'igra'; st.rev = 1; rodit(G.now(), 0.1);
  };
  const vyhod = () => {
    if (!zhiva) return; zhiva = false;
    pauza.stop();
    for (const [n, f] of DS) removeEventListener(n, f, true); holst?.removeEventListener('webglcontextrestored', vernuli); css.remove();
    st.faza = 'vyhod'; snyatEtap(); skrytZastavku();
    muz.stop(); kam.stop();
    ev.tick = null; ev.draw = null; ev.lock = false; ev.cap = false; ev.capY = 0; ev.ask = false; ev.answer = null;
    G.sayStop(); world.debugTarget = null; world.rage = 0;
    if (G.vernut) G.vernut();   // настройки посетителя - обратно
    btns('Да', 'Нет');
    document.body.classList.remove('igra');
    removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('keydown', zvukM, true);
    removeEventListener('pointerdown', pd, true); removeEventListener('pointerup', pu, true); removeEventListener('pointercancel', pu, true);
    removeEventListener('contextmenu', cm, true); removeEventListener('blur', blur);
    dispatchEvent(new Event('resize'));   // глаз возвращается на своё место
  };
  window.__igra.vyhod = vyhod; window.__igra.zanovo = zanovo; window.__igra.uchastok = uchastok;
  // панель разработчика: перейти на участок (после участков - пещера, потом уровни паутины)
  window.__igra.kUchastku = (i) => {
    if (i > UCH.length) { G.sayStop(); ev.ask = false; ev.answer = null; ev.cap = false; podpisDo = -1; kEtapu(i - UCH.length - 1); return; }
    snyatEtap();
    const x = i < UCH.length ? UCH[i].x0 : caveX - 0.25;
    G.sayStop(); ev.ask = false; ev.answer = null; ev.cap = false; podpisDo = -1;
    Object.assign(st.fin, { T: 0, temno: 0 });
    st.glaz.ritmNachat = false; st.iskry = []; st.rev = 1;
    st.opyt.nizkij = i > 1; st.opyt.trava = i > 2; st.opyt.ritm = false; st.opyt.pozhar = i > 2;
    st.ogon.chek = x; st.camX = Math.min(x - R.anchor * R.vw, kamKonec()); R = raskl();
    st.faza = 'igra'; ev.lock = true; kl.clear(); st.vvod.kas.clear();
    rodit(G.now(), x);
    if (i >= UCH.length) finish(G.now());
  };
  // панель разработчика: ещё раз показать башню, как после пролога (без речи)
  window.__igra.pokaz = () => {
    snyatEtap(); G.sayStop(); ev.ask = false; ev.answer = null; ev.cap = false; podpisDo = -1; kl.clear(); st.vvod.kas.clear();
    Object.assign(st.fin, { T: 0, temno: 0 });
    st.glaz.ritmNachat = false; st.iskry = []; opt.sobytie = true;
    st.ogon.zhiv = false; st.ogon.yark = 0; st.ogon.smertT = -9; st.ogon.x = st.ogon.chek = 0.1; st.camX = 0.1 - R.anchor * R.vw; R = raskl();
    st.otk = st.rech = null; st.gotovT = null; st.rev = 0; st.T = 0; obshij(); world.decodeT = G.now(); st.faza = 'vhod';
  };
  // укрытие под точкой экрана: 2 - цел стоя, 1 - только пригнувшись, 3 - трава (от взгляда)
  window.__igra.ukrytie = (px) => {
    const x = st.camX + px / R.k, y = naEkran(x, gH(x)).y;
    if (zaKamnem(x, 0)) return { vid: 2, y };
    if (zaKamnem(x, 1)) return { vid: 1, y };
    return TRV.gusto(x) ? { vid: 3, y } : null;
  };
  window.__igra.zaKamnem = zaKamnem;

  // --- место для «Продолжить»: пишем, когда огонёк продвинулся; назад запись не откатывается. Не пишем по ссылкам разработчика
  const pisat = !['dev', 'scena', 'put'].some((k) => q.has(k));
  // начал сначала, а дальняя запись есть (в событии «Сначала» - единственный способ пересмотреть его): держим её, пока новая игра не дошла до паутины
  let zapisano = opt.uch || (iz.sobytie && pisat && sohranyonnoe() ? UCH.length : 0);
  const zapomnit = () => {
    if (etap?.gotov && etap.modul === vershina && etap.scena.st.faza === 'kon' && !koncy().includes(etap.scena.D.vybor) && etap.scena.D.vybor >= 0) zapisatKonec(etap.scena.D.vybor);
    if (etap?.gotov && etap.scena.st.faza === 'titry') { if (zapisano < Infinity) { zapisano = Infinity; steret(); } return; }      // титры пошли - игра пройдена
    const uch = st.faza === 'igra' ? uchastok() : etap?.gotov ? nomer(GLAVY, etap.modul.im, etap.scena.st.uroven) : 0;
    if (uch > zapisano) { zapisano = uch; zapisat(GLAVY, uch, st.ogney); }
  };

  // --- главный шаг (хук ev.tick ядра, до обновления глаза)
  ev.tick = (dt, t) => {
    try {
      const R0 = R; R = raskl();
      if (pauza.shag(t)) {
        world.glitch = etap ? 0 : Math.min(world.glitch, NASTR.sboj);
        if ((R.VW !== R0.VW || R.VH !== R0.VH) && ['igra', 'peshera'].includes(st.faza)) glazNaBashne();      // повернули телефон на паузе
        return;
      }
      world.lastActive = t; world.nextSpike = t + 9; world.clicks = [];
      if (podpisDo > 0 && G.now() > podpisDo) { podpisDo = -1; if (!ev.ask) { G.sayStop(); } }
      // телефон: подпись не заходит под кнопки сверху. Сколько в ней строк, известно, когда сайт её уже разложил
      if (R.port && ev.cap && ev.capY < 0.3 && G.cap.key.startsWith(G.say.text)) ev.capY = Math.max(ev.capY, (56 + kletka + G.cap.h * kletka / 2) / R.VH);
      if (opt.peshera && st.mirGotov) { opt.peshera = false; window.__igra.kUchastku(UCH.length); }
      else if (st.faza === 'vhod') vhodShag(dt, t);
      else if (st.faza === 'igra') { glazNaBashne(); if (st.mirGotov) igraShag(dt, t); }
      else if (st.faza === 'peshera') { glazNaBashne(); finShag(dt, t); }
      else if (etap) {
        world.rage = 0; world.glitch = 0;
        const sl = etap.modul.sled; if (sl && !sl.m && !sl.zapros) zagruzit(sl);      // подкачка следующей главы сорвалась - ещё раз
        if (etap.gotov) etap.scena.shag(dt, t);
      }
      if (st.faza !== 'priglashenie') world.glitch = Math.min(world.glitch, NASTR.sboj);
      st.prog = prog();
      if (pisat) zapomnit();
      kam.shag(dt, kamen(), R.port && ev.cap && ev.capY < 0.3 && G.say.text ? R.VH - G.cap.y0 * kletka + 8 : 0);
      muz.shag(dt, t);
    } catch (e) { st.oshibka = String(e && e.stack || e); console.error('игра:', e); }
  };
  ev.draw = draw;

  // --- начало: камера у старта (с ?put=0.8 - сразу на этой доле пути)
  const naStart = () => {
    const x0 = opt.uch > 0 && opt.uch < UCH.length ? UCH[opt.uch].x0 : opt.put > 0 ? caveX * opt.put : 0.1;
    st.ogon.x = x0; st.ogon.chek = x0; st.camX = x0 - R.anchor * R.vw;
  };
  naStart();
  if (opt.uch === UCH.length) { const zh = setInterval(() => { if (st.faza === 'igra') { clearInterval(zh); window.__igra.kUchastku(opt.uch); } }, 50); }

  // Прямые ссылки на стыки глав без панели разработчика. Обычный вход не меняется.
  if (q.has('igra') && !iz.sobytie && !q.has('dev')) {
    const scena = q.get('scena');
    if (scena === 'bashnya') { opt.srazu = true; opt.sobytie = true; }
    if (scena === 'ugli' || scena === 'vorota' || scena === 'storozha') {
      opt.srazu = true;
      opt.uch = UCH.length + 1 + ugli.ot + (scena === 'vorota' ? 2 : scena === 'storozha' ? 3 : 0);
    }
    if (scena === 'lestnica') { opt.srazu = true; opt.uch = UCH.length + 1 + lestnica.ot; }
    if (scena === 'boj') { opt.srazu = true; opt.uch = UCH.length + 1 + boj.ot; }
    if (scena === 'vershina') { opt.srazu = true; opt.uch = UCH.length + 1 + vershina.ot; }
    if (scena === 'peshera') { opt.srazu = true; opt.peshera = true; }
    if (scena === 'shchel' || scena === 'izverzhenie' || scena === 'veter') {
      opt.srazu = true;
      opt.uch = UCH.length + 1 + (scena === 'shchel' ? PAUT.length - 1 : scena === 'veter' ? veter.ot : vulkan.ot + 2);
      opt.shchel = scena === 'shchel';
    }
  }

  // --- приглашение
  if (!opt.srazu) {
    G.startGotov();
    await new Promise((r) => setTimeout(r, 1800)); if (!zhiva) return;
    const bylo = pisat ? sohranyonnoe() : null;      // «Да» - туда, где остановились, «Сначала» - обычное начало
    const text = bylo ? bylo.naz + '. Продолжить?' : 'Сыграем? Беги к вулкану. Я буду смотреть.';
    podpis(text, 0, 0.84); btns('Да', bylo ? 'Сначала' : 'Нет');
    const da = await otvet(text);
    G.sayStop();
    if (bylo) { if (da) { zapisano = opt.uch = bylo.uch; st.ogney = bylo.ogney; naStart(); } else zapisano = UCH.length; }
    else if (!da) { podpis('Как хочешь.', 2.5, 0.84); setTimeout(vyhod, 2600); return; }
  }
  // наушники - перед самой игрой. Со звуком из события не прерываем: там игра продолжает пролог
  if (!opt.srazu || (iz.srazu && !q.has('dev')) || (iz.sobytie && !G.sound.on)) { if (!q.has('dev')) await naushniki(G); if (!zhiva) return; }
  if (G.vremenno) G.vremenno(VID);
  document.body.classList.add('igra');
  ev.cap = false; ev.lock = true;
  if (opt.uch > UCH.length) { world.flash = 0; kEtapu(opt.uch - UCH.length - 1); return; }
  st.faza = 'vhod'; st.T = 0;
  if (opt.sobytie) world.decodeT = G.now();   // знаки проявляются из темноты
  else world.flash = 0.8;
}
