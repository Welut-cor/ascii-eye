// Музыка игры: движок. У каждой главы свой файл (muzyka-<глава>.js) - какие записи нужны и что когда звучит; здесь - загрузка,
// петли, одиночные звуки, уступка звукам игры и громкость. Записи лежат в media/muzyka, собирают их скрипты _igra/muzyka.
// Струнные, ударные и орган: VSCO 2 Community Edition, Versilian Studios / Sam Gossner (CC0).
// Хор: Sonatina Symphonic Orchestra, Mattias Westlund (Creative Commons Sampling Plus 1.0).
// Здесь же громкость музыки и звуков игры: кнопка рядом с ♪ (меню сайта в игре скрыто).
import { clamp, lerp, k_ } from './muzyka-obshee.js';
import { ravnina } from './muzyka-ravnina.js';
import { pautina } from './muzyka-pautina.js';
import { vulkan } from './muzyka-vulkan.js';
import { veter } from './muzyka-veter.js';
import { ugli } from './muzyka-ugli.js';
import { lestnica } from './muzyka-lestnica.js';
import { boj } from './muzyka-boj.js';
import { vershina } from './muzyka-vershina.js';

const GLAVY = [ravnina, pautina, vulkan, veter, ugli, lestnica, boj, vershina];
const OT = 0.2;                 // петля крутится с этого места записи: запас от задержки mp3. Первый раз играет с самого начала: s в pustit - место в нотах
const USIL = 2;                 // во столько раз записи громче задуманного (ravnina.py, sborka.py)
const BAZA = 1.05 / USIL;       // музыка против звуков игры - как в образце
const EHO = 0.35;               // громкость эха сайта (verb в index.html)
const OBYCH = 0.7;              // положение ползунка, при котором всё звучит как задумано
const KLUCH = 'glaz.igra.zvuk';
const sila = (v) => Math.pow(v / OBYCH, 1.6);

// st - состояние игры (igra.js); mir - что главам нужно знать о ней: ritmX, konecX, opt, bezVhoda(), scena() - сцена текущей главы, kartin() - сколько картин на лестнице
export function sozdatMuzyku(G, st, mir) {
  const { sound } = G;
  const ur = { muz: OBYCH, zvuk: OBYCH };
  try {
    const bylo = JSON.parse(localStorage.getItem(KLUCH) || '{}') || {};
    for (const i of ['muz', 'zvuk']) if (Number.isFinite(bylo[i])) ur[i] = clamp(bylo[i]);
  } catch (e) { /* пусто */ }

  // --- узлы: петли -> «глухо» (фильтр) -> уступка -> общая громкость -> мягкий предел -> выход; одиночные - мимо фильтра и уступки
  let c = null, u = null, bufy = {}, zagr = false, petli = null, gl = null, faza = '';
  const cel = new WeakMap(), skach = {};      // WeakMap: параметры отзвучавших записей не держим
  // новая цель параметра; одинаковые подряд не шлём, чтобы не копить события
  const k = (p, v, tau) => {
    const b = cel.get(p);
    if (b !== undefined && Math.abs(b - v) <= 0.004 * Math.max(Math.abs(v), 0.05)) return;
    cel.set(p, v); p.setTargetAtTime(v, c.currentTime, tau);
  };
  const sozdat = () => {
    c = sound.ctx;
    u = { gluho: c.createBiquadFilter(), ustup: c.createGain(), shina: c.createGain(), odin: c.createGain(), predel: c.createWaveShaper(), vniz: c.createGain(), zvuki: c.createGain() };
    u.gluho.type = 'lowpass'; u.gluho.Q.value = 0.5; u.gluho.frequency.value = 16000;
    u.shina.gain.value = u.zvuki.gain.value = 0;
    // до 0,8 ровно, дальше скругление; на входе половина уровня, чтобы хватило запаса
    const kr = new Float32Array(2049);
    for (let i = 0; i < kr.length; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); kr[i] = a < 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); }
    u.predel.curve = kr; u.vniz.gain.value = 0.5;
    u.gluho.connect(u.ustup); u.ustup.connect(u.shina); u.odin.connect(u.shina);
    u.shina.connect(u.vniz); u.zvuki.connect(u.vniz); u.vniz.connect(u.predel); u.predel.connect(c.destination);
    if (sound.recDest) u.predel.connect(sound.recDest);
  };
  // по три файла за раз; оборвалось - ещё две попытки
  const ochered = [0, 0, 0].map(() => Promise.resolve());
  const brat = async (im) => {
    for (let i = 1; ; i++) {
      try {
        const r = await fetch(new URL(`./media/muzyka/${im}.mp3`, import.meta.url), { signal: AbortSignal.timeout?.(20000) });
        if (!r.ok) throw new Error(r.status);
        return await r.arrayBuffer();
      } catch (e) {
        if (i === 3) { console.warn('музыка:', im, e); return null; }
        await new Promise((f) => setTimeout(f, 500 * i));
      }
    }
  };
  // скачать записи главы. Распаковываем только при входе в неё: распакованные занимают десятки мегабайт
  const kachat = (im) => {
    const g = GLAVY.find((x) => x.im === im);
    const odin = typeof g?.odin === 'function' ? g.odin(mir) : g?.odin;      // список может зависеть от игры; null - ещё не известен
    if (odin && sound.on) skach[im] ||= [...odin, ...Object.keys(g.petli)].map((z, i) => [z, (ochered[i % 3] = ochered[i % 3].then(() => brat(`${im}-${z}`)))]);
    return skach[im];
  };
  const zagruzit = () => {
    if (zagr) return;
    const spisok = kachat(gl.im); if (!spisok) return;
    const b = bufy = {}, glava = gl.im;
    delete skach[gl.im];
    zagr = true;
    for (const [im, zapros] of spisok) zapros.then(async (dannye) => {
      // подкачка сорвалась ещё в прошлой главе - связь могла вернуться: просим снова, пока глава идёт
      for (let i = 0; !dannye && i < 8 && bufy === b; i++) { await new Promise((f) => setTimeout(f, 3000)); if (bufy === b) dannye = await brat(`${glava}-${im}`); }
      if (dannye && bufy === b) try { b[im] = await c.decodeAudioData(dannye); } catch (e) { console.warn('музыка:', im, e); }
    });
  };
  // пустить петли все сразу: kogda - по часам звука, s - с какого места петли
  // ot0 - откуда крутить, когда петля дошла до конца (по умолчанию - сначала); это середина записи, запас OT ей не нужен
  const pustit = (imena, kogda = c.currentTime + 0.03, s = 0, ot0 = 0) => {
    snyat(imena, 0.04);
    for (const im of imena) {
      if (!bufy[im]) continue;
      const dl = gl.petli[im], na = ot0 || OT, po = ot0 ? dl : OT + dl, q = c.createBufferSource(), g = c.createGain();
      q.buffer = bufy[im]; q.loop = true; q.loopStart = na; q.loopEnd = po;
      g.gain.value = 0; q.connect(g); g.connect(u.gluho); q.start(kogda, s < po ? s : na + (s - po) % (po - na));
      petli[im] = { s: q, g };
    }
  };
  const snyat = (imena, tau) => {
    for (const im of imena) {
      const p = petli?.[im]; if (!p) continue;
      k(p.g.gain, 0, tau); p.s.stop(c.currentTime + 7 * tau + 0.05); cel.delete(p.g.gain); cel.delete(p.s.playbackRate); delete petli[im];
    }
  };
  const zvuchat = new Set();      // одиночные звуки, которые ещё не доиграли
  // глава кончилась: всё замолкает, записи отпускаем - телефону нужна память
  const otpustit = () => {
    if (petli) snyat(Object.keys(petli), 0.3);
    for (const z of zvuchat) { const t = z.hvost === true ? 0.9 : z.hvost || 0.15; z.g.gain.setTargetAtTime(0, c.currentTime, t); z.s.stop(c.currentTime + 7 * t); }
    zvuchat.clear();
    petli = null; bufy = {}; zagr = false;
  };
  // одиночный звук; ot и dl - отрезок записи, если в ней их несколько; kogda - по часам звука; pan - слева (-1) или справа (1);
  // krug: [a, b] - дойдя до b, крутить этот отрезок записи, пока не остановят; vverh - за сколько секунд набрать громкость;
  // hvost - последний звук главы: после её конца гаснет медленно (число - насколько, с; true - 0,9)
  // kuda: 'odin' - мимо фильтра и уступки; 'gluho' - через них, как петли; 'zvuki' - это звук игры, его громкость - ползунок «Звуки»
  const sygrat = (im, { gr = 1, ot = 0, dl, kogda = 0, pan = 0, krug, vverh = 0, hvost = false, kuda = 'odin' } = {}) => {
    if (!bufy[im] || !sound.on || c.state !== 'running' || !((kuda === 'zvuki' ? ur.zvuk : ur.muz) > 0)) return null;
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = bufy[im]; g.gain.value = vverh ? 0 : gr; s.connect(g);
    if (vverh) g.gain.setTargetAtTime(gr, Math.max(kogda, c.currentTime), vverh / 3);
    if (krug) { s.loop = true; [s.loopStart, s.loopEnd] = krug; }
    if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(u[kuda]); } else g.connect(u[kuda]);
    if (dl) s.start(kogda, ot, dl); else s.start(kogda, ot);
    const z = { s, g, hvost }; zvuchat.add(z); s.onended = () => { zvuchat.delete(z); z.vse = true; };
    return z;
  };

  // то, чем пользуются главы
  const d = { st, mir, k, sygrat, pustit, snyat, kachat, gul: 1, serdce: 1, eho: 1, gromko: 1, get c() { return c; }, get u() { return u; }, get petli() { return petli; }, est: (im) => !!bufy[im] };
  const ekz = Object.fromEntries(GLAVY.map((g) => [g.im, g.sozdat(d)]));
  let sloman = false, vneT = 0;

  const upal = (e) => { sloman = true; console.warn('музыка:', e); sound.gul = sound.serdce = 1; if (sound.ehoG) sound.ehoG.gain.value = EHO; if (u) { u.shina.gain.setTargetAtTime(0, c.currentTime, 0.1); otpustit(); } };
  const shag = (dt, t) => { if (!sloman) try { shag_(Math.min(dt, 0.1), t); } catch (e) { upal(e); } };
  // событие сцены; true - музыка сыграла его сама
  const sob = (im, ...eshche) => {
    if (sloman || !gl || !petli) return false;
    try { return !!ekz[gl.im].sob?.(im, ...eshche); } catch (e) { upal(e); return false; }
  };
  const shag_ = (dt, t) => {
    knopka();
    const novaya = st.faza !== faza; faza = st.faza;
    const nov = GLAVY.find((g) => g.fazy.includes(faza)) || null;
    if (nov) vneT = 0; else vneT += dt;
    if (nov !== gl && (nov || vneT > 0.3)) {
      if (gl) { ekz[gl.im].vyhod(); if (c) otpustit(); }
      gl = nov;
    }
    if (nov && sound.on && sound.ctx) { if (!u) sozdat(); zagruzit(); }
    d.gul = d.serdce = d.eho = 1; d.gromko = Math.min(1, sila(ur.muz));
    if (u) {
      k(u.shina.gain, sound.on && !document.hidden ? BAZA * sila(ur.muz) : 0, 0.12);
      k(u.zvuki.gain, sound.on && !document.hidden ? BAZA * sila(ur.zvuk) : 0, 0.12);
      if (nov && c.state === 'running') {      // браузер придержал звук - не копим записи, начнём с нужного места, когда отпустит
        // каждая петля вступает, как только загрузилась: одна застрявшая запись не держит остальные
        petli ||= {};
        const novye = Object.keys(nov.petli).filter((im) => bufy[im] && !petli[im] && !nov.sami?.includes(im));
        if (novye.length) pustit(novye);
        ekz[nov.im].shag(dt, t, novaya);
      }
    }
    // гул сайта и сердце уступают музыке столько, сколько просит глава
    sound.gul = lerp(sound.gul, d.gul, k_(dt, 1));
    sound.serdce = d.serdce;
    if (u && sound.ehoG) k(sound.ehoG.gain, EHO * d.eho, d.eho ? 0.5 : 0.06);
  };

  // --- громкость: кнопка и два ползунка
  const css = document.createElement('style');
  css.textContent = `#grom{position:fixed;top:12px;right:64px;width:44px;height:44px;padding:0;border:1px solid var(--line);background:rgba(0,0,0,.55);color:var(--b);border-radius:11px;cursor:pointer;z-index:6;display:grid;place-items:center}
#grom:hover,#grom[aria-expanded="true"]{border-color:var(--b)}#grom:focus-visible{outline:2px solid var(--a);outline-offset:2px}
#gromP{position:fixed;top:64px;right:12px;width:min(236px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px 8px;background:rgba(5,2,3,.92);border:1px solid var(--line);border-radius:13px;z-index:6;color:var(--a)}
#gromP label{display:block;font-size:13px}#gromP input{display:block;height:34px;margin:0;touch-action:none;cursor:pointer}#grom[hidden],#gromP[hidden]{display:none}`;
  document.head.appendChild(css);
  const kn = document.createElement('button');
  kn.id = 'grom'; kn.type = 'button'; kn.hidden = true;
  kn.setAttribute('aria-label', 'Громкость'); kn.setAttribute('aria-expanded', 'false');
  kn.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 2v16M14 2v16"/><path d="M3 7h6M11 13h6" stroke-width="3.4"/></svg>';
  const pan = document.createElement('div');
  pan.id = 'gromP'; pan.hidden = true;
  pan.innerHTML = '<label>Музыка<input type="range" min="0" max="1" step="0.05" data-i="muz"></label><label>Звуки<input type="range" min="0" max="1" step="0.05" data-i="zvuk"></label>';
  document.body.append(kn, pan);
  const zvuki = () => sound.gromko(sila(ur.zvuk));
  for (const p of pan.querySelectorAll('input')) {
    p.value = ur[p.dataset.i];
    p.addEventListener('input', () => {
      ur[p.dataset.i] = +p.value;
      if (p.dataset.i === 'zvuk') zvuki();
      try { localStorage.setItem(KLUCH, JSON.stringify(ur)); } catch (e) { /* пусто */ }
    });
    p.addEventListener('change', () => p.blur());   // клавиши снова у огонька
  }
  const otkryt = (da) => { pan.hidden = !da; kn.setAttribute('aria-expanded', String(da)); };
  kn.addEventListener('click', () => { otkryt(pan.hidden); kn.blur(); });
  const knopka = () => {
    const vidno = sound.on && document.body.classList.contains('igra');
    if (kn.hidden === vidno) { kn.hidden = !vidno; if (!vidno) otkryt(false); }
  };
  // раньше обработчиков игры: касание ползунка - не бег, касание мимо закрывает панель
  const kasanie = (e) => {
    if (e.target.closest?.('#gromP,#grom')) e.stopImmediatePropagation();
    else if (!pan.hidden) otkryt(false);
  };
  // вкладку свернули: шаги игры стоят, глушим сами и музыку, и звуки сайта (ветер шипел бы на той же громкости)
  const spryatalas = () => {
    if (u && document.hidden) for (const q of [u.shina, u.zvuki]) k(q.gain, 0, 0.1);
    if (gl && sound.on && sound.master) sound.master.gain.setTargetAtTime(document.hidden ? 0 : 0.75 * (sound.ur ?? 1), sound.ctx.currentTime, 0.1);
  };
  // звук включили мышью - фокус с кнопки снимаем, иначе следующий пробел в игре выключит его снова
  const kn2 = document.getElementById('snd'), otpustitZnak = (e) => { if (e.detail && gl) kn2.blur(); };
  kn2?.addEventListener('click', otpustitZnak);
  addEventListener('pointerdown', kasanie, true);
  document.addEventListener('visibilitychange', spryatalas);
  zvuki();

  const stop = () => {
    removeEventListener('pointerdown', kasanie, true); kn2?.removeEventListener('click', otpustitZnak);
    document.removeEventListener('visibilitychange', spryatalas);
    css.remove(); kn.remove(); pan.remove();
    sound.gul = sound.serdce = 1; sound.gromko(1);
    if (u && sound.ehoG) k(sound.ehoG.gain, EHO, 0.3);
    if (u) { k(u.shina.gain, 0, 0.25); k(u.zvuki.gain, 0, 0.25); const x = u; setTimeout(() => x.predel.disconnect(), 2500); otpustit(); }
    sloman = true;
  };
  return { shag, stop, sob, m: ekz.ravnina.m, glavy: ekz, ur, petli: () => petli, uzly: () => u, zapisi: () => Object.keys(bufy) };
}
