// ================= SIDE MISSION (Afterlight): WISP WRANGLER — Wisp Hollow =================
// Zone x 495..525, z -20..10 (entrance on the east side, facing the plaza). Old Lamplighter Lumen's
// eight wisps (shy little spirit lights) escaped from the Hollow Lantern in the middle of the glade.
// Wisps flee from Boltley, but they LOVE metal: lift the brass lantern (right-click) and stand still
// (or sneak with C) near a wisp and it drifts into the lantern. The lantern holds 3 wisps; carry it to
// the Hollow Lantern to let them home. 3 roam the glade, 3 hide in glowbushes (punch them), 2 perch
// on high branches (stack the moonstone crates to reach them).
const G=window.MLRE;
const {THREE,V3,M,T,mat,mesh,box,props,player,tk,toast,sfx,tone,noise,sparks,puff,shockwave,rand,lerp,clamp,makeSign,makeHuman,addPickup}=G;
const RG=G.regions.afterlight,root=RG.root,here=()=>G.currentRegion==='afterlight';
const c=G.registerChallenge({id:'wisps',name:'Wisp Wrangler',where:'Wisp Hollow',region:'afterlight',kind:'side'});
const DONE=c.state==='done';
G.PROPNAME.lantern='brass lantern';
const BX1=497,BX2=521,BZ1=-18.5,BZ2=8.5; // where wisps may roam (inside the zone x 495..525, z -20..10)
const HL=new V3(508,0,-5);               // the Hollow Lantern
const CAP=3,LURE=6,GRAB=1.25,SPOOK=3.2;
const add=o=>{root.add(o);return o;};
function rb(x1,y1,z1,x2,y2,z2,m,o){const b=box(x1,y1,z1,x2,y2,z2,m,o);if(b.mesh)root.add(b.mesh);return b;}
function sign(x,y,z,rot,title,lines,bg){makeSign(x,y,z,rot,title,lines,bg);const sc=G.scene.children;root.add(sc[sc.length-1]);}
const glow=(color,s,op=.7)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:T.glow,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:op}));sp.scale.setScalar(s);return sp;};

// ---------- materials ----------
const stoneM=mat({color:0x2b2552,roughness:.85,metalness:.1});
const brassM=mat({color:0xd6a64e,metalness:.55,roughness:.4,emissive:0x3a2508,emissiveIntensity:.6});
const barkM=mat({color:0x3a2a4a,roughness:.9});
const leafM=new THREE.MeshStandardMaterial({color:0x2f5a6a,emissive:0x1a8a8a,emissiveIntensity:.35,roughness:.8,flatShading:true});
const bushM=new THREE.MeshStandardMaterial({color:0x2a5a58,emissive:0x16a090,emissiveIntensity:.3,roughness:.8,flatShading:true});
const flowerM=new THREE.MeshStandardMaterial({color:0xffb8f0,emissive:0xff70d0,emissiveIntensity:.25,roughness:.5});
const stemM=mat({color:0x2a5040,roughness:.9});
const hlGlassM=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffc860,emissiveIntensity:.08,transparent:true,opacity:.5,roughness:.1,depthWrite:false});

// wisp face texture: soft glow with two little eyes (tinted per wisp by the sprite colour)
const wispTex=(()=>{const cv=G.makeCanvas(128,128),g=cv.getContext('2d');const gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.32,'rgba(255,255,255,.95)');gr.addColorStop(.5,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);g.fillStyle='#1a1030';for(const x of [52,76]){g.beginPath();g.ellipse(x,62,5,8,0,0,7);g.fill();}
  g.strokeStyle='#1a1030';g.lineWidth=3;g.beginPath();g.arc(64,72,6,.2,Math.PI-.2);g.stroke();
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const WCOL=[0x9fe8ff,0xffb0e8,0xfff09a,0xa8ffc8,0xc8b0ff,0x9fe8ff,0xffb0e8,0xfff09a];

// ---------- the Hollow Lantern (glade centre) ----------
rb(506.6,0,-6.4,509.4,.4,-3.6,stoneM);
rb(507.1,.4,-5.9,508.9,.75,-4.1,brassM);
rb(507.15,.75,-5.85,508.85,2.6,-4.15,null);
{const gl=add(new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,1.85,6,1,true),hlGlassM));gl.position.set(508,1.68,-5);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;const b=add(mesh(new THREE.BoxGeometry(.09,1.9,.09),brassM,false));b.position.set(508+Math.cos(a)*.8,1.68,-5+Math.sin(a)*.8);}
 const roof=add(mesh(new THREE.ConeGeometry(1.2,.8,6),brassM));roof.position.set(508,3.0,-5);
 const ring=add(mesh(new THREE.TorusGeometry(.28,.06,8,16),brassM,false));ring.position.set(508,3.6,-5);}
const hlGlow=add(glow(0xffd890,2.2,.15));hlGlow.position.set(508,1.7,-5);
const hlCore=add(new THREE.Mesh(new THREE.SphereGeometry(.3,12,8),new THREE.MeshBasicMaterial({color:0xffe6a8})));hlCore.position.set(508,1.7,-5);hlCore.visible=false;
function coreSize(n){hlCore.visible=n>0;hlCore.scale.setScalar(.5+n*.12);}
sign(519.5,0,-9,Math.PI/2,'WISP HOLLOW',['WISP HOLLOW — home of the Hollow Lantern. Currently: hollow.','Eight shy wisps escaped! They run from robots... but they LOVE shiny metal.','Lift the brass lantern (right-click), then STAND STILL (or sneak with C) near a wisp. It will float right in.','Carry the lantern to the Hollow Lantern in the middle to bring them home. Ask Old Lamplighter Lumen for help.'],'#1f3a5a');

// ---------- glade decor: trees, flowers, mist ----------
const TREES=[{x:500,z:-9,nest:new V3(502.6,6.0,-9.4)},{x:514,z:-12,nest:new V3(511.4,6.0,-11.6)}];
const leafG=new THREE.IcosahedronGeometry(1,0);
for(const tr of TREES){
  rb(tr.x-.5,0,tr.z-.5,tr.x+.5,8.5,tr.z+.5,null);
  const tk1=add(mesh(new THREE.CylinderGeometry(.35,.6,8.5,8),barkM));tk1.position.set(tr.x,4.25,tr.z);
  for(const [dx,dy,dz,s] of [[0,8.6,0,2],[1.2,7.8,.8,1.4],[-1.2,8,-.6,1.5],[.3,9.4,-.4,1.3]]){const l=add(mesh(leafG,leafM));l.position.set(tr.x+dx,dy,tr.z+dz);l.scale.setScalar(s);}
  // the branch out to the nest (decor only, no collider)
  const n=tr.nest,dx=n.x-tr.x,dz=n.z-tr.z,len=Math.hypot(dx,dz);
  const br=add(mesh(new THREE.CylinderGeometry(.1,.2,len,6),barkM));br.position.set(tr.x+dx/2,n.y-.35,tr.z+dz/2);br.rotation.order='YXZ';br.rotation.y=Math.atan2(dx,dz);br.rotation.x=Math.PI/2;
  const nest=add(mesh(new THREE.TorusGeometry(.35,.12,6,12),barkM));nest.rotation.x=Math.PI/2;nest.position.set(n.x,n.y-.42,n.z);
}
// a mossy stump under each nest: drop a crate on it to make a step high enough
const stumpM=mat({color:0x4a3a5a,roughness:.9}),mossM=new THREE.MeshStandardMaterial({color:0x3a7a6a,emissive:0x1a8a7a,emissiveIntensity:.4,roughness:.9});
const STUMPS=[[502.9,-10.2,505.3,-8.6],[508.7,-12.4,511.1,-10.8]];
for(const [x1,z1,x2,z2] of STUMPS){rb(x1,0,z1,x2,.9,z2,stumpM);rb(x1-.02,.9,z1-.02,x2+.02,.96,z2+.02,mossM,{collide:false,cast:false});}
sign(506.2,0,-8,Math.PI/2,'HIGH BRANCHES',['Two wisps are napping way up in the branches. Too high to reach with the lantern from the ground — or even from the stumps!','Lift a moonstone crate (right-click) and drop it on top of the stump (Q). Then jump onto the stump, and onto the crate (SPACE).','Up there, lift the lantern and LOOK UP at the nest: the lantern goes up too.'],'#1f3a5a');
const flowerG=new THREE.SphereGeometry(.12,8,6),stemG=new THREE.CylinderGeometry(.02,.02,.4,4);
for(let i=0;i<26;i++){const a=i*2.4,r=3+((i*37)%17)*.55;const x=508+Math.cos(a)*r*1.2,z=-5+Math.sin(a)*r;if(x<BX1||x>BX2-2||z<BZ1||z>BZ2)continue;
  const s=add(new THREE.Mesh(stemG,stemM));s.position.set(x,.2,z);const f=add(new THREE.Mesh(flowerG,flowerM));f.position.set(x,.42,z);}
const mist=[];for(let i=0;i<9;i++){const m=add(new THREE.Sprite(new THREE.SpriteMaterial({map:T.smoke,color:0xb8a0ff,transparent:true,opacity:.14,depthWrite:false})));
  m.scale.set(7,2.2,1);m.position.set(rand(BX1+2,BX2-4),.7,rand(BZ1+2,BZ2-2));mist.push({m,ph:rand(0,6),x:m.position.x,z:m.position.z});}

// ---------- glowbushes (punch them: some hide a wisp) ----------
const BUSH=[[498.5,-2],[503.5,6.5],[514,7],[516,-16],[505,-17],[499,4.5]];
const bushG=new THREE.IcosahedronGeometry(.6,0);
const bushes=BUSH.map(([x,z],i)=>{const g=add(new THREE.Group());g.position.set(x,0,z);
  for(const [dx,dy,dz,s] of [[0,.55,0,1.2],[.55,.4,.2,.85],[-.5,.45,-.15,.9],[.1,.4,-.5,.8]]){const b=mesh(bushG,bushM);b.position.set(dx,dy,dz);b.scale.setScalar(s);g.add(b);}
  rb(x-.75,0,z-.75,x+.75,1.0,z+.75,null);
  return {x,z,g,wisp:null,shake:0,searched:false};});
// pick 3 bushes to hide wisps in
const order=[0,1,2,3,4,5].sort(()=>Math.random()-.5),hideIn=order.slice(0,3);

// ---------- moonstone crates (to stack under the high branches) ----------
const crates=[];
for(const [x,z] of [[504,-6.8],[503.8,-12.2],[501.5,-14.5],[512.5,-8.5],[514,-8],[510.5,-14.2]]){const p=G.addProp('crate',x,0,z);root.add(p.obj);p.mats[0].color.setHex(0xa8c8ff);crates.push(p);}

// ---------- Old Lamplighter Lumen + the brass lantern on its hook ----------
const LUMEN=makeHuman(519,0,-1.5,Math.PI/2,{name:'Old Lamplighter Lumen',skin:0xd8b89a,shirt:0x3a4a7a,pants:0x2a2a40,hat:0x1a1a2a,mustache:true,lines:()=>lumenLines(),onEnd:()=>{if(c.state==='todo'){c.start();prog();}}});
root.add(LUMEN.g);
const HOOK=new V3(517.8,0,-4.6);
rb(518.6,0,-4.75,518.8,2.4,-4.45,brassM);rb(517.9,2.3,-4.65,518.8,2.4,-4.55,brassM,{collide:false});
const lanGeo={base:new THREE.CylinderGeometry(.28,.3,.12,12),glass:new THREE.CylinderGeometry(.22,.22,.42,6,1,true),roof:new THREE.ConeGeometry(.3,.2,6),ring:new THREE.TorusGeometry(.1,.025,6,12)};
const lanGlassM=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffc860,emissiveIntensity:.15,transparent:true,opacity:.55,roughness:.1,depthWrite:false});
const lanM=mat({color:0xd6a64e,metalness:.55,roughness:.4,emissive:0x3a2508,emissiveIntensity:.6});
function lanternMesh(){const g=new THREE.Group();const b=mesh(lanGeo.base,lanM);b.position.y=-.29;g.add(b);g.add(new THREE.Mesh(lanGeo.glass,lanGlassM));
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const k=mesh(new THREE.BoxGeometry(.04,.44,.04),lanM,false);k.position.set(Math.cos(a)*.22,0,Math.sin(a)*.22);g.add(k);}
  const r=mesh(lanGeo.roof,lanM);r.position.y=.31;g.add(r);const ri=mesh(lanGeo.ring,lanM,false);ri.position.y=.45;g.add(ri);
  const sp=glow(0xffd890,1.2,.3);g.add(sp);g.userData.glow=sp;return g;}
const lanObj=add(lanternMesh());
const lantern={type:'lantern',obj:lanObj,mats:[lanM],r:.3,h:.7,pos:HOOK.clone(),vel:new V3(),ext:new V3(),home:HOOK.clone(),grounded:false,wasGrounded:false,groundCol:null,solidProps:true,canStep:false,bounce:.25,held:false,thrown:false,thrownT:0,power:0,sleep:false,sleepT:0,spin:new V3(),dead:false};
lantern.box={min:new V3(),max:new V3(),prop:lantern};lanObj.position.set(HOOK.x,HOOK.y+.35,HOOK.z);props.push(lantern);

// ---------- the wisps ----------
const wispG=new THREE.SphereGeometry(.09,8,6);
const wisps=[];
function makeWisp(i,x,y,z,state){
  const g=add(new THREE.Group());const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:wispTex,color:WCOL[i],transparent:true,depthWrite:false}));sp.scale.setScalar(1);g.add(sp);
  const h=glow(WCOL[i],2.3,.55);g.add(h);const tail=new THREE.Mesh(wispG,new THREE.MeshBasicMaterial({color:WCOL[i]}));tail.position.y=-.3;g.add(tail);
  g.position.set(x,y,z);
  const w={i,g,sp,tail,pos:new V3(x,y,z),vel:new V3(),home:new V3(x,y,z),state,ph:rand(0,6),spook:0,fly:null,slot:0};
  wisps.push(w);return w;
}
const FREE=[[503,1.3,1.5],[512,1.5,3.5],[500.5,1.2,-14]];
let wi=0;
for(const [x,y,z] of FREE)makeWisp(wi++,x,y,z,'free');
for(const b of hideIn){const B=bushes[b];const w=makeWisp(wi++,B.x,.8,B.z,'hidden');w.g.visible=false;B.wisp=w;}
for(const tr of TREES)makeWisp(wi++,tr.nest.x,tr.nest.y,tr.nest.z,'perch');

// ---------- state ----------
let homeN=0,finT=-1,lastSpookToast=-99,lastHighToast=-99,metWisp=false;
const carriedN=()=>wisps.filter(w=>w.state==='caught').length;
function prog(){if(c.state==='active')c.setProgress(`Wisps ${homeN}/8`+(carriedN()?` · lantern ${carriedN()}/${CAP}`:''));}
function giggle(){const f=rand(900,1300);tone(f,.12,'sine',.06,f*1.5);tone(f*1.25,.12,'sine',.05,f*1.9,.1);}
function lanternHeld(){return tk.obj===lantern&&tk.state!=='idle';}
function lanternCenter(o){return o.set(lantern.pos.x,lantern.pos.y+lantern.h/2,lantern.pos.z);}

function lumenLines(){
  if(c.state==='done')return["Ahh, listen to them hum. The Hollow Lantern hasn't glowed like that in a hundred years.","You've got a gentle touch for a robot, Boltley. Gentle, and magnetic. Come back any evening."];
  if(c.state==='todo')return["Oh! A little metal visitor. Evening! I'm Old Lamplighter Lumen. I keep the Hollow Lantern lit.",
    "Well... I DID. All eight of my wisps got spooked and flew off. The Hollow Lantern's gone cold.",
    "Wisps are shy. Run at one and — zip! — it's gone. But they adore shiny metal.",
    "So lift my brass lantern off its hook with your mind (right-click). Then get near a wisp and STAND STILL — or sneak with C. It'll float right in.",
    "The lantern holds three wisps at a time. Carry it to the Hollow Lantern in the middle of the glade and they'll go home.",
    "Three are flitting about the glade. Three are hiding in the glowbushes — give a twinkly bush a punch. And two are napping up in the high branches...",
    "...stack my moonstone crates under the branch and climb up. Off you go!"];
  const out=[`${homeN} of 8 wisps home. The lantern's warming up!`];
  const left=wisps.filter(w=>w.state==='hidden').length,perch=wisps.filter(w=>w.state==='perch').length,free=wisps.filter(w=>w.state==='free'||w.state==='lured').length;
  if(free)out.push(`${free} wisp${free>1?'s are':' is'} flitting about. Hold the lantern up and stand still near them.`);
  if(left)out.push(`${left} still hiding in the glowbushes. Watch for a twinkle, then punch the bush.`);
  if(perch)out.push(`${perch} still up in the high branches. Stack crates under the nest, climb up, and hold the lantern up high.`);
  if(carriedN())out.push(`You've got ${carriedN()} in the lantern — bring them to the Hollow Lantern!`);
  out.push("If my lantern takes a tumble, it hops back onto its hook. Lanterns are clever like that.");
  return out;
}

// ---------- punching bushes ----------
let prevPT=0;
function onPunch(){
  const fx=Math.sin(player.facing),fz=Math.cos(player.facing);
  for(const B of bushes){const dx=B.x-player.pos.x,dz=B.z-player.pos.z,d=Math.hypot(dx,dz);if(d>1.9)continue;if(d>.01&&(dx*fx+dz*fz)/d<.2)continue;
    B.shake=.5;sfx.punch();puff(new V3(B.x,.8,B.z),6,0x60e0c0,.7);sparks(new V3(B.x,1,B.z),6,0x80ffe0,3);
    if(c.state==='todo')c.start();
    if(B.wisp){const w=B.wisp;B.wisp=null;w.state='free';w.g.visible=true;w.sp.scale.setScalar(1);w.pos.set(B.x,1.2,B.z);w.vel.set(-fx*3+rand(-1,1),3,-fz*3+rand(-1,1));w.spook=1.2;w.home.set(clamp(B.x-fx*3,BX1,BX2),1.3,clamp(B.z-fz*3,BZ1,BZ2));
      giggle();toast('A wisp popped out of the bush! Lift the lantern and stand still nearby.','good');}
    else if(!B.searched){B.searched=true;addPickup('nut',B.x-fx,.2,B.z-fz,new V3(-fx*2,4,-fz*2));toast('Just leaves... and a nut. The twinkly bushes hide the wisps!','');}
    else toast('Nothing in this one.','');
    prog();return;}
}

// ---------- per-frame ----------
const _l=new V3(),_d=new V3(),_t=new V3();
let twT=0,hintT=0;
function updateWisp(w,dt,t,held,lc,pspeed){
  if(w.state==='hidden'||w.state==='done')return;
  if(w.state==='fly'){const f=w.fly;f.t+=dt/f.dur;if(f.t<0){w.g.position.copy(w.pos);return;}const k=Math.min(1,f.t),e=k*k*(3-2*k);
    w.pos.lerpVectors(f.a,f.b,e);w.pos.y+=Math.sin(k*Math.PI)*f.arc;
    if(k>=1){w.fly=null;if(f.then)f.then(w);}w.g.position.copy(w.pos);return;}
  if(w.state==='home'){const a=t*.9+w.i*.785,r=finT>=0||c.state==='done'?2.2:.45,y=finT>=0||c.state==='done'?4.4+Math.sin(t*2+w.i)*.25:1.7+Math.sin(t*3+w.i)*.3;
    w.pos.set(HL.x+Math.cos(a)*r,y,HL.z+Math.sin(a)*r);w.g.position.copy(w.pos);w.sp.scale.setScalar(finT>=0||c.state==='done'?.9:.5);return;}
  if(w.state==='caught'){const a=t*3+w.slot*2.09;w.pos.set(lc.x+Math.cos(a)*.55,lc.y+.15+Math.sin(t*5+w.slot)*.1,lc.z+Math.sin(a)*.55);w.g.position.copy(w.pos);return;}
  const dl=held?_d.copy(lc).sub(w.pos).length():1e9;
  if(w.state==='perch'){
    w.pos.set(w.home.x,w.home.y+Math.sin(t*1.5+w.i)*.12,w.home.z);
    if(held&&dl<GRAB&&carriedN()<CAP){catchWisp(w);}
    else if(held&&dl<3.2&&t-lastHighToast>8){lastHighToast=t;toast(player.pos.y>1.6?'Almost! LOOK UP at the nest — the lantern rises when you look up.':'Too high! Drop a crate on the stump under the nest and climb up.','');}
    w.g.position.copy(w.pos);return;
  }
  // free / lured
  const pdx=w.pos.x-player.pos.x,pdz=w.pos.z-player.pos.z,pd=Math.hypot(pdx,pdz);
  w.spook-=dt;
  const full=carriedN()>=CAP;
  if(held&&!full&&dl<LURE&&w.spook<=0&&pspeed<SPOOK){w.state='lured';}
  else if(w.state==='lured'&&(!held||full||dl>LURE+1||pspeed>=SPOOK)){w.state='free';if(held&&pspeed>=SPOOK&&pd<5){w.spook=1.5;giggle();if(t-lastSpookToast>6){lastSpookToast=t;toast('Too fast! Wisps are shy — stand still or sneak (C) and let them come to the lantern.','warn');}}}
  if(w.state==='lured'){
    _t.copy(lc).sub(w.pos);const L=_t.length();_t.multiplyScalar(Math.min(3.2,L*2)/Math.max(L,.001));w.vel.lerp(_t,1-Math.exp(-4*dt));
    if(L<GRAB){catchWisp(w);w.g.position.copy(w.pos);return;}
  }else{
    let wantX=0,wantZ=0;
    if(pd<5&&(!held||pspeed>=SPOOK||w.spook>0||full)){ // flee from Boltley
      const k=6/Math.max(pd,.05);wantX=pdx*k;wantZ=pdz*k;
      if(!metWisp&&pd<3.5){metWisp=true;giggle();toast(held?'Easy... wisps get scared if you rush. Stand still!':'Zip! Wisps run from robots — lift the brass lantern by Lumen first.','');}
      else if(Math.random()<dt*.6)giggle();
      // slide along the edges when cornered
      const nx=w.pos.x+wantX*.5,nz=w.pos.z+wantZ*.5;
      if(nx<BX1||nx>BX2){wantZ+=(pdz>=0?1:-1)*5;wantX*=.2;}
      if(nz<BZ1||nz>BZ2){wantX+=(pdx>=0?1:-1)*5;wantZ*=.2;}
      w.home.set(clamp(w.pos.x,BX1,BX2),1.3,clamp(w.pos.z,BZ1,BZ2));
    }else{ // drift around home
      wantX=(w.home.x+Math.sin(t*.5+w.ph)*1.5-w.pos.x)*.8;wantZ=(w.home.z+Math.cos(t*.4+w.ph)*1.5-w.pos.z)*.8;
    }
    _t.set(wantX,(w.home.y+Math.sin(t*2+w.ph)*.25-w.pos.y)*2,wantZ);w.vel.lerp(_t,1-Math.exp(-3*dt));
  }
  w.pos.addScaledVector(w.vel,dt);
  // stay out of the Hollow Lantern and the trees, inside the roam box
  w.pos.x=clamp(w.pos.x,BX1,BX2);w.pos.z=clamp(w.pos.z,BZ1,BZ2);w.pos.y=clamp(w.pos.y,.6,3.5);
  const hx=w.pos.x-HL.x,hz=w.pos.z-HL.z,hd=Math.hypot(hx,hz);if(hd<1.6&&w.state!=='lured'){w.pos.x=HL.x+hx/(hd||1)*1.6;w.pos.z=HL.z+hz/(hd||1)*1.6;}
  w.g.position.copy(w.pos);
}
function catchWisp(w){
  w.state='caught';w.slot=carriedN()-1;w.vel.set(0,0,0);w.sp.scale.setScalar(.55);
  if(c.state==='todo')c.start();
  tone(880,.15,'sine',.07,1320);tone(1320,.25,'sine',.05,1760,.1);sparks(w.pos,10,WCOL[w.i],3);
  const n=carriedN();toast(n>=CAP?`Wisp caught! The lantern's FULL (${n}/${CAP}) — take it to the Hollow Lantern.`:`Wisp caught! (${n}/${CAP} in the lantern)`,'good');prog();
  lanGlassM.emissiveIntensity=.15+n*.5;
}
function deliver(){
  const list=wisps.filter(w=>w.state==='caught');let k=0;
  for(const w of list){w.state='fly';w.fly={a:w.pos.clone(),b:new V3(HL.x,1.7,HL.z),t:-k*.35/.8,dur:.8,arc:1,then:ww=>{ww.state='home';homeN++;G.setFlag('wisps.home',wisps.filter(x=>x.state==='home').map(x=>x.i));
    tone(660+homeN*90,.4,'sine',.08);tone(990+homeN*90,.3,'triangle',.03,null,.05);sparks(new V3(HL.x,1.7,HL.z),14,WCOL[ww.i],4);
    hlGlassM.emissiveIntensity=.08+homeN*.18;hlGlow.material.opacity=.15+homeN*.08;hlGlow.scale.setScalar(2.2+homeN*.25);coreSize(homeN);prog();
    if(homeN>=8)startFinale();else if(!wisps.some(x=>x.state==='fly'))toast(`Wisps home: ${homeN}/8`,'good');}};k++;}
  lanGlassM.emissiveIntensity=.15;
}
function startFinale(){
  finT=0;toast('ALL EIGHT WISPS ARE HOME! The Hollow Lantern is lighting up...','gold');
  shockwave(new V3(HL.x,0,HL.z),6,0xffd890);G.shake=Math.max(G.shake,.3);
}
function updateFinale(dt){
  if(finT<0)return;finT+=dt;const k=Math.min(1,finT/2);
  hlGlassM.emissiveIntensity=1.5+k*1.5;hlGlow.material.opacity=.8;hlGlow.scale.setScalar(4+k*3);flowerM.emissiveIntensity=.25+k*1.6;bushM.emissiveIntensity=.3+k*.5;leafM.emissiveIntensity=.35+k*.6;
  if(Math.random()<dt*20)sparks(new V3(HL.x+rand(-3,3),rand(1,5),HL.z+rand(-3,3)),2,WCOL[Math.floor(rand(0,8))],2);
  if(finT>=2.2){finT=-1;setGlade();
    [523,659,784,1046,1318,1568].forEach((f,i)=>tone(f,.5,'sine',.06,null,i*.11));shockwave(new V3(HL.x,0,HL.z),12,0xfff0c0);
    for(let i=0;i<12;i++){const a=rand(0,6.28);addPickup('bolt',HL.x+Math.cos(a)*2,.3,HL.z+Math.sin(a)*2,new V3(Math.cos(a)*rand(1,3),rand(5,8),Math.sin(a)*rand(1,3)));}
    addPickup('chip',HL.x+2.2,0,HL.z);
    c.complete('Wisp Hollow glows again! +bolts & a golden microchip');}
}
function setGlade(){coreSize(8);hlGlassM.emissiveIntensity=2.4;hlGlow.material.opacity=.8;hlGlow.scale.setScalar(6.5);flowerM.emissiveIntensity=1.8;bushM.emissiveIntensity=.8;leafM.emissiveIntensity=.9;}
function respawnLantern(why){
  if(tk.obj===lantern){lantern.held=false;tk.state='idle';tk.obj=null;}
  puff(new V3(lantern.pos.x,lantern.pos.y+.4,lantern.pos.z),6,0xffe0a0,.7);
  lantern.pos.copy(HOOK);lantern.vel.set(0,0,0);lantern.sleep=false;lantern.sleepT=0;lantern.thrown=false;lantern.held=false;G.setGlow(lantern,0,0);lanLost=0;
  sparks(new V3(HOOK.x,.6,HOOK.z),14,0xffe080,4);if(why)toast(why,'warn');
}
let lanLost=0;

G.onTick(dt=>{
  if(!here())return;
  const t=G.time;
  for(const m of mist){m.m.position.x=m.x+Math.sin(t*.15+m.ph)*2;m.m.position.z=m.z+Math.cos(t*.12+m.ph)*1.5;m.m.material.opacity=.1+Math.sin(t*.5+m.ph)*.05;}
  for(const B of bushes)if(B.shake>0){B.shake-=dt;const s=1+Math.sin(B.shake*40)*B.shake*.25;B.g.scale.set(s,1/s,s);if(B.shake<=0)B.g.scale.set(1,1,1);}
  lanObj.userData.glow.material.opacity=.3+carriedN()*.2+Math.sin(t*6)*.05;
  if(player.punchT>prevPT+.05&&c.state!=='done')onPunch();prevPT=player.punchT;
  const held=lanternHeld(),lc=lanternCenter(_l),pspeed=Math.hypot(player.vel.x,player.vel.z);
  for(const w of wisps)updateWisp(w,dt,t,held,lc,pspeed);
  updateFinale(dt);
  if(c.state==='done')return;
  // delivering
  if(carriedN()>0&&Math.hypot(lc.x-HL.x,lc.z-HL.z)<2.8&&lc.y<4.5)deliver();
  // lost lantern
  if(lantern.pos.y<-3)respawnLantern('The lantern fell into the void — it hopped back onto its hook!');
  else if(!lantern.held&&(lantern.pos.x<494||lantern.pos.x>526||lantern.pos.z<-21||lantern.pos.z>11)){lanLost+=dt;if(lanLost>3)respawnLantern('The lantern wandered off — it hopped back onto its hook!');}else lanLost=0;
  // twinkles: bushes hiding wisps, perched wisps
  twT-=dt;if(twT<=0){twT=.6;for(const B of bushes)if(B.wisp&&Math.random()<.6)sparks(new V3(B.x+rand(-.5,.5),1.1,B.z+rand(-.5,.5)),3,WCOL[B.wisp.i],1.5);}
  hintT-=dt;if(hintT<=0&&held&&carriedN()>=CAP){hintT=15;toast('Lantern full! Carry it to the Hollow Lantern in the middle of the glade.','');}
});

// ---------- saved state: already finished -> wisps home, glade glowing, no rewards ----------
if(DONE){for(const w of wisps){w.state='home';w.g.visible=true;}for(const B of bushes){B.wisp=null;B.searched=true;}homeN=8;setGlade();}
else{const saved=G.getFlag('wisps.home');if(Array.isArray(saved)&&saved.length){ // wisps already brought home in an earlier session stay home
  for(const i of saved){const w=wisps[i];if(!w||w.state==='home')continue;for(const B of bushes)if(B.wisp===w)B.wisp=null;w.state='home';w.g.visible=true;homeN++;}
  hlGlassM.emissiveIntensity=.08+homeN*.18;hlGlow.material.opacity=.15+homeN*.08;hlGlow.scale.setScalar(2.2+homeN*.25);coreSize(homeN);
  if(c.state==='todo'){c.state='active';c.setProgress(`Wisps ${homeN}/8`);}}}
G.wisps={wisps,bushes,lantern,crates,TREES,HL,c,deliver,respawnLantern,get home(){return homeN;},get carried(){return carriedN();}};
