// Музыка главы IV «Спуск по ветру». Записи собирает _igra/muzyka/veter.py, движок - muzyka.js.
// Первая светлая музыка. Вся глава длится меньше минуты, поэтому это не фон, а пьеса, которую ведёт игрок: перелёт - вопрос (начало
// мелодии Блика), посадка - ответ и новый голос. Тянущиеся струнные набирают голос, пока можно шагать, и стихают раньше самого порыва: он должен продержаться весь перелёт.
// Пятый разрыв - два перелёта: на обломке ответ начинается (ре - до) и обрывается, договаривает его последняя посадка.
// Конец: пустая квинта держится весь спуск, пока под ней не вступит хор главы V (muzyka-ugli.js, фаза spusk).
import { plavno, k_ } from './muzyka-obshee.js';

const TAKT = 4 * 60 / 66, VOSM = TAKT / 8;
const PETLI = ['pian', 'str', 'vio', 'fle', 'skr'];
const PERELET = [2.43, 2.68, 2.25, 0, 0.5];   // сколько порыв должен нести огонёк (в третьем - до подхвата, в пятом - только толчок), с: zamer_vetra.mjs
const NACH = [0, 2, 4, 6, 8, 10];      // с какого такта звучит каждый склон: идём по пьесе вперёд, посадка - сильная доля
const UR = [1, 0.74, 0.66, 0.6, 0.58, 0.56], MEL = 0.75;   // голосов всё больше, а громкость растёт немного: глава тише погони и вулкана

export const veter = {
  im: 'veter',
  fazy: ['veter'],
  petli: Object.fromEntries(PETLI.map((im) => [im, 12 * TAKT])),
  sami: PETLI,
  odin: ['perelet1', 'perelet2', 'perelet3', 'podhvat', 'perelet4', 'podhvat4', 'perelet5', 'oblomok', 'perelet6', 'otvet1', 'otvet2', 'otvet3', 'otvet4', 'otvet5', 'konec'],
  sozdat(d) {
    const { mir, k, sygrat, pustit, snyat } = d;
    // P - место в пьесе, с; i - который склон; let_ - звучащая мелодия перелёта, letS - где она началась (по часам звука и игры); otv - ответ после посадки
    const m = { D: null, i: 0, idet: false, P: 0, tP: 0, faza: '', let_: null, letS: null, otv: null, vtoroi: false, gluho: Math.log(16000), fin: 0, vstup: 0 };
    const zamolk = (z, tau) => { if (z?.g) { z.g.gain.setTargetAtTime(0, d.c.currentTime, tau); z.s.stop(d.c.currentTime + 8 * tau); } };
    const vyhod = () => { Object.assign(m, { D: null, i: 0, idet: false, faza: '', let_: null, letS: null, otv: null, kon: null, vtoroi: false, fin: 0 }); };
    const tiho = (im, tau) => { zamolk(m[im], tau); m[im] = null; };
    // мелодия перелёта; s - с какого места, если её надо вернуть
    const pet = (im, t, s = 0) => {
      tiho('let_', 0.05);
      const z = m.let_ = sygrat(im, { gr: MEL, ot: s });
      m.letS = { im, zvuk: d.c.currentTime - s, igra: t - s };
      if (z && s) { z.g.gain.value = 0; z.g.gain.setTargetAtTime(MEL, d.c.currentTime, 0.05); }
    };

    // посадка: ответ на мелодию перелёта и новый склон с начала своего такта
    const krug = () => (m.i >= NACH.length - 1 ? NACH[m.i] * TAKT : 0);      // последний склон крутит свои такты 11-12: они готовят минор хора
    const posadka = (D) => {
      m.i = D.i; m.vtoroi = false;
      tiho('let_', 0.06); tiho('otv', 0.06);
      const kogda = d.c.currentTime + 0.02;
      m.P = NACH[m.i] * TAKT; m.tP = kogda; m.vstup = 0; m.idet = true;
      snyat(PETLI, 0.08);
      pustit(PETLI, kogda, m.P, krug());
      return !!(m.otv = sygrat(`otvet${m.i}`, { kogda, gr: MEL }));
    };
    const sob = (im) => {
      const D = mir.scena()?.D;
      if (im === 'oblomok') { if (!D || D !== m.D) return false; tiho('let_', 0.05); tiho('otv', 0.05); return !!(m.otv = sygrat('oblomok', { gr: MEL })); }
      return im === 'posadka' && !!D && D === m.D && D.i > m.i && posadka(D);
    };

    const shag = (dt) => {
      const s = mir.scena(); if (!s) return;
      const { c, u, petli } = d, D = s.D, f = D.faza, sej = c.currentTime;
      if (m.D !== D) { snyat(PETLI, 0.05); tiho('let_', 0.05); tiho('otv', 0.05); tiho('kon', 0.1); vyhod(); m.D = D; m.i = D.i; }
      else if (D.i > m.i) posadka(D);

      if (D.i >= 1) d.kachat('ugli');            // записи следующей главы
      // --- перелёт и подхват
      const letit = f === 'polet', padaet = f === 'sryv' || f === 'podyom' || f === 'gibel' || f === 'povtor';
      if (letit && m.faza !== 'polet') { m.vtoroi = false; if (!D.vtoroi || m.i < 2) pet(`perelet${D.uObl ? 6 : m.i + 1}`, D.t); }
      if (letit && D.vtoroi && !m.vtoroi) { m.vtoroi = true; pet(['', '', 'podhvat', 'podhvat4', 'perelet6'][m.i], D.t); }
      if (letit) {      // вкладку сворачивали или звук включили в полёте: мелодия - с того места, где сейчас огонёк
        const s = D.t - m.letS.igra;
        if (!m.let_ || m.let_.vse || dt > 0 && Math.abs(sej - m.letS.zvuk - s) > 0.7) pet(m.letS.im, D.t, s);
      } else if (m.let_) tiho('let_', 0.12);
      if (m.otv && (letit || padaet || f === 'otbros' || f === 'spusk')) tiho('otv', 0.08);      // ответ не должен лечь на новый вопрос
      m.faza = f;

      // --- пьеса
      if (!m.idet && (d.est('pian') || D.T > 5) && D.T > 0.9 && f === 'sklon') { m.idet = true; m.P = NACH[m.i] * TAKT; m.tP = sej + 0.03; m.vstup = 1; }
      if (m.idet) {
        if (sej > m.tP) { m.P += sej - m.tP; m.tP = sej; }
        const net = m.fin ? [] : PETLI.filter((im) => !petli[im] && d.est(im));
        if (net.length) pustit(net, Math.max(sej, m.tP) + 0.03, m.P + 0.03, krug());
      }
      // конец спуска: пьеса быстро уходит, и на чистой восьмой - пустая квинта
      if (f === 'spusk' && !m.fin) { let z = VOSM - m.P % VOSM; if (z < 0.22) z += VOSM; if (m.kon = sygrat('konec', { kogda: sej + z, hvost: 2.2 })) m.fin = sej + z; }

      // --- кто как громко
      const gluho = Math.log(padaet ? 480 : f === 'otbros' ? 900 : 16000);
      m.gluho += (gluho - m.gluho) * k_(dt, gluho < m.gluho ? 14 : 4);
      k(u.gluho.frequency, Math.exp(m.gluho), 0.02);
      m.vstup = Math.max(0, m.vstup - dt / 1.5);
      const i = m.i, vozduh = letit || f === 'oblomok' || m.fin, obsh = vozduh ? 0 : padaet ? 0.4 : 1, tau = m.fin ? 0.07 : letit ? 0.1 : padaet ? 0.15 : m.vstup > 0 ? 0.6 : 0.012;
      // окно для шага: чуть раньше порыва и до того, как его остатка уже не хватит на перелёт
      const p = s.poryv, a = p && (p.a > p.period - 0.4 ? p.a - p.period : p.a), kon = p && p.por - 0.24 - PERELET[i];
      const okno = p ? plavno(-0.4, 0.3, a) * (1 - plavno(kon - 0.35, kon + 0.25, a)) : 0.8;
      m.okno = okno;
      const zhdet = f === 'sklon' && D.t > 9 ? 0.7 : 0;       // долго стоит у края - негромко вступают и скрипки
      const gr = { pian: i ? 1 : 0.85, str: 0.3 + 0.7 * okno, vio: +(i >= 1), fle: +(i >= 2), skr: i >= 3 ? 1 : zhdet };
      for (const im in petli) k(petli[im].g.gain, gr[im] * UR[i] * obsh, vozduh || padaet ? tau : im === 'str' ? 0.12 : im === 'skr' && i < 3 ? 1.5 : tau);

      const gromko = d.gromko;
      d.serdce = 1 - gromko;
      d.gul = 1 - 0.75 * gromko;
    };
    return { m, shag, sob, vyhod };
  },
};
