// Мелочи, общие для музыки всех глав
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const plavno = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const k_ = (dt, skor) => 1 - Math.exp(-dt * skor);
