/* Runaway Boulder: all sound and music, made in code. No recordings, no samples, nothing licensed.
   Load after core.js. See README.md. Everything is safe to call before the first tap; it just stays silent. */
(function sound(root){
'use strict';
// Sound never stops the game: an error here is noted once and the game carries on.
const oopsed={};function oops(k,e){if(oopsed[k])return;oopsed[k]=1;try{console.warn('sound',k,e&&e.message)}catch{}}
const safe=(k,f)=>function(...a){try{return f.apply(this,a)}catch(e){oops(k,e)}};
const SR=44100,TAU=Math.PI*2;
let ctx=null,meter=null,master,sfxBus,musBus,duckG,rev,settings={sfx:1,music:.7},away=false,paused=false,held=0,unlocked=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mtof=m=>440*2**((m-69)/12);
// ---------- making sounds ----------
let seed=7;const R=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},N=()=>R()*2-1;
const mk=(s,f)=>{const o=new Float32Array(Math.ceil(s*SR));for(let i=0;i<o.length;i++)o[i]=f(i/SR,i);return o};
const ad=(t,a,d)=>t<0?0:t<a?t/a:Math.exp(-(t-a)/d);
const hump=(t,s,p=.4)=>{const u=t/s;return u<=0||u>=1?0:u<p?Math.sin(u/p*Math.PI/2)**2:Math.cos((u-p)/(1-p)*Math.PI/2)**2};
function filt(q=.7){let l=0,b=0;const o={l:0,b:0,h:0,run(x,f){const g=2*Math.sin(Math.PI*Math.min(f,SR/6.5)/SR);const h=x-l-q*b;b+=g*h;l+=g*b;o.l=l;o.b=b;o.h=h;return o}};return o}
const mix=(o,s,at=0,g=1,r=1)=>{const a=Math.floor(at*SR);for(let i=0;;i++){const p=i*r,j=Math.floor(p);if(j>=s.length-1||a+i>=o.length)break;if(a+i>=0)o[a+i]+=(s[j]+(s[j+1]-s[j])*(p-j))*g}return o};
const fin=(o,pk=.9,drive=1)=>{let m=0;for(const v of o)m=Math.max(m,Math.abs(v));if(!m)return o;const f=Math.min(o.length>>1,SR*.012|0);for(let i=0;i<o.length;i++){let v=o[i]/m;if(drive>1)v=Math.tanh(v*drive)/Math.tanh(drive);o[i]=v*pk;const e=o.length-1-i;if(e<f)o[i]*=e/f}return o};
const len=s=>new Float32Array(Math.ceil(s*SR));
// struck things: a handful of ringing partials
const modal=(s,f0,parts,o={})=>{const out=len(s),A=o.att||1500;for(const[p,a,d]of parts){const f=f0*p;if(f>SR*.45)continue;const w=TAU*f/SR,r=Math.exp(-1/(d*SR)),c=2*r*Math.cos(w),q=r*r,ph=R()*.6;let y1=a*Math.sin(ph-w)/r,y2=a*Math.sin(ph-2*w)/q;const n=Math.min(out.length,Math.ceil(d*9*SR));for(let i=0;i<n;i++){const y=c*y1-q*y2;out[i]+=y;y2=y1;y1=y}}for(let i=0;i<SR/A;i++)out[i]*=i*A/SR;return out};
const thud=(s,f1,f2,d,k=25)=>{let p=0;return mk(s,t=>{p+=TAU*(f2+(f1-f2)*Math.exp(-t*k))/SR;return Math.sin(p)*ad(t,.002,d)})};
const nz=(s,env,fc,q=.7,ty='b')=>{const F=filt(q),fn=typeof fc=='function'?fc:()=>fc;return mk(s,t=>F.run(N(),fn(t))[ty]*env(t))};
const STONE=[[1,1,.07],[1.63,.8,.05],[2.41,.6,.04],[3.17,.5,.03],[4.6,.35,.022],[6.3,.25,.014]];
const stone=(f,s=.35,ring=1)=>{const o=modal(s,f,STONE.map(([p,a,d])=>[p*(.96+R()*.08),a,d*ring]),{bend:.15});return mix(o,nz(.05,t=>Math.exp(-t*110),2600,.8),0,.8)};
const crumble=(s,n,f,spread=1)=>{const o=len(s);for(let i=0;i<n;i++){const u=R()**1.6;mix(o,stone(f*(.6+R()*1.6),.16,.5),u*s*.8*spread,(.25+R()*.75)*(1-u*.75))}return o};
const WOOD=[[1,1,.05],[2.3,.7,.03],[3.9,.5,.02],[5.7,.3,.012]];
const wood=(f,s=.25)=>mix(modal(s,f,WOOD,{bend:.2}),nz(.03,t=>Math.exp(-t*160),3200,.9),0,.9);
const BRONZE=[[.5,.35,1.2],[1,1,.95],[1.003,.6,.9],[1.51,.55,.6],[2.02,.5,.5],[2.74,.45,.38],[3.76,.3,.24],[5.1,.22,.15],[6.8,.14,.09]];
const bronze=(f,s=1.4)=>mix(modal(s,f,BRONZE,{att:3000}),nz(.04,t=>Math.exp(-t*140),5200,.6),0,.5);
const BELL=[[1,1,.34],[2.0,.35,.22],[2.76,.3,.16],[5.4,.22,.07],[8.93,.12,.035]];
const bell=(f,s=.7,d=1)=>modal(s,f,BELL.map(([p,a,e])=>[p,a,e*d]),{att:4000});
const bubbles=(s,n,lo=300,hi=1100)=>{const o=len(s);for(let i=0;i<n;i++){const f=lo+R()*(hi-lo),d=.03+R()*.06;let p=0;mix(o,mk(d*4,t=>{p+=TAU*f*(1+t*5)/SR;return Math.sin(p)*ad(t,.004,d)}),R()**1.4*(s-.2),.3+R()*.7)}return o};
const splash=(s,bright=1)=>{const o=nz(s,t=>ad(t,.006,s*.2),t=>(700+3400*Math.exp(-t*9))*bright,.9);mix(o,nz(s,t=>ad(t,.03,s*.3)*.5,t=>420*bright,1),0,.8);mix(o,bubbles(s,14),.05,.22);return o};
const whoosh=(s,f1,f2,p=.4,q=.5)=>nz(s,t=>hump(t,s,p),t=>f1+(f2-f1)*Math.sin(Math.min(1,t/s)*Math.PI*.6),q);
// a throat: a buzzing source through three mouth shapes
const VOW={a:[700,1150,2600],o:[430,820,2400],u:[320,700,2200],e:[480,1750,2500]};
const voice=(s,pitch,env,vow='o',rough=.3,breath=.15)=>{const F=VOW[vow].map(()=>filt(.16)),v=VOW[vow],g=[1,.6,.28];let p=0,w=0;return mk(s,t=>{w+=(N()-w)*.004;p+=pitch(t)*(1+w*rough*8)/SR;const x=(2*(p%1)-1)*(1+rough*Math.sin(p*Math.PI))+N()*breath;let o=0;for(let i=0;i<3;i++)o+=F[i].run(x,v[i]).b*g[i];return o*env(t)})};
const swell=(s,ms,at=.02)=>{const o=len(s);ms.forEach(([m,t0,g,d])=>mix(o,bell(mtof(m),Math.min(1.2,s-t0),d||1.3),t0,g));return o};
const pluck=(m,s=1.6,br=.5)=>{const f=mtof(m),P=SR/f,n=Math.floor(P-.38),w=n+1.38-P,b=new Float32Array(n+1);let l=0;for(let i=0;i<=n;i++){l+=(N()-l)*(.25+br*.7);b[i]=l}const o=len(s),g=.5**(1/(f*(.35+90/f)));let j=0,pv=0;for(let i=0;i<o.length;i++){const a=b[j],c=b[(j+1)%(n+1)];const y=a+(c-a)*w;const v=(y*.62+pv*.38)*g;pv=y;o[i]=a;b[j]=v;j=(j+1)%(n+1)}return o};
// ---------- the list: name: [volume, options, maker, maker...]. Several makers = variations picked in turn ----------
// j: pitch wobble, gap: shortest time between two, rv: how much cave echo, duck: how far it pushes the music down
const big=(o,g=.9)=>{const n=len(1.1);mix(n,o);mix(n,thud(.7,120,38,.2),0,g);return n};
const L={
  // the stone
  land:[.5,{j:.1,gap:.07},()=>fin(mix(thud(.3,130,52,.07),stone(210,.2),0,.45),.9,1.6),()=>fin(mix(thud(.3,118,48,.08),stone(180,.2),0,.45),.9,1.6),()=>fin(mix(thud(.3,140,56,.065),stone(240,.2),0,.45),.9,1.6)],
  thud:[.8,{j:.06,gap:.1,rv:.15},()=>fin(mix(mix(thud(.6,110,36,.14),stone(120,.4,1.6),0,.7),crumble(.5,9,420),.03,.35),.95,2)],
  perfect:[.75,{gap:.05,rv:.25},()=>{const o=len(.9);mix(o,thud(.4,150,50,.09),0,.8);mix(o,whoosh(.5,500,3800,.25,.6),0,.55);mix(o,crumble(.3,5,700),.01,.25);return fin(o,.9,1.4)}],
  chord:[.36,{rv:.4},()=>{const o=len(1.2);[0,7,12].forEach((s,i)=>mix(o,pluck(50+s,1.1,.6),i*.022,.6));return fin(o)}],
  launch:[.3,{j:.08,gap:.12},()=>fin(whoosh(.5,300,1500,.3,.7)),()=>fin(whoosh(.45,350,1800,.25,.7))],
  dive:[.24,{j:.08,gap:.12},()=>fin(whoosh(.38,1500,420,.2,.6)),()=>fin(whoosh(.4,1700,380,.2,.6))],
  skip:[.5,{j:.12,gap:.05},()=>fin(mix(splash(.35,1.5),stone(420,.12),0,.5)),()=>fin(mix(splash(.35,1.7),stone(480,.12),0,.5))],
  clean:[.55,{gap:.05,rv:.3},()=>{const o=splash(.7,1.7);mix(o,bell(mtof(81),.7,1.1),0,.4);return fin(o)}],
  splash:[.75,{j:.08,gap:.15,rv:.2},()=>fin(mix(splash(1,.8),thud(.5,120,40,.14),0,.8),.95,1.4)],
  // into the river of fire: a thick, low gulp and a long hiss
  lava:[.75,{j:.08,gap:.2,rv:.25},()=>{const o=len(1.4);mix(o,thud(.6,105,36,.17),0,.9);mix(o,nz(1.2,t=>ad(t,.03,.32),t=>900+3000*Math.exp(-t*3.5),.8),.02,.75);mix(o,bubbles(.6,7,160,460),.08,.35);return fin(o,.95,1.5)}],
  surface:[.5,{j:.08,gap:.15},()=>fin(mix(whoosh(.5,300,2200,.5,.8),bubbles(.5,16,400,1600),0,.4))],
  plop:[.18,{j:.3,gap:.09},()=>fin(bubbles(.22,2,350,700)),()=>fin(bubbles(.22,3,450,900))],
  // coins
  // the slot-machine noises are annoying. So coins never ring or climb a scale in play: old bronze dropped in a leather pouch
  coin:[.2,{gap:.3,j:.14,rv:.06},...[980,1130,1270,870].map(f=>()=>fin(mix(modal(.12,f,[[1,1,.016],[2.31,.45,.011],[4.07,.2,.007]]),thud(.09,210,110,.022),.004,.55)))],
  pouch:[.26,{gap:.5,j:.08,rv:.08},...[0,1,2].map(q=>()=>{const o=len(.42);for(let i=0;i<5;i++)mix(o,modal(.12,820+170*((i*2+q)%5),[[1,1,.018],[2.31,.4,.011],[4.07,.18,.007]]),i*.05+R()*.03,.5-.06*i);mix(o,thud(.16,170,80,.04),.02,.8);return fin(o)})],
  // one real coin, for the cutscene where Charon turns it in his hand
  coinring:[.3,{gap:.028,rv:.12},()=>fin(mix(bell(mtof(86),.5,.8),bell(mtof(86)*1.498,.3,.5),.018,.4))],
  line:[.3,{gap:.4,rv:.25},()=>{const o=len(.9);mix(o,pluck(57,.9,.4),0,.8);mix(o,pluck(62,.9,.4),.07,.6);return fin(o)}],
  mult:[.5,{rv:.3},()=>{const o=len(1.1);mix(o,pluck(50,1.1,.6),0,.8);mix(o,pluck(57,1.1,.6),.05,.7);mix(o,thud(.4,140,55,.1),0,.8);return fin(o,.9,1.3)}],
  snapwood:[.5,{gap:.035,j:.12,rv:.12},()=>{const o=len(.3);mix(o,wood(520),0,.8);mix(o,crumble(.12,7,1900),.004,.6);return fin(o)},()=>{const o=len(.3);mix(o,wood(610),0,.8);mix(o,crumble(.1,6,2200),.006,.6);return fin(o)}],
  snap:[.5,{rv:.15},()=>{const o=len(.8);mix(o,wood(240),0,.9);[74,69,65].forEach((m,i)=>mix(o,pluck(m-12,.5,.3),.04+i*.08,.5));return fin(o)}],
  pour:[.4,{rv:.15,gap:.5},()=>{const o=len(.8);for(let i=0;i<9;i++)mix(o,modal(.12,780+130*(i*3%7),[[1,1,.018],[2.31,.4,.011],[4.07,.18,.007]]),i*.055+R()*.03,.35+R()*.3);mix(o,thud(.2,150,70,.05),0,.9);return fin(o)}],
  lost:[.45,{gap:.2},()=>{const o=len(.7);for(let i=0;i<7;i++)mix(o,bell(mtof(84-i*2),.3,.35),i*.045,.7-i*.07);return fin(o)}],
  // breaking things
  smash:[.6,{j:.1,gap:.05,rv:.12},()=>fin(big(crumble(.7,18,520),.6),.95,1.7),()=>fin(big(crumble(.7,20,440),.6),.95,1.7)],
  tomb:[.9,{rv:.4,duck:.4},()=>{const o=len(1.8);mix(o,thud(.9,130,32,.26));mix(o,stone(95,.8,3),0,1);mix(o,crumble(1.5,44,380),.02,.7);return fin(o,.98,2.4)}],
  shut:[.6,{rv:.25,gap:.2},()=>fin(big(stone(130,.6,2.4),.8),.95,1.6)],
  wreck:[.75,{j:.06,rv:.2,gap:.08},()=>{const o=len(1);mix(o,thud(.5,120,44,.13));for(let i=0;i<12;i++)mix(o,wood(180+R()*500,.2),R()**1.8*.6,.4+R()*.6);return fin(o,.95,1.8)}],
  // creatures
  growl:[.5,{j:.08,rv:.25,gap:.3},()=>fin(voice(.8,t=>88-t*22,t=>hump(t,.8,.3),'o',.9,.3),.9,1.6)],
  snarl:[.55,{j:.1,rv:.2,gap:.25},()=>fin(voice(.5,t=>120+70*Math.sin(t*5),t=>hump(t,.5,.2),'e',1.2,.5),.9,1.8)],
  yelp:[.5,{j:.1,rv:.2,gap:.2},()=>fin(voice(.45,t=>260-t*300,t=>ad(t,.02,.14),'a',.5,.2))],
  gutpunch:[.85,{j:.05,rv:.2,duck:.25,gap:.08},()=>{const o=len(1);mix(o,thud(.6,150,40,.17));mix(o,nz(.25,t=>ad(t,.004,.05),420,.8),0,1);mix(o,voice(.6,t=>150-t*150,t=>ad(t-.03,.02,.16),'o',.9,.3),0,.6);return fin(o,.95,2)}],
  // your stone landing clean on a boss, the biggest blow in the fight: a deep drum with a second, lower one under it, the crack of rock, broken stone and a push of air
  divehit:[1.1,{j:.03,rv:.3,duck:.7,gap:.12},...[0,1,2].map(q=>()=>{const o=len(1.5);mix(o,thud(1.3,142-q*6,29+q,.36));mix(o,thud(.9,72,34,.24),.045,.7);mix(o,thud(.3,240-q*12,70,.06),0,.6);mix(o,stone(84+q*5,.5,2.6),.004,.7);mix(o,nz(.35,t=>ad(t,.003,.07),420+q*30,.8),0,1);mix(o,crumble(.8,16,280),.05,.4);return fin(o,.98,2.8)})],
  // a power striking the boss with the stone: one low hit each, a few in a row
  powerhit:[.6,{j:.05,gap:.06,rv:.15},...[0,1].map(q=>()=>{const o=len(.5);mix(o,thud(.4,150-q*10,44,.11));mix(o,nz(.16,t=>ad(t,.003,.04),620+q*80,.8),0,.6);return fin(o,.95,1.7)})],
  // the giant strings: Heracles's bow, ship ropes, a loom. Drawn down (half a second), let go, or only brushed
  draw:[.5,{j:.04,gap:.4,rv:.15},()=>{const o=len(.75);for(let i=0;i<9;i++){const u=i/9;mix(o,wood(120+u*130,.12),.5*(1-(1-u)**1.4),.35+u*.5)}mix(o,voice(.6,t=>70+75*t,t=>hump(t,.6,.6),'o',.5,.5),0,.4);return fin(o,.9,1.4)}],
  twang:[.8,{j:.02,rv:.35,duck:.3,gap:.2},()=>{const o=len(2);mix(o,thud(.5,150,48,.11),0,.8);mix(o,pluck(33,2,.6),0,1);mix(o,pluck(45,1.7,.6),.004,.7);mix(o,pluck(52,1.2,.5),.01,.3);mix(o,whoosh(.4,500,1700,.15,.5),.02,.35);return fin(o,.96,1.7)}],
  twangdull:[.5,{j:.05,rv:.12,gap:.2},()=>{const o=len(.6);mix(o,pluck(33,.35,.2),0,1);mix(o,thud(.25,130,55,.06),0,.8);mix(o,wood(150,.12),.01,.5);return fin(o,.9,1.3)}],
  strum:[.32,{j:.08,rv:.2,gap:.2},()=>fin(mix(pluck(45,.6,.3),pluck(52,.5,.25),.03,.5))],
  // skimming the river of fire, bounce after bounce: a short dry spit
  spit:[.26,{j:.12,gap:.15},...[0,1].map(q=>()=>{const o=len(.4);mix(o,thud(.18,130-q*12,60,.05),0,.8);mix(o,nz(.34,t=>ad(t,.006,.08),t=>2600-t*3800+q*200,.7),.01,.6);return fin(o,.9,1.1)})],
  // a knocked beast lands on its side and slides: a dull thump and a dry scrape, quiet
  skid:[.3,{j:.12,gap:.2},...[0,1].map(q=>()=>{const o=len(.75);mix(o,thud(.25,130-q*14,50,.07),0,.9);mix(o,nz(.6,t=>ad(t,.05,.17)*(.7+.3*Math.sin(t*(58+q*13))),t=>620-t*380,1),.06,.55);return fin(o,.9,1.2)})],
  // the six newer powers. All short and low but the last
  gust:[.4,{j:.08,gap:.3,rv:.2},()=>fin(whoosh(.7,240,1500,.3,.6),.9,1.1)],
  gild:[.32,{gap:.5,rv:.25},()=>{const o=len(1);mix(o,pluck(45,1,.5),0,.9);mix(o,pluck(52,1,.5),.02,.7);mix(o,bronze(196,.7),0,.25);return fin(o)}],
  block:[.55,{j:.05,gap:.15,rv:.25},()=>{const o=len(1);mix(o,thud(.3,150,55,.08),0,.9);mix(o,bronze(185,.8),0,.8);return fin(o,.95,1.5)}],
  sip:[.34,{gap:.4,rv:.2},()=>fin(mix(mix(len(.8),bubbles(.35,5,220,520),0,.8),pluck(50,.7,.4),.16,.6))],
  // once a region: the pyre goes out, a breath, and he rises. A wide low chord with wings under it
  phoenix:[.85,{gap:3,rv:.55,duck:.5},()=>{const o=len(2.6);mix(o,thud(.9,120,32,.24),0,.9);mix(o,whoosh(1.1,220,1900,.6,.7),.05,.8);[[50,.25],[57,.35],[62,.45],[66,.55]].forEach(([m,t])=>mix(o,voice(1.9,()=>mtof(m),q=>hump(q,1.9,.25),'a',.05,.05),t,.45));mix(o,bronze(147,1.6),.5,.35);return fin(o,.95,1.5)}],
  // anything less did nothing: a short, dry knock of stone on stone, with no low end at all
  knock:[.3,{j:.08,gap:.18},...[0,1,2].map(q=>()=>{const o=len(.16);mix(o,modal(.12,310+q*28,[[1,1,.022],[1.83,.5,.014],[3.1,.25,.008]]),0,1);mix(o,nz(.04,t=>ad(t,.001,.009),1100,1),0,.5);return fin(o,.9,1.1)})],
  bodyhit:[.6,{j:.1,gap:.07},()=>fin(mix(thud(.35,150,52,.09),nz(.15,t=>ad(t,.003,.035),650,.8),0,.9),.95,1.7),()=>fin(mix(thud(.35,135,48,.1),nz(.15,t=>ad(t,.003,.035),520,.8),0,.9),.95,1.7)],
  bigroar:[.8,{rv:.5,duck:.5},()=>fin(mix(voice(1.7,t=>70+26*Math.sin(Math.min(1,t)*3)-t*8,t=>hump(t,1.7,.2),'o',1.2,.4),voice(1.7,t=>46-t*4,t=>hump(t,1.7,.25),'a',.9,.3),0,.7),.95,2)],
  pounce:[.4,{j:.08,gap:.15},()=>fin(mix(voice(.35,t=>90+t*260,t=>hump(t,.35,.6),'e',1,.4),whoosh(.4,300,1400,.6),0,.7))],
  stomp:[.7,{j:.08,rv:.2,gap:.1},()=>fin(mix(thud(.6,95,32,.17),crumble(.5,8,300),.02,.4),.95,2)],
  hurt:[.85,{rv:.15,duck:.45,gap:.2},()=>{const o=len(.9);mix(o,thud(.7,170,34,.18));mix(o,stone(140,.5,2),0,.9);mix(o,crumble(.6,14,360),.02,.5);mix(o,bronze(98,.8),0,.35);return fin(o,.98,2.4)}],
  clang:[.55,{j:.04,rv:.35,gap:.1},()=>fin(bronze(523,1.5)),()=>fin(bronze(494,1.5))],
  spear:[.6,{rv:.3,gap:.1},()=>fin(mix(mix(whoosh(.7,2600,700,.15),wood(320),.1,1),bronze(780,.6),.1,.4))],
  fall:[1,{rv:.6,duck:.7},()=>{const o=len(2.8);mix(o,thud(1.4,130,28,.4));mix(o,bronze(147,2.6),0,.6);mix(o,crumble(1.8,40,300),.05,.6);return fin(o,.98,1.8)}],
  heartbeat:[.6,{gap:.3},()=>fin(mix(mix(len(.5),thud(.25,70,40,.06)),thud(.25,62,36,.07),.17,.75),.95,1.3)],
  // ghosts and fate
  moan:[.4,{j:.08,rv:.6,gap:.35},()=>fin(voice(1.1,t=>196+30*Math.sin(t*2.6)-t*30,t=>hump(t,1.1,.35),'u',.25,.25)),()=>fin(voice(1.2,t=>174+24*Math.sin(t*3.1),t=>hump(t,1.2,.4),'o',.25,.25))],
  dreams:[.5,{rv:.6,gap:.4},()=>{const o=len(1.6);mix(o,whoosh(1.4,2800,700,.15,.4),0,.8);for(let i=0;i<24;i++)mix(o,nz(.05,t=>hump(t,.05),1800+R()*2500,.4),R()*1.1,.7);[81,80,77,74].forEach((m,i)=>mix(o,bell(mtof(m),.8,.9),i*.13,.22));return fin(o)}],
  false:[.5,{rv:.5,gap:.2},()=>{let p=0;const o=mk(.9,t=>{p+=TAU*(620*Math.exp(-t*1.7))*(1+.02*Math.sin(t*40))/SR;return(Math.sin(p)+.4*Math.sin(p*2.01))*ad(t,.02,.26)});for(let i=0;i<14;i++)mix(o,nz(.04,t=>hump(t,.04),2600,.4),.05+R()*.6,.6);return fin(o)}],
  bless:[.55,{rv:.55,gap:.3},()=>fin(swell(1.8,[[62,0,.5],[69,.05,.5],[74,.12,.6],[78,.2,.6],[81,.28,.6],[86,.38,.5]]))],
  oath:[.65,{rv:.7,duck:.3},()=>{const o=len(2.2);for(const m of[50,57,62])mix(o,voice(2.1,()=>mtof(m),t=>hump(t,2.1,.3),'o',.08,.08),0,.6);mix(o,bronze(73.4,2),0,.5);return fin(o)}],
  ruin:[.95,{gap:.08,j:.08,rv:.35,duck:.35},()=>{const o=len(2);mix(o,thud(.8,120,34,.2));mix(o,stone(80,.7,3),0,.9);mix(o,crumble(.5,26,620),0,.8);mix(o,crumble(1.7,40,330),.12,.75);mix(o,stone(130,.35,2),.34,.5);mix(o,stone(105,.4,2),.62,.45);return fin(o,.98,2.3)},()=>{const o=len(2);mix(o,thud(.8,138,38,.18));mix(o,stone(96,.6,3),0,.9);mix(o,crumble(.4,30,760),0,.8);mix(o,crumble(1.6,36,390),.1,.75);mix(o,stone(120,.4,2),.27,.55);mix(o,stone(150,.3,2),.5,.4);mix(o,stone(90,.4,2),.8,.4);return fin(o,.98,2.3)}],
  rubble:[.5,{gap:.09,j:.18,rv:.2},()=>{const o=len(.7);mix(o,thud(.3,140,50,.08),0,.8);mix(o,stone(125,.3,2),0,.7);mix(o,crumble(.5,9,500),.02,.4);return fin(o)}],
  topple:[.7,{gap:.2,rv:.25},()=>{const o=len(1.3);mix(o,crumble(.8,14,300),0,.5);mix(o,stone(88,.6,2),.3,.8);mix(o,thud(.5,120,40,.12),.45,.9);return fin(o)}],
  airpay:[.75,{rv:.4,duck:.3},()=>{const o=len(1.6);[50,57,62,66].forEach((m,i)=>mix(o,pluck(m,1.5,.7),i*.04,.6));mix(o,thud(.6,130,44,.14),0,1);mix(o,whoosh(.5,900,250,.2,.5),0,.4);return fin(o,.95,1.4)}],
  airlost:[.6,{rv:.35},()=>{const o=len(1);[[74,0],[70,.09],[65,.18],[62,.3]].forEach(([m,t])=>mix(o,pluck(m,.6,.7),t,.6));mix(o,thud(.5,110,40,.12),0,.8);return fin(o)}],
  cuelow:[.5,{gap:.3,rv:.25},()=>{const o=len(.8);mix(o,pluck(69,.5,.95),0,.7);mix(o,pluck(57,.7,.95),.1,.95);mix(o,thud(.25,120,60,.06),.1,.5);return fin(o)}],
  // he is open after a clean dodge: two low strings, dive now
  chance:[.5,{gap:.8,rv:.2},()=>{const o=len(.9);mix(o,pluck(50,.8,.7),0,.9);mix(o,pluck(57,.9,.7),.09,1);mix(o,thud(.2,150,70,.05),.09,.5);return fin(o,.9,1.2)}],
  // one dive left in him: a great drum and one long low horn that waits for it
  laststand:[.8,{gap:2,rv:.5,duck:.5},()=>{const o=len(2.4);mix(o,thud(1.1,120,30,.3),0,1);mix(o,stone(80,.6,3),0,.6);for(const[m,g]of[[38,.8],[45,.6],[50,.4]])mix(o,voice(2,()=>mtof(m),t=>hump(t,2,.18),'a',.05,.04),.12,g);mix(o,thud(.5,110,38,.12),1.1,.5);return fin(o,.95,1.6)}],
  cuehigh:[.5,{gap:.3,rv:.25},()=>{const o=len(.8);mix(o,pluck(69,.5,.95),0,.7);mix(o,pluck(81,.7,.95),.1,.95);mix(o,bell(mtof(93),.4,.8),.1,.25);return fin(o)}],
  kept:[.7,{rv:.5,duck:.3},()=>{const o=swell(2,[[62,0,.5],[66,.08,.5],[69,.16,.6],[74,.24,.7],[78,.32,.7],[81,.4,.7],[86,.5,.7]]);mix(o,thud(.6,120,44,.16),.5,.7);return fin(o)}],
  broken:[.75,{rv:.5,duck:.4},()=>{const o=len(1.8);mix(o,bronze(116.5,1.7),0,.8);mix(o,bronze(123.5,1.7),0,.7);mix(o,crumble(.9,20,500),.02,.6);return fin(o,.95,1.6)}],
  // powers
  ready:[.26,{rv:.25,gap:.4},()=>fin(pluck(62,.7,.5))],
  invoke:[.55,{rv:.55,duck:.35,gap:.15},()=>{const o=len(1.3);mix(o,thud(.6,150,42,.16));for(const m of[50,57,62,65])mix(o,voice(1.1,t=>mtof(m)*(1+.02*Math.exp(-t*12)),t=>ad(t,.03,.28),'a',.1,.12),0,.5);mix(o,whoosh(.6,400,3200,.3,.6),0,.4);return fin(o,.95,1.4)}],
  spill:[.5,{rv:.3},()=>fin(mix(whoosh(.7,2600,300,.1,.5),crumble(.5,8,900),0,.5))],
  blast:[.85,{rv:.35,duck:.45,gap:.1},()=>{const o=len(1.5);mix(o,thud(1,160,30,.27));mix(o,nz(1.4,t=>ad(t,.004,.28),t=>300+3200*Math.exp(-t*7),1),0,1);return fin(o,.98,2.6)}],
  erupt:[.6,{rv:.3,gap:.15,j:.08},()=>{const o=len(1.1);mix(o,thud(.8,110,30,.22));mix(o,nz(1,t=>ad(t,.03,.24),t=>260+1300*Math.exp(-t*5),1),0,1);mix(o,crumble(.8,12,320),.05,.4);return fin(o,.95,2.2)}],
  burn:[.2,{j:.15,gap:.3},()=>{const o=nz(.6,t=>ad(t,.03,.16),t=>1200+2000*Math.exp(-t*8),.9);for(let i=0;i<9;i++)mix(o,nz(.012,t=>Math.exp(-t*400),3500,.8),R()*.5,1.2);return fin(o)}],
  bolt:[.7,{rv:.45,duck:.3,gap:.07,j:.06},()=>{const o=len(1.4);for(let i=0;i<9;i++)mix(o,nz(.05,t=>Math.exp(-t*90),5200-i*300,1),R()*.11,.6+R()*.6);mix(o,nz(1.3,t=>ad(t-.03,.01,.3),t=>140+1100*Math.exp(-t*8),1),0,1);mix(o,thud(.7,140,34,.2),.02,.7);return fin(o,.97,2.6)}],
  strike:[.45,{rv:.35,gap:.32,j:.12},()=>{const o=len(.7);for(let i=0;i<6;i++)mix(o,nz(.05,t=>Math.exp(-t*100),5000-i*400,1),R()*.07,.6+R()*.6);mix(o,nz(.6,t=>ad(t-.02,.01,.13),t=>200+1000*Math.exp(-t*9),1),0,.9);return fin(o,.95,2.2)}],
  petrify:[.65,{rv:.35,duck:.2,gap:.2},()=>{const o=len(1.2);for(let i=0;i<34;i++)mix(o,stone(900-i*18+R()*500,.08,.5),(i/34)**.7*.7,.2+i/50);mix(o,stone(110,.6,3),.72,1.1);mix(o,mk(.8,t=>Math.sin(TAU*(1500-900*t)*t)*hump(t,.8,.1)*.3),0,.5);return fin(o,.95,1.6)}],
  shatter:[.95,{rv:.5,duck:.5,gap:.15},()=>{const o=len(1.8);mix(o,thud(1,150,30,.28));mix(o,crumble(1.5,60,760),0,.9);mix(o,stone(88,.8,3),0,.8);return fin(o,.98,2.4)}],
  gulp:[.75,{rv:.2,duck:.2,gap:.15},()=>{let p=0;const o=len(.9);mix(o,mk(.35,t=>{p+=TAU*(80+260*t*t*9)/SR;return Math.sin(p)*hump(t,.35,.6)}));mix(o,big(voice(.5,t=>75-t*20,t=>ad(t,.02,.15),'u',1,.3),1),.22,.9);return fin(o,.95,1.8)}],
  gallop:[.7,{rv:.3,duck:.2,gap:.3},()=>{const o=len(1.4);for(let b=0;b<4;b++)[0,.075,.15].forEach((d,i)=>mix(o,mix(thud(.18,150-i*14,62,.045),wood(420+i*60,.1),0,.6),b*.27+d,.9-b*.1));mix(o,whoosh(1.1,300,2200,.2,.7),0,.5);return fin(o,.95,1.6)}],
  trample:[.6,{gap:.09,j:.08},()=>fin(mix(big(wood(300),.8),wood(380),.07,.7),.95,1.9)],
  wheel:[.55,{rv:.2,gap:.3},()=>{const o=len(1.3);mix(o,mk(1.2,t=>{const w=TAU*(9+t*16)*t;return(.5+.5*Math.sin(w))*Math.sin(TAU*(190+160*t)*t)}).map((v,i)=>v*hump(i/SR,1.2,.3)*.5));mix(o,nz(1.2,t=>hump(t,1.2,.25)*(.4+.6*Math.abs(Math.sin(TAU*(5+t*8)*t))),t=>1400+1400*t,.5),0,1);mix(o,bronze(233,.8),0,.35);return fin(o)}],
  grind:[.34,{gap:.12,j:.12},()=>fin(nz(.22,t=>hump(t,.22,.2)*(.5+.5*Math.sin(t*TAU*46)),2300,.25)),()=>fin(nz(.22,t=>hump(t,.22,.2)*(.5+.5*Math.sin(t*TAU*52)),2700,.25))],
  pool:[.65,{rv:.4,duck:.2,gap:.3},()=>{const o=nz(1.7,t=>hump(t,1.7,.35)*(.55+.45*Math.sin(TAU*(2+t*2.4)*t)),t=>900-420*t,.45);let p=0;mix(o,mk(1.6,t=>{p+=TAU*(150-60*t)/SR;return Math.sin(p)*hump(t,1.6,.3)}),0,.6);mix(o,bubbles(1.5,30,180,600),.1,.35);return fin(o)}],
  clash:[.95,{rv:.5,duck:.5},()=>{const o=len(1.8);mix(o,thud(1.1,120,28,.32));mix(o,stone(74,1,4),0,1);mix(o,stone(92,1,4),.015,.9);mix(o,crumble(1.5,34,340),.04,.6);return fin(o,.98,2.6)}],
  bite:[.55,{gap:.12,j:.12},()=>fin(mix(mix(len(.3),wood(520,.1),0,1),mix(wood(380,.12),nz(.1,t=>ad(t,.003,.03),900,.8),0,.8),.045,1),.95,1.6)],
  born:[.7,{rv:.6,duck:.3},()=>{const o=len(1.6);[62,69,74,81].forEach((m,i)=>mix(o,voice(1.3,()=>mtof(m-12),t=>ad(t,.08,.45),'a',.06,.05),i*.05,.4));mix(o,bronze(587,1.4),.1,.5);return fin(o)}],
  cleave:[.65,{gap:.12,j:.06,rv:.25},()=>fin(mix(whoosh(.8,3800,900,.12,.4),bronze(660,.8),.07,.6))],
  hurl:[.4,{gap:.12,j:.1},()=>fin(whoosh(.55,220,900,.5,.6))],
  rock:[.65,{gap:.08,j:.12,rv:.15},()=>fin(big(crumble(.5,12,360),.8),.95,2)],
  wake:[.5,{rv:.25,gap:.3},()=>{const o=len(1.2);for(let i=0;i<13;i++)mix(o,stone(380+R()*420,.14,.7),i*.075+R()*.03,.5+R()*.5);return fin(o)}],
  // Charon
  ram:[.95,{rv:.3,duck:.4,gap:.15},()=>{const o=len(1.4);mix(o,thud(1,170,34,.24));for(let i=0;i<10;i++)mix(o,wood(130+R()*380,.3),R()**2*.4,.5+R()*.6);mix(o,splash(1.1,.9),.03,.45);return fin(o,.98,2.4)}],
  oar:[.6,{rv:.25,gap:.3},()=>{const o=len(1.1);mix(o,whoosh(.85,260,1900,.62,.45),0,1);mix(o,wood(150,.3),.02,.5);return fin(o)}],
  pole:[.55,{rv:.25,gap:.3},()=>{const o=len(1);mix(o,mk(.35,t=>Math.sin(TAU*(180+240*t)*t)*hump(t,.35,.7)*.3*(.5+.5*Math.sin(t*180))));mix(o,wood(210,.3),.34,1);mix(o,splash(.6,1.1),.36,.6);return fin(o)}],
  callup:[.6,{rv:.8,gap:.5},()=>{const o=len(1.9);for(const m of[50,51,57,62])mix(o,voice(1.8,t=>mtof(m)*(1+.03*Math.sin(t*4+m)),t=>hump(t,1.8,.5),'u',.3,.25),0,.6);mix(o,bubbles(1.6,18,150,500),0,.3);return fin(o)}],
  crowd:[.5,{rv:.6,gap:.5},()=>{const o=len(1.4);for(let i=0;i<7;i++){const m=170+R()*130;mix(o,voice(.9,t=>m*(1-.15*t),t=>hump(t,.9,.3),i%2?'a':'u',.5,.3),i*.06,.5)}return fin(o)}],
  charge:[.75,{rv:.35,gap:.5,duck:.25},()=>{const o=len(1.6);mix(o,voice(1.3,t=>62+t*55,t=>hump(t,1.3,.7),'o',1.1,.4));mix(o,nz(1.5,t=>hump(t,1.5,.7),t=>250+900*t,.8),0,.9);return fin(o,.95,1.8)}],
  flood:[.65,{rv:.35,gap:.5},()=>fin(mix(nz(1.8,t=>hump(t,1.8,.5),t=>300+1300*Math.sin(t*1.7),.9),bubbles(1.7,30,160,700),0,.3))],
  // Hades's iron helm: helm tips, rolls on stone and comes to rest .8 s in; helmdrop is one heavy landing with a small rock after it
  helm:[.6,{rv:.55},()=>{const o=len(2.2),k=(f,d)=>modal(d,f,[[1,1,.16],[1.52,.6,.11],[2.63,.45,.07],[4.1,.25,.04]]);mix(o,k(232,.5),0,.35);mix(o,nz(.78,t=>.5*hump(t,.78,.2)*(.6+.4*Math.sin(t*34)),900,1.6),.03,.35);[[.2,.3],[.42,.4],[.62,.5]].forEach(([t,g],i)=>mix(o,k(214+i*9,.5),t,g));mix(o,k(176,1.2),.8,1);mix(o,thud(.4,120,46,.09),.8,.9);mix(o,k(196,.5),.98,.22);return fin(o,.95,1.4)}],
  helmdrop:[.7,{rv:.5},()=>{const o=len(1.8),k=(f,d)=>modal(d,f,[[1,1,.2],[1.52,.6,.13],[2.63,.45,.08],[4.1,.25,.04]]);mix(o,thud(.5,125,44,.11),0,1);mix(o,k(176,1.4),0,1);mix(o,k(198,.6),.24,.4);mix(o,k(190,.5),.38,.2);return fin(o,.95,1.5)}],
  scatter:[.7,{rv:.5,gap:.15,duck:.2},()=>{const o=big(whoosh(.7,1800,500,.1,.6),.9);for(let i=0;i<4;i++){const m=300+R()*150;mix(o,voice(.6,t=>m*(1-.6*t),t=>ad(t,.02,.2),'a',.4,.3),i*.03,.4)}return fin(o,.95,1.6)}],
  dodge:[.38,{rv:.35,gap:.12},()=>{const o=whoosh(.45,900,3600,.35,.5);mix(o,bell(mtof(81),.5,.8),.05,.35);return fin(o)}],
  open:[.5,{rv:.6,gap:.4},()=>fin(swell(1.4,[[62,0,.6,1.8],[63,.12,.5,1.8],[69,.24,.6,1.8]]))],
  phase:[1,{rv:.7,duck:.8},()=>{const o=len(2.6);mix(o,thud(1.5,110,26,.5));mix(o,bronze(58.3,2.5),0,.8);mix(o,voice(2.1,t=>78+18*Math.sin(t*2)-t*9,t=>hump(t,2.1,.25),'o',1.2,.4),.12,1);mix(o,splash(1.6,.7),.05,.5);return fin(o,.98,2)}],
  sink:[1,{rv:.7,duck:.9},()=>{const o=len(4);mix(o,thud(2,140,24,.6));for(let i=0;i<16;i++)mix(o,wood(110+R()*300,.3),R()**1.5*1.2,.6+R()*.5);mix(o,splash(2.4,.7),.15,.7);mix(o,voice(2.6,t=>110-t*26,t=>hump(t,2.6,.2),'o',.8,.3),.3,.7);mix(o,bubbles(3.4,60,110,420),.6,.4);return fin(o,.98,1.8)}],
  // chains, birds and Furies
  chain:[.6,{gap:.1,j:.08,rv:.35},()=>{const o=len(.9);for(let i=0;i<9;i++)mix(o,modal(.35,620+R()*900,[[1,1,.05],[1.62,.8,.04],[2.71,.6,.03],[4.3,.4,.015]]),i*.03+R()*.02,(.9-i*.07));mix(o,thud(.3,140,60,.06),0,.6);return fin(o)}],
  sling:[.55,{gap:.1,rv:.3},()=>{const o=whoosh(.6,400,3200,.55,.45);for(let i=0;i<5;i++)mix(o,modal(.25,900+R()*900,[[1,1,.04],[1.7,.7,.03]]),i*.03,.3);return fin(o)}],
  creak:[.4,{gap:.15,j:.12,rv:.3},()=>fin(nz(.4,t=>hump(t,.4,.4)*(.4+.6*Math.abs(Math.sin(t*150-t*t*120))),780,.12))],
  jarbreak:[.6,{gap:.08,j:.1,rv:.2},()=>{const o=crumble(.6,16,1100);mix(o,modal(.3,410,[[1,1,.05],[1.9,.7,.03],[3.3,.5,.02]]),0,1);mix(o,splash(.6,1.2),.04,.6);return fin(o,.95,1.5)}],
  screech:[.5,{gap:.25,j:.1,rv:.4},()=>fin(voice(.6,t=>620+240*Math.sin(t*7)-t*260,t=>hump(t,.6,.2),'e',1.1,.6),.9,1.5)],
  wings:[.45,{gap:.15,j:.1},()=>{const o=len(.6);for(let i=0;i<3;i++)mix(o,whoosh(.2,500,1300,.4,.7),i*.16,.9-i*.2);return fin(o)}],
  hiss:[.45,{gap:.2,j:.1,rv:.2},()=>fin(nz(.8,t=>hump(t,.8,.2)*(.8+.2*Math.sin(t*120)),t=>3600+900*Math.sin(t*6),.5))],
  // Cerberus and Hades
  bark:[.75,{gap:.16,j:.12,rv:.35},()=>fin(big(voice(.32,t=>175-t*230,t=>ad(t,.012,.09),'a',1.2,.5),.7),.95,2),()=>fin(big(voice(.34,t=>140-t*170,t=>ad(t,.012,.1),'o',1.3,.5),.7),.95,2),()=>fin(big(voice(.3,t=>215-t*290,t=>ad(t,.012,.08),'e',1.1,.5),.6),.95,2)],
  howl:[.8,{gap:.6,rv:.8,duck:.4},()=>{const o=len(2.4);[[98,0],[131,.12],[147,.26]].forEach(([f,t0])=>mix(o,voice(2,t=>f*(1+.5*Math.sin(Math.min(1,t/1.1)*1.6))*(1+.012*Math.sin(t*34)),t=>hump(t,2,.4),'u',.5,.15),t0,.7));return fin(o,.95,1.4)}],
  // all three heads at once: near, middle and far, each with its own throat, over one deep chest
  triroar:[1,{gap:1,rv:.6,duck:.6},()=>{const o=len(1.6),sw=d=>t=>t<.14?t/.14:t<.75?1:Math.max(0,1-(t-.75)/d);[[92,'o',0,1],[124,'a',.05,.75],[71,'a',.09,.9]].forEach(([f,v,t0,g],i)=>mix(o,voice(1.45,t=>f*(1+.22*Math.sin(Math.min(1,t/.7)*3.1))*(1+.03*Math.sin(t*(41+i*9))),sw(.6),v,1.2,.5),t0,g));mix(o,voice(1.4,t=>44-t*5,sw(.6),'o',.9,.4),0,.7);return fin(o,.96,2.1)}],
  // Minos's great bronze scales: the chains take the weight, then the pan comes down on the floor
  scales:[.55,{gap:.5,rv:.35},()=>{const o=len(1.1);for(let i=0;i<7;i++)mix(o,modal(.2,900+R()*500,[[1,1,.03],[2.6,.4,.02]]),i*.13+R()*.03,.25);mix(o,nz(1,t=>hump(t,1,.7)*(.6+.4*Math.sin(t*70)),t=>240+260*t,1.4),0,.9);return fin(o,.9,1.3)}],
  panslam:[.95,{gap:.4,rv:.45,duck:.4},()=>{const o=len(2);mix(o,thud(1,120,28,.26),0,1);mix(o,bronze(82,1.8),0,.55);mix(o,crumble(.6,12,600),.03,.4);return fin(o,.96,1.8)}],
  jaws:[.75,{gap:.15,j:.08,rv:.2},()=>{const o=voice(.5,t=>100+t*90,t=>hump(t,.4,.7),'e',1.3,.5);const n=len(.7);mix(n,o,0,.8);mix(n,wood(300,.2),.36,1.2);mix(n,wood(410,.2),.375,1);return fin(n,.95,1.9)}],
  bident:[.95,{gap:.2,rv:.5,duck:.4},()=>{const o=len(1.8);mix(o,thud(1.2,130,28,.34));mix(o,bronze(196,1.7),0,.7);mix(o,bronze(233,1.7),.03,.5);mix(o,crumble(1.2,26,320),.04,.6);return fin(o,.98,2.2)}],
  vanish:[.6,{gap:.3,rv:.8},()=>{const o=whoosh(1.1,3400,260,.12,.4);mix(o,voice(1,t=>147-t*30,t=>hump(t,1,.2),'u',.2,.5),0,.6);return fin(o)}],
  appear:[.7,{gap:.3,rv:.7,duck:.2},()=>{const o=len(1.3);mix(o,whoosh(.8,240,3000,.9,.4),0,.8);mix(o,thud(.6,120,34,.2),.7,1);mix(o,bronze(147,.6),.7,.4);return fin(o,.95,1.5)}],
  sentence:[.9,{gap:.6,rv:.9,duck:.5},()=>{const o=len(2.4);for(const m of[38,45,50,51])mix(o,voice(2.2,t=>mtof(m)*(1+.02*Math.exp(-t*4)),t=>hump(t,2.2,.15),'o',.5,.2),0,.6);mix(o,thud(1.4,90,26,.45),0,1);return fin(o,.95,1.6)}],
  // the meadow and the house
  hooves:[.5,{gap:.2,j:.08,rv:.2},()=>{const o=len(.9);for(let b=0;b<4;b++)[0,.06].forEach((d,i)=>mix(o,mix(thud(.12,190,80,.03),wood(560+i*80,.08),0,.5),b*.19+d,.9-b*.15));return fin(o)}],
  door:[.85,{gap:.1,j:.04,rv:.5,duck:.2},()=>{const o=len(1.6);mix(o,thud(.8,140,38,.2));mix(o,bronze(165,1.5),0,.9);mix(o,bronze(247,.9),.02,.4);mix(o,wood(150,.3),.01,.7);return fin(o,.97,2)}],
  forget:[.6,{gap:.4,rv:.9,duck:.5},()=>{const o=len(1.8);[81,78,74,69,66].forEach((m,i)=>mix(o,bell(mtof(m)*(1-i*.006),1,1.5),i*.12,.6-i*.07));mix(o,whoosh(1.6,2400,260,.15,.4),0,.5);return fin(o)}],
  lots:[.55,{gap:.2,j:.08,rv:.25},()=>{const o=len(.8);for(let i=0;i<11;i++)mix(o,stone(640+R()*500,.09,.7),i*.055+R()*.03,.4+R()*.5);mix(o,bronze(330,.5),0,.2);return fin(o)}],
  // the lesson
  lesson_new:[.42,{gap:.2,rv:.2},()=>{const o=len(.7);mix(o,nz(.16,t=>hump(t,.16,.3),t=>2200+5000*t,.6),0,.7);mix(o,pluck(69,.6,.7),.08,.8);return fin(o)}],
  lesson_ok:[.72,{gap:.25,rv:.45,duck:.3},()=>{const o=len(1.6);[[62,0],[69,.09],[74,.18],[78,.18],[81,.27]].forEach(([m,t])=>mix(o,pluck(m,1.2,.85),t,.7));mix(o,bell(mtof(86),1,1.5),.27,.45);mix(o,bell(mtof(93),.8,1.2),.33,.22);mix(o,thud(.35,150,62,.08),.18,.7);return fin(o)}],
  lesson_try:[.42,{gap:.4,rv:.25},()=>{const o=len(1);mix(o,pluck(66,.8,.4),0,.8);mix(o,pluck(64,.9,.4),.16,.8);return fin(o)}],
  lesson_done:[.85,{gap:1,rv:.55,duck:.6},()=>{const o=len(3);[[62,0,.16],[62,.18,.14],[69,.34,.3],[66,.66,.16],[69,.84,.16],[74,1.02,1.4]].forEach(([m,t,d])=>{mix(o,voice(d+.15,()=>mtof(m),e=>hump(e,d+.15,.1),'a',.05,.03),t,.6);mix(o,pluck(m,1.2,.8),t,.6);mix(o,pluck(m-12,1.2,.5),t,.5)});for(const t of[0,.34,1.02])mix(o,thud(.6,140,46,.16),t,.8);[74,78,81,86,90].forEach((m,i)=>mix(o,bell(mtof(m),1.4,1.6),1.04+i*.07,.35));return fin(o,.95,1.2)}],
  slide:[.2,{gap:.07},()=>fin(wood(640,.07))],page:[.4,{gap:.15,j:.08},()=>fin(nz(.32,t=>hump(t,.32,.45)*(.6+.4*Math.sin(t*190)),t=>1500+4200*t,.6))],
  // film: Sisyphus and the stone
  grunt:[.5,{gap:.2,j:.08,rv:.25},()=>fin(voice(.5,t=>118+26*Math.sin(t*6),t=>hump(t,.5,.55),'u',.6,.35)),()=>fin(voice(.6,t=>108+34*Math.sin(t*5),t=>hump(t,.6,.6),'o',.6,.35))],
  heave:[.7,{gap:.4,rv:.35},()=>fin(voice(1.2,t=>104+70*t*t,t=>hump(t,1.2,.75),'o',.7,.35),.92,1.3)],
  gasp:[.35,{gap:.3,rv:.25},()=>fin(nz(.45,t=>hump(t,.45,.7),t=>900+1500*t,.35))],
  sigh:[.45,{gap:.4,rv:.35},()=>{const o=nz(1.3,t=>hump(t,1.3,.2),t=>1500-700*t,.35);mix(o,voice(1.1,t=>150-t*42,t=>hump(t,1.1,.2),'a',.15,.5),0,.7);return fin(o)}],
  chuckle:[.5,{gap:.5,rv:.35},()=>{const o=len(1.3);for(let i=0;i<5;i++)mix(o,voice(.2,t=>165-i*8-t*120,t=>ad(t,.02,.06),'a',.3,.4),i*.19,1-i*.13);return fin(o)}],
  step:[.3,{gap:.12,j:.15},()=>fin(mix(nz(.13,t=>ad(t,.01,.03),1300,.9),thud(.14,110,60,.03),0,.7)),()=>fin(mix(nz(.13,t=>ad(t,.014,.035),1000,.9),thud(.14,100,56,.03),0,.7))],
  scrape:[.45,{gap:.25,j:.1,rv:.15},()=>{const o=nz(.8,t=>hump(t,.8,.4)*(.5+.5*Math.abs(Math.sin(t*37))),t=>500+300*Math.sin(t*9),.5);mix(o,crumble(.7,10,420),.05,.35);return fin(o)}],
  teeter:[.5,{gap:.3,rv:.3},()=>{const o=len(1.1);[0,.34,.6,.78].forEach((t,i)=>mix(o,stone(150+i*16,.3,1.6),t,.9-i*.16));return fin(o)}],
  blink:[.22,{gap:.08,j:.06,rv:.3},()=>fin(mix(stone(980,.06,.6),bell(mtof(90),.25,.3),.01,.3))],
  awaken:[.55,{gap:.6,rv:.75},()=>{const o=len(2.6);[50,57,62,66,69].forEach((m,i)=>mix(o,voice(2.3,()=>mtof(m),t=>hump(t,2.3,.5),'u',.06,.06),i*.05,.4));[74,81,86].forEach((m,i)=>mix(o,bell(mtof(m),1.2,1.8),.5+i*.22,.25));return fin(o)}],
  curious:[.4,{gap:.4,rv:.45},()=>fin(swell(1.1,[[74,0,.6],[76,.14,.5],[81,.32,.7]]))],
  // film: the entrances and the way out
  rowing:[.55,{gap:.5,rv:.4},()=>{const o=len(1.8);mix(o,wood(120,.4),0,.7);mix(o,nz(.35,t=>hump(t,.35,.4)*(.4+.6*Math.abs(Math.sin(t*90))),600,.15),.05,.5);mix(o,splash(1,.6),.4,.7);mix(o,thud(.8,90,34,.18),.4,.8);return fin(o)}],
  quake:[.75,{gap:.8,rv:.4,duck:.2},()=>{const o=nz(2.6,t=>hump(t,2.6,.35),t=>130+60*Math.sin(t*17),.8);mix(o,crumble(2.4,30,260),.1,.35);return fin(o,.95,1.6)}],
  pawfall:[.8,{gap:.25,j:.06,rv:.45},()=>fin(mix(thud(.9,90,28,.24),crumble(.6,9,300),.02,.35),.95,1.9)],
  dogbreath:[.5,{gap:.6,rv:.35},()=>fin(voice(1.5,t=>54-t*6,t=>hump(t,1.5,.35),'o',1.2,1.1),.9,1.5)],
  torch:[.5,{gap:.1,j:.08,rv:.35},()=>fin(mix(nz(.8,t=>ad(t,.03,.17),t=>500+2300*Math.exp(-t*8),.9),thud(.3,120,60,.06),0,.5))],
  gate:[.9,{gap:1,rv:.7,duck:.4},()=>{const o=len(3.4);mix(o,mk(2.4,t=>Math.sin(TAU*(58+9*Math.sin(t*2.2))*t)*hump(t,2.4,.4)*(.35+.65*Math.abs(Math.sin(t*46)))),0,.7);mix(o,nz(2.4,t=>hump(t,2.4,.4)*(.5+.5*Math.sin(t*70)),420,.25),0,.6);mix(o,bronze(82.4,2),2.1,.8);mix(o,thud(1.1,110,28,.3),2.1,1);return fin(o,.96,1.7)}],
  title:[.95,{gap:1,rv:.8,duck:.7},()=>{const o=len(3.2);mix(o,thud(1.6,120,28,.5));mix(o,bronze(73.4,3),0,.7);for(const m of[38,50,57,62])mix(o,voice(2.6,()=>mtof(m),t=>ad(t,.05,.7),'a',.1,.08),0,.5);mix(o,crumble(1,12,300),.03,.35);return fin(o,.97,1.7)}],
  dawn:[.75,{gap:1,rv:.8,duck:.3},()=>{const o=len(4.6);[50,57,62,66,69,74].forEach((m,i)=>mix(o,voice(4.4-i*.3,()=>mtof(m),t=>hump(t,4.4-i*.3,.6),'a',.05,.06),i*.3,.4));[74,78,81,86,90].forEach((m,i)=>mix(o,bell(mtof(m),1.6,2),1.7+i*.2,.22));return fin(o)}],
  birds:[.22,{gap:.5,j:.06,rv:.4},()=>{const o=len(1.8);for(let i=0;i<9;i++){const f=2500+R()*1500,d=R()<.5?1:-1;let ph=0;mix(o,mk(.11,t=>{ph+=TAU*f*(1+d*t*2.4)/SR;return Math.sin(ph)*hump(t,.11,.4)}),(i/9)*1.5+R()*.08,.4+R()*.6)}return fin(o)}],
  // screens
  tap:[.35,{gap:.04},()=>fin(mix(wood(520,.1),stone(700,.08),0,.4))],
  back:[.32,{gap:.04},()=>fin(wood(360,.12))],
  open_panel:[.35,{gap:.1},()=>fin(whoosh(.3,700,2400,.5,.7))],
  buy:[.6,{rv:.35},()=>{const o=len(1.2);for(let i=0;i<5;i++)mix(o,bell(mtof(84+[0,3,7,10,12][i]),.3,.4),i*.035,.4);[62,69,74].forEach((m,i)=>mix(o,pluck(m,1,.7),.14+i*.025,.7));mix(o,thud(.3,140,60,.07),.14,.6);return fin(o)}],
  fuse:[.85,{rv:.6,duck:.5},()=>{const o=len(2.2);mix(o,whoosh(.8,200,3600,.85,.5),0,.7);mix(o,thud(1,150,32,.3),.68,1);mix(o,bronze(147,1.5),.68,.6);[62,69,74,78,81,86].forEach((m,i)=>mix(o,bell(mtof(m),1,1.4),.72+i*.06,.35));return fin(o,.97,1.6)}],
  deny:[.4,{gap:.12},()=>fin(mix(mix(len(.35),wood(170,.15)),wood(150,.15),.11,1))],
  claim:[.55,{rv:.35},()=>fin(swell(1.2,[[74,0,.6],[78,.06,.6],[81,.12,.7],[86,.18,.8]]))],
  levelup:[.7,{rv:.5,duck:.4},()=>{const o=swell(2,[[62,0,.5],[66,.1,.5],[69,.2,.6],[74,.3,.8],[81,.42,.8],[86,.42,.5]]);[50,57,62].forEach(m=>mix(o,voice(1.4,()=>mtof(m),t=>ad(t,.08,.45),'a',.06,.05),.4,.3));return fin(o)}],
  ...Object.fromEntries(['','_rare','_epic','_legendary'].map((q,T)=>['chest_shake'+q,[.5+T*.12,{gap:.4,rv:.2+T*.15,duck:.15+T*.2},()=>{const o=len(1.2);let t=0,g=.17-T*.012;while(t<1){mix(o,stone(230+R()*90+t*60*T,.14),t,.35+t*.5);mix(o,bell(mtof(86+R()*3),.16,.2),t+.02,.12+t*.25);t+=g;g=Math.max(.035,g*(.86-T*.02))}mix(o,whoosh(1.15,240,1500+T*1000,.93,.5),0,.3+T*.18);if(T)[50,57,62,66,69].slice(0,1+T).forEach((m,i)=>mix(o,voice(1.1,t=>mtof(m)*(1+t*.06*T),t=>hump(t,1.12,.9),'u',.1,.1),0,.2+T*.09));if(T>1)mix(o,mk(1.1,t=>Math.sin(TAU*(44+t*26)*t)*hump(t,1.1,.92)),0,.5);return fin(o,.95,1.3)}]])),
  chest_open:[.8,{rv:.5,duck:.4},()=>{const o=len(1.6);mix(o,mk(.6,t=>Math.sin(TAU*(70+40*t)*t)*hump(t,.6,.7)*(.4+.6*Math.abs(Math.sin(t*90)))),0,.7);mix(o,stone(96,.7,3),.5,1);mix(o,whoosh(1,500,4200,.4,.5),.5,.6);return fin(o,.95,1.5)}],
  reveal:[.55,{rv:.4},()=>fin(swell(1,[[69,0,.7],[74,.07,.8]]))],
  reveal_rare:[.65,{rv:.55,duck:.3},()=>fin(swell(1.7,[[69,0,.6],[74,.08,.7],[78,.16,.7],[81,.24,.8],[86,.32,.7]]))],
  reveal_epic:[.8,{rv:.65,duck:.5},()=>{const o=swell(2.4,[[62,0,.6],[69,.08,.6],[74,.16,.7],[78,.24,.7],[81,.32,.8],[86,.4,.8],[90,.5,.7]]);mix(o,thud(.8,140,36,.24),0,.9);[50,57,62].forEach(m=>mix(o,voice(1.8,()=>mtof(m),t=>hump(t,1.8,.3),'a',.06,.05),0,.35));return fin(o)}],
  reveal_legendary:[1,{rv:.8,duck:.8},()=>{const o=len(3.6);mix(o,whoosh(.9,200,4200,.9,.5),0,.6);mix(o,thud(1.4,150,28,.42),.8,1);mix(o,bronze(73.4,2.6),.8,.6);[62,66,69,74,78,81,86,90,93].forEach((m,i)=>mix(o,bell(mtof(m),1.6,1.8),.82+i*.07,.38));for(const m of[50,57,62,66,69])mix(o,voice(2.6,()=>mtof(m),t=>hump(t,2.6,.2),'a',.06,.05),.8,.3);return fin(o,.97,1.4)}],
  revive:[.85,{rv:.6,duck:.6},()=>{const o=len(2);mix(o,mix(thud(.3,70,40,.07),thud(.3,64,38,.08),.17,.8),0,.9);mix(o,whoosh(1.1,200,3800,.85,.5),.3,.6);mix(o,thud(.8,150,40,.22),1.2,1);[62,69,74,81].forEach((m,i)=>mix(o,bell(mtof(m),.8,1.3),1.2+i*.03,.4));return fin(o,.95,1.4)}],
  // a miniboss is felled: two quick horn calls, then the held chord with a drum, .3 s in, as the words appear
  felled:[.7,{rv:.55,gap:1,duck:.3},()=>{const o=len(2.1);const h=(m,t0,d,g)=>mix(o,voice(d,()=>mtof(m),t=>hump(t,d,.08),'a',.05,.03),t0,g);[[62,0,.2],[62,.15,.2],[69,.3,1.5]].forEach(([m,t,d])=>{h(m,t,d+.1,.7);h(m-12,t,d+.1,.5)});h(66,.3,1.55,.35);h(74,.3,1.55,.35);mix(o,thud(.8,130,40,.24),.3,1);return fin(o,.95,1.4)}],
  win:[.85,{rv:.6},()=>{const o=len(3.6);const h=(m,t0,d,g)=>mix(o,voice(d,()=>mtof(m),t=>hump(t,d,.08),'a',.05,.03),t0,g);[[62,0,.3],[62,.26,.2],[62,.42,.2],[69,.58,.6],[66,1.1,.3],[69,1.36,.3],[74,1.62,1.9]].forEach(([m,t,d])=>{h(m,t,d+.12,.7);h(m-12,t,d+.12,.5);h(m+4>78?81:m+7,t,d+.12,.25)});for(const t of[0,.58,1.62])mix(o,thud(.8,130,40,.22),t,.8);[74,78,81,86,90].forEach((m,i)=>mix(o,bell(mtof(m),1.5,1.7),1.66+i*.08,.35));return fin(o,.95,1.3)}],
  lose:[.75,{rv:.6},()=>{const o=len(2.8);[[62,0],[60,.3],[58,.6],[57,.9]].forEach(([m,t])=>{mix(o,pluck(m,1.6,.4),t,.8);mix(o,pluck(m-12,1.6,.3),t,.7)});mix(o,crumble(1,10,240),.1,.3);mix(o,thud(1.2,70,30,.4),1.2,.9);return fin(o)}],
};
// ---------- instruments for the music ----------
const table=(h,f)=>{const n=1024,a=new Float32Array(n+1);for(let i=0;i<=n;i++){let v=0;for(let k=1;k<=h;k++)v+=f(k)*Math.sin(TAU*k*i/n+k*k*.7);a[i]=v}return a};
const form=(f0,F)=>k=>{let g=0;const f=f0*k;for(const[c,w,a]of F)g+=a*Math.exp(-(((f-c)/w)**2));return g*k**-.35};
// a held note that loops without a click: every wobble fits the loop a whole number of times
const held_=(m,F,voices,det,vib,breath=0)=>{const S=2,f0=mtof(m),T=table(Math.min(40,Math.floor(9000/f0)),form(f0,F)),o=len(S),n=o.length;for(let v=0;v<voices;v++){const f=Math.round(f0*2**((voices>1?(v/(voices-1)-.5)*det:0)/1200)*S)/S,a=R()*6.28,w=vib*(.7+R()*.6),r=voices>1?9+Math.floor(R()*4):11,p0=R();for(let i=0;i<n;i++){const t=i/n;let p=(f*S*t+p0+w*f0*S/ (TAU*r)*Math.sin(TAU*r*t+a))*1024%1024;if(p<0)p+=1024;const j=p|0;o[i]+=T[j]+(T[j+1]-T[j])*(p-j)}}
  if(breath){const F2=filt(.5);const b=mk(S,()=>F2.run(N(),2400).b);for(let i=0;i<n;i++){const e=Math.min(1,i/2000,(n-i)/2000);o[i]+=b[i]*breath*e}}
  let mx=0;for(const x of o)mx=Math.max(mx,Math.abs(x));for(let i=0;i<n;i++)o[i]*=.8/mx;return o};
const CH=[[650,220,1],[1080,260,.55],[2600,500,.16],[250,260,.6]],AU=[[900,500,1],[1700,600,.8],[3000,900,.35],[420,300,.5]],HO=[[420,420,1],[1000,700,.55],[1900,900,.2]],ST=[[220,400,1],[700,700,.6],[1600,1200,.25]];
const INST={
  lyre:{at:[50,57,64,71,78],make:m=>fin(pluck(m,1.9,.75)),rel:.25},
  low:{at:[31,38,45],make:m=>fin(mix(pluck(m,1.4,.3),thud(.2,mtof(m)*2,mtof(m),.05),0,.25),.9,1.3),rel:.12},
  bell:{at:[74,86],make:m=>fin(bell(mtof(m),1.6,2.2)),rel:.5},
  choir:{at:[45,52,59,66],make:m=>held_(m,CH,5,26,.0035),loop:1,att:.35,rel:.6},
  aulos:{at:[62,69,76],make:m=>held_(m,AU,2,9,.004,.05),loop:1,att:.035,rel:.09},
  horn:{at:[45,52,59],make:m=>held_(m,HO,3,10,.0015),loop:1,att:.06,rel:.18},
  string:{at:[38,45,52],make:m=>held_(m,ST,3,14,.001),loop:1,att:.008,rel:.06},
  boom:{at:[0],make:()=>fin(mix(mix(thud(1,115,52,.17),thud(.5,190,104,.08),0,.45),nz(.12,t=>ad(t,.002,.03),500,.9),0,.35),.95,1.6)},
  war:{at:[0],make:()=>fin(mix(mix(mix(thud(1.1,110,46,.17),thud(.8,210,96,.12),.006,.75),nz(.3,t=>ad(t,.003,.05),420,.9),0,1),nz(.05,t=>Math.exp(-t*120),1900,.9),0,.5),.97,2.4)},
  doum:{at:[0],make:()=>fin(mix(thud(.5,140,72,.11),nz(.05,t=>Math.exp(-t*90),900,.9),0,.3))},
  tek:{at:[0],make:()=>fin(mix(modal(.18,310,[[1,1,.035],[1.59,.7,.03],[2.14,.6,.022],[3.6,.4,.012]]),nz(.05,t=>Math.exp(-t*100),3000,.8),0,.8))},
  ka:{at:[0],make:()=>fin(mix(modal(.12,430,[[1,1,.02],[1.7,.6,.016],[2.9,.5,.01]]),nz(.04,t=>Math.exp(-t*150),4200,.8),0,.7))},
  shake:{at:[0],make:()=>fin(nz(.09,t=>hump(t,.09,.25),6200,.8,'h'))},
  sist:{at:[0],make:()=>{const o=len(.3);for(let i=0;i<5;i++)mix(o,modal(.2,3100+i*640,[[1,1,.04],[1.7,.6,.03]]),R()*.03,.5);return fin(o)}},
  drip:{at:[0],make:()=>fin(bubbles(.3,1,700,1000))},
};
// ---------- the songs ----------
// Steps are the smallest beat. Notes are steps of the song's scale, 0 is home. Each part belongs to a layer that fades in with the excitement.
const DOR=[0,2,3,5,7,9,10],AEO=[0,2,3,5,7,8,10],HIJ=[0,1,4,5,7,8,10],PHR=[0,1,3,5,7,8,10];
const deg=(s,d)=>{const o=Math.floor(d/7);return s[d-o*7]+12*o};
const seq=s=>s.trim().split(/\s+/).map(x=>{const[a,b]=x.split(':');return[a=='-'?null:+a,+b]});
const SONGS={
  menu:{root:50,scale:DOR,step:.21,bar:8,chords:[0,0,-1,0,3,3,-1,0],vol:.8,parts:[
    {i:'choir',l:0,g:.17,pad:[0,4,7]},{i:'lyre',l:0,g:.5,arp:[0,4,7,9,11,9,7,4],soft:1},{i:'low',l:0,g:.5,pat:'0.......'},{i:'boom',l:0,g:.35,pat:'x.......'},
    {i:'aulos',l:0,g:.13,oct:1,from:8,mel:'4:6 3:2 2:8 1:6 2:2 0:8 3:4 5:4 4:8 3:3 2:3 1:2 0:8'},{i:'bell',l:0,g:.09,oct:2,rnd:.09}]},
  // before a boss: almost nothing, and it is getting closer
  dread:{root:38,scale:PHR,step:.32,bar:8,chords:[0,0,1,0],vol:.9,parts:[{i:'choir',l:0,g:.22,oct:1,pad:[0,1]},{i:'war',l:0,g:.42,pat:'x.x.....'},{i:'low',l:0,g:.45,pat:'0.......'},{i:'bell',l:0,g:.05,oct:3,rnd:.06}]},
  // out of the ground, into the light
  ending:{root:50,scale:[0,2,4,5,7,9,11],step:.2,bar:8,chords:[0,0,3,3,4,4,0,0,5,5,3,3,4,4,0,0],vol:.95,parts:[
    {i:'choir',l:0,g:.2,pad:[0,2,4]},{i:'lyre',l:0,g:.46,arp:[0,4,7,9,11,9,7,4]},{i:'low',l:0,g:.5,oct:-1,pat:'0.......'},{i:'aulos',l:0,g:.17,oct:1,from:4,mel:'4:6 3:2 2:8 1:4 2:4 4:8 7:6 6:2 4:8 5:4 4:4 2:8 2:6 4:2 5:8 7:6 5:2 4:8 1:4 2:4 1:8 0:16'},
    {i:'bell',l:0,g:.08,oct:2,rnd:.1},{i:'boom',l:0,g:.36,from:8,pat:'x...x...'},{i:'horn',l:0,g:.17,from:12,mel:'0:16 3:16 4:16 0:16'}]},
  // the goddess who pities him: a slow lyre, a soft choir, one pipe
  goddess:{root:50,scale:DOR,step:.3,bar:8,chords:[0,3,-1,0],vol:.8,parts:[{i:'choir',l:0,g:.2,pad:[0,2,4]},{i:'lyre',l:0,g:.42,arp:[0,4,7,9,8,7,4,2],soft:1},{i:'aulos',l:0,g:.1,oct:1,from:1,mel:'4:5 3:3 2:6 1:2 2:8 0:8'},{i:'bell',l:0,g:.05,oct:2,rnd:.06}]},
  // the long push up the hill
  opening:{root:38,scale:AEO,step:.3,bar:8,chords:[0,0,-2,-2,3,3,-3,-3],vol:.95,parts:[
    {i:'choir',l:0,g:.2,oct:1,pad:[0,4]},{i:'war',l:0,g:0.33,pat:'x...x...'},{i:'low',l:0,g:.5,pat:'0.......'},{i:'string',l:0,g:.16,from:2,pat:'0.0.0.0.'},{i:'horn',l:0,g:.2,oct:1,from:4,mel:'0:6 2:2 4:8 5:6 4:2 2:8 3:4 5:4 7:8 6:6 4:2 6:8'}]},
  shallows:{root:50,scale:DOR,step:.133,bar:7,chords:[0,0,-1,0,3,3,-1,0,0,2,-1,0,3,1,-1,0],vol:.9,parts:[
    {i:'choir',l:0,g:.1,pad:[0,4]},{i:'lyre',l:0,g:.42,arp:[0,4,7,4,9,7,4]},{i:'low',l:1,g:.62,pat:'0..0.4.'},
    {i:'doum',l:1,g:.6,pat:'x..x.x.',v:[1,.5,.62]},{i:'tek',l:2,g:.3,pat:'..x.x.x'},{i:'shake',l:2,g:.13,pat:'xxxxxxx'},{i:'sist',l:3,g:.12,pat:'x..x.x.'},
    {i:'aulos',l:2,g:.2,oct:1,every:[1,2],mel:'0:3 2:2 4:2 3:3 2:2 1:2 1:3 3:2 1:2 2:3 1:2 0:2 5:3 4:2 3:2 5:3 6:2 5:2 3:3 1:2 -1:2 0:7'},
    {i:'aulos',l:2,g:.2,oct:1,every:[3],mel:'4:3 4:1 5:1 4:2 6:3 5:2 4:2 5:3 3:2 1:2 4:5 2:2 5:3 7:2 5:2 3:3 5:2 3:2 3:1 4:1 3:1 1:2 -1:2 0:7'},
    {i:'lyre',l:3,g:.34,oct:2,every:[0,2],mel:'0:1 2:1 4:1 2:2 0:2 0:1 2:1 4:1 5:2 4:2 1:1 3:1 5:1 3:2 1:2 0:1 2:1 4:1 7:4'},
    {i:'war',l:4,g:0.45,pat:'x..x...'},{i:'string',l:4,g:.2,pat:'00.0.0.'}]},
  styx:{root:45,scale:AEO,step:.125,bar:12,chords:[0,0,-2,-2,3,3,-3,-3,0,0,-2,-1,3,-2,-3,0],vol:.95,parts:[
    {i:'choir',l:0,g:.17,oct:1,pad:[0,2,4]},{i:'lyre',l:0,g:.36,oct:1,arp:[0,2,4,7,9,7,4,7,2,4,0,2]},{i:'low',l:0,g:.55,pat:'0.....0.....'},{i:'drip',l:0,g:.12,rnd:.07},
    {i:'boom',l:1,g:.6,pat:'x.....x...x.',v:[1,.6,.35]},{i:'bell',l:1,g:.1,oct:3,pat:'..4.....2...'},{i:'tek',l:2,g:.24,pat:'...x.x...x.x'},{i:'shake',l:2,g:.11,pat:'x.xx.xx.xx.x'},
    {i:'aulos',l:2,g:.16,oct:2,every:[1,3],mel:'4:6 2:6 4:9 5:3 5:6 3:6 2:12 3:6 5:6 7:9 5:3 4:6 6:6 4:12'},
    {i:'war',l:4,g:0.42,pat:'x.....x..x..'},{i:'string',l:4,g:.22,oct:0,pat:'0.00.00.00.0'},{i:'horn',l:4,g:.16,oct:1,every:[1,3],mel:'0:12 2:6 1:6 -2:12 0:12 3:12 5:12 4:24'}]},
  credits:{root:50,scale:DOR,step:.165,bar:7,chords:[0,0,-1,0,3,3,-1,0,2,2,-1,-1,3,1,-1,0],vol:.85,parts:[
    {i:'choir',l:0,g:.15,pad:[0,4]},{i:'lyre',l:0,g:.42,arp:[0,4,7,4,9,7,4]},{i:'low',l:0,g:.55,pat:'0..0.4.'},{i:'doum',l:0,g:.38,from:4,pat:'x..x.x.',v:[1,.5,.6]},{i:'sist',l:0,g:.05,from:8,pat:'x..x.x.'},
    {i:'aulos',l:0,g:.16,oct:1,every:[1,2],mel:'0:3 2:2 4:2 3:3 2:2 1:2 1:3 3:2 1:2 2:3 1:2 0:2 5:3 4:2 3:2 5:3 6:2 5:2 3:3 1:2 -1:2 0:7'},{i:'lyre',l:0,g:.36,oct:1,every:[0,3],mel:'4:7 2:3 1:2 0:2 1:7 0:7 5:3 4:2 3:2 5:7 3:3 1:2 -1:2 0:7'}]},
  shop:{root:55,scale:HIJ,step:.16,bar:8,chords:[0,0,3,0,1,1,-1,0],vol:.75,parts:[
    {i:'low',l:0,g:.5,oct:-1,pat:'0...4...'},{i:'lyre',l:0,g:.28,pat:'..7.9.7.'},{i:'doum',l:0,g:.34,pat:'x.....x.'},{i:'ka',l:0,g:.14,pat:'..x.x..x'},{i:'sist',l:0,g:.05,pat:'....x...'},
    {i:'lyre',l:0,g:.42,oct:1,every:[1,2],mel:'0:2 1:1 2:1 1:2 0:2 4:3 3:1 2:4 3:2 4:1 5:1 4:2 3:2 2:2 1:2 0:4 1:2 3:2 5:2 3:2 4:1 3:1 2:2 1:4 -1:2 1:2 3:2 1:2 0:8'},
    {i:'aulos',l:0,g:.09,oct:1,every:[3],mel:'4:6 5:2 4:8 5:4 3:4 2:8 3:6 5:2 4:4 3:4 1:4 -1:4 0:8'}]},
  charon:{root:38,scale:HIJ,step:.104,bar:16,chords:[0,0,1,0,0,0,-1,0,3,3,1,1,0,-1,1,0],vol:1,parts:[
    // the drum a galley rows to
    {i:'war',l:0,g:0.48,pat:'x.......x.......'},{i:'boom',l:0,g:.45,pat:'......x.......x.'},{i:'choir',l:0,g:0.16,oct:1,pad:[0,4]},
    {i:'string',l:0,g:0.32,pat:'0..0..0.0..0..0.'},{i:'low',l:1,g:.6,pat:'0.....0...4.....'},
    {i:'doum',l:1,g:.45,pat:'..x..x....x..x..'},{i:'tek',l:1,g:.27,pat:'....x.......x..x'},{i:'shake',l:2,g:.12,pat:'x.xxx.xxx.xxx.xx'},
    {i:'lyre',l:1,g:0.46,oct:2,arp:[0,null,4,7,null,4,2,null,0,null,4,7,null,9,7,4]},
    {i:'aulos',l:2,g:0.23,oct:2,every:[1,3],mel:'0:6 1:2 2:8 1:4 0:4 -1:4 0:4 1:6 3:2 5:4 3:4 2:8 0:8 4:6 5:2 4:4 2:4 4:12 5:4 6:4 5:4 3:4 1:4 0:16'},
    // second mode: the dead sing
    {i:'choir',l:5,g:0.35,oct:2,pad:[0,2,4]},{i:'bell',l:5,g:.09,oct:4,pat:'0.......1.......'},{i:'ka',l:5,g:.24,pat:'x..x..x...x.x...'},
    // third mode: everything rows at once
    {i:'war',l:6,g:0.37,pat:'....x..x....x.xx'},{i:'horn',l:6,g:0.35,oct:1,mel:'0:8 1:8 0:12 -1:4 1:8 3:8 2:16 4:8 5:8 4:12 2:4 3:8 1:8 0:16'},{i:'string',l:6,g:0.23,oct:1,pat:'0000000000000000'}]},
  // ---- past Charon ----
  // fire: five beats that never settle
  phlegethon:{root:40,scale:HIJ,step:.118,bar:10,chords:[0,0,1,0,3,3,1,0,-1,-1,1,0,3,1,-1,0],vol:.95,parts:[
    {i:'choir',l:0,g:.12,oct:1,pad:[0,4]},{i:'lyre',l:0,g:.4,oct:1,arp:[0,4,7,4,9,7,8,7,4,2]},{i:'low',l:0,g:.6,pat:'0..0..0.4.'},{i:'boom',l:1,g:.65,pat:'x..x..x.x.',v:[1,.55,.8,.5]},
    {i:'tek',l:1,g:.28,pat:'..x..x.x.x'},{i:'shake',l:2,g:.13,pat:'xxxxxxxxxx'},{i:'string',l:2,g:.17,pat:'0.00.00.0.'},{i:'aulos',l:2,g:.2,oct:2,every:[1,3],mel:'0:3 1:3 2:4 4:3 3:3 2:4 1:3 3:3 5:4 4:6 2:4 5:3 6:3 7:4 6:3 5:3 3:4 3:3 2:3 1:4 0:10'},
    {i:'war',l:4,g:.5,pat:'x..x..x.xx'},{i:'horn',l:4,g:.24,oct:1,every:[0,2],mel:'0:6 1:4 0:10 3:6 1:4 0:10 5:6 4:4 3:10 1:6 -1:4 0:10'}]},
  // the pit: chains and anvils, very slow and very deep
  tartarus:{root:36,scale:PHR,step:.15,bar:12,chords:[0,0,1,0,0,-1,1,0,3,3,1,1,-1,-1,0,0],vol:1,parts:[
    {i:'choir',l:0,g:.2,oct:1,pad:[0,4,7]},{i:'war',l:0,g:.5,pat:'x.....x.....'},{i:'low',l:0,g:.6,pat:'0.....0..1..'},{i:'bell',l:0,g:.07,oct:3,pat:'....7.....4.'},{i:'lyre',l:0,g:.26,oct:2,arp:[0,null,4,null,7,null,8,null,7,null,4,null]},
    {i:'ka',l:1,g:.24,pat:'..x..x..x.xx'},{i:'boom',l:1,g:.5,pat:'...x.....x.x'},{i:'string',l:2,g:.24,pat:'0.00.00.00.0'},{i:'sist',l:2,g:.1,pat:'x..x..x..x..'},
    {i:'horn',l:2,g:.24,oct:1,every:[1,3],mel:'0:12 1:12 3:12 1:6 0:6 4:12 3:12 1:12 0:12'},{i:'war',l:4,g:.45,pat:'...x..x..x.x'},{i:'choir',l:4,g:.22,oct:2,pad:[0,2]}]},
  // the grey meadow: gentle, a tune half remembered
  asphodel:{root:53,scale:[0,2,4,6,7,9,11],step:.155,bar:9,chords:[0,0,1,1,-2,-2,1,0,0,2,1,1,-2,-3,1,0],vol:.85,parts:[
    {i:'choir',l:0,g:.17,pad:[0,4]},{i:'lyre',l:0,g:.4,arp:[0,4,7,2,4,9,0,7,4]},{i:'low',l:0,g:.48,oct:-1,pat:'0.....4..'},{i:'bell',l:0,g:.08,oct:1,rnd:.1},
    {i:'doum',l:1,g:.4,pat:'x..x..x..',v:[1,.5,.6]},{i:'shake',l:1,g:.08,pat:'x.xx.xx.x'},{i:'tek',l:2,g:.2,pat:'..x..x..x'},
    {i:'aulos',l:1,g:.17,oct:1,every:[1,2],mel:'4:6 2:3 3:6 1:3 5:6 4:3 3:3 2:3 1:3 0:6 2:3 4:9 5:3 3:3 1:3 0:9'},{i:'boom',l:4,g:.6,pat:'x..x.x...'},{i:'string',l:4,g:.18,oct:-1,pat:'0..00.0..'}]},
  // Hades at home: a slow march with everyone in it
  palace:{root:43,scale:AEO,step:.13,bar:16,chords:[0,0,-2,-2,3,3,-3,-3,0,-1,-2,-3,3,-2,-3,0],vol:.95,parts:[
    {i:'choir',l:0,g:.18,oct:1,pad:[0,2,4]},{i:'low',l:0,g:.6,pat:'0.......4.......'},{i:'lyre',l:0,g:.36,oct:1,arp:[0,4,7,9,7,4,2,4,0,4,7,11,9,7,4,2]},{i:'war',l:0,g:.38,pat:'x...........x...'},
    {i:'boom',l:1,g:.6,pat:'x.....x.x.......',v:[1,.5,.8]},{i:'tek',l:1,g:.26,pat:'....x.......x.xx'},{i:'shake',l:2,g:.1,pat:'x.x.x.x.x.x.x.x.'},{i:'string',l:2,g:.17,pat:'0.0.0.000.0.0.00'},
    {i:'horn',l:2,g:.22,oct:1,every:[0,2],mel:'0:8 2:4 4:4 5:12 4:4 3:8 5:8 4:16 7:8 4:8 5:8 3:8 2:6 1:2 4:8 0:16'},{i:'aulos',l:2,g:.16,oct:2,every:[1,3],mel:'4:12 3:4 2:16 5:12 4:4 1:16 2:8 3:8 4:12 5:4 6:16 4:16'},{i:'war',l:4,g:.5,pat:'x...x.x.x...x.xx'}]},
};
Object.assign(SONGS,{
  // three heads, so everything comes in threes against a fast four
  cerberus:{root:40,scale:PHR,step:.1,bar:12,chords:[0,0,1,0,0,-1,1,0,3,3,1,1,0,2,1,0],vol:1,parts:[
    {i:'war',l:0,g:.5,pat:'x..x..x.x.x.'},{i:'string',l:0,g:.3,pat:'0.00.00.00.0'},{i:'choir',l:0,g:.14,oct:1,pad:[0,4]},{i:'low',l:0,g:.6,pat:'0.....0..1..'},
    {i:'doum',l:1,g:.5,pat:'x..xx.x..x.x'},{i:'tek',l:1,g:.28,pat:'..x..x..x.xx'},{i:'shake',l:2,g:.12,pat:'xxxxxxxxxxxx'},{i:'lyre',l:1,g:.38,oct:2,arp:[0,4,7,0,4,7,1,4,8,1,4,7]},
    {i:'aulos',l:2,g:.22,oct:2,every:[1,3],mel:'0:3 1:3 3:6 4:3 3:3 1:6 0:3 1:3 4:6 3:6 1:6 5:3 4:3 3:6 4:3 5:3 7:6 6:3 5:3 3:3 1:3 0:12'},
    {i:'horn',l:5,g:.28,oct:1,mel:'0:6 0:3 1:3 0:12 3:6 3:3 4:3 1:12 0:6 0:3 1:3 4:12 3:6 1:6 0:12'},{i:'ka',l:5,g:.26,pat:'x.xx.xx.xx.x'},
    {i:'war',l:6,g:.45,pat:'.x..xx.x.x.x'},{i:'choir',l:6,g:.26,oct:2,pad:[0,1,4]},{i:'string',l:6,g:.2,oct:1,pat:'000000000000'}]},
  // the king himself: slow, enormous, then all of it at double weight
  hades:{root:36,scale:[0,2,3,5,7,8,11],step:.112,bar:16,chords:[0,0,-2,-2,3,3,4,4,0,-1,-2,-2,3,-2,4,0],vol:1,parts:[
    {i:'war',l:0,g:.52,pat:'x.........x.x...'},{i:'choir',l:0,g:.22,oct:1,pad:[0,2,4]},{i:'low',l:0,g:.62,pat:'0.....0.0...4...'},{i:'string',l:0,g:.26,pat:'0.0.0.000.0.0.00'},{i:'bell',l:0,g:.08,oct:3,pat:'0...............'},
    {i:'lyre',l:1,g:.42,oct:2,arp:[0,2,4,7,4,2,0,2,4,7,9,7,4,2,4,2]},{i:'boom',l:1,g:.55,pat:'....x.....x...x.'},{i:'tek',l:1,g:.27,pat:'....x..x....x.xx'},{i:'shake',l:2,g:.12,pat:'x.xxx.xxx.xxx.xx'},
    {i:'horn',l:2,g:.27,oct:1,every:[0,2],mel:'0:12 2:4 4:16 3:8 2:4 1:4 2:16 5:12 4:4 3:16 4:8 6:8 4:16'},{i:'aulos',l:2,g:.2,oct:2,every:[1,3],mel:'4:8 5:4 4:4 2:16 5:8 7:4 5:4 2:16 3:8 5:4 7:4 9:16 8:8 6:8 4:16'},
    {i:'choir',l:5,g:.27,oct:2,pad:[0,4,7]},{i:'doum',l:5,g:.5,pat:'x..x..x.x..x..x.'},{i:'war',l:6,g:.5,pat:'x..x..x.x..x.xxx'},{i:'string',l:6,g:.2,oct:1,pat:'0000000000000000'},{i:'horn',l:6,g:.24,oct:1,every:[1,3],mel:'0:16 -2:16 -2:8 2:8 0:16 3:16 5:16 4:16 6:16'}]},
});
for(const s of Object.values(SONGS))for(const p of s.parts)if(p.mel){let t=0;p.ev={};for(const[d,n]of seq(p.mel)){if(d!=null)p.ev[t]=[d,n];t+=n}p.span=Math.ceil(t/s.bar)*s.bar}
// ---------- building it all, a little at a time, so the page never stalls ----------
const bufs={},queue=[];let building=false;
const toBuf=a=>{const b=ctx.createBuffer(1,a.length,SR);b.getChannelData?b.getChannelData(0).set(a):0;return b};
const raw={};const getRaw=(k,i)=>{const id=k+i;if(!raw[id]){seed=(k.length*131+k.charCodeAt(0)*977+i*7919)|0;raw[id]=L[k][2+i]()}return raw[id]};
const getInst=(n,i)=>{const id='~'+n+i;if(!raw[id]){seed=(n.length*577+n.charCodeAt(1)*313+i*4243)|0;raw[id]=INST[n].make(INST[n].at[i])}return raw[id]};
const FIRST=['tap','coin','pouch','land','perfect','chord','launch','dive','skip','smash'];
for(const k of[...FIRST,...Object.keys(L).filter(k=>!FIRST.includes(k))])for(let i=0;i<L[k].length-2;i++)queue.push(()=>getRaw(k,i));
const instJobs=[];for(const n in INST)INST[n].at.forEach((m,i)=>instJobs.push(()=>getInst(n,i)));queue.splice(14,0,...instJobs);
queue.splice(6,0,()=>loops());
let loopRaw=null;
const seam=(o,f=.25)=>{const n=Math.floor(f*SR),L2=o.length-n,r=o.slice(0,L2);for(let i=0;i<n;i++){const u=i/n;r[i]=o[i]*Math.sqrt(u)+o[L2+i]*Math.sqrt(1-u)}return r};
function loops(){if(loopRaw)return loopRaw;seed=99;let b=0;
  const roll=mk(3.25,()=>{b+=(N()-b)*.02;return b*6});for(let i=0;i<70;i++)mix(roll,stone(70+R()*130,.2,.8),R()*3.1,.1+R()*.22);
  const grit=len(3.25);for(let i=0;i<420;i++)mix(grit,nz(.02,t=>Math.exp(-t*260),900+R()*3200,.6),R()*3.2,.15+R()*.7);
  const wind=nz(3.25,()=>1,t=>620+180*Math.sin(t*TAU/3),.35),wet=mix(nz(3.25,()=>1,t=>900,.9),bubbles(3.2,70,300,1200),0,.5);
  return loopRaw={roll:fin(seam(roll),.8),grit:fin(seam(grit),.8),wind:fin(seam(wind),.8),wet:fin(seam(wet),.8)}}
// A helper thread does the work where the page allows one. Otherwise it is done here in small slices.
const jobs=()=>{const l=[];for(const k of[...FIRST,...Object.keys(L).filter(k=>!FIRST.includes(k))])for(let i=0;i<L[k].length-2;i++)l.push([k+i,()=>getRaw(k,i)]);const m=[];for(const n in INST)INST[n].at.forEach((q,i)=>m.push(['~'+n+i,()=>getInst(n,i)]));l.splice(14,0,...m);return l};
let helper=false;const ready=id=>bufs[id]||raw[id]||!helper;
function build(){if(building)return;building=true;let w;try{const url=URL.createObjectURL(new Blob(['('+sound+')(self);RBSound._work()'],{type:'text/javascript'}));w=new Worker(url);helper=true}catch{return slices()}
  let got=false;const t=setTimeout(()=>{if(!got){helper=false;w.terminate();slices()}},4000);w.onerror=e=>{e.preventDefault&&e.preventDefault();if(!got){clearTimeout(t);got=true;helper=false;w.terminate();slices()}else helper=false};
  w.onmessage=({data:[id,a]})=>{got=true;clearTimeout(t);if(id=='loops')loopRaw=loopRaw||a;else if(id=='done'){queue.length=0;helper=false;w.terminate()}else raw[id]=raw[id]||a}}
function slices(){const go=()=>{const t=performance.now();while(queue.length&&performance.now()-t<7)queue.shift()();if(queue.length)setTimeout(go,12)};setTimeout(go,30)}
const B=(id,f)=>bufs[id]||(bufs[id]=toBuf(f()));
// ---------- the desk ----------
function start(){
  if(ctx)return true;const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return false;
  try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}
  try{ctx=new AC({latencyHint:'interactive'})}catch{return false}
  try{wire()}catch(e){oops('wire',e);try{ctx.close()}catch{}ctx=null;return false}return true}
function wire(){
  master=ctx.createGain();const lim=ctx.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.16;lim.knee.value=6;const top=ctx.createGain();top.gain.value=.89;master.connect(lim).connect(top).connect(ctx.destination);meter=null;if(ctx.createAnalyser){meter=ctx.createAnalyser();meter.fftSize=2048;top.connect(meter)}
  sfxBus=ctx.createGain();musBus=ctx.createGain();duckG=ctx.createGain();sfxBus.connect(master);musBus.connect(duckG).connect(master);
  // Everything is connected before the echo is made, so a device that refuses the echo still gets every sound.
  sfxBus.rev=ctx.createGain();musBus.rev=ctx.createGain();
  try{rev=ctx.createConvolver();rev.buffer=echo(ctx.sampleRate);const rg=ctx.createGain();rg.gain.value=.9;sfxBus.rev.connect(rev);musBus.rev.connect(rev);rev.connect(rg).connect(master)}catch(e){oops('echo',e);sfxBus.rev.disconnect();musBus.rev.disconnect()}
  levels(0)}
// An echo must be made at the device's own rate (48,000 on most phones, 44,100 on some computers): another rate is an error.
function echo(hz){const n=Math.floor(hz*1.9),ir=ctx.createBuffer(2,n,hz),q=44100/hz;seed=5;for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/hz;l+=(N()-l)*(1-Math.pow(1-Math.min(.99,.55*Math.exp(-t*2.2)+.06),q));d[i]=l*Math.sqrt(q)*Math.exp(-t*3.1)*Math.min(1,t*90)}}return ir}
const num=v=>v===true||v===undefined?1:v===false?0:clamp(+v||0,0,1);
function levels(t=.08){if(!ctx)return;const n=ctx.currentTime,s=num(settings.sfx)**1.5,m=num(settings.music)**1.5*.78*(paused?.3:1);for(const[g,v]of[[sfxBus.gain,s*.95],[sfxBus.rev.gain,s],[musBus.gain,m],[musBus.rev.gain,m*.8]])t?g.setTargetAtTime(v,n,t):g.value=v}
const running=()=>ctx&&ctx.state=='running'&&!away&&!held;
// Older phones crackle when too much plays at once: about 32 in all. Music and a boss's warnings always play; the quietest, then oldest, hits and coins make room.
const MOST=32,KEEP=/^(cuelow|cuehigh|title|levelup|chest_|reveal|lesson|invoke|win|felled|lose|kept|broken|perfect$|airpay|hurt)/;
let live=[],notes=[];const always=k=>KEEP.test(k)||Object.values(ATK_).includes(k)||!!filming;
const busy=n=>{live=live.filter(q=>q.end>n);notes=notes.filter(t=>t>n);return live.length+notes.length};
// true when there is room, making some if this sound matters more than what is playing
function room(k,v,n){if(busy(n)<MOST)return true;let b=null;for(const q of live)if(!q.keep&&(!b||q.v<b.v-.05||Math.abs(q.v-b.v)<=.05&&q.end<b.end))b=q;const me=always(k);
  if(!b)return me||live.length<8;if(!me&&b.v>v&&live.length>=8)return false;b.end=0;try{b.g.gain.cancelScheduledValues(n);b.g.gain.setTargetAtTime(0,n,.012);b.s.stop(n+.06)}catch{}return true}
const lastAt={},turn={};
function play(k,o={}){
  const d=L[k];if(!d||!running()||!num(settings.sfx))return;const[v,opt]=d,n=ctx.currentTime;if(n-(lastAt[k]??-9)<(opt.gap||.03)||!room(k,v*(o.vol??1),n))return;lastAt[k]=n;
  const c=d.length-2,i=c>1?(turn[k]=((turn[k]||0)+1)%c):0;if(!ready(k+i))return;const s=ctx.createBufferSource();s.buffer=B(k+i,()=>getRaw(k,i));
  s.playbackRate.value=(o.rate||1)*(1+(Math.random()*2-1)*(opt.j||0));const g=ctx.createGain();g.gain.value=v*(o.vol??1);s.connect(g);let out=g;
  if(o.pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(o.pan,-.7,.7);g.connect(p);out=p}
  out.connect(sfxBus);if(opt.rv){const r=ctx.createGain();r.gain.value=opt.rv;out.connect(r);r.connect(sfxBus.rev)}
  live.push({s,g,v:v*(o.vol??1),keep:always(k),end:n+(o.wait||0)+s.buffer.duration/(s.playbackRate.value||1)});s.onended=()=>out.disconnect();s.start(n+(o.wait||0));
  if(opt.duck)duck(opt.duck*(o.vol??1))}
function duck(a){const g=duckG.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(1-clamp(a,0,.85),n,.02);g.setTargetAtTime(1,n+.12+a*.5,.22)}
// ---------- the sound of rolling, wind and water ----------
let rl=null,rolling=false,inAir=0,wasHold=false,beat=0,lastFrame=0,idle=0;
function rollStart(){const w=loops(),mkL=(n,ty,f)=>{const s=ctx.createBufferSource();s.buffer=B('loop_'+n,()=>w[n]);s.loop=true;const F=ctx.createBiquadFilter();F.type=ty;F.frequency.value=f;const g=ctx.createGain();g.gain.value=0;s.connect(F).connect(g).connect(sfxBus);s.start(0,Math.random()*2);return{s,F,g:g.gain,r:s.playbackRate}};
  rl={roll:mkL('roll','lowpass',400),grit:mkL('grit','highpass',700),wind:mkL('wind','bandpass',900),wet:mkL('wet','lowpass',2600)}}
const to=(p,v,t)=>p.setTargetAtTime(v,ctx.currentTime,t);
// Call every frame while something rolls. S is the running level or fight.
function frame(S,o={}){
  if(!running()||paused||filming||!S)return;const now=ctx.currentTime;if(now-lastFrame<.028)return;const dt=Math.min(.2,now-lastFrame);lastFrame=now;rolling=true;if(!rl){if(!loopRaw&&helper)return;rollStart()}
  const on=o.on!==false&&!S.over,v=S.speed||0,u=clamp((v-5)/28,0,1),g=on&&S.ground&&!S.wet,wet=on&&S.wet,air=on&&!S.ground&&!S.wet;
  to(rl.roll.g,g?.2+.55*u:0,g?.02:.035);to(rl.roll.r,.55+.95*u,.05);to(rl.roll.F.frequency,220+1500*u*u,.05);
  to(rl.grit.g,g?.05+.24*u:0,g?.02:.03);to(rl.grit.r,.6+.9*u,.05);
  to(rl.wet.g,wet?.3+.3*u:0,.04);to(rl.wet.r,.7+.7*u,.06);
  const w=clamp((v-16)/22,0,1);to(rl.wind.g,on?(air?.1+.34*w:.16*w*w):0,air?.12:.18);to(rl.wind.F.frequency,500+1500*w+clamp(-(S.vy||0)*30,-250,900),.08);to(rl.wind.r,.8+.6*w,.1);
  const hold=!!(o.hold??S.hold);if(on&&hold&&!wasHold&&air)play('dive',{vol:.6+.6*w});wasHold=hold;
  if(on&&S.momentum<.28){beat-=dt;if(beat<=0){beat=.42+S.momentum*1.9;play('heartbeat',{vol:1.15-S.momentum*2})}}else beat=0;
  excite(S,on,dt);idle=now}
function hush(){if(rl&&ctx)for(const k in rl)to(rl[k].g,0,.06)}
// ---------- the band ----------
const BIG=/^(charon|cerberus|hades)$/;
let song=null,want=0,heat=0,special=0,timer=0;
function excite(S,on,dt){const B=S.boss,v=clamp(((S.speed||0)-12)/20,0,1);let x;
  if(song&&BIG.test(song.name))x=.3+.35*v+.35*(B?1-B.hp/B.max:0);
  else x=.18+.42*v+.4*clamp(((S.mult||1)-1)/4,0,1);
  special=B&&!B.dead?(song&&BIG.test(song.name)?(B.phase||0):1):0;want=on?x:.1;heat+=(want-heat)*(1-Math.exp(-dt*(want>heat?1.1:.45)))}
const lay=l=>l==0?1:l==1?clamp((heat-.12)*6,0,1):l==2?clamp((heat-.36)*5,0,1):l==3?clamp((heat-.6)*5,0,1):l==4?(special?1:0):l==5?(special>=1?1:0):special>=2?1:0;
let place='shallows';
// 'play' goes back to the stage's own song. A name without a song changes nothing
function scene(name){if(name=='play')name=place;if(name=='none')name=null;if(name&&!SONGS[name])return;if(name&&!/^(menu|opening|goddess|shop|dread|ending|credits)$/.test(name))place=name;pending=name;if(!ctx)return;if(song&&song.name==name)return;
  if(song){const s=song;s.out.gain.setTargetAtTime(0,ctx.currentTime,.3);setTimeout(()=>s.out.disconnect(),2200);song=null}
  if(!name||!SONGS[name])return;const d=SONGS[name],out=ctx.createGain(),n=ctx.currentTime;out.gain.setValueAtTime(0,n);out.gain.linearRampToValueAtTime(d.vol,n+.5);out.connect(musBus);out.connect(musBus.rev);
  const lays=[];for(let i=0;i<7;i++){const g=ctx.createGain();g.gain.value=0;g.connect(out);lays.push(g)}
  heat=BIG.test(name)?.4:.15;special=0;song={name,d,out,lays,i:0,next:n+.12};lays.forEach((g,i)=>g.gain.value=lay(i));
  if(!timer)timer=setInterval(safe('tick',tick),45);tick()}
let pending=null;
function note(n,m,t,dur,g,bus){const I=INST[n];let b=0;if(I.at.length>1)for(let i=1;i<I.at.length;i++)if(Math.abs(I.at[i]-m)<Math.abs(I.at[b]-m))b=i;
  if(!ready('~'+n+b))return;const s=ctx.createBufferSource();s.buffer=B('~'+n+b,()=>getInst(n,b));if(I.at[b])s.playbackRate.value=2**((m-I.at[b])/12);const G=ctx.createGain(),a=I.att||.002,r=I.rel||.2;s.connect(G).connect(bus);
  G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g,t+a);
  if(I.at[b]){const e=t+Math.max(dur,a);G.gain.setValueAtTime(g,e);G.gain.setTargetAtTime(0,e,r/3);s.loop=!!I.loop;s.start(t);s.stop(e+r*1.6)}else s.start(t);
  notes.push(I.at[b]?t+Math.max(dur,a)+r*1.6:t+Math.min(s.buffer.duration,.8));s.onended=()=>G.disconnect()}
function tick(){
  if(!running())return;const n=ctx.currentTime;if(rl&&rolling&&n-lastFrame>.16){rolling=false;hush()}if(!song)return;const {d,lays}=song;
  if(filmHeat!=null)heat=want=filmHeat;else if(n-idle>.3&&(!/menu|shop|opening|goddess|dread|ending|credits/.test(song.name)))heat+=(.12-heat)*.03;
  lays.forEach((g,i)=>g.gain.setTargetAtTime(lay(i),n,i>3?.12:.35));
  if(song.next<n-.3)song.next=n+.05;               // came back from the background
  while(song.next<n+.22){const t=song.next,i=song.i,b=Math.floor(i/d.bar),st=i%d.bar,ch=d.chords[b%d.chords.length],turnN=Math.floor(b/8);
    for(const p of d.parts){if(p.l&&lay(p.l)<.02)continue;const bus=lays[p.l],hum=(Math.random()-.5)*.008,vv=.88+Math.random()*.18,oc=12*(p.oct||0),pitch=q=>d.root+oc+deg(d.scale,q);
      if(p.pad){if(st==0)for(const q of p.pad)note(p.i,pitch(q+ch),t,d.step*d.bar*.98,p.g,bus)}
      else if(p.arp){const q=p.arp[st];if(q!=null&&!(p.soft&&Math.random()<.22))note(p.i,pitch(q+ch),Math.max(n,t+hum),d.step*3,p.g*vv*(st?.72:1),bus)}
      else if(p.mel){if(p.every&&!p.every.includes(turnN%4))continue;if(p.from&&b<p.from)continue;const e=p.ev[i%p.span];if(e)note(p.i,pitch(e[0]),t,e[1]*d.step*.93,p.g,bus)}
      else if(p.rnd){if(Math.random()<p.rnd)note(p.i,p.i=='drip'?0:pitch([0,2,4,7][Math.random()*4|0]+ch),t,1,p.g*vv,bus)}
      else if(p.pat){const c=p.pat[st];if(c&&c!='.'){if(c=='x'){let k=0;if(p.v)for(let q=0;q<st;q++)if(p.pat[q]=='x')k++;note(p.i,0,Math.max(n,t+hum*.6),0,p.g*vv*(p.v?p.v[k%p.v.length]:st?.85:1),bus)}else note(p.i,pitch(+c+ch),t,d.step*(p.i=='string'?.8:2.4),p.g*vv,bus)}}}
    song.i++;song.next+=d.step*(BIG.test(song.name)&&special>=2?.93:1)}}
// ---------- film ----------
// A score is a list of [seconds, what, how loud, how high]. what is a sound, 'song:name', or 'wind', 'drag' or 'roll' to set that loop's level.
// const f=RBSound.film(list or name); each frame f.at(sceneSeconds); f.stop() when it ends or is skipped.
// Times match cutscenes/beats.json. 'heat' sets how full the song plays, 0 to 1.
const SCORES={
// the opening's new story, 48 seconds. Used when the scene itself runs that long
opening_48:[[0,"wind",0.5],[0.2,"song:dread"],[0.95,"bolt",0.95,0.85],[1,"quake",0.9],[2.25,"bolt",1.25,0.7],[2.3,"quake",1.2],[2.35,"thud",0.9,0.5],[3.6,"wind",0.35],[3.6,"song:opening"],[3.7,"drag",0.35,0.75],[3.9,"chain",0.35,0.8],[6.5,"chain",0.25,0.7],[4.8,"step",0.5],[5.9,"step",0.55],[6.2,"scrape",0.35,0.8],[7,"step",0.6],[8.1,"step",0.65],[8.5,"scrape",0.5,0.85],[9.2,"drag",0.15,0.7],[9.25,"gasp",0.9],[10,"grunt",0.9],[10.75,"scrape",0.9],[11.2,"gasp",0.7],[11.65,"grunt",1.1,1.05],[11.75,"scrape",1],[12.4,"drag",0.5,0.85],[12.9,"step",0.8],[13.4,"grunt",0.9],[13.88,"drag",0],[13.9,"step",1.3,1.3],[13.95,"gasp",1.2],[13.95,"song:none"],[14,"roll",0.8,0.8],[14.3,"thud",0.6],[15,"roll",0.5,1.1],[15.95,"thud",0.9,0.6],[16,"quake",0.4],[16.2,"roll",0],[17,"sigh",1.1],[18.2,"song:opening"],[18.2,"drag",0.55,0.9],[18.4,"grunt",0.8],[18.8,"step",0.8],[19.15,"wind",0.8,1.4],[19.4,"wind",0.3],[19.5,"step",0.8],[20,"grunt",0.85,1.05],[20.15,"wind",0.8,1.5],[20.4,"wind",0.3],[20.6,"step",0.8],[21.15,"wind",0.8,1.6],[21.4,"wind",0.2],[21.5,"grunt",0.7,0.9],[22.1,"drag",0],[22.15,"song:none"],[22.2,"wind",0.08],[23.4,"awaken",0.6],[23.4,"blink",0.9],[24.3,"blink",1,1.12],[24.7,"curious",0.9],[25.95,"blink",0.8,0.9],[26.3,"chuckle",0.4,1.3],[27.15,"blink",0.8],[27.6,"title",0.7],[28.6,"wind",0.35],[28.6,"song:opening"],[28.6,"drag",0.65,1],[29,"step",0.9],[29.4,"grunt",1.05,1.05],[29.8,"scrape",1],[30.2,"step",0.95],[30.6,"heave",1.3],[31.3,"drag",0],[31.3,"song:none"],[31.3,"wind",0.1],[31.7,"thud",0.35,1.4],[32,"gasp",0.8],[33,"teeter",0.6],[33.9,"curious",0.7],[34.3,"chuckle",0.55,1.25],[34.6,"roll",0.35,0.9],[35.2,"roll",0.75,1.3],[35.7,"roll",0.95,1.6],[36.15,"roll",0.12,1.5],[36.25,"dawn",0.45],[36.4,"wind",0.2],[36.9,"roll",0],[37.3,"step",0.5],[37.7,"thud",0.2,1.3],[38.8,"sigh",1.3],[40.2,"wind",0.05],[40.7,"torch",0.9],[41.6,"awaken",0.5,0.7],[41.6,"song:dread"],[42.8,"quake",1],[42.8,"thud",0.8,0.6],[44.35,"heat",1],[44.4,"song:shallows"],[44.4,"invoke",0.8],[44.4,"roll",1,1.6],[44.4,"wind",0.7,1.3],[46.4,"roll",0],[46.45,"launch",1.6],[46.5,"wind",1,1.5]],
// with the goddess and Hades, 65.6 seconds
opening_new:[[0,"wind",0.5],[0.2,"song:dread"],[0.95,"bolt",0.95,0.85],[1,"quake",0.9],[2.25,"bolt",1.25,0.7],[2.3,"quake",1.2],[2.35,"thud",0.9,0.5],[3.6,"wind",0.35],[3.6,"song:opening"],[3.7,"drag",0.35,0.75],[3.9,"chain",0.35,0.8],[4.8,"step",0.5],[5.9,"step",0.55],[6.2,"scrape",0.35,0.8],[6.5,"chain",0.25,0.7],[7,"step",0.6],[8.1,"step",0.65],[8.5,"scrape",0.5,0.85],[9.2,"drag",0.15,0.7],[9.25,"gasp",0.9],[10,"grunt",0.9],[10.75,"scrape",0.9],[11.2,"gasp",0.7],[11.65,"grunt",1.1,1.05],[11.75,"scrape",1],[12.4,"drag",0.5,0.85],[12.9,"step",0.8],[13.4,"grunt",0.9],[13.88,"drag",0],[13.9,"step",1.3,1.3],[13.95,"gasp",1.2],[13.95,"song:none"],[14,"roll",0.8,0.8],[14.3,"thud",0.6],[15,"roll",0.5,1.1],[15.95,"thud",0.9,0.6],[16,"quake",0.4],[16.2,"roll",0],[17,"sigh",1.1],[18.2,"song:opening"],[18.2,"drag",0.55,0.9],[18.4,"grunt",0.8],[18.8,"step",0.8],[19.15,"wind",0.8,1.4],[19.4,"wind",0.3],[19.5,"step",0.8],[20,"grunt",0.85,1.05],[20.15,"wind",0.8,1.5],[20.4,"wind",0.3],[20.6,"step",0.8],[21.15,"wind",0.8,1.6],[21.4,"wind",0.2],[21.5,"grunt",0.7,0.9],[22.1,"drag",0],[22.15,"song:none"],[22.2,"wind",0.25],[22.3,"dawn",0.3],[22.3,"song:goddess"],[22.5,"drag",0.14,0.8],[23.6,"grunt",0.3],[24.9,"step",0.25],[25.6,"sigh",0.5,1.35],[26.4,"scrape",0.2,0.8],[27.35,"drag",0],[27.35,"song:none"],[27.4,"wind",0.1],[29,"sigh",0.6,1.4],[30.4,"dawn",0.45],[30.4,"wind",0.12],[30.4,"song:goddess"],[30.9,"gasp",0.4,0.9],[32.85,"awaken",0.55],[33,"title",0.3],[33.4,"invoke",0.3,0.8],[35,"wind",0.35,1.4],[35.4,"song:none"],[35.7,"wind",0.08],[36.2,"wind",0.08],[37.4,"awaken",0.6],[37.4,"blink",0.9],[38.3,"blink",1,1.12],[38.7,"curious",0.9],[39.95,"blink",0.8,0.9],[40.3,"chuckle",0.4,1.3],[41.15,"blink",0.8],[41.6,"title",0.7],[42.6,"wind",0.35],[42.6,"song:opening"],[42.6,"drag",0.65,1],[43,"step",0.9],[43.4,"grunt",1.05,1.05],[43.8,"scrape",1],[44.2,"step",0.95],[44.6,"heave",1.3],[45.3,"drag",0],[45.3,"song:none"],[45.3,"wind",0.1],[45.7,"thud",0.35,1.4],[46,"gasp",0.8],[47,"teeter",0.6],[47.9,"curious",0.7],[48.3,"chuckle",0.55,1.25],[48.6,"roll",0.35,0.9],[49.2,"roll",0.75,1.3],[49.7,"roll",0.95,1.6],[50.15,"roll",0.12,1.5],[50.25,"dawn",0.45],[50.4,"wind",0.2],[50.9,"roll",0],[51.3,"step",0.5],[51.7,"thud",0.2,1.3],[52.8,"sigh",1.3],[54.2,"wind",0.05],[54.7,"torch",0.9],[55.6,"awaken",0.5,0.7],[55.6,"song:dread"],[58.15,"wind",0.5,0.8],[58.4,"wind",0.9,1.5],[59.1,"quake",1.3],[59.1,"thud",1.1,0.5],[59.1,"bident",1.2],[59.15,"wind",0.3],[59.2,"song:none"],[59.25,"torch",0.8],[61.95,"heat",1],[62.0,"song:shallows"],[62.0,"invoke",0.8],[62.0,"roll",1,1.6],[62.0,"wind",0.7,1.3],[64.0,"roll",0],[64.05,"launch",1.6],[64.1,"wind",1,1.5]],
opening:[
  // far off, one more time up the hill
  [0,'wind',.35],[.3,'song:opening'],[.4,'drag',.28,.7],[1.2,'step',.5],[2.1,'step',.55],[2.5,'scrape',.35,.8],[3,'step',.6],[3.9,'step',.6],[4.4,'scrape',.4,.85],[4.8,'step',.65],
  // close
  [5.9,'drag',.5,.75],[6,'gasp',1.1],[6.7,'grunt',.9],[7.1,'scrape',.9],[7.5,'step',.8],[8.2,'grunt',1],[8.6,'scrape',.95],[9,'step',.8],[9.7,'grunt',1.1,1.05],[10,'scrape',1],[10.4,'drag',.3,.8],[10.9,'step',.7],
  // it goes back down
  [11.7,'drag',0],[11.8,'step',1.3,1.3],[11.85,'gasp',1.2],[12,'teeter',.8],[12.1,'song:none'],[12.45,'roll',.75,.8],[12.65,'thud',.6],[13.2,'thud',.4,.9],[13.3,'roll',.4,1],[13.9,'thud',.22,.8],[14.3,'roll',.14,1.1],[14.4,'sigh',1.1],[15.3,'roll',0],[15.6,'wind',.1],
  // the stone, alone
  [17.2,'awaken',.65],[17.2,'blink',1],[17.55,'blink',1,1.12],[18.4,'curious',.9],[20.05,'blink',.9,.85],
  // this time
  [20.5,'wind',.35],[20.55,'song:opening'],[20.6,'drag',.65,1],[20.9,'step',.9],[21.3,'grunt',1.05,1.05],[21.7,'scrape',1],[21.8,'step',.95],[22.2,'grunt',1.15,1.1],[22.6,'scrape',1.05],[22.7,'step',1],[23,'heave',1.3],[23.45,'drag',0],[23.45,'song:none'],[23.5,'wind',.12],
  // the top
  [23.75,'step',.9,1.15],[23.95,'step',.7,1.05],[24.6,'teeter',.75,.9],[25.6,'teeter',.65,1.1],[26.2,'thud',.3,1.2],[26.95,'blink',1],[27.55,'curious',.8],[27.7,'chuckle',.55,1.25],[29.35,'blink',1],[29.8,'awaken',.45,.85],[31.35,'blink',.9,.85],[31.5,'wind',.05],
  [32.65,'scrape',.6],[32.7,'title',1.05],[33,'wind',.4],[33.2,'roll',.4,.9],[33.8,'roll',.75,1.25],[34.3,'gasp',1.4],[34.6,'roll',.55,1.5],
  // him
  [35.15,'roll',.12,1.5],[35.3,'dawn',.4],[35.6,'wind',.2],[36.2,'step',.6],[36.45,'roll',0],[36.4,'thud',.2,1.3],[36.9,'sigh',1.3],[37.5,'dawn',.55,1.12],
  // the stone at full speed
  [39.1,'invoke',.8],[39.15,'heat',1],[39.2,'song:shallows'],[39.2,'roll',1,1.6],[39.2,'wind',.7,1.3],[41.2,'roll',0],[41.25,'launch',1.6],[41.3,'wind',1,1.5]],
splash:[[.35,'thud',.7,.6]],
splash_short:[[.15,'thud',.7,.6]],
charon_in:[
  [0,'song:none'],[0,'wind',.12],[0,'water',.3],[0,'roll',.3,.7],[.45,'roll',0],[.5,'thud',.25],[1.15,'rowing',.7],[2.3,'water',.02],[2.6,'wind',.03],
  [3.25,'coinring',.6,.5],[3.75,'coinring',.7,.45],[4.5,'moan',.7,.85],[4.7,'song:dread'],
  [5.3,'water',.6],[5.3,'creak',1],[5.4,'rowing',.9],[6.2,'creak',.7,.85],[6.7,'surface',.7],[6.75,'thud',.5],[7,'coinring',.7,.5],[7.65,'song:charon'],[7.65,'heat',.6],[7.7,'title',1.1],[8.4,'rowing',.8]],
charon_in_short:[[0,'water',.5],[0,'creak',.9],[.1,'rowing',.8],[.5,'song:charon'],[.5,'heat',.6],[.55,'title',1.1]],
cerberus_in:[
  [0,'song:dread'],[0,'wind',.18],[.3,'roll',.45,.8],[1.1,'roll',.2,.6],[1.4,'chain',.6],[1.8,'roll',0],[1.8,'thud',.25],[2.45,'song:none'],[2.5,'wind',.04],[2.55,'dogbreath',.45],
  [3,'blink',1,.8],[3.6,'blink',1,.75],[4.2,'blink',1.1,.65],[4.3,'dogbreath',.7],[5.1,'growl',.7,.9],[5.5,'snarl',.8,1.1],[6,'snarl',.95,.95],[6.45,'snarl',1.05,.8],
  [7,'pawfall',.7],[7.2,'pawfall',.8],[7.4,'pawfall',.9],[7.62,'jarbreak',.25,.7],[7.62,'chain',1.3],[7.66,'jaws',1.2],[8,'song:cerberus'],[8,'heat',.6],[8.05,'title',1.1],[8.75,'triroar',1.1],[8.8,'quake',.4]],
cerberus_in_short:[[0,'pawfall',1],[.16,'pawfall',1.1],[.32,'chain',1.3],[.34,'jaws',1.2],[.55,'song:cerberus'],[.55,'heat',.6],[.6,'title',1.1],[1.45,'triroar',1]],
hades_in:[
  [0,'song:none'],[0,'wind',.1],[.3,'roll',.8,1.1],[1.1,'roll',.4,.8],[1.75,'roll',0],[1.8,'thud',.5],[2.6,'wind',.03],
  [3.5,'torch',1],[3.7,'song:dread'],[4.55,'chain',.4,.8],[4.95,'appear',1.1],[6.1,'gasp',.35,.7],[6.6,'wind',.3],[7,'song:none'],[7.05,'bident',1.2],[7.1,'quake',.9],[7.95,'song:hades'],[7.95,'heat',.65],[8,'title',1.15]],
hades_in_short:[[0,'wind',.2],[.3,'bident',1.2],[.33,'quake',.8],[.6,'song:hades'],[.6,'heat',.65],[.65,'title',1.1]],
ending:[
  [0,'song:dread'],[0,'wind',.12],[.3,'torch',.4],[.55,'helm',1],[2.05,'song:none'],[2.1,'hiss',.6,.8],[2.3,'wind',.03],
  [3.2,'tomb',1.1],[3.5,'gate',.85],[4.2,'dawn',.6],[5.4,'wind',.2],[5.5,'roll',.25,.7],[7,'roll',.4,.85],[9.3,'roll',.5,.95],[10.2,'roll',.65,.9],[10.2,'wind',.12],[12.35,'song:ending'],[12.4,'heat',.5],[12.4,'roll',.75,1.1],
  [13.55,'song:none'],[13.6,'roll',0],[13.6,'wind',0],[14.15,'song:ending'],[14.2,'heat',.45],[14.2,'dawn',1],[14.3,'wind',.3],[14.4,'birds',.9],[14.6,'roll',.22,.8],[16.4,'roll',.1,.6],[17.4,'roll',0],[17.5,'thud',.15],[17.6,'birds',.6],
  [19,'blink',.8],[20,'awaken',.5],[21.3,'curious',.7],[22.3,'sigh',.5,1.3],[22.4,'chuckle',.3,1.3],
  [23.6,'heat',.12],[23.6,'wind',.2],[24.4,'dawn',.8],[25.4,'chuckle',.9],[26.8,'heat',.35],[26.8,'birds',.5],
  [27.2,'heat',0],[27.4,'quake',.35,.8],[27.5,'blink',.9],[27.9,'song:none'],[28,'wind',.6],[28.05,'quake',.6,.8],[28.9,'bolt',.7,.8],[30.1,'bolt',1.1,.7],[30.2,'quake',.7],
  [31,'wind',.3],[31,'chuckle',.4,1.2],[31.2,'song:ending'],[31.2,'heat',1],[32.3,'roll',.8,1.4],[32.3,'launch',.8],[33.4,'dawn',.9],[33.4,'roll',.2,1.6],[33.9,'roll',0]],
};
for(const k of['charon','cerberus','hades'])SCORES[k]=SCORES[k+'_in'],SCORES[k+'_short']=SCORES[k+'_in_short'];let filming=null,lost=false;
const LOOPS={wind:['wind',.8,.9],drag:['grit',.55,.7],roll:['roll',.9,.6],water:['wet',.7,.7]};
let filmHeat=null;
function film(list){if(list=='opening'){let q=0;try{for(const b of root.RBScenes.beats('opening'))q=Math.max(q,b[0])}catch{}if(q>60)list='opening_new';else if(q>46)list='opening_48'}if(typeof list=='string')list=SCORES[list]||[];list=[...list].sort((a,b)=>a[0]-b[0]);let i=0,lv={},rt={},auto=false,now_=0,gone=false;if(rl)hush();
  const setL=(k,v,r)=>{lv[k]=v;rt[k]=r;if(!running()||!rl&&!loopRaw&&helper){lost=true;return}if(!rl)rollStart();const q=rl[LOOPS[k][0]];to(q.g,v*LOOPS[k][1],.25);to(q.r,(r||1)*LOOPS[k][2],.3);to(q.F.frequency,k=='roll'?500:k=='drag'?500:k=='wind'?700:2200,.2)};
  const me={at(t){filming=me;if(lost&&running()&&!paused){lost=false;for(const k in lv)setL(k,lv[k],rt[k])}while(i<list.length&&list[i][0]<=t){const[at,k,v=1,r=1]=list[i++];if(k.startsWith('song:'))scene(k.slice(5));else if(k=='heat')filmHeat=v;else if(t-at>.6&&!LOOPS[k])continue;else if(LOOPS[k])setL(k,v,r);else play(k,{vol:v,rate:r})}},stop(){gone=true;for(const k in lv)if(lv[k])setL(k,0);i=list.length;auto=false;if(filming==me){filming=null;filmHeat=null}},
    // for a scene that only reports its moments: call beat(what, seconds) at each, and the time between is filled in here
    beat(w,sec){if(gone)return;now_=sec;me.at(sec);if(!auto){auto=true;let last=0;const go=ms=>{if(!auto)return;const d=last?Math.min(.1,(ms-last)/1000):0;last=ms;if(!paused)me.at(now_+=d);requestAnimationFrame(go)};requestAnimationFrame(go)}},get left(){return list.length-i}};return filming=me}
// ---------- what each game event sounds like ----------
let streak=0,streakT=-9;
const home_=()=>song?song.d:SONGS.shallows;
// picking coins up: a dull clink, softer the longer a trail runs, so it never turns into a ringing row
function coin(){const n=ctx?ctx.currentTime:0;if(n-streakT>1)streak=0;streakT=n;play('coin',{vol:Math.max(.35,1-streak++*.09)})}
const tuned=(k,step,o={})=>{const d=home_();play(k,{...o,rate:2**((deg(d.scale,Math.min(step,9)))/12)*2**((((d.root%12)-2+18)%12-6)/12)})};
const foe=S=>S&&S.boss&&S.boss.id,heavy=e=>root.RBFeel&&root.RBFeel.heavy?root.RBFeel.heavy(e):!!(e.clean??e.counter);
// the smaller bosses: the same rule, with what he is made of on top
const fire=S=>{const R=S&&S.riverAt&&S.riverAt(S.x);return!!(R&&R.q&&R.q.fire)};
// powers that go off because the stone struck a boss come within a second of the strike
let struckAt=-9;const now_=()=>performance.now()/1000;
// how thick the string is: ropes deepest, the loom's threads lightest
const STRING=e=>({2:.84,5:1,6:1.26})[(e.o||e).lv]||1;
const hitBy=e=>(struckAt=now_(),play)(heavy(e)?'divehit':'knock',{vol:1});
// a shower reaching the stone: one handful into the pouch, not a note for each coin
function gather(i){if(i==0)play('pouch')}
const EV={
  land:(e,S)=>play('land',{vol:.55+clamp((S.speed||0)/40,0,.7)}),thud:()=>play('thud'),
  perfect:(e,S)=>{const n=Math.min(8,(S.chain??S.combo??1)-1);const w=Math.min(4,(e.hot||1)-1);play('perfect',{vol:.85+n*.04+w*.06,rate:1-n*.02-w*.05});tuned('chord',0,{vol:.42+n*.03});if(w>1)play('stomp',{vol:.25+w*.12,rate:.8-w*.04})},
  opening:()=>{play('ruin',{vol:1.1});tuned('airpay',0,{vol:1.1})},dare:(e,S)=>{EV.perfect(e,S);tuned('airpay',0,{vol:1})},
  spear:e=>play('snapwood',{vol:e.hard?.9:.6}),spiked:()=>{play('gutpunch',{vol:.8});play('clang',{vol:.4,rate:1.3})},
  launch:(e,S)=>play('launch',{vol:.5+clamp(((S.speed||0)-14)/18,0,.9)}),
  skip:(e,S)=>fire(S)?play('spit'):play('skip'),clean:(e,S)=>{if(fire(S))return play('hiss',{vol:.8,rate:.75});tuned('clean',Math.min(8,(e.n||1)-1))},splash:(e,S)=>play(fire(S)?'lava':'splash'),surface:(e,S)=>fire(S)?play('lava',{vol:.45,rate:1.25}):play('surface'),plop:()=>play('plop'),
  coin:e=>{coin();if(e.big)play('pouch')},line:()=>play('line'),mult:()=>tuned('mult',0),snap:()=>play('snap'),
  ruin:e=>{const w=(e.w||3)*(e.h||4);if(e.fast===false)return play('topple',{vol:clamp(.6+w/80,.6,1.2)});play('ruin',{vol:clamp(.6+w/70,.65,1.25),rate:clamp(1.3-w/110,.75,1.25)})},rubble:e=>play('rubble',{vol:clamp(.3+(e.s||1)*.25,.3,1),rate:clamp(1.3-(e.s||1)*.15,.7,1.3)}),gift:()=>play('reveal_rare'),
  // the air bonus climbs the scale of the song as it grows, then pays out from as high as it got
  loft:()=>{},airpay:e=>{const u=clamp(((e.t||1.5)-1.3)/2.3,0,1);tuned('airpay',0,{vol:.6+.5*u})},airlost:()=>play('airlost'),magnet:()=>{},
  smash:()=>play('smash'),tomb:()=>play('tomb'),shut:()=>play('shut'),wreck:()=>play('wreck'),skiff:()=>play('wreck'),pier:()=>play('wreck',{vol:.6}),plank:()=>play('back'),lever:()=>{play('wreck');play('pour',{wait:.1})},topple:()=>play('smash',{vol:.4}),bump:()=>play('land'),
  thief:()=>play('growl'),flat:()=>{play('gutpunch');play('pour',{wait:.08,vol:.8})},again:()=>play('gutpunch',{vol:.85}),bounce:()=>play('bodyhit',{vol:.6}),bowl:()=>play('bodyhit'),fright:()=>play('yelp'),away:()=>play('growl',{vol:.6,rate:.8}),crouch:()=>play('growl',{vol:.7,rate:1.15}),pounce:()=>play('pounce'),stomp:()=>play('stomp'),
  boss:(e,S)=>play({cerberus:'howl',hades:'sentence'}[foe(S)]||'bigroar'),glance:()=>play('knock',{vol:.9}),gut:e=>{hitBy(e);if(heavy(e))play('pour',{wait:.1,vol:.6})},bossdown:()=>{play('fall');play('felled',{wait:.15});play('pour',{wait:.9})},heel:e=>{hitBy(e);if(heavy(e))play('clang',{vol:.4,rate:.75})},clang:()=>play('knock'),aim:()=>play('ready',{rate:.75}),stuck:()=>{play('spear');play('splash',{vol:.5})},speared:()=>{play('spear');play('hurt')},skin:()=>play('knock'),
  bite:()=>{play('snarl');play('hurt')},gulp:()=>play('lost',{vol:.35}),hurt:e=>play('hurt',e.n>0&&e.n<1?{vol:clamp(.45+e.n*2.2,.55,1),rate:clamp(1.25-e.n,1,1.2)}:{}),hand:()=>{play('hurt',{vol:.7});play('moan',{rate:.7})},
  dreams:()=>play('dreams'),false:()=>play('false'),plutus:()=>{play('bless');play('pour',{wait:.2})},
  cling:()=>play('moan',{vol:.7}),free:()=>play('bless'),fare:e=>e.k?(play('pour'),play('bless',{vol:.7})):play('lost'),nofare:()=>play('dodge'),lost:()=>play('moan',{vol:.8,rate:.85}),sink:()=>play('splash',{vol:.6}),trapped:()=>play('moan'),slide:()=>play('erupt'),
  // Tartarus
  grab:()=>play('chain'),sling:e=>{play('sling');tuned('chord',Math.min(8,e.n||1))},drop:()=>play('launch'),slip:()=>play('chain',{vol:.7,rate:.8}),wheel:()=>{play('chain',{rate:.7});play('wheel')},turn:()=>play('creak'),jar:()=>play('jarbreak'),bird:()=>{play('screech',{vol:.8});play('bodyhit')},thrown:()=>{play('sentence',{vol:.6});play('hurl')},heat:()=>play('hiss'),scald:()=>{play('burn',{vol:2.5});play('hurt')},tell:()=>play('screech',{rate:.85}),stoop:()=>play('wings'),struck:()=>play('hurt'),torn:()=>{play('screech');play('hurt')},maul:e=>{hitBy(e);if(heavy(e))play('screech',{rate:.75})},
  // the Asphodel Meadows and the House of Hades
  flow:e=>tuned('sling',Math.min(8,(e.n||1)-1)),shade:()=>play('moan',{vol:.6}),flush:()=>play('hooves',{rate:1.2}),stag:()=>play('hooves'),drive:()=>{play('bodyhit');play('hooves',{wait:.08})},shot:e=>{hitBy(e);play('clang',{vol:.3,rate:.7})},short:()=>play('land'),quarry:e=>e.clean!=null?hitBy(e):play('ready'),wind:()=>play('growl',{rate:.8,vol:1.2}),club:()=>play('hurl',{vol:1.3}),clubland:()=>{play('stomp',{vol:1.2});play('clang',{vol:.5,rate:.5})},clubbed:()=>play('hurt'),
  door:e=>{play('door');tuned('chord',Math.min(8,e.n||1))},hall:()=>play('kept'),barred:()=>{play('shut');play('clang',{vol:.7,rate:.5})},forget:()=>play('forget'),recall:()=>play('bless'),shake:()=>play('lots'),lots:()=>play('lots',{rate:1.2}),white:()=>play('claim'),black:()=>play('broken',{vol:.7}),weigh:e=>{hitBy(e);if(heavy(e))play('door',{vol:.55,rate:.8})},
  // Cerberus and Hades
  guard:()=>play('clang'),stubborn:()=>play('shut'),
  cake:()=>play('claim'),fed:()=>{play('jaws',{vol:.7});play('bless',{wait:.2,vol:.7})},wake:()=>{play('growl',{rate:.9});play('bark',{wait:.3})},down:()=>{play('kept');play('growl',{rate:.55,vol:.8})},wakes:()=>{play('howl');play('stomp')},lock:()=>{play('chain',{rate:.8});play('door',{vol:.5})},unlock:()=>{play('chain',{rate:1.2});play('ready',{wait:.08})},
  triroar:()=>play('triroar'),
  // the minibosses' second attacks. The low ones give the same rising notes as in the big fights: let go and fly over
  stampede:()=>{play('gallop',{vol:1.2,rate:.85});play('cuehigh')},gored:()=>{play('gutpunch',{vol:.8});play('hurt',{vol:.8})},mow:()=>{play('snarl',{vol:1,rate:.7});play('cuehigh')},snuffed:()=>{play('hiss',{vol:1.2});play('jaws',{vol:.7})},
  light:()=>play('torch'),brand:()=>{play('hurl');play('torch',{vol:.7})},scorched:()=>{play('burn',{vol:2});play('hurt',{vol:.7})},lift2:()=>{play('scales');play('cuehigh',{wait:.9})},slam:()=>play('panslam'),// Achilles stamps the water and throws a javelin, Eurynomos flings a bone, and the guests and servants of Hades's house
  stamp:()=>{play('stomp');play('splash',{vol:.6})},javelin:()=>play('hurl',{vol:1.2,rate:1.15}),hurl:()=>play('growl',{vol:.8}),bone:()=>play('hurl',{vol:1.1,rate:.85}),boned:()=>{play('snapwood');play('hurt',{vol:.7})},
  scatter:()=>play('yelp',{vol:.4,rate:.75}),slammed:()=>play('door',{vol:.6}),
  openup:()=>play('chance',{wait:.05}),sliver:()=>play('laststand'),rise:()=>play('surface',{vol:.6}),sinkin:()=>play('splash',{vol:.4}),dodged:()=>play('dodge'),skid:()=>play('skid'),string:e=>play('draw',{rate:STRING(e)}),twang:e=>play(e.clean?'twang':'twangdull',{rate:STRING(e)}),strum:e=>play('strum',{rate:STRING(e)}),
  quaked:()=>{play('stomp');play('hurt',{vol:.8})},ride:()=>{play('chord',{vol:1});play('pouch',{vol:1.2})},bark:()=>play('bark'),howl:()=>play('howl'),jaws:()=>play('jaws'),bident:()=>play('bident'),vanish:()=>play('vanish'),appear:()=>play('appear'),sentence:()=>play('sentence'),
  // the river of fire and what comes after
  back:()=>play('bodyhit'),dive:()=>{},ignite:e=>{play('blast',{vol:.75,rate:1.1});tuned('chord',Math.min(8,(e.n||1)+1))},lift:()=>play('launch',{vol:1.3,rate:1.15}),herd:()=>play('gallop',{vol:.8,rate:.8}),crush:e=>hitBy(e),sear:e=>{hitBy(e);if(heavy(e))play('burn',{vol:2})},regrow:()=>{play('growl',{rate:1.3});play('petrify',{vol:.4,rate:1.5})},rear:()=>play('snarl',{vol:.6,rate:.85}),snapjaw:()=>play('bite',{rate:.8,vol:1.2}),bitten:()=>{play('bite',{rate:.8});play('hurt')},shove:()=>play('bodyhit'),cooled:()=>play('burn',{vol:1.4,rate:.7}),spent:()=>play('burn',{vol:1.6}),surface2:()=>play('surface'),
  swear:()=>play('oath'),kept:()=>play('kept'),broken:()=>play('broken'),
  // a clean dive has one heavy sound for every boss, and he answers it. Any other touch is a knock
  ram:(e,S)=>{struckAt=now_();if(!heavy(e))return play('knock');const f=foe(S);play('divehit');if(f=='cerberus')play('yelp',{wait:.09,vol:.7,rate:.7});else if(f=='charon')play('wreck',{wait:.03,vol:.45})},phase:(e,S)=>{const f=foe(S);if(f=='cerberus'){play('howl');play('stomp')}else if(f=='hades'){play('sentence');play('bident',{vol:.7})}else play('phase')},open:()=>play('open'),burst:()=>play('scatter'),dodge:()=>play('dodge'),win:(e,S)=>{const f=foe(S);if(f=='cerberus'){play('fall');play('howl',{wait:.1,rate:.8})}else if(f=='hades'){play('sentence',{rate:.8});play('fall',{wait:.5,vol:.8});play('vanish',{wait:.7,vol:.8});play('helmdrop',{wait:1.38})}else play('sink');if(f=='hades')scene('none');setTimeout(()=>{scene('none');play('win')},f=='hades'?2080:1080)},lose:()=>{hush();scene('none');play('lose',{wait:.15})},
};
// The same word means different things from a power and from the level, so they are kept apart
const PW={gust:()=>play('gust'),gild:()=>play('gild'),block:()=>play('block'),sip:()=>play('sip'),echo:()=>play('dodge',{vol:.6,rate:.8}),phoenix:()=>play('phoenix'),ready:()=>play('ready'),unleash:e=>{if(/^(aegis|ambrosia|icarus|aeolus|midas)$/.test(e.id||''))return;if(e.id!='fire'&&now_()-struckAt<1.2)return play('powerhit',{rate:/stones|gaze|pool/.test(e.id||'')?.9:/wings|bolt/.test(e.id||'')?1.1:1});if(e.id&&e.id!='fire')play('invoke',{rate:({wings:1.12,'bolt+wings':1.12,bolt:1.19,pool:.84,'hunger+pool':.79,hunger:.84,stones:.89,gaze:1.06,wheel:1,sun:.94})[e.id]||(e.id.includes('+')?.89:1),vol:e.id.includes('+')?1.1:.85});if(/stones/.test(e.id||'')&&!/pool|gaze/.test(e.id))play('wake',{wait:.12})},spill:()=>play('spill'),blast:()=>play('blast'),erupt:()=>play('erupt'),burn:()=>play('burn'),bolt:()=>play('bolt'),strike:()=>play('strike'),stone:()=>play('petrify'),shatter:()=>play('shatter'),crack2:()=>play('shatter',{vol:.9}),gulp:()=>play('gulp'),gallop:()=>play('gallop'),trample:()=>play('trample'),wheel:()=>play('wheel'),grind:()=>play('grind'),pool:()=>play('pool'),clash:()=>play('clash'),bite:()=>play('bite'),born:()=>play('born'),cleave:()=>play('cleave'),hurl:()=>play('hurl'),rock:()=>play('rock')};
// Charon's attacks as they come up: he announces each one
const ATK_={sweep:'oar',pole:'pole',hands:'callup',dead:'crowd',flood:'flood',charge:'charge',
  under:'jaws',over:'growl',bark:'bark',leap:'pounce',block:'snarl',      // Cerberus
  thrust:'spear',lock:'chain',host:'crowd',unseen:'vanish'};
// Two notes for every attack, the same all game: falling means hold and stay low, rising means let go and fly over
const LOW=/^(sweep|staff|under|leap|dead|host|charge|block|unseen)$/;
function attacks(S){const B=S.boss;if(!B||!B.atk)return;for(const a of B.atk)if(!a.done&&!a.cued&&a.x0-S.x>0&&(a.x0-S.x)/Math.max(8,S.vx||8)<1.3){a.cued=true;play(LOW.test(a.as||a.k)?'cuelow':'cuehigh',{vol:1})}
  for(const a of B.atk){if(a.done||a.snd)continue;const eta=(a.x0-S.x)/Math.max(8,S.vx||8);if(/^(sweep|pole|thrust|under|leap)$/.test(a.k)?eta<.65:a.t>.05){a.snd=true;play(a.k=='sweep'&&song&&song.name=='hades'?'cleave':ATK_[a.k]||(L[a.k]?a.k:'oar'))}}}
let hitT=0;
const pan=(e,S)=>e.o&&e.o.x!=null?clamp((e.o.x-S.x)/40,-.6,.6):0;
function event(e,S){if(!running())return;if(e.type=='dmg'){const n=ctx.currentTime;if(n-hitT>.24&&e.n>=3){hitT=n;play('bodyhit',{vol:clamp(.25+e.n/45,.25,.9),rate:e.big?.8:1})}return}const f=EV[e.type];if(f)f(e,S||{})}
function power(e){if(!running())return;const f=PW[e.type];if(f)f(e)}
const UI={step_new:'lesson_new',step_done:'lesson_ok',step_again:'lesson_try',tutorial_done:'lesson_done',toggle:'tap',tab:'page',pause:'back',resume:'tap',tap:'tap',back:'back',open:'open_panel',close:'back',buy:'buy',fuse:'fuse',deny:'deny',error:'deny',coins:'pour',chest_shake_common:'chest_shake',claim:'claim',levelup:'levelup',upgrade:'levelup',chest_shake:'chest_shake',chest_open:'chest_open',reveal:'reveal',reveal_common:'reveal',reveal_rare:'reveal_rare',reveal_epic:'reveal_epic',reveal_legendary:'reveal_legendary',streak:'claim',revive:'revive',reroll:'chest_shake',sell:'pour'};
function ui(k){if(filming&&/^(streak|goal|reveal|claim)/.test(k))return;play(UI[k]||k)}   // a goal met during a scene stays quiet
// ---------- phones ----------
// A real tap or key proves someone is here, whatever the page was last told: some viewers say "hidden" and never say "back".
function wake(e){if(e&&e.isTrusted){for(const k of[...why])if(!/ad$/.test(k))why.delete(k);away=why.size>0}
  if(!start())return;if(away||held)return;if(ctx.state!='running'){const p=ctx.resume();p&&p.then&&p.then(first).catch(()=>{})}else first();watch()}
// Is sound really moving? If not, try again, then build a fresh output, then offer a speaker button.
let watching=0,fails=0,beatT=0;
let ran=false;const acted=()=>ran||!navigator.userActivation||navigator.userActivation.hasBeenActive;
function watch(){if(watching||!ctx||!root.setTimeout||typeof document=='undefined')return;const c=ctx,t=c.currentTime;watching=setTimeout(()=>{watching=0;if(away||held)return;
  if(c==ctx&&c.state=='running'&&c.currentTime>t){fails=0;first();badge();return}
  if(!acted())return;fails++;if(ctx.state=='closed'||fails%3==0&&fails<10)rebuild();else if(ctx.state!='running'){const p=ctx.resume();p&&p.then&&p.then(first).catch(()=>{})}
  if(fails>3)badge(true);if(fails<12)watch()},320)}
function rebuild(){const old=ctx,name=song?song.name:pending;song=null;rl=null;ctx=null;unlocked=false;live=[];notes=[];lost=true;for(const k in lastAt)delete lastAt[k];try{old&&old.close&&old.close().catch(()=>{})}catch{}
  if(!start())return;const p=ctx.resume();p&&p.then&&p.then(()=>{first();if(name&&!song)scene(name)}).catch(()=>{})}
// every second and a half: come back if the page is showing after all, and replace an output that has stopped or broken
function pulse(){if(!ctx)return;if(away&&!document.hidden&&why.has('page')){why.delete('page');away=why.size>0;if(!away&&!held)ctx.resume().catch(()=>{})}
  if(away||held||document.hidden||!acted())return;if(meter&&ctx.state=='running'){const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);if(a.some(v=>v!==v))return rebuild()}
  if(ctx.state!='running'||ctx.currentTime==beatT){fails=0;watch()}beatT=ctx.currentTime}
function level(){if(!meter||ctx.state!='running')return 0;const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return m}
// The speaker button. It shows only when sound is blocked, or for a few seconds when it was turned off in Settings.
let icon=null,told=false;
const muted=()=>!num(settings.sfx)&&!num(settings.music);
function badge(on){if(!on&&muted()&&!told){told=true;on=true;setTimeout(()=>badge(),9000)}
  if(!on){if(icon){icon.remove();icon=null}return}if(icon||!document.body)return;
  const b=icon=document.createElement('button');b.dataset.quiet=1;b.setAttribute('aria-label','Turn the sound on');b.style.cssText='position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));width:48px;height:48px;padding:0;z-index:90;background:#e6d6b2;border:2px solid #1f1412;outline:1px solid #e6d6b2;border-radius:0;cursor:pointer';
  b.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30" style="display:block;margin:auto" fill="none" stroke="#1f1412" stroke-width="1.8" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z" fill="#1f1412"/><path d="M15.500 9.500l5 5m0-5l-5 5"/></svg>';
  b.onclick=e=>{e.stopPropagation();if(muted()){const RB=root.RB,q={...settings,sfx:1,music:.7};load(q);if(RB&&RB.save){RB.save.set('settings',{...RB.save.get('settings',{}),sfx:1,music:.7});RB.emit&&RB.emit('settings',RB.save.get('settings',{}))}}badge();fails=0;if(ctx&&ctx.state!='running')rebuild();watch()};document.body.append(b)}
function phone(){const n=root.RB&&root.RB.native;if(n&&n.on&&!phone.on){phone.on=1;n.on('pause',e=>sleep(true,'phone-'+(e&&e.why)));n.on('resume',e=>sleep(false,'phone-'+(e&&e.why)))}}
function first(){phone();if(unlocked||ctx.state!='running')return;unlocked=ran=true;if(pending&&!song)scene(pending);api.ready=true}
const why=new Set();
function sleep(v,by='page'){v?why.add(by):why.delete(by);away=why.size>0;v=away;if(!ctx)return;if(v)ctx.suspend&&ctx.suspend();else if(!held)ctx.resume&&ctx.resume().catch(()=>{})}
function load(s){if(s)settings={...settings,...s};levels()}
function init(){
  build();setTimeout(phone,0);if(typeof document=='undefined')return;
  for(const t of['pointerdown','pointerup','touchend','click','keydown'])root.addEventListener(t,safe('wake',wake),{capture:true,passive:true});
  setInterval(safe('pulse',pulse),1500);document.addEventListener('visibilitychange',()=>sleep(document.hidden));root.addEventListener('pagehide',()=>sleep(true));root.addEventListener('pageshow',()=>sleep(document.hidden));document.addEventListener('pause',()=>sleep(true));document.addEventListener('resume',()=>sleep(false));
  // plain page buttons click by themselves, unless a screen asks for its own sound
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,[role=button]');if(b&&!b.dataset.quiet)play('tap')});
  const RB=root.RB;if(RB&&RB.on){if(RB.save)load(RB.save.get('settings',{}));RB.on('settings',load);RB.on('ui',e=>ui(e.kind));RB.on('menu',e=>{if(e.screen=='home')scene('menu')});RB.on('revive',()=>ui('revive'));}}
const api=root.RBSound={level,film,scores:SCORES,init,scene,frame,hush,event,power,attacks,ui,play,settings:load,
  // full-screen ads: silence everything while one plays
  hold(){held++;if(ctx)ctx.suspend()},release(){held=Math.max(0,held-1);if(ctx&&!held&&!away)ctx.resume().catch(()=>{})},
  setHeat(h,s){heat=want=h;if(s!=null)special=s},get heat(){return heat},gather:i=>{if(running())gather(i)},get place(){return place},get state(){return{ctx:ctx&&ctx.state,song:song&&song.name,heat,special,voices:ctx?(busy(ctx.currentTime),live.length):0,notes:notes.length,left:queue.length,away,held}},
  // the game's own pause screen: rolling stops, the music sinks, buttons still click
  pause(v){paused=!!v;if(v){hush();lost=true}levels(.15)},
  _work(){postMessage(['loops',loops()]);for(const[id,f]of jobs()){const a=f();postMessage([id,a],[a.buffer])}postMessage(['done'])},
  names:Object.keys(L),songs:Object.keys(SONGS),
  _render(k,i=0){return getRaw(k,i)},_inst:getInst,_INST:INST,_loops:loops,_L:L,
  // tests: a stretch of one song at a set excitement, as base64 float samples
  async _music(name,h=.5,sp=0,sec=24){const real=ctx;ctx=new OfflineAudioContext(1,Math.ceil(sec*SR),SR);const saved={...bufs};for(const k in bufs)delete bufs[k];wire();
    const off=ctx;let clock=0;const fake=new Proxy(off,{get(t,k){if(k=='state')return'running';if(k=='currentTime')return clock;const v=t[k];return typeof v=='function'?v.bind(t):v}});ctx=fake;const st=setInterval;song=null;timer=1;
    const g0=heat;scene(name);heat=want=h;special=sp;idle=1e9;for(const g of song.lays)g.gain.cancelScheduledValues(0);song.lays.forEach((g,i)=>g.gain.value=lay(i));for(;clock<sec;clock+=.1){heat=h;tick()}
    song=null;timer=0;idle=0;ctx=off;const r=await off.startRendering();ctx=real;for(const k in bufs)delete bufs[k];Object.assign(bufs,saved);heat=g0;const u=new Uint8Array(r.getChannelData(0).buffer);let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)}};
for(const k of['level','init','scene','frame','hush','event','power','attacks','ui','play','settings','hold','release','setHeat','gather','pause'])api[k]=safe(k,api[k]);
{const f=film;api.film=list=>{const none={at(){},beat(){},stop(){},left:0};try{const m=f(list);m.at=safe('film',m.at);m.stop=safe('film',m.stop);m.beat=safe('film',m.beat);return m}catch(e){oops('film',e);return none}}}
if(typeof document!='undefined')api.init();
})(typeof window!=='undefined'?window:globalThis);
