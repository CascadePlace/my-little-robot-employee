// ================= SIDE MISSION: STARLIGHT LANES (Afterlight, west of the plaza) =================
// A ribbon of starlight laid across a floating island. Lift a glowing orb with your mind,
// charge, and bowl it at ten crystal-and-brass spirit pins. 3 frames x 2 throws: 15 pins wins,
// or one STRIKE. Pins are simulated here (tilt + slide + domino), props stay with the engine.
// The lane is built in a LOCAL frame (same numbers as the old factory lane: bowler at low x,
// pins at high x) inside a group turned 180 degrees, so in the world the lane runs from the
// zone's east entrance (facing the plaza) westwards: world x = GX - local x, world z = GZ - local z.
const M3=window.MLRE;
const {THREE,V3,mat,mesh,box,boxGeo,props,addProp,PROPNAME,addPickup,makeSign,makeHuman,player,tk,enemies,toast,sfx,tone,noise,sparks,puff,tex,makeCanvas,rand,lerp,clamp,registerChallenge,onTick,T}=M3;
const RG=M3.regions.afterlight,R=RG.root,scene=M3.scene;

const c=registerChallenge({id:'bowling',name:'Starlight Lanes',where:'west of the plaza',region:'afterlight',kind:'side'});
const GX=566.5,GZ=35;                       // local -> world: (GX-x, y, GZ-z)
const LZ=13,FX=11,LX0=6.5,LX1=24.2,PX0=19.5,PZ0=11.2,PZ1=14.8,GUT=1.2,PIN_H=.75,PIN_R=.13,NEED=15;
const DOM_R=.2,DOM_P=.5,SLIDE_P=.45,HEAD_X=20.6,ROW=.48,COLW=.55;
const wx=x=>GX-x,wz=z=>GZ-z;
const LG=new THREE.Group();LG.position.set(GX,0,GZ);LG.rotation.y=Math.PI;R.add(LG);
const add=o=>{LG.add(o);return o;};
// collider (world AABB) + mesh (in the region root) from local coordinates
function lbox(x1,y1,z1,x2,y2,z2,m,o={}){const a=wx(x2),b=wx(x1),c1=wz(z2),d=wz(z1);if(o.collide!==false)box(a,y1,c1,b,y2,d,null);
  if(m){const k=mesh(boxGeo(b-a,y2-y1,d-c1,o.tile??2),m,o.cast??true);k.position.set((a+b)/2,(y1+y2)/2,(c1+d)/2);R.add(k);return k;}}
const add2=(o,parent=R)=>{parent.add(o);return o;};
const glowSprite=(col,s,op=.6)=>{const g=new THREE.Sprite(new THREE.SpriteMaterial({map:T.glow,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:op}));g.scale.setScalar(s);return g;};
const addM=col=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});

// ---- lane surface: a ribbon of night sky with constellations, guide stars, a red foul line ----
const LANE_W=2.4,LANE_L=LX1-LX0,PXM=2048/LANE_L;
const laneTex=tex(2048,256,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#1a1450');gr.addColorStop(.6,'#24196a');gr.addColorStop(1,'#140f3c');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(150,130,255,.16)';g.lineWidth=1;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(0,i*16);g.lineTo(w,i*16);g.stroke();}
  for(let i=0;i<700;i++){const a=Math.random();g.fillStyle=`rgba(${200+a*55|0},${210+a*45|0},255,${.25+a*.6})`;const s=a>.93?3:a>.7?2:1;g.fillRect(Math.random()*w,Math.random()*h,s,s);}
  const X=x=>(x-LX0)*PXM,Z=z=>(z-(LZ-LANE_W/2))/LANE_W*h;
  // constellations (little star maps joined by faint lines)
  const star=(x,y,r)=>{const sg=g.createRadialGradient(x,y,0,x,y,r*3);sg.addColorStop(0,'rgba(255,255,255,1)');sg.addColorStop(.3,'rgba(190,220,255,.7)');sg.addColorStop(1,'rgba(120,160,255,0)');g.fillStyle=sg;g.fillRect(x-r*3,y-r*3,r*6,r*6);};
  for(const cx of [X(7.6),X(12.6),X(16.4)]){const pts=[];for(let i=0;i<6;i++)pts.push([cx+rand(-90,90),rand(30,h-30)]);
    g.strokeStyle='rgba(170,200,255,.35)';g.lineWidth=2;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();pts.forEach(([x,y])=>star(x,y,rand(2.5,4.5)));}
  g.fillStyle='#120c33';g.fillRect(X(PX0),0,w-X(PX0),h); // pin deck
  g.strokeStyle='rgba(255,210,120,.18)';for(let i=0;i<w;i+=24){g.beginPath();g.moveTo(X(PX0)+i,0);g.lineTo(X(PX0)+i,h);g.stroke();}
  g.fillStyle='#ffd36a';g.fillRect(X(PX0)-6,0,6,h);
  g.fillStyle='#ff3b5c';g.fillRect(X(FX)-8,0,16,h); // foul line
  g.fillStyle='#fff';g.font='bold 22px Trebuchet MS';g.save();g.translate(X(FX)-26,h/2);g.rotate(Math.PI/2);g.textAlign='center';g.fillText('FOUL LINE',0,0);g.restore();
  for(let i=0;i<7;i++){const z=LZ-.9+i*.3,x=FX+3.2+Math.abs(i-3)*.35;star(X(x),Z(z),5);g.fillStyle='rgba(120,230,255,.9)';g.beginPath();g.moveTo(X(x+.35),Z(z));g.lineTo(X(x),Z(z-.09));g.lineTo(X(x),Z(z+.09));g.closePath();g.fill();}
  for(let i=0;i<5;i++)star(X(FX-1.6),Z(LZ-.8+i*.4),4);
  g.save();g.translate(X(FX-3.8),h/2);g.rotate(Math.PI/2);g.fillStyle='rgba(150,220,255,.9)';g.font='bold 46px Trebuchet MS';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#7fd8ff';g.shadowBlur=14;g.fillText('STARLIGHT LANES',0,0);g.restore();
},false);
const laneM=mat({map:laneTex,emissive:0xffffff,emissiveMap:laneTex,emissiveIntensity:.6,roughness:.3,metalness:.1});
const lane=add(mesh(new THREE.PlaneGeometry(LANE_L,LANE_W),laneM,false));lane.rotation.x=-Math.PI/2;lane.position.set((LX0+LX1)/2,.012,LZ);
const foul=add(mesh(new THREE.PlaneGeometry(.12,LANE_W+.7),new THREE.MeshBasicMaterial({color:0xff3355}),false));foul.rotation.x=-Math.PI/2;foul.position.set(FX,.016,LZ);
const foulG=add(glowSprite(0xff3355,1.2,.5));foulG.position.set(FX,.15,LZ-LANE_W/2-.45);const foulG2=add(glowSprite(0xff3355,1.2,.5));foulG2.position.set(FX,.15,LZ+LANE_W/2+.45);
const gutM=mat({color:0x0d0a26,roughness:.4,metalness:.5,emissive:0x2a1f6a,emissiveIntensity:.5});
for(const s of [-1,1]){const gm=add(mesh(new THREE.PlaneGeometry(PX0-FX,.32),gutM,false));gm.rotation.x=-Math.PI/2;gm.position.set((FX+PX0)/2,.014,LZ+s*1.36);}
// glowing light ribbons along both edges, and starlight arches over the lane
const ribM=addM(0x7fe8ff),ribGeo=new THREE.BoxGeometry(LX1-LX0,.03,.06);
for(const s of [-1,1]){const r=add(new THREE.Mesh(ribGeo,ribM));r.position.set((LX0+LX1)/2,.03,LZ+s*1.56);}
const archGeo=new THREE.TorusGeometry(2.1,.035,6,40,Math.PI),archMs=[addM(0x9f8cff),addM(0x7fe8ff)],archStars=[];
[8.6,12.8,16.4].forEach((x,i)=>{const a=add(new THREE.Mesh(archGeo,archMs[i%2]));a.rotation.y=Math.PI/2;a.position.set(x,0,LZ);const s=add(glowSprite(i%2?0x9ff0ff:0xc8b8ff,.9,.9));s.position.set(x,2.1,LZ);archStars.push(s);});

// ---- pit: crystal backstop + low side walls (collide, so orbs stay in), star scoreboard above ----
const crysM=mat({color:0x2a1d5c,emissive:0x5b3cff,emissiveIntensity:.45,roughness:.25,metalness:.2});
lbox(24.2,0,PZ0,24.6,1.7,PZ1,crysM);
lbox(PX0,0,PZ0-.2,24.6,.45,PZ0,crysM,{tile:1});lbox(PX0,0,PZ1,24.6,.45,PZ1+.2,crysM,{tile:1});
const edgeGeo=new THREE.BoxGeometry(24.6-PX0,.03,.24),edgeM=addM(0xb8a8ff);for(const z of [PZ0-.1,PZ1+.1]){const e=add(new THREE.Mesh(edgeGeo,edgeM));e.position.set((PX0+24.6)/2,.465,z);}
const topE=add(new THREE.Mesh(new THREE.BoxGeometry(.42,.03,PZ1-PZ0),edgeM));topE.position.set(24.4,1.715,LZ);
const brassM=mat({color:0xd9a441,metalness:.9,roughness:.3,emissive:0x3a2400,emissiveIntensity:.4});
const postGeo=new THREE.BoxGeometry(.12,1.9,.12);for(const z of [PZ0-.1,PZ1+.1]){const m=add(mesh(postGeo,brassM));m.position.set(24.4,2.6,z);const s=add(glowSprite(0xffd890,.7,.8));s.position.set(24.4,3.62,z);}
const boardC=makeCanvas(512,224),boardG=boardC.getContext('2d');const boardT=new THREE.CanvasTexture(boardC);boardT.colorSpace=THREE.SRGBColorSpace;
const board=add(mesh(new THREE.PlaneGeometry(3.4,1.5),new THREE.MeshBasicMaterial({map:boardT,toneMapped:false}),false));board.position.set(24.28,2.75,LZ);board.rotation.y=-Math.PI/2;
// crystals around the pit, floating motes over the lane
const cryGeo=new THREE.OctahedronGeometry(1,0),cryMs=[mat({color:0x8f7bff,emissive:0x6a4cff,emissiveIntensity:.8,roughness:.15,metalness:.1,flatShading:true}),mat({color:0x7fe8ff,emissive:0x2bb8e8,emissiveIntensity:.8,roughness:.15,metalness:.1,flatShading:true})];
const crystals=[];
for(const [x,z,s,k] of [[25.6,10.6,.9,0],[26.2,12.2,.55,1],[25.4,15.6,.7,1],[26.6,14.6,1.1,0],[23.5,9.4,.5,1],[23.2,16.8,.6,0]]){const m=add(mesh(cryGeo,cryMs[k]));m.scale.set(s*.55,s*1.5,s*.55);m.position.set(x,s*1.2,z);m.rotation.set(rand(-.2,.2),rand(0,6),rand(-.2,.2));crystals.push(m);
  if(Math.hypot(x-24.4,z-LZ)>2.2)lbox(x-s*.4,0,z-s*.4,x+s*.4,s*2.2,z+s*.4,null);}
{const n=90,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=rand(LX0,LX1+1.5);pos[i*3+1]=rand(.6,4.2);pos[i*3+2]=LZ+rand(-3.2,3.2);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var motes=add(new THREE.Points(geo,new THREE.PointsMaterial({map:T.glow,color:0xcfe0ff,size:.16,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false})));}
// orb rack (a brass shelf), and the entrance banner
lbox(8.3,0,15.05,10.7,.38,15.65,mat({color:0x1d1640,roughness:.4,metalness:.4,emissive:0x2a1f6a,emissiveIntensity:.4}));
lbox(8.3,.38,15.05,10.7,.44,15.14,brassM,{collide:false});lbox(8.3,.38,15.56,10.7,.44,15.65,brassM,{collide:false});
{const bx=wx(5.0),bc=makeCanvas(512,96),bg=bc.getContext('2d');const gr=bg.createLinearGradient(0,0,512,0);gr.addColorStop(0,'#2a1d6a');gr.addColorStop(.5,'#4a2fa0');gr.addColorStop(1,'#2a1d6a');bg.fillStyle=gr;bg.fillRect(0,0,512,96);
  bg.strokeStyle='#ffd36a';bg.lineWidth=5;bg.strokeRect(4,4,504,88);bg.fillStyle='#fff';bg.font='bold 52px Trebuchet MS';bg.textAlign='center';bg.textBaseline='middle';bg.shadowColor='#9ff0ff';bg.shadowBlur=16;bg.fillText('★ STARLIGHT LANES ★',256,50);
  const bt=new THREE.CanvasTexture(bc);bt.colorSpace=THREE.SRGBColorSpace;const ban=add2(mesh(new THREE.PlaneGeometry(4.6,.86),new THREE.MeshBasicMaterial({map:bt,toneMapped:false,side:THREE.DoubleSide}),false));ban.position.set(bx,3.35,wz(LZ));ban.rotation.y=Math.PI/2;
  for(const z of [LZ-2.55,LZ+2.55]){lbox(4.9,0,z-.1,5.1,3.8,z+.1,brassM);const s=add2(glowSprite(0xffe0a0,.9,.85));s.position.set(bx,3.95,wz(z));}}

// ---- glowing orbs (block props reshaped into spheres) ----
PROPNAME.ball='starlight orb';
const BALL_R=.34,ballGeo=new THREE.SphereGeometry(BALL_R,20,14),holeGeo=new THREE.CircleGeometry(.05,10);
const holeM=new THREE.MeshBasicMaterial({color:0x0a0820}),bandBall=new THREE.TorusGeometry(BALL_R,.018,6,24);
const balls=[],_zA=new V3(0,0,1);
[[8.8,0x3f9cff],[9.5,0xb060ff],[10.2,0xffc94a]].forEach(([x,col])=>{
  const p=addProp('block',wx(x),.38,wz(15.35));scene.remove(p.obj);
  const m=mat({color:col,metalness:.55,roughness:.18});const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const s=mesh(ballGeo,m);inner.add(s);
  for(const [a,b] of [[0,.14],[.09,.06],[-.09,.06]]){const h=new THREE.Mesh(holeGeo,holeM);h.position.set(a,b,Math.sqrt(BALL_R*BALL_R-a*a-b*b)+.003);h.quaternion.setFromUnitVectors(_zA,h.position.clone().normalize());inner.add(h);}
  inner.add(new THREE.Mesh(bandBall,new THREE.MeshBasicMaterial({color:new THREE.Color(col).lerp(new THREE.Color(0xffffff),.6)})));
  g.add(glowSprite(col,1.25,.55));
  R.add(g);p.obj=g;p.mats=[m];p.type='ball';p.r=BALL_R;p.h=BALL_R*2;p.inner=inner;p.bounce=.2;p.isBowl=true;p.retT=0;
  p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);
  g.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);balls.push(p);
});

// ---- crystal-and-brass spirit pins ----
const pinGeo=new THREE.LatheGeometry([[0,0],[.07,0],[.11,.06],[.13,.2],[.115,.32],[.07,.44],[.052,.52],[.06,.6],[.07,.67],[.05,.73],[0,PIN_H]].map(([r,y])=>new THREE.Vector2(r,y)),16);
const bandGeo=new THREE.CylinderGeometry(.058,.058,.05,16,1,true),baseGeo=new THREE.CylinderGeometry(.075,.075,.04,16,1,true);
const pinM=new THREE.MeshStandardMaterial({color:0xd8ecff,emissive:0x5a7cff,emissiveIntensity:.45,metalness:.1,roughness:.08,transparent:true,opacity:.9});
const bandM=mat({color:0xd9a441,roughness:.3,metalness:.9,emissive:0x3a2400,emissiveIntensity:.5,side:THREE.DoubleSide});
const pins=[];
for(let r=0;r<4;r++)for(let i=0;i<=r;i++){
  const g=new THREE.Group();g.add(mesh(pinGeo,pinM));for(const y of [.52,.59]){const b=mesh(bandGeo,bandM,false);b.position.y=y;g.add(b);}const bs=mesh(baseGeo,bandM,false);bs.position.y=.02;g.add(bs);add(g);
  pins.push({g,hx:HEAD_X+r*ROW,hz:LZ+(i-r/2)*COLW,x:0,y:0,z:0,vx:0,vy:0,vz:0,dx:1,dz:0,tilt:0,tiltV:0,spin:0,spinV:0,st:'up',rest:true,inPlay:true});
}
const _q2=new THREE.Quaternion(),_ax=new V3(),_up=new V3(0,1,0),_pv=new V3();
const wv=(x,y,z)=>_pv.set(wx(x),y,wz(z));   // local point -> world (scratch vector)
function syncPin(p){p.g.position.set(p.x,p.y,p.z);_ax.set(p.dz,0,-p.dx);if(_ax.lengthSq()<1e-6)_ax.set(0,0,1);_ax.normalize();p.g.quaternion.setFromAxisAngle(_ax,p.tilt).multiply(_q2.setFromAxisAngle(_up,p.spin));}
function standPin(p,show=true){p.x=p.hx;p.z=p.hz;p.y=0;p.vx=p.vy=p.vz=0;p.tilt=p.tiltV=p.spinV=0;p.spin=rand(0,6);p.st=show?'up':'gone';p.rest=true;p.lastBy=p.lastSl=null;p.inPlay=show;p.g.visible=show;syncPin(p);}
pins.forEach(p=>standPin(p));

// ---- sounds (glassy chimes for crystal pins) ----
let dvz=0,clatterN=0,clatterV=0,rollT=0;
const pinDist=()=>player.pos.distanceTo(wv(HEAD_X,0,LZ));
function clatter(){if(!clatterN)return;const v=clamp(clatterV,0,1)*clamp(1-pinDist()/30,.15,1);
  for(let i=0;i<Math.min(clatterN,5);i++){tone(rand(1100,2200),.18,'triangle',.06*v,rand(700,1200),i*.035);tone(rand(2400,3400),.25,'sine',.025*v,null,i*.035+.01);noise(.07,.14*v,rand(3000,6000),'highpass',i*.035);}
  if(clatterN>3)noise(.5,.22*v,2200,'bandpass',.05);clatterN=0;clatterV=0;}
function cheer(big){noise(big?1.8:1,big?.3:.18,1400,'bandpass');noise(big?1.6:.9,.12,600,'bandpass',.1);for(let i=0;i<(big?10:5);i++)tone(rand(500,900),.35,'sine',.03,rand(900,1400),rand(0,.8));
  for(let i=0;i<(big?8:4);i++)tone([1047,1319,1568,2093][i%4],.4,'sine',.035,null,.1+i*.09);if(big)for(let i=0;i<6;i++)noise(.04,.25,3000,'highpass',.3+i*.13);}
function aww(){tone(420,.7,'sine',.05,240);tone(380,.8,'sine',.04,220,.05);noise(.8,.06,700,'bandpass');}

// ---- knocking (all in lane-local coordinates) ----
let G={phase:'idle',frame:1,throwN:1,total:0,frames:[],t:0,ball:null,stray:false,strayT:0,lineWarn:0};
function knock(p,dx,dz,sp,up){if(p.st!=='up')return;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  p.st='fall';p.rest=false;p.dx=dx;p.dz=dz;p.vx=dx*sp;p.vz=dz*sp;p.vy=up;p.tiltV=3.5+sp*.9;p.spinV=rand(-7,7);
  clatterN++;clatterV=Math.max(clatterV,.4+sp/10);if(G.phase!=='rolling'&&G.phase!=='between')G.stray=true;
  if(sp>3)sparks(wv(p.x,.4,p.z),5,0xbfe0ff,3);}
// world position/velocity in; returns pins knocked, leaves the sideways kick (local z) in dvz
function hitPinsWith(px,py,pz,r,vx,vz,hs,isBall){
  px=GX-px;pz=GZ-pz;vx=-vx;vz=-vz;
  if(px<PX0-.6||Math.abs(pz-LZ)>2.2||py>PIN_H)return 0;let n=0;dvz=0;
  for(const p of pins){if(p.st==='gone')continue;const dx=p.x-px,dz=p.z-pz,rr=r+PIN_R;if(dx*dx+dz*dz>rr*rr)continue;
    const l=Math.hypot(dx,dz)||1,ux=vx/(hs||1),uz=vz/(hs||1);
    if(p.st==='up'){knock(p,dx/l+ux*.35,dz/l+uz*.35,Math.min(7,hs*.35+1),rand(0,Math.min(3.5,hs*.18)));n++;if(isBall&&hs>1.5){const side=-dz/l;dvz+=side*hs*.22;}}
    else if(isBall&&hs>2){p.vx+=dx/l*hs*.15+ux*hs*.2;p.vz+=dz/l*hs*.15+uz*hs*.2;p.rest=false;}}
  return n;}
function updatePins(dt){
  for(const p of pins){if(p.st!=='fall'||p.rest)continue;
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=20*dt;
    if(p.y<=0){p.y=0;p.vy=p.vy<-3?-p.vy*.3:0;const f=Math.exp(-3.2*dt);p.vx*=f;p.vz*=f;}
    if(p.x<PX0-1.5){p.x=PX0-1.5;p.vx=Math.abs(p.vx)*.4;}if(p.x>24.05){p.x=24.05;p.vx=-Math.abs(p.vx)*.4;}
    if(p.z<PZ0+.12){p.z=PZ0+.12;p.vz=Math.abs(p.vz)*.4;}if(p.z>PZ1-.12){p.z=PZ1-.12;p.vz=-Math.abs(p.vz)*.4;}
    if(p.tiltV){p.tilt+=p.tiltV*dt;if(p.y===0&&p.tilt>=Math.PI/2){p.tilt=Math.PI/2+Math.round((p.tilt-Math.PI/2)/Math.PI)*Math.PI;p.tiltV=0;clatterN++;clatterV=Math.max(clatterV,.3);}}
    if(p.y===0&&!p.tiltV){const a=p.spinV*dt*.35,ca=Math.cos(a),sa=Math.sin(a),dx=p.dx;p.dx=dx*ca-p.dz*sa;p.dz=dx*sa+p.dz*ca;p.spinV*=Math.exp(-3*dt);}
    p.spin+=p.spinV*dt*.3;
    const hs=Math.hypot(p.vx,p.vz);
    // domino: the falling pin's top sweeps into its neighbours, its base slides into them
    const s=Math.sin(Math.min(p.tilt,Math.PI/2)),tx=p.x+p.dx*s*PIN_H*.85,tz=p.z+p.dz*s*PIN_H*.85;
    for(const q of pins){if(q.st!=='up')continue;
      if(p.tilt>.2&&p.tilt<1.5){const ex=q.x-tx,ez=q.z-tz;if(ex*ex+ez*ez<DOM_R*DOM_R&&q.lastBy!==p){q.lastBy=p;if(Math.random()<DOM_P){knock(q,(q.x-p.x)+p.dx*.4,(q.z-p.z)+p.dz*.4,Math.max(1.6,hs*.8+1.4),rand(0,1.2));continue;}}}
      if(hs>1.2){const ex=q.x-p.x,ez=q.z-p.z;if(ex*ex+ez*ez<.3*.3&&q.lastSl!==p){q.lastSl=p;if(Math.random()<SLIDE_P)knock(q,ex+p.vx*.1,ez+p.vz*.1,hs*.7+.6,rand(0,1));}}}
    if(p.y===0&&!p.tiltV&&hs<.05&&Math.abs(p.spinV)<.15){p.vx=p.vz=0;p.rest=true;}
    syncPin(p);}
}
function pinsResting(){return pins.every(p=>p.rest);}

// ---- orb helpers ----
const _qr=new THREE.Quaternion(),_ra=new V3();
function returnBall(b,fx=true){if(b.held||tk.obj===b)return;if(fx)puff(_pv.set(b.pos.x,b.pos.y+.3,b.pos.z),5,0xb8c8ff,.6);b.pos.copy(b.home);b.vel.set(0,0,0);b.thrown=false;b.sleep=false;b.retT=0;b.obj.position.set(b.pos.x,b.pos.y+b.h/2,b.pos.z);if(fx){sfx.bleep();sparks(_pv.set(b.pos.x,b.pos.y+.5,b.pos.z),6,0x9ff0ff,2);}}
function inPit(o){const x=GX-o.pos.x,z=GZ-o.pos.z;return x>PX0-.4&&x<24.4&&z>PZ0-.3&&z<PZ1+.3;}
function sweepPit(){for(const p of props){if(p.held||p.dead||p.isBowl||!inPit(p))continue;puff(_pv.set(p.pos.x,.4,p.pos.z),5);p.pos.copy(p.home);p.vel.set(0,0,0);p.thrown=false;p.sleep=false;}}

// ---- game flow ----
const barbName='Bowling Barb';
function status(){return `Frame ${G.frame}/3 · Throw ${G.throwN} · ${G.total}/${NEED} pins`;}
let boardDirty=true,boardCS='',boardPh='';
function drawBoard(){
  if(!boardDirty&&c.state===boardCS&&G.phase===boardPh)return;boardDirty=false;boardCS=c.state;boardPh=G.phase;const done=c.state==='done';
  const g=boardG,w=512,h=224;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1c1450');gr.addColorStop(1,'#0c0826');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){g.fillStyle=`rgba(200,220,255,${Math.random()*.5})`;g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  g.strokeStyle='#ffd36a';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd36a';g.font='bold 38px Trebuchet MS';g.fillText('★ STARLIGHT LANES ★',w/2,40);
  g.font='bold 26px Trebuchet MS';
  if(done){g.fillStyle='#7dffb0';g.fillText('CHAMPION OF THE STARS!',w/2,100);g.fillStyle='#cfe0ff';g.font='22px Trebuchet MS';g.fillText('Free play — bowl for fun',w/2,150);}
  else if(c.state!=='active'){g.fillStyle='#fff';g.fillText(G.phase==='over'?'OUT OF FRAMES — '+G.total+' PINS':'TALK TO BOWLING BARB',w/2,100);g.font='22px Trebuchet MS';g.fillStyle='#cfe0ff';g.fillText(`Knock down ${NEED} pins in 3 frames`,w/2,145);g.fillText('...or roll ONE STRIKE to win!',w/2,178);}
  else{for(let f=0;f<3;f++){const x=40+f*148;g.strokeStyle=f+1===G.frame?'#ffd36a':'#4a4688';g.lineWidth=3;g.strokeRect(x,72,136,74);g.fillStyle='#9fc0ff';g.font='16px Trebuchet MS';g.fillText('FRAME '+(f+1),x+68,86);
      const fr=G.frames[f]||[];g.fillStyle='#fff';g.font='bold 30px Trebuchet MS';g.fillText(fr[0]===undefined?'·':fr[0]===10?'X':fr[0]===0?'-':fr[0],x+40,122);g.fillText(fr[1]===undefined?'·':(fr[0]+fr[1]===10?'/':fr[1]===0?'-':fr[1]),x+96,122);}
    g.fillStyle='#ffd36a';g.font='bold 30px Trebuchet MS';g.fillText(`PINS ${G.total} / ${NEED}`,w/2,186);}
  boardT.needsUpdate=true;}
function rackPins(all){for(const p of pins){if(all||p.st==='up')standPin(p,true);else standPin(p,false);}tone(1568,.3,'sine',.05*clamp(1-pinDist()/30,0,1));tone(2093,.4,'sine',.04*clamp(1-pinDist()/30,0,1),null,.08);puff(wv(HEAD_X+.7,.3,LZ),6,0xb8c8ff,.8);sparks(wv(HEAD_X+.7,.6,LZ),10,0x9ff0ff,2);}
function restorePins(){for(const p of pins){if(p.inPlay)standPin(p,true);else standPin(p,false);}}
function ready(){G.phase='ready';G.t=0;G.ball=null;for(const b of balls)if(!b.held&&(b.pos.distanceTo(b.home)>1||inPit(b)))returnBall(b);c.setProgress(status());}
function beginGame(){boardDirty=true;G={phase:'ready',frame:1,throwN:1,total:0,frames:[],t:0,ball:null,stray:false,strayT:0,lineWarn:0};c.start();rackPins(true);sweepPit();ready();toast('Frame 1 — grab a starlight orb from the rack and BOWL!','good');}
function win(how){G.phase='idle';c.setProgress('');c.complete(how);cheer(true);M3.shake=Math.max(M3.shake,.2);
  const sx=FX-1.5;for(let i=0;i<26;i++)addPickup(Math.random()<.6?'bolt':'nut',wx(sx+rand(-.4,.4)),1.6,wz(LZ+rand(-.4,.4)),new V3(rand(-1.5,4),rand(5,9),rand(-3,3)));
  addPickup('chip',wx(sx),1.6,wz(LZ),new V3(1.5,7,0));sparks(wv(HEAD_X,1,LZ),40,0xffd36a,7);sparks(wv(HEAD_X,1.5,LZ),30,0x9ff0ff,6);G.fire=2.2;
  setTimeout(()=>toast(`${barbName}: "Bowled over! The stars are applauding, Boltley!"`,'gold'),1400);}
function scoreThrow(){
  let n=0,left=0;for(const p of pins){if(!p.inPlay)continue;if(p.st!=='up')n++;else left++;}
  boardDirty=true;G.total+=n;const f=G.frame-1;(G.frames[f]=G.frames[f]||[]).push(n);
  if(G.throwN===1&&n===10){toast('STRIKE!!! The whole sky lights up!','gold');win('STRIKE!');return;}
  if(n===0){toast(Math.random()<.5?'Gutter orb... a shooting star says "awww"':'Gutter orb... even the pins are twinkling with laughter.','warn');aww();}
  else if(G.throwN===2&&left===0){toast(`SPARE! ${n} pins — stellar work!`,'good');cheer(false);}
  else if(n>=7){toast(`${n} pins! KER-TINKLE!`,'good');cheer(false);}
  else toast(n===1?'1 pin. It counts!':`${n} pins down!`,'');
  if(G.total>=NEED){win(G.total+' pins!');return;}
  if(G.throwN===1&&left>0){G.throwN=2;G.next='second';}
  else{G.frame++;G.throwN=1;G.next='rack';}
  if(G.frame>3){G.phase='over';G.t=0;c.setProgress(`Out of frames (${G.total} pins) — talk to Barb`);
    setTimeout(()=>{if(G.phase==='over')toast(`Out of frames: ${G.total}/${NEED} pins. Talk to ${barbName} to try again!`,'warn');},1300);return;}
  G.phase='between';G.t=0;c.setProgress(status());}

// ---- host: Bowling Barb, a friendly lane spirit ----
let restartOnEnd=false;
const barb=makeHuman(556.6,0,17.4,1.15,{name:barbName,skin:0xc9d4ff,shirt:0x7a4fd8,pants:0x24204a,hat:0x3fc8e8,
  lines:()=>{restartOnEnd=false;
    if(c.state==='done')return["Boltley! My champion of the Starlight Lanes!","The lane's open for free play any time. The pins don't mind — they've been knocked over since the dawn of time.","Now float along and see what else Afterlight has for you, superstar."];
    if(c.state==='active'&&G.phase!=='over')return[`Frame ${G.frame} of 3, throw ${G.throwN}. You've got ${G.total} pins — you need ${NEED}.`,"Tip: stand behind the red line, look straight down the lane at the front pin, then HOLD RIGHT-CLICK to charge and let go.","A STRIKE wins it outright. No pressure, sugar."];
    if(G.phase==='over'){restartOnEnd=true;return[`Ooh, ${G.total} pins! So close I could smell the stardust.`,"The pins are all floated back into place. Same rules: "+NEED+" pins in 3 frames, or one STRIKE. Go get 'em!"];}
    restartOnEnd=true;return["Well hey there, little bolt! I'm Bowling Barb. I've been bowling on this lane since before the stars were switched on.",
      "Welcome to the STARLIGHT LANES! RIGHT-CLICK to lift a glowing orb off the rack with your mind, HOLD RIGHT-CLICK to charge, and let go to bowl it down the lane.",
      "Stay BEHIND the glowing red foul line when you throw, or the night-sky referee gets grumpy. And the throw doesn't count.",
      `You get 3 frames, two throws each. Knock down ${NEED} crystal pins in total — or roll a STRIKE for an instant win!`,"Let's BOWL!"];},
  onEnd:()=>{if(restartOnEnd)beginGame();else if(G.phase!=='rolling')for(const b of balls)if(b.pos.distanceTo(b.home)>1&&!b.thrown)returnBall(b);}});
RG.objects.push(barb.g);
makeSign(558.6,0,25.4,Math.PI/2,'SIDE MISSION: STARLIGHT LANES',["SIDE MISSION: STARLIGHT LANES.","Lift a starlight orb (RIGHT-CLICK), charge it (HOLD RIGHT-CLICK) and bowl it down the lane from behind the red foul line.",`${NEED} pins in 3 frames wins. A STRIKE wins instantly. Talk to Bowling Barb to start!`],'#3a2a8a');
RG.objects.push(scene.children[scene.children.length-1]);

// ---- tick ----
onTick(dt=>{
  if(M3.currentRegion!=='afterlight')return;
  G.t+=dt;const tm=M3.time;
  // ambience: twinkling arch stars, drifting motes, crystals breathing; win fireworks
  for(let i=0;i<archStars.length;i++)archStars[i].material.opacity=.6+Math.sin(tm*3+i*2)*.3;
  motes.rotation.x=Math.sin(tm*.3)*.02;motes.position.y=Math.sin(tm*.7)*.15;
  for(let i=0;i<crystals.length;i++)crystals[i].rotation.y+=dt*.3*(i%2?1:-1);
  if(G.fire>0){G.fire-=dt;if(Math.random()<.35)sparks(wv(rand(FX,24),rand(2.5,5),LZ+rand(-3,3)),10,[0xffd36a,0x9ff0ff,0xc8a8ff,0xff8ac8][Math.floor(rand(0,4))],5);}
  // detect throws
  for(const p of props){if(p.dead)continue;if(p.thrown&&!p._bwW){p._bwW=true;onThrow(p);}else if(!p.thrown)p._bwW=false;}
  // orbs: roll on the lane, gutters, return when stuck past the line
  for(const b of balls){
    b.obj.rotation.set(0,0,0);
    if(b.held){b.retT=0;continue;}
    const lx=GX-b.pos.x,lz=GZ-b.pos.z;
    const onLane=lx>LX0&&lx<LX1&&Math.abs(lz-LZ)<1.6&&b.pos.y<.3;
    if(b.thrown&&lx>FX&&b.thrownT>.08&&!b.grounded)b.vel.y-=22*dt; // a bowling orb wants the lane
    if(onLane&&b.grounded){const f=Math.exp(-6*dt);b.vel.x/=f;b.vel.z/=f;const k=Math.exp(-(Math.hypot(b.vel.x,b.vel.z)<4?1.6:.3)*dt);b.vel.x*=k;b.vel.z*=k;
      if(lx>FX&&lx<PX0&&Math.abs(lz-LZ)>GUT){const s=Math.sign(lz-LZ);b.pos.z=GZ-lerp(lz,LZ+s*1.36,.3);b.vel.z*=.5;}}
    const hs=Math.hypot(b.vel.x,b.vel.z);if(hs>20&&lx>FX-1){b.vel.x*=20/hs;b.vel.z*=20/hs;}
    if(b.grounded&&hs>.05){_ra.set(b.vel.z,0,-b.vel.x).normalize();b.inner.quaternion.premultiply(_qr.setFromAxisAngle(_ra,hs*dt/BALL_R));}
    else if(!b.grounded&&b.spin.lengthSq()>1e-6)b.inner.quaternion.premultiply(_qr.setFromAxisAngle(_ra.set(b.spin.x,b.spin.y,b.spin.z).normalize(),b.spin.length()*dt*.5));
    if(onLane&&b.grounded&&hs>2&&lx>FX-1){rollT-=dt;if(rollT<=0){rollT=.11;const v=clamp(1-b.pos.distanceTo(player.pos)/25,0,1);noise(.16,.05*v*Math.min(1,hs/10),160+hs*8);if(Math.random()<.3)sparks(_pv.set(b.pos.x,.05,b.pos.z),2,0x9ff0ff,1.2);}}
    if(G.phase!=='rolling'&&(b.sleep||hs<1.5)&&!b.thrown&&lx>FX&&lx<24.6&&Math.abs(lz-LZ)<2.4){b.retT+=dt;if(b.retT>1.5)returnBall(b);}else b.retT=0;
  }
  // anything moving into the pins knocks them
  for(const p of props){if(p.held||p.dead||p.sleep)continue;const hs=Math.hypot(p.vel.x,p.vel.z)+Math.abs(p.vel.y)*.3;if(hs<1.5)continue;
    const n=hitPinsWith(p.pos.x,p.pos.y,p.pos.z,p.r,p.vel.x,p.vel.z,hs,true);if(n){p.vel.x*=Math.pow(.8,n);p.vel.z=p.vel.z*Math.pow(.8,n)-dvz;M3.shake=Math.max(M3.shake,.06);}}
  if(!player.dead){const hs=Math.max(2.5,Math.hypot(player.vel.x,player.vel.z));if(hitPinsWith(player.pos.x,player.pos.y,player.pos.z,player.r+.05,player.vel.x,player.vel.z,hs,false)&&G.phase==='ready')toast("REF: Hey! Pins are for ORBS, not bolts!",'warn');}
  for(const e of enemies){if(e.dead||e.dormant||e.away||GX-e.pos.x<PX0-1)continue;hitPinsWith(e.pos.x,e.pos.y,e.pos.z,e.r,e.vel.x,e.vel.z,Math.max(2.5,Math.hypot(e.vel.x,e.vel.z)),false);}
  updatePins(dt);clatter();
  // foul-line referee while waiting to throw
  const plx=GX-player.pos.x,plz=GZ-player.pos.z;
  if(G.phase==='ready'&&plx>FX+.1&&plx<PX0&&Math.abs(plz-LZ)<1.6&&player.pos.y<1){if(tm-G.lineWarn>6){G.lineWarn=tm;toast('REF: Psst — throw from BEHIND the red foul line!','warn');}}
  // phases
  if(G.phase==='rolling'){const b=G.ball,bs=b?Math.hypot(b.vel.x,b.vel.z):0,gone=!b||b.held||b.dead||bs<.6||GX-b.pos.x>24.3||Math.abs(GZ-b.pos.z-LZ)>3;
    if((G.t>1.4&&pinsResting()&&gone)||(G.t>2.5&&pinsResting()&&!pins.some(p=>p.st==='up'&&p.inPlay))||G.t>7){G.phase='scored';scoreThrow();}}
  else if(G.phase==='between'&&G.t>1.6){if(G.next==='rack')rackPins(true);else rackPins(false);sweepPit();ready();toast(G.throwN===1?`Frame ${G.frame} — fresh rack!`:`Frame ${G.frame}, throw 2 — pick off the rest!`,'');}
  else if(G.phase==='foul'&&G.t>2&&pinsResting()){restorePins();sweepPit();ready();}
  else if(G.phase==='ready'||G.phase==='idle'||G.phase==='over'){
    if(G.phase!=='ready'&&pins.some(p=>p.st!=='up'))G.stray=true;
    if(G.stray){G.strayT+=dt;if(G.strayT>2.2&&pinsResting()){G.stray=false;G.strayT=0;if(G.phase==='ready'){restorePins();toast('REF: Unofficial pin knock — floating the pins back.','');}else rackPins(true);sweepPit();}}
  }
  drawBoard();
});
function onThrow(p){
  const px=GX-player.pos.x,pz=GZ-player.pos.z,inLane=Math.abs(pz-LZ)<4&&px<24.5;
  if(G.phase!=='ready'||!inLane||px<FX-10)return;
  if(px>FX){G.phase='foul';G.t=0;toast('REF: FOUL! You crossed the red line — that throw doesn\'t count. Try again!','warn');tone(1800,.5,'square',.05);tone(1750,.4,'square',.05,null,.55);return;}
  G.phase='rolling';G.t=0;G.ball=p;G.stray=false;for(const q of pins)q.inPlay=q.st==='up';
}
// test hooks
M3.bowling={c,pins,balls,get G(){return G;},beginGame,LZ,FX,HEAD_X,GX,GZ,barb};
c.setProgress('');drawBoard();
