/* Black Berets: one continuous, smooth body for every 3D person.
   The old bodies were rigid tubes and balls stuck on bones (ball shoulders, tube elbows, big heads).
   Here the body is sculpted as a signed-distance field — chest, waist, pelvis, trapezius, deltoids,
   tapered arms and legs, calves, hands and shoes melted together with smooth unions — and turned into
   a mesh once per character with surface nets. Normals come from the field, so shading is smooth.
   Skin weights blend across shoulders, elbows, hips and knees, so joints bend instead of breaking.
   Proportions follow the 8-head heroic figure (see CLAUDE.md): head 0.13, chin 0.87, shoulders 0.80,
   elbow 0.63, wrist 0.49, crotch 0.48, knee 0.27. Arms are sculpted in a slight A-pose (bind pose) so
   they never fuse with the ribs; the animation brings them down to the sides.
   Built once per character key and cached; ~10–13k triangles, one draw call per person. */
C3.sculpt={};C3.shape={};
const C3_ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function c3shape(key){if(C3.shape[key])return C3.shape[key];
  const D=C3_DEF[key]||C3_DEF.guard,F=!!D.female,bk=Math.sqrt(D.build||1),B=(D.build||1)*(F?.9:1),FT=c3fit(key,B,F),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const sw=(F?cl(FT.sw,.1,.11):cl(FT.sw,.115,.126))*Math.min(1.05,bk);
  const aR=cl(FT.aR,F?.022:.026,F?.026:.032)*bk;
  const cR=cl(FT.cR,F?.074:.088,F?.084:.1)*bk;
  const wR=Math.min(cl(FT.wR,F?.058:.074,F?.068:.092)*bk,cR*.97);
  const dz=cl(FT.dz,.72,.84);
  const hw=cl(FT.hw,F?.046:.052,F?.051:.06);
  const lR=Math.min(cl(FT.lR,F?.036:.04,F?.041:.049)*bk,hw*.84);
  const pR=Math.max(wR*(F?1.1:1.03),hw+lR*.8);
  const AF=C3.fitArt&&C3.fitArt[key];   // a 3D outfit sheet sets the arm angle and stance to match its drawing
  const hw2=AF&&AF.hw?cl(AF.hw,F?.044:.05,F?.07:.074):hw,lR2=Math.min(lR,hw2*.84),pR2=Math.max(wR*(F?1.1:1.03),hw2+lR2*.8);
  return C3.shape[key]={F,sw,aR,cR,wR,dz,hw:hw2,lR:lR2,pR:pR2,A:AF&&AF.A!=null?AF.A:.3,coat:!!D.coat};}

/* the field: every primitive reports its raw distance; the body combines them with local smooth unions */
function c3field(S){const{F,sw,aR,cR,wR,dz,hw,lR,pR,A}=S,sA=Math.sin(A),cA=Math.cos(A);
  const ell=(cx,cy,cz,rx,ry,rz)=>(x,y,z)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=Math.sqrt(a*a+b*b+c*c),k1=Math.sqrt(a*a/(rx*rx)+b*b/(ry*ry)+c*c/(rz*rz));return k1<1e-9?-Math.min(rx,ry,rz):k0*(k0-1)/k1;};
  const cone=(ax,ay,az,bx,by,bz,ra,rb)=>{const ex=bx-ax,ey=by-ay,ez=bz-az,L2=ex*ex+ey*ey+ez*ez;return(x,y,z)=>{const px=x-ax,py=y-ay,pz=z-az;let h=(px*ex+py*ey+pz*ez)/L2;h=h<0?0:h>1?1:h;
    const qx=px-ex*h,qy=py-ey*h,qz=pz-ez*h;return Math.sqrt(qx*qx+qy*qy+qz*qz)-(ra+(rb-ra)*h);};};
  const smin=(a,b,k)=>{if(k<=1e-6)return a<b?a:b;const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
  // regions: 0 torso 1 pelvis 2 neck | arm L 3 upper 4 fore 5 hand | arm R 6 7 8 | leg L 9 thigh 10 shin 11 shoe | leg R 12 13 14
  const P=[];const add=(reg,f)=>{P.push({reg,f});return P.length-1;};
  const chest=add(0,ell(0,.705,-.004,cR,.118,cR*dz)),waist=add(0,ell(0,.605,0,wR,.088,wR*dz)),trap=add(0,ell(0,.778,-.014,sw*.78,.028,cR*dz*.64));
  const bust=F?add(0,ell(0,.712,cR*dz*.42,cR*.84,.048,cR*dz*.62)):-1;
  const pelvis=add(1,ell(0,.505,-.006,pR,.078,pR*dz*1.04));
  const neck=add(2,cone(0,.775,-.006,0,.888,.004,F?.027:.031,F?.023:.027));
  const arm=[],leg=[];
  for(const sx of[1,-1]){const dx=sx*sA,dy=-cA,shx=sx*sw,shy=.775,o=sx>0?3:6;
    const ex=shx+dx*.15,ey=shy+dy*.15,wx=shx+dx*.278,wy=shy+dy*.278,hx=shx+dx*.31,hy=shy+dy*.31;
    arm.push({sx,shx,shy,dx,dy,del:add(o,ell(shx+sx*.002,shy-.026,0,aR*1.08,aR*1.18,aR*1.06)),up:add(o,cone(shx,shy,0,ex,ey,0,aR*1.0,aR*.84)),
      fo:add(o+1,cone(ex,ey,0,wx,wy,0,aR*.86,aR*.6)),ha:add(o+2,ell(hx,hy,.004,F?.014:.016,F?.027:.03,F?.019:.022))});}
  for(const sx of[1,-1]){const x=sx*hw,o=sx>0?9:12;
    leg.push({th:add(o,cone(x,.49,-.004,x,.262,.004,lR*1.12,lR*.76)),sh:add(o+1,cone(x,.262,.004,x,.058,-.004,lR*.74,lR*.54)),
      ca:add(o+1,ell(x,.185,-.012,lR*.68,.065,lR*.72)),fo:add(o+2,ell(x,.032,.026,lR*.74+.004,.033,F?.064:.072))});}
  const d=new Float64Array(P.length);
  const f=(x,y,z,raw)=>{for(let i=0;i<P.length;i++)d[i]=P[i].f(x,y,z);
    d[leg[0].fo]=Math.max(d[leg[0].fo],-y);d[leg[1].fo]=Math.max(d[leg[1].fo],-y);if(raw)return d;
    let b=smin(d[chest],d[waist],.06);b=smin(b,d[trap],.05);if(bust>=0)b=smin(b,d[bust],.03);b=smin(b,d[pelvis],.06);b=smin(b,d[neck],.035);
    for(const a of arm){let q=smin(d[a.del],d[a.up],.03);q=smin(q,d[a.fo],.025);q=smin(q,d[a.ha],.012);
      const s=(x-a.shx)*a.dx+(y-a.shy)*a.dy;b=smin(b,q,.04*(1-C3_ss(-.02,.07,s)));}
    for(const l of leg){let q=smin(d[l.th],d[l.sh],.025);q=smin(q,d[l.ca],.03);q=smin(q,d[l.fo],.02);b=smin(b,q,.04*C3_ss(.42,.5,y));}
    return b;};
  return{f,P,arm,leg,d};}

/* surface nets over the field: one vertex per surface cell, quads across every sign-changing edge */
function c3nets(f,x0,y0,z0,nx,ny,nz,h){const N=nx*ny*nz,V=new Float32Array(N),I=(i,j,k)=>i+nx*(j+ny*k);
  // narrow band: a coarse pass (every 3rd sample) finds where the skin is; fine samples are only computed near it
  const cx=Math.ceil((nx-1)/3)+1,cy=Math.ceil((ny-1)/3)+1,cz=Math.ceil((nz-1)/3)+1,Vc=new Float32Array(cx*cy*cz),Ic=(i,j,k)=>i+cx*(j+cy*k);
  for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)Vc[Ic(i,j,k)]=f(x0+i*3*h,y0+j*3*h,z0+k*3*h);
  const band=h*2.9;   // farther than any fine sample is from its coarse neighbour: the sign cannot change
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const ci=Math.round(i/3),cj=Math.round(j/3),ck=Math.round(k/3),vc=Vc[Ic(Math.min(ci,cx-1),Math.min(cj,cy-1),Math.min(ck,cz-1))];
    V[I(i,j,k)]=Math.abs(vc)>band?vc:f(x0+i*h,y0+j*h,z0+k*h);}
  const vid=new Int32Array(N).fill(-1),pos=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],c=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;
    for(let q=0;q<8;q++){c[q]=V[I(i+(q&1),j+((q>>1)&1),k+((q>>2)&1))];if(c[q]<0)m|=1<<q;}if(m===0||m===255)continue;
    let sx=0,sy=0,sz=0,n=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);
      sx+=(a&1)+t*((b&1)-(a&1));sy+=((a>>1)&1)+t*(((b>>1)&1)-((a>>1)&1));sz+=((a>>2)&1)+t*(((b>>2)&1)-((a>>2)&1));n++;}
    vid[I(i,j,k)]=pos.length/3;pos.push(x0+(i+sx/n)*h,y0+(j+sy/n)*h,z0+(k+sz/n)*h);}
  const quads=[];const q4=(a,b,cc,dd,flip)=>{if(a<0||b<0||cc<0||dd<0)return;quads.push(flip?[a,dd,cc,b]:[a,b,cc,dd]);};
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v0=V[I(i,j,k)]<0;
    if(i<nx-1&&j>0&&k>0&&v0!==(V[I(i+1,j,k)]<0))q4(vid[I(i,j-1,k-1)],vid[I(i,j,k-1)],vid[I(i,j,k)],vid[I(i,j-1,k)],v0);
    if(j<ny-1&&i>0&&k>0&&v0!==(V[I(i,j+1,k)]<0))q4(vid[I(i-1,j,k-1)],vid[I(i-1,j,k)],vid[I(i,j,k)],vid[I(i,j,k-1)],v0);
    if(k<nz-1&&i>0&&j>0&&v0!==(V[I(i,j,k+1)]<0))q4(vid[I(i-1,j-1,k)],vid[I(i,j-1,k)],vid[I(i,j,k)],vid[I(i-1,j,k)],v0);}
  return{pos,quads};}

/* weights for one vertex: blend across neck, waist, shoulder, elbow, hip and knee by position along each limb */
function c3weights(reg,x,y,z,S,B){const w={},add=(b,v)=>{if(v>1e-4)w[b]=(w[b]||0)+v;};
  const torso=(k)=>{const wS=C3_ss(.54,.62,y),wN=C3_ss(.835,.875,y);add(B.hips,k*(1-wS));add(B.spine,k*wS*(1-wN));add(B.neck,k*wS*wN);};
  const armC=(sx,k)=>{const sA=Math.sin(S.A)*sx,cA=Math.cos(S.A),s=(x-sx*S.sw)*sA+(y-.775)*-cA,wM=C3_ss(-.05,.035,s),wC=C3_ss(.125,.175,s),L=sx>0?'L':'R';
    torso(k*(1-wM));add(B['sh'+L],k*wM*(1-wC));add(B['el'+L],k*wM*wC);};
  const legC=(sx,k,pel)=>{const s=.5-y,wM=pel?C3_ss(-.01,.075,s):C3_ss(-.04,.04,s),wC=C3_ss(.21,.28,s),L=sx>0?'L':'R';
    add(B.hips,k*(1-wM));add(B['hp'+L],k*wM*(1-wC));add(B['kn'+L],k*wM*wC);};
  if(reg<=2)reg===1?(()=>{const sL=C3_ss(-.03,.03,x);legC(1,sL,1);legC(-1,1-sL,1);})():torso(1);
  else if(reg<=8)armC(reg<=5?1:-1,1);else legC(reg<=11?1:-1,1,0);
  const e=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),t=e.reduce((a,b)=>a+b[1],0);return e.map(([b,v])=>[+b,v/t]);}

/* sculpt (cached per key): positions, normals, colours, regions in root space, bind pose = A-pose arms */
function c3sculpt(key){if(C3.sculpt[key])return C3.sculpt[key];const D=C3_DEF[key]||C3_DEF.guard,S=c3shape(key),FD=c3field(S),f=FD.f;
  const h=.0112,x0=-.27,y0=-.012,z0=-.135,nx=Math.ceil(.54/h)+1,ny=Math.ceil(.925/h)+1,nz=Math.ceil(.29/h)+1;
  const{pos,quads}=c3nets((x,y,z)=>f(x,y,z),x0,y0,z0,nx,ny,nz,h);const nv=pos.length/3,nor=new Float32Array(nv*3),reg=new Uint8Array(nv),e=.0015;
  for(let v=0;v<nv;v++){let x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];
    // one Newton step onto the surface; the same gradient is the (smooth) normal
    const d0=f(x,y,z),gx=f(x+e,y,z)-f(x-e,y,z),gy=f(x,y+e,z)-f(x,y-e,z),gz=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(gx,gy,gz)||1;
    const k=d0*2*e/(l*l);x-=gx*k;y-=gy*k;z-=gz*k;
    pos[v*3]=x;pos[v*3+1]=y;pos[v*3+2]=z;nor[v*3]=gx/l;nor[v*3+1]=gy/l;nor[v*3+2]=gz/l;
    const d=f(x,y,z,true);let bi=0;for(let i=1;i<FD.P.length;i++)if(d[i]<d[bi])bi=i;reg[v]=FD.P[bi].reg;}
  const col=r=>r===2||r===5||r===8?D.skin:r===11||r===14?D.shoes:r===1?(S.coat?D.top:D.pants):r>=9?D.pants:D.top;
  const cols={};const cOf=r=>cols[r]||(cols[r]=c3col(col(r)));
  // non-indexed triangles (the art projection picks one drawing per triangle), wound to face out
  const T=quads.length*2,P=new Float32Array(T*9),Nn=new Float32Array(T*9),C=new Float32Array(T*9),R=new Uint8Array(T*3),noArt=new Uint8Array(T);let t=0;
  const tri=(a,b,c)=>{const ax=pos[a*3],ay=pos[a*3+1],az=pos[a*3+2],ux=pos[b*3]-ax,uy=pos[b*3+1]-ay,uz=pos[b*3+2]-az,vx=pos[c*3]-ax,vy=pos[c*3+1]-ay,vz=pos[c*3+2]-az;
    const fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx;const sn=fx*(nor[a*3]+nor[b*3]+nor[c*3])+fy*(nor[a*3+1]+nor[b*3+1]+nor[c*3+1])+fz*(nor[a*3+2]+nor[b*3+2]+nor[c*3+2]);
    const vs=sn>=0?[a,b,c]:[a,c,b];let na=0;
    vs.forEach((v,i)=>{for(let q=0;q<3;q++){P[t*9+i*3+q]=pos[v*3+q];Nn[t*9+i*3+q]=nor[v*3+q];}const cc=cOf(reg[v]);C[t*9+i*3]=cc.r;C[t*9+i*3+1]=cc.g;C[t*9+i*3+2]=cc.b;R[t*3+i]=reg[v];
      const r=reg[v];if(r===2||r===5||r===8||r===11||r===14)na=1;});noArt[t]=na;t++;};
  for(const[a,b,c,d]of quads){const d1=(pos[a*3]-pos[c*3])**2+(pos[a*3+1]-pos[c*3+1])**2+(pos[a*3+2]-pos[c*3+2])**2,d2=(pos[b*3]-pos[d*3])**2+(pos[b*3+1]-pos[d*3+1])**2+(pos[b*3+2]-pos[d*3+2])**2;
    if(d1<=d2){tri(a,b,c);tri(a,c,d);}else{tri(a,b,d);tri(b,c,d);}}
  // surface probes for placing rigid details (zips, belts, badges, gear) right on the skin
  const march=(y,dx,dz)=>{let r=0;for(;r<.3;r+=.002)if(f(dx*r,y,dz*r)>0)break;return r;};
  const probe={x:y=>march(y,1,0),z:y=>march(y,0,1),zb:y=>march(y,0,-1)};
  return C3.sculpt[key]={P,N:Nn,C,R,noArt,S,probe,tris:T};}

/* fresh geometry for one person (arrays shared from the cache, never mutated), with skin weights for its bones */
function c3bodyGeo(key,bones,B){const sc=c3sculpt(key),n=sc.P.length/3,g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(sc.P,3));g.setAttribute('normal',new THREE.BufferAttribute(sc.N,3));g.setAttribute('color',new THREE.BufferAttribute(sc.C,3));
  if(!sc.SI){const SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
    for(let v=0;v<n;v++){const ws=c3weights(sc.R[v],sc.P[v*3],sc.P[v*3+1],sc.P[v*3+2],sc.S,B);ws.forEach(([b,w],i)=>{SI[v*4+i]=b;SW[v*4+i]=w;});}
    sc.SI=SI;sc.SW=SW;}
  g.setAttribute('skinIndex',new THREE.BufferAttribute(sc.SI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sc.SW,4));
  g.userData.triNoArt=sc.noArt;g.userData.body=1;return g;}

/* pre-build every character's sculpt in idle time after load, so nobody hitches when a new face walks on screen */
(function c3prewarm(){const ks=Object.keys(C3_DEF);let i=0;const step=dl=>{while(i<ks.length&&(!dl||dl.timeRemaining()>12)){try{c3sculpt(ks[i]);}catch(e){}i++;if(!dl)break;}
  if(i<ks.length)(window.requestIdleCallback||(f=>setTimeout(()=>f(null),120)))(step);};setTimeout(()=>step(null),1500);})();

/* high-resolution 3D outfit sheets (assets/tex3d/<key>.jpg, listed in TEX3D): front | side (facing right) | back,
   on flat magenta. Keyed out, cropped per panel and packed into the same atlas layout the sprite art used.
   If a sheet arrives after a model was built, that character is rebuilt with it. */
C3.sheet={};
function c3sheetLoad(key){const im=new Image();im.onload=()=>{try{
  const W=im.width,H=im.height,pw=Math.floor(W/3),src=document.createElement('canvas');src.width=W;src.height=H;const sx=src.getContext('2d',{willReadFrequently:true});sx.drawImage(im,0,0);
  const D=sx.getImageData(0,0,W,H),d=D.data;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],m=Math.min(r,b)-g;   // magenta-ness
    if(m>60){const a=Math.max(0,Math.min(255,255-(m-60)*2.2));d[i+3]=a;}
    if(m>0&&d[i+3]>0){const s=Math.min(m,Math.max(0,(r+b)/2-g))*.85;d[i]=Math.max(0,r-s*.5);d[i+2]=Math.max(0,b-s*.5);}}  // despill pink edges
  sx.putImageData(D,0,0);
  const box=[];for(let v=0;v<3;v++){let t=H,bo=0,l=pw,r=0;for(let y=0;y<H;y++)for(let x=0;x<pw;x++)if(d[(y*W+v*pw+x)*4+3]>128){if(y<t)t=y;if(y>bo)bo=y;if(x<l)l=x;if(x>r)r=x;}box.push({t,bo,l,r});}
  const fh=1024,figH=Math.max(...box.map(b=>b.bo-b.t)),k=(fh*.9)/figH,fw=512,cv=document.createElement('canvas');cv.width=fw*3;cv.height=fh;const x=cv.getContext('2d');
  x.imageSmoothingQuality='high';const st=[];
  box.forEach((b,v)=>{const w=(b.r-b.l+1)*k,h=(b.bo-b.t+1)*k,dx=v*fw+(fw-w)/2,dy=fh*.95-h;x.drawImage(src,v*pw+b.l,b.t,b.r-b.l+1,b.bo-b.t+1,dx,dy,w,h);});
  const A=x.getImageData(0,0,fw*3,fh).data;
  for(let v=0;v<3;v++){let top=fh,bot=0,cxs=0,n=0;for(let y=0;y<fh;y++)for(let xx=0;xx<fw;xx++)if(A[(y*fw*3+v*fw+xx)*4+3]>60){if(y<top)top=y;if(y>bot)bot=y;if(y>fh*.35&&y<fh*.8){cxs+=xx;n++;}}st.push({top,bot,cx:n?cxs/n:fw/2});}
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  C3.sheet[key]={t,st,fw,fh};delete C3.art[key];
  // measure the front drawing: arm angle (A-pose) and leg spacing, so the 3D body matches the paint
  {const f=st[0],Hf=f.bot-f.top,u=1.02/Hf,spans=y3=>{const row=Math.round(f.bot-y3/u),out=[];let l=-1;for(let xx=0;xx<fw;xx++){const on=A[(row*fw*3+xx)*4+3]>128;if(on&&l<0)l=xx;if(!on&&l>=0){if(xx-l>3)out.push([l,xx-1]);l=-1;}}if(l>=0)out.push([l,fw-1]);return out;};
    const fit={};const lg=spans(.2);if(lg.length>=2){const a=lg[0],b=lg[lg.length-1];fit.hw=((b[0]+b[1])/2-(a[0]+a[1])/2)/2*u;}
    const sw=c3shape(key).sw,ang=[];for(const y3 of[.66,.6,.56]){const sp=spans(y3);if(sp.length>=3){const a=sp[0],b=sp[sp.length-1],ax=((b[0]+b[1])/2-(a[0]+a[1])/2)/2*u;ang.push(Math.atan2(Math.max(0,ax-sw),.775-y3));}}
    fit.A=ang.length?Math.max(.12,Math.min(.62,ang.reduce((p,q)=>p+q,0)/ang.length)):.14;
    // coat hem: walk down the middle (between the legs) until the drawing turns transparent
    {const cx=Math.round(f.cx);for(let y3=.47;y3>.12;y3-=.005){const row=Math.round(f.bot-y3/u);if(A[(row*fw*3+cx)*4+3]<100){fit.hem=y3;break;}}}
    (C3.fitArt||(C3.fitArt={}))[key]=fit;delete C3.shape[key];delete C3.sculpt[key];}
  for(const[id,m]of C3.models)if(m.key===key){if(m.root.parent)m.root.parent.remove(m.root);C3.models.delete(id);}   // rebuilt next frame with the sheet
}catch(e){console.warn('3D sheet '+key,e);}};im.src='assets/tex3d/'+key+'.jpg?v='+(window.TEX3D_V||1);}
if(typeof TEX3D!=='undefined')TEX3D.forEach(c3sheetLoad);
