// Место, до которого дошла игра: чтобы после перезагрузки страницы предложить «Продолжить» (igra.js, sobytie.js).
// В записи - версия, глава именем, уровень внутри неё и число зажжённых огней. Ничего личного.
const KLUCH = 'glaz.igra.mesto', V = 1;

// Главы по порядку из строк [модуль, сколько уровней, название или название на каждый уровень].
// ot - номер первого места главы в сквозном счёте панели разработчика: участки равнины, пещера, потом уровни остальных глав.
export function poryadok(spisok) {
  let ot = 0;
  return spisok.map(([im, n, naz], i) => { const g = { im, ot, n, naz }; ot += n + (i ? 0 : 1); return g; });
}
// Сквозной номер места. Уровень дальше последнего дозволенного - это последний дозволенный.
export function nomer(glavy, im, ur) {
  const g = glavy.find((q) => q.im === im);
  return g ? g.ot + Math.max(0, Math.min(g.n - 1, ur)) : 0;
}
export function vZapis(glavy, uch, ogney) {
  const g = glavy.findLast((q) => q.ot <= uch);
  return JSON.stringify({ v: V, im: g.im, ur: uch - g.ot, ogney });
}
// Нет записи, она испорчена, старой версии или про место, которого в игре нет, - null.
export function izZapisi(glavy, text) {
  let z; try { z = JSON.parse(text); } catch (e) { return null; }
  if (z?.v !== V || !Number.isInteger(z.ur)) return null;
  const g = glavy.find((q) => q.im === z.im);
  if (!g || z.ur < 0 || z.ur >= g.n || !(g.ot + z.ur)) return null;      // начало равнины - то же, что без записи
  return { uch: g.ot + z.ur, naz: Array.isArray(g.naz) ? g.naz[z.ur] : g.naz, ogney: Number.isInteger(z.ogney) && z.ogney >= 0 ? z.ogney : undefined };
}
// Хранилище бывает закрыто (частный режим) - тогда игра просто ничего не помнит
export const prochest = (glavy) => { try { return izZapisi(glavy, localStorage.getItem(KLUCH)); } catch (e) { return null; } };
export const zapisat = (glavy, uch, ogney) => { try { localStorage.setItem(KLUCH, vZapis(glavy, uch, ogney)); } catch (e) { /* пусто */ } };
// Какие ложные концы уже видел: 0 - богатство, 1 - власть, 2 - уважение. Остаётся и после титров
const KONCY = 'glaz.igra.koncy';
export const koncy = () => { try { const z = JSON.parse(localStorage.getItem(KONCY)); return Array.isArray(z) ? [0, 1, 2].filter((i) => z.includes(i)) : []; } catch (e) { return []; } };
export const zapisatKonec = (i) => { try { localStorage.setItem(KONCY, JSON.stringify([...new Set([...koncy(), i])])); } catch (e) { /* пусто */ } };
export const steret = () => { try { localStorage.removeItem(KLUCH); } catch (e) { /* пусто */ } };
