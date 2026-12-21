// Рельефы для сетки Брайля. R — свет камня/ткани, G — покрытие, B — металл/глаза.
// Цвет, зерно, подсветка, движение и туман рассчитываются при отрисовке.
const karty = new WeakMap();
function karta(gl, imya) {
  if (!karty.has(gl)) {
    karty.set(gl, new Map());
    gl.canvas.addEventListener('webglcontextrestored', () => karty.delete(gl), { once: true });
  }
  const bank = karty.get(gl);
  if (!bank.has(imya)) {
    const img = new Image();
    const res = { img, tex: null, gotov: false, oshibka: '' };
    img.onload = () => { res.gotov = true; };
    img.onerror = () => {
      res.oshibka = 'Не загрузился рисунок ' + imya;
      // По кнопке «Повторить» модуль запросит рисунок заново.
      bank.delete(imya);
    };
    img.src = new URL('./media/' + imya + '.png', import.meta.url).href;
    bank.set(imya, res);
  }
  return bank.get(imya);
}

// Общая карта башни загружается один раз, включая переходы из панели.
export function sKartami(gl, S, imena) {
  const proveren = S.proveren;
  const spisok = Object.entries(imena).map(([uniform, imya]) => [uniform, karta(gl, imya)]);
  S.proveren = () => {
    for (const [, k] of spisok) {
      if (k.oshibka) { S.oshibka = k.oshibka; return false; }
      if (!k.gotov) return false;
    }
    return proveren();
  };
  S.karty = () => {
    for (const [i, [uniform, k]] of spisok.entries()) {
      gl.activeTexture(gl.TEXTURE11 + i);
      if (!k.tex) {
        k.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, k.tex);
        const conv = gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k.img);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, conv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
      } else gl.bindTexture(gl.TEXTURE_2D, k.tex);
      gl.uniform1i(S.u[uniform], 11 + i);
    }
    gl.activeTexture(gl.TEXTURE0);
  };
  return S;
}

export const RIS_BASH = `
uniform sampler2D uBash;
// Центр порога — (0,0), вершина — (0,-2298), положительный y вниз.
// Результат — яркость, примесь красного, ореол и покрытие.
vec4 bashnya(vec2 p, float stepPx, float zerno, float pechat, float hod) {
  if (abs(p.x)>1148. || p.y < -2340. || p.y > 667.) return vec4(0.);
  vec2 uv=(p+vec2(1153.,2401.))/vec2(2304.,3072.);
  vec3 b=textureLod(uBash,uv,clamp(log2(max(1.,stepPx*.43)),0.,4.)).rgb;
  float k=b.g*(1.-smoothstep(145.,552.,p.y));
  float verh=smoothstep(630.,1900.,-p.y);
  float l=b.r*(.81+.47*zerno)*mix(1.,1.24,smoothstep(2.,11.,stepPx));
  l*=1.+verh*(.07-.14*clamp(p.x/185.,-1.,1.));
  l+=.14*b.b+.048*verh*k;
  float svet=0.;
  if (pechat>0. && abs(p.x)<418. && p.y> -720. && p.y<5.) {
    float a=abs(p.x), w=max(4.,.63*stepPx);
    float shov=(1.-smoothstep(w*.27,w*1.52,a))*smoothstep(-339.,-312.,p.y);
    float romb=1.-smoothstep(2.,w+5.,abs(a*1.52+abs(p.y+168.)-24.));
    float r=length(vec2(a,min(0.,p.y+195.)));
    float obod=1.-smoothstep(2.,w+5.,abs(r-311.));
    float vol=smoothstep(0.,100.,hod*587.-r);
    svet=pechat*max(shov*.92,romb)+.69*obod*vol;
    l+=svet;
  }
  return vec4(l,clamp(.88-.37*b.b-.33*l-.4*svet,.07,1.),.13*b.b+.38*svet,k);
}`;

