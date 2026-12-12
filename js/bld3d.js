/* Black Berets: real depth on the buildings in the 3D views.
   The painted facades stay; on top of them this adds solid cornices, roof lips, stone string courses,
   iron fire escapes on the tall tenements, doorsteps on the storefronts, and rooftop clutter
   (water tanks, chimneys, vents, AC units). Everything is merged into one mesh, one draw call. */
const B3={};
function b3build(){if(!SETTINGS.chars3d||!V3.world)return;p3mats();const th=THEME();if(th==='arctic')return;const alg=th==='algiers';
  const L=[],p=(g,c,m)=>c3part(L,g,c,m),W=MAP.w,Hh=MAP.h,hAt=(x,y)=>inMap(x,y)?tileH(MAP.t[y][x]):-1;
  const bldCell=(x,y)=>typeof BLD_CELL!=='undefined'&&BLD_CELL&&BLD_CELL[y*W+x];
  const iron='#1e2022',D=[[0,1],[0,-1],[1,0],[-1,0]];
  const tone=t=>alg?['#e8e0cc','#d8ceb6']:t==='T'?['#8a7a66','#6a5e50']:t==='B'?['#55585e','#44464a']:t==='H'?['#5a4030','#463226']:['#5e3c30','#4a2e26'];
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const t=MAP.t[y][x],h=tileH(t);if(!h)continue;const[c1,c2]=tone(t);
    for(const[dx,dy]of D){const nh=hAt(x+dx,y+dy);if(nh<0||nh>=h-.01)continue;
      // face frame: centre of the face edge, along-axis (ax,az), outward (dx,dy)
      const cx=x+.5+dx*.5,cz=y+.5+dy*.5,rot=dx?PI/2:0,face=(len,hh,dep,yy,out,col)=>p(box(len,hh,dep),col,M4(cx+dx*out,yy,cz+dy*out,0,rot,0));
      face(1.0,.12,.12,h-.07,.04,c2);                                      // cornice
      face(1.0,.12,.08,h+.06,-.02,c1);                                     // roof lip / parapet
      if(!alg&&t!=='B')for(let yy=(t==='T'?2.85:1.3);yy<h-.5;yy+=1.35)if(yy>nh+.2)face(1.0,.05,.05,yy,.015,c1);   // string courses
      if(t==='H'&&nh===0&&hash(x,y,31+dx*3+dy)<.45)face(.7,.07,.16,.035,.06,'#6a6460');                         // doorstep
      // fire escape on tall tenements, on faces with wall on both sides along the facade
      if(!alg&&t==='T'&&nh===0&&!bldCell(x,y)&&hash(x,y,41+dx*5+dy*3)<.22){const sx=dy?1:0,sz=dx?1:0;
        if(hAt(x+sx,y+sz)>=h-.01&&hAt(x-sx,y-sz)>=h-.01){let first=true;
          for(let yy=2.9;yy<h-.8;yy+=1.35){face(.98,.03,.4,yy,.2,iron);face(.98,.03,.025,yy+.32,.39,iron);
            for(let k=-.45;k<=.46;k+=.3)p(box(.018,.32,.018),iron,M4(cx+dx*.39+sx*k,yy+.16,cz+dy*.39+sz*k));
            for(const e of[-.48,.48])p(box(.018,.32,.4),iron,M4(cx+dx*.2+sx*e,yy+.16,cz+dy*.2+sz*e,0,rot,0));
            // stair between this floor and the next
            if(yy+1.35<h-.8){const L2=Math.hypot(.8,1.35);p(box(.22,.025,L2),iron,M4(cx+dx*.27,yy+.68,cz+dy*.27,0,0,0,1,1,1).multiply(new THREE.Matrix4().makeRotationY(dx?0:PI/2)).multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(1.35,.8))));}
            if(first){first=false;for(const e of[-.1,.1])p(box(.02,1.0,.02),iron,M4(cx+dx*.34+sx*(.3+e),yy-.5,cz+dy*.34+sz*(.3+e)));for(let r=yy-.95;r<yy;r+=.18)p(box(.22,.018,.018),iron,M4(cx+dx*.34+sx*.3,r,cz+dy*.34+sz*.3,0,rot,0));}}}}}
    // rooftop clutter on roofs nobody walks on, only where the whole tile is roof
    if(bldCell(x,y))continue;let inner=true;for(const[dx,dy]of D)if(hAt(x+dx,y+dy)<h-.01)inner=false;
    const r=hash(x,y,53),ox=x+.5+(hash(x,y,54)-.5)*.3,oz=y+.5+(hash(x,y,55)-.5)*.3;
    if(!alg&&inner&&t==='T'&&r<.07){for(const[a,b]of[[.25,.25],[-.25,.25],[.25,-.25],[-.25,-.25]])p(box(.05,.55,.05),iron,M4(ox+a,h+.275,oz+b));
      p(box(.66,.04,.66),'#3a2a1e',M4(ox,h+.56,oz));p(cyl(.34,.36,.75,16),'#6a4a30',M4(ox,h+.95,oz));for(const yy of[.75,1.05,1.25])p(cyl(.37,.37,.03,16),iron,M4(ox,h+yy,oz));p(new THREE.ConeGeometry(.38,.28,16),'#3a2e26',M4(ox,h+1.46,oz));}
    else if(r<.13){p(box(.26,.45,.26),alg?'#d8ceb6':'#6a3a2c',M4(ox,h+.22,oz));p(box(.32,.05,.32),alg?'#c8bea6':'#3a3a3a',M4(ox,h+.46,oz));}
    else if(r<.22&&inner){p(box(.42,.26,.32),alg?'#c8c0ac':'#7a7e84',M4(ox,h+.13,oz,0,hash(x,y,56)*PI,0));p(box(.3,.01,.2),'#3a3c40',M4(ox,h+.265,oz,0,hash(x,y,56)*PI,0));}
    else if(r<.3){p(cyl(.05,.05,.35,8),'#5a5c60',M4(ox,h+.17,oz));p(cyl(.09,.09,.06,10),'#5a5c60',M4(ox,h+.36,oz));}
  }
  if(!L.length)return;const m=new THREE.Mesh(c3merge(L),P3.mat);V3.world.add(m);B3.mesh=m;}
const B3_walls=buildWalls3;buildWalls3=function(){B3_walls.apply(this,arguments);try{b3build();}catch(e){console.warn('bld3d',e);}};
