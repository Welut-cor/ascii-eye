// VI. Лестница внутри башни. Испытаний нет: огонёк поднимается и смотрит картины на стене.
// Начало координат — нижняя площадка, y растёт вниз, поэтому подъём идёт в минус.
import { sloi } from './igra.js';
import { PLAMYA } from './iskra.js';
import { upravlenie } from './veter.js';
import { stela } from './kamen.js';

const { sin, min, max, abs, exp, floor } = Math;
const clamp = (x, a=0, b=1) => max(a,min(b,x));
const mix = (x,y,k) => x+(y-x)*k;
function ss(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
const sled = (x,y,dt,k) => mix(x,y,1-exp(-dt*k));

// Картины снизу вверх: ширина и высота полотна; ton - снимок (яркость и порядок появления точек), остальные рисует zhivye.js, холст за холстом.
// Издалека видно только начало картины; огонёк остановился, камера подошла - она оживает. Нет данных - рама пустая, игра идёт дальше.
// Число рам меняется здесь же (до 12): длина лестницы считается сама. Ширина — до 460, высота — до 480.
export const KARTINY = [
  { w: 460, h: 430 }, { w: 460, h: 430 }, { w: 460, h: 480 }, { w: 460, h: 440 },
  { w: 460, h: 470 }, { w: 460, h: 470 }, { w: 391, h: 480, ton: true },
];
const TOCH=768;                                 // сторона холста картины (zhivye.js) и файла снимка
const CHASTO=1/62, REDKO=1/31;                  // как часто перерисовывать ближнюю картину: вплотную и на ходу
const MAXR=12, PERV=420, SHAG_K=640;            // первая картина и расстояние между ними
const STUP=60, VYS=18, NAKLON=VYS/STUP;         // проступь и высота ступени
const NIZ_RAMY=165, BAGET=34;                   // просвет от ступеней до рамы, ширина багета
const KOL=Math.ceil((PERV+SHAG_K*(KARTINY.length-1)+350)/STUP);
export const DLINA=KOL*STUP;
const KAMEN={x:-58,w:92,h:146};                  // камень с посланием перед первой ступенью (kamen.js)
const NACHALO=-120, LEVO=-205, PRAVO=DLINA+300;
const SKOR=208, NI=16;

const liniya=(x)=>-NAKLON*clamp(x,0,DLINA);
export const RAMY=KARTINY.slice(0,MAXR).map((k,i)=>{
  const x=PERV+SHAG_K*i;
  return {x,y:liniya(x)-NIZ_RAMY-BAGET-k.h/2,hw:k.w/2,hh:k.h/2};
});
// Высота опоры: перед каждой ступенью огонёк плавно всплывает на неё.
export function opora(x) {
  const n=floor(x/STUP), f=x-n*STUP;
  const a=clamp(n+1,0,KOL), b=clamp(n+2,0,KOL);
  return -VYS*mix(a,b,ss(STUP-15,STUP,f));
}

export function nachalo(n=0) {
  const x=[NACHALO,RAMY[floor(RAMY.length/2)].x-190,DLINA-90][n]??NACHALO;
  return {T:0,o:{x,y:opora(x),vx:0,vy:0},svet:RAMY.map(()=>0),zhizn:RAMY.map(()=>0),kart:RAMY.filter((r)=>r.x<x).length-1,stup:floor(x/STUP),sob:[],naverhu:false};
}
function shag(D,dt,dir) {
  const o=D.o;
  D.T+=dt;
  o.vx=sled(o.vx,dir*SKOR,dt,dir?9:14);
  const pravo=D.naverhu?PRAVO+70:PRAVO;
  o.x=clamp(o.x+o.vx*dt,LEVO,pravo);
  if(o.x===LEVO||o.x===pravo)o.vx=0;
  o.y=opora(o.x);
  const s=floor(o.x/STUP);
  if(s!==D.stup){ if(o.x>-STUP&&o.x<DLINA)D.sob.push('stupen'); D.stup=s; }
  RAMY.forEach((r,i)=>{
    const byl=D.svet[i];
    D.svet[i]=sled(byl,abs(o.x-r.x)<r.hw+70?1:0,dt,2.6);
    if(byl<.3&&D.svet[i]>=.3){D.kart=max(D.kart,i);D.sob.push('kartina');}   // kart - самая высокая картина, до которой дошёл
  });
  if(!D.naverhu&&o.x>=DLINA+225){D.naverhu=true;D.sob.push('verh');}   // вошёл в проём: дальше бежит сам, темнеет, зал с органом (boj.js)
}
export function shagLestnicy(D,dt,dir) {
  D.sob.length=0;
  for(let t=min(dt,.085);t>1e-8;t-=1/120)shag(D,min(t,1/120),dir);
}

const FS=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray uPol;   // рисунок: яркость, цвет (0 - обычный, 0,5 - золото, 1 - красный), свечение - умножены на четвёртое: есть ли точка; снимок: тон и когда точка появляется
uniform float uKart[${MAXR}];   // картина проявлена: больше нуля - рисунок, меньше - снимок, ноль - пустая рама
uniform vec4 uCam, uRama[${MAXR}], uTime;   // uTime: время, проявление лестницы, проявление снимка
uniform float uSvet[${MAXR}];
uniform vec2 uGrid;
uniform int uRam, uNI;
uniform vec4 uIsk[${NI}];   // искры: x, y, яркость
${PLAMYA}
layout(location=0) out uvec4 oP;
const float DL=${DLINA.toFixed(1)}, ST=${STUP.toFixed(1)}, VS=${VYS.toFixed(1)}, KOL=${KOL.toFixed(1)};
const float BAG=${BAGET.toFixed(1)}, POTOLOK=905.;
float hash(vec2 p){return tochkaIskry(p);}
float porog(vec2 a){return fract(52.9829189*fract(.06711056*a.x+.00583715*a.y));}   // ровные пороги без видимой решётки
float vn(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i+91.),hash(i+vec2(92.,91.)),f.x),mix(hash(i+vec2(91.,92.)),hash(i+92.),f.x),f.y);
}
float stupen(float x){return -VS*clamp(floor(x/ST)+1.,0.,KOL);}
float liniya(float x){return -VS/ST*clamp(x,0.,DL);}
float korob(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
// Арка: прямые стойки и полукруг. Меньше нуля — внутри проёма.
float arka(vec2 q,float w,float h){return q.y>-h?abs(q.x)-w:length(vec2(q.x,q.y+h))-w;}

void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  int mask=0; vec4 sum=vec4(0.); float n=0.;
  float t=uTime.x, aa=max(uCam.z,uCam.w);
  vec2 cell=uCam.xy+(vec2(c.x*2+1,int(uGrid.y)-(c.y*4+2)))*uCam.zw;
  float pyl=vn(cell/vec2(210.,120.)+vec2(-t*.11,t*.05));
  float ka=vn(cell/vec2(74.,51.))*.6+vn(cell/vec2(23.,19.))*.4;
  // Ближайшая рама одна на знакоместо: рамы стоят с равным шагом.
  int nr=clamp(int(floor((cell.x-${PERV.toFixed(1)})/${SHAG_K.toFixed(1)}+.5)),0,uRam-1);
  vec4 R=uRama[nr]; float sv=uSvet[nr];
  float migan=.93+.07*sin(t*7.3)*sin(t*3.1+1.);
  for(int k=0;k<8;k++){
    vec2 gp=vec2(2*c.x+(k&1),int(uGrid.y)-4*(c.y+1)+(k>>1));
    vec2 p=uCam.xy+(gp+.5)*uCam.zw;
    float h=hash(gp), z=hash(gp+vec2(17.3,5.1));
    float dog=length((p-uIskra.xy)*vec2(1.,.86));
    float svet=migan*uSvetIskry.y*exp(-dog*dog/152000.);   // свет огонька на камне
    float ys=stupen(p.x), r=p.y-ys, verh=p.y-liniya(p.x)+POTOLOK;
    float l=0.,bcol=.9,heat=0.,glow=0.,det=0.,dL=0.,dB=0.,dH=0.;
    if(r<0.&&verh>0.){
      // Кладка: тусклый камень, швы проступают рядом с огоньком.
      l=(.012+.05*ka)+svet*(.05+.2*ka); bcol=.92-.3*svet; heat=.42*svet;
      float ryad=floor(p.y/88.), kx=p.x+mod(ryad,2.)*92.+31.*hash(vec2(ryad,3.));
      float shov=min(min(fract(p.y/88.),1.-fract(p.y/88.))*88.,
                     min(fract(kx/184.),1.-fract(kx/184.))*184.);
      if(shov<.55*aa&&h<.16+.62*svet){det=1.;dL=.15+.36*svet;dB=.95-.3*svet;dH=.4*svet;}
      // Пилястры между картинами.
      float px=mod(p.x-${(PERV-SHAG_K/2).toFixed(1)},${SHAG_K.toFixed(1)}); px=min(px,${SHAG_K.toFixed(1)}-px);
      bool vnutri=p.x>0.&&p.x<DL+30.;
      if(vnutri&&px<44.){
        float kap=min(verh-34.,-r), sh=kap<30.?42.:27.;
        if(px<sh){
          float zhelob=.5+.5*cos(px*.698);
          l=(.03+.1*zhelob)*(.6+.6*ka)+svet*(.08+.36*zhelob); det=0.;
          if(px>sh-aa){det=1.;dL=.3+.4*svet;dB=.8-.3*svet;dH=.35*svet;}
          if(abs(kap-30.)<.5*aa){det=1.;dL=.34+.4*svet;dB=.75;dH=.35*svet;}
        }
      }
      // Карниз под сводом идёт вдоль лестницы.
      if(verh<34.){
        l=.05+.07*ka+.2*svet; det=0.;
        if(verh<aa||abs(verh-22.)<.5*aa||verh>34.-aa){det=1.;dL=.3+.3*svet;dB=.85;dH=.2*svet;}
      }
      // Внизу закрытая дверь, вверху открытый проём.
      vec2 a=vec2(p.x+300.,p.y); float d=arka(a,92.,210.);
      if(d<26.){
        l=.03+.1*ka*(1.+2.*svet); det=0.;
        if(abs(d-26.+.5*aa)<.5*aa||abs(d)<.5*aa){det=1.;dL=.38+.35*svet;dB=.8-.2*svet;dH=.3*svet;}
        if(d<0.){
          l=.014+.03*ka+.1*svet*ka;
          if((abs(a.x)<.5*aa||abs(abs(a.x)-46.)<.5*aa)&&h<.45+.4*svet){det=1.;dL=.2+.3*svet;dB=.95;dH=.3*svet;}
        }
      }
      a=vec2(p.x-DL-345.,p.y-stupen(DL+345.)); d=arka(a,104.,250.);
      if(d<28.){
        l=.05+.12*ka+.2*svet; det=0.;
        if(abs(d-28.+.5*aa)<.5*aa||abs(d)<.5*aa){det=1.;dL=.6;dB=.5;dH=.2;}
        if(d<0.){
          float luch=smoothstep(-330.,10.,a.y)*(.55+.6*pyl);
          l=.05+.3*luch; bcol=.42; heat=0.; glow=.12*luch;
        }
      }
      // Рама: багет, розетки по углам, шнур и гвоздь.
      vec2 q=p-R.xy; float ps=.2+.8*sv, dk=korob(q,R.zw), db=max(abs(q.x)-R.z,abs(q.y)-R.w);
      vec2 g=vec2(q.x,q.y+R.w+BAG);
      if(g.y<0.&&g.y>-62.){
        float sn=abs(g.y+54.*(1.-abs(g.x)/(R.z*.62)));
        if(sn<.75*aa&&abs(g.x)<R.z*.62){det=1.;dL=.26+.4*sv;dB=.6;dH=.3*sv;}
        if(length(g+vec2(0.,55.))<1.6*aa){det=1.;dL=.5+.5*sv;dB=.2;dH=.5*sv;}
      }
      // Тень от рамы на стене.
      float ten=korob(q-vec2(9.,15.),R.zw+BAG);
      if(ten<14.&&db>=BAG){l*=.25;if(h<.8&&g.y>=0.)det=0.;}
      if(db<BAG){
        det=0.;
        if(db<0.){
          // Полотно: переплетение холста и слабый отсвет, поверх - картина.
          float tkan=.5+.25*sin(p.x*.52)+.25*sin(p.y*.52);
          float blik=exp(-pow((q.x*.8+q.y*.6+30.)/150.,2.));
          l=.006+sv*(.035+.055*tkan+.07*blik)*(.7+.6*ka); bcol=.62; heat=.12*sv;
          if(db>-13.)l*=.15;
          float kk=uKart[nr];
          if(kk!=0.){
            vec2 uv=q/(2.*R.zw)+.5; l*=1.-.9*abs(kk);
            if(kk>0.){
              // Линия всегда толщиной в точку: холст рисуется под нынешний размер точки.
              vec4 v=textureLod(uPol,vec3(uv,float(nr)),0.);
              if(v.a>.5&&h<kk){
                v.rgb/=v.a; det=1.; dL=(.2+.8*sv)*v.r; dB=mix(.12,.86,smoothstep(.55,1.,v.g));
                dH=(v.g<.5?mix(.34,.95,v.g*2.):mix(.95,.14,(v.g-.5)*2.))*sv; glow=.6*v.b*sv;
              }
            } else {
              vec2 e=.25*uCam.zw/(2.*R.zw); float w=float(nr);
              float v=.25*(textureLod(uPol,vec3(uv-e,w),0.).r+textureLod(uPol,vec3(uv+e,w),0.).r+textureLod(uPol,vec3(uv+vec2(e.x,-e.y),w),0.).r+textureLod(uPol,vec3(uv+vec2(-e.x,e.y),w),0.).r);
              float kg=textureLod(uPol,vec3(uv,w),0.).g, pr=uTime.z*1.04;
              if(kg<=pr&&v>.02+.96*porog(gp)&&h<-kk){
                float kraj=smoothstep(.05,0.,pr-kg)*step(.01,kg)*step(uTime.z,.999);   // только что появившиеся точки золотые
                det=1.; dL=(.2+.8*sv)*(.34+.72*v); dB=.12; dH=mix(.38,1.,kraj)*sv; glow=.5*kraj*sv;
              }
            }
          }
        } else {
          float u=db/BAG, vdol=abs(q.x)-R.z>abs(q.y)-R.w?q.y:q.x;
          float rez=.5+.5*cos(vdol*.285+(u-.5)*3.6*sign(vdol));
          float val=sin(3.1416*clamp((u-.22)/.6,0.,1.));
          l=(.1+.62*val*(.3+.7*rez))*ps; bcol=.5-.24*sv; heat=.62*sv; glow=.05*sv;
          if(db<aa||db>BAG-aa){det=1.;dL=.34+.6*sv;dB=.5-.35*sv;dH=.5*sv;}
          else if(abs(db-.22*BAG)<.5*aa&&h<.85){det=1.;dL=.2+.5*sv;dB=.5-.2*sv;dH=.55*sv;}
        }
      }
      vec2 ug=abs(q)-R.zw-BAG*.5; float ro=length(ug);
      if(ro<25.){
        float lep=17.+5.*cos(atan(ug.y,ug.x)*6.);
        det=0.;l=.05*ps;
        if(abs(ro-lep)<.6*aa||ro<1.7*aa){det=1.;dL=.36+.64*sv;dB=.45-.3*sv;dH=.55*sv;}
        else if(ro<lep){l=.3*ps;bcol=.4;heat=.6*sv;}
      }
    } else if(r>=0.){
      // Ступени: светлая кромка, подступёнок и камень, уходящий в темноту.
      float gl=exp(-r/85.);
      l=(.03+.17*ka)*gl+svet*(.08+.3*ka)*gl; bcol=.95-.35*svet; heat=.5*svet;
      float fx=fract(p.x/ST)*ST; bool na=p.x>-1.&&p.x<DL;
      if(r<aa){det=1.;dL=.5+.5*svet;dB=.62-.35*svet;dH=.55*svet;glow=.1*svet;}
      else if(abs(r-9.)<.5*aa&&h<.55){det=1.;dL=.22+.4*svet;dB=.9-.3*svet;dH=.4*svet;}
      else if(na&&fx<aa&&r<VS+aa){det=1.;dL=.28+.4*svet;dB=.85-.3*svet;dH=.4*svet;}
      // Тетива под ступенями.
      float tt=p.y-liniya(p.x)-64.;
      if(abs(tt)<.5*aa&&h<.8){det=1.;dL=.24+.2*svet;dB=.95;dH=.2*svet;}
      if(tt>0.)l*=.45;
    }
    // Пыль в воздухе видна только у огонька.
    if(svet>.3&&z<.03*svet*svet*svet*pyl){l=max(l,.3+.4*svet);det=0.;bcol=.6;heat=max(heat,.5*svet);if(h<.5)l+=.4;}
    bool on=l>.03+.86*h;
    float lum=clamp(.115+1.09*l,0.,1.);
    if(det>.5){on=true;lum=dL;bcol=dB;heat=max(heat,dH);}
    // Проявление из темноты: точки загораются от огонька наружу.
    float vid=clamp(uTime.y*2.4-dog/900.,0.,1.);
    if(z>vid)on=false;
    glow*=vid;
    vec2 flame=vec2(p.x-uIskra.x,uIskra.y-p.y);
    plamya(flame,k,on,lum,bcol,heat,glow);
    // Искры летят следом, только когда огонёк бежит, - как на поле.
    for(int i=0;i<uNI;i++){
      vec4 s=uIsk[i];
      if(abs(p.x-s.x)<1.1*uCam.z&&abs(p.y-s.y)<1.1*uCam.z&&s.z>.05+.6*h){on=true;lum=s.z;bcol=.9;heat=max(heat,.9*s.z);glow+=.55*s.z;}
    }
    if(on){mask|=1<<k;n+=1.;sum.xyz+=vec3(lum,bcol,heat);}
    sum.w+=glow;
  }
  sum.xyz/=max(1.,n);
  vec4 a0=vec4(sum.x,n>0.?sum.y:.43,sum.w/8.,1.);
  vec4 a1=vec4(float(mask)/255.,0.,sum.z,1.);
  oP=uvec4(clamp(a0,0.,1.)*255.+.5)|(uvec4(clamp(a1,0.,1.)*255.+.5)<<8u);
}`;

// Данные картин и рисование (zhivye.js) грузятся заранее, отдельно от главы: не пришли - рамы пустые.
let Z=null, DAN=null, FOTO=null, KIST=null, chitaem=null;
async function chitat() {
  for(let raz=0;raz<3&&!DAN;raz++) try {
    Z||=await import(raz?'./zhivye.js?retry='+raz:'./zhivye.js');
    const q=await Z.zagruzit(); if(!q)return;
    KIST=new Z.Kist(); FOTO=q.foto; DAN=q.dan;
  } catch(e) { await new Promise((f)=>setTimeout(f,600)); }
}
// Холсты картин на видеокарту - не больше одного за кадр. Ближняя (zhiv) живёт, остальные стоят, какими их оставили.
function polotna(gl,S,D,n,tch,zhiv,vidno) {
  gl.activeTexture(gl.TEXTURE11);
  if(!S.pol) {
    S.pol=gl.createTexture(); S.est=[];
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,S.pol);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,TOCH,TOCH,RAMY.length);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v);
  } else gl.bindTexture(gl.TEXTURE_2D_ARRAY,S.pol);
  if(S.D!==D){S.D=D;S.est=S.est.map((e,i)=>KARTINY[i].ton?e:0);S.kogda=S.pred=-9;S.zhdet=-1;}   // глава началась заново
  // На быстром экране холст рисуется в одном кадре, а на видеокарту уходит в следующем: кадр остаётся коротким.
  const bystro=D.T-S.pred<.011; S.pred=D.T;
  const otpravit=(i)=>{
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TOCH,TOCH,1,gl.RGBA,gl.UNSIGNED_BYTE,KIST.c);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); S.est[i]=S.tch; S.zhdet=-1;
  };
  if(S.zhdet>=0) otpravit(S.zhdet);
  else if(DAN) {
    const nado=(i)=>KARTINY[i].ton?!S.est[i]:!S.est[i]||abs(S.est[i]-tch)>.12*tch;   // S.est - под какой размер точки нарисована
    let i=zhiv&&!KARTINY[n].ton&&D.T-S.kogda>=(zhiv>1?CHASTO:REDKO)?n:-1;
    if(i<0)for(let j=0;j<RAMY.length;j++)if(nado(j)&&(vidno(j)||KARTINY[j].ton)&&(i<0||abs(j-n)<abs(i-n)))i=j;
    if(i>=0) {
      const k=KARTINY[i];
      if(i===n)S.kogda=D.T;
      if(k.ton) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TOCH,TOCH,1,gl.RGBA,gl.UNSIGNED_BYTE,FOTO);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL); S.est[i]=tch;
      } else {
        Z.kadr(KIST,DAN,i,k.w,k.h,D.zhizn[i],D.T,tch);
        S.tch=tch; if(bystro)S.zhdet=i; else otpravit(i);
      }
    }
  }
  gl.activeTexture(gl.TEXTURE0);
}

let sb;
export function progret(gl) {
  chitaem||=chitat();
  if(!sb||sb.gl!==gl) {
    sb=sloi(gl,FS,['uPol','uKart[0]','uCam','uGrid','uTime','uRama[0]','uSvet[0]','uRam','uIskra','uSvetIskry','uIsk[0]','uNI']);
    gl.canvas.addEventListener('webglcontextrestored',()=>{sb=null;},{once:true});
  }
  return sb;
}

export function sozdat(G,iz) {
  const {zv}=iz, input=upravlenie(G), touch=matchMedia('(pointer:coarse)').matches;
  const st={uroven:0,konec:false,T:0,faza:'pod'};
  const ram=new Float32Array(4*MAXR), svet=new Float32Array(MAXR), IA=new Float32Array(4*NI);
  RAMY.forEach((r,i)=>ram.set([r.x,r.y,r.hw,r.hh],4*i));
  const kart=new Float32Array(MAXR);
  let stoit=0, bliz=0, ukart=0;   // сколько огонёк стоит у картины, насколько камера подошла к ней
  let D, vid, cx, cy, tilt=0, vpered=1, aktivno=true, uhod=0, hint, iskry=[], iskraT=0;
  const pod=(msg,sec=3.1)=>iz.podpis(msg,sec,vid.port?.125:.08);
  const odin=(k,cond,msg,sec)=>{if(cond&&!hint[k]){hint[k]=true;pod(msg,sec);}};
  function kamera(dt,srazu=false) {
    const {VW,VH}=G.view(), port=VW<VH*.8, o=D.o;
    let K=port?min(VH/1180,VW/600):VH/1000;
    // У картины камера подтягивается к её середине и держит раму в кадре целиком.
    let dx=0, ves=0;
    for(const r of RAMY){const v=1-ss(110,330,abs(o.x-r.x));if(v>ves){ves=v;dx=r.x-o.x;if(!bliz)ukart=RAMY.indexOf(r);}}
    vpered=sled(vpered,o.vx<-20?-1:o.vx>20?1:vpered,dt,1.6);
    // Остановился у картины - камера подходит вплотную, чтобы можно было прочесть подписи; побежал - отходит.
    const R=RAMY[ukart], ryadom=abs(o.x-R.x)<R.hw+40&&D.svet[ukart]>.3;
    stoit=ryadom&&abs(o.vx)<14&&!D.naverhu?stoit+dt:0;
    bliz=srazu?0:sled(bliz,stoit>.35?1:0,dt,stoit>.35?1.9:3.6); if(bliz<.004&&!stoit)bliz=0;
    const kb=ss(0,1,bliz), pole=port?6:BAGET*2+26;
    K=mix(K,max(K,min(VH/(2*R.hh+pole+(port?0:44)),VW/(2*R.hw+pole))),kb);
    const x=mix(o.x+mix(70*vpered,dx*.72,ves),R.x,kb);
    const y=mix(liniya(o.x+.6*dx*ves)-(port?300:345),R.y,kb);
    cx=srazu?x:sled(cx,x,dt,3.4); cy=srazu?y:sled(cy,y,dt,3.4);
    vid={K,cx,cy,port,scale:port?1.15:1};
  }
  function naUroven(n) {
    D=nachalo(n); hint={}; tilt=0; vpered=1; uhod=0; iskry=[]; iskraT=0;
    Object.assign(st,{uroven:n,konec:false,T:0});
    iz.ubrat();input.blur();kamera(0,true);
  }
  // Те же искры, что у бегущего огонька на поле главы V (ugli.js, shagIskr); 900 - высота экрана поля в здешних единицах.
  function shagIskr(dt) {
    for(const k of iskry){k.t+=dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.vx*=1-1.2*dt;}
    iskry=iskry.filter(k=>k.t<k.T);
    const o=D.o, r=Math.random;
    if(abs(o.vx)>60&&D.T>iskraT&&iskry.length<NI){
      iskraT=D.T+.07;const s=Math.sign(o.vx);
      iskry.push({x:o.x-s*11,y:o.y-(32+32*r())*vid.scale,vx:-s*45*r(),vy:-(45+81*r()),t:0,T:.5+.5*r(),ya:.93});
    }
  }
  function shagS(dt) {
    if(!aktivno||dt<=0||st.konec)return;
    dt=min(.085,dt);
    if(D.naverhu&&(uhod+=dt)>1.25){st.konec=true;iz.konec();return;}
    shagLestnicy(D,dt,D.naverhu?1:D.T<.5?0:input.dir());
    st.T=D.T; st.uroven=D.o.x>=DLINA-90?2:D.o.x>=RAMY[floor(RAMY.length/2)].x-190?1:0;
    tilt=sled(tilt,-D.o.vx/285,dt,7);
    shagIskr(dt);
    kamera(dt);
    if(bliz>.25&&stoit>0)D.zhizn[ukart]+=dt;   // камера подошла - картина оживает; ушёл - замирает, дорисованное остаётся
    for(const im of D.sob) {
      const est=iz.muz?.sob(im);   // играет орган: шаги тише, у картины вместо тона - новый аккорд (muzyka-lestnica.js)
      if(im==='stupen')zv.ton(178,81,.13,est?.016:.04);
      else if(im==='kartina'){if(!est)zv.ton(220,223,1.5,.026);}
      else if(im==='verh')iz.ubrat();
    }
    odin('v',D.T>.4,'VI. Лестница',2.2);
    odin('bliz',D.kart>=0&&D.o.x<RAMY[1].x,'Остановись у картины - она оживёт.',3.4);
    odin('pravo',D.T>3&&D.o.x<60,touch?'Держи справа, чтобы подниматься.':'→  Поднимайся.',3.);
  }
  function draw(gl,I) {
    const S=progret(gl);
    if(!S.proveren())return;
    kamera(0);
    const {cx,cy,K,scale}=vid, u=S.u, o=D.o;
    const dx=I.cw*.5/(K*I.W/I.VW),dy=I.ch*.25/(K*I.H/I.VH);
    const nx=I.cols*2,ny=I.rows*4;
    const cel=gl.getParameter(gl.FRAMEBUFFER_BINDING);
    S.razmer(I.cols,I.rows);
    gl.useProgram(S.p);
    gl.uniform4f(u.uCam,cx-nx*.5*dx,cy-ny*.5*dy,dx,dy);gl.uniform2f(u.uGrid,nx,ny);
    gl.uniform4f(u.uTime,D.T,uhod?1.1*(1-uhod/1.2):D.T,Z?.proyav(D.zhizn[RAMY.length-1])??0,0);
    svet.set(D.svet);
    const pol=I.VW/(2*K)+300;
    polotna(gl,S,D,ukart,max(dx,dy),bliz>0?2:D.svet[ukart]>.02&&!D.naverhu?1:0,(j)=>abs(RAMY[j].x-cx)<pol);gl.useProgram(S.p);gl.uniform1i(u.uPol,11);
    RAMY.forEach((r,i)=>{if(S.est[i])kart[i]=min(1,abs(kart[i])+.03)*(KARTINY[i].ton?-1:1);});gl.uniform1fv(u['uKart[0]'],kart);
    gl.uniform4fv(u['uRama[0]'],ram);gl.uniform1fv(u['uSvet[0]'],svet);gl.uniform1i(u.uRam,RAMY.length);
    iskry.forEach((k,i)=>IA.set([k.x,k.y,max(0,1-k.t/k.T)*k.ya,0],4*i));
    gl.uniform4fv(u['uIsk[0]'],IA);gl.uniform1i(u.uNI,iskry.length);
    gl.uniform4f(u.uIskra,o.x,o.y-23.4*scale,900*scale,.047*tilt);
    gl.uniform2f(u.uSvetIskry,I.t,1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,S.fbo);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,cel);gl.useProgram(S.raz);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,S.tex);gl.uniform1i(S.uP,7);
    gl.activeTexture(gl.TEXTURE0);gl.drawArrays(gl.TRIANGLES,0,3);
    kamenRis(gl,I);
  }
  const uKamnya=()=>abs(D.o.x-KAMEN.x)<130;
  function kamenRis(gl,I) {
    const {cx,cy,K,scale}=vid, o=D.o, k=K*I.W/I.VW, ex=I.cols*I.cw*.5, ey=I.rows*I.ch*.5;
    const X=x=>ex+(x-cx)*k, Y=y=>ey-(y-cy)*k;
    stela(gl,I,{x:X(KAMEN.x),y:Y(0),w:KAMEN.w*k,h:KAMEN.h*k},{t:I.t,ryadom:uKamnya(),zerno:3.1,iskra:[X(o.x),Y(o.y-23.4*scale),900*scale*k,.047*tilt]});
  }
  naUroven(iz.uroven??0); if(iz.derzhu) input.vzyat(iz.derzhu());
  return {st,kl:input.kl,shag:shagS,draw,naUroven,vKadr:()=>kamera(0,true),
    kamen() {
      const {VW,VH}=G.view(), {cx,cy,K}=vid, x=VW*.5+(KAMEN.x-cx)*K;
      return x<-KAMEN.w*K||st.konec?null:{k:'lestnica',x,y:VH*.5-cy*K,w:KAMEN.w*K,h:KAMEN.h*K,ryadom:uKamnya(),stoit:abs(D.o.vx)<20};
    },
    stop(){aktivno=false;input.stop();},
    ramy:RAMY,get D(){return D;},get vid(){return vid;}};
}
