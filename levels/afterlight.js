// Level 1 — AFTERLIGHT: the twilight hub world (origin (600,0,0)).
// Builds the sky, the floating islands for every zone, bridges, the Spirit Gate (sealed until both MAIN
// missions are done), Lumen the guide, signposts, the HUD objective and Boltley's glow. Uses only window.MLRE.
const M=window.MLRE,{THREE,V3}=M;
const R=M.regions.afterlight,root=R.root;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ADD=THREE.AdditiveBlending;
const col=h=>new THREE.Color(h);

// ---------- palette & zones ----------
const ACC={main:0xff5a8a,clock:0xffc24a,lanes:0x6ab8ff,post:0xffa05a,gear:0xb8ff5a,hoop:0xff7ae0,surge:0xfff05a,wisp:0x5affc8,plaza:0x8ad8ff};
// zone rectangles from LEVELS.md; island = rect + margin [W,E,N(-z),S(+z)]
const ZONES={
  databots:{name:'Corrupted Sector',x1:525,x2:565,z1:-58,z2:-22,m:[1.5,1.5,1.5,.5],acc:ACC.main},
  clocktower:{name:'Spirit Clock Tower',x1:642,x2:668,z1:-55,z2:-29,m:[1.5,1.5,1.5,1.5],acc:ACC.clock},
  bowling:{name:'Starlight Lanes',x1:533,x2:563,z1:7,z2:37,m:[1.5,1.5,1.5,1.5],acc:ACC.lanes},
  sorting:{name:'Lost & Found Post',x1:560,x2:590,z1:43,z2:73,m:[1.5,1.5,1.5,1.5],acc:ACC.post},
  timetrial:{name:'Gear Rush',x1:607,x2:653,z1:39,z2:85,m:[1.5,1.5,1.5,1.5],acc:ACC.gear},
  hoops:{name:'Moonhoop Court',x1:640,x2:670,z1:5,z2:35,m:[1.5,.9,1.5,1.5],acc:ACC.hoop},
  fuses:{name:'Power Surge',x1:673,x2:707,z1:-22,z2:12,m:[.9,1.5,1.5,1.5],acc:ACC.surge},
  wisp:{name:'Wisp Hollow',x1:495,x2:525,z1:-20,z2:10,m:[1.5,1.5,.5,1.5],acc:ACC.wisp}};
for(const k in ZONES){const z=ZONES[k];z.id=k;z.ix1=z.x1-z.m[0];z.ix2=z.x2+z.m[1];z.iz1=z.z1-z.m[2];z.iz2=z.z2+z.m[3];}
const HW=2; // bridge half-width
// bridges: polylines from the plaza (or a junction) to a zone's plaza-facing edge
const BRIDGES=[
  {id:'databots',pts:[[588.5,-10.5],[573,-32],[566,-32]],acc:ACC.main,sign:'Corrupted Sector — MAIN',bg:'#6a1838'},
  {id:'wisp',pts:[[585,-5],[556,-5],[526,-5]],acc:ACC.wisp,sign:'Wisp Hollow',bg:'#145a4a',rest:1},
  {id:'bowling',pts:[[586.5,7.5],[570,22],[564,22]],acc:ACC.lanes,sign:'Starlight Lanes',bg:'#1c3f7a'},
  {id:'sorting',pts:[[593.5,13.5],[575,34],[575,42]],acc:ACC.post,sign:'Lost & Found Post',bg:'#6a3c14'},
  {id:'timetrial',pts:[[606.5,14],[630,30],[630,38]],acc:ACC.gear,sign:'Gear Rush',bg:'#3c5a14'},
  {id:'hoops',pts:[[614,7],[632,20],[639,20]],acc:ACC.hoop,sign:'Moonhoop Court',bg:'#6a1c5c'},
  {id:'fuses',pts:[[615.5,-5],[655,-5],[672.6,-5]],acc:ACC.surge,sign:'Power Surge',bg:'#5c5014'},
  {id:'clocktower',pts:[[655,-5],[655,-28]],acc:ACC.clock,sign:'Spirit Clock Tower — MAIN',bg:'#6a4a10',fromJunction:1}];
const JUNCTION={x:655,z:-5,r:4.2};
const PLAZA={x:600,z:0,r:16};
const FORE={x1:595,x2:605,z1:-24,z2:-13}; // gate forecourt
const GATE={x:600,z:-22,hw:3.7};

// ---------- shared geometry / materials ----------
const G={box:new THREE.BoxGeometry(1,1,1),cyl6:new THREE.CylinderGeometry(.5,.5,1,6),cyl:new THREE.CylinderGeometry(1,1,1,48),
  oct:new THREE.OctahedronGeometry(1,0),ico:new THREE.IcosahedronGeometry(1,0),sph:new THREE.SphereGeometry(1,14,10)};
function gradColors(g,lo,hi,axis='y'){const p=g.attributes.position;g.computeBoundingBox();const bb=g.boundingBox,a=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const t=(p['get'+axis.toUpperCase()](i)-bb.min[axis])/(bb.max[axis]-bb.min[axis]||1);a[i*3]=a[i*3+1]=a[i*3+2]=lo+(hi-lo)*t;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
G.crys=gradColors(new THREE.OctahedronGeometry(1,0),.35,1.25);
// rock underside: a jittered, bulging cone, base at y=0, tip at y=-1
G.rock=(()=>{const g=new THREE.ConeGeometry(1,1,10,5).rotateX(Math.PI).translate(0,-.5,0);const p=g.attributes.position,c=new Float32Array(p.count*3);
  const h=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=-y,r=Math.hypot(x,z);
    if(r>1e-4&&t<.999){const k=Math.pow(1-t,.6)/(1-t)*(t>0?1+(h(Math.round(x*50),Math.round(y*50),Math.round(z*50))-.5)*.35:1);x*=k;z*=k;}
    if(t>0&&t<.999)y+=(h(Math.round(z*50),Math.round(x*50),3)-.5)*.12;
    p.setXYZ(i,x,y,z);const v=.95-t*.75;c[i*3]=v;c[i*3+1]=v;c[i*3+2]=v;}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g;})();

const floorTex=M.tex(256,256,(g,w,h)=>{g.fillStyle='#2a2550';g.fillRect(0,0,w,h);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const l=17+Math.random()*9;g.fillStyle=`hsl(${248+Math.random()*16},${28+Math.random()*10}%,${l}%)`;g.fillRect(i*64+3,j*64+3,58,58);
    g.fillStyle='rgba(255,255,255,.05)';g.fillRect(i*64+3,j*64+3,58,4);for(let k=0;k<30;k++){g.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},255,.04)`;g.fillRect(i*64+4+Math.random()*54,j*64+4+Math.random()*54,3,3);}}});
const seamTex=M.tex(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,110,255,.55)';g.lineWidth=2;
  for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}
  g.fillStyle='rgba(140,230,255,.45)';for(let k=0;k<3;k++){const cx=32+64*Math.floor(Math.random()*4),cy=32+64*Math.floor(Math.random()*4);g.beginPath();g.moveTo(cx,cy-6);g.lineTo(cx+4,cy);g.lineTo(cx,cy+6);g.lineTo(cx-4,cy);g.closePath();g.fill();}});
const MAT={
  stone:new THREE.MeshStandardMaterial({map:floorTex,emissive:0xffffff,emissiveMap:seamTex,emissiveIntensity:.4,roughness:.8,metalness:.08,vertexColors:true}),
  rock:new THREE.MeshStandardMaterial({color:0x6a5a9a,vertexColors:true,flatShading:true,roughness:.95,metalness:0}),
  glow:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  crys:new THREE.MeshBasicMaterial({vertexColors:true}),
  gold:new THREE.MeshStandardMaterial({color:0xe0b866,metalness:.85,roughness:.3,emissive:0x3a2200,emissiveIntensity:.35}),
  dark:new THREE.MeshStandardMaterial({color:0x2a2240,metalness:.6,roughness:.45,vertexColors:true}),
};
// merge buckets (static geometry -> one draw call per material)
const B={};for(const k in MAT)B[k]=[];
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V3(),_s=new V3();
function put(b,geo,x,y,z,sx=1,sy=1,sz=1,ry=0,color=null,rx=0,rz=0){B[b].push({geo,m:new THREE.Matrix4().compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(sx,sy,sz)),c:color==null?null:col(color)});}
function build(b,o={}){let n=0;const gs=[];
  for(const it of B[b]){const g=it.geo.index?it.geo.toNonIndexed():it.geo.clone();g.applyMatrix4(it.m);gs.push([g,it]);n+=g.attributes.position.count;}
  const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3);let k=0;
  for(const [g,it] of gs){const p=g.attributes.position,nm=g.attributes.normal,uv=g.attributes.uv,c=g.attributes.color,ic=it.c;let f=1;
    for(let i=0;i<p.count;i++,k++){if(o.facet&&i%3===0)f=1-Math.random()*o.facet;
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=nm.getX(i),ny=nm.getY(i),nz=nm.getZ(i);P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;N[k*3]=nx;N[k*3+1]=ny;N[k*3+2]=nz;
      if(o.worldUV){const s=o.worldUV;if(Math.abs(ny)>.6){U[k*2]=x/s;U[k*2+1]=z/s;}else{U[k*2]=(Math.abs(nx)>Math.abs(nz)?z:x)/s;U[k*2+1]=y/s;}}
      else if(uv){U[k*2]=uv.getX(i);U[k*2+1]=uv.getY(i);}
      let r=1,gg=1,bb=1;if(c){r=c.getX(i);gg=c.getY(i);bb=c.getZ(i);}if(ic){r*=ic.r;gg*=ic.g;bb*=ic.b;}C[k*3]=r*f;C[k*3+1]=gg*f;C[k*3+2]=bb*f;}
    g.dispose();}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(U,2));geo.setAttribute('color',new THREE.BufferAttribute(C,3));geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,MAT[b]);m.castShadow=!!o.cast;m.receiveShadow=o.receive!==false;m.name='afterlight-'+b;root.add(m);B[b]=[];return m;}
// glow dots (lantern/crystal halos) -> 2 Points draw calls
const GLOWS={big:[],small:[]};
function glowAt(x,y,z,c,big=1){(big?GLOWS.big:GLOWS.small).push(x,y,z,c);}
// a segment as a rotated box: from (ax,az) to (bx,bz), width w, height range y1..y2
function segBox(b,ax,az,bx,bz,w,y1,y2,color,ext=0){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);put(b,G.box,(ax+bx)/2,(y1+y2)/2,(az+bz)/2,w,y2-y1,L+ext,Math.atan2(dx,dz),color);}

// ---------- colliders ----------
const COLS=[];
function col3(x1,y1,z1,x2,y2,z2,o={}){const c=Object.assign({min:new V3(Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2)),max:new V3(Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2)),region:'afterlight'},o);M.colliders.push(c);COLS.push(c);return c;}
// pads (walkable areas) & corridors, used to cut rails where things join
const PADS=[];// {type:'circle',x,z,r} | {type:'rect',x1,z1,x2,z2}
function inPad(x,z,except){for(const p of PADS){if(p===except)continue;if(p.type==='circle'?Math.hypot(x-p.x,z-p.z)<p.r-.25:(x>p.x1+.05&&x<p.x2-.05&&z>p.z1+.05&&z<p.z2-.05))return true;}return false;}
const CORR=[];// {ax,az,bx,bz,hw,owner}
function segDist(x,z,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;let t=L2?((x-ax)*dx+(z-az)*dz)/L2:0;t=clamp(t,0,1);return Math.hypot(x-(ax+dx*t),z-(az+dz*t));}
function inCorr(x,z,owner,pad=.35){for(const c of CORR){if(c.owner===owner)continue;if(segDist(x,z,c.ax,c.az,c.bx,c.bz)<c.hw+pad)return true;}return false;}
function clearSpot(x,z,r=.6){return !inCorr(x,z,null,r)&&!(x>FORE.x1-r&&x<FORE.x2+r&&z>FORE.z1-r&&z<FORE.z2+r);}

// ---------- rails: a chain of small invisible colliders + glowing bars and posts ----------
function railPath(pts,own,color,{closed=false,ownPad=null}={}){
  const STEPL=.45,H=.9;let acc=99,prev=null;const n=pts.length,segs=closed?n:n-1;
  const flush=(a,b)=>{segBox('glow',a[0],a[1],b[0],b[1],.07,H-.07,H,color,.06);segBox('dark',a[0],a[1],b[0],b[1],.05,.42,.47,0x6a5a9a,.05);};
  const RC={rail:true,noRay:true,noCheckpoint:true};
  for(let s=0;s<segs;s++){const A=pts[s],Bp=pts[(s+1)%n],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]),k=Math.max(1,Math.ceil(L/STEPL));
    const axis=Math.abs(Bp[0]-A[0])<.01||Math.abs(Bp[1]-A[1])<.01;let run=null;// axis-aligned runs become one long collider
    const endRun=()=>{if(run){col3(Math.min(run[0],run[2])-.18,0,Math.min(run[1],run[3])-.18,Math.max(run[0],run[2])+.18,H,Math.max(run[1],run[3])+.18,RC);run=null;}};
    for(let i=0;i<=k;i++){if(i===0&&s>0)continue;const t=i/k,x=A[0]+(Bp[0]-A[0])*t,z=A[1]+(Bp[1]-A[1])*t;
      const ok=!inPad(x,z,ownPad)&&!inCorr(x,z,own);
      if(!ok)endRun();
      if(ok){if(axis){if(!run)run=[x,z,x,z];else{run[2]=x;run[3]=z;}}else col3(x-.18,0,z-.18,x+.18,H,z+.18,RC);
        if(prev)flush(prev,[x,z]);acc+=prev?Math.hypot(x-prev[0],z-prev[1]):0;
        if(acc>3.2){acc=0;put('dark',G.cyl6,x,H/2,z,.14,H,.14,0,0x8a7ab8);put('glow',G.oct,x,H+.08,z,.09,.13,.09,0,color);}
        prev=[x,z];}
      else{prev=null;acc=99;}}endRun();}}

// ---------- islands ----------
function rockUnder(x,z,rx,rz,depth,tint=0xffffff,crystal=0x9a7aff,y0=0){put('rock',G.rock,x,y0-1,z,rx,depth,rz,Math.random()*6,tint);
  put('crys',G.crys,x,y0-1-depth*.92,z,Math.min(rx,rz)*.12+.3,depth*.12+.8,Math.min(rx,rz)*.12+.3,Math.random(),crystal);
  glowAt(x,y0-1-depth*.98,z,crystal,1);}
function rectIsland(x1,z1,x2,z2,acc,o={}){const w=x2-x1,d=z2-z1,cx=(x1+x2)/2,cz=(z1+z2)/2;
  col3(x1,-1,z1,x2,0,z2,o.col||{});const pad={type:'rect',x1,z1,x2,z2};PADS.push(pad);
  put('stone',G.box,cx,-.5,cz,w,1,d,0,o.tint||0xffffff);
  // glowing rim on top edges + a glow line along the slab's sides
  if(!o.noRim)for(const [ax,az,bx,bz] of [[x1,z1,x2,z1],[x2,z1,x2,z2],[x2,z2,x1,z2],[x1,z2,x1,z1]])segBox('glow',ax,az,bx,bz,.16,-.02,.035,acc,.16);
  segBox('glow',x1-.03,z1,x1-.03,z2,.04,-.55,-.45,acc);segBox('glow',x2+.03,z1,x2+.03,z2,.04,-.55,-.45,acc);
  segBox('glow',x1,z1-.03,x2,z1-.03,.04,-.55,-.45,acc);segBox('glow',x1,z2+.03,x2,z2+.03,.04,-.55,-.45,acc);
  if(!o.noUnder)rockUnder(cx,cz,w*.6,d*.6,o.depth||(6+Math.min(w,d)*.4),0xffffff,acc);
  pad.rails=()=>{if(o.noRail)return;const i=.12;railPath([[x1+i,z1+i],[x2-i,z1+i],[x2-i,z2-i],[x1+i,z2-i]],'pad',acc,{closed:true,ownPad:pad});};
  return pad;}
function circleIsland(x,z,r,acc,o={}){// colliders as 1 m strips inside the circle
  const cr=r-.2;for(let zz=-Math.floor(cr);zz<Math.ceil(cr);zz++){const zc=clamp(zz+.5,-cr,cr),hw=Math.sqrt(Math.max(0,cr*cr-zc*zc));if(hw<.3)continue;col3(x-hw,-1,z+zz,x+hw,0,z+zz+1,o.col||{});}
  const pad={type:'circle',x,z,r};PADS.push(pad);
  put('stone',G.cyl,x,-.5,z,r,1,r,0,o.tint||0xffffff);
  put('glow',new THREE.TorusGeometry(1,.012,4,64).rotateX(Math.PI/2),x,.01,z,r-.06,1,r-.06,0,acc);
  put('glow',new THREE.TorusGeometry(1,.008,4,64).rotateX(Math.PI/2),x,-.5,z,r+.01,1,r+.01,0,acc);
  if(!o.noUnder)rockUnder(x,z,r*1.05,r*1.05,o.depth||(5+r*.8),0xffffff,acc);
  pad.rails=()=>{if(o.noRail)return;const pts=[],rr=r-.3,n=Math.ceil(Math.PI*2*rr/.45);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push([x+Math.cos(a)*rr,z+Math.sin(a)*rr]);}railPath(pts,'pad',acc,{closed:true,ownPad:pad});};
  return pad;}

// plaza, forecourt, zones, junction
const plazaPad=circleIsland(PLAZA.x,PLAZA.z,16.4,ACC.plaza,{depth:22});
const forePad=rectIsland(FORE.x1,FORE.z1,FORE.x2,FORE.z2,ACC.clock,{noUnder:true,noRim:true,tint:0xd8d0ff});
segBox('glow',FORE.x1,-14.6,FORE.x1,FORE.z1,.16,-.02,.035,ACC.clock);segBox('glow',FORE.x2,-14.6,FORE.x2,FORE.z1,.16,-.02,.035,ACC.clock);segBox('glow',FORE.x1,FORE.z1,FORE.x2,FORE.z1,.16,-.02,.035,ACC.clock);
put('rock',G.rock,600,-1,-19,5.5,9,4.5,0);
for(const k in ZONES){const z=ZONES[k];z.pad=rectIsland(z.ix1,z.iz1,z.ix2,z.iz2,z.acc);}
const juncPad=circleIsland(JUNCTION.x,JUNCTION.z,JUNCTION.r,ACC.clock,{depth:7});

// bridges
const BR={};
for(const b of BRIDGES){const P=b.pts;BR[b.id]=b;
  for(let i=0;i<P.length-1;i++)CORR.push({ax:P[i][0],az:P[i][1],bx:P[i+1][0],bz:P[i+1][1],hw:HW,owner:b.id});}
for(const b of BRIDGES){const P=b.pts;
  for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx,bz]=P[i+1],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    // floor: one box if axis aligned, else a chain of squares whose union is 2*HW wide
    if(Math.abs(dx)<.01||Math.abs(dz)<.01)col3(Math.min(ax,bx)-(Math.abs(dz)>.01?HW:0),-1,Math.min(az,bz)-(Math.abs(dx)>.01?HW:0),Math.max(ax,bx)+(Math.abs(dz)>.01?HW:0),0,Math.max(az,bz)+(Math.abs(dx)>.01?HW:0));
    else{const s=HW/(Math.abs(ux)+Math.abs(uz));const k=Math.ceil(L/.5);for(let j=0;j<=k;j++){const x=ax+dx*j/k,z=az+dz*j/k;col3(x-s,-1,z-s,x+s,0,z+s);}}
    put('stone',G.box,(ax+bx)/2,-.3,(az+bz)/2,HW*2,.6,L,Math.atan2(dx,dz),0xcfc4ff);
    put('rock',G.box,(ax+bx)/2,-.75,(az+bz)/2,HW*1.1,HW*1.1,L,Math.atan2(dx,dz),0x8070b0,0,Math.PI/4);
    segBox('glow',ax,az,bx,bz,.22,-.01,.02,b.acc);// light path inlay
    segBox('glow',ax,az,bx,bz,.08,-1.62,-1.5,b.acc);// keel glow
    if(i>0){// joint pad
      put('stone',G.cyl,ax,-.3,az,HW*1.12,.6,HW*1.12,0,0xcfc4ff);col3(ax-HW*1.1,-1,az-HW*1.1,ax+HW*1.1,0,az+HW*1.1);}
    if(b.rest&&i>0){rockUnder(ax,az,4,4,9,0xffffff,b.acc);}
  }}
// bridge rails along miter-offset polylines; lanterns every ~10 m
function offsetLine(P,h){const out=[];for(let j=0;j<P.length;j++){const n=[];if(j>0){const dx=P[j][0]-P[j-1][0],dz=P[j][1]-P[j-1][1],L=Math.hypot(dx,dz);n.push([-dz/L,dx/L]);}
  if(j<P.length-1){const dx=P[j+1][0]-P[j][0],dz=P[j+1][1]-P[j][1],L=Math.hypot(dx,dz);n.push([-dz/L,dx/L]);}
  let mx=0,mz=0;for(const v of n){mx+=v[0];mz+=v[1];}const ml=Math.hypot(mx,mz);mx/=ml;mz/=ml;const dd=mx*n[0][0]+mz*n[0][1];out.push([P[j][0]+mx*h/dd,P[j][1]+mz*h/dd]);}return out;}
function lantern(x,z,c,h=2.3){put('dark',G.cyl6,x,h/2,z,.16,h,.16,0,0x9a8ac8);put('gold',G.cyl6,x,h+.02,z,.42,.08,.42,0);
  put('glow',G.cyl6,x,h+.3,z,.3,.46,.3,0,c);put('gold',G.cyl6,x,h+.58,z,.44,.1,.44,0);put('gold',G.oct,x,h+.75,z,.1,.18,.1,0);glowAt(x,h+.3,z,c,1);
  col3(x-.15,0,z-.15,x+.15,h,z+.15,{noRay:true,noCheckpoint:true});}
for(const b of BRIDGES){for(const sgn of [1,-1]){railPath(offsetLine(b.pts,sgn*(HW-.15)),b.id,b.acc);}
  const P=b.pts;let total=0;for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx,bz]=P[i+1],L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;
    for(let d=(i?3:5);d<L-3;d+=10){total++;const sg=total%2?1:-1,x=ax+ux*d+(-uz)*sg*(HW-.15),z=az+uz*d+ux*sg*(HW-.15);if(!inPad(x,z)&&!inCorr(x,z,b.id,.3))lantern(x,z,b.acc);}}}
for(const p of PADS)p.rails&&p.rails();

// ---------- the plaza ----------
// rune circle inlay
{const t=M.tex(1024,1024,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(512,512);const ring=(r,lw,c)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();};
  ring(500,6,'rgba(140,220,255,.9)');ring(470,2,'rgba(170,140,255,.8)');ring(330,4,'rgba(140,220,255,.7)');ring(200,2,'rgba(200,160,255,.8)');ring(180,6,'rgba(140,230,255,.9)');
  g.strokeStyle='rgba(170,140,255,.75)';g.lineWidth=3;for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(Math.cos(a)*180,Math.sin(a)*180);g.lineTo(Math.cos(a+Math.PI/8)*330,Math.sin(a+Math.PI/8)*330);g.lineTo(Math.cos(a+Math.PI/4)*180,Math.sin(a+Math.PI/4)*180);g.stroke();}
  g.fillStyle='rgba(160,230,255,.9)';for(let i=0;i<48;i++){const a=i/48*Math.PI*2;g.save();g.rotate(a);g.fillRect(-3,-485,6,i%4?10:22);g.restore();}
  g.font='bold 26px serif';g.textAlign='center';const runes='ᚨᛚᛏᛖᚱᛚᛁᚷᚺᛏ';for(let i=0;i<24;i++){g.save();g.rotate(i/24*Math.PI*2);g.fillStyle=i%3?'rgba(180,160,255,.7)':'rgba(140,230,255,.95)';g.fillText(runes[i%runes.length],0,-398);g.restore();}},false);
  const m=new THREE.Mesh(new THREE.CircleGeometry(15.4,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,blending:ADD,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,opacity:.55}));
  m.position.set(600,.012,0);m.renderOrder=1;root.add(m);}
// the Lightwell: a basin of light with a floating crystal and a rising beam
const lightwell={};
{const x=600,z=0;put('stone',G.cyl,x,.3,z,2.7,.6,2.7,0,0xe0d8ff);put('gold',new THREE.TorusGeometry(1,.06,6,40).rotateX(Math.PI/2),x,.62,z,2.7,1,2.7,0);
  put('stone',G.cyl,x,-.0,z,3.2,.12,3.2,0,0xb8b0e0);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;put('gold',G.cyl6,x+Math.cos(a)*2.5,.75,z+Math.sin(a)*2.5,.22,.3,.22,a);glowAt(x+Math.cos(a)*2.5,1.0,z+Math.sin(a)*2.5,0x9ae8ff,0);}
  col3(x-2.1,0,z-2.1,x+2.1,.62,z+2.1);col3(x-2.7,0,z-1.2,x+2.7,.62,z+1.2);col3(x-1.2,0,z-2.7,x+1.2,.62,z+2.7);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(2.45,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x7ae0ff,toneMapped:false}));pool.position.set(x,.58,z);root.add(pool);
  const cm=new THREE.MeshStandardMaterial({color:0xb8a8ff,emissive:0x6a4aff,emissiveIntensity:1.1,roughness:.15,metalness:.2,flatShading:true});
  const cr=new THREE.Mesh(G.oct,cm);cr.scale.set(.85,2.1,.85);cr.position.set(x,4.2,z);cr.castShadow=true;root.add(cr);lightwell.crystal=cr;
  const rings=[];for(const [r,t] of [[1.6,.3],[2.1,-.5]]){const rg=new THREE.Mesh(new THREE.TorusGeometry(r,.05,6,48),MAT.gold);rg.position.set(x,4.2,z);rg.rotation.x=Math.PI/2+t;root.add(rg);rings.push(rg);}lightwell.rings=rings;
  const bt=M.tex(16,128,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(160,230,255,.9)');gr.addColorStop(.35,'rgba(150,130,255,.35)');gr.addColorStop(1,'rgba(150,130,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.7,1.2,34,24,1,true).translate(0,17,0),new THREE.MeshBasicMaterial({map:bt,transparent:true,blending:ADD,depthWrite:false,opacity:.32}));
  beam.position.set(x,.6,z);root.add(beam);lightwell.beam=beam;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:0x8a7aff,transparent:true,blending:ADD,depthWrite:false,opacity:.7}));halo.scale.setScalar(6);halo.position.set(x,4.2,z);root.add(halo);lightwell.halo=halo;
  const L=new THREE.PointLight(0x9a9aff,60,26,1.6);L.position.set(x,4,z);root.add(L);lightwell.light=L;
  // fountain motes
  const n=70,pos=new Float32Array(n*3),cc=new Float32Array(n*3),ph=[];for(let i=0;i<n;i++){ph.push({a:rand(0,6.28),r:rand(.3,2.2),s:rand(.6,1.6),y:rand(0,6)});const c=col(Math.random()<.5?0x9ae8ff:0xb89aff);cc.set([c.r,c.g,c.b],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.22,map:M.T.glow,vertexColors:true,transparent:true,blending:ADD,depthWrite:false}));pts.frustumCulled=false;root.add(pts);lightwell.motes={pts,ph,pos};}
// benches, plaza lanterns, crystal clusters on the rim
function bench(x,z,ry){put('stone',G.box,x,.42,z,2,.16,.62,ry,0xe0d8ff);for(const s of [-.7,.7])put('dark',G.box,x+Math.cos(ry)*s,.2,z-Math.sin(ry)*s,.18,.4,.5,ry,0x9a8ac8);col3(x-.75,0,z-.75,x+.75,.5,z+.75);}
function crystalCluster(x,y,z,c,s=1){const n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++){const h=rand(.5,1.4)*s,a=rand(0,6.28),o=i?rand(.15,.45)*s:0;
  put('crys',G.crys,x+Math.cos(a)*o,y+h*.6,z+Math.sin(a)*o,h*.22,h,h*.22,rand(0,3),c,rand(-.35,.35),rand(-.35,.35));}glowAt(x,y+.6*s,z,c,0);}
{const gaps=[-54,4.4,45.8,90.3,133,174.6,-149.6,-113.8];
  for(const a of gaps){const r=a*Math.PI/180;let x=600+Math.cos(r)*14.9,z=Math.sin(r)*14.9;if(clearSpot(x,z,.5))lantern(x,z,ACC.plaza,2.6);
    x=600+Math.cos(r+.12)*14.6;z=Math.sin(r+.12)*14.6;if(clearSpot(x,z,.9))crystalCluster(x,0,z,Math.random()<.5?0x8ad8ff:0xb88aff,.9);}
  for(const a of [-54,45.8,-113.8,174.6]){const r=a*Math.PI/180;bench(600+Math.cos(r)*8.8,Math.sin(r)*8.8,-r-Math.PI/2);}}

// ---------- decor: floating islets in the void, distant spires ----------
function farFromPaths(x,z,m){if(Math.hypot(x-600,z)<16.4+m)return false;for(const p of PADS){if(p.type==='rect'&&x>p.x1-m&&x<p.x2+m&&z>p.z1-m&&z<p.z2+m)return false;if(p.type==='circle'&&Math.hypot(x-p.x,z-p.z)<p.r+m)return false;}
  for(const c of CORR)if(segDist(x,z,c.ax,c.az,c.bx,c.bz)<c.hw+m)return false;return true;}
{let made=0;for(let tries=0;tries<900&&made<46;tries++){const x=rand(470,730),z=rand(-92,112),s=rand(1.4,5.5);if(!farFromPaths(x,z,s+5))continue;made++;
  const y=rand(-14,7),c=[0x8ad8ff,0xb88aff,0xff8ae0,0x7affd0][made%4];
  put('stone',G.cyl6,x,y-.3,z,s*2,.6,s*2,rand(0,6),0xb0a8e0);rockUnder(x,z,s*.9,s*.9,s*1.6+2,0xffffff,c,y+.4);
  if(Math.random()<.7)crystalCluster(x+rand(-s,s)*.4,y,z+rand(-s,s)*.4,c,rand(.8,1.6));
  else{put('dark',G.cyl6,x,y+1.1,z,.16,2.2,.16,0,0x9a8ac8);put('glow',G.cyl6,x,y+2.4,z,.3,.46,.3,0,c);put('gold',G.cyl6,x,y+2.7,z,.44,.1,.44,0);glowAt(x,y+2.4,z,c,1);}}}
{for(let i=0;i<14;i++){const a=i/14*Math.PI*2+rand(-.1,.1),r=rand(150,185),x=600+Math.cos(a)*r,z=10+Math.sin(a)*r,h=rand(40,95),w=rand(5,11);
  const c=[0x6a5aff,0x8a5aff,0x4a8aff,0xb05aff][i%4];put('crys',G.crys,x,-30+h*.5,z,w,h*.75,w,rand(0,3),c,rand(-.12,.12),rand(-.12,.12));
  put('crys',G.crys,x+w*1.3,-30+h*.3,z+w*.4,w*.5,h*.4,w*.5,rand(0,3),c,rand(-.2,.2),rand(-.2,.2));
  put('rock',G.rock,x,-28,z,w*2.2,22,w*2.2,rand(0,6),0x9a90d0);}}

// ---------- the Spirit Gate ----------
const gate={sockets:{},open:false,anim:-1};
{const x=GATE.x,z=GATE.z;
  for(const s of [-1,1]){const px=x+s*4.4;
    put('stone',G.box,px,.4,z,1.9,.8,1.9,0,0xe8e0ff);put('gold',G.box,px,.83,z,1.95,.08,1.95,0);
    put('stone',G.box,px,3.25,z,1.4,4.9,1.4,0,0xd0c8f0);for(const dx of [-.72,.72])for(const dz of [-.72,.72])put('gold',G.box,px+dx,3.25,z+dz,.1,4.9,.1,0);
    put('gold',G.box,px,5.85,z,1.95,.3,1.95,0);put('stone',G.box,px,6.1,z,1.7,.25,1.7,0,0xe8e0ff);
    col3(px-.95,0,z-.95,px+.95,6.3,z+.95);}
  // arch (half torus) with a glowing inner trim and a crest
  put('stone',new THREE.TorusGeometry(4.4,.6,8,40,Math.PI),x,6.2,z,1,1,1.4,0,0xd8d0f8);
  put('gold',new THREE.TorusGeometry(4.4,.1,6,40,Math.PI),x,6.2,z+.86,1,1,1,0);put('gold',new THREE.TorusGeometry(4.4,.1,6,40,Math.PI),x,6.2,z-.86,1,1,1,0);
  put('glow',new THREE.TorusGeometry(3.78,.06,4,40,Math.PI),x,6.2,z+.3,1,1,1,0,0xffd88a);put('glow',new THREE.TorusGeometry(3.78,.06,4,40,Math.PI),x,6.2,z-.3,1,1,1,0,0xffd88a);
  put('gold',G.oct,x,12,z,.75,1.2,.35,0);put('gold',new THREE.TorusGeometry(.95,.08,6,24),x,12,z,1,1,1,0);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;put('gold',G.oct,x+Math.cos(a)*1.25,12+Math.sin(a)*1.25,z,.12,.32,.12,0,null,0,a-Math.PI/2);}
  const crestGem=new THREE.Mesh(G.ico,new THREE.MeshStandardMaterial({color:0x403060,emissive:0x8a6aff,emissiveIntensity:.4,roughness:.2,flatShading:true}));crestGem.scale.setScalar(.45);crestGem.position.set(x,12,z+.25);root.add(crestGem);gate.crest=crestGem;
  glowAt(x-4.4,6.5,z+.8,0xffd88a,1);glowAt(x+4.4,6.5,z+.8,0xffd88a,1);
  // sockets on the pillars' south faces
  const plaque=(txt,icon)=>{const c=M.makeCanvas(256,96),g=c.getContext('2d');g.fillStyle='#1a1230';g.fillRect(0,0,256,96);g.strokeStyle='#e0b866';g.lineWidth=6;g.strokeRect(5,5,246,86);
    g.fillStyle='#ffe6a8';g.font='bold 30px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon+' '+txt,128,40);g.font='bold 18px Trebuchet MS, sans-serif';g.fillStyle='#b8a8ff';g.fillText('MAIN MISSION LOCK',128,72);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t});};
  for(const [id,s,label,icon,c] of [['databots',-1,'DATA KEY','⚿',0x5affc8],['clocktower',1,'CLOCK TOWER','◷',0xffc24a]]){const px=x+s*4.4,fz=z+.72;
    put('gold',new THREE.TorusGeometry(.42,.08,8,24),px,3.1,fz+.02,1,1,1,0);
    const gm=new THREE.MeshStandardMaterial({color:0x2a2238,emissive:c,emissiveIntensity:0,roughness:.2,metalness:.3,flatShading:true});
    const gem=new THREE.Mesh(G.ico,gm);gem.scale.setScalar(.3);gem.position.set(px,3.1,fz+.1);root.add(gem);
    const sm=new THREE.MeshBasicMaterial({color:0x2a2238,toneMapped:false});const strip=new THREE.Mesh(G.box,sm);strip.scale.set(.1,2.1,.04);strip.position.set(px,4.65,fz+.01);root.add(strip);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.49),plaque(label,icon));pl.position.set(px,1.75,fz+.02);root.add(pl);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:c,transparent:true,blending:ADD,depthWrite:false,opacity:0}));halo.scale.setScalar(2.2);halo.position.set(px,3.1,fz+.25);root.add(halo);
    gate.sockets[id]={gm,sm,halo,c:col(c),lit:false,pos:new V3(px,3.1,fz+.3)};}
  // barrier (sealed) and portal (open) share the opening's shape
  const sh=new THREE.Shape();sh.moveTo(-GATE.hw,0);sh.lineTo(GATE.hw,0);sh.lineTo(GATE.hw,6.2);sh.absarc(0,6.2,GATE.hw,0,Math.PI,false);sh.lineTo(-GATE.hw,0);
  const bg=new THREE.ShapeGeometry(sh,24);
  const pg=bg.clone();{const p=pg.attributes.position,u=pg.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+GATE.hw)/(GATE.hw*2),p.getY(i)/(6.2+GATE.hw));}
  {const u=bg.attributes.uv,p=bg.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/2.5,p.getY(i)/2.5);}
  const hexT=M.tex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(150,220,255,.85)';g.lineWidth=2.5;
    for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const cx=i*32+(j%2?16:0),cy=j*32;g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6;g[k?'lineTo':'moveTo'](cx+Math.cos(a)*15,cy+Math.sin(a)*15);}g.closePath();g.stroke();}
    const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(140,110,255,0)');gr.addColorStop(.5,'rgba(140,110,255,.35)');gr.addColorStop(1,'rgba(140,110,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
  const bm=new THREE.MeshBasicMaterial({map:hexT,color:0xb8a8ff,transparent:true,opacity:.75,blending:ADD,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const barrier=new THREE.Mesh(bg,bm);barrier.position.set(x,0,z);root.add(barrier);gate.barrier=barrier;
  const swT=M.tex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(128,128);for(let arm=0;arm<5;arm++){for(let i=0;i<120;i++){const t=i/120,a=arm/5*Math.PI*2+t*5.5,r=t*124;
      g.fillStyle=`rgba(${Math.round(255-t*80)},${Math.round(210+t*30)},${Math.round(140+t*110)},${(1-t)*.55})`;g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,4+t*10,0,Math.PI*2);g.fill();}}
    const gr=g.createRadialGradient(0,0,0,0,0,128);gr.addColorStop(0,'rgba(255,250,220,.9)');gr.addColorStop(.3,'rgba(120,230,255,.25)');gr.addColorStop(1,'rgba(80,40,160,0)');g.fillStyle=gr;g.fillRect(-128,-128,256,256);},false);
  swT.center.set(.5,.5);
  const pm=new THREE.MeshBasicMaterial({map:swT,color:0xd8d0ff,transparent:true,opacity:0,blending:ADD,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const portal=new THREE.Mesh(pg,pm);portal.position.set(x,0,z+.02);portal.visible=false;root.add(portal);gate.portal=portal;
  const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:0xfff0c0,transparent:true,blending:ADD,depthWrite:false,opacity:0}));flash.position.set(x,5,z+.5);flash.visible=false;root.add(flash);gate.flash=flash;
  gate.col=col3(x-GATE.hw-.1,0,z-.25,x+GATE.hw+.1,10,z+.25,{noCheckpoint:true});
  // arc inlay on the forecourt floor in front of the gate
  put('glow',new THREE.RingGeometry(3.9,4.05,40,1,Math.PI,Math.PI).rotateX(-Math.PI/2),x,.02,z,1,1,1,0,0xffd88a);}

// ---------- glow points ----------
function glowPoints(arr,size,op){const n=arr.length/4,pos=new Float32Array(n*3),cc=new Float32Array(n*3);for(let i=0;i<n;i++){pos.set([arr[i*4],arr[i*4+1],arr[i*4+2]],i*3);const c=col(arr[i*4+3]);cc.set([c.r,c.g,c.b],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:M.T.glow,vertexColors:true,transparent:true,opacity:op,blending:ADD,depthWrite:false}));p.frustumCulled=false;root.add(p);return p;}

// ---------- sky: gradient dome, stars, moon, aurora, cloud sea, drifting motes ----------
const sky=new THREE.Group();root.add(sky);
{const g=new THREE.SphereGeometry(200,40,24),p=g.attributes.position,c=new Float32Array(p.count*3);
  const stops=[[-1,0x05030f],[-.25,0x170b38],[-.02,0x4a2470],[.04,0x5a2c80],[.18,0x2c1660],[.5,0x110a34],[1,0x04030e]].map(([t,h])=>[t,col(h)]);const tmp=new THREE.Color();
  for(let i=0;i<p.count;i++){const t=p.getY(i)/200;let k=0;while(k<stops.length-2&&t>stops[k+1][0])k++;const [t0,c0]=stops[k],[t1,c1]=stops[k+1];tmp.copy(c0).lerp(c1,clamp((t-t0)/(t1-t0),0,1));c.set([tmp.r,tmp.g,tmp.b],i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));m.renderOrder=-10;m.frustumCulled=false;sky.add(m);
  const n=1400,pos=new Float32Array(n*3),cc=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rand(-.08,1),a=rand(0,Math.PI*2),r=Math.sqrt(1-u*u);pos.set([Math.cos(a)*r*188,u*188,Math.sin(a)*r*188],i*3);const b=rand(.4,1),cl=col([0xffffff,0xc8d8ff,0xffe8c8,0xd8c8ff][i%4]);cc.set([cl.r*b,cl.g*b,cl.b*b],i*3);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const st=new THREE.Points(sg,new THREE.PointsMaterial({size:3.2,sizeAttenuation:false,map:M.T.glow,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:ADD}));st.renderOrder=-9;st.frustumCulled=false;sky.add(st);
  // moon (in the moonlight's direction)
  const mt=M.tex(256,256,(g,w,h)=>{let gr=g.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(255,250,240,1)');gr.addColorStop(.28,'rgba(240,235,255,1)');gr.addColorStop(.31,'rgba(200,180,255,.3)');gr.addColorStop(.55,'rgba(150,110,255,.06)');gr.addColorStop(1,'rgba(120,80,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle='rgba(190,180,230,.35)';for(const [x,y,r] of [[110,110,12],[150,140,8],[125,155,6],[140,100,5]]){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}},false);
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,transparent:true,depthWrite:false,fog:false,blending:ADD}));moon.scale.setScalar(56);moon.position.copy(new V3(-45,60,10).normalize().multiplyScalar(175));moon.renderOrder=-8;sky.add(moon);
  // aurora ribbons
  const at=M.tex(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);for(let x=0;x<w;x++){const s=.35+.65*Math.pow(Math.abs(Math.sin(x*.07)*Math.sin(x*.023+1)),.6)*(Math.random()*.3+.7);
      const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(80,255,200,0)');gr.addColorStop(.12,`rgba(90,255,200,${.85*s})`);gr.addColorStop(.45,`rgba(110,170,255,${.45*s})`);gr.addColorStop(.8,`rgba(190,90,255,${.25*s})`);gr.addColorStop(1,'rgba(190,90,255,0)');g.fillStyle=gr;g.fillRect(x,0,1,h);}});
  const ribbon=(a0,a1,r,y,hgt,ph)=>{const N=80,pp=new Float32Array((N+1)*2*3),uv=new Float32Array((N+1)*2*2),idx=[];for(let i=0;i<=N;i++){const t=i/N,a=a0+(a1-a0)*t,rr=r+Math.sin(t*9+ph)*14,yy=y+Math.sin(t*5+ph)*9;
      pp.set([Math.cos(a)*rr,yy,Math.sin(a)*rr,Math.cos(a)*(rr-6),yy+hgt,Math.sin(a)*(rr-6)],i*6);uv.set([t*3,0,t*3,1],i*4);if(i<N){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
    const t=at.clone();t.needsUpdate=true;const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,blending:ADD,depthWrite:false,side:THREE.DoubleSide,fog:false,opacity:.8}));m.renderOrder=-7;m.frustumCulled=false;sky.add(m);return m;};
  sky.userData.aur=[ribbon(-2.6,-.5,165,42,48,0),ribbon(-1.9,.4,150,58,38,2)];
  sky.userData.aur[1].material.opacity=.5;}
const clouds=(()=>{const t=M.tex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<70;i++){const x=Math.random()*w,y=Math.random()*h,r=rand(14,46);for(const [ox,oy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);gr.addColorStop(0,'rgba(210,170,255,.32)');gr.addColorStop(1,'rgba(210,170,255,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}});
  t.repeat.set(520/90,520/90);const m=new THREE.Mesh(new THREE.PlaneGeometry(520,520).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,blending:ADD,depthWrite:false,opacity:.7,color:0xb08aff}));m.position.y=-36;m.renderOrder=-5;m.frustumCulled=false;root.add(m);return m;})();
const motes=(()=>{const n=420,L=64,base=new Float32Array(n*3),pos=new Float32Array(n*3),cc=new Float32Array(n*3),vel=new Float32Array(n*3);
  for(let i=0;i<n;i++){base.set([rand(0,L),rand(0,L*.5),rand(0,L)],i*3);vel.set([rand(-.3,.3),rand(.05,.35),rand(-.3,.3)],i*3);const c=col([0x9ae8ff,0xc8a0ff,0xff9ae8,0xffe2a0,0x9affd8][i%5]);cc.set([c.r,c.g,c.b],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size:.2,map:M.T.glow,vertexColors:true,transparent:true,blending:ADD,depthWrite:false,opacity:.9}));p.frustumCulled=false;root.add(p);return {p,base,pos,vel,n,L};})();

// ---------- signposts ----------
function sign(x,z,face,title,lines,bg){M.makeSign(x,0,z,face,title,lines,bg);const g=M.scene.children[M.scene.children.length-1];root.add(g);return g;}
const SIGNLINES={
  databots:()=>['MAIN MISSION — The Corrupted Sector.','Corrupt Data Bots have overrun this island and swallowed the GATE KEY.','Defeat every one of them to get the key back. Punch them, or throw metal!',isDone('databots')?'✔ Done! The key glows in the gate\'s left lock.':'The gate cannot open without that key.'],
  clocktower:()=>['MAIN MISSION — The Spirit Clock Tower.','The tower that keeps Afterlight\'s time is broken. Gears everywhere. Very untidy.','Go inside and repair the damage.',isDone('clocktower')?'✔ Repaired! Its light shines in the gate\'s right lock.':'The gate\'s second lock waits for the tower to tick again.'],
  bowling:()=>['SIDE MISSION — Starlight Lanes.','Bowling, but with spirit lanterns and a very small robot.','Optional, but extremely satisfying.'],
  sorting:()=>['SIDE MISSION — Lost & Found Post.','Lost lantern parcels need sorting before the spirits get grumpy.','Optional.'],
  timetrial:()=>['SIDE MISSION — Gear Rush.','A floating obstacle course against the clock.','Optional — bragging rights included.'],
  hoops:()=>['SIDE MISSION — Moonhoop Court.','Throw scrap through the hoops. Slam dunks under the moon!','Optional.'],
  fuses:()=>['SIDE MISSION — Power Surge.','The lantern grid is fizzling. Somebody has to fix the fuses.','Optional. Also: shocking.'],
  wisp:()=>['SIDE MISSION — Wisp Hollow.','Something glimmers out in the hollow...','Optional.']};
for(const b of BRIDGES){const P=b.pts,dx=P[1][0]-P[0][0],dz=P[1][1]-P[0][1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
  let x,z;const side=b.id==='clocktower'?-1:1;
  for(const off of [HW+1,HW+1.6,-(HW+1),-(HW+1.6)]){const al=b.fromJunction?2.6:-1.2;x=P[0][0]+ux*al+(-uz)*off*side;z=P[0][1]+uz*al+ux*off*side;if(!inCorr(x,z,b.id,.5)&&(b.fromJunction||Math.hypot(x-600,z)<15.2))break;}
  const face=Math.atan2(600-x,0-z);b.signPos=[x,z];sign(x,z,face,b.sign,SIGNLINES[b.id],b.bg);}
// an extra Clock Tower pointer at the start of the east bridge
{const b=BR.fuses,P=b.pts;const x=P[0][0]-.4,z=P[0][1]-(HW+1);sign(x,z,Math.atan2(600-x,-z),'Spirit Clock Tower — MAIN ▸',['The Spirit Clock Tower is out this way.','Cross the bridge and turn LEFT at the crossing.'],'#6a4a10');}
sign(606.2,-12.6,Math.atan2(600-606.2,12.6),'THE SPIRIT GATE',()=>gateOpen()?['The Spirit Gate stands open.','Walk through it to reach the Clockwork Rift — Level 2!']:['The Spirit Gate — the way to the Clockwork Rift.','It has two locks: the DATA KEY (Corrupted Sector) and the CLOCK TOWER seal (Spirit Clock Tower).','Finish both MAIN missions and the gate will open.'],'#3a2a6a');

// ---------- Lumen, the guide spirit ----------
const lumen=(()=>{const x=596.6,z=4.9,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(600-x,8-z);
  const glowDisc=new THREE.Mesh(new THREE.CircleGeometry(.8,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:M.T.glow,color:0x8ad8ff,transparent:true,blending:ADD,depthWrite:false,opacity:.7}));glowDisc.position.y=.03;g.add(glowDisc);
  const fl=new THREE.Group();g.add(fl);const dummy=new THREE.Object3D();g.add(dummy);
  const robeM=new THREE.MeshStandardMaterial({color:0x4a3a9a,emissive:0x5a3aff,emissiveIntensity:.55,roughness:.5,flatShading:true});
  const robe=new THREE.Mesh(new THREE.ConeGeometry(.34,.95,6).rotateX(Math.PI),robeM);robe.position.y=.95;robe.castShadow=true;fl.add(robe);
  const frame=new THREE.Mesh(new THREE.CylinderGeometry(.33,.3,.52,6),MAT.gold);frame.position.y=1.42;frame.castShadow=true;fl.add(frame);
  const coreM=new THREE.MeshBasicMaterial({color:0xbff4ff,toneMapped:false});const core=new THREE.Mesh(new THREE.CylinderGeometry(.27,.25,.4,6),coreM);core.position.y=1.42;core.scale.set(1.05,1,1.05);fl.add(core);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;const bar=new THREE.Mesh(G.box,MAT.gold);bar.scale.set(.05,.52,.05);bar.position.set(Math.cos(a)*.31,1.42,Math.sin(a)*.31);fl.add(bar);}
  const cg=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:0x9ae8ff,transparent:true,blending:ADD,depthWrite:false,opacity:.8}));cg.scale.setScalar(1.6);cg.position.y=1.42;fl.add(cg);
  const head=new THREE.Group();head.position.y=1.9;fl.add(head);
  const hm=new THREE.MeshStandardMaterial({color:0x2a2050,metalness:.6,roughness:.35});
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.26,.34,.34,6),hm);cap.position.y=.0;cap.castShadow=true;head.add(cap);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.05,6),MAT.gold);brim.position.y=-.17;head.add(brim);
  const top=new THREE.Mesh(new THREE.ConeGeometry(.22,.28,6),MAT.gold);top.position.y=.31;head.add(top);
  const eyeM=new THREE.MeshBasicMaterial({color:0x9afcff,toneMapped:false});
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.TorusGeometry(.055,.016,4,10,Math.PI),eyeM);e.position.set(s*.1,.02,.3);head.add(e);}
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.36,.16,.02),new THREE.MeshBasicMaterial({color:0x0a0618}));visor.position.set(0,.0,.29);head.add(visor);
  const flame=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:0xffd88a,transparent:true,blending:ADD,depthWrite:false}));flame.scale.set(.35,.6,1);flame.position.y=.55;head.add(flame);
  const arms=[];for(const s of [-1,1]){const a=new THREE.Group();a.position.set(s*.42,1.55,0);const orb=new THREE.Mesh(G.sph,robeM);orb.scale.setScalar(.1);orb.position.y=-.32;a.add(orb);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.12,.02,4,14),MAT.gold);ring.rotation.x=Math.PI/2;ring.position.y=-.32;a.add(ring);fl.add(a);arms.push(a);}
  // "!" marker until you've talked to Lumen
  const mk=M.makeCanvas(64,64),mg=mk.getContext('2d');mg.fillStyle='#ffd34d';mg.beginPath();mg.arc(32,32,28,0,Math.PI*2);mg.fill();mg.fillStyle='#2a1a00';mg.font='bold 46px Trebuchet MS';mg.textAlign='center';mg.textBaseline='middle';mg.fillText('!',32,35);
  const mt=new THREE.CanvasTexture(mk);mt.colorSpace=THREE.SRGBColorSpace;const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,depthTest:false,transparent:true}));marker.scale.setScalar(.55);marker.position.set(0,3.0,0);marker.renderOrder=12;g.add(marker);
  root.add(g);col3(x-.35,0,z-.35,x+.35,2.2,z+.35);
  const npc={g,head,arms,base:g.rotation.y,name:'Lumen',talkT:0,fl,marker,coreM,flame};M.npcs.push(npc);
  M.interactables.push({kind:'npc',name:'Lumen',pos:new V3(x,0,z),lines:()=>lumenLines(),onEnd:()=>{if(!M.getFlag('metLumen')){M.setFlag('metLumen',true);M.toast('Main missions added to your objectives!','good');}},npc});
  return npc;})();

// ---------- missions / gate state ----------
const MAIN_IDS=['databots','clocktower'];
const MAIN_NAMES={databots:'Corrupted Sector: defeat the Data Bots',clocktower:'Spirit Clock Tower: repair the damage'};
const chal=id=>M.challenges.find(c=>c.id===id);
function isDone(id){const c=chal(id);return (c&&c.state==='done')||M.save.done.includes(id);}
function bothDone(){return MAIN_IDS.every(isDone);}
function gateOpen(){return gate.open;}
function sides(){return M.challenges.filter(c=>c.region==='afterlight'&&c.kind!=='main');}
function lumenLines(){const met=M.getFlag('metLumen'),sd=sides(),sdone=sd.filter(c=>c.state==='done').length,todo=MAIN_IDS.filter(id=>!isDone(id));
  if(!met)return["Boltley! Over here! Oh, look at you — all shiny in the starlight. You made it out of the factory!",
    "I'm Lumen, keeper of the lanterns. Welcome to AFTERLIGHT — a little hub between worlds. You'll come back here between big adventures.",
    "See the great gate behind the Lightwell? It leads to the Clockwork Rift. But it's sealed with two locks.",
    "MAIN MISSION 1: the Corrupted Sector — front-left, beside the gate. Corrupt Data Bots swallowed the gate key. Beat them ALL and the key is yours.",
    "MAIN MISSION 2: the Spirit Clock Tower — take the bridge on the right, then turn left at the crossing. Its gears are broken. Go in and repair the damage.",
    `Those two are required. There are also ${Math.max(6,sd.length)} SIDE missions around the islands — Starlight Lanes, Lost & Found Post, Gear Rush, Moonhoop Court, Power Surge and Wisp Hollow.`,
    "Side missions are optional, but fun — and the spirits pay in shiny bolts. Every bridge has a signpost, and your list is up in the corner.",
    "Off you go, little bolt! Come and talk to me any time."];
  const out=[];
  const cb=chal('clockbolt'),cbDone=(cb&&cb.state==='done')||M.getFlag('clockboltDefeated');
  if(cbDone){out.push("BOLTLEY! You beat Corrupted Clockbolt! Time flows again — I can hear every clock in Afterlight ticking in tune.");out.push("The gate stays open, so you can visit the Clockwork Rift any time. Rest up here between adventures, little bolt.");}
  else if(gate.open){out.push(M.getFlag('realmVisited')?"Welcome back, Boltley! The lanterns kept your spot warm.":"The gate is OPEN! Both locks are glowing. You did it, Boltley!");out.push("Walk through the Spirit Gate to reach the Clockwork Rift. Something big ticks over there... be careful.");}
  else if(!todo.length)out.push("Both locks are glowing! Come over to the Spirit Gate, behind the Lightwell, and watch it open.");
  else if(todo.length===2)out.push("Two locks, two main missions: the Corrupted Sector (front-left, beside the gate) and the Spirit Clock Tower (right bridge, then left at the crossing).");
  else out.push(todo[0]==='databots'?"One lock down! Now get the gate key back from the Data Bots in the Corrupted Sector — front-left, beside the gate.":"One lock down! Now fix the Spirit Clock Tower — take the right bridge, then turn left at the crossing.");
  const next=sd.find(c=>c.state!=='done');
  out.push(sd.length?(sdone===sd.length?`And you've finished all ${sd.length} side missions! The whole hub is singing about you.`:`Side missions: ${sdone} of ${sd.length} done.${next?' How about '+next.name+(next.where?' — '+next.where:'')+'?':''}`):"The side-mission spirits are still setting up. Check back soon!");
  return out;}
function setSocket(id,lit,live){const s=gate.sockets[id];if(!s||s.lit===lit)return;s.lit=lit;s.gm.emissiveIntensity=lit?2.2:0;s.gm.color.set(lit?s.c:0x2a2238);s.sm.color.copy(lit?s.c:col(0x2a2238));s.halo.material.opacity=lit?.85:0;
  if(live&&lit){M.sparks(s.pos,22,s.c.getHex(),6);[880,1175,1568].forEach((f,i)=>M.tone(f,.35,'sine',.07,null,i*.1));
    if(M.currentRegion==='afterlight')M.toast(`A lock on the Spirit Gate lights up! (${MAIN_IDS.filter(isDone).length}/2)`,'good');}}
function setGateOpen(instant){gate.open=true;M.setFlag('gateOpen',true);const i=gate.col&&M.colliders.indexOf(gate.col);if(i>=0)M.colliders.splice(i,1);
  if(instant){gate.barrier.visible=false;gate.portal.visible=true;gate.portal.material.opacity=.7;gate.anim=-1;gate.crest.material.emissiveIntensity=2;}}
function nearGate(){const p=M.player.pos;return M.currentRegion==='afterlight'&&p.y<8&&Math.hypot(p.x-GATE.x,p.z-GATE.z)<38;}
let gateReadyTold=false;
function refreshGate(live){for(const id of MAIN_IDS)setSocket(id,isDone(id),live);
  if(!gate.open&&bothDone()){if(!live||M.getFlag('gateOpen'))setGateOpen(true);else if(gate.anim<0){
    // the opening plays where Boltley can see it: wait until he is back near the plaza
    if(nearGate())gate.anim=0;else if(!gateReadyTold){gateReadyTold=true;setTimeout(()=>M.toast('Both locks are lit! Head back to the Spirit Gate by the plaza.','gold'),2600);}}}}
refreshGate(false);

// ---------- Boltley shines in Afterlight ----------
const shine=(()=>{const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:M.T.glow,color:0x9a8aff,transparent:true,blending:ADD,depthWrite:false,opacity:.32}));halo.scale.setScalar(1.9);halo.position.y=.75;
  const light=new THREE.PointLight(0x9fe0ff,8,6,1.6);light.position.set(0,1.4,.45);
  const n=48,pos=new Float32Array(n*3),cc=new Float32Array(n*3),life=new Float32Array(n),vel=new Float32Array(n*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const trail=new THREE.Points(g,new THREE.PointsMaterial({size:.16,map:M.T.glow,vertexColors:true,transparent:true,blending:ADD,depthWrite:false}));trail.frustumCulled=false;root.add(trail);
  return {halo,light,trail,pos,cc,life,vel,n,i:0,t:0,on:false,eye0:null};})();
const TRAILC=[col(0x9ae8ff),col(0xc8a0ff),col(0xfff0b0)];
function shineOn(){if(shine.on)return;shine.on=true;M.bolt.g.add(shine.halo);M.bolt.g.add(shine.light);
  if(shine.eye0==null)shine.eye0={i:M.bolt.eyeM.emissiveIntensity,c:M.bolt.eyeM.emissive.getHex()};M.bolt.eyeM.emissiveIntensity=2.9;M.bolt.eyeM.emissive.setHex(0xb8faff);}
function shineOff(){if(!shine.on)return;shine.on=false;M.bolt.g.remove(shine.halo);M.bolt.g.remove(shine.light);
  if(shine.eye0){M.bolt.eyeM.emissiveIntensity=shine.eye0.i;M.bolt.eyeM.emissive.setHex(shine.eye0.c);}}
function updateShine(dt,t){const p=M.player,s=shine;s.halo.material.opacity=.26+Math.sin(t*2.2)*.06;s.halo.position.y=p.crouch?.35:.75;
  const sp=Math.hypot(p.vel.x,p.vel.z);s.t-=dt;if(sp>1.2&&s.t<=0){s.t=.045;const k=s.i;s.i=(s.i+1)%s.n;s.life[k]=1;
    s.pos[k*3]=p.pos.x+rand(-.15,.15);s.pos[k*3+1]=p.pos.y+rand(.25,1.1);s.pos[k*3+2]=p.pos.z+rand(-.15,.15);s.vel[k*3]=rand(-.2,.2);s.vel[k*3+1]=rand(.2,.6);s.vel[k*3+2]=rand(-.2,.2);}
  for(let k=0;k<s.n;k++){if(s.life[k]<=0){s.cc[k*3]=s.cc[k*3+1]=s.cc[k*3+2]=0;continue;}s.life[k]-=dt*1.1;const l=Math.max(0,s.life[k]),c=TRAILC[k%3];
    s.pos[k*3]+=s.vel[k*3]*dt;s.pos[k*3+1]+=s.vel[k*3+1]*dt;s.pos[k*3+2]+=s.vel[k*3+2]*dt;s.cc[k*3]=c.r*l;s.cc[k*3+1]=c.g*l;s.cc[k*3+2]=c.b*l;}
  s.trail.geometry.attributes.position.needsUpdate=true;s.trail.geometry.attributes.color.needsUpdate=true;}

// a few nut & bolt trails along the long bridges (hidden with the region)
for(const [x1,z1,x2,z2,n] of [[580,-5,532,-5,12],[620,-5,650,-5,7],[655,-10,655,-24,4],[575.3,-28.8,585.4,-14.8,5]]){const k=M.pickups.length;M.coinLine(x1,0,z1,x2,z2,n);for(let i=k;i<M.pickups.length;i++)R.objects.push(M.pickups[i].m);}
// ---------- build merged meshes ----------
build('stone',{worldUV:4});build('rock',{facet:.18});build('glow');build('crys',{facet:.3,receive:false});build('gold',{cast:true});build('dark');
const glowBig=glowPoints(GLOWS.big,1.5,.85),glowSmall=glowPoints(GLOWS.small,.9,.8);

// ---------- welcome banner (DOM) ----------
{const st=document.createElement('style');st.textContent=`#alBanner{position:absolute;left:50%;top:24%;transform:translateX(-50%);text-align:center;pointer-events:none;font-weight:900;letter-spacing:8px;color:#e8e0ff;font-size:54px;
  text-shadow:0 0 18px rgba(150,110,255,.9),0 0 40px rgba(90,200,255,.55),0 3px 0 #2a1a5a;animation:alB 5s ease-in-out forwards;white-space:nowrap;z-index:5}
  #alBanner small{display:block;font-size:18px;letter-spacing:6px;color:#9ae8ff}#alBanner span{display:block;font-size:20px;letter-spacing:2px;color:#ffd88a;margin-top:6px;font-weight:bold}
  @keyframes alB{0%{opacity:0;transform:translateX(-50%) scale(.92)}12%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
  @media (max-width:700px),(max-height:500px){#alBanner{font-size:30px;letter-spacing:4px}#alBanner small{font-size:12px}#alBanner span{font-size:13px}}`;document.head.appendChild(st);}
function banner(){const old=document.getElementById('alBanner');if(old)old.remove();const d=document.createElement('div');d.id='alBanner';d.innerHTML='<small>LEVEL 1</small>AFTERLIGHT<span>The hub between worlds</span>';document.body.appendChild(d);setTimeout(()=>d.remove(),5200);}

// ---------- region hooks ----------
let gateBusy=false,welcomeT=-1;
function chime(){[660,880,1320].forEach((f,i)=>M.tone(f,.4,'sine',.06,null,i*.12));}
function gateOpenFx(t0,t){// t: seconds since start
  const x=GATE.x,z=GATE.z;
  if(t0<.01&&t>=.01){[392,523,659,784].forEach((f,i)=>M.tone(f,.6,'sine',.07,f*1.5,i*.22));M.noise(1.6,.12,600,'bandpass');M.toast('Both locks are glowing... the Spirit Gate is opening!','gold');M.shake=Math.max(M.shake,.25);}
  if(t0<1.4&&t>=1.4){gate.flash.visible=true;M.shockwave(new V3(x,.1,z+.5),9,0xffe0a0);M.sparks(new V3(x,4,z+.4),40,0xfff0b0,9);M.sparks(new V3(x,7,z+.4),30,0x9ae8ff,8);
    [523,659,784,1046,1318].forEach((f,i)=>M.tone(f,.7,'triangle',.06,null,i*.07));M.noise(.8,.25,1200,'lowpass');M.shake=Math.max(M.shake,.45);gate.portal.visible=true;}
  if(t0<2.4&&t>=2.4){M.toast('The gate is open!','gold');M.sfx.win();}
  const f=clamp((t-1.4)/1.6,0,1);if(t>=1.4){gate.flash.material.opacity=Math.max(0,1-(t-1.4)*1.1);gate.flash.scale.setScalar(4+(t-1.4)*18);gate.barrier.material.opacity=.75*(1-f);gate.barrier.scale.set(1+f*.15,1+f*.1,1);gate.portal.material.opacity=.7*f;}
  else{gate.barrier.material.opacity=.75+Math.sin(t*30)*.2;gate.crest.material.emissiveIntensity=.4+t*1.2;}
  if(t>3.2){gate.flash.visible=false;setGateOpen(true);}}
function enterGate(){gateBusy=true;M.noise(1,.2,900,'bandpass');M.tone(300,.9,'sine',.08,1200);M.sparks(new V3(M.player.pos.x,1,M.player.pos.z),20,0xfff0b0,5);
  M.goToRegion('clockrealm',{spawn:new V3(1200,0,30),facing:Math.PI});setTimeout(()=>gateBusy=false,3000);}
Object.assign(R,{
  env:{background:new THREE.Color(0x1a0c3a),fog:{color:0x2e1858,near:45,far:200},hemi:{sky:0x8a7cff,ground:0x24123e,intensity:.8},sun:{color:0xd2c4ff,intensity:1.15,offset:new V3(-45,60,10)},exposure:1.05},
  onEnter(from){shineOn();refreshGate(false);sky.position.copy(M.camera.position);
    if(from==='clockrealm'){M.player.pos.set(600,0,-16.8);M.player.vel.set(0,0,0);M.player.checkpoint.set(600,0,-16.8);M.player.facing=0;if(window.__game)window.__game.camYaw=Math.PI;M.setFlag('realmVisited',true);}
    if(from==='tutorial'&&!M.getFlag('afterlightWelcomed')){M.setFlag('afterlightWelcomed',true);banner();welcomeT=2.2;}
    else if(from==='tutorial')setTimeout(()=>M.toast('Welcome back to Afterlight!','gold'),300);},
  onExit(){shineOff();},
  onFall(){M.toast('Whoops! The void bounced you back. Mind the edges!','warn');},
  onTick(dt){const t=M.time,p=M.player,cam=M.camera.position;
    sky.position.copy(cam);for(const a of sky.userData.aur)a.material.map.offset.x=(t*.012)%1;
    clouds.position.set(cam.x,-36,cam.z);clouds.material.map.offset.set((cam.x-260)/90+t*.004,-(cam.z+260)/90);
    {const m=motes,L=m.L;for(let i=0;i<m.n;i++){const k=i*3;let x=m.base[k]+m.vel[k]*t+Math.sin(t*.5+i)*.4-cam.x+L/2,y=m.base[k+1]+m.vel[k+1]*t-cam.y+L*.25,z=m.base[k+2]+m.vel[k+2]*t-cam.z+L/2;
      x=((x%L)+L)%L;y=((y%(L*.5))+L*.5)%(L*.5);z=((z%L)+L)%L;m.pos[k]=cam.x+x-L/2;m.pos[k+1]=cam.y+y-L*.25;m.pos[k+2]=cam.z+z-L/2;}m.p.geometry.attributes.position.needsUpdate=true;}
    // lightwell
    lightwell.crystal.rotation.y=t*.5;lightwell.crystal.position.y=4.2+Math.sin(t*1.1)*.25;lightwell.rings[0].rotation.z=t*.7;lightwell.rings[1].rotation.z=-t*.45;lightwell.rings[0].position.y=lightwell.rings[1].position.y=lightwell.crystal.position.y;
    lightwell.halo.position.y=lightwell.crystal.position.y;lightwell.halo.material.opacity=.55+Math.sin(t*1.7)*.15;lightwell.light.intensity=55+Math.sin(t*1.7)*8;
    {const f=lightwell.motes;for(let i=0;i<f.ph.length;i++){const q=f.ph[i];q.y+=dt*q.s;if(q.y>7){q.y=0;q.a=rand(0,6.28);q.r=rand(.3,2.2);}const a=q.a+q.y*.6;f.pos.set([600+Math.cos(a)*q.r*(1-q.y/10),.7+q.y,Math.sin(a)*q.r*(1-q.y/10)],i*3);}f.pts.geometry.attributes.position.needsUpdate=true;}
    // lumen hover
    lumen.fl.position.y=Math.sin(t*1.6)*.1+.08;lumen.flame.scale.set(.35+Math.sin(t*9)*.04,.6+Math.sin(t*7)*.08,1);lumen.marker.visible=!M.getFlag('metLumen');lumen.marker.position.y=3+Math.sin(t*4)*.12;
    if(welcomeT>0){welcomeT-=dt;if(welcomeT<=0){M.toast('Lumen: "Boltley! Over here, by the Lightwell!"','good');chime();}}
    updateShine(dt,t);
    // gate
    refreshGate(true);
    if(gate.anim>=0){const t0=gate.anim;gate.anim+=dt;gateOpenFx(t0,gate.anim);}
    else if(!gate.open){gate.barrier.material.opacity=.6+Math.sin(t*3)*.12;}
    gate.barrier.material.map.offset.y=-t*.25;
    if(gate.open){gate.portal.material.map.rotation=-t*.8;}
    const inX=Math.abs(p.pos.x-GATE.x)<GATE.hw-.1;
    if(inX&&p.pos.y<6){if(gate.open&&gate.anim<0&&p.pos.z<GATE.z+.05&&p.pos.z>GATE.z-1.6&&!gateBusy&&!M.regionLock)enterGate();
      else if(!gate.open&&p.pos.z>GATE.z&&p.pos.z<GATE.z+1.6){const todo=MAIN_IDS.filter(id=>!isDone(id));
        M.toast(gate.anim>=0?'The gate is opening — hold on!':todo.length===2?'Sealed! Get the gate key (Corrupted Sector) and repair the Spirit Clock Tower.':todo[0]==='databots'?'One lock left: get the gate key from the Corrupted Sector!':'One lock left: repair the Spirit Clock Tower!','warn');}}},
  objective(){const ck=s=>s==='done'?'✔':s==='active'?'▸':'○';let o='<b>AFTERLIGHT</b> · hub';
    if(!M.getFlag('metLumen'))o+='<div class="ch active">▸ Talk to <b>Lumen</b> by the Lightwell</div>';
    o+=`<div><b>MAIN</b> — opens the gate${bothDone()?' ✔':''}</div>`;
    const mains=M.challenges.filter(c=>c.region==='afterlight'&&c.kind==='main');
    for(const id of MAIN_IDS){const c=chal(id),st=isDone(id)?'done':c?c.state:'todo';o+=`<div class="ch ${st}">${ck(st)} ${c?c.name:MAIN_NAMES[id]}${st!=='done'&&c&&c.progress?' — '+c.progress:''}</div>`;}
    for(const c of mains)if(!MAIN_IDS.includes(c.id))o+=`<div class="ch ${c.state}">${ck(c.state)} ${c.name}${c.state!=='done'&&c.progress?' — '+c.progress:''}</div>`;
    const sd=sides(),n=sd.filter(c=>c.state==='done').length;o+=`<div>Side missions: <b>${n}</b> / ${Math.max(6,sd.length)}</div>`;
    for(const c of sd)o+=`<div class="ch ${c.state}">${ck(c.state)} ${c.name}${c.state==='active'&&c.progress?' — '+c.progress:''}</div>`;
    const cb=chal('clockbolt'),cbDone=(cb&&cb.state==='done')||M.getFlag('clockboltDefeated');
    o+=`<div>Gate: <b>${gate.open?'OPEN ✔':gate.anim>=0?'opening...':bothDone()?'unlocked':'sealed'}</b>${gate.open&&!cbDone?' — walk through it!':!gate.open&&gate.anim<0&&bothDone()?' — go to the gate!':''}</div>`;
    if(cbDone)o+='<div class="ch done">✔ Level 2: Corrupted Clockbolt defeated</div>';return o;}});
if(M.currentRegion==='afterlight'){shineOn();}

// debug / API for other modules and tests
M.afterlight={zones:ZONES,bridges:BRIDGES,plaza:PLAZA,gate:{get open(){return gate.open;},get opening(){return gate.anim>=0;},pos:new V3(GATE.x,0,GATE.z),forceOpen:()=>{if(!gate.open&&gate.anim<0)gate.anim=0;},sockets:gate.sockets},
  lumen,sky,colliders:COLS,isDone,banner,returnSpawn:new V3(600,0,-16.8)};
