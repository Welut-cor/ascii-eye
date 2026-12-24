// Музыка главы I «Равнина». Слои-петли звучат одновременно, шаг игры только меняет их громкость: основа, одинокая скрипка
// (две партии по очереди), дрожь струн (тревога), полутон глаза, напряжение у вулкана. Отдельно - мотив глаза, удар глаза в роли
// барабана и выход в пещеру. Записи собирает _igra/muzyka/ravnina.py, движок - muzyka.js.
import { clamp, lerp, plavno, k_ } from './muzyka-obshee.js';

export const ravnina = {
  im: 'ravnina',
  fazy: ['vhod', 'igra', 'peshera'],
  petli: { osn: 40, skr: 54, skr2: 70, drozh: 16, poluton: 12, ritm: 12 },   // длина петли, с
  odin: ['glaz', 'udar1', 'udar2', 'konec'],
  // d - движок. st - состояние игры (igra.js), mir: ritmX - с какого места глаз бьёт по ритму, konecX - вход в пещеру
  sozdat(d) {
    const { st, mir, k, sygrat } = d;
    const m = { trev: 0, ustup: 1, gluho: Math.log(16000), obsh: 0, zhizn: 1, motivT: -99, udarT: -99, rezhim: '', motivBylo: false, slyshno: false, ritm: false, skr: 'skr', skrT: 0, zhiv: false };
    let motiv = null;
    const vyhod = () => { m.obsh = 0; };
    const shag = (dt, t, novaya) => {
      const f = st.faza, o = st.ogon, g = st.glaz, igra = f === 'igra', { c, u, petli } = d;
      // гул сайта уступает место струнам; у вулкана вместо сердца - удары глаза
      // выход из участка чуть левее входа - на границе музыка не мечется
      const ritm = m.ritm = igra && o.x >= mir.ritmX - (m.ritm ? 0.1 : 0.02);
      d.gul = 1 - 0.45 * d.gromko;
      if (ritm) d.serdce = 1 - d.gromko;
      if (ritm || f === 'peshera') d.kachat('pautina');       // следующую главу качаем заранее, ещё у вулкана

      // мотив глаза: глаз улетел на башню (после пролога - когда злодей договорил)
      if (novaya && f === 'vhod') { m.motivBylo = false; m.motivT = -99; }
      if (f === 'vhod' && !m.motivBylo) {
        const pora = mir.opt.sobytie ? st.otk != null && st.rech && st.rech.konec <= st.T : st.T > 1.0 && st.T < 4;
        if (pora && !mir.bezVhoda() && (motiv = sygrat('glaz'))) { m.motivBylo = true; m.motivT = t; }
      }
      if (novaya && f === 'peshera') {
        sygrat('konec');
        if (motiv) { motiv.g.gain.setTargetAtTime(0, c.currentTime, 0.2); motiv = null; }
      }

      // удар глаза
      const pr = m.rezhim; m.rezhim = g.rezhim;
      const zamah = igra && g.rezhim === 'zamah', udar = igra && g.rezhim === 'udar';
      const put = clamp((o.x - mir.ritmX) / (mir.konecX - mir.ritmX));
      if (udar && pr !== 'udar') {
        m.udarT = t;
        if (ritm) sygrat(put > 0.45 ? 'udar2' : 'udar1', { gr: 0.8 + 0.35 * put });
      }

      // тревога: 0 - спокойно, 1 - глаз замахнулся
      let trev = 0, ugroza = 0;
      if (igra && o.zhiv) {
        const ryadom = clamp(1 - Math.abs(g.sx - o.x) / 0.55);
        trev = zamah || udar ? (g.naPozhar ? 0.6 : 1) : g.rezhim === 'poisk' ? 0.08 + 0.92 * ryadom : g.rezhim === 'pozhar' ? 0.5 : 0.08;
        ugroza = trev;
        if (ritm) trev = lerp(0.5, 0.9, put);
        else trev *= o.zaKamnem ? 0.45 : o.vTrave ? 0.5 : 1;
      }
      m.trev += (trev - m.trev) * k_(dt, trev > m.trev ? 3 : 1.2);

      // удар: музыка уступает, потом возвращается; на замахе - наполовину, чтобы и нарастание осталось, и предупреждение было слышно.
      // По ритму - коротко, выходит дыхание между ударами
      const tishe = zamah || udar || t - m.udarT < (ritm ? 0.25 : 0.8);
      m.ustup += ((tishe ? (ritm ? 0.55 : zamah ? 0.5 : 0.28) : 1) - m.ustup) * k_(dt, tishe ? 14 : ritm ? 4 : 1.3);
      // за камнем глуше: пока спокойно - чуть-чуть, чем ближе глаз, тем сильнее, во время удара - совсем
      const gluho = igra && o.zhiv && o.zaKamnem ? (t - m.udarT < (ritm ? 0.4 : 1.5) ? 420 : 3600 * Math.pow(0.25, ugroza)) : igra && !o.zhiv ? 600 : 16000;
      m.gluho += (Math.log(gluho) - m.gluho) * k_(dt, Math.log(gluho) < m.gluho ? 9 : 2.2);
      // глава начинается после мотива; гибель почти гасит музыку до нового огонька
      const nado = igra && t - m.motivT > 4.6 ? 1 : 0;
      m.obsh += (nado - m.obsh) * k_(dt, nado ? 0.7 : 3);
      const zhizn = igra && !o.zhiv ? 0.12 : 1;
      m.zhizn += (zhizn - m.zhizn) * k_(dt, zhizn < m.zhizn ? 6 : 1.2);

      const vse = m.obsh * m.zhizn, T = m.trev;
      m.slyshno = vse > 0.02;
      k(u.gluho.frequency, Math.exp(m.gluho), 0.03);
      k(u.ustup.gain, m.ustup, 0.03);
      // партии скрипки меняются на новом огоньке и раз в минуту-полторы, по возможности - пока скрипку не слышно
      const ozhil = o.zhiv && !m.zhiv; m.zhiv = o.zhiv;
      if (ozhil || t - m.skrT > (T > 0.7 ? 55 : 95)) { if (m.skrT) m.skr = m.skr === 'skr' ? 'skr2' : 'skr'; m.skrT = t; }
      const skr = ritm ? 0 : 1 - plavno(0.35, 0.75, T);
      const gr = {
        osn: ritm ? 0.6 : 1 - 0.25 * T,
        skr: m.skr === 'skr' ? skr : 0,
        skr2: m.skr === 'skr2' ? skr : 0,
        drozh: ritm ? 0.7 * T : 1.15 * Math.pow(T, 0.9),
        poluton: plavno(0.62, 0.95, T),
        ritm: ritm ? 0.45 + 0.55 * put : 0,
      };
      for (const im in petli) k(petli[im].g.gain, gr[im] * vse, im === 'ritm' || im.startsWith('skr') ? 0.4 : 0.08);
    };
    return { m, shag, vyhod };
  },
};
