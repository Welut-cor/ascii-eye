// Пауза в игре: Esc, P, кнопка рядом с громкостью, а сама - когда окно потеряло фокус или вкладку свернули.
// Время останавливают часы сайта (G.chasy), звук - sound.ctx: музыка остаётся вровень с игрой. Шаги глав на паузе не идут (igra.js, ev.tick).
const SH = "Consolas,'DejaVu Sans Mono',Menlo,'Liberation Mono','Courier New',monospace";
const CSS = `
#pauzaK{position:fixed;top:12px;right:64px;width:44px;height:44px;padding:0;border:1px solid var(--line);background:rgba(0,0,0,.55);color:var(--b);border-radius:11px;cursor:pointer;z-index:6;display:grid;place-items:center;touch-action:manipulation}
#grom:not([hidden])~#pauzaK{right:116px}
#pauzaK:hover{border-color:var(--b)}#pauzaK:focus-visible{outline:2px solid var(--a);outline-offset:2px}
#pauza{position:fixed;inset:0;z-index:5;display:grid;place-items:center;background:rgba(3,0,1,.62);font:bold 15px/1 ${SH};color:var(--a);text-shadow:0 0 7px var(--b),0 0 2px #000;touch-action:none}
#pauza>div{display:grid;gap:12px;justify-items:center;padding:20px 26px 22px;background:rgba(5,2,3,.92);border:1px solid var(--line)}
#pauza b{font-size:22px;letter-spacing:.2em;margin:0 0 4px .2em;text-transform:uppercase}
#pauza button{appearance:none;width:100%;min-width:196px;min-height:48px;padding:12px 14px;border:0;border-radius:0;background:rgba(0,0,0,.55);color:inherit;font:inherit;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;text-shadow:inherit;cursor:pointer;touch-action:manipulation}
#pauza button::before{content:'[ ';color:var(--b)}#pauza button::after{content:' ]';color:var(--b)}
#pauza button:is(:hover,:focus-visible,:active){background:var(--b);color:#000;text-shadow:none;outline:none}
#pauza button:is(:hover,:focus-visible,:active)::before,#pauza button:is(:hover,:focus-visible,:active)::after{color:#000}
/* телефон на боку: вверху в строку с кнопками стоят подписи - пауза встаёт под ♪ */
@media (max-height:480px){#pauzaK,#grom:not([hidden])~#pauzaK{top:64px;right:12px}#gromP:not([hidden])~#pauzaK{display:none}}
#pauza[hidden],#pauzaK[hidden]{display:none}`;

// iz: mozhno() - игра идёт и ничего не ждёт; sama - вставать ли без спроса; kamen() - камень с посланием (kamen.js); vyhod() - выйти из игры
export function sozdatPauzu(G, iz) {
  const { chasy, sound } = G;
  const el = (teg, id, html, rod) => { const e = document.createElement(teg); if (id) e.id = id; if (html) e.innerHTML = html; if (teg === 'button') e.type = 'button'; rod?.append(e); return e; };
  const css = el('style', '', '', document.head); css.textContent = CSS;
  const kn = el('button', 'pauzaK', '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><path d="M6 3v14M14 3v14"/></svg>', document.body);
  kn.setAttribute('aria-label', 'Пауза'); kn.hidden = true;
  const pan = el('div', 'pauza'), ramka = el('div', '', '<b>Пауза</b>', pan), dalshe = el('button', '', 'Продолжить', ramka), vyjti = el('button', '', 'Выйти', ramka);
  pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-modal', 'true'); pan.setAttribute('aria-label', 'Пауза'); pan.hidden = true;
  // stoit - открыта панель; zamerlo - стоит время; t0 - время игры в миг остановки; zhdet - игрок ушёл, пока вставать было нельзя (загрузка)
  let stoit = false, zamerlo = false, mnoz = 1, t0 = 0, kadr = null, zhdet = false, povtor = 0, gluho = 0, klF = false;      // kadr - время первого кадра на паузе: остальные такие же

  // пока вкладка скрыта, кадров нет, и часы убегают вперёд: возвращаем их на миг остановки
  const chasyNazad = () => { chasy.sdvig += t0 - G.now(); chasy.prev = performance.now() / 1000; };
  const vstat = () => {
    if (stoit || !iz.mozhno()) return false;
    stoit = true; zhdet = false;
    if (!zamerlo) { zamerlo = true; kadr = null; t0 = G.now(); mnoz = chasy.mnoz; chasy.mnoz = 0; }
    dispatchEvent(new Event('blur'));      // отпустить всё, что держит игрок: равнина и главы делают это сами, когда окно теряет фокус
    tishina(); kn.hidden = true;
    document.body.append(pan); pan.hidden = false; dalshe.focus({ preventScroll: true });      // последним в body - поверх послания на камне
    return true;
  };
  const pusk = () => { if (stoit || !zamerlo) return; zamerlo = false; chasy.mnoz = mnoz; chasyNazad(); };
  const snyat = () => {
    if (!stoit) return;
    stoit = false; pan.hidden = true; gluho = performance.now() + 350;
    if (pan.contains(document.activeElement)) document.activeElement.blur();      // иначе пробел в игре нажмёт кнопку
    // время пускаем вместе со звуком: он просыпается не сразу (0,05-0,3 с), и музыка отстала бы от боя
    const z = sound.ctx?.resume();
    if (z && sound.on) Promise.race([z, new Promise((f) => setTimeout(f, 400))]).then(pusk, pusk); else pusk();
  };
  // звук мог проснуться и на паузе: кнопка ♪ сама зовёт resume()
  const tishina = () => { if (sound.ctx?.state === 'running') sound.ctx.suspend(); };

  const budit = () => { sound.ctx.resume().catch(() => {}); };
  const kasanie = () => { if (!stoit && sound.on && sound.ctx.state !== 'running') budit(); };      // телефон будит звук только по касанию

  const klavisha = (e) => {
    if (e.code === 'KeyF') klF = !!document.fullscreenElement;
    const nasha = (e.code === 'Escape' || e.code === 'KeyP') && !e.ctrlKey && !e.altKey && !e.metaKey;
    if (!stoit) {
      if (!nasha || e.repeat || e.target.closest?.('#razrab input')) return;
      if (e.code === 'Escape' && iz.kamen().otkryto) document.getElementById('poslanie').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));      // сперва закрыть послание - тем же касанием, что и пальцем
      else if (!vstat()) return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (/^Key[FM]$/.test(e.code) && !e.ctrlKey && !e.metaKey) return;      // на весь экран и звук - можно и на паузе
    e.stopImmediatePropagation();
    if (!nasha && (e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input,#snd,#grom'))) return;      // громкость и ♪ с клавиатуры работают как обычно
    if (/^(Escape|KeyP|Enter|NumpadEnter|Space|Arrow\w+|Page\w+|Home|End)$/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    const enter = /Enter$/.test(e.code);
    if ((enter || e.code === 'Space') && pan.contains(document.activeElement)) document.activeElement.click();
    else if (nasha || enter) snyat();
  };
  // второе касание «Продолжить» попало бы в кнопку под панелью (у сторожей это «Лжёт левый»)
  const vdogonku = (e) => { if (!stoit && performance.now() < gluho && !kn.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } };
  // первый Esc на полном экране браузер забирает себе: он только выходит из него, и паузу ставим по выходу. F - вышел сам, играет дальше
  const ekran = () => { if (!document.fullscreenElement && !klF && iz.sama) vstat(); klF = false; };
  const mimo = (e) => { if (stoit) e.stopImmediatePropagation(); };      // главам на паузе не достаётся ничего
  const ushli = () => { if (iz.sama && !stoit && !vstat()) zhdet = true; }, vernulis = () => { zhdet = false; };
  const vkladka = () => { if (document.hidden) ushli(); else { zhdet = false; if (zamerlo) chasyNazad(); } };
  const SL = [['keydown', klavisha, true], ...['keyup', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel'].map((n) => [n, mimo, true]), ['blur', ushli], ['focus', vernulis], ['pointerup', kasanie, true], ['click', vdogonku, true]];
  for (const q of SL) addEventListener(...q);
  document.addEventListener('visibilitychange', vkladka); document.addEventListener('fullscreenchange', ekran);
  // касанием кнопки нажимаются сами: пока на экране лежит второй палец, click браузер не присылает. preventDefault гасит click вдогонку
  kn.addEventListener('touchstart', (e) => { e.preventDefault(); vstat(); }, { passive: false });
  kn.addEventListener('click', vstat);
  for (const [b, f] of [[dalshe, snyat], [vyjti, iz.vyhod]]) {
    b.addEventListener('click', f);
    b.addEventListener('touchend', (e) => { e.preventDefault(); const p = e.changedTouches[0]; if (b.contains(document.elementFromPoint(p.clientX, p.clientY))) f(); }, { passive: false });
  }

  return {
    // каждый кадр, t - его время: true - игра стоит
    shag(t) {
      if (zhdet) vstat();
      if (stoit) tishina();
      else if (sound.on && sound.ctx.state !== 'running' && !(t < povtor)) { povtor = t + 1; budit(); }      // звук после паузы не проснулся сам
      if (zamerlo) { kadr ??= t; chasy.sdvig -= t - kadr; }      // кадр задержался дольше 0,1 с - часы сайта столько не вычитают, и картинка бы дрогнула
      const net = stoit || !iz.mozhno(); if (kn.hidden !== net) kn.hidden = net;
      return zamerlo;
    },
    vstat, snyat,
    get stoit() { return stoit; },
    stop() {
      snyat(); pusk();
      for (const q of SL) removeEventListener(...q);
      document.removeEventListener('visibilitychange', vkladka); document.removeEventListener('fullscreenchange', ekran);
      css.remove(); kn.remove(); pan.remove();
    },
  };
}
