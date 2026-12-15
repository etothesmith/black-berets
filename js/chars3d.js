/* Black Berets: real 3D people for the 3D camera views.
   Every crew member, guard, officer, cop and neighbor is built in code from shaped body parts on a
   jointed skeleton (hips, spine, shoulders, elbows, hips, knees), dressed from a short description
   (skin, hair, hat, jacket or long coat, trousers, shoes, gear), and animated in code:
   idle breathing, walk, run, crouch-walk, carry, knife, throw, work, reach, aim, swim, climb, knocked out, dead.
   Each joint eases toward its target pose, so every change of movement blends smoothly.
   All parts of one bone are merged into one mesh with vertex colours and one shared material,
   so a whole person costs ~11 draw calls. Dogs, boats and trains keep their painted sprites. */
const C3={on:true,models:new Map(),mat:null,frame:0,lastT:0};
if(SETTINGS.chars3d==null)SETTINGS.chars3d=true;if(SETTINGS.people3d==null)SETTINGS.people3d=false;
const C3_DEF={
  hawk:{skin:'#5e3d28',hat:'beret',hatC:'#121212',hair:'short',hairC:'#141010',top:'#1c1b1b',shirt:'#101010',pants:'#3a4034',shoes:'#141414',build:1.08,collar:1},
  ghost:{skin:'#7a4c32',hat:'beret',hatC:'#121212',hair:'afro',hairC:'#1a1410',top:'#1e1e1e',shirt:'#262626',pants:'#2f3229',shoes:'#141414',female:1,gear:['rifleBack'],collar:1},
  sparks:{skin:'#4a2f1f',hat:'beanie',hatC:'#1d1d1d',hair:'short',hairC:'#141010',top:'#b08a52',shirt:'#6a5a40',pants:'#3d3a34',shoes:'#3a2a1e',build:1.14,gear:['bag','beard']},
  drift:{skin:'#5a3a26',hat:'none',hair:'short',hairC:'#141010',top:'#16191c',shirt:'#16191c',pants:'#16191c',shoes:'#0e1012',gear:['goggles','tank']},
  veil:{skin:'#8a5a3a',hat:'wrap',hatC:'#d07a2a',hair:'none',top:'#c89a62',shirt:'#e8d8b8',pants:'#2a2420',shoes:'#3a2418',female:1,coat:1,gear:['fur']},
  veil_uniform:{skin:'#8a5a3a',hat:'field',hatC:'#5a6650',hair:'none',top:'#6b7560',shirt:'#6b7560',pants:'#5e6854',shoes:'#1e1e1e',female:1,gear:['armband']},
  wren:{skin:'#6a4430',hat:'puff',hatC:'#1a1410',hair:'none',top:'#eeeeea',shirt:'#4fb3a8',pants:'#3e5a7a',shoes:'#e8e2d8',female:1,coat:1,openCoat:1,gear:['stetho']},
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
function c3part(list,geo,color,mx){const g=geo.index?geo.toNonIndexed():geo.clone();g.userData.notex=!!C3.notex;g.userData.inTop=!!C3.inTop;if(mx)g.applyMatrix4(mx);const n=g.attributes.position.count,c=c3col(color),arr=new Float32Array(n*3);
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));list.push(g);}
function c3merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),hasUV=list.every(g=>g.attributes.uvP),U=hasUV?new Float32Array(n*2):null;let o=0;
  if(hasUV){let q=0;for(const g of list){U.set(g.attributes.uvP.array,q*2);q+=g.attributes.position.count;}}
  for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count;}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(P,3));m.setAttribute('normal',new THREE.BufferAttribute(N,3));m.setAttribute('color',new THREE.BufferAttribute(C,3));if(U)m.setAttribute('uv',new THREE.BufferAttribute(U,2));m.computeBoundingSphere();return m;}
const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,4,12),sph=(r,w=14,h=10)=>new THREE.SphereGeometry(r,w,h),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,s=14)=>new THREE.CylinderGeometry(a,b,h,s);
const lathe=(pts,s=14)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),s);
/* ---------- painting the 2D art onto the body ----------
   front (S), side (E) and back (N) drawings of the character go side by side into one small atlas.
   Every triangle takes the view it faces most and samples that drawing at its rest-pose position,
   scaled so the figure's height matches. Where the drawing is empty the flat colour shows instead. */
C3.art={};
function c3view(key){const A=ART.actors[key];if(!A)return null;const an=A.idle||A.walk||Object.values(A)[0];if(!an||!an.img||!an.img.width)return null;return an;}
function c3art(key,geos){const lk=key,an=c3view(lk);if(!an||!SETTINGS.chars3dArt)return null;
  let rec=C3.art[lk]||(C3.sheet&&C3.sheet[lk]);
  if(!rec){const s=an.s,fw=s.frame[0],fh=s.frame[1],cv=document.createElement('canvas');cv.width=fw*3;cv.height=fh;const x=cv.getContext('2d',{willReadFrequently:true});
    const rows=['S','E','N'].map(d=>{let r=s.dirs.indexOf(d);if(r<0&&d==='E')r=s.dirs.indexOf('W');return r;});if(rows.some(r=>r<0))return null;
    const st=[];rows.forEach((r,i)=>{x.drawImage(an.img,0,r*fh,fw,fh,i*fw,0,fw,fh);const d=x.getImageData(i*fw,0,fw,fh).data;let top=fh,bot=0,sx=0,sn=0;
      for(let yy=0;yy<fh;yy++)for(let xx=0;xx<fw;xx++)if(d[(yy*fw+xx)*4+3]>60){if(yy<top)top=yy;if(yy>bot)bot=yy;if(yy>fh*.35&&yy<fh*.8){sx+=xx;sn++;}}
      st.push({top,bot,cx:sn?sx/sn:fw/2});});
    // bleed colour 2px outward so edges don't sample the empty background
    const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=2;rec=C3.art[lk]={t,st,fw,fh};}
  let top=0;for(const g of geos){if(g.userData.notex&&!g.userData.inTop)continue;const P=g.attributes.position.array;for(let i=1;i<P.length;i+=3)if(P[i]>top)top=P[i];}
  const S=rec.st,k=S.map(v=>(v.bot-v.top)/top),W=rec.fw*3,H=rec.fh,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
  for(const g of geos){const P=g.attributes.position.array,cnt=P.length/3,U=new Float32Array(cnt*2);
    for(let t=0;t<cnt;t+=3){a.fromArray(P,t*3);b.fromArray(P,t*3+3);c.fromArray(P,t*3+6);n.subVectors(c,b).cross(a.clone().sub(b)).normalize();
      const ax=Math.abs(n.x),az=Math.abs(n.z);const view=(g.userData.notex||(g.userData.triNoArt&&g.userData.triNoArt[t/3]))?-1:az>=ax*.8?(n.z>=0?0:2):1;
      for(let v=0;v<3;v++){const px=P[(t+v)*3],py=P[(t+v)*3+1],pz=P[(t+v)*3+2];if(view<0){U[(t+v)*2]=-1;U[(t+v)*2+1]=-1;continue;}
        const st=S[view],kk=k[view],hx=view===0?px:view===2?-px:pz;const ux=view*rec.fw+st.cx+hx*kk,uy=st.bot-py*kk;
        U[(t+v)*2]=ux/W;U[(t+v)*2+1]=1-uy/H;}}
    g.setAttribute('uvP',new THREE.BufferAttribute(U,2));}
  return rec;}
function c3texMat(t){const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',
    'vec4 tx=vUv.x<0.0?vec4(0.0):texture2D(map,vUv);diffuseColor.rgb=mix(vColor,tx.rgb,smoothstep(0.62,0.95,tx.a));');};
  m.customProgramCacheKey=()=>'c3tex';return m;}
if(SETTINGS.chars3dArt==null)SETTINGS.chars3dArt=true;
function c3mat(){if(!C3.mat){C3.mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});}return C3.mat;}
function c3shade(hex,k){const c=new THREE.Color(hex);c.multiplyScalar(k);return '#'+c.getHexString();}
/* fit the body to the drawing: measure the front and side art (shoulders, arms, chest, waist, legs, head)
   so the 3D shape follows the painted figure instead of a generic action-figure build */
C3.fit={};
function c3spans(d,fw,y){const out=[];let l=-1;for(let x=0;x<fw;x++){const on=d[(y*fw+x)*4+3]>60;if(on&&l<0)l=x;if(!on&&l>=0){if(x-l>1)out.push([l,x-1]);l=-1;}}if(l>=0)out.push([l,fw-1]);return out;}
function c3fit(key,B,F){if(C3.fit[key])return C3.fit[key];const df={sw:.125*B,aR:.03*B,cR:(F?.092:.1)*B,wR:(F?.078:.088)*B,dz:.6,hw:.052*B,lR:.045*B,hs:.95};
  const an=c3view(key);if(!an||!SETTINGS.chars3dArt)return df;const s=an.s,fw=s.frame[0],fh=s.frame[1],rS=s.dirs.indexOf('S'),rE=s.dirs.indexOf('E');if(rS<0)return df;
  const cv=document.createElement('canvas');cv.width=fw;cv.height=fh*2;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(an.img,0,rS*fh,fw,fh,0,0,fw,fh);if(rE>=0)x.drawImage(an.img,0,rE*fh,fw,fh,0,fh,fw,fh);
  const dS=x.getImageData(0,0,fw,fh).data,dE=rE>=0?x.getImageData(0,fh,fw,fh).data:null;
  let top=fh,bot=0;for(let y=0;y<fh;y++)for(let xx=0;xx<fw;xx++)if(dS[(y*fw+xx)*4+3]>60){if(y<top)top=y;if(y>bot)bot=y;}const H=bot-top;if(H<60)return df;
  const u=1.03/H,row=f=>Math.round(top+f*H),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const all=c3spans(dS,fw,row(.5)).concat(c3spans(dS,fw,row(.3)));let cx=fw/2;{let sx=0,n=0;for(const[l,r]of c3spans(dS,fw,row(.4))){sx+=(l+r)/2*(r-l);n+=r-l;}if(n)cx=sx/n;}
  const fitRow=f=>{const sp=c3spans(dS,fw,row(f)).filter(([l,r])=>r-l>2);if(!sp.length)return null;const outer=(sp[sp.length-1][1]-sp[0][0]+1)*u;
    if(sp.length>=3){const mid=sp.reduce((b,q)=>Math.abs((q[0]+q[1])/2-cx)<Math.abs((b[0]+b[1])/2-cx)?q:b);const arms=[sp[0],sp[sp.length-1]];
      return{outer,tor:(mid[1]-mid[0]+1)/2*u,aR:arms.reduce((a,q)=>a+(q[1]-q[0]+1)/4,0)*u,sw:arms.reduce((a,q)=>a+Math.abs((q[0]+q[1])/2-cx)/2,0)*u};}
    return{outer};};
  const r3=fitRow(.3),r45=fitRow(.45),aR=cl(r3&&r3.aR||r45&&r45.aR||.03,.024,.036);
  let sw=r3&&r3.sw?r3.sw:r3?r3.outer/2-aR:df.sw;sw=cl(sw,.1,.17);
  const cR=cl(r3&&r3.tor?r3.tor:sw-aR*1.15,.068,.122),wR=cl(r45&&r45.tor?r45.tor:cR*.86,.058,cR*.98);
  let hw=df.hw,lR=df.lR;{const sp=c3spans(dS,fw,row(.74)).filter(([l,r])=>r-l>2);if(sp.length>=2){hw=cl((Math.abs((sp[0][0]+sp[0][1])/2-cx)+Math.abs((sp[sp.length-1][0]+sp[sp.length-1][1])/2-cx))/2*u,.035,.065);lR=cl((sp[0][1]-sp[0][0]+sp[sp.length-1][1]-sp[sp.length-1][0]+2)/4*u*1.15,.034,.052);}}
  let hs=df.hs;{const sp=c3spans(dS,fw,row(.1));if(sp.length){const w=(sp[sp.length-1][1]-sp[0][0]+1)*u;hs=cl(w/2/.06,.78,1.05);}}
  let dz=df.dz;if(dE){let cxE=fw/2;const sp=c3spans(dE,fw,row(.32)).filter(([l,r])=>r-l>2);if(sp.length){const q=sp.reduce((b,q)=>q[1]-q[0]>b[1]-b[0]?q:b);dz=cl((q[1]-q[0]+1)*u*.88/2/cR,.45,.85);}}
  sw=Math.min(sw,cR+aR*1.2);
  return C3.fit[key]={sw,aR,cR,wR,dz,hw,lR,hs};}
/* build one person: returns {root,j:{...joints}} ; all sizes for a 1.0-unit-tall adult, 8-head figure.
   The body is one sculpted skin (body3d.js); the head, face, hair, hats and gear are crisp rigid parts on their bones. */
function c3build(key){const D=C3_DEF[key]||C3_DEF.guard,F=!!D.female,mat=c3mat(),G=D.gear||[],S=c3shape(key);
  const j={},root=new THREE.Group(),PARTS=[],mk=(name,parent,x,y,z)=>{const o=new THREE.Bone();o.position.set(x,y,z);parent.add(o);j[name]=o;return o;};
  const mesh=(parts,bone)=>{for(const g of parts)PARTS.push([g,bone]);};
  const hipH=.5,sw=S.sw,hw=S.hw,aR=S.aR;
  const hips=mk('hips',root,0,hipH,0),spine=mk('spine',hips,0,.03,0),neck=mk('neck',spine,0,.285,0),head=mk('head',neck,0,.035,0);
  const shL=mk('shL',spine,sw,.245,0),shR=mk('shR',spine,-sw,.245,0),elL=mk('elL',shL,0,-.15,0),elR=mk('elR',shR,0,-.15,0);
  const hpL=mk('hpL',hips,hw,0,0),hpR=mk('hpR',hips,-hw,0,0),knL=mk('knL',hpL,0,-.245,0),knR=mk('knR',hpR,0,-.245,0);
  shL.rotation.z=S.A;shR.rotation.z=-S.A;root.updateMatrixWorld(true);   // bind pose: arms slightly out
  const sc=c3sculpt(key),pr=sc.probe,zf=y=>pr.z(y),zb=y=>pr.zb(y),xw=y=>pr.x(y),SY=hipH+.03;  // spine origin height
  const dark=c3shade(D.top,.6);
  // belt + coat skirt on the hips
  {const p=[],bx=xw(.535),bz=zf(.535);
    if(!D.coat)c3part(p,cyl(bx*1.035,bx*1.035,.024,20),'#1a1410',M4(0,.035,0,0,0,0,1,1,bz/bx*1.035)),c3part(p,box(.024,.02,.008),'#b8a060',M4(0,.035,bz*1.04));
    if(D.coat){const AF=C3.fitArt&&C3.fitArt[key],HL=AF&&AF.hem&&!D.openCoat?Math.max(.6,Math.min(1.35,(.5-AF.hem-.012)/.23)):1;C3.notex=!(C3.sheet&&C3.sheet[key])||!!D.openCoat;const r0=bx*1.03,pR=Math.max(S.pR*1.04,hw+S.lR+.012),k=zf(.53)/bx*1.08;
      c3part(p,lathe([[r0,.035],[pR*1.08,-.05],[pR*1.24,-.17*HL],[pR*1.34,-.23*HL]],20),D.top,M4(0,0,0,0,0,0,1,1,k));c3part(p,box(.006,.27*HL,.004),dark,M4(0,-.11*HL,pR*1.15*k));C3.notex=0;}
    mesh(p,hips);}
  // details on the torso, placed on the sculpted surface
  {const p=[],Z=yr=>zf(SY+yr);
    c3part(p,lathe([[.03,0],[.045,0],[.037,.026],[.031,.026]],14),D.shirt,M4(0,.255,-.004,0,0,0,1,1,.95));            // collar band
    const open=!D.coat&&D.shirt!==D.top;
    if(open)c3part(p,box(.042,.13,.006),D.shirt,M4(0,.2,Z(.2)-.001));                                              // shirt in the open jacket
    c3part(p,box(.005,open?.12:.22,.004),dark,M4(open?.024:0,open?.14:.12,Z(open?.14:.12)+.001));                 // zip / placket
    if(D.collar||key==='hawk')for(const sx of[1,-1])c3part(p,box(.04,.064,.007),D.top,M4(sx*.03,.228,Z(.228)*.96,-.25,0,sx*.45));
    if(key==='guard'||key==='police'||key==='officer'||key==='veil_uniform')for(const sx of[1,-1])c3part(p,box(.038,.036,.007),dark,M4(sx*.042,.18,Z(.18)+.001)),c3part(p,box(.04,.011,.009),dark,M4(sx*.042,.2,Z(.2)+.002));
    if(key==='sparks'||key==='civ3')for(const sx of[1,-1])c3part(p,box(.046,.042,.007),dark,M4(sx*.046,.06,Z(.06)+.001));
    if(G.includes('fur'))c3part(p,new THREE.TorusGeometry(.055,.026,8,18),'#8a5a30',M4(0,.258,-.004,PI/2,0,0,1,1.15,1));
    if(G.includes('badge'))c3part(p,box(.02,.024,.006),'#d8c870',M4(.042,.19,Z(.19)+.003));
    if(G.includes('belt')){const bx=xw(SY),bz=zf(SY);c3part(p,cyl(bx*1.05,bx*1.05,.028,20),'#121212',M4(0,0,0,0,0,0,1,1,bz/bx*1.05)),c3part(p,box(.036,.046,.03),'#1a1a1a',M4(-bx*1.02,-.012,.02));}
    if(G.includes('stetho'))c3part(p,new THREE.TorusGeometry(.044,.006,5,12,PI),'#202020',M4(0,.235,Z(.235)*.7,PI*.55,0,PI));
    if(G.includes('rifleBack'))c3part(p,box(.02,.5,.024),'#2a2622',M4(.02,.13,-zb(SY+.13)-.014,0,0,.6)),c3part(p,box(.028,.11,.046),'#5a3a1e',M4(-.1,-.03,-zb(SY)-.02,0,0,.6));
    if(G.includes('tank'))c3part(p,cap(.04,.15),'#c8c8c0',M4(0,.15,-zb(SY+.15)-.038));
    if(G.includes('bag'))c3part(p,box(.11,.095,.045),'#8a6a3a',M4(-xw(SY)-.028,-.03,.03)),c3part(p,box(.011,.33,.007),'#5a4020',M4(0,.13,Z(.13)+.004,0,0,.72));
    mesh(p,spine);}
  // armband on the upper arm (rides the shoulder bone)
  if(G.includes('armband')){const p=[];c3part(p,cyl(aR*1.08,aR*1.02,.032,12),'#b8282a',M4(0,-.07,0));mesh(p,shL);}
  // head and face: 1/8 of the figure (chin 0.865, crown 0.995). Sculpted, never painted from the sprite.
  {const h=[],sk=D.skin,lip=c3shade(sk,.72),brow=D.hairC&&D.hair!=='none'?D.hairC:c3shade(sk,.45),ES=(rx,ry,rz)=>[rx,ry,rz];
    C3.notex=1;C3.inTop=1;
    c3part(h,sph(1,20,16),sk,M4(0,.082,.004,0,0,0,.049,.062,.056));                    // cranium
    c3part(h,sph(1,16,12),sk,M4(0,.044,.014,0,0,0,.039,.031,.041));                    // jaw and chin
    for(const sx of[1,-1])c3part(h,sph(1,10,8),sk,M4(sx*.024,.064,.03,0,0,0,.014,.012,.016));   // cheeks
    c3part(h,new THREE.ConeGeometry(.0105,.026,8),c3shade(sk,.94),M4(0,.069,.057,PI/2*.55,0,0));  // nose
    c3part(h,sph(1,8,6),c3shade(sk,.94),M4(0,.06,.058,0,0,0,.012,.007,.008));             // nose tip / nostrils
    for(const sx of[1,-1]){c3part(h,sph(1,8,6),sk,M4(sx*.049,.078,0,0,0,0,.008,.016,.012));                  // ears
      c3part(h,sph(1,10,6),'#efe9df',M4(sx*.019,.088,.05,0,0,0,.0105,.0062,.004));                          // eye whites
      c3part(h,sph(.0047,8,6),'#1a120c',M4(sx*.019,.088,.0535));                                            // irises
      c3part(h,box(.021,.005,.008),brow,M4(sx*.02,.1,.052,0,0,-sx*.1));}                                    // brows
    c3part(h,sph(1,10,6),lip,M4(0,.046,.051,0,0,0,.013,.0045,.005));                    // mouth
    if(G.includes('beard'))c3part(h,sph(1,14,10),'#1a1410',M4(0,.038,.02,0,0,0,.043,.031,.04)),c3part(h,box(.032,.007,.01),'#1a1410',M4(0,.056,.054));
    const hc=D.hatC||'#111',hairC=D.hairC||'#111';
    if(D.hair==='short')c3part(h,sph(1,18,12),hairC,M4(0,.094,-.008,-.28,0,0,.052,.054,.058));
    if(D.hair==='afro')c3part(h,sph(1,18,14),hairC,M4(0,.108,-.012,0,0,0,.066,.062,.066));
    if(D.hair==='afroS')c3part(h,sph(1,18,14),hairC,M4(0,.1,-.008,0,0,0,.058,.056,.061));
    // hats were drawn for a wider skull: narrow them to fit
    const H=[],top=D.hair==='afro'?.166:.142;
    if(D.hat==='beret')c3part(H,cyl(.082,.07,.026,18),hc,M4(.018,top,-.01,0,0,-.28)),c3part(H,sph(.008),hc,M4(.005,top+.016,-.01));
    if(D.hat==='beanie')c3part(H,sph(.072,18,10),hc,M4(0,.1,-.006,0,0,0,.98,.85,1)),c3part(H,cyl(.071,.072,.022,18),c3shade(hc,1.4),M4(0,.084,-.006,0,0,0,.92,1,1));
    if(D.hat==='wrap')c3part(H,sph(.074,18,12),hc,M4(0,.12,-.012,0,0,0,1,1.1,1)),c3part(H,sph(.028),hc,M4(.02,.165,.04));
    if(D.hat==='puff')c3part(H,sph(.054),hc,M4(0,.162,-.03)),c3part(H,sph(.07),hc,M4(0,.098,-.01,0,0,0,.95,.85,1));
    if(D.hat==='field')c3part(H,cyl(.071,.069,.048,18),hc,M4(0,.13,-.004)),c3part(H,cyl(.04,.04,.007,12,1),hc,M4(0,.112,.058,0,0,0,1.5,1,1.2));
    if(D.hat==='peaked')c3part(H,cyl(.086,.068,.038,18),hc,M4(0,.145,-.004)),c3part(H,cyl(.045,.045,.007,12),'#0a0a0a',M4(0,.12,.058,.2,0,0,1.4,1,1)),c3part(H,box(.02,.018,.006),'#d8c060',M4(0,.145,.072)),c3part(H,cyl(.07,.07,.012,18),'#0a0a0a',M4(0,.128,-.004));
    if(D.hat==='fedora')c3part(H,cyl(.11,.11,.01,20),hc,M4(0,.126,0)),c3part(H,cyl(.058,.068,.066,16),hc,M4(0,.16,0)),c3part(H,cyl(.069,.069,.014,16),'#2a2420',M4(0,.136,0));
    if(D.hat==='church')c3part(H,cyl(.1,.1,.008,20),hc,M4(0,.13,0)),c3part(H,cyl(.058,.068,.058,16),hc,M4(0,.156,0)),c3part(H,sph(.015),'#c0485a',M4(.05,.145,.03));
    if(D.hat==='flat')c3part(H,sph(.074,18,8),hc,M4(0,.118,0,0,0,0,1.02,.45,1.1)),c3part(H,box(.09,.008,.04),hc,M4(0,.11,.07));
    if(G.includes('goggles'))c3part(H,box(.11,.03,.028),'#2a3a3a',M4(0,.128,.048)),c3part(H,cyl(.068,.068,.012,18),'#1a1a1a',M4(0,.128,0));
    const nar=new THREE.Matrix4().makeScale(.82,1,.86);for(const g of H)g.applyMatrix4(nar);
    C3.notex=0;C3.inTop=0;mesh(h.concat(H),head);}
  // hands, cuffs and things held (on the elbow bone; the forearm and hand skin are part of the body)
  for(const s of['L','R']){const f=[];c3part(f,cyl(aR*.68,aR*.68,.012,12),dark,M4(0,-.124,0));
    if(s==='R'&&G.includes('case'))c3part(f,box(.085,.065,.024),'#4a3020',M4(0,-.205,0)),c3part(f,box(.03,.012,.008),'#2a1a10',M4(0,-.168,0));
    if(s==='R'&&G.includes('purse'))c3part(f,box(.065,.055,.028),'#6a3a20',M4(0,-.135,.03));
    if(s==='L'&&G.includes('grocery'))c3part(f,box(.085,.11,.065),'#b89a6a',M4(.01,-.15,.05)),c3part(f,sph(.024),'#4a8a2a',M4(.02,-.085,.05));
    if(s==='R'&&key==='hawk'){C3.notex=1;c3part(f,box(.007,.066,.014),'#b8bcc4',M4(0,-.2,.012)),c3part(f,box(.011,.028,.018),'#2a1a10',M4(0,-.165,.012));C3.notex=0;}
    mesh(f,j['el'+s]);}
  // rifle (guards): carried at port arms, shouldered when alert
  if(G.includes('rifle')){C3.notex=1;const r=[];c3part(r,box(.018,.46,.02),'#26282a',M4(0,.04,0));c3part(r,box(.026,.13,.045),'#5a3a1e',M4(0,-.22,-.008));
    c3part(r,box(.024,.14,.03),'#5a3a1e',M4(0,.03,.006));c3part(r,box(.012,.05,.03),'#1e1e1e',M4(0,-.07,.02));
    const rg=new THREE.Bone();rg.position.set(-.01,.14,.12);spine.add(rg);j.rifle=rg;mesh(r,rg);C3.notex=0;}
  // soles under the sculpted shoes
  for(const s of['L','R']){const n=[];C3.notex=1;c3part(n,box(S.lR*1.25+.004,.01,.14),c3shade(D.shoes,.55),M4(0,-.24,.026));C3.notex=0;mesh(n,j['kn'+s]);}
  // one skinned mesh per person: the sculpted skin plus every rigid part riding its bone — a single draw call
  root.updateMatrixWorld(true);const bones=[];hips.traverse(o=>{if(o.isBone)bones.push(o);});
  const BI={};for(const n in j)if(j[n].isBone)BI[n]=bones.indexOf(j[n]);
  const geos=PARTS.map(([g,b])=>{g.applyMatrix4(b.matrixWorld);const n=g.attributes.position.count,bi=bones.indexOf(b),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let i=0;i<n;i++){si[i*4]=bi;sw[i*4]=1;}g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return g;});
  geos.unshift(c3bodyGeo(key,bones,BI));
  const tex=c3art(key,geos);
  const geo=c3merge(geos);{let n=0;for(const g of geos)n+=g.attributes.position.count;const SI=new Uint16Array(n*4),SW=new Float32Array(n*4);let o=0;
    for(const g of geos){SI.set(g.attributes.skinIndex.array,o*4);SW.set(g.attributes.skinWeight.array,o*4);o+=g.attributes.position.count;}
    geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));}
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,0),.9);
  const body=new THREE.SkinnedMesh(geo,tex?c3texMat(tex.t):mat);root.add(body);body.bind(new THREE.Skeleton(bones));j.body=body;
  // soft round shadow
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:V3.shadowTex,transparent:true,depthWrite:false}));sh.position.y=.012;root.add(sh);j.shadow=sh;
  return{root,j,key,D,hipH,t:{}};}
/* ---------- posing ---------- */
const C3_POSE_KEYS=['hips.x','hips.y','hips.z','hips.rx','spine.rx','spine.ry','spine.rz','neck.rx','neck.ry','shL.rx','shL.rz','shR.rx','shR.rz','elL.rx','elR.rx','hpL.rx','hpR.rx','knL.rx','knR.rx','root.rx','rifle.rx','rifle.rz','rifle.x','rifle.y','rifle.z'];
function c3target(m,u,anim,dt){const T={},D=m.D,F=D.female?1:0,armed=(D.gear||[]).includes('rifle');
  const set=(k,v)=>T[k]=v;for(const k of C3_POSE_KEYS)T[k]=0;T['hips.y']=m.hipH;T['shL.rz']=.05;T['shR.rz']=-.05;T['elL.rx']=-.15;T['elR.rx']=-.15;T['rifle.rx']=.15;T['rifle.rz']=-.8;T['rifle.x']=-.01;T['rifle.y']=.14;T['rifle.z']=.12;
  const odo=u.odo||0,now=NOW,id=(u.idn||u.id||0);
  const loco=(cyc,amp,knee,arm,elb,lean,bob)=>{const p=odo/cyc*TAU;const s=Math.sin(p),c=Math.cos(p);
    set('hpL.rx',-amp*s);set('hpR.rx',amp*s);set('knL.rx',knee*.25+knee*Math.max(0,c));set('knR.rx',knee*.25+knee*Math.max(0,-c));
    set('shL.rx',arm*s);set('shR.rx',-arm*s);set('elL.rx',-elb-(arm*.5)*Math.max(0,-s));set('elR.rx',-elb-(arm*.5)*Math.max(0,s));
    set('spine.rx',lean);set('hips.y',m.hipH-bob*.5+bob*Math.abs(Math.cos(p)));set('spine.ry',.08*s);set('hips.rx',0);};
  switch(anim){
    // stride matched to ground speed (stance foot travels 2·leg·sin(swing) per step) so planted feet don't skate
    case'walk':loco(.9,.44,.55,.36,.2,.04,.016);break;
    case'run':loco(1.7,.7,1.1,.72,1.25,.2,.03);break;
    case'crawl':case'crouch':{const mv=anim==='crawl';const p=odo/.85*TAU,s=mv?Math.sin(p):0,c=mv?Math.cos(p):0;
      set('hips.y',m.hipH-.215);set('spine.rx',.62);set('hpL.rx',-1.25-.3*s);set('hpR.rx',-1.2+.3*s);set('knL.rx',1.8+.3*Math.max(0,c));set('knR.rx',1.75+.3*Math.max(0,-c));
      set('shL.rx',-.35+.25*s);set('shR.rx',-.35-.25*s);set('elL.rx',-.6);set('elR.rx',-.6);set('neck.rx',-.35);break;}
    case'carry':loco(1.25,.32,.45,0,0,.12,.015);set('shL.rx',-1.15);set('shR.rx',-1.15);set('elL.rx',-.9);set('elR.rx',-.9);break;
    case'swim':{const p=now*3;set('root.rx',-1.25);set('hips.y',m.hipH-.42);set('shL.rx',-2.6+Math.sin(p)*1.2);set('shR.rx',-2.6-Math.sin(p)*1.2);set('hpL.rx',.25*Math.sin(p*2));set('hpR.rx',-.25*Math.sin(p*2));set('neck.rx',-.9);break;}
    case'dead':set('root.rx',-PI/2);set('hips.y',.08);set('shL.rz',-.5);set('shR.rz',.4);set('hpL.rx',-.15);set('knR.rx',.35);break;
    case'tied':case'ko':set('hips.y',.14);set('hpL.rx',-1.45);set('hpR.rx',-1.35);set('knL.rx',1.4);set('knR.rx',1.5);set('spine.rx',.25);set('shL.rx',.4);set('shR.rx',.4);set('elL.rx',-.8);set('elR.rx',-.8);set('neck.rx',.5);break;
    default:{// idle: breathing, a little weight shift
      const b=Math.sin(now*1.7+id),w=Math.sin(now*.45+id*1.3);set('spine.rx',.02*b);set('hips.x',.012*w);set('hips.rz',0);set('shL.rz',.06+.015*b);set('shR.rz',-.06-.015*b);
      set('hpL.rx',.03*w);set('hpR.rx',-.03*w);set('neck.ry',.18*Math.sin(now*.31+id*2));}
  }
  if(armed&&anim!=='dead'&&anim!=='swim'&&anim!=='ko'){const al=u.state==='alert'||u.state==='combat',P=c3ik(al?'aim':'port');
    set('shR.rx',P.R[0]);set('shR.rz',P.R[1]);set('elR.rx',P.R[2]);set('shL.rx',P.L[0]);set('shL.rz',P.L[1]);set('elL.rx',P.L[2]);
    if(al){set('rifle.rx',1.45);set('rifle.rz',0);set('rifle.x',-.07);set('rifle.y',.21);set('rifle.z',.17);}}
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
/* two-bone arm solve (shoulder pitch+roll, elbow) so hands land on the rifle; solved once per grip and cached */
C3.ik={};
function c3ik(name){if(C3.ik[name])return C3.ik[name];const sw=.122,E=new THREE.Euler(),M=new THREE.Matrix4(),Me=new THREE.Matrix4(),v=new THREE.Vector3(),w=new THREE.Vector3();
  const grips={port:{R:[-.06,.09,.14],L:[.08,.22,.12]},aim:{R:[-.07,.2,.1],L:[-.05,.205,.26]}}[name];
  const hand=(side,rx,rz,el)=>{E.set(rx,0,rz);M.makeRotationFromEuler(E);Me.makeRotationX(el);w.set(0,-.155,0).applyMatrix4(Me).add(new THREE.Vector3(0,-.15,0)).applyMatrix4(M);return w.add(v.set(side*sw,.245,0));};
  const solve=(side,t)=>{let best=[0,0,0],bd=1e9;const T=new THREE.Vector3(...t);
    for(let a=-2.6;a<=.6;a+=.1)for(let b=-1.4;b<=1.4;b+=.1)for(let c=-2.6;c<=0;c+=.1){const d=hand(side,a,b,c).distanceToSquared(T)+(side>0?Math.max(0,-b-.2):Math.max(0,b-.2))*.002;if(d<bd){bd=d;best=[a,b,c];}}
    for(let st=.05;st>.005;st/=2)for(let i=0;i<3;i++)for(const dd of[-st,st]){const q=best.slice();q[i]+=dd;const d=hand(side,...q).distanceToSquared(T);if(d<bd){bd=d;best=q;}}
    return best;};
  return C3.ik[name]={R:solve(-1,grips.R),L:solve(1,grips.L)};}
function c3apply(m,T,dt,snap){const k=snap?1:1-Math.exp(-dt*13);const j=m.j;
  for(const key in T){const[b,p]=key.split('.');const o=b==='root'?m.root:j[b];if(!o)continue;const cur=m.t[key]??T[key];const v=cur+(T[key]-cur)*k;m.t[key]=v;
    if(p==='x')o.position.x=v;else if(p==='y')o.position.y=v;else if(p==='z')o.position.z=v;else if(p==='rx')o.rotation.x=v;else if(p==='ry')o.rotation.y=v;else if(p==='rz')o.rotation.z=v;}}
/* ---------- wiring into the 3D view ---------- */
function c3get(id,key){let m=C3.models.get(id);if(m&&m.key!==key){V3.scene.remove(m.root);m=null;}
  if(!m){m=c3build(key);V3.scene.add(m.root);C3.models.set(id,m);}m.seen=C3.frame;return m;}
function c3animOf(u,isCmd){if(u.dead)return u.ko||u.tied?'ko':'dead';if(u.ko||u.tied)return'ko';if(isCmd&&u.swim)return'swim';if(!isCmd&&u.inCover&&!u.exposed&&!u.moving)return'crouch';let a=animOf(u,isCmd);
  if(a==='attack'||a==='throw'||a==='work'||a==='reach')a=u.moving?'walk':'idle';return a;}
function c3place(m,u,isCmd,dt,forced){const anim=forced||c3animOf(u,isCmd);const hidden=(isCmd&&V3.mode==='1st'&&u.id===G.sel)||(!isCmd&&(u.carriedBy>=0||u.stashed||u.sunk||u.vanish));
  m.root.visible=!hidden;if(hidden)return;const y0=(u.z||0)*K3+(anim==='dead'?.05:anim==='swim'?.12:0);m.root.position.set(u.x,y0,u.y);
  const f=u.facing||0,ty=Math.atan2(Math.cos(f),Math.sin(f));m.root.rotation.order='YXZ';
  const snap=m.lastSeen!==C3.frame-1;
  // turn along the shortest arc, damped (no snapping to a new facing); a fresh model starts already facing the right way
  if(snap||m.yaw==null)m.yaw=ty;else{let e=ty-m.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));m.yaw+=e*(1-Math.exp(-dt*(anim==='run'?16:12)));}
  m.root.rotation.y=m.yaw;m.lastSeen=C3.frame;c3apply(m,c3target(m,u,anim,dt),dt,snap);
  if(anim==='dead'||anim==='swim'){m.j.shadow.visible=false;}else m.j.shadow.visible=true;}
const C3_updateActor3=updateActor3;updateActor3=function(u,isCmd){
  if(!SETTINGS.people3d||!C3.on)return C3_updateActor3(u,isCmd);
  const lk=lookKeyOf(u,isCmd);if(!C3_DEF[lk]||u.rail||u.dog||(!isCmd&&u.type==='boat'))return C3_updateActor3(u,isCmd);
  const a=actorRec(u,isCmd);a.g.visible=false;a.sh.visible=false;
  c3place(c3get((isCmd?'c':'g')+(isCmd?u.id:u.idn),lk),u,isCmd,C3.dt||.016);};
const C3_render=V3.render;V3.render=function(dt){C3.frame++;C3.dt=Math.min(.05,dt||.016);const r=C3_render.apply(V3,arguments);
  if(SETTINGS.people3d&&C3.on&&G){
    if(G.civs)G.civs.forEach((c,i)=>{const m=c3get('v'+i,c.contact?'civ2':(c.look||'civ1'));
      if(c._px3!=null){const dx=c.x-c._px3,dy=c.y-c._py3,d=Math.hypot(dx,dy);if(d<.5)c.odo3=(c.odo3||0)+d;c.mv3=d>1e-4;
        if(c.mv3){const t=Math.atan2(dy,dx);if(c.f3==null)c.f3=t;let e=t-c.f3;e=Math.atan2(Math.sin(e),Math.cos(e));c.f3+=e*Math.min(1,C3.dt*8);}}c._px3=c.x;c._py3=c.y;
      const pseudo={x:c.x,y:c.y,z:0,facing:c.f3||0,odo:c.odo3||0,idn:1000+i};
      c3place(m,pseudo,false,C3.dt,c.mv3?(c.st==='flee'?'run':'walk'):'idle');});
    for(const[id,m]of C3.models)if(m.seen!==C3.frame)m.root.visible=false;}
  return r;};
/* when the map is rebuilt the scene is new: forget old models */
const C3_build=V3.build;V3.build=function(){for(const m of C3.models.values())if(m.root.parent)m.root.parent.remove(m.root);C3.models.clear();return C3_build.apply(V3,arguments);};
