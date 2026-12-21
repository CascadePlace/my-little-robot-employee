// ================= SIDE MISSION (Afterlight): MOONHOOP COURT — telekinesis basketball =================
// Zone x 640..670, z 5..35 (island floor y=0, entrance on the x=640 side facing the plaza).
// Climb the moonstone stairs to the raised throwing deck (y 3). Coach Cogsworth stands by a rack of
// glowing moon-stone balls. Four hoops hang to the east from floating crystal frames and moon
// arches: Rookie Ring, Crescent Hoop, Sky Hook (high & far) and the Comet Hoop, which glides along
// its own floating rail and is worth 2. Score 5 to win.
// A ball counts when its centre crosses the ring plane going DOWN inside the ring circle.
// Balls that land anywhere except the deck/rack go back to the rack after a few seconds; balls that
// fall off the island into the void come back at once.
const G=window.MLRE;
const {THREE,V3,M,mat,mesh,addProp,PROPNAME,addPickup,makeSign,makeHuman,player,toast,tone,noise,sparks,puff,shockwave,tex,rand,lerp,clamp}=G;
const RG=G.regions.afterlight,root=RG.root;
const C=G.registerChallenge({id:'hoops',name:'Moonhoop Court',where:'east island',region:'afterlight',kind:'side'});
const inAL=()=>G.currentRegion==='afterlight';
const GOAL=5,R=.85,Y=3;let score=0,hintedFree=false,firstLost=false,cheerT=0,tNow=0;
const COACH='Coach Cogsworth';
const prog=()=>C.setProgress(C.state==='done'?'':`Baskets ${Math.min(score,GOAL)}/${GOAL}`);
const add=o=>{root.add(o);return o;};
function bx(x1,y1,z1,x2,y2,z2,m,o){const r=G.box(x1,y1,z1,x2,y2,z2,m,o);if(r.mesh)root.add(r.mesh);return r;}

// ---------- textures & shared materials ----------
const stoneM=mat({color:0x3b3160,roughness:.75,metalness:.15,emissive:0x1a1240,emissiveIntensity:.5});
const topM=mat({color:0x5a4c8c,roughness:.6,metalness:.2,emissive:0x2a1c5a,emissiveIntensity:.45});
const rimGlowM=new THREE.MeshBasicMaterial({color:0x7fe8ff});
const goldM=new THREE.MeshBasicMaterial({color:0xffd36a});
const crystalM=mat({color:0x9a7cff,emissive:0x7a4cff,emissiveIntensity:1.1,roughness:.2,metalness:.1,flatShading:true});
const moonM=mat({color:0xfff2c8,emissive:0xffe29a,emissiveIntensity:1.2,roughness:.4});
const shardGeo=new THREE.OctahedronGeometry(1,0),unit=new THREE.BoxGeometry(1,1,1);
function um(m,x,y,z,sx,sy,sz){const o=mesh(unit,m,false);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return add(o);}
function shard(x,y,z,s,m=crystalM){const o=mesh(shardGeo,m,false);o.position.set(x,y,z);o.scale.set(s*.35,s,s*.35);return add(o);}
const netTex=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#bff4ff';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();});
netTex.repeat.set(7,2);
const netM=mat({map:netTex,alphaTest:.45,side:THREE.DoubleSide,roughness:.9,emissive:0x60d8ff,emissiveMap:netTex,emissiveIntensity:.6});
const rimM=mat({color:0xffb347,roughness:.35,metalness:.6,emissive:0xff8a1a,emissiveIntensity:.6});
// moon-stone ball: pale blue stone with craters and glowing seams
const ballTex=tex(256,128,(g,w,h)=>{g.fillStyle='#b9c4e8';g.fillRect(0,0,w,h);
  for(let i=0;i<2200;i++){g.fillStyle=['#a3add6','#cdd5f2','#8f99c4','#dfe5fb'][i%4];g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  for(let i=0;i<14;i++){const x=Math.random()*w,y=Math.random()*h,r=3+Math.random()*7;g.fillStyle='rgba(90,100,150,.45)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(235,240,255,.5)';g.beginPath();g.arc(x-1,y-1,r*.6,0,7);g.fill();}
  g.strokeStyle='#5ff0ff';g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);for(const x of [w/4,w*3/4]){g.moveTo(x,0);g.lineTo(x,h);}g.stroke();},false);
const ballEmi=tex(256,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#5ff0ff';g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);for(const x of [w/4,w*3/4]){g.moveTo(x,0);g.lineTo(x,h);}g.stroke();},false);
const ballGeo=new THREE.SphereGeometry(.3,18,12);
const ringGeo=new THREE.TorusGeometry(R,.055,8,32).rotateX(Math.PI/2);
const netGeo=new THREE.CylinderGeometry(R*.96,R*.5,.85,18,1,true).translate(0,-.43,0);
const boardGeo=new THREE.BoxGeometry(1.9,1.25,.1);
const chainGeo=new THREE.CylinderGeometry(.03,.03,1,6).translate(0,.5,0);
function boardTex(label,pts,col){return tex(256,168,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a1d5c');gr.addColorStop(1,'#120a2a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle=col;g.fillRect(0,0,w,46);g.strokeStyle=col;g.lineWidth=12;g.strokeRect(6,6,w-12,h-12);
  g.strokeStyle='#bff4ff';g.lineWidth=9;g.strokeRect(w/2-46,h-86,92,64);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold 28px Trebuchet MS, sans-serif';g.fillText(label,w/2,26);
  g.font='bold 26px Trebuchet MS, sans-serif';g.fillStyle='#ffe29a';g.fillText(pts,w/2,h-54);},false);}

// ---------- the court: raised throwing deck, stairs and a glowing court floor ----------
// court floor decal (no collider; the island is the floor)
{const ct=tex(512,512,(g,w,h)=>{g.fillStyle='#1b1240';g.fillRect(0,0,w,h);g.strokeStyle='#7fe8ff';g.lineWidth=6;g.strokeRect(14,14,w-28,h-28);
  g.beginPath();g.arc(w/2,h/2,80,0,7);g.stroke();g.beginPath();g.moveTo(w/2,14);g.lineTo(w/2,h-14);g.stroke();
  g.fillStyle='rgba(255,226,154,.85)';g.beginPath();g.arc(w/2,h/2,52,0,7);g.fill();g.fillStyle='#1b1240';g.beginPath();g.arc(w/2+22,h/2-12,46,0,7);g.fill();},false);
 const f=add(new THREE.Mesh(new THREE.PlaneGeometry(22,26),new THREE.MeshStandardMaterial({map:ct,emissive:0xffffff,emissiveMap:ct,emissiveIntensity:.35,roughness:.8})));
 f.rotation.x=-Math.PI/2;f.rotation.z=Math.PI/2;f.position.set(657.5,.015,20);f.receiveShadow=true;}
const DX1=648,DX2=654,DZ1=13,DZ2=27;
bx(DX1,0,DZ1,DX2,Y,DZ2,stoneM).mesh.castShadow=true;
um(rimGlowM,(DX1+DX2)/2,Y-.05,(DZ1+DZ2)/2,DX2-DX1+.08,.08,DZ2-DZ1+.08);
// stairs from the west (0.375 m steps auto-climb)
for(let i=0;i<8;i++){const x1=DX1-4+i*.5;bx(x1,0,18,x1+.5,.375*(i+1),22,i%2?topM:stoneM);um(rimGlowM,x1+.04,.375*(i+1)-.03,20,.08,.06,4.02);}
// low glowing parapets (leave the stair opening and the east edge open for throwing)
for(const [z1,z2] of [[DZ1,18],[22,DZ2]]){bx(DX1,Y,z1,DX1+.15,Y+.9,z2,topM);um(goldM,DX1+.075,Y+.92,(z1+z2)/2,.17,.05,z2-z1);}
for(const z of [DZ1,DZ2-.15]){bx(DX1,Y,z,DX2,Y+.9,z+.15,topM);um(goldM,(DX1+DX2)/2,Y+.92,z+.075,DX2-DX1,.05,.17);}
bx(DX2-.15,Y,DZ1,DX2,Y+.45,DZ2,topM);um(goldM,DX2-.075,Y+.47,(DZ1+DZ2)/2,.17,.05,DZ2-DZ1);
for(const [x,z] of [[DX1,DZ1],[DX1,DZ2],[DX2,DZ1],[DX2,DZ2]])shard(x,Y+1.4,z,.5);
shard(651,-1,20,2.2);
// ball rack: a moonstone shelf on the deck, west side, at waist height so balls are easy to lift
const RX1=648.5,RX2=649.3,RZ1=14.2,RZ2=17.4,RY=Y+.95;
bx(RX1,RY-.15,RZ1,RX2,RY,RZ2,topM);
bx(RX1-.06,RY,RZ1,RX2,RY+.16,RZ1+.06,goldM);bx(RX1-.06,RY,RZ2-.06,RX2,RY+.16,RZ2,goldM);bx(RX1-.06,RY,RZ1,RX1,RY+.16,RZ2,goldM);
for(const z of [RZ1+.1,RZ2-.1])bx(RX1+.35,Y,z-.05,RX1+.45,RY-.15,z+.05,stoneM,{collide:false});
const slots=[14.6,15.4,16.2,17.0].map(z=>new V3(648.9,RY+.02,z));

// ---------- hoops (backboards on the +x side; shooters stand on the deck to the west) ----------
const hoops=[];
function makeHoop(name,x,y,z,pts,clr,moving){
  const grp=new THREE.Group();grp.position.set(x,y,z);grp.rotation.y=-Math.PI/2;add(grp);
  const bt=boardTex(name.toUpperCase(),pts>1?'2 PTS':'1 PT',clr);
  const bm=mat({map:bt,roughness:.5,emissive:0xffffff,emissiveMap:bt,emissiveIntensity:.55});
  const board=mesh(boardGeo,bm);board.position.set(0,.45,-(R+.18));grp.add(board);
  grp.add(mesh(ringGeo,rimM));
  const brk=mesh(new THREE.BoxGeometry(.12,.06,.22),M.dark);brk.position.set(0,0,-(R+.07));grp.add(brk);
  const net=mesh(netGeo,netM,false);grp.add(net);
  const col=bx(x+R+.12,y-.18,z-.95,x+R+.24,y+1.08,z+.95,null).col;if(moving)col.moving=true;
  const h={name,grp,board,bm,net,col,pts,pos:new V3(x,y,z),flash:0,wig:0,moving};hoops.push(h);return h;
}
function chains(h,topY){for(const sx of [-.8,.8]){const c=mesh(chainGeo,goldM,false);const y0=h.pos.y+1.07;c.position.set(sx,1.07,-(R+.18));c.scale.y=topY-y0;h.grp.add(c);}}
// Rookie Ring hangs from a glowing moon arch
const rookie=makeHoop('Rookie Ring',658.5,4.4,15,1,'#2f62a8');chains(rookie,8.6);
{const arch=add(mesh(new THREE.TorusGeometry(2.6,.16,8,32,Math.PI),moonM,false));arch.position.set(659.6,6.1,15);arch.rotation.y=Math.PI/2;
 for(const z of [12.4,17.6])shard(659.6,5.8,z,.6);um(goldM,659.6,8.65,15,.12,.12,2.2);}
// Crescent Hoop on a floating crystal frame
const cres=makeHoop('Crescent Hoop',660.5,5,26.5,1,'#3d8a4f');
{um(crystalM,661.8,2.8,26.5,.35,5.6,.35);shard(661.8,6,26.5,.8);shard(661.8,-.3,26.5,.9);
 const moon=add(mesh(new THREE.TorusGeometry(.9,.18,8,24,Math.PI*1.3),moonM,false));moon.position.set(661.85,7.4,26.5);moon.rotation.set(0,Math.PI/2,.9);}
// Sky Hook: high and far, on a tall crystal spire
const sky=makeHoop('Sky Hook',665.5,7.6,18.5,1,'#8a3dbb');
{um(crystalM,666.8,4,18.5,.4,8,.4);shard(666.8,9,18.5,1.1);shard(666.8,.2,18.5,1.2);}
// Comet Hoop: glides along a floating rail between two crystal pylons, worth 2
const comet=makeHoop('Comet Hoop',662.5,6.6,19.5,2,'#d12c1c',true);
const RAILY=10.4;
um(goldM,663.53,RAILY+.12,19.5,.14,.14,11.8);
for(const z of [13.6,25.4]){um(crystalM,663.53,RAILY/2,z,.45,RAILY+.2,.45);shard(663.53,RAILY+1,z,1);}
const trolley=mesh(new THREE.BoxGeometry(1.2,.35,.5),M.dark);trolley.position.set(0,RAILY-comet.pos.y-.1,-(R+.18));comet.grp.add(trolley);
chains(comet,RAILY-.25);
const lamp=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),new THREE.MeshBasicMaterial({color:0xff3020}));lamp.position.set(0,RAILY-comet.pos.y-.3,-(R+.18)+.28);comet.grp.add(lamp);
const cometZ=t=>19.5+4.5*Math.sin(t*.25);

// ---------- balls ----------
PROPNAME.hoopball='moon-stone ball';
const balls=slots.map(s=>{const p=addProp('scrap',s.x,s.y,s.z);p.type='hoopball';p.r=.3;p.h=.6;p.bounce=.12;   // soft bounce: bank shots off the backboard drop into the ring
  root.add(p.obj);
  const bm=mat({map:ballTex,color:0xffffff,roughness:.55,metalness:.2,emissive:0xffffff,emissiveMap:ballEmi,emissiveIntensity:.8});
  p.obj.geometry=ballGeo;p.obj.material=bm;p.mats=[bm];p.home.copy(s);p.slot=s;
  p.prevY=s.y+.3;p.prevX=s.x;p.prevZ=s.z;p.live=false;p.lostT=0;return p;});
// setGlow (TK highlight) overwrites the emissive colour; put the seam glow back when released
const restoreGlow=p=>{const m=p.mats[0];if(!p.held&&G.tk.target!==p&&(m.emissive.getHex()!==0xffffff||m.emissiveIntensity!==.8)){m.emissive.setHex(0xffffff);m.emissiveIntensity=.8;}};

// ---------- signs & coach ----------
makeSign(644.8,0,16.2,-Math.PI/2,'SIDE MISSION: MOONHOOP COURT',['MOONHOOP COURT — basketball under the stars!','Climb to the deck and talk to Coach Cogsworth. Lift a moon-stone ball off the rack (right-click), aim at a hoop and HOLD right-click to charge, release to shoot.','Score 5: each hoop is 1 point, the gliding Comet Hoop is worth 2.'],'#2c1d5a');
root.add(G.scene.children[G.scene.children.length-1]);
const coachLines=()=>C.state==='done'?["MVP! Most Valuable Pr... Pobot! Robot. The bolt-iest baller this side of the moon.","Feel free to keep shooting. Swishes are free under the stars."]
  :C.state==='active'?[`You've got ${score} of ${GOAL}. Keep shooting!`,["Tip: aim a little ABOVE the ring. A quick tap of power is plenty for the Rookie Ring.","Tip: the Comet Hoop is worth 2. Lead it a bit — shoot where it's GOING.","Tip: bank it! Hit the glowing square on the backboard and the ball drops right in.","Tip: the Sky Hook is far and high — aim well above it and charge it up."][Math.floor(Math.random()*4)]]
  :["Coach Cogsworth here! I used to coach in the factory, but the light up here is SO much better. Welcome to MOONHOOP COURT!","Lift a moon-stone ball off the rack with RIGHT-CLICK, aim at a hoop, then HOLD right-click to charge and release to shoot.",`Sink ${GOAL} points! Every hoop is worth 1 — the Comet Hoop gliding on its rail is worth 2.`,"Missed? The court spirits bring strays back to the rack. Even the ones that fall off the island! Now hit the court, rookie!"];
const coach=makeHuman(650.2,Y,24.6,-Math.PI/2+.5,{name:COACH,skin:0xc98d64,shirt:0x5a3db8,pants:0x1d1838,hat:0xffd36a,mustache:true,lines:coachLines,onEnd:()=>{if(C.state==='todo'){C.start();prog();toast('Shoot hoops! Aim above the ring, hold RIGHT-CLICK to charge.','');}}});
root.add(coach.g);
const whistle=mesh(new THREE.SphereGeometry(.05,8,6),M.steel,false);whistle.position.set(0,1.45,.18);coach.g.add(whistle);
{const halo=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,6,20),goldM);halo.rotation.x=Math.PI/2;halo.position.y=.45;coach.head.add(halo);}

// ---------- effects ----------
function swishSfx(pts){noise(.35,.25,2600,'bandpass');noise(.25,.12,5000,'highpass',.05);
  [784,988,1319].forEach((f,i)=>tone(f,.18,'triangle',.05,null,.12+i*.08));if(pts>1)[1568,1976].forEach((f,i)=>tone(f,.2,'triangle',.05,null,.4+i*.09));}
const CONF=[0x7fe8ff,0xffd36a,0xd08cff,0x6dff8a,0xff8ad8,0xffffff];
const _c=new V3();
function basket(h,p){
  score+=h.pts;h.flash=1.2;h.wig=1;
  _c.copy(h.grp.position);for(const cc of CONF)sparks(_c,7,cc,h.pts>1?9:6);
  swishSfx(h.pts);shockwave(_c,h.pts>1?3.2:2.4,h.pts>1?0xff8a50:0xffd36a);p.vel.x*=.25;p.vel.z*=.25;p.vel.y=Math.min(p.vel.y,-3);p.live=false;
  if(C.state!=='active'){if(!hintedFree&&C.state==='todo'){hintedFree=true;toast(`${COACH}: Nice shot! Talk to me first so it counts!`,'');}score-=h.pts;return;}
  const msg=h.pts>1?['SWISH! +2 — COMET CATCHER!','BOOM! +2 off the Comet!']:['SWISH!','NOTHING BUT NET!','MOON-DUNK!','STAR SHOT! It counts!'];
  toast(`${msg[Math.floor(Math.random()*msg.length)]}${h.pts>1?'':' +1'}  (${Math.min(score,GOAL)}/${GOAL})`,'good');prog();
  if(score>=GOAL)win();
}
function win(){
  C.complete('Coach Cogsworth retires your jersey!');cheerT=3.5;
  const s=player.pos;for(let i=0;i<8;i++){const a=i/8*6.28;addPickup('bolt',clamp(s.x+Math.cos(a)*.8,DX1+.5,DX2-.5),Y+.2,clamp(s.z+Math.sin(a)*.8,DZ1+.5,DZ2-.5),new V3(Math.cos(a)*.6,6,Math.sin(a)*.6));}
  addPickup('chip',clamp(s.x,DX1+.5,DX2-.5),Y+.3,clamp(s.z,DZ1+.5,DZ2-.5),new V3(0,7,0));
  setTimeout(()=>toast(`${COACH}: THAT'S THE GAME! Grab your bolts and that golden chip!`,'gold'),900);
  for(let i=0;i<6;i++)setTimeout(()=>{for(const h of hoops){h.flash=.6;sparks(h.grp.position,6,CONF[i%6],7);}},i*300);
}
const LOST=['That one\'s off to the stars. The court spirits bring it back to the rack!','Air ball! The court spirits are on it.','Into the void it goes… and right back to the rack. Spirit magic!'];
function onDeck(p){const x=p.pos.x,y=p.pos.y,z=p.pos.z;return x>DX1-.1&&x<DX2+.1&&z>DZ1-.1&&z<DZ2+.1&&y>Y-.2&&y<RY+.6;}
function respawn(p){const s=p.slot;p.pos.copy(s);p.vel.set(0,0,0);p.sleep=false;p.sleepT=0;p.thrown=false;p.live=false;p.lostT=0;p.grounded=false;
  p.obj.position.set(s.x,s.y+p.h/2,s.z);p.obj.rotation.set(0,0,0);p.prevY=s.y+p.h/2;puff(_c.set(s.x,s.y+.3,s.z),5,0xbff4ff,.6);sparks(_c,6,0x7fe8ff,3);tone(880,.08,'triangle',.03);}
function lost(p){respawn(p);if(!firstLost){firstLost=true;toast(`${COACH}: ${LOST[0]}`,'');}else if(Math.random()<.25)toast(`${COACH}: ${LOST[1+Math.floor(Math.random()*2)]}`,'');}

// ---------- tick ----------
G.onTick(dt=>{
  tNow+=dt;
  // void rescue works everywhere (a ball carried off and dropped) — but only matters in Afterlight
  for(const p of balls)if(!p.held&&p.pos.y<-1.5)lost(p);
  if(!inAL())return;
  const z=cometZ(G.time),dz=z-comet.pos.z;comet.pos.z=z;comet.grp.position.z=z;comet.col.min.z+=dz;comet.col.max.z+=dz;
  lamp.material.color.setHex(Math.sin(tNow*6)>0?0xff3020:0x401008);
  for(const h of hoops){
    if(h.flash>0){h.flash=Math.max(0,h.flash-dt);h.bm.emissiveIntensity=.55+h.flash*1.6;h.bm.emissive.setHex(h.flash>0?0xffe080:0xffffff);}
    if(h.wig>0){h.wig=Math.max(0,h.wig-dt*1.4);const w=Math.sin(h.wig*30)*h.wig;h.net.scale.set(1-w*.18,1+w*.35,1-w*.18);h.net.rotation.y+=dt*h.wig*6;}
  }
  for(const p of balls){
    const cy=p.pos.y+p.h/2;
    if(p.held){p.live=false;p.lostT=0;}
    else{
      restoreGlow(p);
      if(p.thrown)p.live=true;
      if(p.live&&p.prevY>cy){
        for(const h of hoops){const ry=h.pos.y;if(!(p.prevY>ry&&cy<=ry))continue;const t=(p.prevY-ry)/(p.prevY-cy);
          const x=lerp(p.prevX,p.pos.x,t),zz=lerp(p.prevZ,p.pos.z,t);if(Math.hypot(x-h.pos.x,zz-h.pos.z)<R+.12){basket(h,p);break;}}   // +0.12: balls that rattle in off the rim count
      }
      if(p.grounded&&!p.thrown)p.live=false;
      // strays: anywhere but the deck / rack -> back to the rack
      if(!onDeck(p)&&(p.grounded||p.sleep)){p.lostT+=dt;if(p.lostT>2.5)lost(p);}
      else if(onDeck(p))p.lostT=0;
    }
    p.prevY=p.pos.y+p.h/2;p.prevX=p.pos.x;p.prevZ=p.pos.z;
  }
  if(cheerT>0){cheerT-=dt;coach.g.position.y=Y+Math.abs(Math.sin(cheerT*9))*.35;coach.arms[0].rotation.z=-2.5-Math.sin(cheerT*18)*.3;coach.arms[1].rotation.z=2.5+Math.sin(cheerT*18)*.3;if(cheerT<=0){coach.g.position.y=Y;coach.arms[0].rotation.z=coach.arms[1].rotation.z=0;}}
});
if(C.state==='done')score=GOAL;
prog();
// exposed for tests
window.MLRE.hoops=window.__hoops={C,hoops,balls,get score(){return score;},set score(v){score=v;prog();},cometZ,respawn,slots};
