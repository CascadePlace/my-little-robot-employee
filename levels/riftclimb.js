// ================= LEVEL 2 APPROACH: THE CLOCKWORK CLIMB (region 'clockrealm') =================
// The bridge from the arrival island to the clock ring is broken, so Boltley takes the long way round:
//   island -> FLOATING STEPS (east) -> CP1 -> GEAR WHEELS (spinning, carry you) -> CP2 -> PENDULUMS (swing south) -> CP3
//   -> TICK-TOCK BLOCKS (blink in and out on the beat) -> CLOCK TOWER spiral -> CP4 (top) -> SHUTTLE SLABS -> DROP-DOWN steps
//   -> the ring landing (CP5). Reaching the landing folds out a SHORTCUT BRIDGE back to the gate (saved).
// Falling into the void rewinds Boltley to the last checkpoint pad (no damage). Loaded after levels/clockrealm.js.
const M=window.MLRE;
const {THREE,V3,mat,mesh,player,toast,tone,noise,sparks,puff}=M;
const REG=M.regions.clockrealm,root=REG.root,scene=M.scene;
const TAU=Math.PI*2,PI=Math.PI;
const _a=new V3();
function capture(fn){const n=scene.children.length;const r=fn();for(const o of scene.children.slice(n))root.add(o);return r;}
function add(o,x=0,y=0,z=0,parent=root){o.position.set(x,y,z);parent.add(o);return o;}
const inRealm=()=>M.currentRegion==='clockrealm';

// ---------- materials + textures (amber / bronze, like the rest of the Rift) ----------
const stoneTex=M.tex(128,128,(g,w,h)=>{g.fillStyle='#5b4330';g.fillRect(0,0,w,h);for(let i=0;i<300;i++){const v=60+Math.random()*50|0;g.fillStyle=`rgba(${v+40},${v+10},${v-20},.25)`;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,2+Math.random()*4);}
  g.strokeStyle='rgba(30,18,8,.7)';g.lineWidth=3;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}for(let r=0;r<2;r++)for(let i=0;i<2;i++){const x=i*64+(r%2)*32;g.beginPath();g.moveTo(x,r*64);g.lineTo(x,r*64+64);g.stroke();}});
const mStone=mat({map:stoneTex,roughness:.85,metalness:.15});
const mBrass=mat({color:0xb08038,metalness:.85,roughness:.42});
const mBronze=mat({color:0x9a6a34,metalness:.85,roughness:.38});
const mDark=mat({color:0x3b2814,metalness:.8,roughness:.5});
const mRock=mat({color:0x3d2b1f,roughness:.95,metalness:.05});
const gEdge=new THREE.MeshBasicMaterial({color:0xffa040});
const glowMat=(color,op=1)=>new THREE.SpriteMaterial({map:M.T.glow,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});
function faceTex(label,ring,bg){return M.tex(256,256,(g,w,h)=>{const c=w/2;g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ring;g.lineWidth=10;g.beginPath();g.arc(c,c,112,0,TAU);g.stroke();
  g.lineWidth=4;for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(c+Math.sin(a)*86,c-Math.cos(a)*86);g.lineTo(c+Math.sin(a)*104,c-Math.cos(a)*104);g.stroke();}
  g.fillStyle=ring;g.font='bold 44px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,c,c+30);
  g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(c,c);g.lineTo(c,c-64);g.moveTo(c,c);g.lineTo(c+40,c-18);g.stroke();},false);}

// ---------- merged static geometry (one draw call per material) ----------
function merge(geos){let nv=0,ni=0;for(const g of geos){nv+=g.attributes.position.count;ni+=g.index.count;}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new Uint32Array(ni);let v=0,i=0;
  for(const g of geos){const a=g.attributes;pos.set(a.position.array,v*3);nor.set(a.normal.array,v*3);uv.set(a.uv.array,v*2);const ix=g.index.array;for(let k=0;k<ix.length;k++)idx[i+k]=ix[k]+v;v+=a.position.count;i+=ix.length;g.dispose();}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(pos,3));o.setAttribute('normal',new THREE.BufferAttribute(nor,3));o.setAttribute('uv',new THREE.BufferAttribute(uv,2));o.setIndex(new THREE.BufferAttribute(idx,1));o.computeBoundingSphere();return o;}
const S={stone:[],brass:[],bronze:[],edge:[],rock:[]};
const sbox=(k,x1,y1,z1,x2,y2,z2,tile=2)=>S[k].push(M.boxGeo(x2-x1,y2-y1,z2-z1,tile).translate((x1+x2)/2,(y1+y2)/2,(z1+z2)/2));
function trim(x1,z1,x2,z2,y){const t=.08;sbox('edge',x1,y-.04,z1-t,x2,y+.04,z1+t);sbox('edge',x1,y-.04,z2-t,x2,y+.04,z2+t);sbox('edge',x1-t,y-.04,z1,x1+t,y+.04,z2);sbox('edge',x2-t,y-.04,z1,x2+t,y+.04,z2);}
const statics=[];
// a static floating slab: top at `top`, collider marked noCheckpoint (only the checkpoint pads save your spot)
function slab(cx,cz,top,w,d,o={}){const th=o.th||.6,x1=cx-w/2,x2=cx+w/2,z1=cz-d/2,z2=cz+d/2;
  sbox(o.m||'stone',x1,top-th,z1,x2,top,z2,o.tile||2);trim(x1,z1,x2,z2,top);
  if(o.rock!==false){const rh=o.rh||Math.min(w,d)*1.3;S.rock.push(new THREE.ConeGeometry(Math.min(w,d)*.62,rh,7).rotateX(PI).translate(cx,top-th-rh/2+.05,cz));}
  const col=M.box(x1,top-th,z1,x2,top,z2,null).col;if(!o.cp)col.noCheckpoint=true;const s={cx,cz,top,w,d,col};statics.push(s);return s;}

// ================= COURSE LAYOUT =================
// checkpoint pads (index 1..4; 0 = arrival island, 5 = the ring landing)
const padTex=faceTex('CHECK','#ffd27a','#2a1808'),padTexOn=faceTex('SAVED','#7dffb0','#0e2a18');
const padGeo=new THREE.CircleGeometry(1.9,40).rotateX(-PI/2),lampGeo=new THREE.CylinderGeometry(.09,.09,2.2,8),bulbGeo=new THREE.SphereGeometry(.28,12,8);
const SECT=[
  {name:'Floating Steps',tip:'Hop east along the floating stones. Fall off? The Rift rewinds you to the last checkpoint — no harm done!'},
  {name:'Gear Wheels',tip:'The gears spin and carry you round. Ride one until it faces the next, then jump!'},
  {name:'Pendulum Swings',tip:'Hop on when a pendulum swings close, ride it to the far end, then jump across.'},
  {name:'Tick-Tock Blocks & Clock Tower',tip:'The blocks blink out on the beat! Jump when the next one is SOLID. Flashing = about to vanish. Then climb the tower spiral.'},
  {name:'Shuttle Slabs & the Drop',tip:'Ride the sliding slabs, then drop down the steps to the clock ring.'},
];
const pads=[];
function pad(i,cx,cz,top){const s=slab(cx,cz,top,5,5,{cp:true,m:'bronze',rh:6});const m=new THREE.MeshStandardMaterial({map:padTex,emissive:0xffffff,emissiveMap:padTex,emissiveIntensity:.3,roughness:.6,metalness:.3});
  const face=new THREE.Mesh(padGeo,m);add(face,cx,top+.02,cz);
  const lx=cx+2.1,lz=cz-2.1;sbox('brass',lx-.1,top,lz-.1,lx+.1,top+2.2,lz+.1);const bm=new THREE.MeshBasicMaterial({color:0x8a5cff});const bulb=new THREE.Mesh(bulbGeo,bm);add(bulb,lx,top+2.35,lz);
  const gl=new THREE.Sprite(glowMat(0x8a5cff,.5));gl.scale.setScalar(1.6);add(gl,lx,top+2.35,lz);
  const p={i,cx,cz,top,col:s.col,m,bm,gl,on:false};pads.push(p);return p;}

// ---- 1. FLOATING STEPS (static) ----
for(const [cx,cz,top,w,m] of [[1213.5,28,.4,3,'stone'],[1218.3,26.8,1.1,3,'stone'],[1223.2,28.2,1.8,3,'stone'],[1227.8,27.2,1.2,2.6,'brass'],[1232.2,28.3,2,3,'stone']])slab(cx,cz,top,w,w,{m});
pad(1,1238,28,2);

// ---- 2. GEAR WHEELS (rotate and carry Boltley; each gear = 3 boxes that approximate the disc) ----
function gearShape(r,teeth){const s=new THREE.Shape();const n=teeth*4;for(let i=0;i<n;i++){const a=i/n*TAU;const rr=i%4<2?r:r*.86;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();
  for(let k=0;k<5;k++){const a=k/5*TAU+.3;const q=new THREE.Path();q.absarc(Math.cos(a)*r*.55,Math.sin(a)*r*.55,r*.13,0,TAU,true);s.holes.push(q);}return s;}
const GR=2.6;
const gearGeo=new THREE.ExtrudeGeometry(gearShape(GR,16),{depth:.45,bevelEnabled:false,curveSegments:4}).rotateX(-PI/2).translate(0,-.45,0);
const hubGeo=new THREE.CylinderGeometry(.55,.55,.2,16),axleGeo=new THREE.CylinderGeometry(.25,.25,3,8);
const gearM=mat({color:0xc89040,metalness:.85,roughness:.32});
const gears=[];
const arrowGeo=merge([0,1,2].map(k=>{const a=k/3*TAU;return new THREE.BoxGeometry(.7,.03,.14).rotateY(-a+PI/2).translate(Math.cos(a)*1.6,.02,Math.sin(a)*1.6);}));
for(const [cx,cz,top,w] of [[1244.9,28,2.3,.55],[1251.6,26,2.8,-.65],[1256.2,20.8,3.3,.7]]){
  const g=new THREE.Group();add(g,cx,top,cz);g.add(mesh(gearGeo,gearM));const hub=new THREE.Mesh(hubGeo,gEdge);hub.position.y=.1;g.add(hub);
  const ax=mesh(axleGeo,mDark,false);ax.position.y=-1.9;g.add(ax);
  // arrow marks so the spin is readable
  g.add(new THREE.Mesh(arrowGeo,gEdge));
  const R=2.45,cols=[[.87,.5],[.5,.87],[.71,.71]].map(([hx,hz])=>{const c=M.box(cx-R*hx,top-.45,cz-R*hz,cx+R*hx,top,cz+R*hz,null).col;c.noCheckpoint=true;c.moving=true;c.conveyor=new V3();return c;});
  gears.push({cx,cz,top,w,g,cols});}
pad(2,1256.5,13.8,3.3);

// ---- 3. PENDULUM SWINGS (two platforms hanging from one beam, swinging along z in opposite phase) ----
const PL=7,PA=.47,PT=5.6;
const pends=[];
{const beamY=3.3+PL;sbox('bronze',1256.2,beamY+.3,-5.4,1256.8,beamY+.9,8);
  for(const z of [-5.6,8.2]){sbox('brass',1255.6,beamY-.2,z-.5,1257.4,beamY+1.4,z+.5,1);}
  const rodGeo=new THREE.BoxGeometry(.12,PL,.12).translate(0,-PL/2,0),platGeo=M.boxGeo(3,.4,3,2),capGeo=new THREE.CylinderGeometry(.35,.35,3.6,12).rotateZ(PI/2);
  for(const [pz,sgn] of [[6.2,1],[-3.7,-1]]){const piv=new THREE.Group();add(piv,1256.5,beamY,pz);
    for(const sx of [-1.62,1.62]){const r=mesh(rodGeo,mBrass,false);r.position.x=sx;piv.add(r);}
    add(mesh(capGeo,mDark,false),1256.5,beamY,pz);
    const plat=new THREE.Group();root.add(plat);const pm=mesh(platGeo,mStone);pm.position.y=-.2;plat.add(pm);
    const rim=new THREE.Mesh(new THREE.BoxGeometry(3.12,.08,3.12),gEdge);rim.position.y=-.02;plat.add(rim);
    const bob=mesh(new THREE.CylinderGeometry(.7,.7,.25,20),mBrass,false);bob.position.set(0,-.55,0);plat.add(bob);
    const col=M.box(0,0,0,0,0,0,null).col;col.noCheckpoint=true;col.moving=true;col.conveyor=new V3();
    pends.push({pz,sgn,piv,plat,col,x:1256.5,top:3.3,y:3.3,z:pz});}}
pad(3,1256.5,-11.3,3.3);

// ---- 4. TICK-TOCK BLOCKS (gold "TICK" and blue "TOCK" sets take turns; 1 s overlap at every switch) ----
const TK=4,TKW=2.8;
const tickSets=[{c:0xffb030,label:'TICK',ring:'#ffd27a',bg:'#3a2208',on:true},{c:0x40d0ff,label:'TOCK',ring:'#a0f0ff',bg:'#08283a',on:true}];
{const bg=M.boxGeo(TKW,.5,TKW,2),fg=new THREE.PlaneGeometry(TKW*.9,TKW*.9).rotateX(-PI/2),gg=new THREE.BoxGeometry(TKW,.5,TKW);
  for(const s of tickSets){s.m=mat({color:s.c,emissive:s.c,emissiveIntensity:.25,metalness:.6,roughness:.4});const t=faceTex(s.label,s.ring,s.bg);s.fm=new THREE.MeshBasicMaterial({map:t});
    s.gm=new THREE.MeshBasicMaterial({color:s.c,transparent:true,opacity:.15,blending:THREE.AdditiveBlending,depthWrite:false,wireframe:false});s.blocks=[];}
  [[1250.8,0],[1246.8,1],[1242.8,0],[1238.8,1]].forEach(([cx,k])=>{const s=tickSets[k],cz=-11.3,top=3.3;const g=new THREE.Group();add(g,cx,top,cz);
    const b=mesh(bg,s.m);b.position.y=-.25;g.add(b);const f=new THREE.Mesh(fg,s.fm);f.position.y=.01;g.add(f);
    const gh=new THREE.Mesh(gg,s.gm);gh.position.set(cx,top-.25,cz);gh.visible=false;root.add(gh);
    const col=M.box(cx-TKW/2,top-.5,cz-TKW/2,cx+TKW/2,top,cz+TKW/2,null).col;col.noCheckpoint=true;
    s.blocks.push({g,gh,col,cx,cz,top});});}
// set k is solid when the beat clock is inside its window (period 4 s: TICK 0-3 s, TOCK 2-5 s), flashing in its last 0.8 s
const tickWin=(k,t)=>{const p=((t-(k?2:0))%TK+TK)%TK;return p;}; // time since this set appeared
const TK_ON=3,TK_WARN=.8;

// ---- 5. CLOCK TOWER: a spiral of brass slabs round a tall column ----
const TWX=1230.5,TWZ=-11.3,TWR=4.6;
sbox('bronze',TWX-1.4,-5,TWZ-1.4,TWX+1.4,12.2,TWZ+1.4,3);M.box(TWX-1.4,-5,TWZ-1.4,TWX+1.4,12.2,TWZ+1.4,null).col.noCheckpoint=true;
sbox('brass',TWX-1.7,12.2,TWZ-1.7,TWX+1.7,12.6,TWZ+1.7,1);sbox('brass',TWX-1.7,-5.4,TWZ-1.7,TWX+1.7,-5,TWZ+1.7,1);
for(const y of [1,5,9]){sbox('edge',TWX-1.45,y,TWZ-1.45,TWX+1.45,y+.12,TWZ+1.45);}
{const ct=faceTex('XII','#ffd27a','#1a1208'),cm=new THREE.MeshStandardMaterial({map:ct,emissive:0xffffff,emissiveMap:ct,emissiveIntensity:.7});const pg=new THREE.PlaneGeometry(2.4,2.4);
  for(let k=0;k<4;k++){const a=k*PI/2;const p=new THREE.Mesh(pg,cm);p.position.set(TWX+Math.sin(a)*1.42,10.6,TWZ+Math.cos(a)*1.42);p.rotation.y=a;root.add(p);}
  const top=new THREE.Mesh(new THREE.ConeGeometry(1.9,2.4,4),mBronze);top.rotation.y=PI/4;add(top,TWX,13.8,TWZ);
  const gl=new THREE.Sprite(glowMat(0xffb050,.6));gl.scale.setScalar(4);add(gl,TWX,15.4,TWZ);}
for(let k=0;k<7;k++){const f=-k*PI/4;slab(TWX+Math.cos(f)*TWR,TWZ+Math.sin(f)*TWR,4.4+k*1.1,2.4,2.4,{m:k%2?'stone':'brass',th:.35,rock:false});}
pad(4,TWX,-1.6,11);

// ---- 6. SHUTTLE SLABS + DROP-DOWN steps ----
const shuttles=[];
{const sg=M.boxGeo(3,.45,3,2);
  for(const [ax,az,bx,bz,top,ph] of [[TWX,2.7,TWX,9.7,11,0],[1227.1,14.3,1220.1,14.3,11.4,.5]]){const g=new THREE.Group();root.add(g);const m=mesh(sg,mBrass);m.position.y=-.225;g.add(m);
    const rim=new THREE.Mesh(new THREE.BoxGeometry(3.1,.08,3.1),gEdge);rim.position.y=-.03;g.add(rim);
    // glowing track under the slab's path
    sbox('edge',Math.min(ax,bx)-.06,top-1.3,Math.min(az,bz)-.06,Math.max(ax,bx)+.06,top-1.2,Math.max(az,bz)+.06);
    const col=M.box(0,0,0,0,0,0,null).col;col.noCheckpoint=true;col.moving=true;col.conveyor=new V3();
    shuttles.push({ax,az,bx,bz,top,ph,g,col,x:ax,z:az});}}
slab(TWX,14.3,11.4,3,3,{m:'stone'});
for(const [cx,cz,top] of [[1215.6,14,9.6],[1211.3,13,7.6],[1207.3,10.8,5.4],[1207.3,6.6,2.8]])slab(cx,cz,top,3,3,{m:'stone',rh:4});

// ---- static mesh build ----
{const mats={stone:mStone,brass:mBrass,bronze:mBronze,edge:gEdge,rock:mRock};for(const k in S){if(!S[k].length)continue;const m=mesh(merge(S[k]),mats[k],k!=='edge'&&k!=='rock');root.add(m);}}

// ---- signs on the arrival island + the broken bridge ----
capture(()=>{M.makeSign(1196.6,0,21.4,0,'BRIDGE OUT!',['The bridge to the clock ring crumbled into the void ages ago. It\'s too far to jump!','Take the CLOCKWORK CLIMB instead: it starts on the EAST side of this island — follow the glowing stones.','Reach the ring once and a shortcut bridge folds out right here.'],'#6a2c10');
  M.makeSign(1208.4,0,30.6,-PI/2,'CLOCKWORK CLIMB →',['THE CLOCKWORK CLIMB — the long way round to the clock ring.','Floating Steps → Gear Wheels → Pendulums → Tick-Tock Blocks → Clock Tower → Shuttle Slabs.','Stand on a glowing CHECKPOINT pad to save your spot. Fall off and the Rift rewinds you there — no harm done!'],'#4a2a10');
  M.makeSign(1203.2,0,11.8,0,'THE CLOCK RING',['You made it! The great clock ring is just ahead.','Something huge sleeps in the middle. Step onto the ring when you are ready…','A shortcut bridge back to the gate has folded out behind you.'],'#4a2a10');});
// broken bridge stubs + the shortcut bridge (extends once you have reached the ring)
sbox('brass',1198.3,-.35,19.2,1201.7,0,20,1);sbox('brass',1198.3,-.35,13,1201.7,0,13.8,1);
const bridge={k:0,want:0,g:new THREE.Group(),col:{min:new V3(1198.5,-.4,13),max:new V3(1201.5,0,20),noCheckpoint:true}};
{root.add(bridge.g);bridge.g.position.set(1200,0,13);const pg=M.boxGeo(3,.3,1.6,1);
  for(let i=0;i<4;i++){const p=mesh(pg,i%2?mBronze:mBrass);p.position.set(0,-.15,.85+i*1.75);p.userData.i=i;bridge.g.add(p);}
  for(const s of [-1,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,7),gEdge);r.position.set(s*1.5,.02,3.5);bridge.g.add(r);}
  bridge.g.scale.z=.001;bridge.g.visible=false;}
function setBridge(on,instant){bridge.want=on?1:0;if(instant){bridge.k=bridge.want;applyBridge();}}
function applyBridge(){const k=bridge.k;bridge.g.visible=k>0.001;bridge.g.scale.z=Math.max(.001,k);const i=M.colliders.indexOf(bridge.col);if(k>=1&&i<0)M.colliders.push(bridge.col);else if(k<1&&i>=0)M.colliders.splice(i,1);}

// ---- loot: wooden crates (props/crates.js, if loaded) + a trail of bolts on the static stones ----
capture(()=>{if(M.addWoodCrate){for(const [x,y,z] of [[1239.6,2,29.4],[1257.8,3.3,12.6],[1255.2,3.3,-12.6],[1231.8,11,-.4],[1229.3,11.4,15.2]]){try{M.addWoodCrate(x,y,z);}catch(e){console.warn('crate',e);}}}
  statics.forEach((s,i)=>{if(s.w>=5||s.top<.3||i%2)return;M.addPickup(Math.random()<.5?'nut':'bolt',s.cx,s.top,s.cz);});});

// guiding beacon over the next checkpoint
const beacon=new THREE.Sprite(glowMat(0xffd070,.55));beacon.scale.set(2.2,9,1);root.add(beacon);

// ================= STATE =================
const C={cp:0,t:0,lastGY:0,falls:0,startT:-1,runT:0,shown:{},hintT:0};
const GOAL=[[1238,28,2],[1256.5,13.8,3.3],[1256.5,-11.3,3.3],[TWX,-1.6,11],[1200,8.5,0]];
const onLanding=()=>{const p=player.pos;return p.x>1195.5&&p.x<1204.5&&p.z>-3.4&&p.z<13.2&&p.y>-.6&&p.y<3;};
const ringSide=()=>{const p=player.pos;return Math.hypot(p.x-1200,p.z+22)<20.5||onLanding();};
function lightPad(p,on){p.on=on;p.m.map=on?padTexOn:padTex;p.m.emissiveMap=p.m.map;p.m.needsUpdate=true;p.bm.color.setHex(on?0x60ff9a:0x8a5cff);p.gl.material.color.setHex(on?0x60ff9a:0x8a5cff);}
function resetCourse(){C.cp=0;C.falls=0;C.startT=-1;for(const p of pads)lightPad(p,false);}
function reachPad(p){if(player.checkpoint.distanceToSquared(_a.set(p.cx,p.top,p.cz))>.01)player.checkpoint.set(p.cx,p.top,p.cz);
  if(p.i<=C.cp)return;C.cp=p.i;lightPad(p,true);_a.set(p.cx,p.top+1,p.cz);sparks(_a,22,0x7dffb0,6);puff(_a,4,0xffe0a0,.8);
  [523,659,784].forEach((f,i)=>tone(f,.18,'square',.05,null,i*.09));
  const n=SECT[p.i];toast(`CHECKPOINT ${p.i}/4 saved! Next: ${n.name}`,'good');setTimeout(()=>{if(inRealm()&&C.cp===p.i)toast(n.tip,'');},1600);}
function rewindToCheckpoint(){const cp=player.checkpoint;player.pos.copy(cp);player.pos.y+=.05;player.vel.set(0,0,0);C.falls++;C.lastGY=cp.y;
  _a.set(cp.x,cp.y+.8,cp.z);sparks(_a,26,0xc070ff,6);puff(_a,5,0xd0b0ff,.9);tone(1200,.5,'sine',.07,300);tone(900,.5,'triangle',.05,200);
  const where=C.cp>0&&!ringSide()?`Checkpoint ${C.cp}`:'safe ground';
  toast(C.falls===1?`Whoosh! The Rift rewound you to ${where}. Try again!`:`Rewound to ${where}!`,'warn');}

// ================= PER-FRAME =================
const ease=t=>t*t*(3-2*t);
function moveCol(col,cx,y,cz,hx,hz,th){col.min.set(cx-hx,y-th,cz-hz);col.max.set(cx+hx,y,cz+hz);}
function tick(dt){if(!inRealm()||M.regionLock)return;const T=(C.t+=dt);const p=player.pos,pl=player;
  const riding=c=>pl.grounded&&pl.groundCol===c;
  // gears
  for(const g of gears){g.g.rotation.y+=g.w*dt;const rx=p.x-g.cx,rz=p.z-g.cz;for(const c of g.cols)c.conveyor.set(g.w*rz,0,-g.w*rx);}
  // pendulums: platform stays level, hangs from the beam
  const th=PA*Math.sin(T*TAU/PT);
  for(const q of pends){const a=th*q.sgn;q.piv.rotation.x=-a;const z=q.pz+Math.sin(a)*PL,y=q.top+PL*(1-Math.cos(a));const dz=z-q.z,dy=y-q.y;q.z=z;q.y=y;
    q.plat.position.set(q.x,y,z);moveCol(q.col,q.x,y,z,1.5,1.5,.4);q.col.conveyor.set(0,0,dt>0?dz/dt:0);if(riding(q.col))p.y+=dy;}
  // shuttles: glide A->B, wait, glide back (cycle 9 s)
  for(const s of shuttles){const c=((T/9+s.ph)%1)*9;const k=c<1.2?0:c<4.5?ease((c-1.2)/3.3):c<5.7?1:c<9?1-ease((c-5.7)/3.3):0;
    const x=s.ax+(s.bx-s.ax)*k,z=s.az+(s.bz-s.az)*k;const dx=x-s.x,dz=z-s.z;s.x=x;s.z=z;s.g.position.set(x,s.top,z);moveCol(s.col,x,s.top,z,1.5,1.5,.45);s.col.conveyor.set(dt>0?dx/dt:0,0,dt>0?dz/dt:0);}
  // tick-tock blocks
  const near=Math.hypot(p.x-1245,p.z+11.3)<22;
  tickSets.forEach((s,k)=>{const e=tickWin(k,T),on=e<TK_ON,warn=on&&e>TK_ON-TK_WARN,soon=!on&&e>TK-.7;
    if(on!==s.on){s.on=on;for(const b of s.blocks){const i=M.colliders.indexOf(b.col);if(on&&i<0)M.colliders.push(b.col);else if(!on&&i>=0)M.colliders.splice(i,1);b.g.visible=on;b.gh.visible=!on;}
      if(near){if(on)tone(k?990:1320,.09,'square',.045);else noise(.12,.12,2500,'bandpass');}}
    s.m.emissiveIntensity=warn?(Math.sin(T*30)>0?1.4:.1):.35;s.gm.opacity=soon?.35+.25*Math.sin(T*25):.13;
    for(const b of s.blocks)b.g.position.y=b.top+(warn?Math.sin(T*47+b.cx)*.03:0);});
  if(near&&Math.floor(T)!==Math.floor(T-dt))tone(Math.floor(T)%2?1800:1500,.03,'square',.02);
  // shortcut bridge
  if(bridge.k!==bridge.want){bridge.k=bridge.want>bridge.k?Math.min(1,bridge.k+dt/1.6):0;applyBridge();if(bridge.k>=1){_a.set(1200,.5,16.5);sparks(_a,20,0xffd060,5);}}
  // checkpoints, falls, progress
  if(!pl.dead){if(pl.grounded){C.lastGY=p.y;for(const q of pads)if(pl.groundCol===q.col)reachPad(q);
      if(C.startT<0&&p.x>1210.5)C.startT=T;}
    if(onLanding()&&pl.grounded){if(C.cp<5&&C.startT>=0){C.runT=T-C.startT;}if(C.cp<5){C.cp=5;}
      if(!M.getFlag('clockrealm.shortcut')){M.setFlag('clockrealm.shortcut',true);setBridge(true);toast('You reached the clock ring! A SHORTCUT bridge back to the gate is folding out.','gold');tone(392,.3,'sine',.07);tone(587,.4,'sine',.07,null,.15);}}
    if(!pl.grounded&&!ringSide()&&(p.y<-6||p.y<C.lastGY-9))rewindToCheckpoint();}
  // guide beacon
  const gi=Math.min(C.cp,4),gp=GOAL[gi];const showB=C.cp<5&&!M.getFlag('clockboltDefeated');beacon.visible=showB;if(showB){beacon.position.set(gp[0],gp[2]+4.6,gp[1]);beacon.material.opacity=.4+.15*Math.sin(T*3);}}
M.onTick(tick);

// ================= REGION HOOKS (wrap the Rift's own) =================
const objOrig=REG.objective,enterOrig=REG.onEnter;
REG.objective=function(){const F=M.clockrealm&&M.clockrealm.F;
  if(F&&F.st==='dormant'&&!M.getFlag('clockboltDefeated')&&C.cp<5&&!ringSide()){
    const n=SECT[Math.min(C.cp,4)];
    if(bridge.k>=1&&C.cp===0)return'<b>LEVEL 2 — THE CLOCKWORK RIFT</b><br>Cross the <b>shortcut bridge</b> (straight ahead) to the great <b>clock ring</b>.<br><small>Or take the Clockwork Climb on the east side again, just for fun!</small>';
    return `<b>LEVEL 2 — THE CLOCKWORK CLIMB</b><br>The bridge is out! Climb your way round to the great <b>clock ring</b>.<br>Checkpoint <b>${C.cp}</b>/4 · Next: <b>${n.name}</b><br><small>${n.tip}</small>`;}
  return objOrig.call(this);};
REG.onEnter=function(from){enterOrig&&enterOrig.call(this,from);resetCourse();C.lastGY=player.pos.y;const sc=!!M.getFlag('clockrealm.shortcut')||!!M.getFlag('clockboltDefeated');setBridge(sc,true);
  if(!sc)setTimeout(()=>{if(inRealm()&&C.cp===0)toast('The bridge is broken! Take the CLOCKWORK CLIMB — it starts on the east side of the island (to your right).','gold');},4200);};
if(inRealm())setBridge(!!M.getFlag('clockrealm.shortcut')||!!M.getFlag('clockboltDefeated'),true);
// debug / test hooks
M.riftclimb={C,pads,gears,pends,shuttles,tickSets,bridge,statics,GOAL,setBridge,resetCourse,TWX,TWZ,TWR};
