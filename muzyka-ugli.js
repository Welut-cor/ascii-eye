// Музыка главы V «Те, кто не дошёл». Записи собирает _igra/muzyka/ugli.py, движок - muzyka.js.
// Хор без слов ведут сами огни: первый оживший приводит один голос, дальше голоса прибавляются - всего шесть. Огни после гибели
// гаснут - уходят и голоса. Пока Глаз смотрит на другого, хор открыт; ищет - приглушён; перед ударом почти тишина.
// Под башней - полный хор. На воротах он распадается, загадка почти пустая: каждый вопрос гасит один высокий тон.
// Узнал лжеца - вдох, выдох и сразу ворота, единственный мажор. Ошибся - огонь разгорается вместе с дрожью струн и барабанами, вспышка обрывает всё.
// Под последним взглядом Глаза отзываются огоньки наверху башни, по ноте на каждого. Лжеца музыка не выдаёт: сторожа звучат одинаково.
import { k_ } from './muzyka-obshee.js';

const TAKT = 5, KRUG = 8 * TAKT;
const HOR = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'], POLE = ['osn', 'trev', ...HOR];
const VSTUP = [1, 3, 5, 7, 9, 11];                    // со скольких огней поёт каждый голос
const UR = [0.72, 0.76, 0.8, 0.82, 0.84, 0.86];        // хор нарастает: с каждым голосом громче
const VOPROSY = ['vop1', 'vop2', 'vop3'], ZAGADKA = ['zag', ...VOPROSY];
const KOL = ['G4', 'A4', 'A#4', 'C5', 'D5'], KOL_DL = 5;
const OZHIL = ['D5', 'C5', 'D5', 'D5', 'D5', 'C5', 'D5', 'D5'], DOSHEL = ['A4', 'G4', 'A#4', 'A4', 'A4', 'G4', 'A#4', 'A4'];   // колокол по тактам, в созвучии
const U_BASHNI = ['pechat', 'duhi', 'ispytanie', 'ugadal', 'vrata'];
const VOZ = 12, VOZ_DL = 4.2;                         // нот у огоньков наверху и сколько места у каждой в записи

export const ugli = {
  im: 'ugli',
  fazy: ['ugli'],
  petli: { osn: KRUG, trev: 2 * TAKT, zag: 4 * TAKT, ...Object.fromEntries([...HOR.map((g) => [g, KRUG]), ...VOPROSY.map((v) => [v, 2 * TAKT])]) },
  sami: [...POLE, ...ZAGADKA],
  odin: ['kol', 'pechat', 'pobeda', 'ogonb', 'ogonm', 'voz', 'vrata', 'vzglyad'],
  sozdat(d) {
    const { mir, k, sygrat, pustit, snyat } = d;
    // P - место в круге, с; zagT - когда началась загадка (по часам звука), 0 - молчит; kol - колокола, которые ещё звенят; noty - ноты огоньков наверху, которые ещё тянутся; otvet - что звучит после ответа (победа или сборка заклинания); golosov - сколько голосов слышно
    const m = { D: null, idet: false, P: 0, tP: 0, vstup: 0, zagT: 0, kol: [], noty: [], pech: null, otvet: null, vrata: null, golosov: 0, tish: false, gluho: Math.log(16000) };
    const zamolk = (z, tau) => { if (z?.g && !z.vse) { z.g.gain.setTargetAtTime(0, d.c.currentTime, tau); z.s.stop(d.c.currentTime + 8 * tau); } };
    const odnovse = (tau) => { for (const z of [m.pech, m.otvet, m.vrata, m.vzg, ...m.noty, ...m.kol]) zamolk(z, tau); m.pech = m.otvet = m.vrata = m.vzg = null; m.noty = []; m.kol = []; };
    const vyhod = () => { Object.assign(m, { D: null, idet: false, zagT: 0, kol: [], noty: [], pech: null, otvet: null, vrata: null, vzg: null, golosov: 0, tish: false }); };
    const kolokol = (noty, gr, pan) => {
      if (!m.idet) return null;
      const i = KOL.indexOf(noty[Math.floor(m.P / TAKT) % 8]);
      const z = sygrat('kol', { ot: i * KOL_DL, dl: KOL_DL, gr, pan });
      m.kol = m.kol.filter((q) => !q.vse); if (z) m.kol.push(z);
      return z;
    };

    const sob = (im) => {
      const D = mir.scena()?.D; if (!D || D !== m.D) return false;
      if (im === 'otdal') return !!kolokol(OZHIL, 1);
      if (im === 'sgorel') { for (const z of m.kol) zamolk(z, 0.15); m.kol = []; return false; }
      if (im === 'doshel' && D.faza === 'sgorel') return true;      // огни сейчас погаснут - встречать некого
      if (im === 'doshel') return !!kolokol(DOSHEL, 0.4, 0.5);
      if (im === 'pechat') { m.idet = false; snyat(POLE, 0.4); return !!(m.pech = sygrat('pechat')); }
      if (im === 'duhi') return !!m.pech && !m.pech.vse;
      if (im === 'ugadal' || im === 'pozhar') { zamolk(m.pech, 0.2); m.zagT = 0; snyat(ZAGADKA, 0.25); return !!(m.otvet = im === 'ugadal' ? sygrat('pobeda', { gr: 0.85 }) : sygrat(D.razgar > 3 ? 'ogonb' : 'ogonm', { gr: 1.45 })); }
      if (im === 'sozhgli') { odnovse(0.03); snyat([...POLE, ...ZAGADKA], 0.03); m.tish = true; return false; }
      if (im === 'vozrozhd') { m.tish = false; return false; }
      if (im === 'golos') {
        // огней меньше двенадцати - ноты всё равно проходят весь путь снизу вверх
        const n = D.og.length, j = n > 1 ? Math.round((D.golosov - 1) * (VOZ - 1) / (n - 1)) : 4;
        const z = sygrat('voz', { ot: j * VOZ_DL, dl: VOZ_DL, gr: 1, pan: (D.golosov % 2 ? -1 : 1) * 0.35, hvost: true });
        if (z) m.noty.push(z);
        return !!z;
      }
      if (im === 'vrata') { m.tish = false; return !!(m.vrata = sygrat('vrata', { gr: 1.6 })); }
      if (im === 'vzglyad') return !!(m.vzg = sygrat('vzglyad', { hvost: true }));
      return false;
    };

    const shag = (dt) => {
      const D = mir.scena()?.D; if (!D) return;
      const { c, u, petli } = d, F = D.faza, sej = c.currentTime, gromko = d.gromko;
      if (m.D !== D) { snyat([...POLE, ...ZAGADKA], 0.05); if (m.D) odnovse(0.05); vyhod(); m.D = D; }
      if (D.og.length >= 3 || U_BASHNI.includes(F)) d.kachat('lestnica');      // записи следующей главы
      const pole = F === 'put' || F === 'sgorel' || F === 'spusk', sgorel = F === 'sgorel', g = D.g;

      // --- поле: основа и голоса идут одним кругом, опоздавшая запись вступает на своё место
      if (!m.idet && pole && (d.est('osn') || D.T > 5) && D.T > 0.3) { m.idet = true; m.P = 0; m.tP = sej + 0.03; m.vstup = 1; }
      if (m.idet) {
        if (sej > m.tP) { m.P = (m.P + sej - m.tP) % KRUG; m.tP = sej; }
        const net = POLE.filter((im) => !petli[im] && d.est(im));
        if (net.length) pustit(net, Math.max(sej, m.tP) + 0.03, m.P + 0.03);
        m.vstup = Math.max(0, m.vstup - dt / 2);
        const n = D.og.length, r = g.rezhim, vidno = g.vidit && !sgorel;
        m.golosov = VSTUP.filter((v) => n >= v).length;
        const hor = sgorel ? 0.3 : r === 'zamah' ? 0.1 : r === 'udar' ? 0.35 : r === 'slep' ? 1.12 : r === 'sled' ? 1 : D.zaKamnem ? 0.85 : 0.7;
        const osn = sgorel ? 0.5 : r === 'zamah' ? 0.4 : r === 'udar' ? 0.7 : 1;
        const trev = sgorel || r === 'udar' ? 0 : r === 'zamah' ? 1.3 : vidno && r === 'poisk' ? 0.35 + 0.5 * Math.min(1, g.na / 0.3) : 0;
        const tau = r === 'zamah' || sgorel ? 0.07 : m.vstup > 0 ? 0.8 : 0.45;
        for (const im in petli) {
          const i = HOR.indexOf(im);
          if (im === 'osn') k(petli[im].g.gain, osn, tau);
          else if (im === 'trev') k(petli[im].g.gain, trev, trev > 0.9 ? 0.07 : 0.25);
          else if (i >= 0) k(petli[im].g.gain, i < m.golosov ? UR[m.golosov - 1] * hor : 0, tau);
        }
      }
      // за камнем глуше: слышно, что огонёк укрыт
      const gluho = Math.log(sgorel ? 420 : pole && D.zaKamnem ? 2200 : 16000);
      m.gluho += (gluho - m.gluho) * k_(dt, gluho < m.gluho ? 8 : 3);
      k(u.gluho.frequency, Math.exp(m.gluho), 0.03);

      // --- загадка
      if (F === 'pechat' && !m.pech && D.t < 1 && d.est('pechat')) m.pech = sygrat('pechat', { ot: D.t });      // начали прямо от ворот
      if (F === 'duhi' || F === 'ispytanie') {
        const net = ZAGADKA.filter((im) => !petli[im] && d.est(im));      // опоздавшая запись вступает на своё место
        if (net.length) { m.zagT ||= sej + 0.03; const kogda = Math.max(sej + 0.03, m.zagT); pustit(net, kogda, kogda - m.zagT); }
        // тонов три, вопросов бывает и четыре (помощь): каждый вопрос убавляет свою долю
        const ost = D.isp ? 3 * (D.isp.limit - D.isp.zadano) / D.isp.limit : 3;
        if (petli.zag) k(petli.zag.g.gain, 1, 1.2);
        VOPROSY.forEach((v, i) => { if (petli[v]) k(petli[v].g.gain, F === 'ispytanie' ? Math.max(0, Math.min(1, ost - i)) : 0, 0.5); });
      }

      d.gul = m.tish ? 1 - gromko : 1 - 0.75 * gromko;
      d.serdce = pole && g.rezhim === 'zamah' ? 1 : 1 - gromko;
    };
    return { m, shag, sob, vyhod };
  },
};
