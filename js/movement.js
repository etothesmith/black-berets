/* Black Berets: movement feel.
   · steps that match the ground: walk/run/crouch cadence comes from distance travelled (set in upgrades.js)
   · no sprite flicker: a character only switches to a new facing sprite once clearly past the boundary
   · idle life: crew and neighbors glance around and shift their weight when standing still
   · neighbors turn smoothly and their legs follow their real speed */
let MV_ACT=null;
const MV_drawActor=drawActor;drawActor=function(c,u,isCmd,extra){MV_ACT=u;try{return MV_drawActor(c,u,isCmd,extra);}finally{MV_ACT=null;}};
const MV_dirName=dirName;dirName=function(f){const u=MV_ACT;if(!u)return MV_dirName(f);
  const[ux,uy]=screenDirVec(f);let a=Math.atan2(uy,ux);if(a<0)a+=TAU;const sec=TAU/8;let s=Math.round(a/sec)%8;
  if(u._ds!=null&&u._ds!==s){const ca=u._ds*sec;const d=Math.abs(angDiff(a,ca));if(d<sec/2+.14)s=u._ds;}
  u._ds=s;return DIR_NAMES[s];};
/* idle glances for crew you are not steering and for anyone standing still */
const MV_updateCommando=updateCommando;updateCommando=function(c,dt){MV_updateCommando(c,dt);
  if(c.dead||c.climb||(c===sel()&&typeof V3!=='undefined'&&V3.mode!=='iso'))return;const still=!c.moving&&(!c.path||!c.path.length)&&!c.action&&c.atkT<=0;
  if(!still){c._gl=null;c._glT=2+Math.random()*4;return;}
  c._glT=(c._glT==null?3+Math.random()*5:c._glT)-dt;
  if(c._glT<=0){if(c._gl==null){c._gl={base:c.facing,to:c.facing+(Math.random()<.5?-1:1)*(.45+Math.random()*.5),t:1.4+Math.random()};}
    else{c._gl.t-=dt;if(c._gl.t<=0){c.facing=c._gl.base;c._gl=null;c._glT=4+Math.random()*7;return;}}
    turn(c,c._gl.t>.5?c._gl.to:c._gl.base,2.4,dt);}};
/* neighbors: smooth turning and leg cadence from distance */
const MV_drawCiv=drawCiv;drawCiv=function(ctx,c){
  if(c._px!=null){const d=Math.hypot(c.x-c._px,c.y-c._py);if(d<.5)c.odo=(c.odo||0)+d;
    if(d>1e-4){const want=Math.atan2(c.y-c._py,c.x-c._px);c._fs=c._fs==null?want:c._fs+angDiff(want,c._fs)*.18;}}
  c._px=c.x;c._py=c.y;const f=c.f,ph=c.ph;if(c._fs!=null)c.f=c._fs;c.ph=(c.odo||0)/1.7*6;
  MV_ACT=c;try{MV_drawCiv(ctx,c);}finally{MV_ACT=null;c.f=f;c.ph=ph;}};
/* ---------- path following with momentum and real turning arcs ----------
   People no longer walk dead-straight into each path corner and pivot on the spot: near a corner they
   start curving toward the next leg (only when that shortcut is clear of walls), and their direction of
   travel turns at a limited rate, so paths become smooth arcs. Final stops stay exact, so routes, doors,
   ladders and objectives are reached precisely. Guards also walk at slightly different paces. */
const MV_TURN={crew:9.5,guard:7};let MV_AG=[];
/* sidestep people ahead instead of walking through them */
function mvAvoid(u,hd){const cx=Math.cos(hd),cy=Math.sin(hd);let bias=0;
  for(const o of MV_AG){if(o===u)continue;const dx=o.x-u.x,dy=o.y-u.y,f=dx*cx+dy*cy;if(f<=.05||f>1.15)continue;const lat=-dx*cy+dy*cx;if(Math.abs(lat)>.5)continue;
    const w=(1-f/1.15)*(1-Math.abs(lat)/.5);bias+=(lat>=0?-1:1)*.75*w;}
  return Math.max(-.7,Math.min(.7,bias));}let MV_ARC=true;const MV_oldMove=moveAlong;
moveAlong=function(u,spd,dt){if(!MV_ARC)return MV_oldMove(u,spd,dt);
  if(!u.path||!u.path.length){u.v=0;u.mh=null;return 0;}
  const isCrew=u.key!=null,mode=isCrew?moveMode(u):(typeof gMode==='function'?gMode(u):false);
  if(isCrew){if(u.key==='hawk'&&u.gait==='crouch'&&u.carrying<0&&perkOn('hawk','shadow'))spd*=1.4;if(u.carrying>=0&&perkOn('hawk','mule'))spd*=1.6;}
  else{if(u.spk==null)u.spk=.93+hash(u.idn||0,7,13)*.14;spd*=u.spk;}
  // cut the corner once close to it, if the shortcut is clear
  while(u.path.length>=2){const p=u.path[0],d0=Math.hypot(p.x-u.x,p.y-u.y),R=Math.min(.6,.16+(u.v||0)*.16);
    if(d0<R&&clearLine(u.x,u.y,u.path[1].x,u.path[1].y,mode))u.path.shift();else break;}
  const p0=u.path[0],want=Math.atan2(p0.y-u.y,p0.x-u.x);
  if(u.mh==null||!(u.v>.05))u.mh=want;
  const off=Math.abs(angDiff(want,u.mh));
  let cap=spd*Math.max(.35,Math.cos(Math.min(off,2.6)/2));
  if(u.path.length===1){const rem=Math.hypot(p0.x-u.x,p0.y-u.y);cap=Math.min(cap,Math.sqrt(2*MOVE_DEC*rem)+.35);}
  // starting from a standstill facing away: pivot first (a fraction of a second), then step off
  if((u.v||0)<.3&&Math.abs(angDiff(want,u.facing))>1.3&&!u.roll&&!u.vault&&(u._pivT=(u._pivT||0)+dt)<.35)cap=0;else if((u.v||0)>=.3)u._pivT=0;
  const acc=(isCrew?MOVE_ACC.crew:MOVE_ACC.guard)*dt;let v=u.v||0;
  v=v<cap?Math.min(cap,v+acc*Math.max(1,spd/2)):Math.max(cap,v-MOVE_DEC*dt);u.v=v;
  // steer the travel direction toward the next point at a limited turn rate
  const w=(isCrew?MV_TURN.crew:MV_TURN.guard)*(1+.4/Math.max(.4,v));
  const dA=angDiff(want,u.mh);if(Math.abs(dA)>1.7)u.mh=want;else u.mh+=Math.max(-w*dt,Math.min(w*dt,dA));
  let left=v*dt,total=0,guard=0;
  while(left>1e-5&&u.path.length&&guard++<6){const p=u.path[0],dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy);
    if(d<1e-4){u.path.shift();continue;}
    if(d<=left||d<.12){u.x=p.x;u.y=p.y;u.path.shift();left-=d;total+=d;if(u.path.length)u.mh=Math.atan2(u.path[0].y-u.y,u.path[0].x-u.x);continue;}
    // arc step along the steered heading; fall back to a straight step if it would clip a wall
    let hd=u.mh;if(!u.action&&u.state!=='alert'&&!u.carriedBy&&d>.7)hd+=mvAvoid(u,hd);
    let nx=u.x+Math.cos(hd)*left,ny=u.y+Math.sin(hd)*left;
    const nd=Math.hypot(p.x-nx,p.y-ny);
    if(nd>d+.02||!walkable(Math.floor(nx),Math.floor(ny),mode)){nx=u.x+dx/d*left;ny=u.y+dy/d*left;u.mh=Math.atan2(dy,dx);}
    u.x=nx;u.y=ny;total+=left;left=0;}
  u.want=v>0?u.mh:want;turn(u,u.want,isCrew?(v>0?10:14):(v>0?8:11),dt);
  u.odo=(u.odo||0)+total;if(!u.path.length){u.v=0;u.mh=null;u._pivT=0;}
  return total;};
/* ---------- personal space for guards and neighbors ---------- */
function mvSeparate(dt){if(!G||!G.guards)return;
  const L=[];for(const g of G.guards)if(!g.dead&&!g.fixed&&!g.water&&!g.rail&&g.carriedBy<0&&!g.vanish&&!g.relief)L.push(g);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>.5||d<1e-4)continue;
    const push=Math.min(.5-d,dt*1.2),nx=dx/d*push,ny=dy/d*push;
    const mv=(u,sx,sy)=>{const x=u.x+sx,y=u.y+sy;if(walkable(Math.floor(x),Math.floor(y),gMode(u))){u.x=x;u.y=y;}};
    const idle=u=>!u.moving&&(!u.path||!u.path.length);if(idle(a)&&idle(b)){mv(b,nx*.5,ny*.5);mv(a,-nx*.5,-ny*.5);}}
  if(G.civs){const others=[...G.squad.filter(c=>active(c)),...L];
    for(const c of G.civs){if(c.contact||(c.path&&c.path.length))continue;for(const o of others){let dx=c.x-o.x,dy=c.y-o.y,d=Math.hypot(dx,dy);if(d>.5||d<1e-4)continue;
      const push=Math.min(.5-d,dt*1.4),x=c.x+dx/d*push,y=c.y+dy/d*push;if(walkable(Math.floor(x),Math.floor(y))){c.x=x;c.y=y;}}}}}
let MV_SEP=true;const MV_updateWorld=updateWorld;updateWorld=function(dt){if(G){MV_AG=[];for(const c of G.squad)if(active(c)&&!c.climb&&c.roof==null)MV_AG.push(c);for(const g of G.guards)if(!g.dead&&!g.vanish&&g.carriedBy<0)MV_AG.push(g);if(G.civs)for(const c of G.civs)MV_AG.push(c);}MV_updateWorld(dt);if(MV_SEP&&G&&!G.over)mvSeparate(dt);};
/* ---------- smooth hand-off between standing, walking, running and crouching ----------
   When the animation changes, the old pose fades out over ~0.15 s underneath the new one,
   instead of snapping. Action poses (knife, throw, climb) still switch instantly. */
const MV_BLEND=.16,MV_LOCO={idle:1,walk:1,run:1,crawl:1,carry:1};
const MV_drawActorSprite=drawActorSprite;drawActorSprite=function(c,key,anim,facing,t,px,py,alpha,sil){
  const u=MV_ACT;if(!u||!MV_LOCO[anim]||sil)return MV_drawActorSprite(c,key,anim,facing,t,px,py,alpha,sil);
  if(u._an!==anim){if(u._an&&MV_LOCO[u._an]){u._pan=u._an;u._pt=u._lt;u._pk=u._lk;u._pf=u._lf;u._bs=NOW;}else u._bs=-9;u._an=anim;}
  u._lt=t;u._lk=key;u._lf=facing;
  const k=(NOW-(u._bs||-9))/MV_BLEND;
  if(k>=0&&k<1&&u._pan){const ga=c.globalAlpha;c.globalAlpha=ga*(1-k);MV_drawActorSprite(c,u._pk||key,u._pan,u._pf!=null?u._pf:facing,u._pt||0,px,py,alpha,sil);c.globalAlpha=ga;}
  return MV_drawActorSprite(c,key,anim,facing,t,px,py,alpha,sil);};
/* ---------- stealth movement: wall hugging, corner peeking, quicker crouch-walk along cover ----------
   · Stand or crouch still with your back to a wall, car or fence: guards far away lose you against it
     (crouched: hidden beyond 4 tiles, standing: beyond 6.5). Up close they still see you.
   · Hug a wall at its corner and you peek around it: guards beyond the corner are marked for a few seconds.
   · Crouch-walking right along walls, fences or hedges is 15% quicker. */
const mvBlk=(x,y)=>x>=0&&y>=0&&x<MAP.w&&y<MAP.h&&MAP.move[y*MAP.w+x]!==0&&tileAt(x,y)!=='~';
function mvHug(c){if(c.roof!=null||c.climb||c.swim||c.carrying>=0)return null;const tx=Math.floor(c.x),ty=Math.floor(c.y),fx=c.x-tx,fy=c.y-ty;
  const sides=[];if(fx<.45&&mvBlk(tx-1,ty))sides.push([-1,0]);if(fx>.55&&mvBlk(tx+1,ty))sides.push([1,0]);if(fy<.45&&mvBlk(tx,ty-1))sides.push([0,-1]);if(fy>.55&&mvBlk(tx,ty+1))sides.push([0,1]);
  return sides.length?{tx,ty,sides}:null;}
function mvCoverNear(c){const tx=Math.floor(c.x),ty=Math.floor(c.y);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(mvBlk(tx+dx,ty+dy)||MAP.bush[(ty+dy)*MAP.w+tx+dx])return true;return MAP.bush[ty*MAP.w+tx]===1;}
const MV_moveAlong2=moveAlong;moveAlong=function(u,spd,dt){if(u.key!=null&&u.gait==='crouch'&&u.carrying<0&&mvCoverNear(u))spd*=1.15;return MV_moveAlong2(u,spd,dt);};
const MV_updateCommando2=updateCommando;updateCommando=function(c,dt){MV_updateCommando2(c,dt);if(c.dead)return;
  const still=!c.moving&&(!c.path||!c.path.length);const h=still?mvHug(c):null;
  if(!h){c.hug=null;c.hugT=0;c.peek=0;return;}c.hug=h;c.hugT=(c.hugT||0)+dt;c.peek=0;
  if(c.hugT<.4)return;
  // corner: the wall we lean on ends right next to us → peek past it
  const{tx,ty}=h;for(const[sx,sy]of h.sides)for(const s of[-1,1]){const ox=sy?s:0,oy=sx?s:0;
    if(mvBlk(tx+sx+ox,ty+sy+oy)||mvBlk(tx+ox,ty+oy))continue;
    const px=tx+.5+ox*.45+sx*.35,py=ty+.5+oy*.45+sy*.35;c.peek=1;c.peekPt=[px,py];
    for(const g of G.guards){if(g.dead||g.civ||Math.hypot(g.x-px,g.y-py)>11)continue;if(los(px,py,g.x,g.y)&&!los(c.x,c.y,g.x,g.y)){g.focus=true;g.focusT=Math.max(g.focusT||0,3);}}}};
const mvLit=c=>G.power!==false&&typeof LAMPS!=='undefined'&&LAMPS.some(l=>Math.hypot(l.x-c.x,l.y-c.y)<3);
const MV_seesCmd=seesCmd;seesCmd=function(g,c,x,y){if(c&&c.hug&&x==null&&!c.disguised&&!mvLit(c)){const d=Math.hypot(c.x-g.x,c.y-g.y);
    if(d>(c.gait==='crouch'?4:6.5))return 0;}return MV_seesCmd(g,c,x,y);};
const MV_drawGlow=drawGlow;drawGlow=function(){MV_drawGlow.apply(this,arguments);if(!G||UI.mode!=='play')return;const s=sel();
  if(s&&s.hug&&s.hugT>.4){const[px,py]=P(s.x,s.y,(s.z||0)+(s.gait==='crouch'?40:56));sayText(ctx,s.peek?'PEEKING':mvLit(s)?'AGAINST WALL · LIT':'AGAINST WALL',px,py,s.peek?'#ffd24a':mvLit(s)?'#ff9a7a':'#9fd0ff',9);}};
