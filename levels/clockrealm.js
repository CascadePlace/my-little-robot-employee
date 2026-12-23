// ================= LEVEL 2: THE CLOCKWORK RIFT (region 'clockrealm', origin (1200,0,0)) =================
// An amber/bronze time-realm: arrival gate (back to Afterlight) -> short floating path -> a giant clock-dial
// RING arena around a central pit. In the middle stands the boss CORRUPTED CLOCKBOLT: a huge ornate clock with
// a bolt-headed robot torso on top. It bends time (Slow Time sectors, Rewind orbs, Time Freeze, Hand Sweeps,
// the Chime shockwave on the hour) and is untouchable until you JAM the glowing Tick-Cogs on the ring wall
// (punch them or hit them with metal). Then it is STUNNED for a few seconds: throw metal at it!
// Everything lives in MLRE.regions.clockrealm.root; the module talks to the engine only through window.MLRE.
const M=window.MLRE;
const {THREE,V3,mat,mesh,player,tk,props,toast,sfx,tone,noise,sparks,puff,shockwave,spawnDebris,rand,lerp,clamp}=M;
const REG=M.regions.clockrealm,root=REG.root,scene=M.scene;
const TAU=Math.PI*2,PI=Math.PI;
const CX=1200,CZ=-22;                 // arena centre
const R_PIT=10.4,R_KERB=10.9,R_IN=11,R_OUT=19.4,R_WALL=19.35;
const LAND=new V3(1200,0,1.2);       // ring-entrance checkpoint
const GATE_Z=34.5;
const ang=(x,z)=>Math.atan2(x-CX,-(z-CZ));          // clock angle: 0 = XII (north, -z), clockwise seen from above
const rad=(x,z)=>Math.hypot(x-CX,z-CZ);
const wrap=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI;};
const ringX=(th,r)=>CX+Math.sin(th)*r,ringZ=(th,r)=>CZ-Math.cos(th)*r;
const HOUR=TAU/12;
const ease=t=>t*t*(3-2*t);
const _a=new V3(),_b=new V3(),_c=new V3(),_q=new THREE.Quaternion(),_m4=new THREE.Matrix4(),_e=new THREE.Euler(),_s=new V3();

// ---------- helpers ----------
const deco={};
function bx(x1,y1,z1,x2,y2,z2,m,o={}){const b=M.box(x1,y1,z1,x2,y2,z2,m,o);if(b.mesh)root.add(b.mesh);if(b.col&&o.nc)b.col.noCheckpoint=true;return b;}
function capture(fn){const n=scene.children.length;const r=fn();for(const o of scene.children.slice(n))root.add(o);return r;}
function add(o,x=0,y=0,z=0,parent=root){o.position.set(x,y,z);parent.add(o);return o;}
const glowMat=(color,op=1)=>new THREE.SpriteMaterial({map:M.T.glow,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false});
const addMat=(color,op=1,side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side});
function gearGeo(r,teeth,depth,broken=0){const s=new THREE.Shape();const n=teeth*4;
  for(let i=0;i<n;i++){const a=i/n*TAU;const tooth=Math.floor(i/4);const miss=broken&&tooth%broken===0;const rr=(i%4<2&&!miss)?r:r*.8;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();
  const h=new THREE.Path();h.absarc(0,0,r*.2,0,TAU,true);s.holes.push(h);
  if(r>.8)for(let k=0;k<5;k++){const a=k/5*TAU;const q=new THREE.Path();q.absarc(Math.cos(a)*r*.52,Math.sin(a)*r*.52,r*.15,0,TAU,true);s.holes.push(q);}
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:6});g.translate(0,0,-depth/2);return g;}
function handGeo(L,w,depth=.08){const s=new THREE.Shape();s.moveTo(-w*.45,-L*.16);s.lineTo(w*.45,-L*.16);s.lineTo(w*.32,L*.62);s.lineTo(w,L*.7);s.lineTo(0,L);s.lineTo(-w,L*.7);s.lineTo(-w*.32,L*.62);s.closePath();
  const h=new THREE.Path();h.absarc(0,L*.42,w*.24,0,TAU,true);s.holes.push(h);
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:8});g.translate(0,0,-depth/2);return g;}
const ROMAN=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];

// ---------- materials ----------
const mBronze=mat({color:0x9a6a34,metalness:.85,roughness:.38});
const mDark=mat({color:0x3b2814,metalness:.8,roughness:.5});
const mBrass=mat({color:0xd9a848,metalness:.9,roughness:.25});
const mRock=mat({color:0x3d2b1f,roughness:.95,metalness:.05});
const gEdge=new THREE.MeshBasicMaterial({color:0xffa040});
const gCrack=new THREE.MeshBasicMaterial({color:0xc050ff});
const mGlass=new THREE.MeshStandardMaterial({color:0xffe2b0,transparent:true,opacity:.26,roughness:.05,metalness:.1,depthWrite:false,side:THREE.DoubleSide});
const mSand=new THREE.MeshStandardMaterial({color:0xf0b860,emissive:0xb0680f,emissiveIntensity:.55,roughness:.9});

// ---------- textures ----------
const stoneTex=M.tex(256,256,(g,w,h)=>{g.fillStyle='#5b4330';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=60+Math.random()*50|0;g.fillStyle=`rgba(${v+40},${v+10},${v-20},.25)`;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*6,2+Math.random()*6);}
  g.strokeStyle='rgba(30,18,8,.7)';g.lineWidth=3;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}for(let r=0;r<4;r++)for(let i=0;i<4;i++){const x=i*64+(r%2)*32;g.beginPath();g.moveTo(x,r*64);g.lineTo(x,r*64+64);g.stroke();}
  g.strokeStyle='rgba(255,190,90,.25)';g.lineWidth=1;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*64+2);g.lineTo(w,i*64+2);g.stroke();}});
const mStone=mat({map:stoneTex,roughness:.85,metalness:.15});
const wallTex=M.tex(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#8a5c2c');gr.addColorStop(.5,'#6a4420');gr.addColorStop(1,'#3a240e');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='#2a1808';g.lineWidth=4;g.strokeRect(6,10,w-12,h-20);g.strokeStyle='#d9a848';g.lineWidth=2;g.strokeRect(12,16,w-24,h-32);
  g.fillStyle='#e8c070';for(const x of [16,w-16])for(const y of [20,h-20]){g.beginPath();g.arc(x,y,4,0,TAU);g.fill();}
  g.strokeStyle='rgba(255,200,110,.5)';g.lineWidth=2;g.beginPath();g.arc(w/2,h/2,26,0,TAU);g.stroke();g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2,h/2-20);g.moveTo(w/2,h/2);g.lineTo(w/2+14,h/2);g.stroke();});
wallTex.repeat.set(160,1);
const bandTex=M.tex(64,64,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,h*.15,w,2);g.fillRect(0,h*.5,w,1);},true);bandTex.repeat.set(60,1);
const mWall=mat({map:wallTex,metalness:.6,roughness:.45,side:THREE.DoubleSide});
// ring floor: one big clock dial (map) + a glow layer (numerals, ticks, corruption cracks)
const FS=1024,FK=FS/2/19.6;
function drawCracks(g,cx,cy,sc,n,len,col){g.save();g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=12;g.lineCap='round';
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<n;i++){let a=rnd()*TAU,r=(11.2+rnd()*7.6)*sc;let x=cx+Math.sin(a)*r,y=cy-Math.cos(a)*r;g.lineWidth=2+rnd()*3;g.beginPath();g.moveTo(x,y);
    let d=rnd()*TAU;for(let k=0;k<6;k++){d+=rand(-.9,.9);const l=len*sc*(.3+rnd()*.5);x+=Math.cos(d)*l;y+=Math.sin(d)*l;g.lineTo(x,y);}g.stroke();}
  g.restore();}
const floorTex=M.tex(FS,FS,(g,w,h)=>{const c=w/2;
  const gr=g.createRadialGradient(c,c,R_PIT*FK,c,c,19.6*FK);gr.addColorStop(0,'#2e1c0c');gr.addColorStop(.35,'#5c3b1c');gr.addColorStop(.8,'#4a2e14');gr.addColorStop(1,'#26170a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(20,10,2,.8)';g.lineWidth=3;for(const r of [11.4,13.2,15.8,18.7]){g.beginPath();g.arc(c,c,r*FK,0,TAU);g.stroke();}
  for(let i=0;i<48;i++){const a=i/48*TAU;g.beginPath();g.moveTo(c+Math.sin(a)*11.4*FK,c-Math.cos(a)*11.4*FK);g.lineTo(c+Math.sin(a)*18.7*FK,c-Math.cos(a)*18.7*FK);g.stroke();}
  g.fillStyle='#c89040';g.font='bold 58px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<12;i++){const a=i*HOUR;g.save();g.translate(c+Math.sin(a)*17.2*FK,c-Math.cos(a)*17.2*FK);g.rotate(a+PI);g.fillText(ROMAN[i],0,0);g.restore();}},false);
const floorGlowTex=M.tex(FS,FS,()=>{},false);
function drawFloorGlow(corrupt){const cv=floorGlowTex.image,g=cv.getContext('2d'),w=cv.width,c=w/2;g.fillStyle='#000';g.fillRect(0,0,w,w);
  const gold=corrupt?'#ffa040':'#ffd27a';g.strokeStyle=gold;g.shadowColor=gold;g.shadowBlur=10;
  for(let i=0;i<60;i++){const a=i/60*TAU,r0=i%5?18.95:18.5;g.lineWidth=i%5?3:6;g.beginPath();g.moveTo(c+Math.sin(a)*r0*FK,c-Math.cos(a)*r0*FK);g.lineTo(c+Math.sin(a)*19.5*FK,c-Math.cos(a)*19.5*FK);g.stroke();}
  g.lineWidth=3;for(const r of [11.15,19.55]){g.beginPath();g.arc(c,c,r*FK,0,TAU);g.stroke();}
  g.fillStyle=gold;g.font='bold 58px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<12;i++){const a=i*HOUR;g.save();g.translate(c+Math.sin(a)*17.2*FK,c-Math.cos(a)*17.2*FK);g.rotate(a+PI);g.fillText(ROMAN[i],0,0);g.restore();}
  g.shadowBlur=0;if(corrupt)drawCracks(g,c,c,FK,14,2.2,'#b040ff');floorGlowTex.needsUpdate=true;}
drawFloorGlow(true);
// boss dial face (black glass, glowing numerals, purple cracks)
function drawDial(g,w,h,corrupt=true){const c=w/2;const gr=g.createRadialGradient(c,c*.8,10,c,c,c);gr.addColorStop(0,'#1a1220');gr.addColorStop(1,'#030205');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='#ffb050';g.shadowColor='#ffb050';g.shadowBlur=8;for(let i=0;i<60;i++){const a=i/60*TAU,r0=i%5?226:208;g.lineWidth=i%5?2:5;g.beginPath();g.moveTo(c+Math.sin(a)*r0,c-Math.cos(a)*r0);g.lineTo(c+Math.sin(a)*240,c-Math.cos(a)*240);g.stroke();}
  g.lineWidth=2;g.beginPath();g.arc(c,c,200,0,TAU);g.stroke();g.beginPath();g.arc(c,c,120,0,TAU);g.stroke();
  g.fillStyle='#ffc060';g.font='bold 40px Georgia, serif';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<12;i++){const a=i*HOUR;g.save();g.translate(c+Math.sin(a)*172,c-Math.cos(a)*172);g.rotate(a);g.fillText(ROMAN[i],0,0);g.restore();}
  g.shadowBlur=0;if(corrupt)drawCracks(g,c,c,10,9,5,'#c050ff');
  g.strokeStyle='rgba(255,190,100,.35)';g.lineWidth=1;for(let i=0;i<24;i++){const a=i/24*TAU;g.beginPath();g.moveTo(c+Math.sin(a)*120,c-Math.cos(a)*120);g.lineTo(c+Math.sin(a)*200,c-Math.cos(a)*200);g.stroke();}}
const dialTex=M.tex(512,512,(g,w,h)=>drawDial(g,w,h,true),false);
function cleanDial(){const cv=dialTex.image,g=cv.getContext('2d');drawDial(g,cv.width,cv.height,false);dialTex.needsUpdate=true;}
const sandTex=M.tex(256,256,(g,w,h)=>{g.fillStyle='#4a2a08';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,180,70,.55)';g.lineWidth=3;for(let i=0;i<9;i++){g.beginPath();for(let a=0;a<TAU*2.2;a+=.1){const r=8+a*16+i*3;const x=w/2+Math.cos(a+i*.7)*r,y=h/2+Math.sin(a+i*.7)*r;a?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},false);
const portalTex=M.tex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);gr.addColorStop(0,'#fff6ff');gr.addColorStop(.25,'#b48cff');gr.addColorStop(.7,'#3a1c8a');gr.addColorStop(1,'rgba(20,8,50,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,230,255,.55)';g.lineWidth=3;for(let k=0;k<5;k++){g.beginPath();for(let a=0;a<TAU*1.4;a+=.08){const r=6+a*18;const x=w/2+Math.cos(a+k*1.26)*r,y=h/2+Math.sin(a+k*1.26)*r;a?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
  g.fillStyle='#fff';for(let i=0;i<40;i++){g.globalAlpha=Math.random();g.fillRect(Math.random()*w,Math.random()*h,2,2);}g.globalAlpha=1;},false);
const skyTex=M.tex(16,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0e0812');gr.addColorStop(.3,'#2a1430');gr.addColorStop(.47,'#7a4414');gr.addColorStop(.52,'#a8641c');gr.addColorStop(.6,'#3c220c');gr.addColorStop(1,'#140a04');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
const skyClockTex=M.tex(512,512,(g,w,h)=>{const c=w/2;g.clearRect(0,0,w,h);g.strokeStyle='#fff';g.fillStyle='#fff';
  for(const [r,lw] of [[248,6],[236,2],[150,2],[60,3]]){g.lineWidth=lw;g.beginPath();g.arc(c,c,r,0,TAU);g.stroke();}
  for(let i=0;i<60;i++){const a=i/60*TAU,r0=i%5?226:206;g.lineWidth=i%5?2:6;g.beginPath();g.moveTo(c+Math.sin(a)*r0,c-Math.cos(a)*r0);g.lineTo(c+Math.sin(a)*236,c-Math.cos(a)*236);g.stroke();}
  g.font='bold 34px Georgia, serif';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<12;i++){const a=i*HOUR;g.fillText(ROMAN[i],c+Math.sin(a)*182,c-Math.cos(a)*182);}
  g.globalAlpha=.35;g.lineWidth=1;for(let i=0;i<36;i++){const a=i/36*TAU;g.beginPath();g.moveTo(c+Math.sin(a)*60,c-Math.cos(a)*60);g.lineTo(c+Math.sin(a)*150,c-Math.cos(a)*150);g.stroke();}g.globalAlpha=1;},false);

// ================= WORLD GEOMETRY =================
function edges(x1,z1,x2,z2,y=0){const t=.09;bx(x1,y-.04,z1-t,x2,y+.05,z1+t,gEdge,{collide:false,cast:false});bx(x1,y-.04,z2-t,x2,y+.05,z2+t,gEdge,{collide:false,cast:false});
  bx(x1-t,y-.04,z1,x1+t,y+.05,z2,gEdge,{collide:false,cast:false});bx(x2-t,y-.04,z1,x2+t,y+.05,z2,gEdge,{collide:false,cast:false});}
function rockUnder(x,z,r,h,y=-1){const m=mesh(new THREE.ConeGeometry(r,h,7),mRock,false);m.rotation.x=PI;add(m,x,y-h/2,z);return m;}
// arrival island
bx(1190,-1.2,20,1210,0,40,mStone,{tile:4,cast:false});edges(1190,20,1210,40);rockUnder(1200,30,12,16,-1.2);
// the ring-entrance landing (the old path is gone: levels/riftclimb.js builds the Clockwork Climb from the arrival island to here)
bx(1196,-1,-3.2,1204,0,13,mStone,{tile:3,cast:false});edges(1196,-3,1204,13);rockUnder(1200,6,5,8,-1);
for(const s of [-1,1]){const x=1200+s*4;bx(x-.12,0,-2.6,x+.12,1.1,4.4,mBrass,{tile:1});}
// ---- ring floor colliders: thin z-strips of the annulus (finer near the pit edge) ----
{let z=-19.7;while(z<19.7){const dz=Math.abs(z)>5&&Math.abs(z)<12.5?.5:1.2;const z0=z,z1=Math.min(19.7,z+dz);z=z1;
  const mn=Math.min(z0*z0,z1*z1)*(z0*z1<0?0:1),mx=Math.max(z0*z0,z1*z1);const xo=Math.sqrt(Math.max(0,19.75*19.75-mn));
  if(mx<R_PIT*R_PIT){const xi=Math.sqrt(R_PIT*R_PIT-mx);bx(CX-xo,-1,CZ+z0,CX-xi,0,CZ+z1,null);bx(CX+xi,-1,CZ+z0,CX+xo,0,CZ+z1,null);}
  else bx(CX-xo,-1,CZ+z0,CX+xo,0,CZ+z1,null);}}
// outer wall colliders (gap at VI for the entrance) and the pit kerb
for(let i=0;i<96;i++){const a=i/96*TAU;if(Math.abs(wrap(a-PI))<.21)continue;const x=ringX(a,20),z=ringZ(a,20);bx(x-.75,0,z-.75,x+.75,.6,z+.75,null);bx(x-.75,.6,z-.75,x+.75,3.8,z+.75,null).col.noRay=true;}
for(let i=0;i<64;i++){const a=i/64*TAU;const x=ringX(a,R_KERB),z=ringZ(a,R_KERB);bx(x-.45,0,z-.45,x+.45,.55,z+.45,null);}
// ring visuals
{const fm=new THREE.MeshStandardMaterial({map:floorTex,emissive:0xffffff,emissiveMap:floorGlowTex,emissiveIntensity:1,metalness:.55,roughness:.5});
  const f=new THREE.Mesh(new THREE.RingGeometry(R_PIT,19.6,128,1).rotateX(-PI/2),fm);f.receiveShadow=true;add(f,CX,.006,CZ);
  const skirt=mesh(new THREE.CylinderGeometry(19.8,16,4,64,1,true),mDark,false);add(skirt,CX,-2,CZ);
  const under=mesh(new THREE.CylinderGeometry(16,4,14,24,1),mRock,false);add(under,CX,-11,CZ);
  const kerb=mesh(new THREE.CylinderGeometry(R_KERB,R_KERB,.55,96,1,true),mBrass,false);kerb.material=mBrass;add(kerb,CX,.275,CZ);
  const kg=new THREE.Mesh(new THREE.TorusGeometry(R_KERB,.07,6,128).rotateX(PI/2),gEdge);add(kg,CX,.58,CZ);
  const wall=mesh(new THREE.CylinderGeometry(R_WALL,R_WALL,.6,128,1,true,.2,TAU-.4),mWall,false);add(wall,CX,.3,CZ);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(R_WALL+.1,R_WALL+.1,3,96,1,true,.2,TAU-.4),addMat(0xffb050,.07,THREE.DoubleSide));band.material.map=bandTex;add(band,CX,2.1,CZ);deco.band=band;
  const wg=new THREE.Mesh(new THREE.TorusGeometry(R_WALL,.1,6,128,TAU-.42).rotateX(-PI/2).rotateY(PI*1.5+.21),gEdge);add(wg,CX,.62,CZ);
  const pitW=mesh(new THREE.CylinderGeometry(R_PIT,R_PIT,8,64,1,true),mDark,false);pitW.material=mat({color:0x2a1a0c,metalness:.7,roughness:.6,side:THREE.DoubleSide});add(pitW,CX,-4,CZ);
  const pitF=new THREE.Mesh(new THREE.CircleGeometry(R_PIT,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:sandTex,color:0xffb060}));add(pitF,CX,-7.95,CZ);
  bx(CX-R_PIT,-9,CZ-R_PIT,CX+R_PIT,-8,CZ+R_PIT,null,{nc:true});
  const dais=mesh(new THREE.CylinderGeometry(6.2,5.4,8,48),mBronze,false);add(dais,CX,-4,CZ);
  const dg=new THREE.Mesh(new THREE.TorusGeometry(6.2,.12,6,96).rotateX(PI/2),gEdge);add(dg,CX,.03,CZ);
  bx(CX-4.3,-8,CZ-4.3,CX+4.3,0,CZ+4.3,null,{nc:true});}
// wall posts at every hour (instanced) + the entrance arch beam
{const pg=new THREE.BoxGeometry(1,3.8,1),im=new THREE.InstancedMesh(pg,mBrass,11);let k=0;
  for(let i=0;i<12;i++){if(i===6)continue;const a=i*HOUR;_q.setFromAxisAngle(_s.set(0,1,0),PI-a);_m4.compose(_a.set(ringX(a,R_WALL+.45),1.9,ringZ(a,R_WALL+.45)),_q,_s.set(1,1,1));im.setMatrixAt(k++,_m4);}
  im.frustumCulled=false;root.add(im);
  for(const s of [-1,1])bx(1200+s*4.1-.5,0,-3.1,1200+s*4.1+.5,5.5,-2.1,mBrass,{tile:1});
  bx(1195.6,5.5,-3,1204.4,6.3,-2.2,mBronze,{tile:1});bx(1196,5.9,-2.24,1204,6.05,-2.12,gEdge,{collide:false,cast:false});}

// ---- hourglass pillars (instanced: 6 in the ring + 4 monuments by the path) ----
const PILLAR_TH=[1,3,5,7,9,11].map(h=>h*HOUR),PILLAR_R=14.5,SAFE_HALF=.1;
{const prof=[];for(let i=0;i<=16;i++){const y=i/16;prof.push(new THREE.Vector2(.14+.86*Math.pow(Math.abs(2*y-1),1.5),y));}
  const glassG=new THREE.LatheGeometry(prof,18),capG=new THREE.CylinderGeometry(1,1,1,20),topG=new THREE.ConeGeometry(.62,.44,18).rotateX(PI),botG=new THREE.ConeGeometry(.78,.36,18);
  const list=PILLAR_TH.map(a=>[ringX(a,PILLAR_R),0,ringZ(a,PILLAR_R),1]).concat([[1193.5,-1,11,1.4],[1206.5,-1,17,1.4],[1192,-2,-6,1.8],[1209,-1,25,1.2]]);
  const parts=[[capG,mBrass,(s)=>[0,.25*s,0,1.45*s,.5*s,1.45*s]],[glassG,mGlass,(s)=>[0,.5*s,0,1.3*s,3.4*s,1.3*s]],[topG,mSand,(s)=>[0,(.5+3.4*.72)*s,0,1.3*s,1.3*s,1.3*s]],[botG,mSand,(s)=>[0,(.5+.18)*s,0,1.3*s,1.3*s,1.3*s]],[capG,mBrass,(s)=>[0,4.1*s,0,1.45*s,.42*s,1.45*s]]];
  for(const [geo,m,f] of parts){const im=new THREE.InstancedMesh(geo,m,list.length);list.forEach(([x,y,z,s],i)=>{const [ox,oy,oz,sx,sy,sz]=f(s);_m4.compose(_a.set(x+ox,y+oy,z+oz),_q.identity(),_s.set(sx,sy,sz));im.setMatrixAt(i,_m4);});im.castShadow=m!==mGlass;im.frustumCulled=false;root.add(im);}
  for(const a of PILLAR_TH){const x=ringX(a,PILLAR_R),z=ringZ(a,PILLAR_R);bx(x-1.2,0,z-1.2,x+1.2,4.3,z+1.2,null);}
  for(const [x,y,z,s] of list.slice(6)){const r=mesh(new THREE.DodecahedronGeometry(2.2*s,0),mRock,false);r.scale.y=.6;add(r,x,y-.9*s,z);}}

// ---- Tick-Cogs: the boss's weak points, set into the ring wall at XII, II, IV, VIII and X ----
const COG_H=[0,2,4,8,10];
const cogGeo=gearGeo(.85,12,.3),cogSockGeo=new THREE.CylinderGeometry(1.15,1.15,.25,24).rotateX(PI/2),markGeo=new THREE.RingGeometry(.9,1.25,32).rotateX(-PI/2),beamGeo=new THREE.CylinderGeometry(.5,.7,11,12,1,true);
const cogs=COG_H.map(h=>{const a=h*HOUR;const g=new THREE.Group();g.position.set(ringX(a,R_WALL-.18),1.35,ringZ(a,R_WALL-.18));g.lookAt(CX,1.35,CZ);root.add(g);
  const sock=mesh(cogSockGeo,mDark,false);sock.position.z=-.12;g.add(sock);
  const m=new THREE.MeshStandardMaterial({color:0x8a6a9a,metalness:.8,roughness:.3,emissive:0x000000});const gear=mesh(cogGeo,m,false);gear.position.z=.1;g.add(gear);
  const pin=mesh(new THREE.CylinderGeometry(.18,.18,.5,10).rotateX(PI/2),mBrass,false);pin.position.z=.2;g.add(pin);
  const beacon=new THREE.Sprite(glowMat(0xc060ff,0));beacon.scale.set(1.6,7,1);beacon.position.set(0,2.6,.3);g.add(beacon);
  const mk=new THREE.Mesh(markGeo,addMat(0xc060ff,0));mk.position.set(ringX(a,17.6),.03,ringZ(a,17.6));root.add(mk);
  const beam=new THREE.Mesh(beamGeo,addMat(0xc060ff,0,THREE.DoubleSide));beam.position.set(ringX(a,R_WALL-.6),6.5,ringZ(a,R_WALL-.6));root.add(beam);
  return {a,h,g,gear,m,beacon,mk,beam,pos:new V3(ringX(a,R_WALL-.3),1.35,ringZ(a,R_WALL-.3)),lit:false,jam:false,spin:0};});

// ---- gate arch back to Afterlight (the far side of Afterlight's gate) ----
let portal;
{const z=GATE_Z;for(const s of [-1,1]){const x=1200+s*4;bx(x-.75,0,z-.6,x+.75,9,z+.6,mBronze,{tile:2});bx(x-.95,0,z-.8,x+.95,.6,z+.8,mBrass,{tile:1});bx(x-.85,8.6,z-.7,x+.85,9.2,z+.7,mBrass,{tile:1});}
  const arch=mesh(new THREE.TorusGeometry(4,.55,10,32,PI),mBronze);add(arch,1200,9,z);
  const key=mesh(new THREE.OctahedronGeometry(.8,0),mBrass);add(key,1200,13.1,z);
  portal=new THREE.Mesh(new THREE.PlaneGeometry(6.5,9.2),new THREE.MeshBasicMaterial({map:portalTex,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));add(portal,1200,4.6,z);
  const gl=new THREE.Sprite(glowMat(0x9a70ff,.5));gl.scale.set(12,14,1);add(gl,1200,5,z+.3);}
let signGroups=[];
capture(()=>{M.makeSign(1195.5,0,27,0,'THE CLOCKWORK RIFT',['THE CLOCKWORK RIFT — where broken time leaks out of the world.','Something huge is ticking in the great clock ring. It controls TIME.','The bridge is broken, so take the CLOCKWORK CLIMB: it starts on the east side of this island.','Tip: it is shielded by broken time. Jam its glowing Tick-Cogs to stun it, then throw metal!','The gate behind you leads back to Afterlight.'],'#4a2a10');
  M.makeSign(1205.2,0,32.4,PI,'TO AFTERLIGHT',['The gate home. Walk through it to return to Afterlight.','(It won\'t let you leave while a fight is on — finish what you started!)'],'#3a2470');});

// ---- decorations: floating gears, broken giant gears, clock hands, rocks, sand, motes, sky ----
{const gg=gearGeo(1,12,.25),N=26;const im=new THREE.InstancedMesh(gg,mBronze,N);deco.gears=[];
  for(let i=0;i<N;i++){let x,z;do{x=CX+rand(-75,75);z=rand(-95,60);}while(x>CX-26&&x<CX+68&&z>-48&&z<44);
    deco.gears.push({p:new V3(x,rand(-12,26),z),s:rand(.8,4),rx:rand(0,PI),ry:rand(0,PI),rz:0,sp:rand(-.6,.6)});}
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;root.add(im);deco.gim=im;
  const big=gearGeo(1,18,.18,3);for(const [x,y,z,s,rx,ry] of [[1182,-3,14,7,.3,1.2],[1236,-7,-34,9,-.4,.4],[1176,4,-30,10,.2,1.7],[1226,6,-46,8,.6,-.3],[1200,-6,-58,12,1.3,0]]){const m=mesh(big,mBronze,false);m.scale.set(s,s,s*1.6);m.rotation.set(rx,ry,0);add(m,x,y,z);}
  const hg=handGeo(1,.12,.04);for(const [x,y,z,s,rz,ry] of [[1188,8,24,9,.8,.4],[1170,9,8,12,-2.2,-.5],[1180,14,-16,14,2.6,1.2],[1222,12,-34,11,-.6,-1]]){const m=mesh(hg,mBrass,false);m.scale.set(s,s,s*4);m.rotation.set(0,ry,rz);add(m,x,y,z);}
  const rg=new THREE.DodecahedronGeometry(1,0),N2=14,rim=new THREE.InstancedMesh(rg,mRock,N2);
  for(let i=0;i<N2;i++){let x,z;do{x=CX+rand(-60,60);z=rand(-80,55);}while(x>CX-24&&x<CX+68&&z>-46&&z<44);const s=rand(1.5,5);_e.set(rand(0,3),rand(0,3),rand(0,3));_q.setFromEuler(_e);_m4.compose(_a.set(x,rand(-15,18),z),_q,_s.set(s,s*.7,s));rim.setMatrixAt(i,_m4);}rim.frustumCulled=false;root.add(rim);
  // frozen falling sand: streams of grains hanging in the air
  const pos=[];deco.sand=[];for(const [x,z,top,len] of [[1188,24,9,14],[1213,17,11,16],[1184,-8,13,18],[1217,-12,12,15],[1190,-44,14,20],[1213,-40,10,16],[1206.5,17,6.6,8],[1193.5,11,6.6,8],[1179,6,16,20]]){for(let i=0;i<46;i++){const y=top-Math.random()*len;pos.push(x+rand(-.25,.25),y,z+rand(-.25,.25));}deco.sand.push([top,top-len-6]);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  deco.sandPts=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffc060,size:.22,map:M.T.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));root.add(deco.sandPts);
  const mp=[];for(let i=0;i<360;i++)mp.push(CX+rand(-45,45),rand(-4,22),rand(-60,42));const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));
  deco.motes=new THREE.Points(mg,new THREE.PointsMaterial({color:0xffb060,size:.3,map:M.T.glow,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));root.add(deco.motes);
  // sky: gradient dome + a huge faint clock face (both follow the camera)
  const sky=new THREE.Group();root.add(sky);deco.sky=sky;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(200,32,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false,color:0xe0c0ff}));dome.renderOrder=-3;sky.add(dome);deco.dome=dome;
  const sc=new THREE.Mesh(new THREE.CircleGeometry(80,64),new THREE.MeshBasicMaterial({map:skyClockTex,transparent:true,opacity:.16,fog:false,depthWrite:false,blending:THREE.AdditiveBlending,color:0xc070ff}));sc.renderOrder=-2;sc.position.set(0,52,-150);sc.lookAt(0,0,0);sky.add(sc);deco.skyClock=sc;
  const hm=new THREE.MeshBasicMaterial({color:0xc070ff,transparent:true,opacity:.2,fog:false,depthWrite:false,blending:THREE.AdditiveBlending});deco.skyHandM=hm;deco.skyHands=[];
  for(const [L,w] of [[48,4],[68,2.6]]){const h=new THREE.Mesh(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(-w,-6);s.lineTo(w,-6);s.lineTo(w*.4,L*.75);s.lineTo(w*1.6,L*.8);s.lineTo(0,L);s.lineTo(-w*1.6,L*.8);s.lineTo(-w*.4,L*.75);s.closePath();return s;})()),hm);h.renderOrder=-1;h.position.z=.5;sc.add(h);deco.skyHands.push(h);}}
// lights (3 max): arena, boss core, arrival
const arenaLight=new THREE.PointLight(0xffa050,420,60,1.6);add(arenaLight,CX,24,CZ+6);
const coreLight=new THREE.PointLight(0xb060ff,40,22,1.6);add(coreLight,CX,8,CZ+4);
const arriveLight=new THREE.PointLight(0xffc070,40,26,1.6);add(arriveLight,1200,6,28);

// ---- the arena barrier (only during the fight) ----
const barrierCol={min:new V3(1195.9,0,4.35),max:new V3(1204.1,7,4.75),noCheckpoint:true};
const barrier=new THREE.Mesh(new THREE.PlaneGeometry(8.2,6),addMat(0xffa040,.0,THREE.DoubleSide));add(barrier,1200,3,4.55);barrier.visible=false;
const barrierTex=M.tex(128,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.arc(w/2,h/2,12+i*16,0,TAU);g.stroke();}g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2,8);g.moveTo(w/2,h/2);g.lineTo(w-20,h/2);g.stroke();});
barrierTex.repeat.set(3,2);barrier.material.map=barrierTex;
function setBarrier(on){barrier.visible=on;const i=M.colliders.indexOf(barrierCol);if(on&&i<0)M.colliders.push(barrierCol);else if(!on&&i>=0)M.colliders.splice(i,1);}

// ================= PROPS (throwable metal on the ring, respawned by the Rift) =================
const SPOTS=[.5,1.5,2.5,3.5,4.5,7.5,8.5,9.5,10.5,11.5].map(h=>new V3(ringX(h*HOUR,17.3),0,ringZ(h*HOUR,17.3)));
const pool=capture(()=>['crate','gear','block','crate','barrel','block','crate','gear','drum'].map((t,i)=>{const s=SPOTS[i%SPOTS.length];return M.addProp(t,s.x,0,s.z);}));
for(const p of pool){p.cb={lost:0,launch:null,rw:null};}
function freeSpot(){let best=null,bd=1e9;for(const s of SPOTS){let ok=true;for(const q of pool)if(!q.held&&Math.hypot(q.pos.x-s.x,q.pos.z-s.z)<1.4){ok=false;break;}
  if(!ok)continue;const dp=Math.hypot(player.pos.x-s.x,player.pos.z-s.z);if(dp<1.3)continue;if(dp<bd){bd=dp;best=s;}}return best;}
function placeProp(p,s){p.pos.set(s.x,.05,s.z);p.vel.set(0,0,0);p.thrown=false;p.sleep=false;p.held=false;p.cb.lost=0;p.cb.launch=null;p.obj.position.set(s.x,.05+p.h/2,s.z);p.obj.rotation.set(0,rand(0,TAU),0);
  p.box.min.set(s.x-p.r,.05,s.z-p.r);p.box.max.set(s.x+p.r,.05+p.h,s.z+p.r);_a.set(s.x,.6,s.z);sparks(_a,14,0xffc060,4);puff(_a,4,0xffd090,.7);}
const propRw=[];
function rewindProp(p){if(!p.cb.launch)return false;p.held=true;p.thrown=false;p.cb.rw={from:p.pos.clone(),to:p.cb.launch.clone(),t:0};propRw.push(p);tone(900,.5,'sine',.06,200);tone(600,.5,'triangle',.04,150);return true;}
function updatePool(dt){
  for(let i=propRw.length-1;i>=0;i--){const p=propRw[i],w=p.cb.rw;w.t+=dt/.75;const k=ease(Math.min(1,w.t));p.pos.lerpVectors(w.from,w.to,k);p.pos.y+=Math.sin(k*PI)*2.5;p.obj.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);p.obj.rotation.y-=dt*14;
    if(Math.random()<.7)sparks(_a.set(p.pos.x,p.pos.y+p.h/2,p.pos.z),1,0xc070ff,1.5);
    if(w.t>=1){p.held=false;p.thrown=false;p.vel.set(0,1,0);p.sleep=false;p.cb.rw=null;p.cb.launch=null;p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);propRw.splice(i,1);}}
  for(const p of pool){if(p.cb.rw||p===tk.obj)continue;
    if(p.thrown){if(!p.cb.launch)p.cb.launch=p.pos.clone();}else if(!p.held)p.cb.launch=null;
    const r=rad(p.pos.x,p.pos.z);const lost=p.pos.y<-1||(r<R_PIT-.1&&p.pos.y<2&&!p.thrown)||(p.pos.y<-.5&&r>20.5);
    if(lost&&!p.held){p.cb.lost+=dt;if(p.cb.lost>1.6){const s=freeSpot();if(s){placeProp(p,s);tone(700,.3,'sine',.05,1400);}}}else p.cb.lost=0;}}

// ================= THE BOSS: CORRUPTED CLOCKBOLT =================
const BM={bronze:mBronze.clone(),dark:mDark.clone(),brass:mBrass.clone()};
const coreM=new THREE.MeshStandardMaterial({color:0xffd070,emissive:0xffa020,emissiveIntensity:2.2,roughness:.3});
const corruptM=new THREE.MeshStandardMaterial({color:0xd070ff,emissive:0xa030ff,emissiveIntensity:2.4,roughness:.3});
const eyeM=new THREE.MeshStandardMaterial({color:0xffb0e0,emissive:0xff2a9a,emissiveIntensity:3});
const faceM=new THREE.MeshStandardMaterial({map:dialTex,emissive:0xffffff,emissiveMap:dialTex,emissiveIntensity:.9,roughness:.12,metalness:.3,side:THREE.DoubleSide});
const handM=new THREE.MeshStandardMaterial({color:0xffd27a,emissive:0xffa030,emissiveIntensity:.7,metalness:.9,roughness:.25});
const B={};
{const g=new THREE.Group();g.position.set(CX,0,CZ);root.add(g);B.g=g;const body=new THREE.Group();g.add(body);B.body=body;
  const P=(geo,m,x,y,z,parent=body,cast=true)=>{const o=mesh(geo,m,cast);o.position.set(x,y,z);parent.add(o);return o;};
  // pedestal: stacked gear-rings and four claw feet
  P(new THREE.CylinderGeometry(3,3.7,1.2,24),BM.dark,0,.6,0);
  const pr=P(new THREE.TorusGeometry(3.25,.2,8,40),BM.brass,0,1.22,0);pr.rotation.x=PI/2;
  B.baseGear=P(gearGeo(2.9,22,.35).rotateX(PI/2),BM.bronze,0,1.5,0);
  for(let i=0;i<4;i++){const a=i/4*TAU+PI/4;const f=P(new THREE.BoxGeometry(.9,.7,2.2),BM.brass,Math.sin(a)*3.4,.35,Math.cos(a)*3.4);f.rotation.y=a;}
  // the dial
  const dial=new THREE.Group();dial.position.y=6.4;body.add(dial);B.dial=dial;
  P(new THREE.CylinderGeometry(4.8,4.8,.6,48).rotateX(PI/2),BM.dark,0,0,-1.2,dial);
  {const sideM=BM.dark.clone();sideM.side=THREE.DoubleSide;BM.side=sideM;P(new THREE.CylinderGeometry(4.8,4.8,1.1,48,1,true).rotateX(PI/2),sideM,0,0,-.4,dial);}
  P(new THREE.TorusGeometry(4.5,.42,12,64),BM.brass,0,0,.22,dial);
  P(new THREE.TorusGeometry(5.0,.18,8,64),BM.bronze,0,0,-.2,dial);
  {const k=new THREE.InstancedMesh(new THREE.SphereGeometry(.34,10,8),BM.brass,12);for(let i=0;i<12;i++){const a=i*HOUR;_m4.compose(_a.set(Math.sin(a)*5.05,Math.cos(a)*5.05,.05),_q.identity(),_s.set(1,1,1));k.setMatrixAt(i,_m4);}dial.add(k);}
  // inner works behind the face doors: core + pendulum + gears
  B.core=P(new THREE.SphereGeometry(.75,20,14),coreM,0,.5,-.65,dial,false);
  B.pend=new THREE.Group();B.pend.position.set(0,1.4,-.45);dial.add(B.pend);P(new THREE.BoxGeometry(.16,3.4,.12),BM.brass,0,-1.7,0,B.pend,false);P(new THREE.CylinderGeometry(.75,.75,.18,24).rotateX(PI/2),coreM,0,-3.4,0,B.pend,false);
  B.wg=[P(gearGeo(1.5,14,.25),BM.bronze,-2.1,1.6,-.78,dial,false),P(gearGeo(1.2,12,.25),BM.bronze,2.2,-1.4,-.78,dial,false)];
  // face doors (two halves of black glass, hinged at the rim)
  B.doors=[];for(const s of [-1,1]){const hinge=new THREE.Group();hinge.position.set(s*4.12,0,.17);dial.add(hinge);const d=new THREE.Mesh(new THREE.CircleGeometry(4.12,40,s<0?PI/2:-PI/2,PI),faceM);d.position.x=-s*4.12;hinge.add(d);B.doors.push(hinge);}
  // hands
  B.hands=new THREE.Group();B.hands.position.z=.32;dial.add(B.hands);
  B.hourH=P(handGeo(2.6,.42,.1),handM,0,0,0,B.hands,false);B.minH=P(handGeo(3.8,.32,.1),handM,0,0,.06,B.hands,false);
  P(new THREE.CylinderGeometry(.4,.4,.3,16).rotateX(PI/2),BM.brass,0,0,.12,B.hands,false);
  // corruption cracks on the case
  B.cracks=[];for(const [x,y,rz,l] of [[-3.6,2.2,.7,1.8],[3.8,-1.8,-.9,2.2],[-2.4,-3.6,.2,1.5],[2.8,3.2,2.1,1.6]]){const c=P(new THREE.BoxGeometry(l,.09,.1),gCrack,x,y,.5,dial,false);c.rotation.z=rz;B.cracks.push(c);}
  B.halo=new THREE.Sprite(glowMat(0xa040ff,.5));B.halo.scale.setScalar(15);B.halo.position.set(0,0,-1.2);dial.add(B.halo);
  // torso rising from the top of the dial
  const torso=new THREE.Group();torso.position.y=11.2;body.add(torso);B.torso=torso;
  P(new THREE.CylinderGeometry(1.2,1.6,1.4,6),BM.dark,0,.5,0,torso);
  B.collar=P(gearGeo(1.9,16,.35).rotateX(PI/2),BM.bronze,0,1.25,0,torso);
  const chest=new THREE.Group();chest.position.y=3;torso.add(chest);B.chest=chest;
  P(new THREE.BoxGeometry(4.4,2.9,2.3),BM.bronze,0,0,0,chest);P(new THREE.BoxGeometry(3.2,1,2),BM.dark,0,-1.7,0,chest);
  P(new THREE.CylinderGeometry(1.25,1.25,.3,6).rotateX(PI/2),BM.brass,0,.1,1.2,chest);
  B.heart=P(new THREE.OctahedronGeometry(.75,0),corruptM,0,.1,1.45,chest,false);
  for(const [x,y,rz,l] of [[-1.5,.8,.5,1.2],[1.6,-.6,-.7,1.4],[.9,1.1,2.4,.8]]){const c=P(new THREE.BoxGeometry(l,.08,.08),gCrack,x,y,1.17,chest,false);c.rotation.z=rz;B.cracks.push(c);}
  for(const s of [-1,1])P(new THREE.SphereGeometry(.95,16,12),BM.brass,s*2.65,.75,0,chest);
  P(new THREE.CylinderGeometry(.55,.65,.8,12),BM.dark,0,1.85,0,chest);
  // the hex-bolt head (a corrupted cousin of Boltley's kind)
  const head=new THREE.Group();head.position.y=3.05;chest.add(head);B.head=head;
  P(new THREE.CylinderGeometry(1.7,1.7,.2,32),BM.brass,0,-.78,0,head);
  P(new THREE.CylinderGeometry(1.35,1.35,1.4,6).rotateY(PI/6),BM.bronze,0,0,0,head);
  P(new THREE.BoxGeometry(1.5,1.0,.06),new THREE.MeshStandardMaterial({color:0x050307,roughness:.3}),0,0,1.18,head);
  B.eyes=[];for(const s of [-1,1]){const e=P(new THREE.BoxGeometry(.34,.4,.06),eyeM,s*.36,.06,1.22,head,false);e.rotation.z=s*.32;B.eyes.push(e);}
  B.mouth=P(new THREE.BoxGeometry(.7,.07,.05),eyeM,0,-.3,1.22,head,false);
  B.smile=P(new THREE.TorusGeometry(.34,.05,6,16,PI),eyeM,0,-.12,1.22,head,false);B.smile.rotation.z=PI;B.smile.visible=false;
  P(new THREE.CylinderGeometry(.62,.62,.34,6),BM.dark,0,.86,0,head);const hc=P(new THREE.BoxGeometry(.9,.07,.07),gCrack,.15,.55,.97,head,false);hc.rotation.z=.6;B.cracks.push(hc);
  // arms ending in clock-hand blades
  B.arms=[];const bladeG=handGeo(5,.6,.22);
  for(const s of [-1,1]){const sh=new THREE.Group();sh.position.set(s*2.65,.75,0);chest.add(sh);
    P(new THREE.CylinderGeometry(.42,.36,2.8,10),BM.dark,0,-1.4,0,sh);const el=new THREE.Group();el.position.y=-2.8;sh.add(el);
    P(new THREE.SphereGeometry(.5,12,10),BM.brass,0,0,0,el);P(new THREE.CylinderGeometry(.38,.3,2.4,10),BM.bronze,0,-1.2,0,el);
    const bl=P(bladeG,handM,0,-2.3,0,el);bl.rotation.z=PI;B.arms.push({sh,el,s});}
  // dizzy little clocks (stunned)
  B.dizzy=[];for(let i=0;i<4;i++){const d=new THREE.Sprite(glowMat(0xffe070,0));d.scale.setScalar(.9);head.add(d);B.dizzy.push(d);}
  // floating corruption shards
  B.shards=[];const sg=new THREE.OctahedronGeometry(.35,0);for(let i=0;i<6;i++){const m=new THREE.Mesh(sg,corruptM);g.add(m);B.shards.push(m);}}
const bossCol={min:new V3(CX-3.2,0,CZ-3.2),max:new V3(CX+3.2,16.5,CZ+3.2),noCheckpoint:true};M.colliders.push(bossCol);
// trophy for the saved/defeated state: a little golden clock-bolt on the dais
const trophy=new THREE.Group();{const gm=mat({color:0xffd060,metalness:1,roughness:.2,emissive:0x553300,emissiveIntensity:.5});
  const P=(geo,x,y,z)=>{const o=mesh(geo,gm);o.position.set(x,y,z);trophy.add(o);return o;};
  P(new THREE.CylinderGeometry(1.4,1.8,.8,6),0,.4,0);P(new THREE.CylinderGeometry(1.5,1.5,.5,32).rotateX(PI/2),0,2.4,0);P(new THREE.CylinderGeometry(.7,.7,.8,6).rotateY(PI/6),0,4,0);
  const tg=new THREE.Sprite(glowMat(0xffd070,.6));tg.scale.setScalar(6);tg.position.y=2.6;trophy.add(tg);trophy.position.set(CX,0,CZ);trophy.visible=false;root.add(trophy);}

// ================= FX OBJECTS =================
const SLOW_W=1.15;
const zoneGeo=new THREE.RingGeometry(R_IN-.2,R_OUT,24,1,PI/2-SLOW_W/2,SLOW_W).rotateX(-PI/2);
const zoneMs=[0,1].map(()=>{const m=new THREE.Mesh(zoneGeo,addMat(0xffc060,0,THREE.DoubleSide));m.position.set(CX,.05,CZ);m.visible=false;root.add(m);return m;});
const safeGeo=new THREE.RingGeometry(15.6,R_OUT,6,1,PI/2-SAFE_HALF,SAFE_HALF*2).rotateX(-PI/2);
const safeMs=PILLAR_TH.map(a=>{const m=new THREE.Mesh(safeGeo,addMat(0x60ffd0,0,THREE.DoubleSide));m.position.set(CX,.06,CZ);m.rotation.y=-a;m.visible=false;root.add(m);return m;});
const blades=[0,1].map(()=>{const piv=new THREE.Group();piv.position.set(CX,.3,CZ);piv.visible=false;root.add(piv);
  const gm=addMat(0xff7030,.8),core=new THREE.MeshBasicMaterial({color:0xffe0b0});
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.55,1,1),gm);glow.position.z=13.2;glow.scale.set(1,.42,14.6);piv.add(glow);
  const c=new THREE.Mesh(new THREE.BoxGeometry(.16,1,1),core);c.position.z=13.2;c.scale.set(1,.24,14.6);piv.add(c);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.7,1.6,4).rotateX(PI/2),gm);tip.position.z=20.9;piv.add(tip);
  const line=new THREE.Mesh(new THREE.PlaneGeometry(.35,14.6).rotateX(-PI/2),addMat(0xff7030,.6,THREE.DoubleSide));line.position.set(0,0,13.2);piv.add(line);
  return {piv,gm,glow,c,tip,line,a:0,a0:0,type:'low',hit:false};});
const waveGeoR=new THREE.CylinderGeometry(1,1,.55,96,1,true),waveGeoF=new THREE.RingGeometry(.94,1,96).rotateX(-PI/2);
const waves=[0,1].map(()=>{const g=new THREE.Group();g.position.set(CX,0,CZ);g.visible=false;root.add(g);const m=addMat(0xffd070,.8,THREE.DoubleSide);
  const w=new THREE.Mesh(waveGeoR,m);w.position.y=.27;g.add(w);const f=new THREE.Mesh(waveGeoF,m);f.position.y=.04;g.add(f);return {g,m,r:0,on:false};});
const orbGeo=new THREE.SphereGeometry(.45,16,10),orbRingGeo=new THREE.TorusGeometry(.7,.05,6,24);
const orbs=[0,1,2].map(()=>{const g=new THREE.Group();g.visible=false;root.add(g);g.add(new THREE.Mesh(orbGeo,new THREE.MeshBasicMaterial({color:0xe0a0ff})));
  const r1=new THREE.Mesh(orbRingGeo,new THREE.MeshBasicMaterial({color:0xffd070}));g.add(r1);const r2=r1.clone();r2.rotation.x=PI/2;g.add(r2);const s=new THREE.Sprite(glowMat(0xb060ff,.9));s.scale.setScalar(2.4);g.add(s);
  return {g,pos:new V3(),vel:new V3(),life:0,on:false,home:0};});
const ice=new THREE.Group();{const m=addMat(0x9fe8ff,.7,THREE.DoubleSide);const r=new THREE.Mesh(new THREE.TorusGeometry(.8,.05,6,32).rotateX(PI/2),m);ice.add(r);const r2=new THREE.Mesh(new THREE.TorusGeometry(.65,.04,6,32),m);r2.position.y=.7;ice.add(r2);
  const h=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,.02),m);h.position.set(0,.95,0);ice.add(h);const s=new THREE.Sprite(glowMat(0x9fe8ff,.45));s.scale.set(1.8,2.4,1);s.position.y=.7;ice.add(s);ice.visible=false;root.add(ice);ice.userData.m=m;}
const ghosts=[0,1,2,3,4,5].map(()=>{const s=new THREE.Sprite(glowMat(0xc080ff,0));s.scale.set(.9,1.5,1);s.visible=false;root.add(s);return s;});
const shardGeo=new THREE.TetrahedronGeometry(.6,0),smallGear=gearGeo(.7,10,.2);
const glassShardM=new THREE.MeshStandardMaterial({color:0x140c1c,metalness:.4,roughness:.1,emissive:0x4a1a70,emissiveIntensity:.6});
const flying=[];

// ================= DOM: boss bar, tint, title card, victory card =================
const css=document.createElement('style');css.textContent=`
#cbBar{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);width:min(560px,50vw);text-align:center;text-shadow:0 2px 3px #000;pointer-events:none;z-index:6}
#cbBar .n{font-weight:bold;font-size:15px;letter-spacing:3px;color:#ffd590;margin-bottom:4px}
#cbBar .b{position:relative;height:16px;background:rgba(0,0,0,.6);border:2px solid #d99a40;border-radius:8px;overflow:hidden;box-shadow:0 0 12px rgba(180,90,255,.5)}
#cbBar .f{height:100%;width:100%;background:linear-gradient(90deg,#8a2cff,#ff9a40);transition:width .25s}
#cbBar .k{position:absolute;top:0;bottom:0;width:2px;background:rgba(255,255,255,.55)}
#cbBar .t{position:absolute;left:0;bottom:0;height:4px;width:0;background:#fff6a0}
#cbBar .s{font-size:12px;letter-spacing:2px;color:#e6ccff;margin-top:4px;font-weight:bold}
#cbBar.stun .b{border-color:#fff2a0;box-shadow:0 0 22px #ffe060}#cbBar.stun .s{color:#fff27a;animation:cbp .4s infinite alternate}
@keyframes cbp{to{transform:scale(1.12)}}
body.touch #cbBar{width:36vw;bottom:calc(16px + env(safe-area-inset-bottom))}
@media (max-aspect-ratio:1/1){body.touch #cbBar{width:84vw;bottom:calc(272px + env(safe-area-inset-bottom))}}
#cbTint{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .2s,background .2s}
#cbName{position:fixed;left:0;right:0;top:30%;text-align:center;pointer-events:none;z-index:6;opacity:0;transition:opacity .6s;font-weight:900;letter-spacing:6px;font-size:clamp(26px,5.4vw,54px);color:#ffd27a;text-shadow:0 0 18px #a040ff,0 4px 0 #6a3a08}
#cbName small{display:block;font-size:clamp(12px,1.8vw,18px);letter-spacing:4px;color:#e6ccff;text-shadow:0 2px 4px #000;margin-top:6px}
body.cbRsOn #toasts{visibility:hidden}
#cbRs{position:fixed;left:0;right:0;top:24%;text-align:center;pointer-events:none;z-index:7;opacity:0;transition:opacity .35s;font-weight:900;color:#ffd27a;text-shadow:0 0 18px #a040ff,0 4px 0 #6a3a08}
#cbRs .h{font-size:clamp(26px,5.6vw,58px);letter-spacing:5px}#cbRs .m{font-size:clamp(13px,2vw,20px);letter-spacing:2px;color:#f2e2ff;text-shadow:0 2px 4px #000;margin-top:6px}
#cbRs .c{font-size:clamp(46px,10vw,110px);color:#fff4c0;margin-top:8px;text-shadow:0 0 26px #ffb040,0 5px 0 #6a3a08}#cbRs .c.go{color:#8dffb0;text-shadow:0 0 26px #30ff90,0 5px 0 #0a5a2a}
#cbRs .c.pop{animation:cbpop .5s ease-out}@keyframes cbpop{from{transform:scale(1.8);opacity:.2}to{transform:scale(1);opacity:1}}
#cbWin{z-index:12}#cbWin .btns{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:14px}#cbWin button.alt{background:#c9a6ff;box-shadow:0 5px 0 #5a3a9a}
`;document.head.appendChild(css);
const el=(tag,id,cls,html)=>{const d=document.createElement(tag);if(id)d.id=id;if(cls)d.className=cls;if(html)d.innerHTML=html;document.body.appendChild(d);return d;};
const barEl=el('div','cbBar','','<div class="n">CORRUPTED CLOCKBOLT</div><div class="b"><div class="f"></div><div class="k" style="left:33.3%"></div><div class="k" style="left:66.6%"></div><div class="t"></div></div><div class="s">PROTECTED BY BROKEN TIME</div>');
barEl.style.display='none';const barF=barEl.querySelector('.f'),barT=barEl.querySelector('.t'),barS=barEl.querySelector('.s');
const tintEl=el('div','cbTint');
const nameEl=el('div','cbName','','CORRUPTED CLOCKBOLT<small>KEEPER OF BROKEN TIME</small>');
const rsEl=el('div','cbRs','','<div class="h">ROUND RESTART</div><div class="m"></div><div class="c"></div>');const rsM=rsEl.querySelector('.m'),rsC=rsEl.querySelector('.c');
// the restart card owns the middle of the screen: hide the toasts (reboot / restart chatter) under it while it counts down
const rsShow=on=>{rsEl.style.opacity=on;document.body.classList.toggle('cbRsOn',!!on);};
const winEl=el('div','cbWin','overlay hidden','<div class="card"><div class="logo">LEVEL 2<span>COMPLETE!</span></div><p class="tag" id="cbWinTxt"></p><div class="btns"><button class="big" id="cbHome">RETURN TO AFTERLIGHT ▸</button><button class="big alt" id="cbStay">STAY &amp; EXPLORE</button></div><button class="link" id="cbReplay">▶ Watch Clockbolt&rsquo;s thank-you again</button></div>');
function resumeGame(){const r=document.getElementById('resume');if(r&&r.onclick)r.onclick();}
document.getElementById('cbHome').onclick=()=>{winEl.classList.add('hidden');resumeGame();goHome();};
document.getElementById('cbReplay').onclick=()=>{winEl.classList.add('hidden');resumeGame();replayCine(true);};
document.getElementById('cbStay').onclick=()=>{winEl.classList.add('hidden');resumeGame();toast('Walk back through the gate when you want to return to Afterlight.','');};
let tintKey='';function setTint(k){if(k===tintKey)return;tintKey=k;const c={slow:'radial-gradient(ellipse at center,rgba(255,190,80,.14) 35%,rgba(255,140,30,.6))',freeze:'radial-gradient(ellipse at center,rgba(160,230,255,.25) 30%,rgba(120,200,255,.6))',rewind:'radial-gradient(ellipse at center,rgba(190,110,255,.18) 30%,rgba(150,60,255,.55))',flash:'rgba(255,255,255,.75)',win:'radial-gradient(ellipse at center,rgba(255,220,140,.25) 30%,rgba(255,190,80,.5))'}[k];
  if(c){tintEl.style.background=c;tintEl.style.opacity=1;}else tintEl.style.opacity=0;}

// ================= CHALLENGE / SAVE =================
const ch=M.registerChallenge({id:'clockbolt',name:'Defeat Corrupted Clockbolt',where:'Clockwork Rift',region:'clockrealm',kind:'main'});
const defeated=()=>ch.state==='done'||!!M.getFlag('clockboltDefeated');

// ================= FIGHT STATE =================
const PH=[null,
  {turn:1.5,cd:[3.6,4.6],chime:30,zones:1,slowT:5,slowMul:.4,orbs:1,orbSp:7,rev:4.4,tele:1.7,cogs:2,stun:8,frzC:0,frzT:0,powers:['slow','orb','sweep']},
  {turn:1.9,cd:[3.0,3.8],chime:26,zones:1,slowT:5.5,slowMul:.35,orbs:2,orbSp:8,rev:3.8,tele:1.5,cogs:3,stun:7.5,frzC:2.6,frzT:1.8,powers:['slow','orb','sweep','freeze']},
  {turn:2.4,cd:[2.4,3.1],chime:22,zones:2,slowT:6,slowMul:.33,orbs:3,orbSp:9,rev:3.5,tele:1.4,cogs:3,stun:7,frzC:2.2,frzT:2.0,powers:['slow','orb','sweep','freeze','sweep']}];
const F={st:'dormant',hp:30,max:30,ph:1,t:0,cd:0,chime:0,hour:11,last:'',act:null,zones:[],stunT:0,stunMax:1,grace:0,yaw:0,gl:2,glT:0,flash:0,hits:0,deaths:0,time:0,wasDead:false,
  frz:null,rw:null,hist:[],histT:0,prevPunch:-1,armed:false,deflT:0,chimeWarn:0,cogHint:0,winT:-1,winShown:false,doorK:0,slump:1,rise:0,frzGlow:0,orbGlow:0,
  roundT:0,rsT:-1,rsN:-1,calmK:0,calm:false,pose:{rise:1,bow:0,wave:0,joy:0,talk:0,look:0}};
const P=()=>PH[F.ph];
const fightOn=()=>F.st==='intro'||F.st==='fight'||F.st==='stunned'||F.st==='restart';
const bossSays=['CLANG! It\'s shielded by broken time — jam the glowing Tick-Cogs on the ring wall first!','Nope — no damage. Punch the glowing Tick-Cogs to stun it!'];

// wipe every trace of a round: boss back to full HP / phase 1, no hazards, no time effects, props back on their spots
function wipeRound(){cancelAll();F.hp=F.max;F.ph=1;F.t=0;F.cd=0;F.chime=0;F.hour=11;F.stunT=0;F.grace=0;F.hits=0;F.roundT=0;F.last='';F.raise=0;F.flash=0;F.flashT=0;F.chimeWarn=0;
  F.rw=null;F.hist=[];F.histT=0;F.slowTold=false;F.prevPunch=-1;F.gl=2;F.glT=0;B.body.position.set(0,0,0);for(const g of ghosts)g.visible=false;for(const b of blades)b.dodged=false;
  for(const c of cogs)setCog(c,false,false);player.speedMul=1;setTint('');respawnPool();}
function respawnPool(){propRw.length=0;pool.forEach((p,i)=>{if(p===tk.obj&&tk.state!=='idle')return;p.cb.rw=null;placeProp(p,SPOTS[i%SPOTS.length]);});}
function resetFight(){wipeRound();F.st='dormant';F.deaths=0;F.time=0;F.rise=0;F.slump=1;F.doorK=0;F.rsT=-1;
  setBarrier(false);barEl.style.display='none';nameEl.style.opacity=0;rsShow(0);}
// Boltley went down mid-fight: the whole round restarts (called on the frame he dies)
function roundLost(){F.deaths++;wipeRound();F.st='restart';F.rsT=-1;F.rsN=-1;F.rise=1;nameEl.style.opacity=0;rsShow(0);updBar(true);}
// ...and on the frame he reboots: back at the ring entrance, facing the boss, then a short countdown
function roundRestart(){player.pos.copy(LAND);player.vel.set(0,0,0);player.facing=PI;player.hp=player.maxHp;player.inv=Math.max(player.inv,1);if(window.__game)window.__game.camYaw=0;
  F.rsT=0;F.rsN=-1;rsM.textContent=`Clockbolt has reset! Try again — try #${F.deaths+1}`;rsShow(1);tone(520,.3,'sine',.07,780);}
function updRestart(dt){if(F.rsT<0)return;F.rsT+=dt;const n=3-Math.floor(F.rsT/.9);
  if(n!==F.rsN){F.rsN=n;rsC.textContent=n>0?n:'GO!';rsC.classList.toggle('go',n<=0);rsC.classList.remove('pop');void rsC.offsetWidth;rsC.classList.add('pop');n>0?tone(660,.12,'square',.06):[523,659,784].forEach((f,i)=>tone(f,.35,'triangle',.07,null,i*.07));}
  if(F.rsT>=3.4){F.rsT=-1;rsShow(0);F.st='fight';F.t=0;F.cd=2.4;F.grace=1.6;F.chime=0;lightCogs();updBar(true);toast('Jam the glowing Tick-Cogs to stun it!','gold');}}
function startFight(){F.st='intro';F.t=0;F.time=0;F.roundT=0;setBarrier(true);player.checkpoint.copy(LAND);barEl.style.display='';updBar(true);nameEl.style.opacity=1;
  M.shake=Math.max(M.shake,.6);sfx.slam(1);tone(55,2.2,'sawtooth',.14,40);tone(110,1.6,'square',.05,220,.4);[392,311,262].forEach((f,i)=>tone(f,.7,'sine',.09,null,.6+i*.35));
  toast('CORRUPTED CLOCKBOLT has awoken!','gold');}
function setCog(c,lit,jam){c.lit=lit;c.jam=jam;c.m.emissive.setHex(jam?0xffb030:lit?0xa030ff:0);c.m.emissiveIntensity=jam?1.2:lit?1.8:0;c.m.color.setHex(jam?0xd9a848:lit?0xc890ff:0x8a6a9a);
  c.beacon.material.opacity=lit&&!jam?.75:0;c.mk.material.opacity=lit&&!jam?.6:0;c.beam.material.opacity=lit&&!jam?.35:0;c.beam.visible=lit&&!jam;}
function lightCogs(){const n=P().cogs;const ids=[0,1,2,3,4].sort(()=>Math.random()-.5).slice(0,n);cogs.forEach((c,i)=>setCog(c,ids.includes(i),false));tone(300,.4,'sine',.06,600);}
const cogsLeft=()=>cogs.filter(c=>c.lit&&!c.jam).length;
const cogsDone=()=>cogs.filter(c=>c.lit&&c.jam).length;
function jamCog(c){if(!c.lit||c.jam)return;setCog(c,true,true);sparks(c.pos,26,0xffd060,7);puff(c.pos,6,0xc0a070,.8);sfx.clang(1);sfx.crush(1);tone(160,.3,'square',.08,60);M.shake=Math.max(M.shake,.2);
  const left=cogsLeft();if(left>0)toast(`Tick-Cog jammed! ${cogsDone()} / ${cogsDone()+left}`,'good');else stun();}

function cancelAll(){if(F.act){endAct(F.act);F.act=null;}for(const z of F.zones)z.m.visible=false;F.zones.length=0;for(const o of orbs){o.on=false;o.g.visible=false;}
  for(const w of waves){w.on=false;w.g.visible=false;}for(const b of blades)b.piv.visible=false;for(const s of safeMs)s.visible=false;unfreeze();F.frzGlow=0;F.orbGlow=0;}
function unfreeze(){if(F.frz){F.frz=null;ice.visible=false;}}
function endAct(a){if(a.type==='sweep')for(const b of blades)b.piv.visible=false;if(a.type==='freeze')for(const s of safeMs)s.visible=false;F.frzGlow=0;F.orbGlow=0;}

function stun(){cancelAll();F.st='stunned';F.stunT=F.stunMax=P().stun;F.t=0;
  toast('STUNNED — THROW METAL AT IT NOW!','gold');tone(90,1.2,'sawtooth',.13,30);noise(.9,.4,500);sfx.slam(1);M.shake=Math.max(M.shake,.5);
  for(let i=0;i<3;i++)tone(1200-i*250,.25,'square',.04,null,.3+i*.12);
  _a.set(CX,6.4,CZ);sparks(_a,40,0xffd060,10);puff(_a,10,0x9a8070,2);
  if(!pool.some(p=>p.held&&p===tk.obj)&&!pool.some(p=>!p.cb.rw&&p.pos.y>-.5&&rad(p.pos.x,p.pos.z)>R_IN&&Math.hypot(p.pos.x-player.pos.x,p.pos.z-player.pos.z)<7)){const p=pool.find(q=>q!==tk.obj&&!q.cb.rw&&!q.held),s=freeSpot();if(p&&s)placeProp(p,s);}}
function endStun(){F.st='fight';F.t=0;F.cd=2.4;F.grace=1.2;lightCogs();tone(70,1,'sawtooth',.12,140);toast('Clockbolt shakes it off! New Tick-Cogs are glowing.','warn');
  if(player.hp<75){const a=ang(player.pos.x,player.pos.z);capture(()=>M.addPickup('water',ringX(a+.3,15.8),.2,ringZ(a+.3,15.8)));}}
function phaseUp(){cancelAll();F.ph++;F.st='fight';F.t=0;F.cd=3.2;F.grace=2.6;F.chime=Math.min(F.chime,P().chime-8);lightCogs();
  M.shake=Math.max(M.shake,.8);sfx.boom();tone(50,2,'sawtooth',.16,30);noise(1.4,.4,300);shockwave(_a.set(CX,.1,CZ),20,0xc060ff);
  toast(F.ph===2?'PHASE 2 — Clockbolt bends time harder! Watch for TIME FREEZE: hide behind a pillar!':'FINAL PHASE — double sweeps, double trouble! You\'ve got this!','gold');}
function hitBoss(p){const dmg=1+Math.floor((p.power||0)*2.01);const floor=F.ph===1?20:F.ph===2?10:0;F.hp=Math.max(floor,F.hp-dmg);F.hits++;F.flash=.25;
  _a.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);sparks(_a,34,0xffd060,11);puff(_a,6,0x8a7060,1.4);sfx.clang(1);sfx.punch();tone(70,.4,'sawtooth',.12,40);M.shake=Math.max(M.shake,.45);
  toast(dmg>=3?'MASSIVE HIT!':dmg===2?'Strong hit!':'Hit! (charge longer for more damage)',dmg>=3?'gold':'good');
  _b.set(p.pos.x-CX,0,p.pos.z-CZ).normalize();p.vel.set(_b.x*3,4,_b.z*3);p.thrown=false;
  if(F.hp<=floor){if(floor===0)startDying();else phaseUp();}updBar(true);}
function deflect(p){_b.set(p.pos.x-CX,0,p.pos.z-CZ).normalize();_a.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
  if(F.ph>=2&&rewindProp(p)){sparks(_a,16,0xc070ff,5);toast('It REWOUND your throw! Stun it first — jam the Tick-Cogs.','warn');}
  else{p.vel.set(_b.x*7,5,_b.z*7);p.thrown=false;sparks(_a,18,0xc070ff,6);sfx.clang(1);tone(1400,.15,'square',.03);if(F.deflT<=0){toast(bossSays[F.hits%2],'warn');F.deflT=5;}}}

// ---- time powers ----
function startPower(force){const ps=P().powers.filter(k=>k!==F.last||P().powers.length<2);let k=force||ps[Math.floor(Math.random()*ps.length)];
  if(k==='slow'&&F.zones.length&&!force)k='orb';F.last=k;const pa=ang(player.pos.x,player.pos.z);
  if(k==='slow'){for(let i=0;i<P().zones;i++){const m=zoneMs[i];const th=pa+i*TAU/3*(Math.random()<.5?1:-1);m.rotation.y=-th;m.visible=true;F.zones.push({m,th,t:0,tele:1.5,dur:P().slowT});}
    tone(180,1.4,'sine',.08,90);toast(P().zones>1?'SLOW TIME ×2 — get out of the glowing sectors!':'SLOW TIME — get out of the glowing sector!','warn');F.cd=rand(...P().cd)*.6;return;}
  if(k==='orb'){F.act={type:'orb',t:0,n:P().orbs};tone(300,.9,'sine',.07,900);}
  else if(k==='sweep'){const dir=Math.random()<.5?1:-1;const types=F.ph===1?['low']:F.ph===2?[Math.random()<.5?'low':'high']:['low','high'];
    F.act={type:'sweep',t:0,dir,n:types.length};types.forEach((ty,i)=>{const b=blades[i];b.type=ty;b.a=b.a0=pa-dir*(PI*(F.ph===3?.55:1)+i*PI);b.piv.position.y=ty==='low'?.3:1.15;b.piv.rotation.y=PI-b.a;
      const c=ty==='low'?0xff6a20:0x40c8ff;b.gm.color.setHex(c);b.line.material.color.setHex(c);b.glow.scale.y=ty==='low'?.42:.6;b.c.scale.y=ty==='low'?.24:.34;b.piv.visible=true;});
    tone(120,1.2,'sawtooth',.07,260);
    toast(types.length>1?'DOUBLE SWEEP — JUMP (SPACE) the orange blade, CROUCH (C) under the blue one!':types[0]==='low'?'LOW HAND SWEEP — JUMP (SPACE) over it!':'HIGH HAND SWEEP — CROUCH (C) under it!','warn');}
  else if(k==='freeze'){F.act={type:'freeze',t:0,tick:0};for(const s of safeMs)s.visible=true;toast('TIME FREEZE charging — HIDE BEHIND A PILLAR!','warn');tone(1800,2.4,'sine',.04,600);}
  F.cd=rand(...P().cd);}
function playerSafe(){const r=rad(player.pos.x,player.pos.z);if(r<15.5)return false;const a=ang(player.pos.x,player.pos.z);for(const t of PILLAR_TH)if(Math.abs(wrap(a-t))<SAFE_HALF)return true;return false;}
function fireOrbs(n){B.g.updateMatrixWorld(true);B.heart.getWorldPosition(_c);let k=0;
  for(const o of orbs){if(o.on||k>=n)continue;const spread=(k-(n-1)/2)*.5;o.on=true;o.g.visible=true;o.life=6.5;o.home=1.7;o.pos.copy(_c);
    _a.set(player.pos.x,player.pos.y+.7,player.pos.z).sub(_c).normalize();_a.applyAxisAngle(_s.set(0,1,0),spread);o.vel.copy(_a).multiplyScalar(P().orbSp);k++;}
  sparks(_c,20,0xc070ff,6);tone(520,.4,'triangle',.08,180);noise(.3,.2,1500,'bandpass');}
function rewindPlayer(){if(F.rw||player.dead)return;const h=F.hist;if(h.length<4){M.hurtPlayer(6,0,0,0);return;}
  const i0=Math.max(0,h.length-30);const path=h.slice(i0).reverse();path.unshift(player.pos.clone());F.rw={path,t:0,dur:.7};F.hist=[];
  M.hurtPlayer(6,0,0,0);toast('REWOUND! Clockbolt sent you 3 seconds back in time!','warn');tone(1200,.7,'sine',.08,150);tone(900,.7,'triangle',.05,120);
  ghosts.forEach((g,i)=>{const q=path[Math.min(path.length-1,Math.round(i/(ghosts.length-1)*(path.length-1)))];g.position.set(q.x,q.y+.7,q.z);g.visible=true;g.material.opacity=.6;});}
function doChime(){F.hour=(F.hour+1)%12;const n=F.ph===3?2:1;let k=0;for(const w of waves){if(k>=n)break;w.on=true;w.r=6.2-k*7;w.g.visible=k===0;w.m.opacity=.85;k++;}
  const hv=.12;[[196,2.4],[392,2],[587,1.6],[784,1.2]].forEach(([f,d],i)=>tone(f,d,'sine',hv*(1-i*.18)));noise(.5,.3,400);M.shake=Math.max(M.shake,.5);sfx.slam(.8);
  F.raise=1.2;_a.set(CX,.2,CZ);shockwave(_a,7,0xffd070);
  if(F.chimeWarn<3)toast(`BONG! ${ROMAN[F.hour]} o'clock — JUMP (SPACE) over the chime wave!`,'warn');F.chimeWarn++;
  for(const p of pool)if(!p.held&&!p.cb.rw&&p.grounded){p.sleep=false;p.vel.y+=3;}}

function updateFight(dt){
  const pp=player.pos,pr=rad(pp.x,pp.z),pa=ang(pp.x,pp.z);
  // dormant -> intro when Boltley steps onto the ring
  if(F.st==='dormant'){if(!defeated()&&!player.dead&&pr<19.2&&pp.y>-1)startFight();return;}
  if(!fightOn())return;
  F.t+=dt;F.time+=dt;F.deflT-=dt;F.cogHint-=dt;
  player.checkpoint.copy(LAND);
  // player death / reboot: the ROUND RESTARTS (full HP, phase 1, all hazards gone), then a short countdown
  if(player.dead&&!F.wasDead)roundLost();
  if(!player.dead&&F.wasDead)roundRestart();
  F.wasDead=player.dead;F.roundT+=dt;
  if(F.st==='restart'){updRestart(dt);updBar();return;}
  if(F.st==='intro'){F.rise=ease(Math.min(1,F.t/2.6));F.slump=1-F.rise;if(F.t>1&&F.t<1.1)M.shake=Math.max(M.shake,.4);
    if(F.t>3.4){F.st='fight';F.t=0;F.cd=2.5;F.chime=0;nameEl.style.opacity=0;lightCogs();toast('It\'s shielded by broken time! PUNCH the glowing Tick-Cogs on the ring wall to jam it.','gold');}
    return;}
  // punches and thrown metal against the Tick-Cogs
  if(F.st==='fight'){
    if(F.prevPunch>0&&player.punchHit<=0){const fx=Math.sin(player.facing),fz=Math.cos(player.facing);for(const c of cogs){if(!c.lit||c.jam)continue;const dx=c.pos.x-pp.x,dz=c.pos.z-pp.z,d=Math.hypot(dx,dz);if(d<2.3&&(dx*fx+dz*fz)/d>0)jamCog(c);}}
    for(const p of pool){if(!p.thrown||p.held)continue;for(const c of cogs){if(!c.lit||c.jam)continue;if(_a.set(p.pos.x,p.pos.y+p.h/2,p.pos.z).distanceTo(c.pos)<1.6){jamCog(c);p.vel.multiplyScalar(-.3);p.thrown=false;break;}}}
    if(F.cogHint<=0)for(const c of cogs)if(c.lit&&!c.jam&&Math.hypot(c.pos.x-pp.x,c.pos.z-pp.z)<4){toast('Punch the glowing Tick-Cog! (left-click)','');F.cogHint=6;break;}}
  F.prevPunch=player.punchHit;
  // thrown metal against Clockbolt itself
  for(const p of pool){if(!p.thrown||p.held)continue;const dx=p.pos.x-CX,dz=p.pos.z-CZ;const m=3.2+p.r+.6;
    if(((Math.abs(dx)<m&&Math.abs(dz)<m)||dx*dx+dz*dz<4.6*4.6)&&p.pos.y<16.8&&p.pos.y+p.h>.4){if(F.st==='stunned')hitBoss(p);else deflect(p);if(F.st==='dying')return;}}
  if(F.st==='stunned'){F.stunT-=dt;if(F.stunT<=0)endStun();updBar();return;}
  // ---- fighting ----
  const ph=P();if(player.dead){updBar();return;}
  F.grace-=dt;if(!F.noChime)F.chime+=dt;
  const excl=F.act&&(F.act.type==='sweep'||F.act.type==='freeze');
  if(F.chime>=ph.chime-3&&F.chime-dt<ph.chime-3&&F.chimeWarn<3)toast('The hour is about to strike… get ready to JUMP!','');
  if(F.chime>=ph.chime-3&&Math.floor(F.chime*2)!==Math.floor((F.chime-dt)*2))tone(F.chime>=ph.chime-1?1600:1200,.06,'square',.05);
  if(F.chime>=ph.chime&&!excl&&!F.frz){F.chime=0;doChime();}
  F.cd-=dt;if(!F.act&&!F.frz&&F.cd<=0&&F.grace<=0&&ph.chime-F.chime>3.5&&!F.noAuto)startPower();
  // slow-time sectors
  for(let i=F.zones.length-1;i>=0;i--){const z=F.zones[i];z.t+=dt;const tele=z.t<z.tele;const fade=z.t>z.tele+z.dur-.5;
    z.m.material.opacity=tele?.12+.18*(.5+.5*Math.sin(z.t*18)):fade?Math.max(0,(z.tele+z.dur-z.t)/.5)*.38:.34+.06*Math.sin(F.time*5);z.m.material.color.setHex(tele?0xffe0a0:0xffa040);
    if(!tele&&Math.random()<dt*25){const a=z.th+rand(-SLOW_W/2,SLOW_W/2),r=rand(R_IN,R_OUT);M.sparks(_a.set(ringX(a,r),rand(.2,2.5),ringZ(a,r)),1,0xffd080,.6);}
    if(z.t>z.tele+z.dur){z.m.visible=false;F.zones.splice(i,1);}}
  // the current power
  const a=F.act;
  if(a){a.t+=dt;
    if(a.type==='orb'){F.orbGlow=Math.min(1,a.t/.9);if(a.t>=.9){fireOrbs(a.n);F.act=null;F.orbGlow=0;}}
    else if(a.type==='sweep'){const tele=ph.tele;let done=true;
      for(let i=0;i<a.n;i++){const b=blades[i];b.a0=b.a;
        if(a.t<tele){const k=.35+.35*Math.sin(a.t*20);b.gm.opacity=k;b.line.material.opacity=k;done=false;continue;}
        b.gm.opacity=.85;b.line.material.opacity=.7;const sp=TAU/ph.rev*a.dir;b.a+=sp*dt;const swept=b.a-b.a0;b.piv.rotation.y=PI-b.a;
        if(Math.abs((a.t-tele)*TAU/ph.rev)<TAU)done=false;
        const d0=wrap(pa-b.a0);const crossed=swept>0?(d0>=0&&d0<=swept):(d0<=0&&d0>=swept);
        if(Math.abs(wrap(pa-b.a))<.5&&Math.random()<dt*8)noise(.15,.12,1500,'bandpass');
        if(crossed&&pr>R_PIT-.1&&pr<19.9&&!player.dead&&!F.rw){const y=pp.y;const hit=b.type==='low'?y<.5:(y+player.h>.85&&y<1.45);
          if(hit){const tx=Math.cos(b.a)*a.dir,tz=Math.sin(b.a)*a.dir;M.hurtPlayer(16,tx,tz,8);toast(b.type==='low'?'Ouch! JUMP over the low (orange) sweep!':'Ouch! CROUCH (C) under the high (blue) sweep!','warn');}
          else if(!b.dodged){b.dodged=true;toast('Dodged!','good');}}}
      if(done){endAct(a);F.act=null;for(const b of blades)b.dodged=false;}}
    else if(a.type==='freeze'){const C=ph.frzC;F.frzGlow=Math.min(1,a.t/C);for(const s of safeMs)s.material.opacity=.25+.35*(.5+.5*Math.sin(a.t*(8+a.t*6)));
      a.tick-=dt;if(a.tick<=0){a.tick=Math.max(.06,.4*(1-a.t/C));tone(2000,.04,'square',.04);}
      if(a.t>=C){endAct(a);F.act=null;F.flashK='flash';F.flashT=.15;_a.set(CX,.3,CZ);shockwave(_a,21,0x9fe8ff);noise(.6,.35,3000,'highpass');tone(2400,.8,'sine',.06,300);
        if(playerSafe()||player.dead)toast('Safe behind the pillar!','good');
        else{F.frz={t:ph.frzT,pos:player.pos.clone()};ice.visible=true;toast('FROZEN IN TIME! Hide behind a pillar next time.','warn');tone(300,.6,'square',.05,100);}}}}
  // freeze holds the player in place, then the "TICK!" hits
  if(F.frz){F.frz.t-=dt;player.pos.copy(F.frz.pos);player.vel.set(0,0,0);ice.position.copy(player.pos);ice.rotation.y+=dt*3;ice.userData.m.opacity=.5+.3*Math.sin(F.time*20);
    if(F.frz.t<=0){unfreeze();M.hurtPlayer(10,player.pos.x-CX,player.pos.z-CZ,5);toast('…TICK! Time starts again.','');tone(1700,.12,'square',.07);}}
  updBar();}

// orbs, chime waves, player rewind, history, tint
function updateFx(dt){
  const pp=player.pos;
  for(const o of orbs){if(!o.on)continue;o.life-=dt;o.home-=dt;
    if(o.home>0){_a.set(pp.x,pp.y+.7,pp.z).sub(o.pos).normalize().multiplyScalar(o.vel.length());o.vel.lerp(_a,Math.min(1,dt*1.3));}
    const step=o.vel.length()*dt;_b.copy(o.vel).normalize();
    const inBoss=Math.abs(o.pos.x-CX)<3.4&&Math.abs(o.pos.z-CZ)<3.4&&o.pos.y<16.8;
    let pop=o.life<=0||(!inBoss&&M.raycastWorld(o.pos,_b,step)<step);
    o.pos.addScaledVector(o.vel,dt);
    if(!pop&&tk.obj&&tk.state!=='idle'){const q=tk.obj;if(_a.set(q.pos.x,q.pos.y+q.h/2,q.pos.z).distanceTo(o.pos)<q.r+.7){pop=true;sfx.clang(1);toast('Blocked the Rewind orb!','good');}}
    if(!pop&&!player.dead&&!F.rw&&_a.set(pp.x,pp.y+.65,pp.z).distanceTo(o.pos)<.8){pop=true;rewindPlayer();}
    if(pop){o.on=false;o.g.visible=false;sparks(o.pos,18,0xc070ff,5);puff(o.pos,4,0xb090ff,.7);noise(.2,.2*M.clamp(1-o.pos.distanceTo(pp)/30,0,1),1200);continue;}
    o.g.position.copy(o.pos);o.g.rotation.y+=dt*5;o.g.rotation.x+=dt*3;if(Math.random()<.6)sparks(o.pos,1,0xc070ff,1);}
  const pr=rad(pp.x,pp.z);
  for(const w of waves){if(!w.on)continue;const r0=w.r;w.r+=11*dt;if(w.r>6.2&&!w.g.visible){w.g.visible=true;tone(196,1.4,'sine',.08);}
    if(w.g.visible){w.g.scale.set(w.r,1,w.r);w.m.opacity=.85*Math.max(0,1-(w.r-6)/16);}
    if(r0<pr&&w.r>=pr&&pr>R_PIT&&pr<19.9&&!player.dead&&w.g.visible){if(pp.y<.45){M.hurtPlayer(14,pp.x-CX,pp.z-CZ,8);toast('Jump over the chime wave! (SPACE)','warn');}}
    if(w.r>21){w.on=false;w.g.visible=false;}}
  // rewind animation
  if(F.rw){const w=F.rw;w.t+=dt;const k=Math.min(1,w.t/w.dur)*(w.path.length-1);const i=Math.floor(k),f=k-i;const A=w.path[i],Bq=w.path[Math.min(w.path.length-1,i+1)];
    player.pos.lerpVectors(A,Bq,f);player.vel.set(0,0,0);if(Math.random()<.8)sparks(_a.set(pp.x,pp.y+.7,pp.z),2,0xc080ff,2);
    if(w.t>=w.dur){F.rw=null;}}
  for(const g of ghosts)if(g.visible){g.material.opacity-=dt*.8;if(g.material.opacity<=0)g.visible=false;}
  // position history for Rewind (10 samples per second, 4 s)
  F.histT-=dt;if(F.histT<=0&&!player.dead&&!F.rw&&!F.frz){F.histT=.1;F.hist.push(pp.clone());if(F.hist.length>40)F.hist.shift();}
  // tint + speed
  let slow=false;if(!player.dead)for(const z of F.zones)if(z.t>=z.tele&&pr>R_PIT&&pr<19.9&&Math.abs(wrap(ang(pp.x,pp.z)-z.th))<SLOW_W/2){slow=true;break;}
  player.speedMul=F.frz?0:slow?P().slowMul:1;
  if(F.flashT>0){F.flashT-=dt;setTint(F.flashK);}else setTint(F.frz?'freeze':F.rw?'rewind':slow?'slow':F.st==='dying'?'win':'');
  if(slow&&!F.slowTold){F.slowTold=true;toast('Time is SLOW here — get out of the glowing sector!','warn');}if(!slow)F.slowTold=false;}

// ---- boss bar ----
let barW=-1,barSt='';
function updBar(force){if(!fightOn()&&F.st!=='dying')return;const w=Math.round(100*F.hp/F.max);if(w!==barW||force){barW=w;barF.style.width=w+'%';}
  const st=F.st==='stunned'?'STUNNED — THROW METAL NOW!':F.st==='intro'?'IT AWAKENS…':F.st==='restart'?'ROUND RESTART — GET READY!':F.st==='dying'?'BREAKING APART!':`PHASE ${F.ph}/3 · PROTECTED — JAM THE TICK-COGS (${cogsDone()}/${cogsDone()+cogsLeft()})`;
  if(st!==barSt){barSt=st;barS.textContent=st;barEl.classList.toggle('stun',F.st==='stunned');}
  barT.style.width=F.st==='stunned'?(100*Math.max(0,F.stunT)/F.stunMax).toFixed(1)+'%':'0';}

// ================= DEFEAT / VICTORY =================
function startDying(){cancelAll();F.st='dying';F.t=0;F.dieFx=0;F.shattered=false;toast('IT\'S BREAKING APART!','gold');tone(220,2.4,'sawtooth',.12,40);updBar(true);}
function updateDying(dt){F.t+=dt;F.dieFx-=dt;
  if(F.t<2.8){M.shake=Math.max(M.shake,.25+F.t*.12);F.gl=0;if(F.dieFx<=0){F.dieFx=.12;B.g.updateMatrixWorld(true);_a.set(CX+rand(-4,4),rand(2,16),CZ+rand(-4,4));sparks(_a,14,Math.random()<.5?0xc070ff:0xffc060,7);if(Math.random()<.4)puff(_a,3,0x806070,1);noise(.15,.2,800);}
    for(const c of B.cracks)c.scale.set(1+F.t*.8,1+F.t,1);F.slump=Math.min(1,F.t/2)*.6;F.doorK=Math.min(1,F.t);return;}
  if(!F.shattered){F.shattered=true;purify();}
  // the corruption is gone and Clockbolt sags; then its thank-you cutscene (or straight to the card if that can't play)
  if(F.t>3.7&&!F.winShown&&!player.dead&&!M.regionLock&&!M.dialog){F.winShown=true;if(M.clockboltCine)playCine();else{F.st='dead';victory();}}}
// the corruption shatters off Clockbolt (the clock itself survives, calm and golden)
const purpleM=new THREE.MeshBasicMaterial({color:0xb040ff});
function purify(){F.calm=true;F.poseS=null;F.pose.rise=0;setCalmLook();for(const c of cogs)setCog(c,false,false);for(const c of B.cracks)c.scale.set(1,1,1);B.body.position.set(0,0,0);setBarrier(false);barEl.style.display='none';
  _a.set(CX,9,CZ);M.shake=1.2;sfx.boom();sfx.slam(1);[784,988,1175,1568].forEach((f,i)=>tone(f,.9,'triangle',.07,null,.15+i*.12));noise(1.5,.5,2500,'highpass');
  for(let k=0;k<3;k++)shockwave(_a.set(CX,.2+k*3,CZ),12+k*5,k%2?0xffd070:0xc070ff);sparks(_a.set(CX,10,CZ),60,0xc070ff,14);sparks(_a,40,0xffd060,10);puff(_a,16,0xb090c0,2.5);
  spawnDebris(_a.set(CX,9,CZ),12,[glassShardM,purpleM]);
  for(let i=0;i<30;i++){const m=mesh(shardGeo,i%3?purpleM:glassShardM,false);const s=rand(.4,1.1);m.scale.setScalar(s);
    m.position.set(CX+rand(-3,3),rand(4,17),CZ+rand(-2,2));root.add(m);const a=rand(0,TAU),sp=rand(4,12);flying.push({m,vel:new V3(Math.sin(a)*sp,rand(3,11),Math.cos(a)*sp),spin:new V3(rand(-8,8),rand(-8,8),rand(-8,8)),life:rand(3,5),s});}
  // loot rains onto the ring
  capture(()=>{for(let i=0;i<3;i++){const a=PI+(i-1)*.35;M.addPickup('chip',ringX(a,15.5),.3,ringZ(a,15.5),new V3(0,6,0));}
    for(let i=0;i<16;i++){const a=PI+rand(-1.2,1.2),r=rand(12.5,18.5);M.addPickup(i%2?'nut':'bolt',ringX(a,r),.3,ringZ(a,r),new V3(rand(-1,1),rand(4,8),rand(-1,1)));}});
  M.setFlag('clockboltDefeated',true);ch.complete('Time flows again!');F.sandFall=true;addPlaque();addTalkSpot();}
function setCalmLook(){eyeM.color.setHex(0xd8f8ff);eyeM.emissive.setHex(0x3fe0ff);corruptM.color.setHex(0xffe6a0);corruptM.emissive.setHex(0xffb030);
  for(const c of B.cracks)c.visible=false;for(const s of B.shards)s.visible=false;B.dizzy.forEach(d=>d.material.opacity=0);B.halo.material.color.setHex(0xffd070);
  B.eyes.forEach((e,i)=>{e.rotation.z=(i?-1:1)*.1;e.scale.y=1;});faceM.emissive.setRGB(1,1,1);for(const m of [BM.bronze,BM.dark,BM.brass,BM.side])m.emissiveIntensity=0;cleanDial();}
function updateFlying(dt){for(let i=flying.length-1;i>=0;i--){const f=flying[i];f.life-=dt;f.vel.y-=24*dt;f.m.position.addScaledVector(f.vel,dt);f.m.rotation.x+=f.spin.x*dt;f.m.rotation.y+=f.spin.y*dt;
  const r=rad(f.m.position.x,f.m.position.z);const fl=r<6.2?0:r<R_PIT?-7.9:r<19.5?0:-40;if(f.m.position.y<fl+.1){f.m.position.y=fl+.1;f.vel.y*=-.35;f.vel.x*=.6;f.vel.z*=.6;f.spin.multiplyScalar(.6);}
  if(f.life<.6)f.m.scale.setScalar(f.s*Math.max(.01,f.life/.6));if(f.life<=0){root.remove(f.m);flying.splice(i,1);}}}
// the victory cutscene lives in levels/clockbolt-victory.js (window.MLRE.clockboltCine)
function playCine(){F.st='cine';barEl.style.display='none';nameEl.style.opacity=0;M.clockboltCine.play({onDone:()=>{F.st='dead';victory();}});}
function replayCine(toCard){if(!M.clockboltCine||M.clockboltCine.active||M.currentRegion!=='clockrealm')return;M.clockboltCine.play({replay:true,onDone:()=>{if(toCard&&F.winTxt)showWin();}});}
function victory(){const t=F.roundT||F.time,m=Math.floor(t/60),s=Math.floor(t%60);
  F.winTxt=`<b>Clockbolt</b> is un-corrupted and time flows again in the Clockwork Rift!<br>Winning round: <b>${m}m ${s<10?'0':''}${s}s</b> &nbsp;·&nbsp; Throws landed: <b>${F.hits}</b> &nbsp;·&nbsp; Tries: <b>${F.deaths+1}</b>${F.deaths?` <small>(${F.deaths} reboot${F.deaths>1?'s':''})</small>`:' <small>(first try!)</small>'}<br>Grab the golden chips on the ring, then head home through the gate.`;
  showWin();sfx.win();barEl.style.display='none';setBarrier(false);F.st='dead';}
function showWin(){document.getElementById('cbWinTxt').innerHTML=F.winTxt;document.getElementById('cbReplay').style.display=M.clockboltCine?'':'none';winEl.classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock();}
// after the win: stand at the pit edge in front of Clockbolt to talk to him (and rewatch his thank-you)
let talkAdded=false;const TALK=new V3(CX,0,CZ+11.9);
function addTalkSpot(){if(talkAdded)return;talkAdded=true;
  M.interactables.push({kind:'npc',name:'Clockbolt',pos:TALK.clone(),lines:()=>['TICK-TOCK! Hello again, Boltley! I\'m keeping PERFECT time now. Well… nearly perfect.','Shall I give my thank-you speech again? Ahem! *clears gears*'],onEnd:()=>replayCine(false)});
  const mk=new THREE.Mesh(markGeo,addMat(0xffd070,.5));mk.position.set(TALK.x,.03,TALK.z);root.add(mk);}
let plaqueAdded=false;
function addPlaque(){if(plaqueAdded)return;plaqueAdded=true;capture(()=>M.makeSign(1202.6,0,1.6,0,'CLOCKBOLT\'S REST',['Here the Corrupted Clockbolt was un-corrupted by a very small, very brave bolt.','Time in the Rift runs properly again: sand falls, gears turn, and clocks tell the truth.','Walk back through the gate to return to Afterlight.'],'#5a3a10'));}

// ---- environment: corrupted vs calm (lerped at victory) ----
const ENV0={fog:0x2a1a0c,hs:0xffc880,hg:0x2a1408,hi:.75,su:0xffc890,si:1.6,ex:1.05,dome:0xd8b0ff,sky:0xc070ff,edge:0xffa040,crack:0xc050ff,arena:0xffa050,core:0xb060ff};
const ENV1={fog:0x3e2a12,hs:0xffe2b0,hg:0x3a2410,hi:.95,su:0xffe0b0,si:2.0,ex:1.15,dome:0xffffff,sky:0xffd070,edge:0xffd27a,crack:0xffd27a,arena:0xffc070,core:0xffd070};
const _c0=new THREE.Color(),_c1=new THREE.Color();
const lc=(a,b,k,target)=>target.copy(_c0.setHex(a)).lerp(_c1.setHex(b),k);
function calmBlend(k){if(M.currentRegion==='clockrealm'){if(scene.fog)lc(ENV0.fog,ENV1.fog,k,scene.fog.color);if(scene.background&&scene.background.isColor)scene.background.copy(scene.fog.color);
  lc(ENV0.hs,ENV1.hs,k,M.hemi.color);lc(ENV0.hg,ENV1.hg,k,M.hemi.groundColor);M.hemi.intensity=lerp(ENV0.hi,ENV1.hi,k);lc(ENV0.su,ENV1.su,k,M.sun.color);M.sun.intensity=lerp(ENV0.si,ENV1.si,k);M.renderer.toneMappingExposure=lerp(ENV0.ex,ENV1.ex,k);}
  lc(ENV0.dome,ENV1.dome,k,deco.dome.material.color);lc(ENV0.sky,ENV1.sky,k,deco.skyClock.material.color);deco.skyHandM.color.copy(deco.skyClock.material.color);lc(ENV0.edge,ENV1.edge,k,gEdge.color);lc(ENV0.crack,ENV1.crack,k,gCrack.color);
  lc(ENV0.arena,ENV1.arena,k,arenaLight.color);lc(ENV0.core,ENV1.core,k,coreLight.color);deco.skyClock.material.opacity=lerp(.16,.24,k);
  if(k>=1&&!F.glowCalm){F.glowCalm=true;drawFloorGlow(false);}}
const envOf=E=>({background:new THREE.Color(E.fog),fog:{color:E.fog,near:35,far:175},hemi:{sky:E.hs,ground:E.hg,intensity:E.hi},sun:{color:E.su,intensity:E.si,offset:new V3(30,55,10)},exposure:E.ex});
function applyCalm(){B.g.visible=true;if(M.colliders.indexOf(bossCol)<0)M.colliders.push(bossCol);trophy.visible=false;F.sandFall=true;F.st='dead';F.calm=true;F.shattered=true;F.calmK=1;setCalmLook();addPlaque();addTalkSpot();
  for(const c of cogs)setCog(c,false,false);setBarrier(false);calmBlend(1);REG.env=envOf(ENV1);}

// ================= GATE BACK TO AFTERLIGHT =================
function goHome(){if(M.regionLock)return;M.goToRegion('afterlight',{spawn:new V3(600,0,-15),facing:0});}
function updateGate(){const p=player.pos;const inGate=Math.abs(p.x-1200)<3.2&&p.z>GATE_Z-.7&&p.z<GATE_Z+.7&&p.y<5;
  if(p.z<GATE_Z-2.5||p.z>GATE_Z+2.5||Math.abs(p.x-1200)>4)F.armed=true;
  if(inGate&&F.armed&&!player.dead){F.armed=false;if(fightOn()||F.st==='dying')toast('The gate won\'t open while Clockbolt is fighting!','warn');else{sfx.bleep();tone(660,.5,'sine',.07,1320);goHome();}}}

// ================= BOSS ANIMATION =================
function animBoss(dt){if(!B.g.visible)return;if(F.calm){animCalm(dt);return;}const T=M.time;const pa=ang(player.pos.x,player.pos.z);const ph=P();
  const alive=F.st!=='dormant';
  // turn to face Boltley (or the sweeping blade)
  if(F.st==='fight'||F.st==='intro'||F.st==='restart'){let want=PI-pa;if(F.act&&F.act.type==='sweep')want=PI-blades[0].a;const d=wrap(want-F.yaw);const mx=(F.act&&F.act.type==='sweep'?6:ph.turn)*dt;F.yaw+=clamp(d,-mx,mx);}
  else if(F.st==='dormant')F.yaw=lerp(F.yaw,0,.02);
  B.g.rotation.y=F.yaw;
  // face doors open while stunned
  const wantDoor=F.st==='stunned'||F.st==='dying'?1:0;F.doorK=lerp(F.doorK,wantDoor,1-Math.exp(-6*dt));B.doors[0].rotation.y=-1.9*F.doorK;B.doors[1].rotation.y=1.9*F.doorK;
  // hands: the minute hand IS the hour timer for the chime
  const fr=alive?clamp(F.chime/ph.chime,0,1):58/60;B.minH.rotation.z=-fr*TAU;B.hourH.rotation.z=-((F.hour+fr)/12)*TAU;
  if(F.st==='stunned'){B.minH.rotation.z=-PI*.95+Math.sin(T*30)*.05;B.hourH.rotation.z=-PI*1.1;}
  if(alive&&F.st!=='stunned'){B.wg[0].rotation.z+=dt*.8;B.wg[1].rotation.z-=dt*1.1;B.collar.rotation.y+=dt*.6;B.baseGear.rotation.y-=dt*.25;}
  B.pend.rotation.z=Math.sin(T*(F.st==='stunned'?6:2))*(F.st==='dormant'?.05:.35);
  B.core.scale.setScalar(1+Math.sin(T*(F.st==='stunned'?10:3))*.08);coreM.emissiveIntensity=F.st==='stunned'?3+Math.sin(T*12):2;
  // torso: rise during the intro, slump while stunned
  const wantSlump=F.st==='stunned'?1:F.st==='dormant'?1:F.st==='dying'?.6:0;if(F.st!=='intro'&&F.st!=='dying')F.slump=lerp(F.slump,wantSlump,1-Math.exp(-4*dt));
  const riseY=F.st==='dormant'?0:F.st==='intro'?F.rise:1;B.torso.position.y=11.2-2.6*(1-riseY);B.torso.rotation.x=F.slump*.5;B.head.rotation.x=F.slump*.35;B.head.rotation.z=F.st==='stunned'?Math.sin(T*3)*.25:0;
  // arms
  F.raise=Math.max(0,(F.raise||0)-dt);const raise=F.raise>0?Math.sin(Math.min(1,F.raise/1.2)*PI):0;
  for(const ar of B.arms){let sx=-.25,sz=ar.s*.35,ex=-1.1;
    if(F.act&&F.act.type==='sweep'){sx=-1.2;sz=ar.s*.9;ex=-.2;}
    if(F.act&&F.act.type==='orb'){sx=-1.4;sz=ar.s*.25;ex=-.6;}
    if(F.act&&F.act.type==='freeze'){sx=-2.6;sz=ar.s*.6;ex=-.3;}
    if(raise>0){sx=lerp(sx,-2.9,raise);sz=lerp(sz,ar.s*.3,raise);}
    if(F.st==='stunned'||F.st==='dormant'){sx=.15;sz=ar.s*.15;ex=-.25;}
    ar.sh.rotation.x=lerp(ar.sh.rotation.x,sx+Math.sin(T*1.5+ar.s)*.05,1-Math.exp(-6*dt));ar.sh.rotation.z=lerp(ar.sh.rotation.z,sz,1-Math.exp(-6*dt));ar.el.rotation.x=lerp(ar.el.rotation.x,ex,1-Math.exp(-6*dt));}
  // eyes, face glow (Time Freeze charge), heart (orb charge)
  const eyesOn=F.st==='dormant'?.1:F.st==='stunned'?(Math.sin(T*9)>0?.6:.2):1;eyeM.emissiveIntensity=3*eyesOn;
  faceM.emissive.setRGB(1-F.frzGlow*.4,1,1);faceM.emissiveIntensity=(F.st==='dormant'?.35:.9)+F.frzGlow*2.4;
  B.heart.scale.setScalar(1+F.orbGlow*.8+Math.sin(T*4)*.08);B.heart.rotation.y+=dt*2;corruptM.emissiveIntensity=2.4+F.orbGlow*3;
  B.halo.material.opacity=F.st==='dormant'?.15:F.st==='stunned'?.7:.45+F.frzGlow*.4;B.halo.material.color.setHex(F.st==='stunned'?0xffd070:F.frzGlow>0?0x9fe8ff:0xa040ff);
  coreLight.intensity=F.st==='stunned'?80:40+F.frzGlow*60;coreLight.color.setHex(F.st==='stunned'?0xffc060:F.frzGlow>0?0x9fe8ff:0xb060ff);
  B.dizzy.forEach((d,i)=>{const on=F.st==='stunned';d.material.opacity=on?.9:0;const a=T*3+i*TAU/4;d.position.set(Math.cos(a)*1.9,1.4+Math.sin(T*5+i)*.2,Math.sin(a)*1.9);});
  B.shards.forEach((s,i)=>{const a=T*(.4+i*.07)+i*1.05,r=6+Math.sin(T*.7+i)*.8;s.position.set(Math.cos(a)*r,5+i*1.6+Math.sin(T+i)*.6,Math.sin(a)*r);s.rotation.x+=dt*2;s.rotation.y+=dt*3;s.visible=F.st!=='dormant';});
  // hit flash + glitchy flicker
  F.flash-=dt;const fl=F.flash>0;for(const m of [BM.bronze,BM.dark,BM.brass,BM.side]){m.emissive.setHex(fl?0xff6040:0);m.emissiveIntensity=fl?.8:0;}
  F.gl-=dt;if(F.gl<=0&&F.glT<=0){F.glT=rand(.06,.16);F.gl=F.ph===3?rand(.8,2):rand(1.6,4);}
  if(F.glT>0){F.glT-=dt;B.body.position.set(rand(-.25,.25),rand(-.1,.1),rand(-.2,.2));gCrack.color.setHex(Math.random()<.5?0xffffff:0x40ffff);eyeM.emissive.setHex(0x40ffff);B.eyes[0].scale.y=rand(.3,1.4);if(F.glT<=0){B.body.position.set(0,0,0);gCrack.color.setHex(ENV0.crack);eyeM.emissive.setHex(0xff2a9a);B.eyes[0].scale.y=1;}}
  if(F.st==='dying'&&Math.random()<.3){B.body.position.set(rand(-.3,.3),0,rand(-.3,.3));}}

// calm (un-corrupted) Clockbolt: gentle idle, or the poses the victory cutscene asks for through F.pose
function animCalm(dt){const T=M.time,ps=F.pose;const cine=M.clockboltCine&&M.clockboltCine.active;
  if(!cine){ps.rise=1;ps.bow=0;ps.wave=0;ps.joy=0;ps.talk=0;}
  const S=F.poseS||(F.poseS={rise:1,bow:0,wave:0,joy:0});const k=1-Math.exp(-2.6*dt);for(const n of ['rise','bow','wave','joy'])S[n]=lerp(S[n],ps[n],k);
  const want=PI-ang(player.pos.x,player.pos.z);F.yaw+=clamp(wrap(want-F.yaw),-.9*dt,.9*dt);B.g.rotation.y=F.yaw;
  F.doorK=lerp(F.doorK,0,1-Math.exp(-4*dt));B.doors[0].rotation.y=-1.9*F.doorK;B.doors[1].rotation.y=1.9*F.doorK;
  B.minH.rotation.z=-T*.4;B.hourH.rotation.z=-T*.4/12-1.1;
  B.wg[0].rotation.z+=dt*.5;B.wg[1].rotation.z-=dt*.7;B.collar.rotation.y+=dt*.3;B.baseGear.rotation.y-=dt*.15;
  B.pend.rotation.z=Math.sin(T*2.4)*.32;B.core.scale.setScalar(1+Math.sin(T*2.4)*.06);coreM.emissiveIntensity=2;
  const up=S.rise,br=Math.sin(T*1.5)*.05*up;
  B.torso.position.y=11.2-2.6*(1-up)+br;B.torso.rotation.x=(1-up)*.55+S.bow*.42;B.torso.rotation.z=Math.sin(T*3.2)*.03*S.joy;
  B.head.rotation.x=(1-up)*.4+S.bow*.32+(ps.talk?Math.sin(T*6.5)*.05:0)-S.joy*.15;B.head.rotation.z=Math.sin(T*.9)*.06*up+Math.sin(T*6)*.1*S.joy;
  const ka=1-Math.exp(-7*dt);
  for(const ar of B.arms){let sx=-.12-(1-up)*.1,sz=ar.s*.28,ex=-.45;
    if(S.bow>.01){sx=lerp(sx,ar.s>0?-.45:.25,S.bow);ex=lerp(ex,ar.s>0?-1.5:-.3,S.bow);sz=lerp(sz,ar.s>0?-.6:ar.s*.2,S.bow);}   // one hand on the chest, a polite bow
    if(ar.s>0&&S.wave>.01){sx=lerp(sx,-2.75,S.wave);sz=lerp(sz,ar.s*.85,S.wave);ex=lerp(ex,-.55+Math.sin(T*7)*.55,S.wave);}
    if(S.joy>.01){sx=lerp(sx,-2.85+Math.sin(T*8+ar.s*1.6)*.18,S.joy);sz=lerp(sz,ar.s*.75,S.joy);ex=lerp(ex,-.35,S.joy);}
    ar.sh.rotation.x=lerp(ar.sh.rotation.x,sx,ka);ar.sh.rotation.z=lerp(ar.sh.rotation.z,sz,ka);ar.el.rotation.x=lerp(ar.el.rotation.x,ex,ka);}
  const blink=(T%3.7)<.12;B.eyes.forEach(e=>e.scale.y=blink?.12:1);eyeM.emissiveIntensity=2.4*(.35+.65*up);
  const talk=ps.talk>0;B.mouth.visible=talk;B.smile.visible=!talk&&up>.5;if(talk)B.mouth.scale.set(1,1+Math.abs(Math.sin(T*15))*5,1);
  faceM.emissiveIntensity=.9;B.heart.rotation.y+=dt*1.5;B.heart.scale.setScalar(1+Math.sin(T*3)*.06);corruptM.emissiveIntensity=2.2;
  B.halo.material.opacity=(.28+.08*Math.sin(T*2))*(.4+.6*up);coreLight.intensity=50;coreLight.color.setHex(0xffd070);}

// ================= DECOR ANIMATION =================
function animDecor(dt){const T=M.time;const calm=F.st==='dead';
  deco.sky.position.copy(M.camera.position);
  deco.skyHands[0].rotation.z=calm?-T*.02:T*.05;deco.skyHands[1].rotation.z=calm?-T*.12:T*.31+Math.sin(T*7)*.04;
  for(let i=0;i<deco.gears.length;i++){const g=deco.gears[i];g.rz+=calm?g.sp*dt:(Math.sin(T*3+i)>.95?g.sp*dt*12:0);
    _e.set(g.rx,g.ry,g.rz);_q.setFromEuler(_e);_m4.compose(g.p,_q,_s.set(g.s,g.s,g.s));deco.gim.setMatrixAt(i,_m4);}
  deco.gim.instanceMatrix.needsUpdate=true;
  deco.motes.rotation.y=Math.sin(T*.05)*.05;deco.motes.position.y=Math.sin(T*.3)*.4;
  if(F.sandFall){const a=deco.sandPts.geometry.attributes.position;let k=0;for(const [top,bot] of deco.sand){for(let i=0;i<46;i++,k++){let y=a.getY(k)-dt*rand(4,7);if(y<bot)y=top;a.setY(k,y);}}a.needsUpdate=true;}
  portal.material.map.rotation=-T*.6;portal.material.map.center.set(.5,.5);portal.material.opacity=.75+Math.sin(T*2)*.15;
  barrier.material.opacity=barrier.visible?.35+.15*Math.sin(T*4):0;barrierTex.offset.y=-T*.3;
  if(trophy.visible){trophy.rotation.y+=dt*.6;if(trophy.scale.x<1)trophy.scale.setScalar(Math.min(1,trophy.scale.x+dt*.6));}
  for(const c of cogs){if(c.lit&&!c.jam){c.gear.rotation.z+=dt*6;c.beacon.material.opacity=.55+.3*Math.sin(T*6);c.beam.material.opacity=.25+.12*Math.sin(T*6);}else if(!c.jam)c.gear.rotation.z+=dt*.3;}}

// pit: falling in rewinds Boltley back onto the ring
function updatePit(){const p=player.pos;if(player.dead||p.y>-1.2)return;const r=rad(p.x,p.z);if(r>R_PIT+.3)return;
  const a=ang(p.x,p.z);p.set(ringX(a,12.6),.05,ringZ(a,12.6));player.vel.set(0,0,0);M.hurtPlayer(8,0,0,0);F.flashK='rewind';F.flashT=.6;toast('The Rift rewound you out of the pit! (-8 power)','warn');tone(1200,.6,'sine',.07,200);}

// ================= REGION HOOKS =================
Object.assign(REG,{
  env:envOf(defeated()?ENV1:ENV0),
  objective(){
    if(F.st==='dead'||defeated())return'<b>LEVEL 2 COMPLETE!</b><br>Clockbolt is un-corrupted and time flows again.<br>Walk back through the <b>gate</b> to return to <b>Afterlight</b>.';
    if(F.st==='dormant')return'<b>LEVEL 2 — THE CLOCKWORK RIFT</b><br>Follow the path to the great <b>clock ring</b>. Something huge is ticking there…';
    if(F.st==='intro')return'<b>BOSS:</b> Corrupted Clockbolt is waking up!';
    if(F.st==='restart')return`<b>ROUND RESTART!</b> Clockbolt is back to full power — get ready!<br><small>Try #${F.deaths+1}</small>`;
    if(F.st==='dying')return'<b>BOSS:</b> Clockbolt is breaking apart!';
    if(F.st==='stunned')return`<b>STUNNED!</b> Lift metal and THROW it at <b>Clockbolt</b> NOW! <b>${Math.ceil(F.stunT)}s</b><br><small>Hold to charge for bigger hits.</small>`;
    return`<b>BOSS:</b> Corrupted Clockbolt — phase <b>${F.ph}</b>/3<br>It's protected by broken time. Jam the glowing <b>Tick-Cogs</b> on the ring wall (punch or throw): <b>${cogsDone()}</b> / ${cogsDone()+cogsLeft()}<br><small>Orange sweep: JUMP · Blue sweep: CROUCH · Freeze: hide behind a pillar · BONG: jump the wave</small>`;},
  onEnter(from){F.armed=false;F.wasDead=false;F.hist=[];F.rw=null;
    if(defeated())applyCalm();else{resetFight();B.g.visible=true;if(M.colliders.indexOf(bossCol)<0)M.colliders.push(bossCol);calmBlend(0);}
    for(const p of pool){const s=SPOTS[pool.indexOf(p)%SPOTS.length];if(p.pos.y<-1||rad(p.pos.x,p.pos.z)<R_PIT||Math.abs(p.pos.x-CX)>60)placeProp(p,s);}
    if(!defeated())setTimeout(()=>{if(M.currentRegion==='clockrealm'&&F.st==='dormant')toast('Time is broken here… follow the path to the great clock.','');},1800);},
  onExit(to){if(M.clockboltCine&&M.clockboltCine.active)M.clockboltCine.stop();if(F.st==='cine'||(F.st==='dying'&&F.shattered))F.st='dead';if(fightOn())resetFight();rsShow(0);player.speedMul=1;setTint('');barEl.style.display='none';nameEl.style.opacity=0;winEl.classList.add('hidden');unfreeze();F.rw=null;},
  onTick(dt){animDecor(dt);updatePool(dt);updateGate();updatePit();
    if(F.shattered&&F.calmK<1){F.calmK=Math.min(1,F.calmK+dt/3.8);calmBlend(F.calmK);}
    if(F.st==='dying')updateDying(dt);else updateFight(dt);
    updateFx(dt);animBoss(dt);updateFlying(dt);}});
if(defeated())applyCalm();
M.setRegionVisible('clockrealm',M.currentRegion==='clockrealm');
// debug hooks for tests
M.clockrealm={F,B,cogs,pool,orbs,blades,waves,zones:F.zones,PILLAR_TH,stun,startPower,jamCog,hitBoss,doChime,lightCogs,ang,rad,ringX,ringZ,CX,CZ,LAND,R_PIT,root,get playerSafe(){return playerSafe();},startFight,resetFight,replayCine,startDying,get winEl(){return winEl;}};
