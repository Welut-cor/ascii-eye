// Музыка главы III «Вулкан». Записи собирает _igra/muzyka/vulkan.py, движок - muzyka.js.
// Барабан здесь - сам вулкан: струи лавы бьют каждые 1,5 с, это и есть такт. Внизу такт делится 3 + 3, в горле 2 + 2 + 2 - пульс чаще,
// а сетка та же. На каждой отметке основа поднимается: ля, до, ре, ми. Лава близко - ритм гуще. Перед извержением и после посадки -
// тишина, взрыв и полёт без музыки (аккорд в полёте пользователь отверг 22.12).
import { clamp, lerp, k_ } from './muzyka-obshee.js';

const TAKT = 1.5;
const NIZ = ['niz1', 'niz2', 'niz3', 'niz4'], RITM = [...NIZ, 'bar1', 'bar2', 'chast', 'vverh'];
const SHAG_UDARA = 1.4;         // отрезок набора ударов - как в vulkan.py
const ZARANEE = 0.03;           // слои меняются чуть раньше сильной доли, чтобы её удар был уже целиком новый
const OBSH = 0.85;              // чуть тише погони: впереди ещё ветер, шествие и орган
const NACHALA = [0, 4, 2, 6];   // с какого такта петли начинать очередной заход
const mimo = (x, v) => x - v * Math.round(x / v);          // насколько x мимо ближайшего кратного v

export const vulkan = {
  im: 'vulkan',
  fazy: ['vulkan'],
  petli: { gud: 24, niz1: 8 * TAKT, niz2: 8 * TAKT, niz3: 8 * TAKT, niz4: 8 * TAKT, bar1: 8 * TAKT, bar2: 8 * TAKT, chast: 4 * TAKT, vverh: 6 * TAKT },
  sami: RITM,                   // эти петли глава пускает сама - по сетке струй
  odin: ['struya', 'konec'],
  sozdat(d) {
    const { mir, k, sygrat, pustit, snyat } = d;
    // P - место в музыке, с: кратное такту - сильная доля; tak - который такт; stup - ступень высоты, -1 - ритм ещё не вступил
    const m = { D: null, idet: false, P: 0, tP: 0, tak: 0, stup: -1, sdvig: 0, oshibka: 0, blizko: 0, zahod: 0, udar: 0, sbit: 0, zhizn: 1, gluho: Math.log(16000), konec: false };

    const sob = (im, x = 0) => {
      const s = mir.scena(); if (!s) return false;
      if (im === 'sbit') { m.sbit = 0.5; return false; }
      if (im !== 'struya' || !['ucheba', 'podem'].includes(s.D.faza)) return false;
      // удар всегда вместе со струёй; если она родилась ещё до ритма и мимо доли - тише
      const e = m.idet ? mimo(m.P, TAKT) : 0;
      const litavra = m.idet && m.udar % 4 === 0, i = litavra ? 4 + Math.max(0, m.stup) : m.udar % 4;
      m.udar++;
      const vyso = clamp((s.D.o.y - s.D.lava - 0.2) / 0.8);
      return !!sygrat('struya', { ot: i * SHAG_UDARA, dl: SHAG_UDARA, gr: lerp(1, 0.65, vyso) * (Math.abs(e) < 0.05 ? 1 : 0.5), pan: clamp(1.3 * x, -0.6, 0.6) });
    };

    const vyhod = () => { Object.assign(m, { D: null, idet: false, stup: -1, zahod: 0, konec: false, sbit: 0, zhizn: 1 }); };
    // ритм с начала такта nachalo: первая сильная доля придётся на ближайшую струю
    const pusk = (s, nachalo) => {
      const sej = d.c.currentTime, do_ = s.doStrui() % TAKT;
      snyat(RITM, 0.03);
      m.idet = true; m.P = (nachalo + 24) * TAKT - do_; m.tP = sej; m.tak = Math.floor((m.P + ZARANEE) / TAKT); m.stup = -1; m.sdvig = sej; m.udar = 0;
    };

    const shag = (dt) => {
      const s = mir.scena(); if (!s) return;
      const { c, u, petli } = d, D = s.D, o = D.o, f = D.faza, sej = c.currentTime;
      if (m.D !== D) {                                    // вошли в главу или новый огонёк на отметке
        if (m.D) m.zahod++;
        snyat(RITM, 0.03);
        m.D = D; m.idet = m.konec = false; m.stup = -1; m.sbit = 0;
      }
      const gibel = f === 'gibel';
      m.zhizn += ((gibel ? 0.05 : 1) - m.zhizn) * k_(dt, gibel ? 7 : 4);
      m.sbit = Math.max(0, m.sbit - dt);
      const gluho = Math.log(gibel ? 420 : m.sbit > 0 ? 700 : 16000);
      m.gluho += (gluho - m.gluho) * k_(dt, gluho < m.gluho ? 18 : 5);
      k(u.gluho.frequency, Math.exp(m.gluho), 0.02);
      m.blizko += (clamp(1 - (o.y - D.lava - 0.12) / 0.33) - m.blizko) * k_(dt, 5);

      // --- сетка: музыка идёт по часам звука, струи - по часам игры (на 60 кадрах они на 0,5 % реже: остаток кадра
      // теряется, и сложность настроена с этим); расхождение убираем сменой скорости до 1,5 %
      if (f === 'podem' && !m.idet) pusk(s, NACHALA[m.zahod % NACHALA.length]);
      if (m.idet) {
        m.P += (sej - m.tP) * (RITM.map((im) => petli[im]).find(Boolean)?.s.playbackRate.value ?? 1); m.tP = sej;
        if (f === 'podem' && Math.abs(s.ritm() - TAKT) < 0.01) {
          const e = m.oshibka = mimo(m.P + s.doStrui(), TAKT);
          if (Math.abs(e) > 0.09 && sej - m.sdvig > 3) { m.P -= e; m.sdvig = sej; snyat(RITM, 0.04); }          // игра стояла (вкладку свернули) - вступаем заново
          else for (const im of RITM) if (petli[im]) k(petli[im].s.playbackRate, 1 - clamp(0.8 * e, -0.015, 0.015), 0.05);
        }
        const net = RITM.filter((im) => !petli[im] && d.est(im));
        if (net.length) pustit(net, sej + 0.03, m.P + 0.03);
        const tak = Math.floor((m.P + ZARANEE) / TAKT);
        if (tak !== m.tak) { m.tak = tak; if (f === 'podem') m.stup = clamp(D.chek - 1, 0, 3); }                // новая ступень - только с начала такта
      }
      if (f === 'tishina' && !m.konec) { m.konec = true; m.idet = false; snyat(RITM, 0.07); sygrat('konec'); }

      // --- кто как громко
      const gr = { gud: { hod: 0.7, ucheba: 1, podem: 0.55, gibel: 0.8 }[f] || 0 }, b = m.blizko, st = m.stup;
      NIZ.forEach((im, i) => { gr[im] = i === st ? 0.85 + 0.15 * b : 0; });
      gr.bar1 = st === 0 || st === 1 ? 0.75 + 0.25 * b : 0;
      gr.bar2 = st >= 2 ? 0.75 + 0.25 * b : 0;
      gr.chast = st >= 0 ? Math.pow(b, 1.2) : 0;
      gr.vverh = [0, 0.6, 0.8, 1][st] || 0;
      for (const im in petli) k(petli[im].g.gain, OBSH * gr[im] * m.zhizn, im === 'gud' ? 0.4 : im === 'vverh' ? 0.6 : im === 'chast' ? 0.1 : 0.01);

      // --- гул сайта и эхо: в тишине молчат и они
      const gromko = d.gromko, sel = D.izv?.posadka != null;
      d.serdce = 1 - gromko;
      d.gul = f === 'tishina' ? (D.fin?.gul ? 1 : 1 - 0.9 * gromko) : D.izv ? 1 - 0.9 * gromko : f === 'podem' || gibel ? 1 - 0.65 * gromko : 1 - 0.5 * gromko;
      d.eho = sel ? 0 : 1;
      if (D.chek >= 2) d.kachat('veter');            // записи следующей главы
    };
    return { m, shag, sob, vyhod };
  },
};
