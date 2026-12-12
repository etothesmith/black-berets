/* Black Berets: buildings you can enter, ladders and drainpipes up to the roofs.
   Solid warehouse/storefront blocks of 3x3 or more get an interior, a doorway and a ladder.
   Closed buildings look exactly as before; the roof cuts away while your crew member is inside. */
let BLD=[],BLD_CELL=null,ROOF_B=null;
const CLIMBERS={hawk:1,ghost:1};                      // DEACON and SOL can use any drainpipe, the rest need the ladder
function bldAt(x,y){if(!BLD_CELL||!MAP)return null;const tx=Math.floor(x),ty=Math.floor(y);if(!inMap(tx,ty))return null;const i=BLD_CELL[ty*MAP.w+tx];return i?BLD[i-1]:null;}
const bInRect=(b,x,y)=>x>=b.x0&&x<b.x1+1&&y>=b.y0&&y<b.y1+1;
const bInside=(b,x,y)=>x>=b.x0+1&&x<b.x1&&y>=b.y0+1&&y<b.y1;
const bInterior=(b,tx,ty)=>tx>b.x0&&tx<b.x1&&ty>b.y0&&ty<b.y1;
function bldCell(x,y){const i=y*MAP.w+x,b=BLD[BLD_CELL[i]-1];if(!b||MAP.t[y][x]!==b.t)return;
  if(bInterior(b,x,y)){MAP.move[i]=0;MAP.vis[i]=0;}else if(b.door&&b.door.x===x&&b.door.y===y){MAP.move[i]=0;MAP.vis[i]=0;}}
function findBuildings(){
  BLD=[];BLD_CELL=new Uint8Array(MAP.w*MAP.h);if(typeof MISSION==='undefined'||!MISSION||MISSION.training)return;
  const W=MAP.w,H=MAP.h,seen=new Uint8Array(W*H),cand=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=MAP.t[y][x];if((t!=='B'&&t!=='H')||seen[y*W+x])continue;
    const st=[[x,y]];let n=0,x0=x,x1=x,y0=y,y1=y;seen[y*W+x]=1;
    while(st.length){const[a,b]=st.pop();n++;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b);
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=a+dx,Y=b+dy;if(!inMap(X,Y)||seen[Y*W+X]||MAP.t[Y][X]!==t)continue;seen[Y*W+X]=1;st.push([X,Y]);}}
    const bw=x1-x0+1,bh=y1-y0+1;if(n!==bw*bh||bw<3||bh<3||(bw-2)*(bh-2)<2)continue;
    if((MISSION.objectives||[]).some(o=>o.x>=x0-.5&&o.x<=x1+1.5&&o.y>=y0-.5&&o.y<=y1+1.5))continue;
    cand.push({t,x0,y0,x1,y1,n});}
  cand.sort((a,b)=>b.n-a.n);
  for(const c of cand.slice(0,16)){
    const sides=[];const out=(x,y)=>inMap(x,y)&&MAP.move[y*W+x]===0&&MAP.t[y][x]!=='~';
    for(let x=c.x0+1;x<c.x1;x++){sides.push({x,y:c.y1,dx:0,dy:1});sides.push({x,y:c.y0,dx:0,dy:-1});}
    for(let y=c.y0+1;y<c.y1;y++){sides.push({x:c.x1,y,dx:1,dy:0});sides.push({x:c.x0,y,dx:-1,dy:0});}
    const ok=sides.filter(s=>out(s.x+s.dx,s.y+s.dy));if(!ok.length)continue;
    const vis=s=>s.dx>0||s.dy>0,mid=s=>s.dy?Math.abs(s.x-(c.x0+c.x1)/2):Math.abs(s.y-(c.y0+c.y1)/2);
    const pool=ok.filter(vis).length?ok.filter(vis):ok;pool.sort((a,b)=>mid(a)-mid(b));const door=pool[0];
    let lad=ok.filter(s=>(s.dx!==door.dx||s.dy!==door.dy));if(!lad.length)lad=ok.filter(s=>Math.abs(s.x-door.x)+Math.abs(s.y-door.y)>1);
    lad.sort((a,b)=>(vis(b)-vis(a))||(mid(b)-mid(a)));const ld=lad[0]||null;
    const b=Object.assign(c,{id:BLD.length,h:TILE_INFO[c.t].tall,door,ladder:ld,open:false,
      pts:ok.filter(s=>s!==door).map(s=>({x:s.x,y:s.y,dx:s.dx,dy:s.dy,bx:s.x+s.dx+.5,by:s.y+s.dy+.5,tx:s.x+.5,ty:s.y+.5,lad:s===ld}))});
    BLD.push(b);for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++)BLD_CELL[y*W+x]=b.id+1;}
  for(const b of BLD)for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)bldCell(x,y);
}
const BL_loadMap=loadMap;loadMap=function(rows){BLD_CELL=null;BLD=[];BL_loadMap(rows);findBuildings();};
const BL_refreshCell=refreshCell;refreshCell=function(x,y){BL_refreshCell(x,y);if(BLD_CELL&&BLD_CELL[y*MAP.w+x])bldCell(x,y);};
/* on a roof, a crew member can only walk on that block */
const BL_walkable=walkable;walkable=function(x,y,mode){if(ROOF_B)return x>=ROOF_B.x0&&x<=ROOF_B.x1&&y>=ROOF_B.y0&&y<=ROOF_B.y1;return BL_walkable(x,y,mode);};
const roofOf=c=>c&&c.roof!=null?BLD[c.roof]||null:null;
function withRoof(c,fn){const p=ROOF_B;ROOF_B=roofOf(c);try{return fn();}finally{ROOF_B=p;}}

/* supplies inside: a first-aid kit or ammo in every other building */
const BL_startMission=startMission;startMission=function(idx,d){BL_startMission(idx,d);
  BLD.forEach((b,i)=>{const id='bld'+MISSION.id+i;if(G.items.some(it=>it.id===id))return;const ix=b.x0+1+((b.x1-b.x0-2)>>1)+.5,iy=b.y0+1+((b.y1-b.y0-2)>>1)+.5;
    if(i%2===0)G.items.push({id,kind:i%4===0?'ammo':'medkit',x:ix,y:iy,label:i%4===0?'Ammo':'First aid',taken:false});});
  for(const c of G.squad){c.roof=null;c.climb=null;c.zk=0;}};

/* ---------- climbing ---------- */
function climbPts(c,b){return b.pts.filter(p=>p.lad||CLIMBERS[c.key]);}
function nearestPt(c,b,x,y,top){let best=null,bd=1e9;for(const p of climbPts(c,b)){const d=Math.hypot((top?p.tx:p.bx)-x,(top?p.ty:p.by)-y);if(d<bd){bd=d;best=p;}}return best;}
function startClimb(c,b,p,up,then){c.climb={b:b.id,p,up,t:0,dur:c.key==='hawk'?.95:1.25,then};c.path=[];c.action=null;c.overwatch=false;sfx('pick');
  if(!up)c.roof=null;if(c.gait==='run')c.gait='walk';makeNoise(c.x,c.y,1.6,'step');}
function climbStep(c,dt){const k=c.climb,b=BLD[k.b],p=k.p;k.t+=dt/k.dur;const t=Math.min(1,k.t);
  const hk=k.up?Math.max(0,(t-.72)/.28):1-Math.min(1,t/.28),zk=k.up?Math.min(1,t/.75):1-Math.max(0,(t-.25)/.75);
  c.x=p.bx+(p.tx-p.bx)*hk;c.y=p.by+(p.ty-p.by)*hk;c.zk=zk;c.z=zk*b.h;c.facing=Math.atan2(-p.dy,-p.dx);c.moving=true;c.phase=(c.phase||0)+dt*6;
  c.atkT=.2;c.pose='reach';
  if(t>=1){c.climb=null;c.moving=false;
    if(k.up){c.roof=b.id;c.zk=1;c.z=b.h;c.x=p.tx;c.y=p.ty;if(!G.said.roof){G.said.roof=1;toast(`On the roof. Crouch away from the edge and nobody below sees ${cmdName(c)}. Sniping range +3.`,'#9fd0ff');}
      if(k.then)execOrder(c,{t:'move',x:k.then.x,y:k.then.y});}
    else{c.roof=null;c.zk=0;c.z=0;c.x=p.bx;c.y=p.by;if(k.then)execOrder(c,{t:'move',x:k.then.x,y:k.then.y,run:k.then.run});}}}
function climbAction(c){const a=c.action;if(!a)return;
  if(a.t==='climb'){const b=BLD[a.b];if(!b||c.roof!=null){c.action=null;return;}
    if(c.carrying>=0){toast('Drop the body first.');c.action=null;return;}
    if(!a.p)a.p=nearestPt(c,b,c.x,c.y,false);const p=a.p;if(!p){toast(`${cmdName(c)} needs the ladder.`);c.action=null;return;}
    if(Math.hypot(c.x-p.bx,c.y-p.by)<.5){startClimb(c,b,p,true,a.then);return;}
    if(a.cd<=0){a.cd=1.2;c.path=findPath(c.x,c.y,p.bx,p.by,moveMode(c))||[];if(!c.path.length){toast(`Can't reach the ${p.lad?'ladder':'drainpipe'}.`);c.action=null;}}}
  else if(a.t==='descend'){const b=roofOf(c);if(!b){c.action=null;return;}
    if(!a.p)a.p=nearestPt(c,b,a.then?a.then.x:c.x,a.then?a.then.y:c.y,false);const p=a.p;if(!p){c.action=null;return;}
    if(Math.hypot(c.x-p.tx,c.y-p.ty)<.45){startClimb(c,b,p,false,a.then);return;}
    if(a.cd<=0){a.cd=1.2;c.path=withRoof(c,()=>findPath(c.x,c.y,p.tx,p.ty,false))||[];}}}
const BL_updateCommando=updateCommando;updateCommando=function(c,dt){
  if(c.climb&&!c.dead){climbStep(c,dt);return;}
  const r=roofOf(c);if(r&&!c.dead){c.z=r.h;c.zk=1;}
  if(c.action&&(c.action.t==='climb'||c.action.t==='descend'))climbAction(c);
  withRoof(c,()=>BL_updateCommando(c,dt));
  if(c.climb)c.sortK=null;else if(r)c.sortK=r.x1+r.y1+1.6-(c.x+c.y);else c.sortK=0;
};
const BL_execOrder=execOrder;execOrder=function(c,o){
  if(!c||c.dead||c.climb)return;
  if(o.t==='climb'){if(c.carrying>=0){toast('Drop the body first.');return;}c.overwatch=false;c.action={t:'climb',b:o.b,cd:0,then:o.then,p:o.p||null};c.path=[];return;}
  const r=roofOf(c);
  if(r&&o.t==='move'&&!bInRect(r,o.x,o.y)){c.action={t:'descend',cd:0,then:{x:o.x,y:o.y,run:o.run}};c.path=[];return;}
  withRoof(c,()=>BL_execOrder(c,o));};
if(typeof INPUT!=='undefined'){
  const BL_inUpd=INPUT.update;INPUT.update=function(dt){const c=G&&sel&&sel();if(c&&c.climb){return;}return withRoof(c,()=>BL_inUpd.call(INPUT,dt));};
  const BL_inAct=INPUT.action;INPUT.action=function(){const c=G&&sel();if(c&&!c.dead&&!c.climb&&UI.mode==='play'&&!UI.dlg){
      const r=roofOf(c);if(r){const p=nearestPt(c,r,c.x,c.y,true);if(p&&Math.hypot(c.x-p.tx,c.y-p.ty)<1.1){c.action={t:'descend',cd:0,p,then:null};c.path=[];return;}}
      else for(const b of BLD){const p=nearestPt(c,b,c.x,c.y,false);if(p&&Math.hypot(c.x-p.bx,c.y-p.by)<1.1){issue(c,{t:'climb',b:b.id,p});return;}}}
    return BL_inAct.apply(INPUT,arguments);};}

/* ---------- who sees whom ---------- */
function roofEdge(b,px,py){let ex=Math.max(b.x0,Math.min(b.x1+1,px)),ey=Math.max(b.y0,Math.min(b.y1+1,py));
  if(ex===px&&ey===py)return[px,py];ex+=Math.sign(px-ex)*.08;ey+=Math.sign(py-ey)*.08;return[ex,ey];}
const BL_los=los;los=function(ax,ay,bx,by){
  if(G&&G.squad&&BLD.length)for(const c of G.squad){if(c.roof==null)continue;const b=BLD[c.roof];if(!b)continue;
    if(ax===c.x&&ay===c.y)[ax,ay]=roofEdge(b,bx,by);else if(bx===c.x&&by===c.y)[bx,by]=roofEdge(b,ax,ay);}
  return BL_los(ax,ay,bx,by);};
const BL_seesCmd=seesCmd;seesCmd=function(g,c,x,y){
  if(c&&c.roof!=null&&x==null){const b=BLD[c.roof];if(b){const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<2.2)return 0;
    const edge=c.x<b.x0+1||c.x>=b.x1||c.y<b.y0+1||c.y>=b.y1;if(c.gait==='crouch'&&!edge)return 0;}}
  return BL_seesCmd(g,c,x,y);};
const BL_shotProblem=shotProblem;shotProblem=function(c,g){const r=BL_shotProblem(c,g);
  if(r&&c&&c.roof!=null&&/^Out of range/.test(r)&&g&&Math.hypot(g.x-c.x,g.y-c.y)<=weaponRange(c)+3)return los(c.x,c.y,g.x,g.y)?null:'No clear shot from here.';
  return r;};
const BL_shoot=shoot;shoot=function(c,g){const n=RS.fx.length;BL_shoot(c,g);if(c&&c.roof!=null)for(let i=n;i<RS.fx.length;i++)if(RS.fx[i].type==='tracer')RS.fx[i].z1+=c.z||0;};

/* ---------- drawing (2D) ---------- */
function bldUpdateOpen(){const c=G&&G.squad?sel():null;for(const b of BLD)b.open=!!(c&&!c.dead&&c.roof==null&&!c.climb&&bInside(b,c.x,c.y));}
function bldSwap(b,on){for(let y=b.y0+1;y<b.y1;y++)for(let x=b.x0+1;x<b.x1;x++)MAP.t[y][x]=on?'k':b.t;if(b.door)MAP.t[b.door.y][b.door.x]=on?'k':b.t;}
function bldDecor(c,b,x,y){
  if(b.door&&b.door.x===x&&b.door.y===y&&!b.open){const d=b.door;if(d.dy>0||d.dx>0){const q=d.dy>0?[P(x+.22,y+1),P(x+.78,y+1),P(x+.78,y+1,30),P(x+.22,y+1,30)]:[P(x+1,y+.22),P(x+1,y+.78),P(x+1,y+.78,30),P(x+1,y+.22,30)];
    poly(c,q,'#120e10');c.strokeStyle='#8a6a44';c.lineWidth=2;c.stroke();c.fillStyle='rgba(255,190,110,.18)';poly(c,q);c.fill();}}
  for(const p of b.pts){if(!p.lad||p.x!==x||p.y!==y)continue;const top=b.h+7;
    const A=p.dy?[P(x+.36,y+(p.dy>0?1.02:-.02)),P(x+.64,y+(p.dy>0?1.02:-.02))]:[P(x+(p.dx>0?1.02:-.02),y+.36),P(x+(p.dx>0?1.02:-.02),y+.64)];
    c.strokeStyle='#b8b2a2';c.lineWidth=1.6;for(const a of A)ln(c,a[0],a[1],a[0],a[1]-top);
    c.lineWidth=1.1;for(let z=6;z<top;z+=7)ln(c,A[0][0],A[0][1]-z,A[1][0],A[1][1]-z);}
}
function bldTile(c,b,x,y,od){
  if(!b.open){od(c);bldDecor(c,b,x,y);return;}
  if(bInterior(b,x,y))return;
  const front=x===b.x1||y===b.y1,door=b.door&&b.door.x===x&&b.door.y===y;
  if(door&&front)return;
  bldSwap(b,true);const ti=TILE_INFO[b.t],tall=ti.tall;
  try{if(front)ti.tall=9;PF_drawWallTile(c,x,y,b.t);}finally{ti.tall=tall;bldSwap(b,false);}
  bldDecor(c,b,x,y);}
const BL_buildStatic=buildStatic;buildStatic=function(){BL_buildStatic();
  for(const o of STATIC){const tx=Math.floor(o.x),ty=Math.floor(o.y),b=bldAt(tx,ty);if(!b||o.k!==tx+ty+1)continue;const od=o.d;o.d=c=>bldTile(c,b,tx,ty,od);}
  for(const b of BLD)for(let y=b.y0+1;y<b.y1;y++)for(let x=b.x0+1;x<b.x1;x++){const v=hash(x,y,9)*.05;
    STATIC.push({k:-1e6,x:x+.5,y:y+.5,d:c=>{if(!b.open)return;diamond(c,x,y,shade('#5a4532',-v));c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=.8;
      for(const f of[.33,.66]){const a=P(x+f,y),e=P(x+f,y+1);ln(c,a[0],a[1],e[0],e[1]);}}});}};
const BL_render=render;render=function(dt){if(G&&BLD.length)bldUpdateOpen();return BL_render(dt);};
function bldNoSil(c){if(c.roof!=null||c.climb)return true;for(const b of BLD)if(b.open&&bInside(b,c.x,c.y))return true;return false;}

/* taps: climbing to a roof, walking on a roof */
function roofHit(sx,sy,c){let best=null;for(const b of BLD){if(b.open&&bInside(b,c.x,c.y))continue;const w=toGrid(sx,sy+b.h*cam.zoom);
  if(bInRect(b,w.x,w.y)&&(!best||b.x1+b.y1>best.b.x1+best.b.y1))best={b,w};}return best;}
const BL_onTap=onTap;onTap=function(sx,sy,btn){
  const c=G&&sel();
  if(c&&!c.dead&&!c.climb&&btn!==2&&!G.skill&&UI.mode==='play'&&V3.mode==='iso'&&BLD.length&&!UI.dlg){const hit=pickAt(sx,sy);
    if(!hit){const r=roofOf(c);
      if(r){const w=toGrid(sx,sy+r.h*cam.zoom);if(bInRect(r,w.x,w.y)){issue(c,{t:'move',x:Math.min(r.x1+.95,Math.max(r.x0+.05,w.x)),y:Math.min(r.y1+.95,Math.max(r.y0+.05,w.y))});return;}}
      else{const rh=roofHit(sx,sy,c);if(rh){const g=toGrid(sx,sy),b=rh.b,canPipe=CLIMBERS[c.key],opts=[];
        opts.push({icon:'run',label:canPipe?'Climb up':'Ladder up',fn:()=>issue(c,{t:'climb',b:b.id,then:{x:rh.w.x,y:rh.w.y}})});
        if(b.door)opts.push({icon:'interact',label:'Go inside',fn:()=>issue(c,{t:'move',x:(b.x0+b.x1+1)/2,y:(b.y0+b.y1+1)/2})});
        opts.push({icon:'eye',label:'Walk here',fn:()=>issue(c,{t:'move',x:g.x,y:g.y})});openRing(sx,sy,opts);return;}}}}
  return BL_onTap(sx,sy,btn);};

/* ---------- 3D ---------- */
if(typeof V3!=='undefined'){
  const BL_build=V3.build;V3.build=function(){for(const b of BLD)bldSwap(b,true);try{BL_build.apply(V3,arguments);}finally{for(const b of BLD)bldSwap(b,false);}
    const W=V3.world;if(!W)return;const roofMat=new THREE.MeshLambertMaterial({color:THEME()==='algiers'?0xcfc6b2:0x2e3036,side:THREE.DoubleSide}),rail=new THREE.MeshLambertMaterial({color:0xb8b2a2});
    for(const b of BLD){const H=tileH(b.t),w=b.x1-b.x0-1,d=b.y1-b.y0-1;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),roofMat);m.rotation.x=-PI/2;m.position.set(b.x0+1+w/2,H-.01,b.y0+1+d/2);W.add(m);b.roof3=m;
      const p=b.pts.find(q=>q.lad);if(!p)continue;const g=new THREE.Group(),cx=p.x+.5+p.dx*.53,cz=p.y+.5+p.dy*.53,ox=p.dy?1:0,oz=p.dx?1:0;
      for(const s of[-.17,.17]){const r=new THREE.Mesh(new THREE.BoxGeometry(.04,H+.3,.04),rail);r.position.set(cx+ox*s,(H+.3)/2,cz+oz*s);g.add(r);}
      for(let y=.3;y<H+.2;y+=.32){const r=new THREE.Mesh(new THREE.BoxGeometry(ox?.34:.03,.03,oz?.34:.03),rail);r.position.set(cx,y,cz);g.add(r);}W.add(g);}};
  const BL_heightAt=heightAt;heightAt=function(x,y){const b=bldAt(x,y);if(b){const tx=Math.floor(x),ty=Math.floor(y);if(bInterior(b,tx,ty)||(b.door&&b.door.x===tx&&b.door.y===ty))return b.roof3&&b.roof3.visible?tileH(b.t):0;}return BL_heightAt(x,y);};V3.heightAt=heightAt;
  const z3swap=fn=>{const sv=[];for(const c of G.squad){const b=BLD[c.roof!=null?c.roof:c.climb?c.climb.b:-1];if(b&&c.zk){sv.push([c,c.z]);c.z=c.zk*tileH(b.t)/K3;}}try{return fn();}finally{for(const[c,z]of sv)c.z=z;}};
  const BL_ua3=updateActor3;updateActor3=function(u,isCmd){return isCmd&&u.zk?z3swap(()=>BL_ua3(u,isCmd)):BL_ua3(u,isCmd);};
  const BL_uc3=updateCamera3;updateCamera3=function(dt){const c=G&&sel();for(const b of BLD)if(b.roof3)b.roof3.visible=!(c&&V3.mode==='3rd'&&c.roof==null&&bInside(b,c.x,c.y));return z3swap(()=>BL_uc3(dt));};
}
