'use strict';
/* ============================================================
   PERF — keeps the top-down view smooth on laptop/phone GPUs.
   · Wall tiles are painted once into small cached images and stamped
     each frame (they were being re-textured every frame).
   · The night "darkness" layer is drawn at half resolution.
   Neither changes how anything looks.
   ============================================================ */
const WALL_CACHE=new Map();let WALL_CACHE_SIG='',WALL_PAGES=[],WALL_SLOT=null;
function wallSlotDims(s){let tall=0;for(const k in TILE_INFO)tall=Math.max(tall,TILE_INFO[k].tall||0);const L=HW+10,T=tall+HH+48,B=HH+10;return{L,R:HW+10,T,B,w:Math.ceil((2*HW+20)*s),h:Math.ceil((T+B)*s)};}
function wallAlloc(){const D=WALL_SLOT,P_=2048,cols=Math.floor(P_/D.w),rows=Math.floor(P_/D.h);let pg=WALL_PAGES[WALL_PAGES.length-1];
  if(!pg||pg.n>=cols*rows){if(WALL_PAGES.length>=6){WALL_CACHE.clear();WALL_PAGES=[];}const c=document.createElement('canvas');c.width=cols*D.w;c.height=rows*D.h;pg={c,x:c.getContext('2d'),n:0,cols};WALL_PAGES.push(pg);}
  const i=pg.n++;return{pg,sx:(i%pg.cols)*D.w,sy:Math.floor(i/pg.cols)*D.h};}
const PF_drawWallTile=drawWallTile;
drawWallTile=function(c,x,y,t){
  if(c!==ctx||RS.photo)return PF_drawWallTile(c,x,y,t);
  const zq=Math.max(.5,Math.round(cam.zoom*4)/4),s=Math.min(2.5,DPR*zq),sig=(MISSION.id||'')+'|'+MAP.w+'x'+MAP.h+'|'+THEME()+'|'+s;
  if(sig!==WALL_CACHE_SIG){WALL_CACHE.clear();WALL_PAGES=[];WALL_CACHE_SIG=sig;WALL_SLOT=wallSlotDims(s);WALL_SLOT.s=s;}
  const key=x+','+y+','+t;let e=WALL_CACHE.get(key);const[px,py]=P(x,y);const D=WALL_SLOT;
  if(!e){e=wallAlloc();const g=e.pg.x;g.save();g.beginPath();g.rect(e.sx,e.sy,D.w,D.h);g.clip();g.clearRect(e.sx,e.sy,D.w,D.h);
    g.setTransform(s,0,0,s,e.sx+(D.L-px)*s,e.sy+(D.T-py)*s);PF_drawWallTile(g,x,y,t);g.restore();WALL_CACHE.set(key,e);}
  c.drawImage(e.pg.c,e.sx,e.sy,D.w,D.h,px-D.L,py-D.T,D.w/s,D.h/s);
};
/* a door or wall that changes clears its cached image */
const PF_setTile=setTile;setTile=function(x,y,ch){PF_setTile(x,y,ch);WALL_CACHE_SIG='';LIGHT_SIG='';};

/* darkness at half resolution; lamps, windows and fires are painted once into a map-wide light mask */
const DARK2=document.createElement('canvas'),D2=DARK2.getContext('2d');let LIGHT_CV=null,LIGHT_SIG='';const LK=.4;
function staticLights(){const L=[];if(G.power!==false){for(const l of LAMPS)L.push({x:l.x,y:l.y,r:4.2,a:.9});for(const w of WINDOWS)L.push({x:w.x,y:w.y,r:1.5,a:.45});}
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]==='x')L.push({x:x+.5,y:y+.5,r:2.6,a:.75});return L;}
function buildLightMask(){const W=Math.ceil(floorCv.width*LK),H=Math.ceil(floorCv.height*LK);if(!LIGHT_CV)LIGHT_CV=document.createElement('canvas');LIGHT_CV.width=W;LIGHT_CV.height=H;
  const d=LIGHT_CV.getContext('2d');d.setTransform(LK,0,0,LK,FOX*LK,FOY*LK);
  for(const L of staticLights()){const[x,y]=P(L.x,L.y);const r=L.r*45;d.save();d.translate(x,y);d.scale(1,.5);
    const gr=d.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,`rgba(0,0,0,${L.a})`);gr.addColorStop(.55,`rgba(0,0,0,${L.a*.6})`);gr.addColorStop(1,'rgba(0,0,0,0)');
    d.fillStyle=gr;d.beginPath();d.arc(0,0,r,0,TAU);d.fill();d.restore();}}
drawDarkness=function(){
  const dark=Math.min(.85,MISSION.light.dark+(G.power===false?.1:0)),tint=MISSION.light.tint||'4,8,26',k=.5;
  const W=Math.max(1,Math.round(cv.width*k)),H=Math.max(1,Math.round(cv.height*k));if(DARK2.width!==W||DARK2.height!==H){DARK2.width=W;DARK2.height=H;}
  const sig=(MISSION.id||'')+'|'+(G.power!==false)+'|'+floorCv.width+'x'+floorCv.height;if(sig!==LIGHT_SIG){LIGHT_SIG=sig;buildLightMask();}
  const d=D2;d.setTransform(1,0,0,1,0,0);d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);
  d.fillStyle=`rgba(${tint},${dark})`;d.fillRect(0,0,W,H);
  d.globalCompositeOperation='destination-out';const z=cam.zoom,s=DPR*k;
  d.setTransform(s*z,0,0,s*z,s*(VW/2-cam.x*z),s*(VH/2-cam.y*z));
  d.drawImage(LIGHT_CV,-FOX,-FOY,LIGHT_CV.width/LK,LIGHT_CV.height/LK);
  const dyn=[];if(RS.crashPos)dyn.push({x:RS.crashPos.x+1,y:RS.crashPos.y,r:3,a:.8});for(const c of G.squad)if(!c.dead)dyn.push({x:c.x,y:c.y,z:c.z||0,r:c.z>20?1.9:1.4,a:c.z>20?.7:.5});
  for(const f of RS.flashes)dyn.push({x:f.x,y:f.y,r:f.big?9:2.5,a:Math.min(1,f.t*(f.big?2:8))});for(const n of G.noises)dyn.push({x:n.x,y:n.y,r:.8,a:.4});
  for(const L of dyn){const[x,y]=P(L.x,L.y,L.z||0);const r=L.r*45;d.save();d.translate(x,y);d.scale(1,.5);
    const gr=d.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,`rgba(0,0,0,${L.a})`);gr.addColorStop(.55,`rgba(0,0,0,${L.a*.6})`);gr.addColorStop(1,'rgba(0,0,0,0)');
    d.fillStyle=gr;d.beginPath();d.arc(0,0,r,0,TAU);d.fill();d.restore();}
  for(const g of G.guards){if(g.dead)continue;ensureRays(g);
    poly(d,conePts(g,g.far),`rgba(0,0,0,${g.fixed||g.water?.6:.42})`);poly(d,conePts(g,g.near),'rgba(0,0,0,.35)');}
  d.globalCompositeOperation='source-over';
  ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(DARK2,0,0,cv.width,cv.height);
};

/* speech as outlined text (no boxes) */
function sayText(c,text,x,y,col,size){c.font=`bold ${size||13}px "Trebuchet MS",Arial,sans-serif`;c.textAlign='center';c.lineJoin='round';
  c.lineWidth=Math.max(3,(size||13)*.32);c.strokeStyle='rgba(0,0,0,.92)';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y);}
