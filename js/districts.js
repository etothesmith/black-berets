/* Black Berets: open districts.
   Every mission map grows east and south into a living neighborhood: streets, storefront blocks you can enter,
   parks, lots, rooftops, beat-cop patrols, more neighbors, and optional ways in:
     · a SUBSTATION to cut the compound's power
     · a PAYPHONE to call in a fake tip that pulls guards away
     · a NEIGHBOR CONTACT who marks guards and cools the heat (if the block trusts you)
     · a SAFE HOUSE where the heat dies down twice as fast
   Original coordinates never move, so every mission script still lines up. */
GUARD_TYPES.police={near:3.4,far:7.5,fov:1.25,speed:1.35,look:'guard'};
LOOK.police=Object.assign({},LOOK.guard,{light:'#2a3a5c',dark:'#141c2e',hatColor:'#121a2c',band:false,coat:true});

function distGrow(m){
  if(!m||m.training||m.dist)return;
  const R=m.map.map(r=>[...r]),w=Math.max(...R.map(r=>r.length)),h=R.length;
  const cnt={};for(const ch of R[0])cnt[ch]=(cnt[ch]||0)+1;const BD=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||'T';
  const alg=m.theme==='algiers',rnd=seeded(m.id+'|district');
  const ew=Math.max(14,Math.round(w*.5)),sh=Math.max(12,Math.round(h*.45)),W=w+ew,H=h+sh;
  const g=gridNew(W,H,'.');for(let y=0;y<h;y++)for(let x=0;x<w;x++)g[y][x]=R[y][x]||BD;
  const isNew=(x,y)=>x>=w||y>=h;
  // ground
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(isNew(x,y))g[y][x]=alg?'.':(rnd()<.12?',':'.');
  // street grid
  const vx=[],hy=[];for(let x=w+2;x<W-4;x+=9)vx.push(x);for(let x=5;x<w-3;x+=10)vx.push(x);
  for(let y=h+2;y<H-4;y+=9)hy.push(y);for(let y=4;y<h-3;y+=9)hy.push(y);
  const road=(x,y)=>{if(x>0&&y>0&&x<W-1&&y<H-1&&isNew(x,y))g[y][x]='r';};
  for(const x of vx){const y0=x>=w?1:h;for(let y=y0;y<H-1;y++){road(x,y);road(x+1,y);}}
  for(const y of hy){const x0=y>=h?1:w;for(let x=x0;x<W-1;x++){road(x,y);road(x,y+1);}}
  // blocks between roads
  const xs=[...new Set([0,w-1,...vx,...vx.map(v=>v+1),W-1])].sort((a,b)=>a-b),ys=[...new Set([0,h-1,...hy,...hy.map(v=>v+1),H-1])].sort((a,b)=>a-b);
  const blocks=[];
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){let x0=xs[i]+1,x1=xs[i+1]-1,y0=ys[j]+1,y1=ys[j+1]-1;
    if(x1-x0<2||y1-y0<2)continue;let ok=true;for(let y=y0;y<=y1&&ok;y++)for(let x=x0;x<=x1;x++)if(!isNew(x,y)||g[y][x]==='r'){ok=false;break;}
    if(ok)blocks.push({x0,y0,x1,y1});}
  const meta={w,h,W,H,blocks:[],pois:[],routes:[],spawns:[]};
  const fill=(b,ch)=>{for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)g[y][x]=ch;};
  for(const b of blocks){const r=rnd(),bw=b.x1-b.x0+1,bh=b.y1-b.y0+1;let kind;
    if(r<.56&&bw>=5&&bh>=5){kind='bld';const ch=alg?'H':(rnd()<.62?'B':'H');
      if(bw>=9&&rnd()<.6){const sx=b.x0+1+Math.floor((bw-2)/2);fill({x0:b.x0+1,y0:b.y0+1,x1:sx-1,y1:b.y1-1},ch);fill({x0:sx+1,y0:b.y0+1,x1:b.x1-1,y1:b.y1-1},alg?'H':(rnd()<.5?'B':'H'));}
      else fill({x0:b.x0+1,y0:b.y0+1,x1:b.x1-1,y1:b.y1-1},ch);}
    else if(r<.74){kind='park';fill(b,alg?'.':',');for(let k=0;k<bw*bh/9;k++){const x=b.x0+1+Math.floor(rnd()*(bw-2)),y=b.y0+1+Math.floor(rnd()*(bh-2));g[y][x]=rnd()<.55?'g':alg&&rnd()<.5?'g':'T';}
      for(let x=b.x0;x<=b.x1;x+=3)if(rnd()<.5)g[b.y0][x]='g';}
    else if(r<.9){kind='lot';for(let y=b.y0+1;y<b.y1;y+=2)for(let x=b.x0+1;x<b.x1;x++)if(rnd()<.32)g[y][x]=rnd()<.7?'A':'c';
      for(let x=b.x0;x<=b.x1;x++)if(rnd()<.6)g[b.y1][x]='f';}
    else{kind='yard';fill(b,alg?'.':',');for(let k=0;k<4;k++){const x=b.x0+1+Math.floor(rnd()*(bw-2)),y=b.y0+1+Math.floor(rnd()*(bh-2));g[y][x]=rnd()<.5?'c':'g';}}
    b.kind=kind;meta.blocks.push(b);}
  // lamps at corners
  for(const x of vx)for(const y of hy){for(const[dx,dy]of[[-1,-1],[2,2]]){const X=x+dx,Y=y+dy;if(X>0&&Y>0&&X<W-1&&Y<H-1&&isNew(X,Y)&&g[Y][X]==='.'&&rnd()<.55)g[Y][X]='L';}}
  // outer border
  gridBox(g,0,0,W-1,H-1,BD);
  // connect: carve road from the new district into the original map
  const soft=ch=>ch===BD||ch==='T'||ch==='X'||ch==='~'||ch==='g'||ch===','||ch==='.';
  const walk0=(x,y)=>{const ch=g[y][x];return!(TILE_INFO[ch]&&TILE_INFO[ch].move);};
  function carve(x,y,dx,dy,lim){const cells=[];let cx=x,cy=y;
    for(let k=0;k<lim;k++){if(cx<1||cy<1||cx>=w-1&&dx<0&&false)break;if(cx<=0||cy<=0)return false;const ch=g[cy][cx];
      if(k>0&&walk0(cx,cy)&&ch!=='~'){return cells;}
      if(!soft(ch))return false;cells.push([cx,cy]);cx+=dx;cy+=dy;}
    return false;}
  let links=0;
  const tryLink=(x,y,dx,dy,ox,oy)=>{for(const off of[0,1,-1,2,-2,3,-3,4,-4,6,-6]){const X=x+ox*off,Y=y+oy*off;if(X<1||Y<1||X>=W-1||Y>=H-1)continue;
      const a=carve(X,Y,dx,dy,14),b=carve(X+ox,Y+oy,dx,dy,14);if(a&&b){for(const[cx,cy]of[...a,...b])g[cy][cx]=g[cy][cx]==='~'?'D':alg?'.':'r';
        // bridge the gap between the carve start and the district road
        for(let k=1;k<=3;k++){for(const[px,py]of[[X-dx*k,Y-dy*k],[X+ox-dx*k,Y+oy-dy*k]])if(px>0&&py>0&&px<W-1&&py<H-1&&isNew(px,py)&&g[py][px]!=='r')g[py][px]='r';}
        links++;return true;}}return false;};
  for(const y of hy)if(y<h)tryLink(w-1,y,-1,0,0,1);
  for(const x of vx)if(x<w)tryLink(x,h-1,0,-1,1,0);
  if(!links){tryLink(w-1,Math.floor(h/2),-1,0,0,1);tryLink(Math.floor(w/2),h-1,0,-1,1,0);}
  meta.links=links;
  // heat spawn points: road ends at the outer border
  for(const x of vx)if(x>=w||true){if(g[H-2][x]==='r')meta.spawns.push([x+.5,H-1.5]);}
  for(const y of hy){if(g[y][W-2]==='r')meta.spawns.push([W-1.5,y+.5]);}
  // POIs
  const free=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1&&g[y][x]==='.'||g[y]&&g[y][x]===',';
  const lots=meta.blocks.filter(b=>b.kind==='lot'||b.kind==='yard'||b.kind==='park');
  const pickSpot=(arr,test)=>{for(const b of arr)for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)if(test(x,y))return[x,y];return null;};
  const hasPower=m.hub||m.objectives.some(o=>o.effect==='power');
  if(!hasPower&&lots.length){const b=lots[Math.floor(rnd()*lots.length)];const s=pickSpot([b],(x,y)=>free(x,y)&&free(x+1,y)&&g[y][x+1]!=='P');
    if(s){g[s[1]][s[0]]='P';meta.pois.push({kind:'fuse',x:s[0]+1.5,y:s[1]+.5,label:'Substation'});}}
  {const cand=[];for(const x of vx)for(const y of hy){const X=x-1,Y=y+3;if(X>0&&Y>0&&X<W-1&&Y<H-1&&isNew(X,Y)&&g[Y][X]==='.')cand.push([X,Y]);}
   if(cand.length&&!m.hub){const s=cand[Math.floor(rnd()*cand.length)];meta.pois.push({kind:'phone',x:s[0]+.5,y:s[1]+.5,label:'Payphone'});}}
  // beat-cop patrol loops along the district streets
  {const VX=vx.slice().sort((a,b)=>a-b),HY=hy.slice().sort((a,b)=>a-b),loops=[];
   for(let i=0;i<VX.length-1;i++)for(let j=0;j<HY.length-1;j++){const c=[[VX[i]+1,HY[j]+1],[VX[i+1]+1,HY[j]+1],[VX[i+1]+1,HY[j+1]+1],[VX[i]+1,HY[j+1]+1]];
     if(c.every(([x,y])=>g[y]&&g[y][x]==='r'))loops.push(c.map(([x,y])=>[x,y]));}
   loops.sort(()=>rnd()-.5);for(const L of loops.slice(0,3))meta.routes.push(L);}
  m.map=gridRows(g);m.dist=meta;
  for(const [i,r] of meta.routes.entries())m.guards.push({tag:'beat'+i,type:'police',route:r,loop:true,waits:[2,1,2,1],dist:true});
  m.par=Math.round((m.par||500)*1.25);
}
MISSIONS.forEach(distGrow);

/* the district POIs are items with special kinds */
const DI_startMission=startMission;startMission=function(idx,d){DI_startMission(idx,d);
  const M=MISSION.dist;if(!M)return;
  const c0=G.squad.find(q=>q.freed!==false)||G.squad[0];
  const reach=(x,y)=>{const p=findPath(c0.x,c0.y,x,y,false);if(!p||!p.length)return Math.hypot(c0.x-x,c0.y-y)<1;const e=p[p.length-1];return Math.hypot(e.x-x,e.y-y)<.9;};
  for(const p of M.pois){const id='poi'+p.kind;if(G.items.some(i=>i.id===id))continue;let x=p.x,y=p.y;
    if(!reach(x,y)){let best=null;for(let r=1;r<=10&&!best;r++)for(let dy=-r;dy<=r&&!best;dy++)for(let dx=-r;dx<=r&&!best;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
        const tx=Math.floor(p.x)+dx,ty=Math.floor(p.y)+dy;if(walkable(tx,ty)&&tileAt(tx,ty)!=='~'&&reach(tx+.5,ty+.5))best={x:tx+.5,y:ty+.5};}
      if(!best)continue;x=best.x;y=best.y;}
    G.items.push({id,kind:p.kind,x,y,label:p.label,taken:false,poi:1});}
  G.distTip=null;};
const DI_takeItem=takeItem;takeItem=function(c,it){
  if(it.kind==='fuse'){it.taken=true;G.power=false;RS.dirtyGfx=true;sfx('pick');makeNoise(it.x,it.y,6,'noise');
    toast('Substation down: the compound lamps and searchlights are dark. They\'ll send someone to look.','#8fd2ff');
    RS.fx.push({type:'text',x:it.x,y:it.y,z:44,text:'POWER CUT',t:1.6,max:1.6,col:'#8fd2ff'});
    const gd=G.guards.filter(g=>!g.dead&&!g.civ&&!g.fixed&&!g.water&&!g.rail&&!g.vip&&g.state==='patrol').sort((a,b)=>Math.hypot(a.x-it.x,a.y-it.y)-Math.hypot(b.x-it.x,b.y-it.y))[0];
    if(gd){investigate(gd,it.x,it.y,'sus');bark(gd,['Lights are out. Checking the box.']);}
    if(typeof standingAdd==='function')standingAdd(0);return;}
  if(it.kind==='phone'){it.taken=true;sfx('ui');
    const far=G.items.find(i=>i.id==='poiphone');const pts=(MISSION.dist.spawns||[]).slice().sort((a,b)=>Math.hypot(b[0]-c.x,b[1]-c.y)-Math.hypot(a[0]-c.x,a[1]-c.y));
    const dest=pts[0]||[MAP.w-3,MAP.h-3];
    const pool=G.guards.filter(g=>!g.dead&&!g.civ&&!g.fixed&&!g.water&&!g.rail&&!g.vip&&!g.dog&&g.state==='patrol'&&!g.dist).sort((a,b)=>(b.route?1:0)-(a.route?1:0)).slice(0,2);
    for(const g of pool){g.decoyT=40;g.decoy={x:dest[0],y:dest[1]};setState(g,'patrol');g.path=[];bark(g,['Radio says a break-in on the far side. Going.']);}
    toast(pool.length?`Fake tip called in: ${pool.length} guard${pool.length>1?'s':''} sent to the far side of the district for about 40 seconds.`:'Nobody took the bait.','#ffe9a0');
    RS.fx.push({type:'text',x:it.x,y:it.y,z:44,text:'FAKE TIP',t:1.6,max:1.6,col:'#ffe9a0'});return;}
  return DI_takeItem(c,it);};
/* decoyed guards walk to the fake tip, then go back to their rounds */
const DI_updateGuard=updateGuard;updateGuard=function(g,dt){
  if(g.decoyT>0&&!g.dead){g.decoyT-=dt;
    if(g.state==='alert'||g.seen>=0){g.decoyT=0;}
    else{const d=g.decoy;if(!g.path||!g.path.length){if(Math.hypot(g.x-d.x,g.y-d.y)>1.2)g.path=findPath(g.x,g.y,d.x,d.y,gMode(g))||[];else{g.moving=false;g.facing+=dt*.6;}}
      perceive(g,dt);if(g.state!=='alert'){g.moving=g.path.length>0;moveAlong(g,GT(g).speed*1.25,dt);g.wph+=dt*8*(g.moving?1:0);}
      if(g.decoyT<=0){setState(g,'patrol');bark(g,['Nothing out here. Waste of a walk.']);}return;}}
  return DI_updateGuard(g,dt);};
/* more neighbors in a bigger map */
const DI_spawnCivs=spawnCivs;spawnCivs=function(){DI_spawnCivs();const M=MISSION.dist;if(!M||!G.civs)return;
  const R=seeded(MISSION.id+'civ2'),n=8;for(let k=0,t=0;k<n&&t<500;t++){const x=M.w+Math.floor(R()*(M.W-M.w-1)),y=1+Math.floor(R()*(M.H-2));const X=R()<.5?x:1+Math.floor(R()*(M.w-2)),Y=X===x?y:M.h+Math.floor(R()*(M.H-M.h-1));
    if(!walkable(X,Y)||tileAt(X,Y)==='~'||MAP.bush[Y*MAP.w+X])continue;
    G.civs.push({x:X+.5,y:Y+.5,path:[],st:'walk',wait:R()*4,f:0,coat:CIV_COATS[(k+3)%8],hat:R()<.5,tall:.9+R()*.2,ph:R()*6,tipper:R()<.5,tipped:false,bark:null});k++;}};

/* POI markers */
function drawPoi(c,it){const[px,py]=P(it.x,it.y);const t=NOW*3;
  c.save();c.translate(px,py);c.fillStyle='rgba(0,0,0,.35)';ell(c,0,0,9,4);c.fill();
  if(it.kind==='phone'){c.fillStyle='#2b2f36';c.fillRect(-1.5,-26,3,26);c.fillStyle='#8a1f1f';rr(c,-6,-40,12,15,2);c.fill();c.fillStyle='#e8d8b0';c.fillRect(-3.5,-37,7,4);c.fillStyle='#111';c.fillRect(-4,-31,8,4);}
  else{c.fillStyle='#ffd24a';c.globalAlpha=.6+.4*Math.sin(t);c.beginPath();c.moveTo(0,-52);c.lineTo(-5,-42);c.lineTo(1,-42);c.lineTo(-3,-33);c.lineTo(6,-46);c.lineTo(0,-46);c.closePath();c.fill();c.globalAlpha=1;}
  c.restore();}
