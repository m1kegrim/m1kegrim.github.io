/* Runaway Boulder: what lasts between runs. The drachma balance, permanent upgrades, power unlocks, repeat runs (Depths), what a run pays.
   Load after meta/core.js. The game reads RB.mods (made fresh by RB.progress.begin() at the start of a run). No game code in here. */
(function(root){'use strict';
const RB=root.RB=root.RB||{};if(RB.progress)return;
const mem={},load=(k,d)=>RB.save?RB.save.get(k,d):k in mem?JSON.parse(JSON.stringify(mem[k])):d,store=(k,v)=>RB.save?RB.save.set(k,v):(mem[k]=v),emit=(n,d)=>RB.emit&&RB.emit(n,d);

// ---- Numbers. All the tuning is here ----
// Upgrade costs below are times TREE_RATE. OLD_OBOL: what one obol was worth when drachmas became the only money. OPEN: upgrade levels open with runs played, so bought drachmas can't skip ahead
const TREE_RATE=+(root.TREE_RATE||5),OLD_OBOL=5,OPEN=[6,3];
// Each upgrade: costs per level, and what `n` levels do to the run
const TREE=[
 {id:'weight',name:'Strength of Heracles',text:'Hit harder',art:'plate_atlas_falls.webp',nodes:[
  {id:'dense',name:'Heavy Stone',text:n=>`Ramming does ${n*10}% more damage`,cost:[40,100,200,340,520,760,1050,1400],mod:(m,n)=>m.ram+=.1*n},
  {id:'shell',name:'Hard Shell',text:n=>`Hits hurt you ${n*7}% less`,cost:[50,110,210,350,540,780,1080],mod:(m,n)=>m.pain*=1-.07*n},
  {id:'temper',name:'Stronger Powers',text:n=>`Powers do ${n*6}% more damage`,cost:[60,130,240,400,600,850,1150,1500],mod:(m,n)=>m.power+=.06*n},
  {id:'stubborn',name:'Second Chance',text:n=>'Survive running out of speed, once a run',cost:[700],need:6,mod:(m,n)=>m.stubborn+=n}]},
 {id:'roll',name:'Speed of Hermes',text:'Keep rolling',art:'plate_pegasus.webp',nodes:[
  {id:'start',name:'Running Start',text:n=>`Start each region ${n*15}% faster`,cost:[30,80,170],mod:(m,n)=>m.start+=.15*n},
  {id:'grip',name:'Easier Dives',text:n=>`Perfect dives are ${n*12}% easier`,cost:[80,200,420,750],mod:(m,n)=>m.perfect+=.12*n},
  {id:'wind',name:'Quick Recovery',text:n=>`Get speed back ${n*20}% faster`,cost:[90,180,320,500,750],mod:(m,n)=>m.fill+=.2*n},
  {id:'memory',name:'Safe Chain',text:n=>'A bad landing only halves your chain',cost:[380],need:4,mod:(m,n)=>m.memory=true}]},
 {id:'fortune',name:'Riches of Plutus',text:'Earn and spend better',art:'urn.webp',nodes:[
  {id:'pocket',name:'Pocket Change',text:n=>`Start with ${n*50} drachmas`,cost:[40,100,200,350,550,800],mod:(m,n)=>m.purse+=50*n},
  {id:'reach',name:'Long Reach',text:n=>`Pick up coins from ${n*20}% further away`,cost:[60,150,320,600],mod:(m,n)=>m.reach+=.2*n},
  {id:'look',name:'Free New Items',text:n=>`Swap the shop items free, ${n>1?n+' times':'once'} a visit`,cost:[150,400,900],mod:(m,n)=>m.rerolls+=n},
  {id:'hands',name:'Bigger Shop',text:n=>'One more power on sale',cost:[600],need:4,mod:(m,n)=>m.shelf+=n},
  {id:'friend',name:'Head Start',text:n=>'Start each run with an extra power',cost:[1200],need:8,mod:(m,n)=>m.friend+=n}]},
 {id:'underworld',name:'The Underworld',text:'Better powers',art:'golden_bough.webp',after:'win_charon',nodes:[
  {id:'pairs',name:'Better Combinations',text:n=>`Combined powers do ${n*8}% more damage`,cost:[200,350,550,850,1250],mod:(m,n)=>m.pairs+=.08*n},
  {id:'first',name:'Boss Shield',text:n=>`The first ${n>1?n+" hits":"hit"} from a boss won\u2019t hurt`,cost:[600,1600],mod:(m,n)=>m.guard+=n},
  {id:'mastery',name:'Better Stock',text:n=>`${n*10}% chance a power is sold at level II`,cost:[300,600,1100],mod:(m,n)=>m.mastery+=.1*n},
  {id:'spoils',name:'Boss Reward',text:n=>`Bosses pay ${n*100} more drachmas`,cost:[250,500,900,1500],mod:(m,n)=>m.spoils+=100*n},
  {id:'ever',name:'No Limit',text:n=>`All damage +${n}%`,cost:Array.from({length:200},(_,i)=>800+i*200),need:12,mod:(m,n)=>{m.power*=1+.01*n;m.ram*=1+.01*n}},
  {id:'twice',name:'Third Chance',text:n=>'Survive a second time',cost:[2500],need:8,mod:(m,n)=>m.stubborn+=n}]}];
// The whole way down, in the order it is played. hp: health for a boss is a + b for each point of kit.worth()
const STAGES=[{id:'shallows',name:'The Shallows'},{id:'styx',name:'The River Styx'},{id:'charon',name:'Charon',boss:1,hp:[2400,440],pain:.8},
 {id:'asphodel',name:'The Asphodel Meadows'},{id:'phlegethon',name:'The Phlegethon'},{id:'cerberus',name:'Cerberus',boss:1,hp:[3700,900],pain:1},
 {id:'tartarus',name:'Tartarus'},{id:'palace',name:'The House of Hades'},{id:'hades',name:'Hades',boss:1,hp:[5300,1300],pain:1.15}];
const who=id=>id=='fury'?'alecto':id;                      // the game's own name for Alecto
const live=id=>{const G=root.RBGame;return G&&G.stages?G.stages.includes(id):!root.document||at(id)<3};   // which stages are in the game yet
const at=id=>STAGES.findIndex(q=>q.id==id),NAMES={eurynomos:'Eurynomos',achilles:'Achilles',orion:'Orion',hydra:'The Hydra',alecto:'Alecto',minos:'Minos'};
// Where a run may begin, once the boss before it has been beaten: what you are handed to make up for the part you skip, and how much less the run pays
const STARTS={shallows:{},asphodel:{after:'win_charon',powers:3,pairs:1,level:1,grow:1,purse:200},tartarus:{after:'win_cerberus',powers:5,pairs:2,level:3,grow:2,purse:260}};
// Repeat runs. Each keeps every twist before it, and pays 20% more
const DEPTHS=[
 {name:'Mortal',text:'The normal way down'},
 {name:'Wrath of Ares',text:'Hits hurt you 15% more',mod:m=>m.pain*=1.15},
 {name:'Strength of Heracles',text:'Minibosses have 50% more health',mod:m=>m.mini*=1.5},
 {name:'Shield of Athena',text:'Bosses have 20% more health',mod:m=>m.hp*=1.2},
 {name:'Toll of the Dead',text:'The shop costs 20% more',mod:m=>m.price*=1.2},
 {name:'Eyes of Argus',text:'Bosses never rest',mod:m=>m.rest=false},
 {name:'Blind Plutus',text:'Coins are worth 15% less',mod:m=>m.coins*=.85},
 {name:'Wings of Hermes',text:'Faster bosses',mod:m=>m.pace+=1.5},
 {name:'Heads of the Hydra',text:'Bosses keep their earlier attacks',mod:m=>m.mix=true},
 {name:'Sleep of Hypnos',text:'Powers start empty',mod:m=>m.charge=0},
 {name:'Strength of Titans',text:'Bosses have 30% more health and hit 15% harder',mod:m=>{m.hp*=1.3;m.pain*=1.15}}];
// Every depth also adds a little health and pain to bosses. After the last twist it goes on for ever: only these grow
const DEPTH_PAY=.12,DEEP={hp:.1,pain:.05,mini:.05},depthAt=i=>DEPTHS[i]||{name:'Depths of Tartarus',text:'Bosses grow stronger each time'};
// One twist and one gift a day, the same for everyone
const OMENS=[
 {name:'Heel of Achilles',text:'Hits hurt 50% more. Powers do 40% more damage',mod:m=>{m.pain*=1.5;m.power*=1.4}},
 {name:'Touch of Midas',text:'Coins are worth 50% more. Bosses have 30% more health',mod:m=>{m.coins*=1.5;m.hp*=1.3}},
 {name:'Chariot of Helios',text:'You and the bosses are faster',mod:m=>{m.start+=.5;m.pace+=1.5}},
 {name:'Market of Hermes',text:'The shop is 25% off. Minibosses are twice as tough',mod:m=>{m.price*=.75;m.mini*=2}},
 {name:'The Endless Styx',text:'Bosses never rest. You get speed back 50% faster',mod:m=>{m.rest=false;m.fill*=1.5}},
 {name:'Nemean Hide',text:'Ramming does 60% more damage. Powers do 15% less',mod:m=>{m.ram*=1.6;m.power*=.85}},
 {name:'Birth of Chaos',text:'Bosses mix their attacks. Powers start charged',mod:m=>{m.mix=true;m.charge=1}}];
const OMEN_PAY=400,OMEN_FROM=3;                     // paid once a day, and only once a boss was reached. OMEN_FROM: runs finished before it opens
// What a run pays
const PAY={first:{run:200,biome:100,mini:150,boss:200,third:150,win:800},laurel:600};   // on top of every drachma picked up
// The first runs are kinder, and losing to the same boss again and again makes you stronger until you win
const GIFTS=[{hp:.6,pain:.3},{hp:.7,pain:.4},{hp:.82,pain:.52},{hp:.9,pain:.66},{hp:.96,pain:.82}],GRUDGE=.06,GRUDGE_MAX=.36;
// Powers met over time. Six are there from the start; the rest join the shop once earned. need: a key in best()
const UNLOCKS=[
 {id:'gaze',need:'see_charon',text:'Reach Charon'},{id:'wheel',need:'third_charon_1',text:'Break Charon\u2019s first mode'},{id:'pool',need:'mini_achilles',text:'Beat the shade of Achilles'},{id:'orpheus',need:'win_charon',text:'Sink Charon'},{id:'hound',need:'win_cerberus',text:'Beat Cerberus'},{id:'bident',need:'win_hades',text:'Beat Hades'},
 {id:'aeolus',need:'run',text:'Finish a run'},{id:'midas',need:'run',text:'Finish a run'},{id:'aegis',need:'see_charon',text:'Reach Charon'},{id:'icarus',need:'mini_eurynomos',text:'Beat Eurynomos'},{id:'ambrosia',need:'third_charon_1',text:'Break Charon\u2019s first mode'},{id:'echo',need:'third_charon_2',text:'Break Charon\u2019s second mode'},];

const BASE=()=>({power:1,ram:1,hp:1,pain:1,fill:1,start:1,perfect:1,reach:1,coins:1,price:1,mini:1,pace:0,rest:true,mix:false,memory:false,stubborn:0,purse:0,rerolls:0,shelf:3,friend:0,relics:0,pairs:1,guard:0,mastery:0,spoils:0,charge:.2,locked:[]});
let S=Object.assign({tree:{},runs:0,grudge:0,open:0,best:{},made:{},from:'shallows',omen:'',pick:0},load('progress',{}));
const save=()=>store('progress',S);
if(S.tree.relics){let b=0;for(let i=0;i<S.tree.relics;i++)b+=[1250,4000][i]||0;delete S.tree.relics;save();store('refund',b)}   // relics were cut: what they cost comes back
let bag=load('drachmas',null);if(bag==null){bag=Math.round(load('obols',0)*OLD_OBOL);store('drachmas',bag);if(RB.save&&RB.save.remove)RB.save.remove('obols')}
const lv=id=>S.tree[id]||0,find=id=>{for(const b of TREE)for(const n of b.nodes)if(n.id==id)return[n,b]},inBranch=b=>b.nodes.reduce((s,n)=>s+lv(n.id),0);
const day=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const daySeed=()=>{let h=7;for(const c of day())h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h},omen=()=>OMENS[daySeed()%OMENS.length];
// The best score of the day (drachmas picked up), and the best ever
const score=()=>({today:S.daily&&S.daily.day==day()?S.daily.best:0,ever:S.dailyBest||0});
let run=null;
if(RB.save&&load('refund',0)){bag+=load('refund',0);store('drachmas',bag);RB.save.remove('refund')}
// What this run has done so far already counts at the next stall, so a new power can be bought on the run that earned it
const done=k=>{if(S.best[k])return true;if(!run)return false;const[w,id,n]=k.split('_');return w=='see'?run.seen.includes(id):w=='win'?!!run.bosses[id]:w=='mini'?!!run.minis[id]:w=='third'?(run.bosses[id]?2:run.thirds[id]||0)>=+n:false};
const keep=()=>{if(run&&RB.mods){const L=RB.mods.locked;for(let i=L.length;i--;){const u=UNLOCKS.find(q=>q.id==L[i]);if(u&&done(u.need))L.splice(i,1)}}if(!run?.away)store('progress_run',run&&{run,mods:RB.mods})};
const P=RB.progress={TREE,STAGES,STARTS,live,DEPTHS,OMENS,PAY,UNLOCKS,
 drachmas:()=>bag,
 addDrachmas(n){bag=Math.max(0,Math.round(bag+n));store('drachmas',bag);emit('drachmas',{total:bag});emit('obols',{total:bag});return bag},
 obols:()=>bag,addObols:n=>P.addDrachmas(n),                                      // the old names, same balance
 level:lv,
 price:id=>Math.round(find(id)[0].cost[lv(id)]*TREE_RATE/50)*50,
 levels:()=>Object.values(S.tree).reduce((a,b)=>a+b,0),
 room:()=>S.best.win_hades?99:Math.max(0,OPEN[0]+OPEN[1]*(S.runs+(S.away||0))-P.levels()),                // how many more levels the runs so far have opened
 locked(id){const[n,b]=find(id);return b.after&&!S.best[b.after]?99:n.need?Math.max(0,n.need-inBranch(b)):0},          // levels still missing in its branch
 canBuy:id=>id?P.price(id)<=bag&&!P.locked(id)&&P.room()>0:TREE.some(b=>b.nodes.some(n=>P.canBuy(n.id))),
 buy(id){if(!P.canBuy(id))return false;P.addDrachmas(-P.price(id));S.tree[id]=lv(id)+1;save();emit('upgrade',{id,level:lv(id)});return true},
 // Depths
 depth(){return S.pick=='omen'?{id:'omen',name:omen().name}:{id:S.pick,name:depthAt(S.pick).name}},
 openDepth:()=>S.open,
 setDepth(id){if(id=='omen'?!P.omenOpen():!(id>=0&&id<=S.open))return false;if(id=='omen'){if(S.pick!='omen')S.back=S.pick}S.pick=id;save();emit('depth',P.depth());return true},
 // The daily run: the same hills and the same twist for everyone that day, always from the top. It can be played again for a better score; it pays once.
 // daySeed() is a number while a daily run is on, or null: the game builds its hills, coins and shop from it
 omen,omenOpen:()=>S.runs>=OMEN_FROM,omenReady:()=>P.omenOpen()&&S.omen!=day(),omenPay:OMEN_PAY,score,daySeed:()=>run?run.seed:S.pick=='omen'?daySeed():null,
 grudge:()=>Math.min(GRUDGE_MAX,S.grudge*GRUDGE),
 best:()=>({...S.best}),runs:()=>S.runs,
 unlocks:()=>UNLOCKS.map(u=>({...u,open:!!S.best[u.need]})),
 // Everything this run changes. The game reads RB.mods; nothing else.
 mods(){const m=BASE();for(const b of TREE)for(const n of b.nodes)if(lv(n.id))n.mod(m,lv(n.id));
  const g=(S.pick===0||S.pick=='omen')&&!S.best.win_charon&&GIFTS[S.runs];if(g){m.hp*=g.hp;m.pain*=g.pain;m.purse+=g.purse||0;m.friend=Math.max(m.friend,g.friend||0)}
  if(S.pick=='omen'){omen().mod(m);m.friend=Math.max(1,m.friend)}else{for(let i=1;i<=S.pick;i++)DEPTHS[i]&&DEPTHS[i].mod(m);m.hp*=1+DEEP.hp*S.pick;m.pain*=1+DEEP.pain*S.pick;m.mini*=1+DEEP.mini*S.pick}
  m.power*=1+P.grudge();m.ram*=1+P.grudge();m.pain*=1-P.grudge();m.locked=UNLOCKS.filter(u=>!S.best[u.need]).map(u=>u.id);return m},
 leaveDaily(){if(S.pick=='omen'){S.pick=S.back||0;save()}},                          // back to the player's own difficulty
 depthName:n=>depthAt(n).name,
 begin(o){if(o&&o.endless){const k=S.pick;S.pick=0;RB.mods=P.mods();S.pick=k;run={away:1,minis:{},bosses:{},thirds:{},seen:[],depth:0,seed:null,day:day(),from:P.start()};return RB.mods}if(S.pick=='omen'&&!P.omenOpen()){S.pick=0;save()}RB.mods=P.mods();run={minis:{},bosses:{},thirds:{},seen:[],depth:S.pick,seed:S.pick=='omen'?daySeed():null,day:day(),from:P.start()};keep();return RB.mods},
 // Instead of begin() when a saved run is carried on, also after the app was closed: same depth, same upgrades, everything it had earned
 resume(){const d=load('progress_run',null);if(!d)return P.begin();run=d.run;RB.mods={...BASE(),...d.mods};return RB.mods},
 // Start further down
 starts:()=>Object.keys(STARTS).filter(live).map(id=>({id,name:STAGES[at(id)].name,open:!STARTS[id].after||!!S.best[STARTS[id].after],after:STARTS[id].after})),
 start:()=>S.pick!='omen'&&live(S.from)?S.from:'shallows',
 // Can the player change anything on the Difficulty page yet?
 choices:()=>S.open>0||P.starts().some(q=>q.open&&q.id!='shallows'),
 setStart(id){if(!P.starts().some(q=>q.id==id&&q.open))return false;S.from=id;save();return true},
 // Fills a new kit with a fair hand for the stage it starts at. pairs: named pairs already fused
 // Laurels: a run won with this power picked first. Each pays drachmas once
 laurel:id=>!!S.best['laurel_'+id],laurels:()=>Object.keys(S.best).filter(k=>k.startsWith('laurel_')).length,
 startKit(kit,id){const q=STARTS[id];if(!q||!q.powers)return kit;const L=Object.keys(ABILITIES).filter(a=>!RB.mods.locked.includes(a)),R=()=>Math.random();let n=q.powers;kit.owned.length=0;
  const free=()=>L.filter(a=>!kit.has(a));for(let i=0;i<(q.pairs||0);i++){const C=Object.keys(SPECIALS).filter(k=>k.split('+').every(a=>free().includes(a)));if(C.length&&n>1){kit.give(C[Math.floor(R()*C.length)]);n-=2}}
  while(n-->0&&free().length){const f=free();kit.give(f[Math.floor(R()*f.length)])}for(let i=0;i<(q.grow||0);i++)kit.grow();for(let i=0;i<(q.level||0);i++){const o=kit.owned[i%kit.owned.length];if(o.lv<kit.max)o.lv++}
  const G=Object.keys(RELICS).filter(a=>!RB.mods.locked.includes(a));for(let i=0;i<(q.relics||0)&&G.length;i++)kit.relics.push(G.splice(Math.floor(R()*G.length),1)[0]);kit.stalls=Math.max(0,at(id)-1);kit.coins+=q.purse||0;return kit},
 bossHp(id,kit){const q=STAGES[at(id)];return Math.round(q.hp[0]+q.hp[1]*(kit?kit.worth():0))},
 bossPain:id=>STAGES[at(id)].pain||1,                                              // times RB.mods.pain
 // Call once when a boss goes down, before the stall opens
 bossDown(id,kit){if(run){run.bosses[id]=1;keep()}if(kit){kit.grow();kit.coins+=RB.mods.spoils}},
 // r: {won, drachmas, seen:[stage ids], minis:{}, bosses:{}, thirds:{charon:1}, depth}. Marks firsts, so call it once a run
 pay(r){const L=[],add=(t,n)=>{n=Math.round(n);if(n>0)L.push([t,n])},d=r.depth,seen=r.seen||[];
  add('Picked up',r.drachmas||0);const ms=Object.keys(r.minis);let extra=0;
  const base=L.reduce((s,l)=>s+l[1],0);if(d>0)add('Difficulty '+d,base*DEPTH_PAY*d);let daily=null;if(d=='omen'){S.pick=S.back||0}if(d=='omen'&&(!r.day||r.day==day())){const met=seen.some(id=>{const q=STAGES[at(id)];return q&&q.boss});if(met&&S.omen!=day()){add('Daily run',OMEN_PAY);S.omen=day()}
   const was=score(),n=Math.round(r.drachmas||0);daily={score:n,before:was.today,record:n>was.ever};S.daily={day:day(),best:Math.max(was.today,n)};S.dailyBest=Math.max(was.ever,n)}
  const firsts=[],first=(k,name,n)=>{if(!S.best[k]){S.best[k]=1;firsts.push(k);extra+=n}},F=PAY.first;
  if(!r.away)first('run','First run',F.run);for(const id of seen){const q=STAGES[at(id)];if(q)first('see_'+id,id=='shallows'?'':'First sight of '+q.name,id=='shallows'?0:q.boss?F.boss:F.biome)}
  for(const k of ms)first('mini_'+k,(NAMES[k]||k)+', first time',F.mini);
  for(const q of STAGES)if(q.boss){const w=r.bosses[q.id],n=w?3:r.thirds[q.id]||0;for(let i=1;i<=Math.min(2,n);i++)first('third_'+q.id+'_'+i,q.name+', mode '+i+' broken',F.third);if(w)first('win_'+q.id,q.name+' beaten, first time',F.win)}
  if(r.won&&r.first)first('laurel_'+r.first,'Laurel: won with '+((typeof ABILITIES!='undefined'&&ABILITIES[r.first]||{}).name||'a new first power'),PAY.laurel);
  if(r.away)S.away=(S.away||0)+1;else S.runs++;for(const n of[3,8,20])if(!r.away&&S.runs>=n)first('runs_'+n,'',0);const made=Object.keys(S.made).length;for(const n of[3,8,12])if(made>=n)first('pairs_'+n,'',0);
  let opened=null;const lost=STAGES.find(q=>q.boss&&seen.includes(q.id)&&!r.bosses[q.id]);if(Object.keys(r.bosses).length)S.grudge=0;if(lost)S.grudge++;if(r.won&&d!='omen'&&d==S.open)opened=++S.open;
  add('First-time rewards',extra);save();const sum=L.reduce((s,l)=>s+l[1],0);return{drachmas:sum,obols:sum,lines:L,first:firsts.length>0,firsts,unlocked:UNLOCKS.filter(u=>firsts.includes(u.need)).map(u=>u.id),opened,daily}},
 lastPay:null,
 wipe(){S={tree:{},runs:0,grudge:0,open:0,best:{},made:{},from:'shallows',omen:'',pick:0};bag=0;save();store('drachmas',0)}};
if(RB.on){
 const see=id=>{if(run&&!run.away&&at(id)>=0&&!run.seen.includes(id)){run.seen.push(id);keep()}};
 RB.on('biome',e=>see(e.id));RB.on('boss_start',e=>see(e.id));
 RB.on('boss_mode',e=>{if(run&&e.mode>0){run.thirds[e.id]=Math.max(run.thirds[e.id]||0,+e.mode);keep()}});       // mode counts from 0
 RB.on('miniboss_down',e=>{if(run){run.minis[who(e.id)]=1;keep()}});RB.on('boss_down',e=>{if(run){run.bosses[e.id]=1;keep()}});
 RB.on('fuse',e=>{if(e.id&&(typeof SPECIALS=='undefined'||SPECIALS[e.id])&&!S.made[e.id]){S.made[e.id]=1;save()}});
 RB.on('run_end',e=>{if(!run)return;const r=run;run=null;if(!r.away)store('progress_run',null);for(const k of e.minibosses||[])r.minis[who(k)]=1;for(const k of e.bosses||[])r.bosses[k]=1;if(e.biome)r.seen.includes(e.biome)||r.seen.push(e.biome);const p=P.lastPay=P.pay({...r,won:e.won,first:e.first,drachmas:e.drachmas});p.depth=r.depth;P.addDrachmas(p.drachmas);emit('run_paid',p)});}

// ---- Screens ----
if(!root.document)return;
const css=`.pg{position:fixed;inset:0;z-index:60;overflow:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(110% 100% at 50% 30%,#e3d2ab,#cdb688) fixed;font:19px/1.3 'IM Fell English',Georgia,serif;color:#1f1412;padding:calc(12px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))}
.pg *{box-sizing:border-box}.pg h2,.pg h3{font-family:'IM Fell English SC',Georgia,serif;font-weight:400;margin:0;line-height:1.05}.pg h2{font-size:34px}.pg h3{font-size:26px}.pg p{margin:0}
.pg .in{max-width:1280px;margin:0 auto}.pg .pp{background:#f0e3c2;border:2px solid #1f1412;padding:12px 16px 14px;margin-bottom:14px}
.pg header{background:#dfcda4;border-bottom:3px double #1f1412;margin:calc(-12px - env(safe-area-inset-top)) -12px 12px;padding:calc(8px + env(safe-area-inset-top)) 14px 8px;display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;position:sticky;top:calc(-12px - env(safe-area-inset-top));z-index:2}.pg header button{font:19px 'IM Fell English SC',Georgia,serif;padding:0 16px 2px}.pg .ob{margin-left:auto;background:#f0e3c2;border:1.5px solid #1f1412;padding:3px 11px 4px 7px;font:24px 'IM Fell English SC',serif;display:flex;align-items:center;gap:8px;font-variant-numeric:tabular-nums}.pg .ob i,.pg .c i{display:inline-block;width:30px;height:30px;background:url(drachma_spin.webp) 0 50%/1200% 100% no-repeat}.pg .c i{width:20px;height:20px;vertical-align:-4px;margin-right:5px}
.pg .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(264px,1fr));gap:14px;align-items:start}.pg .cols .pp{margin:0}
.pg .hd{display:grid;grid-template-columns:62px 1fr;gap:12px;align-items:center;margin-bottom:8px}.pg .hd img{width:62px;height:62px;object-fit:cover;object-position:50% 24%;border:2px solid #1f1412;border-radius:50%;background:#cdbb92}
.pg button{font:19px 'IM Fell English',Georgia,serif;border:2px solid #1f1412;border-radius:0;background:#e6d6b2;color:#1f1412;min-height:46px;padding:0 18px;cursor:pointer}.pg button:focus-visible{outline:3px solid #dfa23a;outline-offset:2px}
.pg .n{display:grid;grid-template-columns:1fr auto;gap:1px 12px;width:100%;text-align:left;padding:8px 10px;min-height:0;margin-top:8px;line-height:1.2;position:relative}.pg .n b{font:21px/1.1 'IM Fell English SC',serif}.pg .n span{font-size:17px;grid-column:1/-1}.pg .n .c{grid-column:auto;font-size:19px;white-space:nowrap;font-variant-numeric:tabular-nums}
.pg .n.can{background:#e9c777}.pg .n.can:hover{background:#f3d78f}.pg .n:disabled{cursor:default;color:#1f1412}.pg .n.max{background:#1f1412;color:#e6d6b2}.pg .n.max:disabled{color:#e6d6b2}.pg .n.lk{border-style:dashed}.pg .n.lk b,.pg .n.lk .c{opacity:.65}.pg .n.sel{outline:3px solid #9c3322;outline-offset:2px}
.pg .pips{grid-column:1/-1;display:flex;gap:4px;margin:4px 0 2px}.pg .pips u{height:7px;flex:0 1 24px;min-width:0;box-sizing:border-box;border:1.5px solid currentColor}.pg .pips u.on{background:currentColor}.pg .n.can .pips u.nx{background:repeating-linear-gradient(135deg,#1f1412 0 1.5px,transparent 1.5px 4px)}
.pg .go{animation:pgo .5s}@keyframes pgo{0%{background:#fff4d0;transform:scale(1.03)}100%{transform:none}}@media(min-width:1100px) and (min-height:600px){.pg .in{zoom:1.25}}@media(min-width:1700px) and (min-height:850px){.pg .in{zoom:1.6}}@media(prefers-reduced-motion:reduce){.pg .go{animation:none}}@media(max-width:560px),(max-height:480px){.pg h2{font-size:24px}.pg header{flex-wrap:nowrap;gap:10px}.pg header .ob{font-size:22px;gap:5px}.pg header .ob i{width:24px;height:24px}.pg header button{padding:0 12px}.pg button{min-height:44px}}`;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let cssIn=false;const fmt=n=>n.toLocaleString('en-US');
function page(title,onClose,draw){if(!cssIn){cssIn=true;const s=el('style');s.textContent=css;document.head.append(s)}
 const pg=el('div','pg'),box=el('div','in');pg.setAttribute('role','dialog');pg.setAttribute('aria-label',title);pg.append(box);document.body.append(pg);
 const close=()=>{removeEventListener('keydown',key,true);pg.remove();emit('ui',{kind:'tap'});onClose&&onClose()},key=e=>{if(e.key=='Escape'){e.stopPropagation();close()}};addEventListener('keydown',key,true);
 const redraw=hot=>{const y=pg.scrollTop,f=document.activeElement&&document.activeElement.dataset.k;box.textContent='';const h=el('header'),x=el('button','','Back');x.dataset.k='back';x.onclick=close;h.append(x,el('h2','',title));const o=el('div','ob');o.append(el('i'),el('span','',fmt(bag)));o.setAttribute('aria-label',fmt(bag)+' drachmas');h.append(o);box.append(h);draw(box,redraw,hot,close);pg.scrollTop=y;if(f){const q=box.querySelector(`[data-k="${f}"]`);q&&q.focus({preventScroll:true})}};redraw();return close}
P.openTree=onClose=>page('Upgrades',onClose,(box,redraw,hot)=>{const cols=el('div','cols');box.append(cols);
 for(const b of TREE){const p=el('section','pp'),h=el('div','hd'),im=el('img'),t=el('div');im.src=b.art;im.alt='';t.append(el('h3','',b.name),el('p','',b.text));h.append(im,t);p.append(h);cols.append(p);
  if(b.after&&!S.best[b.after]){p.append(el('p','','Beat Charon'));continue}
  for(const n of b.nodes){const l=lv(n.id),max=l>=n.cost.length,need=max?0:P.locked(n.id),can=!max&&P.canBuy(n.id),q=el('button','n'+(max?' max':need?' lk':can?' can':'')+(hot==n.id?' go':''));q.dataset.k=n.id;
   const c=el('span','c');if(max)c.textContent='Done';else c.append(el('i'),fmt(P.price(n.id)));q.append(el('b','',n.name),c);
   if(n.cost.length>9){if(l)q.firstChild.textContent+=' '+l}else if(n.cost.length>1){const r=el('div','pips');n.cost.forEach((_,i)=>r.append(el('u',i<l?'on':i==l?'nx':'')));q.append(r)}
   q.append(el('span','',need==99?'':need?`Buy ${need} more here first`:!max&&!P.room()?'Play another run first':n.text(Math.min(l+1,n.cost.length))));q.disabled=!can;
   q.onclick=()=>{if(P.buy(n.id)){emit('ui',{kind:'buy'});redraw(n.id)}};p.append(q)}}});
P.openDepths=onClose=>page('Difficulty',onClose,(box,redraw,hot,close)=>{const cols=el('div','cols');box.append(cols);
 const row=(id,name,right,text,open)=>{const q=el('button','n'+(open?(S.pick===id?' sel':''):' lk'));q.dataset.k='d'+id;q.append(el('b','',name),el('span','c',right),el('span','',text));q.disabled=!open;if(S.pick===id)q.setAttribute('aria-pressed','true');q.onclick=()=>{P.setDepth(id);emit('ui',{kind:'tap'});redraw()};return q};
 if(P.grudge()){const a=el('section','pp');a.append(el('h3','','Payback'),el('p','','You hit '+Math.round(P.grudge()*100)+'% harder until you beat a boss'));cols.append(a)}
 const d=el('section','pp');d.append(el('h3','','Difficulty'));
 for(let i=0;i<=S.open+1;i++){if(i&&i<S.open-12)continue;const q=depthAt(i);d.append(row(i,i?i+'. '+q.name:q.name,i?'+'+Math.round(i*DEPTH_PAY*100)+'%':'',i>S.open?i>1?'Escape on '+depthAt(i-1).name:'Beat Hades':q.text,i<=S.open))}
 cols.append(d);if(!box.seen_){box.seen_=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{const q=d.querySelector('.sel'),pg=q&&q.closest('.pg');if(q&&q.getBoundingClientRect().bottom>innerHeight-20)q.scrollIntoView({block:'center'})}))}
 const g=el('section','pp');g.append(el('h3','','Start from'));for(const q of P.starts()){const b=el('button','n'+(q.open?(S.from==q.id?' sel':''):' lk'));b.dataset.k='s'+q.id;b.append(el('b','',q.name),el('span','c',''),el('span','',!q.open?'Beat '+STAGES[at(q.after.slice(4))].name:q.id=='shallows'?'The whole way':'You start with powers'));b.disabled=!q.open;b.onclick=()=>{P.setStart(q.id);emit('ui',{kind:'tap'});redraw()};g.append(b)}cols.append(g)});
})(typeof window!='undefined'?window:globalThis);
