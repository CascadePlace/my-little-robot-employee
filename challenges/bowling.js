// ================= CHALLENGE: BOLT BOWLING (ground floor, east) =================
// A bowling lane painted on the factory floor. Lift a steel ball with your mind, charge,
// and bowl it at ten steel pins. 3 frames x 2 throws: 15 pins in total wins, or one STRIKE.
// Pins are simulated here (tilt + slide + domino), props stay with the engine.
const M3=window.MLRE;
const {THREE,V3,scene,M,mat,mesh,box,props,addProp,setGlow,PROPNAME,addPickup,makeSign,makeHuman,player,tk,enemies,toast,sfx,tone,noise,sparks,puff,tex,makeCanvas,rand,lerp,clamp,registerChallenge,onTick}=M3;

const c=registerChallenge({id:'bowling',name:'Bolt Bowling',where:'ground floor, east'});
const LZ=13,FX=11,LX0=6.5,LX1=24.2,PX0=19.5,PZ0=11.2,PZ1=14.8,GUT=1.2,PIN_H=.75,PIN_R=.13,NEED=15;
const DOM_R=.2,DOM_P=.5,SLIDE_P=.45,HEAD_X=20.6,ROW=.48,COLW=.55;

// ---- move props that sit on the lane (relocate, never delete) ----
for(const p of props){if(p.pos.y>.5)continue;
  if(Math.abs(p.pos.x-12)<.1&&Math.abs(p.pos.z-15)<.1){p.pos.set(13.6,0,17.4);p.home.copy(p.pos);}
  else if(Math.abs(p.pos.x-22.5)<.1&&Math.abs(p.pos.z-14)<.1){p.pos.set(22.5,0,17.6);p.home.copy(p.pos);}
  else continue;p.obj.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);}

// ---- lane surface (one canvas texture: boards, arrows, foul line, pin spots) ----
const LANE_W=2.4,LANE_L=LX1-LX0,PXM=2048/LANE_L;
const laneTex=tex(2048,256,(g,w,h)=>{
  for(let i=0;i<16;i++){g.fillStyle=i%2?'#c9955a':'#d4a266';g.fillRect(0,i*16,w,16);}
  g.fillStyle='rgba(90,50,20,.18)';for(let i=0;i<500;i++)g.fillRect(Math.random()*w,Math.random()*h,8+Math.random()*30,1);
  g.strokeStyle='rgba(80,45,20,.35)';g.lineWidth=1;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(0,i*16);g.lineTo(w,i*16);g.stroke();}
  const X=x=>(x-LX0)*PXM,Z=z=>(z-(LZ-LANE_W/2))/LANE_W*h;
  g.fillStyle='#3a3f46';g.fillRect(X(PX0),0,w-X(PX0),h); // pin deck
  g.fillStyle='#4a5058';for(let i=0;i<w;i+=24)g.fillRect(X(PX0)+i,0,2,h);
  g.fillStyle='#e8b923';g.fillRect(X(PX0)-6,0,6,h);
  g.fillStyle='#d8302a';g.fillRect(X(FX)-8,0,16,h); // foul line
  g.fillStyle='#fff';g.font='bold 22px Trebuchet MS';g.save();g.translate(X(FX)-26,h/2);g.rotate(Math.PI/2);g.textAlign='center';g.fillText('FOUL LINE',0,0);g.restore();
  g.fillStyle='#1d4f9e';for(let i=0;i<7;i++){const z=LZ-.9+i*.3,x=FX+3.2+Math.abs(i-3)*.35;g.beginPath();g.moveTo(X(x+.35),Z(z));g.lineTo(X(x),Z(z-.09));g.lineTo(X(x),Z(z+.09));g.closePath();g.fill();}
  g.fillStyle='#5a3418';for(let i=0;i<5;i++){g.beginPath();g.arc(X(FX-1.6),Z(LZ-.8+i*.4),5,0,7);g.fill();}
  g.save();g.translate(X(FX-3.8),h/2);g.rotate(Math.PI/2);g.fillStyle='rgba(29,79,158,.85)';g.font='bold 54px Trebuchet MS';g.textAlign='center';g.textBaseline='middle';g.fillText('BOLT BOWLING',0,0);g.restore();
},false);
const laneM=mat({map:laneTex,roughness:.35,metalness:.05});
const lane=mesh(new THREE.PlaneGeometry(LANE_L,LANE_W),laneM,false);lane.rotation.x=-Math.PI/2;lane.position.set((LX0+LX1)/2,.012,LZ);scene.add(lane);
const foul=mesh(new THREE.PlaneGeometry(.12,LANE_W+.7),new THREE.MeshBasicMaterial({color:0xff3322}),false);foul.rotation.x=-Math.PI/2;foul.position.set(FX,.016,LZ);scene.add(foul);
const gutM=mat({color:0x23262b,roughness:.5,metalness:.6});
for(const s of [-1,1]){const gm=mesh(new THREE.PlaneGeometry(PX0-FX,.32),gutM,false);gm.rotation.x=-Math.PI/2;gm.position.set((FX+PX0)/2,.014,LZ+s*1.36);scene.add(gm);}
// pit: backstop + side walls (collide, so balls stay in), scoreboard above
box(24.2,0,PZ0,24.6,1.7,PZ1,M.dark);
box(PX0,0,PZ0-.2,24.6,.45,PZ0,M.hazard,{tile:1});box(PX0,0,PZ1,24.6,.45,PZ1+.2,M.hazard,{tile:1});
const postGeo=new THREE.BoxGeometry(.12,1.9,.12);for(const z of [PZ0-.1,PZ1+.1]){const m=mesh(postGeo,M.dark);m.position.set(24.4,2.6,z);scene.add(m);}
const boardC=makeCanvas(512,224),boardG=boardC.getContext('2d');const boardT=new THREE.CanvasTexture(boardC);boardT.colorSpace=THREE.SRGBColorSpace;
const board=mesh(new THREE.PlaneGeometry(3.4,1.5),new THREE.MeshBasicMaterial({map:boardT,toneMapped:false}),false);board.position.set(24.28,2.75,LZ);board.rotation.y=-Math.PI/2;scene.add(board);
// ball rack
box(8.3,0,15.05,10.7,.38,15.65,M.dark);box(8.3,.38,15.05,10.7,.44,15.14,M.steel,{collide:false});box(8.3,.38,15.56,10.7,.44,15.65,M.steel,{collide:false});

// ---- steel balls (block props reshaped into spheres) ----
PROPNAME.ball='steel bowling ball';
const BALL_R=.34,ballGeo=new THREE.SphereGeometry(BALL_R,20,14),holeGeo=new THREE.CircleGeometry(.05,10);
const holeM=new THREE.MeshBasicMaterial({color:0x111111});
const balls=[],_zA=new V3(0,0,1);
[[8.8,0x2f62c8],[9.5,0xc8342a],[10.2,0xe0b030]].forEach(([x,col])=>{
  const p=addProp('block',x,.38,15.35);scene.remove(p.obj);
  const m=mat({color:col,metalness:.85,roughness:.22});const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const s=mesh(ballGeo,m);inner.add(s);
  for(const [a,b] of [[0,.14],[.09,.06],[-.09,.06]]){const h=new THREE.Mesh(holeGeo,holeM);h.position.set(a,b,Math.sqrt(BALL_R*BALL_R-a*a-b*b)+.003);h.quaternion.setFromUnitVectors(_zA,h.position.clone().normalize());inner.add(h);}
  const band=mesh(new THREE.TorusGeometry(BALL_R,.018,6,24),M.steel,false);inner.add(band);
  scene.add(g);p.obj=g;p.mats=[m];p.type='ball';p.r=BALL_R;p.h=BALL_R*2;p.inner=inner;p.bounce=.2;p.isBowl=true;p.retT=0;
  p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);
  g.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);balls.push(p);
});

// ---- pins ----
const pinGeo=new THREE.LatheGeometry([[0,0],[.07,0],[.11,.06],[.13,.2],[.115,.32],[.07,.44],[.052,.52],[.06,.6],[.07,.67],[.05,.73],[0,PIN_H]].map(([r,y])=>new THREE.Vector2(r,y)),16);
const bandGeo=new THREE.CylinderGeometry(.056,.056,.05,16,1,true);
const pinM=mat({color:0xe4e8ee,metalness:.75,roughness:.25}),bandM=mat({color:0xd8302a,roughness:.4,metalness:.3,side:THREE.DoubleSide});
const pins=[];
for(let r=0;r<4;r++)for(let i=0;i<=r;i++){
  const g=new THREE.Group();g.add(mesh(pinGeo,pinM));for(const y of [.52,.59]){const b=mesh(bandGeo,bandM,false);b.position.y=y;g.add(b);}scene.add(g);
  pins.push({g,hx:HEAD_X+r*ROW,hz:LZ+(i-r/2)*COLW,x:0,y:0,z:0,vx:0,vy:0,vz:0,dx:1,dz:0,tilt:0,tiltV:0,spin:0,spinV:0,st:'up',rest:true,inPlay:true});
}
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_ax=new V3(),_up=new V3(0,1,0),_pv=new V3();
function syncPin(p){p.g.position.set(p.x,p.y,p.z);_ax.set(p.dz,0,-p.dx);if(_ax.lengthSq()<1e-6)_ax.set(0,0,1);_ax.normalize();p.g.quaternion.setFromAxisAngle(_ax,p.tilt).multiply(_q2.setFromAxisAngle(_up,p.spin));}
function standPin(p,show=true){p.x=p.hx;p.z=p.hz;p.y=0;p.vx=p.vy=p.vz=0;p.tilt=p.tiltV=p.spinV=0;p.spin=rand(0,6);p.st=show?'up':'gone';p.rest=true;p.lastBy=p.lastSl=null;p.inPlay=show;p.g.visible=show;syncPin(p);}
pins.forEach(p=>standPin(p));

// ---- sounds ----
let dvz=0,clatterN=0,clatterV=0,rollT=0;
function clatter(){if(!clatterN)return;const v=clamp(clatterV,0,1)*clamp(1-player.pos.distanceTo(_pv.set(HEAD_X,0,LZ))/30,.15,1);
  for(let i=0;i<Math.min(clatterN,5);i++){tone(rand(900,1700),.12,'triangle',.06*v,rand(500,900),i*.035);noise(.08,.18*v,rand(2500,5000),'highpass',i*.035);}
  if(clatterN>3)noise(.5,.25*v,1800,'bandpass',.05);clatterN=0;clatterV=0;}
function cheer(big){noise(big?1.8:1,big?.3:.18,1400,'bandpass');noise(big?1.6:.9,.12,600,'bandpass',.1);for(let i=0;i<(big?10:5);i++)tone(rand(500,900),.35,'sine',.03,rand(900,1400),rand(0,.8));if(big)for(let i=0;i<6;i++)noise(.04,.25,3000,'highpass',.3+i*.13);}
function aww(){tone(420,.7,'sine',.05,240);tone(380,.8,'sine',.04,220,.05);noise(.8,.06,700,'bandpass');}

// ---- knocking ----
let G={phase:'idle',frame:1,throwN:1,total:0,frames:[],t:0,ball:null,stray:false,strayT:0,lineWarn:0};
function knock(p,dx,dz,sp,up){if(p.st!=='up')return;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  p.st='fall';p.rest=false;p.dx=dx;p.dz=dz;p.vx=dx*sp;p.vz=dz*sp;p.vy=up;p.tiltV=3.5+sp*.9;p.spinV=rand(-7,7);
  clatterN++;clatterV=Math.max(clatterV,.4+sp/10);if(G.phase!=='rolling'&&G.phase!=='between')G.stray=true;
  if(sp>3)sparks(_pv.set(p.x,.4,p.z),5,0xffe080,3);}
function hitPinsWith(px,py,pz,r,vx,vz,hs,isBall){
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

// ---- ball helpers ----
const _qr=new THREE.Quaternion(),_ra=new V3();
function returnBall(b,fx=true){if(b.held||tk.obj===b)return;if(fx)puff(_pv.set(b.pos.x,b.pos.y+.3,b.pos.z),5,0xcfd3d8,.6);b.pos.copy(b.home);b.vel.set(0,0,0);b.thrown=false;b.sleep=false;b.retT=0;b.obj.position.set(b.pos.x,b.pos.y+b.h/2,b.pos.z);if(fx){sfx.bleep();sparks(_pv.set(b.pos.x,b.pos.y+.5,b.pos.z),6,0x60e0ff,2);}}
function inPit(o){return o.pos.x>PX0-.4&&o.pos.x<24.4&&o.pos.z>PZ0-.3&&o.pos.z<PZ1+.3;}
function sweepPit(){for(const p of props){if(p.held||p.dead||p.isBowl||!inPit(p))continue;puff(_pv.set(p.pos.x,.4,p.pos.z),5);p.pos.copy(p.home);p.vel.set(0,0,0);p.thrown=false;p.sleep=false;}}

// ---- game flow ----
const barbName='Bowling Barb';
function status(){return `Frame ${G.frame}/3 · Throw ${G.throwN} · ${G.total}/${NEED} pins`;}
let boardDirty=true,boardCS='',boardPh='';
function drawBoard(){
  if(!boardDirty&&c.state===boardCS&&G.phase===boardPh)return;boardDirty=false;boardCS=c.state;boardPh=G.phase;const done=c.state==='done';
  const g=boardG,w=512,h=224;g.fillStyle='#10151c';g.fillRect(0,0,w,h);g.strokeStyle='#ffd34d';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd34d';g.font='bold 40px Trebuchet MS';g.fillText('BOLT BOWLING',w/2,40);
  g.font='bold 26px Trebuchet MS';
  if(done){g.fillStyle='#5dff8a';g.fillText('CHAMPION OF THE LANES!',w/2,100);g.fillStyle='#cfe';g.font='22px Trebuchet MS';g.fillText('Free play — bowl for fun',w/2,150);}
  else if(c.state!=='active'){g.fillStyle='#fff';g.fillText(G.phase==='over'?'OUT OF FRAMES — '+G.total+' PINS':'TALK TO BOWLING BARB',w/2,100);g.font='22px Trebuchet MS';g.fillStyle='#cfe';g.fillText(`Knock down ${NEED} pins in 3 frames`,w/2,145);g.fillText('...or roll ONE STRIKE to win!',w/2,178);}
  else{for(let f=0;f<3;f++){const x=40+f*148;g.strokeStyle=f+1===G.frame?'#ffd34d':'#556';g.lineWidth=3;g.strokeRect(x,72,136,74);g.fillStyle='#8af';g.font='16px Trebuchet MS';g.fillText('FRAME '+(f+1),x+68,86);
      const fr=G.frames[f]||[];g.fillStyle='#fff';g.font='bold 30px Trebuchet MS';g.fillText(fr[0]===undefined?'·':fr[0]===10?'X':fr[0]===0?'-':fr[0],x+40,122);g.fillText(fr[1]===undefined?'·':(fr[0]+fr[1]===10?'/':fr[1]===0?'-':fr[1]),x+96,122);}
    g.fillStyle='#ffd34d';g.font='bold 30px Trebuchet MS';g.fillText(`PINS ${G.total} / ${NEED}`,w/2,186);}
  boardT.needsUpdate=true;}
function rackPins(all){for(const p of pins){if(all||p.st==='up')standPin(p,true);else standPin(p,false);}sfx.clang(.4*clamp(1-player.pos.distanceTo(_pv.set(HEAD_X,0,LZ))/30,0,1));puff(_pv.set(HEAD_X+.7,.3,LZ),6,0xcfd3d8,.8);}
function restorePins(){for(const p of pins){if(p.inPlay)standPin(p,true);else standPin(p,false);}}
function ready(){G.phase='ready';G.t=0;G.ball=null;for(const b of balls)if(!b.held&&(b.pos.distanceTo(b.home)>1||inPit(b)))returnBall(b);c.setProgress(status());}
function beginGame(){boardDirty=true;G={phase:'ready',frame:1,throwN:1,total:0,frames:[],t:0,ball:null,stray:false,strayT:0,lineWarn:0};c.start();rackPins(true);sweepPit();ready();toast('Frame 1 — grab a steel ball from the rack and BOWL!','good');}
function win(how){G.phase='idle';c.setProgress('');c.complete(how);cheer(true);M3.shake=Math.max(M3.shake,.2);
  const sx=FX-1.5;for(let i=0;i<26;i++)addPickup(Math.random()<.6?'bolt':'nut',sx+rand(-.4,.4),1.6,LZ+rand(-.4,.4),new V3(rand(-4,1.5),rand(5,9),rand(-3,3)));
  addPickup('chip',sx,1.6,LZ,new V3(-1.5,7,0));sparks(_pv.set(HEAD_X,1,LZ),40,0xffd040,7);
  setTimeout(()=>toast(`${barbName}: "Bowled over! You're a natural, Boltley!"`,'gold'),1400);}
function scoreThrow(){
  let n=0,left=0;for(const p of pins){if(!p.inPlay)continue;if(p.st!=='up')n++;else left++;}
  boardDirty=true;G.total+=n;const f=G.frame-1;(G.frames[f]=G.frames[f]||[]).push(n);
  if(G.throwN===1&&n===10){toast('STRIKE!!! The crowd goes WILD!','gold');win('STRIKE!');return;}
  if(n===0){toast(Math.random()<.5?'Gutter bolt... the crowd says "awww"':'Gutter bolt... even the pins are laughing.','warn');aww();}
  else if(G.throwN===2&&left===0){toast(`SPARE! ${n} pins — tidy work!`,'good');cheer(false);}
  else if(n>=7){toast(`${n} pins! KER-RASH!`,'good');cheer(false);}
  else toast(n===1?'1 pin. It counts!':`${n} pins down!`,'');
  if(G.total>=NEED){win(G.total+' pins!');return;}
  if(G.throwN===1&&left>0){G.throwN=2;G.next='second';}
  else{G.frame++;G.throwN=1;G.next='rack';}
  if(G.frame>3){G.phase='over';G.t=0;c.setProgress(`Out of frames (${G.total} pins) — talk to Barb`);
    setTimeout(()=>{toast(`Out of frames: ${G.total}/${NEED} pins. Talk to ${barbName} to try again!`,'warn');},1300);return;}
  G.phase='between';G.t=0;c.setProgress(status());}

// ---- host ----
let restartOnEnd=false;
const barb=makeHuman(7.2,0,15.6,Math.PI*.78,{name:barbName,skin:0xd9a47c,shirt:0xd8457a,pants:0x2b2b3e,hat:0x1d4f9e,
  lines:()=>{restartOnEnd=false;
    if(c.state==='done')return["Boltley! My champion of the lanes!","The lane's open for free play any time. The pins don't mind — they're used to it.","Now go finish the rest of your jobs, superstar."];
    if(c.state==='active'&&G.phase!=='over')return[`Frame ${G.frame} of 3, throw ${G.throwN}. You've got ${G.total} pins — you need ${NEED}.`,"Tip: stand behind the red line, look straight down the lane at the front pin, then HOLD RIGHT-CLICK to charge and let go.","A STRIKE wins it outright. No pressure, sugar."];
    if(G.phase==='over'){restartOnEnd=true;return[`Ooh, ${G.total} pins! So close I could smell the victory oil.`,"The pinsetter's all reset. Same rules: "+NEED+" pins in 3 frames, or one STRIKE. Go get 'em!"];}
    restartOnEnd=true;return["Well hey there, little bolt! I'm Bowling Barb, queen of Lane 1 — the ONLY lane.",
      "This is BOLT BOWLING. RIGHT-CLICK to lift a steel ball off the rack with your mind, HOLD RIGHT-CLICK to charge, and let go to bowl it down the lane.",
      "Stay BEHIND the red foul line when you throw, or the referee blows a fuse. And the throw doesn't count.",
      `You get 3 frames, two throws each. Knock down ${NEED} pins in total — or roll a STRIKE for an instant win!`,"Let's BOWL!"];},
  onEnd:()=>{if(restartOnEnd)beginGame();else if(G.phase!=='rolling')for(const b of balls)if(b.pos.distanceTo(b.home)>1&&!b.thrown)returnBall(b);}});
makeSign(12,0,15.9,0,'CHALLENGE: BOLT BOWLING',["CHALLENGE: BOLT BOWLING — Lane 1.","Lift a steel ball (RIGHT-CLICK), charge it (HOLD RIGHT-CLICK) and bowl it down the lane from behind the red foul line.",`${NEED} pins in 3 frames wins. A STRIKE wins instantly. Talk to Bowling Barb to start!`],'#1d4f9e');

// ---- tick ----
const _rv=new V3();
onTick(dt=>{
  G.t+=dt;
  // detect throws
  for(const p of props){if(p.dead)continue;if(p.thrown&&!p._bwW){p._bwW=true;onThrow(p);}else if(!p.thrown)p._bwW=false;}
  // balls: roll on the lane, gutters, return when stuck past the line
  for(const b of balls){
    b.obj.rotation.set(0,0,0);
    if(b.held){b.retT=0;continue;}
    const onLane=b.pos.x>LX0&&b.pos.x<LX1&&Math.abs(b.pos.z-LZ)<1.6&&b.pos.y<.3;
    if(b.thrown&&b.pos.x>FX&&b.thrownT>.08&&!b.grounded)b.vel.y-=22*dt; // a bowling ball wants the lane
    if(onLane&&b.grounded){const f=Math.exp(-6*dt);b.vel.x/=f;b.vel.z/=f;const k=Math.exp(-(Math.hypot(b.vel.x,b.vel.z)<4?1.6:.3)*dt);b.vel.x*=k;b.vel.z*=k;
      if(b.pos.x>FX&&b.pos.x<PX0&&Math.abs(b.pos.z-LZ)>GUT){const s=Math.sign(b.pos.z-LZ);b.pos.z=lerp(b.pos.z,LZ+s*1.36,.3);b.vel.z*=.5;}}
    const hs=Math.hypot(b.vel.x,b.vel.z);if(hs>20&&b.pos.x>FX-1){b.vel.x*=20/hs;b.vel.z*=20/hs;}
    if(b.grounded&&hs>.05){_ra.set(b.vel.z,0,-b.vel.x).normalize();b.inner.quaternion.premultiply(_qr.setFromAxisAngle(_ra,hs*dt/BALL_R));}
    else if(!b.grounded)b.inner.quaternion.premultiply(_qr.setFromAxisAngle(_ra.set(b.spin.x,b.spin.y,b.spin.z).normalize(),b.spin.length()*dt*.5));
    if(onLane&&b.grounded&&hs>2&&b.pos.x>FX-1){rollT-=dt;if(rollT<=0){rollT=.11;const v=clamp(1-b.pos.distanceTo(player.pos)/25,0,1);noise(.16,.05*v*Math.min(1,hs/10),160+hs*8);}}
    if(G.phase!=='rolling'&&(b.sleep||hs<1.5)&&!b.thrown&&b.pos.x>FX&&b.pos.x<24.6&&Math.abs(b.pos.z-LZ)<2.4){b.retT+=dt;if(b.retT>1.5)returnBall(b);}else b.retT=0;
  }
  // anything moving into the pins knocks them
  for(const p of props){if(p.held||p.dead||p.sleep)continue;const hs=Math.hypot(p.vel.x,p.vel.z)+Math.abs(p.vel.y)*.3;if(hs<1.5)continue;
    const n=hitPinsWith(p.pos.x,p.pos.y,p.pos.z,p.r,p.vel.x,p.vel.z,hs,true);if(n){p.vel.x*=Math.pow(.8,n);p.vel.z=p.vel.z*Math.pow(.8,n)+dvz;M3.shake=Math.max(M3.shake,.06);}}
  if(!player.dead){const hs=Math.max(2.5,Math.hypot(player.vel.x,player.vel.z));if(hitPinsWith(player.pos.x,player.pos.y,player.pos.z,player.r+.05,player.vel.x,player.vel.z,hs,false)&&G.phase==='ready')toast("REF: Hey! Pins are for BALLS, not bolts!",'warn');}
  for(const e of enemies){if(e.dead||e.dormant||e.pos.x<PX0-1)continue;hitPinsWith(e.pos.x,e.pos.y,e.pos.z,e.r,e.vel.x,e.vel.z,Math.max(2.5,Math.hypot(e.vel.x,e.vel.z)),false);}
  updatePins(dt);clatter();
  // foul-line referee while waiting to throw
  if(G.phase==='ready'&&player.pos.x>FX+.1&&player.pos.x<PX0&&Math.abs(player.pos.z-LZ)<1.6&&player.pos.y<1){if(time()-G.lineWarn>6){G.lineWarn=time();toast('REF: Psst — throw from BEHIND the red foul line!','warn');}}
  // phases
  if(G.phase==='rolling'){const b=G.ball,bs=b?Math.hypot(b.vel.x,b.vel.z):0,gone=!b||b.held||b.dead||bs<.6||b.pos.x>24.3||Math.abs(b.pos.z-LZ)>3;
    if((G.t>1.4&&pinsResting()&&gone)||(G.t>2.5&&pinsResting()&&!pins.some(p=>p.st==='up'&&p.inPlay))||G.t>7){G.phase='scored';scoreThrow();}}
  else if(G.phase==='between'&&G.t>1.6){if(G.next==='rack')rackPins(true);else rackPins(false);sweepPit();ready();toast(G.throwN===1?`Frame ${G.frame} — fresh rack!`:`Frame ${G.frame}, throw 2 — pick off the rest!`,'');}
  else if(G.phase==='foul'&&G.t>2&&pinsResting()){restorePins();sweepPit();ready();}
  else if(G.phase==='ready'||G.phase==='idle'||G.phase==='over'){
    if(G.phase!=='ready'&&pins.some(p=>p.st!=='up'))G.stray=true;
    if(G.stray){G.strayT+=dt;if(G.strayT>2.2&&pinsResting()){G.stray=false;G.strayT=0;if(G.phase==='ready'){restorePins();toast('REF: Unofficial pin knock — resetting the rack.','');}else rackPins(true);sweepPit();}}
  }
  drawBoard();
});
function time(){return M3.time;}
function onThrow(p){
  const px=player.pos.x,pz=player.pos.z,inLane=Math.abs(pz-LZ)<4&&px<24.5;
  if(G.phase!=='ready'||!inLane||px<FX-10)return;
  if(px>FX){G.phase='foul';G.t=0;toast('REF: FOUL! You crossed the red line — that throw doesn\'t count. Try again!','warn');tone(1800,.5,'square',.05);tone(1750,.4,'square',.05,null,.55);return;}
  G.phase='rolling';G.t=0;G.ball=p;G.stray=false;for(const q of pins)q.inPlay=q.st==='up';
}
// test hooks
M3.bowling={c,pins,balls,get G(){return G;},beginGame,LZ,FX,HEAD_X};
c.setProgress('');drawBoard();
