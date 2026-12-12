/* Black Berets: parked cars as real low cover.
   · Cars ('A') no longer block sight like a wall: a guard sees a standing person over a car.
   · Crouch right behind a car (car between you and the guard) and you're hidden, unless he's within 2 tiles.
   · City streets get cars parked along the curbs: they block walking, so every one is placed
     only where it keeps the street passable and stays off patrol routes, doors, items and objectives. */
TILE_INFO.A.vis=0;TILE_INFO.A.low=1;TILE_INFO.c.low=1;
function lowCoverBetween(gx,gy,x,y){const d=Math.hypot(gx-x,gy-y);if(d<2)return false;const ux=(gx-x)/d,uy=(gy-y)/d;
  for(let s=.25;s<=1.45;s+=.15){const tx=Math.floor(x+ux*s),ty=Math.floor(y+uy*s);if(tx===Math.floor(x)&&ty===Math.floor(y))continue;const t=tileAt(tx,ty);if(t&&TILE_INFO[t]&&TILE_INFO[t].low)return true;}
  return false;}
const PK_sees=seesCmd;seesCmd=function(g,c,x,y){const v=PK_sees(g,c,x,y);if(!v)return v;const px=x==null?c.x:x,py=x==null?c.y:y;
  if(crouched(c)&&c.roof==null&&lowCoverBetween(g.x,g.y,px,py)){if(!store.get('tip_carcover',false)&&G&&!G.demo&&c===sel()){store.set('tip_carcover',true);toast('Crouched behind a car: guards can\'t see you over it. Stand up and they will.','#9be0ff');}return 0;}
  return v;};
function parkPlace(){if(typeof MISSION==='undefined'||!MISSION||MISSION.training||THEME()!=='city')return;
  const W=MAP.w,H=MAP.h,R=seeded(MISSION.id+'park'),road=(x,y)=>tileAt(x,y)==='r',walk=(x,y)=>inMap(x,y)&&MAP.move[y*W+x]===0&&!(PROP_CELL&&PROP_CELL[y*W+x]);
  const avoid=[];for(const s of MISSION.squad)avoid.push([s.x,s.y,3]);for(const it of MISSION.items||[])avoid.push([it.x,it.y,2]);for(const o of MISSION.objectives)if(o.x!=null)avoid.push([o.x,o.y,2.5]);
  for(const p of(MISSION.dist?MISSION.dist.pois:[]))avoid.push([p.x,p.y,2]);for(const z of MISSION.zones||[])avoid.push([z.x,z.y,1.5]);if(MISSION.exit)avoid.push([MISSION.exit.x,MISSION.exit.y,2.5]);
  if(typeof BLD!=='undefined')for(const b of BLD){if(b.door)avoid.push([b.door.x+b.door.dx+.5,b.door.y+b.door.dy+.5,2]);for(const q of b.pts)avoid.push([q.bx,q.by,1.5]);}
  const segs=[];for(const g of MISSION.guards){if(g.route)for(let i=0;i<g.route.length;i++){const a=g.route[i],b=g.route[(i+1)%g.route.length];if(i===g.route.length-1&&!g.loop)break;segs.push([a,b]);}if(g.post)avoid.push([g.post[0],g.post[1],2]);}
  const dSeg=(px,py,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],L=vx*vx+vy*vy||1;let t=((px-a[0])*vx+(py-a[1])*vy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-vx*t,py-a[1]-vy*t);};
  const ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];let n=0;const placed=[];
  const cand=[];for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++)cand.push([x,y,R()]);cand.sort((a,b)=>a[2]-b[2]);const cap=Math.min(10,Math.round(W*H/220));
  for(const[x,y]of cand){if(n>=cap)break;if(!road(x,y)||!walk(x,y))continue;
    // a curb on exactly one side, road continuing along the street, and at least one more lane across
    const curb=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>walk(x+dx,y+dy)&&!road(x+dx,y+dy)&&tileAt(x+dx,y+dy)!=='A');if(curb.length!==1)continue;
    const[cdx,cdy]=curb[0];if(!road(x-cdx,y-cdy))continue;if(!road(x+cdy,y+cdx)||!road(x-cdy,y-cdx))continue;
    const cx=x+.5,cy=y+.5;
    if(avoid.some(([ax,ay,r])=>Math.hypot(ax-cx,ay-cy)<r))continue;if(segs.some(([a,b])=>dSeg(cx,cy,a,b)<.8))continue;
    if(placed.some(([px,py])=>Math.abs(px-x)+Math.abs(py-y)<3))continue;if(ENV.props&&ENV.props.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<2))continue;
    const wr=ring.map(([dx,dy])=>walk(x+dx,y+dy));let runs=0;for(let i=0;i<8;i++)if(wr[i]&&!wr[(i+7)%8])runs++;if(wr.every(Boolean))runs=1;if(runs!==1)continue;
    MAP.t[y][x]='A';refreshCell(x,y);placed.push([x,y]);n++;}
  PARKED=placed;}
let PARKED=[];
const PK_loadMap=loadMap;loadMap=function(rows){PK_loadMap(rows);try{parkPlace();}catch(e){console.warn('park',e);}};
/* guards use cover in a gunfight: an alerted rifleman who can see you ducks behind the nearest car or crate,
   pops up to fire (that's your window), and shots at him while he's down hit the car.
   Flank him, get within 2.5 tiles, shoot from a roof, or use the knife. */
function pkCoverSpot(g,c){let best=null,bd=1e9;const gx=Math.floor(g.x),gy=Math.floor(g.y);
  for(let y=gy-3;y<=gy+3;y++)for(let x=gx-3;x<=gx+3;x++){if(!walkable(x,y))continue;const sx=x+.5,sy=y+.5;if(Math.hypot(sx-c.x,sy-c.y)<3.2)continue;
    let near=false;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=tileAt(x+dx,y+dy);if(t&&TILE_INFO[t]&&TILE_INFO[t].low)near=true;}if(!near||!lowCoverBetween(c.x,c.y,sx,sy))continue;
    const d=Math.hypot(sx-g.x,sy-g.y);if(d<bd){bd=d;best={x:sx,y:sy};}}return best;}
const PK_upd=updateGuard;updateGuard=function(g,dt){PK_upd(g,dt);
  if(g.dead||g.dog||g.fixed||g.water||g.civ||g.rail||g.tied||g.ko){g.inCover=false;return;}
  g.coverCd=Math.max(0,(g.coverCd||0)-dt);
  if(g.state!=='alert'||g.seen<0){if(g.inCover||g.coverSpot){g.coverLost=(g.coverLost||0)+dt;if(g.coverLost>2){g.inCover=false;g.coverSpot=null;}}return;}
  g.coverLost=0;const c=G.squad[g.seen];if(!c||c.dead)return;
  if(g.coverSpot&&!lowCoverBetween(c.x,c.y,g.coverSpot.x,g.coverSpot.y)){g.coverSpot=null;g.inCover=false;}
  if(!g.coverSpot&&g.coverCd<=0){g.coverCd=3;g.coverSpot=pkCoverSpot(g,c);if(g.coverSpot){g.coverPath=findPath(g.x,g.y,g.coverSpot.x,g.coverSpot.y)||[];if(Math.random()<.5)bark(g,['Get behind the car!','Taking cover!','Down! Down!']);}}
  if(g.coverSpot){const d=Math.hypot(g.coverSpot.x-g.x,g.coverSpot.y-g.y);
    if(d>.18&&g.coverPath&&g.coverPath.length){g.path=g.coverPath;moveAlong(g,2.1*GT(g).speed,dt);g.coverPath=g.path;g.path=[];g.moving=true;g.inCover=false;}
    else{g.inCover=true;g.coverPath=null;g.moving=false;turn(g,Math.atan2(c.y-g.y,c.x-g.x),8,dt);}}
  g.exposed=g.inCover&&(g.atkT>0||(g.fireCd||0)<.45);};
const PK_fire=tryFire;tryFire=function(g,c){const cd=g.fireCd;PK_fire(g,c);if(g.inCover&&g.fireCd>(cd||0))g.fireCd+=.8;};
const PK_shoot=shoot;shoot=function(c,g){
  if(g&&!g.dead&&g.inCover&&!g.exposed&&c.roof==null&&Math.hypot(g.x-c.x,g.y-c.y)>2.5&&lowCoverBetween(c.x,c.y,g.x,g.y)&&!shotProblem(c,g)){
    c.ammo--;G.stats.shots++;c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.path=[];c.action=null;c.atkT=.35;
    RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:crouched(c)?8:20,x2:g.x,y2:g.y,z2:8,t:.12,col:'rgba(200,240,255,.9)'});RS.flashes.push({x:c.x,y:c.y,z:16,t:.06});
    sfx('rifle',panOf(c.x,c.y));makeNoise(c.x,c.y,10,'shot');G.skill=null;
    toast(store.get('tip_gcover',false)?'Hit the car. Wait for him to pop up.':'He\'s down behind the car: the shot hit metal. Wait for him to pop up and fire, flank him, or shoot from a roof.','#ffcf6a');store.set('tip_gcover',true);return;}
  PK_shoot(c,g);};
