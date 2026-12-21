// ================= CHALLENGE: GEAR RUSH (parkour time trial) =================
// Step on the glowing start pad (ground floor, west of the entrance) or read its sign
// to start a run. Run through 10 glowing gear rings, one after another, before the clock
// hits zero: through the press duct, up Stair A, over the F2 conveyor, up Stair B, along
// the F3 catwalk and out to the antenna tower. Each ring adds time.
const G=window.MLRE;
const {THREE,V3,scene,player}=G;
const c=G.registerChallenge({id:'timetrial',name:'Gear Rush',where:'start pad, ground floor west'});

// ---- tuning ----
const START_TIME=22, RING_BONUS=2.5;
const PAD={x:-4,z:14,r:1.15};
// x,y,z = ring centre; yaw = which way the ring faces (travel direction); s = size; hit = pass radius
const RINGS=[
  {x:-7.6,y:.95,z:7,yaw:Math.PI/2,s:1,hit:1.05,tip:'Crouch (C) into the press duct!'},     // 1 duct mouth
  {x:0,y:.42,z:7,yaw:Math.PI/2,s:.36,hit:.75,tip:'Keep crawling…'},                      // 2 inside the duct
  {x:20,y:1.2,z:-1,yaw:Math.PI/2,s:1,hit:1.1,tip:'Stand up (C) and dash for Stair A!'},  // 3 run to Stair A
  {x:28,y:4.3,z:-6.3,yaw:Math.PI,s:1,hit:1.1,tip:'Up the stairs!'},                       // 4 halfway up Stair A
  {x:23,y:7.2,z:-17.5,yaw:Math.PI*.75,s:1,hit:1.1,tip:'Hop onto the conveyor belt!'},        // 5 Floor 2 landing
  {x:8,y:7.7,z:-21,yaw:-Math.PI/2,s:1,hit:1.05,tip:'Ride the belt west!'},                // 6 on top of conveyor 2
  {x:-3,y:7.1,z:-28,yaw:-Math.PI/2,s:1,hit:1.1,tip:'Up Stair B!'},                        // 7 foot of Stair B
  {x:-11.7,y:10.05,z:-28,yaw:-Math.PI/2,s:1,hit:1.1,tip:'Keep climbing!'},                // 8 halfway up Stair B
  {x:-19.6,y:13.1,z:-22.6,yaw:Math.PI*.2,s:1,hit:1.1,tip:'Onto the catwalk — JUMP through the high ring!'}, // 9 F3 deck
  {x:2,y:14.15,z:-19,yaw:Math.PI/2,s:.85,hit:.85,tip:'Sprint to the antenna tower!'},     // 10 high ring: jump!
  {x:27.5,y:13.2,z:-25.5,yaw:Math.PI*.8,s:1.25,hit:1.3,tip:'',finish:true},               // 11 finish
];
const N=RINGS.length;

// ---- shared assets ----
const ringMat=new THREE.MeshStandardMaterial({color:0xffc21a,emissive:0xffa500,emissiveIntensity:1.6,metalness:.6,roughness:.35});
const dimMat=new THREE.MeshStandardMaterial({color:0x8a6a20,emissive:0x6a4400,emissiveIntensity:.5,metalness:.6,roughness:.5});
const finMat=new THREE.MeshStandardMaterial({color:0x6dff8a,emissive:0x22ff55,emissiveIntensity:1.4,metalness:.5,roughness:.35});
const torusGeo=new THREE.TorusGeometry(1,.09,8,28);
const toothGeo=new THREE.BoxGeometry(.2,.22,.14);
const glowMat=new THREE.SpriteMaterial({map:G.T.glow,color:0xffc040,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55});
const beamMat=new THREE.MeshBasicMaterial({color:0xffd060,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const beamGeo=new THREE.CylinderGeometry(.16,.16,1,10,1,true);beamGeo.translate(0,.5,0);
// flat arrow lying in the XZ plane, tip pointing -z
const arrowGeo=(()=>{const sh=new THREE.Shape();sh.moveTo(0,.55);sh.lineTo(.42,.05);sh.lineTo(.16,.05);sh.lineTo(.16,-.45);sh.lineTo(-.16,-.45);sh.lineTo(-.16,.05);sh.lineTo(-.42,.05);sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false});g.translate(0,0,-.05);g.rotateX(-Math.PI/2);return g;})();
const arrowMat=new THREE.MeshBasicMaterial({color:0xffd34d});const padBeamMat=new THREE.MeshBasicMaterial({color:0x40ff90,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});

function gearRing(m){
  const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
  const t=new THREE.Mesh(torusGeo,m);spin.add(t);
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;const b=new THREE.Mesh(toothGeo,m);b.position.set(Math.cos(a)*1.1,Math.sin(a)*1.1,0);b.rotation.z=a;spin.add(b);}
  const gl=new THREE.Sprite(glowMat);gl.scale.setScalar(2.6);g.add(gl);
  return {g,spin,parts:spin.children,gl};
}
const rings=RINGS.map((d,i)=>{
  const r=gearRing(d.finish?finMat:ringMat);r.g.position.set(d.x,d.y,d.z);r.g.rotation.y=d.yaw;r.g.scale.setScalar(d.s);
  r.g.visible=false;scene.add(r.g);r.d=d;r.pos=new V3(d.x,d.y,d.z);return r;});
// beacon: light beam from the next ring to the ceiling + a bobbing arrow above it
const beam=new THREE.Mesh(beamGeo,beamMat);beam.visible=false;scene.add(beam);
const marker=new THREE.Mesh(new THREE.ConeGeometry(.35,.7,4),arrowMat);marker.rotation.x=Math.PI;marker.visible=false;scene.add(marker);
// compass arrow over Boltley's head pointing at the next ring
const compass=new THREE.Mesh(arrowGeo,arrowMat);compass.scale.setScalar(.7);compass.visible=false;scene.add(compass);

// ---- start pad + sign ----
// the crate that stood half on the pad moves a little east (relocated, not deleted)
for(const q of G.props){if(Math.abs(q.pos.x+3)<.1&&Math.abs(q.pos.z-14)<.1&&q.pos.y<.5){q.pos.set(-1.4,0,13.2);q.home.copy(q.pos);q.obj.position.set(q.pos.x,q.h/2,q.pos.z);q.box.min.set(q.pos.x-q.r,0,q.pos.z-q.r);q.box.max.set(q.pos.x+q.r,q.h,q.pos.z+q.r);}}
const padMat=new THREE.MeshStandardMaterial({color:0x1a3a2a,emissive:0x33ff88,emissiveIntensity:1.2,roughness:.5});
const pad=new THREE.Mesh(new THREE.CylinderGeometry(PAD.r,PAD.r+.08,.06,28),padMat);pad.position.set(PAD.x,.03,PAD.z);scene.add(pad);
{const rimGeo=new THREE.TorusGeometry(PAD.r+.05,.05,6,32);const rim=new THREE.Mesh(rimGeo,G.M.hazard||G.M.yellow);rim.rotation.x=Math.PI/2;rim.position.set(PAD.x,.06,PAD.z);scene.add(rim);}
const padCv=G.makeCanvas(256,256),padG=padCv.getContext('2d');
padG.fillStyle='#000';padG.fillRect(0,0,256,256);padG.fillStyle='#fff';padG.font='bold 54px Trebuchet MS, sans-serif';padG.textAlign='center';padG.textBaseline='middle';padG.fillText('GEAR',128,100);padG.fillText('RUSH',128,158);
const padTex=new THREE.CanvasTexture(padCv);padTex.colorSpace=THREE.SRGBColorSpace;
const padLabel=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:padTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:0x66ffaa}));
padLabel.rotation.x=-Math.PI/2;padLabel.position.set(PAD.x,.075,PAD.z);scene.add(padLabel);
const padGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:G.T.glow,color:0x40ff90,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.5}));padGlow.scale.set(3.2,1.6,1);padGlow.position.set(PAD.x,.6,PAD.z);scene.add(padGlow);
const padBeam=new THREE.Mesh(beamGeo,padBeamMat);padBeam.scale.set(6.5,3.2,6.5);padBeam.position.set(PAD.x,0,PAD.z);scene.add(padBeam);

let best=null;try{const v=parseFloat(localStorage.getItem('mlre_gearrush_best'));if(v>0)best=v;}catch(e){}
const fmt=s=>{s=Math.max(0,s);const m=Math.floor(s/60);const r=s-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1);};
const fmtS=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const SIGN={x:-6.7,z:15.6};
G.makeSign(SIGN.x,0,SIGN.z,0,'CHALLENGE: GEAR RUSH',[]);
const sign=G.interactables[G.interactables.length-1];
sign.lines=()=>{
  const L=['GEAR RUSH — the Boltworks parkour time trial!','Step on the glowing pad (or finish reading this) to start the clock. You get '+START_TIME+' seconds.',
    'Run through the spinning gold gear rings in order. Each ring adds +'+RING_BONUS+' seconds. Follow the light beam and the arrow over your head!',
    'The route: crawl through the press duct (C), up Stair A, over the Floor 2 conveyor, up Stair B and along the catwalk to the antenna tower.',
    'Tip: on the catwalk one ring hangs high — press SPACE to jump through it!'];
  L.push(best?'Current record: '+fmt(best)+'. Can you beat it?':'No record yet. Be the first!');
  if(run)L.push('(A run is already going — GO GO GO!)');else L.push('Ready? GO!');return L;};
sign.onEnd=()=>{if(!run)startRun();};
// best-time plaque on top of the sign
const bCv=G.makeCanvas(256,64),bG=bCv.getContext('2d');const bTex=new THREE.CanvasTexture(bCv);bTex.colorSpace=THREE.SRGBColorSpace;
function drawBest(){bG.fillStyle='#111';bG.fillRect(0,0,256,64);bG.strokeStyle='#ffd34d';bG.lineWidth=4;bG.strokeRect(3,3,250,58);bG.fillStyle='#ffd34d';bG.font='bold 30px Trebuchet MS, sans-serif';bG.textAlign='center';bG.textBaseline='middle';bG.fillText(best?'BEST '+fmt(best):'BEST  --:--',128,33);bTex.needsUpdate=true;}
drawBest();
{const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshBasicMaterial({map:bTex}));pl.position.set(SIGN.x,2.25,SIGN.z+.035);scene.add(pl);
 const back=new THREE.Mesh(new THREE.BoxGeometry(1.14,.32,.04),G.M.dark);back.position.set(SIGN.x,2.25,SIGN.z);scene.add(back);}

// ---- run state ----
let run=null;          // {next, tLeft, t, lastSec}
let padLock=false;     // must step off the pad before a new run can start from it
let fx=[];             // scheduled finish fireworks
const _c=new V3(),_d=new V3(),_q=new THREE.Quaternion(),_fwd=new V3(0,0,-1);
function showRings(){rings.forEach((r,i)=>{const on=run&&(i===run.next||i===run.next+1);r.g.visible=!!on;
  if(on){const lit=i===run.next;const m=r.d.finish?finMat:(lit?ringMat:dimMat);for(const p of r.parts)p.material=m;r.gl.visible=lit;}});
  const r=run&&rings[run.next];beam.visible=marker.visible=compass.visible=!!r;
  if(r){const top=r.d.y+r.d.s*1.2;beam.position.set(r.d.x,top,r.d.z);beam.scale.set(1,Math.max(1,19.6-top),1);}}
function setPad(on){padMat.emissiveIntensity=on?1.2:.12;padGlow.visible=padBeam.visible=on;padLabel.material.opacity=on?1:.25;const col=c.state==='done'?0xffc040:0x40ff90;padMat.emissive.setHex(c.state==='done'?0xffc21a:0x33ff88);padGlow.material.color.setHex(col);padBeamMat.color.setHex(col);}
function progress(){c.setProgress(run?('Ring '+run.next+'/'+N+' · '+fmtS(run.tLeft)):(best?'Best '+fmt(best)+' · step on the pad':'Step on the start pad'));}
function startRun(){
  if(run)return;if(c.state==='todo')c.start();
  run={next:0,tLeft:START_TIME,t:0,lastSec:99};padLock=true;setPad(false);showRings();progress();
  G.toast('GEAR RUSH! '+START_TIME+' seconds — follow the beam! '+RINGS[0].tip,'good');
  G.tone(440,.12,'square',.06);G.tone(440,.12,'square',.06,null,.25);G.tone(880,.3,'square',.07,null,.5);
}
function endRun(){run=null;showRings();setPad(true);progress();}
function failRun(why){G.toast(why,'warn');G.tone(300,.3,'sawtooth',.08,90);endRun();}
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
  if(rec){best=t;try{localStorage.setItem('mlre_gearrush_best',String(t));}catch(e){}drawBest();}
  const fp=rings[N-1].pos;
  for(let k=0;k<9;k++)fx.push({t:k*.22,x:fp.x+G.rand(-3,3),y:fp.y+G.rand(2.5,5.5),z:fp.z+G.rand(-3,3),col:[0xffd34d,0x6dff8a,0x5ad1ff,0xff7050][k%4]});
  const n=first?10:4;for(let k=0;k<n;k++){const a=k/n*6.28;G.addPickup('bolt',fp.x,fp.y-1,fp.z,new V3(Math.cos(a)*2.5,7,Math.sin(a)*2.5));}
  if(first){G.addPickup('chip',fp.x,fp.y-1,fp.z,new V3(0,8,0));c.complete('time '+fmt(t)+'!');}
  else G.toast(rec?'NEW RECORD! Gear Rush in '+fmt(t)+'!':'Gear Rush: '+fmt(t)+' (record '+fmt(best)+')',rec?'gold':'good');
  G.sfx.win();endRun();
}

G.onTick(dt=>{
  const p=player,time=G.time;
  // pad
  const dxp=p.pos.x-PAD.x,dzp=p.pos.z-PAD.z,onPad=dxp*dxp+dzp*dzp<PAD.r*PAD.r&&p.pos.y<.6&&!p.dead;
  const bossOn=G.BOSS.summoned&&!G.BOSS.defeated; // no surprise time trials while kiting the giant Mechabot
  if(!onPad)padLock=false;else if(!run&&!padLock&&!bossOn)startRun();
  padGlow.material.opacity=run?0:.35+Math.sin(time*4)*.15;
  // fireworks
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;if(f.t<=0){_c.set(f.x,f.y,f.z);G.sparks(_c,30,f.col,8);G.sparks(_c,12,0xffffff,4);G.tone(G.rand(700,1300),.25,'triangle',.05);fx.splice(i,1);}}
  for(const r of rings)if(r.g.visible)r.spin.rotation.z+=dt*(r===rings[run?run.next:0]?2.2:.8);
  if(!run)return;
  if(p.dead){failRun('Gear Rush failed — Boltley went offline! Back to the start pad for another go.');return;}
  run.t+=dt;run.tLeft-=dt;
  const sec=Math.ceil(run.tLeft);
  if(sec!==run.lastSec){run.lastSec=sec;if(sec<=5&&sec>0){G.tone(sec<=2?1500:1200,.06,'square',.07);G.tone(800,.04,'square',.04,null,.5);}progress();}
  if(run.tLeft<=0){failRun('TIME\'S UP! The gears stopped. Back to the start pad to try again.');return;}
  // ring pass check (player centre vs ring centre)
  const r=rings[run.next];_c.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
  if(_c.distanceToSquared(r.pos)<r.d.hit*r.d.hit){passRing(run.next);if(!run)return;}
  // beacon + compass
  const n=rings[run.next];marker.position.set(n.d.x,n.d.y+n.d.s*1.5+.5+Math.sin(time*5)*.2,n.d.z);marker.rotation.y+=dt*3;
  _c.set(p.pos.x,p.pos.y+(p.crouch?1.2:2.0),p.pos.z);compass.position.copy(_c);
  _d.copy(n.pos).sub(_c);const L=_d.length();
  compass.visible=L>2.5;if(L>1e-3){_d.multiplyScalar(1/L);_q.setFromUnitVectors(_fwd,_d);compass.quaternion.copy(_q);}
});
setPad(true);progress();
// test hook
window.__gearRush={c,RINGS,rings,PAD,START_TIME,RING_BONUS,get run(){return run;},get best(){return best;},startRun};
