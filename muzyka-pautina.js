// Музыка главы II «Паутина» и побега от паука. Записи собирает _igra/muzyka/pautina.py, движок - muzyka.js.
// Паутина: почти тишина, играет сам огонёк - каждая загоревшаяся нить щёлкает струной (длинная ниже, короткая выше). Паук - сухой
// деревянный стук: чем ближе, тем чаще, и слышно, с какой он стороны. Огонёк из кокона - одна короткая глухая нота.
// Побег: 132 удара в минуту. Третий огонёк один раз за главу поёт три ноты мелодии Блика (решено 22.12: на каждом коконе - лишнее). Паук готовит прыжок - басы замолкают; застрял в щели - музыка обрывается, остаётся гул вулкана.
import { clamp, lerp, plavno, k_ } from './muzyka-obshee.js';

const DOLYA = 60 / 132, TAKT = 4 * DOLYA;
const NITEJ = 10, SHAG_NITI = 2.2, SHAG_STUKA = 0.6;    // отрезки в наборах - как в pautina.py
const RITM = ['bas', 'bar', 'bar2', 'ostr'];

export const pautina = {
  im: 'pautina',
  fazy: ['pautina'],
  petli: { tish: 36, pauk: 12, bas: 16 * TAKT, bar: 8 * TAKT, bar2: 4 * TAKT, ostr: 16 * TAKT },
  sami: RITM,                     // эти петли пускает глава сама, все сразу - чтобы шли в ногу
  odin: ['niti', 'stuk', 'prosn', 'ogonek', 'kokon3', 'start', 'obryv'],
  sozdat(d) {
    const { mir, k, sygrat, pustit, snyat } = d;
    const m = { blizko: 0, stukT: 0, stuk: 0, prosh: -1, vverh: 1, spel: false, pesnya: null, pesnyaDo: 0, D: null, vstal: false, pob: null, zahod: 0, p0: 0, obryv: false, zhizn: 1, gluho: Math.log(16000) };
    let ryad = null, ryadGr = null;

    // какая нота у нити: по длине среди всех нитей этой паутины
    const notaNiti = (Gr, i) => {
      if (ryadGr !== Gr) {
        ryadGr = Gr; ryad = [];
        Gr.nt.map((n, j) => [n.dl, j]).sort((a, b) => b[0] - a[0]).forEach(([, j], mesto, vse) => { ryad[j] = Math.round(mesto / (vse.length - 1) * (NITEJ - 1)); });
      }
      let n = ryad[i];
      if (n === m.prosh) { if (n + m.vverh < 0 || n + m.vverh >= NITEJ) m.vverh *= -1; n += m.vverh; m.vverh *= -1; }
      return (m.prosh = n);
    };
    const stuk = (r, dx, gr) => {
      const blizko = clamp(1 - (r - 0.1) / 0.55), i = m.stuk++ % 2 + 2 * Math.min(3, Math.floor(1.4 * Math.random() + 2.6 * blizko));
      sygrat('stuk', { ot: i * SHAG_STUKA, dl: SHAG_STUKA, gr, pan: 0.75 * dx / Math.max(r, 0.12) });
    };

    // песенка огонька ложится в ритм: со следующей восьмой
    const spet = (sej) => {
      const v = DOLYA / 2, kogda = m.p0 + Math.ceil((sej - m.p0) / v) * v, z = sygrat('kokon3', { kogda });
      if (!z) return false;
      m.pesnya = z; m.pesnyaDo = kogda + 4 * DOLYA;
      return (m.spel = true);
    };
    const zamolchat = (kogda, tau) => { if (m.pesnya) { m.pesnya.g.gain.setTargetAtTime(0, kogda, tau); m.pesnya = null; } m.pesnyaDo = 0; };

    // события сцены (pautina.js). Ответ «да» - музыка сыграла сама, запасной звук не нужен
    const sob = (im) => {
      const s = mir.scena(), { c } = d; if (!s) return false;
      if (im === 'nit') return s.D.o.n >= 0 && !!sygrat('niti', { ot: notaNiti(s.Gr, s.D.o.n) * SHAG_NITI, dl: SHAG_NITI, gr: 0.85 + 0.25 * Math.random() });
      if (im === 'kokon') {
        // после гибели коконы собирают заново - мелодия второй раз не звучит
        if (s.pob?.posl === 2 && !m.spel) return spet(c.currentTime);
        return !!sygrat('ogonek', { gr: (s.pob ? 1.5 : 0.8) * (0.9 + 0.2 * Math.random()) });
      }
      return false;
    };

    const vyhod = () => { zamolchat(d.c?.currentTime || 0, 0.3); m.pob = m.D = null; m.obryv = m.vstal = m.spel = false; m.zahod = 0; };
    const shag = (dt) => {
      const s = mir.scena(); if (!s) return;
      const { c, u, petli } = d, { st, D, pob } = s, f = st.faza, sej = c.currentTime, o = D.o;
      if (m.D !== D) { m.D = D; m.vstal = !!D.p?.vstal; m.stukT = 0; m.zahod = 0; }       // новая паутина или заход заново
      const gibel = f === 'gibel';
      if (gibel && m.pesnya) zamolchat(sej, 0.12);
      m.zhizn += ((gibel ? 0.05 : 1) - m.zhizn) * k_(dt, gibel ? 7 : 3);
      const gluho = gibel ? 420 : pob && pob.spot > 0 ? 900 : 16000;                      // споткнулся - на миг оглох
      m.gluho += (Math.log(gluho) - m.gluho) * k_(dt, Math.log(gluho) < m.gluho ? 18 : 5);
      k(u.gluho.frequency, Math.exp(m.gluho), 0.02);
      const pesnya = sej < m.pesnyaDo, pryzhok = !!pob && (['prised', 'letit'].includes(pob.p.rez) || f === 'shchel');
      k(u.ustup.gain, pesnya && !pryzhok ? 0.6 : 1, pryzhok ? 0.02 : 0.1);
      const gr = { tish: 0, pauk: 0, bas: 0, bar: 0, bar2: 0, ostr: 0 };

      if (pob) d.kachat('vulkan');                        // записи следующей главы
      if (!pob) {
        m.pob = null; m.obryv = false;
        snyat(RITM, 0.1);
        d.gul = 1 - 0.55 * d.gromko; d.serdce = 1 - 0.6 * d.gromko;
        gr.tish = f === 'final' ? 0 : 1;
        const p = D.p;
        if (p) {
          if (p.vstal && !m.vstal) { m.vstal = true; m.stukT = 1.3; sygrat('prosn'); }
          const [r, dx] = s.doPauka(), begom = f === 'final' && !(st.fin?.pozhar >= 0);
          const hodit = begom || (!p.spit && f === 'idet' && o.faza === 'zhiv');
          m.blizko += ((hodit ? clamp(1 - (r - 0.08) / 0.5) : 0) - m.blizko) * k_(dt, 4);
          gr.pauk = Math.pow(m.blizko, 1.4);
          gr.tish *= 1 - 0.7 * m.blizko;
          m.stukT -= dt;
          if (hodit && m.stukT <= 0) {
            // шаг парами: «тук-тук ... тук-тук»; вплотную сливается в дробь
            const dal = clamp((r - 0.1) / 0.8), v = begom ? lerp(0.17, 0.065, clamp((st.fin?.T || 0) / 1.5)) : lerp(0.15, 1.0, dal) * (p.plet ? 1.5 : 1);
            stuk(r, dx, begom ? 1 : lerp(1.05, 0.38, dal) * (p.plet ? 0.6 : 1));
            m.stukT = v * lerp(1, m.stuk % 2 ? 0.55 : 1.45, dal) * (0.94 + 0.12 * Math.random());
          }
        }
      } else {
        d.serdce = 1 - d.gromko; d.gul = m.obryv ? 1 + 0.4 * d.gromko : 1 - 0.65 * d.gromko;
        // новый заход (pob каждый раз новый): все слои разом, с того же места музыки, что и отметка трассы
        if (m.pob !== pob && f === 'pobeg') {
          m.pob = pob; m.obryv = false;
          if (pob.p.rez === 'oglush' && pob.T < 0.3) sygrat('start');
          // после гибели - каждый раз с другого места: тот же отрывок по десять раз подряд надоедает
          const ot = (pob.chek + m.zahod++ % 3) * 4 * TAKT, kogda = sej + 0.02;
          snyat(RITM, 0.03); m.p0 = kogda - ot; m.zhizn = 1; m.gluho = Math.log(16000);
          k(u.gluho.frequency, 16000, 0.005);
        }
        if (st.sh?.T > 0 && !m.obryv) { m.obryv = true; snyat(RITM, 0.01); zamolchat(sej, 0.05); sygrat('obryv'); }
        // пускаем все слои; запись, которая загрузилась позже, вступает с того же места, что и остальные
        const net = m.obryv ? [] : RITM.filter((im) => !petli[im] && d.est(im));
        if (net.length) { const kogda = Math.max(sej + 0.02, m.p0); pustit(net, kogda, kogda - m.p0); }
        if (!m.obryv && (f === 'pobeg' || f === 'shchel' || gibel)) {
          const p = pob.p, put = clamp(pob.s / 23.4);
          const ryadom = clamp(1 - (pob.s - p.s - 0.13) / 0.3);
          m.blizko += (ryadom - m.blizko) * k_(dt, 4);
          // прыжок: басов нет, барабаны почти ушли, смычки кричат - на слух это ни с чем не спутать
          gr.bas = pryzhok ? 0 : 1;
          gr.bar = pryzhok ? 0.3 : 1;
          gr.bar2 = plavno(0.55, 0.8, put) * (pryzhok && f !== 'shchel' ? 0.3 : 1) * (m.zahod > 3 ? 0.5 : 1);
          gr.ostr = pryzhok ? 1.2 : p.rez === 'zhdet' ? 0.2 : pesnya ? 0.3 : 0.25 + 0.25 * m.blizko + 0.15 * put;
        }
      }
      for (const im in petli) k(petli[im].g.gain, gr[im] * m.zhizn, im === 'bas' ? 0.012 : im === 'tish' ? 0.5 : im === 'ostr' ? 0.12 : 0.05);
    };
    return { m, shag, sob, vyhod };
  },
};
