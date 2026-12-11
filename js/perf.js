'use strict';
/* ============================================================
   PERF — keeps the top-down view smooth on laptop/phone GPUs.
   · Wall tiles are painted once into small cached images and stamped
     each frame (they were being re-textured every frame).
   · The night "darkness" layer is drawn at half resolution.
   Neither changes how anything looks.
   ============================================================ */
const WALL_CACHE=new Map();let WALL_CACHE_SIG='';
const PF_drawWallTile=drawWallTile;
drawWallTile=function(c,x,y,t){
  if(c!==ctx||RS.photo)return PF_drawWallTile(c,x,y,t);
  const zq=Math.max(.5,Math.round(cam.zoom*4)/4),s=Math.min(3,DPR*zq),sig=(MISSION.id||'')+'|'+MAP.w+'x'+MAP.h+'|'+THEME()+'|'+s;
  if(sig!==WALL_CACHE_SIG){WALL_CACHE.clear();WALL_CACHE_SIG=sig;}
  const key=x+','+y+','+t;let e=WALL_CACHE.get(key);const[px,py]=P(x,y);
  if(!e){const tall=(TILE_INFO[t]&&TILE_INFO[t].tall)||60,L=HW+10,R=HW+10,T=tall+HH+48,B=HH+10;
    const cvw=Math.ceil((L+R)*s),cvh=Math.ceil((T+B)*s),cc=document.createElement('canvas');cc.width=cvw;cc.height=cvh;const x2=cc.getContext('2d');
    x2.setTransform(s,0,0,s,(L-px)*s,(T-py)*s);PF_drawWallTile(x2,x,y,t);
    e={cc,L,T,w:L+R,h:T+B};WALL_CACHE.set(key,e);
    if(WALL_CACHE.size>900){const k0=WALL_CACHE.keys().next().value;WALL_CACHE.delete(k0);}}
  else{WALL_CACHE.delete(key);WALL_CACHE.set(key,e);}   // keep recently used tiles
  c.drawImage(e.cc,px-e.L,py-e.T,e.w,e.h);
};
/* a door or wall that changes clears its cached image */
const PF_setTile=setTile;setTile=function(x,y,ch){PF_setTile(x,y,ch);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const k of[...WALL_CACHE.keys()])if(k.startsWith((x+dx)+','+(y+dy)+','))WALL_CACHE.delete(k);};

/* darkness at half resolution */
const DARK2=document.createElement('canvas'),D2=DARK2.getContext('2d');
drawDarkness=function(){
  const dark=Math.min(.85,MISSION.light.dark+(G.power===false?.1:0)),tint=MISSION.light.tint||'4,8,26',k=.5;
  const W=Math.max(1,Math.round(cv.width*k)),H=Math.max(1,Math.round(cv.height*k));if(DARK2.width!==W||DARK2.height!==H){DARK2.width=W;DARK2.height=H;}
  const d=D2;d.setTransform(1,0,0,1,0,0);d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);
  d.fillStyle=`rgba(${tint},${dark})`;d.fillRect(0,0,W,H);
  d.globalCompositeOperation='destination-out';const z=cam.zoom,s=DPR*k;
  d.setTransform(s*z,0,0,s*z,s*(VW/2-cam.x*z),s*(VH/2-cam.y*z));
  for(const L of lightList()){const[x,y]=P(L.x,L.y);const r=L.r*45;d.save();d.translate(x,y);d.scale(1,.5);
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
