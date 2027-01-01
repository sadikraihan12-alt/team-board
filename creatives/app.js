import * as T from './lib/three.module.min.js';
import {MARK} from './lib/mark.js';
const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)],{gsap,ScrollTrigger,SplitText,Lenis}=window;
gsap.registerPlugin(ScrollTrigger,SplitText);$('#mk').setAttribute('d',MARK);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
/* tall: the phone layout is on (same rule as in style.css). LOW: a phone or tablet, gets lighter clips and lighter drawing */
const TALL_Q=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)'),tall=()=>TALL_Q.matches,LOW=innerWidth<=760||!fine||!!navigator.connection?.saveData,unit=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u'))||1;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),mod=(a,n)=>((a%n)+n)%n;

/* ---- what we show: change films here ---- */
const FILMS=[
 {id:'one-fix-away',n:'One Fix Away',c:'FoxMerit',k:'AI film',t:'A fox, a city at night and one last fix. An AI made ad for FoxMerit.',bg:'#0c0c0c',fg:'#fff',v:'film/fox.mp4',r:2.388,s:['fox0','fox1','fox2','fox3','fox4']},
 {id:'travel-websites',n:'Travel websites',c:'Inforisen',k:'SaaS explainer',t:'Why a travel agency needs a website, told in one minute.',bg:'#0b2a6b',fg:'#fff',v:'film/inforisen.mp4',r:.5625,s:['inf0','inf5','inf2','inf3','inf4'],at:[43,49.2,15.9,52,51],back:[2,0,1,3]},
 {id:'brand-objects',n:'Brand objects',c:'FoxMerit',k:'Logo animation',t:'The FoxMerit logo found in dials, keys and switches.',bg:'#f16333',fg:'#0c0c0c',v:'film/foxmerit.mp4',r:.5625,s:['l-dial','l-keys','l-switch','l-phone','l-rake']},
 {id:'pakistan-promo',n:'Pakistan promo',c:'SMMGen',k:'Product promo',t:'Every social platform in one place, in Urdu.',bg:'#5a1be0',fg:'#fff',s:['smm0','smm1','smm2','smm3','smm4']},
 {id:'fox-wings',n:'Fox wings',c:'FoxMerit',k:'Motion graphics',t:'The FoxMerit wings, cut from light and shadow.',bg:'#0c0c0c',fg:'#fff',s:['l-wings','l-front','l-glass','l-edge','l-gap']}];
const CATS=[['motion-graphics','Motion graphics','Logos, ads and titles','l-wings',[2,4],'d wd'],['saas-explainer','SaaS explainer','Your product, made clear','inf3',[1],''],['ai-film','AI film','Scenes you cannot shoot','fox0',[0],'d wd'],['product-promo','Ad promo','Made to be shared','smm0',[3],''],['logo-animation','Logo animation','A mark that moves','l-dial',[2,4],'d wd'],['talking-head','Talking head','Cut, sound, graphics','talk',null,'']];
const SHOTS=Array.from({length:25},(_,i)=>({f:i%5,src:FILMS[i%5].s[(i/5)|0]})),N=25;

/* ---- page text ---- */
$('#names').innerHTML=FILMS.map(f=>`<li><button>${f.n}</button><small>${f.k}, ${f.c}</small></li>`).join('');
$('#cats').innerHTML=CATS.map(c=>`<li><button>${c[1]}</button></li>`).join('');
const cards=[0,1].flatMap(()=>CATS.map((c,i)=>{const b=document.createElement('button');b.className='ct '+c[5];b.dataset.cur='Open';b.setAttribute('aria-label',c[1]);b.innerHTML=`<span><b>${c[1]}</b>${c[2]}</span><img loading="lazy" src="s/${c[3]}.webp" alt="">`;b.onclick=()=>go('films-'+c[0],b.getBoundingClientRect(),b,{img:`s/${c[3]}.webp`});$('#hub').append(b);return b}));

/* ---- phone: swipe rows ---- */
const mwc=FILMS.map(f=>{const b=document.createElement('button');b.className='mc';b.innerHTML=`<img loading="lazy" src="s/${f.s[0]}.webp" alt=""><span><b>${f.n}</b>${f.k}, ${f.c}</span>`;b.onclick=()=>go('work-'+f.id,b.getBoundingClientRect(),b,{img:`s/${f.s[0]}.webp`});$('#mw').append(b);return b});
const dots=(id,n)=>{const e=$(id);e.innerHTML='<i></i>'.repeat(n);const k=[...e.children];let l=-1;return i=>{if(i!==l){l=i;k.forEach((x,j)=>x.classList.toggle('on',j==i))}}};
const DOT=[dots('#d1',FILMS.length),dots('#d2',CATS.length)];
/* cards tilt and sink as they leave the middle */
const swipe=(row,list,set,arc)=>{const m=innerWidth/2,at=row.scrollLeft+m*9;if(row.at===at&&row.n>2)return;row.n=row.at===at?(row.n|0)+1:0;row.at=at;let best=9,bi=0;const x=list.map(e=>e.offsetLeft+e.offsetWidth/2-row.scrollLeft);list.forEach((e,i)=>{const d=clamp((x[i]-m)/e.offsetWidth,-1.5,1.5),q=Math.abs(d);if(q<best)best=q,bi=i;e.style.transform=calm?'':arc?`translateY(${q*q*26}px) rotate(${d*7}deg)`:`perspective(900px) rotateY(${d*-12}deg) scale(${1-q*.05})`});set(bi)};

/* ---- smooth scroll ---- */
const lenis=calm?null:new Lenis({lerp:.09,wheelMultiplier:.95,smoothWheel:true});
if(lenis){lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
const to=y=>lenis?lenis.scrollTo(y,{duration:1.5}):scrollTo(0,typeof y=='number'?y:y.getBoundingClientRect().top+scrollY);
$$('a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();to($(a.getAttribute('href')))});
const prog=el=>{const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))},jump=(el,p)=>to(el.offsetTop+p*(el.offsetHeight-innerHeight));
const E={};for(const i of['top','showreel','work','films','room','plan','team','end'])E[i]=document.getElementById(i);

/* ---- 3D film cards ---- */
let gl=null;try{gl=new T.WebGLRenderer({canvas:$('#gl'),alpha:true,antialias:true,powerPreference:'high-performance'})}catch(e){document.body.classList.add('nogl')}
const H=6.306,scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,60),world=new T.Group(),fog=new T.Color('#f4f4f5'),geo=new T.PlaneGeometry(1,1,24,1),ray=new T.Raycaster(),loader=new T.TextureLoader(),tex={};scene.add(world);
const texOf=n=>tex[n]||(tex[n]=loader.load(`s/${n}.webp`,t=>{t.userData.ar=t.image.width/t.image.height;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter}));
const VS=`uniform vec2 sz;uniform float k;varying vec2 v;void main(){v=uv;float x=position.x*sz.x,a=x*k;vec3 p=abs(k)<.001?vec3(x,position.y*sz.y,0.):vec3(sin(a)/k,position.y*sz.y,(cos(a)-1.)/k);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FS=`uniform sampler2D m;uniform vec2 sz;uniform float al,fg,rf;uniform vec2 sh;uniform vec3 fc;varying vec2 v;void main(){vec2 u=v;if(!gl_FrontFacing)u.x=1.-u.x;vec2 q=abs((v-.5)*sz)-sz*.5+.075;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.075,w=fwidth(d);float a=1.-smoothstep(-w,w,d);vec3 c=vec3(texture2D(m,u+sh).r,texture2D(m,u).g,texture2D(m,u-sh).b);c=mix(c,fc,fg);if(rf>.5)a*=.28*pow(v.y*0.+(1.-v.y)*0.+smoothstep(.75,0.,1.-(1.-v.y)*1.),1.);a*=al;if(a<.004)discard;gl_FragColor=vec4(c,a);}`;
const mk=rf=>{const m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,side:T.DoubleSide,depthWrite:!rf,uniforms:{m:{value:null},sz:{value:new T.Vector2(1,1)},k:{value:0},al:{value:0},fg:{value:0},rf:{value:rf},sh:{value:new T.Vector2()},fc:{value:fog}}}));m.rotation.order='ZYX';world.add(m);return m};
const M=gl?SHOTS.map((s,i)=>Object.assign(mk(0),{i})):[],RF=gl?SHOTS.map(()=>mk(1)):[];
/* pictures of the 3D cards wait until the page itself is ready; on phones until the first scroll */
const warm=()=>{if(gl&&!warm.on){warm.on=1;SHOTS.forEach(s=>texOf(s.src))}};if(LOW)addEventListener('scroll',warm,{once:true,passive:true});else if(document.readyState=='complete')setTimeout(warm,600);else addEventListener('load',()=>setTimeout(warm,600));
/* hand the film pictures to the graphics chip one by one while nothing happens, so the first opening does not stutter */
if(gl){const q=[...new Set(SHOTS.map(s=>s.src))],t=setInterval(()=>{if(FX.s!='idle'||pageOpen||wall)return;const i=q.findIndex(n=>tex[n]&&tex[n].image&&tex[n].image.width);if(i>=0)gl.initTexture(tex[q.splice(i,1)[0]]);if(!q.length)clearInterval(t)},LOW?700:130)}
const ALL=M.concat(RF);
let W=10,vh=1,mob=false;
/* touch browsers hide and show their address bar while you scroll: keep the tallest height, so the drawing is not rebuilt each time */
let sw0=0;function size(force){const same=innerWidth===sw0;if(force!==true&&LOW&&same&&innerHeight<=vh)return;vh=same&&LOW?Math.max(vh,innerHeight):innerHeight;sw0=innerWidth;W=H*innerWidth/vh;mob=tall();if(!gl)return;const c=$('#gl').style;c.width=innerWidth+'px';c.height=vh+'px';gl.setPixelRatio(Math.min(devicePixelRatio,LOW?1.35:1.75));gl.setSize(innerWidth,vh,false);cam.aspect=innerWidth/vh}
addEventListener('resize',size);size();
const lens=f=>{cam.fov=f;cam.position.z=H/2/Math.tan(f*Math.PI/360);cam.updateProjectionMatrix()};
const wrap=(d,n)=>mod(d+n/2,n)-n/2,area=(t,A)=>{const r=t.userData.ar||1.6,w=Math.sqrt(A*r);return[w,w/r]};
function put(m,t,x,y,z,ry,rz,w,h,k,al,fg){m.material.uniforms.m.value=t;m.position.set(x,y,z);m.rotation.set(0,ry,rz);const u=m.material.uniforms;u.sz.value.set(w,h);m.scale.set(1,1,1);u.k.value=k;u.al.value=al;u.fg.value=fg;m.visible=al>.004&&!!t.image;m.userData={w,h}}
const mo={x:0,y:0};
let clock=0,vel=0,near=0,hot=-1;
function helix(c,o){fog.set(o.bg);world.rotation.z=o.tilt;world.scale.setScalar(o.s);world.position.set(o.x,o.y,0);let best=9;
 M.forEach((m,i)=>{const d=wrap(i-c,N),t=texOf(SHOTS[i].src),a=d*1.04,R=1.45,[w,h]=area(t,1.25);let x=Math.sin(a)*R,y=-d*.37,z=Math.cos(a)*R-R,ry=a,rz=0,k=1/R,al=clamp((N/2-Math.abs(d))*.8);
  if(o.q<1){const e=sm(clamp(o.q*1.5-(i/N)*.5)),b=i/N*6.283+clock*.35,r=(1.5+(i%3)*.75)*o.r*(mob?.8:1.15);x=mix(Math.cos(b)*r*1.25,x,e);y=mix(Math.sin(b)*r,y,e);z=mix((i%4)*.3-.4,z,e);ry=mix(Math.sin(b*2+clock)*.7,ry,e);rz=mix((b+1.57)*.35,0,e);k=mix(.25,k,e);al=mix(o.a,al*o.a,e)}
  const back=clamp((1-Math.cos(a))*.5);put(m,t,x,y,z,ry,rz,w*(o.q<1?mix(.55,1,sm(o.q)):1),h*(o.q<1?mix(.55,1,sm(o.q)):1),k,al*o.al,back*.72*sm(clamp(o.q)));RF[i].visible=false;if(Math.abs(d)<best){best=Math.abs(d);near=i}})}
function ribbon(y){lens(35);fog.set('#0a0a0a');world.rotation.z=-.05;world.scale.setScalar(mob?.72:1.12);world.position.set(0,y,0);const g=.5;
 M.forEach((m,i)=>{RF[i].visible=false;const x=wrap(i-clock*.55,N)*g,t=texOf(SHOTS[i].src),w=1.05,h=1.75,q=Math.sin(x*.75+clock*.5),tw=Math.sin(x*.42-clock*.35);const r=t.userData.ar||1.6,[W2,H2]=area(t,1.7);
  put(m,t,x,q*.32,-.3*q,(mob?.5:.86)+tw*(mob?.4:.5),tw*.6,W2,H2,.25,clamp((N/2*g-Math.abs(x))*2),0)})}
let wall=null;
function wallScene(){const o=wall;lens(66);fog.set('#f16333');world.rotation.z=0;world.scale.setScalar(1);world.position.set(0,.45,0);const R=4.8,rows=2,st=(o.w+.2)/R,cols=(N-1)/rows,full=cols*st;
 M.forEach((m,i)=>{RF[i].visible=false;if(i>=N-1){m.visible=false;return}const col=(i/rows)|0,row=i%rows,t=texOf(o.s[(col+row*2)%o.s.length].src),th=wrap(col*st+o.a+row*st*.5,full),h=o.h,w=h*(t.userData.ar||1.6),inn=clamp(o.t*2.2-Math.abs(th)*.55-row*.15),e=1-Math.pow(1-inn,3);m.userData2=o.s[(col+row*2)%o.s.length];
  put(m,t,Math.sin(th)*R*(mob?.8:1),(row?-1:1)*(h/2+.09)-(1-e)*2.4,3-Math.cos(th)*R,-th,0,w,h,-1/R,Math.abs(th)<1.5?e:0,0)})}

/* ---- pointer ---- */
const ptr={x:.5,y:.5,sx:0,sy:0},cur=$('#cur');let label='';
addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.sx=e.clientX/innerWidth*2-1;ptr.sy=e.clientY/innerHeight*2-1},{passive:true});
const hit=(x,y)=>{if(!gl||pageOpen)return null;ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/vh*2),cam);M.forEach(m=>{const u=m.userData;if(u.w)m.scale.set(u.w,u.h,1)});world.updateMatrixWorld(true);const h=ray.intersectObjects(M.filter(m=>m.visible&&m.material.uniforms.al.value>.4))[0];M.forEach(m=>m.scale.set(1,1,1));return h&&h.object};
const rectOf=m=>{const p=m.getWorldPosition(new T.Vector3()).project(cam),d=cam.position.z-m.getWorldPosition(new T.Vector3()).z,s=vh/(2*Math.tan(cam.fov*Math.PI/360)*d)*world.scale.x,w=m.userData.w*s,h=m.userData.h*s,x=(p.x+1)/2*innerWidth,y=(1-p.y)/2*vh;return{left:x-w/2,top:y-h/2,right:x+w/2,bottom:y+h/2}};
let down=null;addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,a:wall?wall.ta:0};});
addEventListener('pointermove',e=>{if(down&&wall&&!pageOpen)wall.ta=down.a+(e.clientX-down.x)/innerWidth*1.9});
addEventListener('pointerup',e=>{const d=down;down=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||e.target.closest('button,a,form,.ap'))return;const m=hit(e.clientX,e.clientY);if(m)go('work-'+FILMS[(wall?m.userData2:SHOTS[m.i]).f].id,rectOf(m))});
if(fine&&!calm){
 $$('[data-mag]').forEach(b=>{b.onpointermove=e=>{const r=b.getBoundingClientRect();gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.25,y:(e.clientY-r.top-r.height/2)*.3,duration:.5})};b.onpointerleave=()=>gsap.to(b,{x:0,y:0,duration:.9,ease:'elastic.out(1,.45)'})})}
/* one orange dot follows the mouse. In the opening it is drawn twice: blue behind the fox and a true negative on top, so it reads orange on white and flips the colours of the fox */
const und=$('.und'),dot={x:0,y:0,s:0,on:0};if(fine)addEventListener('pointermove',e=>{if(!dot.on){dot.x=e.clientX;dot.y=e.clientY}dot.on=1},{passive:true});document.documentElement.addEventListener('pointerleave',()=>dot.on=0);
const say=(t,s,neg,dt)=>{if(!fine)return;neg=neg&&dot.s>.16;if(t!==label){if(t)cur.textContent=t;cur.classList.toggle('say',!!t);label=t}cur.classList.toggle('neg',neg);const k=calm?1:1-Math.exp(-dt*16),q=1-Math.exp(-dt*(s>dot.s?9:13));dot.x+=(ptr.x-dot.x)*k;dot.y+=(ptr.y-dot.y)*k;dot.s+=((dot.on?s:0)-dot.s)*q;const m=`translate3d(${dot.x}px,${dot.y}px,0) scale(${dot.s<.004?0:dot.s})`;cur.style.transform=m;und.style.transform=neg?m:'scale(0)'};

/* ---- pages: opened by the address, so Back works ---- */
let from=null,pageOpen=false;const page=$('#page'),wEl=$('#wall');
const go=(h,r,el,o={})=>{from={r,el,c:el?Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||28,r.height/2):28,...o};location.hash=h};
/* the tapped button or card itself grows into the page, its name flies up to be the headline, and all of it goes back on close.
   Width leads, height follows, so the glass stretches like a drop. One g.x / g.y pair draws everything, so it can turn round half way. */
const SP=t=>(1-(1+7*t)*Math.exp(-7*t))/(1-8*Math.exp(-7)),PEARL='linear-gradient(135deg,#fff,#ffeadf 48%,#fff)';
function grower(el){const g={x:0,y:0,clip:''},veil=document.createElement('div');veil.className='veil';veil.innerHTML='<img alt="">';const im=$('img',veil);let src=null,R=null,h=null,fly=null;el.append(veil);
 const seen=r=>r.width>2&&r.bottom>0&&r.top<vh&&r.right>0&&r.left<innerWidth;
 const start=()=>{const e=src&&src.el&&src.el.isConnected?src.el.getBoundingClientRect():null,r=e&&seen(e)?e:src&&src.r;R=r?{l:r.left,t:r.top,r:innerWidth-r.right,b:vh-r.bottom,c:src.c}:{l:0,t:vh,r:0,b:0,c:28}};
 const aim=()=>{fly=null;const b=src&&src.el&&$('b',src.el);if(!b||!h)return;const q=b.getBoundingClientRect();if(q.width<2)return;h.style.transform='none';const o=document.createRange();o.selectNodeContents(h);const t=o.getBoundingClientRect(),k=h.getBoundingClientRect();
  fly={s:parseFloat(getComputedStyle(b).fontSize)/parseFloat(getComputedStyle(h).fontSize),x0:q.left+q.width/2,y0:q.top+q.height/2,x1:t.left+t.width/2,y1:t.top+t.height/2,l:k.left,t:k.top};fly.cx=fly.x1-fly.l;fly.cy=fly.y1-fly.t};
 const draw=()=>{const x=1-g.x,y=1-g.y,f=Math.min(g.x,g.y),l=R.l*x,r=R.r*x,t=R.t*y,b=R.b*y;g.clip=f>.9995?'':`inset(${t.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${(R.c*(1-f)+46*Math.sin(Math.PI*clamp(f))).toFixed(1)}px)`;el.style.clipPath=g.clip||'none';
  if(src&&src.img&&im.naturalWidth){const w=innerWidth-l-r,q=vh-t-b,z=Math.max(w/im.naturalWidth,q/im.naturalHeight);im.style.transform=`translate(${l+w/2-im.naturalWidth*z/2}px,${t+q/2-im.naturalHeight*z/2}px) scale(${z})`}
  if(fly){const z=mix(fly.s,1,(g.x+g.y)/2);h.style.transform=f>.9995?'':`translate(${mix(fly.x0,fly.x1,g.x)-fly.l-fly.cx*z}px,${mix(fly.y0,fly.y1,g.y)-fly.t-fly.cy*z}px) scale(${z})`}};
 const stop=()=>gsap.killTweensOf([g,veil,el,h,$('.x',el)].filter(Boolean));
 g.open=(from,fg)=>{stop();src=from;h=$('h2',el);h.style.transform='';if(calm){el.style.clipPath='none';el.style.opacity=1;veil.style.opacity=0;return false}
  g.x=g.y=0;start();aim();const pic=src&&src.img;im.style.display=pic?'':'none';if(pic)im.src=pic;veil.style.background=pic?'none':src&&src.v||'none';veil.style.opacity=1;draw();
  gsap.fromTo(el,{opacity:src?0:1},{opacity:1,duration:.09,ease:'none'});gsap.to(g,{x:1,duration:.86,ease:SP});gsap.to(g,{y:1,duration:1.02,delay:.05,ease:SP,onUpdate:draw,onComplete:draw});gsap.to(veil,{opacity:0,duration:.5,delay:pic?.24:.1,ease:'sine.inOut'});gsap.fromTo($('.x',el),{opacity:0},{opacity:1,duration:.4,delay:.45});
  if(fly)gsap.fromTo(h,{color:pic?'#fff':'#0c0c0c'},{color:fg,duration:.4,delay:.12,ease:'sine.inOut'});return !!fly};
 g.close=done=>{stop();if(calm){done();return}start();aim();draw();if(src){gsap.to(veil,{opacity:1,duration:.3,delay:.04,ease:'sine.inOut'});if(fly)gsap.to(h,{color:src.img?'#fff':'#0c0c0c',duration:.28})}gsap.to($('.x',el),{opacity:0,duration:.12});
  gsap.to(g,{y:0,duration:.72,ease:SP,onUpdate:draw});gsap.to(g,{x:0,duration:.8,delay:.05,ease:SP,onUpdate:draw,onComplete:()=>{el.style.opacity=0;done();el.style.opacity=''}});if(src)gsap.to(el,{opacity:0,duration:.14,delay:.7,ease:'none'})};
 addEventListener('resize',()=>{if(g.clip&&R)draw()});return g}
const pG=grower(page),wG=grower(wEl);
/* films with sound: add snd:1 to the film above.
   the stage: the film is a slab standing in a lit room, moments of it stand behind. A moment jumps the film there, or comes to the front when there is no film. */
const RT=n=>/^(inf|smm)/.test(n)?.563:n[0]=='f'?1.667:n=='talk'?.6:n[0]=='o'?1:1.6,IC={play:'<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z"/>',pause:'<rect x="6" y="5" width="4.4" height="14" rx="1.4"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.4"/>',on:'<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.4a7.9 7.9 0 0 1 0 11.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',off:'<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path d="m15.4 9.6 4.8 4.8m0-4.8-4.8 4.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',full:'<path d="M5 9.4V5h4.4M14.6 5H19v4.4M19 14.6V19h-4.4M9.4 19H5v-4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'},svg=k=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`,mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const TALL=[[-.8,.02,-170,24],[.8,-.03,-200,-24],[-1.4,-.03,-400,32],[1.42,.03,-430,-32]],WIDE=[[.33,-.66,-170,-9],[-.3,.7,-150,9],[-.36,-.62,-360,12],[.4,.66,-330,-12]];
let stop3=null;
function stageHTML(f){const r=f.r||RT(f.s[0]),b=f.v?(f.back||[0,1,2,3]).filter(i=>f.s[i]):f.s.slice(1,5).map((_,i)=>i+1),P=r<1?TALL:WIDE;
 return `<div class="stg ${r<1?'tl':'wd'}" style="--r:${r}">${f.v?'<canvas class="amb" width="16" height="16"></canvas>':`<img class="amb" src="s/${f.s[0]}.webp" alt="">`}<div class="rm"><i class="fl"></i>${b.map((i,k)=>{const q=RT(f.s[i]),p=P[k],w=r<1?(q<1?.84:1.06):(q<1?.26:.46);return `<button class="mo3" data-i="${i}" aria-label="${f.at?'Go to '+mmss(f.at[i]):f.v?'Picture from the film':'Show this picture'}" ${f.v&&!f.at?'tabindex="-1"':''} style="--x:${p[0]};--y:${p[1]};--z:${p[2]}px;--a:${p[3]}deg;--w:${w};--q:${q}"><img src="s/${f.s[i]}.webp" alt=""></button>`}).join('')}<div class="slab"><i></i><i></i><i></i>${f.v?`<video src="${f.v}" playsinline loop></video>`:`<img class="big" src="s/${f.s[0]}.webp" alt="">`}<u></u></div></div>${f.v?`<div class="ctl"><button data-k="play" aria-label="Play">${svg('play')}</button><input type="range" min="0" max="1000" value="0" step="1" aria-label="Place in the film"><span>0:00</span>${!f.snd?'':`<button data-k="snd" aria-label="Sound">${svg('on')}</button>`}<button data-k="full" aria-label="Full screen">${svg('full')}</button></div>`:''}</div>`}
function stage3(f){const S=$('.stg',page),rm=$('.rm',S),v=$('video',S),am=$('.amb',S),dead=[];let x=0,y=0,tx=0,ty=0,n=0,drag=false;const on=(e,t,h)=>{e.addEventListener(t,h);dead.push(()=>e.removeEventListener(t,h))};
 if(fine&&!calm)on(page,'pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/vh*2-1});
 const cx=v&&fine&&am.getContext('2d'),R=v&&$('input',S),T=v&&$('.ctl span',S),pb=v&&$('[data-k=play]',S);let last='';
 const tick=()=>{if(fine&&!calm){x+=(tx-x)*.07;y+=(ty-y)*.07;if(Math.abs(tx-x)+Math.abs(ty-y)>.002)rm.style.transform=`rotateX(${(-y*3.2).toFixed(3)}deg) rotateY(${(-6+x*6.5).toFixed(3)}deg)`}
  if(!v||n++%6)return;if(cx&&v.readyState>1&&(!v.paused||n<90))cx.drawImage(v,0,0,16,16);if(v.duration){const s=mmss(v.currentTime)+' / '+mmss(v.duration);if(s!=last)T.textContent=last=s;if(!drag){const q=v.currentTime/v.duration*1000;R.value=q;R.style.setProperty('--p',q/10+'%')}}};
 gsap.ticker.add(tick);dead.push(()=>gsap.ticker.remove(tick));
 if(v){const tg=()=>v.paused?v.play().catch(()=>{}):v.pause(),st=()=>{pb.innerHTML=svg(v.paused?'play':'pause');pb.setAttribute('aria-label',v.paused?'Play':'Pause');S.classList.toggle('ps',v.paused)};on(v,'play',st);on(v,'pause',st);v.onclick=pb.onclick=tg;st();
  R.oninput=()=>{drag=true;R.style.setProperty('--p',R.value/10+'%');if(v.duration)v.currentTime=R.value/1000*v.duration};R.onchange=()=>drag=false;
  const sb=$('[data-k=snd]',S);if(sb)sb.onclick=()=>{v.muted=!v.muted;sb.innerHTML=svg(v.muted?'off':'on');sb.setAttribute('aria-label',v.muted?'Sound on':'Sound off')};
  $('[data-k=full]',S).onclick=()=>document.fullscreenElement?document.exitFullscreen():v.requestFullscreen?v.requestFullscreen():v.webkitEnterFullscreen?.();v.play().catch(()=>{})}
 $$('.mo3',S).forEach(b=>b.onclick=()=>{const i=+b.dataset.i;rm.scrollTo({left:0,behavior:'smooth'});if(v){if(f.at){v.currentTime=f.at[i];v.play().catch(()=>{})}return}
  const big=$('.big',S),im=$('img',b),a=big.getAttribute('src');big.src=im.getAttribute('src');im.src=a;if(!calm)gsap.fromTo(big,{scale:1.06},{scale:1,duration:.7,ease:'expo.out'})});
 stop3=()=>{dead.forEach(d=>d());stop3=null}}
function openPage(f){stop3?.();pageOpen=true;gsap.killTweensOf($$('.in *',page));page.hidden=false;page.scrollTop=0;page.style.setProperty('--bg',f.bg);page.style.background=f.bg;page.style.color=f.fg;page.classList.toggle('lt',f.bg=='#fff');
 $('.in',page).innerHTML=`<div class="tx"><h2>${f.n}</h2><p>${f.t}</p><b>${f.k}, ${f.c}</b></div>${stageHTML(f)}`;$('.in',page).className='in '+((f.r||RT(f.s[0]))<1?'':'wide');stage3(f);
 const flew=pG.open(from,f.fg);if(calm)return;
 if(!flew){const sp=SplitText.create($('h2',page),{type:'lines',mask:'lines'});gsap.from(sp.lines,{yPercent:110,duration:1.1,stagger:.08,delay:.3,ease:'expo.out'})}gsap.from([$('p',page),$('.in b',page)],{opacity:0,y:24,duration:.8,stagger:.08,delay:.42,ease:'power3.out'});
 gsap.from($('.stg',page),{y:90,opacity:0,duration:1,delay:.3,ease:'expo.out'});const m=$$('.mo3',page);if(!tall()&&m.length)gsap.fromTo(m,{'--f':0},{'--f':1,duration:1.5,delay:.5,stagger:.09,ease:'expo.out'})}
function closePage(){if(!pageOpen)return;pageOpen=false;stop3?.();const v=$('video',page);if(v)v.pause();const c=$$('.in p,.in b,.stg',page);gsap.killTweensOf(c);if(!calm)gsap.to(c,{opacity:0,duration:.16});pG.close(()=>{page.hidden=true;$('.in',page).innerHTML=''})}
const wallOn=()=>!!wall&&!wall.out;
function openWall(c){const s=SHOTS.filter(s=>c[4].includes(s.f)),tall=c[4][0]==1||c[4][0]==3,h=tall?2.1:1.45;if(wall)gsap.killTweensOf(wall);wall={s,a:.6,ta:0,t:calm?1:0,h,w:tall?h*.563:h*1.6};$('h2',wEl).textContent=c[1];wEl.hidden=false;document.body.classList.add('wl');
 wG.open(from,'#0c0c0c');if(!calm)gsap.to(wall,{t:1,duration:1.6,delay:.22,ease:'power2.out'})}
function closeWall(){if(!wallOn())return;const w=wall;w.out=1;w.o=1;if(!calm)gsap.to(w,{o:0,duration:.2,ease:'sine.out'});wG.close(()=>{if(wall!==w)return;gsap.killTweensOf(w);wall=null;wEl.hidden=true;document.body.classList.remove('wl')})}
const X={'films-documentary':{n:'Documentary',k:'Real stories',c:'FoxMerit',t:'Interviews, real places and one honest story. Our first documentary will be shown here.',bg:'#f16333',fg:'#0c0c0c',s:['o1']},'films-video-writing':{n:'Video writing',k:'Scripts',c:'FoxMerit',t:'The words behind the film: hook, script and scene plan. Our first scripts will be shown here.',bg:'#0c0c0c',fg:'#fff',s:['o0']}};
let last='';function route(){const h=location.hash.slice(1),f=FILMS.find(f=>'work-'+f.id==h),c=CATS.find(c=>'films-'+c[0]==h);
 if(c&&c[4]){closePage();if(!wallOn())openWall(c)}else if(X[h]){closePage();closeWall();openPage(X[h])}else if(c){closePage();openPage({n:'Talking head',k:'Video editing',c:'FoxMerit',t:'Clean cuts, clear sound and graphics that help the story.',bg:'#fff',fg:'#0c0c0c',s:['talk']})}
 else if(f){if(!last.startsWith('films-'))closeWall();openPage(f)}else if(h=='play'){openPage({n:'Showreel',k:'Stand-in cut',c:'FoxMerit Creatives',t:'The final showreel is being made now. This short cut holds its place.',bg:'#0c0c0c',fg:'#fff',v:'film/showreel.mp4?v=5',r:1.778,s:[]},1)}else{closePage();closeWall()}
 const o=pageOpen||wallOn();document.body.classList.toggle('ov',o);lenis&&(o?lenis.stop():lenis.start());document.documentElement.style.overflow=o?'hidden':'';from=null;last=h}
addEventListener('hashchange',route);$$('.x').forEach(b=>b.onclick=()=>{location.hash=pageOpen&&wall&&last.startsWith('work-')?'films-'+CATS.find(c=>c[1]==$('h2',wEl).textContent)[0]:'home'});addEventListener('keydown',e=>{if(e.key=='Escape'&&(pageOpen||wallOn()))$('.x',pageOpen?page:wEl).click();if(wall&&!pageOpen&&/Arrow(L|R)/.test(e.key))wall.ta+=e.key=='ArrowLeft'?.4:-.4});
page.setAttribute('data-lenis-prevent','');$$('[data-play]').forEach(b=>b.onclick=()=>go('play',b.getBoundingClientRect()));
/* ---- our contact details: fill in here ---- */
const CONTACT={whatsapp:'+880 1725 772710',phone:'',email:'sadikraihan12@gmail.com'};/* numbers with country code, for example +880 1XXX XXXXXX */
const dig=s=>s.replace(/\D/g,''),ready=!!(CONTACT.whatsapp||CONTACT.email);
if(ready){$('.snd [value=wa]').hidden=!CONTACT.whatsapp;$('.snd [value=em]').hidden=!CONTACT.email}
{const k=$('#ctc'),ln=(t,u)=>{const e=document.createElement('a');e.href=u;e.textContent=t;k.append(e);k.hidden=false},n=CONTACT.phone||CONTACT.whatsapp;if(n)ln(n,'tel:+'+dig(n));if(CONTACT.email)ln(CONTACT.email,'mailto:'+CONTACT.email)}
$('form').onsubmit=e=>{e.preventDefault();if(!ready){$('#msg').textContent='This is a test version, so nothing was sent.';return}
 const plan=$('#fp').hidden?'':$('#fp').textContent,t=['Hello FoxMerit Creatives, I want to start a project.','Name: '+$('#nm').value.trim(),'Contact: '+$('#em').value.trim(),plan].filter(Boolean).join('\n'),wa=CONTACT.whatsapp&&(e.submitter?e.submitter.value!='em':true);
 const u=wa?`https://wa.me/${dig(CONTACT.whatsapp)}?text=${encodeURIComponent(t)}`:`mailto:${CONTACT.email}?subject=${encodeURIComponent('New project')}&body=${encodeURIComponent(t.replace(/\n/g,'\r\n'))}`;
 if(wa)window.open(u,'_blank','noopener');else location.href=u;$('#msg').textContent=wa?'WhatsApp is opening. Press send there to finish.':'Your email app is opening. Press send there to finish.'};

/* ---- lists ---- */
const LAPS=4;$$('#names button').forEach((b,i)=>b.onclick=()=>{const c=prog(E.work)*LAPS,o=i+5*Math.round((c-i)/5);const t=clamp(o<0?o+5:o>LAPS?o-5:o,0,LAPS);Math.abs(c-t)<.4?go('work-'+FILMS[i].id):jump(E.work,t/LAPS)});
$$('#cats button').forEach((b,i)=>b.onclick=()=>{const c=prog(E.films)*(CATS.length-1);Math.abs(c-i)<.3?cards[i].click():jump(E.films,i/(CATS.length-1))});
const nm=$$('#names li'),cl=$$('#cats li'),ob=$$('#obs img'),bgi=$('#films .bg'),st=$$('#steps li'),ap=$('.ap'),vid=$('.ap video'),sw=$$('.sw span'),nav=$$('nav a'),mark=(l,i)=>{if(l.i!==i){l.i=i;l.forEach((e,j)=>e.classList.toggle('on',i==j))}};

/* the showreel film is fetched only when it comes near */
new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();vid.src=`film/showreel${LOW?'-s':''}.mp4?v=6`}},{rootMargin:'70% 0px'}).observe(E.showreel);if(fine)$('.tip').textContent='Click a film to open it';
/* showreel frame: starts exactly in the gap between the two words, ends as big as the screen allows, always 16:9 */
const RL={},reel=()=>{RL.w=ap.offsetWidth;const m=tall(),l=sw[0].offsetLeft+sw[0].offsetWidth,q=sw[1].offsetLeft;RL.w0=m?innerWidth*.66:Math.max((q-l)*.86,innerWidth*.16);RL.x0=m?0:(l+q)/2-innerWidth/2;return RL};
addEventListener('resize',()=>RL.w=0);document.fonts.ready.then(()=>RL.w=0);
/* real glass: the edge of each button bends what is behind it. Only Chrome and Edge draw this; others keep the plain glass */
const bend=()=>{if(!('chrome' in window)||LOW||tall())return;const e=$('.pc'),w=e.offsetWidth,h=e.offsetHeight;if(!w||bend.k==w+'x'+h)return;bend.k=w+'x'+h;const R=h*.34,B=h*.36,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=x+.5-w/2,py=y+.5-h/2,qx=Math.abs(px)-w/2+R,qy=Math.abs(py)-h/2+R,mx=Math.max(qx,0),my=Math.max(qy,0),D=R-Math.hypot(mx,my)-Math.min(Math.max(qx,qy),0);let nx,ny;if(qx>0&&qy>0){const n=Math.hypot(qx,qy)||1;nx=qx/n;ny=qy/n}else if(qx>qy){nx=1;ny=0}else{nx=0;ny=1}const f=Math.pow(clamp(1-D/B),2.2),i=(y*w+x)*4;d.data[i]=128-Math.sign(px)*nx*f*127;d.data[i+1]=128-Math.sign(py)*ny*f*127;d.data[i+2]=128;d.data[i+3]=255}
 g.putImageData(d,0,0);let s=$('#bend');if(!s){s=document.createElement('div');s.id='bend';s.style.cssText='position:absolute;width:0;height:0;overflow:hidden';document.body.append(s)}
 s.innerHTML=`<svg width="0" height="0"><filter id="lens" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${h*.9}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;document.body.classList.add('lens')};

/* ---- the fox: sits on his phone, stands up when clicked ---- */
const FX={s:'idle',t:0,z:0,tap:0,want:false},fb=$('#fxb'),pcs=$$('.pc'),ZOOM_AT=.3;
$('#mk2').setAttribute('d',MARK);if(!fine)$('.hint').textContent='Tap the fox';
/* three short clips, each played from its own start. The last picture stays until the next clip has one ready, then they blend. */
const FPS=LOW?30:60;/* phones get lighter clips and lighter drawing */
const V={};let cur3=null,turn=0;const nap=v=>{v.pause();if(v.currentTime)v.currentTime=0};
if(!calm)for(const n of['idle','up','down']){const v=V[n]=document.createElement('video');v.muted=v.playsInline=v.hidden=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='auto';v.loop=n=='idle';$('#top').append(v)}
/* one after the other, in the order they are needed, so the page itself shows first */
(async()=>{for(const n in V){const v=V[n],u=`film/fox-${n}${LOW?'-s':''}.mp4?v=7`;try{const r=await fetch(u);if(!r.ok)throw 0;v.src=URL.createObjectURL(await r.blob())}catch(e){v.src=u}}})();
const has=n=>!!(V[n]&&V[n].src);
const roll=n=>{const v=V[n];if(v===cur3)return;cur3=v;turn=1;for(const k in V)if(V[k]!==v)V[k].pause();if(v.currentTime)v.currentTime=0;v.playbackRate=n=='down'?1.25:1;v.play().catch(()=>{})};
/* phones only let a film start after a real tap: the first tap unlocks all three */
addEventListener('click',()=>{for(const k in V){const v=V[k];if(v!==cur3&&v.src&&!v.ul){v.ul=1;v.play().then(()=>{if(v!==cur3)nap(v)}).catch(()=>{})}}},{capture:true});
const pg=(()=>{if(calm)return null;const cv=$('#fxc');if(LOW){cv.width=1080;cv.height=1440}else{cv.width=1920;cv.height=2560}const g=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true});if(!g)return null;const S=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},p=g.createProgram();g.attachShader(p,S(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
 g.attachShader(p,S(g.FRAGMENT_SHADER,'precision highp float;uniform sampler2D A,B;uniform float m;varying vec2 v;const vec2 P=vec2('+(LOW?'1620.,1080.':'2496.,1664.')+');'+
 /* smooth outline first, then a steep step: a clean sharp edge at any size */
 'float al(sampler2D t,vec2 u){vec2 p=u*P-.5,f=fract(p);p-=f;vec4 x=vec4(p.x-.5,p.x+1.5,p.y-.5,p.y+1.5);vec2 g=1.-f,f2=f*f,g2=g*g,w0=g2*g/6.,w1=2./3.-.5*f2*(2.-f),w2=2./3.-.5*g2*(2.-g),w3=f2*f/6.;vec2 s0=w0+w1,s1=w2+w3,o0=(p-.5+w1/s0),o1=(p+1.5+w3/s1);o0.x=max(o0.x,P.x*.5+2.);o1.x=max(o1.x,P.x*.5+2.);'+
 'return (texture2D(t,vec2(o0.x,o0.y)/P).g*s0.x+texture2D(t,vec2(o1.x,o0.y)/P).g*s1.x)*s0.y+(texture2D(t,vec2(o0.x,o1.y)/P).g*s0.x+texture2D(t,vec2(o1.x,o1.y)/P).g*s1.x)*s1.y;}'+
 'vec3 px(sampler2D t,vec2 u){return texture2D(t,vec2(min(u.x,.4992),u.y)).rgb;}'+
 (LOW?'vec4 pic(sampler2D t){float a=smoothstep(.18,.8,texture2D(t,vec2(max(.5+v.x*.5,.5008),v.y)).g);return vec4(px(t,vec2(v.x*.5,v.y))*a,a);}':'vec4 pic(sampler2D t){vec2 u=vec2(v.x*.5,v.y),d=1./P;vec3 c=px(t,u),s=px(t,u+vec2(d.x,0.))+px(t,u-vec2(d.x,0.))+px(t,u+vec2(0.,d.y))+px(t,u-vec2(0.,d.y));c=clamp(c+(c-s*.25)*.5,0.,1.);float a=smoothstep(.18,.8,al(t,vec2(.5+v.x*.5,v.y)));return vec4(c*a,a);}')+
 'void main(){vec4 b=pic(B);gl_FragColor=m<1.?mix(pic(A),b,m):b;}'));
 g.bindAttribLocation(p,0,'a');g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 const tx=[0,1].map(()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[k,x]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,x);return t}),uA=g.getUniformLocation(p,'A'),uB=g.getUniformLocation(p,'B'),uM=g.getUniformLocation(p,'m');
 let now=0,k0=-1,m=1;cv.addEventListener('webglcontextlost',()=>{FX.on=0;FX.lost=1;$('.sit').style.visibility=''});
 return dt=>{const v=cur3;if(!v||FX.lost)return;let d=m<1;if(d)m=Math.min(1,m+dt/.2);
  if(v.readyState>=2&&!v.seeking){const k=Math.floor(v.currentTime*FPS+.5)+(v.ended?.5:0);/* only when the film has a new picture */
   if(turn||k!==k0){if(turn){turn=0;if(FX.on){now^=1;m=0}for(const n in V)if(V[n]!==v)nap(V[n])}k0=k;g.activeTexture(g.TEXTURE0+now);g.bindTexture(g.TEXTURE_2D,tx[now]);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,v);d=true}}
  if(!d||k0<0)return;g.uniform1i(uB,now);g.uniform1i(uA,now^1);g.uniform1f(uM,m*m*(3-2*m));g.drawArrays(g.TRIANGLE_STRIP,0,4);if(!FX.on){FX.on=1;$('.sit').style.visibility='hidden'}}})();
const small=()=>tall()||innerWidth<=innerHeight,spot=()=>{const f=$('#fx'),z=small()?3.05:3.4,w=f.offsetWidth,q=f.offsetHeight,L=f.offsetLeft-w/2,T=f.offsetTop,s=$('#pcs').style;s.setProperty('--pw',.1075*w*z+'px');s.setProperty('--ph',.165*q*z+'px');return{scale:z,x:innerWidth/2-(L+.34*w)-.001*w*z,y:innerHeight/2-(T+.34*q)-.001*q*z}};
const fromPhone=e=>{const p=$('#top').getBoundingClientRect(),r=e.getBoundingClientRect();return{x:innerWidth/2-(r.left+r.width/2),y:vh/2+p.top-(r.top+r.height/2)}};
/* camera: one long move made by hand. Zoom and travel each have their own speed curve (a soft hill: no jolt at the start, the top or the end).
   Zoom grows by equal steps for the eye; the travel to the phone starts later, so we stay with the fox while he stands up. */
const hill=(a,b)=>{const n=240,l=[0];for(let i=1;i<=n;i++){const x=(i-.5)/n;l.push(l[i-1]+Math.pow(x,a)*Math.pow(1-x,b))}return t=>{const x=clamp(t)*n,i=Math.min(n-1,x|0);return(l[i]+(l[i+1]-l[i])*(x-i))/l[n]}};
const CAM={z:0,v:0,X:0,Y:0},IN_Z=hill(2.4,2),IN_V=hill(4.4,2.6),OUT_Z=hill(1.5,2.2),OUT_V=hill(1.9,2.4),PEAK=hill(1.6,1.6);
const shot=()=>gsap.set('.cam',{scale:Math.exp(CAM.z),x:CAM.X*CAM.v,y:CAM.Y*CAM.v});
function fly(on,d){const s=on?spot():0,z=CAM.z,v=CAM.v,Z=on?Math.log(s.scale):0,V=on?1:0,q=on?IN_Z:OUT_Z,w=on?IN_V:OUT_V,k={t:0};if(on){CAM.X=s.x;CAM.Y=s.y}gsap.killTweensOf('.cam');CAM.tw?.kill();if(!d){CAM.z=Z;CAM.v=V;return shot()}
 CAM.tw=gsap.to(k,{t:1,duration:d,ease:'none',onUpdate(){CAM.z=z+(Z-z)*q(k.t);CAM.v=v+(V-v)*w(k.t);shot()}})}
const bar=(on,d=0)=>gsap.to('header',{yPercent:on?0:-140,autoAlpha:on?1:0,duration:calm?0:.9,delay:d,ease:on?'power3.out':'power2.inOut',overwrite:true});
const zoomIn=d=>{fly(1,d);gsap.to('h1 .a',{opacity:0,scale:1.35,duration:d*.8,ease:PEAK,overwrite:true});gsap.to('.cre,.hi,.hint',{autoAlpha:0,y:30,duration:d*.3,ease:'power2.in',overwrite:true});gsap.fromTo('.glow',{scale:.5},{opacity:.8,scale:1,duration:d,ease:PEAK,overwrite:true})};
const still=on=>$('.cam').classList.toggle('mv',!on);still(false);
function reveal(){bend();still(true);FX.s='open';fb.setAttribute('aria-expanded','true');const q=calm?0:1;
 gsap.killTweensOf(['.scr','.scr>*','.cam .up']);gsap.timeline().to('.scr',{opacity:1,duration:.5*q,ease:'sine.inOut'}).fromTo('.scr svg',{scale:.4,opacity:0},{scale:1,opacity:1,duration:.7*q,ease:'back.out(1.4)'},.2*q).fromTo('.scr b',{y:'30%',opacity:0},{y:0,opacity:1,duration:.7*q,ease:'expo.out'},.32*q);
 /* the still lies exactly on the last picture of the clip: blend slowly on top, then take the film away unseen */gsap.to('.cam .up',{opacity:1,duration:.5*q,ease:'sine.inOut'});gsap.to('#fxc',{opacity:0,duration:.15*q,delay:.5*q});gsap.set(pcs,{clearProps:'transform,opacity'});gsap.set('#pcs',{visibility:'visible'});
 const P=.85*q;/* camera lands, our name shows, then the choices glide out from the screen to its sides */
 pcs.forEach((e,i)=>{const f=fromPhone(e),w=P+[0,.07,.14,.21,.3][i]*q;gsap.fromTo(e,{x:f.x,y:f.y,scale:.3,opacity:0,rotationY:0,transformPerspective:900},{opacity:1,duration:.4*q,delay:w,ease:'sine.out'});gsap.fromTo(e,{rotationY:[34,-34,34,-34,0][i]},{rotationY:0,duration:1.25*q,delay:w,ease:'expo.out'});gsap.to(e,{x:0,y:0,scale:1,duration:1.25*q,delay:w,ease:'expo.out',onComplete:()=>gsap.set(e,{clearProps:'transform'})})});
 gsap.to('.scr>*',{opacity:.9,duration:.9*q,delay:P+.25*q,ease:'sine.inOut'})}
function stand(){if(FX.s!='idle')return;bar(0,.15);gsap.to('.hint',{autoAlpha:0,scale:.8,duration:.25,overwrite:true});if(calm||!pg||!FX.on||!has('up')){zoomIn(calm?0:.9);gsap.to('.sit',{opacity:0,duration:.3});$('#fxc').style.opacity=0;reveal();return}
 if(FX.br){FX.br.kill();FX.br=0;gsap.to('#fxc',{scaleY:1,duration:.3})}FX.s='up';FX.t=FX.z=0;roll('up')}
function sit(){if(FX.s!='open')return;fb.setAttribute('aria-expanded','false');FX.s='down';FX.t=0;bar(1,.75);const q=calm?0:1;
 pcs.forEach((e,i)=>{gsap.killTweensOf(e);const f=fromPhone(e),cx=gsap.getProperty(e,'x'),cy=gsap.getProperty(e,'y');gsap.to(e,{x:f.x+cx,y:f.y+cy,scale:.3,opacity:0,duration:.42*q,delay:(4-i)*.045*q,ease:'power3.in'})});
 gsap.killTweensOf(['.scr','.scr>*','.cam .up']);gsap.set('.cam .up',{opacity:1});gsap.delayedCall(.62*q,()=>{gsap.set('#pcs',{visibility:'hidden'});gsap.to('.scr',{opacity:0,duration:.2*q});fly(0,1.9*q);gsap.to('.glow',{opacity:0,scale:.6,duration:.9*q,overwrite:true});gsap.to('h1 .a',{opacity:1,scale:1,duration:1*q,ease:'power2.inOut',overwrite:true});gsap.to('.hint',{autoAlpha:1,y:0,scale:1,duration:.5*q,delay:3.4*q,overwrite:true});gsap.to('.cre,.hi',{autoAlpha:1,y:0,scale:1,duration:.8*q,delay:.5*q,ease:'power3.out',overwrite:true});
  if(calm||!pg||!FX.on||!has('down')){gsap.killTweensOf('#fxc');gsap.set('.cam .up',{opacity:0});gsap.set('.sit',{opacity:1});$('#fxc').style.opacity='';if(has('idle'))roll('idle');rest();return}
  roll('down');gsap.set('#fxc',{opacity:1});gsap.to('.cam .up',{opacity:0,duration:.3,ease:'sine.inOut',overwrite:true});gsap.delayedCall(.32,()=>FX.s=='down'&&still(false))})}
/* a tap in the middle of a move is kept and done as soon as the move lands; a quick double tap counts once */
const rest=()=>{FX.s='idle';if(FX.want){FX.want=false;stand()}};
fb.onclick=()=>{const n=performance.now();if(n-FX.tap<350)return;FX.tap=n;if(FX.s=='idle')stand();else if(FX.s=='open')sit();else{FX.want=!FX.want;$('#fx').animate?.({scale:['.98','1']},{duration:420,easing:'cubic-bezier(.3,1.6,.5,1)'})}};
addEventListener('keydown',e=>{if(e.key=='Escape'&&!pageOpen&&!wall)sit()});
pcs.forEach(e=>e.onclick=v=>{v.preventDefault();const h=e.getAttribute('href').slice(1);h.startsWith('films-')?go(h,e.getBoundingClientRect(),e,{v:e.matches(':hover')?'#f16333':PEARL}):to($('#'+h))});
/* runs every frame, also when the fox is off screen. Each move has a time limit, so it can never stay stuck */
function foxMove(dt){const v=cur3;FX.t+=dt;if(!v)return;if((FX.s=='up'||FX.s=='down')&&v.paused&&!v.ended&&(FX.n=(FX.n|0)+1)%20==0)v.play().catch(()=>{});
 if(FX.s=='up'){const t=v.ended?9:v.currentTime;if(!FX.z&&(t>=ZOOM_AT||FX.t>1.4)){FX.z=1;zoomIn(3.5)}if(t>=9||FX.t>4.6){reveal();if(FX.want){FX.want=false;gsap.delayedCall(1.3,sit)}}}
 else if(FX.s=='down'&&(v===V.down&&v.ended||FX.t>5.8))rest()}
function foxTick(r,dt){foxMove(dt);const live=r&&!pageOpen&&!wall&&!(LOW&&FX.s=='idle'&&r.bottom<vh*.4);if(!live){if(FX.br){FX.br.kill();FX.br=0}if(cur3&&!cur3.paused&&FX.s=='idle')cur3.pause();if(!r&&FX.s=='open')sit();return}
 const p=clamp(-r.top/vh);if(FX.s=='open'&&p>.22)sit();
 if(LOW&&FX.on&&FX.s=='idle'){if(cur3&&!cur3.paused)cur3.pause();if(!FX.br)FX.br=gsap.fromTo('#fxc',{scaleY:1},{scaleY:1.006,duration:1.7,ease:'sine.inOut',repeat:-1,yoyo:true})}/* phones: one still picture that breathes, no film running */
 if(FX.s=='idle'&&!calm&&!(LOW&&FX.on)){roll('idle');if(cur3.paused&&(FX.n=(FX.n|0)+1)%20==0)cur3.play().catch(()=>{})}
 if(pg)pg(dt)
 $('#fx').style.transform=`translate3d(calc(-50% + ${mo.x*-9}px),${p*9}vh,0)`;$('h1').style.transform=`translate3d(${mo.x*14}px,${p*24}vh,0)`;$('#pcs').style.transform=`translate3d(${mo.x*10}px,${mo.y*7}px,0)`}

/* ---- glass dice plan ---- change prices here ---- */
const KINDS=[['Talking head',50],['Motion graphics',100],['Ad promo',100],['Documentary',200],['Video writing',50]],STEP=500,BONUS=100;
const usd=n=>'$'+n.toLocaleString('en-US'),pl={b:STEP,k:-1,got:{},spent:0,busy:false,f:3};
const PIP={1:[[0,0]],2:[[-1,1],[1,-1]],3:[[-1,1],[0,0],[1,-1]],4:[[-1,1],[1,1],[-1,-1],[1,-1]],5:[[-1,1],[1,1],[0,0],[-1,-1],[1,-1]],6:[[-1,1],[1,1],[-1,0],[1,0],[-1,-1],[1,-1]]};
const PG=gl?new T.Group():null;let die=null,dsh=null;const DQ=new T.Quaternion(),D={y:0,s:1,ax:new T.Vector3(1,0,0),an:0,from:new T.Quaternion(),to:new T.Quaternion(),m:1,sq:0};
const faceQ=n=>{const e={1:[0,0],6:[0,Math.PI],3:[0,-Math.PI/2],4:[0,Math.PI/2],2:[Math.PI/2,0],5:[-Math.PI/2,0]}[n];return new T.Quaternion().setFromEuler(new T.Euler(.42,-.52,0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(e[0],e[1],0)))};
if(gl){const g=new T.BoxGeometry(2,2,2,28,28,28),p=g.attributes.position,n=g.attributes.normal,r=.36,v=new T.Vector3(),c=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(clamp(v.x,-1+r,1-r),clamp(v.y,-1+r,1-r),clamp(v.z,-1+r,1-r));v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r)}
 die=new T.Mesh(g,new T.ShaderMaterial({transparent:true,uniforms:{al:{value:1}},vertexShader:`varying vec3 o,n,e,on;void main(){o=position;on=normal;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);e=-normalize(q.xyz);gl_Position=projectionMatrix*q;}`,
 fragmentShader:`varying vec3 o,n,e,on;uniform float al;
 float hs(vec3 p){return fract(sin(dot(floor(p*170.),vec3(12.9,78.2,37.7)))*43758.5);}
 float pip(vec2 u,vec2 c){return length(u-c*.46);}
 float pips(float k,vec2 u){float d=9.;if(k==1.||k==3.||k==5.)d=min(d,pip(u,vec2(0.)));if(k>1.){d=min(d,min(pip(u,vec2(-1.,1.)),pip(u,vec2(1.,-1.))));}if(k>3.){d=min(d,min(pip(u,vec2(1.)),pip(u,vec2(-1.))));}if(k==6.)d=min(d,min(pip(u,vec2(-1.,0.)),pip(u,vec2(1.,0.))));return d;}
 void main(){vec3 a=abs(o);vec2 u;float k;if(a.z>=a.x&&a.z>=a.y){u=o.xy;k=o.z>0.?1.:6.;}else if(a.x>=a.y){u=o.zy;k=o.x>0.?3.:4.;}else{u=o.xz;k=o.y>0.?2.:5.;}
 vec3 N=normalize(n),E=normalize(e);float fr=pow(1.-max(dot(N,E),0.),2.2),m1=max(a.x,max(a.y,a.z)),m3=min(a.x,min(a.y,a.z)),m2=a.x+a.y+a.z-m1-m3;
 float edge=smoothstep(.5,.98,m2),glow=exp(-dot(u,u)*1.5);
 vec3 og=vec3(1.,.43,.2),dp=vec3(.95,.27,.08),mk=vec3(1.,.95,.91);
 vec3 c=mix(mix(dp,og,.55+.45*N.y),vec3(1.,.55,.18),glow*.85);float rim=smoothstep(.62,.8,m2)*(1.-smoothstep(.86,1.,m2));c=mix(c,mk,edge*.8);c=mix(c,vec3(1.,.62,.36),rim*.35);
 vec3 L=normalize(vec3(-.45,.8,.55)),R=reflect(-L,N);float df=max(dot(N,L),0.),sp=pow(max(dot(R,E),0.),42.),sf=pow(max(dot(R,E),0.),7.);
 c*=.93+.16*df;c+=sp*.85+sf*.16;c=mix(c,vec3(1.),fr*.6);
 vec3 L2=normalize(vec3(.8,-.3,.4));c+=vec3(1.,.72,.5)*pow(max(dot(reflect(-L2,N),E),0.),18.)*.35;
 float d=pips(k,u),w=fwidth(d)+.008,q=1.-smoothstep(.155-w,.155+w,d);vec3 pc=mix(vec3(1.),vec3(1.,.9,.83),smoothstep(-.12,.14,(u.x-u.y)*.0+d));
 c*=1.-.13*(smoothstep(.235,.155,d)-q);c=mix(c,pc,q);c+=(hs(o)-.5)*.035;
 gl_FragColor=vec4(c,al*mix(.96,.66,edge*(1.-fr)*(1.-q)));}`}));PG.visible=false;scene.add(PG);PG.add(die);
 dsh=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{al:{value:.4}},vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float al;void main(){float d=length(v);gl_FragColor=vec4(.2,.05,0.,al*pow(max(1.-d,0.),1.7));}`}));PG.add(dsh);D.from.copy(faceQ(3));D.to.copy(D.from)}
const slot=$('#die');
/* dollar tokens: one drawing used for the 3D chips and for the buttons */
const TK={50:['#ffffff','#f16333','#0c0c0c'],100:['#f16333','#ffffff','#ffffff'],500:['#161616','#f16333','#ffffff']},tkc={},CH=[];
const drawTk=(v)=>{const k=tkc[v]||(tkc[v]=Object.assign(document.createElement('canvas'),{width:384,height:384})),x=k.getContext('2d'),[a,b,t]=TK[v];x.setTransform(1,0,0,1,192,192);x.clearRect(-192,-192,384,384);
 const disc=(r,f)=>{x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=f;x.fill()};disc(191,a);for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);x.fillStyle=b;x.beginPath();x.moveTo(140*Math.cos(-.17),140*Math.sin(-.17));x.arc(0,0,192,-.17,.17);x.arc(0,0,140,.17,-.17,true);x.fill();x.restore()}
 const g=x.createRadialGradient(-50,-70,10,0,0,138);if(v==100){g.addColorStop(0,'#ffa46f');g.addColorStop(1,'#e9551f')}else if(v==500){g.addColorStop(0,'#4a4a4a');g.addColorStop(1,'#0c0c0c')}else{g.addColorStop(0,'#ffffff');g.addColorStop(1,'#ffd9c4')}disc(140,b);disc(133,g);x.lineWidth=3;x.strokeStyle=t;x.globalAlpha=.45;x.beginPath();x.arc(0,0,118,0,7);x.stroke();x.globalAlpha=1;
 x.fillStyle=t;x.textAlign='center';x.textBaseline='middle';x.font=`700 ${v==50?96:80}px Wide`;x.fillText('$'+v,0,6);return k};
const skin=()=>{for(const v in TK){const k=drawTk(v);if(k.tx)k.tx.needsUpdate=true;$$(`.tk[data-t="${v}"]`).forEach(e=>e.style.backgroundImage=`url(${k.toDataURL()})`)}};skin();document.fonts.load('700 80px Wide').then(skin);
let chipG=null;if(gl){const q=[],R=1,h=.15,r=.07;q.push([0,-h],[R-r,-h]);for(let i=1;i<5;i++){const t=i/5*Math.PI/2;q.push([R-r+Math.sin(t)*r,-h+r-Math.cos(t)*r])}q.push([R,-h+r],[R,h-r]);for(let i=1;i<5;i++){const t=i/5*Math.PI/2;q.push([R-r+Math.cos(t)*r,h-r+Math.sin(t)*r])}q.push([R-r,h],[0,h]);chipG=new T.LatheGeometry(q.map(p=>new T.Vector2(...p)),64)}
const newChip=v=>{const k=tkc[v];if(!k.tx){k.tx=new T.CanvasTexture(k);k.tx.flipY=false;k.tx.anisotropy=8}const m=new T.Mesh(chipG,new T.ShaderMaterial({transparent:true,uniforms:{m:{value:k.tx},a:{value:new T.Color().setStyle(TK[v][0],'')},b:{value:new T.Color().setStyle(TK[v][1],'')}},vertexShader:`varying vec3 o,n,e;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);e=-normalize(q.xyz);gl_Position=projectionMatrix*q;}`,
 fragmentShader:`uniform sampler2D m;uniform vec3 a,b;varying vec3 o,n,e;void main(){vec3 N=normalize(n),E=normalize(e);float an=atan(o.z,o.x),s=abs(fract(an/.7853982+.5)-.5)*.7853982;vec3 c=mix(b,a,smoothstep(.165,.18,s));if(o.y>.14)c=texture2D(m,o.xz*.5+.5).rgb;vec3 L=normalize(vec3(-.4,.85,.5));float sp=pow(max(dot(reflect(-L,N),E),0.),26.),fr=pow(1.-max(dot(N,E),0.),3.);c*=.62+.5*max(dot(N,L),0.);c+=sp*.5+fr*vec3(1.,.6,.38)*.45;gl_FragColor=vec4(c,1.);}`}));PG.add(m);return Object.assign(m,{v,w:Math.random()*.6-.3})};
const cut=n=>{const f=Math.max(0,Math.ceil(n/500)-1),r=n-f*500,o=[];for(let i=0;i<f;i++)o.push([500,0,i]);const g=Math.floor(r/100);for(let i=0;i<g;i++)o.push([100,1,i]);if(r%100)o.push([50,1,g]);return o};
/* left pile is what you can still use, right pile is what you spent */
function piles(){if(!gl)return;const want=[...cut(left()).map(x=>[0,...x]),...cut(pl.spent).map(x=>[1,...x])],free=new Set(CH),q=calm?0:1;let k=0;
 const take=(w,same)=>{for(const m of free)if(m.v==w[1]&&(!same||m.p==w[0])){free.delete(m);return m}};
 const got=want.map(w=>take(w,1));want.forEach((w,i)=>{let m=got[i]||take(w);const x=(w[0]?1:-1)*(w[2]?1:1.62),t={x,h:w[3],z:w[2]?0:-.35};
  if(!m){m=newChip(w[1]);CH.push(m);Object.assign(m,{x,h:w[3]+14,z:t.z,l:0,s:1});gsap.to(m,{h:t.h,duration:.75*q,delay:.05*k++*q,ease:'bounce.out',overwrite:true})}
  else if(m.p!=w[0]){const d=.09*k++*q;gsap.killTweensOf(m);gsap.to(m,{x:t.x,h:t.h,z:t.z,duration:.85*q,delay:d,ease:'power2.inOut'});gsap.to(m,{l:1,duration:.42*q,delay:d,ease:'power2.out',yoyo:true,repeat:1});gsap.fromTo(m,{sp:0},{sp:1,duration:.85*q,delay:d,ease:'power2.inOut'})}
  else gsap.to(m,{x:t.x,h:t.h,z:t.z,l:0,duration:.4*q,overwrite:true});m.p=w[0]});
 free.forEach(m=>{CH.splice(CH.indexOf(m),1);gsap.killTweensOf(m);gsap.to(m,{s:0,h:m.h+5,duration:.4*q,ease:'power2.in',onComplete:()=>{PG.remove(m);m.material.dispose()}})})}
function dieTick(){const r=slot.getBoundingClientRect(),u=H/vh,s=Math.min(r.width,r.height)*u*.27*D.s,x=(r.left+r.width/2)*u-W/2,y=H/2-(r.top+r.height*.52)*u,idle=pl.busy?0:1;
 PG.visible=true;D.id=mix(D.id||0,idle,.05);DQ.setFromAxisAngle(D.ax,D.an);die.quaternion.copy(D.from).slerp(D.to,sm(clamp(D.m*2.4))).premultiply(DQ);
 DQ.setFromEuler(new T.Euler((mo.y*.22+Math.sin(clock*.9)*.05)*D.id,(mo.x*.35+Math.sin(clock*.7)*.09)*D.id,0));die.quaternion.premultiply(DQ);
 die.position.set(x,y+D.y*s+Math.sin(clock*1.1)*.05*s*D.id,0);die.scale.set(s*(1+D.sq*.5),s*(1-D.sq),s*(1+D.sq*.5));const f=clamp(1-D.y*.2,.35,1);dsh.position.set(x,y-s*1.72,-.6);dsh.scale.set(s*4.1*(1.35-f*.35),s*.72,1);dsh.material.uniforms.al.value=.6*f;
 const w=$('.tbl').offsetWidth*u,cr=w*.062,by=y-s*1.55;for(const m of PG.children)if(m.v){m.position.set(x+m.x*w*(mob?.235:.215),by+m.z*cr*-1.1+m.h*cr*.3*.8+(m.l||0)*cr*4,.4+m.h*cr*.17+(m.l||0)*1.6-m.z*-.8);m.rotation.set(.66+(m.sp||0)*Math.PI*2,m.w,0,'XYZ');m.scale.setScalar(cr*m.s)}}
const bonus=()=>Math.floor(Math.min(pl.spent,pl.b)/STEP)*BONUS,left=()=>pl.b+bonus()-pl.spent,cheap=Math.min(...KINDS.map(k=>k[1]));
const ART=['o5','o4','o3','o1','o0'];
const kb=KINDS.map((k,i)=>{const b=document.createElement('button');b.className='kd';b.style.setProperty('--q',i-2);b.setAttribute('role','radio');b.setAttribute('aria-checked','false');b.innerHTML=`<span>${usd(k[1])}</span><img loading="lazy" src="s/${ART[i]}.webp" alt=""><b>${k[0]}</b>`;b.onclick=()=>{if(pl.busy)return;pl.k=i;draw();$('#res').textContent=`${k[0]}. Now roll`};
 if(fine&&!calm){b.onpointermove=e=>{const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,s=b.style;s.setProperty('--ry',(x-.5)*22+'deg');s.setProperty('--rx',(.5-y)*18+'deg');s.setProperty('--mx',x*100+'%');s.setProperty('--my',y*100+'%')};b.onpointerleave=()=>['--rx','--ry','--mx','--my'].forEach(p=>b.style.removeProperty(p))}
 $('#kinds').append(b);return b});
/* won cards fly from the hand into the plan */
const deal=(k,n)=>{const r=kb[k].getBoundingClientRect(),t=$('.rc').getBoundingClientRect();for(let i=0;i<n;i++){const g=kb[k].cloneNode(true);g.classList.add('gh');g.style.cssText=`left:${r.left}px;top:${r.top}px;--w:${kb[k].offsetWidth}px`;g.setAttribute('aria-hidden','true');g.tabIndex=-1;document.body.append(g);const d=i*.09;gsap.to(g,{x:t.left+t.width/2-r.left-r.width/2,duration:.75,delay:d,ease:'power2.inOut'});gsap.to(g,{y:t.top+t.height*.35-r.top-r.height/2,duration:.75,delay:d,ease:'back.in(1.1)'});gsap.to(g,{rotation:i%2?14:-10,scale:.35,duration:.75,delay:d,ease:'power2.in'});gsap.to(g,{opacity:0,duration:.18,delay:d+.6,onComplete:()=>g.remove()})}};
const tv=()=>Object.values(pl.got).reduce((x,y)=>x+y,0);
function draw(){const L=left(),full=L<cheap,any=pl.spent>0;$('#bv').textContent=usd(pl.b);$('#bm').disabled=pl.busy||pl.b<=STEP||pl.b-STEP<pl.spent;$('#bp').disabled=pl.busy||pl.b>=5000;gsap.to('#bf',{scaleX:clamp(L/(pl.b+bonus())),duration:.8,ease:'expo.out'});$('#bl').textContent=`${usd(L)} left to use`+(bonus()?`, with ${usd(bonus())} bonus`:'');
 kb.forEach((b,i)=>{b.disabled=pl.busy||KINDS[i][1]>L;b.classList.toggle('out',KINDS[i][1]>L);b.setAttribute('aria-checked',pl.k==i)});if(pl.k>=0&&KINDS[pl.k][1]>L&&!pl.busy)pl.k=-1,kb.forEach(b=>b.setAttribute('aria-checked','false'));
 $('#roll').disabled=pl.busy||pl.k<0;$('#rl').innerHTML=any?KINDS.map((k,i)=>pl.got[i]?`<li><b>${pl.got[i]}</b><span>${k[0]}</span>${usd(pl.got[i]*k[1])}</li>`:'').join('')+(bonus()?`<li><b></b><span>${pl.spent>pl.b?'Bonus from us':'Bonus to use'}</span>${pl.spent>pl.b?'&minus;'+usd(pl.spent-pl.b):usd(bonus())}</li>`:''):'<li class="em">Nothing yet. Your videos will land here.</li>';
 $('#rt').textContent=any?`You pay ${usd(Math.min(pl.spent,pl.b))} for ${tv()} video${tv()==1?'':'s'}`:'';$('#rs').disabled=!any||pl.busy;$('#rx').hidden=!any||pl.busy;if(!pl.busy)piles();return full}
$('#bm').onclick=()=>{pl.b-=STEP;draw()};$('#bp').onclick=()=>{pl.b+=STEP;draw()};$('#rx').onclick=()=>{Object.assign(pl,{got:{},spent:0,k:-1});$('#res').textContent='Pick a card';draw()};
const d6=()=>{const u=new Uint8Array(1);do crypto.getRandomValues(u);while(u[0]>=252);return u[0]%6+1};
$('#roll').onclick=()=>{if(pl.busy||pl.k<0)return;const n=d6(),[name,cost]=KINDS[pl.k],k=pl.k,q=calm||!gl?0:1;pl.busy=true;draw();$('#res').textContent='Rolling';D.from.copy(faceQ(pl.f));D.to.copy(faceQ(n));pl.f=n;D.m=0;D.ax.set(Math.random()*.8+.6,Math.random()*1.2-.6,Math.random()*.8-.4).normalize();D.an=-Math.PI*2*3;
 const land=()=>{const fit=Math.min(n,Math.floor(left()/cost)),b0=bonus();pl.got[k]=(pl.got[k]||0)+fit;pl.spent+=fit*cost;pl.busy=false;const got=bonus()>b0,full=draw();
  $('#res').textContent=fit<n?`You rolled ${n}. ${fit} fit${fit==1?'s':''} your budget`:`${n} × ${name}`;if(q){deal(k,fit);gsap.fromTo('.pu',{scale:.7,opacity:.9},{scale:1.75,opacity:0,duration:1,ease:'power2.out'})}gsap.fromTo('#res',{scale:.8},{scale:1,duration:.7*q,ease:'back.out(2)'});
  if(got)gsap.timeline().fromTo('#bon',{autoAlpha:0,scale:.3,y:160,rotationY:-540},{autoAlpha:1,scale:1,y:0,rotationY:0,duration:.8*q,delay:.35*q,ease:'back.out(1.7)'}).to('#bon',{autoAlpha:0,y:-50,scale:.9,duration:.5*q,delay:1.6,ease:'power2.in'});
  if(full)gsap.delayedCall(1.6*q,()=>{if(left()<cheap)$('#res').textContent='Your plan is full'})};
 if(!q){D.m=1;D.an=0;land();return}
 const t=gsap.timeline();t.to(D,{sq:.16,duration:.16,ease:'power2.out'},0).to(D,{sq:-.07,duration:.14},.16).to(D,{y:1.45,duration:.5,ease:'power2.out'},.16).to(D,{y:0,duration:.42,ease:'power2.in'},.66).to(D,{sq:.15,duration:.07},1.06).to(D,{sq:0,duration:.3,ease:'back.out(3)'},1.13).to(D,{y:.62,duration:.24,ease:'power2.out'},1.09).to(D,{y:0,duration:.22,ease:'power2.in'},1.33).to(D,{sq:.07,duration:.05},1.53).to(D,{sq:0,duration:.25},1.58).to(D,{y:.14,duration:.12,ease:'power2.out'},1.56).to(D,{y:0,duration:.12,ease:'power2.in'},1.68).to(D,{an:0,duration:1.72,ease:'power2.out'},.1).to(D,{m:1,duration:1.2,ease:'none'},.16).add(land,1.86)};
$('#rs').onclick=()=>{$('#fp').hidden=false;$('#fp').textContent='Your plan: '+KINDS.map((k,i)=>pl.got[i]?`${pl.got[i]} ${k[0]}`:'').filter(Boolean).join(', ')+`. ${usd(Math.min(pl.spent,pl.b))}`;to($('form'))};draw();

/* ---- one loop runs everything ---- */
let ly=scrollY,sel=0;const header=$('header');
/* ---- the rocket: its code and model are fetched only when the section comes near ---- */
let RK=null;new IntersectionObserver((e,o)=>{if(!e.some(x=>x.isIntersecting))return;o.disconnect();const flat=()=>import('./rocket.js?v=3').then(m=>{if(E.room.classList.contains('flat'))return;E.room.classList.add('flat');$('.pin',E.room).innerHTML=`<div class="fl3"><h2>How a film gets made</h2><img src="rk/open.webp" alt=""><ol>${m.plain()}</ol></div>`});if(!gl||gl.getContext().isContextLost())return flat();
 const weak=LOW;
 import('./rocket.js?v=3').then(async m=>{const k=await m.mount({T,MARK,gl,gsap,sec:E.room,calm,fine,go,low:weak,view:()=>vh,unit});RK=k;window.__rk=k;await k.start()}).catch(()=>{RK=null;flat()})},{rootMargin:'160% 0px'}).observe(E.room);
/* the drawing lies on the page at the place it was drawn for, so it moves with its section even when the phone scrolls ahead of it.
   Each section has its own window: the ship can never show over the plan, the dice never over the rocket */
const win=r=>{const a=Math.max(0,r.top),b=Math.min(vh,r.bottom);if(b<=a)return false;gl.setScissor(0,vh-b,innerWidth,b-a);return true};
function paint(y,cut,ship,room){gl.setScissorTest(false);gl.setClearColor(0,0);gl.clear();gl.autoClear=false;if(wall)gl.render(scene,cam);else{gl.setScissorTest(true);if(cut&&win(cut))gl.render(scene,cam);if(ship!==null&&win(room))RK.render(ship);gl.setScissorTest(false)}gl.autoClear=true;gl.domElement.style.transform=`translate3d(0,${y}px,0)`}
function frame(time,dt){dt=Math.min(dt,50)/1000;clock+=calm?0:dt;const y=scrollY,v=(y-ly)/Math.max(dt,.001)/vh;ly=y;vel=mix(vel,clamp(v,-6,6),.12);
 const RC={};for(const k in E)RC[k]=E[k].getBoundingClientRect();let cutR=null;const rc=k=>RC[k],vis=k=>{const r=rc(k);return r.top<vh&&r.bottom>0?r:null};let draw=false,draw3=false,r3=0,rk=0;const box=r=>cutR=r;
 if(mob!==frame.m){frame.m=mob;cards.forEach(b=>b.removeAttribute('style'))}if(mob&&gl)ALL.forEach(m=>m.visible=false);
 if((mob||!fine||vh<520)&&!wall){const u=y<vh*.5||y<(frame.y??y)-2;if(u||y>(frame.y??y)+2)header.classList.toggle('hup',!u)}else header.classList.remove('hup');frame.y=y;const shx=Math.abs(vel)*.0032;let r;
 if(fine){mo.x=mix(mo.x,ptr.sx,.06);mo.y=mix(mo.y,ptr.sy,.06)}if(gl){lens(35);if(!mob||wall)M.forEach(m=>m.material.uniforms.sh.value.set(shx,vel*.0022))}
 if(wall){if(gl){PG.visible=false;wall.a=mix(wall.a,wall.ta,.09);wallScene();draw=true}}
 else{
  foxTick(r=vis('top'),dt);
  if(r=vis('showreel')){const e=sm(clamp(prog(E.showreel)*1.35)),z=RL.w?RL:reel(),w=mix(z.w0,z.w,e),x=mix(z.x0,0,e),s=w/z.w;ap.style.transform=`translate(-50%,-50%) translate3d(${x}px,0,0) scale(${s})`;if(!mob)ap.style.borderRadius=mix(22,34,e)/s+'px';const g=mob?e*90*innerWidth/100:0;sw[0].style.transform=`translate3d(${mob?-g:x-w/2-(z.x0-z.w0/2)-e*60}px,0,0)`;sw[1].style.transform=`translate3d(${mob?g:x+w/2-(z.x0+z.w0/2)+e*60}px,0,0)`;if(vid.src&&vid.paused&&!pageOpen&&!calm)vid.play().catch(()=>{})}else if(!vid.paused)vid.pause();
  if((r=vis('work'))&&mob)swipe($('#mw'),mwc,DOT[0]);else if(r){box(r);const p=prog(E.work),c=p*LAPS;sel=c;mark(nm,mod(Math.round(c),5));const off=r.top>0?r.top:Math.min(0,r.bottom-vh);if(gl){const s=mob?1.25:Math.min(2.05,W/5.6);helix(c,{q:1,al:1,bg:'#f4f4f5',tilt:-.3,s,x:mob?0:W*.2,y:-off/vh*H+(mob?.55:0)});draw=true}}
  if((r=vis('films'))&&mob)swipe($('#hub'),cards.slice(0,CATS.length),DOT[1],1);else if(r){const p=prog(E.films),c=p*(CATS.length-1);mark(cl,Math.round(c));bgi.style.transform=`translate3d(${mo.x*-1.4}%,${(p-.5)*-5}%,0)`;const n=cards.length,A=mob?26:27;cards.forEach((b,i)=>{const d=wrap(i-c,n),a=d*A;b.style.visibility=Math.abs(a)>110?'hidden':'';b.style.zIndex=50-Math.round(Math.abs(d)*4);b.style.transform=mob?`rotate(${a}deg) translateY(-150vw)`:`rotate(${-a}deg) translateX(-62vw)`})}
  if((r=vis('room'))&&RK){if(!draw)ALL.forEach(m=>m.visible=false);const n=RK.tick(r.top,dt);if(RK.ready){r3=r.top;rk=draw?2:n||r.top!==frame.rt||frame.rk!==1?1:-1;frame.rt=r.top;draw=true}}
  if(PG)PG.visible=false;if((r=vis('plan'))&&gl){ALL.forEach((m,i)=>{if(1)m.visible=false});box(r);dieTick();draw3=true;if(rk)rk=2}
  if(r=vis('end')){if(gl){box(r);ribbon(-r.top/vh*H+(mob?.2:.55));draw=true}}
  const dk=(rc('room').top<50&&rc('room').bottom>50)||(rc('plan').top<50&&rc('plan').bottom>50)||rc('end').top<50;document.body.classList.toggle('dk',dk);
  if(!mob)nav.forEach(a=>{const q=rc(a.hash.slice(1));a.classList.toggle('on',q.top<vh/2&&q.bottom>vh/2)})}
 if(gl){draw=draw||draw3;if(!draw)ALL.forEach(m=>m.visible=false),PG.visible=false;if(rk!=-1&&(draw&&!pageOpen||draw!==frame.d||wall)&&!(mob&&draw3&&!pl.busy&&!wall&&draw===frame.d&&(frame.h2=!frame.h2)&&Math.abs(v)<.05))paint(y,cutR,rk&&!wall&&!pageOpen?r3:null,RC.room);frame.d=draw;frame.rk=rk?1:0;if(!rk&&RK&&RK.on){RK.leave();size(true)}const gs=$('#gl').style;gs.visibility=draw?'':'hidden';gs.opacity=wall&&wall.out?wall.o:'';gs.clipPath=wall?wG.clip:''}
 if(fine){let l='',s=.13,neg=false;const e=dot.on&&document.elementFromPoint(ptr.x,ptr.y);if(e&&!pageOpen){const q=e.closest('[data-cur]');neg=!wall&&!!e.closest('#top');if(q)l=q.dataset.cur;else if(e===fb)s=FX.s=='idle'?1:.13;else if(e.closest('a,button,form'))s=0;else if(!neg){if((frame.n=(frame.n|0)+1)%4==0)frame.h=!!hit(ptr.x,ptr.y);l=frame.h?'Open':''}if(l)s=.66}else s=0;say(l,s,neg,dt)}
}
gsap.ticker.add(frame);

/* ---- text moves ---- */
document.fonts.ready.then(()=>{if(calm)return;
 const a=SplitText.create('h1 .a',{type:'chars'});gsap.from(a.chars,{yPercent:60,opacity:0,duration:1.2,stagger:.045,delay:.15,ease:'expo.out'});gsap.from('.fx',{y:'14vh',opacity:0,duration:1.5,delay:.45,ease:'expo.out'});gsap.from('.cre,.hi,.hint',{opacity:0,y:36,duration:1.1,delay:1,stagger:.12,ease:'power3.out'});
 SplitText.create('.big',{type:'lines',mask:'lines',autoSplit:true,onSplit:s=>gsap.from(s.lines,{yPercent:105,duration:1.2,stagger:.1,ease:'expo.out',scrollTrigger:{trigger:'.big',start:'top 80%'}})});
 gsap.from('.crew img',{yPercent:70,duration:1.3,stagger:.07,ease:'expo.out',scrollTrigger:{trigger:'.stage',start:'top 72%'}});gsap.from('form',{y:120,opacity:0,duration:1.2,ease:'expo.out',scrollTrigger:{trigger:'.stage',start:'top 66%'}});
 const f=SplitText.create('.fin',{type:'chars'});gsap.from(f.chars,{yPercent:100,duration:1.2,stagger:.05,ease:'expo.out',scrollTrigger:{trigger:'#end',start:'top 45%'}})});
route();window.__ok=1;
