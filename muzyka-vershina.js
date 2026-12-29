// Музыка вершины и звуки. Музыку собирает _igra/muzyka/vershina.py, звуки - те же, что в бою, и свои (vershina_zvuki.py), движок - muzyka.js.
// Наверху тихо: струнные и далёкий хор. Выбрали Блика - злодей в последний раз играет украденную мелодию и рассыпается на предпоследней ноте.
// Ложные концы играет орган (решение пользователя): та же украденная мелодия, и она снова обрывается на си.
// Последняя нота (ля) звучит один раз за игру: Блик вернулся в зрачок (T.doletel в vershina.js и DOLETEL в vershina.py - одна и та же секунда).
import { clamp } from './muzyka-obshee.js';
import { ZV as BOJ } from './muzyka-boj.js';

// свои звуки: огонёк подошёл к короне, к огням, к Блику; корона собирается; башня оседает в монеты, лавина, монеты сыплются, завалило (у денег - цепь из боя). Таблицу печатает vershina_zvuki.py
const SVOI = { uVlast: [73.95, 2.8, 1], uOgni: [76.8, 2.8, 1], uBlik: [79.65, 3.0, 1], sobir: [82.7, 4.0, 1], osedaet: [86.75, 5.0, 1], lavina: [91.8, 2.6, 1], sypletsya: [94.45, 6.0, 1], zavalilo: [100.5, 5.2, 1] }, ZV = { ...BOJ, ...SVOI };
const DAR = [['lyazg', 0.35, -0.6], ['uVlast', 1.2, -0.3], ['uOgni', 1.05, 0.3], ['uBlik', 0.85, 0.45]];

const GR = 1.5, PROSH = 1.6, POLET = 21, RASSYP = 20.4, POSLE = 4.8;      // начало прощания, длина полёта, когда он рассыпается, конец «Власти» - T в vershina.js
const STYK = [5, 8.6, 4.4];      // ложный конец: до этой секунды звучит вступление (ob0..2, башня издалека), дальше сам конец
const LYA = [6, 9];      // с возвращения Блика (6,2) до следующего аккорда в записи конца звучит ля
const PROMEZH = 0.05;

export const vershina = {
  im: 'vershina',
  fazy: ['vershina'],
  petli: { fon: 24 },
  odin: ['zvuki', 'prosh', 'konec', 'zoloto', 'vlast', 'uvazh', 'vlastk', 'ob0', 'ob1', 'ob2'],
  sozdat(d) {
    const { mir, k, sygrat } = d, nol = () => ({ D: null, im: '', z: null, t0: 0, p0: 0, sdulsya: false, zvuki: [], dar: null }), m = nol();
    const zamolk = (z, tau) => { if (z?.g && !z.vse) { z.g.gain.setTargetAtTime(0, d.c.currentTime, tau); z.s.stop(d.c.currentTime + 8 * tau); } };
    // s - с какой секунды звука начать: пропустить его разбег
    const zvuk = (im, { gr = 1.5, pan = 0, cherez = 0, n = 0, s = 0, dl: dl_ } = {}) => { const [ot, dl] = ZV[im], z = sygrat('zvuki', { kuda: 'zvuki', gr, pan: clamp(pan, -0.8, 0.8), ot: ot + n * (dl + PROMEZH) + s, dl: (dl_ || dl) - s, vverh: s ? 0.02 : 0, kogda: cherez ? d.c.currentTime + cherez : 0 }); if (z) m.zvuki = [...m.zvuki.filter((q) => !q.vse), z]; return !!z; };
    const sob = (im, D) => {
      if (im === 'nota') return m.im === 'konec' && !!m.z && !m.z.vse;      // ля уже в записи; не звучит она - сыграют запасные тоны
      if (!d.est('zvuki')) return false;
      if (im === 'podem') return zvuk('vverh', { gr: 1.2 });
      if (im === 'zlo') return zvuk('glaza', { gr: 1.2 });
      if (im === 'cepi') { for (let i = 0; i < 4; i++) zvuk('cep', { gr: 1.3 - 0.2 * i, n: i, cherez: 0.07 * i, pan: 0.5 }); return zvuk('lyazg', { gr: 1.4, pan: 0.5 }); }
      if (im === 'rassyp') return zvuk('zubec', { gr: 1.4 });
      if (im === 'drozh') { zvuk('kamen', { gr: 0.9, cherez: 0.5, pan: -0.5 }); zvuk('kamen', { gr: 1, n: 1, cherez: 1.4, pan: 0.6 }); zvuk('kamen', { gr: 1.2, n: 2, cherez: 2.3, pan: -0.3 }); return zvuk('prolom', { gr: 1.1 }); }
      if (im === 'polet') { zvuk('kamen', { gr: 1, n: 3, cherez: 0.8, pan: 0.6 }); zvuk('kamen', { gr: 0.8, n: 4, cherez: 2.1, pan: -0.6 }); return zvuk('prolom', { gr: 1.3 }); }
      // ложное желание: слышен сам дар - монеты, корона или огни
      if (im === 'isp' || im === 'zhel') { const [n, gr] = im === 'zhel' ? [['sypletsya', 0.9], ['uVlast', 1.2], ['uOgni', 0.9]][D.vybor] : []; if (n) zvuk(n, { gr, cherez: 0.8 }); return zvuk('snova', { gr: 1.4 }); }
      // Блик закрыл глаза; гаснет он через 2,1 с, цепи падают через 2,4 (blik в vershina.js)
      if (im === 'gasnet') { zvuk('cep', { gr: 0.5, n: 1, cherez: 2.4, pan: 0.5 }); zvuk('cep', { gr: 0.4, n: 2, cherez: 2.5, pan: 0.5 }); return zvuk('pogas', { gr: 0.8, cherez: 2.1, pan: 0.5 }); }
      const gremit = (n_, shag_, gr) => { for (let i = 0; i < n_; i++) zvuk(i % 3 ? 'kamen' : 'plita', { gr: gr * (1 - 0.5 * i / n_), n: i % 5, cherez: 0.15 + shag_ * i, pan: 0.6 * (-1) ** i }); };
      if (im === 'ogni') return zvuk('uOgni', { gr: 0.7 });      // уважение: к обломкам сбегаются огни
      if (['kon', 'vnesh'].includes(im)) return true;
      if (im === 'zolot') return zvuk('svet', { gr: 0.7 });
      if (im === 'rushit' && !D.vybor) return zvuk('osedaet', { gr: 0.8 });      // богатство: башня оседает в монеты
      if (im === 'rushit') { gremit(7, 0.32, 1.1); return zvuk('prolom', { gr: 1.3 }); }
      if (im === 'lavina') return zvuk('lavina', { gr: 0.55 });
      if (im === 'sypat') return zvuk('sypletsya', { gr: 0.9, pan: -0.2 });
      if (im === 'zaval') { zvuk('pogas', { gr: 1, cherez: 1.1 }); return zvuk('zavalilo', { gr: 1.15 }); }
      if (im === 'treshch' && D.vybor === 2) { gremit(3, 0.18, 0.5); return true; }      // уважение: только первые камни, обвал через полсекунды
      if (im === 'treshch') { gremit(8, 0.33, 0.9); return zvuk('prolom', { gr: 0.6 }); }
      if (im === 'zamerlo') { for (const z of m.zvuki) zamolk(z, 0.08); return zvuk('zamer', { gr: 1.2, s: 0.3 }); }
      if (im === 'kolco') return zvuk('stolb', { gr: 1.4 });
      if (im === 'sborka') { for (let i = 0; i < 7; i++) zvuk('plita', { gr: 0.7 + 0.07 * i, n: i % 5, cherez: 0.05 + 0.26 * i, pan: 0.5 * (-1) ** i }); return true; }
      if (im === 'vzryv') { gremit(6, 0.36, 1); zvuk('stolb', { gr: 1.4 }); return zvuk('prolom', { gr: 1.4 }); }
      if (im === 'sobir') return zvuk('sobir', { gr: 1.5 });
      if (im === 'korona') return true;      // звон уже внутри sobir, аккорд - в музыке
      if (im === 'pojman') { zvuk('pogas', { gr: 1.1, cherez: 0.15 }); return zvuk('popal', { gr: 1.4 }); }
      if (im === 'begun' || im === 'ushyol') return true;
      if (im.startsWith('ryadom') || im === 'otoshel') { zamolk(m.dar, 0.18); m.dar = null; if (im === 'otoshel') return true; const [n, gr, pan] = DAR[+im[6]], da = zvuk(n, { gr, pan }); if (da) m.dar = m.zvuki.at(-1); return da; }
      return false;
    };
    const nado = (D) => D.faza === 'isp' && D.T >= PROSH - 0.02 && D.T < RASSYP + 2.4 ? ['prosh', D.T - PROSH] : D.faza === 'polet' ? ['konec', D.T] : D.faza === 'titry' ? ['konec', D.T + POLET] : D.faza === 'kon' ? (D.k.kon ? ['vlastk', D.T - D.k.kon + POSLE] : D.T < STYK[D.vybor] ? ['ob' + D.vybor, D.T] : [['zoloto', 'vlast', 'uvazh'][D.vybor], D.T - STYK[D.vybor]]) : null;
    const shag = (dt) => {
      const D = mir.scena()?.D; if (!D) return; const sej = d.c.currentTime, gromko = d.gromko, F = D.faza;
      if (m.D !== D) { zamolk(m.z, 0.05); Object.assign(m, nol(), { D }); }
      const n = nado(D), est = n && d.est(n[0]);
      // запись конца не догрузилась - под ним остаётся тихий фон, а не тишина
      const f = d.petli?.fon; if (f) k(f.g.gain, GR * (F === 'podem' ? 0.4 : F === 'vid' ? 1 : ['zlo', 'dary', 'vybor'].includes(F) ? 0.75 : F === 'zhel' || (F === 'kon' && !est) ? 0.45 : 0), F === 'isp' ? 0.5 : 1.1);
      d.gul = F === 'polet' || F === 'titry' || F === 'kon' ? 1 - gromko : 1 - 0.5 * gromko; d.serdce = 1 - gromko;
      if (!dt) return;      // время сцены стоит, а запись идёт: не догонять её перезапусками. Фаза сменилась на паузе - запись сменит первый шаг после неё
      if (est) {
        const zapazd = Math.min(0.06, d.c.outputLatency || d.c.baseLatency || 0), gde = m.p0 + sej - m.t0, raz = n[1] + zapazd - gde;
        // ля звучит один раз: его уже сыграла сама запись или запасные тоны (nota в vershina.js). Пока оно в записи не кончилось, её не пускают и не перематывают; дальше она вступит со следующим аккордом
        const lya = n[0] === 'konec' && n[1] < LYA[1] && (n[1] >= LYA[0] || (m.im === 'konec' && gde >= LYA[0]));
        if (!lya && (m.im !== n[0] || (!m.z && !m.sdulsya) || (m.z && !m.sdulsya && Math.abs(raz) > 0.18))) {
          const kogda = sej + 0.02, ot = Math.max(0, n[1] + 0.02 + zapazd), z = m.sdulsya && m.im === n[0] ? null : sygrat(n[0], { kuda: 'gluho', gr: GR, ot, kogda, vverh: n[1] < 0.2 ? 0.02 : 0.15, hvost: 1.5 });
          if (z) { zamolk(m.z, n[1] < 0.2 && m.im.startsWith('ob') ? 0.3 : 0.05); Object.assign(m, { im: n[0], z, t0: kogda, p0: ot, sdulsya: false }); }
        }
        // он рассыпается: орган теряет воздух, как в бою при гибели огонька
        if (F === 'isp' && D.T > RASSYP && m.z && !m.sdulsya) { m.sdulsya = true; const p = m.z.s.playbackRate, g = m.z.g.gain; p.setValueAtTime(1, sej); p.exponentialRampToValueAtTime(0.5, sej + 1.6); g.setTargetAtTime(0, sej + 0.25, 0.45); m.z.s.stop(sej + 3.4); }
      } else if (!n && m.z && F !== 'isp') { zamolk(m.z, 0.3); Object.assign(m, { z: null, im: '', sdulsya: false }); }
    };
    return { m, shag, sob, vyhod: () => Object.assign(m, nol()) };
  },
};
