/* Runaway Boulder: what a hit feels like. Hit pauses, shake, dust, broken stone, cracks, water, the pay counting up and phone vibration.
   One moment gets one drawn effect, and it always comes from something the player can see. No loose sparks, embers, grit or glows.
   Load after sound.js. The game calls event() and power() as things happen, frame() once a frame, draw() last. See README.md. */
(function(root){
'use strict';
const INK='#1f1412',PAPER='#e6d6b2',GOLD='#dfa23a',BLOOD='#9c3322',PALE='#cfdcc4',STONE='#a79b86',DUST='#b3a486',RUIN='#c9bb9c',BRONZE='#a8793c',FIRE='#ee8c2c';
let pressT=0,flying=false,set={haptics:true,reduceMotion:false},fx=[],bits=[],trail=[],tremor=0,kx=0,ky=0,kvx=0,kvy=0,dive=0,loft=0,aired=0,fell=0,stoneX=1e9,stoneV=0,shake=0,freeze=0,budget=.16,edge=0,t=0,buzzAt=-9,seed=1;
const sys=()=>typeof matchMedia!='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches,calm=()=>set.reduceMotion===true||sys();
const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return((n^n>>>15)>>>0)/4294967296},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),out=u=>1-(1-u)**3;
// ---------- vibration ----------
const RANK={tick:0,light:1,medium:2,heavy:3,success:3,warning:3};let lastRank=0;
function buzz(k){if(set.haptics===false||set.haptics===0)return;const n=performance.now()/1000,r=RANK[k]||0;if(n-buzzAt<(r>lastRank?.05:.12))return;buzzAt=n;lastRank=r;const N=root.RB&&root.RB.native;if(N&&N.vibrate)return N.vibrate(k);try{navigator.userActivation?.hasBeenActive&&navigator.vibrate?.({tick:6,light:12,medium:22,heavy:40,success:[15,60,25],warning:[30,50,30]}[k]||12)}catch{}}
// ---------- asking for a pause or a shake ----------
// Big hits only: in a boss fight a clean dive, getting hurt and the great moments shake and pause in full (loud).
// Small bumps and the powers' own ticks get a light knock, however hard the game itself asks to shake.
let loud=0,dull=0,duel=false,wasShake=0,wasFreeze=0;const SOFT=.22;
// A clean dive, decided by the fight: every hit on a boss carries clean:true or false
const heavy=e=>!!(e.clean??e.counter);
// Pauses share a small allowance that refills, so a flurry of hits never turns into stutter
const stop=(s,force)=>{const v=force?s:Math.min(s,budget);if(v<.012)return;if(!force)budget-=v;freeze=Math.max(freeze,v)},jolt=v=>{shake=Math.max(shake,v)},kick=(x,y)=>{kvx+=x*1.5;kvy+=y*1.5};
// How far into a paying flight: 0 at AIR0 seconds, 1 at AIR1
const AIR0=1.3,AIR1=3.6,flight=a=>clamp((a-AIR0)/(AIR1-AIR0),0,1);
const add=(k,x,y,o)=>{if(fx.length>20)fx.splice(0,fx.length-20);fx.push({k,x,y,t:0,d:.35,s:1,seed:seed=seed*7+11&0xffff,c:PAPER,...o})},near=(k,x,gap,age)=>fx.find(f=>f.k==k&&f.t<age&&Math.abs(f.x-x)<gap);
// broken stone: drawn pieces that fly, turn over and bounce down the hill. Only when something breaks
const chips=(x,y,n,o={})=>{const w=o.w||.8,h=o.h||.4,q=o.pow||8;if(lite||root.QUAL<.8)n=Math.ceil(n*.6);for(let i=0;i<n;i++){if(bits.length>=14)bits.shift();
  bits.push({x:x+(Math.random()-.5)*w,y:y+Math.random()*h,vx:(o.vx||0)*(.4+Math.random()*.8)+(Math.random()-.5)*q,vy:(o.vy??5)*(.4+Math.random())+Math.random()*q*.5,s:(o.s||.4)*(.7+Math.random()*.7),c:o.c||STONE,a:Math.random()*6.3,w:(Math.random()-.5)*16,t:0,d:.9+Math.random()*.7,n:Math.random()*8|0})}};
// mark: one drawn flash exactly where two things meet
let rivers=[];const river=x=>rivers.some(q=>x>=q.x0-.5&&x<=q.x1+.5&&(q.y||0)>=0); // no dust off water
const mark=(x,y,s=2,who,vx)=>{const l=near('mark',x,2.5,.15);if(l){l.s=Math.max(l.s,s);l.who=l.who||who;return}add('mark',x,y,{s,d:who&&s<4?.22:.3,who,vx})},
  dust=(x,y,s,o)=>{if(river(x)||near('dust',x,2,.15)||fx.filter(f=>f.k=='dust').length>2)return;add('dust',x,y,{s,d:.6,c:DUST,...o})},
  // the gold ring opens round the stone and travels with it
  ring=(x,y,s,o)=>{if(suns.length&&suns[0].t<.2)return;const l=near('ring',x,4,.2);if(l){l.s=Math.max(l.s,s);return}add('ring',x,y,{s,c:GOLD,d:.42,vx:Math.abs(x-stoneX)<3?stoneV*.95:0,...o})},
  top=(x,S)=>{const h=S.h?S.h(x):0,R=(S.rivers||[]).find(q=>x>=q.x0-1.5&&x<=q.x1+1.5);return R?Math.max(R.y||0,h):h},
  wet=(x,S)=>{const R=(S.rivers||[]).find(q=>x>=q.x0-1.5&&x<=q.x1+1.5&&q.y>0);return Math.max(0,R?R.y:0,S.h?S.h(x):0)},
  // the Phlegethon burns: its splashes and rings are fire
  fire=(x,S)=>{const R=S&&S.riverAt&&S.riverAt(x)||rivers.find(q=>x>=q.x0-1.5&&x<=q.x1+1.5);return!!(R&&R.q&&R.q.fire)},
  ripple=(x,y,s,o)=>add('ripple',x,y,{s,d:.8,c:fire(x)?FIRE:PALE,...o}),splash=(x,S,s)=>{const y=wet(x,S);if(near('splash',x,3,.2))return;add('splash',x,y,{s,d:.5,hot:fire(x,S)});ripple(x,y,s*.8)},
  crack=(x,s)=>{if(!near('crack',x,3,.4))add('crack',x,0,{s,d:1.1})},flare=v=>{edge=Math.max(edge,v)};
const at=(e,S)=>{const o=e.o||e;return[o.x??S.x,o.y??(S.h?S.h(o.x??S.x)+1:S.y)]};
// a hit on something: one flash where it landed, a knock and a short pause
const hit=(e,S,s,j,f,up=1,b='heavy')=>{const[x,y]=at(e,S);mark(x,y+up,s);jolt(j);if(f)stop(f);buzz(b)};
// The boss that is being fought, by name: each has its own row in hits.webp
const FOE={gut:'eurynomos',giant:'achilles',orion:'orion',hydra:'hydra',fury:'alecto',minos:'minos'},foe=S=>{const b=S&&S.boss;return b?b.id||FOE[b.kind]||(b.giant?FOE.giant:FOE.gut):''};
// your stone on a boss. A clean dive is the biggest blow in the fight: a real pause, the full shake, the picture driven down.
// Anything else did nothing, and must look like it: no flash, no pause, no shake
const bump=()=>{dull=1;buzz('light')};
const blowOn=(e,S,x,y)=>{if(heavy(e)){loud=1;mark(e.px??x,e.py??y,3.3,foe(S),foe(S)=='orion'?S.boss.v:0);jolt(1);kick(-.3,1.35);stop(.13,true);buzz('heavy')}else{if(e.px!=null)mark(e.px,e.py,1.6);bump()}},
  onto=(up=1)=>(e,S)=>{const[x,y]=at(e,S);blowOn(e,S,x,y+up)};
const EV={
  // ---------- the hill ----------
  land:(e,S)=>{const p=blow(S);if(p<.2)return;dust(S.x,top(S.x,S),.7+p);jolt(.1+p*.35);kick(0,.25+p*.7);buzz(p>.5?'medium':'light')},
  thud:(e,S)=>{const p=blow(S);dust(S.x-1,top(S.x,S),1.3+p*.6);crack(S.x,1+p*.8);jolt(.45+p*.3);kick(0,.9+p*.5);stop(.03);buzz('heavy')},
  // a perfect dive: the gold ring opens round the stone, dust kicks up, wider and heavier with the chain and the drop
  perfect:(e,S)=>{const hot=clamp(((e.hot||1)-1)/4,0,1),q=Math.max(tier(S)/4,hot),u=Math.max(flight(aired),clamp(((e.drop||0)-7)/16,0,1)),y=top(S.x,S);ring(S.x,S.y+.95,2.7+q*1.5+u*1.3);dust(S.x-1,y,1+q*.4+u*.5);if(e.n)coins(S.x,y+.5,e.n,{pow:1+q*.4+u*.3});
    jolt(.2+q*.25+u*.25);kick(.1-hot*.2,.5+q*.5+u*.5+hot*.6);stop(.03+q*.03+u*.03);buzz(q>.4||u>.3?'heavy':'medium')},
  opening:(e,S)=>EV.perfect({drop:12},S),dare:(e,S)=>{EV.perfect({n:e.n,drop:24},S);buzz('success')},
  // big air pays: one sunburst behind the stone 
  airpay:(e,S)=>{const u=flight(e.t||aired);if(u>.25||e.how==2)sun(3.4+u*2.6);if(e.n)coins(S.x,top(S.x,S)+.6,e.n,{pow:1+u*.5});jolt(.12+u*.35);kick(0,.25+u*.6);buzz('success')},
  airlost:()=>{jolt(.4);buzz('warning')},pay:(e,S)=>{if(e.n>0&&e.x!=null)coins(e.x,e.y??S.y+1,e.n,{pow:e.big?1.3:1})},
  launch:(e,S)=>{if(S.speed>24){dust(S.x-1.2,S.h(S.x),.8);kick(0,-.25)}},loft:()=>buzz('tick'),coin:()=>buzz('tick'),line:()=>buzz('light'),magnet:()=>buzz('light'),mult:()=>{multAt=t;buzz('success')},snap:()=>buzz('warning'),
  gift:()=>buzz('success'),spear:(e,S)=>{if(e.hard)buzz('light')},spiked:(e,S)=>{mark(S.x,S.y+.6,2.2);jolt(.55);kick(-.4,-.6);stop(.04);buzz('heavy')},
  // ---------- things that break: their own pieces and one cloud ----------
  ruin:(e,S)=>{const w=e.w||3,h=e.h||4,v=clamp((e.v??S.speed??20)/30,.4,1.3),b=clamp(Math.sqrt(w*h)/6,.4,1.6),x=e.x??S.x,y=e.y??S.h(x),c=e.c||(e.kind=='wall'&&biome()=='tartarus'?BRONZE:RUIN);
    chips(x,y+h*.1,5+b*3|0,{w,h:h*.9,vx:26*v*.55,vy:6+4*b,pow:9*b,s:.5+b*.2,c});dust(x+w*.3,y,1.7+b*1.3,{d:.9});if(e.n)coins(x,y+h*.4,e.n,{pow:1.2});jolt(.4+b*.32);kick(-.35*v,.35+b*.3);stop(.03+b*.03);buzz('heavy')},
  chip:(e,S)=>{chips(e.x??S.x,e.y??S.y,3,{vx:-6,vy:6,s:.4,c:RUIN});jolt(.25);kick(-.3,0);buzz('medium')},
  rubble:(e,S)=>{const q=clamp((e.s||1)/2,.3,1.4);dust(e.x,e.y??S.h(e.x),.8+q*.8);jolt(.1+q*.14);buzz('light')},
  smash:(e,S)=>{const[x]=at(e,S);chips(x,S.h(x)+.5,4,{vx:S.vx*.6,vy:7,s:.45});jolt(.35);kick(-.2,.2);stop(.025);buzz('medium')},
  tomb:(e,S)=>{const[x]=at(e,S);chips(x,S.h(x)+.6,9,{w:4,h:3,vx:S.vx*.5,vy:9,s:.65});dust(x,S.h(x),2.4);jolt(.5);kick(-.4,.5);buzz('heavy')},shut:()=>buzz('medium'),
  wreck:(e,S)=>{const[x]=at(e,S);chips(x,.6,6,{w:3,vx:S.vx*.5,vy:8,s:.5,c:'#7d5b3e'});splash(x,S,2);jolt(.4);kick(0,.4);buzz('heavy')},
  // ---------- water ----------
  skip:(e,S)=>{ripple(S.x,wet(S.x,S),1.3);kick(0,.2);buzz('light')},clean:(e,S)=>{const n=Math.min(6,e.n||1);splash(S.x,S,1.5+n*.12);jolt(.15+n*.03);kick(0,.4);buzz('medium')},
  splash:(e,S)=>{splash(S.x,S,2.6);jolt(.45);kick(0,.7);buzz('medium')},surface:(e,S)=>{splash(S.x,S,1.4);buzz('light')},
  // ---------- creatures and minibosses ----------
  flat:(e,S)=>hit(e,S,2.6,.4,.03),again:(e,S)=>hit(e,S,2,.3,0,1,'medium'),bowl:()=>buzz('light'),stomp:(e,S)=>{const[x]=at(e,S);crack(x,1.3);dust(x,S.h(x),1.6);buzz('medium')},
  gut:onto(3),heel:(e,S)=>{const h=e.o.heel||e.o;blowOn(e,S,h.x,(h.y??0)+.5)},clang:bump,
  ignite:(e,S)=>{jolt(.35);stop(.02);buzz('medium')},lift:()=>buzz('light'),herd:()=>buzz('medium'),crush:onto(1),sear:onto(1),bitten:()=>bad(),
  flow:()=>buzz('medium'),drive:(e,S)=>hit(e,S,1.7,.2,0,1,'medium'),shot:onto(2),quarry:onto(2),glance:bump,clubland:(e,S)=>{const[x]=at(e,S);crack(x,1.8);dust(x,S.h(x),2);jolt(.45);buzz('heavy')},clubbed:()=>bad(),
  door:(e,S)=>hit(e,S,2.4,.4,.03),hall:()=>buzz('success'),barred:()=>buzz('warning'),forget:()=>buzz('warning'),recall:()=>buzz('success'),white:()=>buzz('light'),black:()=>bad(.6),weigh:onto(1),
  cake:()=>buzz('light'),fed:()=>buzz('success'),wake:()=>buzz('medium'),wakes:(e,S)=>{const[x]=at(e,S);crack(x,1.8);jolt(.5);buzz('heavy')},lock:()=>buzz('warning'),unlock:()=>buzz('success'),
  grab:()=>buzz('light'),sling:()=>buzz('medium'),jar:()=>buzz('light'),bird:(e,S)=>hit(e,S,1.6,.15,0,0,'medium'),thrown:()=>bad(.6),scald:()=>bad(.8),struck:()=>bad(),torn:()=>bad(),maul:onto(1),
  stampede:()=>{jolt(.35);buzz('heavy')},gored:()=>bad(.7),mow:()=>buzz('light'),snuffed:()=>{jolt(.35);buzz('warning')},light:()=>buzz('light'),brand:()=>buzz('light'),scorched:()=>bad(.6),lift2:()=>buzz('medium'),
  slam:(e,S)=>{loud=1;crack(e.x,2);dust(e.x,S.h(e.x),2);jolt(.7);kick(0,.8);buzz('heavy')},quaked:()=>bad(.7),boned:()=>bad(.6),string:()=>buzz('light'),twang:e=>{if(e.clean){jolt(.4);kick(-.3,.5);stop(.04);buzz('heavy')}else{jolt(.12);buzz('light')}},strum:()=>buzz('tick'),stamp:()=>{jolt(.3);buzz('medium')},slammed:()=>{jolt(.2);buzz('medium')},ride:()=>buzz('success'),
  // ---------- boss fights ----------
  ram:(e,S)=>blowOn(e,S,S.boss?(S.x+S.boss.x)/2:S.x+1.5,S.y+1.2),
  bident:(e,S)=>{const[x]=at(e,S);crack(x,2.2);dust(x,S.h(x),2.2);jolt(.6);buzz('heavy')},howl:()=>{jolt(.3);buzz('medium')},dodge:()=>buzz('light'),burst:(e,S)=>{loud=1;dust(e.x,S.h(e.x),1.8);buzz('heavy')},
  bite:()=>bad(),speared:()=>bad(),hand:()=>bad(.6),hurt:e=>bad(e.n>0&&e.n<1?clamp(e.n*4,.3,1):1),broken:()=>bad(.7),kept:()=>buzz('success'),fare:e=>buzz(e.k?'success':'warning'),
  // the four biggest moments: one large drawn effect each
  sliver:()=>{loud=1;jolt(.6);kick(0,.7);stop(.08,true);buzz('heavy')},openup:()=>buzz('light'),
  phase:(e,S)=>{loud=1;const o=S.boss||e.o,x=o.x;if(o.kind||o.giant){ring(x,(o.y||0)+3,5,{d:.6,vx:0});jolt(.6);kick(0,.8);stop(.05);buzz('heavy');return}ring(x,o.y+4,8,{d:.7,vx:0});crack(x,2.4);dust(x,S.h(x),3);jolt(1);kick(0,1.3);stop(.09,true);buzz('heavy')},
  bossdown:(e,S)=>{loud=1;const[x,y]=at(e,S);mark(x,y+3,6,foe(S)||FOE[(e.o||{}).kind]||((e.o||{}).giant?FOE.giant:FOE.gut));kick(0,.9);buzz('success')},down:(e,S)=>{loud=1;const[x,y]=at(e,S);ring(x,y+3,5,{d:.6,vx:0});buzz('success')},win:(e,S)=>{loud=1;mark(S.boss.x,S.boss.y+3,8,foe(S));buzz('success')},lose:()=>buzz('warning'),
};
// ---------- eye candy: the pay counting up, and the sunburst ----------
const tier=S=>{const n=S.chain??S.combo??0;return n>=13?4:n>=9?3:n>=5?2:n>=3?1:0};
let owed=0,owedAt=0,suns=[],tally=null,multAt=-9,grab=0,grabAt=0;
let lite=false,pace=16,seen=0;
function clock(){const n=root.performance?performance.now():0,d=n-seen;seen=n;if(d>4&&d<250){pace+=(d-pace)*.06;lite=pace>(lite?19:24)}}
// a dive out of big air gets the sunburst instead of the ring, never both
const sun=s=>{fx=fx.filter(f=>f.k!='ring'||f.t>.2);const l=suns[0];if(l&&l.t<.2)l.s=Math.max(l.s,s);else suns=[{s,t:0,d:.6}]};
// A dive's pay is only counted, never drawn: the one "+n" by the corner counts up. Coins are seen only where the level itself puts them
function coins(x,y,n){if(n>0)owed+=Math.round(n)}
function land(v){const n=t;if(n-grabAt>.5)grab=0;grabAt=n;if(!tally||tally.t>.75)tally={n:0,t:0,z:1};tally.n+=v;tally.t=0;tally.z=Math.min(1.5,tally.z+.16);root.RBSound&&root.RBSound.gather&&root.RBSound.gather(grab);if(grab%3==0)buzz('tick');grab++}
function candy(dt,S){
  for(const q of suns)q.t+=dt;suns=suns.filter(q=>q.t<q.d);
  if(tally){tally.t+=dt;tally.z+=(1-tally.z)*Math.min(1,dt*10);if(tally.t>1)tally=null}
  if(!S||S.over){owed=0;return}
  if(owed>0&&(owedAt-=dt)<=0){const v=Math.ceil(owed/3);owed-=v;owedAt=.06;land(v)}}
const sunPic=q=>plate('sun'+(q>2?1:0),512,(c,r)=>{const n=44;for(let i=0;i<n;i++){const a=i/n*6.283,l=r*(.62+.36*hash(i*7+2)),w=(i%2?.030:.052),r0=r*.2;const g=c.createRadialGradient(0,0,r0,0,0,l);g.addColorStop(0,q>2?'rgba(246,150,60,.95)':'rgba(246,206,116,.95)');g.addColorStop(.55,q>2?'rgba(214,92,40,.6)':'rgba(224,160,58,.6)');g.addColorStop(1,'rgba(200,110,40,0)');c.fillStyle=g;c.beginPath();c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);c.lineTo(Math.cos(a-w)*l,Math.sin(a-w)*l);c.lineTo(Math.cos(a+w)*l,Math.sin(a+w)*l);c.closePath();c.fill()}
  c.strokeStyle=INK;c.lineWidth=1.4;c.globalAlpha=.5;for(let i=0;i<n;i+=2){const a=i/n*6.283+.05,l=r*(.5+.3*hash(i*7+2));c.beginPath();c.moveTo(Math.cos(a)*r*.24,Math.sin(a)*r*.24);c.lineTo(Math.cos(a)*l,Math.sin(a)*l);c.stroke()}});
function drawSuns(c,x,y,big){for(const q of suns){const u=q.t/q.d,R=q.s*big*(.6+.5*out(u));if(!pics.sunburst)return;c.save();c.translate(x,y);c.rotate(q.s+u*.35);c.globalAlpha=Math.min(1,(1-u)*1.6);c.drawImage(pics.sunburst,-R,-R,R*2,R*2);c.restore()}}
function drawCandy(c,g,big){const{X,Y,W,H}=g;
  root.RBFeel.box=null;if(tally&&tally.n&&!document.body.classList.contains('felled')){const q=root.SAFE||{l:0,t:0},z0=clamp(H*.055,28,44),z=z0*(1+(tally.z-1)*.35),x=22+q.l,y=(W<700&&H>W?212:H<520?82:W>=1000&&H>=640?122:92)+q.t+z0,hw=z0*.52*(1+String(tally.n).length);root.RBFeel.box=[x,y-z0,x+hw,y+z0*.2];c.globalAlpha=Math.min(1,(1-tally.t)*3);c.font=`${z}px 'IM Fell English SC',Georgia,serif`;c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';c.lineWidth=z*.17;c.strokeStyle=INK;c.strokeText('+'+tally.n,x,y);c.fillStyle='#f6d27a';c.fillText('+'+tally.n,x,y)}}
const blow=S=>clamp(aired/2.8,0,1)*.5+clamp((fell-9)/24,0,1)*.5;
// hurt: the screen edge darkens red and everything lurches back
const bad=(v=1)=>{loud=1;flare(v>=.8?v:v*.4);jolt(.45+v*.25);kick(-.6,.2);buzz('heavy')};
// Powers draw themselves (kit_art.js, abilities_draw.js). Here: a nudge and a buzz, nothing drawn on top.
const HIT=(b,j=0,f=0)=>()=>{if(j)jolt(j);if(f)stop(f);buzz(b)},ONLY=b=>()=>buzz(b);
const PW={block:HIT('medium',.15),phoenix:()=>{loud=1;jolt(.6);kick(0,.8);stop(.08,true);buzz('success')},gust:ONLY('light'),unleash:e=>{if(e.id&&e.id!='fire')buzz('medium')},ready:ONLY('tick'),spill:()=>{},blast:HIT('heavy',.3,.03),erupt:HIT('medium',.15),bolt:HIT('medium',.15),strike:HIT('light'),stone:ONLY('medium'),shatter:HIT('heavy',.35),crack2:HIT('heavy',.3),
  gulp:HIT('heavy',.3,.03),trample:HIT('medium',.12),gallop:ONLY('medium'),grind:()=>{},pool:()=>{},clash:HIT('heavy',.35,.03),bite:HIT('light'),cleave:HIT('heavy',.25),rock:HIT('medium',.12),born:ONLY('medium')};
let dmgT=0;
function event(e,S){if(e.type=='dmg'){if(t-dmgT>.09&&e.n>=6){dmgT=t;if(e.big||e.n>=14)jolt(clamp(.12+e.n*.008,.12,.45))}return}const f=EV[e.type];if(f)f(e,S)}
function power(e,S){const f=PW[e.type];if(f&&(e.x!=null||/unleash|ready|spill|gallop|block|phoenix|gust/.test(e.type)))f(e,S||{})}
// Call once a frame with real time. S is optional
function frame(dt,S){t+=dt;duel=!!(S&&S.boss);clock();budget=Math.min(.16,budget+dt*.12);edge*=Math.exp(-dt*3.4);stoneX=S?S.x:1e9;rivers=S&&S.rivers||[];stoneV=S&&S.vx||0;for(const f of fx){f.t+=dt;if(f.vx)f.x+=f.vx*dt}fx=fx.filter(f=>f.t<f.d);
  tremor*=Math.exp(-dt*4.6);for(let n=0,h=Math.min(dt,.05)/3;n<3;n++){kvx+=(-900*kx-40*kvx)*h;kvy+=(-900*ky-40*kvy)*h;kx+=kvx*h;ky+=kvy*h}
  for(const b of bits){b.t+=dt;b.vy-=32*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.w*dt;const g=S&&S.h?S.h(b.x):-99;if(b.y<g+b.s*.4&&b.vy<0){b.y=g+b.s*.4;b.vy*=-.38;b.vx*=.6;b.w*=.5}}bits=bits.filter(b=>b.t<b.d);
  if(!S||S.over){trail=[];dive=loft=0;candy(dt,null);return}
  candy(dt,S);
  const up=!S.ground&&!S.wet&&!S.hang,rush=(S.rush||0)>0&&S.speed>31&&!S.wet&&!S.hang;flying=up||rush;if(up){aired=S.loft??S.air??0;fell=Math.max(0,-(S.vy||0))}
  const falling=(rush||up&&(S.hold||S.held>0&&S.rel==0)&&(S.air??1)>.1)&&S.vx;pressT=falling?pressT+dt:0;dive+=((falling?clamp(.45+fell/40,.45,1):0)-dive)*(1-Math.exp(-dt*(falling?40:14)));loft+=((up?flight(aired):0)-loft)*(1-Math.exp(-dt*(up?8:7)));
}
// ---------- drawing ----------
// a stroke that is thick in the middle and sharp at both ends, like a burin cut
const cut=(c,x0,y0,x1,y1,w)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2,mx=x0+dx*.35,my=y0+dy*.35;c.moveTo(x0,y0);c.lineTo(mx+nx,my+ny);c.lineTo(x1,y1);c.lineTo(mx-nx,my-ny);c.closePath()};
// Small pictures of chips and puffs are cut once and then stamped, which is quick on a phone
const plates={},plate=(key,z,f)=>plates[key]||(plates[key]=(()=>{const v=document.createElement('canvas');v.width=v.height=z;const c=v.getContext('2d');c.translate(z/2,z/2);f(c,z/2);return v})());
const shard=(n,col)=>plate('s'+n+col,56,(c,r)=>{const m=5+n%2,p=[];for(let i=0;i<m;i++){const a=i/m*6.283+hash(n*31+i)*.7,q=r*.9*(.55+.45*hash(n*17+i*3));p.push([Math.cos(a)*q,Math.sin(a)*q*.8])}c.beginPath();p.forEach(q=>c.lineTo(...q));c.closePath();c.fillStyle=col;c.fill();c.save();c.clip();c.strokeStyle=INK;c.lineWidth=2;for(let i=0;i<7;i++){c.beginPath();c.moveTo(-r*.2+i*5,r);c.lineTo(r*.35+i*5,-r*.15);c.stroke()}c.restore();c.lineJoin='round';c.lineWidth=5;c.strokeStyle=INK;c.stroke()});
// Drawn dust and rubble (art-style/old-etching/deep, sizes in smash.json). If one is missing, nothing is drawn in its place
const coinPic=()=>pics.drachma_spin;
const ROWS=['eurynomos','achilles','charon','orion','hydra','cerberus','alecto','minos','hades'];
const pics={};if(typeof Image!='undefined')for(const n of['dust','rubble','drachma_spin','candy','ring','sunburst','shaft','urn_open','splash','splash_fire','hits']){const i=new Image();i.onload=()=>{if(i.width<2)return;pics[n]=i;
  // Everything drawn in play is unpacked now, into a canvas no bigger than a phone can show, so the first big burst doesn't stall
  const z={dust:.5,ring:.5,rubble:1,drachma_spin:1,candy:1,sunburst:1,splash:1,splash_fire:1}[n];if(!z)return;const v=document.createElement('canvas');v.width=i.width*z;v.height=i.height*z;v.getContext('2d').drawImage(i,0,0,v.width,v.height);pics[n]=v};i.onerror=()=>{};i.src=n+'.webp'}
const biome=()=>root.RBSound&&root.RBSound.place||'',ROW={phlegethon:2,palace:1,hades:1,tartarus:1},row=c=>c==BRONZE?3:c==STONE||c==RUIN?ROW[biome()]||0:-1;
const DRAW={
  // drawn in candy.webp: a flash that opens and breaks up
  // one flash a hit: the boss's own row (hits.webp), or the gold star for everything else
  mark(c,f,x,y,k,u){const z=f.s*k*1.5,n=Math.min(5,u*6|0),r=pics.hits?ROWS.indexOf(f.who):-1;c.globalAlpha=1;if(r>=0){c.drawImage(pics.hits,n*128,r*128,128,128,x-z/2,y-z/2,z,z);return}if(!pics.candy)return;c.drawImage(pics.candy,Math.min(5,u*6|0)*128,0,128,128,x-z/2,y-z/2,z,z)},
  // splash.webp: 8 frames of 240 by 180, waterline at .867
  splash(c,f,x,y,k,u){const i=f.hot&&pics.splash_fire||pics.splash;if(!i)return;const w=i.width/8,h=i.height,z=f.s*k*1.9;c.globalAlpha=1;c.drawImage(i,Math.min(7,u*8|0)*w,0,w,h,x-z/2,y-z*h/w*.867,z,z*h/w)},
  ring(c,f,x,y,k,u){if(!pics.ring)return;const n=Math.min(7,u*8|0),z=f.s*k*(320/146)*(.8+.2*out(u));c.globalAlpha=1;c.drawImage(pics.ring,(n%4)*160,(n>>2)*160,160,160,x-z/2,y-z/2,z,z)},
  dust(c,f,x,y,k,u,g){const D=pics.dust;if(!D||x<-k*f.s*2||x>g.W+k*f.s*2)return;const n=Math.min(7,u*8|0),w=k*f.s*3.7,h=w*268/470;c.globalAlpha=.9;c.drawImage(D,(n%4)*235,(n>>2)*134,235,134,x-w/2,y-h*.919,w,h)},
  ripple(c,f,x,y,k,u){c.lineCap='round';c.strokeStyle=INK;for(let j=0;j<3;j++){const r=k*f.s*(.5+out(u)*2.2)*(1-j*.24);c.globalAlpha=(1-u)*(.9-j*.22);for(const[col,lw]of[[INK,.12],[f.c,.055]]){c.strokeStyle=col;c.lineWidth=Math.max(1,k*lw);c.beginPath();for(let i=0;i<5;i++){const a=i*1.2566+f.seed+j;c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.2);c.ellipse(x,y,r,r*.2,0,a,a+.8)}c.stroke()}}},
  // cracks follow the hill away from where the stone came down
  crack(c,f,x,y,k,u,g){if(!g.S||!g.S.h)return;const grow=out(Math.min(1,u*7));c.globalAlpha=Math.min(1,(1-u)*1.6);c.strokeStyle=INK;c.lineCap='round';c.lineJoin='round';for(let i=0;i<5;i++){let wx=f.x,wy=-.1;const dir=(i/4*2-1)*1.5,n=5;c.lineWidth=Math.max(1,k*.09*(1-Math.abs(dir)*.25));c.beginPath();c.moveTo(g.X(wx),g.Y(g.S.h(wx)+wy));for(let j=0;j<n*grow;j++){wx+=(dir*.42+(hash(f.seed+i*9+j)-.5)*.5)*f.s;wy-=(.16+hash(f.seed+i*5+j*3)*.4)*f.s;c.lineTo(g.X(wx),g.Y(g.S.h(wx)+wy))}c.stroke()}},
};
// g: {c, X, Y, k, W, H, S}: canvas, metres to pixels, pixels per metre, screen size, the level
let backed=false;
// What belongs behind the stone and the falling pieces: sunburst, light, streaks and dust. The game calls it before it draws those
function back(g){const{c,k,W,H}=g;backed=true;
  const big=Math.max(k,Math.min(H,W)/18);c.save();const v=g.view||g.S,here=g.S&&!g.S.over&&v;
  // While it dives, three cut strokes stream off the stone. They start behind it and end in points, so no edge ever shows
  if(here&&(flying||dive>.03||trail.length)){trail.push({x:v.x,y:v.y+.95,t});while(trail.length&&t-trail[0].t>.32)trail.shift();const N=trail.length;
    if(dive>.05&&N>3){c.lineJoin='round';for(const[o,len]of[[-.55,.6],[.05,1],[.6,.75]]){const from=Math.floor((N-1)*(1-len*(pressT?Math.min(1,.3+pressT*4):Math.min(1,dive*1.6)))),L=[],R=[];for(let i=from;i<N;i++){const p=trail[i],q=trail[Math.min(N-1,i+1)],b=trail[Math.max(0,i-1)],dx=q.x-b.x,dy=q.y-b.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,u=(i-from)/(N-1-from),w=.13*u;L.push([p.x+nx*(o+w),p.y+ny*(o+w)]);R.push([p.x+nx*(o-w),p.y+ny*(o-w)])}
      c.beginPath();for(const[x,y]of L.concat(R.reverse()))c.lineTo(g.X(x),g.Y(y));c.closePath();c.globalAlpha=Math.min(1,dive*1.6);c.strokeStyle=INK;c.lineWidth=Math.max(1.4,k*.12);c.stroke();c.fillStyle=PAPER;c.fill()}}}
  // The sunburst and the ring open behind the stone and are always whole: cut along the hill, they looked like half a glow
  if(here){for(const f of fx)if(f.k=='ring'&&f.t>=0)DRAW.ring(c,f,g.X(f.vx?v.x:f.x),g.Y(f.vx?v.y+.95:f.y),big,f.t/f.d);drawSuns(c,g.X(v.x),g.Y(v.y+.95),big);c.globalAlpha=1}
  for(const f of fx){if(f.t<0||f.k!='dust')continue;const x=g.X(f.x),y=g.Y(f.y);if(x<-300||x>W+300)continue;DRAW.dust(c,f,x,y,big,f.t/f.d,g)}
  c.restore()}
function draw(g){const{c,k,W,H}=g;if(!backed)back(g);backed=false;const big=Math.max(k,Math.min(H,W)/18);c.save();
  for(const f of fx){if(f.t<0||f.k=='dust'||f.k=='ring')continue;const x=g.X(f.x),y=g.Y(f.y);if(x<-300||x>W+300)continue;DRAW[f.k](c,f,x,y,f.k=='crack'?k:big,f.t/f.d,g)}
  for(const b of bits){const x=g.X(b.x),y=g.Y(b.y),z=b.s*big*2;if(x<-40||x>W+40)continue;c.globalAlpha=Math.min(1,(1-b.t/b.d)*3);c.save();c.translate(x,y);c.rotate(b.a);const q=pics.rubble?row(b.c):-1;if(q>=0)c.drawImage(pics.rubble,(b.n%6)*96,q*96,96,96,-z*.6,-z*.6,z*1.2,z*1.2);else c.drawImage(shard(b.n,b.c),-z/2,-z/2,z,z);c.restore()}
  if(g.S)drawCandy(c,g,big);
  // a hatched frame that closes in for a moment
  if(edge>.03&&!calm()){const n=Math.round((W+H)/8),d=Math.min(W,H)*.13*edge;c.globalAlpha=Math.min(.85,edge*1.1);c.fillStyle=BLOOD;c.beginPath();for(let i=0;i<n;i++){const u=i/n,h=.45+hash(i*3+1)*.75,x=u*W,y=u*H,w=2.6;cut(c,x,-4,x+d*.25,d*h,w);cut(c,x,H+4,x-d*.25,H-d*h,w);if(i%2){cut(c,-4,y,d*h,y+d*.2,w);cut(c,W+4,y,W-d*h,y-d*.2,w)}}c.fill()}
  c.restore()}
// ---------- the urn that gives power levels ----------
// RBFeel.prize({powers:[{id,level}],coins,done}): the urn shakes, opens, the pictures spin past and stop one by one. One tap jumps to the result, the next closes it
let prizeOff=()=>{};
// what: {id, src:[one or two picture names]}. Two pictures are a fusion: the left half of one beside the right half of the other
function face(c,q,x,y,z,get,ok){if(q.id=='temper'){const i=get('rock');if(ok(i)){const w=i.naturalWidth/8;c.drawImage(i,0,0,w,w,x-z/2,y-z/2,z,z)}return}const L=(q.src||[]).map(get);if(L.length&&L.every(ok)){c.save();c.beginPath();c.arc(x,y,z*.54,0,7);c.clip();L.forEach((i,n)=>{const w=i.naturalWidth,h=i.naturalHeight,m=Math.min(w,h),sx=(w-m)/2,sy=(h-m)/2;if(L.length==1)c.drawImage(i,sx,sy,m,m,x-z*.54,y-z*.54,z*1.08,z*1.08);else c.drawImage(i,sx+n*m/2,sy,m/2,m,x-z*.54+n*z*.54,y-z*.54,z*.54,z*1.08)});c.restore();return}
  if(q.id&&typeof drawAbilityIcon=='function')drawAbilityIcon(c,q.id,x,y,z*.96)}
function prize(o={}){const P=(o.powers||[]).slice(0,5),n=P.length,cv=document.createElement('canvas'),c=cv.getContext('2d'),snd=(k,q)=>root.RBSound&&root.RBSound.play(k,q);cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:70;touch-action:none';document.body.append(cv);
  const pic={},get=f=>{f=/\.\w+$/.test(f)?f:f+'.webp';if(!pic[f]){const i=pic[f]=new Image();i.src=f}return pic[f]},ok=i=>i&&i.complete&&i.naturalWidth>1;for(const f of o.spin||[])get(f);for(const q of P)for(const f of q.src||[])get(f);
  const all=o.spin&&o.spin.length?o.spin.map(f=>({src:[f]})):typeof ABILITIES!='undefined'?Object.keys(ABILITIES).map(id=>({id})):P,still=calm(),OPEN=.75,STOP=i=>1.35+i*(n>3?.24:.34),END=STOP(Math.max(0,n-1))+.35,sp=[];let T=still?END:0,last=0,over=false,hit={},W,H,shk=0;const born=performance.now();
  const size=()=>{const d=Math.min(devicePixelRatio||1,1.75);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)};size();
  const once=(k,f)=>{if(!hit[k]){hit[k]=1;f()}},spray=(x,y,m,p)=>{for(let i=0;i<m;i++){const a=-1.57+((i+.5)/m-.5)*1.5,q=p*(.75+Math.random()*.35);sp.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,d:1.7,ph:Math.random()*12})}};
  const close=()=>{if(over)return;over=true;cv.remove();removeEventListener('resize',size);o.done&&o.done()};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(performance.now()-born<450)return;if(T<END)T=END;else if(T>END+.25)close()});addEventListener('resize',size);
  snd('chest_open',{vol:.8});
  const go=ms=>{if(over)return;const dt=last?Math.min(.05,(ms-last)/1000):0;last=ms;if(!document.hidden)T+=dt;const u=Math.min(H,W*.8),cx=W/2,cy=H*.8,unit=u/9;
    if(T>=OPEN)once('open',()=>{shk=1;snd('ruin',{vol:.7,rate:1.2});snd(n>=5?'reveal_legendary':n>=3?'reveal_epic':'reveal_rare');if(o.coins)spray(cx,cy-unit*1.6,9,u*1.7);buzz('heavy')});
    for(let i=0;i<n;i++)if(T>=STOP(i))once('s'+i,()=>{shk=Math.max(shk,.45);snd(i==n-1?'levelup':'land',{vol:.8});buzz('medium')});
    shk*=Math.exp(-dt*5);const a=still?0:shk*u*.02;c.save();c.clearRect(0,0,W,H);c.fillStyle=`rgba(23,13,12,${Math.min(.86,T*4)})`;c.fillRect(0,0,W,H);c.translate(Math.sin(T*71)*a,Math.sin(T*83)*a);
    // light: a turning sunburst, then one shaft for every power
    if(T>OPEN){const g=out(Math.min(1,(T-OPEN)*2.2)),R=u*(.75+n*.07)*g;c.save();c.translate(cx,cy-unit*2);c.rotate(T*.35);c.globalAlpha=.6;c.drawImage(sunPic(n>4?4:0),-R,-R,R*2,R*2);if(pics.sunburst){c.globalAlpha=1;c.drawImage(pics.sunburst,-R,-R,R*2,R*2)}c.rotate(-T*.8);c.globalAlpha=.4;c.drawImage(sunPic(0),-R*.7,-R*.7,R*1.4,R*1.4);c.restore();
      if(!pics.shaft)for(let i=0;i<n;i++){c.globalCompositeOperation='screen';const[x,y]=spot(i),w=unit*(.75+.1*Math.sin(T*5+i)),L=c.createLinearGradient(cx,cy-unit*1.6,x,y);L.addColorStop(0,'rgba(255,214,128,.75)');L.addColorStop(1,'rgba(240,150,60,.12)');c.fillStyle=L;c.globalAlpha=g;c.beginPath();c.moveTo(cx-unit*.35,cy-unit*1.6);c.lineTo(cx+unit*.35,cy-unit*1.6);c.lineTo(x+w,y);c.lineTo(x-w,y);c.fill()}c.globalCompositeOperation='source-over'}
    if(pics.shaft&&T>OPEN){const g=out(Math.min(1,(T-OPEN)*2.2));for(let i=0;i<n;i++){const[x,y]=spot(i),l=Math.hypot(x-cx,cy-unit*1.9-y)*1.25*g,w=unit*(2+.25*Math.sin(T*4+i));c.save();c.globalAlpha=.85*g;c.translate(cx,cy-unit*1.9);c.rotate(Math.atan2(x-cx,cy-unit*1.9-y)+.02*Math.sin(T*3+i*2));c.drawImage(pics.shaft,-w/2,-l,w,l);c.restore()}}
    if(pics.urn_open){const f=T<OPEN-.12?Math.floor(T*16)%3:T<OPEN?3:Math.min(9,4+(T-OPEN)*14|0),z=unit*4.2;c.globalAlpha=1;c.drawImage(pics.urn_open,(f%5)*320,(f/5|0)*320,320,320,cx-z*.426+(T<OPEN&&!still?Math.sin(T*58)*unit*.07*Math.min(1,T*2):0),cy+unit*.35-z*.884,z,z)}
    else urn(c,cx+(T<OPEN&&!still?Math.sin(T*58)*unit*.09*Math.min(1,T*2):0),cy,unit,T>=OPEN?Math.min(1,(T-OPEN)*5):0,T<OPEN?T/OPEN:1);
    for(let i=0;i<n&&T>OPEN;i++){const[x,y]=spot(i),q=Math.min(1,(T-OPEN)*3.5),px=cx+(x-cx)*out(q),py=cy-unit*1.6+(y-cy+unit*1.6)*out(q),done=T>=STOP(i),z=unit*(n>3?1.7:2)*q*(done?1+.35*Math.max(0,1-(T-STOP(i))*5):.92),who=done?P[i]:all[Math.floor(T*(18-9*Math.max(0,1-(STOP(i)-T)*2))+i*3)%all.length];
      c.globalAlpha=1;c.fillStyle=done?'#e6d6b2':'#a89670';c.strokeStyle=INK;c.lineWidth=Math.max(2,unit*.07);c.beginPath();c.arc(px,py,z*.56,0,7);c.fill();c.stroke();c.strokeStyle=done?GOLD:INK;c.beginPath();c.arc(px,py,z*.61,0,7);c.stroke();face(c,who,px,py,z,get,ok);
      if(done&&P[i].level){const f=unit*.62;c.font=`${f}px 'IM Fell English SC',Georgia,serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=f*.2;c.strokeStyle=INK;c.strokeText(P[i].level,px+z*.45,py+z*.45);c.fillStyle='#f6d27a';c.fillText(P[i].level,px+z*.45,py+z*.45)}}
    const im=coinPic();for(const p of sp){p.t+=dt;p.vy+=u*2.6*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const q=1-p.t/p.d;if(q<=0)continue;if(im){const z=unit*.62,w=im.height;c.globalAlpha=Math.min(1,q*4);c.drawImage(im,(Math.floor(T*22+p.ph)%12)*w,0,w,w,p.x-z/2,p.y-z/2,z,z)}}for(let i=sp.length;i--;)if(sp[i].t>sp[i].d)sp.splice(i,1);
    if(o.coins&&T>OPEN){const f=unit*.8,v=Math.round(o.coins*Math.min(1,(T-OPEN)/(END-OPEN)));c.globalAlpha=1;c.font=`${f}px 'IM Fell English SC',Georgia,serif`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=f*.18;c.strokeStyle=INK;c.lineJoin='round';c.strokeText('+'+v,cx,Math.min(H-f*.6,cy+unit*.95));c.fillStyle='#f6d27a';c.fillText('+'+v,cx,Math.min(H-f*.6,cy+unit*.95))}
    c.restore();if(T>END+2)return close();requestAnimationFrame(go)};
  function spot(i){const u=Math.min(H,W*.8),gap=Math.min(W/(n+.4),u/9*(n>3?2.25:2.9)),d=i-(n-1)/2;return[W/2+d*gap,H*.8-u/9*4.6+Math.abs(d)*u/9*.45]}
  requestAnimationFrame(go);prizeOff=()=>{if(!over){over=true;cv.remove();removeEventListener('resize',size)}};return{close}}
// a black-figure urn, cut like the rest, until the drawn one arrives
function urn(c,x,y,u,open,grow){c.save();c.translate(x,y);const g=.7+.3*out(Math.min(1,grow*2));c.scale(g,g);c.lineJoin='round';c.lineWidth=u*.09;c.strokeStyle=INK;const body=()=>{c.beginPath();c.moveTo(-u*.45,-u*1.62);c.bezierCurveTo(-u*.5,-u*1.3,-u*1.25,-u*1.25,-u*1.08,-u*.55);c.bezierCurveTo(-u*.95,-u*.05,-u*.45,u*.1,-u*.42,u*.42);c.lineTo(u*.42,u*.42);c.bezierCurveTo(u*.45,u*.1,u*.95,-u*.05,u*1.08,-u*.55);c.bezierCurveTo(u*1.25,-u*1.25,u*.5,-u*1.3,u*.45,-u*1.62);c.closePath()};
  body();c.fillStyle='#c98a3a';c.fill();c.save();c.clip();c.fillStyle=INK;c.fillRect(-u*2,-u*1.12,u*4,u*.12);c.fillRect(-u*2,-u*.42,u*4,u*.1);for(let i=-6;i<7;i++){c.fillRect(i*u*.2-u*.05,-u*.9,u*.1,u*.34)}c.lineWidth=u*.025;for(let i=0;i<16;i++){c.beginPath();c.moveTo(u*(.1+i*.07),u*.5);c.lineTo(u*(.5+i*.07),-u*1.6);c.stroke()}c.restore();c.lineWidth=u*.09;body();c.stroke();for(const s of[-1,1]){c.beginPath();c.moveTo(s*u*.5,-u*1.45);c.bezierCurveTo(s*u*1.4,-u*1.6,s*u*1.45,-u*1.1,s*u*1.1,-u*.9);c.lineWidth=u*.2;c.strokeStyle=INK;c.stroke();c.lineWidth=u*.09;c.strokeStyle='#c98a3a';c.stroke()}
  c.strokeStyle=INK;c.lineWidth=u*.08;c.fillStyle='#c98a3a';c.save();c.translate(open*u*1.5,-u*1.62-open*u*1.1);c.rotate(open*1.9);c.beginPath();c.ellipse(0,0,u*.58,u*.16,0,0,7);c.fill();c.stroke();c.beginPath();c.arc(0,-u*.2,u*.13,0,7);c.fill();c.stroke();c.restore();c.restore()}
function load(s){if(s)set={...set,...s}}
const RB=root.RB;if(RB&&RB.on){if(RB.save)load(RB.save.get('settings',{}));RB.on('settings',load)}
root.RBFeel={event,power,frame,draw,back,coins,sun,mark,splash,prize,heavy,prizeOff:()=>prizeOff(),buzz,settings:load,ring,dust,ripple,crack,flare,
  // the game's own shake and pause pass through here, so one setting quiets everything
  takeShake(v){const g=v||0,quiet=duel&&!loud,fresh=g>wasShake+.001;let s=Math.min(1,Math.max(quiet&&fresh?Math.max(wasShake,Math.min(g,dull?.04:SOFT)):g,quiet?Math.min(shake,dull?.04:SOFT):shake));shake=0;wasShake=calm()?0:s;if(calm())return 0;tremor=Math.max(tremor,s);return s},
  // how far to move the whole picture this frame, in pixels: a shiver plus the knock of the last hit
  sway(H){if(calm())return[0,0];const a=Math.min(H,900)*.018*Math.pow(tremor,1.35),l=Math.min(H,900);return[(Math.sin(t*67)+.5*Math.sin(t*103+1))*a*.7+kx*l,(Math.sin(t*79+2)+.5*Math.sin(t*113))*a*.7+ky*l]},
  tally(n){if(n>0)land(n)},chips,takeFreeze(v){const g=v||0,quiet=duel&&!loud,s=Math.max(quiet&&g>wasFreeze?wasFreeze:g,quiet?0:freeze);freeze=0;loud=dull=0;wasFreeze=calm()?0:s;return wasFreeze},
  reset(){owed=0;suns=[];tally=null;fx=[];bits=[];trail=[];loud=wasShake=wasFreeze=shake=freeze=edge=tremor=kx=ky=kvx=kvy=dive=loft=0},get calm(){return calm()},get state(){return{fx:fx.length,bits:bits.length,owed,edge,budget,tremor,dive,loft}},kinds:{EV:Object.keys(EV),PW:Object.keys(PW)}};
// Effects never stop the game. If drawing fails, the canvas is put back as it was and the effects start fresh.
const F=root.RBFeel,said={},note=(k,e)=>{if(!said[k]){said[k]=1;try{console.warn('effects',k,e&&e.message)}catch{}}};
for(const k of Object.keys(Object.getOwnPropertyDescriptors(F))){const d=Object.getOwnPropertyDescriptor(F,k);if(d.get||typeof d.value!='function')continue;const f=d.value;
  if(k=='draw'||k=='back')F[k]=g=>{const c=g&&g.c;let n=0;if(!c)return;c.save=function(){n++;return Object.getPrototypeOf(c).save.call(c)};c.restore=function(){n--;return Object.getPrototypeOf(c).restore.call(c)};
    try{f(g)}catch(e){note(k,e);while(n>0)c.restore();c.globalAlpha=1;c.globalCompositeOperation='source-over';F.reset()}finally{delete c.save;delete c.restore}};
  else F[k]=function(...a){try{return f.apply(F,a)}catch(e){note(k,e);if(k=='sway')return[0,0];if(k=='takeShake'||k=='takeFreeze')return 0;if(k=='prize'){const o=a[0];F.prizeOff();o&&o.done&&o.done();return{close(){}}}}}}
})(typeof window!=='undefined'?window:globalThis);
