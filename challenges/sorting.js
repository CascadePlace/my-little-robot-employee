// ================= SIDE MISSION: LOST & FOUND POST (Afterlight, south-west of the plaza) =================
// Postmaster Fizz runs the spirit post office. Lost spirit-lanterns tumble out of a celestial
// chute; lift them (telekinesis) and throw or float them into the matching coloured mailbox.
// Zone x 560..590, z 43..73; the entrance (north side, z=43) faces the plaza.
const G=window.MLRE;const {THREE,V3,mat,mesh,box,boxGeo,props,addProp,setGlow,PROPNAME,addPickup,makeSign,makeHuman,tk,toast,tone,noise,sparks,puff,makeCanvas,rand,clamp,T}=G;
const RG=G.regions.afterlight,R=RG.root,scene=G.scene;
const c=G.registerChallenge({id:'sorting',name:'Lost & Found Post',where:'south-west of the plaza',region:'afterlight',kind:'side'});
const Y=0,GOAL=10,TIME=70,PENALTY=5,MAXLIVE=3;
const ZX1=560,ZX2=590,ZZ1=43,ZZ2=73;
const COLS=[
  {key:'red',name:'WISHES',one:'WISH',hex:0xe8384f,css:'#e8384f',dk:'#6e1022',x1:577.1,x2:580.9},
  {key:'blue',name:'DREAMS',one:'DREAM',hex:0x3f8cff,css:'#3f8cff',dk:'#123c78',x1:573.1,x2:576.9},
  {key:'gold',name:'MEMORIES',one:'MEMORY',hex:0xf2c230,css:'#f2c230',dk:'#6e5208',x1:569.1,x2:572.9}];
const BZ=69.6,BACK=72; // mailboxes run from this front lip back to the post office wall (z=72)
const CHUTE=new V3(563.4,Y+2.2,57);
const sRGB=t=>{t.colorSpace=THREE.SRGBColorSpace;return t;};
function canvasMat(cv,o={}){const t=sRGB(new THREE.CanvasTexture(cv));return {t,m:mat({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:o.e??.45,roughness:.7})};}
function rbox(x1,y1,z1,x2,y2,z2,m,o={}){if(o.collide!==false)box(x1,y1,z1,x2,y2,z2,null);if(!m)return null;const k=mesh(boxGeo(x2-x1,y2-y1,z2-z1,o.tile??2),m,o.cast??true);k.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);R.add(k);return k;}
const glowSprite=(col,s,op=.6)=>{const g=new THREE.Sprite(new THREE.SpriteMaterial({map:T.glow,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:op}));g.scale.setScalar(s);return g;};
const addM=col=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});

// ---- the post office facade (back wall) with a starry arch ----
const wallM=mat({color:0x251a52,roughness:.55,metalness:.2,emissive:0x1a0f45,emissiveIntensity:.5});
const brassM=mat({color:0xd9a441,metalness:.9,roughness:.3,emissive:0x3a2400,emissiveIntensity:.4});
const trimM=addM(0xb8a8ff);
rbox(564,Y,BACK,586,Y+3.4,BACK+.6,wallM);             // low wall
rbox(567.5,Y+3.4,BACK,582.5,Y+6.2,BACK+.6,wallM);     // tall middle (board)
for(const x of [564,586,567.5,582.5]){rbox(x-.15,Y,BACK-.12,x+.15,Y+(x===564||x===586?3.6:6.4),BACK,brassM,{collide:false});}
{const t=new THREE.Mesh(new THREE.BoxGeometry(22,.05,.06),trimM);t.position.set(575,Y+3.42,BACK-.04);R.add(t);
  const t2=new THREE.Mesh(new THREE.BoxGeometry(15,.05,.06),trimM);t2.position.set(575,Y+6.22,BACK-.04);R.add(t2);}
// title plate on top of the facade
{const tc=makeCanvas(1024,128),tg=tc.getContext('2d');const gr=tg.createLinearGradient(0,0,1024,0);gr.addColorStop(0,'#2a1d6a');gr.addColorStop(.5,'#4b2fa3');gr.addColorStop(1,'#2a1d6a');tg.fillStyle=gr;tg.fillRect(0,0,1024,128);
  tg.strokeStyle='#ffd36a';tg.lineWidth=8;tg.strokeRect(5,5,1014,118);tg.fillStyle='#fff';tg.font='bold 76px Trebuchet MS, sans-serif';tg.textAlign='center';tg.textBaseline='middle';tg.shadowColor='#9ff0ff';tg.shadowBlur=18;tg.fillText('✉ LOST & FOUND POST ✉',512,68);
  const t=sRGB(new THREE.CanvasTexture(tc));const pl=mesh(new THREE.PlaneGeometry(9,1.12),new THREE.MeshBasicMaterial({map:t,toneMapped:false}),false);pl.position.set(575,Y+6.95,BACK+.31);pl.rotation.y=Math.PI;R.add(pl);
  const pb=mesh(new THREE.BoxGeometry(9.3,1.3,.3),wallM,false);pb.position.set(575,Y+6.95,BACK+.47);R.add(pb);}
for(const x of [566,584]){const s=glowSprite(0xffd890,1.1,.8);s.position.set(x,Y+3.95,BACK-.1);R.add(s);}

// ---- three spirit mailboxes ----
for(const b of COLS){
  const m=mat({color:b.hex,roughness:.45,metalness:.35,emissive:b.hex,emissiveIntensity:.18});b.mat=m;
  rbox(b.x1,Y,BZ-.15,b.x2,Y+.85,BZ,m);                                   // front lip
  const rim=new THREE.Mesh(new THREE.BoxGeometry(b.x2-b.x1,.04,.2),addM(b.hex));rim.position.set((b.x1+b.x2)/2,Y+.87,BZ-.075);R.add(rim);
  const fl=mesh(new THREE.PlaneGeometry(b.x2-b.x1,BACK-BZ),new THREE.MeshBasicMaterial({color:b.hex,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}),false);fl.rotation.x=-Math.PI/2;fl.position.set((b.x1+b.x2)/2,Y+.015,(BZ+BACK)/2);R.add(fl);
  // label on the lip
  const lc=makeCanvas(512,96),lg=lc.getContext('2d');lg.fillStyle=b.dk;lg.fillRect(0,0,512,96);lg.fillStyle='#fff';lg.font='bold 64px Trebuchet MS, sans-serif';lg.textAlign='center';lg.textBaseline='middle';lg.fillText(b.name,256,52);
  const lab=mesh(new THREE.PlaneGeometry(2.6,.48),canvasMat(lc,{e:.5}).m,false);lab.position.set((b.x1+b.x2)/2,Y+.47,BZ-.155);lab.rotation.y=Math.PI;R.add(lab);
  // big mailbox panel on the wall: arched top, letter slot, colour word
  const pc=makeCanvas(512,320),pg=pc.getContext('2d');const dark=b.key==='gold'?'#3a2a00':'#fff';
  pg.fillStyle='#120c33';pg.fillRect(0,0,512,320);pg.fillStyle=b.css;pg.beginPath();pg.moveTo(16,320);pg.lineTo(16,120);pg.arc(256,120,240,Math.PI,0);pg.lineTo(496,320);pg.closePath();pg.fill();
  pg.strokeStyle='#ffd36a';pg.lineWidth=10;pg.stroke();pg.fillStyle='#120c33';pg.fillRect(156,70,200,22);pg.strokeStyle='#ffd36a';pg.lineWidth=4;pg.strokeRect(156,70,200,22);
  pg.fillStyle=dark;pg.textAlign='center';pg.textBaseline='middle';pg.font='bold 46px Trebuchet MS, sans-serif';pg.fillText(b.key.toUpperCase()+':',256,150);pg.font='bold 74px Trebuchet MS, sans-serif';pg.fillText(b.name,256,230);
  const pnl=mesh(new THREE.PlaneGeometry(3.4,2.12),canvasMat(pc,{e:b.key==='gold'?.25:.45}).m,false);pnl.position.set((b.x1+b.x2)/2,Y+2.15,BACK-.02);pnl.rotation.y=Math.PI;R.add(pnl);
  // a little spirit-lantern marker bobbing over the mailbox
  const ar=new THREE.Group();const cone=mesh(new THREE.ConeGeometry(.28,.5,4),m,false);cone.rotation.x=Math.PI;ar.add(cone);const gl=glowSprite(b.hex,1.1,.7);gl.position.y=.25;ar.add(gl);ar.position.set((b.x1+b.x2)/2,Y+1.25,BACK-.6);R.add(ar);b.arrow=ar;
}
for(const x of [572.9,576.9])rbox(x,Y,BZ-.15,x+.2,Y+1.05,BACK,brassM);   // dividers
rbox(568.9,Y,BZ-.15,569.1,Y+1.05,BACK,brassM);rbox(580.9,Y,BZ-.15,581.1,Y+1.05,BACK,brassM);  // end walls

// ---- countdown board (canvas texture, redrawn ~4x/s when the text changes) ----
const bc=makeCanvas(512,200),bg=bc.getContext('2d');const BM=canvasMat(bc,{e:.6});
const board=mesh(new THREE.PlaneGeometry(4.6,1.8),BM.m,false);board.position.set(575,Y+4.75,BACK-.08);board.rotation.y=Math.PI;R.add(board);
const frame=mesh(new THREE.BoxGeometry(4.8,2,.08),brassM,false);frame.position.set(575,Y+4.75,BACK-.02);R.add(frame);
let boardKey='';
function drawBoard(big,sub,col='#ffd36a'){const k=big+'|'+sub+'|'+col;if(k===boardKey)return;boardKey=k;
  const gr=bg.createLinearGradient(0,0,0,200);gr.addColorStop(0,'#1c1450');gr.addColorStop(1,'#0c0826');bg.fillStyle=gr;bg.fillRect(0,0,512,200);bg.strokeStyle='#ffd36a';bg.lineWidth=8;bg.strokeRect(6,6,500,188);
  bg.textAlign='center';bg.textBaseline='middle';bg.fillStyle='#a8b8ff';bg.font='bold 26px Trebuchet MS, sans-serif';bg.fillText('LOST & FOUND POST',256,34);
  bg.fillStyle=col;bg.font='bold 78px Courier New, monospace';bg.fillText(big,256,102);
  bg.fillStyle='#fff';bg.font='bold 30px Trebuchet MS, sans-serif';bg.fillText(sub,256,163);BM.t.needsUpdate=true;}

// ---- the celestial chute: a floating ring of starlight on the west side ----
const ringG=new THREE.Group();ringG.position.copy(CHUTE);ringG.position.x-=.2;R.add(ringG);
const ring=mesh(new THREE.TorusGeometry(1.15,.12,8,40),brassM,false);ring.rotation.y=Math.PI/2;ringG.add(ring);
const ringGlow=new THREE.Mesh(new THREE.TorusGeometry(1.15,.05,6,40),addM(0x9ff0ff));ringGlow.rotation.y=Math.PI/2;ringGlow.position.x=.1;ringG.add(ringGlow);
const swirlT=sRGB(new THREE.CanvasTexture((()=>{const cv=makeCanvas(256,256),g=cv.getContext('2d');const gr=g.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.25,'rgba(160,220,255,.8)');gr.addColorStop(.7,'rgba(110,70,230,.55)');gr.addColorStop(1,'rgba(40,20,120,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;for(let a=0;a<4;a++){g.beginPath();for(let t=0;t<1;t+=.02){const r=t*120,th=a*Math.PI/2+t*5;g.lineTo(128+Math.cos(th)*r,128+Math.sin(th)*r);}g.stroke();}
  for(let i=0;i<40;i++){g.fillStyle='#fff';g.fillRect(rand(40,216),rand(40,216),2,2);}return cv;})()));
const swirl=new THREE.Mesh(new THREE.CircleGeometry(1.1,32),new THREE.MeshBasicMaterial({map:swirlT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));swirl.rotation.y=Math.PI/2;ringG.add(swirl);
const chuteGlow=glowSprite(0x8fb8ff,3.2,.45);ringG.add(chuteGlow);
rbox(562.1,Y,56.75,562.5,Y+1.05,57.25,brassM);   // a brass stand under the ring
const pad=mesh(new THREE.CircleGeometry(1.9,32),new THREE.MeshBasicMaterial({color:0x6a5cff,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}),false);pad.rotation.x=-Math.PI/2;pad.position.set(565.6,Y+.012,57);R.add(pad);
const cc=makeCanvas(256,64),cg=cc.getContext('2d');cg.fillStyle='#1c1450';cg.fillRect(0,0,256,64);cg.fillStyle='#ffd36a';cg.font='bold 30px Trebuchet MS, sans-serif';cg.textAlign='center';cg.textBaseline='middle';cg.fillText('CELESTIAL CHUTE',128,34);
const cl=mesh(new THREE.PlaneGeometry(2,.5),canvasMat(cc).m,false);cl.rotation.y=Math.PI/2;cl.position.set(CHUTE.x-.1,CHUTE.y+1.65,CHUTE.z);R.add(cl);

// ---- lost spirit-lanterns (a small recycled pool of liftable props) ----
PROPNAME.parcel='lost spirit-lantern';
const PTEX=COLS.map(b=>{const t=makeCanvas(256,128),g=t.getContext('2d');g.fillStyle=b.css;g.fillRect(0,0,256,128);
  g.fillStyle='rgba(255,255,255,.22)';for(let x=0;x<256;x+=32)g.fillRect(x,0,6,128);
  g.fillStyle='rgba(255,255,255,.88)';g.fillRect(48,40,160,48);g.strokeStyle=b.dk;g.lineWidth=4;g.strokeRect(48,40,160,48);g.fillStyle=b.dk;g.font='bold 30px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.one,128,66);
  return sRGB(new THREE.CanvasTexture(t));});
const lanBody=new THREE.CylinderGeometry(.38,.34,.66,16),lanCap=new THREE.CylinderGeometry(.22,.4,.12,16),lanBot=new THREE.CylinderGeometry(.36,.26,.1,16),lanHandle=new THREE.TorusGeometry(.13,.025,6,16,Math.PI);
const pool=[];
for(let i=0;i<MAXLIVE+2;i++){const p=addProp('crate',CHUTE.x,-40,CHUTE.z);scene.remove(p.obj);p.type='parcel';
  const m=mat({map:PTEX[0],roughness:.55,metalness:.05});const g=new THREE.Group();
  const body=mesh(lanBody,m);g.add(body);const cap=mesh(lanCap,brassM,false);cap.position.y=.39;g.add(cap);const bot=mesh(lanBot,brassM,false);bot.position.y=-.38;g.add(bot);
  const hd=mesh(lanHandle,brassM,false);hd.position.y=.45;g.add(hd);const gl=glowSprite(0xffffff,1.5,.5);g.add(gl);
  R.add(g);p.obj=g;p.mats=[m];p.glow=gl;
  p.home.copy(CHUTE);p.dead=true;p.obj.visible=false;p.parcel=true;pool.push(p);}
// ---- decoration: floating spirit-lanterns overhead, crystals at the facade corners, motes round the chute ----
const deco=[],decoM=COLS.map((b,i)=>mat({map:PTEX[i],roughness:.6,metalness:.05,emissive:0xffffff,emissiveMap:PTEX[i],emissiveIntensity:.35}));
for(let i=0;i<7;i++){const g=new THREE.Group(),k=i%3;g.add(mesh(lanBody,decoM[k],false));const cp=mesh(lanCap,brassM,false);cp.position.y=.39;g.add(cp);const bt=mesh(lanBot,brassM,false);bt.position.y=-.38;g.add(bt);g.add(glowSprite(COLS[k].hex,1.6,.45));
  g.position.set(566+i*3,rand(4.2,5.6),rand(59,67));g.scale.setScalar(.7);g.userData.y=g.position.y;R.add(g);deco.push(g);}
const cryGeo=new THREE.OctahedronGeometry(1,0),cryM=mat({color:0x8f7bff,emissive:0x6a4cff,emissiveIntensity:.8,roughness:.15,metalness:.1,flatShading:true});
for(const [x,z,sc] of [[562.6,71,1],[561.6,69.6,.6],[587.4,71,1.1],[588.4,69.2,.55]]){const m=mesh(cryGeo,cryM);m.scale.set(sc*.55,sc*1.5,sc*.55);m.position.set(x,sc*1.2,z);m.rotation.y=rand(0,6);R.add(m);box(x-sc*.4,0,z-sc*.4,x+sc*.4,sc*2.2,z+sc*.4,null);}
{const n=50,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rand(0,6.28),r=rand(.4,2.6);pos[i*3]=CHUTE.x+rand(-.3,1.5);pos[i*3+1]=CHUTE.y+Math.sin(a)*r;pos[i*3+2]=CHUTE.z+Math.cos(a)*r;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var motes=new THREE.Points(geo,new THREE.PointsMaterial({map:T.glow,color:0xcfe0ff,size:.18,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));R.add(motes);}
const S=c._S={running:false,t:TIME,sorted:0,fails:0,best:0,spawnT:0,lastCol:-1,streak:0,uiT:0,lastBeep:99,conf:0,bins:0};
function live(){let n=0;for(const p of pool)if(!p.dead)n++;return n;}
function spawn(){const p=pool.find(q=>q.dead);if(!p)return;
  let col=Math.floor(Math.random()*3);if(col===S.lastCol){if(++S.streak>=2){col=(col+1+Math.floor(Math.random()*2))%3;S.streak=0;}}else S.streak=0;S.lastCol=col;
  p.col=col;p.mats[0].map=PTEX[col];p.glow.material.color.setHex(COLS[col].hex);setGlow(p,0,0);p.dead=false;p.obj.visible=true;p.held=false;p.thrown=false;p.sleep=false;p.sleepT=0;p.expire=false;
  p.pos.set(CHUTE.x+.2,CHUTE.y-.45,CHUTE.z+rand(-.4,.4));p.vel.set(rand(2.4,3.6),1.4,rand(-1,1));p.spin.set(0,rand(-2,2),0);p.obj.rotation.set(0,rand(0,6),0);
  p.box.min.set(p.pos.x-p.r,p.pos.y,p.pos.z-p.r);p.box.max.set(p.pos.x+p.r,p.pos.y+p.h,p.pos.z+p.r);p.obj.position.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);
  sparks(_c.set(CHUTE.x+.3,CHUTE.y,p.pos.z),10,0x9ff0ff,3);tone(880,.12,'sine',.05,1320);tone(1320,.15,'sine',.03,null,.06);}
const _c=new V3();
function vanish(p,color=0xb8c8ff){if(p.dead)return;_c.set(p.pos.x,p.pos.y+p.h/2,p.pos.z);puff(_c,10,color,.9);p.dead=true;p.obj.visible=false;p.held=false;p.thrown=false;p.vel.set(0,0,0);setGlow(p,0,0);
  if(tk.obj===p&&tk.state==='holding'){tk.obj=null;tk.state='idle';}}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
function startShift(){if(c.state==='done'||S.running)return;
  c.start();S.running=true;S.t=TIME;S.sorted=0;S.spawnT=.3;S.lastBeep=99;boardKey='';
  toast(`Sort ${GOAL} lost lanterns in ${TIME} seconds! Red, blue, gold — match the mailboxes!`,'');tone(523,.12,'square',.06);tone(784,.2,'square',.06,null,.12);}
function endShift(win,quiet){S.running=false;
  for(const p of pool){if(tk.obj===p&&tk.state==='charging')p.expire=true;else vanish(p);}
  if(win){c.complete(`${S.sorted} lanterns sorted with ${fmt(S.t)} to spare!`);S.conf=1.8;
    const pp=G.player.pos,rx=clamp(pp.x,ZX1+2,ZX2-2),rz=clamp(pp.z,ZZ1+2,BZ-1.5);   // shower the rewards around Boltley (kept in the zone)
    for(let i=0;i<8;i++)addPickup('bolt',rx,Y+1.5,rz,new V3(rand(-2.5,2.5),rand(4,6),rand(-2.5,2.5)));
    addPickup('chip',rx,Y,rz+1.2);toast('Postmaster Fizz tipped you: bolts and a GOLDEN CHIP!','good');}
  else{S.fails++;S.best=Math.max(S.best,S.sorted);c.reset();c.setProgress(`best ${S.best}/${GOAL} · talk to Fizz`);
    if(quiet)return;
    toast(`SHIFT OVER! ${S.sorted}/${GOAL} sorted. Talk to Postmaster Fizz to try again.`,'warn');tone(392,.25,'square',.07);tone(262,.45,'square',.07,null,.25);}}

// ---- the postmaster ----
const INTRO=["Ahoy, Boltley! I'm Postmaster Fizz, and this is the Lost & Found Post. Everything anyone ever lost ends up here eventually. Socks. Keys. Wishes.",
  "Lost spirit-lanterns tumble out of that celestial chute. RED ones are WISHES, BLUE ones are DREAMS, GOLD ones are MEMORIES.",
  "RIGHT-CLICK to lift a lantern with your magnet-brain. Throw it at the matching mailbox, or float it over the mailbox and press Q to drop it.",
  `Sort ${GOAL} lanterns in ${TIME} seconds. Wrong mailbox? That costs you ${PENALTY} seconds — and somebody gets the wrong dream tonight.`,
  "Ready? Your shift starts... NOW!"];
const fizz=makeHuman(583.5,Y,50.5,-2.4,{name:'Postmaster Fizz',skin:0xc9d4ff,shirt:0x3a5fd0,pants:0x1e2550,hat:0xf2c230,mustache:true,
  lines:()=>{
    if(c.state==='done')return["You sorted like a shooting star, Boltley! Every wish found its way, every dream is tucked in...","...and the memories? Remembered, happily. Best shift since the moon was new."];
    if(S.running)return[`No time for chit-chat! ${GOAL-S.sorted} to go! Red = WISHES, blue = DREAMS, gold = MEMORIES!`];
    if(S.fails)return[`Ooh, ${S.best}/${GOAL}. The lanterns won. This time.`,"Tip: stand in front of the mailboxes and throw with a short tap — or float a lantern over the mailbox and press Q to drop it.","Clock's reset. Go go GO!"];
    return INTRO;},
  onEnd:()=>startShift()});
RG.objects.push(fizz.g);
makeSign(571,Y,47.6,Math.PI,'SIDE MISSION: LOST & FOUND POST',["SIDE MISSION: LOST & FOUND POST.",
  `Talk to Postmaster Fizz to start a shift. Sort ${GOAL} lost spirit-lanterns into the matching coloured mailboxes before the clock runs out!`,"Red = WISHES. Blue = DREAMS. Gold = MEMORIES. Please do not post the postmaster."],'#3a2a8a');
RG.objects.push(scene.children[scene.children.length-1]);

// ---- per-frame logic ----
const CONF=[0xff4060,0x40a0ff,0xffd040,0x9ff0ff];
const WRONG=["That's a {a}, not a {b}!","Nope! {a}s don't go with the {b}s!","A {a} in the {b} box?! Somebody's going to have a VERY strange night!"];
G.onTick(dt=>{
  if(G.currentRegion!=='afterlight'){if(S.running)endShift(false,true);return;}
  const tm=G.time;
  for(const b of COLS)b.arrow.position.y=Y+1.25+Math.sin(tm*4+b.x1)*.1;
  swirl.rotation.x-=dt*1.6;for(let i=0;i<deco.length;i++){const d=deco[i];d.position.y=d.userData.y+Math.sin(tm*1.1+i)*.25;d.rotation.y+=dt*.4;}motes.position.y=Math.sin(tm*.8)*.12;chuteGlow.material.opacity=.35+Math.sin(tm*2.3)*.1+(S.running?.15:0);
  if(S.conf>0){S.conf-=dt;for(let i=0;i<4;i++)sparks(_c.set(rand(569.5,580.5),Y+rand(2.5,5),rand(58,69)),2,CONF[i],5);}
  for(const p of pool){if(p.dead)continue;
    if(p.expire){if(!(tk.obj===p&&tk.state==='charging'))vanish(p);continue;}
    p.glow.material.opacity=.4+Math.sin(tm*5+p.col)*.12;
    if(p.held)continue;
    if(p.pos.y<Y-1||p.pos.x<ZX1-.5||p.pos.x>ZX2+.5||p.pos.z<ZZ1-.5||p.pos.z>ZZ2+.5||(p.sleep&&p.pos.y>Y+3)){vanish(p);if(S.running)toast('Lantern drifted off! The chute sends another one.','warn');continue;}
    if(p.pos.z>BZ-.05&&p.pos.z<BACK&&p.pos.y<Y+1.5){const bi=COLS.findIndex(b=>p.pos.x>b.x1+.05&&p.pos.x<b.x2-.05);if(bi<0)continue;
      const b=COLS[bi];
      if(!S.running){vanish(p);continue;}
      if(bi===p.col){S.sorted++;vanish(p,b.hex);_c.set(p.pos.x,Y+1,p.pos.z);sparks(_c,14,b.hex,5);tone(880,.1,'sine',.06);tone(1320,.18,'sine',.05,null,.07);tone(1760,.2,'sine',.03,null,.14);
        if(S.sorted>=GOAL){endShift(true);break;}
        if(S.sorted===GOAL-3)toast('3 more! Keep it up!','good');}
      else{S.t-=PENALTY;vanish(p,0x555566);tone(200,.3,'sawtooth',.08,90);G.shake=Math.max(G.shake,.15);
        toast(WRONG[Math.floor(Math.random()*WRONG.length)].replace('{a}',COLS[p.col].one).replace('{b}',b.one)+` (-${PENALTY}s)`,'warn');}}
  }
  if(S.running){
    S.t-=dt;
    const s=Math.ceil(S.t);if(s<=10&&s>0&&s<S.lastBeep){S.lastBeep=s;tone(s<=3?1175:880,.06,'square',.05);}
    S.spawnT-=dt;if(S.spawnT<=0&&live()<MAXLIVE&&live()+S.sorted<GOAL){spawn();S.spawnT=.9;}
    if(S.t<=0){S.t=0;endShift(false);}
  }
  S.uiT-=dt;if(S.uiT<=0){S.uiT=.25;
    if(S.running){c.setProgress(`${S.sorted}/${GOAL} · ${fmt(S.t)}`);drawBoard(fmt(S.t),`SORTED ${S.sorted} / ${GOAL}`,S.t<=10?'#ff5a6a':'#ffd36a');}
    else if(c.state==='done')drawBoard('DONE!','ALL LANTERNS HOME ★','#7dffb0');
    else drawBoard(S.fails?'TIME UP':'READY',S.fails?'TALK TO FIZZ TO RETRY':'TALK TO POSTMASTER FIZZ',S.fails?'#ff5a6a':'#ffd36a');}
});
G.sorting={c,S,pool,COLS,fizz,startShift,BZ};
if(c.state==='done')drawBoard('DONE!','ALL LANTERNS HOME ★','#7dffb0');else drawBoard('READY','TALK TO POSTMASTER FIZZ');
