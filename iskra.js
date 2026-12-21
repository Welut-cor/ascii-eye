// Пламя сбоку. Профиль, пульсация, накал и рассеянный свет равнины 17.12.
// Координаты относительно центра круглого основания, Y вверх. Пещера рисуется отдельно.
export const ISKRA = `
float zernoIskry(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float shumIskry(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(zernoIskry(i), zernoIskry(i + 1.0), f); }
float konturIskry(vec2 q, float t, float fw, float fh, float naklon, out vec4 cvet) {
  float sway = (shumIskry(t * 3.0) - 0.5) * 0.5 + 0.15 * sin(t * 11.0);
  float ty = clamp(q.y / max(fh - fw, 1e-3), 0.0, 1.2);
  float d;
  if (q.y < 0.0) d = length(q) - fw;
  else {
    float r = fw * pow(max(0.0, 1.0 - ty), 0.9) * (1.0 + 0.12 * sin(t * 17.0 + ty * 6.0));
    d = abs(q.x - (sway * fw * 1.6 + naklon) * ty * ty) - r;
    if (ty >= 1.0) d = length(q - vec2(sway * fw * 1.6 + naklon, fh - fw));
  }
  if (d < 0.0) {
    float core = 1.0 - smoothstep(0.0, fw * 0.9, length(q - vec2(0.0, fw * 0.2)));
    cvet = vec4(mix(0.70, 1.0, core), mix(0.75, 1.0, core), mix(0.95, 0.4, core), 0.75);
  } else {
    float halo = exp(-d / 0.035) * 0.28;
    cvet = vec4(halo, 0.35, 0.8 * smoothstep(0.03, 0.2, halo), 0.6 * halo);
  }
  return d;
}
`;

// Вулкан и склон собирают маску Брайля по одной точке. Как на равнине,
// порог зависит от координат на экране, а не от зерна породы.
export const PLAMYA = ISKRA + `
uniform vec4 uIskra;   // центр, масштаб и отклонение вершины от ветра
uniform vec2 uSvetIskry; // время и яркость
float tochkaIskry(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
bool plamya(vec2 q, int k, inout bool on, inout float cv,
            inout float tint, inout float heat, inout float glow) {
  if (uIskra.z <= 0. || max(abs(q.x),abs(q.y)) > .24 * uIskra.z) return false;
  vec4 c;
  float d = konturIskry(q / uIskra.z, uSvetIskry.x, .026, .078, uIskra.w, c);
  vec2 gp = floor(gl_FragCoord.xy) * vec2(2.,4.) + vec2(float(k & 1), 3. - float(k >> 1));
  float porog = .05 + .85 * tochkaIskry(gp);
  float fb = uSvetIskry.y;
  if (d < 0.) {
    on = c.x * fb > porog;
    cv = c.x * fb; tint = c.y; heat = c.z * fb; glow = c.w * fb;
    return true;
  }
  float halo = c.x * fb;
  if (on) cv = min(1., cv + halo);
  else if (halo > porog) { on = true; cv = halo; tint = c.y; }
  heat = max(heat, c.z * fb);
  glow += c.w * fb;
  return halo > porog;
}
`;
