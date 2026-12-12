/* Black Berets: real 3D people for the 3D camera views.
   Every crew member, guard, officer, cop and neighbor is built in code from shaped body parts on a
   jointed skeleton (hips, spine, shoulders, elbows, hips, knees), dressed from a short description
   (skin, hair, hat, jacket or long coat, trousers, shoes, gear), and animated in code:
   idle breathing, walk, run, crouch-walk, carry, knife, throw, work, reach, aim, swim, climb, knocked out, dead.
   Each joint eases toward its target pose, so every change of movement blends smoothly.
   All parts of one bone are merged into one mesh with vertex colours and one shared material,
   so a whole person costs ~11 draw calls. Dogs, boats and trains keep their painted sprites. */
const C3={on:true,models:new Map(),mat:null,frame:0,lastT:0};
if(SETTINGS.chars3d==null)SETTINGS.chars3d=true;
const C3_DEF={
  hawk:{skin:'#5e3d28',hat:'beret',hatC:'#121212',hair:'short',hairC:'#141010',top:'#1c1b1b',shirt:'#101010',pants:'#3a4034',shoes:'#141414',build:1.08,collar:1},
  ghost:{skin:'#7a4c32',hat:'beret',hatC:'#121212',hair:'afro',hairC:'#1a1410',top:'#1e1e1e',shirt:'#262626',pants:'#2f3229',shoes:'#141414',female:1,gear:['rifleBack'],collar:1},
  sparks:{skin:'#4a2f1f',hat:'beanie',hatC:'#1d1d1d',hair:'short',hairC:'#141010',top:'#b08a52',shirt:'#6a5a40',pants:'#3d3a34',shoes:'#3a2a1e',build:1.14,gear:['bag','beard']},
  drift:{skin:'#5a3a26',hat:'none',hair:'short',hairC:'#141010',top:'#16191c',shirt:'#16191c',pants:'#16191c',shoes:'#0e1012',gear:['goggles','tank']},
  veil:{skin:'#8a5a3a',hat:'wrap',hatC:'#d07a2a',hair:'none',top:'#c89a62',shirt:'#e8d8b8',pants:'#2a2420',shoes:'#3a2418',female:1,coat:1,gear:['fur']},
  veil_uniform:{skin:'#8a5a3a',hat:'field',hatC:'#5a6650',hair:'none',top:'#6b7560',shirt:'#6b7560',pants:'#5e6854',shoes:'#1e1e1e',female:1,gear:['armband']},
  wren:{skin:'#6a4430',hat:'puff',hatC:'#1a1410',hair:'none',top:'#eeeeea',shirt:'#4fb3a8',pants:'#3e5a7a',shoes:'#e8e2d8',female:1,coat:1,gear:['stetho']},
  guard:{skin:'#e0b896',hat:'field',hatC:'#5a6650',hair:'short',hairC:'#6a4a2a',top:'#6b7560',shirt:'#6b7560',pants:'#5e6854',shoes:'#1e1e1e',gear:['armband','rifle'],build:1.05},
  officer:{skin:'#e3bca0',hat:'peaked',hatC:'#1f2a44',hair:'short',hairC:'#5a3a20',top:'#26324d',shirt:'#26324d',pants:'#26324d',shoes:'#121212',gear:['armband','belt'],build:1.05},
  police:{skin:'#e6c0a2',hat:'peaked',hatC:'#18223a',hair:'short',hairC:'#6a4a2a',top:'#1f2c48',shirt:'#1f2c48',pants:'#1b2640',shoes:'#0e0e0e',gear:['badge','belt'],build:1.08},
  general:{skin:'#e6c0a2',hat:'fedora',hatC:'#5a5248',hair:'short',hairC:'#8a8a80',top:'#cbb48c',shirt:'#e8e2d8',pants:'#4a4038',shoes:'#2a1e14',coat:1,build:1.1},
  scientist:{skin:'#e0b896',hat:'fedora',hatC:'#5a4a3a',hair:'short',hairC:'#5a4a3a',top:'#6a4e34',shirt:'#e8e2d8',pants:'#4a4a44',shoes:'#2a1e14',coat:1,gear:['case']},
  civ1:{skin:'#5a3a26',hat:'church',hatC:'#e8dcc0',hair:'short',hairC:'#9a9a94',top:'#8a2a38',shirt:'#8a2a38',pants:'#3a2a2a',shoes:'#3a2418',female:1,coat:1,gear:['purse']},
  civ2:{skin:'#4e3222',hat:'none',hair:'afroS',hairC:'#141010',top:'#1c1b1b',shirt:'#c8962a',pants:'#2a2a2e',shoes:'#3a2418',collar:1},
  civ3:{skin:'#5a3a26',hat:'flat',hatC:'#6a6a64',hair:'short',hairC:'#141010',top:'#b89a62',shirt:'#4a6a9a',pants:'#3a3a34',shoes:'#2a2018',gear:['grocery'],build:1.1},
};
/* ---------- geometry ---------- */
const C3_G={};
function c3col(hex){return new THREE.Color(hex).convertSRGBToLinear();}
function c3part(list,geo,color,mx){const g=geo.index?geo.toNonIndexed():geo.clone();if(mx)g.applyMatrix4(mx);const n=g.attributes.position.count,c=c3col(color),arr=new Float32Array(n*3);
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));list.push(g);}
function c3merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
  for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count;}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('color',new THREE.BufferAttribute(C,3));m.computeBoundingSphere();return m;}
const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,3,8),sph=(r)=>new THREE.SphereGeometry(r,10,8),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s);
function c3mat(){if(!C3.mat){C3.mat=new THREE.MeshLambertMaterial({vertexColors:true});}return C3.mat;}
/* build one person: returns {root,j:{...joints}} ; all sizes for a 1.0-unit-tall adult */
function c3build(key){const D=C3_DEF[key]||C3_DEF.guard,F=!!D.female,B=(D.build||1)*(F?.9:1),mat=c3mat();
  const j={},root=new THREE.Group(),PARTS=[],mk=(name,parent,x,y,z)=>{const o=new THREE.Bone();o.position.set(x,y,z);parent.add(o);j[name]=o;return o;};
  const mesh=(parts,bone)=>{for(const g of parts)PARTS.push([g,bone]);};
  const hipH=.5,sw=.115*B,hw=.055*B;
  const hips=mk('hips',root,0,hipH,0),spine=mk('spine',hips,0,.03,0),neck=mk('neck',spine,0,.29,0),head=mk('head',neck,0,.03,0);
  const shL=mk('shL',spine,sw,.255,0),shR=mk('shR',spine,-sw,.255,0),elL=mk('elL',shL,0,-.15,0),elR=mk('elR',shR,0,-.15,0);
  const hpL=mk('hpL',hips,hw,0,0),hpR=mk('hpR',hips,-hw,0,0),knL=mk('knL',hpL,0,-.245,0),knR=mk('knR',hpR,0,-.245,0);
  // pelvis + coat skirt
  {const p=[];c3part(p,box(.2*B,.1,.13*B),D.pants,M4(0,0,0));if(D.coat)c3part(p,cyl(.12*B,.155*B,.24,10),D.top,M4(0,-.1,0));mesh(p,hips);}
  // torso, collar, head, hair, hat, gear on the body
  {const p=[],tw=.105*B*(F?.95:1);c3part(p,cyl(tw*1.08,tw*.92,.27,10),D.top,M4(0,.13,0,0,0,0,1,1,.7));
    c3part(p,cyl(.045,.05,.06,8),D.shirt,M4(0,.275,0));if(D.collar)c3part(p,cyl(.07,.085,.04,10),D.top,M4(0,.265,0));
    if(D.gear&&D.gear.includes('fur'))c3part(p,new THREE.TorusGeometry(.07,.028,6,12),'#8a5a30',M4(0,.265,0,PI/2,0,0));
    if(D.coat&&!F)c3part(p,box(.02,.22,.005),D.shirt,M4(0,.15,.074));
    const G=D.gear||[];
    if(G.includes('armband'))c3part(p,cyl(.036,.036,.035,8),'#b8282a',M4(tw+.012,.18,0));
    if(G.includes('badge'))c3part(p,box(.025,.025,.01),'#d8d0a0',M4(.04,.2,.072));
    if(G.includes('belt'))c3part(p,cyl(tw*.95,tw*.95,.03,10),'#121212',M4(0,.015,0,0,0,0,1,1,.72));
    if(G.includes('stetho'))c3part(p,new THREE.TorusGeometry(.055,.008,4,10,PI),'#202020',M4(0,.24,.05,PI*.55,0,PI));
    if(G.includes('rifleBack'))c3part(p,box(.025,.5,.025),'#2a2018',M4(.02,.15,-.085,0,0,.6));
    if(G.includes('tank'))c3part(p,cyl(.045,.045,.22,8),'#c8c8c0',M4(0,.15,-.09));
    if(G.includes('bag'))c3part(p,box(.12,.1,.05),'#8a6a3a',M4(-.1,0,.02,0,0,0)),c3part(p,box(.01,.32,.01),'#5a4020',M4(0,.14,.07,0,0,.7));
    mesh(p,spine);
    const h=[];const hr=.068;c3part(h,sph(hr),D.skin,M4(0,.08,0,0,0,0,.92,1.08,.98));c3part(h,box(.03,.018,.03),D.skin,M4(0,.065,.07));c3part(h,box(.016,.01,.01),'#f0ece4',M4(.026,.09,.062));c3part(h,box(.016,.01,.01),'#f0ece4',M4(-.026,.09,.062));c3part(h,box(.008,.008,.01),'#100c0a',M4(.026,.09,.066));c3part(h,box(.008,.008,.01),'#100c0a',M4(-.026,.09,.066));c3part(h,box(.034,.006,.008),'#3a2018',M4(0,.04,.066));
    if(G.includes('beard'))c3part(h,sph(.055),'#1a1410',M4(0,.04,.025,0,0,0,1,.7,.9));
    const hc=D.hatC||'#111',hairC=D.hairC||'#111';
    if(D.hair==='short')c3part(h,sph(hr*1.02),hairC,M4(0,.095,-.008,0,0,0,1,.85,1));
    if(D.hair==='afro')c3part(h,sph(.095),hairC,M4(0,.11,-.01));
    if(D.hair==='afroS')c3part(h,sph(.082),hairC,M4(0,.105,-.005));
    if(D.hat==='beret')c3part(h,cyl(.085,.07,.03,12),hc,M4(.015,.15+(D.hair==='afro'?.03:0),-.005,0,0,-.25));
    if(D.hat==='beanie')c3part(h,sph(.074),hc,M4(0,.11,-.004,0,0,0,1,.8,1));
    if(D.hat==='wrap')c3part(h,sph(.08),hc,M4(0,.13,-.01,0,0,0,1,1.1,1));
    if(D.hat==='puff')c3part(h,sph(.06),hc,M4(0,.17,-.02));
    if(D.hat==='field')c3part(h,cyl(.074,.07,.05,10),hc,M4(0,.14,0)),c3part(h,box(.11,.01,.06),hc,M4(0,.12,.06));
    if(D.hat==='peaked')c3part(h,cyl(.09,.07,.045,12),hc,M4(0,.15,0)),c3part(h,box(.1,.01,.06),'#0a0a0a',M4(0,.125,.07)),c3part(h,box(.03,.02,.01),'#d8c060',M4(0,.155,.085));
    if(D.hat==='fedora')c3part(h,cyl(.115,.115,.012,14),hc,M4(0,.135,0)),c3part(h,cyl(.06,.07,.07,10),hc,M4(0,.17,0));
    if(D.hat==='church')c3part(h,cyl(.1,.1,.01,14),hc,M4(0,.14,0)),c3part(h,cyl(.06,.07,.06,10),hc,M4(0,.165,0));
    if(D.hat==='flat')c3part(h,cyl(.08,.075,.03,10),hc,M4(0,.14,.01)),c3part(h,box(.1,.01,.05),hc,M4(0,.13,.07));
    if(G.includes('goggles'))c3part(h,box(.12,.035,.03),'#2a3a3a',M4(0,.14,.05));
    mesh(h,head);}
  // arms: upper (sleeve) and forearm + hand
  for(const s of['L','R']){const sx=s==='L'?1:-1,G=D.gear||[];const u=[],f=[];c3part(u,cap(.034*B,.1),D.top,M4(0,-.075,0));
    c3part(f,cap(.03*B,.09),D.top,M4(0,-.065,0));c3part(f,sph(.032),D.skin,M4(0,-.14,0));
    if(s==='R'&&G.includes('case'))c3part(f,box(.09,.07,.025),'#4a3020',M4(0,-.19,0));
    if(s==='R'&&G.includes('purse'))c3part(f,box(.07,.06,.03),'#6a3a20',M4(0,-.13,.03));
    if(s==='L'&&G.includes('grocery'))c3part(f,box(.09,.12,.07),'#b89a6a',M4(.01,-.15,.05));
    mesh(u,j['sh'+s]);mesh(f,j['el'+s]);}
  // rifle held across the body (guards)
  if((D.gear||[]).includes('rifle')){const r=[];c3part(r,box(.022,.022,.5),'#2a2018',M4(0,0,0));c3part(r,box(.024,.05,.11),'#5a3a1e',M4(0,-.02,-.2));
    const rg=new THREE.Bone();rg.position.set(-.03,.14,.1);rg.rotation.set(.35,.5,0);spine.add(rg);j.rifle=rg;mesh(r,rg);}
  // legs: thigh, shin + shoe
  for(const s of['L','R']){const t=[],n=[];c3part(t,cap(.047*B,.18),D.pants,M4(0,-.12,0));c3part(n,cap(.04*B,.18),D.pants,M4(0,-.115,0));
    c3part(n,box(.07*B,.045,.14),D.shoes,M4(0,-.235,.03));mesh(t,j['hp'+s]);mesh(n,j['kn'+s]);}
  // one skinned mesh per person: every part rides its bone rigidly, so the whole body is a single draw call
  root.updateMatrixWorld(true);const bones=[];hips.traverse(o=>{if(o.isBone)bones.push(o);});
  const geos=PARTS.map(([g,b])=>{g.applyMatrix4(b.matrixWorld);const n=g.attributes.position.count,bi=bones.indexOf(b),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let i=0;i<n;i++){si[i*4]=bi;sw[i*4]=1;}g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return g;});
  const geo=c3merge(geos);{let n=0;for(const g of geos)n+=g.attributes.position.count;const SI=new Uint16Array(n*4),SW=new Float32Array(n*4);let o=0;
    for(const g of geos){SI.set(g.attributes.skinIndex.array,o*4);SW.set(g.attributes.skinWeight.array,o*4);o+=g.attributes.position.count;}
    geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));}
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,0),.9);
  const body=new THREE.SkinnedMesh(geo,mat);root.add(body);body.bind(new THREE.Skeleton(bones));j.body=body;
  // soft round shadow
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:V3.shadowTex,transparent:true,depthWrite:false}));sh.position.y=.012;root.add(sh);j.shadow=sh;
  return{root,j,key,D,hipH,t:{}};}
/* ---------- posing ---------- */
const C3_POSE_KEYS=['hips.x','hips.y','hips.z','hips.rx','spine.rx','spine.ry','spine.rz','neck.rx','neck.ry','shL.rx','shL.rz','shR.rx','shR.rz','elL.rx','elR.rx','hpL.rx','hpR.rx','knL.rx','knR.rx','root.rx','rifle.rx','rifle.ry'];
function c3target(m,u,anim,dt){const T={},D=m.D,F=D.female?1:0,armed=(D.gear||[]).includes('rifle');
  const set=(k,v)=>T[k]=v;for(const k of C3_POSE_KEYS)T[k]=0;T['hips.y']=m.hipH;T['shL.rz']=-.08;T['shR.rz']=.08;T['elL.rx']=-.15;T['elR.rx']=-.15;T['rifle.rx']=.35;T['rifle.ry']=.5;
  const odo=u.odo||0,now=NOW,id=(u.idn||u.id||0);
  const loco=(cyc,amp,knee,arm,elb,lean,bob)=>{const p=odo/cyc*TAU;const s=Math.sin(p),c=Math.cos(p);
    set('hpL.rx',-amp*s);set('hpR.rx',amp*s);set('knL.rx',knee*.25+knee*Math.max(0,c));set('knR.rx',knee*.25+knee*Math.max(0,-c));
    set('shL.rx',arm*s);set('shR.rx',-arm*s);set('elL.rx',-elb-(arm*.5)*Math.max(0,-s));set('elR.rx',-elb-(arm*.5)*Math.max(0,s));
    set('spine.rx',lean);set('hips.y',m.hipH-bob*.5+bob*Math.abs(Math.cos(p)));set('spine.ry',.08*s);set('hips.rx',0);};
  switch(anim){
    case'walk':loco(1.1,.42,.55,.38,.2,.04,.018);break;
    case'run':loco(2.2,.62,1.05,.7,1.25,.22,.035);break;
    case'crawl':case'crouch':{const mv=anim==='crawl';const p=odo/.85*TAU,s=mv?Math.sin(p):0,c=mv?Math.cos(p):0;
      set('hips.y',m.hipH-.215);set('spine.rx',.62);set('hpL.rx',-1.25-.3*s);set('hpR.rx',-1.2+.3*s);set('knL.rx',1.8+.3*Math.max(0,c));set('knR.rx',1.75+.3*Math.max(0,-c));
      set('shL.rx',-.35+.25*s);set('shR.rx',-.35-.25*s);set('elL.rx',-.6);set('elR.rx',-.6);set('neck.rx',-.35);break;}
    case'carry':loco(1.25,.32,.45,0,0,.12,.015);set('shL.rx',-1.15);set('shR.rx',-1.15);set('elL.rx',-.9);set('elR.rx',-.9);break;
    case'swim':{const p=now*3;set('root.rx',-1.25);set('hips.y',m.hipH-.42);set('shL.rx',-2.6+Math.sin(p)*1.2);set('shR.rx',-2.6-Math.sin(p)*1.2);set('hpL.rx',.25*Math.sin(p*2));set('hpR.rx',-.25*Math.sin(p*2));set('neck.rx',-.9);break;}
    case'dead':set('root.rx',-PI/2);set('hips.y',.08);set('shL.rz',-.5);set('shR.rz',.4);set('hpL.rx',-.15);set('knR.rx',.35);break;
    case'tied':case'ko':set('hips.y',.14);set('hpL.rx',-1.45);set('hpR.rx',-1.35);set('knL.rx',1.4);set('knR.rx',1.5);set('spine.rx',.25);set('shL.rx',.4);set('shR.rx',.4);set('elL.rx',-.8);set('elR.rx',-.8);set('neck.rx',.5);break;
    default:{// idle: breathing, a little weight shift
      const b=Math.sin(now*1.7+id),w=Math.sin(now*.45+id*1.3);set('spine.rx',.02*b);set('hips.x',.012*w);set('hips.rz',0);set('shL.rz',-.1-.02*b);set('shR.rz',.1+.02*b);
      set('hpL.rx',.03*w);set('hpR.rx',-.03*w);set('neck.ry',.18*Math.sin(now*.31+id*2));}
  }
  if(armed&&anim!=='dead'&&anim!=='swim'&&anim!=='ko'){set('shR.rx',-.55);set('elR.rx',-1.25);set('shL.rx',-.75);set('elL.rx',-1.05);set('shL.rz',.35);set('shR.rz',-.15);
    if(u.state==='alert'){set('rifle.rx',0);set('rifle.ry',.1);set('shR.rx',-1.2);set('elR.rx',-.5);set('shL.rx',-1.25);set('elL.rx',-.35);}}
  // action poses
  const pose=u.atkT>0?(u.pose||'attack'):null;
  if(pose==='attack'){set('shR.rx',-1.5);set('elR.rx',-.15);set('spine.ry',-.35);set('spine.rx',.18);}
  if(pose==='throw'){set('shR.rx',-2.7);set('elR.rx',-.5);set('spine.rx',-.12);set('spine.ry',.3);}
  if(pose==='work'){set('spine.rx',.75);set('shL.rx',-1);set('shR.rx',-1);set('elL.rx',-.6);set('elR.rx',-.6);set('hpL.rx',-.5);set('hpR.rx',-.3);set('knL.rx',.8);set('knR.rx',.6);set('hips.y',m.hipH-.07);}
  if(pose==='reach'){set('shL.rx',-2.9);set('shR.rx',-2.75);set('elL.rx',-.2);set('elR.rx',-.2);set('neck.rx',-.4);if(u.climb){const p=now*7;set('shL.rx',-2.6+.4*Math.sin(p));set('shR.rx',-2.6-.4*Math.sin(p));set('hpL.rx',-.6-.5*Math.max(0,Math.sin(p)));set('hpR.rx',-.6-.5*Math.max(0,-Math.sin(p)));set('knL.rx',1);set('knR.rx',1);}}
  if(m.key==='ghost'&&(u.overwatch||(pose==='attack'))){set('shR.rx',-1.4);set('elR.rx',-.3);set('shL.rx',-1.5);set('elL.rx',-.15);set('shL.rz',.4);}
  if(u.roll){set('root.rx',(u.rollP||.5)*TAU*.9);set('hips.y',m.hipH-.2);set('hpL.rx',-1.6);set('hpR.rx',-1.6);set('knL.rx',2);set('knR.rx',2);set('spine.rx',.9);}
  if(u.hug&&anim==='idle'){set('spine.rx',-.06);set('shL.rz',-.02);set('shR.rz',.02);}
  return T;}
function c3apply(m,T,dt,snap){const k=snap?1:1-Math.exp(-dt*13);const j=m.j;
  for(const key in T){const[b,p]=key.split('.');const o=b==='root'?m.root:j[b];if(!o)continue;const cur=m.t[key]??T[key];const v=cur+(T[key]-cur)*k;m.t[key]=v;
    if(p==='x')o.position.x=v;else if(p==='y')o.position.y=v;else if(p==='z')o.position.z=v;else if(p==='rx')o.rotation.x=v;else if(p==='ry')o.rotation.y=v;else if(p==='rz')o.rotation.z=v;}}
/* ---------- wiring into the 3D view ---------- */
function c3get(id,key){let m=C3.models.get(id);if(m&&m.key!==key){V3.scene.remove(m.root);m=null;}
  if(!m){m=c3build(key);V3.scene.add(m.root);C3.models.set(id,m);}m.seen=C3.frame;return m;}
function c3animOf(u,isCmd){if(u.dead)return u.ko||u.tied?'ko':'dead';if(u.ko||u.tied)return'ko';if(isCmd&&u.swim)return'swim';let a=animOf(u,isCmd);
  if(a==='attack'||a==='throw'||a==='work'||a==='reach')a=u.moving?'walk':'idle';return a;}
function c3place(m,u,isCmd,dt,forced){const anim=forced||c3animOf(u,isCmd);const hidden=(isCmd&&V3.mode==='1st'&&u.id===G.sel)||(!isCmd&&(u.carriedBy>=0||u.stashed||u.sunk||u.vanish));
  m.root.visible=!hidden;if(hidden)return;const y0=(u.z||0)*K3+(anim==='dead'?.05:anim==='swim'?.12:0);m.root.position.set(u.x,y0,u.y);
  const f=u.facing||0;m.root.rotation.y=Math.atan2(Math.cos(f),Math.sin(f));m.root.rotation.order='YXZ';
  const snap=m.lastSeen!==C3.frame-1;m.lastSeen=C3.frame;c3apply(m,c3target(m,u,anim,dt),dt,snap);
  if(anim==='dead'||anim==='swim'){m.j.shadow.visible=false;}else m.j.shadow.visible=true;}
const C3_updateActor3=updateActor3;updateActor3=function(u,isCmd){
  if(!SETTINGS.chars3d||!C3.on)return C3_updateActor3(u,isCmd);
  const lk=lookKeyOf(u,isCmd);if(!C3_DEF[lk]||u.rail||u.dog||(!isCmd&&u.type==='boat'))return C3_updateActor3(u,isCmd);
  const a=actorRec(u,isCmd);a.g.visible=false;a.sh.visible=false;
  c3place(c3get((isCmd?'c':'g')+(isCmd?u.id:u.idn),lk),u,isCmd,C3.dt||.016);};
const C3_render=V3.render;V3.render=function(dt){C3.frame++;C3.dt=Math.min(.05,dt||.016);const r=C3_render.apply(V3,arguments);
  if(SETTINGS.chars3d&&C3.on&&G){
    if(G.civs)G.civs.forEach((c,i)=>{const m=c3get('v'+i,c.contact?'civ2':(c.look||'civ1'));
      if(c._px3!=null){const dx=c.x-c._px3,dy=c.y-c._py3,d=Math.hypot(dx,dy);if(d<.5)c.odo3=(c.odo3||0)+d;c.mv3=d>1e-4;
        if(c.mv3){const t=Math.atan2(dy,dx);if(c.f3==null)c.f3=t;let e=t-c.f3;e=Math.atan2(Math.sin(e),Math.cos(e));c.f3+=e*Math.min(1,C3.dt*8);}}c._px3=c.x;c._py3=c.y;
      const pseudo={x:c.x,y:c.y,z:0,facing:c.f3||0,odo:c.odo3||0,idn:1000+i};
      c3place(m,pseudo,false,C3.dt,c.mv3?(c.st==='flee'?'run':'walk'):'idle');});
    for(const[id,m]of C3.models)if(m.seen!==C3.frame)m.root.visible=false;}
  return r;};
/* when the map is rebuilt the scene is new: forget old models */
const C3_build=V3.build;V3.build=function(){for(const m of C3.models.values())if(m.root.parent)m.root.parent.remove(m.root);C3.models.clear();return C3_build.apply(V3,arguments);};
