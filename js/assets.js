'use strict';
/* ============================================================
   ASSETS — loads everything listed in assets/manifest.js.
   Anything that fails to load falls back to procedural art.
   ============================================================ */
const ART={actors:{},props:{},tiles:{},walls:{},ui:{},audio:{},slots:[],ready:false,count:0};
const DIR_NAMES=['E','SE','S','SW','W','NW','N','NE'];     // screen-space sectors, clockwise from east
const MIRROR={W:'E',SW:'SE',NW:'NE',E:'W',SE:'SW',NE:'NW'};

function loadArt(onDone){
  const M=window.SS_ASSET_MANIFEST||{},base=M.basePath||'assets/';
  const jobs=[];
  const img=(file,slot,onok)=>{slot.file=file;ART.slots.push(slot);
    jobs.push(new Promise(res=>{const im=new Image();let done=false;const fin=ok=>{if(done)return;done=true;slot.ok=ok;if(ok){ART.count++;onok(im);}res();};
      im.onload=()=>fin(im.naturalWidth>0);im.onerror=()=>fin(false);setTimeout(()=>fin(false),6000);im.src=base+file;}));};
  const AD=M.actorDefaults||{};
  for(const[key,a]of Object.entries(M.actors||{})){ART.actors[key]={};
    for(const[an,spec]of Object.entries(a.anims||{})){const s=Object.assign({},AD,a,spec);delete s.anims;
      img(spec.file,{group:'Characters',key:key+' · '+an,spec:`${s.frames} frame${s.frames>1?'s':''} × ${s.dirs.length} rows, ${s.frame[0]}×${s.frame[1]} each`},im=>{ART.actors[key][an]={img:im,s};});}}
  for(const[key,p]of Object.entries(M.props||{}))img(p.file,{group:'Props',key,spec:`anchor ${p.anchor}`},im=>{ART.props[key]={img:im,s:p};});
  for(const[key,t]of Object.entries(M.tiles||{}))img(t.file,{group:'Ground',key,spec:`seamless, covers ${t.tiles}×${t.tiles} tiles`},im=>{ART.tiles[key]={img:im,s:t};});
  for(const[key,w]of Object.entries(M.walls||{})){ART.walls[key]={};
    img(w.side,{group:'Walls',key:key+' · side',spec:'square, seamless left-right'},im=>{ART.walls[key].side=im;});
    img(w.top,{group:'Walls',key:key+' · top',spec:'square, seamless'},im=>{ART.walls[key].top=im;});}
  for(const[key,f]of Object.entries(M.ui||{}))img(f,{group:'UI',key,spec:key==='title'?'1920×1080':key==='world_map'?'1600×1200':key.startsWith('portrait')?'256×256':'1200×600'},im=>{ART.ui[key]=im;});
  for(const[key,f]of Object.entries(M.audio||{})){const slot={group:'Audio',key,file:f,spec:'mp3/ogg',ok:false};ART.slots.push(slot);
    jobs.push(new Promise(res=>{try{const a=new Audio();let done=false;const fin=ok=>{if(done)return;done=true;slot.ok=ok;if(ok)ART.audio[key]=a;res();};
      a.preload='auto';a.oncanplaythrough=()=>fin(true);a.onerror=()=>fin(false);setTimeout(()=>fin(false),6000);a.src=base+f;a.load();}catch(e){res();}}));}
  Promise.all(jobs).then(()=>{ART.ready=true;onDone&&onDone();});
}

/* screen direction name from a grid-space facing angle */
function screenDirVec(f){const fx=Math.cos(f),fy=Math.sin(f);let ux=fx-fy,uy=(fx+fy)*.5;const l=Math.hypot(ux,uy)||1;return[ux/l,uy/l];}
function dirName(f){const[ux,uy]=screenDirVec(f);let a=Math.atan2(uy,ux);if(a<0)a+=TAU;return DIR_NAMES[Math.round(a/(TAU/8))%8];}

/* Draw a character frame if art exists. Returns false so the caller can draw the placeholder. */
function drawActorSprite(c,key,anim,facing,t,x,y,alpha,tint){
  const set=ART.actors[key];if(!set)return false;if(anim==='swim'&&!set.swim)return false;
  let A=set[anim]||(anim==='crawl'&&set.crouch)||(anim==='carry'&&set.walk)||(anim==='run'&&set.walk)||(anim==='crouch'&&set.idle)||(anim==='dead'&&set.die)||set.idle;
  if(!A)return false;
  const s=A.s;let dn=dirName(facing),flip=false;let row=s.dirs.indexOf(dn);
  if(row<0&&MIRROR[dn]){row=s.dirs.indexOf(MIRROR[dn]);flip=row>=0;}
  if(row<0)row=0;
  const fpsK=(A===set.walk&&anim==='run')?1.7:(A===set.walk&&anim==='carry')?.75:1;let fr=Math.floor(t*s.fps*fpsK);fr=s.once||anim==='dead'?Math.min(s.frames-1,fr):fr%s.frames;if(anim==='dead')fr=s.frames-1;
  const[fw,fh]=s.frame,[ax,ay]=s.anchor,sc=s.scale;
  /* single-pose sheets (painted turnarounds): animate in code */
  const proc=s.frames===1||(A!==set[anim]&&A!==set.walk);
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);if(alpha!=null)c.globalAlpha*=alpha;
  if(proc){
    if(anim==='dead'){c.translate(0,-3);c.rotate(-Math.PI/2*.94);c.translate(fh*sc*.12,0);c.globalAlpha*=.92;}
    else{const mv=anim==='walk'||anim==='run'||anim==='crawl'||anim==='carry'||anim==='swim',sp=anim==='run'?14:anim==='crawl'?6:9;
      const bob=mv?Math.abs(Math.sin(t*sp))*(anim==='run'?2.6:1.6):Math.sin(t*1.6)*.35;
      const low=anim==='crouch'||anim==='crawl'?.76:anim==='carry'?.95:1;
      const lean=anim==='run'?.09:anim==='attack'?.14:mv?.035:0;
      c.translate(0,-bob);c.transform(1,0,-lean,1,0,0);c.scale(1+(1-low)*.25,low);}
  }
  c.drawImage(A.img,fr*fw,row*fh,fw,fh,-ax*sc,-ay*sc,fw*sc,fh*sc);
  if(tint){c.globalCompositeOperation='source-atop';c.fillStyle=tint;c.fillRect(-ax*sc,-ay*sc,fw*sc,fh*sc);}
  c.restore();return true;
}
function drawPropArt(c,key,x,y,flip){const p=ART.props[key];if(!p)return false;const[ax,ay]=p.s.anchor,sc=p.s.scale||.5;
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);c.drawImage(p.img,-ax*sc,-ay*sc,p.img.width*sc,p.img.height*sc);c.restore();return true;}
/* map a texture onto a parallelogram: origin o, edge vectors u (image x) and v (image y) */
function texQuad(c,im,o,u,v){c.save();c.transform(u[0]/im.width,u[1]/im.width,v[0]/im.height,v[1]/im.height,o[0],o[1]);c.drawImage(im,0,0);c.restore();}
