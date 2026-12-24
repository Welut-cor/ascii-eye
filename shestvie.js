// V. Шествие мёртвых. Как на спуске, начало координат вверху, y растёт вниз.
// Первая кромка — x=0. Опора огонька и верх рукава используют один профиль.
import { sloi, razborFS, NASTR } from './igra.js';
import { PLAMYA } from './iskra.js';
import { RIS_BASH, sKartami, KARTY_BASH } from './bashnya.js';
import { upravlenie } from './veter.js';
import { novoe, panel } from './ispytanie.js';

const { sin, cos, min, max, abs, exp, PI } = Math;
const clamp = (x, a=0, b=1) => max(a,min(b,x));
const mix = (x,y,k) => x+(y-x)*k;
function ss(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
function ease(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*t*(10+t*(-15+6*t)); }
const sled = (x,y,dt,k) => mix(x,y,1-exp(-dt*k));
const KRAI=[0,680,1360,2040,2720], VYS=[488,351,462,335,432];
export const VOROTA=KRAI[4]+1000;
// Стражи стоят по сторонам ворот; после ошибки огонёк загорается у первой ступени.
const STRAZH=400, STRAZH_Y=6, VOZROD=400, UDAR=1.25;
const POROG=336, VYSOTA=3054, GLAZ=604.8, PALEC=244;
const profil=[[-84,38],[-72,20],[-45,6],[-8,2],[9,5],[45,19],[70,28],[97,31],[132,23],[166,7],[181,3],[205,0],[228,-8],[244,-14]];
function rukav(u) {
  for (let j=1;j<profil.length;j++) {
    const [x,y]=profil[j], [x0,y0]=profil[j-1];
    if (u<=x) return mix(y0,y,clamp((u-x0)/(x-x0)));
  }
  return -14;
}
export function stupeni(x) {
  let y=432;
  for(let i=0;i<8;i++) y-=12*ss(436+42*i,455+42*i,x-KRAI[4]);
  return y;
}
export function nachalo(n=0) {
  // Уровни панели открывают начало, третьего духа, каменную лестницу и испытание у ворот.
  const i=[-1,2,4,4][n]??-1;
  const D={i,faza:n===3?'pechat':i===4?'bereg':'put',t:0,T:0,hod:0,u:n===3?970:i===-1?-214:i===4?54:-68,
    polnyj:n===0,zvali:false,isp:null,vybor:'',oshibok:0,glub:0,
    o:{x:0,y:0,vx:0,vy:0},sob:[],poteri:0,promahi:0,okno:false,zhdal:false,svet:0,zov:0,podhvat:0,zaryad:true,kray:false};
  opora(D);
  return D;
}
const perenos=(D)=>D.i<0?1:ease(.06,2.52,D.hod);
const dlinaZova=()=>max(.8,NASTR.shZov??2.5);
// Пока игрок ждёт, процессия продолжает шаг. Пропущенное окно возвращается.
// Первый и последний берега неподвижны. Последний дух сам поднимает руку к ступеням.
function signal(D) {
  const j=D.i+1;
  if(j<0||j>4) return 0;
  if(D.faza==='shag')return 1;
  const period=[3.65,3.8,3.45,3.85,3.52][j], start=[2.5,3.45,3.18,3.62,3.27][j];
  const d=D.t-start;
  const dist=abs(d<0?d:d-period*Math.round(d/period));
  const ritm=1-ss(.28,1.14,dist);
  const Z=dlinaZova(), otvet=ss(0,.41,D.zov)*ss(Z,Z-.4,D.zov);
  // Если огонёк уже пошёл по светлой ладони, дух задерживает её до конца шага.
  const pomog=ss(0,.15,D.podhvat)*ss(.80,.64,D.podhvat);
  return max(ritm,otvet,pomog)*perenos(D);
}
function plecho(D,i) {
  const q=signal(D), phase=D.T*2.83+i*1.63;
  const per=i===D.i?perenos(D):i<D.i?1:0;
  let x=KRAI[i]+mix(94,436,per);
  let y=mix(VYS[i]-rukav(-68),VYS[i+1]+14,per);
  const a=sin(phase)*5;
  if(i===D.i+1) {
    const z=D.i<0?1:ss(0,.92,D.hod);
    x+=mix(-110,39*(1-q),z);
    y+=mix(118*cos(phase*.56)+63,(1-q)*(168+57*cos(phase*.6))+(D.i<0?0:5*sin(phase-1.63))*q,z);
  } else if (i>D.i+1) {
    x-=110; y+=118*cos(phase*.56)+63;
  } else if (i===D.i) {
    y+=a;
    if(i===3) y+=(1-q)*per*(142+57*sin(phase*.7))-q*per*a;
  } else {
    y+=ss(0,2.4,D.hod)*458+max(0,D.i-i-1)*420;
    x+=min(2.5,D.hod)*49;
  }
  return {x,y,phase};
}
function poz(D,i,u) {
  if(i<0) return {x:u,y:VYS[0]};
  if(i===4) { const x=KRAI[4]+u; return {x,y:stupeni(x)}; }
  const p=plecho(D,i);
  return {x:p.x+u,y:p.y+rukav(u)};
}
function opora(D) {Object.assign(D.o,poz(D,D.i,D.u));}
function faza(D,k) {D.faza=k; D.t=0; D.sob.push(k);}
function shag(D,dt,dir,pomosh,gorit) {
  D.T+=dt; D.t+=dt; D.hod+=dt;
  const o=D.o;
  if (D.faza==='konec')return;
  // Если промахнуться по ритму, можно осветить руку заранее. Новый зов
  // требует отпустить кнопку. На телефоне работают и два пальца, и по очереди.
  // Зов стоит сил: огонёк тускнеет, следующий зов — только после перехода на новую ладонь.
  D.svet=clamp(D.svet+dt*(gorit&&D.zaryad&&D.faza==='put'?1.69:-2.3));
  if(gorit&&!D.bylo&&!D.zaryad&&D.faza==='put') D.sob.push('pusto');
  D.bylo=gorit;
  D.tusk=sled(D.tusk??1,D.zaryad?1:.5,dt,D.zaryad?2.5:6);
  D.zov=max(0,D.zov-dt);
  D.podhvat=max(0,D.podhvat-dt);
  if(D.zaryad&&D.svet>=.91&&perenos(D)>.46&&D.faza==='put'){
    D.zov=dlinaZova(); D.zaryad=false; D.zvali=true; D.sob.push('svet');
  }
  if (D.faza==='pechat') {
    if(D.t>=1.38) {D.isp=novoe(D,pomosh);D.vybor='';faza(D,'duhi');}
    return;
  }
  // Испытание: духи выходят из тумана, ждут вопросов, D.vybor ставит панель.
  if (D.faza==='duhi') {
    if(D.t>=2.3)faza(D,'ispytanie');
    return;
  }
  if (D.faza==='ispytanie') {
    if(D.vybor)faza(D,D.vybor==='verno'?'vrata':'magiya');
    return;
  }
  if (D.faza==='vrata') {
    if(D.t>=4.1) {D.ot={x:o.x,y:o.y};faza(D,'vhod');}
    return;
  }
  if (D.faza==='vhod') {
    D.glub=ss(0,2.2,D.t);
    o.x=mix(D.ot.x,VOROTA,ss(0,1.1,D.t)); o.y=D.ot.y-46*D.glub;
    if(D.t>=2.6)faza(D,'vzglyad');
    return;
  }
  if (D.faza==='magiya') {
    if(D.t>=UDAR&&D.t-dt<UDAR)D.sob.push('udar');
    if(D.t>=3.1) {
      // Огонёк снова у начала ступеней. Роли и вопросы будут новыми.
      D.isp=null; D.oshibok++; D.u=VOZROD; o.vx=o.vy=0; opora(D);
      D.sob.push('vozrozhd'); faza(D,'bereg');
    }
    return;
  }
  if (D.faza==='vzglyad') {
    if(D.t>=9.05)faza(D,'konec');
    return;
  }
  if (D.faza==='sryv') {
    o.x+=o.vx*dt; o.y+=(o.vy+520*dt)*dt; o.vy+=1040*dt;
    if(D.t>.92) {
      D.u=D.i<0?-106:151; D.kray=true; o.vx=o.vy=0;
      D.okno=false; D.zhdal=false; faza(D,'put');
      // После срыва остаёмся на последней ладони, не откатываем колонну назад.
      D.t=D.i<0?1.12:2.52; opora(D); D.sob.push('vozvrat');
    }
    return;
  }
  if(D.faza==='shag') {
    const f=clamp(D.t/.31), end=poz(D,D.i+1,D.i===3?15:-68);
    o.x=mix(D.ot.x,end.x,ss(0,1,f)); o.y=mix(D.ot.y,end.y,f)-sin(f*PI)*11;
    if(f>=1) {
      D.i++; D.hod=0; D.zov=0; D.podhvat=0; D.zaryad=true; D.kray=false; D.promahi=0; D.zhdal=false; D.okno=false;
      D.u=D.i===4?15:-68; o.vx=72;
      faza(D,D.i===4?'bereg':'put'); opora(D);
    }
    return;
  }
  o.vx=sled(o.vx,dir*(D.i===4?217:208),dt,dir?13:24);
  D.u+=o.vx*dt;
  if(D.i===4) {
    D.u=clamp(D.u,7,970); opora(D);
    if(D.u>=970) {o.vx=0;faza(D,'pechat');}
    return;
  }
  const edge=D.i<0?0:PALEC;
  D.u=clamp(D.u,D.i<0?-367:-74,edge);
  const q=signal(D), ok=q>=.77;
  // При непрерывном нажатии останавливаемся на запястье, чтобы игрок
  // мог рассмотреть сигнал. Второй шаг с края уже требует выбора момента.
  if(D.i>=0&&!D.kray&&D.u>=149&&!pomosh) {
    if(!D.zhdal)D.sob.push('ladon');
    D.u=149; D.zhdal=true; o.vx=0;
    if(dir<=0||D.zov>0&&ok)D.kray=true;
  }
  if(D.i>=0&&D.kray&&D.u>=149&&dir>0&&!D.podhvat&&(ok||D.okno))D.podhvat=.80;
  if(ok&&!D.okno) D.sob.push('zov');
  D.okno=ok;
  opora(D);
  if(D.u<edge||dir<=0) return;
  // Первая ладонь обучает безопасно. После двух ошибок помощь действует до следующего духа.
  if(ok) {
    D.ot={x:o.x,y:o.y}; faza(D,'shag');
  } else if(D.i<0||pomosh||D.promahi>=2) {
    D.zhdal=true; o.vx=0;
  } else {
    D.promahi++; D.poteri++; o.vy=-48; o.vx=116; faza(D,'sryv');
  }
}
export function shagShestviya(D,dt,dir,pomosh=false,gorit=false) {
  D.sob.length=0;
  for(let t=min(dt,.085);t>1e-8;t-=1/120) shag(D,min(t,1/120),dir,pomosh,gorit);
}


// Общая сетка 2×4 на знакоместо. Слои тумана движутся с разной скоростью.
// uDuh содержит положение плеча, фазу шага и подсветку опоры.
const FS=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uDuhKart, uShum;
uniform vec4 uCam, uDuh[4], uTime, uMost, uOko;
// Ползунки ?dev: uSl — туман, тон дальних, глаза дальних, тон ближних;
// uSl2 — яркость контуров, туман на общем плане, жилы скалы, запас.
uniform vec4 uSl, uSl2;
// Стражи ворот. uStr — место, речь и тепло; uStrazh — проявление, испарение, заклятие, кто колдует.
uniform vec4 uStr[2], uStrazh;
uniform vec2 uGrid;
uniform int uDots;
${PLAMYA}
${RIS_BASH}
layout(location=0) out uvec4 oP;
float hash(vec2 p) {return tochkaIskry(p);}
float sh(vec2 p){return textureLod(uShum,p/256.,0.).r-.5;}
float dym(vec2 p) {
  float n=sh(p)*.55+sh(2.15*p+14.2)*.28+sh(4.4*p)*.17;
  return n+.108*sh(p*9.+n);
}
float sq(float f){return f*f;}
// Карта духа: R — тон ткани, G — сплошной контур, B — глаза и свет опоры.
float pokr(vec3 d){return clamp(d.x*20.+d.y*4.,0.,1.);}
// Облако дальних силуэтов. Ближние четыре фигуры идут в такт физике.
vec3 duh(vec2 p,float style,float phase) {
  p.x+=sin(phase*.785+p.y*.014)*smoothstep(42.,282.,p.y)*9.;
  if (p.x< -299. || p.x>265. || p.y< -210. || p.y>385.)return vec3(0.);
  vec2 uv=vec2(152.,108.)+.5*p;
  vec2 d=vec2(288.,304.);
  vec2 a=uv+d*vec2(mod(floor(phase),8.),style);
  vec2 b=uv+d*vec2(mod(floor(phase)+1.,8.),style);
  return mix(textureLod(uDuhKart,a/vec2(2304.,1216.),0.).rgb,
             textureLod(uDuhKart,b/vec2(2304.,1216.),0.).rgb,fract(phase));
}
vec4 sleduyushie(vec2 p,float t,float z) {
  vec2 q=vec2(p.x-(31.+z*25.)*t+uCam.x*(z*.16-.65),p.y);
  float stepX=109.+z*86.;
  float j=floor(q.x/stepX);
  float h=hash(vec2(j,z));
  q.x=mod(q.x,stepX)-.52*stepX;
  q.y-=366.+z*198.+141.*sin(j*3.71+z+t*.43)+h*65.;
  vec3 d=duh(q/(.29+.21*z+.09*h),floor(h*3.99),t*2.7+j);
  // Дальние духи тусклые и красноватые: без сплошного контура, глаза едва тлеют.
  float k=.55+.3*z;
  return vec4(k*uSl.y*(d.x+.55*d.y)+uSl.z*step(.73,d.z),.80-.08*z,.1*d.z,pokr(d));
}
void main() {
  ivec2 c=ivec2(gl_FragCoord.xy);
  int mask=0; vec4 sum=vec4(0.); float n=0.;
  float t=uTime.x, aa=max(uCam.z,uCam.w);
  vec2 cell=uCam.xy+(vec2(c.x*2+1,int(uGrid.y)-(c.y*4+2)))*uCam.zw;
  float sky=1.-smoothstep(-1280.,290.,cell.y);
  vec2 f=vec2(cell.x*.0031-t*.068,cell.y*.008+t*.021);
  float a=dym(f), b=dym(f*vec2(1.71,2.1)+vec2(-.19*t,a));
  float m=clamp(.53+1.24*a+.81*b,0.,1.);
  float y=cell.y+133.*b+56.*a+50.*sin(cell.x*.005-t*.34);
  float niz=smoothstep(409.,834.,y);
  float obl=exp(-sq((y-516.)/79.));
  float pl=exp(-sq((cell.y-269.-132.*a-125.*b)/57.));
  float fog=(.08+.83*m)*(.48*obl+.41*pl+.82*niz);
  fog+=.36*m*exp(-sq((y-412.+38.*sin(cell.x*.014+t*.51))/41.));
  fog+=.48*m*exp(-sq((y+924.+142.*sin(.004*cell.x+t*.37))/129.));
  fog+=.31*m*exp(-sq((y+1504.-77.*sin(.006*cell.x+t*.29))/96.));
  // У подножия большие клубы читаются и при отъезде камеры.
  vec2 ground=(cell-uMost.xy)/vec2(740.,299.);
  float cloud=dym(ground-vec2(t*.079,t*.041));
  float stratus=dym(ground*vec2(1.7,2.3)+vec2(cloud-t*.048,1.31*cloud));
  float high=cell.y+310.+542.*cloud+348.*stratus+128.*sin(ground.x*1.72-t*.5);
  float veil=clamp(.65+1.26*cloud+.89*stratus,0.,1.);
  float haze=(.38+.96*veil)*smoothstep(-986.,850.,high);
  fog+=uMost.z*haze;
  fog+=uMost.w*(1.-uMost.z)*(.1+.65*veil)*exp(-sq((y-235.+45.*sin(cell.x*.006+t*.61))/80.));
  float v=uTime.w;
  fog+=v*(.59+.69*m);
  // Из тумана духи выходят, в туман и испаряются.
  float par=4.*(uStrazh.x*(1.-uStrazh.x)+uStrazh.y*(1.-uStrazh.y));
  if(par>.001) for(int j=0;j<2;j++) {
    vec2 g=(cell-uStr[j].xy-vec2(0.,40.+110.*a-150.*uStrazh.y))/vec2(235.,225.);
    fog+=par*(.25+.75*veil)*exp(-dot(g,g));
  }
  float people=1.-smoothstep(2300.,3010.,uIskra.x);
  float border=17.*sh(vec2(cell.y*.013,19.))+8.*sh(vec2(cell.y*.041,0.));
  float h0=488.+min(0.,cell.x+272.)*.16;
  for(int k=0;k<uDots;k++) {
    vec2 gp=vec2(2*c.x+(k&1),int(uGrid.y)-4*(c.y+1)+(k>>1));
    vec2 p=uCam.xy+(gp+.5)*uCam.zw;
    float h=hash(gp);
    float z=hash(floor(p/max(2.,aa)));
    float air=.015+.043*m+.055*exp(-sq((y-422.)/227.));
    float l=mix(air,.008+.021*m,sky)*.6, bcol=.66, glow=.0, heat=0.;
    // det — точка горит без случайного порога (контур, глаза, порода скалы).
    float det=0., dL=0., dB=0., dH=0.;
    if(people>.001 && p.y>53. && p.y<1090.) {
      for(int j=0;j<2;j++) {
        vec4 row=sleduyushie(p,t,float(j));
        l=mix(l,row.x,people*row.a); bcol=mix(bcol,row.y,row.a);
        glow+=row.z*people;
      }
    }
    for(int j=3;j>=0;j--) {
      vec4 o=uDuh[j]; vec2 q=p-o.xy;
      if(abs(q.x)>305.||q.y< -212.||q.y>393.)continue;
      vec3 d=duh(q,float(j),o.z);
      float alpha=(1.-smoothstep(180.,387.,q.y+98.*a))*(1.-uMost.w);
      float u=pokr(d)*alpha;
      float warm=o.w*smoothstep(-51.,173.,q.x);
      float otblesk=1.-smoothstep(33.,277.,length(p-uIskra.xy));
      float eyes=step(.73,d.z);
      float fabric=d.x*(uSl.w+.3*z+.18*m)+d.z*(.2+.6*o.w)*(1.-eyes)+.06*otblesk;
      float cue=o.w*(1.-smoothstep(244.,260.,q.x))*smoothstep(125.,201.,q.x)*exp(-sq((q.y+max(0.,q.x-194.)*.24)/16.));
      l=mix(l,fabric,u)+.58*cue;bcol=mix(bcol,.16+.15*z,u);
      heat=mix(heat,.74*warm+.37*otblesk,u);
      glow+=u*d.z*(.16+warm*.54)+.52*cue;heat=max(heat,cue);
      // Ближний дух закрывает контуры позади себя. Свои контуры и глаза — сплошные.
      if(u>.5) det=0.;
      float kont=step(.45,d.y)*step(.5,alpha);
      if(kont>0.) {det=1.;dL=uSl2.x*(.86+.14*z)+.2*warm;dB=.1+.1*z;dH=.8*warm+.3*otblesk;}
      if(eyes>0. && alpha>.5) {det=1.;dL=1.;dB=.02;dH=.15;glow+=.5;}
    }
    float rock=min(p.y-h0,-p.x-(p.y-h0)*.18+border*smoothstep(0.,55.,p.y-h0));
    if(rock>=0.) {
      // Как базальт главы IV: оранжевая кромка, тёмная порода редкими точками, жилы.
      vec2 q=vec2(p.x+p.y*.23,p.y);
      float tex=sh(q/vec2(44.,141.))+.5, stone=sh(q/vec2(17.,62.))+.5;
      float e=exp(-rock/39.);
      l=0.;glow=0.;heat=0.;det=0.;
      if(h<.031+.24*tex*stone+.32*e){det=1.;dL=.16+.17*tex+.26*e;dB=1.;dH=.05;}
      if(rock<2.15*aa){det=1.;dL=.62+.29*stone;dB=.22+.26*tex;dH=.34+.17*tex;glow=.21;}
      else if(rock<6.*aa && h<.46){det=1.;dL=.36;dB=.76;dH=.22;}
      else if(rock>5.*aa) {
        float v=sh(q/vec2(116.,213.)+sh(p/46.)*.14+sh(p/14.)*.04)+.5;
        float fire=(1.-smoothstep(.0,.012,abs(v-.48)))*(.26+.58*stone)*uSl2.z;
        if(fire>.09){det=1.;dL=max(dL,.29+.57*fire);dB=.5;dH=fire;glow=.34*fire;}
      }
    }
    vec2 r=p-uMost.xy;
    vec4 wall=bashnya(r,aa,z,uTime.y,uTime.z,uOko.w);
    if(wall.w>0.) {
      l=mix(l,wall.x,wall.w); bcol=mix(bcol,wall.y,wall.w);
      heat*=1.-wall.w;glow=mix(glow,wall.z,wall.w);
      if(wall.w>.5) det=0.;
    }
    if(uStrazh.x>.001) for(int j=0;j<2;j++) {
      vec4 o=uStr[j]; vec2 q=p-o.xy;
      if(j==1) q.x=-q.x;
      if(abs(q.x)>330.||q.y< -330.||q.y>420.)continue;
      float n=.5+.8*sh(p/21.)+.5*sh(p/7.+31.), e=uStrazh.y;
      float est=smoothstep(n-.12,n+.12,1.4*uStrazh.x-.2)*(1.-smoothstep(n-.12,n+.12,1.5*e-.3));
      // Тёмный ореол отделяет духа от кладки.
      float aura=est*exp(-sq((q.x+15.)/185.)-sq((q.y-30.)/245.));
      l*=1.-.8*aura; glow*=1.-.7*aura;
      q+=e*vec2(150.*sh(p/37.+vec2(0.,t*.3)),70.+130.*n);
      q.x+=sin(t*1.2+q.y*.017+float(j)*2.)*smoothstep(42.,282.,q.y)*8.;
      vec3 d=duh(q,float(j)*2.,0.);
      float al=est*(1.-smoothstep(130.,320.,q.y+80.*a)), u=pokr(d)*al;
      l=mix(l,d.x*(uSl.w+.3*z)+.12*o.z,u); bcol=mix(bcol,.4*o.w,u); heat=mix(heat,.66*o.w,u);
      glow=mix(glow,.05+.1*o.z,u);
      if(u>.5) det=0.;
      if(d.y>.45 && al>.12+.8*h) {det=1.;dL=.84+.16*o.z;dB=.3*o.w;dH=.74*o.w;glow+=.1+.2*o.z;}
      if(d.z>.73 && al>.4) {det=1.;dL=1.;dB=0.;dH=.5*o.w;glow+=.55;}
      glow+=o.z*est*.5*exp(-sq(length(q-vec2(222.,-34.))/42.));
    }
    if(uStrazh.z>0.) {
      // Заклятие: круги с двумя треугольниками сжимаются вокруг огонька, от ладони бьёт луч.
      float zar=min(uStrazh.z,1.), raz=max(0.,uStrazh.z-1.), tol=max(2.4,.8*aa);
      vec4 o=uStrazh.w<.5?uStr[0]:uStr[1];
      vec2 g=p-uIskra.xy; float R=length(g), ug=atan(g.y,g.x), sek=2.0943951;
      float r1=mix(340.,104.,zar*zar*(3.-2.*zar)), sila=smoothstep(0.,.16,zar)*(1.-smoothstep(0.,.22,raz));
      float lin=max(step(abs(R-r1),tol),step(abs(R-.8*r1),.8*tol));
      float zn=fract(ug*2.8647890+t*.9)-.5;
      lin=max(lin,step(abs(zn)*r1*.35,tol)*step(.8*r1,R)*step(R,r1));
      for(int j=0;j<2;j++) {
        float w=j==0?ug-t*.7:ug+t*.7+1.0471976;
        w=mod(w+.5*sek,sek)-.5*sek;
        lin=max(lin,step(abs(R*cos(w)-.4*r1),.8*tol)*step(R,.8*r1));
      }
      vec2 ruka=o.xy+vec2(uStrazh.w<.5?222.:-222.,-34.), put=uIskra.xy-ruka;
      float vd=clamp(dot(p-ruka,put)/dot(put,put),0.,1.);
      float luch=length(p-ruka-put*vd-vec2(0.,46.*sin(3.14159*vd)*(sh(vec2(vd*9.,t*34.))+.6*sh(vec2(vd*31.,t*61.)))));
      lin=max(lin,step(luch,1.5*tol)*step(.42,zar));
      float volna=step(abs(R-104.-1500.*raz),10.+26.*raz)*step(.001,raz)*step(h,.95-1.15*raz);
      if(lin*sila>h*.9 && lin>.5 || volna>.5) {det=1.;dL=1.;dB=.12;dH=.8*o.w;glow+=.4;}
      l+=sila*(.2+.6*zar)*exp(-R/(60.+70.*zar)); glow+=.5*sila*zar*exp(-R/90.);
    }
    float smoke=clamp(fog*(1.-.39*wall.w),0.,1.);
    smoke=min(1.,smoke+.18*m*exp(-sq((y-625.)/192.)));
    smoke*=1.-uMost.z*wall.w*.38;
    smoke*=1.-.37*exp(-sq((r.y+154.)/380.)-sq(r.x/314.));
    smoke*=.26+.74*smoothstep(29.,202.,distance(p,uIskra.xy));
    // Туман темнее духов, а на общем плане — темнее башни.
    float fogL=uSl.x*(.75+.5*z)*mix(1.,uSl2.y,uMost.z);
    l=mix(l,fogL,smoke);
    bcol=mix(bcol,.6,smoke);heat*=1.-smoke;
    glow=glow*(1.-smoke*.56)+smoke*(.06+.04*uMost.z);
    if(det>.5 && hash(gp+vec2(17.3,5.1))<smoke*.85) det=0.;
    if(r.y< -2298. && r.y> -2850. && abs(r.x)<202.) {
      float sparks=exp(-sq(r.x/88.)-sq((r.y+2298.)/324.));
      if(hash(floor((r+vec2(t*2.,t*96.))/6.))<.096*sparks)l+=.47;
      glow+=.076*sparks;
    }
    vec2 e=(p-uOko.xy)/uOko.z*vec2(.80,1.35);
    float rr=length(e)/.8;
    if(rr<1.12){l=rr<1.014||rr>1.10?.43:.13+.06*z; bcol=.85;}
    bool on=l>.049+.86*h;
    float lum=clamp(.115+1.09*l,0.,1.);
    if(det>.5){on=true;lum=dL;bcol=dB;heat=max(heat,dH);}
    vec2 flame=vec2(p.x-uIskra.x,uIskra.y-p.y);
    if(uIskra.z>0. && length(flame)<153. && flame.y>35.) {
      float up=fract(t*1.41+floor((flame.x+sin(t*5.)*9.)/5.)*.724);
      if(abs(flame.x+sin(flame.y*.061+t*4.)*12.)<22.&&abs(flame.y-up*137.)<12.&&z<.45){
        lum=.84; heat=.94;glow=.52;on=true;
      }
    }
    plamya(flame,k,on,lum,bcol,heat,glow);
    if(on){mask|=1<<k;n+=1.;sum.xyz+=vec3(lum,bcol,heat);}
    sum.w+=glow;
  }
  sum.xyz/=max(1.,n);
  vec4 a0=vec4(sum.x,n>0.?sum.y:.43,sum.w/8.,1.);
  vec4 a1=vec4(float(mask)/255.,0.,sum.z,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5)|(uvec4(clamp(a1,0.,1.)*255.+.5)<<8u);
}`;

// В просвете оправы остаётся родной глаз из index.html.
// При входе со склона туман сменяет последний кадр главы IV по той же сетке.
const RAZBOR=razborFS(
  'uniform highp usampler2D uSkala; uniform float uSmena; uniform vec4 uGlaz;',
  `vec2 q=(gl_FragCoord.xy-uGlaz.xy)*uGlaz.zw;
   if(length(q)<.80) discard;
   if(uSmena>0. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))<uSmena)
     p=texelFetch(uSkala,ivec2(gl_FragCoord.xy),0);`);
let sb;
export function progret(gl) {
  if(!sb||sb.gl!==gl) {
    const uniforms=['uCam','uGrid','uDuh[0]','uTime','uMost','uOko','uIskra','uSvetIskry','uDots','uShum','uBash','uDuhKart','uSl','uSl2','uStr[0]','uStrazh'];
    sb=sKartami(gl,sloi(gl,FS,uniforms,RAZBOR),{...KARTY_BASH,uDuhKart:'shestvie'});
    gl.canvas.addEventListener('webglcontextrestored',()=>{sb=null;},{once:true});
  }
  return sb;
}
function shum(gl,S) {
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D,S.tA);
  if(!S.shum) {
    const m=new Uint8Array(256*256);
    let z=84;
    for(let i=0;i<m.length;i++){z=(Math.imul(z,1664525)+1013904223)>>>0;m[i]=z>>>24;}
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,m);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    S.shum=true;
  }
  gl.uniform1i(S.u.uShum,8);
}

export function sozdat(G,iz) {
  const {zv}=iz, input=upravlenie(G,true), touch=matchMedia('(pointer:coarse)').matches;
  const st={uroven:0,konec:false,T:0,faza:''};
  const pozyc=new Float32Array(16);
  const strazhi=new Float32Array(8);
  let D, vid, cx, cy, tilt, aktivno=true, sklon=null, hint, kad=0, pan=null, govor=[-9,-9];
  const pod=(msg,sec=3.1)=>iz.podpis(msg,sec,vid.port?.125:.08);
  const odin=(k,cond,msg,sec)=>{if(cond&&!hint[k]){hint[k]=true;pod(msg,sec);}};
  function kamera(dt,srazu=false) {
    const {VW,VH}=G.view(),port=VW<VH*.8;
    const final=D.faza==='konec',otlet=final?10:D.faza==='vzglyad'?D.t:0;
    const up=ease(0,4.1,otlet), dal=ease(4.5,8.2,otlet);
    const start=sklon?ss(0,1.9,D.T):1;
    const k0=min(VH/900,VW/(port?840:1250));
    const k1=min(VH/1125,VW/(port?1350:1820));
    const k2=min(VH/1880,VW/1490),k3=min(VH/(port?4350:4250),VW/2190);
    const vhod=ease(KRAI[4]-150,VOROTA-47,D.o.x);
    // На испытании порог выше: под ним место вопросам.
    const kadT=['duhi','ispytanie','magiya','vrata','vhod'].includes(D.faza)?1:0;
    kad=srazu?kadT:sled(kad,kadT,dt,2.6);
    const z=mix(k0,k1,vhod);
    const K=mix(sklon?.vid.K??k0,exp(mix(mix(Math.log(z),Math.log(k2),up),Math.log(k3),dal)),start);
    const Wv=VW/K,Hv=VH/K;
    const ahead=min(Wv*(port?.16:.127),238);
    const x=mix(D.o.x+ahead,VOROTA,vhod);
    const y=mix(461+(D.faza==='sryv'?0:(D.o.y-458)*.19),POROG-Hv*mix(port?.19:.301,port?.06:.13,kad),vhod);
    let ex=x,ey=y;
    if(sklon) {
      ex=mix(sklon.vid.cx-sklon.x-100,x,start);
      ey=mix(488+sklon.vid.cy-sklon.y,y,start);
    }
    cx=srazu?ex:sled(cx,ex,dt,5.7); cy=srazu?ey:sled(cy,ey,dt,4.1);
    const midX=mix(cx,VOROTA,up),midY=mix(cy,POROG-VYSOTA+Hv*mix(.236,.326,dal),up);
    const eyeY=POROG-VYSOTA-.035*GLAZ*sin(G.now()*1.9);
    const e=G.eyes()[0];
    if(e) {
      e.x=VW*.5+(VOROTA-midX)*K; e.y=VH*.5+(eyeY-midY)*K;e.s=GLAZ*K;
      G.world.debugTarget={x:e.x-GLAZ*K*.29*(1-dal),y:e.y+GLAZ*K*.48};
    }
    vid={K,cx:midX,cy:midY,port,Wv,Hv,eyeY,dal,scale:mix(port?1.26:1.,port?1.4:.80,vhod)+dal*.45};
  }
  const estStrazhi=()=>D.isp&&D.faza!=='vzglyad'&&D.faza!=='konec';
  const strazhY=j=>STRAZH_Y+7*sin(D.T*1.15+2*j);
  const ubratPanel=()=>{pan?.ubrat();pan=null;};
  function otkrytPanel() {
    ubratPanel();
    pan=panel(D.isp,{
      otvet(j){govor[j]=D.T;zv.ton(D.isp.tyoplyj===j?196:262,D.isp.tyoplyj===j?185:247,.6,.075);zv.shum(.4,700,300,.035,'bandpass');},
      vybor(j){D.vybor=j===D.isp.lzhec?'verno':'oshibka';},
      konchilis(){pod('Назови лжеца.',0);}
    });
    mestoPaneli();
  }
  function mestoPaneli() {
    if(!pan)return;
    const {VW,VH}=G.view(), X=x=>VW*.5+(x-vid.cx)*vid.K, Y=y=>VH*.5+(y-vid.cy)*vid.K;
    pan.mesto(Y(POROG)+(VH<481?6:16),[0,1].map(j=>[X(VOROTA+(j?1:-1)*(STRAZH-34)),Y(STRAZH_Y-218)]));
  }
  function naUroven(n) {
    ubratPanel(); govor=[-9,-9];
    D=nachalo(n); hint={}; tilt=0;
    Object.assign(st,{uroven:n,konec:false,T:0,faza:D.faza});
    sklon=null;iz.ubrat();input.blur();kamera(0,true);
  }
  function otklik(im) {
    if(im==='ladon') {
      pod(touch?'Отпусти. На свет — вправо.':'Отпусти →. Шагни на свет.',2.36);
    } else if(im==='svet'){
      zv.ton(271,610,.51,.069);zv.shum(.34,190,1150,.072,'bandpass');
      if(!hint.cena){hint.cena=true;pod('Зов отнял силы. Новый — на следующей ладони.',2.6);}
    } else if(im==='pusto'){
      zv.ton(150,118,.3,.04);pod('Огонёк ещё слаб. Дойди до новой ладони.',2.);
    } else if(im==='zov') {
      zv.ton(376,380,.45,.049);zv.ton(562,569,.75,.032);
    } else if(im==='shag') {
      iz.ubrat();zv.ton(220+D.i*28,302+D.i*36,.52,.056);
      zv.shum(.35,420,1470,.072,'bandpass');
    } else if(im==='sryv') {
      iz.ubrat();zv.shum(.72,1070,87,.118,'bandpass');
    } else if(im==='vozvrat') {
      zv.rozhd();pod(D.promahi>=2?'Держи вправо. Ладонь подхватит.':'Дождись света на ладони.',2.5);
    } else if(im==='bereg') {
      zv.ton(136,82,1.35,.124);pod('К воротам.',2.);
    } else if(im==='pechat') {
      iz.ubrat();input.blur();zv.shum(1.45,147,435,.15,'lowpass');
      zv.ton(81,63,2.1,.145);zv.ton(323,328,1.9,.079);
    } else if(im==='duhi') {
      zv.shum(2.2,170,620,.12,'lowpass');zv.ton(98,147,2.1,.09);zv.ton(233,220,2.4,.05);
      pod('Один дух всегда лжёт. Другой всегда говорит правду.',0);
    } else if(im==='ispytanie') {
      pod(D.isp.limit>3?'Спроси четырежды и назови лжеца.':'Спроси трижды и назови лжеца.',0);
      otkrytPanel();
    } else if(im==='vrata') {
      ubratPanel();input.blur();pod('Ты узнал лжеца.',2.4);
      zv.ton(147,294,1.4,.09);zv.ton(220,440,1.7,.06);
      zv.shum(3.2,130,58,.2,'lowpass');zv.ton(52,38,3.1,.16);
    } else if(im==='vhod') {
      iz.ubrat();zv.shum(1.8,900,140,.07,'bandpass');
    } else if(im==='magiya') {
      ubratPanel();input.blur();pod('Это был не лжец.',2.2);
      zv.ton(110,880,UDAR,.12,'sawtooth');zv.shum(UDAR,300,5200,.14,'bandpass');
    } else if(im==='udar') {
      G.world.flash=max(G.world.flash,.6);zv.udar();zv.smert();
    } else if(im==='vozrozhd') {
      zv.rozhd();
    } else if(im==='vzglyad') {
      zv.ton(95,47,3.8,.112);zv.shum(3.75,255,86,.086,'lowpass');
    } else if(im==='konec'&&!st.konec) {
      st.konec=true;input.blur();iz.konec();
    }
  }
  function shag(dt) {
    if(!aktivno||dt<=0)return;
    dt=min(.085,dt);
    const stairs=stupeni(D.o.x);
    shagShestviya(D,dt,sklon&&D.T<1.24?0:input.dir(),!!iz.opt.bessmert,input.svet());
    st.T=D.T; st.uroven=D.i===4?(D.faza==='bereg'?2:3):D.i>=2?1:0; st.faza=D.faza;
    if(sklon&&D.T>2.)sklon=null;
    tilt=sled(tilt,-D.o.vx/285,dt,7);
    kamera(dt); mestoPaneli();
    if(D.i===4&&D.faza==='bereg'&&Math.floor(stairs/12)!==Math.floor(D.o.y/12))zv.ton(178,81,.13,.048);
    for(const im of D.sob)otklik(im);
    if(st.konec)return;
    odin('v',D.i===-1&&D.T>.24,'V. Шествие мёртвых',2.05);
    odin('pravo',D.i===-1&&D.T>2.42,touch?'Держи справа, чтобы идти.':'→  Иди к краю.',3.1);
    odin('svet',D.faza==='put'&&D.i<4&&D.T>5.72&&D.t>2.8&&!D.zov&&D.svet<.1,
      touch?'Зажми слева, чтобы позвать.':'Держи пробел, чтобы позвать.',3.3);
    odin('ruka',D.i>=0&&D.i<4&&D.faza==='put'&&D.t>.12&&D.poteri===0,
      touch?'Дойди до ладони.':'→  Дойди до ладони.',3.35);
    odin('vhod',D.i===4&&D.faza==='bereg'&&D.o.x<KRAI[4]+190&&D.T<.4,touch?'Держи справа. К воротам.':'→  К воротам.',2.);
    if(D.faza==='vzglyad'&&D.t>3.37&&!hint.oko){hint.oko=true;zv.ton(143,69,1.28,.074);}
  }
  function draw(gl,I) {
    const S=progret(gl);
    if(!S.proveren())return;
    kamera(0);
    const {cx,cy,K,eyeY,scale}=vid;
    const dx=I.cw*.5/(K*I.W/I.VW),dy=I.ch*.25/(K*I.H/I.VH);
    const nx=I.cols*2,ny=I.rows*4,L=cx-nx*.5*dx,top=cy-ny*.5*dy;
    const cel=gl.getParameter(gl.FRAMEBUFFER_BINDING),u=S.u;
    S.razmer(I.cols,I.rows);
    gl.useProgram(S.p);S.karty();shum(gl,S);
    gl.uniform4f(u.uCam,L,top,dx,dy);gl.uniform2f(u.uGrid,nx,ny);
    gl.uniform1i(u.uDots,8);
    const N=NASTR;
    gl.uniform4f(u.uSl,N.shTuman,N.shDal,N.shDalGlaza,N.shTkan);
    gl.uniform4f(u.uSl2,N.shKontur,N.shTumanDal,N.shZhily,0);
    const pulse=signal(D), fall=D.faza==='sryv', F=D.faza, estIsp=estStrazhi();
    for(let i=0;i<4;i++) {
      const p=plecho(D,i);
      const lit=i===D.i?(.04+.42*pulse+.54*ss(.69,.77,pulse)):i===D.i+1?.18*pulse:0;
      pozyc.set([p.x,p.y,p.phase*4/PI,lit],4*i);
    }
    gl.uniform4fv(u['uDuh[0]'],pozyc);
    const kolduet=F==='magiya';
    const key=F==='pechat'?D.t:kolduet?2*(1-ss(2,2.9,D.t)):['duhi','ispytanie','vrata','vhod','vzglyad','konec'].includes(F)?2:0;
    if(estIsp) for(let j=0;j<2;j++) {
      // Ошибка: колдует неузнанный лжец. Верный ответ: ладони поднимают оба.
      const rech=ss(0,.16,D.T-govor[j])*ss(1.3,.7,D.T-govor[j]);
      const lit=F==='vrata'?ss(.1,.6,D.t):kolduet&&j===D.isp.lzhec?ss(0,.4,D.t)*ss(2,1.5,D.t):rech;
      strazhi.set([VOROTA+(j?1:-1)*STRAZH,strazhY(j),lit,D.isp.tyoplyj===j?1:0],4*j);
    }
    gl.uniform4fv(u['uStr[0]'],strazhi);
    gl.uniform4f(u.uStrazh,!estIsp?0:F==='duhi'?ss(.1,1.9,D.t):1,
      F==='vrata'?ss(1.5,3.9,D.t):F==='vhod'?1:kolduet?ss(1.9,3,D.t):0,
      !kolduet?0:D.t<UDAR?max(.001,D.t/UDAR):min(2,1+(D.t-UDAR)/1.1),D.isp?.lzhec??0);
    gl.uniform4f(u.uTime,D.T,ss(.03,.89,key),key,sklon?ss(.0,.48,D.T)*(1-ss(.48,1.82,D.T)):0);
    gl.uniform4f(u.uMost,VOROTA,POROG,vid.dal,ss(KRAI[4]+31,KRAI[4]+562,D.o.x));
    gl.uniform4f(u.uOko,VOROTA,eyeY,GLAZ,F==='vrata'?ease(.5,3.4,D.t):['vhod','vzglyad','konec'].includes(F)?1:0);
    const fire=scale*(1+.37*D.svet)*(1-.55*D.glub);
    // Войдя в башню, огонёк уходит в темноту; под заклятием гаснет сразу.
    const yark=(fall?1-ss(.26,.84,D.t):kolduet?1-ss(UDAR,UDAR+.16,D.t):1-ss(.72,1,D.glub))*(D.tusk??1);
    gl.uniform4f(u.uIskra,D.o.x,D.o.y-23.4*fire,yark>.01?900*fire:0,.047*tilt);
    gl.uniform2f(u.uSvetIskry,I.t,yark);
    gl.bindFramebuffer(gl.FRAMEBUFFER,S.fbo);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,cel);gl.useProgram(S.raz);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,S.tex);gl.uniform1i(S.uP,7);
    if(!S.mix) S.mix=['uSkala','uSmena','uGlaz'].map(k=>gl.getUniformLocation(S.raz,k));
    const [fon,fade,oko]=S.mix, pred=sklon?.sh;
    const old=pred&&pred.w===I.cols&&pred.h===I.rows&&gl.isTexture(pred.tex)&&D.T<.86;
    if(old){gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,pred.tex);}
    gl.uniform1i(fon,old?10:7);gl.uniform1f(fade,old?1-ss(0,.84,D.T):0);
    gl.uniform4f(oko,(VOROTA-L)/(dx*2),(ny-(eyeY-top)/dy)/4,dx*2*.8/GLAZ,dy*4*1.35/GLAZ);
    gl.activeTexture(gl.TEXTURE0);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  naUroven(iz.uroven??0);
  if(iz.sklon){sklon=iz.sklon;D.u=-100;opora(D);kamera(0,true);}
  return {st,kl:input.kl,shag,draw,naUroven,vKadr:()=>kamera(0,true),
    stop(){aktivno=false;ubratPanel();input.stop();G.world.debugTarget=null;},
    get D(){return D;},get vid(){return vid;}};
}
