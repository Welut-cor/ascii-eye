// IV. Спуск по ветру. Единица мира — пиксель макета 1600×900. Вниз — положительный Y.
// x и y искры заданы в точке касания земли. Эти же профили используются при отрисовке.
import { sloi, razborFS } from './igra.js';
import { PLAMYA } from './iskra.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sled = (x, y, d, k) => mix(x, y, 1 - Math.exp(-d * k));
const fract = x => x - Math.floor(x);
const { sin, cos, abs, min, max, PI } = Math;

export const POLKI = [
  [[-1535,-139],[-513,-139],[-457,-78],[-355,-78],[-300,-43],[-245,-43],[-185,0],[0,0]],
  [[620,136],[835,136],[919,197],[1000,197],[1030,210],[1120,210]],
  [[1820,382],[2020,382],[2130,465],[2185,465],[2220,485],[2300,485]],
  // После слияния дорог два коротких спуска к последнему краю.
  [[2990,927],[3220,927],[3350,952],[4020,952],[4180,1038],[4300,1038],[4405,1102],[4480,1120],[4750,1120]],
  [[3500,645],[3745,645],[3810,712],[3855,712]],
  [[-180,468],[245,468],[320,511],[544,511],[652,488]],  // первая страховочная полка
];
export function pol(i, x) {
  const a = POLKI[i];
  for (let j = 1; j < a.length; j++) if (x <= a[j][0]) {
    const [x0,y0] = a[j-1], [x1,y1] = a[j];
    return mix(y0, y1, clamp((x-x0)/(x1-x0)));
  }
  return a[a.length-1][1];
}

// Удлинена только попутная часть цикла. На каждом разрыве есть время
// заметить подъём пепла, сделать шаг и долететь даже без разгона вправо.
export const PROLET = [
  { x: 0, y: 0, cel: 620, vy: -182, period: 5.75, por: 4.2 },
  { x: 1120, y: 210, cel: 1820, vy: -198, period: 7.38, por: 4.5 },
  { x: 2300, y: 485, cel: 2990, vy: -183, period: 6.06, por: 4.12 },
];
const [KRAI_X, KRAI_Y] = POLKI[3].at(-1);
const VTOROI = 2830, FIN = KRAI_X - 100;
const START = [-805, 804, 1990], CHEK = [-138, 990, 2160];
// У всех частиц, пламени и физики один такт. На втором участке в паузе дует навстречу.
const TYAGA = .42;
const SDVIG=[3.45,4.25,0];
export function potok(D, i) {
  const p = PROLET[i];
  const a = (D.chasy + SDVIG[i]) % p.period;
  const sila = ss(0,.68,a) * (1 - ss(p.por-.53,p.por,a));
  return i === 1 ? 2 * sila - 1 : sila;
}
export function nachalo(i = 0) {
  const x = START[i];
  return { o: { x, y: pol(i,x), vx: 0, vy: 0 }, T: 0, chasy: 0, t: 0, i, na: i,
    faza: 'sklon', vtoroi: false, sob: [], marshrut: '', promahi: 0 };
}
function faza(D, im) { D.faza = im; D.t = 0; D.sob.push(im); }
function prizemlit(D, na) {
  const o = D.o;
  o.y = pol(na, o.x); o.vy = 0; o.vx *= .61;
  D.na = na;
  if (na === 5) { o.vx = 0; faza(D, 'polka'); return; }
  D.i++; D.chasy = 0;
  if (D.i === 3) D.marshrut = na === 4 ? 'verh' : 'niz';
  faza(D, 'sklon');
}
function shag(D, dt, dir, pomosh) {
  const o = D.o, p = PROLET[D.i];
  D.T += dt; D.t += dt; D.chasy += dt;
  if (D.faza === 'fin' || D.faza === 'konec') {
    o.vx = 0;
    if (D.faza === 'fin' && D.t >= 1.15) faza(D, 'konec');
    return;
  }
  if (D.faza === 'polka' || D.faza === 'vozvrat') {
    // Порыв на страховочной полке возвращает на край. Над остальными обрывами — быстрый повтор.
    if (D.faza === 'polka') {
      const a = ss(.35,1.98,D.t);
      o.x = mix(D.otX,CHEK[0],ss(.48,1,a)); o.y = mix(D.otY,pol(0,CHEK[0]),ss(0,.82,a)) - 151*sin(PI*a);
      if (a < 1) return;
    } else if (D.t < .72) return;
    o.x = CHEK[D.i]; o.y = pol(D.i,o.x); o.vx = o.vy = 0;
    D.na = D.i; D.chasy = D.i === 0 ? 2.8 : D.i === 1 ? 3.6 : .18;
    D.promahi++; D.vtoroi = false; faza(D,'povtor'); return;
  }
  if (D.faza === 'povtor') {
    if (D.t < .28) return;
    D.faza = 'sklon'; D.t = 0;
  }
  if (D.faza === 'skolzhenie') {
    // Обе дороги сходятся под навесом. Верхняя заканчивается коротким спрыгиванием.
    o.x += o.vx*dt; o.y += (o.vy + 400*dt)*dt; o.vy += 800*dt;
    if (o.y >= pol(3,o.x)) {
      D.na = 3; o.y = pol(3,o.x); o.vy = 0; o.vx *= .5; faza(D,'sklon');
    }
    return;
  }
  if (D.faza === 'sklon') {
    // После касания оставляем время погасить скорость и осмотреть следующую расселину.
    const hod = D.t < .32 ? 0 : dir;
    o.vx = sled(o.vx, hod*228, dt, hod ? 10 : 16);
    const left = POLKI[D.na][0][0]+18;
    o.x = max(left, o.x+o.vx*dt);
    if (D.na === 4 && o.x >= POLKI[4].at(-1)[0]) {
      o.vx = 139; o.vy = 64; faza(D,'skolzhenie'); return;
    }
    o.y = pol(D.na,o.x);
    if (!p) {
      if (o.x >= FIN) { o.x = FIN; o.vx = 0; faza(D,'fin'); }
      return;
    }
    if (o.x < p.x) return;
    o.x = p.x; o.y = p.y;
    const s = potok(D, D.i);
    if (s >= TYAGA || pomosh) {
      o.vx = 302; o.vy = p.vy; faza(D,'polet');
    } else if (D.i === 1 && s < -.12) {
      o.vx = -236; o.vy = -118; faza(D,'otbros');
    } else {
      o.vy = 32; o.vx = 150; faza(D,'sryv');
    }
    return;
  }
  if (D.faza === 'otbros') {
    o.x += o.vx*dt; o.y += (o.vy + 205*dt)*dt; o.vy += 410*dt;
    if (o.vy > 0 && o.y >= pol(D.i,o.x)) {
      o.y = pol(D.i,o.x); o.vx = o.vy = 0; faza(D,'sklon');
    }
    return;
  }
  // Тяга нужна весь перелёт. После подхвата на развилке несёт уже
  // другая, постоянная струя. Новый порыв упавшую искру не подбирает.
  if (D.faza === 'polet' && !D.vtoroi && !pomosh && potok(D,D.i) < TYAGA) {
    o.vy = max(86, o.vy);
    // У самого обрыва гасим остаток сноса, чтобы он не затянул за край.
    const doSkaly = p.cel - o.x;
    o.vx = doSkaly > 0 ? min(o.vx*.3, (doSkaly-18)*3.5) : o.vx*.3;
    faza(D,'sryv');
  }
  const letit = D.faza === 'polet', g = letit ? 196 : 620;
  const x0 = o.x, y0 = o.y;
  o.vx = letit ? sled(o.vx, dir > 0 ? 317 : dir < 0 ? 133 : 284, dt, 5)
               : sled(o.vx, 0, dt, 3.5);
  o.x += o.vx*dt; o.y += (o.vy + g*.5*dt)*dt; o.vy += g*dt;
  if (D.i === 2 && letit && !D.vtoroi && x0 < VTOROI && o.x >= VTOROI && o.y < p.y+32 && dir > 0) {
    o.vy = -193; D.vtoroi = true; D.sob.push('podhvat');
  }
  if (o.vy <= 0) return;
  const land = (na) => {
    const a = POLKI[na];
    if (o.x < a[0][0] || o.x > a[a.length-1][0]) return false;
    const y = pol(na,o.x);
    if (y0 > y + 1 || o.y < y) return false;
    prizemlit(D,na); return true;
  };
  if (D.vtoroi && land(4)) return;
  if (land(D.i+1)) return;
  if (!D.i && land(5)) { D.otX = o.x; D.otY = o.y; return; }
  if (o.y > p.y + (D.i === 0 ? 560 : D.i === 2 ? 540 : 332)) faza(D,'vozvrat');
}
export function shagVetra(D, dt, dir, pomosh = false) {
  D.sob.length = 0;
  for (let t = min(dt,.085); t > 1e-8; t -= 1/120) shag(D,min(t,1/120),dir,pomosh);
}


// Картинка. Три дальних плана, базальт, жилы и пламя вычисляются в точках Брайля.
// uRel — профиль скал и дальних хребтов по столбцам, uAsh — движущиеся частицы.
const FS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uAsh;
uniform highp sampler2D uRel;
uniform vec4 uCam; // левый верхний угол и шаг точки
${PLAMYA}
uniform vec4 uSky; // смещение неба, доля спуска, время, проявление
uniform int uH;
layout(location=0) out uvec4 oP;
float hash(vec2 p) {
  vec3 v=fract(p.xyx*.1031); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z);
}
float noise2(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main() {
  ivec2 c=ivec2(gl_FragCoord.xy);
  int mask=0; vec4 sum=vec4(0);
  float n=0., aa=max(uCam.z,uCam.w), tm=uSky.z;
  for (int k=0;k<8;k++) {
    ivec2 id=ivec2(2*c.x+(k&1), uH-4*(c.y+1)+(k>>1));
    vec2 p=uCam.xy+(vec2(id)+.5)*uCam.zw;
    vec4 r=texelFetch(uRel,ivec2(id.x,0),0);
    vec4 m=texelFetch(uRel,ivec2(id.x,1),0);
    vec4 a=texelFetch(uAsh,id,0);
    float h=hash(floor(p/uCam.zw));
    float l=0., b=1., heat=.025, glow=0.;
    float depth=p.y-r.x;
    float rim=(noise2(vec2(p.y*.014,3.8))-.5)*43.+(noise2(vec2(p.y*.061,1.))-.5)*17.;
    float side=r.y - max(depth,0.)*.195 + rim*smoothstep(0.,84.,depth);
    // Нижняя дорога и короткая страховочная полка, над ними отдельные нависающие уступы.
    float slab=min(p.y-r.z, r.w+rim*.27-max(p.y-r.z,0.)*.13);
    float d=min(depth,side);
    if(p.x>3360. && p.x<3970.) d=min(d,74.+26.*sin(.024*p.x)+.62*rim-depth);
    d=max(d,slab);
    d+=(noise2(vec2(p.x/23.,1.))-.5)*6. + (h-.5)*2.;
    if (d>=0.) {
      vec2 q=vec2(p.x+p.y*.23,p.y);
      float tex=noise2(q/vec2(44.,141.)), stone=noise2(q/vec2(17.,62.));
      float e=exp(-d/39.);
      if(h<.031+.24*tex*stone+.32*e) l=.078+.091*tex+.14*e;
      if(d<aa*2.15) { l=.62+.29*stone; b=.22+.26*tex; heat=.34+.17*tex; glow=.21; }
      else if(d<aa*6. && h<.46) {l=.33; b=.76;heat=.22;}
      else if(d>aa*5.) {
        float v=noise2(q/vec2(116.,213.)+noise2(p/46.)*.14+noise2(p/14.)*.04);
        float fiss=abs(v-.48);
        float fire=(1.-smoothstep(.0,.012,fiss))*(.26+.58*stone)*(1.-.7*uSky.y);
        if(fire>.09){ l=max(l,.29+.57*fire);heat=fire;glow=.34*fire; }
      }
    } else {
      float dist=p.y-uSky.x;
      float f=exp(-pow(abs(dist-40.)/312.,2.));
      if(h<.005+.14*f) l=.06+.145*f;
      float z=dist-m.x;
      if (dist>m.y) z=dist-m.y;
      if (dist>m.z) z=dist-m.z;
      if (z>0.) {
        l=0.;
        float edge=exp(-z/28.);
        if (h<.044+.117*edge+.069*f) l=.11+.06*f+.08*edge;
        if (z<aa*1.65 && h<.64) l=.27+.037*m.w;
      }
      // Кратер за спиной, затем внизу — остывающий туман.
      if(p.x < -1510. && p.y> -55.) {
        float fire=exp(-(p.y+55.)/174.)*smoothstep(.18,.92,noise2(vec2(p.x*.017,p.y*.008-tm*.8)));
        if(h<.6*fire || p.y< -49.) {l=.67+.26*fire;heat=.93;glow=.27;}
      }
      float fog=exp(-abs(dist-303.-39.*sin(p.x*.006))/68.);
      if(h<.18*fog)l=max(l,.18+.12*fog);
      if (a.x>l){l=a.x; b=a.y; heat=a.z;glow=a.w;}
    }
    bool on = l > .082;
    vec2 q = vec2(p.x-uIskra.x, uIskra.y-p.y);
    plamya(q,k,on,l,b,heat,glow);
    if(on && h<uSky.w){mask |= (1<<k); n+=1.;sum.xyz+=vec3(l,b,heat);}
    sum.w+=glow*uSky.w;
  }
  sum.xyz/=max(1.,n);
  vec4 a0=vec4(sum.xy,sum.w/8.,1.);
  vec4 a1=vec4(float(mask)/255.,0.,sum.z,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5) | (uvec4(a1*255.+.5)<<8u);
}`;
// Поверх общего склона видны жерло и фонтан. Площадка посадки, дальние
// горы и первый порыв целиком принадлежат спуску уже при вылете из жерла.
const SKLON = razborFS(
  'uniform highp usampler2D uKrater; uniform vec4 uStyk; uniform float uFontan;',
  `
  if (uFontan > 0.) {
    vec2 pos = gl_FragCoord.xy;
    vec2 q = uStyk.xy + vec2(pos.x, float(textureSize(uP,0).y) - pos.y) * uStyk.zw;
    float kraj = mix(-1250., -1420., smoothstep(-420., -145., q.y));
    float zherlo = 1. - smoothstep(kraj - 85., kraj, q.x);
    float vnutri = smoothstep(1110., 1500., q.y);
    float porog = fract(52.982 * fract(dot(floor(pos), vec2(.06711, .00584))));
    if (porog < uFontan * max(zherlo, vnutri)) p = texelFetch(uKrater, ivec2(pos), 0);
  }`);
let sb;
export function progret(gl) {
  if (!sb || sb.gl !== gl) {
    sb = sloi(gl, FS,['uAsh','uRel','uCam','uIskra','uSvetIskry','uSky','uH'], SKLON);
    gl.canvas.addEventListener('webglcontextrestored', () => { sb = null; }, {once:true});
  }
  return sb;
}

const hash = n => fract(sin(n*127.1+3.7)*43758.5453);
const noise = n => { const a = Math.floor(n); return mix(hash(a),hash(a+1),ss(0,1,n-a)); };
const ridge = x => 118*(noise(x/196)-.5)+61*(noise(x/73)-.5)+20*(noise(x/22)-.5)+9*(noise(x/7)-.5);
function profil(r, nx, L, dx, cx) {
  for (let j = 0; j < nx; j++) {
    const x = L + (j+.5)*dx, k = j*4, b = k+nx*4;
    const i = x<310 ? 0 : x<1470 ? 1 : x<2900 ? 2 : 4;
    const a = POLKI[i];
    r[k]=pol(i,x); r[k+1]=min(x-a[0][0],a[a.length-1][0]-x);
    const n = x<1200 ? 5 : 3, z = POLKI[n];
    r[k+2]=pol(n,x); r[k+3]=min(x-z[0][0],z[z.length-1][0]-x);
    const f=x-.84*cx, m=x-.61*cx, p=x-.44*cx;
    r[b]=-159+91*sin(.0063*f+1.5)+ridge(f);
    r[b+1]=36+85*sin(.009*m+3.1)+ridge(m+1209);
    r[b+2]=178+88*cos(.008*p+.2)+ridge(p+2840);
    r[b+3]=cos(.012*p);
  }
}


// Пепел из примера «Порывы ветра». Базовая дуга имеет пролёт 620 и перепад 136.
// Часы для каждого участка переводятся в эту систему без изменения физики шага.
const poryvy = (() => {
 const {floor} = Math;
 const TAU = 2*PI, P = 5.2, loop = 2*P, cut = 2.28;
 const mod = (t,len) => t-len*floor(t/len);
 const gust = t => { const p=mod(t+cut,P); return ss(0,.88,p)*(1-ss(2.94,3.98,p)); };
 const integral = (x,a,b) => {const r=clamp((x-a)/(b-a));return (b-a)*r*r*r*(1-.5*r)+max(0,x-b)};
 // Интеграл силы. Даже тяжёлая частица сохраняет пройденный путь при затишье.
 function way(t){
   const a=t+cut, p=mod(a,P);
   return floor(a/P)*3.02+integral(p,0,.88)-integral(p,2.94,3.98);
 }
 // Обратная функция плавного перехода. Края окна шага (0,42) совпадают
 // с этими же точками в порыве. Для встречного ветра опорное значение 0,12.
 const inv = y => .5 - sin(Math.asin(1-2*y)/3);
 const takty = [0,1,2,1].map((i,n) => {
   const p=PROLET[i], back=n===3;
   const q=inv(back? .12:TYAGA), u=inv(back? .44:i===1? (1+TYAGA)/2:TYAGA);
   const from = back ? p.por-.53*u : .68*u;
   const to = back ? p.period+.68*u : p.por-.53*u;
   const first=.88*q, last=3.98-1.04*q;
   return {first,last,from,to,period:p.period,shift:SDVIG[i]};
 });
 function clock(chasy,n) {
   const {first,last,from,to,period,shift}=takty[n];
   const t=chasy+shift-from, r=mod(t,period);
   const span=to-from;
   const pos=r<span ? mix(first,last,r/span) : mix(last,P+first,(r-span)/(period-span));
   return floor(t/period)*P+pos-cut;
 }
 // Случайные числа нужны только при создании рисунка. Дальше у частиц
 // неизменны масса, момент отрыва, длительность жизни и положение в струе.

 let seed=937;
 function R(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const rand=(a,b)=>a+(b-a)*R();
 const normal=()=>R()+R()+R()-1.5;
 const curve=(x,t,k)=>{
  let z=x*.013-t*1.63+k*1.6;
  const u=ss(-60,310,x),v=ss(280,735,x);
  return -32 -93*u +187*v - .00063*max(0,x-743)**2
      +k*18*(.52+.58*u-.45*v)+sin(z)*14+7*sin(z*1.83+.8*t)+9*sin(x*.006+t*1.47+k);
 };
 const field=[];
 for(let i=0;i<15100;i++){
  const near=R()<.28, hot=R()<.122, k=floor(R()*7)-3;
  const b=R()*loop+2*loop;
  if(R()>.035+.965*(1-ss(3.49,4.14,mod(b+cut,P)))*ss(0,.42,mod(b+cut,P))) continue;
  const mass=R(), sharp=R(), speed=rand(468,690)*(1-.18*mass);
  const x=near?rand(-40,16):rand(-507,-148);
  const delay=.046+.14*mass;
  const y=(near?-7-rand(0,22):curve(x,b,k)-rand(55,109));
  field.push({b,x,y,k,delay,run:way(b-delay),speed,life:rand(1.42,2.38),mass,sharp,hot,
   d:normal()*(sharp<.68?9:60),str:R(),l:rand(.46,.97),phase:R()*TAU,drift:normal()*31,near});
 }
 // Несколько срывающихся с кромки вихрей. У каждого своя скорость,
 // радиус поворота и свободное оседание после отрыва.
 const curls=[];
 for (let cycle=0;cycle<2;cycle++){
  for (let [p,x,y,r,turn,v,span] of [[.61,65,58,50,1,345,1.36],[1.23,170,-38,37,-1,261,1.33],[2.65,46,76,69,1,287,1.66],[3.02,245,-33,64,-1,188,1.67],[3.22,507,57,51,1,127,1.53]]){
   const b=loop+cycle*P+p-cut;
   const list=[];
   for(let i=0;i<369;i++)list.push({s:R(),q:normal(),l:rand(.29,.83),r:normal(),d:R(),hot:R()<.15});
   curls.push({b,x,y,r,turn,v,span,list,of:rand(-.21,.21)});
  }
 }
 const motes=Array.from({length:1050},()=>({x:rand(-650,950),y:rand(-488,580),b:R()*loop,depth:R(),h:R(),q:TAU*R(),dr:normal(),hot:R()<.63}));
 const edge=Array.from({length:630},()=>({x:rand(-168,0),b:R()*loop,w:R(),d:normal(),h:R(),q:R()*TAU}));
 const wakes=[];
 for(let c=0;c<2;c++) for (const [phase,origin,base,rad,dir,V,life] of [
   [.55,-45,-6,42,1,345,1.31],[1.56,42,-36,53,-1,292,1.45],
   [2.67,102,24,71,1,272,1.69],[2.99,347,-16,48,-1,283,1.39],
   [3.26,7,24,38,1,124,1.07]]){
   wakes.push({b:c*P+phase-cut,origin,base,rad:rad*rand(.88,1.06),dir,V,life,
     bits:Array.from({length:530},()=>({u:R(),d:normal(),e:normal(),l:R(),far:R(),warm:R()<.10}))});
 }
 // Частицы разложены по времени рождения. Перебираем только живые рядом с камерой.
 const active = Array.from({length:104},(_,n) =>
   field.filter(a=>mod(n*.1+.1-a.b,loop)<a.life+.101));
 function struya(t,point,dx,dy,hero,x0,y0,len,dh,opacity,viewL,viewR,stable=false) {
  if(opacity<.025)return;
  const kx=len/620, back=kx<0;
  const left=(viewL-x0)/kx, right=(viewR-x0)/kx;
  const low=max(-445,min(left,right)-6), high=min(980,max(left,right)+6);
  if(low>=high)return;
  t=mod(t,loop);
  const batch=active[min(103,floor(t*10))];
  t+=2*loop;
  const g=stable?1:gust(t);
  const color=back? .78:1;
  function speck(x,y,l,h=.08,f=.1,w=.18){
    if(l<.088||x<low||x>high||y>438||y< -407)return;
    const X=x0+x*kx, Y=y0+y+(dh-136)*ss(280,735,x);
    l*=opacity*ss(-445,-290,x)*(1-ss(805,980,x));
    if((X-hero.x)**2+(Y-hero.y+25)**2<2700)l*=.24;
    point(X,Y,min(.99,l*color),back? .10:f,back? .025:h,l*w);
  }
  function dash(x,y,px,py,l,hot,b=0){
    if(l<.092||x<low-60||x>high+60)return;
    const m=1+floor(max(abs(px*kx/dx),abs(py/dy)));
    const heat=hot? .78:.055+b*.23, tint=hot? .89:.09+.31*b;
    for(let j=0;j<m;j++){
      const u=j/m;
      speck(x-px*u,y-py*u,l*(1-u*.77),heat,tint,hot? .42:.17);
    }
  }

  // Песок на опоре начинает двигаться раньше всей струи.
  if(!stable)for(const a of edge){
   const s=mod(t-a.b,loop), f=s/.96;
   if(f>1)continue;
   const u=t-s, v=gust(u+.14), reach=way(t+.09)-way(u+.09);
   const x=a.x+reach*(74+a.w*287)+a.d*13*s;
   const y=-2-s*(18+99*a.w+131*v)+s*s*(104+27*a.d)-23*reach+5*sin(a.q+4*s);
   const l=(.18+.8*a.h)*sin(PI*f)*(.28+.75*v);
   dash(x,y,g*8*a.w,(-.4*g+s*.65)*3,l,true);
  }
  // Продольные нити. Длина следа зависит от локальной скорости.
  for(const a of batch){
   const s=mod(t-a.b,loop);
   if(s>a.life)continue;
   const time=a.b+s, adv=stable?s:way(time-a.delay)-a.run;
   const x=a.x+adv*a.speed+18*s;
   if(x<low-1||x>high+58)continue;
   const age=s/a.life, local=stable?1:gust(time-a.delay), loose=stable?0:max(0,mod(a.b+cut,P)+s-3.08-a.delay);
   const drift=min(loose,s), k=a.k;
   const tr=ss(0,a.near? .25:.52,s);
   const dy0=(43+96*a.mass)*drift*drift+13*sin(3*drift+a.phase)*drift;
   const path=curve(x,time-.54*drift,k);
   const y=(1-tr)*a.y+tr*(path+a.d)+a.drift*drift+dy0+7*sin(a.phase+5*s)*s;
   const amp=ss(0,.19,s)*(1-ss(.62,1,age))*(1-ss(.85,1.71,drift));
   const l=a.l*amp*(.66+.48*local)*(.58+.48*a.sharp)*(.89+.14*sin(a.phase+7*s));
   if(l<.09)continue;
   const len=2+local*(1+55*a.str**5)*(a.sharp<.68?1:.56);
   const slope=(curve(x+4,time-.54*drift,k)-curve(x-4,time-.54*drift,k))/8;
   dash(x,y,len,slope*len*tr+drift*5,l,a.hot,a.mass);
  }
  for(const a of curls){
   const s=mod(t-a.b,loop), life=s/a.span;
   if(life>1)continue;
   const time=a.b+s;
   const dt=way(time-.17)-way(a.b-.17);
   const cx=a.x+a.v*(dt+.19*s);
   const fall=s-dt;
   const cy=curve(cx,time-.63*fall,0)+a.y+fall*fall*85;
   const lift=.64*ss(0,.24,life)*(1-ss(.51,1,life));
   if(cx+190<low||cx-190>high||lift<.08)continue;
   for (const m of a.list){
    const u=m.s;
    if(u>life*1.9+.08)continue;
    const theta=a.turn*(s*3.93-u*6.79+.90+a.of);
    const r=(a.r*(.13+.97*u)+m.r*(5+14*u)+life**3*29*m.q)*(.73+.37*life);
    const x=cx+cos(theta)*r+life**3*m.r*53;
    const y=cy+sin(theta)*r*.78+life**3*m.q*69;
    const l=m.l*lift*(1-u*.39)*(.45+.59*m.d);
    dash(x,y,(a.v*gust(time-.17)-sin(theta)*r*a.turn*3.93)*m.d*.019,cos(theta)*r*a.turn*3.1*m.d*.019,l,m.hot,.38);
   }
  }
  // Край струи закручивает золу. Петля раскрывается и теряет связность при оседании.
  for(const a of wakes) {
    const s=mod(t-a.b,loop), f=s/a.life;
    if(f>=1)continue;
    const ad=way(a.b+s-.13)-way(a.b-.13), g=gust(a.b+s-.08);
    const x0=a.origin+a.V*(.17*s+.83*ad), fall=s-ad;
    const y0=curve(x0,a.b+s*.78,0)+a.base+fall*fall*74;
    const power=ss(0,.2,f)*(1-ss(.51,.99,f)), fade=ss(.38,.95,f);
    const theta=.15+.47*s;
    if(x0+220<low||x0-650>high||power<.08)continue;
   for(const p of a.bits) {
      const u=mod(p.u+f*.79,1);
      if(u>f*1.52+.08)continue;
      const d=(u-.43)/.57, ph=theta+max(0,d)*6.85;
      const r=a.rad*(.64+.50*ss(0,.58,f))*(1-.83*max(0,d))+p.d*(3+11*p.far+fade*8);
      const X=d<0?d*6.2:sin(ph)-sin(theta), Y=d<0?d*theta*.54:1-cos(ph);
      const x=x0+X*r+p.e*fade*68;
      const y=y0+a.dir*(r*Y+a.rad*.76*max(0,d)-7*sin(u*8))+fade*p.d*51;
      const l=(.41+.48*p.l)*power*ss(0,.22,u)*(1-ss(.72,.99,u))*(1-.6*fade);
      const v=(.26+.73*g)*p.l*10;
      dash(x,y,d<0?v:v*cos(ph),d<0?0:v*sin(ph)*a.dir,l,p.warm,.17);
    }
  }
 }
 // Небо тянется за камерой с параллаксом. Движение фоновой золы
 // интегрируется отдельно и продолжается при переходе между разрывами.
 function mir(point,dx,dy,L,top,width,height,D,v,tilt,scale) {
   const hero=D.o, right=L+width, t=D.T;
   const g=v.wind, f=abs(g);
   for(const a of motes) {
     const age=mod(t-a.b,loop), dt=age/loop, speed=36+66*a.depth;
     const x=L-55+mod(a.x+v.drift*speed+22*sin(a.q+t*TAU*3/loop)+a.dr*age*2-L*(.27+.26*a.depth),width+110);
     const y=top-100+mod(a.y+age*(23+68*a.h)-38*sin(TAU*dt*2+a.q)-23*f-top*(.26+.18*a.depth),height+200);
     const l=(.16+.48*a.depth**3)*(.72+.28*sin(a.q+dt*TAU*7))*ss(0,.05,dt)*(1-ss(.93,1,dt));
     point(x,y,l,a.hot? .95:.3,a.hot? .66:.01,.27*l);
     if(a.h>.84)point(x-dx*g,y+dy*(1-f),l*.67,.78,.48,.13*l);
     if(L< -1510 && a.h<.46) {
       const q=fract(a.q/TAU+t*.56);
       point(-1520-a.depth*370+q*65,-56-470*q**2,.94-.73*q,.98,.85,.23*(1-q));
     }
   }
   for(let i=0;i<3;i++) {
     const p=PROLET[i], weight=v.weight[i], c=v.clocks[i];
     if(weight<.02)continue;
     // Первая струя развилки дотягивается до места второго подхвата.
     const len=i===2?VTOROI-p.x:p.cel-p.x, h=i===2?21:pol(i+1,p.cel)-p.y;
     const q=clock(c,i);
     struya(q,point,dx,dy,hero,p.x,p.y,len,h,weight,L,right);
     if(i===1) {
       // Прежний поток распадается независимо от встречного. Обратная
       // струя прилетает с другого края, а не разворачивает частицы на месте.
       struya(clock(c,3),point,dx,dy,hero,p.cel,p.y+h,-len,-h,weight,L,right);
     }
     if(i===2) {
       // Второй подхват не требует повторно ловить фазу. Сохраняем
       // непрерывную струю и удержание вправо для верхней дороги.
       struya(t,point,dx,dy,hero,VTOROI,p.y-32,670,187,weight*.92,L,right,true);
     }
   }
   // При встречном ветре ближняя пыль идёт влево ещё до прихода дальней струи.
   if(D.i===1 && g<-.02) {
     const p=PROLET[1];
     for(let j=0;j<125;j++){
       const a=edge[j], u=fract(t*.93+a.w), x=p.x+36-u*(94+86*a.h);
       const y=p.y-8-(24+44*a.h)*sin(u*PI)+a.d*19;
       const l=sin(PI*u)*f*(.36+.44*a.h);
       point(x,y,l,.12,.02,l*.17);
     }
   }
   if(D.faza==='vozvrat')return;
   for(let i=0;i<26;i++){
     const a=edge[i], s=mod(t+a.b,loop/10), u=s/1.04;
     const x=hero.x+sin(tilt)*33*scale+(.3+a.w)*g*s*131+a.d*23*u-hero.vx*s*.22;
     const y=hero.y-scale*(55+u*(74+67*a.w)-41*u*u)-7*sin(a.q+u*5)-hero.vy*s*.18;
     const l=sin(PI*u)*(.4+.56*a.h);
     point(x,y,l,.93,.84,.42*l);
   }
 }
 // Наклон, снос углей и звук следуют за местной силой ветра.
 function start(D) {
   const weight=[0,0,0]; weight[D.i]=1;
   return {clocks:[0,0,0],weight,wind:0,drift:0};
 }
 function shag(v,D,dt) {
   const i=D.i, p=PROLET[i], o=D.o, flying=D.faza==='polet';
   for(let n=0;n<3;n++) {
     v.clocks[n]=n===i?D.chasy:v.clocks[n]+dt;
     v.weight[n]=sled(v.weight[n],n===i?1:0,dt,n===i?3.5:2.1);
   }
   // На нижней страховочной полке нет встречного ветра от верхней кромки.
   const near=p ? ss(530,115,p.x-o.x)*(1-ss(128,360,o.y-p.y)) : 0;
   const local=p?potok(D,i)*near:0;
   const end=D.faza==='fin'||D.faza==='konec';
   const sryv=D.faza==='sryv'||D.faza==='vozvrat'||D.faza==='polka';
   const air=sryv ? 0 : flying ? (D.vtoroi ? .88 : .88*max(0,potok(D,i))) : local;
   v.wind=sled(v.wind,air,dt,sryv?19:air*v.wind<0?5.8:12.5);
   v.drift+=dt*v.wind;
   if(end)return 0;
   const a=clock(D.chasy,min(2,i));
   const wobble=.052*sin(TAU*23*a/loop)+.055*cos(TAU*9*a/loop);
   return flying ? .67+.16*clamp(o.vy/180,-1,1) :
     clamp(o.vx/760,-.5,.4)+(.79+wobble)*v.wind+.027*sin(TAU*13*a/loop);
 }
 return {start,shag,mir};
})();


// Три слоя ветра через существующий микшер. Низ идёт впереди порыва,
// свист набирает силу за ним, после спада остаётся короткий шелест.
function zvukVetra(sound) {
  let src=null, bus=null, bands, pan, next=0;
  function nachat(c) {
    src=c.createBufferSource(); src.buffer=sound.noise; src.loop=true;
    bus=c.createGain(); bus.gain.value=0;
    pan=c.createStereoPanner?.();
    if(pan){ bus.connect(pan); pan.connect(sound.master); }
    else bus.connect(sound.master);
    bands=[[115,.86],[510,.84],[1590,.7]].map(([hz,q])=>{
      const filter=c.createBiquadFilter(), gain=c.createGain();
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
      gain.gain.value=0;src.connect(filter);filter.connect(gain);gain.connect(bus);
      return {filter,gain};
    });
    src.start(); bus.gain.setTargetAtTime(1,c.currentTime,.11);
  }
  function stop(){
    if(!src)return;
    const t=src.context.currentTime, old=bus, tail=pan;
    old.gain.cancelScheduledValues(t);old.gain.setTargetAtTime(0,t,.045);
    src.onended=()=>{old.disconnect();tail?.disconnect();};
    src.stop(t+.26);src=null;next=0;
  }
  function shag(v,D) {
    const c=sound?.ctx;
    if(!sound?.on||!c||!sound.noise){stop();return;}
    if(!src)nachat(c);
    const t=c.currentTime;
    if(t<next)return;
    next=t+.04;
    const amp=abs(v.wind), s=amp*(.92+.08*cos(D.T*7.2));
    const fin=D.faza==='fin'||D.faza==='konec';
    const base=fin?0:1;
    const target=(param,value,k)=>param.setTargetAtTime(value,t,k);
    if(pan)target(pan.pan,.28*v.wind,.19);
    const layer=(i,f,g,k)=>{
      target(bands[i].filter.frequency,f,.12);
      target(bands[i].gain.gain,base*g,k);
    };
    layer(0,98+52*s,.087+.40*s,.14);
    layer(1,270+300*s,.021+.169*s,.10);
    layer(2,920+910*s,.004+.047*s*s,.17);
  }
  return {shag,stop};
}


function chasticy(A, nx, ny, L, top, dx, dy, D, veter, bryzgi, naklon, scale) {
  A.fill(0);
  function tochka(x,y,l,b,h,g) {
    const j=Math.floor((x-L)/dx), k=Math.floor((y-top)/dy);
    if(j<0||j>=nx||k<0||k>=ny) return;
    const i=4*(k*nx+j);
    if(A[i]<l*255) { A[i]=l*255; A[i+1]=b*255; A[i+2]=h*255; A[i+3]=g*255; }
  }
  poryvy.mir(tochka,dx,dy,L,top,dx*nx,dy*ny,D,veter,naklon,scale);
  for (const z of bryzgi) tochka(z.x,z.y,1-.6*z.t,.7,.85,.48);
}


// Единый проход рендера для вылета, посадки и управляемого спуска.
function panorama() {
  const noli = new Uint32Array(4);
  let A, B;
  return function risovat(gl,I,vid,D,veter,bryzgi,tilt,krater=null) {
    const S=progret(gl);
    if(!S.proveren()) return false;
    const {K,scale,cx,cy}=vid, nx=I.cols*2,ny=I.rows*4;
    const dx=I.cw*.5/(K*I.W/I.VW),dy=I.ch*.25/(K*I.H/I.VH);
    const L=Math.round(cx/dx-nx*.5)*dx, top=Math.round(cy/dy-ny*.5)*dy;
    const cel=gl.getParameter(gl.FRAMEBUFFER_BINDING), u=S.u;
    if(!A||A.length!==nx*ny*4) A=new Uint8Array(nx*ny*4);
    if(!B||B.length!==nx*8) B=new Float32Array(nx*8);
    profil(B,nx,L,dx,cx);
    chasticy(A,nx,ny,L,top,dx,dy,D,veter,bryzgi,tilt,scale);
    S.razmer(I.cols,I.rows);
    gl.useProgram(S.p);
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,S.tA);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,nx,ny,0,gl.RGBA,gl.UNSIGNED_BYTE,A);
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,S.tB);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,nx,2,0,gl.RGBA,gl.FLOAT,B);
    gl.uniform1i(u.uAsh,8); gl.uniform1i(u.uRel,9); gl.uniform1i(u.uH,ny);
    gl.uniform4f(u.uCam,L,top,dx,dy);
    const o=D.o, propal=D.faza==='vozvrat';
    gl.uniform4f(u.uIskra,o.x,o.y-.026*900*scale,propal?0:900*scale,.056*sin(tilt));
    gl.uniform2f(u.uSvetIskry,I.t,1);
    const vidno = propal ? 1-ss(.12,.7,D.t) : (D.faza==='povtor' && D.i>0 ? ss(0,.27,D.t) : 1);
    gl.uniform4f(u.uSky,cy+35,ss(-610,KRAI_X,cx),D.T,vidno);
    gl.bindFramebuffer(gl.FRAMEBUFFER,S.fbo);gl.clearBufferuiv(gl.COLOR,0,noli);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,cel);gl.useProgram(S.raz);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,S.tex);gl.uniform1i(S.uP,7);gl.activeTexture(gl.TEXTURE0);
    if (!S.styk) S.styk = ['uKrater','uStyk','uFontan'].map(k=>gl.getUniformLocation(S.raz,k));
    const [fon,styk,fontan]=S.styk;
    if (krater?.sila>0) {
      gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D,krater.tex);
      gl.uniform1i(fon,10); gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(styk,L,top,dx*2,dy*4);
    } else gl.uniform1i(fon,7);
    gl.uniform1f(fontan,krater?.sila ?? 0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return true;
  };
}

// Ноль времени пепла совпадает с передачей управления. Координаты
// отсчитываем от места остановки огонька после короткого скольжения.
export function sklonVulkana() {
  const risovat=panorama(), D=nachalo(), v=poryvy.start(D);
  const x0=D.o.x, y0=D.o.y;
  return (gl,I,k)=>{
    const x=u=>x0+(u-k.oporaX)*900, y=u=>y0+(k.oporaY-u)*900;
    const vid={K:k.K/900, cx:x(k.cx), cy:y(k.cy), scale:k.scale, Wv:k.Wv*900};
    D.T=D.chasy=v.clocks[0]=k.t;
    D.o.x=x(k.x); D.o.y=y(k.y);
    const iskry=k.iskry.map(a=>({x:x(a.x),y:y(a.y),t:a.t/a.T}));
    return risovat(gl,I,vid,D,v,iskry,0,k);
  };
}

// Клавиши и касания снимаются при выходе, в том числе при переходе из панели разработчика.
export function upravlenie(G, svet=false) {
  const keys={ArrowLeft:-1, KeyA:-1, ArrowRight:1, KeyD:1};
  if(svet) keys.Space=0;
  const kl=new Set(), pal=new Map();
  const blur=()=>{kl.clear();pal.clear();};
  const sl={
    keydown(e){if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.target.closest?.('#razrab input')) return;
      e.preventDefault();e.stopPropagation();kl.add(e.code);},
    keyup(e){if(kl.delete(e.code)){e.preventDefault();e.stopPropagation();}},
    pointerdown(e){if(!e.target.closest('#ask,#snd,#razrab,#zagruzka,button')) pal.set(e.pointerId,e.clientX);},
    pointermove(e){if(pal.has(e.pointerId)) pal.set(e.pointerId,e.clientX);},
    pointerup:e=>pal.delete(e.pointerId),pointercancel:e=>pal.delete(e.pointerId),
    contextmenu(e){if(!e.target.closest('#razrab'))e.preventDefault();},blur
  };
  for (const [k,f] of Object.entries(sl)) addEventListener(k,f,true);
  return { kl, blur, stop(){for(const [k,f] of Object.entries(sl))removeEventListener(k,f,true);blur();},
    svet(){return kl.has('Space') || Array.from(pal.values()).some(x=>x<G.view().VW*.5);},
    dir(){
      let d=0; for(const key of kl) d+=keys[key];
      if(d||!pal.size) return Math.sign(d);
      if(svet) return Array.from(pal.values()).some(x=>x>=G.view().VW*.5)?1:0;
      return Array.from(pal.values()).pop()<G.view().VW*.5?-1:1;
    }
  };
}

export function sozdat(G,iz) {
  const zv=iz.zv, input=upravlenie(G), coarse=matchMedia('(pointer:coarse)').matches;
  const st={uroven:0,faza:'sklon',konec:false,oshibka:'',T:0};
  let D, cx, cy, tilt=0, bryzgi=[], veter, vid, opyt, aktivno=true;
  const veterZvuk=zvukVetra(G.sound);
  let oporaX = .46, oporaY;
  const pod=(msg,sec=3.1)=>iz.podpis(msg,sec,vid.port ? 0.117:.079);
  function kamera(dt, srazu=false) {
    const {VW,VH}=G.view(), port=VW<VH*.8;
    // На вершине одна единица вулкана равна 900 единицам склона.
    const k0=port?VW/(1.22*900):VH/(1.10*900);
    const k1=min(VH/900,VW/1110);
    const vhod=D.i===0?ss(0,1.9,D.T):1;
    const K=mix(k0,k1,vhod), Wv=VW/K, Hv=VH/K, o=D.o;
    const fin=D.faza==='fin'||D.faza==='konec', udal=fin?ss(0,2.4,D.t):0;
    const p=PROLET[D.i], letit=D.faza==='polet';
    const padaet=D.faza==='polka'||D.faza==='vozvrat'||D.faza==='sryv';
    const z=letit||padaet ? ss(p.x,p.x+325,o.x) : 0;
    const sledX=o.x+min(Wv*.235,350)*(1-.93*z);
    const x=mix(START[0]+(.5-oporaX)*Wv,sledX,vhod)+udal*.042*Wv;
    let y=o.y+.027*Hv;
    if (letit) y=mix(p.y+.027*Hv,o.y+.054*Hv,ss(p.y-40,p.y+190,o.y));
    if (padaet) y=p.y+min(415,.06*Hv+.65*max(0,o.y-p.y));
    y=mix(pol(0,START[0])+Hv*((oporaY ?? (port ? .44:.35))-.5),y,vhod)+udal*.07*Hv;
    cx=srazu?x:sled(cx,x,dt,fin?2.4:5.7);
    cy=srazu?y:sled(cy,y,dt,4.6);
    vid={K,Wv,Hv,port,cx,cy,scale:mix(port?1.61:1,port?1.52:1,vhod)};
  }
  function naUroven(i) {
    oporaX = .46; oporaY = undefined;
    D=nachalo(clamp(i,0,2)); st.uroven=D.i; st.konec=false; st.faza=D.faza; st.T=0;
    tilt=0; veter=poryvy.start(D); bryzgi=[]; opyt={};
    iz.ubrat(); input.blur(); kamera(0,true);
  }
  function iskry(n) {
    for(let i=0;i<n;i++) bryzgi.push({x:D.o.x,y:D.o.y-7,vx:(Math.random()-.45)*318,vy:-Math.random()*245,t:0});
  }
  function sobytie(im) {
    if(im==='polet'||im==='podhvat') {
      zv.shum(.46,310,1850,.116,'bandpass',.95); zv.ton(130,271,.46,.033);
      iskry(17);
      if(!D.i) pod('Пепел укажет путь.',2.35);
    } else if(im==='sryv' && D.faza==='sryv' && D.o.x<PROLET[D.i].cel) {
      iz.ubrat(); iskry(8); zv.shum(.34,960,135,.075,'bandpass');
    } else if(im==='sklon' && D.o.vx>0) {
      iskry(29); zv.ton(144,58,.27,.15); zv.shum(.42,1220,170,.15);
      zv.ton(510,760,.38,.032);
    } else if(im==='otbros') {
      zv.shum(.76,1680,220,.13,'bandpass');
      pod('Пережди встречный ветер.',2.4);
    } else if(im==='polka') {
      iskry(24); zv.shum(1.18,190,1540,.12,'bandpass');
      pod('Шагай в начале порыва.',3.1);
    } else if(im==='vozvrat') {
      iskry(32); zv.smert();
    } else if(im==='povtor') {
      zv.rozhd(); iskry(15);
      if(D.i) pod('Шагай в начале порыва.',2.35);
    } else if(im==='fin') {
      iz.ubrat(); iskry(12); zv.shum(2.4,630,80,.08);
    } else if(im==='konec'&&!st.konec) {
      st.konec=true; input.blur(); iz.konec();
    }
  }
  const odin=(key,cond,msg,sek)=>{
    if(!cond||opyt[key])return;
    opyt[key]=true; pod(msg,sek);
  };
  function shag(dt) {
    if(!aktivno||dt<=0) return;
    dt=min(dt,.085);
    shagVetra(D,dt,input.dir(),!!iz.opt.bessmert);
    st.T=D.T; st.uroven=min(2,D.i); st.faza=D.faza;
    const o=D.o;
    tilt=poryvy.shag(veter,D,dt);
    veterZvuk.shag(veter,D);
    kamera(dt);
    for(const im of D.sob) sobytie(im);
    for(const e of bryzgi){ e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy+=458*dt; }
    bryzgi=bryzgi.filter(e=>e.t<.67);
    if(st.konec)return;
    if(D.faza==='sklon') {
      if(!D.i) {
        odin('glava',D.T>.21,'IV. Спуск по ветру',2.4);
        odin('shag',D.T>2.8 && o.x< -310,coarse?'Держи справа, чтобы идти.':'→  Иди вправо.',3);
        odin('poryv',o.x>=-310,'Пепел взлетел? Шагай.',4);
      }
      if(D.i===1) odin('vstrecha',D.t>.12,'Пережди встречный ветер.',3.75);
      if(D.i===2) odin('dva',D.t>.13,coarse?'Вторая струя — держи справа.':'Держи → для второй струи.',3.65);
      if(D.i===3) odin('tropa',D.t>.18,'Ветер стихает.',2.5);
    }
  }
  const risovat = panorama();
  function draw(gl,I) {
    kamera(0);
    risovat(gl,I,vid,D,veter,bryzgi,tilt);
  }
  naUroven(iz.uroven || 0);
  if (iz.krater) { oporaX=iz.krater.x; oporaY=iz.krater.y; kamera(0,true); }
  return {st,kl:input.kl,shag,draw,naUroven,stop(){aktivno=false;veterZvuk.stop();input.stop();},vKadr:()=>kamera(0,true),
    get D(){return D;}, get vid(){return vid;}};
}
