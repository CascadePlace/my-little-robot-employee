// ================= SIDE MISSION (Afterlight): GEAR RUSH — moonlit parkour time trial =================
// Zone x 607..653, z 39..85 (island floor y=0, entrance on the z=39 side facing the plaza).
// Step on the glowing start pad (or finish reading its sign) to start the clock, then fly through
// 11 spinning gear rings in order: up the starlight stairs, over floating stepping stones, crawl
// through the moonstone tunnel (crouch), bounce off a spirit jump pad, hop across three spinning
// gear platforms, ride the drifting shuttle slab, bounce again and sprint up the comet ramp to the
// high finish platform (y 20). Each ring adds time. Touching the island floor (falling off) = run
// over: Boltley is whisked back to the start pad.
const G=window.MLRE;
const {THREE,V3,player}=G;
const RG=G.regions.afterlight,root=RG.root;
const c=G.registerChallenge({id:'timetrial',name:'Gear Rush',where:'north-east island',region:'afterlight',kind:'side'});
const inAL=()=>G.currentRegion==='afterlight';

// ---- tuning (budget from an honest bot run with real keys: see the report) ----
const START_TIME=12, RING_BONUS=2.5;   // 12 + 10×2.5 = 37 s total vs a 28.1 s bot run (≈32% slack)
const PAD={x:612,y:0,z:46.2,r:1.15};
const RESPAWN=new V3(614.6,0,45.2);
// x,y,z = ring centre; yaw = travel direction (0 = +z); s = size; hit = pass radius
const RINGS=[
  {x:612,y:2.35,z:54.4,yaw:0,s:1,hit:1.15,tip:'Hop across the floating stones!'},                       // 1 top of the starlight stairs
  {x:612,y:3.9,z:66,yaw:0,s:1,hit:1.1,tip:'Keep hopping…'},                                           // 2 over stone 3
  {x:612.5,y:3.8,z:73,yaw:Math.PI/2,s:1,hit:1.15,tip:'Crouch (C) and crawl through the moonstone tunnel!'}, // 3 deck before the tunnel
  {x:621.5,y:3.42,z:74,yaw:Math.PI/2,s:.36,hit:.75,tip:'Keep crawling…'},                              // 4 inside the tunnel
  {x:630,y:4.1,z:74,yaw:Math.PI/2,s:1,hit:1.15,tip:'Stand up (C) and step on the JUMP PAD!'},                 // 5 tunnel exit
  {x:630,y:6.6,z:78.4,yaw:0,s:1.2,hit:1.45,tip:'Across the spinning gears!'},                          // 6 in the air above the pad
  {x:642.8,y:9,z:80.5,yaw:Math.PI/2,s:1,hit:1.15,tip:'Careful — the gears drag you round!'},          // 7 over gear 2
  {x:647.5,y:9.25,z:69.5,yaw:Math.PI,s:1,hit:1.15,tip:'Ride the shuttle slab!'},                       // 8 deck before the shuttle
  {x:647.5,y:9.5,z:59,yaw:Math.PI,s:1.1,hit:1.35,tip:'Bounce up to the comet ramp!'},                 // 9 on the shuttle route
  {x:644.6,y:11.8,z:48,yaw:-Math.PI/2,s:1.2,hit:1.45,tip:'Sprint up the ramp to the finish!'},        // 10 above jump pad 2
  {x:614.5,y:21.3,z:47.5,yaw:-Math.PI/2,s:1.25,hit:1.4,tip:'',finish:true},                           // 11 finish platform
];
const N=RINGS.length;

// ---- shared materials & geometries ----
const stoneM=new THREE.MeshStandardMaterial({color:0x3b3160,roughness:.75,metalness:.15,emissive:0x1a1240,emissiveIntensity:.5});
const topM=new THREE.MeshStandardMaterial({color:0x5a4c8c,roughness:.6,metalness:.2,emissive:0x2a1c5a,emissiveIntensity:.45});
const rimM=new THREE.MeshBasicMaterial({color:0x7fe8ff});
const rimGoldM=new THREE.MeshBasicMaterial({color:0xffd36a});
const crystalM=new THREE.MeshStandardMaterial({color:0x9a7cff,emissive:0x7a4cff,emissiveIntensity:1.1,roughness:.2,metalness:.1,flatShading:true});
const gearM=new THREE.MeshStandardMaterial({color:0xc7b27a,emissive:0x8a6a20,emissiveIntensity:.55,roughness:.35,metalness:.75});
const gearRimM=new THREE.MeshBasicMaterial({color:0xffcf5a});
const jumpM=new THREE.MeshStandardMaterial({color:0x103a40,emissive:0x40ffd8,emissiveIntensity:1.4,roughness:.4});
const shardGeo=new THREE.OctahedronGeometry(1,0);
const unit=new THREE.BoxGeometry(1,1,1);
const glowSM=new THREE.SpriteMaterial({map:G.T.glow,color:0x9fe8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5});
const courseCols=new Set();
const add=o=>{root.add(o);return o;};
function bx(x1,y1,z1,x2,y2,z2,m,o={}){const r=G.box(x1,y1,z1,x2,y2,z2,m,o);if(r.mesh)root.add(r.mesh);if(r.col){courseCols.add(r.col);if(o.noCheckpoint)r.col.noCheckpoint=true;}return r;}
function um(m,x,y,z,sx,sy,sz){const o=G.mesh(unit,m,false);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return add(o);}
// a floating stone slab: collider top at y, a glowing rim and a crystal hanging underneath
function slab(x1,z1,x2,z2,y,th=.55,o={}){
  const r=bx(x1,y-th,z1,x2,y,z2,stoneM,o);r.mesh.castShadow=true;
  const cx=(x1+x2)/2,cz=(z1+z2)/2,w=x2-x1,d=z2-z1;
  um(o.gold?rimGoldM:rimM,cx,y-.07,cz,w+.08,.07,d+.08);
  if(!o.noShard){const k=Math.min(w,d,2.6);const s=G.mesh(shardGeo,crystalM,false);s.position.set(cx,y-th-k*.4,cz);s.scale.set(k*.3,k*.55,k*.3);add(s);}
  return r;
}

// ---- 1. start area: starlight stairs (0.4 m steps auto-climb) and deck D1 ----
for(let i=0;i<4;i++){const y=.4*(i+1);const r=bx(610,0,49+i,614,y,50+i,i%2?topM:stoneM);r.mesh.castShadow=true;um(rimM,612,y-.04,49.04+i,4.04,.06,.08);}
slab(609,53,615,57,1.6,1.6,{noShard:true});
// ---- 2. floating stepping stones ----
const STONES=[[612.5,59.6,2.0],[614,62.8,2.4],[612,66,2.8],[613.5,69.2,3.0]];
for(const [x,z,y] of STONES)slab(x-.9,z-.9,x+.9,z+.9,y,.5);
// ---- 3. deck D2, the crawl tunnel, deck D3 ----
slab(608,71,617,77,3,.7);
slab(617,73,626,75,3,.5,{noShard:true});            // tunnel floor
bx(617,3,72.6,626,4.25,73,stoneM);bx(617,3,75,626,4.25,75.4,stoneM);   // tunnel walls
bx(617,3.85,72.6,626,4.25,75.4,topM);               // roof: 0.85 m clearance, only a crouching bot fits
for(let x=617.5;x<626;x+=2)um(rimM,x,3.8,74,.1,.05,2);
// tunnel mouth arches
for(const x of [616.9,626.1]){um(crystalM,x,3.75,72.75,.25,1.6,.25);um(crystalM,x,3.75,75.25,.25,1.6,.25);um(rimM,x,4.35,74,.3,.12,3);}
slab(626,70,634,78,3,.7);
// ---- jump pads: stand on one and it launches you ----
const pads=[];
function jumpPad(x,y,z,vy,dx,dz){const r=bx(x-1,y,z-1,x+1,y+.12,z+1,jumpM,{noCheckpoint:true});
  const glow=new THREE.Sprite(glowSM.clone());glow.material.color.setHex(0x40ffd8);glow.scale.set(3,1.4,1);glow.position.set(x,y+.6,z);add(glow);
  const ring=G.mesh(new THREE.TorusGeometry(.8,.05,6,24),rimM,false);ring.rotation.x=Math.PI/2;ring.position.set(x,y+.16,z);add(ring);
  const p={col:r.col,x,y:y+.12,z,vy,dx,dz,glow,ring,cd:0};pads.push(p);return p;}
jumpPad(630,3,76.4,15.5,0,1);
slab(627,79.4,635,84.6,7,.8);                        // D4
// ---- spinning gear platforms (they drag Boltley round with them) ----
const gears=[];
const gearDisc=new THREE.CylinderGeometry(1.8,1.8,.4,24),toothG=new THREE.BoxGeometry(.4,.36,.5),hubG=new THREE.CylinderGeometry(.5,.5,.46,12);
for(const [x,z,y,w] of [[638.5,82,7.4,.9],[642.8,80.5,7.8,-1.1],[646.5,77.5,8.2,1.2]]){
  const H=1.35,r=bx(x-H,y-.4,z-H,x+H,y,z+H,null,{noCheckpoint:true});
  const g=new THREE.Group();g.position.set(x,y-.2,z);add(g);
  g.add(G.mesh(gearDisc,gearM));const hub=G.mesh(hubG,gearRimM,false);g.add(hub);
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;const t=G.mesh(toothG,gearM,false);t.position.set(Math.cos(a)*1.9,0,Math.sin(a)*1.9);t.rotation.y=-a;g.add(t);}
  const s=G.mesh(shardGeo,crystalM,false);s.position.set(x,y-1.4,z);s.scale.set(.5,.9,.5);add(s);
  r.col.conveyor=new V3();gears.push({x,z,y,w,g,col:r.col});
}
slab(644,66,651,74,8.5,.8);                          // D5
// ---- drifting shuttle slab: waits at D5, glides to D6 when you stand on it, then comes back ----
const SH={x:647.5,y:8.5,za:64.3,zb:54.0,h:1.6,z:64.3,state:'A',t:0,wait:0};
const shCol=bx(SH.x-SH.h,SH.y-.45,SH.za-SH.h,SH.x+SH.h,SH.y,SH.za+SH.h,null).col;shCol.moving=true;shCol.conveyor=new V3();
const shG=new THREE.Group();add(shG);
{const b=G.mesh(new THREE.BoxGeometry(SH.h*2,.45,SH.h*2),topM);b.position.y=-.225;shG.add(b);
 const rim=G.mesh(new THREE.BoxGeometry(SH.h*2+.08,.07,SH.h*2+.08),rimGoldM,false);rim.position.y=-.07;shG.add(rim);
 const s=G.mesh(shardGeo,crystalM,false);s.position.y=-1.1;s.scale.set(.6,.9,.6);shG.add(s);
 for(const sx of [-1,1])for(const sz of [-1,1]){const l=G.mesh(shardGeo,crystalM,false);l.scale.set(.12,.3,.12);l.position.set(sx*(SH.h-.2),.3,sz*(SH.h-.2));shG.add(l);}}
// guide rail of little floating motes between D5 and D6
for(let z=55;z<=64;z+=1.5){const s=new THREE.Sprite(glowSM);s.scale.setScalar(.5);s.position.set(SH.x,SH.y-.8,z);add(s);}
slab(644,45,651,52.3,8.5,.8);                        // D6
jumpPad(646,8.5,48,15.5,-1,0);
slab(636,44,643.6,51,12.5,.8);                       // D7
// ---- comet ramp (0.4 m steps under a smooth glowing plank) up to the finish platform ----
for(let i=0;i<19;i++){const x2=636-i*.8,x1=x2-.8;bx(x1,12.5,45,x2,12.9+i*.4,49,null);}
{const len=Math.hypot(15.2,7.6),pl=G.mesh(new THREE.BoxGeometry(len,.3,4),topM);pl.position.set(628.4,16.45-.15+.2,47);pl.rotation.z=-Math.atan2(7.6,15.2);add(pl);pl.castShadow=true;
 for(const z of [45.05,48.95]){const e=G.mesh(new THREE.BoxGeometry(len,.08,.1),rimGoldM,false);e.position.set(628.4,16.55+.2,z);e.rotation.z=pl.rotation.z;add(e);}
 // under-ramp supports (decor)
 for(const x of [633,628,623]){const y=12.5+(636-x)/.8*.4;um(stoneM,x,(12.5+y)/2-.3,47,.5,y-12.5+.4,.5);}
}
slab(609,44,620.8,51,20.1,1,{gold:true});            // finish platform
for(const [x,z] of [[609.6,44.6],[609.6,50.4],[620.2,44.6],[620.2,50.4]]){const s=G.mesh(shardGeo,crystalM,false);s.position.set(x,20.6,z);s.scale.set(.25,.6,.25);add(s);}
// floating decor crystals around the course
for(const [x,y,z,s] of [[608.5,6,64,.7],[620,9,80,.9],[640,14,72,1.1],[652,5,60,.8],[630,16,58,1.2],[622,4,52,.6]]){const o=G.mesh(shardGeo,crystalM,false);o.position.set(x,y,z);o.scale.set(s*.5,s,s*.5);add(o);}

// ---- rings (gold gears that spin), beacon + compass ----
const ringMat=new THREE.MeshStandardMaterial({color:0xffc21a,emissive:0xffa500,emissiveIntensity:1.6,metalness:.6,roughness:.35});
const dimMat=new THREE.MeshStandardMaterial({color:0x8a6a20,emissive:0x6a4400,emissiveIntensity:.5,metalness:.6,roughness:.5});
const finMat=new THREE.MeshStandardMaterial({color:0x6dff8a,emissive:0x22ff55,emissiveIntensity:1.4,metalness:.5,roughness:.35});
const torusGeo=new THREE.TorusGeometry(1,.09,8,28),toothGeo=new THREE.BoxGeometry(.2,.22,.14);
const glowMat=new THREE.SpriteMaterial({map:G.T.glow,color:0xffc040,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55});
const beamMat=new THREE.MeshBasicMaterial({color:0xffd060,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const beamGeo=new THREE.CylinderGeometry(.16,.16,1,10,1,true);beamGeo.translate(0,.5,0);
const arrowGeo=(()=>{const sh=new THREE.Shape();sh.moveTo(0,.55);sh.lineTo(.42,.05);sh.lineTo(.16,.05);sh.lineTo(.16,-.45);sh.lineTo(-.16,-.45);sh.lineTo(-.16,.05);sh.lineTo(-.42,.05);sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false});g.translate(0,0,-.05);g.rotateX(-Math.PI/2);return g;})();
const arrowMat=new THREE.MeshBasicMaterial({color:0xffd34d});
function gearRing(m){const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);spin.add(new THREE.Mesh(torusGeo,m));
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;const b=new THREE.Mesh(toothGeo,m);b.position.set(Math.cos(a)*1.1,Math.sin(a)*1.1,0);b.rotation.z=a;spin.add(b);}
  const gl=new THREE.Sprite(glowMat);gl.scale.setScalar(2.6);g.add(gl);return {g,spin,parts:spin.children,gl};}
const rings=RINGS.map(d=>{const r=gearRing(d.finish?finMat:ringMat);r.g.position.set(d.x,d.y,d.z);r.g.rotation.y=d.yaw;r.g.scale.setScalar(d.s);r.g.visible=false;add(r.g);r.d=d;r.pos=new V3(d.x,d.y,d.z);return r;});
const beam=add(new THREE.Mesh(beamGeo,beamMat));beam.visible=false;
const marker=add(new THREE.Mesh(new THREE.ConeGeometry(.35,.7,4),arrowMat));marker.rotation.x=Math.PI;marker.visible=false;
const compass=add(new THREE.Mesh(arrowGeo,arrowMat));compass.scale.setScalar(.7);compass.visible=false;

// ---- start pad + sign ----
const padMat=new THREE.MeshStandardMaterial({color:0x1a3a2a,emissive:0x33ff88,emissiveIntensity:1.2,roughness:.5});
const padBeamMat=new THREE.MeshBasicMaterial({color:0x40ff90,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const pad=add(new THREE.Mesh(new THREE.CylinderGeometry(PAD.r,PAD.r+.08,.06,28),padMat));pad.position.set(PAD.x,.03,PAD.z);
{const rim=add(new THREE.Mesh(new THREE.TorusGeometry(PAD.r+.05,.05,6,32),rimGoldM));rim.rotation.x=Math.PI/2;rim.position.set(PAD.x,.06,PAD.z);}
const padCv=G.makeCanvas(256,256),padG=padCv.getContext('2d');
padG.fillStyle='#000';padG.fillRect(0,0,256,256);padG.fillStyle='#fff';padG.font='bold 54px Trebuchet MS, sans-serif';padG.textAlign='center';padG.textBaseline='middle';padG.fillText('GEAR',128,100);padG.fillText('RUSH',128,158);
const padTex=new THREE.CanvasTexture(padCv);padTex.colorSpace=THREE.SRGBColorSpace;
const padLabel=add(new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:padTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:0x66ffaa})));
padLabel.rotation.x=-Math.PI/2;padLabel.rotation.z=Math.PI;padLabel.position.set(PAD.x,.075,PAD.z);
const padGlow=add(new THREE.Sprite(new THREE.SpriteMaterial({map:G.T.glow,color:0x40ff90,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5})));padGlow.scale.set(3.2,1.6,1);padGlow.position.set(PAD.x,.6,PAD.z);
const padBeam=add(new THREE.Mesh(beamGeo,padBeamMat));padBeam.scale.set(6.5,3.2,6.5);padBeam.position.set(PAD.x,0,PAD.z);

let best=+G.getFlag('gearRushBest')||null;
const fmt=s=>{s=Math.max(0,s);const m=Math.floor(s/60);const r=s-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1);};
const fmtS=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const SIGN={x:608.9,z:45.6};
G.makeSign(SIGN.x,0,SIGN.z,Math.PI,'SIDE MISSION: GEAR RUSH',[],'#2c1d5a');
const signG=G.scene.children[G.scene.children.length-1];root.add(signG);
const sign=G.interactables[G.interactables.length-1];
sign.lines=()=>{
  const L=['GEAR RUSH — the Afterlight sky-parkour time trial!','Step on the glowing pad (or finish reading this) to start the clock. You get '+START_TIME+' seconds.',
    'Fly through the spinning gold gear rings in order. Each ring adds +'+RING_BONUS+' seconds. Follow the light beam and the arrow over your head!',
    'The route: up the stairs, across the floating stones, crawl through the tunnel (C), bounce on the jump pads, cross the spinning gears, ride the shuttle slab and sprint up the comet ramp.',
    'Touch the ground and the run is over — the spirits whisk you back here to try again.'];
  L.push(best?'Current record: '+fmt(best)+'. Can you beat it?':'No record yet. Be the first!');
  if(run)L.push('(A run is already going — GO GO GO!)');else L.push('Ready? GO!');return L;};
sign.onEnd=()=>{if(!run)startRun();};
const bCv=G.makeCanvas(256,64),bG=bCv.getContext('2d');const bTex=new THREE.CanvasTexture(bCv);bTex.colorSpace=THREE.SRGBColorSpace;
function drawBest(){bG.fillStyle='#120a2a';bG.fillRect(0,0,256,64);bG.strokeStyle='#ffd34d';bG.lineWidth=4;bG.strokeRect(3,3,250,58);bG.fillStyle='#ffd34d';bG.font='bold 30px Trebuchet MS, sans-serif';bG.textAlign='center';bG.textBaseline='middle';bG.fillText(best?'BEST '+fmt(best):'BEST  --:--',128,33);bTex.needsUpdate=true;}
drawBest();
{const pl=add(new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshBasicMaterial({map:bTex})));pl.position.set(SIGN.x,2.25,SIGN.z-.035);pl.rotation.y=Math.PI;
 um(G.M.dark,SIGN.x,2.25,SIGN.z,1.14,.32,.04);}

// ---- run state ----
let run=null,padLock=false,fx=[];
const _c=new V3(),_d=new V3(),_q=new THREE.Quaternion(),_fwd=new V3(0,0,-1);
function showRings(){rings.forEach((r,i)=>{const on=run&&(i===run.next||i===run.next+1);r.g.visible=!!on;
  if(on){const lit=i===run.next;const m=r.d.finish?finMat:(lit?ringMat:dimMat);for(const p of r.parts)p.material=m;r.gl.visible=lit;}});
  const r=run&&rings[run.next];beam.visible=marker.visible=compass.visible=!!r;
  if(r){const top=r.d.y+r.d.s*1.2;beam.position.set(r.d.x,top,r.d.z);beam.scale.set(1,Math.max(1,34-top),1);}}
function setPad(on){const done=c.state==='done';padMat.emissiveIntensity=on?1.2:.12;padGlow.visible=padBeam.visible=on;padLabel.material.opacity=on?1:.25;
  padMat.emissive.setHex(done?0xffc21a:0x33ff88);padGlow.material.color.setHex(done?0xffc040:0x40ff90);padBeamMat.color.setHex(done?0xffc040:0x40ff90);}
function progress(){c.setProgress(run?('Ring '+run.next+'/'+N+' · '+fmtS(run.tLeft)):(best?'Best '+fmt(best)+' · step on the pad':'Step on the start pad'));}
function resetShuttle(){SH.state='A';SH.z=SH.za;SH.t=0;SH.wait=0;}
function startRun(){
  if(run||!inAL())return;if(c.state==='todo')c.start();
  run={next:0,tLeft:START_TIME,t:0,lastSec:99};padLock=true;resetShuttle();setPad(false);showRings();progress();
  G.toast('GEAR RUSH! '+START_TIME+' seconds — follow the beam! Up the stairs!','good');
  G.tone(440,.12,'square',.06);G.tone(440,.12,'square',.06,null,.25);G.tone(880,.3,'square',.07,null,.5);
}
function endRun(){run=null;showRings();setPad(true);progress();}
function backToStart(){const p=player;p.pos.copy(RESPAWN);p.vel.set(0,0,0);p.checkpoint.copy(RESPAWN);if(p.crouch){p.crouch=false;p.h=1.3;}G.puff(_c.set(RESPAWN.x,.4,RESPAWN.z),10,0x9fe8ff,1);G.sparks(_c,14,0x9fe8ff,4);}
function failRun(why,home){G.toast(why,'warn');G.tone(300,.3,'sawtooth',.08,90);endRun();if(home)backToStart();}
function passRing(i){
  const r=rings[i],d=r.d;G.sparks(r.pos,16,d.finish?0x6dff8a:0xffd34d,5);
  if(d.finish){finish();return;}
  run.next++;run.tLeft+=RING_BONUS;
  const f=520*Math.pow(1.0595,i*2);G.tone(f,.14,'triangle',.08);G.tone(f*1.5,.2,'triangle',.06,null,.07);
  if(d.tip)G.toast('+'+RING_BONUS+'s  '+d.tip,'good');
  showRings();progress();
}
function finish(){
  const t=run.t,rec=!best||t<best,first=c.state!=='done';
  if(rec){best=t;G.setFlag('gearRushBest',Math.round(t*100)/100);drawBest();}
  const fp=rings[N-1].pos;
  for(let k=0;k<9;k++)fx.push({t:k*.22,x:fp.x+G.rand(-3,3),y:fp.y+G.rand(2.5,5.5),z:fp.z+G.rand(-3,3),col:[0xffd34d,0x6dff8a,0x5ad1ff,0xd08cff][k%4]});
  const n=first?10:4;for(let k=0;k<n;k++){const a=k/n*6.28;G.addPickup('bolt',fp.x+Math.cos(a)*1.5,20.1,fp.z+Math.sin(a)*1.5,new V3(Math.cos(a)*1.2,6,Math.sin(a)*1.2));}
  if(first){G.addPickup('chip',fp.x,20.1,fp.z,new V3(0,7,0));c.complete('time '+fmt(t)+'!');}
  else G.toast(rec?'NEW RECORD! Gear Rush in '+fmt(t)+'!':'Gear Rush: '+fmt(t)+' (record '+fmt(best)+')',rec?'gold':'good');
  if(first)setTimeout(()=>G.toast('Hop down whenever you like — Afterlight has very soft landings.',''),2800);
  G.sfx.win();endRun();
}

G.onTick(dt=>{
  if(!inAL()){if(run)endRun();return;}
  const p=player,time=G.time;
  // spinning gears: visual spin + drag the rider round (conveyor = tangential velocity at Boltley's spot)
  for(const g of gears){g.g.rotation.y+=g.w*dt;const rx=p.pos.x-g.x,rz=p.pos.z-g.z;g.col.conveyor.set(g.w*rz,0,-g.w*rx);}
  // shuttle slab: A (D5 end) -> wait for a rider -> glide to B -> wait until empty -> back to A
  const onSh=p.grounded&&p.groundCol===shCol;
  if(SH.state==='A'){if(onSh){SH.wait+=dt;if(SH.wait>.25){SH.state='AB';SH.t=0;G.tone(330,.2,'sine',.05);G.tone(495,.25,'sine',.05,null,.12);}}else SH.wait=0;}
  else if(SH.state==='AB'||SH.state==='BA'){SH.t+=dt/3;if(SH.t>=1){SH.t=1;SH.state=SH.state==='AB'?'B':'A';SH.wait=0;}}
  else if(SH.state==='B'){if(onSh)SH.wait=0;else{SH.wait+=dt;if(SH.wait>1.5){SH.state='BA';SH.t=0;}}}
  const e=SH.t*SH.t*(3-2*SH.t),nz=SH.state==='AB'?SH.za+(SH.zb-SH.za)*e:SH.state==='BA'?SH.zb+(SH.za-SH.zb)*e:SH.state==='A'?SH.za:SH.zb;
  const dz=nz-SH.z;SH.z=nz;shCol.min.z+=dz;shCol.max.z+=dz;shCol.conveyor.set(0,0,dt>0?dz/dt:0);shG.position.set(SH.x,SH.y,SH.z);
  // jump pads
  for(const j of pads){j.cd-=dt;j.ring.scale.setScalar(1+Math.sin(time*6)*.08);j.glow.material.opacity=.35+Math.sin(time*5)*.15;
    if(j.cd<=0&&p.grounded&&p.groundCol===j.col&&!p.dead){p.vel.y=j.vy;p.vel.x+=j.dx*3;p.vel.z+=j.dz*3;p.grounded=false;p.coyote=0;j.cd=.4;if(p.crouch){p.crouch=false;p.h=1.3;}
      G.tone(260,.25,'sine',.08,900);G.tone(520,.2,'triangle',.05,null,.05);G.sparks(_c.set(j.x,j.y+.2,j.z),14,0x40ffd8,6);j.glow.material.opacity=1;}}
  // start pad
  const dxp=p.pos.x-PAD.x,dzp=p.pos.z-PAD.z,onPad=dxp*dxp+dzp*dzp<PAD.r*PAD.r&&p.pos.y<.6&&!p.dead;
  if(!onPad)padLock=false;else if(!run&&!padLock)startRun();
  padGlow.material.opacity=run?0:.35+Math.sin(time*4)*.15;
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;if(f.t<=0){_c.set(f.x,f.y,f.z);G.sparks(_c,30,f.col,8);G.sparks(_c,12,0xffffff,4);G.tone(G.rand(700,1300),.25,'triangle',.05);fx.splice(i,1);}}
  for(const r of rings)if(r.g.visible)r.spin.rotation.z+=dt*(r===rings[run?run.next:0]?2.2:.8);
  if(!run)return;
  if(p.dead){failRun('Gear Rush failed — Boltley went offline! Back to the start pad for another go.');return;}
  // touched the island floor (fell off the course) -> run over, back to the start
  const atStart=run.next===0&&p.pos.z<49.5&&p.pos.x>606&&p.pos.x<618;
  if(p.grounded&&p.pos.y<.6&&!atStart&&!(p.groundCol&&(courseCols.has(p.groundCol)||p.groundCol.prop))){failRun('Oops — you touched the ground! Back to the start pad for another go.',true);return;}
  run.t+=dt;run.tLeft-=dt;
  const sec=Math.ceil(run.tLeft);
  if(sec!==run.lastSec){run.lastSec=sec;if(sec<=5&&sec>0){G.tone(sec<=2?1500:1200,.06,'square',.07);G.tone(800,.04,'square',.04,null,.5);}progress();}
  if(run.tLeft<=0){failRun('TIME\'S UP! The gears stopped. Back to the start pad to try again.',true);return;}
  const r=rings[run.next];_c.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
  if(_c.distanceToSquared(r.pos)<r.d.hit*r.d.hit){passRing(run.next);if(!run)return;}
  const n=rings[run.next];marker.position.set(n.d.x,n.d.y+n.d.s*1.5+.5+Math.sin(time*5)*.2,n.d.z);marker.rotation.y+=dt*3;
  _c.set(p.pos.x,p.pos.y+(p.crouch?1.2:2.0),p.pos.z);compass.position.copy(_c);
  _d.copy(n.pos).sub(_c);const L=_d.length();
  compass.visible=L>2.5;if(L>1e-3){_d.multiplyScalar(1/L);_q.setFromUnitVectors(_fwd,_d);compass.quaternion.copy(_q);}
});
setPad(true);progress();
// test hook
window.MLRE.gearRush=window.__gearRush={c,RINGS,rings,PAD,RESPAWN,START_TIME,RING_BONUS,SH,pads,gears,get run(){return run;},get best(){return best;},startRun};
