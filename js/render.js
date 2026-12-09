'use strict';
/* ============================================================
   RENDER — isometric canvas renderer.
   Layers: floor cache → ground overlays (cones, tracks, paths)
   → depth-sorted objects → particles → darkness/light → glow
   → overlays (x-ray, icons, barks) → weather → edge markers.
   Every drawable checks ART first and falls back to procedural.
   ============================================================ */
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const darkCv=document.createElement('canvas'),dctx=darkCv.getContext('2d');
let VW=0,VH=0,DPR=1;
const cam={x:0,y:0,zoom:1,follow:-1};
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);VW=innerWidth;VH=innerHeight;
  cv.width=darkCv.width=Math.round(VW*DPR);cv.height=darkCv.height=Math.round(VH*DPR);
  const b=document.getElementById('bottom');if(b)document.documentElement.style.setProperty('--hudH',b.offsetHeight+'px');}
addEventListener('resize',resize);resize();
const applyWorld=c=>c.setTransform(DPR*cam.zoom,0,0,DPR*cam.zoom,DPR*(VW/2-cam.x*cam.zoom),DPR*(VH/2-cam.y*cam.zoom));
const toScreen=(x,y,z=0)=>{const[X,Y]=P(x,y,z);return[(X-cam.x)*cam.zoom+VW/2,(Y-cam.y)*cam.zoom+VH/2];};
const toGrid=(sx,sy)=>{const X=(sx-VW/2)/cam.zoom+cam.x,Y=(sy-VH/2)/cam.zoom+cam.y;return{x:(X/HW+Y/HH)/2,y:(Y/HH-X/HW)/2};};
function clampCam(){if(!MAP)return;cam.x=clamp(cam.x,-MAP.h*HW,MAP.w*HW);cam.y=clamp(cam.y,0,(MAP.w+MAP.h)*HH);}
function centerOn(x,y){[cam.x,cam.y]=P(x,y,0);clampCam();}
function panOf(x,y){const[sx]=toScreen(x,y);return clamp((sx/VW)*2-1,-1,1)*.7;}

/* ---------- helpers ---------- */
function poly(c,pts,fill){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();if(fill){c.fillStyle=fill;c.fill();}}
function ell(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function ln(c,x1,y1,x2,y2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);const f=v=>Math.max(0,Math.min(255,Math.round(amt<0?v*(1+amt):v+(255-v)*amt)));return`rgb(${f(n>>16)},${f((n>>8)&255)},${f(n&255)})`;}
function label(c,text,x,y,col,size=13){c.font=`bold ${size}px Impact,"Arial Black",sans-serif`;c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y);}

/* ---------- floor cache ("pre-rendered" layer, like the 1998 game) ---------- */
let floorCv=null,FOX=0,FOY=0,STATIC=[];
function floorKind(t,x,y){const th=THEME();if(t==='~'||t==='U')return'water';if(t==='v')return th==='arctic'?'chasm':'water';if(t==='A')return th==='city'?'road':'sand';if(t==='h')return'rail';if(t==='j')return'bridge';if(t==='Y'||t==='P')return'concrete';if(t==='O')return'gravel';if(t==='i')return'ice';if(t==='k'||t==='M')return'concrete';if(t==='D')return'dock';if(t==='r')return'road';if(t===',')return th==='city'?'lot':th==='algiers'?'sandlot':'gravel';if(t==='e')return'extraction';return th==='city'?'pave':th==='algiers'?'sand':'snow';}
function diamond(c,x,y,fill){poly(c,[P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)],fill);c.strokeStyle=fill;c.lineWidth=.6;c.stroke();}
function buildFloor(){
  FOX=MAP.h*HW+HW;FOY=HH*2;
  floorCv=document.createElement('canvas');floorCv.width=(MAP.w+MAP.h)*HW+HW*2;floorCv.height=(MAP.w+MAP.h)*HH+HH*4;
  const f=floorCv.getContext('2d');f.translate(FOX,FOY);
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){
    const t=MAP.t[y][x],r=hash(x,y,1),k=floorKind(t,x,y);
    const th=THEME(),city=th==='city',alg=th==='algiers';
    const col={water:city?`hsl(205,35%,${11+r*3}%)`:alg?`hsl(200,55%,${16+r*4}%)`:`hsl(214,45%,${15+r*4}%)`,dock:`hsl(28,35%,${30+r*5}%)`,road:city?`hsl(225,8%,${20+r*4}%)`:alg?`hsl(32,18%,${48+r*5}%)`:`hsl(35,10%,${50+r*5}%)`,
      pave:`hsl(30,6%,${46+r*6}%)`,lot:`hsl(28,14%,${33+r*6}%)`,sand:`hsl(38,38%,${68+r*6}%)`,sandlot:`hsl(34,32%,${56+r*6}%)`,gravel:`hsl(212,9%,${66+r*6}%)`,
      extraction:`hsl(28,30%,${34+r*4}%)`,snow:`hsl(213,22%,${82+r*6}%)`,ice:`hsl(200,35%,${78+r*6}%)`,concrete:`hsl(210,6%,${55+r*5}%)`,chasm:`hsl(220,30%,${6+r*3}%)`,rail:`hsl(213,18%,${76+r*5}%)`,bridge:`hsl(220,30%,${6+r*3}%)`}[k];
    diamond(f,x,y,col);
    const tex=ART.tiles[k];
    if(tex){f.save();f.setTransform(HW,HH,-HW,HH,FOX,FOY);const pat=f.createPattern(tex.img,'repeat');
      if(pat.setTransform)pat.setTransform(new DOMMatrix().scale((tex.s.tiles||4)/tex.img.width));f.fillStyle=pat;f.fillRect(x,y,1,1);f.restore();}
    else if(k==='dock'||k==='extraction'){f.strokeStyle='rgba(0,0,0,.35)';f.lineWidth=1;for(let q=1;q<4;q++){const a=P(x+q/4,y),b=P(x+q/4,y+1);ln(f,a[0],a[1],b[0],b[1]);}}
    else if(k==='road'&&city){const R=(xx,yy)=>{const q=tileAt(xx,yy);return q==='r'||q==='A';};const vert=R(x,y-1)&&R(x,y+1)&&!(R(x-1,y)&&R(x+1,y));
      f.fillStyle='rgba(255,255,255,.05)';for(let q=0;q<4;q++){const p=P(x+hash(x,y,q+3),y+hash(x,y,q+9));f.fillRect(p[0],p[1],3,1);}
      if(R(x+1,y)!==R(x-1,y)||R(x,y+1)!==R(x,y-1)){f.strokeStyle='rgba(235,200,80,.45)';f.lineWidth=1.4;f.setLineDash([6,6]);
        if(vert){const side=R(x+1,y)?1:0;const a=P(x+side,y),b=P(x+side,y+1);ln(f,a[0],a[1],b[0],b[1]);}else{const side=R(x,y+1)?1:0;const a=P(x,y+side),b=P(x+1,y+side);ln(f,a[0],a[1],b[0],b[1]);}f.setLineDash([]);}}
    else if(k==='road'){f.strokeStyle='rgba(60,50,40,.22)';f.lineWidth=2;const vert=tileAt(x,y-1)==='r'&&tileAt(x,y+1)==='r'&&tileAt(x-1,y)!=='r';
      if(vert){for(const o of[.35,.65]){const a=P(x+o,y),b=P(x+o,y+1);ln(f,a[0],a[1],b[0],b[1]);}}else for(const o of[.35,.65]){const a=P(x,y+o),b=P(x+1,y+o);ln(f,a[0],a[1],b[0],b[1]);}}
    else if(k==='pave'){f.strokeStyle='rgba(0,0,0,.16)';f.lineWidth=1;poly(f,[P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)]);f.stroke();
      if(hash(x,y,4)<.3){f.fillStyle='rgba(0,0,0,.12)';const p=P(x+.3+hash(x,y,5)*.4,y+.3+hash(x,y,6)*.4);ell(f,p[0],p[1],5,2);f.fill();}
      for(const[dx,dy,a0,a1]of[[0,-1,[0,0],[1,0]],[-1,0,[0,0],[0,1]],[1,0,[1,0],[1,1]],[0,1,[0,1],[1,1]]]){const q=tileAt(x+dx,y+dy);if(q==='r'||q==='A'){f.strokeStyle='rgba(210,205,195,.55)';f.lineWidth=2;const a=P(x+a0[0],y+a0[1]),b=P(x+a1[0],y+a1[1]);ln(f,a[0],a[1],b[0],b[1]);}}}
    else if(k==='lot'||k==='sandlot'||k==='sand'){for(let q=0;q<6;q++){const p=P(x+hash(x,y,q+3),y+hash(x,y,q+9));f.fillStyle=hash(x,y,q+20)>.5?'rgba(255,240,210,.12)':'rgba(40,25,10,.16)';f.fillRect(p[0],p[1],2,1);}
      if(k==='sand'&&hash(x,y,8)<.5){f.strokeStyle='rgba(120,90,50,.18)';f.lineWidth=1;poly(f,[P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)]);f.stroke();}}
    else if(k!=='water'){for(let q=0;q<5;q++){const p=P(x+hash(x,y,q+3),y+hash(x,y,q+9));f.fillStyle=hash(x,y,q+20)>.5?'rgba(255,255,255,.35)':'rgba(70,90,120,.12)';f.fillRect(p[0],p[1],2,1);}}
    if(k==='rail'||k==='bridge'){
      if(k==='bridge'){f.fillStyle='#3a3f46';poly(f,[P(x,y+.2),P(x+1,y+.2),P(x+1,y+.8),P(x,y+.8)]);f.fill();f.strokeStyle='#596069';f.lineWidth=1;for(let q=0;q<4;q++){const a=P(x+q/4,y+.2),b=P(x+q/4+.25,y+.8);ln(f,a[0],a[1],b[0],b[1]);}}
      f.strokeStyle='#4a3a2a';f.lineWidth=3;for(let q=0;q<4;q++){const a=P(x+q/4+.12,y+.28),b=P(x+q/4+.12,y+.72);ln(f,a[0],a[1],b[0],b[1]);}
      f.strokeStyle='#8f969e';f.lineWidth=1.6;for(const o of[.38,.62]){const a=P(x,y+o),b=P(x+1,y+o);ln(f,a[0],a[1],b[0],b[1]);}}
    if(k==='chasm'){const n=t=>t!=='v'&&t!=='j';f.strokeStyle='rgba(230,240,250,.7)';f.lineWidth=2.5;
      if(n(tileAt(x,y-1))){const a=P(x,y),b=P(x+1,y);ln(f,a[0],a[1]+1,b[0],b[1]+1);}if(n(tileAt(x-1,y))){const a=P(x,y),b=P(x,y+1);ln(f,a[0]+1,a[1],b[0]+1,b[1]);}
      if(n(tileAt(x+1,y))){const a=P(x+1,y),b=P(x+1,y+1);ln(f,a[0]-1,a[1],b[0]-1,b[1]);}if(n(tileAt(x,y+1))){const a=P(x,y+1),b=P(x+1,y+1);ln(f,a[0],a[1]-1,b[0],b[1]-1);}
      f.fillStyle='rgba(120,140,170,.08)';for(let q=0;q<3;q++){const p=P(x+hash(x,y,q),y+hash(x,y,q+4));f.fillRect(p[0],p[1],3,1);}}
    if(k==='ice'){f.strokeStyle='rgba(255,255,255,.4)';f.lineWidth=1;const a=P(x+hash(x,y,4),y),b=P(x+hash(x,y,5)*.6+.2,y+1);ln(f,a[0],a[1],b[0],b[1]);}
    if(k==='concrete'){f.strokeStyle='rgba(0,0,0,.18)';f.lineWidth=1;poly(f,[P(x,y),P(x+1,y),P(x+1,y+1),P(x,y+1)]);f.stroke();}
    if(k==='extraction'){poly(f,[P(x+.1,y+.1),P(x+.9,y+.1),P(x+.9,y+.9),P(x+.1,y+.9)],'rgba(110,230,90,.22)');}
    if(t!=='~'&&(TALL.includes(tileAt(x-1,y))||TALL.includes(tileAt(x,y-1)))&&!TALL.includes(t))diamond(f,x,y,th==='arctic'?'rgba(10,20,40,.13)':'rgba(0,0,0,.2)');
    if(t==='~'){f.strokeStyle=th==='arctic'?'rgba(220,235,255,.45)':th==='algiers'?'rgba(255,250,235,.35)':'rgba(150,160,170,.35)';f.lineWidth=2;
      if(y>0&&tileAt(x,y-1)!=='~'){const a=P(x,y),b=P(x+1,y);ln(f,a[0],a[1]+1,b[0],b[1]+1);}
      if(x>0&&tileAt(x-1,y)!=='~'){const a=P(x,y),b=P(x,y+1);ln(f,a[0]+1,a[1],b[0]+1,b[1]);}
      if(x<MAP.w-1&&tileAt(x+1,y)!=='~'){const a=P(x+1,y),b=P(x+1,y+1);ln(f,a[0]-1,a[1],b[0]-1,b[1]);}}
  }
}

/* ---------- static objects ---------- */
function drawWallTile(c,x,y,t){
  const h=TILE_INFO[t].tall,same=(xx,yy)=>tileAt(xx,yy)===t,v=hash(x,y,5)*.06;
  const th=THEME(),key=t==='B'?'warehouse':t==='H'?'storefront':t==='T'?'building':'wall',tex=ART.walls[(th==='algiers'?'alg_':'')+key]||{};
  const PAL={city:{'#':['#7a3d30','#5e2e24','#3a2a26'],B:['#4e5058','#3c3e45','#2c2e33'],H:['#7d5236','#5f3e2a','#33292a'],T:['#6b3b2e','#522d24','#2f2828']},
    algiers:{'#':['#e8e1d0','#c9c0ad','#efe9dc'],B:['#d4a465','#b78850','#cfa063'],H:['#f1ece1','#d4ccbc','#e6dfd0'],T:['#e8e1d0','#c9c0ad','#efe9dc']},
    arctic:{'#':['#7c858f','#5b636c','#a6afb9'],B:['#5d6352','#464b3e','#3c4138'],H:['#6a4a30','#523822','#3b2a20'],T:['#5d6352','#464b3e','#3c4138']}};
  const base=PAL[th][t]||PAL[th]['#'],win=th==='algiers'?'#3d6fa8':'#ffc36e',lit=(xx,yy)=>th==='algiers'||hash(xx,yy,13)<(t==='T'?.45:.8);
  const A=P(x,y,h),B=P(x+1,y,h),C=P(x+1,y+1,h),D=P(x,y+1,h),B0=P(x+1,y),C0=P(x+1,y+1),D0=P(x,y+1);
  if(!same(x,y+1)){
    if(tex.side)texQuad(c,tex.side,D,[C[0]-D[0],C[1]-D[1]],[0,h]);else{poly(c,[D0,C0,C,D],shade(base[0],-v));
      c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1;const n=t==='H'?6:t==='B'?4:3;for(let k=1;k<n;k++){const a=P(x,y+1,k*h/n),b=P(x+1,y+1,k*h/n);ln(c,a[0],a[1],b[0],b[1]);}}
    if((t==='B'||t==='H')&&x%2===0&&!tex.side){const w=[P(x+.3,y+1,h*.38),P(x+.7,y+1,h*.38),P(x+.7,y+1,h*.66),P(x+.3,y+1,h*.66)];poly(c,w,lit(x,y)?win:'#2a2a30');c.strokeStyle='#2b2b22';c.lineWidth=1.5;c.stroke();}
    if(t==='T'&&th==='city'&&!tex.side){for(const fl of[.2,.5,.78])for(const u of[.22,.62]){const w=[P(x+u,y+1,h*fl),P(x+u+.18,y+1,h*fl),P(x+u+.18,y+1,h*fl+9),P(x+u,y+1,h*fl+9)];poly(c,w,lit(x*7+u*10,y*5+fl*10)?'#ffcf7e':'#23232a');}
      if(hash(x,y,21)<.3){c.strokeStyle='rgba(20,20,20,.8)';c.lineWidth=1;for(const fl of[.42,.7]){const a=P(x+.15,y+1.08,h*fl),b=P(x+.85,y+1.08,h*fl);ln(c,a[0],a[1],b[0],b[1]);}}}
    const g=c.createLinearGradient(0,D0[1]-12,0,D0[1]);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.25)');poly(c,[D0,C0,P(x+1,y+1,12),P(x,y+1,12)],g);}
  if(!same(x+1,y)){
    if(tex.side)texQuad(c,tex.side,B,[C[0]-B[0],C[1]-B[1]],[0,h]);else poly(c,[B0,C0,C,B],shade(base[1],-v));
    if((t==='B'||t==='H')&&y%2===1&&!tex.side){const w=[P(x+1,y+.3,h*.38),P(x+1,y+.7,h*.38),P(x+1,y+.7,h*.66),P(x+1,y+.3,h*.66)];poly(c,w,lit(x+3,y)?(th==='algiers'?'#2f5f96':'#e6a85a'):'#24242a');c.strokeStyle='#2b2b22';c.lineWidth=1.5;c.stroke();}
    if(t==='T'&&th==='city'&&!tex.side){for(const fl of[.2,.5,.78])for(const u of[.22,.62]){const w=[P(x+1,y+u,h*fl),P(x+1,y+u+.18,h*fl),P(x+1,y+u+.18,h*fl+9),P(x+1,y+u,h*fl+9)];poly(c,w,lit(x*3+u*10,y*9+fl*10)?'#e8b066':'#1e1e24');}}
    c.fillStyle='rgba(0,0,0,.12)';poly(c,[B0,C0,C,B]);c.fill();}
  if(tex.top)texQuad(c,tex.top,A,[B[0]-A[0],B[1]-A[1]],[D[0]-A[0],D[1]-A[1]]);
  else if(th==='arctic'){poly(c,[A,B,C,D],base[2]);const s=.12;poly(c,[P(x+s,y+s,h),P(x+1-s,y+s,h),P(x+1-s,y+1-s,h),P(x+s,y+1-s,h)],t==='#'?'rgba(240,245,252,.9)':`rgba(225,235,245,${.12+hash(x,y,11)*.2})`);}
  else{poly(c,[A,B,C,D],base[2]);if(th==='city'){if(hash(x,y,17)<.08&&t!=='#'){c.fillStyle='#3a3f46';const q=P(x+.5,y+.5,h);c.fillRect(q[0]-5,q[1]-10,10,10);c.fillStyle='#262a30';ell(c,q[0],q[1]-10,5,2.5);c.fill();}}
    else{const s=.1;poly(c,[P(x+s,y+s,h),P(x+1-s,y+s,h),P(x+1-s,y+1-s,h),P(x+s,y+1-s,h)],'rgba(255,255,255,.12)');}}
  c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1;if(!same(x,y+1))ln(c,D[0],D[1],C[0],C[1]);
}
function drawFence(c,x,y){
  const horiz=tileAt(x-1,y)==='f'||tileAt(x+1,y)==='f';
  const a=horiz?P(x,y+.5):P(x+.5,y),b=horiz?P(x+1,y+.5):P(x+.5,y+1),h=28;
  poly(c,[a,b,[b[0],b[1]-h],[a[0],a[1]-h]],'rgba(170,185,200,.1)');
  c.strokeStyle='rgba(190,205,220,.32)';c.lineWidth=.8;
  for(let k=0;k<=6;k++){const t=k/6,px=a[0]+(b[0]-a[0])*t,py=a[1]+(b[1]-a[1])*t;ln(c,px,py,px+(b[0]-a[0])/12,py-h);ln(c,px,py-h,px+(b[0]-a[0])/12,py);}
  for(let k=1;k<4;k++)ln(c,a[0],a[1]-k*h/4,b[0],b[1]-k*h/4);
  c.strokeStyle='#555d66';c.lineWidth=2.2;ln(c,a[0],a[1],a[0],a[1]-h-4);
  c.strokeStyle='rgba(200,200,200,.5)';c.lineWidth=1;c.setLineDash([2,2]);ln(c,a[0],a[1]-h-3,b[0],b[1]-h-3);c.setLineDash([]);
}
function drawPalm(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.3)';ell(c,cx+8,cy+2,18,7);c.fill();if(drawPropArt(c,'palm',cx,cy,hash(x,y,3)>.5))return;
  const lean=(hash(x,y,7)-.5)*18,H=64+hash(x,y,8)*16;c.strokeStyle='#6a5236';c.lineWidth=5;c.lineCap='round';
  c.beginPath();c.moveTo(cx,cy);c.quadraticCurveTo(cx+lean*.2,cy-H*.5,cx+lean,cy-H);c.stroke();
  c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;for(let k=1;k<8;k++){const t=k/8,px=cx+lean*t*t,py=cy-H*t;ln(c,px-2.5,py,px+2.5,py-1);}
  const tx=cx+lean,ty=cy-H;for(let i=0;i<7;i++){const a=i/7*TAU+hash(x,y,i)*.5,L=24+hash(x,y,i+3)*8;c.strokeStyle=i%2?'#2f5a2a':'#3d6e30';c.lineWidth=4;
    c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a)*L*.6,ty+Math.sin(a)*L*.25-10,tx+Math.cos(a)*L,ty+Math.sin(a)*L*.35+6);c.stroke();}
  c.fillStyle='#5a3d22';ell(c,tx,ty+2,4,3);c.fill();c.lineCap='butt';
}
function drawTree(c,x,y){
  if(THEME()==='city'){drawWallTile(c,x,y,'T');return;}if(THEME()==='algiers'){drawPalm(c,x,y);return;}
  const r=hash(x,y,7),s=.85+r*.35,[cx,cy]=P(x+.5+(hash(x,y,8)-.5)*.3,y+.5+(hash(x,y,9)-.5)*.3);
  c.fillStyle='rgba(0,0,0,.35)';ell(c,cx+6,cy+2,20*s,8*s);c.fill();
  if(drawPropArt(c,'pine',cx,cy,r>.5))return;
  c.fillStyle='#3a2a1e';c.fillRect(cx-2.5,cy-12*s,5,12*s);
  for(const[w,o,hg]of[[30,0,22],[24,18,22],[16,34,20]]){const by=cy-12*s-o*s,ty=by-hg*s*1.6;
    poly(c,[[cx-w*s/2,by],[cx+w*s/2,by],[cx,ty]],shade('#1f3a2c',-r*.25));
    poly(c,[[cx-w*s/2,by],[cx,ty],[cx-w*s*.15,by]],'rgba(120,170,150,.18)');
    poly(c,[[cx-w*s/2,by],[cx-w*s*.2,by-3*s],[cx,ty+2],[cx-w*s*.05,by-2*s],[cx+w*s*.25,by-1]],'rgba(235,242,250,.85)');}
}
function drawBush(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);if(drawPropArt(c,'bush',cx,cy,hash(x,y,3)>.5))return;
  c.fillStyle='rgba(0,0,0,.25)';ell(c,cx,cy+2,24,9);c.fill();
  const th=THEME();
  for(let i=0;i<6;i++){const ox=(hash(x,y,i)-.5)*30,oy=(hash(x,y,i+9)-.5)*10,r=8+hash(x,y,i+4)*6;
    c.fillStyle=shade(th==='city'?'#22361f':th==='algiers'?'#2f5a2a':'#25402e',-hash(x,y,i+2)*.2);ell(c,cx+ox,cy+oy-8,r,r*.8);c.fill();
    if(th==='arctic'){c.fillStyle='rgba(235,242,250,.8)';ell(c,cx+ox-2,cy+oy-8-r*.55,r*.7,r*.28);c.fill();}
    else if(th==='algiers'&&hash(x,y,i+30)<.6){c.fillStyle=hash(x,y,i+31)<.5?'#d8407a':'#f07ab0';ell(c,cx+ox-2,cy+oy-10-r*.4,2.4,2);c.fill();ell(c,cx+ox+3,cy+oy-6-r*.3,2,1.7);c.fill();}
    else{c.fillStyle='rgba(120,160,90,.18)';ell(c,cx+ox-2,cy+oy-8-r*.5,r*.6,r*.25);c.fill();}}
}
function drawCrate(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);const th=THEME(),kind=MISSION.crate||(th==='city'?'dumpster':'crate');
  if(kind==='dumpster'&&drawPropArt(c,'crate',cx,cy,hash(x,y,2)<.5))return;
  const h=kind==='container'?30:kind==='dumpster'?18:20,a=kind==='container'?.04:.12,b=kind==='container'?.96:.88;const A=P(x+a,y+a,h),B=P(x+b,y+a,h),C=P(x+b,y+b,h),D=P(x+a,y+b,h);
  const cc=kind==='container'?['#8a3a2a','#2f5470','#3e6b3a','#8a6a2a'][Math.floor(hash(x,y,23)*4)]:kind==='dumpster'?'#2f5a3e':th==='algiers'?'#9a7448':'#5e6a39';
  poly(c,[P(x+a,y+b),P(x+b,y+b),C,D],cc);poly(c,[P(x+b,y+a),P(x+b,y+b),C,B],shade(cc,-.25));poly(c,[A,B,C,D],th==='arctic'?'#e9eef4':shade(cc,.12));
  if(kind==='container'){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;for(let k=1;k<6;k++){const p0=P(x+a+k*(b-a)/6,y+b),p1=P(x+a+k*(b-a)/6,y+b,h);ln(c,p0[0],p0[1],p1[0],p1[1]);}}
  if(kind==='dumpster'){c.fillStyle='#1d2a22';poly(c,[P(x+a,y+a,h+3),P(x+b,y+a,h+3),P(x+b,y+.5,h+1),P(x+a,y+.5,h+1)]);c.fill();}
  c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;const m1=P(x+.5,y+b),m2=P(x+.5,y+b,h);ln(c,m1[0],m1[1],m2[0],m2[1]);
}
function drawDrums(c,x,y){
  const[px,py]=P(x+.5,y+.5);if(drawPropArt(c,'drums',px,py))return;
  for(const[ox,oy]of[[.32,.35],[.68,.4],[.45,.7]]){const[cx,cy]=P(x+ox,y+oy);c.fillStyle='#4a1d1a';c.fillRect(cx-6,cy-18,12,18);
    c.fillStyle='#6e2a24';c.fillRect(cx-6,cy-18,5,18);ell(c,cx,cy-18,6,3);c.fillStyle=THEME()==='arctic'?'#e8edf3':'#5a2420';c.fill();ell(c,cx,cy,6,3);c.fillStyle='#4a1d1a';c.fill();
    c.fillStyle='#d9b23a';c.fillRect(cx-6,cy-11,12,2);}
}
function drawRocks(c,x,y){const[cx,cy]=P(x+.5,y+.5);if(drawPropArt(c,'rocks',cx,cy))return;
  const th=THEME();for(let i=0;i<3;i++){const ox=(hash(x,y,i)-.5)*26,r=9+hash(x,y,i+5)*7;c.fillStyle=shade(th==='city'?'#3a3836':th==='algiers'?'#9a8a70':'#5d646c',-hash(x,y,i+1)*.25);ell(c,cx+ox,cy-r*.4,r,r*.7);c.fill();if(th==='arctic'){c.fillStyle='rgba(240,245,250,.8)';ell(c,cx+ox-2,cy-r*.9,r*.6,r*.25);c.fill();}else{c.fillStyle='rgba(255,255,255,.12)';ell(c,cx+ox-2,cy-r*.8,r*.5,r*.2);c.fill();}}}
function drawCar(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.35)';ell(c,cx,cy+2,26,10);c.fill();
  const R=q=>q==='r'||q==='A',alongX=R(tileAt(x-1,y))||R(tileAt(x+1,y))?!(R(tileAt(x,y-1))&&R(tileAt(x,y+1))):hash(x,y,4)<.5;
  if(drawPropArt(c,'car',cx,cy,!alongX))return;
  const th=THEME(),cols=th==='algiers'?['#e8e2d4','#2d4f7a','#1a1a1a','#8a2a2a']:['#7a1f2a','#2a4f6e','#d8c48a','#2d5a3a','#e0e0e0','#5a2d6e','#1c1c1e'];
  const col=cols[Math.floor(hash(x,y,9)*cols.length)];
  const L=alongX?[.08,.92]:[.22,.78],Wd=alongX?[.22,.78]:[.08,.92];
  const box=(x0,x1,y0,y1,z0,z1,top,sideA,sideB)=>{const a=P(x+x0,y+y1,z0),b=P(x+x1,y+y1,z0),bb=P(x+x1,y+y0,z0),A2=P(x+x0,y+y0,z1),B2=P(x+x1,y+y0,z1),C2=P(x+x1,y+y1,z1),D2=P(x+x0,y+y1,z1);
    poly(c,[a,b,C2,D2],sideA);poly(c,[b,bb,B2,C2],sideB);poly(c,[A2,B2,C2,D2],top);};
  box(L[0],L[1],Wd[0],Wd[1],3,13,shade(col,.1),shade(col,-.15),shade(col,-.35));
  const cab=alongX?[L[0]+.22,L[1]-.2,Wd[0]+.04,Wd[1]-.04]:[L[0]+.04,L[1]-.04,Wd[0]+.22,Wd[1]-.2];
  box(cab[0],cab[1],cab[2],cab[3],13,21,shade(col,.05),'#1c2430','#141a22');
  c.fillStyle='rgba(160,190,220,.25)';const w1=P(x+cab[0]+.03,y+cab[3],15),w2=P(x+cab[1]-.03,y+cab[3],15);c.fillRect(Math.min(w1[0],w2[0]),Math.min(w1[1],w2[1])-4,Math.abs(w2[0]-w1[0]),4);
  c.fillStyle='#0c0c0c';for(const[u,v]of alongX?[[L[0]+.15,Wd[1]],[L[1]-.15,Wd[1]]]:[[Wd[0]+.15,L[1]],[Wd[1]-.15,L[1]]]){const q=alongX?P(x+u,y+v,3):P(x+v,y+u,3);ell(c,q[0],q[1],4,3);c.fill();}
  c.fillStyle='#ffe9b0';const hl=alongX?P(x+L[1],y+Wd[1]-.08,8):P(x+Wd[1]-.08,y+L[1],8);c.fillRect(hl[0]-2,hl[1]-1,3,2);
}
function drawDecor(c,d){
  const[cx,cy]=P(d.x+.5,d.y+.5);
  if(d.k==='cross'){const z=cy-74;c.fillStyle='#e8dcc0';c.fillRect(cx-2,z-26,4,26);c.fillRect(cx-9,z-19,18,4);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(cx+2,z-26,1.5,26);return;}
  if(d.k==='sign'){c.font='bold 9px "Arial Black",Impact,sans-serif';const w=c.measureText(d.text).width+12,z=cy-(d.z||34);
    const alg=THEME()==='algiers';c.fillStyle=alg?'rgba(20,60,110,.92)':'rgba(15,12,12,.92)';rr(c,cx-w/2,z-12,w,15,3);c.fill();
    const neon=d.text.indexOf('HALBERD')>=0?'#ff8a3a':d.text.indexOf('PANTHER')>=0||d.text.indexOf('FREE')>=0||d.text.indexOf('PEOPLE')>=0?'#7fe06b':'#ffd36a';
    c.strokeStyle=neon;c.lineWidth=1;rr(c,cx-w/2,z-12,w,15,3);c.stroke();c.fillStyle=neon;c.textAlign='center';c.fillText(d.text,cx,z-1);}
}
function drawWreck(c,x,y){const[cx,cy]=P(x+.5,y+.5);if(drawPropArt(c,'wreck',cx,cy))return;
  c.fillStyle='rgba(15,15,15,.85)';ell(c,cx,cy,28,13);c.fill();c.strokeStyle='#1d1f22';c.lineWidth=3;ln(c,cx-10,cy-4,cx-18,cy-40);ln(c,cx+10,cy-4,cx+22,cy-30);ln(c,cx-18,cy-40,cx+2,cy-48);}
function drawLamp(c,x,y){const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.3)';ell(c,cx,cy,5,2.5);c.fill();if(drawPropArt(c,'lamp',cx,cy))return;
  c.strokeStyle='#2a2f36';c.lineWidth=3;ln(c,cx,cy,cx,cy-54);c.lineWidth=2;ln(c,cx,cy-54,cx+8,cy-58);
  c.fillStyle='#3a4048';c.fillRect(cx+4,cy-60,9,4);c.fillStyle='#ffd9a0';c.fillRect(cx+5,cy-56,7,2);}
function drawTower(c,x,y,front){
  const[cx,cy]=P(x+.5,y+.5);if(ART.props.tower){if(!front)drawPropArt(c,'tower',cx,cy);return;}
  const H=64,a=.05,b=.95;
  if(!front){c.strokeStyle='#4a3a2a';c.lineWidth=3;for(const[u,v]of[[.15,.15],[.85,.15],[.85,.85],[.15,.85]]){const p=P(x+u,y+v),q=P(x+u+(.5-u)*.25,y+v+(.5-v)*.25,H);ln(c,p[0],p[1],q[0],q[1]);}
    c.lineWidth=1.5;for(const[p,q]of[[[.15,.85,10],[.85,.85,50]],[[.85,.85,10],[.15,.85,50]],[[.85,.15,10],[.85,.85,50]],[[.85,.85,10],[.85,.15,50]]]){const s=P(x+p[0],y+p[1],p[2]),t=P(x+q[0],y+q[1],q[2]);ln(c,s[0],s[1],t[0],t[1]);}
    poly(c,[P(x+a,y+a,H),P(x+b,y+a,H),P(x+b,y+b,H),P(x+a,y+b,H)],'#5a4632');
    poly(c,[P(x+a,y+b,H-6),P(x+b,y+b,H-6),P(x+b,y+b,H),P(x+a,y+b,H)],'#3e3022');poly(c,[P(x+b,y+a,H-6),P(x+b,y+b,H-6),P(x+b,y+b,H),P(x+b,y+a,H)],'#33281c');}
  else{c.strokeStyle='#6b5640';c.lineWidth=2;
    for(const[p,q]of[[[a,b],[b,b]],[[b,a],[b,b]]]){const s1=P(x+p[0],y+p[1],H+14),s2=P(x+q[0],y+q[1],H+14);ln(c,s1[0],s1[1],s2[0],s2[1]);}
    for(const[u,v]of[[a,b],[b,b],[b,a]]){const s=P(x+u,y+v,H),t=P(x+u,y+v,H+14);ln(c,s[0],s[1],t[0],t[1]);}
    const R=H+40;poly(c,[P(x-.05,y-.05,R),P(x+1.05,y-.05,R),P(x+1.05,y+1.05,R),P(x-.05,y+1.05,R)],'#2e3a2c');
    poly(c,[P(x-.05,y+1.05,R-5),P(x+1.05,y+1.05,R-5),P(x+1.05,y+1.05,R),P(x-.05,y+1.05,R)],'#202a20');
    poly(c,[P(x+.1,y+.1,R),P(x+.9,y+.1,R),P(x+.9,y+.9,R),P(x+.1,y+.9,R)],THEME()==='arctic'?'rgba(235,242,250,.85)':'rgba(70,80,70,.9)');
    c.strokeStyle='#4a3a2a';c.lineWidth=2;for(const[u,v]of[[a,a],[b,a],[b,b],[a,b]]){const s=P(x+u,y+v,H+14),t=P(x+u,y+v,R-5);ln(c,s[0],s[1],t[0],t[1]);}}
}
function drawMast(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);
  const a=.1,b=.9,h=14;poly(c,[P(x+a,y+b),P(x+b,y+b),P(x+b,y+b,h),P(x+a,y+b,h)],'#4b5560');poly(c,[P(x+b,y+a),P(x+b,y+b),P(x+b,y+b,h),P(x+b,y+a,h)],'#39424b');
  poly(c,[P(x+a,y+a,h),P(x+b,y+a,h),P(x+b,y+b,h),P(x+a,y+b,h)],'#8e98a3');
  if(drawPropArt(c,'mast',cx,cy))return;
  const top=cy-170;c.strokeStyle='#8b2b22';c.lineWidth=2.4;const L0=[cx-12,cy-14],R0=[cx+12,cy-14];
  ln(c,L0[0],L0[1],cx-1.5,top);ln(c,R0[0],R0[1],cx+1.5,top);ln(c,cx,cy-8,cx,top);
  c.lineWidth=1;c.strokeStyle='#c9cdd2';
  for(let k=0;k<12;k++){const t0=k/12,t1=(k+1)/12;const lx0=L0[0]+(cx-1.5-L0[0])*t0,ly0=L0[1]+(top-L0[1])*t0,rx1=R0[0]+(cx+1.5-R0[0])*t1,ry1=R0[1]+(top-R0[1])*t1,rx0=R0[0]+(cx+1.5-R0[0])*t0,ry0=R0[1]+(top-R0[1])*t0;
    ln(c,lx0,ly0,rx1,ry1);ln(c,lx0,ly0,rx0,ry0);}
  c.fillStyle='#d8dde2';ell(c,cx-9,cy-110,7,9);c.fill();c.fillStyle='#9aa3ad';ell(c,cx-8,cy-110,4,6);c.fill();c.fillStyle='#d8dde2';ell(c,cx+8,cy-80,6,7);c.fill();
  c.fillStyle=Math.sin(NOW*3)>0?'#ff3b2f':'#5a1712';ell(c,cx,top-3,3,3);c.fill();
}
function buildStatic(){
  STATIC=[];
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x];let fn=null;
    if(t==='#'||t==='B'||t==='H')fn=c=>drawWallTile(c,x,y,t);else if(t==='T')fn=c=>drawTree(c,x,y);else if(t==='g')fn=c=>drawBush(c,x,y);
    else if(t==='c')fn=c=>drawCrate(c,x,y);else if(t==='o')fn=c=>drawDrums(c,x,y);else if(t==='X')fn=c=>drawRocks(c,x,y);else if(t==='x')fn=c=>drawWreck(c,x,y);
    else if(t==='P')fn=c=>drawGenerator(c,x,y);else if(t==='Y')fn=c=>drawCellDoor(c,x,y);
    else if(t==='O'){if(tileAt(x-1,y)==='O'&&tileAt(x+1,y)==='O'&&tileAt(x,y-1)==='O'&&tileAt(x,y+1)==='O'){STATIC.push({k:x+y+2.2,x:x+.5,y:y+.5,d:c=>drawDome(c,x,y)});}continue;}
    else if(t==='U')fn=c=>drawSubTile(c,x,y);else if(t==='M')fn=c=>drawRocket(c,x,y);
    else if(t==='A')fn=c=>drawCar(c,x,y);
    else if(t==='f')fn=c=>drawFence(c,x,y);else if(t==='L')fn=c=>drawLamp(c,x,y);else if(t==='R')fn=c=>drawMast(c,x,y);
    else if(t==='W'){STATIC.push({k:x+y+1,x:x+.5,y:y+.5,d:c=>drawTower(c,x,y,false)});STATIC.push({k:x+y+1.08,x:x+.5,y:y+.5,d:c=>drawTower(c,x,y,true)});continue;}
    if(fn)STATIC.push({k:x+y+(t==='g'?.9:1),x:x+.5,y:y+.5,d:fn});}
  for(const d of MISSION.decor||[])STATIC.push({k:d.x+d.y+1.6,x:d.x+.5,y:d.y+.5,d:c=>drawDecor(c,d)});
  LAMPS=[];for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='L')LAMPS.push({x:x+.5,y:y+.5});
  WINDOWS=[];const th=THEME();for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x];if((t==='B'||t==='H')&&tileAt(x,y+1)!==t&&x%2===0&&th!=='algiers')WINDOWS.push({x:x+.5,y:y+1.3});
    else if(t==='T'&&th==='city'&&tileAt(x,y+1)!=='T'&&inMap(x,y+1)&&hash(x,y,13)<.45)WINDOWS.push({x:x+.5,y:y+1.3});}
}
let LAMPS=[],WINDOWS=[];
function drawBomb(c,x,y,o){
  const[cx,cy]=P(x+.5,y+.5),done=G&&G.obj[o.id]&&G.obj[o.id].done;if(drawPropArt(c,done&&ART.props.bomb_off?'bomb_off':'bomb',cx,cy)){
    if(done&&!ART.props.bomb_off){c.fillStyle='#3ad55a';ell(c,cx,cy-30,4,4);c.fill();}else if(!done&&Math.sin(NOW*10)>0){c.fillStyle='rgba(255,60,40,.9)';ell(c,cx,cy-30,4,4);c.fill();}return;}
  const h=14,a=.22,b=.78;poly(c,[P(x+a,y+b),P(x+b,y+b),P(x+b,y+b,h),P(x+a,y+b,h)],'#6a4a2e');poly(c,[P(x+b,y+a),P(x+b,y+b),P(x+b,y+b,h),P(x+b,y+a,h)],'#4e3622');
  poly(c,[P(x+a,y+a,h),P(x+b,y+a,h),P(x+b,y+b,h),P(x+a,y+b,h)],'#8a6640');
  for(const[u,col]of[[.35,'#a83228'],[.5,'#a83228'],[.65,'#a83228']]){const q=P(x+u,y+.5,h);c.fillStyle=col;c.fillRect(q[0]-2,q[1]-9,4,9);}
  c.strokeStyle=done?'#555':'#3a7bd5';c.lineWidth=1.4;const w0=P(x+.35,y+.5,h+8),w1=P(x+.65,y+.5,h+8);ln(c,w0[0],w0[1],w1[0],w1[1]);
  const q=P(x+.5,y+.5,h+12);c.fillStyle=done?'#3ad55a':(Math.sin(NOW*10)>0?'#ff3b2f':'#5a1712');ell(c,q[0],q[1],2.6,2.6);c.fill();
}
function drawVan(c,x,y){const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.4)';ell(c,cx,cy+2,30,12);c.fill();if(drawPropArt(c,'van',cx,cy))return;
  const box=(x0,x1,y0,y1,z0,z1,top,a,b)=>{poly(c,[P(x+x0,y+y1,z0),P(x+x1,y+y1,z0),P(x+x1,y+y1,z1),P(x+x0,y+y1,z1)],a);poly(c,[P(x+x1,y+y1,z0),P(x+x1,y+y0,z0),P(x+x1,y+y0,z1),P(x+x1,y+y1,z1)],b);poly(c,[P(x+x0,y+y0,z1),P(x+x1,y+y0,z1),P(x+x1,y+y1,z1),P(x+x0,y+y1,z1)],top);};
  box(-.15,1.15,.15,.85,3,26,'#c9cdd2','#9aa0a8','#6e747c');box(.85,1.25,.2,.8,3,18,'#3a3f46','#2a2e34','#1f2328');
  c.fillStyle='#e0782a';const q=P(x+.5,y+.85,14);c.fillRect(q[0]-16,q[1]-2,32,4);c.fillStyle='#111';for(const u of[0,.9]){const w=P(x+u,y+.85,4);ell(c,w[0],w[1],5,3.5);c.fill();}
  c.fillStyle='#333';for(let k=0;k<3;k++){const p=P(x+.15+k*.3,y+.85,20);c.fillRect(p[0]-3,p[1]-2,6,3);}}
function drawGenerator(c,x,y){
  const bo=(MISSION.objectives||[]).find(o=>o.verb==='Defuse'&&Math.floor(o.x)===x&&Math.floor(o.y)===y);if(bo){drawBomb(c,x,y,bo);return;}
  const vo=(MISSION.objectives||[]).find(o=>o.look==='van'&&Math.floor(o.x)===x&&Math.floor(o.y)===y);if(vo){drawVan(c,x,y);return;}
  const[cx,cy]=P(x+.5,y+.5);if(drawPropArt(c,'generator',cx,cy))return;
  const h=26,a=.08,b=.92;poly(c,[P(x+a,y+b),P(x+b,y+b),P(x+b,y+b,h),P(x+a,y+b,h)],'#4a5240');poly(c,[P(x+b,y+a),P(x+b,y+b),P(x+b,y+b,h),P(x+b,y+a,h)],'#383e30');
  poly(c,[P(x+a,y+a,h),P(x+b,y+a,h),P(x+b,y+b,h),P(x+a,y+b,h)],'#6a735c');
  for(let k=0;k<5;k++){const p0=P(x+a+k*.17,y+b,4),p1=P(x+a+k*.17+.08,y+b,4);c.fillStyle=k%2?'#111':'#e0b52a';c.fillRect(p0[0],p0[1]-4,p1[0]-p0[0],4);}
  const on=G&&G.power!==false;c.fillStyle=on?(Math.sin(NOW*8)>0?'#7fe06b':'#3a6a30'):'#3a1a1a';const q=P(x+.5,y+b,h*.6);c.fillRect(q[0]-3,q[1]-3,6,4);
  c.strokeStyle='#222';c.lineWidth=2;const e=P(x+.3,y+.3,h),e2=P(x+.3,y+.3,h+14);ln(c,e[0],e[1],e2[0],e2[1]);
  if(on&&Math.random()<.3){c.fillStyle='rgba(120,120,120,.35)';ell(c,e2[0]+Math.random()*4,e2[1]-4-Math.random()*6,4,3);c.fill();}
}
function drawCellDoor(c,x,y){const a=P(x,y+.5),b=P(x+1,y+.5),h=40;c.fillStyle='rgba(20,22,26,.55)';poly(c,[a,b,[b[0],b[1]-h],[a[0],a[1]-h]]);c.fill();
  c.strokeStyle='#5b636c';c.lineWidth=2.4;for(let k=0;k<=6;k++){const px=a[0]+(b[0]-a[0])*k/6,py=a[1]+(b[1]-a[1])*k/6;ln(c,px,py,px,py-h);}
  c.lineWidth=3;ln(c,a[0],a[1]-h,b[0],b[1]-h);ln(c,a[0],a[1]-h*.5,b[0],b[1]-h*.5);c.fillStyle='#d9b23a';const m=P(x+.75,y+.5,20);c.fillRect(m[0]-2,m[1]-3,4,5);}
function drawDome(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);if(drawPropArt(c,'dome',cx,cy))return;
  const alg=THEME()==='algiers',g=c.createLinearGradient(cx-70,0,cx+70,0);g.addColorStop(0,alg?'#d8cfbd':'#c9d2dc');g.addColorStop(.5,alg?'#f6f1e6':'#eef2f6');g.addColorStop(1,alg?'#a89a82':'#8e99a5');
  c.fillStyle='#5d6670';c.beginPath();c.ellipse(cx,cy-8,70,35,0,0,PI);c.lineTo(cx-70,cy-30);c.ellipse(cx,cy-30,70,35,0,PI,0,true);c.fill();
  c.fillStyle=g;c.beginPath();c.ellipse(cx,cy-30,70,70,0,PI,TAU);c.fill();
  if(alg){c.fillStyle='#c9a23a';c.fillRect(cx-1.5,cy-112,3,14);ell(c,cx,cy-114,4,4);c.fill();c.strokeStyle='rgba(120,100,70,.35)';c.lineWidth=1;for(let k=-2;k<=2;k++){c.beginPath();c.ellipse(cx,cy-30,Math.abs(k)*14+.1,70,0,PI,TAU);c.stroke();}return;}
  c.fillStyle='#1d232a';c.beginPath();c.moveTo(cx-8,cy-98);c.lineTo(cx+8,cy-98);c.lineTo(cx+10,cy-30);c.lineTo(cx-10,cy-30);c.fill();
  c.strokeStyle='#6a737d';c.lineWidth=2;ln(c,cx-4,cy-80,cx+30,cy-118);c.fillStyle='#3a4048';ell(c,cx+30,cy-118,5,4);c.fill();
  c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(cx-30,cy-62,18,8,-.6,0,TAU);c.fill();
}
function drawTrain(c,g,px,py,ux,uy){
  if(ART.props.train){drawPropArt(c,'train',px,py,ux<0);return;}
  c.save();c.translate(px,py);c.rotate(Math.atan2(uy,ux));
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(-34,-8,64,18);
  c.fillStyle='#22262b';c.fillRect(-36,-14,60,20);c.fillStyle='#3a4048';c.fillRect(-36,-20,40,8);c.fillStyle='#2b3036';c.fillRect(4,-26,18,14);
  c.fillStyle='#7a1d1d';c.fillRect(-36,-6,60,3);c.fillStyle='#ffd98a';c.fillRect(22,-12,4,5);
  c.fillStyle='#111';for(const wx of[-28,-14,0,14])ell(c,wx,6,5,4),c.fill();
  c.fillStyle='rgba(180,180,190,.4)';ell(c,-2,-30-Math.sin(NOW*6)*2,6,4);c.fill();c.restore();
}
function drawFreighterTile(c,x,y){
  const l=tileAt(x-1,y)==='U',r=tileAt(x+1,y)==='U';const[cx,cy]=P(x+.5,y+.5);
  if(!l&&ART.props.ship){drawPropArt(c,'ship',cx,cy);return;}if(ART.props.ship)return;
  const a=P(x+(l?0:.15),y+.5,4),b=P(x+(r?1:.85),y+.5,4);
  c.lineCap=l&&r?'butt':'round';c.strokeStyle='#1a1414';c.lineWidth=30;ln(c,a[0],a[1]+2,b[0],b[1]+2);c.strokeStyle='#5a2a24';c.lineWidth=24;ln(c,a[0],a[1]-2,b[0],b[1]-2);
  c.strokeStyle='#3a3f46';c.lineWidth=16;ln(c,a[0],a[1]-12,b[0],b[1]-12);c.lineCap='butt';
  if(!r){c.fillStyle='#d9d4c8';rr(c,cx-10,cy-44,20,24,2);c.fill();c.fillStyle='#2a2f36';c.fillRect(cx-8,cy-40,16,4);c.fillStyle='#ffd98a';c.fillRect(cx-6,cy-34,3,3);c.fillRect(cx+2,cy-34,3,3);
    c.fillStyle='#1a1a1a';c.fillRect(cx-3,cy-56,6,12);c.fillStyle='#b8322a';c.fillRect(cx-3,cy-54,6,3);}
  if(l&&r&&tileAt(x-2,y)!=='U'){c.fillStyle='#d9d4c8';c.font='bold 7px sans-serif';c.textAlign='center';c.fillText(MISSION.ship||'',cx,cy-6);}
  if(!l){c.fillStyle='#8a6a2a';rr(c,cx-6,cy-26,12,8,1);c.fill();}
}
function drawSubTile(c,x,y){
  if(THEME()!=='arctic'){drawFreighterTile(c,x,y);return;}
  const l=tileAt(x-1,y)==='U',r=tileAt(x+1,y)==='U';const[cx,cy]=P(x+.5,y+.5);
  if(!l&&ART.props.sub){drawPropArt(c,'sub',cx,cy);return;}if(ART.props.sub)return;
  const a=P(x+(l?0:.25),y+.5,4),b=P(x+(r?1:.75),y+.5,4);
  c.lineCap='round';c.strokeStyle='#1a2026';c.lineWidth=22;ln(c,a[0],a[1],b[0],b[1]);c.strokeStyle='#2d3740';c.lineWidth=16;ln(c,a[0],a[1]-3,b[0],b[1]-3);
  c.strokeStyle='rgba(220,235,255,.25)';c.lineWidth=2;ln(c,a[0],a[1]-9,b[0],b[1]-9);c.lineCap='butt';
  if(l&&r&&tileAt(x-2,y)!=='U'){c.fillStyle='#232b33';rr(c,cx-7,cy-34,14,26,3);c.fill();c.fillStyle='#3a4652';c.fillRect(cx-7,cy-34,14,4);c.strokeStyle='#555';c.lineWidth=1.5;ln(c,cx,cy-34,cx,cy-46);
    c.fillStyle='rgba(235,242,250,.7)';c.fillRect(cx-7,cy-35,14,2);c.fillStyle='#d9d9d9';c.font='bold 7px sans-serif';c.textAlign='center';c.fillText('U-7',cx,cy-20);}
  c.strokeStyle='rgba(200,225,255,.2)';c.lineWidth=1;ell(c,cx,cy+2,26,8);c.stroke();
}
function drawPress(c,x,y){
  const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.35)';ell(c,cx,cy+4,34,13);c.fill();if(drawPropArt(c,'press',cx,cy))return;
  const box=(x0,x1,y0,y1,z0,z1,col)=>{poly(c,[P(x+x0,y+y1,z0),P(x+x1,y+y1,z0),P(x+x1,y+y1,z1),P(x+x0,y+y1,z1)],shade(col,-.15));poly(c,[P(x+x1,y+y1,z0),P(x+x1,y+y0,z0),P(x+x1,y+y0,z1),P(x+x1,y+y1,z1)],shade(col,-.35));poly(c,[P(x+x0,y+y0,z1),P(x+x1,y+y0,z1),P(x+x1,y+y1,z1),P(x+x0,y+y1,z1)],col);};
  box(-.4,1.4,0,1,0,18,'#3a4048');box(-.1,1.1,.2,.8,18,34,'#4a525c');
  c.strokeStyle='#15181c';c.lineWidth=6;c.lineCap='round';for(const z of[22,30]){const a=P(x-.05,y+.5,z),b=P(x+1.05,y+.5,z);ln(c,a[0],a[1],b[0],b[1]);}c.lineCap='butt';
  c.fillStyle='#e8e2d0';for(let i=0;i<4;i++){const q=P(x+1.25,y+.3+i*.1,18+i*2);c.fillRect(q[0]-6,q[1]-3,12,3);}
  c.fillStyle='#d9b23a';const q=P(x+.5,y+1,9);c.font='bold 7px sans-serif';c.textAlign='center';c.fillText('HALBERD',q[0],q[1]);
}
function drawRocket(c,x,y){
  if(THEME()!=='arctic'){drawPress(c,x,y);return;}
  const[cx,cy]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.35)';ell(c,cx,cy+2,22,9);c.fill();
  if(drawPropArt(c,'rocket',cx,cy))return;
  c.strokeStyle='#5a5f66';c.lineWidth=2;ln(c,cx-16,cy,cx-10,cy-120);ln(c,cx+16,cy,cx+12,cy-110);for(let k=1;k<7;k++)ln(c,cx-16+k,cy-k*17,cx+16-k*.6,cy-k*16);
  const g=c.createLinearGradient(cx-9,0,cx+9,0);g.addColorStop(0,'#c9ced4');g.addColorStop(.45,'#f4f6f8');g.addColorStop(1,'#8f969e');
  c.fillStyle=g;c.beginPath();c.moveTo(cx-9,cy-8);c.lineTo(cx-9,cy-140);c.quadraticCurveTo(cx,cy-176,cx+9,cy-140);c.lineTo(cx+9,cy-8);c.closePath();c.fill();
  c.fillStyle='#b3262c';c.fillRect(cx-9,cy-70,18,6);c.fillRect(cx-9,cy-128,18,4);
  c.fillStyle='#2b2f36';c.beginPath();c.moveTo(cx-9,cy-30);c.lineTo(cx-18,cy-6);c.lineTo(cx-9,cy-8);c.fill();c.beginPath();c.moveTo(cx+9,cy-30);c.lineTo(cx+18,cy-6);c.lineTo(cx+9,cy-8);c.fill();
  c.fillStyle='#111';c.font='bold 8px sans-serif';c.textAlign='center';c.fillText('ID-1',cx,cy-92);
}
function rebuildGfx(){buildFloor();buildStatic();RS.dirtyGfx=false;}

/* ---------- characters ---------- */
const LOOK={
  hawk:{light:'#4a403a',dark:'#1e1a18'},ghost:{light:'#4a4540',dark:'#24201c'},sparks:{light:'#4f5e72',dark:'#283240'},
  guard:{light:'#4a4f47',dark:'#22251f',skin:'#d9b08c',hat:'cap',hatColor:'#2a2d27',gunLen:12,coat:true,band:true,bandColor:'#e0782a'},
  officer:{light:'#3c3f48',dark:'#1a1c22',skin:'#d9b08c',hat:'cap',hatColor:'#1c1e24',gunLen:5,coat:true,band:true,bandColor:'#e0782a',epaulette:true},
  general:{light:'#8a8270',dark:'#4a4438',skin:'#e0b896',hat:'fedora',hatColor:'#3a342a',gunLen:5,coat:true,tie:'#7a1d22'},
  drift:{light:shade('#1d2a2e',.25),dark:shade('#1d2a2e',-.3)},veil:{light:'#6a2a52',dark:'#2e1024'},
  wren:{light:'#ece6da',dark:'#a8a092'},
  scientist:{light:'#6a5d4a',dark:'#3a3226',skin:'#e0bc9c',hat:'fedora',hatColor:'#2a241c',gunLen:0,coat:true,tie:'#1d2a4a'},
  veil_uniform:{light:'#4a4f47',dark:'#22251f',skin:'#8a5a3a',hat:'cap',hatColor:'#2a2d27',gunLen:12,coat:true,band:true,bandColor:'#e0782a',scarf:'#c99a2e'}
};
function animOf(u,isCmd){
  if(u.dead)return'dead';if(u.atkT>0)return'attack';
  if(isCmd&&u.carrying>=0)return'carry';
  const crouch=isCmd&&u.gait==='crouch';
  if(u.moving){if(isCmd&&(u.gait==='run'||u.runOnce))return'run';if(!isCmd&&u.state==='alert')return'run';return crouch?'crawl':'walk';}
  return crouch?'crouch':'idle';
}
function animTime(key,anim){const a=RS.anim[key];if(!a||a.n!==anim){RS.anim[key]={n:anim,t:NOW};return 0;}return NOW-a.t;}
function drawProcSoldier(c,o){
  const[px,py]=P(o.x,o.y,o.z||0);const[ux,uy]=screenDirVec(o.facing);const toward=uy>-.2,side=ux>=0?1:-1;const S=o.sil,col=v=>S||v;
  c.save();c.translate(px,py);
  if(!S){c.fillStyle='rgba(0,0,0,.4)';ell(c,0,0,11,4.5);c.fill();}
  const H=o.crouch?.66:1,sw=o.moving?Math.sin(o.phase):0,bob=o.moving?Math.abs(Math.cos(o.phase))*1.2:0;
  const hip=-12*H-bob,top=hip-13*H,headY=top-4.5,k=o.crouch?3:0;
  c.lineCap='round';c.lineWidth=3.6;c.strokeStyle=col(o.dark);
  const f1=-2.4+sw*3*side-k,f2=2.4-sw*3*side+k;ln(c,-2.4,hip,f1,-1.5);ln(c,2.4,hip,f2,-1.5);
  c.fillStyle=col('#141414');ell(c,f1,-1.2,2.5,1.4);c.fill();ell(c,f2,-1.2,2.5,1.4);c.fill();
  const gy=top+6,lunge=o.atk?4:0;
  const gun=()=>{c.strokeStyle=col('#121417');c.lineWidth=o.gunLen<7?2:2.6;const L=o.gunLen+lunge;ln(c,side*1,gy,side*1+ux*L,gy+uy*L*.5);
    c.fillStyle=col(o.skin);ell(c,side*1+ux*(5+lunge),gy+uy*(2.5+lunge*.5),1.9,1.9);c.fill();
    if(o.knife&&o.atk){c.strokeStyle=col('#dfe6ee');c.lineWidth=1.6;ln(c,side*1+ux*(5+lunge),gy+uy*2.5,side*1+ux*(11+lunge),gy+uy*5);}};
  if(!toward)gun();
  if(o.pack){c.fillStyle=col(o.pack);rr(c,-side*8,top+1,5,10,2);c.fill();}
  let fill;if(S)fill=S;else{fill=c.createLinearGradient(-6,top,6,hip);fill.addColorStop(0,o.light);fill.addColorStop(1,o.dark);}
  c.fillStyle=fill;rr(c,-6,top,12,hip-top+2,3.5);c.fill();
  if(o.coat){c.fillStyle=col(o.dark);rr(c,-6.6,hip-2,13.2,6*H,2);c.fill();}
  if(o.tie&&toward){c.fillStyle=col(o.tie);c.fillRect(-1,top+1,2,7);}
  if(o.band){c.fillStyle=col(o.bandColor||'#c0272d');c.fillRect(side>0?-6:3,top+3,3,3.5);}
  if(o.epaulette){c.fillStyle=col('#d9b23a');c.fillRect(-7,top,4,2);c.fillRect(3,top,4,2);}
  if(o.medals&&!S){c.fillStyle='#d9b23a';c.fillRect(-4,top+4,2,2);c.fillStyle='#c0272d';c.fillRect(-1,top+4,2,2);c.fillStyle='#d9b23a';c.fillRect(2,top+4,2,2);}
  if(o.scarf){c.fillStyle=col(o.scarf);c.fillRect(-5,top-1,10,2.5);}
  c.fillStyle=col('rgba(0,0,0,.35)');c.fillRect(-6,hip-3,12,1.6);
  c.fillStyle=col(o.skin);ell(c,0,headY,4.6,4.8);c.fill();
  c.fillStyle=col(o.hatColor);
  if(o.hat==='beret'){c.beginPath();c.ellipse(side*1.2,headY-3.6,5.6,2.6,side*-.25,0,TAU);c.fill();}
  else if(o.hat==='afro'||o.hat==='afroberet'){c.fillStyle=col('#17120e');ell(c,0,headY-2.2,7.2,6.6);c.fill();if(toward){c.fillStyle=col(o.skin);ell(c,ux*1.2,headY+.8,3.8,3.6);c.fill();}
    if(o.hat==='afroberet'){c.fillStyle=col(o.hatColor);c.beginPath();c.ellipse(side*1.5,headY-7.6,6,2.6,side*-.3,0,TAU);c.fill();}}
  else if(o.hat==='fedora'){c.beginPath();c.ellipse(0,headY-3.2,7.4,2.4,0,0,TAU);c.fill();c.fillRect(-4.2,headY-8,8.4,5);c.fillStyle=col('#111');c.fillRect(-4.2,headY-4.6,8.4,1.4);}
  else if(o.hat==='hood'){ell(c,0,headY-.3,6.2,6.3);c.fill();if(toward){c.fillStyle=col(o.skin);ell(c,ux*1.5,headY+.6,3.4,3.6);c.fill();}}
  else if(o.hat==='watch'){c.beginPath();c.ellipse(0,headY-1.4,5,4.4,0,PI,0);c.fill();c.fillStyle=col(shade(o.hatColor,.15));c.fillRect(-5,headY-2,10,1.8);}
  else if(o.hat==='ushanka'){c.beginPath();c.ellipse(0,headY-2.6,6.4,3.8,0,PI,0);c.fill();c.fillRect(-6.4,headY-2.8,2.6,5.5);c.fillRect(3.8,headY-2.8,2.6,5.5);
    c.fillStyle=col('#6a5640');c.fillRect(-5,headY-5.2,10,1.6);if(!S){c.fillStyle='#c0272d';c.fillRect(-1,headY-5,2,1.6);}}
  else if(o.hat==='mask'){c.beginPath();c.ellipse(0,headY-.5,5.4,5.6,0,0,TAU);c.fill();if(toward){c.fillStyle=col('rgba(120,200,220,.8)');rr(c,ux*1.5-3.4,headY-2,6.8,3.6,1.5);c.fill();}
    if(!S){c.fillStyle='#e6c23a';c.fillRect(-side*7,top+1,3,9);}}
  else if(o.hat==='bare'){c.beginPath();c.ellipse(0,headY-1.6,5,4,0,PI,0);c.fill();c.beginPath();c.ellipse(-side*3,headY-2,2.4,2.4,0,0,TAU);c.fill();
    if(o.glasses&&toward&&!S){c.strokeStyle='#222';c.lineWidth=1;c.strokeRect(ux*2-3.2,headY-1.2,2.6,1.8);c.strokeRect(ux*2+.6,headY-1.2,2.6,1.8);}}
  else if(o.hat==='scarf'){c.fillStyle=col('#2a1f12');c.beginPath();c.ellipse(0,headY-1.5,5.2,4.4,0,PI,0);c.fill();c.fillStyle=col(o.hatColor);c.fillRect(-5,top-1,10,3);}
  else if(o.hat==='cap'){c.beginPath();c.ellipse(0,headY-3.4,6,2.6,0,0,TAU);c.fill();c.fillRect(-4,headY-6.5,8,3.4);c.fillStyle=col('#111');c.beginPath();c.ellipse(ux*3,headY-2.4,3.6,1.3,0,0,TAU);c.fill();
    if(!S){c.fillStyle='#d9b23a';c.fillRect(-1,headY-6,2,1.6);}}
  if(toward&&uy>.1&&!S&&o.hat!=='hood'){c.fillStyle='#111';c.fillRect(ux*2-2,headY-.6,1.2,1.2);c.fillRect(ux*2+1,headY-.6,1.2,1.2);}
  if(toward)gun();
  if(o.carry){c.fillStyle=col(LOOK.guard.dark);ell(c,0,top-2,12,4.2);c.fill();c.fillStyle=col(LOOK.guard.skin);ell(c,side*11,top-2.5,3.2,3.2);c.fill();}
  c.restore();
}
function drawProcBody(c,o){
  const[px,py]=P(o.x,o.y,o.z||0);const[ux,uy]=screenDirVec(o.facing);c.save();c.translate(px,py);
  c.fillStyle='rgba(80,5,5,.5)';ell(c,3,1,10,4);c.fill();c.rotate(Math.atan2(uy*.5,ux)*.6);
  c.fillStyle=o.dark;ell(c,-9,0,6,2.8);c.fill();c.fillStyle=o.light;ell(c,0,0,10,4.2);c.fill();
  c.fillStyle=o.skin;ell(c,11,-.5,3.4,3.2);c.fill();c.fillStyle=o.hatColor;ell(c,14,-1,3,3.4);c.fill();c.restore();
}
function drawBoatHull(c,g){
  const[px,py]=P(g.x,g.y,0);const[ux,uy]=screenDirVec(g.facing);
  if(ART.props.boat){drawPropArt(c,'boat',px,py,ux<0);return;}
  c.save();c.translate(px,py);c.rotate(Math.atan2(uy,ux));
  c.fillStyle='rgba(230,240,255,.35)';ell(c,-34,0,20,6);c.fill();ell(c,-14,8,14,3);c.fill();ell(c,-14,-8,14,3);c.fill();
  c.strokeStyle='#cfd8e2';c.lineWidth=1.5;c.fillStyle='#4d5966';c.beginPath();c.moveTo(-26,-9);c.lineTo(18,-9);c.lineTo(32,0);c.lineTo(18,9);c.lineTo(-26,9);c.closePath();c.fill();c.stroke();
  c.fillStyle='#75828f';c.beginPath();c.moveTo(-22,-6);c.lineTo(16,-6);c.lineTo(26,0);c.lineTo(16,6);c.lineTo(-22,6);c.closePath();c.fill();
  c.fillStyle='#2a323b';c.fillRect(-14,-5,12,10);c.restore();
}
function drawProcDog(c,o){
  const[px,py]=P(o.x,o.y,0);const[ux,uy]=screenDirVec(o.facing);const S=o.sil,col=v=>S||v;
  c.save();c.translate(px,py);if(!S){c.fillStyle='rgba(0,0,0,.35)';ell(c,0,0,12,4);c.fill();}
  if(o.dead){c.rotate(Math.atan2(uy*.5,ux)*.5);c.fillStyle='rgba(80,5,5,.45)';ell(c,2,1,9,3);c.fill();c.fillStyle='#4a3a2a';ell(c,0,-2,10,4);c.fill();c.restore();return;}
  const sw=o.moving?Math.sin(o.phase*1.4):0,bx=ux*8,by=uy*4;
  c.strokeStyle=col('#2c2218');c.lineWidth=2.4;c.lineCap='round';
  for(const[a,b]of[[-1,1],[1,-1]]){ln(c,-bx*.6+a*1.5,-6-by*.6,-bx*.6+a*1.5+sw*2*a,-1);ln(c,bx*.6+b*1.5,-6+by*.6,bx*.6+b*1.5-sw*2*b,-1);}
  c.fillStyle=col('#5a4632');c.beginPath();c.ellipse(0,-8,10,4.4,Math.atan2(by,bx),0,TAU);c.fill();
  c.fillStyle=col('#3a2c1e');c.beginPath();c.ellipse(-bx*.3,-9.5,6,2.6,Math.atan2(by,bx),0,TAU);c.fill();
  c.fillStyle=col('#4a3a28');ell(c,bx*1.15,-11+by*.8,4,3.4);c.fill();ell(c,bx*1.5,-10+by,2.4,1.8);c.fill();
  c.fillStyle=col('#2c2218');c.beginPath();c.moveTo(bx*1.1-2,-14+by*.8);c.lineTo(bx*1.1,-18+by*.8);c.lineTo(bx*1.1+1.5,-14+by*.8);c.fill();
  c.strokeStyle=col('#5a4632');c.lineWidth=2;ln(c,-bx*1.1,-9-by,-bx*1.5,-13-by+Math.sin(NOW*9)*1.5);
  if(!S){c.fillStyle='#c0272d';c.fillRect(bx*.8-1.5,-10+by*.6,3,1.6);}
  c.restore();
}
function drawSwimmer(c,u,def,L,sil){
  const[px,py]=P(u.x,u.y,0);const[ux,uy]=screenDirVec(u.facing);c.save();c.translate(px,py+2);
  if(!sil){c.strokeStyle='rgba(210,235,255,.5)';c.lineWidth=1.2;ell(c,0,0,10+Math.sin(NOW*4)*1.5,4);c.stroke();ell(c,-ux*10,-uy*5,5,2);c.stroke();}
  c.fillStyle=sil||L.dark;ell(c,0,-2,7,3);c.fill();c.fillStyle=sil||def.hatColor;ell(c,ux*2,-5,4.4,4.2);c.fill();
  if(!sil){c.fillStyle='rgba(120,200,220,.85)';rr(c,ux*3.5-2.5,-6.5,5,2.6,1);c.fill();}
  c.restore();
}
function drawActor(c,u,isCmd,extra){
  if(!isCmd&&u.rail){const[px,py]=P(u.x,u.y,0);const[ux,uy]=screenDirVec(u.facing);drawTrain(c,u,px,py,ux,uy);return;}
  let lookKey=isCmd?u.key:(u.type==='officer'||u.type==='general'?u.type:u.dog?'dog':u.civ?'scientist':'guard');
  if(isCmd&&u.key==='veil'&&u.disguised)lookKey='veil_uniform';
  const def=isCmd?SQUAD_DEFS[u.key]:null,L=LOOK[lookKey]||LOOK.guard,sil=extra&&extra.sil;
  const anim=isCmd&&u.swim&&!u.dead?'swim':animOf(u,isCmd),key=(isCmd?'c':'g')+(isCmd?u.id:u.idn),t=animTime(key,anim);
  const[px,py]=P(u.x,u.y,u.z||0);
  if(!isCmd&&u.type==='boat'&&!sil)drawBoatHull(c,u);
  if(drawActorSprite(c,lookKey,anim,u.facing,anim==='dead'?99:t,px,py,sil?.5:null,sil))return;
  if(isCmd&&u.swim&&!u.dead){drawSwimmer(c,u,def,L,sil);return;}
  if(!isCmd&&u.dog){drawProcDog(c,{x:u.x,y:u.y,facing:u.facing,moving:u.moving,phase:u.wph,dead:u.dead,sil});return;}
  if(u.dead){drawProcBody(c,Object.assign({x:u.x,y:u.y,z:u.z,facing:u.facing},isCmd?{light:L.dark,dark:L.dark,skin:def.skin,hatColor:def.hatColor}:L,u.stripped?{light:'#d8d0c0',hatColor:'#6a5a48'}:{}));return;}
  const vu=lookKey==='veil_uniform';
  const o=Object.assign({x:u.x,y:u.y,z:u.z||0,facing:u.facing,moving:u.moving,phase:isCmd?u.phase:u.wph,atk:u.atkT>0},
    isCmd&&!vu?{light:L.light,dark:L.dark,skin:def.skin,hat:def.hat,hatColor:def.hatColor,gunLen:def.gunLen,pack:def.pack,crouch:u.gait==='crouch'&&u.carrying<0,carry:u.carrying>=0,knife:u.key==='hawk'}:
    vu?Object.assign({},L,{crouch:u.gait==='crouch'}):L,extra||{});
  drawProcSoldier(c,o);
}
/* ---------- lighting ---------- */
function lightList(){
  const L=[];
  if(G.power!==false){for(const[i,l]of LAMPS.entries())L.push({x:l.x,y:l.y,r:4.2,a:.92-.06*Math.abs(Math.sin(NOW*9+i))});
    for(const w of WINDOWS)L.push({x:w.x,y:w.y,r:1.5,a:.45});}
  if(RS.crashPos)L.push({x:RS.crashPos.x+1,y:RS.crashPos.y,r:3,a:.8});
  for(const c of G.squad)if(!c.dead)L.push({x:c.x,y:c.y,r:1.4,a:.5});
  for(const f of RS.flashes)L.push({x:f.x,y:f.y,r:f.big?9:2.5,a:Math.min(1,f.t*(f.big?2:8))});
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='x')L.push({x:x+.5,y:y+.5,r:2.6+Math.sin(NOW*13+x)*.3,a:.75});
  for(const n of G.noises)L.push({x:n.x,y:n.y,r:.8,a:.4});
  for(const it of G.items)if(!it.taken)L.push({x:it.x,y:it.y,r:.9,a:.4});
  if(G.power!==false)for(const d of MISSION.decor||[])if(d.k==='sign')L.push({x:d.x+1,y:d.y+1,r:1.7,a:.5});
  return L;
}
function conePts(g,lim){const R=RS.rays[g.idn];const pts=[P(g.x,g.y)],n=R.length-1,a0=g.facing-g.fov/2;
  for(let i=0;i<=n;i++){const a=a0+g.fov*i/n,d=Math.min(R[i],lim);pts.push(P(g.x+Math.cos(a)*d,g.y+Math.sin(a)*d));}return pts;}
function ensureRays(g){if(RS.rays[g.idn])return;const n=40,R=new Array(n+1),a0=g.facing-g.fov/2;for(let i=0;i<=n;i++)R[i]=castRay(g.x,g.y,a0+g.fov*i/n,g.far);RS.rays[g.idn]=R;}
function drawDarkness(){
  const dark=Math.min(.85,MISSION.light.dark+(G.power===false?.1:0)),tint=MISSION.light.tint||'4,8,26';
  const d=dctx;d.setTransform(1,0,0,1,0,0);d.globalCompositeOperation='source-over';d.clearRect(0,0,darkCv.width,darkCv.height);
  d.fillStyle=`rgba(${tint},${dark})`;d.fillRect(0,0,darkCv.width,darkCv.height);
  d.globalCompositeOperation='destination-out';applyWorld(d);
  for(const L of lightList()){const[x,y]=P(L.x,L.y);const r=L.r*45;d.save();d.translate(x,y);d.scale(1,.5);
    const gr=d.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,`rgba(0,0,0,${L.a})`);gr.addColorStop(.55,`rgba(0,0,0,${L.a*.6})`);gr.addColorStop(1,'rgba(0,0,0,0)');
    d.fillStyle=gr;d.beginPath();d.arc(0,0,r,0,TAU);d.fill();d.restore();}
  for(const g of G.guards){if(g.dead)continue;ensureRays(g);
    poly(d,conePts(g,g.far),`rgba(0,0,0,${g.fixed||g.water?.6:.42})`);poly(d,conePts(g,g.near),'rgba(0,0,0,.35)');}
  d.globalCompositeOperation='source-over';
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(darkCv,0,0);
}
function drawGlow(){
  ctx.globalCompositeOperation='lighter';
  const glow=(x,y,z,r,rgba)=>{const[px,py]=P(x,y,z);const g=ctx.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,rgba);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fill();};
  if(G.power!==false){
  if(G.alarm.t>0)for(const l of LAMPS){const a=.35+.3*Math.sin(NOW*8+l.x);glow(l.x+.25,l.y-.25,64,40,`rgba(255,40,30,${a})`);}
  for(const l of LAMPS){glow(l.x+.25,l.y-.25,58,26,'rgba(255,200,120,.55)');
    const[px,py]=P(l.x,l.y);ctx.save();ctx.translate(px,py);ctx.scale(1,.5);const g=ctx.createRadialGradient(0,0,0,0,0,170);g.addColorStop(0,'rgba(255,150,60,.15)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,170,0,TAU);ctx.fill();ctx.restore();}
  }
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='R'&&Math.sin(NOW*3)>0){const[cx,cy]=P(x+.5,y+.5);const g=ctx.createRadialGradient(cx,cy-173,0,cx,cy-173,22);g.addColorStop(0,'rgba(255,60,40,.8)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy-173,22,0,TAU);ctx.fill();}
  for(const g of G.guards)if((g.fixed||g.water)&&!g.dead)poly(ctx,conePts(g,g.far),'rgba(200,220,255,.06)');
  for(const f of RS.flashes)glow(f.x,f.y,f.z,f.big?160:26,f.big?'rgba(255,170,70,.9)':'rgba(255,220,140,.9)');
  for(const p of RS.parts)if(p.glow){glow(p.x,p.y,p.z,10,`rgba(255,140,40,${Math.max(0,p.life/p.max)*.35})`);}
  for(const ch of G.charges)if(ch.blink>.08)glow(ch.x,ch.y,7,14,'rgba(255,50,30,.8)');
  for(const it of G.items)if(!it.taken)glow(it.x,it.y,6,14+Math.sin(NOW*4)*3,'rgba(255,230,150,.5)');
  if(G.power!==false)for(const d of MISSION.decor||[]){if(d.k!=='sign')continue;const fl=.75+.25*Math.sin(NOW*(7+d.x%3)+d.y)*(hash(d.x,d.y,3)<.3&&Math.sin(NOW*1.3+d.x)>.85?3:1);
    const col=d.text.indexOf('HALBERD')>=0?'255,130,50':d.text.indexOf('PANTHER')>=0||d.text.indexOf('FREE')>=0||d.text.indexOf('PEOPLE')>=0?'120,230,100':'255,210,100';
    glow(d.x+.5,d.y+.5,d.z||34,46,`rgba(${col},${.28*Math.max(.2,fl)})`);}
  for(const c of G.squad)if(!c.dead&&c.freed!==false){const h=SQUAD_DEFS[c.key].color;const n=parseInt(h.slice(1),16);glow(c.x,c.y,2,20,`rgba(${n>>16},${(n>>8)&255},${n&255},.16)`);}
  ctx.globalCompositeOperation='source-over';
}

/* ---------- main render ---------- */
const FLAKES=Array.from({length:240},()=>({x:Math.random(),y:Math.random(),s:Math.random()*1.8+.6,v:Math.random()*30+25,w:Math.random()*TAU}));
function coneRGB(g){if(SETTINGS.cbCones)return coneRGBSafe(g);return g.state==='alert'?'255,70,55':(g.state==='suspicious'||g.state==='body')?'255,210,70':'95,235,135';}
function viewRect(){const m=240/cam.zoom;return{x0:cam.x-VW/2/cam.zoom-m,x1:cam.x+VW/2/cam.zoom+m,y0:cam.y-VH/2/cam.zoom-m,y1:cam.y+VH/2/cam.zoom+m*1.6};}
function inView(v,x,y){const[X,Y]=P(x,y);return X>v.x0&&X<v.x1&&Y>v.y0&&Y<v.y1;}
function occluded(x,y){const tx=Math.floor(x),ty=Math.floor(y);for(const[a,b]of[[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[2,0],[0,2]])if(TALL.includes(tileAt(tx+a,ty+b)))return true;return false;}
function pathPts(c,path){const pts=[{x:c.x,y:c.y}];for(const p of path)pts.push(p);return pts;}
/* draw a path; segments where the commando would be seen are red */
function drawDangerPath(c,path,color,crouch){
  const pts=pathPts(c,path);let budget=34;ctx.lineWidth=2.2;ctx.setLineDash([5,5]);
  for(let i=1;i<pts.length&&budget>0;i++){const a=pts[i-1],b=pts[i],len=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(len/.4));
    for(let k=0;k<n&&budget>0;k++){const t0=k/n,t1=(k+1)/n,x0=a.x+(b.x-a.x)*t0,y0=a.y+(b.y-a.y)*t0,x1=a.x+(b.x-a.x)*t1,y1=a.y+(b.y-a.y)*t1;budget-=len/n;
      const bad=SETTINGS.danger&&anyGuardSeesCmd(c,(x0+x1)/2,(y0+y1)/2);ctx.strokeStyle=bad?'rgba(255,70,55,.95)':color;
      const p0=P(x0,y0),p1=P(x1,y1);ln(ctx,p0[0],p0[1],p1[0],p1[1]);}}
  ctx.setLineDash([]);
}
const ORDER_LABEL={choke:'CHOKE',tie:'TIE UP',vault:'CLIMB',overwatch:'OVERWATCH',sedate:'SEDATE',distract:'DISTRACT',uniform:'UNIFORM',interact:'USE',move:'MOVE',knife:'KNIFE',carry:'CARRY',drop:'DROP',shoot:'SHOOT',noise:'NOISE',smoke:'SMOKE',whistle:'WHISTLE',charge:'CHARGE',pickup:'TAKE'};
function orderTarget(o,c){
  if(o.x!=null)return{x:o.x,y:o.y};if(o.fx!=null)return{x:o.fx+.5,y:o.fy+.5};if(o.g!=null){const g=G.guards[o.g];return{x:g.x,y:g.y};}
  if(o.oi){const ob=objDef(o.oi);return{x:ob.x,y:ob.y};}if(o.item){const it=G.items.find(i=>i.id===o.item);return{x:it.x,y:it.y};}return{x:c.x,y:c.y};
}
function render(dt){
  if(!G||!MAP)return;
  if(RS.dirtyGfx)rebuildGfx();
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#04060b';ctx.fillRect(0,0,cv.width,cv.height);
  const sh=RS.shake*8,scx=cam.x,scy=cam.y;cam.x+=(Math.random()-.5)*sh;cam.y+=(Math.random()-.5)*sh;
  applyWorld(ctx);ctx.drawImage(floorCv,-FOX,-FOY);
  const v=viewRect();
  // animated water + extraction pulse
  ctx.lineWidth=1.2;
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.t[y][x];
    if(t==='~'){if(!inView(v,x,y))continue;const r=hash(x,y,2),a=.06+.1*Math.sin(NOW*1.6+r*12);if(a<=0)continue;const[px,py]=P(x+.3+r*.4,y+.5);ctx.strokeStyle=`rgba(170,200,240,${a})`;ln(ctx,px-8,py,px+8,py);
      if(THEME()==='algiers'){const g2=Math.sin(NOW*2.3+r*40);if(g2>.85){ctx.fillStyle=`rgba(255,250,220,${(g2-.85)*5})`;const q=P(x+hash(x,y,5),y+hash(x,y,6));ctx.fillRect(q[0]-1,q[1]-1,3,2);}}}
    else if(t==='e'){const[px,py]=P(x+.5,y+.5);ctx.strokeStyle=`rgba(120,255,100,${.25+.2*Math.sin(NOW*3)})`;ctx.lineWidth=1.5;poly(ctx,[P(x+.15,y+.15),P(x+.85,y+.15),P(x+.85,y+.85),P(x+.15,y+.85)]);ctx.stroke();}}
  // cones
  for(const g of G.guards){if(g.dead)continue;ensureRays(g);if(!(G.showCones||g.focus||g.state!=='patrol'))continue;const rgb=coneRGB(g);
    poly(ctx,conePts(g,g.far),`rgba(${rgb},.12)`);poly(ctx,conePts(g,g.near),`rgba(${rgb},.22)`);ctx.strokeStyle=`rgba(${rgb},.4)`;ctx.lineWidth=1;ctx.stroke();}
  // focused guard routes
  for(const g of G.guards){if(g.dead||!g.focus||!g.route)continue;ctx.setLineDash([3,6]);ctx.strokeStyle='rgba(255,230,140,.6)';ctx.lineWidth=1.5;ctx.beginPath();
    g.route.forEach((p,i)=>{const q=P(p[0],p[1]);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});if(g.loop)ctx.closePath();ctx.stroke();ctx.setLineDash([]);
    for(const p of g.route){const q=P(p[0],p[1]);ctx.fillStyle='rgba(255,230,140,.8)';ell(ctx,q[0],q[1],3,1.6);ctx.fill();}}
  // footprints
  for(const p of G.prints){const a=Math.max(0,1-p.t/25)*.5;const[px,py]=P(p.x+Math.cos(p.a+PI/2)*.08*p.side,p.y+Math.sin(p.a+PI/2)*.08*p.side);ctx.fillStyle=`rgba(60,75,100,${a})`;ell(ctx,px,py,2.6,1.4);ctx.fill();}
  // smoke ground shadow
  for(const s of G.smokes){const[px,py]=P(s.x,s.y);ctx.fillStyle='rgba(200,205,215,.25)';ell(ctx,px,py,s.r*45,s.r*22);ctx.fill();}
  for(const f of RS.fx)if(f.type==='ripple'){const[px,py]=P(f.x,f.y),k=1-f.t/f.max;const sz=f.s||1;ctx.strokeStyle=`rgba(210,235,255,${(1-k)*(sz<1?.35:.5)})`;ctx.lineWidth=1;ell(ctx,px,py,(6+k*16)*sz,(3+k*8)*sz);ctx.stroke();}
  // noise rings
  for(const f of RS.fx)if(f.type==='ring'){const[px,py]=P(f.x,f.y),k=1-f.t/f.max;ctx.strokeStyle=`rgba(255,230,150,${(1-k)*.5})`;ctx.lineWidth=1.5;ell(ctx,px,py,f.r*45*k,f.r*22*k);ctx.stroke();}
  // objectives & items
  for(const o of MISSION.objectives){if(o.type!=='interact'||G.obj[o.id].done)continue;const[px,py]=P(o.x,o.y);const p=.5+.4*Math.sin(NOW*4);
    ctx.strokeStyle=`rgba(143,210,255,${p})`;ctx.lineWidth=2;ell(ctx,px,py,30,15);ctx.stroke();}
  if(G.crash&&G.crash.t<=0&&G.crash.run<1){const cr=MISSION.objectives.find(o=>o.type==='timer').crash,x=cr.x1+(cr.x2-cr.x1)*G.crash.run;const[px,py]=P(x,cr.y,0);const[ux,uy]=screenDirVec(PI);RS.crashPos={x,y:cr.y};}
  else RS.crashPos=null;
  for(const o of MISSION.objectives){if(o.type!=='destroy'||G.obj[o.id].done)continue;const[px,py]=P(o.x,o.y);const p=.5+.4*Math.sin(NOW*4);
    ctx.strokeStyle=`rgba(255,170,60,${p})`;ctx.lineWidth=2;ell(ctx,px,py,36,18);ctx.stroke();}
  // tutorial flag
  if(MISSION.tutorial){const st=MISSION.tutorial[G.tut.step];if(st&&st.flag){const[px,py]=P(st.flag[0],st.flag[1]);ctx.strokeStyle='#ddd';ctx.lineWidth=2;ln(ctx,px,py,px,py-40);
    ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.moveTo(px,py-40);ctx.lineTo(px+16+Math.sin(NOW*5)*2,py-34);ctx.lineTo(px,py-28);ctx.fill();ctx.strokeStyle='rgba(255,210,60,.6)';ell(ctx,px,py,20,10);ctx.stroke();}}
  // squad rings, paths, plan orders
  const s=sel(),playing=UI.mode==='play';
  for(const c of G.squad){if(c.dead)continue;const[px,py]=P(c.x,c.y),on=s===c,col=SQUAD_DEFS[c.key].color;
    ctx.strokeStyle=on?col:col+'55';ctx.lineWidth=on?2.2:1.2;ell(ctx,px,py,13+(on?Math.sin(NOW*5):0),6.5);ctx.stroke();}
  if(playing)for(const c of G.squad){if(c.dead||!c.path.length)continue;if(c!==s&&!G.plan.on)continue;drawDangerPath(c,c.path,SQUAD_DEFS[c.key].color+'cc',crouched(c));}
  if(G.plan.on)for(const id in G.plan.orders){const c=G.squad[id],o=G.plan.orders[id],t=orderTarget(o,c),col=SQUAD_DEFS[c.key].color;
    if(o.t==='move'){const p=findPath(c.x,c.y,t.x,t.y);if(p)drawDangerPath(c,p,col,c.gait==='crouch');}
    else{const a=P(c.x,c.y),b=P(t.x,t.y);ctx.strokeStyle=col;ctx.setLineDash([2,4]);ctx.lineWidth=2;ln(ctx,a[0],a[1],b[0],b[1]);ctx.setLineDash([]);}
    const[px,py]=P(t.x,t.y);ctx.strokeStyle=col;ctx.lineWidth=2;ell(ctx,px,py,12,6);ctx.stroke();}
  if(RS.marker){const m=RS.marker,[mx,my]=P(m.x,m.y);ctx.strokeStyle=m.color;ctx.globalAlpha=Math.min(1,m.t*2);ctx.lineWidth=2;ell(ctx,mx,my,10*(1.3-m.t*.3),5*(1.3-m.t*.3));ctx.stroke();ctx.globalAlpha=1;}
  if(G.skill&&s&&!s.dead){const R=G.skill==='shoot'?9:(G.skill==='noise'||G.skill==='smoke')?7:G.skill==='whistle'?5:0;
    if(R){const[px,py]=P(s.x,s.y);ctx.strokeStyle='rgba(255,210,110,.55)';ctx.setLineDash([6,6]);ctx.lineWidth=1.5;ell(ctx,px,py,R*HW*Math.SQRT2,R*HH*Math.SQRT2);ctx.stroke();ctx.setLineDash([]);}}
  // depth-sorted objects
  const objs=[];
  for(const o of STATIC)if(inView(v,o.x,o.y))objs.push(o);
  for(const g of G.guards){if(g.carriedBy>=0||g.stashed||!inView(v,g.x,g.y))continue;objs.push({k:g.x+g.y+(g.dead&&!g.fixed?-.4:0)+(g.fixed?1.06:0),d:c=>drawActor(c,g,false)});}
  for(const cm of G.squad)objs.push({k:cm.x+cm.y+(cm.dead?-.4:0),d:c=>drawActor(c,cm,true)});
  for(const ch of G.charges)objs.push({k:ch.x+ch.y-.2,d:c=>{const[px,py]=P(ch.x,ch.y);c.fillStyle='#3a2a1a';c.fillRect(px-5,py-6,10,6);c.fillStyle=ch.blink>.08?'#ff3b2f':'#5a1712';c.fillRect(px-1.5,py-8,3,2);}});
  for(const n of G.noises)objs.push({k:n.x+n.y-.2,d:c=>{const[px,py]=P(n.x,n.y);c.fillStyle='#222';c.fillRect(px-3,py-4,6,4);}});
  for(const it of G.items)if(!it.taken)objs.push({k:it.x+it.y-.2,d:c=>{const[px,py]=P(it.x,it.y);c.fillStyle='#5a3a1e';rr(c,px-7,py-9,14,9,2);c.fill();c.fillStyle='#8a5a2e';c.fillRect(px-7,py-9,14,3);c.fillStyle='#d9b23a';c.fillRect(px-1,py-7,2,2);}});
  for(const t of G.throws){const x=t.sx+(t.tx-t.sx)*t.t,y=t.sy+(t.ty-t.sy)*t.t,z=Math.sin(t.t*PI)*50+14;objs.push({k:x+y,d:c=>{const[px,py]=P(x,y,z);c.fillStyle=t.kind==='smoke'?'#7a8a6a':'#ddd';c.fillRect(px-2,py-2,4,4);}});}
  if(RS.crashPos){const cp=RS.crashPos;objs.push({k:cp.x+cp.y,d:c=>{const[px,py]=P(cp.x,cp.y);const[ux,uy]=screenDirVec(PI);drawTrain(c,null,px,py,ux,uy);}});}
  if(typeof immObjs==='function')immObjs(objs,v);
  objs.sort((a,b)=>a.k-b.k);for(const o of objs)o.d(ctx);
  // particles
  for(const p of RS.parts){const[px,py]=P(p.x,p.y,p.z),a=Math.max(0,p.life/p.max);ctx.globalAlpha=p.smoke?a*(p.soft?.35:.5):a;ctx.fillStyle=p.col;
    if(p.smoke){ell(ctx,px,py,p.size,p.size*.8);ctx.fill();}else ctx.fillRect(px-p.size/2,py-p.size/2,p.size,p.size);}
  ctx.globalAlpha=1;
  for(const f of RS.fx)if(f.type==='tracer'){const a=P(f.x1,f.y1,f.z1),b=P(f.x2,f.y2,f.z2);ctx.strokeStyle=f.col||'rgba(255,230,140,.9)';ctx.lineWidth=1.4;ln(ctx,a[0],a[1],b[0],b[1]);}
  drawDarkness();applyWorld(ctx);drawGlow();
  // overlays
  for(const cm of G.squad){if(cm.dead)continue;if(occluded(cm.x,cm.y)){ctx.globalAlpha=.45;drawActor(ctx,cm,true,{sil:SQUAD_DEFS[cm.key].color});ctx.globalAlpha=1;}}
  ctx.textAlign='center';
  for(const g of G.guards){if(!g.dead||!g.ko||g.vip||g.stashed||g.carriedBy>=0||!inView(v,g.x,g.y))continue;const[px,py]=P(g.x,g.y,22);
    if(g.tied){label(ctx,'TIED',px,py,'#c9d3dd',10);continue;}
    if(g.wakeT>0){const tot=DIFFS[G.diff].wake*1.5,k=Math.min(1,g.wakeT/tot);label(ctx,'z'.repeat(1+Math.floor(NOW*2)%3),px+8,py-6-Math.sin(NOW*3)*2,'#c9d3dd',11);
      ctx.fillStyle='#000a';ctx.fillRect(px-12,py+2,24,4);ctx.fillStyle=g.wakeT<10?'#ff5a4a':'#ffd24a';ctx.fillRect(px-12,py+2,24*k,4);}}
  for(const cm of G.squad){if(cm.dead||!cm.overwatch)continue;const R=weaponRange(cm);ctx.save();const[px,py]=P(cm.x,cm.y);ctx.translate(px,py);ctx.scale(1,.5);
    ctx.strokeStyle=`rgba(143,210,255,${.35+.15*Math.sin(NOW*3)})`;ctx.setLineDash([6,8]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R*45,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore();
    const[lx,ly]=P(cm.x,cm.y,62);label(ctx,'OVERWATCH',lx,ly,'#8fd2ff',10);}
  for(const g of G.guards){if(g.dead||!inView(v,g.x,g.y))continue;const[px,py]=P(g.x,g.y,g.z+46);const m=Math.max(...g.aw);
    if(g.state==='alert')label(ctx,'!',px,py,'#ff3b2f',20);
    else if(g.state==='suspicious'||g.state==='body'||m>.05){label(ctx,'?',px,py,'#ffd24a',17);
      if(m>.05&&m<1){ctx.fillStyle='#000a';ctx.fillRect(px-10,py+3,20,4);ctx.fillStyle='#ffd24a';ctx.fillRect(px-10,py+3,20*Math.min(1,m),4);}}
    if(g.officer)label(ctx,'★',px+12,py+6,'#d9b23a',11);
    if(g.vip)label(ctx,'VIP · ALIVE',px,py-16,'#ffe9a0',11);
    if(g.bark){ctx.font='12px "Trebuchet MS",sans-serif';const w=ctx.measureText(g.bark.text).width+12,by=py-18-(g.idn%3)*16;ctx.globalAlpha=Math.min(1,g.bark.t*2);
      ctx.fillStyle='#f2efe6';rr(ctx,px-w/2,by-14,w,18,5);ctx.fill();ctx.beginPath();ctx.moveTo(px-4,by+4);ctx.lineTo(px+4,by+4);ctx.lineTo(px,by+9);ctx.fill();
      ctx.fillStyle='#1a1a1a';ctx.fillText(g.bark.text,px,by-1);ctx.globalAlpha=1;}}
  for(const cm of G.squad){if(cm.dead)continue;const[px,py]=P(cm.x,cm.y,cm.gait==='crouch'?34:46);
    if(s===cm||cm.hp<cm.maxHp)for(let i=0;i<cm.maxHp;i++){ctx.fillStyle=i<cm.hp?'#3cd46a':'#4a2226';ctx.fillRect(px-cm.maxHp*4+i*8+1,py,6,3);}
    if(cm.carrying>=0)label(ctx,'BODY',px,py-6,'#ffd24a',10);}
  for(const ch of G.charges){const[px,py]=P(ch.x,ch.y,26);label(ctx,ch.t.toFixed(1),px,py,'#ffb24a',15);}
  for(const cm of G.squad){if(cm.dead)continue;const[px,py]=P(cm.x,cm.y,cm.swim?20:52);
    if(cm.key==='veil'&&cm.disguised)label(ctx,'◆',px+12,py+8,'#e08fff',11);
    if(cm.freed===false)label(ctx,'CAPTIVE',px,py-2,'#ff9ab0',11);
    if(cm.action&&cm.action.t==='interact'&&cm.action.prog>0){const o=objDef(cm.action.oi),k=Math.min(1,cm.action.prog/(o.dur||3));
      ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(px,py-14,9,0,TAU);ctx.stroke();ctx.strokeStyle='#8fd2ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py-14,9,-PI/2,-PI/2+k*TAU);ctx.stroke();}
    if(cm.bark){ctx.font='12px "Trebuchet MS",sans-serif';const w=ctx.measureText(cm.bark.text).width+12,by=py-12;ctx.globalAlpha=Math.min(1,cm.bark.t*2);
      ctx.fillStyle=SQUAD_DEFS[cm.key].color;rr(ctx,px-w/2,by-14,w,18,5);ctx.fill();ctx.fillStyle='#0a0f16';ctx.fillText(cm.bark.text,px,by-1);ctx.globalAlpha=1;}
    if(cm.distract>=0){const g=G.guards[cm.distract];if(g){const a=P(cm.x,cm.y,30),b=P(g.x,g.y,30);ctx.strokeStyle='rgba(224,143,255,.7)';ctx.setLineDash([2,4]);ctx.lineWidth=1.5;ln(ctx,a[0],a[1],b[0],b[1]);ctx.setLineDash([]);
      label(ctx,Math.ceil(g.distractT)+'s',(a[0]+b[0])/2,(a[1]+b[1])/2-4,'#e08fff',11);}}}
  for(const f of RS.fx)if(f.type==='text'){const k=1-f.t/f.max,[px,py]=P(f.x,f.y,f.z+k*30);ctx.globalAlpha=Math.min(1,f.t*2);label(ctx,f.text,px,py,f.col,15);ctx.globalAlpha=1;}
  for(const o of MISSION.objectives){if(G.obj[o.id].done)continue;
    if(o.type==='interact'){const[px,py]=P(o.x,o.y,40);label(ctx,(o.verb||'USE').toUpperCase(),px,py,'#8fd2ff',12);}
    if(o.type==='destroy'&&(s&&(s.key==='sparks'||s.key==='drift'))){const[px,py]=P(o.x,o.y,o.wreck?190:40);label(ctx,'TARGET',px,py,'#ffb24a',12);}
    if(o.type==='extract'&&(o.needs||[]).every(id=>G.obj[id].done)){let best=null;for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]===o.tile){best=[x+.5,y+.5];break;}
      if(best){const[px,py]=P(best[0],best[1],40+Math.sin(NOW*4)*4);label(ctx,'▼ EXTRACT',px,py,'#7fe06b',14);}}}
  for(const it of G.items)if(!it.taken){const[px,py]=P(it.x,it.y,26+Math.sin(NOW*3)*3);label(ctx,it.label.toUpperCase(),px,py,'#ffe9a0',11);}
  cam.x=scx;cam.y=scy;
  // weather (screen space)
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const sn=Math.min(1,(MISSION.snow||0)*(G.wx&&G.wx.phase==='gust'?1.8:1));if(sn>0){ctx.fillStyle='rgba(235,242,255,.75)';const n=Math.floor(FLAKES.length*sn);
    for(let i=0;i<n;i++){const f=FLAKES[i];f.y+=f.v*dt/VH;f.x+=(Math.sin(NOW*.6+f.w)*12-8)*dt/VW;if(f.y>1){f.y=0;f.x=Math.random();}if(f.x<0)f.x+=1;ctx.fillRect(f.x*VW,f.y*VH,f.s,f.s);}}
  const rn=(MISSION.rain||0)*(G.wx&&G.wx.phase==='gust'?2:1);if(rn>0){ctx.strokeStyle='rgba(170,190,215,.32)';ctx.lineWidth=1;const n=Math.floor(110*Math.min(2,rn));
    for(let i=0;i<n;i++){const sp=900+hash(i,2,7)*500,x=((hash(i,1,7)*VW*1.2+NOW*sp*.25)%(VW*1.2))-VW*.1,y=(hash(i,3,7)*VH+NOW*sp)%VH;ln(ctx,x,y,x-4,y-16);}}
  if(typeof immOverlay==='function')immOverlay(ctx);
  if(G.wx&&G.wx.phase==='gust'&&THEME()!=='arctic'){ctx.fillStyle=THEME()==='algiers'?'rgba(200,160,100,.14)':'rgba(120,140,165,.16)';ctx.fillRect(0,0,VW,VH);}
  else if(G.wx&&G.wx.phase==='gust'){ctx.fillStyle='rgba(225,235,248,.16)';ctx.fillRect(0,0,VW,VH);ctx.strokeStyle='rgba(240,246,255,.35)';ctx.lineWidth=1;
    for(let i=0;i<40;i++){const y=(hash(i,3,1)*VH+NOW*60*(1+hash(i,4,1)))%VH,x=((hash(i,5,1)*VW-NOW*900*(.6+hash(i,6,1)))%VW+VW)%VW;ln(ctx,x,y,x+40+hash(i,7,1)*60,y+6);}}
  if(MISSION.aurora){ctx.globalCompositeOperation='lighter';for(let b=0;b<3;b++){ctx.beginPath();ctx.moveTo(0,VH*.05);
      for(let x=0;x<=VW;x+=20){ctx.lineTo(x,VH*(.08+b*.05)+Math.sin(x*.008+NOW*.4+b*2)*26+Math.sin(x*.02+NOW*.9)*8);}ctx.lineTo(VW,0);ctx.lineTo(0,0);ctx.closePath();
      ctx.fillStyle=b===1?'rgba(170,60,200,.06)':'rgba(60,255,170,.07)';ctx.fill();}ctx.globalCompositeOperation='source-over';}
  if(MISSION.light.tint){const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'rgba(255,170,120,.10)');g.addColorStop(.5,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);}
  {const vg=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.35,VW/2,VH/2,Math.max(VW,VH)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=vg;ctx.fillRect(0,0,VW,VH);}
  drawEdgeMarkers();
}
/* arrows at the screen edge pointing to commandos who are off screen (tap to jump) */
function drawEdgeMarkers(){
  RS.edge=[];const top=70,bot=(document.getElementById('bottom').offsetHeight||150)+10,m=26;
  for(const c of G.squad){if(c.dead)continue;const[sx,sy]=toScreen(c.x,c.y,20);
    if(sx>m&&sx<VW-m&&sy>top&&sy<VH-bot)continue;
    const cx=VW/2,cy=(top+VH-bot)/2,dx=sx-cx,dy=sy-cy;const k=Math.min((VW/2-m)/Math.abs(dx||1e-6),((VH-bot-top)/2-m)/Math.abs(dy||1e-6));
    let ex=cx+dx*k,ey=cy+dy*k;const a=Math.atan2(dy,dx),col=SQUAD_DEFS[c.key].color;
    for(let n=0;n<3;n++)for(const e of RS.edge)if(Math.hypot(e.x-ex,e.y-ey)<34){ey+=ey>VH/2?-36:36;}
    ctx.save();ctx.translate(ex,ey);ctx.fillStyle='#000a';ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();
    ctx.rotate(a);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(19,0);ctx.lineTo(12,-6);ctx.lineTo(12,6);ctx.fill();ctx.rotate(-a);
    ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillStyle=col;ctx.fillText(SQUAD_DEFS[c.key].name[0],0,4);ctx.restore();
    RS.edge.push({id:c.id,x:ex,y:ey});}
}
let STEAM=null;
function ambientFx(dt){
  if(!G||!MAP)return;const th=THEME();
  if(STEAM===null||STEAM.m!==MISSION.id){STEAM={m:MISSION.id,pts:[]};if(th==='city')for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='r'&&hash(x,y,44)<.035)STEAM.pts.push({x:x+.5,y:y+.5});}
  for(const p of STEAM.pts)if(Math.random()<dt*2.2)RS.parts.push({x:p.x+(Math.random()-.5)*.2,y:p.y+(Math.random()-.5)*.2,z:2,vx:.05,vy:-.03,vz:14+Math.random()*10,life:2.6,max:2.6,col:'#9aa4b0',size:5,grav:0,smoke:true,soft:true});
  if(MISSION.rain){const n=dt*40*MISSION.rain*(G.wx&&G.wx.phase==='gust'?2:1),c=toGrid(VW/2,VH/2);
    for(let i=0;i<n;i++){const x=c.x+(Math.random()-.5)*22,y=c.y+(Math.random()-.5)*22;if(!inMap(Math.floor(x),Math.floor(y))||MAP.vis[Math.floor(y)*MAP.w+Math.floor(x)])continue;RS.fx.push({type:'ripple',x,y,t:.45,max:.45,s:.35});}}
}
function updateParticles(dt){
  ambientFx(dt);
  for(const p of RS.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.grav){p.vz-=220*dt;if(p.z<0){p.z=0;p.vz*=-.3;p.vx*=.5;p.vy*=.5;}}if(p.smoke)p.size+=dt*(p.soft?3:6);}
  if(RS.parts.length&&RS.parts.some(p=>p.life<=0))RS.parts=RS.parts.filter(p=>p.life>0);
  if(Math.random()<dt*25)for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='x'&&Math.random()<.5)RS.parts.push({x:x+.3+Math.random()*.4,y:y+.3+Math.random()*.4,z:8,vx:0,vy:0,vz:30+Math.random()*30,life:.8,max:.8,col:Math.random()<.5?'#ff7a1a':'#ffc04a',size:3,grav:0,glow:true});
  for(const f of RS.flashes)f.t-=dt;if(RS.flashes.some(f=>f.t<=0))RS.flashes=RS.flashes.filter(f=>f.t>0);
  for(const f of RS.fx)f.t-=dt;if(RS.fx.some(f=>f.t<=0))RS.fx=RS.fx.filter(f=>f.t>0);
  if(RS.marker){RS.marker.t-=dt;if(RS.marker.t<=0)RS.marker=null;}
  RS.shake=Math.max(0,RS.shake-dt*1.5);
}
