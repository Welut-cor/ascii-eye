// Испытание у ворот: два сторожевых огня, один всегда лжёт, другой всегда говорит правду. Игрок называет лжеца.
// Верхняя часть - чистая логика (её проверяет _igra/proverka/ispytanie.mjs), нижняя - панель вопросов.

// Вопросы о пройденном пути: [текст, правда]. Правда сверена с кодом глав. Из темы берётся один вариант.
// Спрашивает игрок, поэтому о пути - «я», а «ты» - всегда сторож (24.12). Спрашивать только о том, что видел каждый, и не давать вопросов,
// где «Нет» можно понять двояко. uslovie - тема годится, только если игрок мог это узнать; D - состояние главы V, pomosh - режим помощи.
const UGLEJ = 12;   // сколько углей на поле (ugli-pravila.js, UGLI)
export const TEMY = [
  { k: 'trava', v: [['Трава прятала меня от взгляда?', true], ['Трава гасила волну глаза?', false]] },
  { k: 'nizkie', v: [['За низким камнем нужно было пригнуться?', true], ['Низкий камень прятал меня в полный рост?', false]] },
  { k: 'ritm', v: [['Перед вулканом глаз бил по ритму?', true], ['Перед вулканом удары глаза прекратились?', false]] },
  { k: 'son', v: [['Паук спал, когда я вошёл?', true], ['Паук проснулся раньше, чем я вошёл?', false]] },
  { k: 'nit', v: [['Нити паутины подо мной сгорали?', true], ['Паутина подо мной оставалась цела?', false]] },
  { k: 'kokon', v: [['В коконах паука были огоньки?', true], ['Коконы паука были пусты?', false]] },
  { k: 'shchel', v: [['Паук застрял в щели?', true], ['Паук пролез за мной через щель?', false]] },
  { k: 'lava', v: [['Лава в вулкане поднималась?', true], ['Лава в вулкане стояла на месте?', false]] },
  { k: 'kamni', v: [['Перед падением камня сверху сыпалось?', true], ['Камни в вулкане падали внезапно?', false]] },
  { k: 'razryvy', v: [['Разрывов на спуске было пять?', true], ['Разрывов на спуске было три?', false]] },
  { k: 'vstrechnyj', v: [['Встречный ветер дул на первом разрыве?', false], ['Встречный ветер дул на втором разрыве?', true]] },
  { k: 'strui', v: [['Две струи были на третьем разрыве?', true], ['Две струи были на первом разрыве?', false]] },
  { k: 'nyrok', v: [['На четвёртом разрыве внизу ветер нёс вперёд?', true], ['На четвёртом разрыве внизу было тихо?', false]] },
  { k: 'oblomok', uslovie: (D, pomosh) => !pomosh, v: [['Обломок скалы тонул подо мной?', true], ['Обломок скалы держал меня сколько угодно?', false]] },
  { k: 'pepel', v: [['Перед порывом взлетал пепел?', true], ['Порыв налетал внезапно?', false]] },
  { k: 'yarkij', v: [['Среди углей глаз смотрел на самого яркого?', true], ['Среди углей глаз смотрел на самого тусклого?', false]] },
  { k: 'tuskl', v: [['Отдав пламя углям, я тускнел?', true], ['Отдав пламя углям, я становился ярче?', false]] },
  { k: 'begom', v: [['Огни, которые я зажёг, бежали к башне?', true], ['Огни, которые я зажёг, гасли на месте?', false]] },
  { k: 'vse', uslovie: (D) => D.polnyj, v: [['До башни дошли все двенадцать огней?', (D) => D.og.length === UGLEJ], ['Остались угли, которые я не зажёг?', (D) => D.og.length < UGLEJ]] },
  { k: 'luch', uslovie: (D) => D.polnyj, v: [['Среди углей волна хоть раз погасила меня?', (D) => D.sgorel > 0], ['Поле с углями я прошёл с первой попытки?', (D) => D.sgorel === 0]] },
];
// Ловушки: оба сторожа отвечают одинаково. Правда зависит от того, кого спросили (lzhec - спросили лжеца).
export const LOVUSHKI = [
  ['Твой сосед лжёт?', (lzhec) => !lzhec],
  ['Твой сосед говорит правду?', (lzhec) => lzhec],
  ['Ты всегда говоришь правду?', (lzhec) => !lzhec],
  ['Лжец - это ты?', (lzhec) => lzhec],
];
const PUT = 4, LOV = 2;   // сколько в списке вопросов о пути и ловушек

function vybrat(a, n, rnd) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b.slice(0, n);
}
// Новое испытание: роли, цвета и вопросы случайные. Темы прошлой попытки (D.temy) не повторяются.
export function novoe(D, pomosh = false, rnd = Math.random) {
  const lzhec = rnd() < .5 ? 0 : 1, tyoplyj = rnd() < .5 ? 0 : 1;
  const bylo = D.temy || [];
  const temy = vybrat(TEMY.filter((t) => !bylo.includes(t.k) && (!t.uslovie || t.uslovie(D, pomosh))), PUT, rnd);
  const put = temy.map((t) => {
    const [text, p] = t.v[Math.floor(rnd() * t.v.length)], pravda = typeof p === 'function' ? !!p(D) : p;
    return { text, lovushka: false, otvety: [0, 1].map((i) => (i === lzhec ? !pravda : pravda)), zadan: false };
  });
  const lov = vybrat(LOVUSHKI, LOV, rnd).map(([text, p]) => ({
    text, lovushka: true, zadan: false,
    otvety: [0, 1].map((i) => (i === lzhec ? !p(true) : p(false))),
  }));
  if (pomosh) lov.forEach((v) => { v.pomechen = true; });
  D.temy = temy.map((t) => t.k);
  return { lzhec, tyoplyj, limit: pomosh ? 4 : 3, zadano: 0, voprosy: vybrat([...put, ...lov], PUT + LOV, rnd) };
}
// Назвать лжеца можно только после первого вопроса: угадывать вслепую нельзя (решение пользователя 24.12).
export const mozhnoNazvat = (I) => I.zadano > 0;
// Ответы [левый, правый] или null, если вопрос уже задан или вопросы кончились.
export function sprosit(I, n) {
  const v = I.voprosy[n];
  if (!v || v.zadan || I.zadano >= I.limit) return null;
  v.zadan = true; I.zadano++;
  return v.otvety;
}

// ---------------------------------------------------------------------
//  Панель: вопросы списком, ответ левого сторожа - слева от вопроса, правого - справа
// ---------------------------------------------------------------------
const CSS = `
#duhi{--sh:Consolas,'DejaVu Sans Mono',Menlo,'Liberation Mono','Courier New',monospace;position:fixed;inset:0;z-index:4;pointer-events:none;font:bold 15px/1.15 var(--sh);color:var(--a);text-shadow:0 0 7px var(--b),0 0 2px #000}
#duhi .niz{position:absolute;left:10px;right:10px;display:grid;grid-template-columns:1fr minmax(0,560px) 1fr;gap:4px 14px;align-items:start;animation:askIn .6s ease-out}
#duhi .spisok{grid-column:2;grid-row:1/3;display:grid;gap:3px}
#duhi .schet{justify-self:center;text-align:center;font-size:13px;letter-spacing:.06em;padding:2px 12px 3px;background:rgba(4,1,2,.8)}
#duhi button{appearance:none;border:0;border-radius:0;margin:0;background:rgba(6,1,2,.88);color:var(--a);font:inherit;text-shadow:inherit;cursor:pointer;touch-action:manipulation;pointer-events:auto}
#duhi .v{display:grid;grid-template-columns:3.4em 1fr 3.4em;align-items:center;width:100%;min-height:clamp(30px,4.9vh,38px);padding:3px 6px;text-align:center}
#duhi .v i{font-style:normal;color:var(--b);text-transform:uppercase}
#duhi .v i.est{color:var(--a)}
#duhi .v small{display:block;font-size:11px;color:#ffc040;letter-spacing:.08em}
#duhi .v:disabled{opacity:.62;cursor:default}
#duhi .v.zadan:disabled{opacity:1;background:rgba(48,8,14,.88)}
#duhi .kto{min-height:48px;padding:10px 12px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;justify-self:center}
#duhi .kto.l{grid-column:1}#duhi .kto.p{grid-column:3}
#duhi .kto::before{content:'[ ';color:var(--b)}#duhi .kto::after{content:' ]';color:var(--b)}
#duhi .kto:disabled{opacity:.42;cursor:default}
#duhi button:not(:disabled):is(:hover,:focus-visible,:active){background:var(--b);color:#000;text-shadow:none;outline:none}
#duhi button:not(:disabled):is(:hover,:focus-visible,:active) :is(i,small),#duhi .kto:not(:disabled):is(:hover,:focus-visible,:active)::before,#duhi .kto:not(:disabled):is(:hover,:focus-visible,:active)::after{color:#000}
#duhi .pora .kto{animation:pora 1.1s ease-in-out infinite alternate}
#duhi .otvet{position:absolute;transform:translate(-50%,-100%);font-size:26px;opacity:0;transition:opacity .25s;background:rgba(4,1,2,.72);padding:3px 12px}
#duhi .otvet.vid{opacity:1}#duhi .otvet.t{color:#ffc040}
@keyframes pora{from{box-shadow:0 0 0 1px transparent}to{box-shadow:0 0 0 1px var(--b),0 0 14px var(--b)}}
@media (max-width:900px) and (min-height:481px){
 #duhi{font-size:14px}
 #duhi .niz{grid-template-columns:1fr 1fr;gap:6px}
 #duhi .kto.l{grid-column:1;grid-row:1}#duhi .kto.p{grid-column:2;grid-row:1}
 #duhi .kto{padding:10px 4px;width:100%;letter-spacing:.02em}
 #duhi .spisok{grid-column:1/3;grid-row:2}
 #duhi .spisok{gap:0}
 #duhi .v{min-height:44px;border:solid transparent;border-width:1.5px 0;background-clip:padding-box!important;grid-template-columns:2.9em 1fr 2.9em;padding:3px 2px}
}
@media (max-height:480px){
 #duhi{font-size:12px}
 #duhi .niz{grid-template-columns:auto minmax(0,1fr) auto;gap:4px 8px}
 #duhi .spisok{grid-template-columns:1fr 1fr}
 #duhi .schet{grid-column:1/3}
 #duhi .v{min-height:36px;grid-template-columns:2.6em 1fr 2.6em}
 #duhi .kto{padding:8px 4px;letter-spacing:0}
 #duhi .otvet{font-size:18px}
}
@media (prefers-reduced-motion:reduce){#duhi .niz,#duhi .pora .kto{animation:none}}`;
const DA = (x) => (x ? 'Да' : 'Нет');

// iz: otvet(kto, da) - сторож заговорил и что сказал, vybor(kto) - игрок назвал лжеца, konchilis() - вопросов больше нет.
export function panel(I, iz) {
  const el = (teg, cls, text) => { const e = document.createElement(teg); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const koren = el('div'); koren.id = 'duhi';
  const css = el('style', '', CSS), niz = el('div', 'niz'), spisok = el('div', 'spisok');
  niz.setAttribute('role', 'group'); niz.setAttribute('aria-label', 'Вопросы сторожам');
  const schet = el('div', 'schet');
  const rech = [0, 1].map((i) => { const e = el('div', 'otvet' + (I.tyoplyj === i ? ' t' : '')); e.setAttribute('aria-live', 'polite'); return e; });
  const kto = ['Лжёт левый', 'Лжёт правый'].map((t, i) => {
    const b = el('button', 'kto ' + 'lp'[i], t); b.type = 'button';
    b.addEventListener('click', () => { if (!zanyat && zhiv && mozhnoNazvat(I)) { zanyat = true; obnov(); iz.vybor(i); } });
    return b;
  });
  let zanyat = false, zhiv = true;
  let zapas = [];   // отложенные ответы: [сколько ещё ждать, с; что сделать]. Идут по времени игры - на паузе стоят
  const pozzhe = (f, s) => zapas.push([s, f]);
  const vs = I.voprosy.map((v, n) => {
    const b = el('button', 'v'); b.type = 'button';
    const l = el('i'), t = el('span', '', v.text), p = el('i');
    if (v.pomechen) t.append(el('small', '', 'ловушка'));
    b.append(l, t, p);
    b.addEventListener('click', () => zadat(n));
    return { b, i: [l, p] };
  });
  function obnov() {
    const ost = I.limit - I.zadano;
    schet.textContent = !mozhnoNazvat(I) ? 'Сначала задай вопрос. Всего их ' + ost : ost ? 'Вопросов осталось: ' + ost : 'Вопросов больше нет. Кто лжёт?';
    vs.forEach(({ b }, n) => { b.disabled = zanyat || I.voprosy[n].zadan || !ost; b.classList.toggle('zadan', I.voprosy[n].zadan); });
    kto.forEach((b) => { b.disabled = zanyat || !mozhnoNazvat(I); });
    niz.classList.toggle('pora', !ost && !zanyat);
  }
  function zadat(n) {
    if (zanyat || !zhiv) return;
    const o = sprosit(I, n);
    if (!o) return;
    zanyat = true; obnov(); rech.forEach((e) => e.classList.remove('vid'));
    [0, 1].forEach((i) => pozzhe(() => {
      rech[i].textContent = DA(o[i]) + '.'; rech[i].classList.add('vid');
      vs[n].i[i].textContent = DA(o[i]); vs[n].i[i].classList.add('est');
      iz.otvet(i, o[i]);
    }, .38 + .72 * i));
    pozzhe(() => { zanyat = false; obnov(); if (I.zadano >= I.limit) iz.konchilis(); else if (o[0] === o[1]) iz.porovnu?.(); }, 1.45);
  }
  // Клавиши: цифры - вопросы, стрелки водят выделение, Enter нажимает.
  const klavisha = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('#razrab')) return;
    const c = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (c) { if (!e.repeat && vs[c[1] - 1]) { e.preventDefault(); zadat(c[1] - 1); } return; }
    // клавиша, зажатая ещё с бега, не должна сама выделить «Лжёт правый»
    if (e.repeat && /^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code)) { e.preventDefault(); return; }
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && koren.contains(document.activeElement)) document.activeElement.click(); return; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') kto[0].focus();
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') kto[1].focus();
    else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      const zh = vs.map((x) => x.b).filter((b) => !b.disabled), i = zh.indexOf(document.activeElement), d = e.code === 'ArrowDown' ? 1 : -1;
      if (zh.length) zh[i < 0 ? (d > 0 ? 0 : zh.length - 1) : (i + d + zh.length) % zh.length].focus();
    } else return;
    e.preventDefault();
  };
  addEventListener('keydown', klavisha, true);
  spisok.append(schet, ...vs.map((x) => x.b));
  niz.append(kto[0], kto[1], spisok);
  koren.append(css, niz, ...rech);
  document.body.append(koren);
  obnov();
  return {
    // y - где начинается панель, duhi - места ответов над огнями и низ чаш (px), dt - сколько прошло времени игры, с. Возвращает высоту панели
    mesto(y, duhi, dt = 1 / 60) {
      const pora = zapas.filter((q) => (q[0] -= dt) <= 0);
      if (pora.length) { zapas = zapas.filter((q) => q[0] > 0); for (const q of pora) if (zhiv) q[1](); }
      const vys = niz.offsetHeight, shir = innerWidth >= 2200, l0 = niz.offsetLeft, l1 = l0 + spisok.offsetLeft, l2 = l1 + spisok.offsetWidth;
      const top = Math.round(Math.min(y, innerHeight - vys - 8));   // низ списка не уходит за экран
      // на широком экране каждая кнопка «Лжёт» стоит под чашей своего сторожа, а не посреди пустого поля
      const sdvig = kto.map((b, i) => { const w = b.offsetWidth / 2, x = duhi[i][0]; return shir ? Math.round((i ? Math.max(x, l2 + 14 + w) : Math.min(x, l1 - 14 - w)) - l0 - b.offsetLeft - w) : 0; });
      niz.style.top = top + 'px';
      kto.forEach((b, i) => { b.style.transform = shir ? `translate(${sdvig[i]}px,${Math.max(0, Math.round(duhi[i][2] + 6 - top))}px)` : ''; });
      rech.forEach((e, i) => { e.style.left = Math.round(duhi[i][0]) + 'px'; e.style.top = Math.round(duhi[i][1]) + 'px'; });
      return vys;
    },
    ubrat() { zhiv = false; zapas = []; removeEventListener('keydown', klavisha, true); koren.remove(); },
  };
}
