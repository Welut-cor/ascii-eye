// Музыка главы VI «Лестница»: орган, голос самой башни. Записи собирает _igra/muzyka/lestnica.py, движок - muzyka.js.
// Хорал с ферматами: у каждой картины новый аккорд и новый ряд труб, верхний голос идёт вверх по гамме. Остановился - аккорд тянется и ждёт.
// Каждая ступенька лестницы - тихая нота флейты из того же аккорда: вверх - выше, вниз - ниже.
// У последней картины - мелодия Блика во весь орган, один раз. Обрывается за ноту до конца, остаётся эхо, последние ступени в тишине.
// Ушёл от картины раньше - мелодия с ближайшей доли переходит к последним четырём нотам: обрыв всегда на одном и том же месте.
const T = 60 / 54;                                    // доля, с
const KRUG = [4.7, 10.7], OTPUSK = 10.9;              // в записи аккорда: что крутить и где отпустили клавиши (дальше эхо) - KRUG_OT, KRUG, OTPUSK в lestnica.py
const GR = 1.5;                                       // GR в lestnica.py
const KON = 15.95 * T, KON_SP = 2.45 * T;             // где обрываются final и speshno
const FIG0 = 65, FIGD = 1.2;                          // ноты ступенек: первая (F4) и длина отрезка

// Гамма от ля до соль-диеза - двенадцать аккордов, по полутонам. Какие брать, зависит от числа картин: сначала самые нужные
const VAZHNEE = [0, 11, 9, 7, 3, 5, 2, 10, 8, 4, 1, 6];
export const ryad = (kartin) => VAZHNEE.slice(0, Math.max(1, Math.min(12, kartin))).sort((a, b) => a - b);
const FIG = [[69, 72, 76, 81, 84, 88], [65, 70, 74, 77, 82, 86], [67, 71, 74, 79, 83, 86], [65, 69, 72, 77, 81, 84], [69, 73, 76, 79, 81, 85], [65, 69, 74, 77, 81, 86],
  [71, 75, 78, 81, 83, 87], [67, 72, 76, 79, 84, 88], [69, 72, 77, 81, 84, 88], [66, 69, 74, 78, 81, 86], [67, 71, 74, 79, 83, 86], [74, 76, 80, 83, 86, 88]];

export const lestnica = {
  im: 'lestnica',
  fazy: ['lestnica'],
  petli: {},
  // null - число картин ещё не известно (модуль главы грузится)
  odin: (mir) => { const n = mir.kartin?.(); return n ? [...ryad(n).map((j) => 's' + j), 'final', 'speshno', 'fig'] : null; },
  sozdat(d) {
    const { mir, k, sygrat, kachat } = d;
    // j - какой аккорд тянется (-1 - никакой), z - его звук; fin - мелодия; vse - она уже оборвалась; stoit - сколько секунд огонёк стоит
    const nol = () => ({ D: null, j: -1, z: null, fin: null, vse: false, konT: 0, stoit: 0, stup0: 0 });
    const m = nol();
    const zamolk = (z, tau, kogda = 0) => { if (z?.g && !z.vse) { const t = Math.max(kogda, d.c.currentTime); z.g.gain.setTargetAtTime(0, t, tau); z.s.stop(t + 8 * tau); } };
    // отпустить клавиши: трубы смолкают, в зале остаётся эхо
    const otpustit = (tau = 0.05) => {
      if (m.z && !m.z.vse) { const gr = m.z.g.gain.value; zamolk(m.z, tau); sygrat('s' + m.j, { ot: OTPUSK, gr, vverh: tau, hvost: true }); }
      m.z = null; m.j = -1;
    };
    const vzyat = (j, D, gr = GR, ot = 0, vverh = 0) => {
      const z = sygrat('s' + j, { ot, gr, vverh, krug: KRUG, hvost: 0.6 }); if (!z) return;
      otpustit(); m.z = z; m.j = j; m.stup0 = D.stup;
    };
    const vyhod = () => { Object.assign(m, nol()); };

    const sob = (im) => {
      const D = mir.scena()?.D; if (!D || D !== m.D) return false;
      if (im === 'kartina') return !!(m.z || m.fin);
      if (im === 'stupen') {
        if (m.fin && !m.vse) return true;
        if (!m.z || m.vse) return false;
        // ход волной: три ноты вверх, одна назад - за пролёт поднимается на пять нот аккорда
        const q = (((D.stup - m.stup0) % 12) + 12) % 12, nota = FIG[m.j][Math.floor(q / 3) + q % 3];
        sygrat('fig', { ot: (nota - FIG0) * FIGD, dl: FIGD, gr: 0.5 + 0.035 * m.j, pan: q % 2 ? 0.25 : -0.25 });
        return true;
      }
      return false;
    };

    const shag = (dt) => {
      const S = mir.scena(), D = S?.D; if (!D) return;
      const sej = d.c.currentTime, gromko = d.gromko, R = S.ramy, n = R.length, posl = R[n - 1], mimo = D.o.x - posl.x, blizko = posl.hw + 90;
      if (m.D !== D) { zamolk(m.z, 0.05); zamolk(m.fin?.z, 0.05); zamolk(m.fin?.sp, 0.05); vyhod(); m.D = D; }
      m.stoit = Math.abs(D.o.vx) < 25 ? m.stoit + dt : 0;

      if (D.kart >= n - 3) kachat('boj');      // записи боя качаем заранее, на последних пролётах

      if (!m.fin && !m.vse) {
        const doshel = D.kart >= n - 1;
        if (doshel && mimo > blizko) { otpustit(0.3); m.vse = true; m.konT = sej; }      // звук включили уже наверху
        else if (doshel && mimo > -blizko && d.est('final') && d.est('speshno')) {      // без короткой концовки мелодию не закончить тому, кто уйдёт раньше
          const z = sygrat('final', { gr: GR, kogda: sej + 0.03, hvost: true });
          if (z) { otpustit(); m.fin = { z, t0: sej + 0.03, T: 0, kon: sej + 0.03 + KON }; }
        } else if (D.T > 0.25) {
          const j = ryad(n)[Math.min(D.kart, n - 2) + 1];
          if (j !== m.j && d.est('s' + j)) vzyat(j, D);
        }
      }
      if (m.fin && !m.vse) {
        const f = m.fin; f.T += dt;
        // вкладку сворачивали - игра стояла, а звук шёл: вернуться к началу такта, на котором остановились
        if (!f.sp && dt > 0 && sej - f.t0 - f.T > 0.7) {
          const ot = Math.floor(f.T / (4 * T)) * 4 * T, z = sygrat('final', { gr: GR, kogda: sej + 0.03, ot, vverh: 0.12, hvost: true });
          if (z) zamolk(f.z, 0.03); if (z) Object.assign(f, { z, t0: sej + 0.03 - ot, T: ot, kon: sej + 0.03 - ot + KON });
        }
        const b = Math.max(2, Math.ceil((sej - f.t0) / T + 0.06));      // ближайшая доля, но не раньше двух первых нот
        if (!f.sp && b < 12 && (mimo > 60 || mimo < -blizko) && d.est('speshno')) {
          const kogda = f.t0 + b * T;
          f.sp = sygrat('speshno', { gr: GR, kogda, hvost: true });
          if (f.sp) { zamolk(f.z, 0.03, kogda); f.kon = kogda + KON_SP; }
        }
        if (sej >= f.kon) { m.vse = true; m.konT = f.kon; }
      }
      // после обрыва наверху тихо; спустился на пролёт ниже - издалека снова тянется первый аккорд, без новых труб и без мелодии
      if (m.vse && sej > m.konT + 3) {
        if (!m.z && mimo < -(blizko + 330)) vzyat(ryad(n)[0], D, 0.02, KRUG[0], 0);
        else if (m.z && mimo > -blizko) otpustit(0.4);
      }
      if (m.z) k(m.z.g.gain, GR * (m.vse ? 0.55 : m.stoit > 14 ? 0.62 : m.stoit > 1.6 && D.kart >= 0 ? 0.8 : 1), m.vse ? 1.2 : m.stoit > 1.6 ? 1.6 : 0.35);

      d.gul = m.vse && !m.z && sej > m.konT + 5 ? 1 - 0.8 * gromko : 1 - gromko;
      d.serdce = 1 - gromko;
    };
    return { m, shag, sob, vyhod };
  },
};
