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
    let popytka = 0;
    img.onerror = () => {
      // связь мигнула - пробуем ещё трижды, потом сообщаем
      if (++popytka < 4) { setTimeout(() => { img.src = new URL('./media/' + imya + '.png?p=' + popytka, import.meta.url).href; }, 700 * popytka); return; }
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

// Башня Codex (решено 22.12.2026, макет v2 отклонён).
export const KARTY_BASH = { uBash: 'bashnya' };

export const RIS_BASH = `
uniform sampler2D uBash;
// Центр порога — (0,0), вершина — (0,-2298), положительный y вниз.
// Результат — яркость, примесь красного, ореол и покрытие.
// otkr — створки ворот: 0 закрыты, 1 распахнуты внутрь.
vec4 bashnya(vec2 p, float stepPx, float zerno, float pechat, float hod, float otkr) {
  if (abs(p.x)>1148. || p.y < -2340. || p.y > 667.) return vec4(0.);
  vec2 c=p; float ten=1.;
  if (otkr>0. && abs(p.x)<150. && p.y< -2. && (p.y> -195. || length(p+vec2(0.,195.))<150.)) {
    float ot=150.-abs(p.x), shir=150.*mix(1.,.17,otkr);
    if (ot>shir) {
      // За створками темно, вверх уходит лестница.
      float g=-p.y, st=fract(g/19.);
      float lin=(1.-smoothstep(.05,.34,st))*step(g,170.)*step(abs(p.x),139.-g*.44);
      return vec4(.02+.05*zerno+lin*(.5-.0025*g),.62,.02+.05*lin,1.);
    }
    float u=ot/shir;
    c=vec2(sign(p.x)*150.*(1.-u),min(-3.,-170.+(p.y+170.)*(1.+.13*otkr*u)));
    ten=1.-.4*otkr*u;
  }
  vec2 uv=(c+vec2(1153.,2401.))/vec2(2304.,3072.);
  vec3 b=textureLod(uBash,uv,clamp(log2(max(1.,stepPx*.43)),0.,4.)).rgb;
  float k=b.g*(1.-smoothstep(145.,552.,p.y));
  float verh=smoothstep(630.,1900.,-p.y);
  float l=b.r*(.81+.47*zerno)*mix(1.,1.24,smoothstep(2.,11.,stepPx));
  l*=1.+verh*(.07-.14*clamp(p.x/185.,-1.,1.));
  l=(l+.14*b.b+.048*verh*k)*ten;
  float svet=0.;
  if (pechat>0. && abs(p.x)<418. && p.y> -720. && p.y<5.) {
    float a=abs(c.x), w=max(4.,.63*stepPx);
    float shov=(1.-smoothstep(w*.27,w*1.52,a))*smoothstep(-339.,-312.,c.y);
    float romb=(1.-smoothstep(2.,w+5.,abs(a*1.52+abs(c.y+168.)-24.)))*(1.-smoothstep(0.,.5,otkr));
    float r=length(vec2(p.x,min(0.,p.y+195.)));
    float obod=1.-smoothstep(2.,w+5.,abs(r-311.));
    float vol=smoothstep(0.,100.,hod*587.-r);
    svet=pechat*max(shov*.92,romb)+.69*obod*vol;
    l+=svet;
  }
  return vec4(l,clamp(.88-.37*b.b-.33*l-.4*svet,.07,1.),.13*b.b+.38*svet,k);
}`;

