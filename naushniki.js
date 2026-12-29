// Перед началом игры: наушники и «Лучше со звуком» на тёмном экране (решение пользователя 29.12).
// Звук включён - постоит 2,6 с и уйдёт само. Выключен - кнопка «Включить звук», ждёт 7 с. Касание мимо кнопки или любая клавиша - дальше.
const SH = "Consolas,'DejaVu Sans Mono',Menlo,'Liberation Mono','Courier New',monospace";
const CSS = `
#naush{position:fixed;inset:0;z-index:7;display:grid;place-content:center;justify-items:center;gap:22px;background:#030001;font:bold 20px/1 ${SH};color:var(--a);text-align:center;opacity:0;transition:opacity .45s;touch-action:none}
#naush.vid{opacity:1}
#naush pre{margin:0;font:inherit;font-size:clamp(9px,2.6vmin,17px);line-height:1;color:var(--a);text-shadow:0 0 10px var(--b),0 0 26px var(--b);animation:naush 1.6s ease-in-out infinite alternate}
#naush b{letter-spacing:.14em;text-transform:uppercase;text-shadow:0 0 7px var(--b)}
#naush button{appearance:none;min-height:48px;padding:12px 16px;border:0;background:rgba(0,0,0,.55);color:inherit;font:inherit;font-size:16px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;touch-action:manipulation}
#naush button::before{content:'[ ';color:var(--b)}#naush button::after{content:' ]';color:var(--b)}
#naush button:is(:hover,:focus-visible){background:var(--b);color:#000;outline:none}#naush button:is(:hover,:focus-visible)::before,#naush button:is(:hover,:focus-visible)::after{color:#000}
#naush button[hidden]{visibility:hidden;display:block}
@keyframes naush{from{opacity:.72}to{opacity:1}}
@media (prefers-reduced-motion:reduce){#naush pre{animation:none}}`;

// рисунок переводится в знаки Брайля - как всё в игре
function risunok() {
  const W = 72, H = 68, k = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = k.getContext('2d', { willReadFrequently: true });
  c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = 'round';
  c.lineWidth = 5; c.beginPath(); c.arc(36, 36, 27, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(36, 36, 21, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  for (const z of [-1, 1]) { c.beginPath(); c.roundRect(36 + z * 26 - 7, 35, 14, 28, 6); c.fill(); c.clearRect(36 + z * 26 - 1, 40, 2, 18); c.beginPath(); c.roundRect(36 + z * 17 - 2, 39, 4, 20, 2); c.fill(); }
  const d = c.getImageData(0, 0, W, H).data, b = [[1, 8], [2, 16], [4, 32], [64, 128]], est = (x, y) => d[(y * W + x) * 4 + 3] > 110;
  let s = ''; for (let y = 0; y < H; y += 4) { for (let x = 0; x < W; x += 2) { let n = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) if (est(x + i, y + j)) n |= b[j][i]; s += String.fromCharCode(0x2800 + n); } s += '\n'; }
  return s;
}

export function naushniki(G) {
  const { sound } = G, css = document.createElement('style'), e = document.createElement('div'), pre = document.createElement('pre'), b = document.createElement('b'), kn = document.createElement('button');
  css.textContent = CSS; e.id = 'naush'; pre.textContent = risunok(); pre.setAttribute('aria-hidden', 'true'); b.textContent = 'Лучше со звуком'; kn.type = 'button'; kn.textContent = 'Включить звук'; kn.hidden = sound.on;
  e.append(pre, b, kn); document.head.append(css); document.body.append(e);
  return new Promise((gotovo) => {
    let t = 0, zakryt = false;
    const dalshe = () => { if (zakryt) return; zakryt = true; clearTimeout(t); removeEventListener('keydown', kl, true); e.classList.remove('vid'); gotovo(); setTimeout(() => { e.remove(); css.remove(); }, 500); };
    const vkl = async () => { if (sound.on || kn.hidden) return; clearTimeout(t); document.getElementById('snd').click(); kn.hidden = true; b.textContent = 'Звук включён'; t = setTimeout(dalshe, 1300); };
    const kl = (q) => { if (q.ctrlKey || q.altKey || q.metaKey || q.repeat || q.code === 'Tab') return; q.preventDefault(); q.stopImmediatePropagation(); if (q.code === 'KeyM' || (/Enter$|^Space$/.test(q.code) && document.activeElement === kn)) vkl(); else dalshe(); };
    kn.addEventListener('click', (q) => { q.stopPropagation(); vkl(); });
    setTimeout(() => e.addEventListener('click', dalshe), 500);      // второе касание «Да» не закроет сразу
    addEventListener('keydown', kl, true);
    requestAnimationFrame(() => e.classList.add('vid'));
    t = setTimeout(dalshe, sound.on ? 2600 : 7000);
  });
}
