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
