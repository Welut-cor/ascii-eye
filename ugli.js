// V. Те, кто не дошёл: картинка, камера и звуки. Правила - в ugli-pravila.js.
// Поле рисует шейдер равнины (igra.js, FS): те же огонёк, луч, камни, волна и земля. Здесь - только новое: угли, ожившие
// огни, приближение башни и сцена у ворот. У ворот башня совпадает с настоящей (bashnya.js, единица - 1/900).
import { sloi, razborFS, sVstavkami, UNIF, gH } from './igra.js';
import { sKartami, KARTY_BASH } from './bashnya.js';
import { upravlenie } from './veter.js';
import { panel } from './ispytanie.js';
import { NASTR } from './igra.js';
import { nachalo, shagUgli, zem, stupeni, rydom, zazhzheno, vidno, razmer, clamp, mix, ss, ease, sled,
  UGLI, KAMNI, LEST, VOROTA, YV, TEN, U_VOROT, ED, HVATIT, UGADAN, VYDOH, VERH, TECHET, POSLE_OGNYA, SPUSK, spustit, mestoNaverhu, golosT } from './ugli-pravila.js';

const { sin, min, max, abs, exp, log, hypot, random } = Math;
const VYSOTA = 3054 / ED, GLAZ = 604.8 / ED;   // Глаз над порогом и его размер у настоящей башни
const N = 18, U = 6, NI = 40, STRAZH = 400;
const KRAY = .19;                             // телефон: ближе к левому краю огонёк на подходе не бывает, доля ширины
const PODOSHLA = VOROTA - .66;                 // здесь башня уже в полный рост, дальше огонёк поднимается по её ступеням

const VSTAVKI = {
  zemlya: `uniform vec2 uMb;    // во сколько раз башня ещё мельче настоящей, насколько из земли поднялись её ступени
float gH(float x){
  float y = (0.028 * sin(1.1 * x + 0.3) + 0.016 * sin(2.9 * x + 1.7) + 0.007 * sin(7.3 * x)) * (1.0 - smoothstep(${(LEST - 1.2).toFixed(4)}, ${(LEST - .1).toFixed(4)}, x));
  if (x > ${LEST.toFixed(4)}){
    float u = 1000.0 - abs(x - ${VOROTA.toFixed(4)}) * ${ED.toFixed(1)};
    for (int i = 0; i < 8; i++) y += uMb.y * ${(12 / ED).toFixed(7)} * smoothstep(436.0 + 42.0 * float(i), 455.0 + 42.0 * float(i), u);
  }
  return y;
}`,
  obyavl: `uniform vec4 uV;     // башня рядом 0..1, отлёт камеры 0..1, масштаб неба, -
uniform vec4 uV2;    // размер огонька, печать на воротах, её ход, створки
uniform vec4 uKol;   // порог башни в мире, размер сторожей, ступени башни вместо земли 0..1
uniform vec4 uOgni[${N}], uOgni2[${N}], uUgli[${U}], uStr[2], uRot[2], uGlz[2];   // сторожа: тепло, -, сила, жар; рот: раскрыт, полуширина, уголки, зубы; глаза: раскрыты, взгляд, сошлись
uniform float uZar;  // отсвет пожара на башне
uniform vec4 uPal;   // пожар: где передний край (от огонька), высота, столб над огоньком, где огонёк
uniform ivec2 uSk;   // сколько огней и углей
float gBx, gBw, gH1, gZ1; vec2 gP;
vec4 gOg; vec3 gOr; float gOd;
float sh(vec2 p){ return vn2(p) - 0.5; }
float sq(float f){ return f * f; }
float dym(vec2 p){ float n = sh(p) * .55 + sh(2.15 * p + 14.2) * .28 + sh(4.4 * p) * .17; return n + .108 * sh(p * 9. + n); }`,
  mas: `  float mas = uV.z;
  gP = floor(fp / uCell * vec2(2.0, 4.0)); gH1 = hash12(gP + vec2(11.3, 4.1)); gZ1 = hash12(gP + vec2(41.7, 9.3));
  gBx = 0.0; gBw = 0.0; gOd = 1.0; gOg = vec4(0.0); gOr = vec3(0.0);`,
  gory: (s) => s.replace('yW < mt && landOn > 0.5', 'yW < mt && hash12(cellId + 3.0) >= uV.x'),
  bashnya: `    float baseY = -0.01 - uCam.y, topT = bs.y - bS * 1.25, len = max(topT - baseY, 0.01);
    float unit = bS / 604.8, d = (ps.y - baseY) / len, dx = ps.x - bs.x;
    vec2 bp = vec2(dx, bs.y - ps.y) / unit - vec2(0.0, 3054.0);
    bool blizko = hash12(cellId + 9.0) < uV.x * 1.02 - 0.01;
    if ((d >= 0.0 || uV.x > 0.0) && bp.y >= -2345.0){
      vec4 b = bashnya(bp, aa * 0.5 / unit, blizko ? gZ1 : hash12(floor(fp / max(aa * uK * 0.5, 1.0))), uV2.y, uV2.z, uV2.w);
      gBx = b.x; gBw = b.w;
      if (b.w > 0.0){
        float rise = mix(smoothstep(0.0, 0.11, d), 1.0, uV.x);
        glow = b.z + 0.12 * uWave.z; heat = 0.14 * uWave.z; solid = true; dir = vec2(0.0);
        if (blizko){   // вблизи точка либо горит, либо нет, яркость краски - отдельно
          bool on = b.x * b.w > 0.049 + 0.86 * gH1;
          lum = on ? 0.96 : 0.0; cvL = 0.96; cv = on ? clamp(0.115 + 1.09 * b.x, 0.0, 1.0) : -1.0; tint = b.y;
        } else { lum = mix(lum, b.x + 0.12 * uWave.z, rise * b.w); tint = mix(tint, b.y, b.w); }
      }
      if (uV.x < 0.999 && !blizko){
        float f = vn2(bp * vec2(.004, .012) + vec2(-.21 * uTime, .063 * uTime));
        float ribbon = bp.y + 1328. + 107. * sin(bp.x * .004 + uTime * .25) + 150. * (f - .5);
        float wisps = exp(-pow(abs(ribbon) / 119., 2.)) + .72 * exp(-pow(abs(ribbon - 439.) / 96., 2.));
        float fog = min(1., (wisps * .66 + .7 * (1. - smoothstep(.0, .33, d))) * f * (1. - smoothstep(270., 913., abs(bp.x)))) * (1.0 - uV.x);
        lum = mix(lum, .35, fog); tint = mix(tint, .41, fog);
      }
      if (blizko){
        vec2 q = vec2(p.x, -p.y) * ${ED.toFixed(1)};
        float a = dym(vec2(q.x * .0062 - uTime * .05, q.y * .015 + uTime * .015)), c = dym(vec2(q.x * .012 + uTime * .03, q.y * .026 + a));
        float m = clamp(.5 + 1.2 * a + .8 * c, 0., 1.);
        float fog = uV.x * .55 * m * smoothstep(-60., 420., bp.y);
        fog = max(fog, uV.y * (.3 + .9 * m) * exp(-sq((bp.y - 240. - 260. * a) / 430.)));
        if (gZ1 < fog * .55){ bool on = gH1 < .17 * fog + .05; lum = on ? .96 : 0.; cvL = .96; cv = on ? .16 + .12 * m : -1.; tint = .75; heat = 0.; }
      }
    }`,
  vulkan: '',
  holmy: (s) => s.replace('yW < ht && landOn > 0.5', 'yW < ht && hash12(cellId + 6.0) >= uV.x * 1.3'),
  tverd: `  bool tverd = !(abs(p.x - uKol.x) < 1.18 && gZ1 < uKol.w);`,
  peshera: '',
  razmer: `  fh *= uV2.x; fw *= uV2.x;`,
  ogni: `  // угли тех, кто не дошёл: горстка, тлеющее нутро, нитка дыма
  for (int i = 0; i < uSk.y; i++){
    vec4 u = uUgli[i]; vec2 g = (p - u.xy) / u.z;
    if (abs(g.x) > 2.4 || g.y < -1.4 || g.y > 4.6) continue;
    if (abs(g.x) < 1.1 && g.y > -.12 && g.y < .75){
      float verh = .50 * sqrt(max(0., 1. - g.x * g.x)) * (1. + .7 * sh(vec2(g.x * 22. + u.x * 90., 5.))) - g.y;
      if (verh > 0.){
        float kom = hash12(floor(p / (aa * 1.5)) + 3.0), l = .20 + .16 * gZ1;
        bool on = gH1 < .55; tint = .8; heat = 0.; glow = 0.; solid = true; surf = false; dal = false; dir = vec2(0.);
        if (verh < aa * .8 / u.z){ on = true; l = .46; tint = .4; heat = .25; }
        float zhar = u.w * smoothstep(.34, .75, kom) * (.65 + .35 * sin(uTime * 2.1 + kom * 31.));
        if (zhar > .10 && gZ1 < .85){ on = true; l = min(1., .35 + .62 * zhar); tint = .7; heat = .95; glow = min(1., .55 * zhar); }
        lum = on ? .96 : 0.; cvL = .96; cv = on ? l : -1.;
      }
    }
    float up = g.y - .45; vec2 dm = vec2(g.x - .16 * sin(up * 2.4 - uTime * 1.4 + u.x * 9.) - .10 * up, up);
    if (up > 0. && up < 3.6 && abs(dm.x) < .10 + .09 * up && gH1 < .24 * (1. - up / 3.6) * step(.05, u.w)){ lum = max(lum, .96); cvL = .96; cv = max(cv, .24 * (1. - up / 4.)); }
    float ot = .20 * u.w * exp(-length(vec2(g.x, g.y - .2)) / .7);
    glow += ot; if (solid){ lum += .5 * ot; heat = max(heat, 2.2 * ot); }
  }
  // ожившие: тот же огонёк (iskra.js), чуть краснее своего
  {
    float sv = 0.0;
    for (int i = 0; i < uSk.x; i++){
      vec4 o = uOgni[i], v = uOgni2[i];
      if (o.z <= 0.0 || v.x <= 0.0) continue;
      vec2 g = (p - o.xy) / o.z;
      sv += v.x * v.z * exp(-length((g - vec2(0.0, 0.02)) * vec2(1.0, 1.4)) / 0.06);
      if (abs(g.x) > 0.16 || g.y < -0.09 || g.y > 0.24) continue;
      vec4 c; float df = konturIskry(g - vec2(0.0, 0.026), uTime + v.y, 0.026, 0.078, o.w, c);
      if (df < 0.0){ gOd = df; gOg = vec4(c.x * 0.94 * v.x, mix(c.y, 0.95, 0.38), c.z * v.x, c.w * v.x); }
      else gOr = max(gOr, c.xzw * v.x);
    }
    if (gOd < 0.0){ if (flameD > 0.0){ lum = gOg.x; tint = gOg.y; heat = gOg.z; glow = gOg.w; dir = vec2(0.0); solid = false; surf = false; dal = false; cv = -1.0; } }
    else {
      sv = min(sv, 1.2) * (0.88 + 0.12 * sin(uTime * 12.0 + p.x * 9.0));
      if (solid){ lum += 0.22 * sv; heat = max(heat, 0.7 * smoothstep(0.05, 0.4, sv)); }
      lum += gOr.x; heat = max(heat, gOr.y); glow += gOr.z;
    }
  }`,
  pered: (s) => s.replace('tem && landOn > 0.5', 'tem && hash12(cellId + 5.0) >= uV.x * 1.3'),
  konec: `  // у ворот: сторожа и их пожар. Здесь точка горит или нет, l - яркость её краски
  if (uV.x > 0.0){
    vec2 P = vec2(p.x - uKol.x, uKol.y - p.y) * ${ED.toFixed(1)} / uMb.x;      // от порога, y вниз
    float t = uTime, h = gH1, z = gZ1, gz = (p.y - gH(p.x)) * ${ED.toFixed(1)} / uMb.x, M = uKol.z, ab = aa * 0.5 * ${ED.toFixed(1)} / M / uMb.x;
    float por = 0.05 + 0.85 * hash12(gP), l = cv >= 0.0 ? clamp(cv + max(lum - cvL, 0.0), 0.0, 1.0) : clamp(lum, 0.0, 1.0);
    bool on = lum > por, kamen = false;
    if (uZar > 0.0 && (gBw > 0.02 || solid)){   // камень вокруг освещён огнём, у каждой стороны - своим
      float sv = uZar * exp(-length(vec2(abs(P.x) - 330., P.y + 190.) / vec2(400., 520.))) * (.8 + .5 * sh(vec2(P.x * .006, P.y * .006 + t * 2.)));
      if (on) l = min(1., l + .30 * sv); else if (h < .16 * sv){ on = true; l = .22 + .3 * sv * z; }
      heat = max(heat, .85 * sv * uStr[P.x < 0. ? 0 : 1].x);
    }
    // сторожа: каменные чаши, в них огонь с глазами-прорехами
    if(abs(P.x)<420.+290.*M&&P.y<110.&&P.y>-1150.*M&&hash12(gP+vec2(3.1,17.))<uV.x&&(!tverd||gz>0.)) {
      int j=P.x<0.?0:1;      // у каждой половины свой сторож: цикл по двоим удлинял сборку шейдера
      vec4 st=uStr[j]; float sx=j==0?-1.:1., tepl=st.x, H=330.*max(.001,st.z), raz=max(0.,st.z-1.), W=96.*(.42+.58*min(1.,st.z))*(1.+.55*raz), svoj=min(1.,st.z*1.3);
      vec2 g=vec2(abs(P.x-sx*400.),P.y-48.)/M; float yr=g.y+150.;
      float bok=yr<0.?-1.:yr<62.?112.*sqrt(max(0.,1.-sq(yr/66.))):yr<126.?17.+10.*sq((yr-94.)/32.):yr<150.?46.+10.*step(138.,yr):-1.;
      if(yr>-16.&&yr<0.) bok=124.;
      float vn=bok-g.x;
      if(vn>0.){
        kamen=true;          // чаша спереди: огонь за её стенкой не виден
        float u=(yr<0.?1.:exp(-yr/55.))*svoj;
        on=h<.20+.12*u; l=.20+.14*u*z; tint=mix(.35,.55,tepl); heat=.45*u*tepl; glow=.04*u;
        bool kray=vn<2.4*ab||abs(yr)<1.3*ab||abs(yr+16.)<1.6*ab||(yr>60.&&yr<60.+2.*ab);
        if(kray){ on=true; l=.42+.40*u; tint=.32-.1*u; heat=.62*u*tepl; glow=.05+.12*u; }
        float rezba=abs(fract(g.x/27.)-.5); if(yr>14.&&yr<40.&&rezba<.13&&h<.8){ on=true; l=.35+.2*u; tint=.3; heat=.5*u*tepl; }
      } else {
        float te=svoj*exp(-sq(g.x/230.)-sq((g.y+278.)/330.)); if(z<.72*te&&gBx<=.75){ on=false; glow*=.4; }
      }
      vec2 f=vec2((P.x-sx*400.)/M,-166.-g.y);
      if(st.z<.98&&yr>-26.&&yr<-10.&&g.x<100.&&h<.34*(1.-st.z)){ on=true; l=.35+.35*z*(.6+.4*sin(t*2.+g.x)); tint=.6; heat=.95*tepl; glow+=.18; }   // тлеет
      if(st.z>.02&&!kamen&&abs(f.x)<290.+160.*raz&&f.y>-60.&&f.y<H*1.5){
        float ty=clamp(f.y/H,0.,1.4), ph=float(j)*17.;
        float kach=(shumIskry(t*1.6+ph)-.5)*46.*ty*ty+sin(t*2.3+ph+ty*3.)*10.*ty-sx*st.w*150.*ty*ty;
        float yaz=sh(vec2(f.x*.10+ph*9.,f.y*.045-t*7.))*88.+sh(vec2(f.x*.28+ph,f.y*.11-t*15.))*40.;
        float rr=W*pow(max(0.,1.-ty*.86),.72)*(f.y<0.?sqrt(max(0.,1.-sq(f.y/56.))):1.)*(1.+.22*sin(3.14159*min(1.,ty*1.6)));
        float df=abs(f.x-kach)-rr-yaz*(.18+.95*ty)*min(1.,st.z+.2)*(1.-smoothstep(1.1,1.5,f.y/H));
        if(df<0.){
          float nut=smoothstep(0.,62.,-df), nakal=nut*(1.-.55*ty);
          vec2 lc=vec2(f.x-kach*.45,f.y-122.*min(1.,st.z)-34.*raz)/((M>1.?1.3:1.)*(1.+.34*raz));
          // глаза - две вытянутые прорехи, сверху их размывает тягой; от удивления круглеют, от злости сходятся и срезаны наискось
          vec4 ro=uRot[j], gz=uGlz[j]; float otk=smoothstep(.45,.95,st.z), krg=clamp(gz.x-1.,0.,1.), tm=ab*1.3/(M>1.?1.3:1.);
          vec2 le=lc-gz.yz; le.x=abs(le.x)-33.+7.*gz.w;
          float yy=(le.y-6.)/clamp(gz.x,.10,1.)+6., vt=mix(46.,25.,krg), ow=(12.5+5.*krg)*otk;
          float shir=yy>0.?ow*mix(mix(1.,.16,clamp(yy/vt,0.,1.)),sqrt(max(0.,1.-sq(yy/vt))),krg):ow*sqrt(max(0.,1.-sq(yy/21.)));
          bool shchel=yy>-21.&&yy<vt&&abs(le.x+sh(vec2(lc.y*.12-t*5.,ph))*7.*step(0.,yy)*(1.-krg))<shir&&le.y<mix(60.,12.+1.3*le.x,gz.w);
          // рот - такая же прореха: щель с рваными краями; зубы - язычки того же пламени
          float xx=lc.x/ro.y; bool rt=false;
          if(otk>.3&&abs(xx)<1.){
            float kr=sqrt(1.-xx*xx), tn=max(2.6,tm), yc=-64.+ro.z*(M>1.?21.:15.)*(xx*xx-.35)+sh(vec2(lc.x*.07+ph,t*1.3))*5., rv=sh(vec2(lc.x*.21+ph,t*5.))*(3.+11.*ro.x);
            float zu=1.-abs(2.*fract(lc.x/15.+.25)-1.), zd=1.-abs(2.*fract(lc.x/15.+.75)-1.), yz=.75+.7*sh(vec2(floor(lc.x/15.)*7.+ph,t*6.));
            rt=lc.y<yc+(tn+8.*ro.x)*kr+.4*rv-ro.w*13.*zu*yz&&lc.y>yc-(tn+38.*ro.x)*kr+rv+ro.w*15.*zd*yz;
          }
          float strui=.55+1.1*(sh(vec2(f.x*.16+ph*3.,f.y*.022-t*4.))+.5);
          on=h<(.42+.44*nut)*strui; l=(.50+.42*nakal)*min(1.,.62+.4*strui); tint=mix(.10,.62-.5*nakal,tepl); heat=(.98-.42*nakal)*tepl; glow=.22+.20*nakal;
          if(shchel||rt){ on=h<.03; l=.22; tint=.7; heat=.8*tepl; glow=0.; }
        } else {
          float hl=exp(-df/46.)*.34*min(1.,st.z); if(hl>.05+.85*h){ on=true; l=max(l,hl+.12); tint=mix(.2,.5,tepl); heat=.9*tepl; } glow+=.42*hl;
          if(f.y>60.*st.z&&hash12(floor(vec2(f.x+9.*sin(f.y*.03+t),f.y-t*150.)/7.)+ph)<.045*exp(-df/60.)){ on=true; l=.9; tint=.2; heat=.9*tepl; glow+=.3; }
        }
      }
    }
    // пожар: огонь бежит по земле от обеих чаш и смыкается на огоньке. У каждой стороны свой цвет, посередине они мешаются
    if(uPal.y>0.&&!kamen&&abs(P.x)<700.){
      float yy=gz-2., X=P.x-uPal.w, ax=abs(X), sk=abs(P.x)-400.+148.*M;
      float hh=uPal.y*smoothstep(0.,120.,ax-uPal.x)*smoothstep(500.,400.-90.*M,abs(P.x))*(105.+165.*M*exp(-sq(sk/(62.*M))))+uPal.z*exp(-sq(X/105.));
      float s=sh(vec2(P.x*.021,yy*.010-t*5.))*1.25+sh(vec2(P.x*.066,yy*.028-t*10.))*.6, verh=hh+s*min(hh,170.)-yy;
      if(yy>-6.&&hh>4.){
        float tp=z<smoothstep(-90.,90.,X)?uStr[1].x:uStr[0].x;
        if(verh>0.){ float nut=clamp(verh/(.65*hh+20.),0.,1.);
          on=h<(.40+.55*nut)*(.72+.8*(s+.35)); l=min(1.,.56+.44*nut); tint=mix(.10,.62-.52*nut,tp); heat=(.98-.42*nut)*tp; glow=.20+.18*nut; }
        else { float hl=.30*exp(verh/40.); if(hl>.05+.85*h){ on=true; l=max(l,hl+.14); tint=mix(.2,.5,tp); heat=.9*tp; } glow+=.4*hl; }
      }
    }
    lum = on ? 0.96 : 0.0; cvL = 0.96; cv = on ? clamp(l, 0.0, 1.0) : -1.0;
  }`,
};
const FS = sVstavkami(VSTAVKI).replace(/uIsk\[\d+\];/, `uIsk[${NI}];`);

// Внутри оправы остаётся родной глаз из index.html. При входе с ветром поле сменяет последний кадр главы IV: он едет вместе с камерой,
// огонёк на нём не виден - живой уже в новом кадре. Над полем лежит туман, сквозь него проступают башня и Глаз.
const RAZBOR = razborFS(`uniform highp usampler2D uSkala; uniform float uSmena; uniform vec2 uSdvig; uniform vec4 uKrug; uniform vec4 uTuman;
float zr(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float zn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(zr(i), zr(i + vec2(1, 0)), f.x), mix(zr(i + vec2(0, 1)), zr(i + 1.), f.x), f.y); }`,
  `vec2 kl = floor(gl_FragCoord.xy);
  if (uTuman.x > 0. && length((kl - uKrug.xy) * vec2(1., uKrug.w)) > uKrug.z){
    float y = (kl.y - uTuman.y) / uTuman.z, w = zn(vec2(kl.x * .016 - uTuman.w * .16, y * 3.4 + uTuman.w * .07)) * .62 + zn(vec2(kl.x * .05 + uTuman.w * .2, y * 9.)) * .38; w = smoothstep(.26, .74, w);
    float g = uTuman.x * (1. - smoothstep(.95, 1.75, y + .5 * (w - .5)));
    if (zr(kl + 3.7) < g * (.75 + .5 * w) * 1.12){
      uint m = 0u; for (int k = 0; k < 8; k++) if (zr(kl * vec2(2., 4.) + vec2(k & 1, k >> 1) + .5) < .035 + .20 * w * g) m |= 1u << k;
      p = uvec4(uint(38. + 44. * w) | (m << 8), 236u, 8u << 8, 255u | (255u << 8));
    }
  }
  if (uSmena > 0. && fract(52.982 * fract(dot(kl, vec2(.06711, .00584)))) < uSmena){
    vec2 c = kl - uSdvig; ivec2 rz = textureSize(uSkala, 0);
    if (c.x >= 0. && c.y >= 0. && c.x < float(rz.x) && c.y < float(rz.y) && length((c - uKrug.xy) * vec2(1., uKrug.w)) > uKrug.z && length((kl - uKrug.xy) * vec2(1., uKrug.w)) > uKrug.z) p = texelFetch(uSkala, ivec2(c), 0);
  }`);
let sb;
export function progret(gl) {
  if (!sb || sb.gl !== gl) {
    const uniforms = [...UNIF, 'uV', 'uV2', 'uKol', 'uSk', 'uMb', 'uOgni[0]', 'uOgni2[0]', 'uUgli[0]', 'uStr[0]', 'uRot[0]', 'uGlz[0]', 'uZar', 'uPal'];
    sb = sKartami(gl, sloi(gl, FS, uniforms, RAZBOR), KARTY_BASH);
    gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, { once: true });
  }
  return sb;
}
const NOLI = new Uint32Array(4);

const DOSHLI = ['', 'Дошёл один', 'Дошли двое', 'Дошли трое', 'Дошли четверо', 'Дошли пятеро', 'Дошли шестеро', 'Дошли семеро', 'Дошли восемь', 'Дошли девять', 'Дошли десять', 'Дошли одиннадцать'];
const U_BASHNI = ['pechat', 'duhi', 'ispytanie', 'pozhar', 'ugadal', 'vrata', 'vhod'];
const POSLE = ['vhod', 'vzglyad', 'konec'];

export function sozdat(G, iz) {
  const { zv } = iz, muz = (im, x) => iz.muz?.sob(im, x), input = upravlenie(G, true), touch = matchMedia('(pointer:coarse)').matches;
  const st = { uroven: 0, konec: false, T: 0, faza: '' };
  const ogni = new Float32Array(N * 4), ogni2 = new Float32Array(N * 4), ugli = new Float32Array(U * 4);
  const str = new Float32Array(8), rot = new Float32Array(8), glz = new Float32Array(8);
  const RA = new Float32Array(48), TA = new Float32Array(256), IA = new Float32Array(NI * 4);
  let D, vid, fx, aktivno = true, sklon = null, hint, kad = 0, pan = null, govor = [{ t: -9 }, { t: -9 }], iskry = [], iskraT = 0, begT = 0, perT = 0, nizP = 338;      // nizP - высота панели вопросов, точек: до открытия - как на телефоне
  const pod = (msg, sec = 3) => iz.podpis(msg, sec, vid.port ? .125 : .08);
  const odin = (k, cond, msg, sec) => { if (cond && !hint[k]) { hint[k] = true; pod(msg, sec); } };
  const iskra = (x, y, vx, vy, T, yark) => { if (iskry.length < NI) iskry.push({ x, y, vx, vy, t: 0, T, yark }); };

  // Камера: на поле - как на равнине. От TEN башня растёт по перспективе и у ступеней становится настоящей.
  function kamera(dt, srazu = false) {
    const { VW, VH } = G.view(), port = VW < VH * .8, F = D.faza, o = D.o;
    fx = srazu || F === 'spusk' ? o.x : sled(fx, o.x, dt, 5);
    const otlet = F === 'konec' ? 10 : F === 'vzglyad' ? D.t : 0, up = ease(0, 4.1, otlet), dal = ease(4.5, 8.2, otlet), put = sklon ? D.t / SPUSK.T : 1, start = sklon ? ss(0, .62, put) : 1;
    const k0 = min(VH, VW / .95), k1 = min(VH / 1.25, VW / (port ? 1.5 : 2.022)) , k2 = min(VH / 2.0889, VW / 1.6556), k3 = min(VH / (port ? 4.8333 : 4.7222), VW / 2.4333);
    const q = ease(TEN + .25, U_VOROT - .02, fx), anchor = port ? .27 : .38, vw0 = VW / k0, pk = clamp(fx / TEN);
    let kadT = U_BASHNI.includes(F) && F !== 'pechat' && F !== 'pozhar' ? 1 : 0;       // под порогом место вопросам, над чашами - пожару
    // на низком телефоне порог поднимается ещё, чтобы панель легла под чаши, но не выше, чем пускают ответы над глазами сторожей
    if (kadT && port) kadT = max(1, (.69 - max(VH - 24 - nizP, max(.22 * VH, 140) + .51 * k1) / VH) / .13);
    kad = srazu ? kadT : sled(kad, kadT, dt, 2.6);
    // башня
    const S0 = (port ? mix(.125, .150, pk) : mix(.150, .215, pk)) / GLAZ, eyeY0 = port ? mix(.50, .58, pk) : mix(.55, .60, pk);
    const otst = port ? .755 - anchor * vw0 : min(.80 * vw0, anchor * vw0 + .80) - anchor * vw0;
    const L = PODOSHLA - TEN, dd = clamp((fx - TEN) / L), s = S0 / (1 - (1 - S0) * dd);
    const by = YV - (YV - eyeY0 + VYSOTA * S0) * (1 - s) / (1 - S0);
    const e1 = VOROTA - PODOSHLA, h2 = dd * dd * (3 - 2 * dd);
    const bx = fx >= PODOSHLA ? VOROTA : fx + mix(otst, e1, h2) - (dd * dd * dd - dd * dd) * L;   // сперва стоит на экране, потом - на земле
    // экран
    const qm = port ? ease(TEN + .25, TEN + 1.35, fx) : q;      // на телефоне отъезжает раньше: в узкий кадр должны войти и огонёк, и башня
    const K1 = exp(mix(mix(mix(log(k0), log(k1), qm), log(k2), up), log(k3), dal)), vw1 = VW / K1, vh1 = VH / K1;
    let cx = mix(mix(fx + (.5 - anchor) * vw1, VOROTA, q), VOROTA, up);
    if (port && q > 0) { const m = (fx - cx) / vw1 + .5; cx = fx + (.5 - max(m, KRAY) - max(0, .08 - abs(m - KRAY)) ** 2 / .32) * vw1; }   // к башне не раньше, чем огонёк: у левого края он ждёт её, без рывка
    let cy = mix(mix((.5 - (port ? .40 : .22)) * vh1, YV + vh1 * mix(port ? .19 : .301, port ? .06 : .13, kad), q), YV + VYSOTA - vh1 * mix(.236, .326, dal), up);
    let K = K1;
    if (sklon) {
      const v = sklon.vid;
      K = exp(mix(log(v.K * ED), log(K1), start));
      // огонёк остаётся в той точке экрана, где был, и плавно уходит на своё обычное место; к концу камера стоит, как на поле
      const W = VW / K, H = VH / K, sx = mix((sklon.x - v.cx) / v.Wv, anchor - .5, start), sy = mix((sklon.y - v.cy) / v.Hv, .5 - (port ? .40 : .22), ss(.30, 1, put)) - .06 * sin(Math.PI * min(1, put)), f = ss(.42, 1, put);
      cx = mix(o.x - sx * W, cx, f); cy = mix(o.y + sy * H, cy, f);
    }
    const Wv = VW / K, Hv = VH / K, X = (x) => VW * .5 + (x - cx) * K, Y = (y) => VH * .5 - (y - cy) * K;
    // Глаз парит над площадкой, чуть покачиваясь
    const g = { x: X(bx), y: Y(by + VYSOTA * s), s: GLAZ * s * K };
    const kach = -.035 * g.s * sin(G.now() * 1.9), e = G.eyes()[0];
    vid = { K, bx, by, v: clamp(by / YV), cx, cy, port, Wv, Hv, dal, q, s, dd, g, kach, X, Y, blizko: ss(.55, .93, s), L: cx - Wv * .5, B: cy - Hv * .5, k0,
      M: port ? 1.45 : 1, scale: mix(sklon ? sklon.vid.scale : 1, mix(1, port ? 1.6 : 1.28, q) + dal * .3, start) };
    if (e) {
      e.x = g.x; e.y = g.y + kach; e.s = g.s;
      const r = D.g, tx = X(r.sx), ty = Y(zem(r.sx));
      G.world.debugTarget = q < .5 ? { x: e.x + (tx - e.x) * .4, y: e.y + (ty - e.y) * .4 } : { x: e.x - e.s * .29 * (1 - dal) * q, y: e.y + e.s * .48 };
    }
  }
  // Что видит Глаз: правила берут его место и край кадра отсюда
  const obzor = () => {
    const ex = vid.cx + (vid.g.x - G.view().VW * .5) / vid.K, ey = vid.cy - (vid.g.y - G.view().VH * .5) / vid.K, l = vid.L, r = l + vid.Wv, b = vid.B, t = b + vid.Hv;
    return { ex, ey, v0: l + .02 * vid.Wv, v1: ex - .06, rmax: hypot(max(ex - l, r - ex), max(ey - b, t - ey)) };
  };

  const ubratPanel = () => { pan?.ubrat(); pan = null; };
  function otkrytPanel() {
    ubratPanel();
    pan = panel(D.isp, {
      otvet(j, da) { govor[j] = { t: D.T, da }; const t = D.isp.tyoplyj === j; zv.ton(t ? 196 : 262, t ? 185 : 247, .6, .075); zv.shum(.4, 700, 300, .035, 'bandpass'); },
      vybor(j) { D.vybor = j === D.isp.lzhec ? 'verno' : 'oshibka'; },
      konchilis() { pod('Назови лжеца.', 0); },
      porovnu() { odin('porovnu', true, 'Оба ответили одинаково. Такой вопрос лжеца не выдаёт.', 3.5); },
    });
    mestoPaneli();
  }
  function mestoPaneli(dt = 0) {
    if (!pan) return;
    const { VH } = G.view(), { X, Y } = vid, nad = vid.port ? min(150, Y(YV) - .51 * vid.K) : 0;      // на низком телефоне ответ стоит между подписью и глазами сторожа
    nizP = pan.mesto(Y(YV) + (VH < 481 ? 6 : 16), [0, 1].map((j) => [X(VOROTA + (j ? 1 : -1) * STRAZH / ED), max(VH * (vid.port ? .22 : .15), nad, Y(YV - (48 - vid.M * 440) / ED)), Y(YV - 48 / ED)]), dt);
  }
  function naUroven(n) {
    ubratPanel(); govor = [{ t: -9 }, { t: -9 }]; iskry = [];
    D = nachalo(n); hint = {}; iskraT = begT = perT = 0;
    Object.assign(st, { uroven: n, konec: false, T: 0, faza: D.faza });
    sklon = null; iz.ubrat(); input.blur(); shagNaverhu(0); kamera(0, true); D.g.sx = D.g.cel = vid.cx + (vid.g.x - G.view().VW * .5) / vid.K - .16 * random();
  }
  function otklik(im) {
    const est = muz(im);
    if (im === 'zamah') { zv.zamah(D.g.zamahD); odin('zamah', true, D.goreli[0] ? 'Заметил! За камень!' : 'Заметил!', 1.8); }
    else if (im === 'volna') { G.world.flash = max(G.world.flash, .25); zv.udar(); }
    else if (im === 'sgorel') { G.world.flash = max(G.world.flash, .5); zv.smert(); pod(D.goreli.some((q, i) => q && UGLI[i] > D.o.x - 3) ? 'Перед долгой дорогой дай пламени отрасти за камнем.' : 'Отдай углям пламя - взгляд уйдёт за ними.', 3.2); }
    else if (im === 'vozvrat') zv.rozhd();
    else if (im === 'otdayu') zv.shum(.5, 500, 1900, .07, 'bandpass', 1.1);
    else if (im === 'otdal') { zv.vspyh(); if (!hint.ushel) { hint.ushel = true; pod('Он ярче тебя. Взгляд уходит за ним. Беги!', 3); } }
    else if (im === 'slabo') { zv.ton(150, 118, .3, .04); pod('Пламя ещё слабое. Дай ему отрасти.', 1.8); }
    else if (im === 'vernulsya') odin('vern', true, 'Теперь самый яркий - снова ты.', 2.6);
    else if (im === 'doshel') { if (!est) zv.ton(392, 392, .5, .02); }
    else if (im === 'sel') {      // ветер опустил огонёк у первого камня
      sklon = null; zv.ton(144, 58, .27, .11); zv.shum(.5, 1100, 160, .10);
      for (let i = 0; i < 14; i++) iskra(D.o.x + (random() - .5) * .03, D.o.y + .012, (random() - .5) * .34, .06 + .20 * random(), .3 + .5 * random(), .9);
    }
    else if (im === 'poteryal') odin('ten', true, 'Под башней он тебя не видит.', 2.6);
    else if (im === 'pechat') { iz.ubrat(); input.blur(); zv.shum(1.45, 147, 435, .15, 'lowpass'); if (!est) zv.ton(81, 63, 2.1, .145); }
    else if (im === 'duhi') { zv.vspyh(); zv.shum(2.2, 170, 620, .12, 'lowpass'); if (!est) { zv.ton(98, 147, 2.1, .09); zv.ton(233, 220, 2.4, .05); } pod('Один сторож всегда лжёт. Другой всегда говорит правду.', 0); }
    else if (im === 'ispytanie') { pod(D.isp.limit > 3 ? 'Спроси четырежды и назови лжеца.' : 'Спроси трижды и назови лжеца.', 0); otkrytPanel(); }
    else if (im === 'ugadal') { ubratPanel(); input.blur(); pod('Ты узнал лжеца.', 2); if (!est) zv.ton(220, 196, .9, .05); zv.shum(.25, 600, 1500, .05, 'bandpass'); }
    else if (im === 'vydoh') { zv.shum(1.5, 1300, 180, .13, 'bandpass', .7); }
    else if (im === 'vrata') { iz.ubrat(); zv.vspyh(); zv.shum(3.2, 130, 58, .2, 'lowpass'); if (!est) { zv.ton(147, 294, 1.4, .09); zv.ton(52, 38, 3.1, .16); } }
    else if (im === 'vhod') { iz.ubrat(); zv.shum(1.8, 900, 140, .07, 'bandpass'); }
    else if (im === 'pozhar') { ubratPanel(); input.blur(); pod('Это был не лжец.', min(2, .58 * D.razgar)); if (!est) zv.ton(73, 98, D.razgar, .10, 'sawtooth'); zv.shum(D.razgar + .15, 110, 900, .20, 'lowpass'); }
    else if (im === 'potek') { zv.vspyh(); zv.shum((1 - TECHET) * D.razgar, 380, 1700, .12, 'bandpass', .8); }
    else if (im === 'sozhgli') {
      iz.ubrat(); G.world.flash = max(G.world.flash, .6); zv.vspyh(); zv.smert(); zv.ton(88, 34, .7, .30); zv.shum(1.5, 1900, 110, .26, 'lowpass'); iskry = [];
      for (let i = 0; i < 34; i++) iskra(D.o.x + (random() - .5) * .12, D.o.y + .02 + .22 * random(), (random() - .5) * .5, .10 + .45 * random(), .6 + .8 * random(), 1);
    }
    else if (im === 'golos') { if (!est) { const f = 220 * 2 ** (D.golosov / 6); zv.ton(f, f, 1.6, .05); } }
    else if (im === 'vozrozhd') zv.rozhd();
    else if (im === 'vzglyad') { if (!est) zv.ton(95, 47, 3.8, .112); zv.shum(3.75, 255, 86, .086, 'lowpass'); }
    else if (im === 'konec' && !st.konec) { st.konec = true; input.blur(); iz.konec(); }
  }
  // Где огонёк, который добежал до башни: взбегает по стене, потом горит на площадке. Меры - от порога, y вверх.
  function naBashne(g) {
    const u = g.v * g.v * (3 - 2 * g.v), y = u * (g.vy ?? VERH), kr = y < 700 ? mix(640, 480, y / 700) : y < 1200 ? mix(480, 310, (y - 700) / 500) : mix(310, 175, clamp((y - 1200) / 1000));
    const x = mix(-kr + 40 * sin(y * .009 + g.i), g.X ?? 0, ss(.80, 1, u));
    const Y = vid.by + y * vid.s / ED;
    return { x: vid.bx + x * vid.s / ED, y: Y, vid: mix(ss(.08, .17, Y), 1, ss(.6, .95, vid.s)) };      // подножие дальней башни скрыто за холмами
  }
  function shagNaverhu(dt) {
    const tut = D.og.filter((g) => g.tut);
    tut.forEach((g, r) => { const m = mestoNaverhu(r, tut.length); g.X = g.X === undefined ? m.x : sled(g.X, m.x, dt, 3); g.vy = g.vy === undefined ? m.y : sled(g.vy, m.y, dt, 3); g.sila = m.sila; });
  }
  function shagIskr(dt) {
    for (const k of iskry) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 1 - 1.2 * dt; }
    iskry = iskry.filter((k) => k.t < k.T);
    const o = D.o, T = D.T;
    // на спуске вокруг летит пепел, за огоньком - искры
    if (D.faza === 'spusk' && T > iskraT) {
      iskraT = T + .055; const s = 1 - ss(.55, 1, D.t / SPUSK.T);
      iskra(o.x - .01 + .02 * random(), o.y + .06, -.05 * random(), .10 + .16 * random(), .4 + .4 * random(), .8);
      for (let i = 0; i < 2; i++) if (random() < .9 * s) iskra(vid.L + vid.Wv * random(), vid.B + vid.Hv * (.25 + .75 * random()), .20 + .25 * random(), -.10 - .25 * random(), .7 + .8 * random(), .30 + .3 * random());
    }
    // за бегущим летят искры - и за своим огоньком, и за ожившими
    if (D.faza === 'put' && o.idet && o.prisev < .5 && T > iskraT) { iskraT = T + .07; iskra(o.x - o.idet * .012, o.y + .035 + .035 * random(), -o.idet * .05 * random(), .05 + .09 * random(), .5 + .5 * random(), .55 + .35 * D.b); }
    if (T > begT) {
      begT = T + .06;
      for (const g of D.og) if (!g.tut && g.t > .3 && abs(g.x - vid.cx) < vid.Wv * .55) iskra(g.x - .014, zem(g.x) + .03 + .04 * random(), -.06 * random(), .05 + .10 * random(), .4 + .4 * random(), .8);
      for (const g of D.og) if (g.tut && g.v > .03 && g.v < 1) { const m = naBashne(g); if (m.vid > .5) iskra(m.x, m.y, -.02 * random(), -.05 * random() * vid.s, .3 + .4 * random(), .8); }
    }
    // выдох: искры изо рта обоих сторожей
    if (D.faza === 'ugadal' && D.t > VYDOH - .1 && D.t < VYDOH + .55 && T > perT) {
      perT = T + .03; for (const sx of [-1, 1]) iskra(VOROTA + (sx * STRAZH + 16 * (random() - .5)) / ED, YV - (48 - 224 * vid.M) / ED, -sx * (.10 + .22 * random()), -.02 - .10 * random(), .35 + .5 * random(), .9);
    }
    // пожар: искры летят вверх оттуда, где уже горит
    if (D.faza === 'pozhar' && T > perT) {
      const [kray, vys] = pozhar(), po = D.t - D.razgar, zv_ = po > 0 ? 1 - po / POSLE_OGNYA : .25 + vys;
      perT = T + .035; const sx = random() < .5 ? -1 : 1, x = mix(max(0, kray), 330, random());
      if (random() < zv_) iskra(o.x + sx * x / ED, YV + (.02 + (vys > .1 ? .10 : .30) * random()), -sx * .10 * random(), .16 + .34 * random(), .5 + .6 * random(), .9);
    }
    // пламя перетекает в угли короткими искрами
    if (D.otd > 0 && T > perT) {
      perT = T + .028; const x1 = UGLI[D.uUglej], x0 = o.x + (random() - .5) * .02, y0 = o.y + .018 + .02 * random(), dl = .16 + .10 * random();
      iskra(x0, y0, (x1 + (random() - .5) * .024 - x0) / dl, (zem(x1) + .008 - y0) / dl, dl, 1);
    }
  }
  function shag(dt) {
    if (!aktivno || dt <= 0) return;
    dt = min(.085, dt);
    const byloY = D.o.y, svoi = D.og.length;
    shagUgli(D, dt, input.dir(), input.svet(), obzor(), !!iz.opt.bessmert);
    st.T = D.T; st.faza = D.faza; st.uroven = D.isp || D.faza === 'pechat' ? 3 : D.rub === 3 ? 2 : D.rub ? 1 : 0;
    if (D.og.length > svoi) for (let i = 0; i < 12; i++) { const x = D.og.at(-1).x; iskra(x + (random() - .5) * .04, zem(x) + .012, (random() - .5) * .30, .10 + .28 * random(), .35 + .5 * random(), 1); }   // угли вспыхнули
    shagNaverhu(dt); shagIskr(dt); kamera(dt); mestoPaneli(dt);
    if (['put', 'sgorel'].includes(D.faza)) { G.world.rage = D.g.rage * .85; G.world.rageHold = G.now() + .2; } else if (D.faza !== 'vzglyad') G.world.rage = 0;
    if (D.o.x > LEST && D.faza === 'put' && Math.floor(byloY * 75) !== Math.floor(D.o.y * 75)) zv.ton(178, 81, .13, .048);
    if (D.otd > 0 && random() < dt * 22) zv.tresk(.5 + .5 * D.otd);
    if (D.faza === 'pozhar' && random() < dt * 34 * min(1, D.t / D.razgar)) zv.tresk(1);
    for (const im of D.sob) otklik(im);
    if (D.faza === 'spusk') { odin('v', D.t > 1.5, 'V. Те, кто не дошёл', 2.6); if (!hint.veter) { hint.veter = true; zv.shum(SPUSK.T, 330, 70, .10, 'bandpass', .7); } }
    if (st.konec || D.faza !== 'put') return;
    odin('v', D.rub === 0 && D.T > .24, 'V. Те, кто не дошёл', 2.05);
    if (!D.goreli[0] && rydom(D) !== 0) hint.kak = false;      // без этого дальше не пройти: подсказка - при каждом подходе к холодным углям
    odin('kak', D.rub === 0 && !D.goreli[0] && rydom(D) === 0, touch ? 'Пригнись к углям - отдай им пламя. Держи слева.' : 'Пригнись к углям - отдай им пламя.  ↓', 0);
    odin('sila', D.rub === 1 && D.zaKamnem && D.b < .8 && D.goreli[1], 'За камнем пламя отрастает быстрее.', 3);
    odin('doshli', D.o.x > LEST + .37 && !D.oshibok, D.og.length >= UGLI.length ? 'Дошли все двенадцать.' : (DOSHLI[D.og.length] || 'Дошёл один') + ' из двенадцати.', 2.6);
  }

  // Ступени поднимаются из земли вместе с порогом башни: пока она далеко, огни на них стоят вровень с полем.
  const zemV = (x) => zem(x) - stupeni(x) * (1 - vid.v);
  // Ожившие на поле и дошедшие - наверху башни, под Глазом.
  function sobratOgni() {
    const { scale, dal, s } = vid, F = D.faza; let n = 0;
    const polozhit = (x, y, sc, na, ya, sd, svet = 1) => { if (n >= N || x < vid.L - .15 || x > vid.L + vid.Wv + .15 || y < vid.B - .2 || y > vid.B + vid.Hv + .1) return; ogni.set([x, y, sc, na], 4 * n); ogni2.set([ya, sd, svet, 0], 4 * n); n++; };
    const tut = D.og.filter((g) => g.tut), vsego = tut.length;
    D.og.forEach((g) => {
      const sd = 2.9 * g.i + 1.3;
      if (g.tut) {
        const m = naBashne(g), t0 = F === 'vzglyad' ? D.t - golosT(tut.indexOf(g), vsego) : F === 'konec' ? 9 : -9, zagor = ss(-.03, .12, t0), vsp = zagor * (1 - ss(.25, 1.3, t0));
        polozhit(m.x, m.y, max(s, .27) * 1.18 * (g.sila ?? 1) * (1 + .30 * vsp + .35 * dal), 0, ss(0, .12, g.v) * m.vid * mix(F === 'vzglyad' ? .66 : .86, 1, zagor), sd, .30 + .5 * vsp);
        return;
      }
      const beg = ss(.3, .9, g.t), rozh = ss(0, .28, g.t); if (!rozh) return;
      const mig = 1 + .45 * ss(0, .16, g.t) * ss(.7, .3, g.t);
      polozhit(g.x, zemV(g.x) + abs(sin(g.t * 9)) * .006 * beg, scale * (.62 + .38 * g.b) * rozh * mig, 0, .70 + .30 * g.b, sd);
    });
    return n;
  }
  // Свой огонёк: размер и яркость.
  function svoj() {
    const F = D.faza, vb = vidno(D); let sila = razmer(vb), ya = .62 + .38 * vb;
    if (F === 'put') ya *= ss(0, .5, D.T - D.rodT + (sklon || D.rub === 0 && !D.sgorel && D.T < 1 ? .5 : 0));
    if (F === 'sgorel') ya = 0;
    if (F === 'pozhar') { const po = D.t - D.razgar; ya = 1 - ss(.02, .16, po); sila *= 1 - .16 * ss(.35, .9, D.t / D.razgar) + .75 * ss(-.10, .05, po); }   // съёжился, вспыхнул и сгорел
    if (F === 'ugadal') { const g = ss(.4, UGADAN, D.t); ya = mix(ya, 1, g); sila = mix(sila, 1.1, g); }
    if (['vrata', ...POSLE].includes(F)) { sila = 1.1; ya = 1; }
    if (POSLE.includes(F)) { ya = 1 - ss(.72, 1, D.glub); sila *= 1 - .55 * D.glub; }
    return [sila * vid.scale, ya];
  }
  // Лицо сторожа. Всё берётся из его цвета, сказанного слова и фазы: кто лжец, лицо не знает и выдать не может.
  // Тёплый живее: моргает чаще, уголки приподняты и играют; холодный суше и неподвижнее.
  function lico(j, tepl, F) {
    const T = D.T, t = D.t, sx = j ? 1 : -1, ziv = tepl ? 1 : .55, g = govor[j], sosed = govor[1 - j], a = T - g.t, b = T - sosed.t;
    let r = [.015 * ziv, tepl ? 31 : 27, tepl ? .55 + .30 * sin(T * 1.7) : -.05 + .10 * sin(T * .8), 0], e = [1, -6 * sx, -4, 0];
    const k = (cel, ves) => { r = r.map((v, i) => mix(v, cel[i], ves)); }, ek = (cel, ves) => { e = e.map((v, i) => mix(v, cel[i], ves)); };
    if (a < 1.05) {       // отвечает: «Да» - рот распахнут вниз, «Нет» - растянут в стороны и сомкнут; сам щурится
      if (g.da) k([.75 + .25 * ziv, 23, .1, 0], ss(0, .14, a) * ss(.95, .48, a));
      else { k([.40, 40, 0, 0], ss(0, .10, a) * ss(.34, .20, a)); k([.0, 49, tepl ? .25 : -.35, 0], ss(.16, .34, a) * ss(1.05, .75, a)); }
      ek([.46, -6 * sx, -4, 0], ss(0, .12, a) * ss(1.05, .7, a));
    } else if (b < 1.2) ek([.80, -10 * sx, 1, 0], ss(.05, .25, b) * ss(1.2, .85, b));   // другой косится на него
    if (F === 'ugadal') {
      const ud = ss(0, .2, t), gr = ss(.62, 1.05, t), vy = ss(VYDOH - .08, VYDOH + .12, t);
      k([.30, 17, 0, 0], ud); ek([2, -5 * sx, -3, 0], ud);
      k([.02, 30, -1.5, 0], gr); ek([.72, -4 * sx, -7, 0], gr);
      k([.24, 13, -.4, 0], vy);
    }
    if (F === 'pozhar') {      // сошлись брови, рот раскрывается в рёв; оба смотрят на огонёк
      const f = t / D.razgar, zl = ss(0, .22, t), rev = ss(.12, .5, f);
      k([mix(.05, .95, rev) + .08 * sin(T * 23 + j) * rev, mix(46, 40, rev), .8, 1], zl); ek([.95, -9 * sx, -7, 1], zl);
    }
    // моргают вразнобой, каждый в своём ритме
    const per = tepl ? 2.7 : 4.3, m = (T + (tepl ? .9 : 2.2)) % per, mig = ss(0, .07, m) * ss(.19, .10, m);
    if (F !== 'pozhar' && F !== 'ugadal') e[0] = mix(e[0], .08, mig);
    return [r, e];
  }
  function sobratStorozhej() {
    const F = D.faza, I = D.isp;
    for (let j = 0; j < 2; j++) {
      const tepl = I ? +(I.tyoplyj === j) : 1;
      let sila = !I ? 0 : F === 'duhi' ? ss(.15 + .5 * j, 1.5 + .5 * j, D.t) : 1, zhar = 0;
      if (F === 'ugadal') sila = (1 + .10 * ss(.75, VYDOH, D.t)) * (1 - ss(VYDOH, UGADAN - .15, D.t));      // вдох, выдох и гаснет
      if (F === 'pozhar') {      // вдох, потом пламя встаёт почти вдвое выше и клонится к огоньку
        const f = D.t / D.razgar, po = D.t - D.razgar;
        zhar = ss(.40, .95, f) * (1 - ss(.2, .9, po)); sila = (1 - .20 * ss(0, .11, f) * ss(.26, .14, f) + .80 * ss(.14, .68, f)) * (1 - ss(.30, POSLE_OGNYA - .1, po));
      }
      if (['vrata', ...POSLE].includes(F)) sila = 0;
      const [r, e] = lico(j, tepl, F);
      str.set([tepl, 0, sila, .9 * zhar], 4 * j); rot.set(r, 4 * j); glz.set(e, 4 * j);
    }
  }
  // Пожар сейчас: передний край (единиц от огонька), высота огня на земле, столб над огоньком, отсвет на башне.
  function pozhar() {
    if (D.faza !== 'pozhar') return [999, 0, 0, 0];
    const f = D.t / D.razgar, po = D.t - D.razgar, u = clamp((f - TECHET) / (.93 - TECHET)), kray = mix(300, 62, u * u * (1.6 - .6 * u)) - 190 * ss(.93, 1, f);
    return [kray, ss(TECHET - .02, TECHET + .16, f) * (1 - ss(.25, 1.35, po)), 560 * ss(-.10, .14, po) * (1 - ss(.22, 1.1, po)), ss(.10, .80, f) * (1 - ss(.2, 1.45, po)) * (.92 + .08 * sin(D.T * 31) * sin(D.T * 12.7))];
  }
  function draw(gl, I) {
    const S = progret(gl);
    if (!S.proveren()) return;
    kamera(0);
    const { K, q, s, g, L, B, Wv } = vid, F = D.faza, u = S.u, d = I.W / I.VW, o = D.o, r = D.g;
    const cel = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    S.razmer(I.cols, I.rows);
    gl.useProgram(S.p); S.karty();
    // --- то же, что передаёт равнина
    gl.uniform2f(u.uCell, I.cw, I.ch); gl.uniform2f(u.uRes, I.W, I.H); gl.uniform1f(u.uTime, I.t); gl.uniform1f(u.uK, K * d); gl.uniform1i(u.uSub, I.sub);
    gl.uniform2f(u.uCam, L, B); gl.uniform4f(u.uKadr, 1, 0, 0, 0); gl.uniform1i(u.uNol, 0);
    gl.uniform4f(u.uEye, g.x * d, (I.VH - g.y - vid.kach) * d, g.s * d, .80);
    gl.uniform4f(u.uLvl, 1e4, (I.VH - g.y) * d, g.x * d, g.s * d);
    RA.fill(0); let nr = 0;
    for (const k of KAMNI) if (k[0] > L - .3 && k[0] < L + Wv + .3) RA.set(k, 4 * nr++);
    gl.uniform4fv(u.uR, RA); gl.uniform1i(u.uNR, nr);
    gl.uniform2f(u.uNad, KAMNI[0][0], uKamnya() ? 1 : .78);
    // редкая обгоревшая трава, как между камнями равнины; к башне пропадает
    const TS = .02, tx0 = Math.floor((L - .06) / TS) * TS, tsh = max(TS, Math.ceil((Wv + .14) / 127 / TS * 4) / 4 * TS), ko = 1 - ss(LEST - .6, LEST, fx);
    for (let i = 0; i < 128; i++) { const x = tx0 + i * tsh; TA[2 * i] = .40 * clamp(.5 * sin(x * 3.7) + .5 * sin(x * 9.1 + 1) + .25 * sin(x * 23)) * ko * (x < LEST ? 1 : 0); TA[2 * i + 1] = 0; }
    gl.uniform4fv(u.uTr, TA); gl.uniform2f(u.uTrO, tx0, tsh);
    iskry.forEach((k, i) => IA.set([k.x, k.y, max(0, 1 - k.t / k.T) * k.yark, 0], 4 * i));
    gl.uniform4fv(u.uIsk, IA); gl.uniform1i(u.uNI, iskry.length);
    const [sila, ya] = svoj(), pyl = F === 'sgorel' ? D.t : F === 'pozhar' && D.t > D.razgar ? D.t - D.razgar : -1;
    const [kray, vys, stolb, otsvet] = pozhar(), strah = F === 'pozhar' ? ss(.30, .85, D.t / D.razgar) : 0;
    gl.uniform4f(u.uFire, o.x + .0016 * strah * sin(D.T * 47), o.y - stupeni(o.x) * (1 - vid.v), ya, max(o.prisev, .5 * strah));
    gl.uniform4f(u.uDust, F === 'sgorel' ? D.smX : o.x, F === 'sgorel' ? D.smY : o.y, pyl, 0);
    gl.uniform4f(u.uSpot, r.sx, zem(r.sx), NASTR.pyatno * (r.rezhim === 'zamah' ? .8 : 1), r.svet * (1 - ss(TEN, TEN + .5, fx)));
    gl.uniform4f(u.uWave, r.R * K * d, r.sila, r.rezhim === 'zamah' ? clamp(r.t / r.zamahD) : 0, 0);
    gl.uniform3f(u.uStage, 1, mix(.42, .30, clamp(fx / TEN)), 0);
    // --- своё
    const n = sobratOgni(); sobratStorozhej();
    let nu = 0; const ryad = rydom(D);
    UGLI.forEach((x, i) => {
      if (nu >= U || x < L - .15 || x > L + Wv + .15) return;
      const zhar = D.goreli[i] ? .03 : i === ryad && F === 'put' ? mix(D.b >= HVATIT ? .60 + .16 * sin(D.T * 9) : .40, 1.25, D.otd) : .34 + .3 * ss(.47, .07, abs(x - o.x));
      ugli.set([x, zem(x) - .004, .031, zhar], 4 * nu++);
    });
    gl.uniform2i(u.uSk, n, nu);
    gl.uniform4fv(u['uOgni[0]'], ogni); gl.uniform4fv(u['uOgni2[0]'], ogni2); gl.uniform4fv(u['uUgli[0]'], ugli);
    gl.uniform4fv(u['uStr[0]'], str); gl.uniform4fv(u['uRot[0]'], rot); gl.uniform4fv(u['uGlz[0]'], glz);
    gl.uniform1f(u.uZar, otsvet); gl.uniform4f(u.uPal, kray, vys, stolb, (o.x - VOROTA) * ED);
    const key = F === 'pechat' ? D.t : ['put', 'sgorel'].includes(F) ? 0 : 2;
    gl.uniform4f(u.uV, vid.blizko, vid.dal, max(1, vid.k0 / K), 0);
    gl.uniform4f(u.uV2, sila, mix(.45, max(0, ss(.03, .89, key)), q), key, F === 'vrata' ? ease(.3, 3, D.t) : POSLE.includes(F) ? 1 : 0);
    gl.uniform2f(u.uMb, s, vid.v); gl.uniform4f(u.uKol, vid.bx, vid.by, vid.M, ss(PODOSHLA - .12, PODOSHLA + .06, fx));
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.clearBufferuiv(gl.COLOR, 0, NOLI); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // раскладка по двум слоям сцены, поверх глаза
    gl.bindFramebuffer(gl.FRAMEBUFFER, cel); gl.useProgram(S.raz);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(S.uP, 7);
    if (!S.mix) S.mix = ['uSkala', 'uSmena', 'uSdvig', 'uKrug', 'uTuman'].map((k) => gl.getUniformLocation(S.raz, k));
    const [fon, fade, sdvig, krug, tuman] = S.mix, kw = K * d / I.cw, kh = K * d / I.ch, pred = sklon?.sh, old = pred && pred.w === I.cols && pred.h === I.rows && gl.isTexture(pred.tex) && D.T < .86;
    if (old) { gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, pred.tex); }
    gl.uniform1i(fon, old ? 10 : 7); gl.uniform1f(fade, old ? 1 - ss(.05, .95, D.T) : 0);
    if (sklon) {
      if (!sklon.kam) sklon.kam = [vid.cx, vid.cy];
      gl.uniform2f(sdvig, Math.round((sklon.kam[0] - vid.cx) * kw), Math.round((sklon.kam[1] - vid.cy) * kh));
      gl.uniform4f(krug, (o.x - L) * kw, (o.y + .040 * vid.scale - B) * kh, .052 * vid.scale * kw, I.ch / I.cw);
    }
    gl.uniform4f(tuman, sklon ? 1 - ss(.36, .93, D.t / SPUSK.T) : 0, -B * kh, kh, I.t);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }
  const uKamnya = () => D.faza === 'put' && abs(D.o.x - KAMNI[0][0]) < .19;
  naUroven(iz.uroven ?? 0);
  if (iz.sklon) { sklon = { ...iz.sklon }; spustit(D, sklon.vx / ED, -sklon.vy / ED); kamera(0, true); }
  if (iz.derzhu) input.vzyat(iz.derzhu());
  return { st, kl: input.kl, shag, draw, naUroven, vKadr: () => kamera(0, true),
    // камень с посланием (kamen.js)
    kamen() {
      const [x, w, h] = KAMNI[0]; if (sklon || !['put', 'sgorel'].includes(D.faza) || x < vid.L - w || x > vid.L + vid.Wv + w) return null;
      return { k: 'ugli', x: vid.X(x), y: vid.Y(zem(x)), w: 2 * w * vid.K, h: h * vid.K, ryadom: uKamnya(), stoit: !D.o.idet };
    },
    stop() { aktivno = false; ubratPanel(); input.stop(); G.world.debugTarget = null; G.world.rage = 0; },
    skazal(j, da) { govor[j] = { t: D.T, da }; }, lica: () => { sobratStorozhej(); return [...str, ...rot, ...glz]; },      // для проверок
    get D() { return D; }, get vid() { return vid; }, get iskry() { return iskry; } };
}
