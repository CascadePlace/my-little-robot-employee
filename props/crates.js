// Wooden loot crates: punch them (2 whacks, small ones 1) or hit them with thrown metal to smash them open.
// Inside: 2-5 bolts and sometimes a water bottle (more often when Boltley is low on power). They are WOOD,
// so telekinesis ignores them (they are not in MLRE.props). Solid for Boltley, enemies and props.
// Drawn with one InstancedMesh per region and look (plain / water-drop stencil, whole / cracked).
// API: MLRE.addWoodCrate(x,y,z,{size:'small'|'big'|metres, loot:'random'|'bolts'|'water', respawn:secs|false, region, rot, id})
//      MLRE.woodCrates (every crate). y is the BOTTOM; it snaps onto the ground below if that is within 0.6 m.
const M=window.MLRE,{THREE,V3}=M;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RESPAWN=90,FAR=15,CAP=96;

// ---------- textures (canvas) ----------
function woodTex(water,cracked){return M.tex(128,128,(g,w,h)=>{
  const tones=['#b47a40','#a86f38','#bc8448','#a2693a'];
  for(let i=0;i<4;i++){g.fillStyle=tones[i];g.fillRect(0,i*32,w,32);g.strokeStyle='rgba(80,44,18,.35)';g.lineWidth=1;
    for(let k=0;k<5;k++){const y=i*32+4+Math.random()*24;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*.07+k)*1.6);g.stroke();}
    g.fillStyle='rgba(90,50,20,.5)';g.beginPath();g.ellipse(20+Math.random()*88,i*32+16,4,2.2,0,0,7);g.fill();}
  g.fillStyle='#4a2a12';for(let i=1;i<4;i++)g.fillRect(0,i*32-1,w,2);
  // frame
  g.fillStyle='#93602e';g.fillRect(0,0,w,13);g.fillRect(0,h-13,w,13);g.fillRect(0,0,13,h);g.fillRect(w-13,0,13,h);
  g.strokeStyle='#4a2a12';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);g.strokeRect(13,13,w-26,h-26);
  for(const [x,y] of [[7,7],[w-7,7],[7,h-7],[w-7,h-7],[64,7],[64,h-7],[7,64],[w-7,64]]){g.fillStyle='#2c2c2c';g.beginPath();g.arc(x,y,2.6,0,7);g.fill();g.fillStyle='#b8b8b8';g.fillRect(x-1.2,y-1.4,1.3,1.3);}
  // stencil
  g.save();g.translate(64,64);
  if(water){g.fillStyle='rgba(40,130,230,.9)';g.beginPath();g.moveTo(0,-30);g.bezierCurveTo(6,-16,22,-2,22,12);g.bezierCurveTo(22,26,11,32,0,32);g.bezierCurveTo(-11,32,-22,26,-22,12);g.bezierCurveTo(-22,-2,-6,-16,0,-30);g.fill();
    g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-9,12,3.5,8,.3,0,7);g.fill();}
  else{g.fillStyle='rgba(52,30,12,.82)';g.beginPath();for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;g.lineTo(Math.cos(a)*17,-14+Math.sin(a)*11);}g.closePath();g.fill();
    g.fillRect(-6,-4,12,34);g.fillStyle='rgba(180,122,64,.9)';for(let y=2;y<30;y+=6)g.fillRect(-7,y,14,2);g.fillRect(-18,-15,36,2);}
  g.restore();
  if(cracked){g.lineCap='round';for(let k=0;k<4;k++){let x=64+rnd(-10,10),y=64+rnd(-10,10);const a=k*1.57+rnd(-.4,.4);
      g.beginPath();g.moveTo(x,y);for(let s=0;s<5;s++){x+=Math.cos(a)*rnd(6,11)+rnd(-5,5);y+=Math.sin(a)*rnd(6,11)+rnd(-5,5);g.lineTo(x,y);}
      g.strokeStyle='#ecc080';g.lineWidth=7;g.stroke();g.strokeStyle='#1a0a02';g.lineWidth=3.6;g.stroke();}
    g.fillStyle='#1a0a02';g.beginPath();g.moveTo(w-13,13);g.lineTo(w-34,13);g.lineTo(w-22,24);g.lineTo(w-13,38);g.fill();
    g.fillStyle='rgba(30,14,4,.22)';g.fillRect(0,0,w,h);}
},false);}
const GEO=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
const LOOKS=[[0,0],[0,1],[1,0],[1,1]].map(([wa,cr])=>{const t=woodTex(wa,cr);return new THREE.MeshStandardMaterial({map:t,roughness:.85,metalness:0,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.08});});

// ---------- per-region instanced meshes ----------
const regs={},all=[];
const regionOf=x=>x<300?'tutorial':x<900?'afterlight':'clockrealm';
function getReg(id){if(regs[id])return regs[id];const R=M.regions[id];const r={id,crates:[],dirty:true,meshes:LOOKS.map(m=>{const im=new THREE.InstancedMesh(GEO,m,CAP);im.count=0;im.visible=false;im.frustumCulled=false;im.castShadow=im.receiveShadow=true;
    if(R&&R.root)R.root.add(im);else{M.scene.add(im);if(R){R.objects.push(im);if(M.currentRegion!==id){im.userData._rv=false;}}}return im;})};
  r.meshes.forEach(im=>im.userData.woodCrates=true);regs[id]=r;return r;}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3();
function rebuild(r){const n=[0,0,0,0],t=M.time;
  for(const c of r.crates){if(c.broken)continue;const k=(c.water?2:0)+(c.hp<c.maxHp?1:0);
    const w=c.wob*Math.sin(t*38)*.16,pop=c.pop<1?1+Math.sin(c.pop*Math.PI)*.25-(1-c.pop)*.6:1;
    _e.set(w*c.wx,c.rot,w*c.wz);_q.setFromEuler(_e);_s.set(c.s*(1+c.wob*.06),c.s*(1-c.wob*.12)*pop,c.s*(1+c.wob*.06));if(c.pop<1){_s.x*=pop;_s.z*=pop;}
    _m.compose(_p.set(c.x,c.y,c.z),_q,_s);r.meshes[k].setMatrixAt(n[k]++,_m);}
  r.meshes.forEach((im,k)=>{im.count=n[k];im.visible=n[k]>0;if(im.userData._rv!==undefined){im.userData._rv=n[k]>0;im.visible=false;}im.instanceMatrix.needsUpdate=true;});r.dirty=false;}

// ---------- plank debris (one pooled InstancedMesh) ----------
const PL_N=48,plank=new THREE.InstancedMesh(new THREE.BoxGeometry(.46,.06,.13),LOOKS[0],PL_N);plank.frustumCulled=false;plank.castShadow=true;plank.count=0;plank.visible=false;M.scene.add(plank);
const planks=[];for(let i=0;i<PL_N;i++)planks.push({life:0,pos:new V3(),vel:new V3(),r:new V3(),spin:new V3(),floor:0,s:1});let plI=0,plActive=0;
function spawnPlanks(x,y,z,n,sz,fx=0,fz=0,pow=1){const fl=M.groundBelow(x,y+.3,z);
  for(let i=0;i<n;i++){const p=planks[plI];plI=(plI+1)%PL_N;p.life=rnd(1.4,2.2);p.pos.set(x+rnd(-.35,.35)*sz,y+rnd(.1,.9)*sz,z+rnd(-.35,.35)*sz);
    p.vel.set(rnd(-3.5,3.5)*pow+fx*2,rnd(3,7)*pow,rnd(-3.5,3.5)*pow+fz*2);p.r.set(rnd(0,6),rnd(0,6),rnd(0,6));p.spin.set(rnd(-12,12),rnd(-12,12),rnd(-12,12));p.floor=fl>y-2?fl:y;p.s=sz*rnd(.6,1.25);}}
function updatePlanks(dt){let n=0;
  for(const p of planks){if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;p.vel.y-=24*dt;p.pos.addScaledVector(p.vel,dt);
    if(p.pos.y<p.floor+.04){p.pos.y=p.floor+.04;p.vel.y*=-.3;p.vel.x*=.55;p.vel.z*=.55;p.spin.multiplyScalar(.5);p.r.x=Math.round(p.r.x/Math.PI)*Math.PI;p.r.z=Math.round(p.r.z/Math.PI)*Math.PI;}
    else p.r.addScaledVector(p.spin,dt);
    const s=p.s*(p.life<.35?p.life/.35:1);_e.set(p.r.x,p.r.y,p.r.z);_q.setFromEuler(_e);_m.compose(p.pos,_q,_s.set(s,s,s));plank.setMatrixAt(n++,_m);}
  plank.count=n;plank.visible=n>0;if(n||plActive)plank.instanceMatrix.needsUpdate=true;plActive=n;}

// ---------- sounds (noise + tones) ----------
const vol=c=>clamp(1-Math.hypot(c.x-M.player.pos.x,c.z-M.player.pos.z)/28,0,1);
function sCrack(v){M.noise(.09,.4*v,1700,'bandpass');M.tone(230,.07,'square',.06*v,120);M.noise(.05,.25*v,3800,'highpass',.035);M.tone(160,.12,'triangle',.12*v,90);}
function sCrunch(v){M.noise(.3,.6*v,650);M.noise(.18,.38*v,2300,'bandpass');M.tone(125,.22,'triangle',.2*v,50);M.tone(300,.08,'square',.05*v,150);
  for(let i=0;i<5;i++)M.noise(.035,.3*v,rnd(2600,4800),'highpass',.04+i*rnd(.03,.06));}
function sThud(v){M.tone(95,.12,'sine',.15*v,50);M.noise(.1,.2*v,450);}

// ---------- crates ----------
const SIZES={small:.7,big:1};
const wcSave=()=>{const f=M.save.flags;if(!f.wc||typeof f.wc!=='object')f.wc={};return f.wc;};
{const w=wcSave(),now=Date.now();for(const k in w)if(now-w[k]>6e5)delete w[k];}
function addWoodCrate(x,y,z,o={}){
  const region=o.region||regionOf(x),r=getReg(region);if(r.crates.length>=CAP){console.warn('woodCrates: region full',region);return null;}
  const s=typeof o.size==='number'?o.size:SIZES[o.size]||SIZES.big;
  const g=M.groundBelow(x,y+.6,z);if(g>y-.6)y=g;
  const c={x,y,z,hy:y,s,region,rot:o.rot??rnd(-.1,.1),maxHp:o.hp||(s<.85?1:2),loot:o.loot||'random',water:o.loot==='water',respawn:o.respawn===false?0:(o.respawn||RESPAWN),
    hp:0,broken:false,brokenT:0,wob:0,wx:1,wz:0,pop:1,vy:0,fall:false,id:o.id||region+':'+Math.round(x*10)+','+Math.round(y*10)+','+Math.round(z*10)};
  c.hp=c.maxHp;
  c.col={min:new V3(x-s/2,y,z-s/2),max:new V3(x+s/2,y+s,z+s/2),mesh:null,noCheckpoint:true,woodCrate:c};
  const t=wcSave()[c.id];if(t&&c.respawn&&Date.now()-t<c.respawn*1000){c.broken=true;c.brokenT=(Date.now()-t)/1000;}else M.colliders.push(c.col);
  r.crates.push(c);all.push(c);r.dirty=true;return c;}
function syncCol(c){const h=c.s/2;c.col.min.set(c.x-h,c.y,c.z-h);c.col.max.set(c.x+h,c.y+c.s,c.z+h);}
function settle(r){for(const c of r.crates){if(c.broken||c.fall)continue;if(M.groundBelow(c.x,c.y+.1,c.z)<c.y-.03){c.fall=true;c.vy=0;}}}
function hitCrate(c,dmg,fx,fz){if(c.broken)return;c.hp-=dmg;
  if(c.hp>0){c.wob=1;c.wx=fz;c.wz=-fx;sCrack(vol(c));spawnPlanks(c.x-fx*c.s*.4,c.y,c.z-fz*c.s*.4,3,.45,-fx,-fz,.6);M.puff(new V3(c.x,c.y+c.s*.5,c.z),3,0xc9a36b,.4);getReg(c.region).dirty=true;M.shake=Math.max(M.shake,.08);}
  else smash(c,fx,fz);
  tip('hit');}
function smash(c,fx=0,fz=0){const r=getReg(c.region);c.broken=true;c.brokenT=0;c.wob=0;c.fall=false;
  const i=M.colliders.indexOf(c.col);if(i>=0)M.colliders.splice(i,1);
  const v=vol(c),cy=c.y+c.s*.5;sCrunch(v);spawnPlanks(c.x,c.y,c.z,c.s<.85?7:10,c.s,fx*.6,fz*.6);
  M.puff(new V3(c.x,cy,c.z),7,0xcaa06a,c.s*.7);M.sparks(new V3(c.x,cy,c.z),6,0xffd070,3);M.shake=Math.max(M.shake,.12);
  // loot
  const hurt=M.player.hp<60,small=c.s<.85;
  const water=c.loot==='water'||(c.loot==='random'&&Math.random()<(hurt?.5:.25));
  const nb=c.loot==='water'?1+(Math.random()*2|0):small?1+(Math.random()*3|0):2+(Math.random()*4|0);
  for(let k=0;k<nb+(water?1:0);k++){let a=rnd(0,6.283),h=rnd(.8,1.7);
    for(let tries=0;tries<5;tries++){if(M.groundBelow(c.x+Math.sin(a)*1.5,c.y+.5,c.z+Math.cos(a)*1.5)>=c.y-.3)break;a+=1.26;if(tries===4)h=0;}
    M.addPickup(k<nb?'bolt':'water',c.x,cy,c.z,new V3(Math.sin(a)*h,rnd(4.5,6.5),Math.cos(a)*h));}
  if(c.respawn){wcSave()[c.id]=Date.now();M.saveGame();}
  M.wakeProps();settle(r);r.dirty=true;tip('smash');}
function canRespawn(c){const h=c.s/2+.35,here=M.currentRegion===c.region,P=M.player.pos;
  if(here&&Math.hypot(P.x-c.x,P.z-c.z)<FAR)return false;
  const y0=c.hy,y1=c.hy+c.s;
  const hits=(x,y,z,rr,hh)=>Math.abs(x-c.x)<h+rr&&Math.abs(z-c.z)<h+rr&&y<y1&&y+hh>y0-.1;
  for(const e of M.enemies)if(!e.dead&&hits(e.pos.x,e.pos.y,e.pos.z,e.r,e.h))return false;
  for(const p of M.props)if(!p.dead&&!p.held&&hits(p.pos.x,p.pos.y,p.pos.z,p.r,p.h))return false;
  for(const o of getReg(c.region).crates)if(o!==c&&!o.broken&&hits(o.x,o.y,o.z,o.s/2,o.s))return false;
  return true;}
// loot still lying where a crate appears or lands (e.g. a bottle at full power) is nudged out, not buried
function clearLoot(c){const h=c.s/2+.45;for(const p of M.pickups){const dx=p.pos.x-c.x,dz=p.pos.z-c.z;if(Math.abs(dx)<h&&Math.abs(dz)<h&&p.pos.y<c.y+c.s+.3&&p.pos.y>c.y-.5){const L=Math.hypot(dx,dz),ux=L>.01?dx/L:1,uz=L>.01?dz/L:0;p.pos.x=c.x+ux*h*1.45;p.pos.z=c.z+uz*h*1.45;p.pos.y=Math.max(p.pos.y,M.groundBelow(p.pos.x,p.pos.y+.4,p.pos.z));}}}
function respawn(c){const g=M.groundBelow(c.x,c.hy+.3,c.z);c.y=g>c.hy-3?g:c.hy;syncCol(c);clearLoot(c);M.colliders.push(c.col);c.broken=false;c.hp=c.maxHp;c.pop=0;c.wob=0;
  delete wcSave()[c.id];getReg(c.region).dirty=true;}

// ---------- hooks: punches and thrown metal ----------
M.punchHooks.push((ox,oy,oz,fx,fz)=>{const r=regs[M.currentRegion];if(!r)return false;let best=null,bd=1e9;
  for(const c of r.crates){if(c.broken)continue;const tx=c.x-ox,tz=c.z-oz,d=Math.hypot(tx,tz);if(d>1.1+c.s*.55)continue;if(d>.01&&(tx*fx+tz*fz)/d<.3)continue;if(oy<c.y-.4||oy>c.y+c.s+.6)continue;if(d<bd){bd=d;best=c;}}
  if(!best)return false;hitCrate(best,1,fx,fz);return true;});
M.thrownHooks.push(p=>{const r=regs[M.currentRegion];if(!r)return false;const m=.22;
  for(const c of r.crates){if(c.broken)continue;const h=c.s/2+m+p.r;if(Math.abs(p.pos.x-c.x)>h||Math.abs(p.pos.z-c.z)>h||p.pos.y>c.y+c.s+m||p.pos.y+p.h<c.y-m)continue;
    const sp=Math.hypot(p.vel.x,p.vel.z)||1;smash(c,p.vel.x/sp,p.vel.z/sp);return true;}
  return false;});

// ---------- tips ----------
const _f=new V3();
function tip(kind){if(kind==='smash'&&!M.getFlag('tipWood2')){M.setFlag('tipWood2',true);setTimeout(()=>M.toast('Wooden crates hold bolts — and sometimes a water bottle for power!','good'),400);}
  if(!M.getFlag('tipWood'))M.setFlag('tipWood',true);}
function seeTip(r){if(M.getFlag('tipWood')||M.dialog)return;const P=M.player.pos;M.camera.getWorldDirection(_f);
  for(const c of r.crates){if(c.broken)continue;const dx=c.x-P.x,dz=c.z-P.z,d=Math.hypot(dx,dz);if(d>7||Math.abs(c.y-P.y)>3)continue;if((dx*_f.x+dz*_f.z)/(d*Math.hypot(_f.x,_f.z)||1)<.6&&d>2)continue;
    M.setFlag('tipWood',true);M.toast('A wooden crate! PUNCH it to smash it open — bolts inside!','gold');return;}}

// ---------- per frame ----------
let fr=0;
M.onTick(dt=>{fr++;
  for(const c of all)if(c.broken&&c.respawn){c.brokenT+=dt;if(c.brokenT>=c.respawn&&fr%15===0&&canRespawn(c))respawn(c);}
  const r=regs[M.currentRegion];
  if(r){let anim=false;
    for(const c of r.crates){if(c.broken)continue;
      if(c.wob>0){c.wob=Math.max(0,c.wob-dt*3.2);anim=true;}
      if(c.pop<1){c.pop=Math.min(1,c.pop+dt*2.5);anim=true;}
      if(c.fall){c.vy-=24*dt;const g=M.groundBelow(c.x,c.y+.1,c.z);c.y+=c.vy*dt;if(c.y<=g){c.y=g;c.fall=false;if(c.vy<-3)sThud(vol(c));c.vy=0;clearLoot(c);if(g<c.hy-30){c.broken=true;const i=M.colliders.indexOf(c.col);if(i>=0)M.colliders.splice(i,1);}}syncCol(c);anim=true;}}
    // the giant tutorial Mechabot walks with its own 2D navigation (it ignores colliders): it stomps crates flat instead of wading through them
    if(fr%3===0)for(const e of M.enemies){if(!e.boss||e.dormant||e.dead||e.pos.y>1)continue;
      for(const c of r.crates){if(c.broken)continue;const dx=c.x-e.pos.x,dz=c.z-e.pos.z,d=Math.hypot(dx,dz);if(d<e.r+c.s*.55&&c.y<e.pos.y+2)smash(c,d>.01?dx/d:0,d>.01?dz/d:1);}}
    if(anim||r.dirty)rebuild(r);
    if(fr%10===0)seeTip(r);}
  if(plActive||planks.some(p=>p.life>0))updatePlanks(dt);});

M.addWoodCrate=addWoodCrate;M.woodCrates=all;
M.woodCrateDbg={regs,hitCrate,smash,respawn,canRespawn,planks,plank,LOOKS};

// ---------- placement (after every module has built its world, so crates snap onto real floors) ----------
// [x,y,z,opts]; each one is checked at load: it needs a floor within 0.6 m and free space, or it is skipped.
const PLACE={
  tutorial:[[7.5,0,17.5],[-29,0,15],[28,0,8],[24,0,-24],[-29,0,-28],[-27.9,0,-28.1,{size:'small'}],[-26,0,28,{size:'small',loot:'water'}]],
  afterlight:[[608.8,0,-8.8],[608.8,1,-8.8,{size:'small'}],                       // plaza, by the gate (stack)
    [545,0,-24.1],[563.9,0,-40.5],                                              // Corrupted Sector
    [643.1,0,-53.9],[666.9,0,-30.1],[662.5,7,-50.5,{size:'small',loot:'water'}],// Clock Tower (+ gallery ledge)
    [534.1,0,8.1],[535.5,0,8.3,{size:'small'}],[561.9,0,35.9,{loot:'water'}],    // Starlight Lanes
    [561.1,0,44.1],[588.9,0,71.9],                                              // Lost & Found Post
    [608.1,0,83.9],[651.9,0,40.1],                                              // Gear Rush (corners, off the course)
    [668.3,0,33.9],[641.1,0,6.1],                                               // Moonhoop Court
    [705.9,0,10.9],[674.7,0,-20.9],[704,3.6,-19,{size:'small'}],                 // Power Surge (+ shrine ledge)
    [496.1,0,8.9,{loot:'water'}],[496.1,0,-17.9]],                              // Wisp Hollow
  clockrealm:[[1192.5,0,22.5],[1207.5,0,22.6],[1192.6,0,37.6,{size:'small'}],[1196.8,0,.8,{size:'small'}],[1203.2,0,-1.8,{size:'small'}]]};
function freeAt(x,y,z,s){const h=s/2;if(M.groundBelow(x,y+.6,z)<y-.6&&!all.some(o=>Math.abs(o.x-x)<o.s/2&&Math.abs(o.z-z)<o.s/2&&Math.abs(o.hy+o.s-y)<.1))return false; // needs a floor (or a crate of the stack below)
  for(const c of M.colliders){if(c.woodCrate)continue;if(c.max.x<=x-h||c.min.x>=x+h||c.max.z<=z-h||c.min.z>=z+h||c.max.y<=y+.05||c.min.y>=y+s)continue;return false;}
  for(const o of all)if(Math.abs(o.x-x)<(o.s+s)/2&&Math.abs(o.z-z)<(o.s+s)/2&&o.hy<y+s-.05&&o.hy+o.s>y+.05)return false;return true;}
function placeAll(){if(placeAll.done)return;placeAll.done=true;let n=0;
  for(const k in PLACE)for(const [x,y,z,o] of PLACE[k]){const s=SIZES[o&&o.size]||1,g=M.groundBelow(x,y+.6,z),yy=g>y-.6?g:y;
    if(!freeAt(x,yy,z,s)){console.info('woodCrates: skipped',k,x,y,z);continue;}addWoodCrate(x,y,z,Object.assign({region:k},o||{}));n++;}
  for(const k in regs){settle(regs[k]);rebuild(regs[k]);}
  // tutorial hint sign beside the first crate (off Rick's path)
  const n0=M.scene.children.length;M.makeSign(9.6,0,16.9,0,'WOODEN CRATES',['WOODEN CRATES — they are wood, so your mind-lift will not budge them.','PUNCH them to smash them open (big ones take two whacks), or hit them with thrown metal.','Inside: bolts, and sometimes a water bottle to cool you down!']);
  for(const o of M.scene.children.slice(n0))if(M.regions.tutorial.objects.indexOf(o)<0){M.regions.tutorial.objects.push(o);if(M.currentRegion!=='tutorial'){o.userData._rv=o.visible;o.visible=false;}}
  placeAll.count=n;}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',placeAll);else setTimeout(placeAll,0);
M.onTick(()=>{if(!placeAll.done)placeAll();});
