// ================= MAIN MISSION 2: THE SPIRIT CLOCK TOWER (Afterlight) =================
// A tall spirit clock tower on the east side of the Afterlight hub (footprint x 642..668,
// z -55..-29, door on the south side). Its keeper, Tock, floats just inside the door.
// The tower's heart is broken; three repairs, one per floor:
//  (a) F1 (y 7): lift 3 loose COGS (F0 shaft, F1 east, F1 high ledge) into the empty axles of
//      the gear train on the north wall -> the gear train runs and the GEAR WHEEL LIFT (two
//      giant turning gears carrying 4 level platforms) carries you from F1 up to F2.
//  (b) F2 (y 14): carry the fallen PENDULUM WEIGHT to the hook on the pendulum rod, then PUNCH
//      the escapement lever -> the pendulum swings (a hazard you must time) and the hatch at the
//      top of the F2 ladder opens.
//  (c) F3 (y 21, the clock room): PUNCH the hand dial to set the hour the STAR CHART shows
//      (the Lantern Star), then punch the STRIKE lever.
// Then the tower chimes, the four clock faces light up and tick, and a beam of light points
// to the Gate. The Spirit Chute on F3 is a quick way back to the door.
// Saved: c.state 'done' rebuilds the repaired tower; flags clocktower.cogs / clocktower.pendulum
// keep finished sub-repairs across reloads.
const G=window.MLRE;
const {THREE,V3,mat,mesh,boxGeo,colliders,props,setGlow,PROPNAME,addPickup,makeSign,interactables,player,tk,toast,sfx,tone,noise,sparks,puff,shockwave,tex,rand,lerp,clamp,ladders,hurtPlayer}=G;
const REG=G.regions.afterlight,root=REG.root;
const c=G.registerChallenge({id:'clocktower',name:'Repair the Spirit Clock Tower',where:'Spirit Clock Tower',region:'afterlight',kind:'main'});
PROPNAME.cog='spirit cog';PROPNAME.bob='pendulum weight';

// ---------- layout ----------
const X0=645,X1=665,Z0=-53,Z1=-33,TH=.8;               // outer walls
const IX0=X0+TH,IX1=X1-TH,IZ0=Z0+TH,IZ1=Z1-TH;          // interior 645.8..664.2, -52.2..-33.8
const CX=655,CZ=-43,F=[0,7,14,21],CEIL=29,WTOP=31,SL=.4; // floor tops, slab thickness
const DOOR=[653,657],DOORH=4.6;
const SHAFT={x0:651,x1:659,z0:-47,z1:-39};
const FACEY=25.6,FACER=4.1;
const GATE=new V3(600,10.5,-22);

// ---------- materials ----------
const stoneT=tex(128,128,(g,w,h)=>{g.fillStyle='#3b3560';g.fillRect(0,0,w,h);
  for(let r=0;r<4;r++){const off=r%2?w/4:0;for(let k=-1;k<3;k++){const x=off+k*w/2;g.fillStyle=`rgb(${56+((r*7+k*13)%5)*4},${50+((r*3+k*5)%5)*3},${92+((r+k)%3)*6})`;g.fillRect(x+3,r*h/4+3,w/2-6,h/4-6);}}
  g.strokeStyle='rgba(150,130,255,.18)';g.lineWidth=2;for(let r=0;r<=4;r++){g.beginPath();g.moveTo(0,r*h/4);g.lineTo(w,r*h/4);g.stroke();}});
const floorT=tex(256,256,(g,w,h)=>{g.fillStyle='#2c2650';g.fillRect(0,0,w,h);g.strokeStyle='#4a3f86';g.lineWidth=3;
  for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}
  g.strokeStyle='rgba(255,214,120,.35)';g.lineWidth=2;for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(i*64+32,j*64+32,9,0,Math.PI*2);g.stroke();}});
const MS={
  stone:mat({map:stoneT,color:0xffffff,roughness:.85,metalness:.05}),
  stoneD:mat({color:0x29234a,roughness:.9}),
  floor:mat({map:floorT,roughness:.8,metalness:.1}),
  brass:mat({color:0xd8a84e,metalness:.85,roughness:.3,emissive:0x3a2400,emissiveIntensity:.5}),
  brassD:mat({color:0x8c6a30,metalness:.8,roughness:.4}),
  wood:mat({color:0x4a2f45,roughness:.8}),
  glowC:new THREE.MeshBasicMaterial({color:0x7ff3ff}),
  glowG:new THREE.MeshBasicMaterial({color:0xffd27a}),
  glowV:new THREE.MeshBasicMaterial({color:0xb58cff}),
  glass:mat({color:0x8fe6ff,emissive:0x3fb8ff,emissiveIntensity:.9,roughness:.1,metalness:.1,transparent:true,opacity:.75}),
  dark:mat({color:0x15102a,roughness:.7}),
};
const NOSHADOW=new Set([MS.glowC,MS.glowG,MS.glowV,MS.glass]);
const glowSprite=(color,s,op=.6)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:G.T.glow,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:op}));sp.scale.setScalar(s);return sp;};

// ---------- static geometry, merged per material ----------
const SB=new Map(),_m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3();
function sAdd(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,sc=1){
  const g=geo.index?geo.toNonIndexed():geo.clone();
  _m4.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sc,sc,sc));g.applyMatrix4(_m4);
  if(!SB.has(m))SB.set(m,[]);SB.get(m).push(g);
}
function sFlush(){
  for(const [m,list] of SB){let n=0;for(const g of list)n+=g.attributes.position.count;
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
    for(const g of list){const k=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);o+=k;g.dispose();}
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pos,3));bg.setAttribute('normal',new THREE.BufferAttribute(nor,3));bg.setAttribute('uv',new THREE.BufferAttribute(uv,2));bg.computeBoundingSphere();
    const me=mesh(bg,m,!NOSHADOW.has(m));if(NOSHADOW.has(m))me.receiveShadow=false;root.add(me);}
  SB.clear();
}
function col(x1,y1,z1,x2,y2,z2,o={}){const c2=Object.assign({min:new V3(Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2)),max:new V3(Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2))},o);colliders.push(c2);return c2;}
// box: visual (merged) + collider unless o.collide===false
function sBox(x1,y1,z1,x2,y2,z2,m,o={}){
  if(x1>x2)[x1,x2]=[x2,x1];if(y1>y2)[y1,y2]=[y2,y1];if(z1>z2)[z1,z2]=[z2,z1];
  if(m){const g=boxGeo(x2-x1,y2-y1,z2-z1,o.tile??2);g.translate((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);if(!SB.has(m))SB.set(m,[]);SB.get(m).push(g.toNonIndexed());g.dispose();}
  if(o.collide!==false)return col(x1,y1,z1,x2,y2,z2,o.col||{});
}
function sCyl(x1,y1,z1,x2,y2,z2,r,m,seg=10){const a=new V3(x1,y1,z1),b=new V3(x2,y2,z2),len=a.distanceTo(b);const g=new THREE.CylinderGeometry(r,r,len,seg);
  _q.setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize());_m4.compose(a.add(b).multiplyScalar(.5),_q,_s.set(1,1,1));g.applyMatrix4(_m4);if(!SB.has(m))SB.set(m,[]);SB.get(m).push(g.toNonIndexed());g.dispose();}
// railing: thin collider + brass bars
function rail(x1,z1,x2,z2,y,hh=1.05){
  const alongX=Math.abs(z2-z1)<.01;
  if(alongX){col(Math.min(x1,x2),y,z1-.07,Math.max(x1,x2),y+hh,z1+.07,{rail:true});sBox(x1,y+hh-.08,z1-.05,x2,y+hh,z1+.05,MS.brass,{collide:false,tile:1});sBox(x1,y+.5,z1-.03,x2,y+.55,z1+.03,MS.glowC,{collide:false});
    const n=Math.max(1,Math.round(Math.abs(x2-x1)/1.5));for(let i=0;i<=n;i++){const x=lerp(x1,x2,i/n);sBox(x-.04,y,z1-.04,x+.04,y+hh,z1+.04,MS.brassD,{collide:false});}}
  else{col(x1-.07,y,Math.min(z1,z2),x1+.07,y+hh,Math.max(z1,z2),{rail:true});sBox(x1-.05,y+hh-.08,z1,x1+.05,y+hh,z2,MS.brass,{collide:false,tile:1});sBox(x1-.03,y+.5,z1,x1+.03,y+.55,z2,MS.glowC,{collide:false});
    const n=Math.max(1,Math.round(Math.abs(z2-z1)/1.5));for(let i=0;i<=n;i++){const z=lerp(z1,z2,i/n);sBox(x1-.04,y,z-.04,x1+.04,y+hh,z+.04,MS.brassD,{collide:false});}}
}
// floor slab with glowing rim lines on its open edges
function slab(x1,z1,x2,z2,y,edges=''){sBox(x1,y-SL,z1,x2,y,z2,MS.floor,{tile:4});
  if(edges.includes('n'))sBox(x1,y-.06,z1-.02,x2,y+.012,z1+.06,MS.glowC,{collide:false});
  if(edges.includes('s'))sBox(x1,y-.06,z2-.06,x2,y+.012,z2+.02,MS.glowC,{collide:false});
  if(edges.includes('w'))sBox(x1-.02,y-.06,z1,x1+.06,y+.012,z2,MS.glowC,{collide:false});
  if(edges.includes('e'))sBox(x2-.06,y-.06,z1,x2+.02,y+.012,z2,MS.glowC,{collide:false});}
function gearGeo(r,teeth,depth,holes=r>1){const s=new THREE.Shape();const n=teeth*4;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const rr=(i%4<2)?r:r*.86;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();
  const hole=new THREE.Path();hole.absarc(0,0,r*.14,0,Math.PI*2,true);s.holes.push(hole);
  if(holes)for(let k=0;k<6;k++){const a=k/6*Math.PI*2;const h=new THREE.Path();h.absarc(Math.cos(a)*r*.55,Math.sin(a)*r*.55,r*.19,0,Math.PI*2,true);s.holes.push(h);}
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:8});g.translate(0,0,-depth/2);return g;}

// =================== THE TOWER SHELL ===================
// ground floor + walls (door in the south wall)
slab(IX0,IZ0,IX1,IZ1,F[0]+.02);
sBox(X0,0,Z0,X1,WTOP,Z0+TH,MS.stone);                       // north
sBox(X0,0,Z0+TH,X0+TH,WTOP,Z1-TH,MS.stone);                 // west
sBox(X1-TH,0,Z0+TH,X1,WTOP,Z1-TH,MS.stone);                 // east
sBox(X0,0,Z1-TH,DOOR[0],WTOP,Z1,MS.stone);sBox(DOOR[1],0,Z1-TH,X1,WTOP,Z1,MS.stone);sBox(DOOR[0],DOORH,Z1-TH,DOOR[1],WTOP,Z1,MS.stone);
// corner pilasters, base course, floor bands, cornice
for(const [x,z] of [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]]){sBox(x-.6,0,z-.6,x+.6,WTOP+.4,z+.6,MS.stoneD,{tile:3});const sx=Math.sign(x-CX),sz=Math.sign(z-CZ);sBox(x+sx*.6-.04,1.1,z-sz*.2-.04,x+sx*.6+.04,WTOP-.6,z-sz*.2+.04,MS.glowC,{collide:false});sBox(x-sx*.2-.04,1.1,z+sz*.6-.04,x-sx*.2+.04,WTOP-.6,z+sz*.6+.04,MS.glowC,{collide:false});sBox(x-.68,WTOP-.2,z-.68,x+.68,WTOP+.7,z+.68,MS.brass,{collide:false});
  for(let y=3;y<WTOP;y+=7)sBox(x-.64,y,z-.64,x+.64,y+.12,z+.64,MS.glowC,{collide:false});}
sBox(X0-.3,0,Z0-.3,X1+.3,1.1,Z0,MS.stoneD,{collide:false});sBox(X0-.3,0,Z1,DOOR[0]-.4,1.1,Z1+.3,MS.stoneD,{collide:false});sBox(DOOR[1]+.4,0,Z1,X1+.3,1.1,Z1+.3,MS.stoneD,{collide:false});
sBox(X0-.3,0,Z0,X0,1.1,Z1,MS.stoneD,{collide:false});sBox(X1,0,Z0,X1+.3,1.1,Z1,MS.stoneD,{collide:false});
for(const y of [7,14,21]){sBox(X0-.08,y-.1,Z0-.08,X1+.08,y+.1,Z0,MS.glowV,{collide:false});sBox(X0-.08,y-.1,Z1,X1+.08,y+.1,Z1+.08,MS.glowV,{collide:false});
  sBox(X0-.08,y-.1,Z0,X0,y+.1,Z1,MS.glowV,{collide:false});sBox(X1,y-.1,Z0,X1+.08,y+.1,Z1,MS.glowV,{collide:false});}
sBox(X0-.45,WTOP-.6,Z0-.45,X1+.45,WTOP,Z1+.45,MS.brass,{collide:false,tile:1});
sBox(X0-.25,WTOP,Z0-.25,X1+.25,WTOP+.4,Z1+.25,MS.stoneD,{collide:false});
// glowing glass windows (outside + inside faces), three per side per floor
for(const fy of [2.2,9.2,16.2]){for(const t of [-6.5,6.5,0]){if(fy===2.2&&t===0)continue;
  const wx=CX+t,wz=CZ+t,hh=2.6,hw=.45;
  sBox(wx-hw,fy,Z1,wx+hw,fy+hh,Z1+.05,MS.glass,{collide:false});sBox(wx-hw,fy,Z1-TH-.04,wx+hw,fy+hh,Z1-TH,MS.glass,{collide:false});
  sBox(wx-hw,fy,Z0-.05,wx+hw,fy+hh,Z0,MS.glass,{collide:false});sBox(wx-hw,fy,Z0+TH,wx+hw,fy+hh,Z0+TH+.04,MS.glass,{collide:false});
  sBox(X0-.05,fy,wz-hw,X0,fy+hh,wz+hw,MS.glass,{collide:false});sBox(X0+TH,fy,wz-hw,X0+TH+.04,fy+hh,wz+hw,MS.glass,{collide:false});
  sBox(X1,fy,wz-hw,X1+.05,fy+hh,wz+hw,MS.glass,{collide:false});sBox(X1-TH-.04,fy,wz-hw,X1-TH,fy+hh,wz+hw,MS.glass,{collide:false});
  for(const [a,b,cc,d] of [[wx-hw-.12,Z1,wx+hw+.12,Z1+.1],[wx-hw-.12,Z0-.1,wx+hw+.12,Z0]]){sBox(a,fy-.14,b,cc,fy,d,MS.brass,{collide:false});sBox(a,fy+hh,b,cc,fy+hh+.14,d,MS.brass,{collide:false});}
  for(const [a,b,cc,d] of [[X0-.1,wz-hw-.12,X0,wz+hw+.12],[X1,wz-hw-.12,X1+.1,wz+hw+.12]]){sBox(a,fy-.14,b,cc,fy,d,MS.brass,{collide:false});sBox(a,fy+hh,b,cc,fy+hh+.14,d,MS.brass,{collide:false});}}}
// the door: brass frame, glowing lintel, entrance path and lanterns
sBox(DOOR[0]-.4,0,Z1,DOOR[0],DOORH+.4,Z1+.25,MS.brass,{collide:false});sBox(DOOR[1],0,Z1,DOOR[1]+.4,DOORH+.4,Z1+.25,MS.brass,{collide:false});
sBox(DOOR[0]-.4,DOORH,Z1,DOOR[1]+.4,DOORH+.4,Z1+.25,MS.brass,{collide:false});sBox(DOOR[0],DOORH-.12,Z1+.02,DOOR[1],DOORH,Z1+.12,MS.glowG,{collide:false});
{const arch=new THREE.TorusGeometry(2.4,.16,6,24,Math.PI);sAdd(arch,MS.brass,CX,DOORH+.3,Z1+.15);arch.dispose();
 const fan=new THREE.CircleGeometry(2.25,24,0,Math.PI);sAdd(fan,MS.glass,CX,DOORH+.3,Z1+.06);fan.dispose();}
sBox(DOOR[0]-.3,0,Z1,DOOR[1]+.3,.03,-29.2,MS.stoneD,{collide:false});
for(let z=-32.6;z>-29.3;z-=.9)sBox(DOOR[0]-.2,.03,z-.06,DOOR[1]+.2,.05,z+.06,MS.glowV,{collide:false});
for(const x of [DOOR[0]-1.4,DOOR[1]+1.4]){sBox(x-.12,0,-31.9,x+.12,2.4,-31.66,MS.brassD,{col:{}});sBox(x-.25,2.4,-32.03,x+.25,2.48,-31.53,MS.brass,{collide:false});
  const o=new THREE.SphereGeometry(.22,12,8);sAdd(o,MS.glowG,x,2.75,-31.78);o.dispose();const sp=glowSprite(0xffd890,1.6,.7);sp.position.set(x,2.75,-31.78);root.add(sp);}

// ---------- clock faces (shared material: the texture swaps when the tower is repaired) ----------
function drawFace(g,w,broken){
  const cx=w/2;const gr=g.createRadialGradient(cx,cx,10,cx,cx,cx);
  if(broken){gr.addColorStop(0,'#55528a');gr.addColorStop(.75,'#3a3566');gr.addColorStop(1,'#241f44');}else{gr.addColorStop(0,'#fffbe8');gr.addColorStop(.6,'#ffe9b0');gr.addColorStop(.92,'#9fe8ff');gr.addColorStop(1,'#5a7cff');}
  g.fillStyle=gr;g.fillRect(0,0,w,w);
  g.strokeStyle=broken?'#7c6a3e':'#c48a22';g.lineWidth=14;g.beginPath();g.arc(cx,cx,cx-10,0,Math.PI*2);g.stroke();g.lineWidth=4;g.beginPath();g.arc(cx,cx,cx-58,0,Math.PI*2);g.stroke();
  for(let i=0;i<60;i++){const a=i/60*Math.PI*2,r1=cx-24,r2=i%5?cx-36:cx-48;g.lineWidth=i%5?3:7;g.strokeStyle=broken?'#6d6a96':'#2a1f5a';g.beginPath();g.moveTo(cx+Math.sin(a)*r1,cx-Math.cos(a)*r1);g.lineTo(cx+Math.sin(a)*r2,cx-Math.cos(a)*r2);g.stroke();}
  g.font='bold 52px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(let i=1;i<=12;i++){const a=i/12*Math.PI*2,r=cx-92;if(broken&&(i===5||i===10))continue;g.save();g.translate(cx+Math.sin(a)*r,cx-Math.cos(a)*r);if(broken&&i===7)g.rotate(.6);g.fillStyle=broken?'#8a86b8':'#2a1f5a';g.fillText(String(i),0,0);g.restore();}
  // star motif in the middle
  g.fillStyle=broken?'#6a6290':'#ffd04a';g.beginPath();for(let k=0;k<10;k++){const a=k/10*Math.PI*2,r=k%2?18:44;g[k?'lineTo':'moveTo'](cx+Math.sin(a)*r,cx-Math.cos(a)*r);}g.closePath();g.fill();
  if(broken){// cracks
    g.lineCap='round';const cr=(x,y,n,a,len,wd)=>{g.lineWidth=wd;g.beginPath();g.moveTo(x,y);for(let k=0;k<n;k++){a+=rand(-.6,.6);x+=Math.cos(a)*len;y+=Math.sin(a)*len;g.lineTo(x,y);}g.stroke();};
    g.strokeStyle='rgba(20,10,40,.95)';for(let k=0;k<7;k++)cr(cx+40,cx-30,7,k/7*Math.PI*2,30,7);
    g.strokeStyle='rgba(140,240,255,.8)';for(let k=0;k<7;k++)cr(cx+40,cx-30,6,k/7*Math.PI*2+.2,28,2.5);
    g.fillStyle='rgba(15,8,30,.55)';g.beginPath();g.moveTo(cx+40,cx-30);g.lineTo(cx+170,cx-150);g.lineTo(cx+200,cx-60);g.closePath();g.fill();}
}
const faceTexB=tex(512,512,(g,w)=>drawFace(g,w,true),false),faceTexF=tex(512,512,(g,w)=>drawFace(g,w,false),false);
const faceM=mat({map:faceTexB,emissive:0xffffff,emissiveMap:faceTexB,emissiveIntensity:.35,roughness:.4,metalness:.05});
NOSHADOW.add(faceM);
const handM=mat({color:0x1c1240,roughness:.5,metalness:.4,emissive:0x0a0420,emissiveIntensity:1});
const HG={hour:new THREE.BoxGeometry(.34,2.15,.09).translate(0,.75,0),min:new THREE.BoxGeometry(.2,3.05,.09).translate(0,1.15,0),hub:new THREE.CylinderGeometry(.3,.3,.18,16).rotateX(Math.PI/2)};
const faces=[]; // {g, hour, min}
function clockFace(x,y,z,ry,r,outer=true){
  const disc=new THREE.CircleGeometry(r,48);sAdd(disc,faceM,x,y,z,0,ry,0);disc.dispose();
  if(outer){const bez=new THREE.TorusGeometry(r+.12,.2,8,48);sAdd(bez,MS.brass,x,y,z,0,ry,0);bez.dispose();
    const ring=new THREE.TorusGeometry(r+.42,.07,6,48);sAdd(ring,MS.glowC,x,y,z,0,ry,0);ring.dispose();}
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;const s=r/3.6;
  const hr=mesh(HG.hour,handM,false);hr.position.z=.07;hr.scale.setScalar(s);const mn=mesh(HG.min,handM,false);mn.position.z=.13;mn.scale.setScalar(s);const hub=mesh(HG.hub,MS.brass,false);hub.position.z=.16;hub.scale.setScalar(s);
  g.add(hr,mn,hub);root.add(g);faces.push({g,hour:hr,min:mn});
}
clockFace(CX,FACEY,Z1+.07,0,FACER);clockFace(CX,FACEY,Z0-.07,Math.PI,FACER);clockFace(X1+.07,FACEY,CZ,Math.PI/2,FACER);clockFace(X0-.07,FACEY,CZ,-Math.PI/2,FACER);
clockFace(CX,FACEY-.2,IZ1-.06,Math.PI,3.1,false); // the back of the south face, seen from the clock room
{const bez=new THREE.TorusGeometry(3.2,.12,6,40);sAdd(bez,MS.brass,CX,FACEY-.2,IZ1-.05,0,Math.PI,0);bez.dispose();}

// ---------- belfry, roof and spire ----------
for(const [x,z] of [[X0+.9,Z0+.9],[X1-.9,Z0+.9],[X0+.9,Z1-.9],[X1-.9,Z1-.9]])sBox(x-.9,WTOP+.4,z-.9,x+.9,WTOP+4.6,z+.9,MS.stone,{collide:false});
for(const [a,b,cc,d] of [[X0,Z0,X1,Z0+1.4],[X0,Z1-1.4,X1,Z1],[X0,Z0,X0+1.4,Z1],[X1-1.4,Z0,X1,Z1]])sBox(a,WTOP+3.6,b,cc,WTOP+4.6,d,MS.stoneD,{collide:false});
sBox(X0+.2,WTOP+4.6,Z0+.2,X1-.2,WTOP+5,Z1-.2,MS.stoneD,{collide:false,tile:1});sBox(X0-.05,WTOP+4.5,Z0-.05,X1+.05,WTOP+4.62,Z1+.05,MS.glowC,{collide:false});
for(const [x1,z1,x2,z2] of [[X0+1.8,Z1-.4,X1-1.8,Z1-.3],[X0+1.8,Z0+.3,X1-1.8,Z0+.4],[X0+.3,Z0+1.8,X0+.4,Z1-1.8],[X1-.4,Z0+1.8,X1-.3,Z1-1.8]])sBox(x1,WTOP+3.45,z1,x2,WTOP+3.6,z2,MS.glowC,{collide:false});
{const RB=WTOP+5,RH=7.6;// roof base and height (spire tip ~46 m)
 const roof=new THREE.ConeGeometry(14,RH,4,1);sAdd(roof,MS.stoneD,CX,RB+RH/2,CZ,0,Math.PI/4,0);roof.dispose();
 for(const sx of [-1,1])for(const sz of [-1,1])sCyl(CX+sx*9.9,RB,CZ+sz*9.9,CX,RB+RH,CZ,.1,MS.glowC,6);
 const sp=new THREE.ConeGeometry(.5,2.4,8);sAdd(sp,MS.brass,CX,RB+RH+1.3,CZ);sp.dispose();
 const orb=new THREE.SphereGeometry(.55,16,12);sAdd(orb,MS.glowC,CX,RB+RH+.2,CZ);orb.dispose();
 for(const [x,z] of [[X0+.9,Z0+.9],[X1-.9,Z0+.9],[X0+.9,Z1-.9],[X1-.9,Z1-.9]]){const s2=new THREE.ConeGeometry(.7,2.6,4);sAdd(s2,MS.brass,x,RB+1.3,z,0,Math.PI/4,0);s2.dispose();const o2=new THREE.SphereGeometry(.3,10,8);sAdd(o2,MS.glowV,x,RB+2.85,z);o2.dispose();}}
const spireGlow=glowSprite(0x9ff6ff,4,.55);spireGlow.position.set(CX,WTOP+12.8,CZ);root.add(spireGlow);
const tipStar=glowSprite(0xffffff,2.2,.8);tipStar.position.set(CX,WTOP+15.4,CZ);root.add(tipStar);
// the bell
const bell=new THREE.Group();bell.position.set(CX,WTOP+4.4,CZ);root.add(bell);
{const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector2(.2+Math.pow(t,1.8)*1.3+(t>.9?(t-.9)*2:0),-t*2.2));}
 const bg=new THREE.LatheGeometry(pts,20);const bm=mesh(bg,MS.brass);bell.add(bm);const cl=mesh(new THREE.SphereGeometry(.3,10,8),MS.brassD);cl.position.y=-2.0;bell.add(cl);
 const core=glowSprite(0x9ff6ff,3,.35);core.position.y=-1.5;bell.add(core);bell.userData.core=core;}
sBox(CX-2,WTOP+4.4,CZ-.15,CX+2,WTOP+4.6,CZ+.15,MS.brassD,{collide:false});

// =================== INTERIOR ===================
// ---- F0 hall: clock mosaic at the shaft base, lanterns, benches ----
{const mos=new THREE.CircleGeometry(3.6,40);sAdd(mos,MS.dark,CX,.03,CZ,-Math.PI/2);mos.dispose();
 const ring=new THREE.RingGeometry(3.6,3.85,40);sAdd(ring,MS.glowC,CX,.035,CZ,-Math.PI/2);ring.dispose();
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;sBox(CX+Math.sin(a)*3.1-.1,.03,CZ-Math.cos(a)*3.1-.1,CX+Math.sin(a)*3.1+.1,.05,CZ-Math.cos(a)*3.1+.1,MS.glowG,{collide:false});}}
for(const [x,z] of [[663.6,-36],[663.6,-50],[646.4,-51.6],[661,-51.6]]){sBox(x-.15,2.6,z-.15,x+.15,3.2,z+.15,MS.glowG,{collide:false});}
sBox(661.5,0,-35.4,664.1,.5,-34.6,MS.wood);sBox(661.5,.5,-34.3,664.1,1.2,-33.9,MS.wood,{collide:false});
// ---- stairs F0 -> F1 along the west wall ----
const STX=[IX0,649.3],STZ0=-37,STN=20,STR=(F[1])/STN,STD=.575;
for(let i=0;i<STN;i++){const za=STZ0-STD*i,zb=STZ0-STD*(i+1),y=STR*(i+1);sBox(STX[0],0,zb,STX[1],y,za,MS.stoneD,{tile:1});sBox(STX[0],y-.02,za-.08,STX[1],y+.01,za,MS.glowC,{collide:false});}
// ---- F1 (y 7): U around the shaft, open on the west for the stairs ----
const F1Y=F[1];
slab(IX0,IZ0,649.3,-48.5,F1Y,'');slab(649.3,IZ0,IX1,-47,F1Y,'s');slab(SHAFT.x1,-47,IX1,-39,F1Y,'w');slab(649.3,-39,IX1,IZ1,F1Y,'nw');
rail(SHAFT.x1,-47,SHAFT.x1,-39,F1Y);rail(649.3,-39,649.3,IZ1,F1Y);rail(649.3,-39,SHAFT.x0,-39,F1Y);rail(649.3,-47,SHAFT.x0,-47,F1Y);
// high ledge (cog C) on the south wall
sBox(655.1,9.55,-34.85,657.9,9.9,IZ1,MS.brass,{tile:1});sBox(655.1,9.4,-34.91,657.9,9.55,-34.85,MS.glowC,{collide:false});
sCyl(655.4,9.55,-34.4,655.4,8.6,-34.4,.05,MS.brassD);sCyl(657.6,9.55,-34.4,657.6,8.6,-34.4,.05,MS.brassD);
// ---- F2 (y 14): north + south strips, west walkway ----
const F2Y=F[2];
slab(IX0,IZ0,IX1,-47,F2Y,'s');slab(IX0,-39,IX1,IZ1,F2Y,'n');slab(IX0,-47,650.5,-39,F2Y,'e');slab(660,-47,IX1,-39,F2Y,'w');
rail(650.5,-47,650.5,-39,F2Y);rail(660,-47,660,-39,F2Y);rail(SHAFT.x1,-47,660,-47,F2Y);rail(SHAFT.x1,-39,660,-39,F2Y);
// ---- F3 (y 21): clock room, hatch hole for the ladder at x 660.5..663.5, z -49..-46 ----
const F3Y=F[3],HATCH={x0:660.5,x1:663.5,z0:-49,z1:-46};
slab(IX0,IZ0,IX1,HATCH.z0,F3Y);slab(IX0,HATCH.z1,IX1,IZ1,F3Y);slab(IX0,HATCH.z0,HATCH.x0,HATCH.z1,F3Y);slab(HATCH.x1,HATCH.z0,IX1,HATCH.z1,F3Y);
rail(HATCH.x0,HATCH.z0+.6,HATCH.x0,HATCH.z1,F3Y);rail(HATCH.x0,HATCH.z1,HATCH.x1,HATCH.z1,F3Y);rail(HATCH.x1,HATCH.z0+.6,HATCH.x1,HATCH.z1,F3Y);
sBox(IX0,CEIL,IZ0,IX1,WTOP,IZ1,MS.stoneD,{tile:4}); // clock room ceiling
for(const x of [649,655,661])sBox(x-.2,CEIL-.5,IZ0,x+.2,CEIL,IZ1,MS.brassD,{collide:false});
// ---- ladder F2 -> F3 (north side of the hatch hole) ----
const LX=662;
sBox(LX-.8,F2Y,HATCH.z0-.3,LX+.8,F3Y-SL-.05,HATCH.z0,MS.brassD,{tile:1});
for(const s of [-1,1])sBox(LX+s*.38-.04,F2Y,HATCH.z0+.08,LX+s*.38+.04,F3Y+1,HATCH.z0+.16,MS.brass,{collide:false});
for(let y=F2Y+.3;y<F3Y+.9;y+=.35)sBox(LX-.34,y,HATCH.z0+.1,LX+.34,y+.05,HATCH.z0+.15,MS.brass,{collide:false});
ladders.push({min:new V3(LX-.5,F2Y,HATCH.z0),max:new V3(LX+.5,F3Y+.3,HATCH.z0+.7),top:F3Y,normal:new V3(0,0,1)});
// hatch (closed until the pendulum runs)
const hatch=new THREE.Group();hatch.position.set(HATCH.x1,F3Y-.02,(HATCH.z0+HATCH.z1)/2);root.add(hatch);
{const hp=mesh(boxGeo(HATCH.x1-HATCH.x0,.16,HATCH.z1-HATCH.z0,1),MS.brass);hp.position.set(-(HATCH.x1-HATCH.x0)/2,-.08,0);hatch.add(hp);
 const ring=mesh(new THREE.TorusGeometry(.9,.06,6,24).rotateX(Math.PI/2),MS.glowC,false);ring.position.set(-(HATCH.x1-HATCH.x0)/2,.01,0);hatch.add(ring);}
let hatchCol=col(HATCH.x0,F3Y-SL,HATCH.z0,HATCH.x1,F3Y,HATCH.z1),hatchOpen=false,hatchT=0;

// ---- lights (two warm/cool spirit lamps inside the tower) ----
{const l1=new THREE.PointLight(0x9fd8ff,30,26,1.6);l1.position.set(CX,11,CZ);root.add(l1);
 const l2=new THREE.PointLight(0xffd8a0,30,20,1.6);l2.position.set(CX,27,CZ-2);root.add(l2);}
for(const y of [4.5,11.5,18.5,26.5])for(const [x,z] of [[IX0+.12,-44],[IX1-.12,-42]]){sBox(x-.12,y,z-.3,x+.12,y+.7,z+.3,MS.glowG,{collide:false});}

// =================== (a) THE GEAR TRAIN & GEAR WHEEL LIFT ===================
const GZ=IZ0+.28; // gear plane on the F1 north wall
const train=[{r:1.2,x:647.3,y:9.4,fixed:true}];
for(const [r,ang,fixed] of [[.8,0,false],[1.0,20,true],[.8,-15,false],[1.1,10,true],[.8,-20,false],[1.0,15,true]]){const p=train[train.length-1],d=p.r+r-.08,a=ang*Math.PI/180;train.push({r,x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,fixed});}
const COGR=.8;
const gearM=mat({color:0xc9973e,metalness:.85,roughness:.32,emissive:0x2a1800,emissiveIntensity:.6});
const sockets=[];
train.forEach((t,i)=>{t.dir=i%2?-1:1;
  if(t.fixed){const m=mesh(gearGeo(t.r,Math.round(t.r*12),.22),gearM);m.position.set(t.x,t.y,GZ);root.add(m);t.m=m;
    const hub=new THREE.CylinderGeometry(.16,.16,.5,10);sAdd(hub,MS.brassD,t.x,t.y,GZ-.05,Math.PI/2);hub.dispose();}
  else{const pin=new THREE.CylinderGeometry(.12,.12,.55,10);sAdd(pin,MS.brass,t.x,t.y,GZ,Math.PI/2);pin.dispose();
    const ring=mesh(new THREE.TorusGeometry(COGR*.92,.05,6,28),MS.glowC,false);ring.position.set(t.x,t.y,GZ+.05);root.add(ring);
    const sp=glowSprite(0x7ff3ff,1.6,.45);sp.position.set(t.x,t.y,GZ+.2);root.add(sp);
    sockets.push({t,ring,sp,pos:new V3(t.x,t.y,GZ+.35),filled:false});}});
// drive: last gear -> up to the wheel axle
{const q=train[train.length-1];sCyl(q.x,q.y,GZ,q.x,12.7,GZ,.12,MS.brassD);sCyl(q.x,12.7,GZ,CX,12.7,GZ,.12,MS.brassD);sCyl(CX,12.7,GZ,CX,12.7,-38.9,.2,MS.brassD,12);
 const b=new THREE.CylinderGeometry(.35,.35,.5,12);sAdd(b,MS.brass,q.x,12.7,GZ,Math.PI/2);sAdd(b,MS.brass,CX,12.7,GZ,Math.PI/2);b.dispose();}
// the Gear Wheel lift: two big gears turning about the z axis, 4 level platforms hung between them
const WH={x:CX,y:12.7,R:3.5,hang:2.2,zA:-46.75,zB:-39.25,pz0:-46.6,pz1:-39.4,hw:1.1,ang:-Math.PI/2,spd:0,max:.37,run:false};
const wheelM=mat({color:0xb88a3a,metalness:.85,roughness:.35,emissive:0x221400,emissiveIntensity:.6});
const wheelGeo=gearGeo(3.9,30,.25,true);
const wheels=[WH.zA,WH.zB].map(z=>{const m=mesh(wheelGeo,wheelM,false);m.position.set(WH.x,WH.y,z);root.add(m);return m;});
{const rimGlow=new THREE.TorusGeometry(2.2,.05,6,40);sAdd(rimGlow,MS.glowC,WH.x,WH.y,WH.zA+.15);sAdd(rimGlow,MS.glowC,WH.x,WH.y,WH.zB-.15);rimGlow.dispose();}
const platGeo=boxGeo(WH.hw*2,.3,WH.pz1-WH.pz0,1),platEdge=new THREE.BoxGeometry(WH.hw*2+.04,.06,WH.pz1-WH.pz0+.04),hangGeo=new THREE.CylinderGeometry(.05,.05,WH.hang,6),barGeo=new THREE.CylinderGeometry(.06,.06,WH.pz1-WH.pz0,6).rotateX(Math.PI/2);
const platM=mat({color:0xd8b060,metalness:.7,roughness:.35,emissive:0x2a1a00,emissiveIntensity:.5});
const plats=[0,1,2,3].map(k=>{const g=new THREE.Group();const pl=mesh(platGeo,platM);pl.position.y=-.15;g.add(pl);const ed=mesh(platEdge,MS.glowC,false);ed.position.y=-.31;g.add(ed);
  for(const z of [WH.pz0-(WH.pz0+WH.pz1)/2+.1,WH.pz1-(WH.pz0+WH.pz1)/2-.1]){const h=mesh(hangGeo,MS.brassD,false);h.position.set(0,WH.hang/2,z);g.add(h);}
  const bar=mesh(barGeo,MS.brassD,false);bar.position.y=WH.hang;g.add(bar);
  root.add(g);const cl=col(0,0,0,0,0,0,{moving:true,noRay:true,noCheckpoint:true});const p={g,col:cl,k,x:0,y:0};return p;});
function placePlats(first){
  for(const p of plats){const a=WH.ang+p.k*Math.PI/2;const x=WH.x+WH.R*Math.cos(a),top=WH.y+WH.R*Math.sin(a)-WH.hang;
    const dx=x-p.x,dy=top-p.y;p.x=x;p.y=top;p.g.position.set(x,top,(WH.pz0+WH.pz1)/2);
    p.col.min.set(x-WH.hw,top-.3,WH.pz0);p.col.max.set(x+WH.hw,top,WH.pz1);
    if(first)continue;
    if(player.groundCol===p.col){player.pos.x+=dx;player.pos.y+=dy;}
    for(const q of props)if(q.groundCol===p.col&&!q.held&&!q.dead){q.pos.x+=dx;q.pos.y+=dy;q.sleep=false;q.box.min.set(q.pos.x-q.r,q.pos.y,q.pos.z-q.r);q.box.max.set(q.pos.x+q.r,q.pos.y+q.h,q.pos.z+q.r);}}
}
placePlats(true);

// ---------- cogs ----------
const cogGeo=gearGeo(COGR,10,.24,false).rotateX(Math.PI/2);
const tealRing=new THREE.TorusGeometry(COGR*.45,.06,6,20).rotateX(Math.PI/2);
function makeLooseProp(type,obj,mats,r,h,home){
  root.add(obj);
  const p={type,obj,mats,r,h,pos:home.clone(),vel:new V3(),ext:new V3(),home:home.clone(),grounded:false,wasGrounded:false,groundCol:null,solidProps:true,canStep:false,bounce:.25,held:false,thrown:false,thrownT:0,power:0,sleep:false,sleepT:0,spin:new V3(),dead:false,lostT:0};
  p.box={min:new V3(),max:new V3(),prop:p};p.box.min.set(home.x-r,home.y,home.z-r);p.box.max.set(home.x+r,home.y+h,home.z+r);obj.position.set(home.x,home.y+h/2,home.z);props.push(p);return p;
}
const COGHOME=[new V3(657.6,0,-44.6),new V3(662.4,F1Y,-43),new V3(656.5,9.9,-34.65)];
const cogs=[];
function spawnCogs(){for(let i=0;i<3;i++){const m=gearM.clone();const o=new THREE.Group();o.add(mesh(cogGeo,m));const rg=mesh(tealRing,MS.glowC,false);rg.position.y=.13;o.add(rg);const sp=glowSprite(0x7ff3ff,2.2,.5);o.add(sp);
  const p=makeLooseProp('cog',o,[m],COGR,.24,COGHOME[i]);p.idx=i;cogs.push(p);}}
let cogsIn=0;const flyers=[];
function releaseTK(p){if(tk.obj===p){p.held=false;tk.state='idle';tk.obj=null;}}
function installCog(p,s,instant){
  s.filled=true;releaseTK(p);setGlow(p,0,0);p.dead=true;const i=props.indexOf(p);if(i>=0)props.splice(i,1);root.remove(p.obj);
  const m=mesh(gearGeo(COGR,10,.22),gearM);root.add(m);s.t.m=m;s.ring.visible=s.sp.visible=false;
  if(instant){m.position.set(s.t.x,s.t.y,GZ);}
  else{m.position.copy(p.pos).y+=.12;m.rotation.x=-Math.PI/2;flyers.push({m,from:m.position.clone(),to:new V3(s.t.x,s.t.y,GZ),t:0});
    sfx.clang(.8);tone(660,.12,'square',.05);tone(990,.16,'square',.05,null,.1);sparks(s.pos,16,0x7ff3ff,4);}
  cogsIn=sockets.filter(k=>k.filled).length;
  if(!instant){if(c.state==='todo')c.start();
    if(cogsIn<3)toast(`CLICK! Cog ${cogsIn}/3 slotted into the gear train.`,'good');}
  if(cogsIn===3){if(!instant){G.setFlag('clocktower.cogs',true);setTimeout(()=>{toast('WHIRRR! The gear train runs — the GEAR WHEEL LIFT is moving! Ride a platform up.','gold');G.shake=.35;tone(90,1.2,'sawtooth',.08,180);},450);}startTrain(instant);}
  updProgress();
}
function startTrain(instant){WH.run=true;if(instant)WH.spd=WH.max;}

// =================== (b) THE PENDULUM ===================
const PEN={x:659.5,y:F3Y-SL-.3,z:-49.6,L:5.3,amp:0,want:0,ph:0,hung:false,running:false};
sBox(PEN.x-1.6,PEN.y,PEN.z-.25,PEN.x+1.6,F3Y-SL,PEN.z+.25,MS.brassD,{collide:false});
const pend=new THREE.Group();pend.position.set(PEN.x,PEN.y,PEN.z);root.add(pend);
{const rod=mesh(new THREE.CylinderGeometry(.07,.07,PEN.L-.3,8),MS.brass,false);rod.position.y=-(PEN.L-.3)/2;pend.add(rod);
 const hk=mesh(new THREE.TorusGeometry(.22,.05,6,16,Math.PI*1.4),MS.brass,false);hk.rotation.y=Math.PI/2;hk.position.y=-PEN.L+.4;pend.add(hk);
 const piv=mesh(new THREE.CylinderGeometry(.22,.22,.5,12).rotateZ(Math.PI/2),MS.brass,false);pend.add(piv);}
const hookGlow=glowSprite(0x7ff3ff,1.8,.5);hookGlow.position.set(0,-PEN.L+.2,0);pend.add(hookGlow);
const bobGeo=new THREE.CylinderGeometry(.75,.75,.3,28),bobRim=new THREE.TorusGeometry(.75,.06,6,28).rotateX(Math.PI/2);
const bobM=mat({color:0xe0b050,metalness:.9,roughness:.25,emissive:0x302000,emissiveIntensity:.6});
const hungBob=new THREE.Group();{const b=mesh(bobGeo,bobM);hungBob.add(b);const r=mesh(bobRim,MS.glowC,false);hungBob.add(r);const st=mesh(new THREE.CircleGeometry(.35,5),MS.glowG,false);st.rotation.x=-Math.PI/2;st.position.y=.16;hungBob.add(st);}
hungBob.rotation.z=Math.PI/2;hungBob.position.y=-PEN.L;hungBob.visible=false;pend.add(hungBob);
const BOBHOME=new V3(661.6,F2Y,-36.3);let bob=null;
function spawnBob(){const m=bobM.clone();const o=new THREE.Group();o.add(mesh(bobGeo,m));o.add(mesh(bobRim,MS.glowC,false));const sp=glowSprite(0xffd890,2.4,.45);o.add(sp);bob=makeLooseProp('bob',o,[m],.75,.3,BOBHOME);}
function hangBob(instant){PEN.hung=true;hungBob.visible=true;hookGlow.visible=false;
  if(bob){releaseTK(bob);setGlow(bob,0,0);bob.dead=true;const i=props.indexOf(bob);if(i>=0)props.splice(i,1);root.remove(bob.obj);bob=null;}
  if(!instant){sfx.clang(1);tone(330,.3,'triangle',.08);sparks(new V3(PEN.x,PEN.y-PEN.L,PEN.z),18,0xffd890,4);toast('CLUNK! The weight is back on the pendulum. Now PUNCH the escapement lever to give it a kick!','good');}
  updProgress();}
// escapement lever on the F2 north wall
const LEV={x:657.3,y:F2Y,z:IZ0};
sBox(LEV.x-.45,F2Y,IZ0,LEV.x+.45,F2Y+1.7,IZ0+.35,MS.brassD,{tile:1});
const lever=new THREE.Group();lever.position.set(LEV.x,F2Y+1.25,IZ0+.4);root.add(lever);
{const arm=mesh(new THREE.BoxGeometry(.14,1.0,.14).translate(0,.45,0),MS.brass,false);lever.add(arm);const knob=mesh(new THREE.SphereGeometry(.17,10,8),MS.glowG,false);knob.position.y=.95;lever.add(knob);}
lever.rotation.x=.7;
function startPendulum(instant){PEN.running=true;PEN.want=.45;if(instant)PEN.amp=.45;lever.rotation.x=-.5;
  if(!instant){G.setFlag('clocktower.pendulum',true);sfx.clang(1);tone(880,.08,'square',.06);tone(660,.08,'square',.06,null,.5);
    toast('Tick... TOCK! The pendulum swings — and the hatch to the clock room clanks open! (Time your run past the pendulum.)','gold');}
  hatchOpen=true;const i=colliders.indexOf(hatchCol);if(i>=0)colliders.splice(i,1);if(instant){hatchT=1;hatch.rotation.z=-1.5;}
  updProgress();}

// =================== (c) THE CLOCK ROOM: HAND DIAL + STAR CHART + STRIKE LEVER ===================
const TARGET=8;let hourSet=3;
const DIAL={x:CX,z:CZ};
sBox(DIAL.x-.7,F3Y,DIAL.z-.4,DIAL.x+.7,F3Y+1.25,DIAL.z+.4,MS.stoneD,{tile:1});
col(DIAL.x-1.2,F3Y+1.25,DIAL.z-.35,DIAL.x+1.2,F3Y+3.6,DIAL.z+.3);
const dialTex=tex(256,256,(g,w)=>{const cx=w/2;g.fillStyle='#fff4d6';g.beginPath();g.arc(cx,cx,cx,0,Math.PI*2);g.fill();g.strokeStyle='#c48a22';g.lineWidth=10;g.beginPath();g.arc(cx,cx,cx-6,0,Math.PI*2);g.stroke();
  g.font='bold 34px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2a1f5a';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2;g.fillText(String(i),cx+Math.sin(a)*(cx-34),cx-Math.cos(a)*(cx-34));}
  g.font='bold 18px Trebuchet MS, sans-serif';g.fillStyle='#7a5a20';g.fillText('PUNCH ME',cx,cx+52);},false);
const dialM=mat({map:dialTex,emissive:0xffffff,emissiveMap:dialTex,emissiveIntensity:.55,roughness:.5});
{const d=new THREE.CircleGeometry(1.15,40);sAdd(d,dialM,DIAL.x,F3Y+2.45,DIAL.z-.38,0,Math.PI,0);d.dispose();
 const bz=new THREE.TorusGeometry(1.2,.1,8,40);sAdd(bz,MS.brass,DIAL.x,F3Y+2.45,DIAL.z-.36,0,Math.PI,0);bz.dispose();
 const back=new THREE.CylinderGeometry(1.25,1.25,.4,32);sAdd(back,MS.brassD,DIAL.x,F3Y+2.45,DIAL.z-.1,Math.PI/2);back.dispose();}
const dialHand=new THREE.Group();dialHand.position.set(DIAL.x,F3Y+2.45,DIAL.z-.45);dialHand.rotation.y=Math.PI;root.add(dialHand);dialHand.rotation.z=0;
{const h=mesh(new THREE.BoxGeometry(.12,.85,.04).translate(0,.32,0),handM,false);dialHand.add(h);const hub=mesh(new THREE.CylinderGeometry(.1,.1,.06,12).rotateX(Math.PI/2),MS.brass,false);dialHand.add(hub);}
// STRIKE lever
const STK={x:650.8,z:-46.2};
sBox(STK.x-.35,F3Y,STK.z-.35,STK.x+.35,F3Y+1.3,STK.z+.35,MS.brassD,{tile:1});
const strike=new THREE.Group();strike.position.set(STK.x,F3Y+1.3,STK.z);root.add(strike);
{const a=mesh(new THREE.BoxGeometry(.13,1.0,.13).translate(0,.45,0),MS.brass,false);strike.add(a);const k=mesh(new THREE.SphereGeometry(.2,10,8),MS.glowG,false);k.position.y=.95;strike.add(k);}
strike.rotation.z=.5;
{const st=tex(256,64,(g,w,h)=>{g.fillStyle='#2a1f5a';g.fillRect(0,0,w,h);g.fillStyle='#ffd27a';g.font='bold 40px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STRIKE!',w/2,h/2+2);},false);
 const pm=mat({map:st,emissive:0xffffff,emissiveMap:st,emissiveIntensity:.6});const pg=new THREE.PlaneGeometry(.68,.17);sAdd(pg,pm,STK.x,F3Y+.95,STK.z-.36,0,Math.PI,0);sAdd(pg,pm,STK.x,F3Y+.95,STK.z+.36,0,0,0);pg.dispose();}
// the star chart (the hint) on the west wall
{const st=tex(512,512,(g,w)=>{const cx=w/2;const gr=g.createRadialGradient(cx,cx,10,cx,cx,cx);gr.addColorStop(0,'#2a2360');gr.addColorStop(1,'#0c0820');g.fillStyle=gr;g.fillRect(0,0,w,w);
   for(let i=0;i<120;i++){g.fillStyle=`rgba(255,255,255,${rand(.15,.6)})`;g.fillRect(rand(0,w),rand(0,w),2,2);}
   g.strokeStyle='#c48a22';g.lineWidth=8;g.strokeRect(6,6,w-12,w-12);
   g.font='bold 30px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd27a';g.fillText('THE STAR WHEEL',cx,40);
   g.strokeStyle='rgba(160,200,255,.35)';g.lineWidth=2;g.beginPath();g.arc(cx,cx+18,180,0,Math.PI*2);g.stroke();
   g.font='bold 26px Trebuchet MS, sans-serif';
   for(let i=1;i<=12;i++){const a=i/12*Math.PI*2,x=cx+Math.sin(a)*180,y=cx+18-Math.cos(a)*180;const lantern=i===TARGET;
     if(lantern){const gl=g.createRadialGradient(x,y,0,x,y,46);gl.addColorStop(0,'rgba(255,240,160,1)');gl.addColorStop(.3,'rgba(255,210,90,.8)');gl.addColorStop(1,'rgba(255,200,80,0)');g.fillStyle=gl;g.beginPath();g.arc(x,y,46,0,Math.PI*2);g.fill();}
     g.fillStyle=lantern?'#fff6c0':'#9fb0ff';g.beginPath();for(let k=0;k<10;k++){const b=k/10*Math.PI*2,r=k%2?(lantern?7:3):(lantern?20:8);g[k?'lineTo':'moveTo'](x+Math.sin(b)*r,y-Math.cos(b)*r);}g.closePath();g.fill();
     g.fillStyle='rgba(200,210,255,.75)';g.fillText(String(i),cx+Math.sin(a)*222,cx+18-Math.cos(a)*222);}
   // constellation of the little bolt pointing at the lantern star
   const a8=TARGET/12*Math.PI*2;g.strokeStyle='rgba(255,230,150,.7)';g.lineWidth=3;g.setLineDash([8,8]);g.beginPath();g.moveTo(cx,cx+18);g.lineTo(cx+Math.sin(a8)*150,cx+18-Math.cos(a8)*150);g.stroke();g.setLineDash([]);
   g.fillStyle='#ffe9a0';for(let k=0;k<6;k++){const b=k/6*Math.PI*2;g.beginPath();g.arc(cx+Math.cos(b)*22,cx+18+Math.sin(b)*22,4,0,Math.PI*2);g.fill();}
   g.font='bold 22px Trebuchet MS, sans-serif';g.fillStyle='#ffd27a';g.fillText('Strike the hour of the LANTERN STAR',cx,w-30);},false);
 const sm=mat({map:st,emissive:0xffffff,emissiveMap:st,emissiveIntensity:.7,roughness:.6});const pg=new THREE.PlaneGeometry(4.4,4.4);sAdd(pg,sm,IX0+.03,F3Y+3.2,CZ,0,Math.PI/2,0);pg.dispose();
 sBox(IX0,F3Y+.9,CZ-2.35,IX0+.12,F3Y+1.0,CZ+2.35,MS.brass,{collide:false});sBox(IX0,F3Y+5.4,CZ-2.35,IX0+.12,F3Y+5.5,CZ+2.35,MS.brass,{collide:false});}
// Spirit Chute: quick way down (F3, north-west corner)
const CHUTE=new V3(648.4,F3Y,-50.1);
{const r1=new THREE.RingGeometry(.95,1.15,32);sAdd(r1,MS.glowC,CHUTE.x,F3Y+.03,CHUTE.z,-Math.PI/2);r1.dispose();const d=new THREE.CircleGeometry(.95,32);sAdd(d,MS.glowV,CHUTE.x,F3Y+.025,CHUTE.z,-Math.PI/2);d.dispose();}
const chuteGlow=glowSprite(0xb58cff,3.2,.6);chuteGlow.position.set(CHUTE.x,F3Y+1.2,CHUTE.z);root.add(chuteGlow);
let chuteBusy=false;

// =================== TOCK, THE TOWER KEEPER ===================
const TOCKP=new V3(651.6,0,-36.4);
function tockFace(mood){return tex(128,128,(g,w)=>{const cx=w/2;const gr=g.createRadialGradient(cx,cx,4,cx,cx,cx);gr.addColorStop(0,mood==='happy'?'#fffbe0':'#e8e4ff');gr.addColorStop(1,mood==='happy'?'#ffd77a':'#9b94d8');g.fillStyle=gr;g.fillRect(0,0,w,w);
  g.strokeStyle='#5a4a9a';g.lineWidth=3;for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.beginPath();g.moveTo(cx+Math.sin(a)*56,cx-Math.cos(a)*56);g.lineTo(cx+Math.sin(a)*62,cx-Math.cos(a)*62);g.stroke();}
  g.fillStyle='#1c1240';
  if(mood==='happy'){g.lineWidth=7;g.strokeStyle='#1c1240';for(const s of [-1,1]){g.beginPath();g.arc(cx+s*20,cx-4,11,Math.PI*1.1,Math.PI*1.9);g.stroke();}g.beginPath();g.arc(cx,cx+12,16,.15*Math.PI,.85*Math.PI);g.stroke();}
  else{for(const s of [-1,1]){g.beginPath();g.ellipse(cx+s*20,cx-6,10,mood==='sad'?7:13,0,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(cx+s*20+3,cx-10,3.5,0,Math.PI*2);g.fill();g.fillStyle='#1c1240';}
    g.lineWidth=5;g.strokeStyle='#1c1240';g.beginPath();g.arc(cx,cx+30,12,1.2*Math.PI,1.8*Math.PI);g.stroke();
    g.strokeStyle='rgba(90,70,160,.9)';g.lineWidth=2;g.beginPath();g.moveTo(cx+30,cx-40);g.lineTo(cx+38,cx-26);g.lineTo(cx+32,cx-14);g.lineTo(cx+44,cx-2);g.stroke();}
},false);}
const tockTex={sad:tockFace('sad'),happy:tockFace('happy')};
const tockFaceM=mat({map:tockTex.sad,emissive:0xffffff,emissiveMap:tockTex.sad,emissiveIntensity:.55,roughness:.5});
const tock=new THREE.Group();tock.position.set(TOCKP.x,1.45,TOCKP.z);root.add(tock);
{const body=mesh(new THREE.CylinderGeometry(.44,.44,.24,28).rotateX(Math.PI/2),MS.brass);tock.add(body);
 const fc=mesh(new THREE.CircleGeometry(.37,28),tockFaceM,false);fc.position.z=.125;tock.add(fc);
 const cr=mesh(new THREE.CylinderGeometry(.08,.1,.16,10),MS.brass,false);cr.position.y=.52;tock.add(cr);
 const lp=mesh(new THREE.TorusGeometry(.12,.035,6,14),MS.brass,false);lp.position.y=.7;tock.add(lp);
 const tail=mesh(new THREE.ConeGeometry(.22,.8,12),new THREE.MeshBasicMaterial({color:0x8ff0ff,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}),false);tail.rotation.x=Math.PI;tail.position.y=-.75;tock.add(tail);
 for(const s of [-1,1]){const ear=mesh(new THREE.SphereGeometry(.09,8,6),MS.glowC,false);ear.position.set(s*.47,.18,0);tock.add(ear);}
 const gl=glowSprite(0x9ff6ff,2.2,.4);tock.add(gl);}
col(TOCKP.x-.35,0,TOCKP.z-.35,TOCKP.x+.35,2.2,TOCKP.z+.35);
let talked=G.getFlag('clocktower.talked')||false;
function nextHint(){
  if(cogsIn<3)return `First the gear train on the floor above: ${3-cogsIn} cog${3-cogsIn===1?'':'s'} still missing. One rolled down the shaft here in the hall, one is on the east side upstairs, and one bounced up onto a high ledge on the south wall — lift it down with your mind!`;
  if(!PEN.hung)return 'The lift is running! Ride a platform up to the next floor. The pendulum weight rolled away to the south side up there — carry it to the hook on the pendulum rod.';
  if(!PEN.running)return 'The weight is on! Now PUNCH the escapement lever on the north wall to start the pendulum.';
  return 'Up the ladder to the clock room! PUNCH the hand dial until it shows the hour of the LANTERN STAR (see the Star Chart), then punch the STRIKE lever.';
}
interactables.push({kind:'npc',name:'Tock the Tower Keeper',pos:TOCKP,
  lines:()=>{
    if(c.state==='done')return ['Tick! Tock! TICK! TOCK! Oh, I feel ten centuries younger!','The tower keeps time again — and its light is pointing the way to the Gate. Thank you, Boltley!','Want a quick way down next time? Hop into the glowing Spirit Chute in the clock room. Wheee!'];
    if(!talked)return ['Oh! A visitor! Tick... tock... sorry, I\'m a bit wound down.','I\'m Tock, keeper of the Spirit Clock Tower. This tower keeps time for all of Afterlight, and the Gate won\'t open while it\'s stopped.','Something corrupt rattled through here and broke the tower\'s heart: cogs knocked loose, the pendulum weight fallen off, and the hands all wrong.',
      'REPAIR 1: Lift the 3 glowing COGS into the empty axles of the gear train on the floor above. RIGHT-CLICK to lift — bring a cog close and it snaps in.',
      'REPAIR 2: Hang the pendulum WEIGHT back on its hook, then PUNCH the escapement lever.','REPAIR 3: In the clock room at the top, PUNCH the hand dial to the hour the STAR CHART shows, then PUNCH the STRIKE lever.',
      'The stairs are along the west wall. Mind the gaps — and mind the pendulum once it\'s swinging!',nextHint()];
    return ['Tick... tock... how are the repairs going?',nextHint()];},
  onEnd:()=>{if(!talked){talked=true;G.setFlag('clocktower.talked',true);}if(c.state==='todo')c.start();updProgress();}});

// ---------- signs (makeSign adds to the scene; move them into the region root) ----------
function sign(x,y,z,rot,title,lines,bg='#2a1f5a'){makeSign(x,y,z,rot,title,lines,bg);const g=G.scene.children[G.scene.children.length-1];root.add(g);return interactables[interactables.length-1];}
const outSign=sign(650.4,0,-31.4,0,'SPIRIT CLOCK TOWER',['The Spirit Clock Tower — it keeps the time for all of Afterlight.','CLOSED FOR REPAIRS (it is VERY broken). Talk to Tock, the Tower Keeper, just inside the door.']);
outSign.lines=()=>c.state==='done'?['The Spirit Clock Tower — it keeps the time for all of Afterlight.','REPAIRED! Ticking nicely. Its beam points the way to the Gate.']:['The Spirit Clock Tower — it keeps the time for all of Afterlight.','CLOSED FOR REPAIRS (it is VERY broken). Talk to Tock, the Tower Keeper, just inside the door.'];
sign(646.7,F1Y,-51.3,Math.PI/4,'GEAR TRAIN',['3 COGS MISSING! The Gear Wheel lift can\'t turn without them.','Bring a cog close to an empty axle (the glowing rings on the north wall) and it snaps in.','One fell down the shaft into the hall, one rolled to the east side of this floor, and one landed on the high ledge on the south wall.']);
sign(653.2,F2Y,-51.4,0,'ESCAPEMENT',['1) The pendulum weight fell off and rolled to the south side of this floor. Lift it and bring it to the hook at the bottom of the pendulum rod.','2) PUNCH the escapement lever to start the pendulum. The ticking opens the hatch to the clock room — the ladder is in the north-east corner.','Careful: a swinging pendulum packs a punch. Run past when it swings away!']);
interactables.push({kind:'sign',name:'Star Chart',pos:new V3(IX0+.8,F3Y,CZ),lines:['THE STAR WHEEL: spirit clocks keep star time.','Set the hands to the hour where the LANTERN STAR — the biggest, brightest star on the wheel — shines.','PUNCH the hand dial to move the hands one hour. When the hour is right, PUNCH the STRIKE lever.']});
sign(650.9,F3Y,-51.5,0,'SPIRIT CHUTE',['A quick way down! Step into the glowing ring and you\'ll float straight back to the tower door.']);

// =================== PROGRESS / STATE ===================
function repairs(){return (cogsIn===3?1:0)+(PEN.running?1:0)+(c.state==='done'?1:0);}
function updProgress(){if(c.state==='done'){c.setProgress('');return;}if(c.state!=='active')return;
  const n=repairs();let sub='';if(cogsIn<3)sub=`cogs ${cogsIn}/3`;else if(!PEN.hung)sub='hang the weight';else if(!PEN.running)sub='punch the lever';else sub=`set the hour (${hourSet} o'clock)`;
  c.setProgress(`Repairs ${n}/3 · ${sub}`);}
// clock hands: time in hours (0..12)
let clockT=3+40/60,shownT=clockT,handAnim=null,ticking=false,twitchT=2;
function setHands(t,tw=0){for(const f of faces){f.hour.rotation.z=-(t/12)*Math.PI*2;f.min.rotation.z=-((t%1)*Math.PI*2)-tw;}}
function moveHandsTo(h){const cur=shownT%12;const d=((h%12)-cur+12)%12;handAnim={from:cur,to:cur+d,t:0};}
function dialAngle(h){return (h/12)*Math.PI*2;}
let dialCur=dialAngle(hourSet),dialTgt=dialCur,twBack=0;
// finish
let beam=null,beamT=-1,bongs=[],bellSwing=0,lightT=-1;
const beamGeo=new THREE.CylinderGeometry(.35,.35,1,10,1,true).translate(0,.5,0);
const beamM=new THREE.MeshBasicMaterial({color:0xaef6ff,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const BEAM0=new V3(CX,WTOP+12.8,CZ);
function makeBeam(){beam=new THREE.Group();const m=new THREE.Mesh(beamGeo,beamM);const core=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));core.scale.set(.35,1,.35);beam.add(m,core);
  beam.position.copy(BEAM0);beam.quaternion.setFromUnitVectors(new V3(0,1,0),GATE.clone().sub(BEAM0).normalize());beam.userData.len=GATE.distanceTo(BEAM0);beam.scale.set(1,.001,1);root.add(beam);
  const end=glowSprite(0xaef6ff,6,.7);end.position.copy(GATE);root.add(end);beam.userData.end=end;end.visible=false;}
function repairedLook(instant){faceM.map=faceM.emissiveMap=faceTexF;faceM.needsUpdate=true;tockFaceM.map=tockFaceM.emissiveMap=tockTex.happy;tockFaceM.needsUpdate=true;
  if(!beam)makeBeam();ticking=true;clockT=TARGET;shownT=TARGET;handAnim=null;
  if(instant){faceM.emissiveIntensity=1.25;beam.scale.set(1,beam.userData.len,1);beamT=99;beam.userData.end.visible=true;spireGlow.material.opacity=.9;}
  else{lightT=0;beamT=0;}}
function finish(){
  doneBuilt=true;strike.rotation.z=-.5;G.shake=.6;
  for(let i=0;i<TARGET;i++)bongs.push(.4+i*.85);
  repairedLook(false);sparks(new V3(CX,F3Y+2.5,CZ),40,0xffd27a,7);shockwave(new V3(CX,F3Y+.1,CZ),9,0x9ff6ff);
  c.complete('The tower ticks again!');c.setProgress('');
  setTimeout(()=>toast('The tower\'s light points the way to the Gate!','gold'),2200);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const p=addPickup(i%5===0?'chip':'bolt',DIAL.x+Math.cos(a)*1.2,F3Y+1.2,DIAL.z-1.8+Math.sin(a)*.8,new V3(Math.cos(a)*2.2,5,Math.sin(a)*2.2-1));root.add(p.m);}
}

// ---------- build the starting / saved state ----------
const savedCogs=c.state==='done'||G.getFlag('clocktower.cogs'),savedPend=c.state==='done'||G.getFlag('clocktower.pendulum');
let doneBuilt=false;
// finished state (at load, or when the mission is completed from outside, e.g. a debug shortcut)
function applyDone(){doneBuilt=true;
  for(const s of sockets)if(!s.filled){const p=cogs.find(q=>!q.dead);installCog(p||{pos:s.pos.clone(),obj:new THREE.Object3D(),mats:[],dead:false},s,true);}
  if(!PEN.hung)hangBob(true);if(!PEN.running)startPendulum(true);
  hourSet=TARGET;dialCur=dialTgt=dialAngle(TARGET);if(!ticking)repairedLook(true);strike.rotation.z=-.5;}
if(c.state!=='done'){if(savedCogs){for(const s of sockets)installCog({pos:s.pos.clone(),obj:new THREE.Object3D(),mats:[],dead:false},s,true);}else spawnCogs();
  if(savedPend){hangBob(true);startPendulum(true);}else spawnBob();}
else applyDone();
setHands(shownT);sFlush();
// a few bolts along the climb
for(const [x,y,z] of [[647.5,1.4,-39],[647.5,2.8,-41.3],[647.5,4.2,-43.6],[647.5,5.6,-45.9],[662.4,F1Y,-40.5],[662.4,F1Y,-45.5],[648,F2Y,-41],[648,F2Y,-45],[656,F3Y,-36]]){const p=addPickup('bolt',x,y,z);root.add(p.m);}

// =================== PER-FRAME ===================
let lastPT=0,T=0,chkT=0;const _v=new V3(),_w=new V3();
function punchHit(x,y,z,range){const p=player.pos;const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d>range||Math.abs(y-(p.y+.7))>1.4)return false;if(d<.4)return true;return (dx*Math.sin(player.facing)+dz*Math.cos(player.facing))/d>.3;}
function onPunch(){
  // escapement lever (F2)
  if(punchHit(LEV.x,F2Y+1.5,IZ0+.4,1.7)){sparks(_v.set(LEV.x,F2Y+1.7,IZ0+.6),10,0xffd27a,4);sfx.clang(.7);
    if(PEN.running)toast('The escapement is ticking happily already.','');else if(!PEN.hung){toast('Clunk... the lever moves, but there\'s no weight on the pendulum! Hang the weight on the hook first.','warn');lever.userData.wob=.5;}else startPendulum(false);return;}
  // hand dial (F3)
  if(punchHit(DIAL.x,F3Y+1.5,DIAL.z-.5,1.9)&&player.pos.z<DIAL.z-.2){if(c.state==='done'){toast('The hands are set — tick, tock!','');return;}
    hourSet=hourSet%12+1;dialTgt+=Math.PI/6;sparks(_v.set(DIAL.x,F3Y+2.45,DIAL.z-.6),10,0xffd27a,3);sfx.clang(.5);tone(1200,.05,'square',.05);tone(800,.06,'square',.05,null,.07);
    moveHandsTo(hourSet);toast(`The hands swing to ${hourSet} o'clock.`,'');updProgress();return;}
  // STRIKE lever (F3)
  if(punchHit(STK.x,F3Y+1.6,STK.z,1.6)){if(c.state==='done'){toast('BONNNG! (It still works.)','');tone(196,1.2,'sine',.12);return;}
    strike.userData.wob=.6;sfx.clang(.8);
    if(hourSet===TARGET)finish();
    else{tone(150,.5,'sawtooth',.08,80);toast(`BZZT! ${hourSet} o'clock isn't star time. Check the Star Chart — where does the LANTERN STAR shine?`,'warn');}}
}
function validSpot(p){const x=p.pos.x,z=p.pos.z,y=p.pos.y;
  if(p.pos.distanceTo(p.home)<.6)return true;
  if(x<IX0||x>IX1||z<IZ0||z>IZ1)return false;
  if(p.type==='cog'){if(x<STX[1]+.2&&z>-48.6&&z<STZ0+.2)return true;return Math.abs(y)<.5||Math.abs(y-F1Y)<.5;}
  return Math.abs(y-F2Y)<.5;}
function respawnProp(p,msg){releaseTK(p);puff(_v.set(p.pos.x,p.pos.y+.3,p.pos.z),6,0xcfd3ff,.7);p.pos.copy(p.home);p.vel.set(0,0,0);p.sleep=false;p.sleepT=0;p.thrown=false;p.lostT=0;setGlow(p,0,0);
  sparks(_w.set(p.pos.x,p.pos.y+.3,p.pos.z),14,0x7ff3ff,3);toast(msg,'warn');}
G.onTick(dt=>{
  if(c.state==='done'&&!doneBuilt)applyDone();
  if(G.currentRegion!=='afterlight')return;
  T+=dt;
  // ---- gear wheel lift + gear train ----
  if(WH.run){WH.spd=Math.min(WH.max,WH.spd+dt*.25);}
  if(WH.spd>0){WH.ang+=WH.spd*dt;if(WH.ang>Math.PI*1.5)WH.ang-=Math.PI*2;for(const w of wheels)w.rotation.z+=WH.spd*dt;placePlats(false);
    const base=WH.spd*1.1;for(const t of train)if(t.m&&!flyers.some(f=>f.m===t.m))t.m.rotation.z+=t.dir*base*1.2/t.r*dt;}
  // ---- flying cogs ----
  for(let i=flyers.length-1;i>=0;i--){const f=flyers[i];f.t=Math.min(1,f.t+dt/.45);const k=f.t*f.t*(3-2*f.t);f.m.position.lerpVectors(f.from,f.to,k);f.m.position.y+=Math.sin(f.t*Math.PI)*.6;f.m.rotation.x=lerp(-Math.PI/2,0,k);if(f.t>=1){f.m.position.copy(f.to);f.m.rotation.x=0;flyers.splice(i,1);sparks(f.to,12,0xffd27a,3);}}
  // ---- sockets glow pulse / cogs snap ----
  const pulse=.35+.25*Math.sin(T*4);for(const s of sockets)if(!s.filled)s.sp.material.opacity=pulse;
  for(const p of cogs){if(p.dead||(tk.obj===p&&tk.state==='charging'))continue;_v.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
    let best=null,bd=1.6;for(const s of sockets){if(s.filled)continue;const d=_v.distanceTo(s.pos);if(d<bd){bd=d;best=s;}}if(best)installCog(p,best,false);}
  // ---- pendulum ----
  if(bob&&!bob.dead&&!(tk.obj===bob&&tk.state==='charging')){_v.set(bob.pos.x,bob.pos.y+bob.h/2,bob.pos.z);if(_v.distanceTo(_w.set(PEN.x,PEN.y-PEN.L,PEN.z))<1.7)hangBob(false);}
  if(!PEN.hung)hookGlow.material.opacity=pulse;
  if(PEN.running){PEN.amp=lerp(PEN.amp,PEN.want,1-Math.exp(-dt*.8));PEN.ph+=dt*Math.PI*2/3.2;const prev=pend.rotation.x;pend.rotation.x=PEN.amp*Math.sin(PEN.ph);
    if(Math.sign(prev)!==Math.sign(pend.rotation.x)&&PEN.amp>.2){const dd=player.pos.distanceTo(_v.set(PEN.x,F2Y,PEN.z));if(dd<30)tone(Math.sin(PEN.ph)>0?1180:880,.05,'square',.03*clamp(1-dd/30,0,1));}
    if(PEN.amp>.08&&!player.dead){const ph=pend.rotation.x,by=PEN.y-PEN.L*Math.cos(ph),bz=PEN.z-PEN.L*Math.sin(ph),p=player.pos;
      if(Math.abs(p.x-PEN.x)<.5){const cy=clamp(by,p.y,p.y+player.h),cz=clamp(bz,p.z-.3,p.z+.3);if(Math.hypot(by-cy,bz-cz)<.85){hurtPlayer(12,p.x<PEN.x?-1:1,0,9);G.sfx.clang(.8);}}}}
  // lever / strike wobble
  if(lever.userData.wob>0){lever.userData.wob-=dt;lever.rotation.x=.7+Math.sin(lever.userData.wob*30)*.15*lever.userData.wob;}
  if(strike.userData.wob>0){strike.userData.wob-=dt;if(c.state!=='done')strike.rotation.z=.5-Math.sin(strike.userData.wob/.6*Math.PI)*1.0;}
  // ---- hatch ----
  if(hatchOpen&&hatchT<1){hatchT=Math.min(1,hatchT+dt/1.2);hatch.rotation.z=-hatchT*hatchT*1.5;if(hatchT>=1){sfx.clang(.5);puff(_v.set((HATCH.x0+HATCH.x1)/2,F3Y+.2,(HATCH.z0+HATCH.z1)/2),5,0xcfd3ff,.6);}}
  if(!hatchOpen&&player.onLadder&&player.pos.y>F3Y-3&&Math.abs(player.pos.x-LX)<1)toast('The hatch is locked shut! It opens when the pendulum is ticking again.','warn');
  // ---- punches ----
  if(player.punchT>lastPT+.05)onPunch();lastPT=player.punchT;
  // ---- hand dial + clock hands ----
  dialCur=lerp(dialCur,dialTgt,1-Math.exp(-dt*10));dialHand.rotation.z=-dialCur;
  if(handAnim){handAnim.t=Math.min(1,handAnim.t+dt/.5);const k=handAnim.t*handAnim.t*(3-2*handAnim.t);shownT=lerp(handAnim.from,handAnim.to,k);if(handAnim.t>=1){shownT=handAnim.to%12;handAnim=null;}setHands(shownT);}
  else if(ticking){clockT+=dt/60;const disp=Math.floor(clockT*60)/60;if(disp!==shownT){shownT=disp;setHands(shownT);if(player.pos.distanceTo(_v.set(CX,F3Y,CZ))<12)tone(1500,.03,'square',.02);}}
  else{twitchT-=dt;if(twitchT<0){twitchT=rand(1.5,3.5);twBack=.12;setHands(shownT,.08);if(player.pos.distanceTo(_v.set(CX,0,CZ))<30)tone(400,.04,'square',.02);}else if(twBack>0){twBack-=dt;if(twBack<=0)setHands(shownT);}}
  // ---- finish FX ----
  if(lightT>=0&&lightT<1){lightT=Math.min(1,lightT+dt/2.5);faceM.emissiveIntensity=lerp(.35,1.25,lightT);spireGlow.material.opacity=lerp(.55,.95,lightT);}
  if(beam&&beamT>=0&&beamT<99){beamT+=dt;const k=clamp((beamT-.8)/1.4,0,1);beam.scale.set(1+(1-k)*2,Math.max(.001,beam.userData.len*k),1+(1-k)*2);if(k>=1){beam.userData.end.visible=true;beamT=99;G.shake=.3;}}
  if(beam&&beamT>=99){beamM.opacity=.35+.15*Math.sin(T*2);beam.userData.end.material.opacity=.5+.2*Math.sin(T*3);}
  for(let i=bongs.length-1;i>=0;i--){bongs[i]-=dt;if(bongs[i]<=0){bongs.splice(i,1);const v=clamp(1-player.pos.distanceTo(_v.set(CX,WTOP,CZ))/90,.15,1);tone(196,1.8,'sine',.2*v);tone(392,1.4,'sine',.08*v);tone(587,1.0,'triangle',.04*v);bellSwing=1;sparks(_v.set(CX,WTOP+3,CZ),12,0xffd27a,5);}}
  if(bellSwing>0){bellSwing=Math.max(0,bellSwing-dt*.9);}bell.rotation.z=Math.sin(T*5)*.35*bellSwing;bell.userData.core.material.opacity=.35+bellSwing*.5;
  tipStar.material.opacity=.6+.3*Math.sin(T*2.3);
  // ---- Tock ----
  tock.position.y=1.45+Math.sin(T*2)*.12;{const dx=player.pos.x-TOCKP.x,dz=player.pos.z-TOCKP.z;if(dx*dx+dz*dz<100){const want=Math.atan2(dx,dz);let d=want-tock.rotation.y;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;tock.rotation.y+=d*(1-Math.exp(-dt*4));}}
  tock.rotation.z=c.state==='done'?Math.sin(T*3)*.12:Math.sin(T*1.3)*.05;
  // ---- Spirit Chute ----
  if(!chuteBusy&&!G.regionLock&&Math.abs(player.pos.y-F3Y)<.6&&Math.hypot(player.pos.x-CHUTE.x,player.pos.z-CHUTE.z)<.9){chuteBusy=true;tone(500,.6,'sine',.08,1400);toast('Wheee! Down the Spirit Chute!','good');G.fade(true,350);
    setTimeout(()=>{player.pos.set(CX,0,-31.2);player.vel.set(0,0,0);player.checkpoint.copy(player.pos);G.fade(false,500);chuteBusy=false;puff(_v.set(CX,.3,-31.2),8,0xb58cff,.8);},420);}
  chuteGlow.material.opacity=.45+.2*Math.sin(T*3);
  // ---- auto start, lost props ----
  chkT-=dt;if(chkT<=0){chkT=.5;const p=player.pos;
    if(c.state==='todo'&&p.x>IX0&&p.x<IX1&&p.z>IZ0&&p.z<IZ1-1.5&&p.y<F[1]){c.start();updProgress();}
    for(const q of [...cogs,bob]){if(!q||q.dead||q.held)continue;if(validSpot(q)&&!(q.groundCol&&q.groundCol.moving)){q.lostT=0;continue;}q.lostT+=.5;
      if(q.lostT>(q.groundCol&&q.groundCol.moving?4:2.5))respawnProp(q,q.type==='cog'?'The cog blinked back to where it fell. Try again!':'The pendulum weight blinked back to the south side of the floor.');}}
});
updProgress();
window.MLRE.clocktower={c,sockets,cogs,get bob(){return bob;},PEN,WH,plats,hatch:()=>({open:hatchOpen,col:hatchCol}),get hour(){return hourSet;},TARGET,DIAL,STK,LEV,CHUTE,HATCH,LX,COGHOME,BOBHOME,train,faceM};
