// ================= MAIN MISSION 1 (Afterlight): THE CORRUPTED SECTOR =================
// A glitched patch of the spirit realm (x 525..565, z -58..-22). Corrupt Data Bots - small,
// hunched creatures of dark glossy shards with a flat "monitor" face of square pixel-eyes,
// four stilt legs and two blade claws - guard a server shrine that holds the GATE KEY in a cage.
// Step in and they come in 3 waves (4, 6, then 6 + 2 Corrupt Brutes). They melt into the floor
// as a puddle of glitch pixels and pop up near you, and pounce with a clear wind-up.
// Clear every wave: the corruption washes away, the cage opens and the key floats out.
// Leaving the sector or rebooting mid-wave makes the bots retreat; step back in to retry that wave.
const G=window.MLRE;
const {THREE,V3,T,mesh,player,toast,sfx,tone,noise,sparks,puff,shockwave,rand,lerp,clamp}=G;
const REG=G.regions.afterlight,root=REG.root;
const c=G.registerChallenge({id:'databots',name:'Purge the Corrupt Data Bots',where:'Corrupted Sector',region:'afterlight',kind:'main'});
const X1=525,X2=565,Z1=-58,Z2=-22,CX=545,CZ=-40;
const BB={x1:X1+2.6,x2:X2-2.6,z1:Z1+2.6,z2:Z2-2.6};      // where bots may walk
const IN={x1:X1+3,x2:X2-3,z1:Z1+3,z2:Z2-3};              // stepping in here starts a wave
const OUT={x1:X1-3,x2:X2+3,z1:Z1-3,z2:Z2+3};             // leaving this makes them retreat
const SHRINE_R=2.8,KEY_SPOT=new V3(548.6,1.15,-36.6);
const inRect=(r,x,z)=>x>r.x1&&x<r.x2&&z>r.z1&&z<r.z2;
const here=()=>G.currentRegion==='afterlight';
const AB=THREE.AdditiveBlending;
const adopt=o=>{if(o.parent)o.parent.remove(o);root.add(o);return o;}; // move scene-level objects into the region
function glitchSfx(v=1){if(v<=.02)return;for(let i=0;i<3;i++)tone(rand(220,1500),.045,'square',.035*v,null,i*.04);noise(.09,.1*v,3200,'highpass');}
const vol=(p,r=26)=>clamp(1-Math.hypot(p.x-player.pos.x,p.z-player.pos.z)/r,0,1);

// ---------- canvas textures ----------
const floorTex=G.tex(512,512,(g,w,h)=>{g.fillStyle='#0b0818';g.fillRect(0,0,w,h);
  // crystalline facets: random triangles in close dark violets, thin bright seams
  const pts=[];for(let y=0;y<=8;y++)for(let x=0;x<=8;x++){const e=x===0||y===0||x===8||y===8;pts.push([x*64+(e?0:rand(-22,22)),y*64+(e?0:rand(-22,22))]);}
  const P=(x,y)=>pts[y*9+x];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const a=P(x,y),b=P(x+1,y),c2=P(x+1,y+1),d=P(x,y+1);
    for(const tri of [[a,b,c2],[a,c2,d]]){const l=Math.floor(rand(10,26));g.fillStyle=`rgb(${l+4},${l-2},${l+22})`;g.beginPath();g.moveTo(...tri[0]);g.lineTo(...tri[1]);g.lineTo(...tri[2]);g.closePath();g.fill();g.strokeStyle='rgba(120,90,200,.28)';g.lineWidth=1.5;g.stroke();}}
});floorTex.repeat.set(4,4);
const tileTex=G.tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(5,5,54,54);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(8,8,48,48);
  for(let i=0;i<10;i++){g.fillStyle=`rgba(255,255,255,${rand(.3,1)})`;g.fillRect(8+Math.floor(rand(0,6))*8,8+Math.floor(rand(0,6))*8,8,8);}},false);
const cubeTex=G.tex(64,64,(g,w,h)=>{g.fillStyle='#07060f';g.fillRect(0,0,w,h);g.strokeStyle='#8fefff';g.lineWidth=4;g.strokeRect(2,2,60,60);g.fillStyle='#3fb8d8';for(let i=0;i<5;i++)g.fillRect(10+Math.floor(rand(0,5))*9,10+Math.floor(rand(0,5))*9,6,6);},false);
const seamTex=c2=>G.tex(128,128,(g,w,h)=>{g.fillStyle='#120e1c';g.fillRect(0,0,w,h);g.fillStyle='#221a30';for(let i=0;i<10;i++)g.fillRect(rand(0,w),rand(0,h),rand(10,40),rand(6,20));
  g.strokeStyle=c2;g.lineWidth=5;g.beginPath();g.moveTo(0,40);g.lineTo(50,40);g.lineTo(70,62);g.lineTo(128,62);g.moveTo(30,128);g.lineTo(30,92);g.lineTo(96,92);g.lineTo(96,128);g.moveTo(84,0);g.lineTo(84,22);g.lineTo(110,22);g.stroke();
  g.fillStyle=c2;for(let i=0;i<6;i++)g.fillRect(Math.floor(rand(0,15))*8,Math.floor(rand(0,15))*8,4,4);},false);
const eyeTex=(cols)=>G.tex(96,40,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);
  // 2 rows x 4 square pixel-eyes, `cols` gives each pixel's colour ('' = dark)
  for(let i=0;i<8;i++){const col=cols[i];if(!col)continue;const x=9+(i%4)*22,y=6+Math.floor(i/4)*16;g.fillStyle=col;g.fillRect(x,y,12,11);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x+2,y+2,4,3);}},false);
const MG='#ff2ad4',CY='#3ff0ff',WH='#ffe6ff';
const scanTex=G.tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(3,3,58,58);},false);
const puddleTex=G.tex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5)/8;if(d>1||Math.random()<d*.7)continue;
  g.fillStyle=Math.random()<.3?CY:Math.random()<.5?MG:'#7a10a0';g.globalAlpha=clamp(1.1-d,0,1)*rand(.5,1);g.fillRect(x*8,y*8,7,7);}g.globalAlpha=1;},false);
const serverTex=G.tex(128,256,(g,w,h)=>{g.fillStyle='#08070e';g.fillRect(0,0,w,h);for(let y=10;y<h-10;y+=22){g.fillStyle='#14111e';g.fillRect(10,y,108,16);
  for(let i=0;i<5;i++){g.fillStyle=Math.random()<.5?MG:Math.random()<.6?CY:'#2a2238';g.fillRect(16+i*10,y+5,5,5);}g.fillStyle='#3a2a5a';g.fillRect(74,y+7,38,2);}},false);
function holoTex(text,col,col2,clean){return G.tex(512,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=clean?'rgba(20,80,90,.35)':'rgba(70,0,60,.35)';g.fillRect(0,0,w,h);
  g.strokeStyle=col;g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);g.font='bold 58px Consolas, Courier New, monospace';g.textAlign='center';g.textBaseline='middle';
  if(!clean){g.fillStyle=col2;g.fillText(text,w/2-5,h/2+2);}g.fillStyle=col;g.fillText(text,w/2,h/2);
  g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=6)g.fillRect(0,y,w,2);
  if(!clean)for(let i=0;i<6;i++){const y=rand(10,h-20),hh=rand(4,14);g.drawImage(g.canvas,0,y,w,hh,rand(-30,30),y,w,hh);}},false);}

// ---------- materials ----------
const floorM=new THREE.MeshStandardMaterial({map:floorTex,roughness:.22,metalness:.65});
const tileM=new THREE.MeshBasicMaterial({map:tileTex,transparent:true,blending:AB,depthWrite:false,color:0xffffff});
const cubeM=new THREE.MeshStandardMaterial({map:cubeTex,emissiveMap:cubeTex,emissive:0xff40e0,emissiveIntensity:1.1,roughness:.3,metalness:.6});
const crystalM=new THREE.MeshStandardMaterial({color:0x241838,roughness:.15,metalness:.45,emissive:0x8a1a8a,emissiveIntensity:.45,flatShading:true});
const serverM=new THREE.MeshStandardMaterial({map:serverTex,emissiveMap:serverTex,emissive:0xffffff,emissiveIntensity:1.2,roughness:.3,metalness:.6});
const plinthM=new THREE.MeshStandardMaterial({map:floorTex,color:0x8a80b0,roughness:.2,metalness:.7});
const seamGlowM=new THREE.MeshBasicMaterial({color:0xff2ad4});
const cageM=new THREE.MeshStandardMaterial({color:0x2a2238,roughness:.3,metalness:.8,emissive:0xff2ad4,emissiveIntensity:.6});
const keyM=new THREE.MeshStandardMaterial({color:0xffd060,emissive:0xffa820,emissiveIntensity:1.6,roughness:.25,metalness:.9});
const keyGemM=new THREE.MeshBasicMaterial({color:0x8ff6ff});
const glowM=(col,op=.8)=>new THREE.SpriteMaterial({map:T.glow,color:col,transparent:true,blending:AB,depthWrite:false,opacity:op});
// bot materials (shared by every bot; hit flash swaps to FLASH)
const seamA=seamTex('#ff7af0'),seamB=seamTex(CY);
const botM=new THREE.MeshStandardMaterial({map:seamA,emissiveMap:seamA,emissive:0xffffff,emissiveIntensity:1,roughness:.16,metalness:.85});
const bruteM=new THREE.MeshStandardMaterial({map:seamB,emissiveMap:seamB,emissive:0xffffff,emissiveIntensity:1,roughness:.16,metalness:.85});
const shardM=new THREE.MeshStandardMaterial({color:0x120e1c,roughness:.1,metalness:.9,emissive:0x5a0a60,emissiveIntensity:.5,flatShading:true});
const FLASH=new THREE.MeshBasicMaterial({color:0xffffff});
const eyeMat=cols=>new THREE.MeshBasicMaterial({map:eyeTex(cols)});
const EYES={bot:[eyeMat([MG,MG,CY,MG,MG,'',MG,MG]),eyeMat([MG,'',MG,CY,CY,MG,'',MG])],brute:[eyeMat([CY,CY,MG,CY,CY,CY,CY,MG]),eyeMat([CY,'',CY,MG,MG,CY,'',CY])],
  angry:eyeMat([WH,WH,WH,WH,WH,WH,WH,WH])};
const scanM=new THREE.MeshBasicMaterial({map:scanTex,color:0x3ff0ff,transparent:true,opacity:.7,blending:AB,depthWrite:false,side:THREE.DoubleSide});
const bitM=new THREE.MeshBasicMaterial({color:0xff6af0});
const haloM=col=>new THREE.MeshBasicMaterial({map:T.glow,color:col,transparent:true,blending:AB,depthWrite:false,opacity:.9});
const AURA={bot:haloM(0xff60e8),brute:haloM(0x60f4ff)};
const puddleM=new THREE.MeshBasicMaterial({map:puddleTex,transparent:true,blending:AB,depthWrite:false});

// ---------- the sector: floor, glitch tiles, crystals, data cubes, holograms ----------
{const f=mesh(new THREE.PlaneGeometry(X2-X1-1,Z2-Z1-1).rotateX(-Math.PI/2),floorM,false);f.position.set(CX,.015,CZ);root.add(f);}
const TILES=[];for(let x=X1+2;x<X2-1;x+=2)for(let z=Z1+2;z<Z2-1;z+=2){if(Math.hypot(x-CX,z-CZ)<2.6)continue;TILES.push([x,z,Math.hypot(x-CX,z-CZ)]);}
const tiles=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.84,1.84).rotateX(-Math.PI/2),tileM,TILES.length);
{const m4=new THREE.Matrix4();TILES.forEach(([x,z],i)=>{m4.makeTranslation(x,.03,z);tiles.setMatrixAt(i,m4);tiles.setColorAt(i,new THREE.Color(0));});tiles.frustumCulled=false;root.add(tiles);}
const _col=new THREE.Color();
const COR_COLS=[0xff2ad4,0x9a18c8,0x3ff0ff,0xff2ad4];
function glitchTile(i,calm){
  if(calm){const t=TILES[i];_col.setHex(((t[0]+t[1])/2)%4===0?0x2fb8c8:0x6a58c8).multiplyScalar(.18+.12*Math.sin(t[2]*.9));}
  else if(Math.random()<.55)_col.setHex(0);else _col.setHex(COR_COLS[Math.floor(Math.random()*4)]).multiplyScalar(rand(.15,.62));
  tiles.setColorAt(i,_col);}
// crystal spikes along the rim (not on the entrance sides near the SE corner)
const crysGeo=new THREE.ConeGeometry(.55,3.2,5);
for(const [x,z,s,tx,tz] of [[527,-56,1.3,.2,.1],[528.5,-55.2,.8,-.15,.2],[526.8,-53.6,.6,.25,0],[532,-56.8,.7,0,.2],[563,-56.4,1.2,-.2,.15],[561.4,-56.9,.7,.1,.25],[563.4,-54.5,.6,-.25,0],
  [526.6,-24,1.1,.2,-.15],[528.4,-23.3,.6,.1,-.25],[526.5,-40,.9,.25,0],[526.3,-38.4,.55,.15,.2],[545,-57,1,0,.2],[547,-56.8,.6,-.2,.2]]){
  const m=mesh(crysGeo,crystalM);m.position.set(x,1.6*s-.1,z);m.scale.set(s,s,s);m.rotation.set(tz,rand(0,6),-tx);root.add(m);
  G.box(x-.45*s,0,z-.45*s,x+.45*s,2.6*s,z+.45*s,null);}
// floating broken data cubes
const CUBES=[];for(let i=0;i<30;i++){const a=rand(0,6.28),rr=rand(4,19);CUBES.push({x:clamp(CX+Math.cos(a)*rr,X1+1,X2-1),z:clamp(CZ+Math.sin(a)*rr*.9,Z1+1,Z2-1),y:rand(2.4,8),s:rand(.25,1),sx:rand(.6,1.4),ph:rand(0,6),rs:rand(-1.5,1.5)});}
const cubes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),cubeM,CUBES.length);cubes.frustumCulled=false;root.add(cubes);
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3();
function updateCubes(t,calm){CUBES.forEach((q,i)=>{const sp=calm?.35:1;const gl=!calm&&Math.sin(t*7+q.ph*9)>.97;
  _p.set(q.x+(gl?rand(-.3,.3):0),q.y+Math.sin(t*.8*sp+q.ph)*.4,q.z);_e.set(t*q.rs*sp+q.ph,t*q.rs*.7*sp,q.ph);_q.setFromEuler(_e);_s.set(q.s*q.sx,q.s,q.s/q.sx);_m4.compose(_p,_q,_s);cubes.setMatrixAt(i,_m4);});cubes.instanceMatrix.needsUpdate=true;}
// error-text holograms on little emitters around the rim
const HOLO=[['ERR 0xB0L7','SYSTEM OK',527.6,-30],['DATA CORRUPT','DATA RESTORED',527.6,-46],['404: HOPE?','HOPE FOUND :)',533,-56.2],['SEGFAULT ://','ALL CLEAN',553,-56.2],['NULL BOLT EXC.','BOLT = OK',562.4,-49],['D@T4 L0ST','THANK YOU!',537,-24.2]];
const emitGeo=new THREE.CylinderGeometry(.35,.45,.35,6),emitRing=new THREE.TorusGeometry(.33,.04,4,6).rotateX(Math.PI/2),holoGeo=new THREE.PlaneGeometry(2.6,.82);
const holos=HOLO.map(([t1,t2,x,z])=>{const e=mesh(emitGeo,crystalM);e.position.set(x,.17,z);root.add(e);const r=new THREE.Mesh(emitRing,seamGlowM);r.position.set(x,.36,z);root.add(r);
  const ta=holoTex(t1,MG,CY,false),tb=holoTex(t2,'#8ff6ff','#8ff6ff',true);const m=new THREE.MeshBasicMaterial({map:ta,transparent:true,blending:AB,depthWrite:false,side:THREE.DoubleSide,opacity:.9});
  const h=new THREE.Mesh(holoGeo,m);h.position.set(x,2.05,z);h.rotation.y=Math.atan2(CX-x,CZ-z);root.add(h);G.box(x-.4,0,z-.4,x+.4,.4,z+.4,null);return {h,m,ta,tb,x,ring:r};});

// ---------- the server shrine with the caged Gate Key ----------
{const p=mesh(new THREE.CylinderGeometry(2.1,2.35,.45,6),plinthM);p.position.set(CX,.22,CZ);root.add(p);
  const r=new THREE.Mesh(new THREE.TorusGeometry(2.0,.05,4,6).rotateX(Math.PI/2),seamGlowM);r.position.set(CX,.47,CZ);root.add(r);
  const sg=new THREE.BoxGeometry(.55,2.5,.3);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6,brk=i===1||i===4;const m=mesh(sg,serverM);m.position.set(CX+Math.cos(a)*1.62,.45+(brk?.85:1.25),CZ+Math.sin(a)*1.62);m.rotation.y=-a+Math.PI/2;
    if(brk){m.scale.y=.68;m.rotation.z=i===1?.16:-.12;const chunk=mesh(new THREE.BoxGeometry(.55,.5,.3),serverM);chunk.position.set(m.position.x,3.5,m.position.z);chunk.rotation.set(.3,-a,.4);root.add(chunk);}
    root.add(m);}
  G.box(CX-1.95,0,CZ-1.95,CX+1.95,2.7,CZ+1.95,null);}
// cage: bars anchored at the bottom so it can retract into the plinth
const cage=new THREE.Group();cage.position.set(CX,.45,CZ);root.add(cage);
{const bg=new THREE.CylinderGeometry(.035,.035,2.1,5).translate(0,1.05,0);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const b=mesh(bg,cageM,false);b.position.set(Math.cos(a)*.78,0,Math.sin(a)*.78);cage.add(b);}
  const top=new THREE.Mesh(new THREE.TorusGeometry(.78,.05,4,10).rotateX(Math.PI/2),cageM);top.position.y=2.1;cage.add(top);
  const cap=mesh(new THREE.ConeGeometry(.85,.45,10),cageM,false);cap.position.y=2.32;cage.add(cap);}
// the Gate Key: a ring bow with a clock face, a shaft and stepped teeth
const key=new THREE.Group();
{const bow=mesh(new THREE.TorusGeometry(.2,.055,8,20),keyM,false);bow.position.y=.33;key.add(bow);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.15,16),keyGemM);face.position.y=.33;key.add(face);const face2=face.clone();face2.rotation.y=Math.PI;key.add(face2);
  for(const [l,a] of [[.11,0],[.08,1.9]]){const hand=new THREE.Mesh(new THREE.BoxGeometry(.025,l,.03),keyM);hand.geometry.translate(0,l/2,0);hand.position.y=.33;hand.rotation.z=a;key.add(hand);}
  const sh=mesh(new THREE.BoxGeometry(.07,.55,.07),keyM,false);sh.position.y=-.08;key.add(sh);
  for(const [y,w] of [[-.28,.2],[-.17,.14]]){const t=mesh(new THREE.BoxGeometry(w,.07,.07),keyM,false);t.position.set(w/2,y,0);key.add(t);}
  const gl=new THREE.Sprite(glowM(0xffc040,.9));gl.scale.setScalar(1.5);key.add(gl);key.userData.glow=gl;}
key.position.set(CX,1.5,CZ);key.scale.setScalar(1.3);root.add(key);
const shrineGlow=new THREE.Sprite(glowM(0xff2ad4,.55));shrineGlow.scale.set(4,7,1);shrineGlow.position.set(CX,3.2,CZ);root.add(shrineGlow);
const light=new THREE.PointLight(0xff2ad4,3,24,1.6);light.position.set(CX,3.6,CZ);root.add(light);

// ---------- throwable data blocks (re-skinned crates) ----------
const blockM=()=>new THREE.MeshStandardMaterial({map:cubeTex,emissiveMap:cubeTex,emissive:0x40e0ff,emissiveIntensity:.9,roughness:.3,metalness:.6});
const blockGeo=new THREE.BoxGeometry(.9,.9,.9);G.PROPNAME.datablock='data block';
const blocks=[[537,-33],[553,-31],[536,-47],[555,-48],[545,-29.5],[531,-40],[559,-40],[545,-51]].map(([x,z])=>{const p=G.addProp('datablock',x,0,z);const m=blockM();
  p.obj.geometry=blockGeo;p.obj.material=m;p.mats=[m];p.r=.45;p.h=.9;p.box.min.set(x-.45,0,z-.45);p.box.max.set(x+.45,.9,z+.45);p.obj.position.y=.45;adopt(p.obj);return p;});

// ---------- sign ----------
G.makeSign(559.6,0,-27.6,Math.PI/4,'CORRUPTED SECTOR',()=>c.state==='done'?
  ['CORRUPTED SECTOR — status: SPARKLY CLEAN.','You purged every Corrupt Data Bot and got the Gate Key. Take it to the big gate by the plaza!']:
  ['WARNING: CORRUPTED SECTOR. Corrupt Data Bots have locked the GATE KEY inside the server shrine.','Step inside to fight them: they come in 3 waves. Punch them (3 hits) or throw the glowing data blocks (right-click).',
   'They melt into the floor and pop up next to you — watch for glowing puddles! When their eyes flash white, they are about to POUNCE: step aside.','The big Corrupt Brutes shrug off punches. Throw blocks at them!'],'#3a1050');
adopt(G.scene.children[G.scene.children.length-1]);

// ================= CORRUPT DATA BOTS =================
const BG={body:new THREE.CylinderGeometry(.36,.22,.64,4,1).rotateY(Math.PI/4).rotateX(Math.PI/2).scale(1,.62,1),head:new THREE.BoxGeometry(.44,.2,.15),eyes:new THREE.PlaneGeometry(.38,.14),
  shard:new THREE.ConeGeometry(.075,.34,4),leg:new THREE.ConeGeometry(.05,.52,3).rotateX(Math.PI).translate(0,-.26,0),
  claw:new THREE.ConeGeometry(.055,.5,3).rotateX(Math.PI/2).translate(0,0,.25),plate:new THREE.BoxGeometry(.28,.1,.34),
  bit:new THREE.BoxGeometry(.055,.055,.055),scan:new THREE.PlaneGeometry(.8,.86).rotateX(-Math.PI/2),puddle:new THREE.CircleGeometry(.95,20).rotateX(-Math.PI/2),aura:new THREE.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2)};
const bots=[];
function makeBot(brute){
  const S=brute?1.8:1.15,bm=brute?bruteM:botM;
  const g=new THREE.Group(),rt=new THREE.Group();g.add(rt);const parts=[];const P=(geo,m,par,x,y,z,cast=true)=>{const o=mesh(geo,m,cast);o.position.set(x,y,z);par.add(o);if(m===bm||m===shardM)parts.push([o,m]);return o;};
  const body=P(BG.body,bm,rt,0,.56,-.02);body.rotation.x=.32;
  const head=P(BG.head,bm,rt,0,.62,.36,false);head.rotation.x=.28;
  const eyes=new THREE.Mesh(BG.eyes,EYES[brute?'brute':'bot'][0]);eyes.position.z=.081;head.add(eyes);
  for(const [x,y,z,rx,rz] of [[0,.8,-.02,-.5,.1],[.05,.75,-.2,-.7,-.15],[-.04,.68,-.34,-.9,.2]]){const s=P(BG.shard,shardM,rt,x,y,z,false);s.rotation.set(rx,0,rz);}
  if(brute)for(const sx of [-1,1]){const pl=P(BG.plate,bm,rt,sx*.3,.74,.1,false);pl.rotation.z=sx*-.4;const s=P(BG.shard,shardM,rt,sx*.34,.86,.02,false);s.rotation.z=sx*-.7;s.scale.setScalar(1.4);}
  const legs=[];for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const l=P(BG.leg,bm,rt,sx*.2,.46,sz*.17-.02,false);l.userData.b=[sx*.55,sz*-.35];legs.push(l);}
  const claws=[];for(const sx of [1,-1]){const a=new THREE.Group();a.position.set(sx*.27,.6,.22);rt.add(a);const cl=P(BG.claw,shardM,a,0,0,0,false);cl.rotation.y=sx*-.12;claws.push(a);}
  const bits=[0,1,2].map(()=>{const b=new THREE.Mesh(BG.bit,bitM);rt.add(b);return b;});
  const scan=new THREE.Mesh(BG.scan,scanM);rt.add(scan);
  const aura=new THREE.Mesh(BG.aura,brute?AURA.brute:AURA.bot);aura.position.y=.03;g.add(aura); // ground halo: easy to spot on the busy floor
  g.scale.setScalar(S);g.visible=false;root.add(g);
  const pud=new THREE.Mesh(BG.puddle,puddleM);pud.visible=false;pud.scale.setScalar(S);root.add(pud);
  const bar=G.hpBar();adopt(bar.bg);adopt(bar.fg);
  const e={type:'databot',brute,region:'afterlight',g,root:rt,parts,eyes,legs,claws,bits,scan,pud,bm,S,mats:[bm],pos:new V3(CX,0,CZ),vel:new V3(),ext:new V3(),
    r:.42*S,h:.95*S,hp:3,maxHp:3,lastHp:3,stun:0,flash:0,dead:true,dormant:false,away:!here(),facing:0,walk:0,bar,st:'off',t:0,
    attackCd:0,blinkCd:0,sinkCd:0,seed:rand(0,9),dur:0,tgt:new V3(),glT:0,flashed:false,ai:botAI,onKill:botKill};
  bots.push(e);return e;} // joins G.enemies on first use (the title screen runs the factory animator on every enemy)
for(let i=0;i<10;i++)makeBot(false);for(let i=0;i<2;i++)makeBot(true);

function pickSpot(out,near,minD,maxD){
  for(let k=0;k<30;k++){let x,z;if(near){const a=rand(0,6.28),d=rand(minD,maxD);x=player.pos.x+Math.cos(a)*d;z=player.pos.z+Math.sin(a)*d;}else{x=rand(BB.x1,BB.x2);z=rand(BB.z1,BB.z2);}
    x=clamp(x,BB.x1,BB.x2);z=clamp(z,BB.z1,BB.z2);if(Math.hypot(x-CX,z-CZ)<SHRINE_R+.4)continue;const dp=Math.hypot(x-player.pos.x,z-player.pos.z);if(dp<minD-.3||(!near&&dp>maxD))continue;
    let ok=true;for(const o of bots)if(!o.dead&&o.st!=='off'&&Math.hypot(o.tgt.x-x,o.tgt.z-z)<1.2){ok=false;break;}if(!ok&&k<25)continue;return out.set(x,0,z);}
  return out.set(clamp(player.pos.x+3,BB.x1,BB.x2),0,clamp(player.pos.z-3,BB.z1,BB.z2));}
function activate(e,delay){
  if(!G.enemies.includes(e))G.enemies.push(e);e.dead=false;e.away=!here();e.hp=e.maxHp=e.lastHp=e.brute?10:3;e.stun=0;e.flash=0;e.vel.set(0,0,0);e.attackCd=rand(1.2,2.2);e.blinkCd=rand(2,4);e.sinkCd=rand(5,8);
  pickSpot(e.tgt,false,6,40);e.pos.copy(e.tgt);e.pos.y=-1;e.st='under';e.t=-delay;e.dur=.75;e.dormant=true;e.g.visible=false;e.g.scale.setScalar(e.S);e.facing=Math.atan2(player.pos.x-e.pos.x,player.pos.z-e.pos.z);}
function despawn(e){e.dead=true;e.st='off';e.g.visible=false;e.pud.visible=false;e.bar.bg.visible=e.bar.fg.visible=false;e.dormant=false;}
function setFlash(e,on){if(e.flashed===on)return;e.flashed=on;for(const [o,m] of e.parts)o.material=on?FLASH:m;}
function attackers(){let n=0;for(const o of bots)if(!o.dead&&(o.st==='windup'||o.st==='pounce'))n++;return n;}
let toldBrute=false;
function onHurt(e,d){
  if(e.st==='windup'||e.st==='pounce'){e.st='stalk';e.attackCd=rand(.7,1.2);}
  glitchSfx(.8);sparks(new V3(e.pos.x,e.pos.y+e.h*.6,e.pos.z),10,Math.random()<.5?0xff2ad4:0x3ff0ff,6);
  if(e.brute){if(d<3){e.stun=Math.min(e.stun,.12);e.vel.multiplyScalar(.25);if(!toldBrute){toldBrute=true;toast('Corrupt Brutes shrug off punches — throw a data block at it! (Right-click)','warn');}}
    else{e.hp-=2;e.lastHp=e.hp;toast('SHATTER!','good');G.shake=Math.max(G.shake,.4);if(e.hp<=0)G.killEnemy(e,{x:e.vel.x,z:e.vel.z});}}
}
function botAI(e,dt){
  e.t+=dt;e.flash-=dt;e.stun-=dt;e.attackCd-=dt;e.blinkCd-=dt;e.sinkCd-=dt;e.glT-=dt;
  if(e.hp<e.lastHp){const d=e.lastHp-e.hp;e.lastHp=e.hp;onHurt(e,d);if(e.dead)return;}
  const pp=player.pos,tx=pp.x-e.pos.x,tz=pp.z-e.pos.z,dist=Math.hypot(tx,tz)||1e-3,dy=pp.y-e.pos.y,ux=tx/dist,uz=tz/dist;
  let mx=0,mz=0,face=true,crouch=0,clawUp=0,angry=false,sc=1;
  switch(e.st){
    case 'under':{e.dormant=true;e.g.visible=false;const warn=Math.max(0,e.t-(e.dur-.6))/.6;e.pud.visible=warn>0;
      if(warn>0){e.pud.position.set(e.tgt.x,.05,e.tgt.z);e.pud.scale.setScalar(e.S*(.3+.7*warn));e.pud.rotation.y+=dt*2;if(Math.random()<.25)sparks(new V3(e.tgt.x+rand(-.4,.4),.1,e.tgt.z+rand(-.4,.4)),1,0xff2ad4,2);}
      if(e.t>=e.dur){e.st='emerge';e.t=0;e.pos.set(e.tgt.x,0,e.tgt.z);e.vel.set(0,0,0);e.g.visible=true;e.facing=Math.atan2(tx,tz);glitchSfx(vol(e.pos));}
      return;}
    case 'emerge':{const k=Math.min(1,e.t/.5);e.dormant=k<.5;sc=.05+.95*k;e.pud.scale.setScalar(e.S*(1-k*.8));e.pud.visible=k<1;face=true;if(k>=1){e.st='stalk';e.t=0;}break;}
    case 'sink':case 'leave':{const k=Math.min(1,e.t/.45);sc=1-k;e.dormant=k>.4;e.pud.visible=true;e.pud.position.set(e.pos.x,.05,e.pos.z);e.pud.scale.setScalar(e.S*(.3+k*.7));face=false;
      if(k>=1){if(e.st==='leave'){despawn(e);return;}e.st='under';e.t=0;e.dur=rand(.9,1.4);pickSpot(e.tgt,true,2.6,4.5);e.pud.visible=false;}break;}
    case 'stalk':{
      if(e.stun<=0&&!player.dead){const want=e.brute?1.4:1.25;const sp=(e.brute?2.3:3.1)*(dist>7?1.25:1);
        const side=Math.sin(e.t*1.6+e.seed)*(dist>2.5?.7:.25),fwd=dist>want?1:dist<want-.4?-.6:0;
        mx=(ux*fwd-uz*side)*sp;mz=(uz*fwd+ux*side)*sp;
        if(dist<(e.brute?3.4:3.1)&&e.attackCd<=0&&Math.abs(dy)<1.6&&attackers()<3){e.st='windup';e.t=0;tone(e.brute?160:320,e.brute?.8:.5,'sawtooth',.07*vol(e.pos),e.brute?520:1100);}
        else if(e.blinkCd<=0&&dist>2.4){e.blinkCd=rand(2.5,5);blink(e);}
        else if(e.sinkCd<=0&&dist>9&&!e.brute){e.st='sink';e.t=0;glitchSfx(vol(e.pos)*.7);}}
      break;}
    case 'windup':{const W=e.brute?.85:.55,k=e.t/W;crouch=k;clawUp=k;angry=Math.sin(e.t*40)>-.3;
      if(e.t>=W){e.t=0;
        if(e.brute){e.st='recover';G.shockwave(new V3(e.pos.x,0,e.pos.z),3,0xff2ad4);sfx.slam(vol(e.pos));G.shake=Math.max(G.shake,.35*vol(e.pos,15));for(let i=0;i<3;i++)puff(new V3(e.pos.x+rand(-1,1),.1,e.pos.z+rand(-1,1)),2,0x5a2a7a,1.2);
          if(dist<2.9&&Math.abs(dy)<1.2)G.hurtPlayer(18,ux,uz,9);}
        else{e.st='pounce';e.hitDone=false;const hs=clamp(dist/.42,4,9);e.vel.set(ux*hs,5.2,uz*hs);noise(.15,.15*vol(e.pos),1800,'bandpass');}}
      break;}
    case 'pounce':{face=false;clawUp=1;angry=true;crouch=-.3;
      if(!e.hitDone&&dist<e.r+player.r+.4&&Math.abs(dy+.2)<1.1){e.hitDone=true;G.hurtPlayer(12,ux,uz,7);}
      if(e.t>.12&&e.pos.y<=0&&e.vel.y<=0){e.st='recover';e.t=0;e.vel.x*=.3;e.vel.z*=.3;}break;}
    case 'recover':{crouch=.15;face=false;if(e.t>(e.brute?.9:.75)){e.attackCd=rand(1,2.2);e.t=0;e.st=(!e.brute&&Math.random()<.35)?'sink':'stalk';if(e.st==='sink')glitchSfx(vol(e.pos)*.6);}break;}
  }
  // movement + physics (zone floor is flat at y=0)
  if(e.stun>0){mx=mz=0;}
  const air=e.pos.y>0||e.vel.y>0;
  e.pos.x+=(mx+e.vel.x)*dt;e.pos.z+=(mz+e.vel.z)*dt;e.pos.y+=e.vel.y*dt;
  if(air)e.vel.y-=25*dt;if(e.pos.y<=0&&e.st!=='under'){e.pos.y=0;if(e.vel.y<0)e.vel.y=0;}
  if(!air||e.st!=='pounce'){const f=Math.exp(-7*dt);e.vel.x*=f;e.vel.z*=f;}
  e.pos.x=clamp(e.pos.x,BB.x1,BB.x2);e.pos.z=clamp(e.pos.z,BB.z1,BB.z2);
  {const sx=e.pos.x-CX,sz=e.pos.z-CZ,sd=Math.hypot(sx,sz),m=SHRINE_R+e.r*.5;if(sd<m&&sd>1e-3){e.pos.x=CX+sx/sd*m;e.pos.z=CZ+sz/sd*m;}}
  if(face&&dist>.2){let d=Math.atan2(tx,tz)-e.facing;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;e.facing+=d*Math.min(1,dt*(e.st==='windup'?12:7));}
  pose(e,dt,Math.hypot(mx,mz),crouch,clawUp,angry,sc);
}
function blink(e){const s=Math.random()<.5?-1:1,f=e.facing;sparks(new V3(e.pos.x,e.pos.y+.5*e.S,e.pos.z),8,0xff2ad4,4);
  e.pos.x+=Math.cos(f)*s*1.5;e.pos.z-=Math.sin(f)*s*1.5;e.glT=.09;glitchSfx(vol(e.pos)*.6);}
function pose(e,dt,sp,crouch,clawUp,angry,sc){
  const t=G.time;e.walk+=dt*(sp>.3?sp*5:1.5);
  e.g.position.set(e.pos.x,e.pos.y,e.pos.z);e.g.rotation.y=e.facing;
  const gl=e.glT>0||Math.sin(t*5.3+e.seed*7)>.985; // glitch flicker
  e.g.visible=e.glT>0?Math.random()<.4:true;
  e.g.scale.set(e.S*(gl?1.18:1),e.S*Math.max(.02,sc),e.S*(gl?.86:1));
  e.root.position.set(gl?rand(-.07,.07):0,(1-sc)*-.4+Math.abs(Math.sin(e.walk))*.04-crouch*.12,crouch*-.08);
  e.root.rotation.x=-crouch*.25;
  e.legs.forEach((l,i)=>{const [bz,bx]=l.userData.b;l.rotation.z=bz+(gl?rand(-.2,.2):0);l.rotation.x=bx+Math.sin(e.walk*2+i*1.7)*(sp>.3?.45:.08)+crouch*(i<2?-.3:.3);});
  e.claws.forEach((a,i)=>{a.rotation.x=lerp(.35+Math.sin(e.walk*2+i*3)*.12,-1.25,clawUp);a.rotation.y=(i?-1:1)*lerp(.1,.45,clawUp);});
  e.bits.forEach((b,i)=>{const a=t*2.4+i*2.09+e.seed;b.position.set(Math.cos(a)*.32,1.0+Math.sin(t*3+i)*.08,-.12+Math.sin(a)*.25);b.rotation.set(a,a*1.3,0);});
  e.scan.position.y=.08+((t*.9+e.seed)%1)*.95;
  const em=EYES[e.brute?'brute':'bot'];e.eyes.material=angry?EYES.angry:(gl||Math.sin(t*2.1+e.seed)>.93)?em[1]:em[0];
  setFlash(e,e.flash>0);
  // hp bar (camera-facing, like the factory bots)
  const show=e.hp<e.maxHp&&!e.dormant&&sc>.5;e.bar.bg.visible=e.bar.fg.visible=show;
  if(show){const top=_p.set(e.pos.x,e.pos.y+e.h+.35,e.pos.z);e.bar.bg.position.copy(top);const me=G.camera.matrixWorld.elements,w=e.brute?1.2:.8;
    e.bar.bg.scale.set(w+.06,.13,1);e.bar.fg.scale.set(w*Math.max(0,e.hp)/e.maxHp,.08,1);e.bar.fg.position.copy(top).addScaledVector(_s.set(me[0],0,me[2]).normalize(),-w/2);}
}
function botKill(e,dir){
  const cp=new V3(e.pos.x,e.pos.y+e.h*.5,e.pos.z);
  sparks(cp,22,0xff2ad4,8);sparks(cp,14,0x3ff0ff,7);puff(cp,e.brute?12:7,0x3a1a5a,e.brute?1.6:1);G.spawnDebris(cp,e.brute?10:6,[shardM,e.bm,cubeM]);
  sfx.boom();[880,660,440,220].forEach((f,i)=>tone(f*(e.brute?.6:1),.07,'square',.05*vol(e.pos),null,i*.05));G.shake=Math.max(G.shake,e.brute?.5:.25);
  despawn(e);e.dead=true;
  const n=e.brute?4:1;for(let i=0;i<n;i++){const a=rand(0,6.28);adopt(G.addPickup(i%2?'nut':'bolt',e.pos.x,.3,e.pos.z,new V3(Math.cos(a)*rand(1.2,3),rand(5,7),Math.sin(a)*rand(1.2,3))).m);}
  if(e.brute)toast('CORRUPT BRUTE DELETED!','good');
}

// ================= WAVES =================
const WAVES=[{n:4,b:0},{n:6,b:0},{n:6,b:2}];
const S={phase:'idle',wave:0,t:0,cor:1,told:false,wipe:-1,keyT:0};
const live=()=>bots.filter(e=>!e.dead);
function progress(){
  if(c.state==='done')return;
  if(S.phase==='keyfree'){c.setProgress('Grab the Gate Key!');return;}
  if(S.phase==='cleanse'){c.setProgress('Sector purged!');return;}
  if(S.phase==='fight'||S.phase==='intro'){c.setProgress(`Wave ${S.wave+1}/3 · ${S.phase==='intro'?WAVES[S.wave].n+WAVES[S.wave].b:live().length} left`);return;}
  if(S.phase==='between'){c.setProgress(`Wave ${S.wave+1}/3 next…`);return;}
  c.setProgress(c.state==='active'?`Wave ${S.wave+1}/3 — step into the sector`:'');}
function startWave(){const W=WAVES[S.wave];let i=0;
  for(const e of bots.filter(b=>!b.brute&&b.dead).slice(0,W.n))activate(e,(i++)*.3);
  for(const e of bots.filter(b=>b.brute&&b.dead).slice(0,W.b))activate(e,.6+(i++)*.3);
  S.phase='fight';tone(110,.6,'sawtooth',.08,55);}
function retreat(why){
  for(const e of live()){if(e.st==='under'||e.st==='off')despawn(e);else{e.st='leave';e.t=0;}}
  S.phase='idle';S.t=0;if(why)toast(why,'warn');}
function cleanse(){S.phase='cleanse';S.t=0;S.wipe=0;G.setFlag('databotsCleared',true);
  toast('SECTOR PURGED! The corruption is washing away…','gold');sfx.win();
  for(let i=0;i<7;i++){const a=i/7*6.28;adopt(G.addPickup(i===0?'chip':'bolt',KEY_SPOT.x,.3,KEY_SPOT.z,new V3(Math.cos(a)*2.4,7,Math.sin(a)*2.4)).m);}}
function applyCalm(k){ // k: 1 corrupt .. 0 clean
  crystalM.emissive.setHex(k>.5?0x8a1a8a:0x2a8aa0);crystalM.emissiveIntensity=lerp(.3,.45,k);
  cubeM.emissive.setHex(k>.5?0xff40e0:0x4fd8ff);seamGlowM.color.setHex(k>.5?0xff2ad4:0x6ff0ff);
  light.color.setHex(k>.5?0xff2ad4:0xffd27a);shrineGlow.material.color.setHex(k>.5?0xff2ad4:0xffd27a);serverM.emissive.setHex(k>.5?0xffffff:0x7fdfe0);
  for(const h of holos){h.m.map=k>.5?h.ta:h.tb;h.m.opacity=.9;}}
function buildDone(){S.phase='done';S.cor=0;applyCalm(0);for(let i=0;i<TILES.length;i++)glitchTile(i,true);tiles.instanceColor.needsUpdate=true;
  cage.scale.y=.02;cage.visible=false;key.visible=false;shrineGlow.scale.set(3,4,1);shrineGlow.material.opacity=.35;light.intensity=1.6;G.setFlag('gateKey',true);}
function freeKeyState(){S.phase='keyfree';S.cor=0;applyCalm(0);for(let i=0;i<TILES.length;i++)glitchTile(i,true);tiles.instanceColor.needsUpdate=true;cage.scale.y=.02;cage.visible=false;key.position.copy(KEY_SPOT);}
for(let i=0;i<TILES.length;i++)glitchTile(i,false);tiles.instanceColor.needsUpdate=true;
if(c.state==='done')buildDone();else if(G.getFlag('databotsCleared'))freeKeyState();

let tileT=0,propT=0;
G.onTick(dt=>{
  const inR=here();for(const e of bots)e.away=!inR;
  if(!inR)return;
  for(const e of bots)if(!e.dead&&e.dormant)botAI(e,dt); // the engine skips dormant enemies (submerged bots), so drive those here
  const t=G.time,P=player.pos;
  if(Math.abs(P.x-CX)>110||Math.abs(P.z-CZ)>110)return; // far side of Afterlight: nothing to animate
  // --- ambience ---
  updateCubes(t,S.cor<.5);
  tileT-=dt;if(tileT<=0){tileT=.07;
    if(S.phase==='cleanse'){for(let i=0;i<TILES.length;i++){if(TILES[i][2]<S.wipe)glitchTile(i,true);else if(Math.random()<.15)glitchTile(i,false);}}
    else if(S.cor>.5){for(let k=0;k<28;k++)glitchTile(Math.floor(Math.random()*TILES.length),false);}
    tiles.instanceColor.needsUpdate=true;}
  if(S.cor<.5)tileM.color.setScalar(.85+.15*Math.sin(t*1.3));
  for(const h of holos){if(S.cor>.5){const gl=Math.random()<.04;h.m.opacity=gl?rand(.2,.6):.85+.1*Math.sin(t*9+h.x);h.h.position.y=2.05+(gl?rand(-.06,.06):0);h.m.map.offset.x=gl?rand(-.04,.04):0;}
    else{h.m.opacity=.8+.1*Math.sin(t*2+h.x);h.h.position.y=2.05+Math.sin(t*1.2+h.x)*.05;h.m.map.offset.x=0;}}
  light.intensity=S.phase==='done'?1.6:S.cor>.5?2.6+Math.sin(t*13)*.3*(Math.random()<.1?3:1):2.4;
  if(key.visible){key.rotation.y+=dt*1.6;
    if(S.phase==='keyfree'){key.position.y=KEY_SPOT.y+Math.sin(t*2.2)*.15;key.userData.glow.material.opacity=.7+.3*Math.sin(t*4);}
    else if(S.phase!=='cleanse')key.position.y=1.5+Math.sin(t*1.5)*.08;}
  // data blocks: restore their glow after a throw; bring strays back
  propT-=dt;if(propT<=0){propT=.5;for(const p of blocks){const m=p.mats[0];if(!p.held&&m.emissiveIntensity===0){m.emissive.setHex(0x40e0ff);m.emissiveIntensity=.9;}
    if(!p.held&&!inRect(OUT,p.pos.x,p.pos.z)&&p.sleep&&Math.hypot(p.pos.x-P.x,p.pos.z-P.z)>12){p.pos.copy(p.home);p.vel.set(0,0,0);p.sleep=false;puff(new V3(p.home.x,.5,p.home.z),5,0x5a3a9a,.8);}}}
  // --- mission flow ---
  if(S.phase==='done')return;
  const inside=inRect(IN,P.x,P.z)&&Math.abs(P.y)<3,outside=!inRect(OUT,P.x,P.z);
  S.t+=dt;
  if(S.phase==='idle'){
    if(inside&&!player.dead&&S.t>1){c.start();S.phase='intro';S.t=0;
      toast(`WAVE ${S.wave+1}/3 — ${S.wave===2?'6 Data Bots + 2 Corrupt Brutes!':WAVES[S.wave].n+' Corrupt Data Bots incoming!'}`,'warn');
      if(!S.told){S.told=true;setTimeout(()=>toast('Punch them (3 hits) or throw data blocks. Watch for glowing puddles!',''),1400);}
      glitchSfx(1);}}
  else if(S.phase==='intro'||S.phase==='fight'||S.phase==='between'){
    if(player.dead){retreat('The Data Bots sank back into the floor… step back into the sector to retry wave '+(S.wave+1)+'.');}
    else if(outside){retreat('You left the sector — the Data Bots retreated. Come back to retry wave '+(S.wave+1)+'.');}
    else if(S.phase==='intro'&&S.t>1.2)startWave();
    else if(S.phase==='fight'&&live().length===0){S.wave++;S.t=0;
      if(S.wave>=WAVES.length)cleanse();else{S.phase='between';toast(`Wave ${S.wave}/3 cleared!`,'good');sfx.chip();}}
    else if(S.phase==='between'&&S.t>2.6){S.phase='intro';S.t=0;toast(`WAVE ${S.wave+1}/3 — ${S.wave===2?'6 Data Bots + 2 Corrupt Brutes!':WAVES[S.wave].n+' Corrupt Data Bots incoming!'}`,'warn');glitchSfx(1);}}
  else if(S.phase==='cleanse'){
    S.wipe=S.t*11;S.cor=Math.max(0,1-S.t/2.4);if(S.t>1.2&&crystalM.emissive.getHex()!==0x2a8aa0)applyCalm(0);
    const k=clamp((S.t-1)/1.2,0,1);cage.scale.y=Math.max(.02,1-k);if(k>=1)cage.visible=false;
    if(S.t>1&&S.t<2.2&&Math.random()<.3)sparks(new V3(CX+rand(-.8,.8),.6,CZ+rand(-.8,.8)),2,0xffd27a,4);
    const kk=clamp((S.t-2)/1.6,0,1);// key rises out of the shrine, then drifts to the front
    if(S.t>=2){const up=Math.sin(Math.min(1,kk)*Math.PI)*2.4;key.position.set(lerp(CX,KEY_SPOT.x,kk),lerp(1.5,KEY_SPOT.y,kk)+up,lerp(CZ,KEY_SPOT.z,kk));}
    if(S.t>2&&!S.keyT){S.keyT=1;toast('The cage is open! Grab the GATE KEY!','gold');tone(523,.3,'triangle',.08);tone(784,.4,'triangle',.08,null,.15);G.shockwave(new V3(CX,.1,CZ),5,0xffd27a);}
    if(kk>=1){S.phase='keyfree';S.wipe=99;for(let i=0;i<TILES.length;i++)glitchTile(i,true);tiles.instanceColor.needsUpdate=true;}}
  else if(S.phase==='keyfree'){
    if(!player.dead&&Math.hypot(P.x-key.position.x,P.z-key.position.z)<1.3&&Math.abs(P.y+.7-key.position.y)<1.6){
      S.phase='done';G.setFlag('gateKey',true);sfx.chip();sparks(key.position.clone(),30,0xffd060,7);G.shockwave(new V3(P.x,.1,P.z),4,0xffd060);
      toast('You got the GATE KEY! It opens the great gate by the plaza.','gold');c.complete('Gate key retrieved!');key.visible=false;buildDone();}}
  progress();
});
if(c.state!=='done')progress();
G.databots={S,bots,c,key,KEY_SPOT,startWave,retreat,blocks,zone:{X1,X2,Z1,Z2,CX,CZ}};
