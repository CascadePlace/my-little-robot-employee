// ================= CHALLENGE: POWER SURGE (4 giant fuses) =================
// The rogue bots blew the factory's big fuses. Sparky Sue (Floor 2 east) needs four giant
// glass fuses brought back to her fuse box. Each one is guarded by a different skill:
//  vault - crawl through the duct into the welded control room, punch RELEASE (pneumatic tube)
//  rack  - jump up a crate staircase to the top of the storage racks (magnet clamp opens)
//  press - memory: punch the press reset buttons in the order the lamps flash
//  crane - telekinesis: throw metal at the fuse dangling from the overhead crane
// Released fuses are liftable props (type 'fuse'); bring one near the box and it snaps in.
const G=window.MLRE;
const {THREE,V3,scene,M,T,mat,mesh,box,props,player,tk,toast,sfx,tone,noise,sparks,puff,shockwave,rand,lerp,clamp,makeSign,makeHuman,addPickup}=G;
const c=G.registerChallenge({id:'fuses',name:'Power Surge',where:'fuse box, Floor 2 east'});
G.PROPNAME.fuse='giant fuse';

// ---------- shared geometry / materials ----------
const FG={cap:new THREE.CylinderGeometry(.3,.3,.13,16),glass:new THREE.CylinderGeometry(.23,.23,.56,16),fil:new THREE.CylinderGeometry(.035,.035,.58,6),
  band:new THREE.CylinderGeometry(.31,.31,.05,16),coil:new THREE.TorusGeometry(.09,.025,6,12)};
const glassM=new THREE.MeshStandardMaterial({color:0xcfefff,roughness:.05,metalness:.1,transparent:true,opacity:.38,emissive:0x2a6aa0,emissiveIntensity:.35,depthWrite:false});
const filM=new THREE.MeshBasicMaterial({color:0xffd84a});
const deadFilM=new THREE.MeshBasicMaterial({color:0x6a5a3a});
const glowSpriteM=()=>new THREE.SpriteMaterial({map:T.glow,color:0xffe680,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7});
function fuseMesh(capM){
  const g=new THREE.Group();
  for(const y of [-.335,.335]){const cp=mesh(FG.cap,capM);cp.position.y=y;g.add(cp);const b=mesh(FG.band,capM,false);b.position.y=y*.82;g.add(b);}
  const gl=new THREE.Mesh(FG.glass,glassM);g.add(gl);
  const f=new THREE.Mesh(FG.fil,filM);g.add(f);
  for(const y of [-.12,0,.12]){const k=new THREE.Mesh(FG.coil,filM);k.rotation.x=Math.PI/2;k.position.y=y;g.add(k);}
  const sp=new THREE.Sprite(glowSpriteM());sp.scale.setScalar(1.6);g.add(sp);g.userData.glow=sp;g.userData.fil=f;
  return g;
}
const capMat=()=>mat({color:0xc9a24a,metalness:.9,roughness:.28});

// ---------- the fuse box (Floor 2 east, on the control room's south wall) ----------
const BOX=new V3(27.5,7.9,-23.3);
const SOCKX=[25.85,26.95,28.05,29.15];
box(25.2,6.4,-24,29.8,9.3,-23.65,M.dark);
box(25.1,9.3,-24,29.9,9.42,-23.55,M.yellow,{collide:false,cast:false});
box(25.1,6.3,-24,29.9,6.42,-23.55,M.yellow,{collide:false,cast:false});
pipeLike(25.5,9.42,27.5,10);pipeLike(29.5,9.42,29.5,10);
function pipeLike(x,y1){G.pipe(x,y1,-23.85,x,10,-23.85,.09,M.copper);}
const sockets=SOCKX.map((x,i)=>{
  box(x-.38,7.25,-23.66,x+.38,7.42,-23.3,M.steel,{collide:false});box(x-.38,8.38,-23.66,x+.38,8.55,-23.3,M.steel,{collide:false});
  const lm=new THREE.MeshBasicMaterial({color:0xff3020});const l=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),lm);l.position.set(x,8.95,-23.6);scene.add(l);
  return {x,lm,used:false};
});
// meter + POWER ON sign (canvas textures)
const meterC=G.makeCanvas(256,192),meterT=new THREE.CanvasTexture(meterC);meterT.colorSpace=THREE.SRGBColorSpace;
const meter=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.05),new THREE.MeshBasicMaterial({map:meterT}));meter.position.set(30.75,7.95,-23.95);scene.add(meter);
box(30,7.35,-24,31.5,8.55,-23.97,M.black,{collide:false,cast:false});
function drawMeter(n,flash){
  const g=meterC.getContext('2d');g.fillStyle='#10161c';g.fillRect(0,0,256,192);g.strokeStyle='#e2b425';g.lineWidth=8;g.strokeRect(4,4,248,184);
  g.fillStyle='#ffd34d';g.font='bold 30px Trebuchet MS, sans-serif';g.textAlign='center';g.fillText('FUSES',128,44);
  g.font='bold 58px Trebuchet MS, sans-serif';g.fillStyle=n>=4?'#5dff7a':'#ffffff';g.fillText(n+' / 4',128,110);
  for(let i=0;i<4;i++){g.fillStyle=i<n?(flash?'#ffffff':'#4dff6a'):'#3a1a16';g.fillRect(24+i*54,134,46,36);g.strokeStyle='#000';g.lineWidth=3;g.strokeRect(24+i*54,134,46,36);}
  meterT.needsUpdate=true;
}
drawMeter(0);
const powC=G.makeCanvas(512,112),pg=powC.getContext('2d');pg.fillStyle='#14100a';pg.fillRect(0,0,512,112);pg.strokeStyle='#ffd34d';pg.lineWidth=8;pg.strokeRect(6,6,500,100);
pg.fillStyle='#ffe066';pg.font='bold 64px Trebuchet MS, sans-serif';pg.textAlign='center';pg.textBaseline='middle';pg.fillText('⚡ POWER ON ⚡',256,58);
const powT=new THREE.CanvasTexture(powC);powT.colorSpace=THREE.SRGBColorSpace;
const powM=new THREE.MeshBasicMaterial({map:powT,color:0x2a2a2a});
const powSign=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.7),powM);powSign.position.set(27.5,9.85,-23.93);scene.add(powSign);
makeSign(31,6,-21.4,0,'CHALLENGE: POWER SURGE',['FUSE BOX — MAIN FACTORY POWER. Status: very, very blown.','The rogue bots hid our four GIANT fuses around the factory. Look for the golden sparkles!','Lift a fuse with your mind (right-click) and bring it close to this box — it snaps right in.','Ask Sparky Sue where they are.'],'#6a4a08');

// ---------- Sparky Sue ----------
const SUE=makeHuman(25.6,6,-19.6,0,{name:'Sparky Sue',skin:0xc98e62,shirt:0xe2b425,pants:0x2b3b52,hat:0xff7a1a,lines:()=>sueLines(),onEnd:()=>{if(c.state==='todo'){c.start();prog();}}});

// ---------- the four fuses ----------
const fuses=[];
function addFuse(def){const f=Object.assign({locked:true,installed:false,prop:null,lostT:0,capM:capMat()},def);fuses.push(f);return f;}
// 1. VAULT: welded control room, reachable by crawling through the duct
const vault=addFuse({id:'vault',respawn:new V3(24.2,6,-22.6),
  hint:"One is locked in the fuse vault inside the welded-shut control room, right behind this wall. Crawl in through the duct by the conveyor (crouch with C) and punch the big RELEASE button.",
  loose:"The control-room fuse shot out of the tube right next to the box. Lift it in!"});
box(23.5,6,-31.9,24.9,6.95,-30.6,M.dark);box(23.45,6.95,-31.95,24.95,7.05,-30.55,M.yellow,{collide:false});
for(const [x,z] of [[23.55,-30.65],[24.85,-30.65],[23.55,-31.85],[24.85,-31.85]])box(x-.04,7.05,z-.04,x+.04,8.05,z+.04,M.steel,{collide:false});
box(23.5,8.05,-31.9,24.9,8.15,-30.6,M.steel,{collide:false});
for(const x of [23.85,24.2,24.55])box(x-.02,7.05,-30.62,x+.02,8.05,-30.58,M.steel,{collide:false,cast:false});
vault.visual=fuseMesh(vault.capM);vault.visual.position.set(24.2,7.5,-31.25);scene.add(vault.visual);
// pneumatic tube from the vault, over the wall, down to a mouth beside the fuse box
G.pipe(24.2,8.15,-31.25,24.2,9.7,-31.25,.2,M.steel);G.pipe(24.2,9.7,-31.25,24.2,9.7,-23.5,.2,M.steel);G.pipe(24.2,9.7,-23.5,24.2,8.45,-23.5,.2,M.steel);
{const mo=mesh(new THREE.CylinderGeometry(.34,.26,.3,14),M.copper);mo.position.set(24.2,8.3,-23.5);scene.add(mo);}
// release button on a post
const VBTN=new V3(26.1,7.05,-30.9);
box(25.85,6,-31.15,26.35,6.95,-30.65,M.dark);
const vbM=new THREE.MeshStandardMaterial({color:0xff2a1a,emissive:0xff2010,emissiveIntensity:.6,roughness:.4});
const vbtn=mesh(new THREE.CylinderGeometry(.28,.3,.18,16),vbM);vbtn.position.set(26.1,7.04,-30.9);scene.add(vbtn);
makeSign(27.7,6,-31.3,0,'FUSE VAULT',['FUSE VAULT — authorised electricians only.','In case of emergency (or rogue robots) PUNCH the big red RELEASE button.','Fuses travel by pneumatic tube to the main fuse box. Whoosh!'],'#7a1d10');
// 2. RACK: top of the ground-floor storage racks; a crate "staircase" leads up
const rack=addFuse({id:'rack',respawn:new V3(-24.5,4.25,-5.5),
  hint:"Some joker left one on TOP of the storage racks — ground floor, west side. Somebody stacked crates like stairs next to the racks: jump your way up!",
  loose:"The rack fuse is free! Carry it all the way up here — the stairs or the freight lift will do."});
{const cm=mat({map:T.crate,roughness:.45,metalness:.55});
 for(const [z1,h] of [[6.6,1.0],[5.4,2.0],[4.2,3.0]]){for(let y=0;y<h-.01;y+=1)box(-23.3,y,z1,-22.1,y+1,z1+1.2,cm,{tile:1});}}
makeSign(-21.4,0,9.2,0,'TOP SHELF: STAFF ONLY',['These crates are stacked like stairs. Very unsafe. Very climbable.','Jump (SPACE) from crate to crate, then hop onto the top of the rack. Something is glowing up there...']);
box(-24.95,4,-5.9,-24.05,4.25,-5.1,M.dark);
const clampM=new THREE.MeshStandardMaterial({color:0x2a2e34,emissive:0xff2010,emissiveIntensity:.25,roughness:.6,metalness:.5});
for(const [dx,dz,w,d] of [[0,-.41,.7,.12],[0,.41,.7,.12],[-.41,0,.12,.7],[.41,0,.12,.7]]){const b=mesh(new THREE.BoxGeometry(w,.32,d),clampM);b.position.set(-24.5+dx,4.41,-5.5+dz);scene.add(b);}
rack.visual=fuseMesh(rack.capM);rack.visual.position.set(-24.5,4.65,-5.5);scene.add(rack.visual);
// 3. PRESS: memory puzzle on the back of the press machine
const press=addFuse({id:'press',respawn:new V3(0,0,1.8),
  hint:"Press Line 2 swallowed one! Go round the BACK of the big press (ground floor, middle). Watch the four lamps, then punch the buttons in the same order.",
  loose:"The press coughed its fuse up behind the machine. Lift it and bring it here!"});
box(-2.7,.45,3.86,2.7,3.25,4,M.dark,{collide:false});box(-2.8,3.25,3.84,2.8,3.4,4,M.yellow,{collide:false,cast:false});
const PCOL=[0xff3030,0xffd020,0x30e060,0x3a8cff],PX=[-1.8,-.6,.6,1.8];
const pbtn=PX.map((x,i)=>{const bm=new THREE.MeshStandardMaterial({color:PCOL[i],emissive:PCOL[i],emissiveIntensity:.15,roughness:.4});const b=mesh(new THREE.CylinderGeometry(.27,.29,.16,16),bm);b.rotation.x=Math.PI/2;b.position.set(x,1.05,3.78);scene.add(b);
  const lm=new THREE.MeshBasicMaterial({color:new THREE.Color(PCOL[i]).multiplyScalar(.18)});const l=new THREE.Mesh(new THREE.CircleGeometry(.24,18),lm);l.rotation.y=Math.PI;l.position.set(x,2.0,3.84);scene.add(l);
  return {x,bm,lm,b,base:new THREE.Color(PCOL[i])};});
box(-.6,2.45,3.8,.6,2.5,3.86,M.steel,{collide:false});box(-.6,3.2,3.8,.6,3.25,3.86,M.steel,{collide:false});
press.visual=fuseMesh(press.capM);press.visual.rotation.z=Math.PI/2;press.visual.position.set(0,2.85,3.95);press.visual.userData.glow.position.set(0,0,-.3);scene.add(press.visual);
makeSign(-3.6,0,2.4,Math.PI,'PRESS RESET PANEL',['PRESS LINE 2 — JAMMED. (It ate a giant fuse.)','Stand by the panel: the four lamps flash the reset code.','Punch the buttons in the SAME order and the press will cough the fuse back up.']);
// 4. CRANE: fuse dangling under the overhead crane's load
const crane=addFuse({id:'crane',respawn:new V3(-10,0,1.5),
  hint:"And one is dangling from the overhead crane, way up high! Throw something metal at it to knock it down — hold right-click to charge, release to throw.",
  loose:"You knocked the crane fuse down! It's on the ground floor somewhere — follow the sparkle."});
const craneGrp=scene.children.find(o=>o.isGroup&&o.children.some(k=>k.geometry&&k.geometry.type==='TorusGeometry'&&Math.abs(k.position.y-11.3)<.01));
crane.visual=new THREE.Group();
{const ch=mesh(new THREE.CylinderGeometry(.035,.035,.45,6),M.black,false);ch.position.y=.62;crane.visual.add(ch);
 const f=fuseMesh(crane.capM);crane.visual.add(f);crane.visual.userData.glow=f.userData.glow;f.userData.glow.scale.setScalar(2.4);}
if(craneGrp){crane.visual.position.set(0,9.0,0);craneGrp.add(crane.visual);}else{crane.visual.position.set(0,9.0,0);scene.add(crane.visual);}
const craneWorld=new V3();
function cranePos(){if(craneGrp)craneWorld.set(craneGrp.position.x,9.0,craneGrp.position.z);else craneWorld.set(Math.sin(G.time*.12)*24,9.0,0);return craneWorld;}

// ---------- fuse props ----------
function makeFuseProp(f,x,y,z,vel){
  const obj=fuseMesh(f.capM);scene.add(obj);
  const p={type:'fuse',obj,mats:[f.capM],r:.32,h:.8,pos:new V3(x,y,z),vel:vel?vel.clone():new V3(),ext:new V3(),home:f.respawn.clone(),grounded:false,wasGrounded:false,groundCol:null,solidProps:true,canStep:false,bounce:.3,held:false,thrown:false,thrownT:0,power:0,sleep:false,sleepT:0,spin:new V3(),dead:false,fuse:f};
  p.box={min:new V3(x-p.r,y,z-p.r),max:new V3(x+p.r,y+p.h,z+p.r),prop:p};obj.position.set(x,y+p.h/2,z);props.push(p);f.prop=p;return p;
}
function release(f,x,y,z,vel){
  if(!f.locked)return;f.locked=false;
  if(f.visual){f.visual.visible=false;}
  if(c.state==='todo')c.start();
  makeFuseProp(f,x,y,z,vel);sparks(new V3(x,y+.4,z),20,0xffe080,5);prog();
}
function respawn(f,why){
  const p=f.prop;if(!p||f.installed)return;
  if(p.held&&tk.obj===p){p.held=false;tk.state='idle';tk.obj=null;}
  puff(new V3(p.pos.x,p.pos.y+.4,p.pos.z),6,0xcfd3d8,.7);
  p.pos.copy(f.respawn);p.vel.set(0,0,0);p.sleep=false;p.sleepT=0;p.thrown=false;p.held=false;G.setGlow(p,0,0);f.lostT=0;
  sparks(new V3(p.pos.x,p.pos.y+.4,p.pos.z),16,0xffe080,4);
  if(why)toast(why,'warn');
}
const inRack=(x,z)=>x>-31.6&&x<-23.4&&z>-8.1&&z<8.1;
function unreachable(p){
  const y=p.pos.y;if(y<3.2)return false;if(Math.abs(y-6)<.5||Math.abs(y-12)<.5)return false;
  if(inRack(p.pos.x,p.pos.z)&&y<4.6)return false; // rack top (the fuse's own pedestal is at 4.25)if(p.groundCol&&p.groundCol.prop)return false;return true;
}

// ---------- installing ----------
let installed=0;const anims=[];
function nInstalled(){return fuses.filter(f=>f.installed).length;}
function prog(){installed=nInstalled();if(c.state==='active')c.setProgress('Fuses '+installed+'/4');}
function install(f){
  const p=f.prop;let s=sockets.find(k=>!k.used&&Math.abs(k.x-p.pos.x)<.01);
  if(!s){let bd=1e9;for(const k of sockets)if(!k.used){const d=Math.abs(k.x-p.pos.x);if(d<bd){bd=d;s=k;}}}
  s.used=true;f.installed=true;
  if(p.held||tk.obj===p){p.held=false;if(tk.obj===p){tk.state='idle';tk.obj=null;}}
  G.setGlow(p,0,0);p.dead=true;const i=props.indexOf(p);if(i>=0)props.splice(i,1);
  p.obj.userData.glow.visible=false;
  if(c.state==='todo')c.start();
  anims.push({o:p.obj,from:p.obj.position.clone(),r0:p.obj.rotation.clone(),to:new V3(s.x,7.9,-23.32),t:0,s});
}
function zap(pos,big){
  sparks(pos,big?40:26,0x9ae8ff,big?9:7);sparks(pos,12,0xffe080,5);
  noise(.4,.45,4500,'highpass');tone(70,.45,'sawtooth',.13,1400);tone(1900,.18,'square',.05,240,.05);
  G.shake=Math.max(G.shake,big?.5:.22);
}
function finishInstall(a){
  const s=a.s;s.lm.color.setHex(0x40ff60);a.o.userData.fil.material=filM;
  zap(a.o.position,false);shockwave(new V3(a.o.position.x,6,a.o.position.z+.5),2.2,0x80e0ff);
  prog();drawMeter(installed,true);setTimeout(()=>drawMeter(installed,false),260);
  if(installed<4)toast(`ZZZAP! Fuse installed — ${installed}/4`,'good');
  else startPowerOn();
}

// ---------- power-on finale ----------
let powerT=-1,lightList=null;
function startPowerOn(){
  powerT=0;lightList=[];scene.traverse(o=>{if(o.isLight)lightList.push({l:o,base:o.intensity});});
  toast('ALL FOUR FUSES IN! Main power... coming... ON!','gold');zap(BOX,true);
}
function updatePower(dt){
  if(powerT<0)return;const t0=powerT;powerT+=dt;const t=powerT;
  if(t<2.2){
    const on=t<.4?false:Math.random()<(t-.4)/1.8;
    for(const L of lightList)L.l.intensity=L.base*(on?1:.12);
    powM.color.setHex(on?0xffffff:0x2a2a2a);
    if(Math.floor(t*8)!==Math.floor(t0*8)){noise(.08,.12,3000,'bandpass');if(Math.random()<.5)sparks(new V3(rand(25.5,29.5),rand(7,9.4),-23.3),5,0x9ae8ff,4);}
  }else{
    for(const L of lightList)L.l.intensity=L.base*1.2;powM.color.setHex(0xffffff);powerT=-1;
    sfx.win();zap(BOX,true);
    const cp=new V3(27.5,6.3,-21.5);
    for(let i=0;i<12;i++){const a=rand(0,6.28);addPickup('bolt',cp.x,6.3,cp.z,new V3(Math.cos(a)*rand(1,3),rand(5,8),Math.sin(a)*rand(1,3)+1.2));}
    addPickup('chip',27.5,6,-20.8);
    c.complete('the factory has power again! +bolts & a golden microchip');
  }
}

// ---------- Sparky Sue's lines ----------
function sueLines(){
  const n=nInstalled();
  if(c.state==='done')return["Look at those lights! Bright as a brand-new bulb.","Thanks, Boltley. Best electrician's assistant I ever had. And the only one who can lift fuses with his brain."];
  const left=fuses.filter(f=>!f.installed);
  const hints=left.map(f=>f.locked?f.hint:f.loose);
  if(c.state==='todo')return["Bzzzt! Oh — hi there! Sparky Sue, factory electrician. Mind the loose wires.",
    "Those rogue bots blew all FOUR giant fuses and hid them around the factory. No fuses, no proper power!",
    "They're big glowing glass fuses with metal caps — so you can lift them with your mind (right-click). Look for the golden sparkles.",
    ...hints,"Bring each one close to this fuse box and it'll snap right in. Then — LIGHTS ON!"];
  return [n?`${n} of 4 fuses in. The box is humming nicely!`:"No fuses in yet. The box is sulking.",...hints,
    "Tip: if a fuse goes missing, it rolls back to where you found it."];
}

// ---------- press memory puzzle ----------
const S={st:'wait',seq:[],i:0,t:0,idle:0,lit:-1,popT:0};
function lamp(k,on){for(let i=0;i<4;i++){const b=pbtn[i],o=(k===i||k===9)&&on;b.lm.color.copy(b.base).multiplyScalar(o?1:.18);b.bm.emissiveIntensity=o?1.2:.15;}}
function newSeq(){S.seq=[];for(let i=0;i<4;i++)S.seq.push(Math.floor(Math.random()*4));S.st='show';S.i=0;S.t=-.6;S.lit=-1;}
function nearPanel(){return player.pos.y<1.2&&Math.abs(player.pos.x)<3.6&&player.pos.z<4&&player.pos.z>-.5;}
function updatePress(dt){
  if(S.popT>0){S.popT-=dt;if(S.popT<=0){release(press,0,3.6,4.55,new V3(0,7,-3.6));sfx.clang(1);toast('The press coughed up a GIANT FUSE! Lift it with right-click.','good');}return;}
  if(!press.locked)return;
  S.t+=dt;const near=nearPanel();
  if(S.st==='wait'){lamp(-1);if(near){newSeq();toast('Watch the lamps... then punch the buttons in the same order!','');}return;}
  if(!near&&S.st!=='done'){S.st='wait';lamp(-1);return;}
  if(S.st==='show'){
    if(S.t<0){lamp(-1);return;}
    const k=Math.floor(S.t/.75),ph=S.t-k*.75;
    if(k>=S.seq.length){lamp(-1);S.st='input';S.i=0;S.idle=0;toast('Your turn! Punch the buttons.','');return;}
    const on=ph<.5;lamp(S.seq[k],on);if(on&&S.lit!==k){S.lit=k;tone(330+S.seq[k]*110,.35,'square',.05);}
    return;
  }
  if(S.st==='input'){S.idle+=dt;if(S.lit>=0&&S.t>.25){lamp(-1);S.lit=-1;}if(S.idle>9){toast('Watch again...','');S.st='show';S.t=-.4;S.lit=-1;}return;}
  if(S.st==='fail'){lamp(-1);if(Math.floor(S.t*6)%2===0)for(const b of pbtn)b.lm.color.setHex(0xff2010);if(S.t>1.2){newSeq();}return;}
}
function pressPunch(k){
  if(S.st!=='input')return;S.idle=0;lamp(k,true);S.lit=k;S.t=0;tone(330+k*110,.25,'square',.06);
  if(S.seq[S.i]!==k){S.st='fail';S.t=0;tone(120,.5,'sawtooth',.12,60);toast('BZZT! Wrong order — watch again.','warn');return;}
  S.i++;
  if(S.i>=S.seq.length){S.st='done';lamp(9,true);G.shake=.4;sfx.slam(.6);puff(new V3(0,3.8,5),10,0x8a8f96,1.2);
    S.popT=.45;}
}

// ---------- punches (vault button + press buttons) ----------
let prevPT=0;const _f=new V3();
function onPunch(){
  const fx=Math.sin(player.facing),fz=Math.cos(player.facing);
  _f.set(player.pos.x+fx*.75,0,player.pos.z+fz*.75);
  if(vault.locked&&Math.abs(player.pos.y-6)<.6&&Math.hypot(_f.x-VBTN.x,_f.z-VBTN.z)<.8){
    vbtn.position.y=6.98;setTimeout(()=>vbtn.position.y=7.04,250);vbM.emissiveIntensity=2;sfx.punch();
    vault.locked='tube';vault.tubeT=0;noise(.9,.35,1400,'bandpass');tone(200,.8,'sine',.08,900);puff(new V3(24.2,8.3,-31.25),6,0xcfd3d8,.6);
    vault.visual.visible=false;toast('WHOOSH! The fuse zoomed into the pneumatic tube!','good');return;
  }
  if(press.locked&&nearPanel()&&player.pos.z>2.3){let best=-1,bd=.7;for(let i=0;i<4;i++){const d=Math.hypot(_f.x-PX[i],_f.z-3.8);if(d<bd){bd=d;best=i;}}if(best>=0)pressPunch(best);}
}

// ---------- main tick ----------
const _a=new V3(),_b=new V3(),_cp=new V3();
let sparkT=0,hintT=0;
G.onTick(dt=>{
  const t=G.time;
  // punch detection (punchT is set to .3 by punch())
  if(player.punchT>prevPT+.05)onPunch();prevPT=player.punchT;
  updatePress(dt);
  // pneumatic tube travel
  if(vault.locked==='tube'){vault.tubeT+=dt;if(vault.tubeT>1.1){vault.locked=true;release(vault,24.2,7.6,-23.25,new V3(0,1.5,2.6));vbM.emissiveIntensity=.15;vbM.color.setHex(0x40ff60);vbM.emissive.setHex(0x20a030);puff(new V3(24.2,8.1,-23.2),8,0xcfd3d8,.7);sfx.clang(.8);toast('...and it popped out next to the fuse box! Crawl back out and lift it in.','good');}}
  // rack clamp
  if(rack.locked&&player.pos.y>3.85&&Math.hypot(player.pos.x+24.5,player.pos.z+5.5)<2.2){clampM.emissive.setHex(0x20ff40);clampM.emissiveIntensity=.5;sfx.bleep();tone(600,.3,'sine',.08,1200);
    release(rack,-24.5,4.25,-5.5);toast('Magnet clamp released! Lift the fuse with right-click and carry it to Sparky Sue.','good');}
  // crane: knock the fuse off with a thrown prop
  if(crane.locked){const cpw=cranePos();
    for(const p of props){if(p.held||p.dead||p.fuse===crane)continue;const sp=p.vel.length();if(!(p.thrown||sp>8))continue;
      _b.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);_a.copy(_b).addScaledVector(p.vel,-dt*1.5);
      // closest point on segment a-b to cpw
      _cp.copy(_b).sub(_a);const L2=_cp.lengthSq();let u=L2>1e-6?clamp(_cp.dot(_f.copy(cpw).sub(_a))/L2,0,1):0;_cp.multiplyScalar(u).add(_a);
      if(_cp.distanceTo(cpw)<.95+p.r){
        crane.visual.visible=false;sfx.clang(1);sparks(cpw,24,0xffe080,6);G.shake=Math.max(G.shake,.2);
        release(crane,cpw.x,cpw.y-.4,cpw.z,new V3(p.vel.x*.04,1,p.vel.z*.04));p.vel.multiplyScalar(-.3);
        toast('BONK! The fuse fell off the crane!','good');break;}
    }}
  // released fuses: install near box, respawn when lost, sparkle
  for(const f of fuses){
    const p=f.prop;if(!p||f.installed)continue;
    const cy=p.pos.y+p.h/2;
    if(!(p.held&&tk.state==='charging')&&Math.hypot(p.pos.x-BOX.x,p.pos.z-BOX.z)<2.6&&cy>6&&cy<10.5){install(f);continue;}
    if(p.pos.y<-3||Math.abs(p.pos.x)>32.5||Math.abs(p.pos.z)>32.5){respawn(f,'A fuse got lost — it zipped back to its hiding spot!');continue;}
    if(!p.held&&p.sleep&&unreachable(p)){f.lostT+=dt;if(f.lostT>4)respawn(f,'That fuse landed somewhere silly — it zipped back to its hiding spot!');}else f.lostT=0;
    const g=p.obj.userData.glow;g.material.opacity=.45+Math.sin(t*4+fuses.indexOf(f))*.25;
  }
  for(const f of fuses)if(f.locked&&f.visual&&f.visual.visible){const g=f.visual.userData.glow;if(g)g.material.opacity=.55+Math.sin(t*4+fuses.indexOf(f))*.3;}
  // occasional sparkle particles at hidden fuses near the player
  sparkT-=dt;if(sparkT<=0){sparkT=.35;for(const f of fuses){if(f.installed)continue;let pos=null;
    if(f.prop){pos=_a.set(f.prop.pos.x,f.prop.pos.y+.5,f.prop.pos.z);}else if(f.visual&&f.visual.visible){pos=f===crane?_a.copy(cranePos()):f.visual.getWorldPosition(_a);}
    if(pos&&pos.distanceTo(player.pos)<30)sparks(pos,2,0xfff0a0,1.6);}}
  // installing animation
  for(let i=anims.length-1;i>=0;i--){const a=anims[i];a.t+=dt/.4;const k=Math.min(1,a.t);a.o.position.lerpVectors(a.from,a.to,k*k*(3-2*k));a.o.rotation.set(lerp(a.r0.x,0,k),lerp(a.r0.y,0,k),lerp(a.r0.z,0,k));if(k>=1){anims.splice(i,1);finishInstall(a);}}
  updatePower(dt);
  // a gentle nudge when carrying a fuse
  hintT-=dt;if(hintT<=0&&tk.obj&&tk.obj.fuse){hintT=20;toast('Carry the fuse to the fuse box on Floor 2 east (by Sparky Sue).','');}
});
// expose for tests / other modules
G.fuses={fuses,sockets,c,S,cranePos,release,respawn,get installed(){return nInstalled();}};
