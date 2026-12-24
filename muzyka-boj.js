// Музыка главы VII «Орган» (зал и бой) и дорогие звуки ударов. Музыку собирает _igra/muzyka/boj.py, звуки - _igra/muzyka/boj_zvuki.py, движок - muzyka.js.
// Пассакалия: мелодия Блика, сыгранная вдвое медленнее, длится ровно одно заклинание и лежит в басу каждого. Он играет украденное снова и снова,
// доходит до предпоследней ноты и начинает заново, каждый раз выше и громче. Последняя нота (ля) здесь не звучит нигде.
// Запись всегда стоит на том же месте, что и бой: свернули вкладку, погас, повернули телефон - музыка идёт с нужной доли. Мелкое расхождение часов убирает скорость.
// Удары ставятся по часам звука чуть заранее, поэтому совпадают с картинкой. Огонёк погас - орган теряет воздух: высота и громкость падают.
import { clamp } from './muzyka-obshee.js';

const GR = 1.5;                                       // GR в lestnica.py: с такой громкостью записи сведены
const VSTUP = 2.4, VYHOD = 14.3, VSPYH = 2.4;         // с какой секунды: такт вступления заклинания; орган играет сам (ZAL.glaza); столб огня (KON.vspyh) - boj-pravila.js
// звуки лежат подряд в одной записи: [с какой секунды, длина, сколько вариантов] - печатает boj_zvuki.py
export const ZV = { stolb: [0.1, 1.5, 4], vdoh: [6.3, 1.25, 1], volna: [7.6, 1.9, 3], lyazg: [13.45, 0.8, 2], cep: [15.15, 1.5, 4], kamen: [21.35, 1.1, 5], kolca: [27.1, 3.6, 1], somk: [30.75, 1.8, 3], popal: [36.3, 0.9, 2], smeh: [38.2, 1.4, 1],
  pogas: [39.65, 2.4, 1], snova: [42.1, 1.7, 1], zubec: [43.85, 3.4, 1], vstal: [47.3, 2.8, 1], glaza: [50.15, 2.4, 1], svet: [52.6, 4.6, 1], zamer: [57.25, 2.2, 1], prolom: [59.5, 4.6, 1], plita: [64.15, 1.3, 5], vverh: [70.9, 3.0, 1] };
const PROMEZH = 0.05;                                 // между вариантами одного звука
// Вход в зал: орган слышен сначала издали, глухо, и открывается, пока огонёк входит (отзыв 24.12: «начинается резко очень»). 0 - вошёл, 1 - у органа
const VHOD = 3.6, izdali = (T) => { const x = clamp(T / VHOD); return x * x * (3 - 2 * x); };
const gromVhod = (T) => Math.pow(10, -32 * Math.pow(1 - izdali(T), 1.3) / 20), glushVhod = (T) => 260 * Math.pow(16000 / 260, izdali(T));

export const boj = {
  im: 'boj',
  fazy: ['boj'],
  petli: {},
  odin: ['zvuki', 'v1', 'zal', 'vyhod', 'v2', 'v3', 'v4', 'v5', 'podem'],
  sozdat(d) {
    const { mir, k, sygrat, kachat } = d;
    // im - какая запись ведёт, z - её звук, t0 и p0 - по часам звука: когда и на каком месте записи, r - скорость; vroz - сколько секунд она уже врозь с боем;
    // gluho - до какого мига приглушено попаданием; sej - часы звука на прошлом шаге; zvuki - что ещё звенит
    const nol = () => ({ D: null, im: '', z: null, t0: 0, p0: 0, r: 1, gluho: 0, sej: 0, vroz: 0, zvuki: [], kolca: false, smehT: -9, bylo: {} });
    const m = nol();
    const zamolk = (z, tau) => { if (z?.g && !z.vse) { z.g.gain.setTargetAtTime(0, d.c.currentTime, tau); z.s.stop(d.c.currentTime + 8 * tau); } };
    const vyhod = () => { if (d.u) { k(d.u.gluho.frequency, 16000, 0.2); k(d.u.ustup.gain, 1, 0.2); } Object.assign(m, nol()); };
    const zapazd = () => Math.min(0.06, d.c.outputLatency || d.c.baseLatency || 0);      // звук выходит из колонок позже, чем картинка на экран

    // один из вариантов звука, не тот же, что в прошлый раз
    const zvuk = (im, { gr = 1.5, pan = 0, cherez = 0, n } = {}) => {
      const [ot, dl, skolko] = ZV[im]; let i = n ?? Math.floor(Math.random() * skolko); if (n === undefined && skolko > 1 && i === m.bylo[im]) i = (i + 1) % skolko; m.bylo[im] = i;
      const z = sygrat('zvuki', { kuda: 'zvuki', gr, pan: clamp(pan, -0.8, 0.8), ot: ot + i * (dl + PROMEZH), dl, kogda: cherez > 0 ? d.c.currentTime + cherez : 0, hvost: im === 'vverh' });
      m.zvuki = m.zvuki.filter((q) => !q.vse); if (z) m.zvuki.push(z); return z;
    };
    // чтобы удар пробил орган, музыка на миг уступает
    const ustup = (skolko, na, cherez = 0) => { const g = d.u.ustup.gain, t = d.c.currentTime + cherez; g.setTargetAtTime(skolko, t, 0.012); g.setTargetAtTime(1, t + na, 0.11); };

    // удары, до которых осталось меньше шага: ставим точно в свой миг
    const udary = (D) => {
      const po = D.ud.filter((u) => !u.zv && u.h - D.t < 0.075 && u.h - D.t > -0.12); if (!po.length) return;
      const cherez = Math.max(0, po[0].h - D.t - zapazd()), W = D.P[0]; let est = null;
      if (D.n === 0) { const u = po[0]; est = zvuk('stolb', { gr: 1.35 + 0.05 * u.k.length, pan: (u.k.reduce((a, x) => a + x, 0) / u.k.length + 0.5) / D.g.klav - 0.5, cherez }); }
      else if (D.n === 1) est = zvuk('volna', { gr: 1.6, cherez });
      else if (D.n === 2) po.slice(0, 2).forEach((u, i) => { est = zvuk('cep', { gr: i ? 1 : 1.65, pan: (u.l[0] + u.l[2]) / W, cherez: cherez + 0.03 * i }); });
      else if (D.n === 3) { const r = (u) => Math.hypot(u.x - D.o.x, u.y - D.o.y); po.sort((a, b) => r(a) - r(b)).slice(0, 2).forEach((u, i) => { est = zvuk('kamen', { gr: (i ? 0.8 : 1.5) * (1 - 0.35 * clamp(r(u) / W)), pan: 1.2 * u.x / W, cherez: cherez + 0.035 * i }); }); }
      if (!est) return;      // звук выключен - попробуем на следующем шаге
      for (const u of po) u.zv = 1;
      ustup(0.72, 0.09, cherez);
    };

    const sob = (im) => {
      const D = mir.scena()?.D; if (!D || !d.est('zvuki')) return false;
      if (im === 'udar') return true;                 // уже поставлен заранее
      if (im === 'gotov') { if (D.n === 1) zvuk('vdoh', { gr: D.t > 5 ? 0.8 : 1.3 }); else if (D.n === 2) zvuk('lyazg', { gr: 1.1 }); return true; }
      if (im === 'somknulos') { zvuk('somk', { gr: 1.1 + 0.03 * D.t }); return true; }
      if (im === 'popal') {
        const sej = d.c.currentTime; zvuk('popal', { gr: 1.9, pan: D.o.x / D.P[0] }); m.gluho = sej + 0.34;
        if (sej - m.smehT > 4 && D.zh >= 1) { zvuk('smeh', { gr: 1.5, cherez: 0.3 }); m.smehT = sej; }
        return true;
      }
      if (im === 'pogas') { zvuk('pogas', { gr: 1.6 }); return true; }
      if (im === 'propusk') { for (const z of m.zvuki) zamolk(z, 0.05); m.zvuki = []; return true; }      // гонг выхода не должен звенеть в первом заклинании
      const [zv, op] = { snova: ['snova', { gr: 1.5 }], vystoyal: ['zubec', { gr: 1.6 }], vstal: ['vstal', { gr: 1.7 }], glaza: ['glaza', { gr: 1.4 }], svet: ['svet', { gr: 1.7 }], zamerli: ['zamer', { gr: 1.5 }], shlop: ['somk', { gr: 1.8 }], vspyshka: ['stolb', { gr: 1.9 }], prolom: ['prolom', { gr: 1.7 }], vverh: ['vverh', { gr: 1.6 }] }[im] || [];
      if (zv) { zvuk(zv, op); return true; }
      return im === 'obryv' && m.im === 'zal';
    };

    // какая запись и на каком месте должна звучать сейчас
    const nado = (D) => {
      if (D.faza === 'zal') return D.T < 6.2 ? ['zal', D.T] : D.T >= VYHOD - 0.02 ? ['vyhod', D.T - VYHOD] : null;
      if (D.faza === 'boj') return ['v' + (D.n + 1), D.t + VSTUP];
      if (D.faza === 'konec' && D.T >= VSPYH - 0.02) return ['podem', D.T - VSPYH];
      return null;
    };
    const mesto = (sej) => m.p0 + (sej - m.t0) * m.r;
    const nachat = (im, p, skoro) => {
      const kogda = d.c.currentTime + 0.02, ot = Math.max(0, p + 0.02 + zapazd()), z = sygrat(im, { kuda: 'gluho', gr: im === 'zal' ? GR * gromVhod(p) : GR, ot, kogda, vverh: skoro ? 0 : 0.12, hvost: 0.7 });
      if (z) Object.assign(m, { im, z, t0: kogda, p0: ot, r: 1 }); return z;
    };

    const shag = (dt) => {
      const D = mir.scena()?.D; if (!D) return;
      const sej = d.c.currentTime, gromko = d.gromko;
      if (m.D !== D) { zamolk(m.z, 0.05); const b = m.bylo; Object.assign(m, nol(), { D, bylo: b }); }
      // вкладку сворачивали: часы звука ушли вперёд, а бой стоял. Удары, поставленные заранее, прозвучали в тишине - ставим снова
      const proval = m.sej && sej - m.sej > 0.4; m.sej = sej; if (proval) for (const u of D.ud) if (u.h > D.t) u.zv = 0;
      if (D.n >= 3) kachat('vershina');
      const n = nado(D);
      if (n) {
        if (m.im !== n[0] || !m.z) {
          // прошлая вариация доигрывает эхо сама; сцену пропустили или запись сменилась не вовремя - уводим
          if (d.est(n[0])) { const byl = m.im, z = m.z, vovremya = n[1] < 0.2; if (nachat(n[0], n[1], vovremya) && z && byl !== n[0] && !(vovremya && mesto(sej) >= 0 && byl[0] === 'v')) zamolk(z, 0.08); }
        } else {
          const raz = n[1] + zapazd() - mesto(sej);
          m.vroz = Math.abs(raz) > 0.055 ? m.vroz + dt : 0;
          if (Math.abs(raz) > 0.15 || m.vroz > 0.2) { m.vroz = 0; const z = m.z; if (nachat(n[0], n[1], false)) zamolk(z, 0.03); }
          else if (!m.z.vse) { const r = Math.abs(raz) > 0.02 ? 1 + clamp(raz * 0.4, -0.012, 0.012) : 1; if (Math.abs(r - m.r) > 0.0015) { m.p0 = mesto(sej); m.t0 = sej; m.r = r; m.z.s.playbackRate.setValueAtTime(r, sej); } }
        }
      } else if (D.faza === 'gibel' && m.z) {
        // мехи опустели: трубы сползают вниз и смолкают
        const p = m.z.s.playbackRate, g = m.z.g.gain; p.cancelScheduledValues(sej); p.setValueAtTime(m.r, sej); p.exponentialRampToValueAtTime(0.52, sej + 0.9); g.setTargetAtTime(0, sej + 0.12, 0.24); m.z.s.stop(sej + 2); m.z = null; m.im = '';
      }
      if (D.faza === 'boj' && d.est('zvuki')) {
        udary(D);
        if (D.n === 4 && !m.kolca && D.t > -0.075) { if (D.t < 0.3 && !zvuk('kolca', { gr: 1.7, cherez: Math.max(0, -D.t - zapazd()) })) { /* звук выключен */ } else m.kolca = true; }
        if (D.n !== 4 || D.t < -0.2) m.kolca = false;
      }
      const vhod = D.faza === 'zal' && m.im === 'zal' && m.z && !m.z.vse; if (vhod) k(m.z.g.gain, GR * gromVhod(D.T), 0.06);
      // попало - на треть секунды всё глохнет, как под водой; погас - глухо, пока не вспыхнет
      k(d.u.gluho.frequency, D.faza === 'gibel' ? 700 : sej < m.gluho ? 520 : vhod || (D.faza === 'zal' && D.T < 1) ? glushVhod(D.T) : 16000, sej < m.gluho || vhod ? 0.015 : 0.09);
      d.gul = D.faza === 'zal' && D.T > 7 && D.T < VYHOD ? 1 - 0.75 * gromko : 1 - gromko; d.serdce = 1 - gromko;
    };
    return { m, shag, sob, vyhod };
  },
};
