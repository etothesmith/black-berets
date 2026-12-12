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
    for(const[dx,dy]of D){const nh=hAt(x+dx,y+dy);if(nh!==0||alg&&t!=='H')continue;const a=Math.atan2(dx,dy),sx=dy?1:0,sz=dx?1:0,cx=x+.5+dx*.5,cz=y+.5+dy*.5;
      const at=(along,out,yy,mx)=>new THREE.Matrix4().makeTranslation(cx+dx*out+sx*along,yy,cz+dy*out+sz*along).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(mx||new THREE.Matrix4());
      const hs=k=>hash(x,y,70+k+dx*7+dy*13);
      // striped canvas awning over storefronts
      if(t==='H'&&hs(1)<.6){const C=[['#2e6a4a','#e8e0c8'],['#a83a2a','#e8e0c8'],['#2a4a7a','#d8d0b8'],['#c88a2a','#3a2a1e']][Math.floor(hs(2)*4)],tilt=new THREE.Matrix4().makeRotationX(.42);
        for(let i=0;i<6;i++){p(box(.16,.022,.6),C[i%2],at(-.4+i*.16,.27,2.05,tilt));p(box(.16,.12,.015),C[i%2],at(-.4+i*.16,.55,1.88));}
        for(const e of[-.48,.48])p(box(.015,.015,.62),iron,at(e,.3,2.0,new THREE.Matrix4().makeRotationX(.42)));}
      // brownstone stoop with rails, or a cellar door
      if(t==='T'&&hs(3)<.28){const sc='#7a6a5a';for(let k=0;k<3;k++)p(box(.46,.07,.28-k*.09),sc,at(-.1,.14-k*.045,.035+k*.07));for(const e of[-.32,.12])p(box(.015,.35,.015),iron,at(e,.25,.2)),p(box(.015,.015,.32),iron,at(e,.16,.37,new THREE.Matrix4().makeRotationX(.45)));}
      else if((t==='T'||t==='H')&&hs(4)<.16)for(const e of[-.13,.13])p(box(.25,.025,.34),'#3e4a3a',at(.25+e,.17,.09,new THREE.Matrix4().makeRotationX(-.45)));
      // drainpipe down the wall, with a shoe at the bottom
      if(t!=='B'&&hs(5)<.28){const al=.47*(hs(6)<.5?-1:1);p(cyl(.026,.026,h-.1,8),alg?'#b8b0a0':'#4a4c50',at(al,.05,(h-.1)/2));p(box(.07,.05,.1),'#4a4c50',at(al,.08,.03));p(box(.06,.06,.12),'#4a4c50',at(al,.06,h-.1));}
      // window AC units on tenement floors
      if(t==='T')for(let f=0,yy=3.3;yy<h-1;yy+=1.35,f++)if(hs(10+f)<.13)p(box(.24,.17,.2),'#9a9c9e',at(-.25+hs(20+f)*.5,.1,yy)),p(box(.2,.12,.005),'#5a5c5e',at(-.25+hs(20+f)*.5,.201,yy));}
    // rooftop clutter on roofs nobody walks on, only where the whole tile is roof
    if(bldCell(x,y))continue;let inner=true;for(const[dx,dy]of D)if(hAt(x+dx,y+dy)<h-.01)inner=false;
    const r=hash(x,y,53),ox=x+.5+(hash(x,y,54)-.5)*.3,oz=y+.5+(hash(x,y,55)-.5)*.3;
    if(!alg&&inner&&t==='T'&&r<.07){for(const[a,b]of[[.25,.25],[-.25,.25],[.25,-.25],[-.25,-.25]])p(box(.05,.55,.05),iron,M4(ox+a,h+.275,oz+b));
      p(box(.66,.04,.66),'#3a2a1e',M4(ox,h+.56,oz));p(cyl(.34,.36,.75,16),'#6a4a30',M4(ox,h+.95,oz));for(const yy of[.75,1.05,1.25])p(cyl(.37,.37,.03,16),iron,M4(ox,h+yy,oz));p(new THREE.ConeGeometry(.38,.28,16),'#3a2e26',M4(ox,h+1.46,oz));}
    else if(r<.13){p(box(.26,.45,.26),alg?'#d8ceb6':'#6a3a2c',M4(ox,h+.22,oz));p(box(.32,.05,.32),alg?'#c8bea6':'#3a3a3a',M4(ox,h+.46,oz));}
    else if(r<.22&&inner){p(box(.42,.26,.32),alg?'#c8c0ac':'#7a7e84',M4(ox,h+.13,oz,0,hash(x,y,56)*PI,0));p(box(.3,.01,.2),'#3a3c40',M4(ox,h+.265,oz,0,hash(x,y,56)*PI,0));}
    else if(r<.3){p(cyl(.05,.05,.35,8),'#5a5c60',M4(ox,h+.17,oz));p(cyl(.09,.09,.06,10),'#5a5c60',M4(ox,h+.36,oz));}
  }
  // curbs where the sidewalk meets the road
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){if(MAP.t[y][x]!=='r')continue;for(const[dx,dy]of D){const q=inMap(x+dx,y+dy)?MAP.t[y+dy][x+dx]:'r';if(q==='r'||hAt(x+dx,y+dy)>0||q==='~'||q==='w')continue;
    p(box(dy?1:.08,.06,dy?.08:1),alg?'#cfc6b0':'#8a8680',M4(x+.5+dx*.46,.03,y+.5+dy*.46));}}
  // overhead wires: between street lamps, and across streets from roof to roof
  const wire=(ax,ay,az,bx,by,bz,sag)=>{const N=8,P=[];for(let i=0;i<=N;i++){const f=i/N;P.push(new THREE.Vector3(ax+(bx-ax)*f,ay+(by-ay)*f-sag*4*f*(1-f),az+(bz-az)*f));}
    for(let i=0;i<N;i++){const A=P[i],Bv=P[i+1],d=Bv.clone().sub(A),len=d.length(),m=new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize()),new THREE.Vector3(1,1,1));
      L.push((()=>{const g=box(.014,.014,len).toNonIndexed();g.applyMatrix4(m);const n=g.attributes.position.count,c=new Float32Array(n*3).fill(.03);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;})());}};
  if(!alg){const lamps=[];for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(MAP.t[y][x]==='L')lamps.push([x+.5,y+.5]);
    for(let i=0;i<lamps.length;i++){let best=null,bd=7.5;for(let k=i+1;k<lamps.length;k++){const d=Math.hypot(lamps[k][0]-lamps[i][0],lamps[k][1]-lamps[i][1]);if(d<bd&&d>2){bd=d;best=lamps[k];}}
      if(best){wire(lamps[i][0],2.15,lamps[i][1],best[0],2.15,best[1],.25);wire(lamps[i][0],2.0,lamps[i][1],best[0],2.0,best[1],.3);}
      p(box(.5,.04,.04),'#3a2a1e',M4(lamps[i][0],2.15,lamps[i][1]));}
    for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const h=hAt(x,y);if(h<2.5||hAt(x,y+1)!==0||hash(x,y,91)>.12)continue;
      for(let k=2;k<7;k++){const h2=hAt(x,y+k);if(h2<0)break;if(h2>0){if(h2>=2.5)wire(x+.5,Math.min(h,h2)-.4,y+1,x+.5,Math.min(h,h2)-.4,y+k,.35);break;}}}}
  if(!L.length)return;const m=new THREE.Mesh(c3merge(L),P3.mat);V3.world.add(m);B3.mesh=m;}
const B3_walls=buildWalls3;buildWalls3=function(){B3_walls.apply(this,arguments);try{b3build();}catch(e){console.warn('bld3d',e);}};
