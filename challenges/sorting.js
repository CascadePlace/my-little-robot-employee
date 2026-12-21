// ================= CHALLENGE: RUSH-HOUR SORTING (Floor 2, west) =================
// Foreman Fizz runs a timed parcel-sorting shift. Parcels pop out of a wall chute;
// lift them (telekinesis) and throw or drop them into the matching coloured bin.
const G=window.MLRE;const {THREE,V3,scene,mat,mesh,box,props,addProp,setGlow,PROPNAME,addPickup,makeSign,makeHuman,tk,toast,tone,sparks,puff,makeCanvas,rand,clamp}=G;
const c=G.registerChallenge({id:'sorting',name:'Rush-Hour Sorting',where:'Floor 2, west'});
const Y=6,GOAL=10,TIME=90,PENALTY=5,MAXLIVE=3;
const COLS=[
  {key:'red',name:'SPROCKETS',one:'SPROCKET',hex:0xd8382b,css:'#d8382b',dk:'#7a1a12',x1:-32,x2:-28.2},
  {key:'blue',name:'GIZMOS',one:'GIZMO',hex:0x2f7be0,css:'#2f7be0',dk:'#123c78',x1:-28,x2:-24.3},
  {key:'yellow',name:'DOODADS',one:'DOODAD',hex:0xf2c230,css:'#f2c230',dk:'#7a5c0a',x1:-24.1,x2:-20.3}];
const BZ=-29.6; // bins run from the back wall (z=-32) to this front lip
const CHUTE=new V3(-30.9,Y+1.35,-17);
const sRGB=t=>{t.colorSpace=THREE.SRGBColorSpace;return t;};
function canvasMat(c,o={}){const t=sRGB(new THREE.CanvasTexture(c));return {t,m:mat({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:o.e??.45,roughness:.7})};}

// ---- move the props that stood where the station goes (not deleted) ----
for(const [ox,oz,nx,nz] of [[-28,-20,-14.5,-21],[-20,-27,-15.5,-23]]){const p=props.find(q=>Math.abs(q.pos.x-ox)<.1&&Math.abs(q.pos.z-oz)<.1&&Math.abs(q.pos.y-Y)<.2);
  if(p){p.pos.set(nx,Y,nz);p.home.set(nx,Y,nz);p.sleep=false;p.box.min.set(nx-p.r,Y,nz-p.r);p.box.max.set(nx+p.r,Y+p.h,nz+p.r);p.obj.position.set(nx,Y+p.h/2,nz);}}

// ---- bins ----
const steel=G.M.steel;
for(const b of COLS){
  const m=mat({color:b.hex,roughness:.5,metalness:.35});b.mat=m;
  box(b.x1,Y,BZ-.15,b.x2,Y+.85,BZ,m);                                   // front lip
  const fl=mesh(new THREE.PlaneGeometry(b.x2-b.x1,32+BZ),mat({color:b.hex,roughness:.8,metalness:.1,transparent:true,opacity:.35}),false);fl.rotation.x=-Math.PI/2;fl.position.set((b.x1+b.x2)/2,Y+.015,(BZ-32)/2);scene.add(fl);
  // label on the lip
  const lc=makeCanvas(512,96),lg=lc.getContext('2d');lg.fillStyle=b.dk;lg.fillRect(0,0,512,96);lg.fillStyle='#fff';lg.font='bold 64px Trebuchet MS, sans-serif';lg.textAlign='center';lg.textBaseline='middle';lg.fillText(b.name,256,52);
  const lab=mesh(new THREE.PlaneGeometry(2.6,.48),canvasMat(lc,{e:.5}).m,false);lab.position.set((b.x1+b.x2)/2,Y+.47,BZ+.005);scene.add(lab);
  // big wall panel
  const pc=makeCanvas(512,224),pg=pc.getContext('2d');pg.fillStyle=b.css;pg.fillRect(0,0,512,224);pg.strokeStyle=b.key==='yellow'?'#3a2a00':'#fff';pg.lineWidth=10;pg.strokeRect(10,10,492,204);
  pg.fillStyle=b.key==='yellow'?'#3a2a00':'#fff';pg.textAlign='center';pg.textBaseline='middle';pg.font='bold 52px Trebuchet MS, sans-serif';pg.fillText(b.key.toUpperCase()+':',256,70);pg.font='bold 76px Trebuchet MS, sans-serif';pg.fillText(b.name,256,150);
  const pnl=mesh(new THREE.PlaneGeometry(3.2,1.4),canvasMat(pc,{e:b.key==='yellow'?.2:.45}).m,false);pnl.position.set((b.x1+b.x2)/2,Y+2.15,-31.96);scene.add(pnl);
  // arrow pointing down into the bin
  const ar=mesh(new THREE.ConeGeometry(.28,.5,4),m,false);ar.rotation.x=Math.PI;ar.position.set((b.x1+b.x2)/2,Y+1.15,-31.6);scene.add(ar);b.arrow=ar;
}
for(const x of [-28.2,-24.2]){box(x-.1,Y,-32,x+.1,Y+1.05,BZ-.15,steel);}   // dividers
box(-20.3,Y,-32,-20.1,Y+1.05,BZ-.15,steel);                                  // end wall

// ---- countdown board (canvas texture, redrawn ~4x/s when the text changes) ----
const bc=makeCanvas(512,200),bg=bc.getContext('2d');const BM=canvasMat(bc,{e:.6});
const board=mesh(new THREE.PlaneGeometry(4.6,1.8),BM.m,false);board.position.set(-26.15,Y+4.3,-31.92);scene.add(board);
const frame=mesh(new THREE.BoxGeometry(4.8,2,.08),G.M.dark,false);frame.position.set(-26.15,Y+4.3,-32+.02);scene.add(frame);
let boardKey='';
function drawBoard(big,sub,col='#ffd34d'){const k=big+'|'+sub+'|'+col;if(k===boardKey)return;boardKey=k;
  bg.fillStyle='#14181d';bg.fillRect(0,0,512,200);bg.strokeStyle='#ffd34d';bg.lineWidth=8;bg.strokeRect(6,6,500,188);
  bg.textAlign='center';bg.textBaseline='middle';bg.fillStyle='#9fb3c4';bg.font='bold 26px Trebuchet MS, sans-serif';bg.fillText('RUSH-HOUR SORTING',256,34);
  bg.fillStyle=col;bg.font='bold 78px Courier New, monospace';bg.fillText(big,256,102);
  bg.fillStyle='#fff';bg.font='bold 30px Trebuchet MS, sans-serif';bg.fillText(sub,256,163);BM.t.needsUpdate=true;}

// ---- parcel chute on the west wall ----
box(-32,Y+.95,-18.3,-31.3,Y+2.4,-15.7,G.M.hazard,{collide:false});
const mouth=mesh(new THREE.BoxGeometry(.05,.9,1.8),G.M.black,false);mouth.position.set(-31.27,Y+1.6,-17);scene.add(mouth);
const lip=mesh(new THREE.BoxGeometry(.7,.06,1.9),steel,false);lip.position.set(-31.05,Y+1.0,-17);lip.rotation.z=-.35;scene.add(lip);
const pad=mesh(new THREE.PlaneGeometry(3.6,3.4),G.M.hazard,false);pad.rotation.x=-Math.PI/2;pad.position.set(-29.9,Y+.012,-17);scene.add(pad);
const cc=makeCanvas(256,64),cg=cc.getContext('2d');cg.fillStyle='#1f2a33';cg.fillRect(0,0,256,64);cg.fillStyle='#ffd34d';cg.font='bold 36px Trebuchet MS, sans-serif';cg.textAlign='center';cg.textBaseline='middle';cg.fillText('PARCEL CHUTE',128,34);
const cl=mesh(new THREE.PlaneGeometry(2,.5),canvasMat(cc).m,false);cl.rotation.y=Math.PI/2;cl.position.set(-31.28,Y+2.75,-17);scene.add(cl);

// ---- parcels (a small recycled pool of liftable props) ----
PROPNAME.parcel='parcel';
const PTEX=COLS.map(b=>{const t=makeCanvas(128,128),g=t.getContext('2d');g.fillStyle=b.css;g.fillRect(0,0,128,128);g.strokeStyle=b.dk;g.lineWidth=10;g.strokeRect(5,5,118,118);
  g.fillStyle='rgba(255,255,255,.28)';g.fillRect(54,0,20,128);g.fillStyle='#fff';g.fillRect(16,46,96,36);g.fillStyle=b.dk;g.font='bold 19px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.one,64,65);
  const x=sRGB(new THREE.CanvasTexture(t));return x;});
const pool=[];
for(let i=0;i<MAXLIVE+2;i++){const p=addProp('crate',CHUTE.x,-40,CHUTE.z);p.type='parcel';const m=mat({map:PTEX[0],roughness:.55,metalness:.25});p.obj.material=m;p.mats=[m];
  p.home.copy(CHUTE);p.dead=true;p.obj.visible=false;p.parcel=true;pool.push(p);}
const S=c._S={running:false,t:TIME,sorted:0,fails:0,best:0,spawnT:0,lastCol:-1,streak:0,uiT:0,lastBeep:99,conf:0,bins:0};
function live(){let n=0;for(const p of pool)if(!p.dead)n++;return n;}
function spawn(){const p=pool.find(q=>q.dead);if(!p)return;
  let col=Math.floor(Math.random()*3);if(col===S.lastCol){if(++S.streak>=2){col=(col+1+Math.floor(Math.random()*2))%3;S.streak=0;}}else S.streak=0;S.lastCol=col;
  p.col=col;p.mats[0].map=PTEX[col];setGlow(p,0,0);p.dead=false;p.obj.visible=true;p.held=false;p.thrown=false;p.sleep=false;p.sleepT=0;p.expire=false;
  p.pos.set(CHUTE.x,CHUTE.y,CHUTE.z+rand(-.5,.5));p.vel.set(rand(3,5),1.2,rand(-1.2,1.2));p.spin.set(0,rand(-2,2),0);p.obj.rotation.set(0,rand(0,6),0);
  p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);p.obj.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
  puff(new V3(-31,Y+1.6,p.pos.z),5,0xcfd3d8,.6);tone(260,.12,'square',.04,520);}
const _c=new V3();
function vanish(p,color=0xcfd3d8){if(p.dead)return;_c.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);puff(_c,10,color,.9);p.dead=true;p.obj.visible=false;p.held=false;p.thrown=false;p.vel.set(0,0,0);setGlow(p,0,0);
  if(tk.obj===p&&tk.state==='holding'){tk.obj=null;tk.state='idle';}}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
function startShift(){if(c.state==='done'||S.running)return;
  c.start();S.running=true;S.t=TIME;S.sorted=0;S.spawnT=.3;S.lastBeep=99;boardKey='';
  toast(`Sort ${GOAL} parcels in ${TIME} seconds! Red, blue, yellow — match the bins!`,'');tone(523,.12,'square',.06);tone(784,.2,'square',.06,null,.12);}
function endShift(win){S.running=false;
  for(const p of pool){if(tk.obj===p&&tk.state==='charging')p.expire=true;else vanish(p);}
  if(win){c.complete(`${S.sorted} parcels sorted with ${fmt(S.t)} to spare!`);S.conf=1.8;
    const pp=G.player.pos,rx=clamp(pp.x,-31,-9),rz=clamp(pp.z,-28.5,-13);   // shower the rewards around Boltley (kept on the deck)
    for(let i=0;i<8;i++)addPickup('bolt',rx,Y+1.5,rz,new V3(rand(-2.5,2.5),rand(4,6),rand(-2.5,2.5)));
    addPickup('chip',rx,Y,rz+1.2);toast('Foreman Fizz tossed you a tip: bolts and a GOLDEN CHIP!','good');}
  else{S.fails++;S.best=Math.max(S.best,S.sorted);c.reset();c.setProgress(`best ${S.best}/${GOAL} · talk to Fizz`);
    toast(`SHIFT OVER! ${S.sorted}/${GOAL} sorted. Talk to Foreman Fizz to try again.`,'warn');tone(392,.25,'square',.07);tone(262,.45,'square',.07,null,.25);}}

// ---- the foreman ----
const fz=new V3(-21.5,Y,-16.2);
const INTRO=["Ahoy, Boltley! I'm Foreman Fizz, and this is the Rush-Hour Sorting station. It is ALWAYS rush hour.",
  "Parcels pop out of that chute. RED ones are SPROCKETS, BLUE ones are GIZMOS, YELLOW ones are DOODADS.",
  "RIGHT-CLICK to lift a parcel with your magnet-brain. Throw it at the matching bin, or float it over the bin and press Q to drop it.",
  `Sort ${GOAL} parcels in ${TIME} seconds. Wrong bin? That costs you ${PENALTY} seconds — and my dignity.`,
  "Ready? Your shift starts... NOW!"];
makeHuman(fz.x,Y,fz.z,Math.PI*.55,{name:'Foreman Fizz',skin:0xd9a066,shirt:0xe07a1f,pants:0x2b3a55,hat:0xf2c230,mustache:true,
  lines:()=>{
    if(c.state==='done')return["You sorted like a champion, Boltley! The sprockets are sprocketing, the gizmos are gizmoing...","...and the doodads? Doodling happily. Best shift EVER."];
    if(S.running)return[`No time for chit-chat! ${GOAL-S.sorted} to go! Red = SPROCKETS, blue = GIZMOS, yellow = DOODADS!`];
    if(S.fails)return[`Ooh, ${S.best}/${GOAL}. The parcels won. This time.`,"Tip: stand in front of the bins and throw with a short tap — or float a parcel over the bin and press Q to drop it.","Clock's reset. Go go GO!"];
    return INTRO;},
  onEnd:()=>startShift()});
makeSign(-17.3,Y,-16.4,Math.PI/2,'CHALLENGE: RUSH-HOUR SORTING',["CHALLENGE: RUSH-HOUR SORTING — west end of Floor 2.",
  `Talk to Foreman Fizz to start a shift. Sort ${GOAL} parcels into the matching coloured bins before the clock runs out!`,"Red = SPROCKETS. Blue = GIZMOS. Yellow = DOODADS. Please do not sort the foreman."],'#7a4a0a');

// ---- per-frame logic ----
const CONF=[0xff4060,0x40a0ff,0xffd040,0x60ff90];
const WRONG=["That's a {a}, not a {b}!","Nope! {a}s don't go with the {b}s!","A {a} in the {b} bin?! Chaos!"];
G.onTick(dt=>{
  for(const b of COLS)b.arrow.position.y=Y+1.15+Math.sin(G.time*4+b.x1)*.1;
  if(S.conf>0){S.conf-=dt;for(let i=0;i<4;i++)sparks(_c.set(rand(-31.5,-20.5),Y+rand(2.5,4.5),rand(-30,-18)),2,CONF[i],5);}
  for(const p of pool){if(p.dead)continue;
    if(p.expire){if(!(tk.obj===p&&tk.state==='charging'))vanish(p);continue;}
    if(p.held)continue;
    if(p.pos.y<Y-1||p.pos.x>-7||p.pos.z>-11.7||(p.sleep&&p.pos.y>Y+4.5)){vanish(p);if(S.running)toast('Parcel overboard! Fizz sends another one.','warn');continue;}
    if(p.pos.z<BZ+.05&&p.pos.y<Y+1.5){const bi=COLS.findIndex(b=>p.pos.x>b.x1+.05&&p.pos.x<b.x2-.05);if(bi<0)continue;
      const b=COLS[bi];
      if(!S.running){vanish(p);continue;}
      if(bi===p.col){S.sorted++;vanish(p,b.hex);_c.set(p.pos.x,Y+1,p.pos.z);sparks(_c,14,b.hex,5);tone(660,.08,'square',.05);tone(990,.14,'square',.05,null,.07);
        if(S.sorted>=GOAL){endShift(true);break;}
        if(S.sorted===GOAL-3)toast('3 more! Keep it up!','good');}
      else{S.t-=PENALTY;vanish(p,0x555555);tone(200,.3,'sawtooth',.08,90);G.shake=Math.max(G.shake,.15);
        toast(WRONG[Math.floor(Math.random()*WRONG.length)].replace('{a}',COLS[p.col].one).replace('{b}',b.one)+` (-${PENALTY}s)`,'warn');}}
  }
  if(S.running){
    S.t-=dt;
    const s=Math.ceil(S.t);if(s<=10&&s>0&&s<S.lastBeep){S.lastBeep=s;tone(s<=3?1175:880,.06,'square',.05);}
    S.spawnT-=dt;if(S.spawnT<=0&&live()<MAXLIVE&&live()+S.sorted<GOAL){spawn();S.spawnT=.9;}
    if(S.t<=0){S.t=0;endShift(false);}
  }
  S.uiT-=dt;if(S.uiT<=0){S.uiT=.25;
    if(S.running){c.setProgress(`${S.sorted}/${GOAL} · ${fmt(S.t)}`);drawBoard(fmt(S.t),`SORTED ${S.sorted} / ${GOAL}`,S.t<=10?'#ff5a4a':'#ffd34d');}
    else if(c.state==='done')drawBoard('DONE!','ALL PARCELS SORTED ★','#6dff8a');
    else drawBoard(S.fails?'TIME UP':'READY',S.fails?'TALK TO FIZZ TO RETRY':'TALK TO FOREMAN FIZZ',S.fails?'#ff5a4a':'#ffd34d');}
});
drawBoard('READY','TALK TO FOREMAN FIZZ');
