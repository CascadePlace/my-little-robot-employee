// SCRAP SLAM DUNK — telekinesis basketball high above the factory (Floor 3 catwalk).
// Coach Cogsworth stands on a little court-side balcony off the north side of the catwalk,
// next to a rack of scrap-metal basketballs. Four hoops hang between the catwalk and the
// north wall: Rookie Ring (hanging), Wall Hoop, Sky Hook (high & far) and the Shuttle Hoop,
// which slides along its own ceiling track and is worth 2. Score 5 to win.
// A ball counts when its centre crosses the ring plane going DOWN inside the ring circle.
// Balls that land anywhere except the catwalk/rack go back to the rack after a few seconds.
const G=window.MLRE;
const {THREE,V3,scene,M,mat,mesh,box,props,addProp,setGlow,PROPNAME,addPickup,makeSign,makeHuman,player,tk,toast,sfx,tone,noise,sparks,puff,shockwave,tex,rand,lerp,clamp}=G;
const C=G.registerChallenge({id:'hoops',name:'Scrap Slam Dunk',where:'Floor 3 catwalk'});
const GOAL=5,R=.85,Y=12;let score=0,hintedFree=false,firstLost=false,cheerT=0,tNow=0;
const COACH='Coach Cogsworth';
const prog=()=>C.setProgress(`Baskets ${Math.min(score,GOAL)}/${GOAL}`);

// ---------- textures & shared materials ----------
const netTex=tex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#f4f4f0';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();});
netTex.repeat.set(7,2);
const netM=mat({map:netTex,alphaTest:.45,side:THREE.DoubleSide,roughness:.9});
const rimM=mat({color:0xff5a1a,roughness:.35,metalness:.6,emissive:0xff3a00,emissiveIntensity:.25});
const ballTex=tex(256,128,(g,w,h)=>{g.fillStyle='#c8571c';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=['#a8461a','#d96a28','#8a3a16','#e07a35'][i%4];g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  g.strokeStyle='#1c1410';g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);for(const x of [w/4,w*3/4]){g.moveTo(x,0);g.lineTo(x,h);}
  g.moveTo(w*.5,0);g.bezierCurveTo(w*.38,h*.35,w*.38,h*.65,w*.5,h);g.moveTo(0,0);g.bezierCurveTo(w*.12,h*.35,w*.12,h*.65,0,h);g.moveTo(w,0);g.bezierCurveTo(w*.88,h*.35,w*.88,h*.65,w,h);g.stroke();
  g.fillStyle='#e8c49a';for(let x=8;x<w;x+=21){g.beginPath();g.arc(x,h/2-7,2.2,0,7);g.arc(x,h/2+7,2.2,0,7);g.fill();}},false);
const ballGeo=new THREE.SphereGeometry(.3,18,12);
const ringGeo=new THREE.TorusGeometry(R,.055,8,32).rotateX(Math.PI/2);
const netGeo=new THREE.CylinderGeometry(R*.96,R*.5,.85,18,1,true).translate(0,-.43,0);
const boardGeo=new THREE.BoxGeometry(1.9,1.25,.1);
const chainGeo=new THREE.CylinderGeometry(.03,.03,1,6).translate(0,.5,0);
function boardTex(label,pts,col){return tex(256,168,(g,w,h)=>{g.fillStyle='#fbfaf5';g.fillRect(0,0,w,h);g.fillStyle=col;g.fillRect(0,0,w,46);g.strokeStyle=col;g.lineWidth=12;g.strokeRect(6,6,w-12,h-12);
  g.lineWidth=9;g.strokeRect(w/2-46,h-86,92,64);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold 30px Trebuchet MS, sans-serif';g.fillText(label,w/2,26);
  g.font='bold 26px Trebuchet MS, sans-serif';g.fillStyle='#222';g.fillText(pts,w/2,h-54);},false);}

// ---------- hoops ----------
const hoops=[];
function makeHoop(name,x,y,z,pts,clr,moving){
  const grp=new THREE.Group();grp.position.set(x,y,z);scene.add(grp);
  const bt=boardTex(name.toUpperCase(),pts>1?'2 PTS':'1 PT',clr);
  const bm=mat({map:bt,roughness:.5,emissive:0xffffff,emissiveMap:bt,emissiveIntensity:.3});
  const board=mesh(boardGeo,bm);board.position.set(0,.45,-(R+.18));grp.add(board);
  const ring=mesh(ringGeo,rimM);grp.add(ring);
  const brk=mesh(new THREE.BoxGeometry(.12,.06,.22),M.dark);brk.position.set(0,0,-(R+.07));grp.add(brk);
  const net=mesh(netGeo,netM,false);grp.add(net);
  // collider for the backboard (world-space; moved every frame for the moving hoop)
  const col=box(x-.95,y-.18,z-(R+.24),x+.95,y+1.08,z-(R+.12),null).col;if(moving)col.moving=true;
  const h={name,grp,board,bm,net,col,pts,pos:new V3(x,y,z),flash:0,wig:0,moving};hoops.push(h);return h;
}
function chains(h,topY){for(const sx of [-.8,.8]){const c=mesh(chainGeo,M.black,false);const y0=h.pos.y+1.07;c.position.set(sx,1.07,-(R+.18));c.scale.y=topY-y0;h.grp.add(c);}}
const rookie=makeHoop('Rookie Ring',14.25,12.9,-24.6,1,'#2f62a8');chains(rookie,18.6);
const wall=makeHoop('Wall Hoop',19.5,12.6,-30.85,1,'#3d8a4f');
const sky=makeHoop('Sky Hook',-14,14.2,-30.85,1,'#8a3dbb');
for(const h of [wall,sky])h.board.position.z+=.02;
const shuttle=makeHoop('Shuttle Hoop',3,13.4,-27.6,2,'#d12c1c',true);
// shuttle track + trolley
box(-8.5,18.36,-28.72,14.5,18.5,-28.48,M.yellow,{collide:false,cast:false});
for(let x=-8;x<=14;x+=5.5)box(x-.05,18.5,-28.65,x+.05,19.95,-28.55,M.dark,{collide:false,cast:false});
const trolley=mesh(new THREE.BoxGeometry(1.2,.35,.5),M.dark);trolley.position.set(0,18.18-shuttle.pos.y,-(R+.18));shuttle.grp.add(trolley);
chains(shuttle,18.05);
const shuttleX=t=>3+10*Math.sin(t*.33);
// warning lamp on the trolley
const lamp=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),new THREE.MeshBasicMaterial({color:0xff3020}));lamp.position.set(0,18.0-shuttle.pos.y,-(R+.18)+.28);shuttle.grp.add(lamp);

// ---------- court-side balcony (outside the north railing: the catwalk path stays clear) ----------
box(2.4,11.7,-21.9,9.4,12,-20.03,M.grate,{tile:.5});
box(2.4,11.55,-21.9,9.4,11.7,-21.75,M.yellow,{collide:false});
G.railing(2.4,-21.85,9.4,-21.85,Y);G.railing(2.45,-21.85,2.45,-20.05,Y);G.railing(9.35,-21.85,9.35,-20.05,Y);
// ball rack: a shelf at railing height so balls are easy to lift with telekinesis from the catwalk
const RX1=6.2,RX2=9.1,RZ1=-20.85,RZ2=-20.1,RY=12.95;
box(RX1,RY-.15,RZ1,RX2,RY,RZ2,M.dark);
box(RX1,RY,RZ1-.06,RX2,RY+.16,RZ1,M.yellow);box(RX1-.06,RY,RZ1,RX1,RY+.16,RZ2,M.yellow);box(RX2,RY,RZ1,RX2+.06,RY+.16,RZ2,M.yellow);
for(const x of [RX1+.1,RX2-.1])box(x-.05,Y,RZ1+.05,x+.05,RY-.15,RZ1+.15,M.dark,{collide:false});
const slots=[6.6,7.33,8.06,8.75].map(x=>new V3(x,RY+.02,-20.48));
// balls
PROPNAME.hoopball='scrap basketball';
const balls=slots.map(s=>{const p=addProp('scrap',s.x,s.y,s.z);p.type='hoopball';p.r=.3;p.h=.6;
  const bm=mat({map:ballTex,color:0xffffff,roughness:.5,metalness:.45});p.obj.geometry=ballGeo;p.obj.material=bm;p.mats=[bm];p.home.copy(s);p.slot=s;
  p.prevY=s.y+.3;p.prevX=s.x;p.prevZ=s.z;p.live=false;p.lostT=0;return p;});

// ---------- signs & coach ----------
makeSign(5.3,Y,-21.35,0,'CHALLENGE: SCRAP SLAM DUNK',['SCRAP SLAM DUNK — the highest court in the factory!','Talk to Coach Cogsworth, lift a scrap basketball off the rack (right-click), aim at a hoop and HOLD right-click to charge, release to shoot.','Score 5: each hoop is 1 point, the moving Shuttle Hoop is worth 2.'],'#7a3a10');
makeSign(-20.6,Y,-16.4,0,'SCRAP SLAM DUNK →',['Basketball! On the catwalk! With your MIND!','Follow the catwalk east to Coach Cogsworth.'],'#7a3a10');
const coachLines=()=>C.state==='done'?["MVP! Most Valuable Pr... Pobot! Robot. The bolt-iest baller I ever coached.","Feel free to keep shooting. Swishes are free on this court."]
  :C.state==='active'?[`You've got ${score} of ${GOAL}. Keep shooting!`,["Tip: aim a little ABOVE the ring. A quick tap of power is plenty for the close ones.","Tip: the Shuttle Hoop is worth 2. Lead it a bit — shoot where it's GOING.","Tip: bank it! Hit the painted square on the backboard and the ball drops right in.","Tip: the Sky Hook is far and high — walk west along the catwalk and charge it up."][Math.floor(Math.random()*4)]]
  :["Coach Cogsworth here! Welcome to the highest court in the factory: the SCRAP SLAM DUNK!","Lift a scrap basketball off the rack with RIGHT-CLICK, aim at a hoop, then HOLD right-click to charge and release to shoot.",`Sink ${GOAL} points! Every hoop is worth 1 — the Shuttle Hoop riding the ceiling track is worth 2.`,"Missed? My ball-return bots bring strays back to the rack. Eventually. Now hit the court, rookie!"];
const coach=makeHuman(3.3,Y,-21.05,.35,{name:COACH,skin:0xc98d64,shirt:0xd8502a,pants:0x2b2b33,hat:0x1d3f8a,mustache:true,lines:coachLines,onEnd:()=>{if(C.state==='todo'){C.start();prog();toast('Shoot hoops! Aim above the ring, hold RIGHT-CLICK to charge.','');}}});
// whistle
const whistle=mesh(new THREE.SphereGeometry(.05,8,6),M.steel,false);whistle.position.set(0,1.45,.18);coach.g.add(whistle);

// ---------- effects ----------
function swishSfx(pts){noise(.35,.25,2600,'bandpass');noise(.25,.12,5000,'highpass',.05);
  [784,988,1319].forEach((f,i)=>tone(f,.18,'square',.05,null,.12+i*.08));if(pts>1)[1568,1976].forEach((f,i)=>tone(f,.2,'square',.05,null,.4+i*.09));}
const CONF=[0xff4040,0xffd030,0x40ff80,0x40a0ff,0xff60ff,0xffffff];
function basket(h,p){
  score+=h.pts;h.flash=1.2;h.wig=1;
  const c=_c.copy(h.grp.position);for(const cc of CONF)sparks(c,7,cc,h.pts>1?9:6);
  swishSfx(h.pts);shockwave(c,h.pts>1?3.2:2.4,h.pts>1?0xff5030:0xffd030);p.vel.x*=.25;p.vel.z*=.25;p.vel.y=Math.min(p.vel.y,-3);p.live=false;
  if(C.state!=='active'){if(!hintedFree){hintedFree=true;toast(`${COACH}: Nice shot! Talk to me first so it counts!`,'');}score-=h.pts;return;}
  const msg=h.pts>1?['SWISH! +2 — MOVING TARGET!','BOOM! +2 off the Shuttle!']:['SWISH!','NOTHING BUT NET!','SWISH! Buckets!','KA-CHUNK! It counts!'];
  toast(`${msg[Math.floor(Math.random()*msg.length)]}${h.pts>1?'':' +1'}  (${Math.min(score,GOAL)}/${GOAL})`,'good');prog();
  if(score>=GOAL)win();
}
function win(){
  C.complete('Coach Cogsworth retires your jersey!');cheerT=3.5;
  const s=player.pos;for(let i=0;i<8;i++){const a=i/8*6.28;addPickup('bolt',s.x+Math.cos(a)*.8,s.y+.2,clamp(s.z+Math.sin(a)*.5,-19.7,-18.3),new V3(Math.cos(a)*.6,6,Math.sin(a)*.3));}
  addPickup('chip',s.x,s.y+.3,s.z,new V3(0,7,0));
  setTimeout(()=>toast(`${COACH}: THAT'S THE GAME! Grab your bolts and that golden chip!`,'gold'),900);
  for(let i=0;i<6;i++)setTimeout(()=>{for(const h of hoops){h.flash=.6;sparks(h.grp.position,6,CONF[i%6],7);}},i*300);
}
const LOST=['That one\'s going in the lost-and-found. Ball returned to the rack!','Air ball! The ball-return bots are on it.','Somebody on Floor 2 just got a free basketball. Not for long!'];
function onCourt(p){const x=p.pos.x,y=p.pos.y,z=p.pos.z;
  if(y>11.8&&y<12.4&&x>-18&&x<22&&z>-20.05&&z<-17.95)return true; // catwalk
  return x>RX1-.1&&x<RX2+.1&&z>RZ1-.1&&z<RZ2+.1&&y>RY-.2&&y<RY+.5; // rack
}
function respawn(p){const s=p.slot;p.pos.copy(s);p.vel.set(0,0,0);p.sleep=false;p.sleepT=0;p.thrown=false;p.live=false;p.lostT=0;p.grounded=false;
  p.obj.position.set(s.x,s.y+p.h/2,s.z);p.obj.rotation.set(0,0,0);p.prevY=s.y+p.h/2;puff(_c.set(s.x,s.y+.3,s.z),5,0xcfd3d8,.6);tone(660,.08,'square',.03);}

// ---------- tick ----------
const _c=new V3();
G.onTick(dt=>{
  tNow+=dt;
  // shuttle hoop rides its track
  const sx=shuttleX(G.time),dx=sx-shuttle.pos.x;shuttle.pos.x=sx;shuttle.grp.position.x=sx;shuttle.col.min.x+=dx;shuttle.col.max.x+=dx;
  lamp.material.color.setHex(Math.sin(tNow*6)>0?0xff3020:0x401008);
  for(const h of hoops){
    if(h.flash>0){h.flash=Math.max(0,h.flash-dt);h.bm.emissiveIntensity=.3+h.flash*1.6;h.bm.emissive.setHex(h.flash>0?0xffe080:0xffffff);}
    if(h.wig>0){h.wig=Math.max(0,h.wig-dt*1.4);const w=Math.sin(h.wig*30)*h.wig;h.net.scale.set(1-w*.18,1+w*.35,1-w*.18);h.net.rotation.y+=dt*h.wig*6;}
  }
  for(const p of balls){
    const cy=p.pos.y+p.h/2;
    if(p.held){p.live=false;p.lostT=0;}
    else{
      if(p.thrown)p.live=true;
      if(p.live&&p.prevY>cy){
        for(const h of hoops){const ry=h.pos.y;if(!(p.prevY>ry&&cy<=ry))continue;const t=(p.prevY-ry)/(p.prevY-cy);
          const x=lerp(p.prevX,p.pos.x,t),z=lerp(p.prevZ,p.pos.z,t);if(Math.hypot(x-h.pos.x,z-h.pos.z)<R){basket(h,p);break;}}
      }
      if(p.grounded&&!p.thrown)p.live=false;
      // strays: anywhere but the catwalk / rack -> back to the rack
      if(!onCourt(p)&&(p.grounded||p.sleep||p.pos.y<4)){p.lostT+=dt;if(p.lostT>2.5){respawn(p);
        if(!firstLost){firstLost=true;toast(`${COACH}: ${LOST[0]}`,'');}else if(Math.random()<.25)toast(`${COACH}: ${LOST[1+Math.floor(Math.random()*2)]}`,'');}}
      else if(onCourt(p))p.lostT=0;
    }
    p.prevY=p.pos.y+p.h/2;p.prevX=p.pos.x;p.prevZ=p.pos.z;
  }
  if(cheerT>0){cheerT-=dt;coach.g.position.y=Y+Math.abs(Math.sin(cheerT*9))*.35;coach.arms[0].rotation.z=-2.5-Math.sin(cheerT*18)*.3;coach.arms[1].rotation.z=2.5+Math.sin(cheerT*18)*.3;if(cheerT<=0){coach.g.position.y=Y;coach.arms[0].rotation.z=coach.arms[1].rotation.z=0;}}
});
// exposed for tests
window.__hoops={C,hoops,balls,get score(){return score;},set score(v){score=v;prog();},shuttleX,respawn};
