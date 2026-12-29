const cv=document.getElementById('c'),g=cv.getContext('2d'),sheet=new Image(),dk=document.createElement('canvas'),d=dk.getContext('2d');
dk.width=960;dk.height=600;sheet.src='sheet.png';g.imageSmoothingEnabled=false;
const T=24,W=300,H=110,rnd=Math.random;
// 0 воздух 1 трава 2 земля 3 камень 4 песок 5 дерево 6 листва 7 железо 8 кристалл 9 доски 10 кирпич 11 факел 12 бур 13 сундук
const TEX={1:'b_grass',2:'b_dirt',3:'b_stone',4:'b_sand',7:'b_stone',8:'b_ore',9:'b_plank',10:'b_brick',12:'b_drill'};
const HARD={1:.4,2:.4,3:1.2,4:.3,5:.7,6:.15,7:1.6,8:2,9:.5,10:1,11:.1,12:.8,13:.5};
const NAME={dirt:'земля',stone:'камень',sand:'песок',wood:'дерево',ore:'руда',crystal:'кристалл',plank:'доски',brick:'кирпич',torch:'факел',drill:'бур',ingot:'слиток',gear:'шестерня',core:'ядро голема'};
const DROP={1:'dirt',2:'dirt',3:'stone',4:'sand',5:'wood',7:'ore',8:'crystal',9:'plank',10:'brick',11:'torch',12:'drill'};
const PLACE={dirt:2,stone:3,sand:4,wood:5,plank:9,brick:10,torch:11,drill:12};
const RECIPES=[['plank',4,{wood:1}],['torch',4,{wood:1,stone:1}],['brick',2,{stone:2}],['ingot',1,{ore:2,wood:1}],['gear',1,{ingot:1}],['drill',1,{gear:2,plank:4,stone:4}],
['Каменная кирка',0,{wood:5,stone:8},()=>s.pick=Math.max(s.pick,2)],['Железная кирка',0,{ingot:4,plank:4},()=>s.pick=3],['Железный меч',0,{ingot:5,wood:3},()=>s.sword=3],
['Лечение (+2)',0,{crystal:1},()=>s.hp=Math.min(6,s.hp+2)],['core',1,{crystal:6,gear:4}]];
let s,mode='menu',craft=false,sel=0,foes=[],boss=null,msg='',msgT=0,mine={k:'',t:0},swing=0,auto=0,time=0;
const keys={},m={x:0,y:0,l:false,r:false};
const say=t=>{msg=t;msgT=5};
const get=(x,y)=>x<0||x>=W||y>=H?3:y<0?0:s.w[y*W+x],set=(x,y,v)=>s.w[y*W+x]=v;
const solid=(x,y)=>{const b=get(x,y);return b&&b!==5&&b!==6&&b!==11&&b!==13};
function gen(){
 s={w:new Array(W*H).fill(0),inv:{torch:5},pick:1,sword:1,hp:6,won:false};const top=[];
 let h=40,v=0;for(let x=0;x<W;x++){v=Math.max(-1,Math.min(1,v+(rnd()-.5)*.7));if(Math.abs(x-150)>12)h=Math.max(28,Math.min(52,h+v));top[x]=h|0}
 for(let x=0;x<W;x++)for(let y=top[x];y<H;y++){const desert=x>215,depth=y-top[x];
  let b=depth===0?(desert?4:1):depth<6?(desert?4:2):3;
  if(b===3&&rnd()<.035)b=7;if(b===3&&y>70&&rnd()<.015)b=8;set(x,y,b)}
 for(let i=0;i<130;i++){let x=rnd()*W,y=55+rnd()*50,a=rnd()*7;for(let j=0;j<30;j++){a+=rnd()-.5;x+=Math.cos(a);y+=Math.sin(a)*.6;for(let i=-1;i<2;i++)for(let k=-1;k<2;k++){const X=x+i|0,Y=y+k|0;if(X>=0&&X<W&&Y<H-2)set(X,Y,0)}}}
 for(let x=4;x<210;x+=4+rnd()*6|0){if(Math.abs(x-150)<12)continue;const y=top[x],n=4+rnd()*3|0;for(let i=1;i<=n;i++)set(x,y-i,5);for(let i=-2;i<=2;i++)for(let j=-2;j<=0;j++)if(!get(x+i,y-n+j-1))set(x+i,y-n+j-1,6)}
 // древние руины
 s.ruins=[];for(const [x,y] of [[40,75],[120,92],[250,80]]){for(let i=-6;i<=6;i++)for(let j=-5;j<=1;j++)set(x+i,y+j,Math.abs(i)===6||j===-5||j===1?10:0);for(let j=-2;j<=0;j++){set(x-6,y+j,0);set(x+6,y+j,0)}set(x,y,13);set(x-3,y,11);s.ruins.push([x,y])}
 s.top=top;s.x=150*T;s.y=(top[150]-3)*T;s.vx=s.vy=0;s.face=1;s.day=0}
function save(){try{localStorage.mechoria=JSON.stringify(s)}catch(e){}}
function load(){try{return JSON.parse(localStorage.mechoria)}catch(e){}}
function start(c){const o=c&&load();if(o)s=o;else gen();foes=[];boss=null;time=s.day;mode='play';say('C: крафт. Торговец рядом (E). Руины скрыты под землёй.')}
function hits(x,y,w,h){for(let i=Math.floor((x-w/2)/T);i<=Math.floor((x+w/2-.1)/T);i++)for(let j=Math.floor((y-h)/T);j<=Math.floor((y-.1)/T);j++)if(solid(i,j))return true;return false}
function body(o,w,h,dt){o.vy=Math.min(700,o.vy+1400*dt);o.ground=false;
 const nx=o.x+o.vx*dt;if(!hits(nx,o.y,w,h))o.x=nx;else o.wall=true;
 const ny=o.y+o.vy*dt;if(!hits(o.x,ny,w,h))o.y=ny;else{if(o.vy>0){o.ground=true;o.y=Math.floor(ny/T)*T}o.vy=0}}
const cam=()=>({x:Math.max(0,Math.min(W*T-960,s.x-480)),y:Math.max(0,Math.min(H*T-600,s.y-330))});
const items=()=>Object.keys(s.inv).filter(k=>s.inv[k]>0);
const give=(k,n=1)=>s.inv[k]=(s.inv[k]||0)+n;
const can=r=>Object.entries(r[2]).every(([k,n])=>(s.inv[k]||0)>=n);
function make(i){const r=RECIPES[i];if(!r||!can(r))return say('Не хватает ресурсов');for(const k in r[2])s.inv[k]-=r[2][k];if(r[1])give(r[0],r[1]);else r[3]();say('Создано: '+(NAME[r[0]]||r[0]))}
function mouse(){const c=cam(),x=m.x+c.x,y=m.y+c.y;return{x,y,tx:Math.floor(x/T),ty:Math.floor(y/T),near:Math.hypot(x-s.x,y-s.y+20)<T*5}}
function act(dt){const t=mouse();swing-=dt;
 if(m.l){const all=boss?[...foes,boss]:foes,f=all.find(f=>Math.abs(f.x-t.x)<f.w/2+10&&t.y>f.y-f.h-10&&t.y<f.y+10&&Math.abs(f.x-s.x)<100&&Math.abs(f.y-s.y)<90);
  if(swing<=0){swing=.35;s.face=t.x<s.x?-1:1;if(f){f.hp-=s.sword;f.vy=-220;f.kb=.2;f.vx=s.face*180}}
  const b=get(t.tx,t.ty),k=t.tx+','+t.ty;
  if(!f&&b&&t.near){if(mine.k!==k)mine={k,t:0};mine.t+=dt*s.pick;
   if(b===8&&s.pick<2)say('Нужна каменная кирка');
   else if(mine.t>=HARD[b]){set(t.tx,t.ty,0);mine.t=0;if(b===13){give('gear',3);give('ingot',4);give('crystal',3);say('Древний сундук: шестерни, слитки, кристаллы')}else if(DROP[b])give(DROP[b])}}}
 else mine.t=0;
 if(m.r&&t.near&&!get(t.tx,t.ty)){const k=items()[sel],b=PLACE[k];
  const onme=t.tx*T<s.x+9&&(t.tx+1)*T>s.x-9&&t.ty*T<s.y&&(t.ty+1)*T>s.y-42;
  if(b&&!(onme&&b!==11)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>get(t.tx+i,t.ty+j))){set(t.tx,t.ty,b);s.inv[k]--}}}
function drills(){for(let i=0;i<W*H;i++)if(s.w[i]===12){const x=i%W;let y=(i/W|0)+1;while(y<H&&!get(x,y)&&y<(i/W|0)+30)y++;const b=get(x,y);if(y<H&&DROP[b]&&b!==12){set(x,y,0);give(DROP[b])}}}
function spawn(){const x=s.x+(rnd()<.5?-1:1)*(520+rnd()*200),tx=x/T|0;if(tx<2||tx>W-3)return;
 const under=s.y>(s.top[s.x/T|0]+8)*T,night=time%300>180;let y;
 if(under){y=(s.y/T|0)-6;while(y<H-1&&!(!get(tx,y)&&!get(tx,y-1)&&solid(tx,y+1)))y++;if(y>=H-1||y*T>s.y+300)return}else y=s.top[tx]-2;
 const k=under?'spider':night?'skel':'slime';const [w,h,hp,v]={slime:[30,22,3,60],spider:[40,26,5,100],skel:[24,40,7,75]}[k];
 foes.push({k,x:tx*T+12,y:(y+1)*T,w,h,hp,v,vx:0,vy:0,kb:0})}
function hurt(n,dir){if(s.inv_t>0)return;s.hp-=n;s.inv_t=1.2;s.vy=-250;s.kb=.2;s.vx=dir*220;
 if(s.hp<=0){s.hp=6;s.x=150*T;s.y=(s.top[150]-3)*T;s.vx=s.vy=0;foes=[];boss=null;say('Ты погиб и вернулся в лагерь')}}
function update(dt){time+=dt;s.day=time;msgT-=dt;s.inv_t-=dt;s.kb-=dt;
 if(!(s.kb>0)){const dir=(keys.KeyD?1:0)-(keys.KeyA?1:0);s.vx=dir*170;if(dir)s.face=dir}
 if((keys.Space||keys.KeyW)&&s.ground)s.vy=-480;
 body(s,18,42,dt);act(dt);
 auto+=dt;if(auto>3){auto=0;drills();save()}
 if(foes.length<(time%300>180?6:3)&&rnd()<dt*.4)spawn();
 for(const f of boss?[...foes,boss]:foes){f.kb-=dt;const dir=Math.sign(s.x-f.x);
  if(f.kb<=0)f.vx=f.k==='slime'&&f.ground?0:dir*f.v;
  if(f.ground&&(f.wall||f.k==='slime'&&rnd()<dt*1.5))f.vy=f.k==='boss'?-620:-420,f.wall=false;
  if(f.k==='slime'&&!f.ground&&f.kb<=0)f.vx=dir*f.v*1.6;
  body(f,f.w,f.h,dt);
  if(Math.abs(f.x-s.x)<f.w/2+8&&Math.abs((f.y-f.h/2)-(s.y-21))<f.h/2+18)hurt(f.k==='boss'?2:1,-dir||1)}
 foes=foes.filter(f=>{if(f.hp<=0){if(f.k==='slime'&&rnd()<.5)give('wood');if(f.k==='spider')give('crystal');if(f.k==='skel')give('ore',2);return false}return Math.abs(f.x-s.x)<1200});
 if(boss&&boss.hp<=0){boss=null;s.won=true;give('crystal',10);say('Древний голем повержен! Альфа пройдена.')}}
function spr(n,x,y,h,flip){const [sx,sy,sw,sh]=SPR[n],w=sw*h/sh;g.save();g.translate(x,y);if(flip)g.scale(-1,1);g.drawImage(sheet,sx,sy,sw,sh,-w/2,-h,w,h);g.restore()}
function text(t,x,y,z=15,col='#fff',al='left'){g.font=`bold ${z}px monospace`;g.textAlign=al;g.fillStyle='#000';g.fillText(t,x+2,y+2);g.fillStyle=col;g.fillText(t,x,y)}
function icon(k,x,y){const sp={ingot:'ingot',gear:'gear',crystal:'crystal',torch:'torch',core:'portal'}[k]||TEX[PLACE[k]];
 if(sp)spr(sp,x,y+14,28);else{g.fillStyle={wood:'#8a5a3a',ore:'#c09a80'}[k]||'#888';g.fillRect(x-10,y-10,20,20)}}
const trader={x:142*T};
function draw(){const c=cam(),day=time%300<180;
 g.fillStyle=day?'#8f86c4':'#1b1533';g.fillRect(0,0,960,600);g.save();g.translate(-c.x|0,-c.y|0);
 const x0=c.x/T|0,y0=c.y/T|0;
 for(let y=y0;y<y0+27;y++)for(let x=x0;x<x0+42;x++){if(y>s.top[x]){g.fillStyle='#1d1628';g.fillRect(x*T,y*T,T,T)}}
 spr('house',136*T,s.top[136]*T,150);spr('portal',164*T,s.top[164]*T,140);
 for(let y=y0;y<y0+27;y++)for(let x=x0;x<x0+42;x++){const b=get(x,y),X=x*T,Y=y*T;if(!b)continue;
  if(TEX[b]){const [a,q,w,h]=SPR[TEX[b]];g.drawImage(sheet,a,q,w,h,X,Y,T,T);if(b===7){g.fillStyle='#e0b090';g.fillRect(X+5,Y+6,5,4);g.fillRect(X+13,Y+14,6,4)}}
  else if(b===5){g.fillStyle='#6b4636';g.fillRect(X+5,Y,14,T)}else if(b===6){g.fillStyle='#4d3d6e';g.fillRect(X,Y,T,T)}
  else spr(b===11?'torch':'chest',X+12,Y+T,22)}
 spr('npc',trader.x,s.top[142]*T,62);
 for(const f of foes)spr(f.k,f.x,f.y,f.h*1.25,s.x>f.x&&f.k!=='skel');
 if(boss)spr('boss',boss.x,boss.y,130,s.x>boss.x);
 const pose=swing>.15?'atk':!s.ground?'jump':s.vx?'run'+((time*12|0)%6):'idle';
 if(!(s.inv_t>0&&(time*12|0)%2))spr(pose,s.x,s.y+2,48,s.face<0);
 if(swing>.15)spr('sword',s.x+s.face*22,s.y-10,26,s.face<0);
 const t=mouse();if(t.near){g.strokeStyle='#fff8';g.strokeRect(t.tx*T,t.ty*T,T,T);if(mine.t>0){g.fillStyle='#fff6';g.fillRect(t.tx*T,t.ty*T+T-4,T*Math.min(1,mine.t/(HARD[get(t.tx,t.ty)]||1)),4)}}
 g.restore();
 const deep=Math.max(0,Math.min(1,(s.y/T-s.top[s.x/T|0])/8)),dim=Math.max(deep*.94,day?0:.7);
 if(dim){d.globalCompositeOperation='source-over';d.clearRect(0,0,960,600);d.fillStyle=`rgba(5,2,12,${dim})`;d.fillRect(0,0,960,600);d.globalCompositeOperation='destination-out';
  const glow=(x,y,r)=>{const q=d.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#000');q.addColorStop(1,'transparent');d.fillStyle=q;d.fillRect(x-r,y-r,r*2,r*2)};
  glow(s.x-c.x,s.y-c.y-20,130);for(let y=y0-5;y<y0+32;y++)for(let x=x0-6;x<x0+48;x++)if(get(x,y)===11)glow(x*T-c.x+12,y*T-c.y+12,170);g.drawImage(dk,0,0)}}
function hud(){for(let i=0;i<s.hp;i++)spr('heart',24+i*30,38,26);
 items().slice(0,9).forEach((k,i)=>{const x=14+i*52;g.fillStyle=i===sel?'#6a48a8':'#171024cc';g.fillRect(x,48,48,48);icon(k,x+24,70);text(s.inv[k],x+45,93,13,'#fff','right');text(i+1,x+3,60,11,'#bbb')});
 if(items()[sel])text(NAME[items()[sel]],14,114);
 text(`кирка ${s.pick}  ${time%300<180?'день':'ночь'}  глубина ${Math.max(0,s.y/T-s.top[s.x/T|0]|0)}`,946,28,15,'#fff','right');
 if(boss){g.fillStyle='#a23';g.fillRect(280,120,boss.hp*5,10)}
 if(craft){g.fillStyle='#120c1ef2';g.fillRect(190,130,580,420);text('Крафт: клик по строке, C: закрыть',210,160,17,'#c9a6ff');
  RECIPES.forEach((r,i)=>text(`${NAME[r[0]]||r[0]}${r[1]>1?' x'+r[1]:''}: ${Object.entries(r[2]).map(([k,n])=>NAME[k]+' '+n).join(', ')}`,210,196+i*31,14,can(r)?'#fff':'#776b88'))}
 if(msgT>0)text(msg,480,580,15,'#ffe2a8','center')}
onkeydown=e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault();
 if(mode==='menu'){if(e.code==='Enter')start(false);if(e.code==='KeyL'&&load())start(true);return}
 if(e.repeat)return;
 if(e.code==='Escape'){if(craft)craft=false;else{save();mode='menu'}}
 if(e.code==='KeyC')craft=!craft;
 if(/^Digit[1-9]$/.test(e.code))sel=e.code[5]-1;
 if(e.code==='KeyE'&&Math.abs(s.x-trader.x)<80&&Math.abs(s.y-s.top[142]*T)<60){if((s.inv.stone||0)>=10){s.inv.stone-=10;give('ingot',2);say('Торговец: 10 камня за 2 слитка')}else say('Торговец: принеси 10 камня, дам 2 слитка')}
 if(e.code==='KeyQ'&&s.inv.core>0&&!boss){s.inv.core--;boss={k:'boss',x:s.x+250,y:s.y-120,w:56,h:100,hp:80,v:70,vx:0,vy:0,kb:0};say('Древний голем пробудился!')}};
onkeyup=e=>keys[e.code]=false;onblur=()=>{for(const k in keys)keys[k]=false;m.l=m.r=false};
onmousemove=e=>{const r=cv.getBoundingClientRect();m.x=(e.clientX-r.left)*960/r.width;m.y=(e.clientY-r.top)*600/r.height};
onmousedown=e=>{onmousemove(e);if(mode!=='play')return;if(craft){if(e.button===0&&m.x>190&&m.x<770&&m.y>178)make((m.y-178)/31|0);return}if(e.button===0)m.l=true;if(e.button===2)m.r=true};
onmouseup=e=>{if(e.button===0)m.l=false;if(e.button===2)m.r=false};oncontextmenu=e=>e.preventDefault();
onwheel=e=>{if(mode==='play')sel=(sel+Math.sign(e.deltaY)+9)%9};
let last=0;function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;
 if(mode==='menu'){g.fillStyle='#e9e4f5';g.fillRect(0,0,960,600);spr('logo',480,170,110);
  ['VOID INTERACTIVE, первая альфа','','Enter: новый мир'+(load()?'    L: продолжить':''),'','A/D: идти    Пробел: прыжок    1-9: предмет','ЛКМ: копать и бить    ПКМ: строить    C: крафт','E: торговать    Q: призвать босса ядром    Esc: меню'].forEach((t,i)=>{g.font='bold 18px monospace';g.textAlign='center';g.fillStyle='#3b2a5c';g.fillText(t,480,230+i*36)});spr('npc',140,560,100);spr('boss',820,570,170,true)}
 else{if(!craft)update(dt);else msgT-=dt;draw();hud()}
 requestAnimationFrame(loop)}
sheet.onload=()=>requestAnimationFrame(loop);
