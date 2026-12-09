'use strict';
/* ============================================================
   CORE — math, map grid, line of sight, A* pathfinding
   ============================================================ */
const PI=Math.PI, TAU=PI*2, HW=32, HH=16;           // 64x32 isometric diamond
const P=(x,y,z=0)=>[(x-y)*HW,(x+y)*HH-z];            // grid -> iso world px
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;};
function hash(x,y,k=0){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(k|0,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}

/* ---------- tile table ----------
   move: blocks walking   vis: blocks sight   bush: hides crouched units & bodies   water: boats only */
const TILE_INFO={
  '.':{name:'snow'}, ',':{name:'gravel'}, 'r':{name:'road'}, 'D':{name:'dock'}, 'e':{name:'extraction'}, 'g':{name:'bush',bush:1},
  '~':{name:'water',move:1,water:1},
  '#':{name:'concrete wall',move:1,vis:1,tall:42}, 'B':{name:'barracks',move:1,vis:1,tall:58}, 'H':{name:'wooden hut',move:1,vis:1,tall:40},
  'T':{name:'pine',move:1,vis:1,tall:70}, 'c':{name:'crate',move:1,vis:1}, 'o':{name:'fuel drums',move:1,vis:1}, 'X':{name:'rocks',move:1,vis:1},
  'f':{name:'fence',move:1}, 'L':{name:'lamp',move:1}, 'W':{name:'watchtower',move:1,tall:64}, 'R':{name:'transmitter mast',move:1,tall:170},
  'x':{name:'wreckage',move:1}, 'U':{name:'submarine',move:1,vis:1,tall:30,water:1}, 'M':{name:'rocket',move:1,tall:180},
  'i':{name:'ice'}, 'k':{name:'concrete floor'},
  'h':{name:'rail track'}, 'j':{name:'rail bridge'}, 'v':{name:'chasm',move:1}, 'P':{name:'generator',move:1,vis:1,tall:30},
  'Y':{name:'cell door',move:1}, 'O':{name:'observatory dome',move:1,vis:1,tall:60},
  'A':{name:'parked car',move:1,vis:1}
};
const TALL='#BHTWRMO';

let MAP=null;
/* visual theme of the current mission: 'city' (US streets at night), 'algiers' (Mediterranean), 'arctic' (legacy) */
const THEME=()=>(typeof MISSION!=='undefined'&&MISSION&&MISSION.theme)||'city';
function loadMap(rows){
  const h=rows.length,w=rows[0].length;
  MAP={w,h,t:rows.map(r=>r.padEnd(w,'T').split('')),move:new Uint8Array(w*h),vis:new Uint8Array(w*h),bush:new Uint8Array(w*h)};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)refreshCell(x,y);
}
function refreshCell(x,y){const i=y*MAP.w+x,ti=TILE_INFO[MAP.t[y][x]]||{};MAP.move[i]=ti.move?1:0;MAP.vis[i]=ti.vis?1:0;MAP.bush[i]=ti.bush?1:0;}
function setTile(x,y,ch){MAP.t[y][x]=ch;refreshCell(x,y);}
const inMap=(x,y)=>x>=0&&y>=0&&x<MAP.w&&y<MAP.h;
const tileAt=(x,y)=>inMap(x,y)?MAP.t[y][x]:'#';
const tileAtF=(x,y)=>tileAt(Math.floor(x),Math.floor(y));
const inBush=(x,y)=>{const tx=Math.floor(x),ty=Math.floor(y);return inMap(tx,ty)&&MAP.bush[ty*MAP.w+tx]===1;};
/* mode: false/undefined = on foot, true = boats (water only), 'amph' = divers (land or water), 'rail' = trains */
function walkable(x,y,mode){if(!inMap(x,y))return false;const t=MAP.t[y][x];
  if(mode===true)return t==='~';if(mode==='rail')return t==='h'||t==='j';if(mode==='amph')return t==='~'||MAP.move[y*MAP.w+x]===0;return MAP.move[y*MAP.w+x]===0;}
const visTile=(x,y)=>!inMap(x,y)||MAP.vis[y*MAP.w+x]===1;

/* smoke clouds are dynamic sight blockers (set by world) */
let SMOKES=[];
function smokeAt(x,y){for(const s of SMOKES)if((x-s.x)*(x-s.x)+(y-s.y)*(y-s.y)<s.r*s.r)return true;return false;}

/* Line of sight between two points. The end tiles never block (a guard can see someone hugging a wall). */
function los(ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(d/0.12));
  const sx=Math.floor(ax),sy=Math.floor(ay),ex=Math.floor(bx),ey=Math.floor(by),sm=SMOKES.length>0;
  for(let i=1;i<n;i++){const t=i/n,fx=ax+dx*t,fy=ay+dy*t,x=Math.floor(fx),y=Math.floor(fy);
    if(sm&&smokeAt(fx,fy))return false;
    if((x===sx&&y===sy)||(x===ex&&y===ey))continue;
    if(visTile(x,y))return false;}
  if(sm&&(smokeAt(bx,by)||smokeAt(ax,ay)))return false;
  return true;
}
/* Ray length from origin along angle until sight is blocked (for drawing cones). */
function castRay(ox,oy,a,max){
  const cx=Math.cos(a),cy=Math.sin(a),sm=SMOKES.length>0;let d=.25;
  while(d<max){const x=ox+cx*d,y=oy+cy*d;if(visTile(Math.floor(x),Math.floor(y))||(sm&&smokeAt(x,y)))return d;d+=.14;}
  return max;
}
/* Is a straight walk clear (with body clearance)? Used to smooth A* paths. */
function clearLine(ax,ay,bx,by,water){
  const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);if(d<1e-3)return true;
  const n=Math.ceil(d/0.2),px=-dy/d*0.28,py=dx/d*0.28;
  for(let i=0;i<=n;i++){const t=i/n,x=ax+dx*t,y=ay+dy*t;
    if(!walkable(Math.floor(x+px),Math.floor(y+py),water)||!walkable(Math.floor(x-px),Math.floor(y-py),water))return false;}
  return true;
}

/* ---------- A* ---------- */
class Heap{constructor(){this.i=[];this.p=[];}get size(){return this.i.length}
  push(v,p){const I=this.i,Q=this.p;I.push(v);Q.push(p);let k=I.length-1;while(k>0){const q=(k-1)>>1;if(Q[q]<=Q[k])break;[I[q],I[k]]=[I[k],I[q]];[Q[q],Q[k]]=[Q[k],Q[q]];k=q;}}
  pop(){const I=this.i,Q=this.p,top=I[0],lv=I.pop(),lp=Q.pop();if(I.length){I[0]=lv;Q[0]=lp;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;
    if(l<I.length&&Q[l]<Q[m])m=l;if(r<I.length&&Q[r]<Q[m])m=r;if(m===k)break;[I[m],I[k]]=[I[k],I[m]];[Q[m],Q[k]]=[Q[k],Q[m]];k=m;}}return top;}}
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function nearestWalkable(x,y,fx,fy,water){
  for(let r=1;r<10;r++){let best=null,bd=1e9;
    for(let yy=y-r;yy<=y+r;yy++)for(let xx=x-r;xx<=x+r;xx++){
      if(Math.max(Math.abs(xx-x),Math.abs(yy-y))!==r||!walkable(xx,yy,water))continue;
      const d=fx==null?Math.hypot(xx-x,yy-y):Math.hypot(xx+.5-fx,yy+.5-fy)+Math.hypot(xx-x,yy-y)*2;
      if(d<bd){bd=d;best={x:xx,y:yy};}}
    if(best)return best;}
  return null;
}
function findPath(sx,sy,tx,ty,water){
  if(!MAP)return null;
  let s={x:Math.floor(sx),y:Math.floor(sy)},t={x:Math.floor(tx),y:Math.floor(ty)};
  if(!walkable(t.x,t.y,water)){const n=nearestWalkable(t.x,t.y,sx,sy,water);if(!n)return null;t=n;tx=t.x+.5;ty=t.y+.5;}
  if(!walkable(s.x,s.y,water)){const n=nearestWalkable(s.x,s.y,null,null,water);if(n)s=n;}
  if(s.x===t.x&&s.y===t.y)return[{x:tx,y:ty}];
  const W=MAP.w,N=W*MAP.h,g=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
  const si=s.y*W+s.x,ti=t.y*W+t.x,h=new Heap();g[si]=0;h.push(si,0);
  const oct=(x,y)=>{const dx=Math.abs(x-t.x),dy=Math.abs(y-t.y);return Math.max(dx,dy)+0.414*Math.min(dx,dy);};
  let guard=0;
  while(h.size&&guard++<20000){const cur=h.pop();if(cur===ti)break;if(closed[cur])continue;closed[cur]=1;
    const cx=cur%W,cy=(cur/W)|0;
    for(const[dx,dy]of DIRS){const nx=cx+dx,ny=cy+dy;if(!walkable(nx,ny,water))continue;
      if(dx&&dy&&(!walkable(cx+dx,cy,water)||!walkable(cx,cy+dy,water)))continue;
      const ni=ny*W+nx;if(closed[ni])continue;const ng=g[cur]+(dx&&dy?1.414:1);
      if(ng<g[ni]){g[ni]=ng;came[ni]=cur;h.push(ni,ng+oct(nx,ny));}}}
  if(came[ti]===-1)return null;
  const pts=[];let c=ti;while(c!==si){pts.push({x:c%W+.5,y:((c/W)|0)+.5});c=came[c];}
  pts.reverse();pts[pts.length-1]={x:tx,y:ty};
  const out=[];let ax=sx,ay=sy,i=0;
  while(i<pts.length){let j=Math.min(pts.length-1,i+14);while(j>i&&!clearLine(ax,ay,pts[j].x,pts[j].y,water))j--;out.push(pts[j]);ax=pts[j].x;ay=pts[j].y;i=j+1;}
  return out;
}
function randomNear(x,y,r,water){for(let k=0;k<24;k++){const a=Math.random()*TAU,d=Math.random()*r,tx=Math.floor(x+Math.cos(a)*d),ty=Math.floor(y+Math.sin(a)*d);if(walkable(tx,ty,water))return{x:tx+.5,y:ty+.5};}return{x,y};}

/* ---------- map building helpers (used by missions) ---------- */
function gridNew(w,h,ch){return Array.from({length:h},()=>Array(w).fill(ch));}
function gridRect(g,x0,y0,x1,y1,ch){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(g[y]&&x>=0&&x<g[0].length)g[y][x]=ch;}
function gridBox(g,x0,y0,x1,y1,ch){for(let x=x0;x<=x1;x++){g[y0][x]=ch;g[y1][x]=ch;}for(let y=y0;y<=y1;y++){g[y][x0]=ch;g[y][x1]=ch;}}
function gridSet(g,pts,ch){for(const[x,y]of pts)if(g[y])g[y][x]=ch;}
const gridRows=g=>g.map(r=>r.join(''));

/* ---------- storage (safe) ---------- */
const store={get(k,d){try{const v=localStorage.getItem('bb_'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem('bb_'+k,JSON.stringify(v));}catch(e){}}};
