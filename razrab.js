// Панель разработчика: открывается только по адресу с ?dev. Зритель личной ссылки её не видит.
// Переходы по этапам (сценка, «Фонарик», пролог, участки игры, пещера), ускорение времени, бессмертие,
// показ укрытий и ползунки времён игры. Клавиши: [ и ] - этап назад и вперёд, \ - ускорение, ` - свернуть.
// Игру и пролог открывает без ключа и камеры; сценке и «Фонарику» нужен ключ в адресе (#s=...),
// без камеры они идут только с этого компьютера (127.0.0.1) - проверку лица на сайте панель не обходит.

const SOB = [
  { k: 'scenka', im: 'Сценка', klyuch: true },
  { k: 'fonarik', im: 'Фонарик', klyuch: true },
  { k: 'cepi', im: 'Цепи' },
  { k: 'zlodej', im: 'Злодей' },
];
// что можно крутить: ключ NASTR, подпись, от, до, шаг
const POLZ = [
  ['zamah', 'Замах, начало', 0.2, 1.2, 0.05], ['zamahKonec', 'Замах у вулкана', 0.15, 1, 0.05],
  ['volna', 'Волна через экран', 0.1, 1, 0.05],
  ['otdyh', 'Пауза, начало', 0.5, 4, 0.1], ['otdyhKonec', 'Пауза у вулкана', 0.3, 3, 0.1],
  ['shag', 'Рывок пятна, начало', 0.3, 2, 0.05], ['shagKonec', 'Рывок у вулкана', 0.2, 2, 0.05],
  ['zamechaet', 'Замечает за', 0.05, 1, 0.05],
  ['ritm', 'Ритм, начало', 1, 4, 0.1], ['ritmKonec', 'Ритм у пещеры', 0.8, 4, 0.1],
  ['beg', 'Скорость бега', 0.2, 0.8, 0.02], ['begPrisev', 'Скорость крадучись', 0.05, 0.4, 0.01],
  ['travaVspyh', 'Трава вспыхнет за', 0.05, 1.5, 0.05], ['pozhar', 'Смотрит на пожар', 0.3, 4, 0.1],
  ['ognyaSkor', 'Скорость огня', 0.05, 0.8, 0.05],
  ['ptBeg', 'Паутина: огонёк', 0.15, 0.6, 0.01], ['ptUzel', 'Паутина: узел держит', 0.5, 4, 0.1],
  ['ptPauk', 'Паук: скорость', 0.05, 0.5, 0.01], ['ptPletet', 'Паук: плетёт', 0.02, 0.3, 0.01],
  ['ptSon', 'Паук: спит нитей', 1, 6, 1], ['ptHvat', 'Паук: хватает', 0.03, 0.12, 0.005],
  ['pgBeg', 'Побег: скорость', 0.3, 1, 0.02], ['pgBok', 'Побег: вбок', 0.3, 1.2, 0.02], ['pgGap', 'Побег: паук за спиной', 0.2, 0.6, 0.02],
  ['pgPrised', 'Прыжок: присел', 0.2, 1, 0.05], ['pgMetka', 'Прыжок: до удара', 0.25, 1, 0.05], ['pgUdar', 'Прыжок: радиус', 0.04, 0.12, 0.005],
  ['vkLava', 'Вулкан: лава', 0.06, 0.3, 0.005], ['vkLavaGorlo', 'Вулкан: лава в горле', 0.06, 0.3, 0.005], ['vkRitm', 'Вулкан: новый пузырь', 0.8, 3, 0.05],
  ['vkPuzyr', 'Вулкан: пузырь зреет', 0.5, 2.5, 0.05], ['vkStruya', 'Вулкан: струя бьёт', 1, 5, 0.1], ['vkVys', 'Вулкан: высота струи', 0.5, 1, 0.02],
  ['vkPod', 'Вулкан: подъём', 0.2, 0.8, 0.02], ['vkPad', 'Вулкан: падение', 0.1, 0.6, 0.02], ['vkBok', 'Вулкан: вбок', 0.3, 1, 0.02], ['vkUskor', 'Вулкан: разгон вбок', 1, 8, 0.1],
  ['vkKamen', 'Камни: как часто', 1, 6, 0.1], ['vkKamPred', 'Камни: крошка до удара', 0.3, 2, 0.05],
  ['veTyaga', 'IV: порог тяги порыва', 0.2, 0.8, 0.01], ['veShag', 'IV: шаг по склону', 120, 360, 4],
  ['veLet', 'IV: полёт вперёд', 200, 450, 5], ['veGrav', 'IV: тяжесть в полёте', 100, 360, 4],
  ['ugBegun', 'V: скорость зажжённых', 0.4, 0.9, 0.01], ['ugDolgo', 'V: сила отданного, с', 1.5, 9, 0.1],
  ['ugRost', 'V: рост пламени на бегу', 0.05, 0.4, 0.01], ['ugRostKam', 'V: рост за камнем', 0.1, 0.8, 0.01],
  ['ugOtdat', 'V: отдать пламя, с', 0.15, 1, 0.01],
];
const CSS = `
#razrab{box-sizing:border-box;position:fixed;left:8px;top:8px;z-index:20;width:286px;max-height:calc(100vh - 16px);overflow:auto;
  font:12px/1.35 Consolas,'Cascadia Mono',Menlo,monospace;color:#e9dede;background:rgba(8,4,5,.88);border:1px solid #6b2a30;padding:8px;
  user-select:none;-webkit-user-select:none;touch-action:pan-y}
#razrab.svern{width:auto;padding:0;overflow:visible;background:none;border:0}
#razrab.svern>*:not(.shapka){display:none}
#razrab.svern .shapka .sost{display:none}
#razrab .shapka{display:flex;align-items:center;gap:8px;justify-content:space-between}
#razrab button{font:inherit;color:inherit;background:rgba(60,16,20,.75);border:1px solid #6b2a30;padding:7px 8px;min-height:32px;cursor:pointer}
#razrab button:hover{border-color:#ff5a5a}
#razrab button.vkl{background:#ff4d4d;color:#120506;border-color:#ff4d4d}
#razrab button:disabled{opacity:.35;cursor:default}
#razrab .ryad{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
#razrab .zag{margin-top:9px;color:#b98a8a}
#razrab label{display:grid;grid-template-columns:1fr 34px;gap:0 6px;margin-top:5px}
#razrab label input{grid-column:1/3;width:100%;margin:2px 0;accent-color:#ff4d4d}
#razrab label.izm b{color:#ffb347}
#razrab label b{font-weight:400;text-align:right}
#razrabUkr{position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
@media (max-width:640px){#razrab{width:calc(100vw - 16px);max-height:46vh}}`;

export async function start(G) {
  const q = new URLSearchParams(location.search);
  const estKlyuch = /^#s=/.test(location.hash);
  const etap = q.get('etap') || '';
  const IG = await import('./igra.js');
  const UMOLCH = { ...IG.NASTR };

  // все этапы по порядку: сначала событие, потом участки игры
  const VSE = [...SOB.map((e) => ({ ...e, sob: true })), { k: 'bashnya', im: 'Башня', uch: 0, pokaz: true }, ...IG.UCH.map((u, i) => ({ k: 'u' + i, im: u.im, uch: i })), { k: 'peshera', im: 'Пещера', uch: IG.UCH.length },
    ...IG.PAUT.map((im, i) => ({ k: 'pautina' + i, im, uch: IG.UCH.length + 1 + i })),
    ...IG.VULK.map((im, i) => ({ k: 'vulkan' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + i })),
    ...IG.VETER.map((im, i) => ({ k: 'veter' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + IG.VULK.length + i })),
    ...IG.NEDOSHLI.map((im, i) => ({ k: 'ugli' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + IG.VULK.length + IG.VETER.length + i })),
    ...IG.LESTNICA.map((im, i) => ({ k: 'lestnica' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + IG.VULK.length + IG.VETER.length + IG.NEDOSHLI.length + i })),
    ...IG.BOJ.map((im, i) => ({ k: 'boj' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + IG.VULK.length + IG.VETER.length + IG.NEDOSHLI.length + IG.LESTNICA.length + i })),
    ...IG.VERSHINA.map((im, i) => ({ k: 'vershina' + i, im, uch: IG.UCH.length + 1 + IG.PAUT.length + IG.VULK.length + IG.VETER.length + IG.NEDOSHLI.length + IG.LESTNICA.length + IG.BOJ.length + i }))];

  const el = (teg, cls, text) => { const e = document.createElement(teg); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  document.head.appendChild(el('style', '', CSS));
  const P = el('div'); P.id = 'razrab';
  const shapka = el('div', 'shapka'), bSv = el('button', '', 'DEV'), sost = el('span', 'sost', '');
  bSv.type = 'button'; bSv.title = 'Свернуть или развернуть (клавиша `)';
  shapka.append(bSv, sost); P.append(shapka);
  const ryad = (zag) => { if (zag) P.append(el('div', 'zag', zag)); const r = el('div', 'ryad'); P.append(r); return r; };
  const knopka = (r, text, fn, title) => { const b = el('button', '', text); b.type = 'button'; if (title) b.title = title; b.onclick = () => { fn(b); b.blur(); }; r.append(b); return b; };

  // --- этапы
  const I = () => window.__igra;
  const vIgre = () => !!(I() && I().st && ['igra', 'peshera', 'konec', 'pautina', 'vulkan', 'veter', 'ugli', 'lestnica', 'boj', 'vershina'].includes(I().st.faza));
  const adres = (k) => { const u = new URL(location.href); u.searchParams.set('dev', ''); u.searchParams.delete('igra'); u.searchParams.set('etap', k); return u.href.replace('dev=&', 'dev&').replace(/dev=$/, 'dev'); };
  const idti = (e) => {
    if (e.klyuch && !estKlyuch) return;
    if (!e.sob && vIgre()) { if (e.pokaz) I().pokaz(); else I().kUchastku(e.uch); return; }   // внутри игры - сразу, без перезагрузки
    location.href = adres(e.k);
  };
  const tekushij = () => {
    if (vIgre() && I().st.faza === 'pautina') return 'pautina' + (I().paut ? I().paut.st.uroven : 0);
    if (vIgre() && I().st.faza === 'vulkan') return 'vulkan' + (I().vulk ? I().vulk.st.uroven : 0);
    if (vIgre() && I().st.faza === 'ugli') return 'ugli' + (I().ugli?.st.uroven ?? 0);
    if (vIgre() && I().st.faza === 'lestnica') return 'lestnica' + (I().lestnica?.st.uroven ?? 0);
    if (vIgre() && I().st.faza === 'boj') return 'boj' + (I().boj?.st.uroven ?? 0);
    if (vIgre() && I().st.faza === 'vershina') return 'vershina' + (I().versh?.st.uroven ?? 0);
    if (vIgre() && I().st.faza === 'veter') return 'veter' + (I().veter?.st.uroven ?? 0);
    if (vIgre()) return I().st.faza === 'igra' ? 'u' + I().uchastok() : 'peshera';
    if (I() && I().st) return 'bashnya';   // игра уже открыта: вход, мир проявляется
    const s = G.sob;
    if (s) return s.faza === 'prolog' ? (s.prolog === 'cepi' || s.prolog === 'gasnet' ? 'cepi' : 'zlodej') : s.igra && s.igra.faza !== 'konec' ? 'fonarik' : 'scenka';
    return 'u0';
  };
  const rE = ryad('Этап: [ назад, ] вперёд');
  const kn = VSE.map((e) => { const b = knopka(rE, e.im, () => idti(e), e.klyuch && !estKlyuch ? 'Нужен ключ в адресе: ?dev#s=...' : ''); b.disabled = !!e.klyuch && !estKlyuch; return b; });
  const shagEtapa = (d) => {
    const dostup = VSE.filter((e) => !(e.klyuch && !estKlyuch));
    const i = dostup.findIndex((e) => e.k === tekushij());
    const n = dostup[Math.max(0, Math.min(dostup.length - 1, (i < 0 ? 0 : i) + d))];
    if (n) idti(n);
  };

  // --- время и помощь
  const rV = ryad('Время: \\ - ускорение');
  const skor = [0, 1, 2, 4];
  const bs = skor.map((m) => knopka(rV, m ? '×' + m : 'Пауза', () => { G.chasy.mnoz = G.chasy.mnoz === m && m === 0 ? 1 : m; obnov(); }));
  const rP = ryad('Помощь');
  let ukr = false;
  const bB = knopka(rP, 'Бессмертие', () => { if (I()) I().opt.bessmert = !I().opt.bessmert; obnov(); });
  const bU = knopka(rP, 'Укрытия', () => { ukr = !ukr; obnov(); }, 'Зелёное - цел стоя, жёлтое - только пригнувшись, голубое - трава прячет от взгляда');

  // --- ползунки времён
  const KL = 'glaz.razrab';
  let svoi = {};
  try { svoi = JSON.parse(localStorage.getItem(KL) || '{}') || {}; } catch (e) { svoi = {}; }
  for (const k of Object.keys(svoi)) if (k in IG.NASTR && Number.isFinite(+svoi[k]) && !q.has(k)) IG.NASTR[k] = +svoi[k];
  P.append(el('div', 'zag', 'Времена (секунды) и скорости'));
  const polz = POLZ.filter(([k]) => k in IG.NASTR).map(([k, im, a, b, sh]) => {
    const l = el('label'), v = el('b'), inp = el('input');
    Object.assign(inp, { type: 'range', min: a, max: b, step: sh, value: IG.NASTR[k] });
    l.append(el('span', '', im), v, inp); P.append(l);
    const pokaz = () => { inp.value = IG.NASTR[k]; v.textContent = +(+IG.NASTR[k]).toFixed(2); l.classList.toggle('izm', Math.abs(IG.NASTR[k] - UMOLCH[k]) > 1e-6); };
    inp.oninput = () => {
      IG.NASTR[k] = +inp.value;
      if (Math.abs(IG.NASTR[k] - UMOLCH[k]) > 1e-6) svoi[k] = IG.NASTR[k]; else delete svoi[k];
      try { localStorage.setItem(KL, JSON.stringify(svoi)); } catch (e) { /* пусто */ }
      pokaz();
    };
    inp.onchange = () => inp.blur();   // стрелки снова ведут огонёк, а не ползунок
    pokaz();
    return pokaz;
  });
  const rK = ryad();
  knopka(rK, 'Скопировать числа', async (b) => {
    const izm = Object.keys(svoi).map((k) => `${k}: ${svoi[k]}`).join(', ') || 'всё по умолчанию';
    try { await navigator.clipboard.writeText(izm); b.textContent = 'Скопировано'; } catch (e) { prompt('Числа:', izm); }
    setTimeout(() => { b.textContent = 'Скопировать числа'; }, 1500);
  });
  knopka(rK, 'Сбросить', () => {
    svoi = {}; Object.assign(IG.NASTR, UMOLCH);
    try { localStorage.removeItem(KL); } catch (e) { /* пусто */ }
    polz.forEach((f) => f());
  });

  // --- состояние панели
  const obnov = () => {
    bs.forEach((b, i) => b.classList.toggle('vkl', G.chasy.mnoz === skor[i]));
    bB.classList.toggle('vkl', !!(I() && I().opt.bessmert)); bU.classList.toggle('vkl', ukr);
  };
  const svernut = () => { P.classList.toggle('svern'); try { localStorage.setItem(KL + '.sv', P.classList.contains('svern') ? '1' : ''); } catch (e) { /* пусто */ } };
  bSv.onclick = () => { svernut(); bSv.blur(); };
  let sv = null; try { sv = localStorage.getItem(KL + '.sv'); } catch (e) { /* пусто */ }
  if (sv === '1' || (sv === null && innerWidth <= 640)) P.classList.add('svern');
  document.body.appendChild(P);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const f = { BracketLeft: () => shagEtapa(-1), BracketRight: () => shagEtapa(1), Backslash: () => { G.chasy.mnoz = G.chasy.mnoz === 4 ? 1 : 4; obnov(); }, Backquote: svernut }[e.code];
    if (f && !e.repeat) { e.preventDefault(); e.stopPropagation(); f(); }
  }, true);

  // --- показ укрытий: полоски под землёй считает та же функция, что и сама игра
  const cv = el('canvas'); cv.id = 'razrabUkr'; document.body.appendChild(cv);
  const c = cv.getContext('2d');
  let kadrov = 0, tF = performance.now(), fps = 0;
  const cikl = () => {
    requestAnimationFrame(cikl);
    kadrov++;
    const t = performance.now();
    if (t - tF > 500) {
      fps = Math.round(kadrov * 1000 / (t - tF)); kadrov = 0; tF = t;
      const k = tekushij();
      kn.forEach((b, i) => b.classList.toggle('vkl', VSE[i].k === k));
      const st = I() && I().st;
      const pt = I() && I().paut;
      sost.textContent = pt ? `упал ${pt.st.padenij}  пойман ${pt.st.pojman}  ${fps} к/с` : (vIgre() ? `x ${st.ogon.x.toFixed(1)}  ${st.glaz.rezhim}  гибелей ${st.smertej}  ` : '') + fps + ' к/с';
      obnov();
    }
    const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); }
    if (cv.height !== Math.round(H * d)) { cv.height = Math.round(H * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    if (!ukr || !vIgre() || I().st.faza !== 'igra') return;
    for (let x = 0; x < W; x += 3) {
      const u = I().ukrytie(x);
      if (!u) continue;
      c.fillStyle = u.vid === 2 ? '#3dff7a' : u.vid === 1 ? '#ffd23d' : '#4dc3ff';
      c.fillRect(x, u.y + 6, 3, 5);
    }
  };
  cikl();

  // --- запуск нужного этапа
  const e0 = VSE.find((e) => e.k === etap);
  if ((e0 && e0.sob) || (!e0 && estKlyuch)) {
    const m = await import('./sobytie.js');
    G.startGotov();
    if (e0 && e0.klyuch && !estKlyuch) return;
    await m.start(G, { etap: e0 ? e0.k : '' });
    return;
  }
  IG.start(G, { srazu: true, uch: e0 ? e0.uch : undefined, sobytie: !!(e0 && e0.pokaz) });
}
