// Runaway Boulder: cutscenes. window.RBScenes.play(id,{canvas,done,short,beat}) -> {skip()}
// Every scene is a pure function of time, so any moment can be drawn on its own: RBScenes.draw(id,canvas,seconds,short).
(function(){'use strict';
const INK='#1f1412',PAPER='#ece0bf',TAU=Math.PI*2;
const cl=(t,a=0,b=1)=>t<a?a:t>b?b:t,mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)},ph=(t,a,b)=>sm((t-a)/(b-a)),hs=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const io=(t,a,b,f=.5)=>Math.min(cl((t-a)/f),cl((b-t)/f));          // fades in at a and out by b
// ---- pictures: [file, frames, columns, cell w, cell h, pivot x, pivot y (from the top), pixels per metre]
const A={
 stone:['cut/stone.webp',48,8,250,250,.5,.5,1],wake:['boulder_wake.webp',16,4,256,256,.5,.5,1],
 press:['cut/sis_press.webp',16,4,471,481,0.6200,0.9985,290.0],
 stumbleB:['cut/sis_stumbleB.webp',4,4,360,444,0.0751,0.9488,290.0],
 watchB:['cut/sis_watchB.webp',6,6,296,499,0.1893,0.9825,290.0],
 reliefB:['cut/sis_reliefB.webp',8,4,512,491,0.3786,0.9593,279.6],
 lookB:['cut/sis_lookB.webp',6,3,499,322,0.3588,0.8921,290.0],
 face:['cut/face.webp',7,4,500,500,.5,.5,1,230.3],pushBig:['cut/sis_push_big.webp',8,4,440,409,.6029,.9949,260],watchBig:['cut/sis_watch_big.webp',6,6,259,446,.1748,.9819,260],reliefBig:['cut/sis_relief_big.webp',8,4,480,456,.3818,.9582,260],lookBig:['cut/sis_look_big.webp',6,3,449,288,.3614,.8921,260],push:['sis_push.webp',8,4,191,178,.5993,.9845,110],heave:['sis_heave.webp',6,6,247,180,.4472,.9735,110],stumble:['sis_stumble.webp',4,4,137,171,.0764,.9371,110],watch:['sis_watch.webp',6,6,115,192,.1953,.9752,110],relief:['sis_relief.webp',8,4,207,198,.379,.97,110],
 soil:['ground_shallows.webp'],sky1:['bg/shallows_sky.webp'],sleep:['bg/shallows_sleep.webp'],gate:['bg/shallows_gate.webp'],mist:['bg/mist_pale.webp']
};
const pics={},held=new Set();
// a picture gets three tries. One that fails for good is forgotten, so the next load asks again
const load=n=>{if(pics[n])return pics[n];let gone=false,cut=()=>{},stop,tries=0,me;
 const ask=()=>{if(gone)return;const i=new Image();let on=true;const shut=()=>{on=false;clearTimeout(q);i.onload=i.onerror=null},bad=()=>{if(!on)return;shut();i.src='';if(++tries<3)setTimeout(ask,250*tries);else{if(pics[n]===me)delete pics[n];stop(false)}},q=setTimeout(bad,45000);
  cut=()=>{if(on){shut();i.src=''}};i.onload=()=>{if(on){shut();me.img=i;stop(true)}};i.onerror=bad;i.src=(RBScenes.base||'')+A[n][0]};
 me=new Promise(ok=>{stop=ok});me.drop=()=>{gone=true;cut();if(me.img){me.img.src='';me.img=null}stop(false)};pics[n]=me;ask();return me};
const pic=n=>pics[n]&&pics[n].img;
// ---- the stage: c, size and camera of the frame being drawn
let c,W,H,k,cx,cy,T,bar,HV,VF=1;
function view(x,y,vh){const asp=W/(H-2*bar);const f=asp<1.6?Math.min(2.8,1.6/asp):1;HV=vh*f;VF=f;k=(H-2*bar)/HV;cx=x;cy=y}
const X=x=>W/2+(x-cx)*k,Y=y=>H/2-(y-cy)*k;
function spr(n,f,x,y,o={}){const i=pic(n);if(!i)return;const[,N,C,w,h,px,py,ppm]=A[n];f=Math.max(0,Math.min(N-1,Math.floor(f)));const z=k/ppm*(o.s||1);c.save();c.translate(X(x),Y(y));if(o.rot)c.rotate(-o.rot);if(o.flip)c.scale(-1,1);if(o.a!=null)c.globalAlpha*=o.a;c.drawImage(i,f%C*w,Math.floor(f/C)*h,w,h,-px*w*z,-py*h*z,w*z,h*z);c.restore()}
// the stone: rolls by picture, so its light stays where it is. face = a frame of the waking sheet, drawn upright and leaned a little
function stone(x,y,R,roll,face,lean=0){
 if(face==null){const i=pic('stone');if(!i)return;const f=((Math.round(roll/TAU*48)%48)+48)%48,z=R*k/117*250;c.drawImage(i,f%8*250,(f>>3)*250,250,250,X(x)-z/2,Y(y)-z/2,z,z)}
 else{const n=face.sheet||'wake',i=pic(n);if(!i)return;const q=A[n],w=q[3],r=q[8]||89.9,z=R*k/r*w,f=face.f|0;c.save();c.translate(X(x),Y(y));c.rotate(lean);c.drawImage(i,f%q[2]*w,Math.floor(f/q[2])*w,w,w,-z/2,-z/2,z,z);c.restore()}}
// far pictures. par 0 = fixed to the screen, 1 = in the world
const kept=new Map();function still(id,w,h,solid){let q=kept.get(id);if(!q||q.v.width!=w||q.v.height!=h){const v=document.createElement('canvas');v.width=w;v.height=h;q={v,g:v.getContext('2d',{alpha:!solid})};kept.set(id,q)}return q}
const letGo=()=>{for(const q of kept.values())q.v.width=q.v.height=0;kept.clear()};
function sky(n,par=.03,drop=0,zoom=1){const i=pic(n);if(!i)return;const h=H*1.12*zoom,w=h*i.width/i.height;let x=-((cx*par*k+w*50)%w);const y=(H-h)/2+cy*k*par*.6+drop*H;
 const m=Math.ceil(W*.06),q=still('sky'+n+zoom,W+2*m,Math.ceil(H*1.02)+2*m,true);if(q.i!==i||q.h0!=h||Math.abs(x-q.x)>m/2||Math.abs(y-q.y)>m/2){q.i=i;q.h0=h;q.x=x;q.y=y;q.g.imageSmoothingQuality='medium';q.g.fillStyle='#120a0a';q.g.fillRect(0,0,q.v.width,q.v.height);for(let z=x+m-w*Math.ceil((x+m)/w);z<W+2*m;z+=w)q.g.drawImage(i,z,y+m,w+1,h)}
 c.drawImage(q.v,Math.round(x-q.x)-m,Math.round(y-q.y)-m)}
function far(n,x,y,wide,par,a=1){const i=pic(n);if(!i)return;const kk=mix(H/22,k,par),w=wide*kk,h=w*i.height/i.width;c.globalAlpha=a;c.drawImage(i,W/2+(x-cx*par)*kk-w/2,H/2-(y-cy*par)*kk-h,w,h);c.globalAlpha=1}
function shaft(x,w,a,lean=.35){const g=c.createLinearGradient(0,0,0,H*.9);g.addColorStop(0,`rgba(255,238,205,${a})`);g.addColorStop(1,'rgba(255,238,205,0)');c.fillStyle=g;const p=W*x,q=W*w;c.beginPath();c.moveTo(p,0);c.lineTo(p+q,0);c.lineTo(p+q*1.7-H*lean,H*.9);c.lineTo(p-H*lean,H*.9);c.fill()}
function mist(n,y,a,sp,h=5){const i=pic(n);if(!i)return;const hh=h*k,w=hh*i.width/i.height;let x=-((((cx*k*.5+T*sp*k)%w)+w)%w);c.globalAlpha=a;for(;x<W;x+=w)c.drawImage(i,x,Y(y)-hh/2,w+1,hh);c.globalAlpha=1}
// the ground: soil, a bone-white edge with ink either side, and short engraved strokes under it
const pat={};
function ground(g,n='soil',dark='rgba(24,14,14,'){const i=pic(n),st=Math.max(2,W/260);c.beginPath();c.moveTo(-9,H+9);for(let s=-9;s<W+st*2;s+=st)c.lineTo(s,Y(g(cx+(s-W/2)/k)));c.lineTo(W+9,H+9);c.closePath();
 c.save();c.fillStyle='#4a3b2c';if(i){const p=pat[n]||(pat[n]=c.createPattern(i,'repeat'));const z=k*9/i.width;p.setTransform(new DOMMatrix([z,0,0,z,X(0),Y(0)]));c.fillStyle=p}c.fill();c.clip();
 const yt=Y(g(cx)),gr=c.createLinearGradient(0,yt,0,yt+Math.max(H*.6,8*k));gr.addColorStop(0,dark+'.12)');gr.addColorStop(1,dark+'.82)');c.fillStyle=gr;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);
 c.strokeStyle=INK;c.lineWidth=Math.max(1,.035*k);c.beginPath();const near=(H-2*bar)/k<7*VF,gp=near?.13:.42,x0=Math.floor((cx-W/2/k)/gp);if(near)c.lineWidth=Math.max(1,.016*k);for(let j=x0;j*gp<cx+W/2/k+.5;j++){const x=(j+hs(j,3)*.6)*gp,y=g(x),L=near?.1+.3*hs(j,1)**2:.35+.55*hs(j,1);c.moveTo(X(x),Y(y));c.lineTo(X(x-.02),Y(y-L))}c.stroke();c.restore();
 const line=(w,col,dy=0)=>{c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.beginPath();for(let s=-9;s<W+st*2;s+=st)c.lineTo(s,Y(g(cx+(s-W/2)/k))+dy);c.stroke()};line(Math.max(5,.24*k),INK);line(Math.max(2,.105*k),'#e6d6b2',0)}
const slope=(g,x)=>(g(x+.05)-g(x-.05))/.1;
function shadow(x,y,r,rot=0,a=.5){c.save();c.translate(X(x),Y(y));c.rotate(-rot);c.scale(1,.16);const g=c.createRadialGradient(0,0,0,0,0,r*k);g.addColorStop(0,`rgba(20,10,10,${a})`);g.addColorStop(1,'rgba(20,10,10,0)');c.fillStyle=g;c.fillRect(-r*k,-r*k,2*r*k,2*r*k);c.restore()}
// chips of rock and puffs of dust, engraved like everything else
let GR=null;
function chips(t,x,y,n,vx=0,vy=4,seed=1,s=.13){if(t<0||t>1.6)return;for(let j=0;j<n;j++){const a=hs(j,seed),b=hs(j,seed+7),px=x+(vx+(a-.5)*5)*t;let py=y+(vy*(.4+b))*t-9*t*t,GY=GR?GR(px)+.05:-1e9;if(py<GY)py=GY;const r=s*(.5+hs(j,seed+3))*k*(1-cl((t-1.1)/.5));c.save();c.translate(X(px),Y(py));c.rotate(a*9+t*(b*14-7));c.beginPath();for(let q=0;q<5;q++){const w=q/5*TAU,z=r*(.7+.5*hs(q,j));c.lineTo(Math.cos(w)*z,Math.sin(w)*z)}c.closePath();c.fillStyle='#c9b58f';c.fill();c.strokeStyle=INK;c.lineWidth=Math.max(1,r*.28);c.stroke();c.restore()}}
// dust: a few solid lobes with one ink edge round them all and engraved strokes on the shadow side. It shrinks away, it never goes see-through
function puffs(t,x,y,n,dir=-1,seed=1,s=.6,col='#cbb692',g){if(t<0||t>1.5)return;for(let j=0;j<n;j++){const a=hs(j,seed),u=cl(t/(.8+a*.6));if(u<=0||u>=1)continue;const dx=dir*(a*2.6+.3)*(1-(1-u)**2)+(hs(j,seed+5)-.5)*.8,px=X(x+dx),py=Y(y+(g?g(x+dx)-g(x):0)+.12+(.4+a)*u*(g?.12:.9)),r=s*(.6+a*.6)*k*(.3+.75*u)*Math.sqrt(1-u**3),lw=Math.max(1,Math.min(.045*k,r*.16)),L=[];if(r<1)continue;
 for(let q=0;q<5;q++){const b=q/5*TAU+a*6+u*.7,d=q?r*.52:0;L.push([px+Math.cos(b)*d*1.25,py+Math.sin(b)*d*.7,r*(q?.36+.26*hs(q,j+seed):.62)])}
 c.fillStyle=INK;c.beginPath();for(const[p,q,z]of L){c.moveTo(p+z+lw,q);c.arc(p,q,z+lw,0,TAU)}c.fill();c.fillStyle=col;c.beginPath();for(const[p,q,z]of L){c.moveTo(p+z,q);c.arc(p,q,z,0,TAU)}c.fill();
 if(r>5){c.strokeStyle=INK;c.lineWidth=lw*.62;c.beginPath();for(const[p,q,z]of L)for(let h=0;h<3;h++){const w=z*(.86-h*.24),b=.35+h*.14;c.moveTo(p+Math.cos(b)*w,q+Math.sin(b)*w);c.arc(p,q,w,b,1.75-h*.2)}c.stroke()}}}
function motes(n,a=.5,up=.12,col='#f4e3bd'){c.fillStyle=col;for(let j=0;j<n;j++){const x=((hs(j,1)+T*.008*(1+hs(j,4))-cx*.004)%1+1)%1,y=((hs(j,2)-T*up*.1*(1+hs(j,3)))%1+1)%1,r=(1+2.2*hs(j,5))*H/900;c.globalAlpha=a*(.4+.6*Math.abs(Math.sin(T*.7+j)));c.beginPath();c.arc(x*W,y*H,r,0,TAU);c.fill()}c.globalAlpha=1}
function streaks(a,ang=0){if(a<=0)return;c.save();c.translate(W/2,H/2);c.rotate(ang);c.strokeStyle='#f0e2be';for(let j=0;j<26;j++){const y=(hs(j,9)-.5)*H*1.3,L=W*(.12+.3*hs(j,8)),x=W*.9-((T*(1.8+hs(j,7))*W+hs(j,6)*W*2)%(W*2));c.globalAlpha=a*(.25+.5*hs(j,5));c.lineWidth=Math.max(1,H/420*(.5+hs(j,4)));c.beginPath();c.moveTo(x,y);c.lineTo(x+L,y);c.stroke()}c.restore();c.globalAlpha=1}
const tint=(col,a)=>{if(a<=0)return;c.globalAlpha=a;c.fillStyle=col;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);c.globalAlpha=1};
const mul=(col,a=1)=>{c.save();c.globalCompositeOperation='multiply';tint(col,a);c.restore()};
function vignette(a=.75){const m=Math.ceil(W*.05),e=Math.ceil(H*.05),q=still('dark',W+2*m,H+2*e);if(q.a!==a){q.a=a;q.g.setTransform(1,0,0,1,0,0);q.g.clearRect(0,0,q.v.width,q.v.height);q.g.setTransform(1,0,0,1,m,e);corners(q.g,a)}c.drawImage(q.v,-m,-e)}
function corners(c,a){const r=Math.hypot(W,H)/2,g=c.createRadialGradient(W/2,H/2,r*.45,W/2,H/2,r);g.addColorStop(0,'rgba(18,9,9,0)');g.addColorStop(1,`rgba(18,9,9,${a})`);c.fillStyle=g;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1)}
function glow(x,y,r,col,a){if(a<=0)return;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;const g=c.createRadialGradient(X(x),Y(y),0,X(x),Y(y),r*k);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(X(x)-r*k,Y(y)-r*k,2*r*k,2*r*k);c.restore()}
function shake(t,a){if(t<0)return;const d=a*Math.exp(-t*5)*k,z=1+2.2*d/Math.min(W,H);c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2+Math.sin(t*71)*d,-H/2+Math.cos(t*57)*d)}   // a hair larger while it shakes, so no edge of a picture ever shows
// a dark spike of rock close to the lens: from the floor (h>0) or the roof (h<0). par > 1 passes faster than the world
function spike(x,par,h,w,seed=1,col='#170d0e',one){if(!one){spike(x-w*.95,par,h*(.42+.2*hs(seed,1)),w*.8,seed+11,col,1);spike(x+w*.85,par,h*(.3+.3*hs(seed,2)),w*.75,seed+23,col,1);spike(x+w*1.7,par,h*.2,w*.6,seed+31,col,1)}const px=W/2+(x-cx*par)*H/22,ww=w*H/22,hh=h*H/22,b=h>0?H-bar*.35:bar*.35;if(px<-ww*2||px>W+ww*2)return;c.fillStyle=col;c.beginPath();c.moveTo(px-ww,b);for(let j=1;j<9;j++){const u=j/9;c.lineTo(px-ww*(1-u)*(.62+.76*hs(j,seed)),b-hh*Math.pow(u,1.5))}c.lineTo(px+ww*.05,b-hh);for(let j=8;j>0;j--){const u=j/9;c.lineTo(px+ww*(1-u)*(.62+.76*hs(j,seed+4)),b-hh*Math.pow(u,1.5))}c.lineTo(px+ww,b);c.fill();c.strokeStyle='rgba(214,190,160,.16)';c.lineWidth=Math.max(1,H/500);c.beginPath();for(let j=1;j<14;j++){const u=j/15,y=b-hh*Math.pow(u,1.5),q=ww*(1-u);c.moveTo(px-q*.62,y);c.lineTo(px-q*(.1-.2*hs(j,seed+8)),y-hh*.012)}c.stroke()}
// words
const FS="'IM Fell English SC',Georgia,serif";
function words(s,y,size,a,{col=PAPER,sp=0,font=FS}={}){if(a<=0)return;c.save();c.globalAlpha=a;c.font=`${size}px ${font}`;if(sp)c.letterSpacing=sp*size+'px';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const out=[];let l='';for(const w of s.split(' ')){const n=l?l+' '+w:w;if(l&&c.measureText(n).width>W*.88){out.push(l);l=w}else l=n}out.push(l);if(out.length==2){const ws=s.split(' ');let best=1e9;for(let j=1;j<ws.length;j++){const a=ws.slice(0,j).join(' '),b=ws.slice(j).join(' '),m=Math.max(c.measureText(a).width,c.measureText(b).width);if(m<best){best=m;out[0]=a;out[1]=b}}}out.forEach((q,j)=>{const yy=y+(j-(out.length-1)/2)*size*1.14;c.strokeStyle=INK;c.lineWidth=size*.2;c.strokeText(q,W/2,yy);c.fillStyle=col;c.fillText(q,W/2,yy)});c.restore()}
let capQ=[];const cap=(t,a,b,s)=>{if(t>a&&t<b)capQ.push(()=>{const q=io(t,a,b,.55),B=H>W?H*.165:bar;
 if(H>W){const g=c.createLinearGradient(0,H-B*1.55,0,H-bar);g.addColorStop(0,'rgba(18,10,10,0)');g.addColorStop(.45,'rgba(18,10,10,.62)');g.addColorStop(1,'rgba(18,10,10,.92)');c.save();c.globalAlpha=q;c.fillStyle=g;c.fillRect(0,H-B*1.55,W,B*1.55-bar+1);c.restore()}   // upright: the picture runs on under the words, so they get a soft dark ground
 words(s,H-B*(H>W?.6:.57),Math.min(B*.5,W*(H>W?.07:.042),58),q)})},capFlush=()=>{const q=capQ;capQ=[];q.forEach(f=>f())};
function bars(a){const b=bar*a;c.fillStyle='#120a0a';c.fillRect(0,0,W,b);c.fillRect(0,H-b,W,b);capFlush()}
const dip=(t,at,d=.35)=>tint('#120a0a',cl(1-Math.abs(t-at)/d));
function RBSCENES(){const SC={};let RBlit,RBflash,RBbolt;
(()=>{// ---- studio splash
Object.assign(A,{shim:['cut/logo_shimstock.webp']});
SC.splash={name:'Shimstock Studios',dur:2.2,short:1.2,need:['shim'],
beats:[[0,'black'],[.35,'stone settles on brass: one low, soft knock'],[1.8,'fades out']],shortBeats:[[0,'black'],[.15,'one low, soft knock'],[.9,'fades out']],
draw(t,short){const i=pic('shim');if(!i)return;const D=short?1.2:2.2,a=short?.15:.35,u=t-a,w=Math.min(W*.62,H*.62*i.width/i.height)*(1.03-.03*sm(t/D)),h=w*i.height/i.width;view(0,0,10);
 shake(u,.05);c.globalAlpha=ph(t,short?0:.1,a+.05)*(1-ph(t,D-.32,D-.04));const y=H/2-h/2-H*.02-(u<0?(.02*H*(1-ph(t,0,a))):0);c.drawImage(i,W/2-w/2,y,w,h);
 c.globalAlpha=1}};
})();
(()=>{// ---- opening: every day the same hill, and then one day not ----
const R=1.7,D=15,hill=x=>{if(x<0)return -.46*(Math.sqrt(x*x+20)-4.47);const y=-D*(1-Math.exp(-.72*(Math.sqrt(x*x+12)-3.46)/D));return x<20?y:y+2.3*sm((x-20)/12)*Math.sin((x-20)*.26)};
const AT=[0],arcR=x=>{const j=x*10|0;while(AT.length<j+2){const q=(AT.length-.5)/10;AT.push(AT[AT.length-1]+.1*Math.hypot(1,slope(hill,q)))}return mix(AT[j],AT[j+1],x*10-j)};
const on=x=>{const m=slope(hill,x),q=Math.hypot(1,m);return[x-m/q*R,hill(x)+R/q,Math.atan(m)]};   // stone's centre when it touches at x
const arc=x=>{if(x>0)return arcR(x);let s=0;const n=40;for(let j=0;j<n;j++)s+=Math.hypot(1,slope(hill,x*(j+.5)/n))*x/n;return s};
// between two pictures the nearest one is turned the few degrees that are missing, so a slow push rolls smoothly
const turn=(a,b,q)=>{const d=q-Math.round(q/TAU*48)/48*TAU;c.save();c.translate(X(a),Y(b));c.rotate(d);c.translate(-X(a),-Y(b));stone(a,b,R,q);c.restore()};
const put=(x,f,l)=>{const[a,b,r]=on(x);shadow(x,hill(x)+.05,R*.95,r,.6);if(f)stone(a,b,R,0,f,l);else turn(a,b,arc(x)/R);return[a,b]};
const man=(n,f,x,o={})=>{const a=Math.atan(slope(hill,x));spr(n,f,x,hill(x)+.02,{rot:o.up?a*.35:a,...o})};
// Sisyphus is drawn 1.417 times up so that he fits this stone (his push was posed against a stone of 1.2).
let PH=0;                      // shifts his step so that a shot can hand over to an acted moment on the right drawing
const Z=R/1.2,CYC=.84*Z,him=(n,f,x,o={})=>man(n,f,x,{s:Z,...o});
// how far the stone's own outline reaches (1 = R) at 150..240 degrees, 19 numbers for each of its 48 pictures, then the face: a rough stone is not a circle
const RIM='lmigfcabceffkmgdddckhfecbaceffphddddddhecccccefjneccdeeeefcbceeeepjcbbddeffecbdffegnebbbbdffgfeddfggoicbbbbcegggedfffkmdabbbbcefgffdcggohdbabbbdefffedcdkleddbabcdeeefeddfgjdcdcbbcdefedcdeghgedccdcdeeedcbdfhihgeccdeeeeeccbdgiiihgddefgfedcbbegiijihgeefggecbbcfhijjjigfggggfcabdfhhijjihfdhgffdccehiiiiihhfechfddeeghijjhghgeddcfddghiiijjhgfedddcceegjjjkjjigedcddccbghjkkkkihfdbbccdccbjkklkjigebaabbccccbllllkhfca999abcccccmmljheb99999abcddddmkigda899899acdeeghkheca9889999bceejhghdaaa98899aacdgjihhda99a9899abbdkjiihgba99a999abbfjiijigeba9abaaabbihhijigecbaabbbabejhhhhhfeddbabcccbhghhgggfdddebbbcdchfhhgfedddeeecccdifgghgfdcceefffdcfhggggfdcabdffgggdifhhggedbaaceffghghghhhfdbaabcdfghihggghgfca9abbdefiiihlhgfeca9abbcdfhiijpkgeccbaabbcdfhiinphffcabcbaccegghjrmggfcbbbccbcfghhnniggfebbbcccceghiqkggggfecbbdeefghkogffgfffgcccfggghpkgeefffhhgddfhihkoheeddeghihjfghijokfeddcdfiihqihhilnheddbcdfhhmnfcijnjheccbcefghqjeccijecb977899acle8876',rim=(row,deg)=>{const q=cl((deg-150)/90)*18,j=Math.min(17,q|0),g=i=>1.08-parseInt(RIM[row*19+i],36)/35*.32;return mix(g(j),g(j+1),q-j)};
// The push. His hands are fixed to the stone's rim in the sprite, so he is turned about the stone's CENTRE until his feet meet the hill:
// whatever the slope does, the palms stay on the rock. One step cycle is exactly CYC metres of rolling, so the feet stay put too.
const FX=-.45,press=x=>{const[a,b,r]=on(x),dx=-(1.62-FX)*Z,dy=-R;let lo=r-.8,hi=r+.8;
 for(let j=0;j<18;j++){const m=(lo+hi)/2,C=Math.cos(m),S=Math.sin(m);if(b+dx*S+dy*C>hill(a+dx*C-dy*S))lo=m;else hi=m}
 const h=(lo+hi)/2,C=Math.cos(h),S=Math.sin(h),ox=-1.62*Z;return{x:a+ox*C-dy*S,y:b+ox*S+dy*C,rot:h}};
// where each hand is on the stone (radians above its centre line) in step u, the same sum the drawing used
const hand=(u,i)=>{u=((u+(i?.78:.28))%1+1)%1;const top=i?.28:.17,a=.462;return u<.66?top-a+a*u/.66:top-a*(e=>e*e*(3-2*e))((u-.66)/.34)};
// slide him in until the hand with the bigger gap touches the outline; the other then lies on the rock's face
const gapAt=(x,face)=>{const s=arc(x),p=press(x),q=s/R/TAU*48,f=Math.round(q),row=face?48:((f%48)+48)%48;let g=-1;for(const i of[0,1]){const d=180+(p.rot-hand(s/CYC+PH,i))*57.3+(face?0:(q-f)*7.5);g=Math.max(g,.985-rim(row,d))}return g*R};
const pusher=(x,face)=>{const p=press(x),f=(((arc(x)/CYC+PH)*32)%32+32)%32;let g=0;for(let j=-3;j<4;j++)g+=gapAt(x+j*.06,face)/7;p.x+=g*Math.cos(p.rot);p.y+=g*Math.sin(p.rot);shadow(p.x-.5,hill(p.x-.5)+.04,1.3,Math.atan(slope(hill,p.x)),.45);spr('press',f,p.x,p.y,{rot:p.rot,s:Z});return p};
const pair=x=>{put(x);return pusher(x)};           // stone first, then him, so his hands lie over its edge
const heave=(u,v,per=1.15)=>v*(u-.55*per/TAU*Math.sin(u*TAU/per));   // pushes in surges, never backwards
function cave(dark=0,par=.03){sky('sky1',par);far('sleep',-16,-9,30,.16,.55);far('gate',30,-12,26,.2,.6);shaft(.30,.07,.30);shaft(.62,.045,.22);shaft(.80,.10,.16);mist('mist',-9,.55,.25,9)}


const tall=()=>H>W,V=(a,b)=>tall()?b:a;             // V(wide screen, upright phone)
// shot starts
const S1=3.6,S2=9.2,S3=12.4,S4=18.2,G1=22.2,G2=27.4,G3=30.4,S5=36.2,S6=42.6,S7=50.2,S8=54.2,S9=62,OE=65.6,HW=3.9;   // G1..G3: Persephone. HW: Hades strikes the floor, seconds into his part
Object.assign(A,{press:['cut/sis_press.webp',32,6,319,325,0.6206,0.9960,195],strain:['cut/sis_strain.webp',10,3,537,404,0.5803,1.4348,360],slip:['cut/sis_slip.webp',24,6,281,400,0.8772,0.8234,190],shove:['cut/sis_shove.webp',18,5,359,353,0.6086,0.9245,190],sits:['cut/sis_sits.webp',14,5,362,386,0.3405,0.9209,215],
 act:['cut/face_act.webp',20,5,400,400,.5,.5,1,185.5],rockB:['cut/rock_big.webp'],hadesO:['cut/hades_one.webp',1,1,582,764,.3775,.9686,86.3],hdim:['cut/hades_dim.webp'],
 fist:['cut/zeus_fist.webp'],blue:['cut/sky_blue.webp'],red:['cut/sky_red.webp'],green:['cut/sky_green.webp'],pale:['cut/sky_pale.webp'],stack:['cut/fg_stack.webp'],slam:['cut/hades_slam.webp',13,5,382,393,.5583,.9538,40],gwat:['cut/god_watch.webp',16,6,321,539,.2601,.9759,150],gtou:['cut/god_touch.webp',14,5,394,483,.4651,.9733,135],gfac:['cut/god_face4.webp',4,4,559,791,.3292,.2453,1],chain:['cut/fg_chain.webp'],pill:['cut/fg_pillar.webp']});
// ---- depth: things that pass close to the lens, and light in the air behind and in front of him
const near=(n,x,y,wide,par,sway=0)=>{const i=pic(n);if(!i)return;const kk=mix(H/22,k,par),w=wide*kk,h=w*i.height/i.width;c.save();c.translate(W/2+(x-cx*par)*kk,H/2-(y-cy*par)*kk);c.rotate(sway);c.drawImage(i,-w/2,n=='chain'?0:-h,w,h);c.restore()};
const beam=(x,w,a,col='255,232,190',lean=.42)=>{const b=a*.30*(.86+.14*Math.sin(T*.9+x*7));c.save();c.globalCompositeOperation='lighter';const g=c.createLinearGradient(0,0,0,H*.95);g.addColorStop(0,`rgba(${col},${b})`);g.addColorStop(.6,`rgba(${col},${b*.45})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;for(const q of[1.25,1,.78,.56,.34]){const m=W*x,s=Math.max(W,H*.8)*w*q;c.beginPath();c.moveTo(m-s*.3,0);c.lineTo(m+s*.3,0);c.lineTo(m+s-H*lean,H*.95);c.lineTo(m-s-H*lean,H*.95);c.fill()}c.restore()};
const haze=(y,a,col)=>{const g=c.createLinearGradient(0,Y(y+5),0,Y(y-3));g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.6,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1)};
// one hall per colour: [sky, haze, shadow over everything, light]
const HALL={blue:['blue','120,150,205','#8f9cc4','170,200,255'],red:['red','225,120,70','#d9a184','255,190,130'],green:['green','130,190,160','#9dbfae','190,255,220'],pale:['pale','235,190,150','#dccbd0','255,226,180']};
const hall=(n,h=0)=>{const q=HALL[n];sky(q[0],.05,h);haze(cy-HV*.12,.35,q[1])};
const air=(n,a=.45)=>{const q=HALL[n];mist('mist',cy-HV*.33,.16,.5,HV*.3);mul(q[2],a)};
// hand-held: the camera is never quite still
const breathe=(a=1)=>{cx+=.012*a*HV*Math.sin(T*.83)*.35;cy+=.012*a*HV*Math.sin(T*1.13+1)*.3};
// his acted moments start from the push, step .84, with their own lean already in the drawing: only turn what is left over
const acted=(n,f,p,th,o={})=>spr(n,f,p.x+(o.dx||0),p.y+(o.dy||0),{rot:p.rot-th,s:Z*(o.z||1)});
const align=x=>{PH=0;PH=.84-arc(x)/CYC};
// drops of sweat, and grit running off the rock under his hands
const sweat=(t,x,y,n,seed)=>{for(let j=0;j<n;j++){const u=((t*.9+hs(j,seed))%1),px=X(x+(hs(j,seed+1)-.6)*.5-.35*u),py=Y(y+.15*u-1.6*u*u),r=k*.017*(1-u*.4);if(u>.8)continue;c.fillStyle='#e9f0f2';c.strokeStyle=INK;c.lineWidth=Math.max(1,r*.35);c.beginPath();c.ellipse(px,py,r*.75,r*1.35,.3,0,TAU);c.fill();c.stroke()}};
const SLIP_=1.5,back=(f,x0)=>{f=Math.max(0,f);return x0-.7*f-1.7*f*f};
// the stone at the very top: carried up, let go, almost stops, then its own weight takes it
const LET=2.7,XL=-.62,over=u=>{if(u<LET){const v=(LET-u);return XL-1.0*v+.12*Math.sin(v*TAU/1.35)}const v=u-LET;return XL+.80*(1-Math.exp(-1.25*v))+.03*v};
const down=v=>.25+.30*v+.75*v*v+.55*v*v*v;
SC.opening={name:'Opening',dur:OE,need:['stone','press','strain','slip','shove','sits','act','rockB','soil','mist','blue','red','green','pale','stack','pill','fist','storm','gwat','gtou','gfac','slam','hadesO','hades_fire','hdim','gate'],
beats:[[0,'fade in: a giant fist holds up a bolt of lightning, low rumble'],[.95,'lightning and thunder'],[2.25,'bigger lightning and thunder'],
 [3.6,'cut to a huge blue cave: chains creak, stone scrapes uphill'],[4.8,'footstep'],[5.9,'footstep'],[7,'footstep'],[8.1,'footstep'],
 [9.2,'cut to very close: heavy breath, he strains'],[10,'grunt'],[10.75,'the rock gives a little: scrape'],[11.65,'grunt, the rock gives more'],
 [12.4,'cut to near the top'],[13.9,'his foot slips, gasp'],[14,'the stone rolls back past him, loud'],[15.95,'it hits the bottom far below: thud'],[17,'he watches it, sigh'],
 [18.2,'cut: pushing, red world'],[19.2,'a rock passes: green world'],[20.2,'a rock passes: blue world'],[21.2,'a rock passes: pale world'],
 [22.2,'cut to a goddess on a ledge, watching him far below: soft, quiet'],[24,'her hand goes to her heart'],
 [27.4,'cut to her face: near silence'],[28.7,'one tear'],[30.4,'cut to the two of them at the stone: soft'],[31.4,'she reaches out'],[32.9,'her hand rests on the stone: a warm hum, light runs through the rock'],[35,'she fades away'],
 [36.2,'cut to close on the stone: near silence'],[37.4,'one eye opens'],[38.3,'both eyes open'],[39.1,'it looks up at the top of the hill'],[39.95,'it looks back at him'],[41.6,'it looks ahead: determined'],
 [42.6,'cut to the top: music lifts'],[43.4,'grunt'],[44.6,'big grunt'],[45.3,'the stone leaves his hands: near silence'],[45.7,'he falls to his hands'],
 [47.9,'cut to the stone tipping over, a small chuckle'],[48.6,'rolling, building fast'],[50.2,'cut to him alone: quiet, warm'],[51.3,'he sits down'],[52.8,'he looks up at the light, a long breath out'],
 [54.2,'cut to black: near silence'],[54.7,'two green fires light inside a helm'],[55.7,'the iron helm shows'],[58.1,'cut to the whole of him in his hall'],[58.4,'he lifts his staff high, a rush of air'],[59.1,'the staff strikes the floor: a deep crash, green light through the hall'],
 [62,'cut to the stone at full speed: music opens up'],[64.05,'it leaps off a hill'],[65.6,'cut to the game in the air']],
draw(t){GR=hill;
 if(t<S1){ // the god of thunder, and how small a man is
  const u=t,e=sm(u/S1),ph2=H-2*bar;view(mix(-.25,.25,e),0,10);const f=Math.max(RBflash(u-.95,1.2),RBflash(u-1.12,.9),RBflash(u-2.25,1.5),RBflash(u-2.42,1));
  c.fillStyle='#15110f';c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);const z=mix(1.02,1.13,e),w=Math.max(ph2*1.10*624/760,V(0,W*1.06))*z,h=w*760/624,ox=W/2-w/2,oy=bar-ph2*V(.03,.02)-(h-ph2)*V(.15,.25)*1,m=pic('fist'),s=pic('storm'),sx=f>.5?H*.004*Math.sin(u*90):0;
  if(m){const iw=m.naturalWidth||m.width,sw=183/624*w,in4=4/624*w;
   // wide screens: the engraved sky goes on past the picture, folded back and forth
   for(let j=0;ox-j*sw>0;j++)for(const side of[0,1]){const x=side?ox+w-in4+j*sw:ox+in4-(j+1)*sw,flip=(j%2==0);c.save();c.translate(x+sx,oy);if(flip){c.translate(sw,0);c.scale(-1,1)}c.drawImage(m,side?iw-187:4,0,183,760,-.6,0,sw+1.2,h);c.restore()}
   c.drawImage(m,4,0,616,760,ox+in4+sx,oy,w-2*in4,h);
   if(ox>0)for(const side of[0,1]){const a=side?ox+w*.8:ox+w*.2,b=side?W:0,d=c.createLinearGradient(a,0,b,0);d.addColorStop(0,'rgba(18,14,14,0)');d.addColorStop(.38,'rgba(18,14,14,.5)');d.addColorStop(1,'rgba(18,14,14,.8)');c.fillStyle=d;c.fillRect(side?a:0,0,side?W-a:a,H)}}
  if(s&&ox>0){const a=w*1.5;c.globalAlpha=.75;c.drawImage(s,ox-a*.72-w*.04*u,oy-h*.09,a,a*.413);c.drawImage(s,ox+w*.72+w*.04*u,oy-h*.07,a,a*.413);c.drawImage(s,ox-a*.70+w*.03*u,oy+h*.66,a,a*.413);c.drawImage(s,ox+w*.70-w*.03*u,oy+h*.60,a,a*.413);c.globalAlpha=1}
  const gx=ox+w*.50,gy=oy+h*.38,g=c.createRadialGradient(gx,gy,0,gx,gy,w*.62);g.addColorStop(0,`rgba(190,255,225,${.14+.34*cl(f)})`);g.addColorStop(1,'rgba(190,255,225,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);c.restore();
  RBbolt(ox+w*.18,oy+h*.10,h*.50,11,RBflash(u-.95,1.8));RBbolt(ox+w*.86,oy+h*.12,h*.55,8,RBflash(u-2.25,2));RBbolt(ox+w*.06,oy+h*.2,h*.36,5,RBflash(u-2.4,1.5));
  if(s){const a=w*1.7;c.globalAlpha=.95;c.drawImage(s,ox-w*.75+w*.10*u,oy+h*V(.80,.84),a,a*.413);c.globalAlpha=1}
  // one small man on a rock
  view(0,0,V(13,8.5));const cr=x=>-HV*.36-.05*(x-V(-3.4,-3.2))**2+.10*Math.sin(x*2.3),mx=V(-3.6,-3.3);c.fillStyle='#120d0d';c.beginPath();c.moveTo(-9,H+9);for(let q=-9;q<W+20;q+=8)c.lineTo(q,Y(cr(cx+(q-W/2)/k)));c.lineTo(W+20,H+9);c.fill();c.strokeStyle='#8d9c93';c.lineWidth=Math.max(1,.045*k);c.beginPath();for(let q=-9;q<W+20;q+=8)c.lineTo(q,Y(cr(cx+(q-W/2)/k)));c.stroke();
  spr('shove',17,mx-.4,cr(mx)+.03,{s:1.15});tint('#e6fff2',cl(f)*.16);mul('#8e9bb0',.35*(1-cl(f)));motes(14,.4,.1,'#cfe8dc');vignette(.7);cap(t,.6,S1-.1,'Sisyphus tricked the gods')}
 else if(t<S2){ // his hill: come down out of the dark onto one small man and one big rock
  const u=t-S1,x=-13.2+heave(u,.8),p=press(x),e=ph(u,0,4.6);view(mix(-8.2,x-V(-1.2,.35),e),mix(V(hill(x)+3.4,6.5),hill(x)+V(1.5,1.2),e),mix(V(17,12),V(8.6,5.6),e));breathe();hall('blue',.03);far('gate',4,-6,26,.12,.30);beam(.62,.20,.30,'170,200,255');beam(.86,.10,.22,'170,200,255');ground(hill);
  pair(x);for(let j=0;j<5;j++)chips(u-.9-j*1.15,x+.3,hill(x+.3),4,-1.2,.8,j,.06);mist('mist',hill(x)-2.2,.35,.35,3);
  air('blue',.6);motes(14,.6);vignette(.95);cap(t,S1+.7,S2-.2,'So they made him push a boulder uphill')}
 else if(t<S3){ // so close that the rock fills half the picture: nothing moves but him
  const u=t-S2,give=.05*ph(u,1.55,1.8)+.07*ph(u,2.45,2.8),x=-8+give,p=press(x),[a,b]=on(x);PH=.84-arc(x)/CYC;const th=p.rot,e=sm(u/3.2),C=Math.cos(th),S=Math.sin(th),hx=p.x+(.42*C-1.28*S)*Z,hy=p.y+(.42*S+1.28*C)*Z;
  view(mix(hx-.12,hx+.10,e),mix(hy-.16,hy+.04,e)+V(0,.44),mix(V(1.95,1.12),V(1.62,.98),e));breathe(1.2);shake(u%.8<.35?.35:-1,.0022);hall('blue',.02);beam(.70,.22,.30,'255,214,160');beam(.30,.12,.16,'170,200,255');
  const g=0.0030*R+.035,i=pic('rockB');if(i){c.save();c.translate(X(a),Y(b));c.rotate(-th+1.8326+give/R);const z=R*k*2*1.0;c.drawImage(i,-z*.5*0.9923,-z*.5*0.9923,z*0.9923,z*0.9923);c.restore()}
  const sh=.010*Math.sin(u*31)*(.4+.6*Math.abs(Math.sin(u*2.6)));spr('strain',(u*9)%10,p.x+(g+sh*.0)*C,p.y+g*S,{rot:th,s:Z});
  sweat(u,hx-.15,hy+.05,5,3);for(let j=0;j<4;j++)chips((u-.4-j*.75)*.8,hx+.62,hy-.15,4,-.25,.2,j+9,.022);near('stack',hx/1.3-V(2.2,1.6),(hy-3.4)/1.3,1.6,1.3);glow(hx+1.3,hy+1.2,2.2,'rgba(255,190,120,.5)',.35);air('blue',.34);motes(14,.6);vignette(.8)}
 else if(t<S4){ // almost there. It slips
  const u=t-S3,xs=-5.4,f=u-SLIP_;align(xs);const p0=press(xs);{let g=0;for(let j=-3;j<4;j++)g+=gapAt(xs+j*.06)/7;p0.x+=g*Math.cos(p0.rot);p0.y+=g*Math.sin(p0.rot)}
  const e=ph(f,1.0,3.4),xx=f<0?xs-heave(-f,.72):back(f,xs);view(mix(xs-V(1.0,1.15),xs-V(3.6,2.3),e)-(f<0?-.0:0)+(f<0?(xx-xs)*.7:0),mix(hill(xs)+1.1,hill(xs)+V(-.2,.5),e)+(f<0?(xx-xs)*.25:0),mix(V(8.2,5.2),V(9.4,6.0),e));breathe();
  shake(f>0&&f<.55?.55-f:f>2.05&&f<2.7?2.7-f:-1,.007);hall('red',.03);far('gate',26,-9,24,.18,.35);beam(.80,.22,.34,'255,190,130');beam(.45,.09,.20,'255,190,130');ground(hill);
  if(f<0){pair(xx);for(let j=0;j<2;j++)chips(u-.3-j*.8,xx+.3,hill(xx+.3),4,-1.2,.8,j,.06)}
  else{for(let j=0;j<7;j++){const q=j*.26;if(f>q){const a=back(q,xs);puffs((f-q)*1.5,a+.7,hill(a+.7),3,1,j+4,.34,'#b97f60',hill)}}put(xx);chips(f-.02,xs+.4,hill(xs),12,2.4,2.6,4,.09);
   const q=sm(f/.35),fr=Math.min(23,f/2.9*23);shadow(p0.x-.2,hill(p0.x)-.12*q,1.3,.35,.5);acted('slip',fr,p0,.3805,{dy:-.16*q,z:1+.04*q});puffs(f-.25,p0.x-.5,hill(p0.x-.5)-.15,4,-1,21,.30,'#b97f60',hill)}
  air('red',.45);motes(14,.6,.12,'#ffd9a8');vignette(.9);cap(t,S3+SLIP_+.9,S4-.2,'Every time, it rolled back down')}
 else if(t<G1){ // the same step, for ever: only the world behind him changes, each time behind a passing rock
  const u=t-S4,x=-17+1.55*u,D1=1.0,n=Math.min(3,Math.floor(u/D1)),v=u-n*D1,name=['red','green','blue','pale'][n];PH=0;view(x-V(.7,.55),hill(x)+1.15,mix(V(6.6,4.7),V(7.6,5.3),sm(u/4)));cy+=.03*Math.sin(u*TAU/.77);
  hall(name,.03);beam(.75-.1*n,.2,.3,HALL[name][3]);far('gate',cx*.12+n*5-6,-6,22,.12,.22);ground(hill);pair(x);for(let j=0;j<6;j++)chips(u-j*.7,-17+1.55*j*.7+.3,hill(-17+1.55*j*.7+.3),4,-1.4,.9,j,.06);air(name,.5);motes(14,.5);
  // the wipe
  const w=n<3?v-D1+.17:-1,w0=n>0?v:9,ww=n<3&&w>0?w/.34:w0<.17?.5+w0/.34:-1;if(ww>=0&&ww<=1){const i=pic('stack');if(i){const bw=Math.max(W*2,H*.7),q=mix(W+bw*.1,-bw*1.1,ww);c.drawImage(i,q,-H*.75,bw,H*2.5)}}
  streaks(.18,0);vignette(.9);cap(t,S4+.25,G1-.15,'And he had to start again')}
 else if(t<G2){ // somebody has been watching: the queen of the Underworld, on a ledge above his hill
  const u=t-G1,e=sm(u/5.2),x=-9.6+heave(u,.42),hw=H-2*bar;PH=0;view(x+V(2.9,.95),hill(x)+V(1.9,3.9),V(8.8,6.6));breathe(.6);hall('blue',.03);far('gate',10,-6,24,.12,.26);beam(V(.66,.60),.26,.30,'190,205,255');ground(hill);pair(x);for(let j=0;j<4;j++)chips(u-.6-j*1.15,x+.3,hill(x+.3),3,-1.2,.8,j,.05);air('blue',.62);
  // the ledge and she are nearer the lens than he is, so they slide a little more
  const gx=W*V(.72,.70)-W*.03*e,gy=H-bar-hw*V(.07,.075),gh=hw*V(.80,.50)*mix(1,1.05,e),lip=q=>{const d=(q-gx)/hw;return gy+hw*(d<-.16?1.5*(d+.16)**2+.05*(-d-.16):0)-hw*.02*Math.sin(d*7+1)-hw*.006*Math.sin(d*31)+hw*.02*Math.sin(1)};
  c.beginPath();c.moveTo(W*1.05,H*1.05);for(let q=W*1.05;q>-W*.05;q-=6)c.lineTo(q,lip(q));c.lineTo(-W*.05,H*1.05);c.closePath();c.fillStyle='#2a2023';c.fill();
  for(const[w,col]of[[.018,INK],[.007,'#cdbfa6']]){c.strokeStyle=col;c.lineWidth=hw*w;c.lineJoin='round';c.beginPath();for(let q=W*1.05;q>-W*.05;q-=6)c.lineTo(q,lip(q));c.stroke()}
  c.strokeStyle='rgba(205,191,166,.34)';c.lineWidth=Math.max(1,hw*.0024);c.beginPath();for(let j=0;j<90;j++){const q=W*(1.05-j/90*1.1)+hs(j,2)*W*.01,y=lip(q)+hw*.016;c.moveTo(q,y);c.lineTo(q-hw*.012,y+hw*(.012+.04*hs(j,5)))}c.stroke();
  const wx=cx+(gx-W/2)/k,wy=cy-(gy+hw*.006-H/2)/k,f=u<1.6?0:u<3.2?(u-1.6)/1.6*9.9:10+[0,1,2,3,4,5,4,3,2,1][Math.floor((u-3.2)*5)%10];glow(wx-.1,wy+gh/k*.6,gh/k*.75,'rgba(190,170,235,.5)',.32);shadow(wx+.1,wy+.02,gh/k*.3,0,.6);spr('gwat',f,wx,wy,{s:gh/(3.55*k)});
  motes(14,.5);vignette(.8);cap(t,G1+.8,G3-.2,'The goddess Persephone felt sorry for him')}
 else if(t<G3){ // her face
  const u=t-G2,hw=H-2*bar,e=sm(u/3);view(0,0,8);hall('blue',.02);beam(V(.40,.34),.30,.34,'190,205,255');mul('#5d6186',.62);
  const h=Math.max(hw*V(1,.86)*mix(.94,.985,e),0),z=h/791,f=u<.35?0:u<.75?1:u<1.15?2:3,ox=W*V(.55,.52)-z*279.5-W*.012*e,oy=H-bar-h+hw*.012*Math.sin(T*1.5)+hw*.02,i=pic('gfac');
  {const gx=ox+z*184,gy=oy+z*250,g=c.createRadialGradient(gx,gy,0,gx,gy,hw*.75);g.addColorStop(0,'rgba(200,180,240,.34)');g.addColorStop(1,'rgba(200,180,240,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}
  if(i){c.drawImage(i,f*559,0,559,791,ox,oy,559*z,791*z);
   // one tear
   const q=cl((u-1.3)/1.5),y9=z*1.316;if(q>0){const v=q*q,x=ox+y9*(127-9*v),y=oy+y9*(211+58*v),r=y9*3.7*cl(q*5);c.strokeStyle='rgba(235,245,255,.75)';c.lineWidth=y9*1.5;c.lineCap='round';c.beginPath();c.moveTo(ox+y9*127,oy+y9*210);c.quadraticCurveTo(ox+y9*126,oy+y9*(210+29*v),x,y);c.stroke();c.fillStyle='#eef6ff';c.strokeStyle=INK;c.lineWidth=y9*1.1;c.beginPath();c.moveTo(x,y-r*2);c.quadraticCurveTo(x+r*1.25,y,x,y+r*1.1);c.quadraticCurveTo(x-r*1.25,y,x,y-r*2);c.fill();c.stroke();c.lineCap='butt'}}
  vignette(.7);cap(t,G1+.8,G3-.2,'The goddess Persephone felt sorry for him')}
 else if(t<S5){ // her hand on the stone
  const u=t-G3,x=-4.2,[a,b]=on(x),L=ph(u,2.5,4.3),e=ph(u,.2,2.8),go=ph(u,4.6,5.5);PH=.84-arc(x)/CYC;let lo=x+.5,hi=x+5;for(let j=0;j<20;j++){const m=(lo+hi)/2;if(Math.hypot(m-1.27-a,hill(m)-.08+2.44-b)<R*.97)lo=m;else hi=m}const gx=lo,gy=hill(gx)-.08,hx=gx-1.27,hy=gy+2.44;
  view(mix(x+V(.2,-.15),x+V(.6,.28),e),b+mix(.35,.45,e),mix(V(6.4,5.2),V(5.2,4.5),e));breathe(.7);hall('pale',.03);far('gate',22,-8,24,.18,.4);beam(.72,.16+.10*L,.22+.22*L);ground(hill);glow(a,b,3.4,'rgba(255,205,130,.5)',.6*L);
  shadow(x,hill(x)+.05,R*.95,Math.atan(slope(hill,x)),.6);stone(a,b,R,0,{f:0,sheet:'act'},.010*Math.sin(u*2.4));
  if(L>0){ // the warmth runs through the rock from under her palm
   c.save();c.beginPath();c.arc(X(a),Y(b),R*.93*k,0,TAU);c.clip();c.globalCompositeOperation='lighter';const r=mix(.2,3.5,L)*k,g=c.createRadialGradient(X(hx),Y(hy),0,X(hx),Y(hy),r),w=.40*(1-.55*ph(u,4.2,5.6));g.addColorStop(0,`rgba(255,196,110,${w})`);g.addColorStop(.75,`rgba(255,160,70,${w*.7})`);g.addColorStop(1,'rgba(255,140,50,0)');c.fillStyle=g;c.fillRect(X(a)-2*k,Y(b)-2*k,4*k,4*k);c.restore()}
  const p=press(x);let g=.985-rim(48,180+(p.rot-hand(.84,0))*57.3);g=Math.max(0,g)*R;const tr=.012*Math.sin(u*3.1);shadow(p.x-.5,hill(p.x-.5)+.04,1.3,.38,.45);spr('press',.84*32,p.x+(g+tr*0)*Math.cos(p.rot),p.y+g*Math.sin(p.rot),{rot:p.rot,s:Z});
  const f=u<.8?0:Math.min(13,(u-.8)/1.6*13.9);shadow(gx+.1,hill(gx+.1)+.03,1.1,Math.atan(slope(hill,gx)),.5*(1-go));glow(gx,gy+2,2.6,'rgba(255,226,180,.6)',.5*go*(1-ph(u,5.2,5.8)));spr('gtou',f,gx,gy,{a:1-go});glow(hx,hy,.9,'rgba(255,226,160,.9)',.8*ph(u,2.4,2.8)*(1-ph(u,4.4,5)));
  air('pale',.42-.12*L);tint('#ffd9a0',.08*L);motes(14,.4);vignette(.8);cap(t,G3+.7,S5-.3,'So she brought the boulder to life')}
 else if(t<S6){ // it wakes
  const u=t-S5,x=-4.2,e=ph(u,.2,3.2),e2=ph(u,3.4,5.0),[a,b]=on(x);PH=.84-arc(x)/CYC;view(mix(mix(x-V(1.0,.75),x+.05,e),x-V(.7,.45),e2),mix(b-.35,b+.02,e)-.25*e2,mix(mix(V(6.2,4.6),V(3.7,2.7),e),V(4.9,3.7),e2));breathe(.8);
  hall('pale',.03);far('gate',22,-8,24,.18,.4);const L=ph(u,.6,2.6);beam(.72,.16+.12*L,.22+.30*L);ground(hill);const E=[[0,0],[1.15,1],[1.4,2],[1.62,3],[1.8,4],[2.1,5],[2.2,4],[2.34,6],[2.46,7],[2.6,8],[2.95,9],[3.12,10],[3.75,11],[3.87,12],[3.97,13],[4.08,14],[4.2,15],[4.95,16],[5.07,15],[5.25,17],[5.4,18],[5.55,19]];let F=0;for(const[q,f]of E)if(u>=q)F=f;
  const lean=-.09*ph(u,2.9,3.3)+.20*ph(u,3.75,4.2)-.17*ph(u,5.15,5.6)+.010*Math.sin(u*2.4),hop=.05*Math.exp(-(((u-2.5)/.13)**2));shadow(x,hill(x)+.05,R*.95,Math.atan(slope(hill,x)),.6);stone(a,b+hop,R,0,{f:F,sheet:'act'},lean);
  const p=press(x);let g=.985-rim(48,180+(p.rot-hand(.84,0))*57.3);g=Math.max(0,g)*R;const tr=.010*Math.sin(u*23);shadow(p.x-.5,hill(p.x-.5)+.04,1.3,.38,.45);spr('press',.84*32,p.x+(g+tr)*Math.cos(p.rot),p.y+(g+tr)*Math.sin(p.rot),{rot:p.rot,s:Z});
  air('pale',.42*(1-.5*L));tint('#ffd9a0',.10*L);motes(14,.4+.5*L);vignette(.85-.15*L);}
 else if(t<S7){const u=t-S6; // one last push
  if(u<LET+2.6){const x=over(u),f=u-LET;align(XL);const p0=press(XL);{let g=0;for(let j=-3;j<4;j++)g+=gapAt(XL+j*.06)/7;p0.x+=g*Math.cos(p0.rot);p0.y+=g*Math.sin(p0.rot)}
   const e=ph(u,0,LET),l=ph(f,.2,2.4);view(mix(mix(-3.6,-1.55,e),-.55,l),mix(mix(-.2,1.15,e),1.55,l),mix(mix(V(7.6,5.4),V(6.2,4.5),e),V(6.6,5.0),l));breathe();shake(f>0&&f<.4?.4-f:-1,.004);hall('pale',.02);tint('#ffcf8e',.10+.16*l);glow(cx+HV*.35,cy+HV*.02,HV*(.6+.4*l),'rgba(255,196,110,.6)',.35+.2*l);beam(.88,.20,.24+.12*l);ground(hill);put(x);
   if(f<0)pusher(x);else{const fr=Math.min(17,f/2.3*17);shadow(p0.x+.3,hill(p0.x+.3)+.04,1.3,.2,.5);acted('shove',fr,p0,.2166)}
   for(let j=0;j<3;j++)chips(u-.2-j*.8,over(.2+j*.8)+.2,hill(over(.2+j*.8)+.2),4,-1.2,.9,j,.06);chips(f-.02,-.9,hill(-.9),9,-1.6,1.8,31,.06);puffs(f-.36,p0.x+1.0,hill(p0.x+1)-.04,4,1,8,.26,'#e2c79c',hill);air('pale',.28);motes(14,.8);vignette(.75)}
  else{ // and it is off
   const v=u-LET-2.6,x=down(v),[a,b]=on(x),m=slope(hill,x);view(mix(-.2,a+V(1.6,.7),ph(v,.1,1.3)),mix(1.5,b+.35,ph(v,.1,1.3)),mix(V(6.2,4.7),V(9,6.6),ph(v,.3,2)));hall('pale',.02);tint('#ffcf8e',.22);glow(cx+HV*.4,cy+HV*.1,HV,'rgba(255,196,110,.6)',.8);beam(.9,.2,.4);ground(hill);
   for(let j=0;j<7;j++){const q=.35+j*.26;if(v>q){const xx=down(q);puffs((v-q)*1.5,xx-.7,hill(xx-.7),3,-1,j+2,.36,'#cdb08a',hill)}}const F=v<.26?16:v<.45?15:v<.6?17:v<.75?18:v<1.16?19:-1,fa=ph(v,0,.2)*(1-ph(v,.98,1.16));if(F<0||fa<1)put(x);if(F>=0&&fa>0){c.save();c.globalAlpha=fa;shadow(x,hill(x)+.05,R*.95,Math.atan(m),.6);stone(a,b,R,0,{f:F,sheet:'act'},.10-.5*ph(v,.45,.7)*.4+arc(x)/R-arc(.25)/R);c.restore()}
   him('shove',17,-3.05+.3,{up:1});chips(v-.7,1.2,0,8,2,2,8,.09);streaks(.5*ph(v,1,2),.45);air('pale',.25);motes(14,.8);vignette(.7)}
  cap(t,S6+LET+.3,S7-.2,'This time, it made it over the top')}
 else if(t<S8){ // peace
  const u=t-S7,mx=-3.1;view(mix(-2.7,-2.45,sm(u/4)),mix(1.75,.85,ph(u,.2,2.2)),mix(V(5.4,4.1),V(3.8,3.0),sm(u/3.8)));breathe(.7);hall('pale',.02);far('gate',14,-6,22,.2,.55);tint('#ffcf8e',.18);const L=ph(u,1.4,3);glow(cx+HV*.3,cy+HV*.35,HV,'rgba(255,206,130,.6)',.35+.2*L);beam(.66,.2,.22+.16*L);ground(hill);shadow(mx+.5,hill(mx+.5)+.04,1.6,.2,.5);
  spr('sits',Math.min(13,u/3.0*13),mx,hill(mx)+.02,{rot:Math.atan(slope(hill,mx+.6)),s:Z});air('pale',.2);tint('#ffe3b0',.08*L);motes(14,.9);vignette(.7);cap(t,S7+.5,S8-.2,'Sisyphus could finally rest')}
 else if(t<S8+HW){ // the one who noticed
  const u=t-S8,e=ph(u,1.2,4.2),q=ph(u,0,4.2);view(mix(-.3,-.35,e),mix(5.55,V(4.95,4.5),e),mix(V(3.4,2.4),V(6.0,4.7),e));breathe(.6);sky('hdim',.05);tint('#050a09',mix(.98,.5,ph(u,1.3,3)));const a=ph(u,.5,.8),fl=.85+.15*Math.sin(T*11)*Math.sin(T*3.7),w=1-ph(u,2,2.8);
  if(a*w>0)spr('hades_fire',0,0,0,{a:a*w*fl});const l=ph(u,1.3,2.7);if(l>0)RBlit('hadesO',0,0,0,l,{a:ph(u,1.2,1.5)});glow(-.38,5.75,1.6,'rgba(70,235,130,.6)',a*fl*(1-.4*e));near('pill',-5.6-.8*q,-1,2.6,1.4);near('pill',5.4+.8*q,-1,2.6,1.4);mist('mist',2.6,.10*l,.4,2.4);shake(u>2.6&&u<3.1?3.1-u:-1,.004);motes(14,.7,.3,'#9ff0bd');vignette(.9);cap(t,S8+1.0,S8+HW-.05,'But this made Hades, god of the dead, furious')}
 else if(t<S9){ // he strikes the floor of his own hall
  const u=t-S8-HW,h=u-1.0,flat=()=>0;view(mix(-.7,-.5,sm(u/4)),V(3.9,4.3),mix(V(10.2,7.6),V(9.6,7.1),sm(u/3.9)));breathe(.5);shake(h>0?h:-1,.028);sky('hdim',.05);tint('#050a09',.42);ground(flat,'soil','rgba(6,20,14,');mul('#6d7f80',.6);
  const f=h<-.45?mix(0,3,ph(h,-.95,-.45)):h<-.13?4:h<0?5:h<1.1?6.5+cl(h*3)*1.4:mix(9,12.9,cl((h-1.1)/.6));glow(-.2,4.4,5.5,'rgba(60,220,130,.32)',.6+.4*Math.exp(-Math.max(0,h)*2));shadow(.2,.05,3,0,.7);spr('slam',f,0,0);if(h>0&&h<.75)for(const d of[0,.12]){const q=h-d;if(q<=0)continue;const r=4.2*(1-Math.exp(-q*5))*k,al=cl(1-q/.62);c.save();c.globalAlpha=al;for(const[w,col]of[[.2,'#0c2217'],[.09,'#a8ffc8']]){c.strokeStyle=col;c.lineWidth=w*k;c.beginPath();c.ellipse(X(-3.2),Y(.05),r,r*.14,0,0,TAU);c.stroke()}c.restore()}GR=flat;chips(h,-3.2,.1,8,-1,4,6,.12);tint('#baffd2',h>0?.42*Math.exp(-h*7):0);glow(-.35,h<0?5:4.4,1.8,'rgba(70,230,130,.5)',.8);
  motes(14,.6,.3,'#9ff0bd');vignette(.85);cap(t,S8+HW+.35,S9-.2,'He wants to keep the boulder in the Underworld')}
 else{ // run
  const u=t-S9,U=2.05,q=v=>8+14*v+2.6*v*v,x=q(u),L=q(U);let a,b,l;if(u<U)[a,b]=on(x),l=arc(x);else{const s=u-U,m=slope(hill,L)+.12,vx=14+5.2*U,[p,z]=on(L);a=p+vx*s;b=z+m*vx*s-6.5*s*s;l=arc(L)+vx*s}
  const e=sm(u/1.2),gy=hill(a);view(a+mix(1,V(5,1.6),e),mix(b,gy+3.4,.55*ph(u,.4,2)),mix(V(10,8),V(17,11.5),e));sky('pale',.05,.02);haze(cy-HV*.1,.35,'235,190,150');far('gate',56,-9,30,.3,.65);beam(.4,.2,.3);beam(.8,.1,.25);for(let j=0;j<9;j++)spike(j*13+6,.8,3+3*hs(j,2),1.3+hs(j,5),j,'#2b1c22');ground(hill);
  for(let j=0;j<8;j++){const w=j*.24;if(w<U&&u>w){const xx=q(w);puffs((u-w)*1.5,xx-.6,hill(xx-.6),3,-1,j+2,.42,'#b9a07c',hill)}}puffs(u-U,L-.5,hill(L-.5),9,-1,3,.7,'#cbb692',hill);chips(u-U,L,hill(L),10,9,5,4,.12);
  if(u<U){const[,,r]=on(x);shadow(x,hill(x)+.05,R*.95,r,.6)}else shadow(a,gy+.05,R*1.1,Math.atan(slope(hill,a)),.35*(1-cl((b-gy-R)/7)));turn(a,b,l/R);
  streaks(.75*ph(u,.5,1.8),.12);motes(14,.5);mul('#e0d0ca',.3);vignette(.65);cap(t,S9+.3,OE-.6,'Escape the Underworld!')}
 for(const[a,d]of[[S1,.35],[S3,.1],[G1,.35],[G3,.25],[S5,.18],[S7,.3],[S8,.45],[S9,.08]])dip(t,a,d);tint('#120a0a',1-ph(t,0,.8));bars(1-ph(t,OE-.7,OE))}};
})();
(()=>{// ---- the three great bosses come in. Slow and quiet first, then one full look and the name.
Object.assign(A,{dog_body:["cut/dog_body.webp", 4, 2, 624, 488, 0.1497, 0.9746, 80],
 dog_near:["cut/dog_near.webp", 8, 4, 320, 244, 0.7175, 0.4713, 80],
 dog_near_eye:["cut/dog_near_eye.webp", 1, 1, 19, 20, 7.7158, 2.9, 80],
 dog_middle:["cut/dog_middle.webp", 8, 4, 303, 324, 0.6488, 0.7191, 80],
 dog_middle_eye:["cut/dog_middle_eye.webp", 1, 1, 20, 20, 5.88, 7.8, 80],
 dog_far:["cut/dog_far.webp", 8, 4, 398, 259, 0.7854, 0.6602, 80],
 dog_far_eye:["cut/dog_far_eye.webp", 1, 1, 21, 19, 10.4571, 5.5789, 80],
 hades_big:["cut/hades_big.webp", 5, 3, 582, 764, 0.3775, 0.9686, 86.3],
 hades_fire:["cut/hades_fire.webp", 1, 1, 74, 95, 0.9285, 5.863, 86.3],
 charon_look:["cut/charon_look.webp", 1, 1, 612, 1049, 0.272, 0.6776, 130.23],
 charon_coins:["cut/charon_coins.webp", 1, 1, 79, 37, -0.8053, 7.2453, 130.23],
 river:['atk_river.webp',8,8,672,201,0,.2507,56],splash:['atk_splash.webp',8,8,455,192,.5736,.9434,60],oar:['oar.webp',1,1,491,86,.5049,.4907,59.5],hull:['hull.webp',1,1,396,192,.4773,.8871,46.14],palm:['man_palm.webp',8,6,451,486,.4752,.9511,51.96],man:['man_idle.webp',8,8,401,437,.4737,.9631,46.14],
 dog_run:['cerberus_run.webp',24,5,398,249,.2794,.9671,40],dog_roar:['cut/dog_roar.webp',12,4,444,340,.4194,.9671,40],dog_brace:['cerberus_brace.webp',8,4,321,252,.2,.9635,40],snap_near:['cerberus_near_snap.webp',12,4,258,179,.8209,.6201,40],snap_middle:['cerberus_middle_snap.webp',12,4,270,187,.7993,.6631,40],snap_far:['cerberus_far_snap.webp',12,4,273,185,.8418,.6378,40],
 hvan:['hades_vanish.webp',14,5,342,458,.3827,.9701,50],hthr:['hades_thrust.webp',13,4,478,491,.5583,.9538,50],
 csky:['bg/charon_sky.webp'],chouse:['bg/charon_house.webp'],cmist:['bg/mist_red.webp'],
 dsky:['bg/cerberus_sky.webp'],dgate:['bg/cerberus_gate.webp'],dmist:['bg/cerberus_mist.webp'],dchain:['bg/cerberus_chain.webp'],
 hsky:['bg/hades_sky.webp'],hthrone:['bg/hades_throne.webp'],hmist:['bg/hades_mist.webp'],hpillar:['bg/hades_pillar.webp'],
 dirt:['ground_charon.webp'],floor:['ground_6.webp']});

const BR=.95;                                    // the stone, at the size it has in play
const roll=(x,g)=>{const m=slope(g,x),q=Math.hypot(1,m);shadow(x,g(x)+.04,BR*.95,Math.atan(m),.6);stone(x-m/q*BR,g(x)+BR/q,BR,x/BR)};
const come=(t,x0,x1,a,b)=>mix(x0,x1,1-(1-cl((t-a)/(b-a)))**2.2);          // rolls in and slows to a stop
// a figure in the dark: l 0 = black shape, 1 = full light (done with a small canvas, since iPhones ignore canvas filters)
let dk;const lit=(n,f,x,y,l,o)=>{if(l>=1)return spr(n,f,x,y,o);const i=pic(n);if(!i)return;const[,N,C,w,h]=A[n];f=Math.max(0,Math.min(N-1,Math.floor(f)));dk=dk||document.createElement('canvas');if(dk.width<w)dk.width=w;if(dk.height<h)dk.height=h;const g=dk.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,dk.width,dk.height);g.drawImage(i,f%C*w,Math.floor(f/C)*h,w,h,0,0,w,h);g.globalCompositeOperation='source-atop';g.globalAlpha=1-Math.max(0,l);g.fillStyle='#0b0707';g.fillRect(0,0,w,h);g.globalAlpha=1;
 const was=A[n],keep=pics[n].img;A[n]=[was[0],1,1,...was.slice(3)];pics[n].img=dk;try{spr(n,0,x,y,o)}finally{A[n]=was;pics[n].img=keep}};
RBlit=lit;
// a view that is never narrower than `wide` metres, so both the stone and the boss fit on squarer screens
const look=(x,y,vh,wide,xc=x)=>{const asp=W/(H-2*bar),f=asp<1.6?Math.min(2.8,1.6/asp):1,v=Math.max(vh,wide/(asp*f)),q=cl((v*f/vh-1)*3);view(mix(x,xc,q),y+(v*f-vh)*.24,v)};
const knock=(t,a)=>{if(t>0&&t<.9){const d=a*Math.exp(-t*6)*Math.min(H,W*1.2),z=1+2.2*d/Math.min(W,H);c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2+Math.sin(t*75)*d,-H/2+Math.cos(t*61)*d)}};
// the name lands like a stamp: big, then still. Rules either side are cut outward from it
// It sits over the stone, so the boss stays clear; on tall screens it sits above both
function name(t,s,sub,col='#ece0bf',up=0){if(t<0)return;const tall=H>W,mid=!tall&&W<H*1.6,z=1+.7*(1-cl(t/.15))**2,a=cl(t/.1),S=(tall?W*.125:mid?W*.072:Math.min(H*.2,W*.092))*(1-(tall?0:up)),nx=tall?W*.5:mid?W*.27:W*.30,y=bar+(H-2*bar)*((tall?.17:mid?.2:.27)-(tall?0:up));
 const r=S*4.2,g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(18,9,9,${.7*a})`);g.addColorStop(.5,`rgba(18,9,9,${.42*a})`);g.addColorStop(1,'rgba(18,9,9,0)');c.save();c.translate(nx,y+S*.3);c.scale(1.15,.5);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
 c.save();c.font=`${S}px ${FS}`;c.letterSpacing=.06*S+'px';const w=c.measureText(s).width/2;c.restore();
 c.save();c.translate(nx,y);c.scale(z,z);c.translate(-W/2,-y);words(s,y,S,a,{col,sp:.06});c.restore();
 // under the name: a line cut outward from the middle, thick to thin, with a diamond
 const e=ph(t,.12,.7),L=(w+S*.7)*e,ly=y+S*.68;if(L>2){for(const d of[-1,1])for(const[dy,h,l]of[[0,.03,1],[.085,.013,.8]]){c.beginPath();c.moveTo(nx,ly+(dy-h)*S);c.lineTo(nx+d*L*l,ly+dy*S);c.lineTo(nx,ly+(dy+h)*S);c.closePath();c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=Math.max(1,S*.05);c.stroke();c.fill()}
  c.save();c.translate(nx,ly+S*.03);c.rotate(Math.PI/4);c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=Math.max(1,S*.06);const q=S*.13;c.strokeRect(-q/2,-q/2,q,q);c.fillRect(-q/2,-q/2,q,q);c.restore()}
 c.save();c.translate(nx-W/2,0);words(sub,y+S*1.12,Math.max(16,S*.33),ph(t,.45,.95),{col:PAPER});c.restore()}
const flash=(t,col,a)=>tint(col,t>0?a*Math.exp(-t*9):0);

// ---- Charon ----
const bank=x=>x<-6?1.1-.02*(x+6):1.1-3.4*sm((x+6)/4.5)-Math.max(0,x+2.6)**2*3,RIV=1;
function rings(t,x,s=1){if(t<0||t>2.2)return;c.save();c.lineCap='round';for(let i=0;i<4;i++){const q=t-i*.22;if(q<=0)continue;const r=s*(.3+1.5*q),a=cl(1-q/1.6);if(a<=0)continue;c.globalAlpha=a*.9;for(const[l,col]of[[.1,INK],[.04,'#d9b79a']]){c.strokeStyle=col;c.lineWidth=Math.max(1,l*k);c.beginPath();c.ellipse(X(x),Y(-.05),r*k,r*.17*k,0,0,TAU);c.stroke()}}c.restore()}
function river(){const i=pic('river');if(!i)return;const z=k/56,f=Math.floor(T*6)%8,w=672*z,y=Y(0)-201*.2507*z;let x=X(-60+T*.35%12);while(x+w<0)x+=w;for(;x<W;x+=w)c.drawImage(i,f*672,0,672,201,x,y,w+1,201*z);c.fillStyle='#1c0d0f';c.fillRect(0,y+201*z-1,W,H)}
function styx(d=.0){sky('csky',.03,-.04);far('chouse',22,-9,22,.18,.5);mist('cmist',1.6,.35,.5,3)}
function boat(x,f,l,dip=0){const b=Math.sin(T*1.6)*.07-dip,r=Math.sin(T*1.1)*.012;lit('hull',0,x,b,l,{rot:r});lit(f<0?'man':'palm',f<0?T*6%8:f,x,b,l,{rot:r})}
const C1=2.7,C2=5.3,CE=9.4,CN=7.7;
SC.charon_in={name:'Charon comes',dur:CE,short:2.7,need:['stone','csky','chouse','cmist','river','splash','hull','palm','man','charon_look','charon_coins','dirt'],
beats:[[0,'scene start: black water, almost silent'],[.5,'the stone rolls to a stop at the bank'],[1.15,'oar dips, one soft splash'],[2.7,'cut to fog: near silence'],[3.25,'first coin eye lights'],[3.75,'second coin eye lights'],[4.5,'his face comes out of the fog, slowly'],[5.3,'cut to wide: the ferry glides in, wood creaks'],[6.7,'boat stops, water slaps the bank'],[7,'his hand opens for the fare'],[7.7,'name lands: Charon'],[9.4,'cut to the fight']],
shortBeats:[[0,'the ferry glides in'],[.55,'name lands: Charon'],[2.7,'cut to the fight']],
draw(t,s){
 if(s||t>=C2){const u=s?t+1.45:t-C2,n=s?t-.55:t-CN;knock(n,.012);const e=1-(1-cl(u/1.9))**2.4,x=mix(16,3.1,e);look(mix(-1.2,-1.75,cl(u/4)),3.75,mix(10.6,9.6,sm(u/3.4)),18.8,-.6);styx();boat(x,u<1.7?-1:u*9%8,1);river();rings(u%1.5,x-3.6,.9);c.save();ground(bank,'dirt');c.restore();roll(-8.3,bank);
  if(u<2.4)for(const q of[.3,1.2])if(u>q&&u<q+.7)spr('splash',(u-q)*11,x-1.9,-.1,{s:.6});mist('cmist',.6,.55,-.7,3.2);motes(30,.5,.1,'#f0b48a');vignette(.8);name(n,'Charon','Ferryman of the dead',undefined,.09)}
 else if(t<C1){look(mix(-3.2,-2.2,sm(t/C1)),2.7,mix(9.2,8.4,sm(t/C1)),17);styx();
  // whoever rows out there is not seen yet: only the water shows it
  const ox=2.6;river();if(t>1.1&&t<1.76)spr('splash',(t-1.1)*12,ox,-.08,{s:.62});rings(t-1.12,ox,1);ground(bank,'dirt');roll(come(t,-14.5,-8.3,0,1.5),bank);mist('cmist',.6,.6,-.6,3.4);mist('cmist',2.6,.25,.8,3);mul('#6b4a52',.6);vignette(.95)}
 else{const u=t-C1,l=ph(u,1.7,2.55),z=mix(4.1,3.3,sm(u/2.6)),bx=.79,by=1.95;view(bx-.1,by-.15,z);sky('csky',0,-.1,1.5);tint('#1a0c0e',mix(.93,.55,l));mist('cmist',by+.5,.10+.1*l,.35,3.2);const sc=1+.05*u,ox=bx*(1-sc),oy=by*(1-sc);if(l>0)lit('charon_look',0,ox,oy,l,{s:sc});
  const a1=ph(u,.55,.75),a2=ph(u,1.05,1.25),fl=.9+.1*Math.sin(T*9);c.save();c.beginPath();const m=X(bx);if(a1<1||a2<1){if(a1>0)c.rect(0,0,m,H);if(a2>0)c.rect(m,0,W,H);c.clip()}if(a1>0)spr('charon_coins',0,ox,oy,{s:sc,a:Math.max(a1*(a2>0?1:1),a2)});c.restore();for(const[a,x,y]of[[a1,.62,1.93],[a2,.96,1.96]])glow(x*sc+ox,y*sc+oy,.62,'rgba(255,150,40,.6)',a*fl*(1-.45*l));mist('cmist',by-1.1,.35*(1-l*.5),-.5,2.4);motes(18,.4,.1,'#f0b48a');vignette(.95)}
 if(!s){dip(t,C1,.16);dip(t,C2,.10);tint('#120a0a',1-ph(t,0,.7))}else tint('#120a0a',1-cl(t/.18));c.setTransform(1,0,0,1,0,0);bars(1-ph(t,(s?2.7:CE)-.3,s?2.7:CE))}};

// ---- Cerberus ----
const lane=x=>.12*Math.sin(x*.3)+.05*Math.sin(x*.9),HN=['far','middle','near'];
const RUNJ=[[-.45,3.705,-.721,4.061,-.69,4.106],[-.489,3.633,-.775,3.983,-.746,4.038],[-.533,3.539,-.836,3.882,-.81,3.948],[-.571,3.45,-.888,3.786,-.865,3.862],[-.595,3.39,-.919,3.721,-.897,3.802],[-.598,3.375,-.922,3.706,-.9,3.787],[-.581,3.409,-.897,3.745,-.873,3.82],[-.547,3.483,-.847,3.826,-.82,3.891],[-.502,3.576,-.786,3.927,-.756,3.981],[-.46,3.663,-.729,4.02,-.697,4.064],[-.432,3.722,-.694,4.081,-.661,4.12],[-.429,3.737,-.691,4.096,-.658,4.136]],
 STJ=[-.494,3.226,-.812,3.56,-.789,3.637],BRJ=[-.425,2.513,-.792,2.816,-.783,2.926],EYE={near:[-1.72,.61],middle:[-1.35,1.83],far:[-2.62,1.21]};
// heads(name) gives [sheet, frame, turn, brightness, push forward]
function hound(body,f,j,x,y,heads,l=1){for(const h of HN){const q=h=='near'?0:h=='middle'?2:4,[n,hf,r=0,hl=l,p=0]=heads(h);if(h=='near')lit(body,f,x,y,l);lit(n,hf,x+j[q]-p,y+j[q+1],hl,{rot:r})}}
// links from the wall to his collar: slack hangs, taut is straight and shivers
function chain(x0,y0,x1,y1,slack,col1='#8f8a6a'){const n=26,p=q=>[mix(x0,x1,q),mix(y0,y1,q)-slack*4*q*(1-q)];c.save();for(let i=0;i<n;i++){const[a,b]=p(i/n),[d,e]=p((i+1)/n),an=Math.atan2(-(e-b),d-a),L=Math.hypot(d-a,e-b)*k*.68;c.save();c.translate(X((a+d)/2),Y((b+e)/2));c.rotate(an);const hh=i%2?.05*k:.13*k;for(const[w,col]of[[.13,INK],[.06,col1]]){c.strokeStyle=col;c.lineWidth=w*k;c.beginPath();c.ellipse(0,0,L,hh,0,0,TAU);c.stroke()}c.restore()}c.restore()}
function yard(){sky('dsky',.03,-.03);far('dgate',7,-5,17,.5,.95);mist('dmist',1.4,.4,.5,3)}
const D1=2.5,D2=5.1,D3=7,DE=10,DN=8.05;
SC.cerberus_in={name:'Cerberus wakes',dur:DE,short:2.7,need:['stone','dsky','dgate','dmist','dirt','dog_body','dog_near','dog_middle','dog_far','dog_near_eye','dog_middle_eye','dog_far_eye','dog_run','dog_brace','dog_roar','snap_near','snap_middle','snap_far'],
beats:[[0,'scene start: a great shut gate, dripping cave'],[.3,'the stone rolls in and slows'],[1.4,'chain scrapes in the dark'],[1.8,'the stone stops'],[2.5,'cut to black: slow breathing, near silence'],[3,'first eye opens'],[3.6,'second eye opens'],[4.2,'third eye opens'],[5.1,'light creeps in: low growl'],[5.5,'near head snarls'],[6,'middle head snarls'],[6.45,'far head snarls'],[7,'cut to wide: he charges, heavy paws'],[7.62,'chain snaps taut, all three jaws shut'],[8.05,'name lands: Cerberus'],[8.75,'all three heads roar'],[10,'cut to the fight']],
shortBeats:[[0,'he charges'],[.32,'chain snaps taut, all three jaws shut'],[.6,'name lands: Cerberus'],[1.45,'all three heads roar'],[2.7,'cut to the fight']],
draw(t,s){
 if(s||t>=D3){const u=s?t+.3:t-D3,e=s?.6:DN-D3,hit=.62,h=u-hit,n=u-(s?.9:e),x=u<hit?mix(16,4.6,cl(u/hit)):4.6+.5*Math.exp(-h*7)*Math.sin(h*22)*-1+.55*ph(h,.05,.5);knock(h,.022);knock(n,.01);knock(h-1.15,.012);look(mix(-1,-1,cl(u/3)),mix(2.7,3.75,sm(u/1.6)),mix(9.6,10.4,sm(u/1.7)),23.4,1);yard();ground(lane,'dirt');roll(-8.3-.35*ph(h,-.05,.25),lane);shadow(x+1.8,.1,4.6,0,.65);
  const run=u<hit,f=run?(u/hit*9+4)%12|0:(T*8)%8|0,j=run?RUNJ[f]:BRJ,cx0=x+j[0]+.7,cy0=lane(4)+j[1]+.25+(run?0:1.0*ph(h,1.0,1.25)*(1-ph(h,1.85,2.1)));chain(19,3.2,cx0,cy0,run?mix(2.6,.2,u/hit):.05*Math.sin(h*60)*Math.exp(-h*5)+.25*ph(h,.2,.7));
  if(h>.62)lit('dog_roar',Math.min(11,(h-.62)/1.5*11.9),x,lane(4)-.02,1);else hound(run?'dog_run':'dog_brace',run?f*2:f,j,x,lane(4)-.02,q=>{const o={near:0,middle:.05,far:.02}[q],a=(u-hit+.32-o)*16;return a<0?['dog_'+q,(T*8+3)%8]:a<11.9?['snap_'+q,a]:['dog_'+q,(T*9+(q=='near'?0:q=='far'?3:5))%8,.05*Math.sin(T*5+o*60)]});
  puffs(h,x-1.2,lane(x),9,-1,3,.5,'#a9a878');puffs(h-.03,x+3.6,lane(x),7,-1,6,.5,'#a9a878');GR=lane;chips(h,x-1,.1,10,-2.5,3,4,.1);mist('dmist',.4,.45,-.6,2.6);motes(30,.5,.1,'#dfe0a0');vignette(.8);name(n,'Cerberus','Guard dog of the Underworld')}
 else if(t<D1){look(mix(-3,-1.6,sm(t/D1)),mix(3.3,3.6,sm(t/D1)),mix(11.5,10,sm(t/D1)),19);yard();ground(lane,'dirt');chain(19,1.2,6.5,.35+.12*Math.sin(Math.max(0,t-1.4)*9)*cl(2.4-t),.6,'#5e5b45');roll(come(t,-15,-8.3,0,1.8),lane);mist('dmist',.4,.5,-.5,2.8);motes(24,.4,.1,'#dfe0a0');mul('#4c5238',.55);vignette(1)}
 else{const u=t-D1,l=ph(u,2.5,3.4),z=mix(6.6,5.6,sm(u/4.5));view(-1.6,4.15,z);sky('dsky',0,-.1,1.4);ground(()=>-.02,'dirt');tint('#0d0f08',mix(.96,.45,l));const y=0,jit=q=>q>0&&q<.6?Math.sin(q/.6*Math.PI):0,on={near:.5,middle:1.1,far:1.7},sn={near:3,middle:3.5,far:3.95};
  const hd=q=>{const a=jit(u-sn[q]);return['dog_'+q,u<2.5?0:(T*(a>0?16:7))%8,-.10*a,mix(l*.8,1,a*l),.55*a]};if(l>0)hound('dog_body',(T*4)%4,STJ,0,y,hd,l*.8);
  const br=Math.sin(u*2.2)*.02;for(const q of HN){const a=ph(u,on[q],on[q]+.12)*(1-ph(u,2.5,2.62));if(a>0){const i=q=='near'?0:q=='middle'?2:4,x=STJ[i],yy=STJ[i+1]+br;c.save();c.translate(0,Y(yy+EYE[q][1]));c.scale(1,a);c.translate(0,-Y(yy+EYE[q][1]));spr('dog_'+q+'_eye',0,x,yy,{s:1});c.restore()}const g=ph(u,on[q],on[q]+.2)*(1-.55*l),i=q=='near'?0:q=='middle'?2:4;glow(STJ[i]+EYE[q][0]-(jit(u-sn[q])*.55),STJ[i+1]+EYE[q][1],.75,'rgba(255,96,24,.75)',g)}
  mist('dmist',1.6,.12+.25*l,-.4,3);vignette(.95)}
 if(!s){dip(t,D1,.16);dip(t,D3,.08);tint('#120a0a',1-ph(t,0,.7))}else tint('#120a0a',1-cl(t/.12));c.setTransform(1,0,0,1,0,0);bars(1-ph(t,(s?2.7:DE)-.3,s?2.7:DE))}};

// ---- Hades ----
const flag=()=>0;
function hall(g=1){sky('hsky',.03,-.02);far('hthrone',9,-3.4,17,.45,.95*g);for(const x of[-15,-3.5,22])far('hpillar',x,-3,5.2,.6,.9);mist('hmist',1.2,.4,.4,3)}
function shock(t,x,y){if(t<0||t>1.3)return;for(let i=0;i<4;i++){const q=t-i*.07;if(q<=0)continue;const r=26*(1-Math.exp(-q*2.6)),a=cl(1-q/1);if(a<=0)continue;c.save();c.globalAlpha=a*(i?.55:1);for(const[w,col]of[[.34,'#0c2217'],[.15,'#7ff0ac']]){c.strokeStyle=col;c.lineWidth=Math.max(1,w*k*(1-i*.2));c.beginPath();c.ellipse(X(x),Y(y),r*k,r*k*.13,0,0,TAU);c.stroke()}c.restore()}
 c.save();c.lineCap='round';for(let i=0;i<14;i++){const a=(i+.5)/14*Math.PI,r0=(1-Math.exp(-t*5))*(3+3*hs(i,3)),L=1.6*cl(1-t/.5);if(L<=0)break;for(const[w,col]of[[.2,'#0c2217'],[.09,'#a8ffc8']]){c.strokeStyle=col;c.lineWidth=w*k;c.beginPath();c.moveTo(X(x+Math.cos(a)*r0),Y(y+Math.sin(a)*r0*.8));c.lineTo(X(x+Math.cos(a)*(r0+L)),Y(y+Math.sin(a)*(r0+L)*.8));c.stroke()}}c.restore();glow(x,y+.5,9,'rgba(90,240,150,.55)',cl(1-t/.9))}
const H1=2.6,H2=6.1,HE=10,HS=7.05,HN2=8;
const hv=u=>u<1.55?12:u<1.75?11:u<1.95?10:u<2.35?9:Math.max(0,8-(u-2.35)*9);
SC.hades_in={name:'Hades appears',dur:HE,short:2.7,need:['stone','hsky','hthrone','hmist','hpillar','floor','hades_big','hades_fire','hthr'],
beats:[[0,'scene start: a huge still hall'],[.3,'the stone rolls in, loud on the marble'],[1.8,'the stone stops: the echo dies'],[2.6,'cut to dark: near silence'],[3.5,'green fire lights inside a helm'],[4.55,'the iron helm shows'],[4.95,'he forms out of the dark, a rush of air'],[6.1,'cut to wide: he lifts the staff'],[7.05,'the staff strikes the floor: green shock through the hall'],[8,'name lands: Hades'],[10,'cut to the fight']],
shortBeats:[[0,'he lifts the staff'],[.3,'the staff strikes the floor'],[.65,'name lands: Hades'],[2.7,'cut to the fight']],
draw(t,s){
 if(s||t>=H2){const u=s?t+HS-H2-.3:t-H2,h=u-(HS-H2),n=u-(s?HS-H2+.35:HN2-H2),x=5.6;knock(h,.024);knock(n,.01);look(mix(-1,-1.2,cl(u/4)),4.0,mix(11.2,10,sm(u/3.6)),19.8,0);hall();ground(flag,'floor','rgba(8,18,16,');
  const push=ph(h,.0,.35);roll(-8.3-.4*push,flag);shadow(x,.05,3,0,.7);const f=h<-.5?mix(0,3,ph(h,-.95,-.5)):h<-.13?4:h<0?5:h<.95?6.5+cl(h*3)*1.4:h<1.35?mix(9,12.9,(h-.95)/.4):-1;
  if(f>=0)spr('hthr',f,x,0);else spr('hades_big',(T*4)%5,x,0);shock(h,x-3.2,.05);GR=()=>0;chips(h,x-3.2,.1,12,-1,4,6,.12);flash(h,'#baffd2',.35);glow(x-.35,f>=0&&h<.95?4.4:5.8,2.2,'rgba(70,230,130,.28)',.8);mist('hmist',.4,.4,-.5,2.6);motes(34,.55,.16,'#9ff0bd');vignette(.85);name(n,'Hades','He wants his boulder back')}
 else if(t<H1){look(mix(-3,-1.2,sm(t/H1)),mix(3.8,4.2,sm(t/H1)),mix(12,10.6,sm(t/H1)),19);hall();ground(flag,'floor','rgba(8,18,16,');roll(come(t,-15,-8.3,0,1.8),flag);mist('hmist',.4,.45,-.5,2.6);motes(30,.5,.12,'#9ff0bd');mul('#5a6a66',.5);vignette(.95)}
 else{const u=t-H1,e=ph(u,2.2,3.4),f=0;view(mix(-.35,-.5,e),mix(5.6,4.2,e),mix(3.7,10.4,e));hall(1);tint('#050a09',mix(.97,.35,ph(u,1.7,3.1)));if(e>.2){c.save();c.globalAlpha=e;ground(flag,'floor','rgba(8,18,16,');c.restore()}
  const a=ph(u,.9,1.15)*(1+.0),fl=.85+.15*Math.sin(T*11)*Math.sin(T*3.7),w=1-ph(u,2.2,3);if(a*w>0)spr('hades_fire',0,0,0,{a:a*w*fl});const l=ph(u,1.75,3.1);if(l>0)lit('hades_big',0,0,0,l,{a:ph(u,1.7,2)});glow(-.38,5.75,1.5+.6*e,'rgba(70,235,130,.6)',a*fl*(1-.5*e));
  for(let i=0;i<9;i++)puffs((u-2-i*.09)*1.15,(i%2?1:-1)*(.9+.32*i),.1,3,i%2?1:-1,i,.62,'#1d3029');
  mist('hmist',1,.2+.25*e,-.5,3);motes(20,.6,.2,'#9ff0bd');vignette(.95)}
 if(!s){dip(t,H1,.16);dip(t,H2,.06);tint('#120a0a',1-ph(t,0,.7))}else tint('#120a0a',1-cl(t/.12));c.setTransform(1,0,0,1,0,0);bars(1-ph(t,(s?2.7:HE)-.3,s?2.7:HE))}};
})();
(()=>{// ---- ending: his fire goes out, the door gives, and there is a sky
const R=1.7,BIG=true;
Object.assign(A,{hdown:['cut/helm.webp',6,6,321,306,1.095,0.9461,149.5],hsky:['bg/hades_sky.webp'],hpil:['bg/hades_pillar.webp'],hmist:['bg/hades_mist.webp'],hsoil:['ground_6.webp'],
 wsky:['cut/dawn_sky.webp'],zap:['fight_bolt.webp'],dsea:['cut/dawn_sea.webp'],dhill:['cut/dawn_hills.webp'],olym:['cut/olympus.webp'],storm:['cut/storm_cloud.webp'],frame:['cut/exit_frame.webp'],leaf:['cut/exit_leaf.webp'],cavem:['cut/cave_mouth.webp']});
if(BIG)A.face=['cut/face.webp',7,4,500,500,.5,.5,1,230.3];
const OLD={16:2,17:5,18:4,19:9,20:10,21:9,22:4,23:13,0:0,1:1},face=n=>BIG?{sheet:'face',f:[16,17,18,19,20,22,23].indexOf(n)}:{f:OLD[n]??n};
const at=(n,x,y,w,o={})=>{const i=pic(n);if(!i)return;const z=w*k/i.width,h=i.height*z;c.save();c.translate(X(x),Y(y));if(o.flip)c.scale(-1,1);if(o.a!=null)c.globalAlpha=o.a;c.drawImage(i,-(o.px??.5)*w*k,-(o.py??1)*h,w*k*(o.sx??1),h);c.restore()};
const flash=(u,a)=>u<0?0:a*Math.exp(-u*6);
// the hall
const DX=11.5,DW=9.2,DR=DW*250/900;
function door(o){const a=o*1.32,w=Math.cos(a),x0=DX-DR,y1=DW*(1200-470)/900,g=DR*(1-w);
 c.save();c.beginPath();c.arc(X(DX),Y(y1),DR*k,Math.PI,0);c.lineTo(X(DX+DR),Y(0));c.lineTo(X(DX-DR),Y(0));c.closePath();c.fillStyle='#0b1013';c.fill();
 if(o>0){c.clip();c.fillStyle='#fff3d2';c.fillRect(X(DX-g),0,2*g*k,H);}c.restore();
 const i=pic('leaf');if(i)for(const s of[1,-1]){c.save();c.translate(X(DX-s*DR),Y(0));c.scale(s,1);const h=DR*980/250*k;c.drawImage(i,0,-h,DR*w*k,h);c.fillStyle=`rgba(8,12,16,${.55*o})`;c.restore()}
 at('frame',DX,0,DW)}
function beam(o){if(o<=0)return;const g=DR*(1-Math.cos(o*1.32));c.save();c.globalCompositeOperation='lighter';for(const[z,al]of[[1,.20],[2.1,.10]]){const q=c.createLinearGradient(X(DX),0,X(DX-24),0);q.addColorStop(0,`rgba(255,228,170,${al*sm(o*3)})`);q.addColorStop(1,'rgba(255,228,170,0)');c.fillStyle=q;c.beginPath();c.moveTo(X(DX-g*z),Y(DW*1.1));c.lineTo(X(DX+g),Y(DW*1.1));c.lineTo(X(DX+g),Y(0));c.lineTo(X(DX-20),Y(-7-3*z));c.lineTo(X(DX-26-6*z),Y(-1));c.closePath();c.fill()}c.restore()}
const floor=x=>0;
function hall(){sky('hsky',.04);for(const x of[-21,-10,1.5,21])far('hpil',x*.9,-2.6,5.2,.62,.9)}
const rolls=(x,y,g=0)=>stone(x,y,R,g/R);
// where the stone is in the hall
const past=t=>{const u=Math.max(0,t-5.5);return -8+(u<2?.62*u*u:2.48+2.48*(u-2)+1.62*(u-2)**2)};
// outside
function plate(hz,fx,z0=1){const sk=pic('wsky'),se=pic('dsea'),hi=pic('dhill');if(!sk||!se)return;const yh=H*hz,z=Math.max(W/2400,yh/640,H/1100)*z0,x0=cl(W*fx-1500*z,W-2400*z,0);c.fillStyle='#46605f';c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);c.drawImage(sk,x0,yh-655*z,2400*z,1000*z);c.drawImage(se,x0,yh,2400*z,420*z*1.25);if(hi)c.drawImage(hi,x0,yh-392*z,2400*z,420*z);
 // light on the water comes and goes
 c.fillStyle='#fff4cf';for(let j=0;j<46;j++){const a=hs(j,3),d=.04+a*.5,b=Math.sin(T*(1.2+hs(j,5)*1.6)+j*2.1);if(b<.2)continue;const w=(6+60*d)*z*b;c.globalAlpha=.7*b;c.fillRect(x0+1500*z+(hs(j,1)-.5)*(170+900*d)*z-w/2,yh+d*400*z,w,Math.max(1,(1.2+3*d)*z))}c.globalAlpha=1;return[x0+1500*z,yh-0*z]}
let edge=9;const cliff=x=>x<9||x<edge?.16*Math.sin(x*.5)*sm((x+7)/6):.16*Math.sin(4.5)-Math.max(0,x-9)*.10-(x>12.5?(x-12.5)**2*1.5:0);
function grass(x0,x1,seed=0){for(let j=Math.floor(x0/.17);j*.17<x1;j++){const x=(j+hs(j,seed+1))*.17;if(x<-4.6)continue;const y=cliff(x);if(x>12.6&&edge<99)break;const h=.16+.42*hs(j,seed+2)**2,b=.13*Math.sin(T*1.7+x*.9)+(hs(j,seed+3)-.35)*.22;c.lineCap='round';for(const[w,s]of[[.085,INK],[.04,hs(j,4)>.5?'#a3a45c':'#7f8a4e']]){c.strokeStyle=s;c.lineWidth=w*k;c.beginPath();c.moveTo(X(x),Y(y-.05));c.quadraticCurveTo(X(x+b*.3),Y(y+h*.6),X(x+b),Y(y+h));c.stroke()}
  if(hs(j,seed+9)>.955){const q=X(x+b),r=Y(y+h);for(const[w,s]of[[.105,INK],[.075,'#ece0bf']]){c.fillStyle=s;c.beginPath();for(let p=0;p<5;p++){const a=p/5*TAU+j;c.moveTo(q,r);c.arc(q+Math.cos(a)*.075*k,r+Math.sin(a)*.075*k,w*.72*k,0,TAU)}c.fill()}c.fillStyle='#d99a3a';c.beginPath();c.arc(q,r,.05*k,0,TAU);c.fill()}}c.lineCap='butt'}
function bird(x,y,s,f){c.strokeStyle='#4a3a36';c.lineWidth=Math.max(1,s*.13);c.beginPath();const w=Math.sin(T*5+f)*.5;c.moveTo(x-s,y-s*w);c.quadraticCurveTo(x-s*.4,y-s*(.45+w*.3),x,y);c.quadraticCurveTo(x+s*.4,y-s*(.45+w*.3),x+s,y-s*w);c.stroke()}
const land=()=>{ground(cliff,'soil','rgba(44,42,22,');c.save();c.globalCompositeOperation='soft-light';c.restore()};
const outX=t=>{const u=t-E4;return u<0?-13:-13+17*(1-Math.exp(-u*.62))};
// below, once more
const crown=x=>-.30*(Math.sqrt(x*x+9)-3);
// the etched bolt lies on its side in the sheet (4 of 360 x 160, root at the left); it is turned to strike down
function bolt(x,y,len,seed,a){const i=pic('zap');if(a<=.02||!i)return;const z=len/210;c.save();c.globalAlpha=cl(a*1.4);c.translate(x,y);c.rotate(1.25+.3*hs(seed,2));if(seed%2)c.scale(1,-1);c.drawImage(i,seed%4*360,0,360,160,-15*z,-70*z,360*z,160*z);c.restore()}
const E2=5.6,E3=10.2,E4=14,E5=18.6,E6=23.6,E7=26.8,E8=28,E9=31,EE=34;
RBflash=flash;RBbolt=bolt;
SC.ending={name:'Ending',dur:EE,need:['stone','zap','face','lookBig','soil','hdown','hsky','hpil','hmist','hsoil','wsky','dsea','dhill','olym','storm','frame','leaf','cavem','sky1','sleep','mist'],
beats:[[0,'scene start: the hall, green fire guttering'],[.55,'the empty helm rolls onto its side: iron on stone'],[2.1,'the fire in the helm goes out: near silence'],[3.2,'a deep crack: the great door gives'],[3.5,'great gate opens slowly, stone on stone'],[4.2,'daylight falls across the hall'],[5.5,'the stone starts to roll'],[8.2,'rolling past the empty helm'],[9.3,'rolling into the doorway'],
 [10.2,'cut to a dark ramp: rolling uphill, echoing'],[12.4,'light grows, music swells'],[13.6,'white: everything drops away for a moment'],
 [14.2,'outside: dawn, wind and birds'],[14.6,'rolls out onto grass'],[17.4,'comes to rest'],[18.6,'cut to close on its face'],[19,'squints'],[20,'eyes open wide'],[21.3,'looks up'],[22.3,'small happy sigh, smile'],
 [23.6,'cut below: the empty hill, quiet'],[24.4,'a ray of light comes down on Sisyphus'],[25.4,'he looks up, soft chuckle'],
 [26.8,'cut back: eyes closed in the sun'],[27.4,'far thunder: eyes open'],[28,'cut to Olympus under a storm: low rumble'],[28.9,'lightning'],[30.1,'second lightning, louder'],
 [31,'cut back: brows down, a grin'],[32.3,'it rolls on, fast'],[33.4,'white, then the results']],
draw(t){
 if(t<E3){const up=H>W,x=past(t)+(up?1.8*(1-ph(t,6.2,9.6)):0),o=.10*ph(t,3.2,3.5)+.9*ph(t,3.9,7.6),f=ph(t,6.2,9.6),p=ph(t,2.6,4.6);const vx=mix(mix(up?-.55:-.2,up?1.5:2.0,p),9.6,f),vy=mix(mix(1.35,4.7,p),4,f),vh=mix(mix(4.4,13.6,p),9.6,f);view(vx,vy,vh);if(up){const d=(16-X(x-R))/k;if(d>0)view(cx-d*p,vy,vh)}shake(t-3.2,.10);hall();door(o);tint('#05080a',.42*(1-o));ground(floor,'hsoil','rgba(8,12,16,');
  mist('hmist',.5,.35,.3,3);const hf=t<.55?0:t<1.35?(t-.55)/.8*2.99:t<2.1?3:t<2.6?4:5,fire=t<2.1?(.75+.25*Math.sin(t*31)*Math.sin(t*17))*(1-ph(t,.6,2.1)*.6):Math.max(0,.3-(t-2.1)*.6);shadow(-.72,0,.9,0,.6);spr('hdown',hf,0,-.04);glow(-.80,.55,1.6,'rgba(70,235,140,1)',fire*.6);
  beam(o);shadow(x,.04,1.7,0,.6);rolls(x,R,x+8);for(let j=0;j<5;j++)puffs(t-5.8-j*.42,past(5.8+j*.42)-.7,0,4,-1,j+3,.4,'#7f8f92');chips(t-3.2,DX-.4,8,12,-.5,1,4,.14);
  if(o>0){c.save();c.globalCompositeOperation='lighter';c.strokeStyle=`rgba(255,226,160,${.55*sm(o*2)})`;c.lineWidth=.12*k;c.beginPath();c.moveTo(X(DX+3),Y(.03));c.lineTo(X(DX-6-20*o),Y(.03));c.stroke();c.restore()}
  motes(40,.3+.5*o,.12,'#ffe9bd');tint('#ffe2a6',.10*o);vignette(.85-.3*o);tint('#120a0a',1-ph(t,0,.9));tint('#fff3d6',.4*ph(t,9.7,E3))}
 else if(t<E4){const u=t-E3,g=x=>.36*x,x=-6+1.5*u+.62*u*u,a=Math.atan(.36);view(x+2.2,g(x)+2.0,mix(12,8.4,sm(u/3.6)));const lx=16,L=ph(u,.2,3.4);c.fillStyle='#0c0b0f';c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);
  const px=W*mix(.92,.66,L),py=H*mix(.10,.32,L),r=H*mix(.22,1.5,L*L),q=c.createRadialGradient(px,py,0,px,py,r*1.6);q.addColorStop(0,'#fffaf0');q.addColorStop(.28,'#ffeec4');q.addColorStop(.55,'rgba(214,150,86,.75)');q.addColorStop(1,'rgba(20,14,18,0)');c.fillStyle=q;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);
  // engraved rays, and the roof of the tunnel closing in
  c.save();c.translate(px,py);c.fillStyle='rgba(20,12,14,.8)';for(let j=0;j<70;j++){const b=j/70*TAU+.02*Math.sin(j*5),w=.010+.014*hs(j,2);const z=H*2.2;c.beginPath();c.moveTo(Math.cos(b)*r*.55,Math.sin(b)*r*.55);c.lineTo(Math.cos(b-w)*z,Math.sin(b-w)*z);c.lineTo(Math.cos(b+w)*z,Math.sin(b+w)*z);c.fill()}c.restore();
  const roof=z=>g(z)+6.4+.7*Math.sin(z*1.3)+.5*Math.sin(z*3.1+1);c.beginPath();c.moveTo(-9,-9);for(let s=-9;s<W+20;s+=Math.max(3,W/160)){const z=cx+(s-W/2)/k;c.lineTo(s,Y(roof(z)-1.2*hs(Math.floor(z*2.2),6)))}c.lineTo(W+20,-9);c.closePath();c.fillStyle='#0d0a0d';c.fill();c.strokeStyle=`rgba(255,226,170,${.35*L+.08})`;c.lineWidth=Math.max(1,.04*k);c.stroke();
  ground(g,'hsoil','rgba(10,8,12,');const sx=x-Math.sin(a)*R,sy=g(x)+Math.cos(a)*R;shadow(x-1,g(x-1)+.05,2,a,.7);rolls(sx,sy,x);for(let j=0;j<9;j++){const v=.3+j*.4,xx=-6+1.5*v+.62*v*v;puffs(u-v,xx-.7,g(xx-.7),3,-1,j,.4,'#8d7b6a',g)}
  // the stone is dark against the light, then the light wins
  c.save();c.globalAlpha=.55*(1-L);c.fillStyle='#120b0d';c.beginPath();c.arc(X(sx),Y(sy),R*.95*k,0,TAU);c.fill();c.restore();motes(40,.7,.3);vignette(.8*(1-L));tint('#fff3d6',cl(1-u/.35)*.4);tint('#fff3d6',ph(u,2.7,3.6))}
 else if(t<E5){edge=9;const u=t-E4,x=outX(t),e=ph(u,.2,4.4);view(mix(-3.6,2.8,e),mix(3.4,3.1,e),mix(15,11.5,e));plate(.56-.02*e,mix(.74,.70,e),1.02+.05*e);for(let j=0;j<5;j++)bird(W*(.30+.035*u+j*.045+.02*hs(j,2)),H*(.30-.02*u+.03*((j*7)%3)),H*.016,j*1.7);
  if(X(-23.3)>-W*.05)at('cavem',-38.27,-.1,23,{px:845/1300,flip:1});at('cavem',-8.4,-.1,23,{px:845/1300}); // the cliff goes on past its picture on very wide screens
  land();grass(cx-W/2/k-1,13);const y=cliff(x)+R;shadow(x-.4,cliff(x),2.2,0,.55);rolls(x,y,x+13);const d=cl((-6.5-x)/3);if(d>0){c.save();c.globalAlpha=d*.9;c.fillStyle='#180f11';c.beginPath();c.arc(X(x),Y(y),R*1.03*k,0,TAU);c.fill();c.restore()}for(let j=0;j<6;j++){const v=.5+j*.4,xx=outX(E4+v);puffs(u-v,xx-.8,cliff(xx),3,-1,j,.35,'#d9c79c')}
  tint('#ffdf9e',.08);vignette(.32);cap(t,E4+1.3,E5-.2,'The boulder was finally free');tint('#fff3d6',1-ph(u,.1,1.5))}
 else if(t<E6||t>=E7&&t<E8||t>=E9){edge=99;const s2=t>=E7,s3=t>=E9,u=t-(s3?E9:s2?E7:E5),go=s3?Math.max(0,u-1.25):0,x=4+go*go*7.5,y=cliff(4)+R;view(mix(4.35,4.55,sm(u/5)),R+mix(.35,.55,sm(u/5)),s3?mix(5,6.6,ph(u,1,2.4)):mix(5.8,4.9,sm(u/5)));plate(.60,s3?.86:.80,1.5);land();const F=s3?(u<1.5?face(u<.35?22:23):null):s2?(u<.62?face(20):face(22)):u<.35?face(20):u<1.35?face(16):u<2.65?face(17):u<3.6?face(18):face(19);
  const L=s3?.05*ph(u,.3,.7)-.10*ph(u,.8,1.15)+.1*ph(u,1.15,1.3):s2?-.05*ph(u,.6,.75):.05*(1-ph(u,1.2,1.7))-.07*ph(u,2.6,3.2);shadow(x-.3,cliff(4),2.1,0,.5);const br=.010*Math.sin(t*2.2);const fo=s3?1-ph(u,1.33,1.5):1;if(!F||fo<1)rolls(x,cliff(x)+R,go*go*7.5);if(F&&fo>0){c.save();c.globalAlpha=fo;stone(x,y+br,R,0,F,L);c.restore()}if(s3)for(let j=0;j<4;j++){const v=1.32+j*.16,xx=4+(v-1.25)**2*7.5;puffs((u-v)*1.7,xx-.9,cliff(xx-.9)-.3,3,-1,j+3,.3,'#d9c79c',cliff)};grass(cx-W/2/k-1,cx+W/2/k+1,2);
  motes(24,.7,.1,'#fff3cf');if(!s2)tint('#fff0c4',.35*(1-ph(u,0,1.6)));tint('#ffdf9e',.10);if(s2&&!s3)tint('#5a6478',.16*ph(u,.6,.8));vignette(.3);if(s3){streaks(ph(go,.3,.9)*.6);tint('#fff3d6',ph(u,2.35,2.95))}}
 else if(t<E7){const u=t-E6;view(mix(-.1,.25,sm(u/3.2)),1.0,mix(5.2,4.3,sm(u/3.2)));sky('sky1',.03);far('sleep',-9,-9,30,.16,.5);mist('mist',-1.5,.5,.25,5);const o=ph(u,.7,1.7);ground(crown);
  for(const[w,a]of[[1.5,.30],[2.9,.16]]){const q=c.createLinearGradient(0,0,0,Y(0));q.addColorStop(0,`rgba(255,240,205,${a*o*1.5})`);q.addColorStop(1,`rgba(255,240,205,${a*o*.55})`);c.save();c.globalCompositeOperation='lighter';c.fillStyle=q;c.beginPath();c.moveTo(X(3.2-w*.35),0);c.lineTo(X(3.2+w*.35),0);c.lineTo(X(.2+w),Y(crown(.2)-.1));c.lineTo(X(.2-w),Y(crown(-.2)-.1));c.fill();c.restore()}
  const n='lookBig';shadow(.1,crown(0)+.03,1.3,0,.6);spr(n,1+4.4*ph(t,E4+.75,E4+1.7),0,crown(0)+.03);mul('#b7a4b8',.62*(1-.75*o));motes(40,.3+.6*o);vignette(.85-.25*o)}
 else{const u=t-E8;view(0,0,10);const e=sm(u/3);const hz=.80,z=mix(1.06,1.16,e);plate(hz,1.2,Math.max(1,1.18*W/1500/Math.max(W/2400,H*hz/640,H/1100))*z);tint('#4d5a70',.42);const w=Math.min(W*.92,H*1.15)*z,ox=W*.5-w*.5,oy=H*(hz+.012)-w*.6667;const m=pic('olym'),s=pic('storm');c.globalAlpha=.96;if(m)c.drawImage(m,ox,oy,w,w*.6667);c.globalAlpha=1;
  const f=Math.max(flash(u-.9,1),flash(u-1.06,.8),flash(u-2.1,1.2),flash(u-2.3,.8));if(s){const a=w*1.18;c.globalAlpha=.9;c.drawImage(s,ox-w*.34-w*.02*u,oy-w*.10,a,a*.413);c.globalAlpha=1;c.drawImage(s,ox+w*.10+w*.025*u,oy-w*.21,a*.95,a*.95*.413);}
  bolt(ox+w*.40,oy+w*.17,w*.22,3,flash(u-.9,1.6));bolt(ox+w*.42,oy+w*.24,w*.11,5,flash(u-.92,1.4));bolt(ox+w*.66,oy+w*.24,w*.13,11,flash(u-2.12,1.6));bolt(ox+w*.64,oy+w*.16,w*.27,8,flash(u-2.1,1.8));tint('#eef0ff',cl(f)*.32);
  const v=c.createLinearGradient(0,H*.7,0,H);v.addColorStop(0,'rgba(24,22,34,0)');v.addColorStop(1,'rgba(24,22,34,.6)');c.fillStyle=v;c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);vignette(.6);cap(t,E8+.7,E9-.1,'But now Zeus wants it too')}
 for(const a of[E6])dip(t,a,.28);bars(1-ph(t,EE-.9,EE-.3))}};
})();
return SC}
const SC=RBSCENES();
const LATE=25; // most seconds a scene waits for its pictures
const RBScenes=window.RBScenes={base:'',list:Object.entries(SC).map(([id,s])=>({id,name:s.name,seconds:s.dur,short:s.short||null,pictures:s.need.map(n=>A[n][0])})),
 beats:(id,short)=>(short&&SC[id].shortBeats||SC[id].beats),
 load:id=>{held.add(id);return Promise.all(SC[id].need.map(load))},
 // give a finished scene's pictures back. A picture that another loaded, loading or playing scene also uses stays. load(id) fetches them again
 release(id){if(!SC[id])return 0;held.delete(id);const keep=new Set([...held].flatMap(h=>SC[h].need));let k=0;for(const n of SC[id].need)if(pics[n]&&!keep.has(n)){const p=pics[n];delete pics[n];p.drop();k++}return k},
 draw(id,canvas,t,short){const s=SC[id];GR=null;c=canvas.getContext('2d');c.setTransform(1,0,0,1,0,0);W=canvas.width;H=canvas.height;c.globalAlpha=1;c.globalCompositeOperation='source-over';bar=H>W?H*.055:H*.135;T=t;c.imageSmoothingQuality='medium';c.fillStyle='#120a0a';c.fillRect(-W*.05,-H*.05,W*1.1,H*1.1);c.save();capQ=[];s.draw(t,!!short);capFlush();c.restore();c.setTransform(1,0,0,1,0,0)},
 play(id,{canvas,done,short,beat}={}){const s=SC[id];let late,soon,over=false,t0=0,raf=0,n=0,held=0,last=0;const end=()=>{if(over)return;over=true;letGo();cancelAnimationFrame(raf);clearTimeout(late);clearTimeout(soon);done&&done()};
  if(!s){setTimeout(end,0);return{skip:end}}
  const dur=short&&s.short||s.dur,bs=RBScenes.beats(id,short);let ready=false;
  // one picture that never came is left out; the scene is only dropped if most of them are missing
  const begin=()=>{if(over||ready)return;clearTimeout(late);clearTimeout(soon);const have=s.need.filter(pic).length;if(have<s.need.length)console.warn('scene',id,'plays without',s.need.filter(n=>!pic(n)).join(' '));if(have<s.need.length*.6)return end();const till=performance.now()+4000,go1=()=>{if(over)return;if(window.RBUnpacked&&performance.now()<till&&!RBUnpacked(s.need.map(pic)))return setTimeout(go1,30);ready=true;cancelAnimationFrame(raf);raf=requestAnimationFrame(n=>{t0=n;last=n;go(n)})};if(!begin.on){begin.on=1;go1()}};
  late=setTimeout(begin,LATE*1000);soon=setTimeout(()=>{if(s.need.filter(pic).length>=s.need.length*.85)begin()},9000); // one straggler does not hold it up
  // still loading after a moment: a small diamond that breathes, so a slow phone never looks frozen
  const born=performance.now(),wait=now=>{if(over||ready)return;raf=requestAnimationFrame(wait);const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,u=(now-born)/1000;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#120a0a';g.fillRect(0,0,w,h);if(u<.6)return;const r=Math.min(w,h)*.022*(1+.18*Math.sin(u*4));g.globalAlpha=Math.min(1,(u-.6)*2)*(.6+.4*Math.sin(u*4));g.fillStyle='#ece0bf';g.translate(w/2,h/2);g.rotate(Math.PI/4);g.fillRect(-r,-r,2*r,2*r);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1};raf=requestAnimationFrame(wait);
  const go=now=>{if(over)return;raf=requestAnimationFrame(go);const gap=last?now-last:0;last=now;if(gap>250)t0+=gap-16;const t=(now-t0)/1000;while(n<bs.length&&bs[n][0]<=t){try{beat&&beat(bs[n][1],bs[n][0])}catch(e){console.error(e)}n++}if(t>=dur)return end();try{RBScenes.draw(id,canvas,t,short)}catch(e){console.error('scene',id,e);end()}};
  RBScenes.load(id).then(begin);
  return{skip:end}}};
})();
