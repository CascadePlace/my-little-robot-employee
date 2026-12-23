// ================= CLOCKBOLT'S THANK-YOU: the in-engine victory cutscene (Clockwork Rift) =================
// Plays once when Corrupted Clockbolt is beaten (levels/clockrealm.js calls MLRE.clockboltCine.play), and again on
// request (victory card button, or talking to Clockbolt at the pit edge). Everything is code: letterbox bars,
// scripted camera shots, subtitles, ticks and chimes, confetti. Player input is frozen and the HUD hidden while it runs.
// Lines advance by themselves; click, F, SPACE or a tap skips a line, the SKIP button skips everything.
const M=window.MLRE,CR=M.clockrealm;
const {THREE,V3,player,tone,noise,sparks,shockwave,rand,lerp}=M;
const CX=CR.CX,CZ=CR.CZ,F=CR.F,root=CR.root;
const BP=new V3(CX,0,CZ+13.6);                    // where Boltley stands: on the ring at VI, facing Clockbolt
const O=new V3(CX,0,CZ);
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// ---- script: who / what / pose / shot ----
const LINES=[
  {who:'',txt:'*tick… tock… tick… tock…*',pose:{rise:0},min:2.6,tick:true},
  {txt:'Wh-what time is it? …Oh! Everything looks so CLEAR! That purple gunk is GONE!',pose:{rise:1}},
  {txt:'You did it, little Boltley! You jammed my cogs and fixed TIME itself. Thank you!',pose:{rise:1,wave:1},chime:[784,988,1175]},
  {txt:'Sorry I tried to rewind you. Being corrupted made me SUPER cranky. Like a Monday morning!',pose:{rise:1,bow:1}},
  {txt:'From now on I\'ll be a GOOD clock. Always on time. Never late. …Okay, maybe one minute late on Sundays.',pose:{rise:1}},
  {txt:'Three cheers for Boltley! Tick-tock HOORAY — it\'s VICTORY O\'CLOCK!',pose:{rise:1,joy:1},chime:[523,659,784,1047],confetti:true,extra:1}];
const CPS=44,HOLD=1.25;

// ---- DOM ----
const css=document.createElement('style');css.textContent=`
#cbCine{position:fixed;inset:0;pointer-events:none;z-index:9;display:none;font-family:inherit}
#cbCine.on{display:block}
#cbCine .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .6s ease}
#cbCine .bar.t{top:0}#cbCine .bar.b{bottom:0}
#cbCine.in .bar{height:12vh}
#cbCine .sub{position:absolute;left:50%;bottom:calc(1.6vh + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(900px,92vw);text-align:center;opacity:0;transition:opacity .3s;
  background:rgba(0,0,0,.42);border-radius:12px;padding:8px 14px 6px}
#cbCine.in .sub{opacity:1}
#cbCine .who{font-weight:900;letter-spacing:4px;font-size:clamp(11px,1.5vw,15px);color:#ffd27a;text-shadow:0 0 10px #ff9a30}
#cbCine .txt{font-weight:bold;font-size:clamp(16px,2.3vw,26px);line-height:1.3;color:#fff;text-shadow:0 2px 3px #000;min-height:1.3em}
#cbCine .txt i{color:#ffe3a8}
#cbCine .nx{font-size:clamp(10px,1.2vw,13px);letter-spacing:1px;color:rgba(255,230,180,.65);margin-top:2px}
#cbSkip{pointer-events:auto;position:absolute;top:calc(1.6vh + env(safe-area-inset-top));right:max(3vw,env(safe-area-inset-right));font:inherit;font-weight:900;font-size:14px;letter-spacing:2px;
  color:#ffd27a;background:rgba(20,12,4,.65);border:2px solid #d99a40;border-radius:10px;padding:8px 16px;min-height:40px;cursor:pointer;opacity:0;transition:opacity .4s}
#cbCine.in #cbSkip{opacity:1}
@media (max-aspect-ratio:1/1){#cbCine.in .bar{height:10vh}#cbCine .txt{font-size:clamp(15px,4.3vw,22px)}#cbCine .who{font-size:12px}#cbCine .sub{bottom:calc(1vh + env(safe-area-inset-bottom))}}
body.cbCineOn #hud,body.cbCineOn #touch,body.cbCineOn #cbBar,body.cbCineOn #cbName,body.cbCineOn #cbRs{visibility:hidden!important}
`;document.head.appendChild(css);
const box=document.createElement('div');box.id='cbCine';
box.innerHTML='<div class="bar t"></div><div class="bar b"></div><div class="sub"><div class="who"></div><div class="txt"></div><div class="nx"></div></div><button id="cbSkip">SKIP ▸▸</button>';
document.body.appendChild(box);
const whoEl=box.querySelector('.who'),txtEl=box.querySelector('.txt'),nxEl=box.querySelector('.nx'),skipEl=box.querySelector('#cbSkip');

// ---- confetti (one instanced mesh, only updated while pieces are alive) ----
const CN=220,cGeo=new THREE.PlaneGeometry(.3,.17),cMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const conf=new THREE.InstancedMesh(cGeo,cMat,CN);conf.frustumCulled=false;conf.visible=false;root.add(conf);
const cp=[];{const cols=[0xffd27a,0xff7a5a,0x7fe8ff,0xb48cff,0x8dffb0,0xfff4c0,0xff9ad6],c=new THREE.Color();
  for(let i=0;i<CN;i++){cp.push({p:new V3(),v:new V3(),r:new V3(),s:new V3(),life:0});conf.setColorAt(i,c.setHex(cols[i%cols.length]));}conf.instanceColor.needsUpdate=true;}
const _q=new THREE.Quaternion(),_e=new THREE.Euler(),_m=new THREE.Matrix4(),_one=new V3(1,1,1),_zero=new V3(0,0,0),_a=new V3(),_b=new V3();
let confAlive=0;
function burst(x,y,z,n,sp,up){let k=0;for(const c of cp){if(c.life>0)continue;if(k++>=n)break;c.life=rand(3.5,6);c.p.set(x+rand(-1,1),y+rand(-.5,.5),z+rand(-1,1));
  const a=rand(0,Math.PI*2),h=rand(.2,1)*sp;c.v.set(Math.cos(a)*h,rand(.6,1)*up,Math.sin(a)*h);c.r.set(rand(0,6),rand(0,6),rand(0,6));c.s.set(rand(-9,9),rand(-9,9),rand(-9,9));}
  conf.visible=true;}
function updConf(dt){if(!conf.visible)return;confAlive=0;const T=M.time;
  for(let i=0;i<CN;i++){const c=cp[i];if(c.life<=0){_m.compose(_a.set(0,-99,0),_q.identity(),_zero);conf.setMatrixAt(i,_m);continue;}
    confAlive++;c.life-=dt;c.v.y-=6*dt;c.v.multiplyScalar(1-1.6*dt);if(c.v.y<-2.2)c.v.y=-2.2;c.p.addScaledVector(c.v,dt);c.p.x+=Math.sin(T*3+i)*dt*.6;
    if(c.p.y<.03){c.p.y=.03;c.v.set(0,0,0);c.s.set(0,0,0);c.r.x=-Math.PI/2;}
    c.r.addScaledVector(c.s,dt);_e.set(c.r.x,c.r.y,c.r.z);_q.setFromEuler(_e);const s=c.life<.5?c.life/.5:1;_m.compose(c.p,_q,_b.set(s,s,s));conf.setMatrixAt(i,_m);}
  conf.instanceMatrix.needsUpdate=true;if(!confAlive)conf.visible=false;}

// ---- state ----
let on=false,opts={},li=-1,lt=0,typed=0,txtFull='',lineDur=0,tickT=0,sparkT=0,blipN=0,endT=-1,lastIn=0;
const camP=new V3(),camL=new V3();
const touchy=()=>document.body.classList.contains('touch');
function showLine(i){li=i;lt=0;typed=0;const L=LINES[i];if(!L){finish(true);return;}
  txtFull=L.txt;whoEl.textContent=L.who===''?'':'CLOCKBOLT';txtEl.innerHTML='';lineDur=L.tick?L.min:Math.max(L.min||0,txtFull.length/CPS+HOLD)+(L.extra||0);
  nxEl.textContent=(touchy()?'Tap to skip ▸':'Click · F · SPACE to skip ▸');
  Object.assign(F.pose,{rise:1,bow:0,wave:0,joy:0,talk:0},L.pose);
  if(L.chime)L.chime.forEach((f,k)=>tone(f,1.3,'sine',.055,null,k*.13));
  if(L.confetti){burst(BP.x,7,BP.z-1.5,90,5,4);burst(O.x,19,O.z+1,90,7,5);for(let k=0;k<3;k++)shockwave(_a.set(O.x,.15,O.z),14+k*4,k%2?0x7fe8ff:0xffd070);noise(.4,.25,2500,'highpass');}}
function typedText(n){const s=txtFull.slice(0,n);return s.startsWith('*')?'<i>'+s.replace(/\*/g,'')+'</i>':s.replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function skipLine(){if(!on||endT>=0)return;const now=performance.now();if(now-lastIn<160)return;lastIn=now;
  if(typed<txtFull.length&&!LINES[li].tick){typed=txtFull.length;txtEl.innerHTML=typedText(typed);lt=Math.max(lt,lineDur-HOLD);return;}
  showLine(li+1);}
function play(o={}){if(on)return;on=true;opts=o;endT=-1;tickT=0;sparkT=0;
  if(M.tk.state!=='idle'){for(const t of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(t,{code:'KeyQ',bubbles:true}));}
  if(player.crouch){player.crouch=false;player.h=1.3;}
  player.punchT=0;player.punchHit=-1; // a swing already under way must not land (or keep animating) once the cutscene owns Boltley
  player.pos.copy(BP);player.vel.set(0,0,0);player.facing=Math.PI;
  document.body.classList.add('cbCineOn');box.classList.add('on');void box.offsetWidth;box.classList.add('in');
  showLine(0);}
function finish(done){if(!on)return;on=false;box.classList.remove('in');document.body.classList.remove('cbCineOn');setTimeout(()=>{if(!on)box.classList.remove('on');},650);
  Object.assign(F.pose,{rise:1,bow:0,wave:0,joy:0,talk:0});player.speedMul=1;player.inv=Math.max(player.inv,.5);
  if(window.__game)window.__game.camYaw=0;
  const cb=opts.onDone;opts={};if(done&&cb)cb();}
skipEl.addEventListener('click',e=>{e.stopPropagation();if(on){tone(880,.15,'sine',.05);finish(true);}});

// ---- freeze input: swallow key/mouse/touch presses before the game sees them (Esc still pauses) ----
const pausedNow=()=>{const p=document.getElementById('pause');return p&&!p.classList.contains('hidden');};
function gate(e){if(!on||pausedNow())return;
  if(e.type==='keydown'){if(e.code==='Escape')return;e.stopImmediatePropagation();if(['Space','KeyF','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)skipLine();}return;}
  if(skipEl.contains(e.target))return;e.stopImmediatePropagation();
  if(e.type==='pointerdown'&&(e.button===0||e.pointerType!=='mouse'))skipLine();}
for(const t of ['keydown','mousedown','pointerdown','touchstart'])window.addEventListener(t,gate,{capture:true,passive:false});

// ---- camera shots (one per line). Distances grow on narrow (portrait) screens so the framing still fits ----
function shot(i,u,T){const H=F.poseS?F.poseS.rise:1;
  switch(i){
    case 0:camP.set(-26,22,30).lerp(_a.set(-16,12.5,27),ease(u));camL.set(0,7,3);break;
    case 1:camP.set(2.6,1.9,8.6).lerp(_a.set(2,1.6,7),ease(u)).add(BP).sub(O);camL.set(0,4.5+2.5*H,0);break;
    case 2:camP.set(-4.2,17.4,11).lerp(_a.set(-1.8,17.8,9.6),ease(u));camL.set(0,17.4,.4);break;
    case 3:camP.set(17,7,13).lerp(_a.set(15,8.5,9),ease(u));camL.set(0,10,5);break;
    case 4:{const th=lerp(-.38,.38,ease(u));camP.set(Math.sin(th)*21,9.5,Math.cos(th)*21);camL.set(0,12,0);break;}
    default:{const k=ease((u-.3)/.7);camP.set(lerp(1.7,10,k),lerp(1.1,8,k),lerp(-3,10,k)).add(BP).sub(O);camL.set(0,lerp(.8,12.5,k),lerp(0,-12,k)).add(BP).sub(O);}}
  camP.add(O);camL.add(O);
  const asp=M.camera.aspect||1.6;if(asp<1.25&&(i===0||i===2||i===3)){const f=Math.min(1.7,1.25/asp);_b.copy(camP).sub(camL).multiplyScalar(f);camP.copy(camL).add(_b);if(camP.y<.6)camP.y=.6;}}

// ---- per-frame ----
M.onTick(dt=>{if(!on)return;if(M.currentRegion!=='clockrealm'){finish(false);return;}
  // hold Boltley still on his spot
  player.pos.copy(BP);player.vel.set(0,0,0);player.facing=Math.PI;player.speedMul=0;player.punchCd=.3;player.inv=Math.max(player.inv,.3);if(player.hp<player.maxHp*.5)player.hp=player.maxHp*.5;
  lt+=dt;const L=LINES[li];if(!L)return;
  if(!L.tick&&typed<txtFull.length){const n=Math.min(txtFull.length,Math.floor(lt*CPS));if(n>typed){typed=n;txtEl.innerHTML=typedText(typed);
      if((blipN++)%2===0&&txtFull[n-1]!==' ')tone(rand(190,250),.06,'triangle',.05);}}
  else if(L.tick&&!typed){typed=txtFull.length;txtEl.innerHTML=typedText(typed);}
  F.pose.talk=(!L.tick&&typed<txtFull.length)?1:0;
  if(L.tick){tickT-=dt;if(tickT<=0){tickT=.5;const hi=Math.floor(lt*2)%2===0;tone(hi?1900:1350,.035,'square',.05);tone(hi?950:675,.08,'sine',.03);}}
  // sparkles around the calm clock, and a gentle golden shimmer on the ring
  sparkT-=dt;if(sparkT<=0&&li>=1){sparkT=.12;const a=rand(0,Math.PI*2),r=rand(2,6);sparks(_a.set(O.x+Math.cos(a)*r,rand(3,18),O.z+Math.sin(a)*r),2,Math.random()<.5?0xffe08a:0x9ff4ff,2);
    if(Math.random()<.4){const b=rand(0,Math.PI*2),q=rand(11.5,19);sparks(_a.set(O.x+Math.sin(b)*q,.3,O.z-Math.cos(b)*q),1,0xffd070,1.2);}}
  if(L.confetti&&lt>.6&&Math.random()<dt*6)burst(O.x+rand(-14,14),rand(14,20),O.z+rand(-4,16),6,2,1);
  shot(li,Math.min(1,lt/Math.max(2.4,lineDur)),M.time);
  if(lt>=lineDur)showLine(li+1);});
M.onTick(dt=>{if(M.currentRegion==='clockrealm')updConf(dt);});

// apply the cutscene camera (and Boltley's cheer) right before the frame is drawn
const r0=M.renderer.render.bind(M.renderer);
M.renderer.render=function(scene,cam){if(on&&cam===M.camera){cam.position.copy(camP);cam.lookAt(camL);cam.updateMatrixWorld();
    if(li>=5){const b=M.bolt;b.g.position.y=player.pos.y+Math.abs(Math.sin(M.time*7))*.35;b.armL.rotation.x=b.armR.rotation.x=-2.9+Math.sin(M.time*14)*.2;b.g.visible=true;}
    else M.bolt.g.visible=true;}
  return r0(scene,cam);};

M.clockboltCine={play,stop:()=>finish(false),skipLine,skipAll:()=>finish(true),get active(){return on;},get line(){return li;},LINES,BP};
