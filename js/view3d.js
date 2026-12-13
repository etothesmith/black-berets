'use strict';
/* ============================================================
   VIEW3D — third-person and first-person views.
   A three.js scene rebuilt from the same map, art and game state the
   isometric renderer uses. The simulation is untouched: this file only
   draws, moves the camera, and translates taps back into map coordinates.
   Grid (x,y) -> three (X=x, Z=y), Y is up. 1 iso pixel = K3 units.
   ============================================================ */
const K3=0.02;
const V3={mode:'iso',yaw:-3*PI/4,pitch:.38,dist:5,fpPitch:0,ok:null,map:null,dirty:false,lastBuild:0,
  actors:new Map(),bills:[],cones:new Map(),lampLights:[],texCache:new Map(),lookT:0,forceHit:undefined,realTap:null};
const V3_EYE=1.0;

V3.supported=function(){if(V3.ok!==null)return V3.ok;
  try{const t=document.createElement('canvas');V3.ok=!!(window.THREE&&(t.getContext('webgl2')||t.getContext('webgl')));}catch(e){V3.ok=false;}return V3.ok;};
V3.active=function(){return V3.mode!=='iso'&&!!G&&!G.demo&&!!MAP&&(UI.mode==='play'||UI.mode==='pause')&&!UI.tour&&!UI.photo&&V3.supported();};

/* ---------- renderer setup ---------- */
V3.init=function(){if(V3.r)return true;if(!V3.supported())return false;
  const c3=document.createElement('canvas');c3.id='c3';cv.parentNode.insertBefore(c3,cv);V3.c3=c3;
  const mobile=matchMedia('(pointer:coarse)').matches;V3.mobile=mobile;
  const r=new THREE.WebGLRenderer({canvas:c3,antialias:!mobile,powerPreference:'high-performance'});
  V3.basePR=Math.min(devicePixelRatio||1,mobile?1.3:1.75);V3.prK=1;r.setPixelRatio(V3.basePR);r.outputEncoding=THREE.sRGBEncoding;
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;V3.r=r;
  V3.scene=new THREE.Scene();V3.cam=new THREE.PerspectiveCamera(60,1,.05,140);
  V3.resize();addEventListener('resize',V3.resize);
  V3.glowTex=radialTex(128,[[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.45)'],[1,'rgba(255,255,255,0)']]);
  V3.shadowTex=radialTex(64,[[0,'rgba(0,0,0,.55)'],[.6,'rgba(0,0,0,.25)'],[1,'rgba(0,0,0,0)']]);
  V3.smokeTex=radialTex(128,[[0,'rgba(210,214,220,.9)'],[.55,'rgba(190,195,205,.45)'],[1,'rgba(180,185,195,0)']]);
  V3.unitPlane=new THREE.PlaneGeometry(1,1).translate(.5,.5,0);
  return true;};
V3.resize=function(){if(!V3.r)return;V3.r.setSize(innerWidth,innerHeight,false);V3.c3.style.width=innerWidth+'px';V3.c3.style.height=innerHeight+'px';
  V3.cam.aspect=innerWidth/Math.max(1,innerHeight);V3.cam.updateProjectionMatrix();};
function radialTex(n,stops){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
  for(const[o,col]of stops)g.addColorStop(o,col);x.fillStyle=g;x.fillRect(0,0,n,n);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
function imgTex(img,repeat){let t=V3.texCache.get(img);if(!t){t=new THREE.Texture(img);t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;
  t.anisotropy=V3.r.capabilities.getMaxAnisotropy();if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}V3.texCache.set(img,t);}return t;}
/* keep only the warm bright pixels of a facade (lit windows) for an emissive map */
function windowGlowTex(img){const k='glow:'+img.src;if(V3.texCache.has(k))return V3.texCache.get(k);
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);
  try{const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4){const r=p[i],g=p[i+1],b=p[i+2],l=.3*r+.59*g+.11*b,warm=r>b+30&&g>b+10;
      const k2=warm&&l>140?Math.min(1,(l-140)/70):0;p[i]=r*k2;p[i+1]=g*k2;p[i+2]=b*k2;}x.putImageData(d,0,0);}catch(e){x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;V3.texCache.set(k,t);return t;}

/* ---------- theme / mood ---------- */
function moodFor(){const th=THEME(),dark=(MISSION.light&&MISSION.light.dark)||.6;
  if(th==='algiers')return{bg:0x1d1a2a,fog:0x2a2436,fogD:.03,amb:0x6a6080,ambI:.7,hemiS:0x8a90c0,hemiG:0x3a2a20,hemiI:.55,moon:0xb0b8ff,moonI:.55,lamp:0xffb060};
  if(th==='arctic')return{bg:0x1a2230,fog:0x6a7a90,fogD:.03,amb:0x8090a8,ambI:.8,hemiS:0xc0d0ff,hemiG:0x404850,hemiI:.6,moon:0xd0e0ff,moonI:.7,lamp:0xffd090};
  const k=1-(dark-.5)*.8;return{bg:0x080b14,fog:0x0d1220,fogD:.038+(dark-.5)*.02,amb:0x4a5478,ambI:.62*k,hemiS:0x5a6898,hemiG:0x1c1612,hemiI:.5*k,moon:0x8fa0e0,moonI:.42*k,lamp:0xffb868};}

/* ---------- world build ---------- */
const H3_CITY={'#':1.8,H:2.8,B:3.6,T:8.2,O:3.0};
function tileH(t){const th=THEME();if(t==='T')return th==='city'?H3_CITY.T:0;if(th==='algiers'){if(t==='#')return 2.0;if(t==='H')return 3.0;if(t==='B')return 4.2;}
  if(t==='T'&&th==='arctic')return 0;return H3_CITY[t]||0;}
function heightAt(x,y){const tx=Math.floor(x),ty=Math.floor(y);if(!inMap(tx,ty))return 9;return tileH(MAP.t[ty][tx]);}
V3.heightAt=heightAt;

V3.build=function(){
  const S=V3.scene;if(V3.world){S.remove(V3.world);V3.world.traverse(o=>{if(o.geometry&&o.geometry!==V3.unitPlane)o.geometry.dispose();if(o.material&&o.material.dispose&&!o.material.shared)o.material.dispose();});}
  for(const a of V3.actors.values())S.remove(a.g);V3.actors.clear();for(const c of V3.cones.values())S.remove(c);V3.cones.clear();
  const W=new THREE.Group();V3.world=W;S.add(W);V3.bills=[];V3.lamps=[];V3.map=MAP;V3.theme=THEME();V3.dirty=false;V3.lastBuild=performance.now();
  const M=moodFor();V3.mood=M;S.background=new THREE.Color(M.bg);S.fog=new THREE.FogExp2(M.fog,M.fogD);
  W.add(new THREE.AmbientLight(M.amb,M.ambI));W.add(new THREE.HemisphereLight(M.hemiS,M.hemiG,M.hemiI));
  const moon=new THREE.DirectionalLight(M.moon,M.moonI);moon.position.set(-20,40,-12);W.add(moon);
  buildFloor3();buildWalls3();buildProps3();buildFX3();buildSky3();
  V3.lampLights=[];const n=V3.mobile?2:4;for(let i=0;i<n;i++){const L=new THREE.PointLight(M.lamp,0,8.5,1.6);W.add(L);V3.lampLights.push(L);}
};

function buildFloor3(){
  const TS=MAP.w*MAP.h>4000?24:32,cw=Math.min(8192,MAP.w*TS),ch=Math.min(8192,MAP.h*TS);
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const f=c.getContext('2d'),sx=cw/MAP.w,sy=ch/MAP.h,th=THEME();
  const col={water:'#16222c',dock:'#5a4430',road:th==='algiers'?'#8a7a64':'#2e3036',pave:'#6e6a64',lot:'#5a4a3a',sand:'#c8b48c',sandlot:'#a8946c',gravel:'#9aa0a8',
    extraction:'#4a3a2a',snow:'#d8e0ea',ice:'#c8dce8',concrete:'#80848a',chasm:'#0a0c12',rail:'#7a7466',bridge:'#3a3f46'};
  const pats={};
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x],k=floorKind(t,x,y);
    f.fillStyle=col[k]||'#555';f.fillRect(x*sx,y*sy,sx+.5,sy+.5);
    const tex=ART.tiles[k];if(tex){let p=pats[k];if(!p){p=f.createPattern(tex.img,'repeat');if(p.setTransform)p.setTransform(new DOMMatrix().scale((tex.s.tiles||4)*sx/tex.img.width));pats[k]=p;}
      f.fillStyle=p;f.fillRect(x*sx,y*sy,sx+.5,sy+.5);}
    if(k==='road'&&th==='city'){const R=(xx,yy)=>{const q=tileAt(xx,yy);return q==='r'||q==='A';};
      if(R(x+1,y)!==R(x-1,y)||R(x,y+1)!==R(x,y-1)){f.strokeStyle='rgba(235,200,80,.55)';f.lineWidth=sx*.06;f.setLineDash([sx*.25,sx*.25]);f.beginPath();
        if(R(x,y-1)&&R(x,y+1)&&!(R(x-1,y)&&R(x+1,y))){const s=R(x+1,y)?1:0;f.moveTo((x+s)*sx,y*sy);f.lineTo((x+s)*sx,(y+1)*sy);}else{const s=R(x,y+1)?1:0;f.moveTo(x*sx,(y+s)*sy);f.lineTo((x+1)*sx,(y+s)*sy);}
        f.stroke();f.setLineDash([]);}}
    if(k==='pave'){for(const[dx,dy]of[[0,-1],[-1,0],[1,0],[0,1]]){const q=tileAt(x+dx,y+dy);if(q==='r'||q==='A'){f.fillStyle='rgba(215,210,200,.6)';
      if(dx===0)f.fillRect(x*sx,(y+(dy>0?1:0))*sy-sy*.05,sx,sy*.1);else f.fillRect((x+(dx>0?1:0))*sx-sx*.05,y*sy,sx*.1,sy);}}}
    if(k==='rail'||k==='bridge'){f.fillStyle='#4a3a2a';for(let q=0;q<4;q++)f.fillRect((x+q/4+.08)*sx,(y+.25)*sy,sx*.08,sy*.5);f.fillStyle='#9aa0a8';f.fillRect(x*sx,(y+.36)*sy,sx,sy*.05);f.fillRect(x*sx,(y+.6)*sy,sx,sy*.05);}
    if(k==='extraction'){f.fillStyle='rgba(110,230,90,.28)';f.fillRect((x+.08)*sx,(y+.08)*sy,sx*.84,sy*.84);}
    // ambient occlusion at the foot of walls
    if(!tileH(t)){let ao=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(tileH(tileAt(x+dx,y+dy))>0)ao++;
      if(ao){for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){if(!(tileH(tileAt(x+dx,y+dy))>0))continue;const g=f.createLinearGradient(
        dx>0?(x+1)*sx:dx<0?x*sx:0,dy>0?(y+1)*sy:dy<0?y*sy:0,dx>0?(x+.55)*sx:dx<0?(x+.45)*sx:0,dy>0?(y+.55)*sy:dy<0?(y+.45)*sy:0);
        if(dx===0&&dy===0)continue;g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');f.fillStyle=g;f.fillRect(x*sx,y*sy,sx,sy);}}}
  }
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=V3.r.capabilities.getMaxAnisotropy();
  const g=new THREE.PlaneGeometry(MAP.w,MAP.h).rotateX(-PI/2).translate(MAP.w/2,0,MAP.h/2);
  const wet=!!MISSION.rain&&THEME()!=='arctic';const m=new THREE.Mesh(g,wet?new THREE.MeshPhongMaterial({map:t,shininess:60,specular:0x3a4250}):new THREE.MeshLambertMaterial({map:t}));V3.world.add(m);V3.floor=m;
  // water surface: a second layer that catches light and slowly drifts
  const wt=ART.tiles.water;if(wt){const pos=[],uv=[],idx=[];let n=0;
    for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){if(floorKind(MAP.t[y][x],x,y)!=='water')continue;
      pos.push(x,.02,y,x+1,.02,y,x+1,.02,y+1,x,.02,y+1);uv.push(x/4,y/4,(x+1)/4,y/4,(x+1)/4,(y+1)/4,x/4,(y+1)/4);idx.push(n,n+2,n+1,n,n+3,n+2);n+=4;}
    if(n){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
      const tex=imgTex(wt.img,true).clone();tex.needsUpdate=true;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
      const mat=new THREE.MeshPhongMaterial({map:tex,transparent:true,opacity:.75,shininess:90,specular:0x6a7a8a});V3.water=new THREE.Mesh(geo,mat);V3.world.add(V3.water);}}
}

/* walls are merged per material: one draw call per facade type */
function buildWalls3(){
  const th=THEME(),groups=new Map();
  const grp=(key,mat)=>{let g=groups.get(key);if(!g){g={mat,pos:[],uv:[],nrm:[],idx:[],n:0};groups.set(key,g);}return g;};
  const wallTex=k=>{const w=ART.walls[(th==='algiers'?'alg_':'')+k]||ART.walls[k]||ART.walls.wall;return w&&w.side?w.side:null;};
  const facade=(img,glow,colr)=>{if(!img)return new THREE.MeshLambertMaterial({color:colr||0x6a3a30});
    const m={map:imgTex(img,true)};if(glow&&th!=='algiers'){m.emissiveMap=windowGlowTex(img);m.emissive=new THREE.Color(0xffd29a);m.emissiveIntensity=1.1;}return new THREE.MeshLambertMaterial(m);};
  const brick=wallTex('wall'),store=wallTex('storefront'),ten=wallTex('building'),ware=ART.walls[(th==='algiers'?'alg_':'')+'warehouse'];
  const mats={
    brick:facade(brick,true,0x7a3d30),store:facade(store,true,0x7d5236),ten:facade(ten,true,0x6b3b2e),
    ware:ware&&ware.side?facade(ware.side,false):new THREE.MeshLambertMaterial({map:metalTex(),color:th==='algiers'?0xd4a465:0x8a8c92}),
    roof:new THREE.MeshLambertMaterial({color:th==='algiers'?0xe6dfd0:th==='arctic'?0xe8eef4:0x2a2a30}),
    dome:new THREE.MeshLambertMaterial({color:0xe8e4da})};
  const quad=(g,a,b,c,d,ua,ub,va,vb,nx,ny,nz)=>{g.pos.push(...a,...b,...c,...d);g.uv.push(ua,va,ub,va,ub,vb,ua,vb);for(let i=0;i<4;i++)g.nrm.push(nx,ny,nz);
    g.idx.push(g.n,g.n+1,g.n+2,g.n,g.n+2,g.n+3);g.n+=4;};
  // a side face from y0 to y1 at edge (x0,z0)->(x1,z1), outward normal n, texture copy tw x th
  const side=(g,x0,z0,x1,z1,y0,y1,nx,nz,tw,thh,uOff)=>{const len=Math.hypot(x1-x0,z1-z0),u0=uOff/tw,u1=(uOff+len)/tw;
    quad(g,[x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],u0,u1,y0/thh,y1/thh,nx,0,nz);};
  const bands=t=>{const h=tileH(t);if(th==='algiers')return[{m:'brick',y0:0,y1:h,tw:2.2,th:2.2,key:'alg'}];
    if(t==='T')return[{m:'store',y0:0,y1:2.8,tw:2.8,th:2.8},{m:'ten',y0:2.8,y1:h,tw:2.6,th:2.6,off:2.8}];
    if(t==='H')return[{m:'store',y0:0,y1:h,tw:2.8,th:2.8}];if(t==='B')return[{m:'ware',y0:0,y1:h,tw:3,th:3.6}];
    if(t==='O')return[{m:th==='algiers'?'brick':'dome',y0:0,y1:h,tw:2.2,th:2.2}];return[{m:'brick',y0:0,y1:h,tw:2.6,th:2.6}];};
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x],h=tileH(t);if(!h)continue;
    for(const b of bands(t)){const g=grp(b.m,mats[b.m]);const sideOf=(nx,ny)=>{const nt=tileAt(x+nx,y+ny),nh=inMap(x+nx,y+ny)?tileH(nt):0;return nh<b.y1-.01?Math.max(nh,b.y0):null;};
      const shiftV=(v)=>v;let lo;
      const uvOffY=b.off||0;
      if((lo=sideOf(0,1))!==null)sideV(g,x,y+1,x+1,y+1,lo,b,0,1,x);
      if((lo=sideOf(0,-1))!==null)sideV(g,x+1,y,x,y,lo,b,0,-1,-x-1);
      if((lo=sideOf(1,0))!==null)sideV(g,x+1,y+1,x+1,y,lo,b,1,0,-y-1);
      if((lo=sideOf(-1,0))!==null)sideV(g,x,y,x,y+1,lo,b,-1,0,y);}
    const r=grp('roof',mats.roof);quad(r,[x,h,y],[x,h,y+1],[x+1,h,y+1],[x+1,h,y],0,1,0,1,0,1,0);}
  function sideV(g,x0,z0,x1,z1,lo,b,nx,nz,uOff){const off=b.off||0;
    const y0=lo,y1=b.y1;quad(g,[x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],uOff/b.tw,(uOff+1)/b.tw,(y0-off)/b.th,(y1-off)/b.th,nx,0,nz);}
  for(const g of groups.values()){if(!g.n)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.nrm,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));geo.setIndex(g.idx);
    V3.world.add(new THREE.Mesh(geo,g.mat));}
}
function metalTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#8c8e94';x.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=8){x.fillStyle=i%16?'rgba(0,0,0,.18)':'rgba(255,255,255,.12)';x.fillRect(i,0,3,256);}
  x.fillStyle='#5a5c62';x.fillRect(70,120,116,136);for(let i=120;i<256;i+=10){x.fillStyle='rgba(0,0,0,.25)';x.fillRect(70,i,116,2);}
  x.fillStyle='rgba(60,40,20,.25)';for(let i=0;i<40;i++)x.fillRect(Math.random()*256,Math.random()*256,2,10+Math.random()*30);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

/* props: painted billboards that always turn to face the camera (like the 2D sprites) */
function addBill(key,x,y,opts={}){const p=ART.props[key];if(!p)return null;const sc=(p.s.scale||.5)*K3*(opts.k||1),w=p.img.width*sc,h=p.img.height*sc;
  const mat=new THREE.MeshLambertMaterial({map:imgTex(p.img),transparent:true,alphaTest:.4,side:THREE.DoubleSide});
  const inner=new THREE.Mesh(V3.unitPlane,mat);inner.scale.set(w,h,1);inner.position.set(-p.s.anchor[0]*sc,-(p.img.height-p.s.anchor[1])*sc+(opts.lift||0),0);
  const g=new THREE.Group();g.add(inner);g.position.set(x,opts.y||0,y);V3.world.add(g);const b={g,inner,flip:!!opts.flip};V3.bills.push(b);
  if(!opts.noShadow)addShadow(x,y,Math.max(.35,Math.min(1.4,w*.45)));return b;}
function addShadow(x,y,r){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*1.4).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:V3.shadowTex,transparent:true,depthWrite:false}));
  m.position.set(x,.012,y);V3.world.add(m);return m;}
function addBox(x,y,w,h,d,color,tex){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial(tex?{map:tex,color}:{color}));m.position.set(x,h/2,y);V3.world.add(m);return m;}
function buildProps3(){
  const th=THEME();
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x],cx=x+.5,cy=y+.5;
    if(t==='L'){addBill('lamp',cx,cy)||addBox(cx,cy,.08,2.4,.08,0x333333);V3.lamps.push({x:cx,y:cy,h:2.35});}
    else if(t==='W')addBill('tower',cx,cy);
    else if(t==='R')addBill('mast',cx,cy);
    else if(t==='P')addBill('generator',cx,cy)||addBox(cx,cy,.8,.7,.6,0x556070);
    else if(t==='o')addBill('drums',cx,cy)||addBox(cx,cy,.6,.8,.6,0x8a3a20);
    else if(t==='X')addBill('rocks',cx,cy);
    else if(t==='x')addBill('wreck',cx,cy);
    else if(t==='A')addBill('car',cx,cy)||addBox(cx,cy,.9,.6,1.6,0x5a2020);
    else if(t==='g')addBill('bush',cx,cy)||addBox(cx,cy,.9,.7,.9,0x2a4a2a);
    else if(t==='T'&&th==='algiers')addBill('palm',cx,cy);
    else if(t==='T'&&th==='arctic')addBox(cx,cy,.6,3,.6,0x2a3a2a);
    else if(t==='c'){if(MISSION.crate==='container')addBox(cx,cy,.96,1.25,.96,[0x8a3a2a,0x2a4a6a,0x3a5a3a,0x7a6a2a][Math.floor(hash(x,y,3)*4)],metalTex());else addBill('crate',cx,cy)||addBox(cx,cy,.8,.8,.8,0x6a5030);}
    else if(t==='f')addFence(x,y);
    else if(t==='Y')addBars(x,y);
    else if(t==='U'){addBox(cx,cy,1,.7,1,0x22262c);}
    else if(t==='M'){const m=new THREE.Mesh(new THREE.CylinderGeometry(.35,.45,8,12),new THREE.MeshLambertMaterial({color:0xe8e8e8}));m.position.set(cx,4,cy);V3.world.add(m);}
  }
  for(const d of MISSION.decor||[]){const cx=d.x+.5,cy=d.y+.5;
    if(d.k==='sign')addSign(d,cx,cy);
    else if(d.k==='cross'){addBox(cx,cy,.06,.5,.06,0xe8dcc0).position.y=1.8;}
    else if(ART.props[d.k])addBill(d.k,cx,cy,{k:d.k==='ship'?1:1});}
}
function addFence(x,y){if(!V3.fenceTex){const c=document.createElement('canvas');c.width=c.height=64;const f=c.getContext('2d');f.strokeStyle='rgba(190,195,200,.85)';f.lineWidth=1.4;
    for(let i=-64;i<128;i+=8){f.beginPath();f.moveTo(i,0);f.lineTo(i+64,64);f.stroke();f.beginPath();f.moveTo(i+64,0);f.lineTo(i,64);f.stroke();}
    V3.fenceTex=new THREE.CanvasTexture(c);V3.fenceTex.wrapS=V3.fenceTex.wrapT=THREE.RepeatWrapping;}
  const horiz=tileAt(x-1,y)==='f'||tileAt(x+1,y)==='f'||!(tileAt(x,y-1)==='f'||tileAt(x,y+1)==='f');
  const mat=new THREE.MeshLambertMaterial({map:V3.fenceTex,transparent:true,alphaTest:.3,side:THREE.DoubleSide});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1.3),mat);m.position.set(x+.5,.65,y+.5);if(!horiz)m.rotation.y=PI/2;V3.world.add(m);
  for(const s of[-.5,.5]){const p=addBox(horiz?x+.5+s:x+.5,horiz?y+.5:y+.5+s,.05,1.4,.05,0x777b80);}}
function addBars(x,y){for(let i=0;i<6;i++){addBox(x+.1+i*.16,y+.5,.04,1.6,.04,0x3a3d42);}}
function addSign(d,cx,cy){const c=document.createElement('canvas'),f=c.getContext('2d');f.font='bold 40px "Arial Black",Impact,sans-serif';const w=f.measureText(d.text).width+36;c.width=Math.ceil(w);c.height=64;
  const neon=d.text.indexOf('HALBERD')>=0?'#ff8a3a':d.text.indexOf('PANTHER')>=0||d.text.indexOf('FREE')>=0||d.text.indexOf('PEOPLE')>=0?'#7fe06b':'#ffd36a';
  f.fillStyle='rgba(15,12,12,.92)';f.fillRect(0,0,c.width,64);f.strokeStyle=neon;f.lineWidth=4;f.strokeRect(3,3,c.width-6,58);f.font='bold 40px "Arial Black",Impact,sans-serif';f.fillStyle=neon;f.textAlign='center';f.fillText(d.text,c.width/2,47);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const h=.42,wu=h*c.width/64;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(wu,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,toneMapped:false}));
  // mount on the nearest wall face if there is one, else float like a billboard
  let placed=false;for(const[dx,dy,ry]of[[0,-1,0],[0,1,PI],[-1,0,PI/2],[1,0,-PI/2]]){if(tileH(tileAt(d.x+dx,d.y+dy))>1.5){m.position.set(cx+dx*.45,1.95,cy+dy*.45);m.rotation.y=ry;placed=true;break;}}
  if(!placed){m.position.set(cx,(d.z||34)*K3+.3,cy);V3.bills.push({g:m,inner:m,sign:true});}V3.world.add(m);
  const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:V3.glowTex,color:neon,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));gl.scale.set(wu*1.6,1.2,1);gl.position.copy(m.position);V3.world.add(gl);}

/* light pools, glows, rain, particles, tracers */
function buildFX3(){const W=V3.world,M=V3.mood;
  for(const L of V3.lamps){const pool=new THREE.Mesh(new THREE.PlaneGeometry(6,6).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:V3.glowTex,color:M.lamp,transparent:true,opacity:.32,depthWrite:false,blending:THREE.AdditiveBlending}));
    pool.position.set(L.x,.018,L.y);W.add(pool);
    const head=new THREE.Sprite(new THREE.SpriteMaterial({map:V3.glowTex,color:M.lamp,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));head.scale.set(1.1,1.1,1);head.position.set(L.x,L.h,L.y);W.add(head);}
  // rain / snow
  const snowy=THEME()==='arctic'||/snow/i.test(MISSION.sub||'');V3.rain=null;if(MISSION.rain||snowy){const n=V3.mobile?700:1600,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=Math.random()*30-15;pos[i*3+1]=Math.random()*12;pos[i*3+2]=Math.random()*30-15;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const snow=snowy;V3.rain=new THREE.Points(g,new THREE.PointsMaterial({color:snow?0xffffff:0x9fb0c8,size:snow?.07:.035,transparent:true,opacity:snow?.9:.55,depthWrite:false}));V3.rain.snow=snow;W.add(V3.rain);}
  // particles + tracers (refilled every frame)
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(600*3),3));pg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(600*3),3));
  V3.parts=new THREE.Points(pg,new THREE.PointsMaterial({size:.07,vertexColors:true,depthWrite:false}));V3.parts.frustumCulled=false;W.add(V3.parts);
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(40*6),3));tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(40*6),3));
  V3.tracers=new THREE.LineSegments(tg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9}));V3.tracers.frustumCulled=false;W.add(V3.tracers);
  V3.smokePool=[];V3.selRing=new THREE.Mesh(new THREE.RingGeometry(.3,.38,32).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x7fe06b,transparent:true,opacity:.9,depthWrite:false,toneMapped:false,fog:false}));W.add(V3.selRing);
  V3.moveMark=new THREE.Mesh(new THREE.RingGeometry(.12,.2,24).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false,toneMapped:false,fog:false}));W.add(V3.moveMark);
}

/* ---------- actors ---------- */
function lookKeyOf(u,isCmd){if(isCmd)return u.key==='veil'&&u.disguised?'veil_uniform':u.key;return u.type==='police'?(ART.actors.police?'police':'guard'):u.type==='officer'||u.type==='general'?u.type:u.dog?'dog':u.civ?'scientist':'guard';}
function actorRec(u,isCmd){const id=(isCmd?'c':'g')+(isCmd?u.id:u.idn);let a=V3.actors.get(id);
  if(!a){const g=new THREE.Group(),mat=new THREE.MeshLambertMaterial({transparent:true,alphaTest:.45,side:THREE.DoubleSide});
    const inner=new THREE.Mesh(V3.unitPlane,mat);g.add(inner);const sh=new THREE.Mesh(new THREE.PlaneGeometry(.7,.45).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:V3.shadowTex,transparent:true,depthWrite:false}));
    sh.position.y=.014;V3.scene.add(g);V3.scene.add(sh);a={id,g,inner,mat,sh,tex:null,img:null,cv:null};V3.actors.set(id,a);}
  a.seen=V3.frame;return a;}
/* direction row as seen from the 3D camera (same 8 sectors as the iso sheets) */
function dirFromCam(f){const fx=Math.cos(f),fy=Math.sin(f),cy=V3.yaw;const sx=fx*-Math.sin(cy)+fy*Math.cos(cy),down=-(fx*Math.cos(cy)+fy*Math.sin(cy));
  let a=Math.atan2(down,sx);if(a<0)a+=TAU;return DIR_NAMES[Math.round(a/(TAU/8))%8];}
function updateActor3(u,isCmd){
  const a=actorRec(u,isCmd),lk=lookKeyOf(u,isCmd),set=ART.actors[lk];
  const anim=isCmd&&u.swim&&!u.dead?'swim':animOf(u,isCmd),key=(isCmd?'c':'g')+(isCmd?u.id:u.idn),t=animTime(key,anim);
  const hidden=(isCmd&&V3.mode==='1st'&&u.id===G.sel)||(isCmd&&u.freed===false&&false)||(!isCmd&&(u.carriedBy>=0||u.stashed||u.sunk));
  a.g.visible=!hidden;a.sh.visible=!hidden&&!u.dead;if(hidden)return;
  const y0=(u.z||0)*K3+(isCmd&&u.swim?-.25:0);a.g.position.set(u.x,y0,u.y);a.sh.position.set(u.x,.014+(u.z||0)*K3,u.y);
  let A=set&&(set[anim]||(anim==='crawl'&&set.crouch)||(anim==='carry'&&set.walk)||(anim==='run'&&set.walk)||(anim==='crouch'&&set.idle)||(anim==='dead'&&set.die)||set.idle);
  if(anim==='swim'&&set&&!set.swim)A=set.idle;
  if(!A||u.rail||(!isCmd&&u.type==='boat')){canvasActor(a,u,isCmd);return;}
  const s=A.s;let dn=dirFromCam(u.facing),flip=false,row=s.dirs.indexOf(dn);if(row<0&&MIRROR[dn]){row=s.dirs.indexOf(MIRROR[dn]);flip=row>=0;}if(row<0)row=0;
  const fpsK=(A===set.walk&&anim==='run')?1.7:(A===set.walk&&anim==='carry')?.75:1;let fr=Math.floor(t*s.fps*fpsK);fr=s.once||anim==='dead'?Math.min(s.frames-1,fr):fr%s.frames;if(anim==='dead')fr=s.frames-1;
  if(a.img!==A.img){a.img=A.img;a.tex=imgTex(A.img).clone();a.tex.needsUpdate=true;a.mat.map=a.tex;a.mat.needsUpdate=true;a.sheet=A;}
  const cols=A.img.width/s.frame[0],rows=A.img.height/s.frame[1];
  a.tex.repeat.set((flip?-1:1)/cols,1/rows);a.tex.offset.set((flip?fr+1:fr)/cols,1-(row+1)/rows);
  const sc=s.scale*K3,w=s.frame[0]*sc,h=s.frame[1]*sc;a.inner.scale.set(w,h,1);a.inner.position.set(-s.anchor[0]*sc,-(s.frame[1]-s.anchor[1])*sc,0);
  a.inner.rotation.set(0,0,0);a.g.rotation.set(0,0,0);a.g.scale.set(1,1,1);
  const proc=s.frames===1||(A!==set[anim]&&A!==set.walk);
  if(anim==='dead'){a.g.rotation.set(-PI/2,0,0,'YXZ');a.g.rotation.y=-u.facing+PI/2;a.g.position.y=.03+(u.z||0)*K3;a.inner.position.set(-w/2,-h*.55,0);return;}
  if(proc){const mv=anim==='walk'||anim==='run'||anim==='crawl'||anim==='carry'||anim==='swim',sp=anim==='run'?14:anim==='crawl'?6:9;
    const bob=mv?Math.abs(Math.sin(t*sp))*(anim==='run'?2.6:1.6):Math.sin(t*1.6)*.35;const low=anim==='crouch'||anim==='crawl'?.76:anim==='carry'?.95:1;
    a.g.position.y+=bob*K3;a.g.scale.set(1+(1-low)*.25,low,1);}
  if(u.roll){a.g.scale.set(1.15,.62,1);}
  // the selected commando glows a touch so she reads in the dark
  
}
/* anything without painted sheets (dogs, boats, trains) is drawn by the 2D renderer into a small texture */
function canvasActor(a,u,isCmd){if(!a.cv){a.cv=document.createElement('canvas');a.cv.width=a.cv.height=u.rail||u.type==='boat'?256:128;a.ctex=new THREE.CanvasTexture(a.cv);a.ctex.encoding=THREE.sRGBEncoding;a.mat.map=a.ctex;a.mat.needsUpdate=true;a.img=null;}
  const c=a.cv.getContext('2d'),N=a.cv.width;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,N,N);const[px,py]=P(u.x,u.y,u.z||0);c.translate(N/2-px,N*.8-py);
  try{drawActor(c,u,isCmd);}catch(e){}a.ctex.needsUpdate=true;const w=N*K3;a.inner.scale.set(w,w,1);a.inner.position.set(-w/2,-w*.2,0);a.g.rotation.set(0,0,0);a.g.scale.set(1,1,1);}

/* vision cones on the ground (near = bright, far = pale) */
function updateCone3(g){let m=V3.cones.get(g.idn);const show=!g.dead&&(G.showCones||g.focus||g.state!=='patrol');
  if(!show){if(m)m.visible=false;return;}
  RS.rays[g.idn]=null;ensureRays(g);const R=RS.rays[g.idn],n=R.length-1,a0=g.facing-g.fov/2,y=.03+(g.z||0)*K3*0;
  if(!m){m=new THREE.Group();for(let L=0;L<2;L++){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((n+2)*3),3));
      const idx=[];for(let i=1;i<=n;i++)idx.push(0,i+1,i);geo.setIndex(idx);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false}));mesh.renderOrder=2;mesh.frustumCulled=false;m.add(mesh);}
    V3.scene.add(m);V3.cones.set(g.idn,m);}
  m.visible=true;const rgb=coneRGB(g).split(',').map(v=>+v/255);
  [[g.near,.42],[g.far,.18]].forEach(([lim,op],L)=>{const mesh=m.children[L],p=mesh.geometry.attributes.position.array;p[0]=g.x;p[1]=y+L*.002;p[2]=g.y;
    for(let i=0;i<=n;i++){const a=a0+g.fov*i/n,d=Math.min(R[i],lim);p[(i+1)*3]=g.x+Math.cos(a)*d;p[(i+1)*3+1]=y+L*.002;p[(i+1)*3+2]=g.y+Math.sin(a)*d;}
    mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.computeBoundingSphere();mesh.material.color.setRGB(rgb[0],rgb[1],rgb[2]);mesh.material.opacity=op;});
}

/* ---------- camera ---------- */
function camTarget(){const c=G.squad[G.sel]&&!G.squad[G.sel].dead?G.squad[G.sel]:G.squad.find(q=>!q.dead);return c;}
V3.fwd=function(){return{x:Math.cos(V3.yaw),y:Math.sin(V3.yaw)};};
function updateCamera3(dt){const cam3=V3.cam,c=camTarget();if(!c)return;
  const crouch=c.gait==='crouch'||c.roll;const fx=Math.cos(V3.yaw),fy=Math.sin(V3.yaw);
  if(V3.mode==='1st'){const run=c.moving&&(c.gait==='run'||c.runOnce);V3.bobA=(V3.bobA||0)+(c.moving?1:0)*(Math.min(1,dt*6));V3.bobA*=c.moving?1:Math.max(0,1-dt*6);
    const bob=c.moving?Math.sin((c.odo||0)*PI*(run?1.25:1.6))*(run?.045:crouch?.018:.028):0;const eye=(crouch?.66:V3_EYE)+(c.z||0)*K3+(c.swim?-.2:0)+bob;
    V3.fovK=(V3.fovK||74)+((run?81:74)-(V3.fovK||74))*Math.min(1,dt*4);cam3.fov=V3.fovK;
    const px=c.x+fx*.12,py=c.y+fy*.12;cam3.position.set(px,eye,py);const p=V3.fpPitch;
    cam3.lookAt(px+fx*Math.cos(p),eye+Math.sin(p),py+fy*Math.cos(p));cam3.updateProjectionMatrix();return;}
  cam3.fov=58;
  // damped pivot: the camera both sits relative to and looks at this same smoothed point, so it never jitters
  const pt={x:c.x,y:(crouch?.75:1.05)+(c.z||0)*K3,z:c.y};
  if(!V3.camInit||!V3.piv||Math.hypot(pt.x-V3.piv.x,pt.z-V3.piv.z)>6){V3.piv={...pt};V3.armK=1;}
  else{const L=1-Math.exp(-dt*9),Ly=1-Math.exp(-dt*5);V3.piv.x+=(pt.x-V3.piv.x)*L;V3.piv.z+=(pt.z-V3.piv.z)*L;V3.piv.y+=(pt.y-V3.piv.y)*Ly;}
  const piv=V3.piv,d=V3.dist,cp=Math.cos(V3.pitch),sp=Math.sin(V3.pitch);
  const sh=d<7?.42*(1-d/7):0;const rx=-fy,ry=fx;   // over-the-shoulder offset to the right
  const ox=-fx*d*cp+rx*sh,oz=-fy*d*cp+ry*sh,oy=d*sp;
  // spring arm: pull in at once when a building is between camera and crew member, ease back out slowly
  const N=28;let k=1;for(let i=1;i<=N;i++){const f=i/N,x=piv.x+ox*f,z=piv.z+oz*f,yy=piv.y+oy*f;if(heightAt(x,z)>yy-.2){k=Math.max(.12,(i-1.5)/N);break;}}
  V3.armK=k<(V3.armK??1)?k:(V3.armK??1)+(k-(V3.armK??1))*(1-Math.exp(-dt*2.5));V3.camInit=true;
  const a=V3.armK;cam3.position.set(piv.x+ox*a,piv.y+oy*a,piv.z+oz*a);
  cam3.lookAt(piv.x+rx*sh,piv.y,piv.z+ry*sh);cam3.updateProjectionMatrix();}

/* ---------- per-frame ---------- */
/* adaptive resolution: drop pixels when frames run long, win them back when there's headroom */
function adaptRes(){const now=performance.now(),d=V3.lastT?now-V3.lastT:16;V3.lastT=now;if(d>200)return;V3.ema=V3.ema==null?d:V3.ema*.92+d*.08;
  if(now-(V3.resT||0)<1200)return;let k=V3.prK;if(V3.ema>23)k=Math.max(.55,k*.88);else if(V3.ema<15.5)k=Math.min(1,k*1.06);
  if(Math.abs(k-V3.prK)>.03){V3.prK=k;V3.r.setPixelRatio(V3.basePR*k);V3.resize();V3.resT=now;}}
V3.render=function(dt){
  if(!V3.init())return false;adaptRes();
  if(V3.map!==MAP||V3.theme!==THEME()||(V3.dirty&&performance.now()-V3.lastBuild>500)){V3.build();V3.camInit=false;}
  V3.c3.style.display='block';cv.style.background='transparent';V3.frame=(V3.frame||0)+1;
  updateCamera3(dt);const cp=V3.cam.position;
  for(const b of V3.bills){if(b.sign){b.g.rotation.y=Math.atan2(cp.x-b.g.position.x,cp.z-b.g.position.z);continue;}b.g.rotation.y=Math.atan2(cp.x-b.g.position.x,cp.z-b.g.position.z);}
  for(const c of G.squad)updateActor3(c,true);
  for(const g of G.guards){updateActor3(g,false);if(!g.dead)updateCone3(g);else{const m=V3.cones.get(g.idn);if(m)m.visible=false;}}
  for(const[id,a]of V3.actors)if(a.seen!==V3.frame){a.g.visible=false;a.sh.visible=false;}
  for(const a of V3.actors.values())if(a.g.visible&&!(a.g.rotation.x)){a.g.rotation.y=Math.atan2(cp.x-a.g.position.x,cp.z-a.g.position.z);}
  // lamps: real point lights on the nearest few
  const tgt=camTarget()||{x:cp.x,y:cp.z};const near=V3.lamps.map(l=>({l,d:Math.hypot(l.x-tgt.x,l.y-tgt.y)})).sort((a,b)=>a.d-b.d);
  V3.lampLights.forEach((L,i)=>{const n=near[i];if(n&&n.d<18){L.position.set(n.l.x,n.l.h-.15,n.l.y);L.intensity=1.6;}else L.intensity=0;});
  // selection ring + move marker
  const s=G.squad[G.sel];if(s&&!s.dead&&V3.mode!=='1st'){V3.selRing.visible=true;V3.selRing.position.set(s.x,.025+(s.z||0)*K3,s.y);const k=1+Math.sin(NOW*5)*.06;V3.selRing.scale.set(k,1,k);}else V3.selRing.visible=false;
  const mp=s&&s.path&&s.path.length>1?s.path[s.path.length-1]:null;if(mp&&!INPUT.moving){V3.moveMark.visible=true;V3.moveMark.position.set(mp.x,.03,mp.y);}else V3.moveMark.visible=false;
  // water drift, rain
  if(V3.water){V3.water.material.map.offset.x=NOW*.01;V3.water.material.map.offset.y=NOW*.006;}
  if(V3.rain){const p=V3.rain.geometry.attributes.position.array,snow=V3.rain.snow,wind=G.wx&&G.wx.phase==='gust'?3:1;
    for(let i=0;i<p.length;i+=3){p[i+1]-=dt*(snow?1.2:16);p[i]+=dt*(snow?Math.sin(NOW+i)*.3:-.8*wind);if(p[i+1]<0){p[i+1]=10+Math.random()*2;p[i]=Math.random()*30-15;p[i+2]=Math.random()*30-15;}}
    V3.rain.position.set(cp.x,0,cp.z);V3.rain.geometry.attributes.position.needsUpdate=true;}
  // particles
  {const P3=V3.parts.geometry.attributes.position.array,C3=V3.parts.geometry.attributes.color.array,col=new THREE.Color();let n=0;
    for(const q of RS.parts){if(n>=600)break;P3[n*3]=q.x;P3[n*3+1]=(q.z||0)*K3;P3[n*3+2]=q.y;col.set(q.col||'#fff');C3[n*3]=col.r;C3[n*3+1]=col.g;C3[n*3+2]=col.b;n++;}
    V3.parts.geometry.setDrawRange(0,n);V3.parts.geometry.attributes.position.needsUpdate=true;V3.parts.geometry.attributes.color.needsUpdate=true;}
  {const T=V3.tracers.geometry.attributes.position.array,C=V3.tracers.geometry.attributes.color.array,col=new THREE.Color();let n=0;
    for(const f of RS.fx){if(f.type!=='tracer'||n>=40)continue;T.set([f.x1,(f.z1||16)*K3,f.y1,f.x2,(f.z2||16)*K3,f.y2],n*6);col.set((f.col||'#ffe68c').replace(/rgba?\(([^)]+)\)/,(m,a)=>{const v=a.split(',');return`rgb(${v[0]},${v[1]},${v[2]})`;}));
      C.set([col.r,col.g,col.b,col.r,col.g,col.b],n*6);n++;}
    V3.tracers.geometry.setDrawRange(0,n*2);V3.tracers.geometry.attributes.position.needsUpdate=true;V3.tracers.geometry.attributes.color.needsUpdate=true;}
  // smoke clouds
  const sm=G.smokes||[];while(V3.smokePool.length<sm.length*3){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:V3.smokeTex,transparent:true,depthWrite:false}));V3.world.add(sp);V3.smokePool.push(sp);}
  V3.smokePool.forEach((sp,i)=>{const s2=sm[Math.floor(i/3)];if(!s2){sp.visible=false;return;}const k=i%3,r=Math.max(.6,(s2.r||1)*2.2);sp.visible=true;
    sp.position.set(s2.x+Math.cos(k*2.1+NOW*.2)*r*.3,.5+k*.35,s2.y+Math.sin(k*2.1+NOW*.2)*r*.3);sp.scale.set(r*1.6,r*1.3,1);sp.material.opacity=Math.min(.85,(s2.t||1)/3);});
  V3.r.render(V3.scene,V3.cam);
  drawOverlay3();return true;
};

/* ---------- 2D overlay on top of the 3D view: icons, barks, objective markers ---------- */
const _v3=new THREE.Vector3();
function proj(x,y,h){_v3.set(x,h,y).project(V3.cam);if(_v3.z>1)return null;return[(_v3.x+1)/2*VW,(1-_v3.y)/2*VH,_v3.z];}
function drawOverlay3(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,VW,VH);ctx.textAlign='center';
  const bub=(p,text,col)=>sayText(ctx,text,p[0],p[1]-10,col,14);
  for(const g of G.guards){if(g.dead||g.carriedBy>=0)continue;const top=(g.z||0)*K3+(g.dog?.7:1.35);const p=proj(g.x,g.y,top);if(!p)continue;
    const far=Math.hypot(g.x-V3.cam.position.x,g.y-V3.cam.position.z)>22;if(far)continue;
    if(g.ko){label(ctx,'z z',p[0],p[1],'#9fd0ff',12);continue;}
    if(g.state==='alert')label(ctx,'!',p[0],p[1],'#ff3b2f',22);else if(g.state==='suspicious')label(ctx,'?',p[0],p[1],'#ffd23a',20);
    if(g.bark)bub([p[0],p[1]-(g.state!=='patrol'?18:0)],g.bark.text,'#f4efe2');
    if(g.radioT>0){ctx.save();ctx.translate(p[0],p[1]-44);const k=Math.max(0,g.radioT/(g.radioT0||2.6));ctx.fillStyle='rgba(10,6,6,.78)';ctx.beginPath();ctx.arc(0,0,13,0,TAU);ctx.fill();
      ctx.strokeStyle='#ff5a46';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,13,-PI/2,-PI/2+TAU*k);ctx.stroke();drawPropArt(ctx,'radio',0,9);ctx.restore();label(ctx,'RADIOING',p[0],p[1]-62,'#ff7a5a',9);}
    if(g.sent)label(ctx,`ORDERS ${Math.ceil(g.sent.t)}s`,p[0],p[1]-20,'#e08fff',10);}
  for(const c of G.squad){if(c.dead||!c.bark||(V3.mode==='1st'&&c.id===G.sel))continue;const p=proj(c.x,c.y,1.45);if(p)bub(p,c.bark.text,SQUAD_DEFS[c.key].color);}
  // objectives: diamond marker, pinned to the screen edge when off-screen
  for(const o of MISSION.objectives||[]){if(o.x==null||(G.obj[o.id]&&G.obj[o.id].done))continue;if(o.hidden&&!(G.obj[o.id]&&G.obj[o.id].shown))continue;
    _v3.set(o.x,1.6,o.y).project(V3.cam);let sx=(_v3.x+1)/2*VW,sy=(1-_v3.y)/2*VH;const behind=_v3.z>1;if(behind){sx=VW-sx;sy=VH-40;}
    const m=40,off=behind||sx<m||sx>VW-m||sy<m+40||sy>VH-m-(($('bottom')||{}).offsetHeight||120);sx=clamp(sx,m,VW-m);sy=clamp(sy,m+50,VH-m-(($('bottom')||{}).offsetHeight||120));
    ctx.save();ctx.translate(sx,sy);ctx.rotate(PI/4);ctx.fillStyle=off?'rgba(255,207,106,.55)':'rgba(255,207,106,.9)';ctx.fillRect(-6,-6,12,12);ctx.restore();
    if(!off){const d=Math.round(Math.hypot(o.x-V3.cam.position.x,o.y-V3.cam.position.z));label(ctx,`${d}m`,sx,sy+20,'#ffcf6a',10);}}
  for(const it of G.items||[]){if(it.taken)continue;const p=proj(it.x,it.y,.35+Math.sin(NOW*3)*.05);if(p&&p[2]<.995)label(ctx,it.kind==='intel'?'★':'+',p[0],p[1],'#ffd36a',16);}
  for(const ch of G.charges||[]){const p=proj(ch.x,ch.y,.2);if(p&&Math.floor(NOW*4)%2)label(ctx,'●',p[0],p[1],'#ff3020',14);}
  if(V3.mode==='1st'){ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;const cx=VW/2,cy=VH/2;ctx.beginPath();ctx.moveTo(cx-9,cy);ctx.lineTo(cx-3,cy);ctx.moveTo(cx+3,cy);ctx.lineTo(cx+9,cy);ctx.moveTo(cx,cy-9);ctx.lineTo(cx,cy-3);ctx.moveTo(cx,cy+3);ctx.lineTo(cx,cy+9);ctx.stroke();
    const t=INPUT.aimTarget&&INPUT.aimTarget();if(t){ctx.font='bold 12px Arial,sans-serif';label(ctx,t,cx,cy+28,'#ffe9a0',12);}}
}

/* ---------- picking: turn a tap on the 3D view into the same hit the iso view would produce ---------- */
const _ray=new THREE.Raycaster(),_ndc=new THREE.Vector2();
V3.groundAt=function(sx,sy){_ndc.set(sx/VW*2-1,-(sy/VH)*2+1);_ray.setFromCamera(_ndc,V3.cam);const o=_ray.ray.origin,d=_ray.ray.direction;if(d.y>=-1e-4)return null;
  // march so taps on building walls land at their foot, not behind them
  let t=-o.y/d.y,hit=null;const step=.12;for(let s=0;s<t;s+=step){const x=o.x+d.x*s,y=o.y+d.y*s,z=o.z+d.z*s;if(heightAt(x,z)>y){hit={x,y:z};break;}}
  if(!hit)hit={x:o.x+d.x*t,y:o.z+d.z*t};
  if(!walkable(Math.floor(hit.x),Math.floor(hit.y))){let best=null,bd=9;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const tx=Math.floor(hit.x)+dx,ty=Math.floor(hit.y)+dy;if(!walkable(tx,ty))continue;
      const dd=Math.hypot(tx+.5-hit.x,ty+.5-hit.y)+Math.hypot(tx+.5-o.x,ty+.5-o.z)*.05;if(dd<bd){bd=dd;best={x:tx+.5,y:ty+.5};}}if(best)hit=best;}
  return hit;};
V3.pick=function(sx,sy){let best=null,bd=1e9;const test=(kind,o,x,y,h,r)=>{const p=proj(x,y,h);if(!p)return;const d=Math.hypot(p[0]-sx,p[1]-sy),dd=Math.hypot(x-V3.cam.position.x,y-V3.cam.position.z);
    const thr=Math.max(18,Math.min(70,520/Math.max(1,dd)))*r;if(d<thr&&d<bd){bd=d;best={kind,o};}};
  for(const c of G.squad)if(!c.dead&&!(V3.mode==='1st'&&c.id===G.sel))test('cmd',c,c.x,c.y,(c.z||0)*K3+.6,1);
  for(const g of G.guards){if(g.carriedBy>=0||g.stashed||g.sunk)continue;if(g.dead)test('body',g,g.x,g.y,.1,1);else test('guard',g,g.x,g.y,(g.z||0)*K3+(g.dog?.3:.65),1.1);}
  for(const it of G.items||[])if(!it.taken)test('item',it,it.x,it.y,.3,.8);
  if(!best)for(const o of MISSION.objectives||[]){if((o.type!=='destroy'&&o.type!=='interact')||G.obj[o.id].done)continue;test('target',o,o.x,o.y,1,1.4);}
  return best;};
V3.tap=function(sx,sy,btn){const w=V3.groundAt(sx,sy);if(!w)return;V3.forceHit=V3.pick(sx,sy);V3.realTap={x:sx,y:sy};
  try{const[ix,iy]=toScreen(w.x,w.y);RS.edge=[];onTap(ix,iy,btn);}finally{V3.forceHit=undefined;V3.realTap=null;}};
const V3_pickAt=pickAt;pickAt=function(sx,sy){if(V3.forceHit!==undefined)return V3.forceHit;return V3_pickAt(sx,sy);};
const V3_openRing=openRing;openRing=function(sx,sy,opts){if(V3.realTap)return V3_openRing(V3.realTap.x,V3.realTap.y,opts);return V3_openRing(sx,sy,opts);};
const V3_setTile=setTile;setTile=function(x,y,ch){V3_setTile(x,y,ch);V3.dirty=true;};

/* ---------- mode switching ---------- */
const VIEW_NAMES={iso:'TOP-DOWN',  '3rd':'3RD PERSON','1st':'1ST PERSON'};
V3.setMode=function(m,quiet){if(m!=='iso'&&!V3.supported()){toast('3D views need WebGL, which this browser has turned off.');m='iso';}
  const prev=V3.mode;V3.mode=m;SETTINGS.view=m;try{saveSettings();}catch(e){}
  if(m!=='iso'&&prev==='iso'){const c=camTarget();V3.yaw=m==='1st'&&c?c.facing:-3*PI/4;V3.fpPitch=0;V3.camInit=false;}
  if(m==='1st'&&prev==='3rd'){const c=camTarget();if(c)c.facing=V3.yaw;}
  if(m==='iso'){if(V3.c3)V3.c3.style.display='none';cv.style.background='';if(document.pointerLockElement)document.exitPointerLock();const c=camTarget();if(c){cam.follow=c.id;centerOn(c.x,c.y);}}
  document.body.classList.toggle('v3',m!=='iso');document.body.classList.toggle('v1st',m==='1st');
  const b=$('bView');if(b)b.textContent=m==='iso'?'2D':m==='3rd'?'3P':'1P';
  if(!quiet)toast(`Camera: ${VIEW_NAMES[m]}`+(m==='1st'&&!V3.mobile?' · click to aim with the mouse':m!=='iso'&&V3.mobile?' · drag to look around':''),'#9fd0ff');
  if(typeof refreshVpad==='function')refreshVpad();};
V3.cycle=function(){const order=['iso','3rd','1st'];V3.setMode(order[(order.indexOf(V3.mode)+1)%3]);};

/* the iso renderer keeps running whenever the 3D view isn't */
const V3_render=render;render=function(dt){
  if(V3.active()){try{if(V3.render(dt))return;}catch(e){console.error(e);toast('3D view hit a problem; back to top-down.');V3.setMode('iso',true);}}
  else if(V3.c3&&V3.c3.style.display!=='none'){V3.c3.style.display='none';cv.style.background='';}
  V3_render(dt);};

/* camera look: drag on the screen (touch or mouse), mouse when pointer-locked, wheel/pinch to zoom */
(function(){let drag=null,pinch=null;const pts=new Map();
  const look=(dx,dy)=>{const s=V3.mobile?.0065:.005;V3.yaw+=dx*s*(SETTINGS.lookSens||1);if(V3.mode==='1st')V3.fpPitch=clamp(V3.fpPitch-dy*s*(SETTINGS.invertY?-1:1),-1.2,1.1);
    else V3.pitch=clamp(V3.pitch+dy*s*.8*(SETTINGS.invertY?-1:1),.05,1.35);V3.lookT=NOW;};
  V3.look=look;
  cv.addEventListener('pointerdown',e=>{if(!V3.active())return;e.stopImmediatePropagation();ac();if(UI.ring)closeRing();cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2){const[a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:V3.dist};drag=null;}else drag={x:e.clientX,y:e.clientY,moved:false,btn:e.button,t:performance.now()};},true);
  cv.addEventListener('pointermove',e=>{if(!V3.active())return;e.stopImmediatePropagation();
    if(document.pointerLockElement===cv){look(e.movementX,e.movementY);return;}
    if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&pts.size===2){const[a,b]=[...pts.values()];V3.dist=clamp(pinch.z*pinch.d/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),1.6,24);return;}
    if(drag){if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;if(drag.moved)look(e.clientX-prev.x,e.clientY-prev.y);}},true);
  const up=e=>{if(!V3.active())return;e.stopImmediatePropagation();pts.delete(e.pointerId);if(pinch){if(pts.size<2){pinch=null;drag=null;}return;}
    if(drag&&!drag.moved&&UI.mode==='play'){
      if(V3.mode==='1st'&&!V3.mobile&&e.pointerType==='mouse'&&document.pointerLockElement!==cv&&drag.btn===0){try{cv.requestPointerLock();}catch(err){}}
      else if(V3.mode==='1st'&&e.pointerType==='mouse'&&document.pointerLockElement===cv){if(drag.btn===0)INPUT.action();}
      else V3.tap(e.clientX,e.clientY,drag.btn);}
    drag=null;};
  cv.addEventListener('pointerup',up,true);cv.addEventListener('pointercancel',e=>{if(!V3.active())return;e.stopImmediatePropagation();pts.delete(e.pointerId);drag=null;pinch=null;},true);
  cv.addEventListener('wheel',e=>{if(!V3.active())return;e.stopImmediatePropagation();e.preventDefault();V3.dist=clamp(V3.dist*Math.exp(e.deltaY*.0012),1.6,24);},{capture:true,passive:false});
  document.addEventListener('pointerlockchange',()=>{document.body.classList.toggle('plock',document.pointerLockElement===cv);});
})();

/* ---------- backdrop: a skyline beyond the map edge, stars and a moon ---------- */
function buildSky3(){const W=V3.world,th=THEME();
  // stars
  const n=900,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*TAU,e=.08+Math.random()*1.35,r=110;pos[i*3]=MAP.w/2+Math.cos(a)*Math.cos(e)*r;pos[i*3+1]=Math.sin(e)*r;pos[i*3+2]=MAP.h/2+Math.sin(a)*Math.cos(e)*r;}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xdfe6ff,size:.35,sizeAttenuation:true,transparent:true,opacity:th==='algiers'?.8:MISSION.rain?.15:.65,fog:false,depthWrite:false}));W.add(stars);
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:V3.glowTex,color:0xf4f0e0,fog:false,depthWrite:false,transparent:true,opacity:MISSION.rain?.25:.95}));moon.scale.set(14,14,1);moon.position.set(MAP.w/2-60,55,MAP.h/2-70);W.add(moon);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(2.6,32),new THREE.MeshBasicMaterial({color:0xf8f4e6,fog:false,transparent:true,opacity:MISSION.rain?.2:1}));disc.position.copy(moon.position);disc.lookAt(MAP.w/2,0,MAP.h/2);W.add(disc);
  // skyline: rows of blocks outside the playable map
  const ten=(ART.walls[(th==='algiers'?'alg_':'')+'building']||ART.walls.building||{}).side,alg=th==='algiers';
  const mat=ten?new THREE.MeshLambertMaterial({map:imgTex(ten,true),emissiveMap:alg?null:windowGlowTex(ten),emissive:new THREE.Color(alg?0x000000:0xffd29a),emissiveIntensity:alg?0:1.1,color:alg?0xd8d0c0:0x9a8a84}):new THREE.MeshLambertMaterial({color:0x2a2a30});
  const pos2=[],uv2=[],nrm2=[],idx2=[];let k=0;
  const box=(x0,z0,x1,z1,h)=>{const faces=[[[x0,z1],[x1,z1],0,1],[[x1,z0],[x0,z0],0,-1],[[x1,z1],[x1,z0],1,0],[[x0,z0],[x0,z1],-1,0]];
    for(const[a,b,nx,nz]of faces){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=len/2.6,v=h/2.6;pos2.push(a[0],0,a[1],b[0],0,b[1],b[0],h,b[1],a[0],h,a[1]);uv2.push(0,0,u,0,u,v,0,v);for(let i=0;i<4;i++)nrm2.push(nx,0,nz);idx2.push(k,k+1,k+2,k,k+2,k+3);k+=4;}};
  const ring=(off,depth,hmin,hmax)=>{const x0=-off,x1=MAP.w+off,z0=-off,z1=MAP.h+off;
    for(let x=x0;x<x1;){const w=2+Math.random()*4,h=hmin+Math.random()*(hmax-hmin);box(x,z0-depth,x+w,z0,h);box(x,z1,x+w,z1+depth,hmin+Math.random()*(hmax-hmin));x+=w+(Math.random()<.2?1.5:0);}
    for(let z=z0;z<z1;){const w=2+Math.random()*4;box(x0-depth,z,x0,z+w,hmin+Math.random()*(hmax-hmin));box(x1,z,x1+depth,z+w,hmin+Math.random()*(hmax-hmin));z+=w+(Math.random()<.2?1.5:0);}};
  if(th!=='arctic'){ring(0,4,alg?3:8,alg?6:15);ring(6,5,alg?4:12,alg?9:24);}
  if(k){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos2,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm2,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv2,2));g.setIndex(idx2);W.add(new THREE.Mesh(g,mat));}
  // ground beyond the map so the skyline doesn't float
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(MAP.w+80,MAP.h+80).rotateX(-PI/2),new THREE.MeshLambertMaterial({color:alg?0x6a5a48:0x1a1a1e}));gr.position.set(MAP.w/2,-.02,MAP.h/2);W.add(gr);
}
