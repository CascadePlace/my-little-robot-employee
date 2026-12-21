// ================= SIDE MISSION (Afterlight): POWER SURGE — the Starlight Relay =================
// Zone x 673..707, z -22..12 (entrance on the west side, facing the plaza). Afterlight's Starlight Relay
// went dark: its four star-crystal fuses were scattered around the zone, each guarded by a skill:
//  shrine - crawl through the low tunnel into the sealed Star Shrine and punch the release switch
//  stack  - jump up the floating crystal platforms; the clamp on top lets go when you land
//  chimes - memory: punch the four chimes in the order they light up
//  moon   - throw metal at the fuse dangling from the slowly orbiting moon-lantern
// Released fuses are liftable props (type 'fuse'); bring one near the relay and it snaps in.
const G=window.MLRE;
const {THREE,V3,M,T,mat,mesh,box,props,player,tk,toast,sfx,tone,noise,sparks,puff,shockwave,rand,lerp,clamp,makeSign,makeHuman,addPickup}=G;
const RG=G.regions.afterlight,root=RG.root,here=()=>G.currentRegion==='afterlight';
const c=G.registerChallenge({id:'fuses',name:'Power Surge',where:'Starlight Relay, Afterlight east',region:'afterlight',kind:'side'});
const DONE=c.state==='done';
G.PROPNAME.fuse='star fuse';
const ZX1=673,ZX2=707,ZZ1=-22,ZZ2=12;

// ---------- helpers: everything lives in the Afterlight region root ----------
const add=o=>{root.add(o);return o;};
function rb(x1,y1,z1,x2,y2,z2,m,o){const b=box(x1,y1,z1,x2,y2,z2,m,o);if(b.mesh)root.add(b.mesh);return b;}
function sign(x,y,z,rot,title,lines,bg){makeSign(x,y,z,rot,title,lines,bg);const sc=G.scene.children;root.add(sc[sc.length-1]);}

// ---------- shared geometry / materials (spirit style) ----------
const stoneM=mat({color:0x2b2552,roughness:.85,metalness:.1});
const stone2M=mat({color:0x3a3270,roughness:.8,metalness:.15});
const trimM=mat({color:0x7fd8ff,emissive:0x3fb6ff,emissiveIntensity:1.1,roughness:.4});
const brassM=mat({color:0xd6a64e,metalness:.55,roughness:.4,emissive:0x3a2508,emissiveIntensity:.6});
const crystM=new THREE.MeshStandardMaterial({color:0xb79cff,emissive:0x7a4cff,emissiveIntensity:.7,roughness:.15,metalness:.1,transparent:true,opacity:.85});
const glowTex=T.glow;
const sprite=(color,s,op=.7)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:op}));sp.scale.setScalar(s);return sp;};
const FG={cap:new THREE.CylinderGeometry(.3,.3,.13,16),glass:new THREE.CylinderGeometry(.23,.23,.56,8),core:new THREE.OctahedronGeometry(.15,0),
  band:new THREE.CylinderGeometry(.31,.31,.05,16),ring:new THREE.TorusGeometry(.13,.02,6,14)};
const glassM=new THREE.MeshStandardMaterial({color:0xd8ecff,roughness:.05,metalness:.1,transparent:true,opacity:.36,emissive:0x5a7aff,emissiveIntensity:.45,depthWrite:false});
const coreM=new THREE.MeshBasicMaterial({color:0xfff0a8});
const deadCoreM=new THREE.MeshBasicMaterial({color:0x5a5070});
function fuseMesh(capM){
  const g=new THREE.Group();
  for(const y of [-.335,.335]){const cp=mesh(FG.cap,capM);cp.position.y=y;g.add(cp);const b=mesh(FG.band,capM,false);b.position.y=y*.82;g.add(b);}
  g.add(new THREE.Mesh(FG.glass,glassM));
  const core=new THREE.Mesh(FG.core,coreM);g.add(core);
  for(const y of [-.15,.15]){const k=new THREE.Mesh(FG.ring,coreM);k.rotation.x=Math.PI/2;k.position.y=y;g.add(k);}
  const sp=sprite(0xffe9a0,1.6);g.add(sp);g.userData.glow=sp;g.userData.core=core;
  return g;
}
const capMat=()=>mat({color:0xd6a64e,metalness:.55,roughness:.35});

// ---------- the Starlight Relay (zone centre, sockets on its west face) ----------
const BOX=new V3(688.0,1.75,-5);
const SOCKZ=[-6.3,-5.43,-4.57,-3.7];
rb(687.6,0,-7.8,691.2,.3,-2.2,stone2M);
rb(687.55,.3,-7.85,691.25,.36,-2.15,trimM,{collide:false,cast:false});
rb(688.4,.3,-7,690.4,3.6,-3,stoneM);
for(const [x,z] of [[688.35,-7.05],[688.35,-2.95],[690.45,-7.05],[690.45,-2.95]])rb(x-.06,.3,z-.06,x+.06,3.6,z+.06,trimM,{collide:false,cast:false});
rb(688.3,3.6,-7.1,690.5,3.75,-2.9,brassM,{collide:false});
const sockets=SOCKZ.map(z=>{
  rb(688.05,1.22,z-.36,688.4,1.36,z+.36,brassM,{collide:false});rb(688.05,2.14,z-.36,688.4,2.28,z+.36,brassM,{collide:false});
  const lm=new THREE.MeshBasicMaterial({color:0xff4070});const l=add(new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),lm));l.position.set(688.33,2.45,z);
  return {z,lm,used:false};
});
// meter (canvas) above the sockets
const meterC=G.makeCanvas(256,140),meterT=new THREE.CanvasTexture(meterC);meterT.colorSpace=THREE.SRGBColorSpace;
const meter=add(new THREE.Mesh(new THREE.PlaneGeometry(1.7,.93),new THREE.MeshBasicMaterial({map:meterT})));meter.position.set(688.38,3.05,-5);meter.rotation.y=-Math.PI/2;
function drawMeter(n,flash){
  const g=meterC.getContext('2d');g.fillStyle='#120e2a';g.fillRect(0,0,256,140);g.strokeStyle='#8fd8ff';g.lineWidth=7;g.strokeRect(4,4,248,132);
  g.textAlign='center';g.fillStyle='#bfe9ff';g.font='bold 24px Trebuchet MS, sans-serif';g.fillText(n>=4?'RELAY ONLINE':'STAR FUSES',128,34);
  g.font='bold 44px Trebuchet MS, sans-serif';g.fillStyle=n>=4?'#ffe680':'#ffffff';g.fillText(n+' / 4',128,80);
  for(let i=0;i<4;i++){g.fillStyle=i<n?(flash?'#ffffff':'#ffd84a'):'#2a1a40';g.fillRect(28+i*52,96,44,28);g.strokeStyle='#000';g.lineWidth=3;g.strokeRect(28+i*52,96,44,28);}
  meterT.needsUpdate=true;
}
drawMeter(0);
// the big star crystal on top + a beam of light for the finale
const starM=new THREE.MeshStandardMaterial({color:0x8a78c8,emissive:0x5a3cc0,emissiveIntensity:.25,roughness:.2,metalness:.2});
const star=add(mesh(new THREE.OctahedronGeometry(.75,0),starM));star.position.set(689.4,4.75,-5);star.scale.set(1,1.4,1);
const starGlow=add(sprite(0xffe9a0,3.5,0));starGlow.position.copy(star.position);
const beamM=new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const beam=add(new THREE.Mesh(new THREE.CylinderGeometry(.45,.9,60,16,1,true),beamM));beam.position.set(689.4,35,-5);beam.visible=false;
sign(679.5,0,-8.5,-Math.PI/2,'MISSION: POWER SURGE',['THE STARLIGHT RELAY — powers every star-lamp on this island. Status: very, very dark.','Four star-crystal fuses got scattered around the zone. Look for the golden sparkles!','Lift a fuse with your mind (right-click) and bring it close to the relay — it snaps right in.','Ask Sparky Sue where they are.'],'#2a1f5a');

// ---------- zone star-lamps + glowing power lines (dark until the relay is back on) ----------
const lampM=new THREE.MeshStandardMaterial({color:0x6a5a90,emissive:0xffd884,emissiveIntensity:.08,roughness:.3});
const lineM=new THREE.MeshBasicMaterial({color:0x2a2448});
const lampGlows=[];
const LAMPS=[[680,-20.5],[690,-21],[706,-9],[706,5],[690,11],[679,10.5]];
for(const [x,z] of LAMPS){
  rb(x-.18,0,z-.18,x+.18,2.1,z+.18,stoneM);rb(x-.26,2.1,z-.26,x+.26,2.2,z+.26,brassM,{collide:false});
  const cr=add(mesh(new THREE.OctahedronGeometry(.32,0),lampM,false));cr.position.set(x,2.55,z);cr.scale.set(1,1.4,1);
  const gl=add(sprite(0xffe2a0,2.6,0));gl.position.set(x,2.55,z);lampGlows.push(gl);
  // a flat glowing strip from the relay base to the lamp
  const ax=689.4,az=-5,dx=x-ax,dz=z-az,len=Math.hypot(dx,dz)-2.6;
  const strip=add(new THREE.Mesh(new THREE.BoxGeometry(.12,.03,len),lineM));const k=(2.6+len/2)/Math.hypot(dx,dz);
  strip.position.set(ax+dx*k,.02,az+dz*k);strip.rotation.y=Math.atan2(dx,dz);
}

// ---------- Sparky Sue ----------
const SUE=makeHuman(681,0,-1.5,-Math.PI/2,{name:'Sparky Sue',skin:0xc98e62,shirt:0x6a5ad8,pants:0x2b2b52,hat:0xffd84a,lines:()=>sueLines(),onEnd:()=>{if(c.state==='todo'){c.start();prog();}}});
root.add(SUE.g);

// ---------- the four fuses ----------
const fuses=[];
function addFuse(def){const f=Object.assign({locked:true,installed:false,prop:null,lostT:0,capM:capMat()},def);fuses.push(f);return f;}

// 1. SHRINE: sealed Star Shrine (NE), only reachable by crawling through the low tunnel on its west side
const shrine=addFuse({id:'shrine',respawn:new V3(694.5,0,-10.5),
  hint:"One is locked inside the sealed Star Shrine, up in the north-east corner. Crouch (C) and crawl through the low tunnel on its west side, then punch the glowing release switch.",
  loose:"The shrine fuse phased out through the roof and landed just south of the shrine. Lift it over here!"});
{ // shrine walls (x 697..705, z -20..-12), tunnel opening z -16.6..-15.4
  rb(697,0,-20,705,3.2,-19.6,stoneM);rb(697,0,-12.4,705,3.2,-12,stoneM);rb(704.6,0,-19.6,705,3.2,-12.4,stoneM);
  rb(697,0,-19.6,697.4,3.2,-16.6,stoneM);rb(697,0,-15.4,697.4,3.2,-12.4,stoneM);rb(697,.85,-16.6,697.4,3.2,-15.4,stoneM);
  rb(696.8,3.2,-20.2,705.2,3.6,-11.8,stone2M);rb(696.75,3.6,-20.25,705.25,3.68,-11.75,trimM,{collide:false,cast:false});
  // a little dome on the roof
  const dome=add(mesh(new THREE.SphereGeometry(1.6,16,8,0,Math.PI*2,0,Math.PI/2),stone2M));dome.position.set(701,3.68,-16);
  const tip=add(mesh(new THREE.OctahedronGeometry(.35,0),crystM,false));tip.position.set(701,5.6,-16);tip.scale.set(1,1.6,1);
  // the crawl tunnel x 692..697 (ceiling at 0.85: only a crouching robot fits)
  rb(692,0,-16.8,697,1.3,-16.6,stoneM);rb(692,0,-15.4,697,1.3,-15.2,stoneM);rb(692,.85,-16.6,697,1.3,-15.4,stoneM);
  rb(691.9,1.3,-16.85,697,1.36,-15.15,trimM,{collide:false,cast:false});
  for(const z of [-16.62,-15.38])rb(691.92,0,z-.04,692,.9,z+.04,trimM,{collide:false,cast:false});
  rb(691.92,.85,-16.62,692,.93,-15.38,trimM,{collide:false,cast:false});
  G.ventMouths.push(new V3(691.6,0,-16),new V3(697.8,0,-16));
  // interior: altar with the fuse in a beam of light
  rb(702,0,-16.6,703.2,.9,-15.4,stone2M);rb(701.95,.9,-16.65,703.25,.96,-15.35,trimM,{collide:false,cast:false});
  const cl=add(mesh(new THREE.OctahedronGeometry(.4,0),crystM,false));cl.position.set(704,.6,-19);
  const cl2=add(mesh(new THREE.OctahedronGeometry(.3,0),crystM,false));cl2.position.set(698.2,.5,-13.2);
}
shrine.visual=fuseMesh(shrine.capM);shrine.visual.position.set(702.6,1.5,-16);add(shrine.visual);
const altarBeam=add(new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,2.2,12,1,true),new THREE.MeshBasicMaterial({color:0x9fd8ff,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})));altarBeam.position.set(702.6,2.05,-16);
const SBTN=new V3(699.5,0,-18.6);
rb(699.25,0,-18.85,699.75,.95,-18.35,stoneM);
const sbM=new THREE.MeshStandardMaterial({color:0x40d0ff,emissive:0x30a0ff,emissiveIntensity:.8,roughness:.4});
const sbtn=add(mesh(new THREE.CylinderGeometry(.27,.29,.18,16),sbM));sbtn.position.set(699.5,1.04,-18.6);
sign(690.6,0,-18.6,-Math.PI/2,'STAR SHRINE',['STAR SHRINE — sealed tight. (Somebody lost the door.)','Small robots may crawl in through the low tunnel: crouch with C.','Inside, PUNCH the glowing release switch and the fuse will phase right out.'],'#2a1f5a');

// 2. STACK: floating crystal platforms (SE); the fuse sits in a star clamp on the top one
const stack=addFuse({id:'stack',respawn:new V3(701.5,0,.5),
  hint:"One is up on the highest floating platform in the south-east corner. Jump (SPACE) from platform to platform all the way up — the star clamp lets go when you land on top.",
  loose:"The platform fuse is free! Bring it down and over to the relay."});
const PLATS=[[693.5,7.5,1,.9],[696.5,9,2,.9],[699.8,9,3,.9],[702.5,7,4,.9],[703,3.5,5,1.3]];
const platCryG=new THREE.OctahedronGeometry(.3,0),platCry=[];
for(const [x,z,y,s] of PLATS){
  rb(x-s,y-.35,z-s,x+s,y,z+s,stone2M);rb(x-s-.04,y-.04,z-s-.04,x+s+.04,y+.02,z+s+.04,trimM,{collide:false,cast:false});
  const k=add(mesh(platCryG,crystM,false));k.position.set(x,y-.75,z);k.scale.set(1,1.8,1);platCry.push(k);
}
rb(702.55,5,3.05,703.45,5.25,3.95,stoneM);
const clampM=new THREE.MeshStandardMaterial({color:0x2a2440,emissive:0xff3070,emissiveIntensity:.35,roughness:.6,metalness:.5});
for(const [dx,dz,w,d] of [[0,-.41,.7,.12],[0,.41,.7,.12],[-.41,0,.12,.7],[.41,0,.12,.7]]){const b=add(mesh(new THREE.BoxGeometry(w,.32,d),clampM));b.position.set(703+dx,5.41,3.5+dz);}
stack.visual=fuseMesh(stack.capM);stack.visual.position.set(703,5.65,3.5);add(stack.visual);
sign(692,0,-1.2,-Math.PI/2,'SKY STEPS',['Floating crystal platforms. Perfectly safe. Mostly.','Jump (SPACE) from one to the next. Something is glowing on the top step...'],'#2a1f5a');

// 3. CHIMES: memory panel (NW) — the chimes light up in order, punch them in the same order
const chimes=addFuse({id:'chimes',respawn:new V3(683,0,-16.5),
  hint:"One is locked in the glass case on top of the Memory Chimes, north-west corner. Stand in front: the four chimes light up in a pattern. Punch them in the SAME order!",
  loose:"The chimes tossed their fuse out in front of the arch. Lift it and bring it here!"});
rb(680,0,-20,680.6,3.6,-19.4,stoneM);rb(685.4,0,-20,686,3.6,-19.4,stoneM);rb(680.6,0,-20,685.4,3.0,-19.5,stoneM);
rb(679.9,3.6,-20.1,686.1,3.85,-19.3,stone2M);rb(679.85,3.85,-20.15,686.15,3.9,-19.25,trimM,{collide:false,cast:false});
const PCOL=[0xff5a8a,0xffd040,0x50f0a0,0x50a8ff],PX=[681.2,682.4,683.6,684.8],CHZ=-19.25,PNOTE=[523,659,784,1046];
const chimeG=new THREE.CylinderGeometry(.22,.3,.7,12),orbG=new THREE.SphereGeometry(.2,14,10);
const pbtn=PX.map((x,i)=>{const bm=new THREE.MeshStandardMaterial({color:PCOL[i],emissive:PCOL[i],emissiveIntensity:.12,roughness:.3,metalness:.4});const b=add(mesh(chimeG,bm));b.position.set(x,1.05,CHZ);
  rb(x-.03,1.4,CHZ-.03,x+.03,1.75,CHZ+.03,brassM,{collide:false,cast:false});
  const lm=new THREE.MeshBasicMaterial({color:new THREE.Color(PCOL[i]).multiplyScalar(.18)});const l=add(new THREE.Mesh(orbG,lm));l.position.set(x,2.2,CHZ);
  return {x,bm,lm,b,base:new THREE.Color(PCOL[i])};});
rb(680.6,1.75,-19.5,685.4,1.85,-19.2,brassM,{collide:false});
// glass case on top of the arch
const caseM=new THREE.MeshStandardMaterial({color:0xd8ecff,transparent:true,opacity:.25,roughness:.05,depthWrite:false});
const caseMesh=add(new THREE.Mesh(new THREE.BoxGeometry(1.1,.75,.75),caseM));caseMesh.position.set(683,4.28,-19.7);
chimes.visual=fuseMesh(chimes.capM);chimes.visual.rotation.z=Math.PI/2;chimes.visual.position.set(683,4.28,-19.7);add(chimes.visual);
sign(678.6,0,-15.5,-Math.PI/2,'MEMORY CHIMES',['THE MEMORY CHIMES — they ate a star fuse. (They do that.)','Stand in front of the arch and watch: the chimes light up in a pattern.','Punch them in the SAME order and they will spit the fuse back out.'],'#2a1f5a');

// 4. MOON: the fuse dangles from a moon-lantern circling the tall spire (SW)
const moon=addFuse({id:'moon',respawn:new V3(688,0,3.5),
  hint:"And one is dangling under the moon-lantern that circles the tall spire in the south-west! Throw something metal at it — hold right-click to charge, let go to throw. There are crates by the spire.",
  loose:"You knocked the moon fuse down! It's on the ground by the spire — follow the sparkle."});
const SP={x:684,z:6,y:7.2,r:4,w:.32};
rb(683.6,0,5.6,684.4,7.4,6.4,stoneM);rb(683.2,0,5.2,684.8,.4,6.8,stone2M);
for(const [x,z] of [[683.55,5.55],[684.45,5.55],[683.55,6.45],[684.45,6.45]])rb(x-.05,.4,z-.05,x+.05,7.4,z+.05,trimM,{collide:false,cast:false});
const spTip=add(mesh(new THREE.OctahedronGeometry(.4,0),crystM,false));spTip.position.set(684,8,6);spTip.scale.set(1,1.6,1);
const arm=add(new THREE.Group());arm.position.set(SP.x,SP.y,SP.z);
{const bar=mesh(new THREE.BoxGeometry(SP.r,.12,.12),brassM,false);bar.position.x=SP.r/2;arm.add(bar);
 const moonM=new THREE.MeshStandardMaterial({color:0xfff6d0,emissive:0xffe9a0,emissiveIntensity:.9,roughness:.5});
 const mn=mesh(new THREE.SphereGeometry(.42,16,12),moonM,false);mn.position.set(SP.r,-.55,0);arm.add(mn);
 const cap=mesh(new THREE.CylinderGeometry(.2,.3,.16,12),brassM,false);cap.position.set(SP.r,-.08,0);arm.add(cap);
 const mg=sprite(0xfff2c0,2.4,.6);mg.position.set(SP.r,-.55,0);arm.add(mg);
 const ch=mesh(new THREE.CylinderGeometry(.03,.03,.5,6),brassM,false);ch.position.set(SP.r,-1.15,0);arm.add(ch);}
moon.visual=new THREE.Group();
{const f=fuseMesh(moon.capM);moon.visual.add(f);moon.visual.userData.glow=f.userData.glow;f.userData.glow.scale.setScalar(2.4);}
moon.visual.position.set(SP.r,-1.8,0);arm.add(moon.visual);
const moonW=new V3();
function moonPos(){const a=arm.rotation.y;return moonW.set(SP.x+Math.cos(a)*SP.r,SP.y-1.8,SP.z-Math.sin(a)*SP.r);}
const ammo=[];
for(const [t,x,z] of [['crate',680.5,2],['crate',687.5,9.5],['drum',680,9],['gear',688.5,1.2],['crate',678.5,5.5]]){const p=G.addProp(t,x,0,z);root.add(p.obj);if(t==='crate')p.mats[0].color.setHex(0xc0b4ff);ammo.push(p);}
sign(679,0,1.6,-Math.PI/2,'MOON-LANTERN',['The moon-lantern circles the spire all night long.','Something glowing is dangling underneath it...','Lift a crate (right-click), HOLD right-click to charge, LET GO to throw. Lead your target!'],'#2a1f5a');

// ---------- fuse props ----------
function makeFuseProp(f,x,y,z,vel){
  const obj=add(fuseMesh(f.capM));
  const p={type:'fuse',obj,mats:[f.capM],r:.32,h:.8,pos:new V3(x,y,z),vel:vel?vel.clone():new V3(),ext:new V3(),home:f.respawn.clone(),grounded:false,wasGrounded:false,groundCol:null,solidProps:true,canStep:false,bounce:.3,held:false,thrown:false,thrownT:0,power:0,sleep:false,sleepT:0,spin:new V3(),dead:false,fuse:f};
  p.box={min:new V3(x-p.r,y,z-p.r),max:new V3(x+p.r,y+p.h,z+p.r),prop:p};obj.position.set(x,y+p.h/2,z);props.push(p);f.prop=p;return p;
}
function release(f,x,y,z,vel){
  if(!f.locked)return;f.locked=false;
  if(f.visual)f.visual.visible=false;
  if(c.state==='todo')c.start();
  makeFuseProp(f,x,y,z,vel);sparks(new V3(x,y+.4,z),20,0xffe080,5);prog();
}
function respawn(f,why){
  const p=f.prop;if(!p||f.installed)return;
  if(p.held&&tk.obj===p){p.held=false;tk.state='idle';tk.obj=null;}
  puff(new V3(p.pos.x,p.pos.y+.4,p.pos.z),6,0xb8a8ff,.7);
  p.pos.copy(f.respawn);p.vel.set(0,0,0);p.sleep=false;p.sleepT=0;p.thrown=false;p.held=false;G.setGlow(p,0,0);f.lostT=0;
  sparks(new V3(p.pos.x,p.pos.y+.4,p.pos.z),16,0xffe080,4);
  if(why)toast(why,'warn');
}
const inShrine=(x,z)=>x>691.8&&x<705&&z>-20&&z<-12&&!(x<697&&(z<-16.8||z>-15.2));
const inZone=(x,z,m)=>x>ZX1-m&&x<ZX2+m&&z>ZZ1-m&&z<ZZ2+m;

// ---------- installing ----------
let installed=0;const anims=[];
function nInstalled(){return fuses.filter(f=>f.installed).length;}
function prog(){installed=nInstalled();if(c.state==='active')c.setProgress('Fuses '+installed+'/4');}
function install(f){
  const p=f.prop;let s=null,bd=1e9;for(const k of sockets)if(!k.used){const d=Math.abs(k.z-p.pos.z);if(d<bd){bd=d;s=k;}}
  s.used=true;f.installed=true;
  if(p.held||tk.obj===p){p.held=false;if(tk.obj===p){tk.state='idle';tk.obj=null;}}
  G.setGlow(p,0,0);p.dead=true;const i=props.indexOf(p);if(i>=0)props.splice(i,1);
  p.obj.userData.glow.visible=false;
  if(c.state==='todo')c.start();
  anims.push({o:p.obj,from:p.obj.position.clone(),r0:p.obj.rotation.clone(),to:new V3(687.95,1.75,s.z),t:0,s});
}
function zap(pos,big){
  sparks(pos,big?40:26,0x9ae8ff,big?9:7);sparks(pos,12,0xffe080,5);
  noise(.4,.35,4500,'highpass');tone(880,.5,'sine',.09,1760);tone(1320,.35,'triangle',.05,660,.05);
  G.shake=Math.max(G.shake,big?.45:.18);
}
function finishInstall(a){
  a.s.lm.color.setHex(0xffe680);G.setFlag('fuses.in',fuses.filter(f=>f.installed).map(f=>f.id));
  zap(a.o.position,false);shockwave(new V3(687.8,0,a.o.position.z),2.2,0x9fd8ff);
  prog();drawMeter(installed,true);setTimeout(()=>drawMeter(installed,false),260);
  starM.emissiveIntensity=.25+installed*.25;
  if(installed<4)toast(`ZING! Star fuse installed — ${installed}/4`,'good');
  else startPowerOn();
}

// ---------- power-on finale (only touches this zone's own materials) ----------
let powerT=-1;
function setLit(k){ // k: 0 dark .. 1 fully lit
  lampM.emissiveIntensity=.08+k*2.2;lineM.color.setRGB(.16+k*.84,.14+k*.76,.28+k*.35);
  for(const g of lampGlows)g.material.opacity=.75*k;
  starM.emissive.setHex(k>0?0xffd86a:0x5a3cc0);starM.emissiveIntensity=k>0?.6+k*1.4:1.25;starGlow.material.opacity=.8*k;
  beam.visible=k>0;beamM.opacity=.22*k;
}
function startPowerOn(){powerT=0;toast('ALL FOUR STAR FUSES IN! The relay is... waking... UP!','gold');zap(BOX,true);}
function updatePower(dt){
  if(powerT<0)return;const t0=powerT;powerT+=dt;const t=powerT;
  if(t<2.2){
    const on=t<.4?false:Math.random()<(t-.4)/1.8;setLit(on?1:0);
    if(Math.floor(t*8)!==Math.floor(t0*8)){tone(rand(600,1400),.1,'sine',.04);if(Math.random()<.5)sparks(new V3(688.2,rand(1.3,3.4),rand(-6.8,-3.2)),5,0x9ae8ff,4);}
  }else{
    powerT=-1;setLit(1);G.setFlag('fuses.lit',true);
    zap(BOX,true);shockwave(new V3(689.4,0,-5),14,0xffe9a0);[523,659,784,1046,1318].forEach((f,i)=>tone(f,.5,'sine',.06,null,i*.12));
    const cp=new V3(686.5,0,-5);
    for(let i=0;i<12;i++){const a=rand(0,6.28);addPickup('bolt',cp.x,.3,cp.z,new V3(Math.cos(a)*rand(1,3)-1,rand(5,8),Math.sin(a)*rand(1,3)));}
    addPickup('chip',685.5,0,-5);
    c.complete('the Starlight Relay shines again! +bolts & a golden microchip');
  }
}

// ---------- Sparky Sue's lines ----------
function sueLines(){
  const n=nInstalled();
  if(c.state==='done')return["Look at those star-lamps! Bright as a brand-new comet.","Thanks, Boltley. Best electrician's assistant in all of Afterlight. And the only one who can lift fuses with his brain."];
  const hints=fuses.filter(f=>!f.installed).map(f=>f.locked?f.hint:f.loose);
  if(c.state==='todo')return["Bzzzt! Oh — hi there! Sparky Sue, star-electrician. Mind the loose starlight.",
    "Something blew all FOUR star fuses out of my Starlight Relay and scattered them around this island. No fuses, no star-lamps!",
    "They're glowing glass fuses with brass caps — so you can lift them with your mind (right-click). Look for the golden sparkles.",
    ...hints,"Bring each one close to the relay and it'll snap right in. Then — LIGHTS ON!"];
  return [n?`${n} of 4 star fuses in. The relay is humming nicely!`:"No fuses in yet. The relay is sulking.",...hints,
    "Tip: if a fuse goes missing, it zips back near where you found it."];
}

// ---------- chime memory puzzle ----------
const S={st:'wait',seq:[],i:0,t:0,idle:0,lit:-1,popT:0};
function lamp(k,on){for(let i=0;i<4;i++){const b=pbtn[i],o=(k===i||k===9)&&on;b.lm.color.copy(b.base).multiplyScalar(o?1:.18);b.bm.emissiveIntensity=o?1.4:.12;}}
function newSeq(){S.seq=[];for(let i=0;i<4;i++)S.seq.push(Math.floor(Math.random()*4));S.st='show';S.i=0;S.t=-.6;S.lit=-1;}
function nearPanel(){return player.pos.y<1.2&&player.pos.x>679.6&&player.pos.x<686.4&&player.pos.z>-19.3&&player.pos.z<-14.5;}
function updateChimes(dt){
  if(S.popT>0){S.popT-=dt;if(S.popT<=0){caseMesh.visible=false;release(chimes,683,3.9,-19.2,new V3(0,6,3.4));sfx.clang(1);toast('The chimes spat out a STAR FUSE! Lift it with right-click.','good');}return;}
  if(!chimes.locked)return;
  S.t+=dt;const near=nearPanel();
  if(S.st==='wait'){lamp(-1);if(near){newSeq();toast('Watch the chimes... then punch them in the same order!','');}return;}
  if(!near&&S.st!=='done'){S.st='wait';lamp(-1);return;}
  if(S.st==='show'){
    if(S.t<0){lamp(-1);return;}
    const k=Math.floor(S.t/.75),ph=S.t-k*.75;
    if(k>=S.seq.length){lamp(-1);S.st='input';S.i=0;S.idle=0;toast('Your turn! Punch the chimes.','');return;}
    const on=ph<.5;lamp(S.seq[k],on);if(on&&S.lit!==k){S.lit=k;tone(PNOTE[S.seq[k]],.6,'sine',.09);tone(PNOTE[S.seq[k]]*2,.4,'triangle',.02);}
    return;
  }
  if(S.st==='input'){S.idle+=dt;if(S.lit>=0&&S.t>.25){lamp(-1);S.lit=-1;}if(S.idle>9){toast('Listen again...','');S.st='show';S.t=-.4;S.lit=-1;}return;}
  if(S.st==='fail'){lamp(-1);if(Math.floor(S.t*6)%2===0)for(const b of pbtn)b.lm.color.setHex(0xff2050);if(S.t>1.2){newSeq();}return;}
}
function chimePunch(k){
  if(S.st!=='input')return;S.idle=0;lamp(k,true);S.lit=k;S.t=0;tone(PNOTE[k],.5,'sine',.1);tone(PNOTE[k]*2,.3,'triangle',.025);
  const b=pbtn[k].b;b.rotation.x=.35;setTimeout(()=>b.rotation.x=0,180);
  if(S.seq[S.i]!==k){S.st='fail';S.t=0;tone(160,.5,'sawtooth',.08,80);toast('BWONG! Wrong order — watch again.','warn');return;}
  S.i++;
  if(S.i>=S.seq.length){S.st='done';lamp(9,true);G.shake=.3;[1046,1318,1568].forEach((f,i)=>tone(f,.4,'sine',.07,null,i*.1));puff(new V3(683,4.3,-19.2),10,0xb8a8ff,1);S.popT=.45;}
}

// ---------- punches (shrine switch + chimes) ----------
let prevPT=0;const _f=new V3();
function onPunch(){
  const fx=Math.sin(player.facing),fz=Math.cos(player.facing);
  _f.set(player.pos.x+fx*.75,0,player.pos.z+fz*.75);
  if(shrine.locked===true&&player.pos.y<.6&&Math.hypot(_f.x-SBTN.x,_f.z-SBTN.z)<.85){
    sbtn.position.y=.98;setTimeout(()=>sbtn.position.y=1.04,250);sbM.emissiveIntensity=2.5;sfx.punch();
    shrine.locked='rise';shrine.riseT=0;tone(300,1.1,'sine',.08,1200);noise(.9,.2,2500,'bandpass');
    toast('WHUMM! The fuse is rising on the beam of light...','good');return;
  }
  if(chimes.locked&&nearPanel()&&player.pos.z<-17){let best=-1,bd=.75;for(let i=0;i<4;i++){const d=Math.hypot(_f.x-PX[i],_f.z-CHZ);if(d<bd){bd=d;best=i;}}if(best>=0)chimePunch(best);}
}

// ---------- main tick ----------
const _a=new V3(),_b=new V3(),_cp=new V3();
let sparkT=0,hintT=0;
G.onTick(dt=>{
  if(!here())return;
  const t=G.time;
  if(player.punchT>prevPT+.05)onPunch();prevPT=player.punchT;
  arm.rotation.y+=SP.w*dt;star.rotation.y+=dt*.6;spTip.rotation.y+=dt;
  for(let i=0;i<platCry.length;i++){platCry[i].rotation.y+=dt*.8;platCry[i].position.y=PLATS[i][2]-.75+Math.sin(t*1.5+i)*.06;}
  if(c.state==='done'&&powerT<0){for(let i=0;i<lampGlows.length;i++)lampGlows[i].material.opacity=.6+Math.sin(t*2+i)*.15;return;}
  updateChimes(dt);
  // shrine: fuse rises through the roof, then drops outside
  if(shrine.locked==='rise'){shrine.riseT+=dt;const v=shrine.visual;v.position.y=1.5+shrine.riseT*shrine.riseT*3.5;v.rotation.y+=dt*8;altarBeam.material.opacity=.18+shrine.riseT*.5;
    if(shrine.riseT>1.3){shrine.locked=true;altarBeam.visible=false;release(shrine,697,5.5,-11.2,new V3(-2,2,1.2));sbM.color.setHex(0x80ff9a);sbM.emissive.setHex(0x30c060);sbM.emissiveIntensity=.4;
      sparks(new V3(697,5.5,-11.2),16,0xffe080,5);sfx.clang(.8);toast('...it phased out through the roof and landed outside! Crawl back out and lift it.','good');}}
  // stack: clamp opens when Boltley lands on the top platform
  if(stack.locked&&player.pos.y>4.85&&player.grounded&&Math.abs(player.pos.x-703)<1.5&&Math.abs(player.pos.z-3.5)<1.5){clampM.emissive.setHex(0x40ffa0);clampM.emissiveIntensity=.6;sfx.bleep();tone(600,.3,'sine',.08,1200);
    release(stack,703,5.25,3.5);toast('Star clamp released! Lift the fuse with right-click and bring it to the relay.','good');}
  // moon: knock the fuse off with a thrown prop
  if(moon.locked){const mp=moonPos();
    for(const p of props){if(p.held||p.dead||p.fuse)continue;if(!(p.thrown||p.vel.lengthSq()>64))continue;
      _b.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);_a.copy(_b).addScaledVector(p.vel,-dt*1.5);
      _cp.copy(_b).sub(_a);const L2=_cp.lengthSq();const u=L2>1e-6?clamp(_cp.dot(_f.copy(mp).sub(_a))/L2,0,1):0;_cp.multiplyScalar(u).add(_a);
      if(_cp.distanceTo(mp)<1.05+p.r){
        moon.visual.visible=false;sfx.clang(1);sparks(mp,24,0xffe080,6);G.shake=Math.max(G.shake,.2);
        release(moon,mp.x,mp.y-.4,mp.z,new V3(p.vel.x*.04,1,p.vel.z*.04));p.vel.multiplyScalar(-.3);
        toast('BONK! The fuse fell off the moon-lantern!','good');break;}
    }}
  // released fuses: install near the relay, respawn when lost, sparkle
  for(const f of fuses){
    const p=f.prop;if(!p||f.installed)continue;
    const cy=p.pos.y+p.h/2;
    if(!(p.held&&tk.state==='charging')&&Math.hypot(p.pos.x-BOX.x,p.pos.z-BOX.z)<3&&cy>.2&&cy<4){install(f);continue;}
    if(p.pos.y<-3){respawn(f,'A fuse fell into the void — it zipped back near where you found it!');continue;}
    const bad=!p.held&&(!inZone(p.pos.x,p.pos.z,1)||(p.sleep&&inShrine(p.pos.x,p.pos.z)));
    if(bad){f.lostT+=dt;if(f.lostT>3)respawn(f,'That fuse wandered off — it zipped back near where you found it!');}else f.lostT=0;
    p.obj.userData.glow.material.opacity=.45+Math.sin(t*4+fuses.indexOf(f))*.25;
  }
  for(const f of fuses)if(f.locked&&f.visual&&f.visual.visible){const g=f.visual.userData.glow;if(g)g.material.opacity=.55+Math.sin(t*4+fuses.indexOf(f))*.3;}
  sparkT-=dt;if(sparkT<=0){sparkT=.35;for(const f of fuses){if(f.installed)continue;let pos=null;
    if(f.prop)pos=_a.set(f.prop.pos.x,f.prop.pos.y+.5,f.prop.pos.z);else if(f.visual&&f.visual.visible)pos=f===moon?_a.copy(moonPos()):f.visual.getWorldPosition(_a);
    if(pos&&pos.distanceTo(player.pos)<30)sparks(pos,2,0xfff0a0,1.6);}}
  for(let i=anims.length-1;i>=0;i--){const a=anims[i];a.t+=dt/.4;const k=Math.min(1,a.t);a.o.position.lerpVectors(a.from,a.to,k*k*(3-2*k));a.o.rotation.set(lerp(a.r0.x,0,k),lerp(a.r0.y,0,k),lerp(a.r0.z,0,k));if(k>=1){anims.splice(i,1);finishInstall(a);}}
  updatePower(dt);
  hintT-=dt;if(hintT<=0&&tk.obj&&tk.obj.fuse){hintT=20;toast('Carry the star fuse to the Starlight Relay in the middle of this island.','');}
});

// ---------- saved state: already finished -> build the lit relay, no rewards ----------
// (and fuses installed in an earlier session stay installed)
function preinstall(f){
  const s=sockets.find(k=>!k.used);s.used=true;s.lm.color.setHex(0xffe680);f.locked=false;f.installed=true;if(f.visual)f.visual.visible=false;
  const o=add(fuseMesh(f.capM));o.position.set(687.95,1.75,s.z);o.userData.glow.visible=false;
  if(f===shrine){altarBeam.visible=false;sbM.color.setHex(0x80ff9a);sbM.emissive.setHex(0x30c060);sbM.emissiveIntensity=.4;}
  if(f===chimes){caseMesh.visible=false;S.st='done';}
  if(f===stack)clampM.emissive.setHex(0x40ffa0);
}
if(DONE){for(const f of fuses)preinstall(f);installed=4;drawMeter(4);setLit(1);}
else{const saved=G.getFlag('fuses.in');if(Array.isArray(saved)&&saved.length){for(const f of fuses)if(saved.includes(f.id))preinstall(f);
  installed=nInstalled();drawMeter(installed);starM.emissiveIntensity=.25+installed*.25;if(c.state==='todo'){c.state='active';prog();}}}
// expose for tests / other modules
G.fuses={fuses,sockets,c,S,moonPos,release,respawn,ammo,get installed(){return nInstalled();}};
