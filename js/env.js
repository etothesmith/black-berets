/* Black Berets: environment detail.
   · storefront awnings and painted shop signs, warehouse roll-up doors and drainpipes, rooftop clutter
   · street markings: crosswalks, manholes, oil stains, litter, cracks, puddles that catch lamplight in the rain
   · life: pigeons that scatter (and make noise) when someone runs past, manhole steam, moths around lamps,
     washing lines strung across alleys
   · street props painted in Gemini: hydrants, trash cans, news boxes, benches, burning oil drums …
   Everything is drawn once into the cached wall tiles or the floor image, so it costs almost nothing per frame. */
const ENV={pigeons:[],steam:[],lines:[],props:[],sig:''};
const SHOP_NAMES=['BARBER','GROCERY','LIQUOR','RECORDS','LAUNDROMAT','PAWN','SHOES','DINER','TAILOR','HARDWARE','BAKERY','RADIO & TV','CLEANERS','SOUL FOOD','BOOKS','DRUGS'];
const AWN=[['#a8322a','#efe6d6'],['#2f6b3e','#e8e2cf'],['#24507a','#e6e2d6'],['#6b2a3e','#e9dcc4'],['#b07a1e','#2a2622']];
function faceQuad(x,y,side,u0,u1,z0,z1,out0=0,out1=0){
  // side 'y' = the +y face (front-left), 'x' = the +x face (front-right); u along the face, out = pushed outward
  if(side==='y')return[P(x+u0,y+1+out0,z0),P(x+u1,y+1+out0,z0),P(x+u1,y+1+out1,z1),P(x+u0,y+1+out1,z1)];
  return[P(x+1+out0,y+u0,z0),P(x+1+out0,y+u1,z0),P(x+1+out1,y+u1,z1),P(x+1+out1,y+u0,z1)];}
function faceText(c,x,y,side,u,z,text,col,bg){const p=side==='y'?P(x+u,y+1.01,z):P(x+1.01,y+u,z);
  c.save();c.translate(p[0],p[1]);c.transform(1,side==='y'?.5:-.5,0,1,0,0);c.font='bold 7px "Trebuchet MS",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  const w=Math.min(54,c.measureText(text).width+8);c.fillStyle=bg;c.fillRect(-w/2,-5,w,10);c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=.8;c.strokeRect(-w/2,-5,w,10);
  c.fillStyle=col;c.fillText(text,0,.5,w-4);c.restore();}
function wallExtra(c,x,y,t,h,same,th,tex){
  if(th==='arctic')return;const faces=[];if(!same(x,y+1))faces.push('y');if(!same(x+1,y))faces.push('x');
  if(th==='city'){
    if(t==='H'){const seg=hash(Math.floor(x/3),Math.floor(y/3),41),pal=AWN[Math.floor(seg*AWN.length)];
      for(const s of faces){const k=s==='y'?x:y;if(hash(x,y,s==='y'?43:47)<.25)continue;
        const n=4;for(let i=0;i<n;i++){const u0=.06+i*.88/n,u1=u0+.88/n;poly(c,faceQuad(x,y,s,u0,u1,h*.52,h*.4,0,.22),i%2?pal[1]:pal[0]);}
        c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.8;poly(c,faceQuad(x,y,s,.06,.94,h*.52,h*.4,0,.22));c.stroke();
        poly(c,faceQuad(x,y,s,.06,.94,h*.4,h*.36,.22,.22),'rgba(0,0,0,.28)');
        if(hash(x,y,s==='y'?51:53)<.38)faceText(c,x,y,s,.5,h*.72,SHOP_NAMES[Math.floor(hash(x,y,59)*SHOP_NAMES.length)],hash(x,y,61)<.5?'#ffe9b0':'#1a1a1a',hash(x,y,61)<.5?'#3a2418':'#e8d6a8');}}
    if(t==='B'){for(const s of faces){const r=hash(x,y,s==='y'?71:73);
        if(r<.22){const q=faceQuad(x,y,s,.18,.82,0,h*.46);poly(c,q,'#5a5f66');c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;
          for(let k=1;k<7;k++){const z=h*.46*k/7;const a=s==='y'?P(x+.18,y+1,z):P(x+1,y+.18,z),b=s==='y'?P(x+.82,y+1,z):P(x+1,y+.82,z);ln(c,a[0],a[1],b[0],b[1]);}
          poly(c,faceQuad(x,y,s,.14,.86,h*.46,h*.52),'#2f3237');}
        else if(r<.34){c.strokeStyle='#3a3d42';c.lineWidth=2.2;const a=s==='y'?P(x+.9,y+1.02,0):P(x+1.02,y+.9,0);ln(c,a[0],a[1],a[0],a[1]-h+2);}
        else if(r<.42){faceText(c,x,y,s,.5,h*.78,String(10+Math.floor(hash(x,y,77)*80)),'#e8e2d0','#3c3f45');}}}
    if(t==='B'||t==='H'){const top=(u,v,z)=>P(x+u,y+v,h+z),r=hash(x,y,83);
      if(r<.07){poly(c,[top(.3,.3,0),top(.7,.3,0),top(.7,.7,0),top(.3,.7,0)],'#585e66');poly(c,[top(.3,.3,7),top(.7,.3,7),top(.7,.7,7),top(.3,.7,7)],'#7a818a');
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.8;const a=top(.3,.7,0),b=top(.3,.7,7),d=top(.7,.7,0),e=top(.7,.7,7);poly(c,[a,d,e,b],'#4a5058');c.stroke();
        c.fillStyle='#2a2e33';const m=top(.5,.5,7);ell(c,m[0],m[1],5,2.5);c.fill();}
      else if(r<.11){c.fillStyle='#2d3136';const m=top(.5,.5,0);c.fillRect(m[0]-2,m[1]-8,4,8);c.fillStyle='#464c53';ell(c,m[0],m[1]-8,4,2);c.fill();}
      else if(r<.15&&t==='B'){poly(c,[top(.25,.25,1),top(.75,.25,1),top(.75,.75,1),top(.25,.75,1)],'rgba(150,190,210,.45)');c.strokeStyle='rgba(30,40,50,.7)';c.lineWidth=1;c.stroke();}}}
  if(th==='algiers'&&t==='H'){for(const s of faces){if(hash(x,y,s==='y'?91:93)<.4)continue;
      for(const u of[.22,.58]){poly(c,faceQuad(x,y,s,u,u+.2,h*.42,h*.7),'#2f6fa8');c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=.7;const m=s==='y'?P(x+u+.1,y+1,h*.42):P(x+1,y+u+.1,h*.42),n=s==='y'?P(x+u+.1,y+1,h*.7):P(x+1,y+u+.1,h*.7);ln(c,m[0],m[1],n[0],n[1]);}
      if(hash(x,y,97)<.3){c.fillStyle='#8a4a2a';const p=s==='y'?P(x+.5,y+1.15):P(x+1.15,y+.5);c.fillRect(p[0]-4,p[1]-6,8,6);c.fillStyle='#3d7a30';ell(c,p[0],p[1]-8,6,4);c.fill();}}}
}
/* ---------- floor detail ---------- */
const EN_buildFloor=buildFloor;buildFloor=function(){EN_buildFloor();if(!MAP||!floorCv)return;const f=floorCv.getContext('2d');f.save();f.setTransform(1,0,0,1,FOX,FOY);
  const th=THEME(),city=th==='city',wet=MISSION&&(/rain/i.test(MISSION.sub||'')||MISSION.weather==='storm');const R=(x,y)=>{const q=tileAt(x,y);return q==='r'||q==='A';};
  ENV.manholes=[];
  for(let y=1;y<MAP.h-1;y++)for(let x=1;x<MAP.w-1;x++){const t=MAP.t[y][x],h1=hash(x,y,101);
    if(t==='r'&&city){
      // crosswalk stripes on road tiles that touch an intersection
      const inter=(xx,yy)=>R(xx,yy)&&R(xx+1,yy)&&R(xx,yy+1)&&R(xx-1,yy)&&R(xx,yy-1)&&((R(xx+2,yy)&&R(xx,yy+2))||(R(xx-2,yy)&&R(xx,yy-2)));
      const hz=R(x-1,y)&&R(x+1,y)&&!R(x,y-2),vt=R(x,y-1)&&R(x,y+1)&&!R(x-2,y);
      if(!inter(x,y)&&hash(x,y,171)<.7&&(inter(x+1,y)||inter(x-1,y))&&!R(x,y-1)!==!R(x,y+1)){f.fillStyle='rgba(225,222,210,.32)';for(let k=0;k<5;k++){const v=.08+k*.18;poly(f,[P(x+.15,y+v),P(x+.85,y+v),P(x+.85,y+v+.09),P(x+.15,y+v+.09)]);f.fill();}}
      else if(!inter(x,y)&&(inter(x,y+1)||inter(x,y-1))&&!R(x-1,y)!==!R(x+1,y)){f.fillStyle='rgba(225,222,210,.32)';for(let k=0;k<5;k++){const u=.08+k*.18;poly(f,[P(x+u,y+.15),P(x+u+.09,y+.15),P(x+u+.09,y+.85),P(x+u,y+.85)]);f.fill();}}
      if(h1<.035){const p=P(x+.5,y+.5);f.fillStyle='#24262a';ell(f,p[0],p[1],9,4.5);f.fill();f.strokeStyle='rgba(150,150,150,.35)';f.lineWidth=1;f.stroke();
        f.strokeStyle='rgba(0,0,0,.4)';for(const o of[-4,0,4]){f.beginPath();f.moveTo(p[0]+o-3,p[1]-1.5);f.lineTo(p[0]+o+3,p[1]+1.5);f.stroke();}ENV.manholes.push({x:x+.5,y:y+.5});}
      else if(h1<.12){const p=P(x+hash(x,y,103),y+hash(x,y,107));f.fillStyle='rgba(10,10,14,.28)';ell(f,p[0],p[1],8+h1*40,3+h1*14);f.fill();}}
    if((t==='.'||t===',')&&!MAP.bush[y*MAP.w+x]){
      if(h1<.08&&city){const p=P(x+hash(x,y,109)*.8+.1,y+hash(x,y,113)*.8+.1);f.save();f.translate(p[0],p[1]);f.rotate(hash(x,y,127)*3);f.fillStyle='rgba(225,218,200,.55)';f.fillRect(-4,-2.5,8,5);f.fillStyle='rgba(60,60,60,.35)';f.fillRect(-3,-1.5,6,.8);f.fillRect(-3,.3,4,.8);f.restore();}
      else if(h1<.16){f.strokeStyle='rgba(0,0,0,.22)';f.lineWidth=.8;const a=P(x+hash(x,y,131),y+.1),b=P(x+.5,y+.5),d=P(x+.2+hash(x,y,137)*.6,y+.9);f.beginPath();f.moveTo(a[0],a[1]);f.lineTo(b[0],b[1]);f.lineTo(d[0],d[1]);f.stroke();}
      else if(h1<.2&&t===','){for(let k=0;k<4;k++){const p=P(x+hash(x,y,k+140),y+hash(x,y,k+150));f.fillStyle=k%2?'rgba(140,90,40,.55)':'rgba(170,120,50,.5)';ell(f,p[0],p[1],2,1);f.fill();}}}
    if(t==='A'&&city){f.strokeStyle='rgba(230,225,210,.35)';f.lineWidth=1.2;for(const o of[0,1]){const a=P(x+o,y+.05),b=P(x+o,y+.95);ln(f,a[0],a[1],b[0],b[1]);}}
    if(wet&&(t==='r'||t==='.')&&hash(x,y,163)<.14){const p=P(x+.5,y+.5);const g=f.createRadialGradient(p[0],p[1],0,p[0],p[1],20);g.addColorStop(0,'rgba(120,140,170,.28)');g.addColorStop(1,'rgba(120,140,170,0)');f.fillStyle=g;ell(f,p[0],p[1],20,9);f.fill();
      f.strokeStyle='rgba(200,215,235,.18)';f.lineWidth=.8;f.stroke();}}
  f.restore();};
/* ---------- life ---------- */
function envInit(){ENV.pigeons=[];ENV.steam=[];ENV.lines=[];if(!MAP||!G||G.training)return;const R=seeded(MISSION.id+'env'),th=THEME();
  // pigeons on sidewalks and in parks
  for(let k=0,t=0;k<(MISSION.dist?9:5)&&t<400;t++){const x=1+Math.floor(R()*(MAP.w-2)),y=1+Math.floor(R()*(MAP.h-2)),ch=tileAt(x,y);
    if(!(ch==='.'||ch===',')||!walkable(x,y)||MAP.bush[y*MAP.w+x])continue;if(G.squad.some(c=>Math.hypot(c.x-x,c.y-y)<6))continue;
    const n=3+Math.floor(R()*4),fl={x:x+.5,y:y+.5,st:'peck',t:0,birds:[]};for(let i=0;i<n;i++)fl.birds.push({dx:(R()-.5)*1.1,dy:(R()-.5)*1.1,ph:R()*6,f:R()*TAU,z:0,vx:0,vy:0,vz:0});ENV.pigeons.push(fl);k++;}
  // washing lines across narrow alleys between buildings
  if(th!=='arctic'){const wall=(x,y)=>{const q=tileAt(x,y);return q==='B'||q==='H'||q==='T';};
    for(let y=1;y<MAP.h-1&&ENV.lines.length<7;y++)for(let x=1;x<MAP.w-4&&ENV.lines.length<7;x++){if(!wall(x,y)||R()>.08)continue;
      if(typeof bldAt==='function'&&bldAt(x,y))continue;for(const[dx,dy]of[[1,0],[0,1]]){let n=1;while(n<=3&&walkable(x+dx*n,y+dy*n)&&tileAt(x+dx*n,y+dy*n)!=='r'&&!(typeof bldAt==='function'&&bldAt(x+dx*n,y+dy*n)))n++;
        if(n>=2&&n<=3&&wall(x+dx*n,y+dy*n)&&!(typeof bldAt==='function'&&bldAt(x+dx*n,y+dy*n))){const z=Math.min(TILE_INFO[tileAt(x,y)].tall,TILE_INFO[tileAt(x+dx*n,y+dy*n)].tall)*.7;
          ENV.lines.push({a:[x+.5+dx*.5,y+.5+dy*.5],b:[x+dx*n+.5-dx*.5,y+dy*n+.5-dy*.5],z,cols:[0,1,2,3,4].map(()=>['#e8e2d6','#b83a32','#3a6aa8','#e0c060','#5a8a4a','#d8d0e8'][Math.floor(R()*6)]),ph:R()*6});break;}}}}}
const EN_startMission=startMission;startMission=function(i,d){EN_startMission(i,d);envInit();};
function envTick(dt){if(!G||!ENV.pigeons)return;
  for(const fl of ENV.pigeons){fl.t-=dt;
    if(fl.st==='peck'){for(const b of fl.birds){b.ph+=dt*(3+Math.random()*2);if(Math.random()<dt*.4)b.f+=(Math.random()-.5)*1.5;}
      const scare=G.squad.find(c=>active(c)&&c.moving&&Math.hypot(c.x-fl.x,c.y-fl.y)<((c.gait==='run'||c.runOnce)?4:c.gait==='crouch'?1.1:2.2))||G.guards.find(g=>!g.dead&&g.moving&&g.state==='alert'&&Math.hypot(g.x-fl.x,g.y-fl.y)<3);
      if(scare){fl.st='fly';fl.t=3;const a=Math.atan2(fl.y-scare.y,fl.x-scare.x);for(const b of fl.birds){const s=2.5+Math.random()*2,aa=a+(Math.random()-.5)*1.4;b.vx=Math.cos(aa)*s;b.vy=Math.sin(aa)*s;b.vz=45+Math.random()*30;}
        if(scare.key!=null&&!G.demo){makeNoise(fl.x,fl.y,4.5,'noise');if(!G.said.pigeons){G.said.pigeons=1;toast('Pigeons scattered! Guards nearby heard the flapping. Crouch-walk past them.','#ffd24a');}}}}
    else if(fl.st==='fly'){for(const b of fl.birds){b.dx+=b.vx*dt;b.dy+=b.vy*dt;b.z+=b.vz*dt;b.ph+=dt*22;}
      if(fl.t<=0){fl.st='gone';fl.t=18+Math.random()*20;}}
    else if(fl.st==='gone'&&fl.t<=0){for(let n=0;n<20;n++){const x=Math.floor(fl.x+(Math.random()-.5)*16),y=Math.floor(fl.y+(Math.random()-.5)*16),ch=tileAt(x,y);
        if((ch==='.'||ch===',')&&walkable(x,y)&&!G.squad.some(c=>Math.hypot(c.x-x,c.y-y)<5)){fl.x=x+.5;fl.y=y+.5;fl.st='peck';for(const b of fl.birds){b.dx=(Math.random()-.5)*1.1;b.dy=(Math.random()-.5)*1.1;b.z=0;}break;}}if(fl.st==='gone')fl.t=5;}}
  // steam from manholes
  if(ENV.manholes)for(const m of ENV.manholes){if(Math.random()<dt*1.6)ENV.steam.push({x:m.x+(Math.random()-.5)*.3,y:m.y+(Math.random()-.5)*.2,z:0,t:0,max:2.4+Math.random()*1.4,s:4+Math.random()*3});}
  for(const s of ENV.steam){s.t+=dt;s.z+=dt*16;s.s+=dt*5;}ENV.steam=ENV.steam.filter(s=>s.t<s.max);}
const EN_updateWorld=updateWorld;updateWorld=function(dt){EN_updateWorld(dt);envTick(dt);};
function drawPigeon(c,b,px,py,fly){c.save();c.translate(px,py);
  if(!fly){c.fillStyle='rgba(0,0,0,.25)';ell(c,0,1,3.5,1.4);c.fill();}
  const bob=fly?0:Math.max(0,Math.sin(b.ph))*1.6,dir=Math.cos(b.f)>0?1:-1;c.scale(dir,1);
  c.fillStyle='#7a7f88';ell(c,0,-3,4,2.6);c.fill();c.fillStyle='#5d636c';ell(c,-3,-3.4,2.2,1.6);c.fill();
  c.fillStyle='#4a5058';c.beginPath();c.arc(3.2,-5.2+bob,1.9,0,TAU);c.fill();c.fillStyle='#c9a24a';c.fillRect(4.8,-5.2+bob,1.2,.8);
  if(fly){const w=Math.sin(b.ph)*5;c.fillStyle='#8a909a';c.beginPath();c.moveTo(-1,-4);c.lineTo(-4,-4-w);c.lineTo(2,-4);c.fill();c.beginPath();c.moveTo(1,-4);c.lineTo(4,-4+w*.8);c.lineTo(-1,-3.5);c.fill();}
  c.restore();}
/* drawn in the sorted object pass so walls hide them correctly */
const EN_immObjs=typeof immObjs==='function'?immObjs:null;
if(EN_immObjs)immObjs=function(objs,v){EN_immObjs(objs,v);if(!G||!ENV.pigeons)return;
  for(const fl of ENV.pigeons){if(fl.st==='gone')continue;for(const b of fl.birds){const x=fl.x+b.dx,y=fl.y+b.dy;if(!inView(v,x,y))continue;
    objs.push({k:x+y+(b.z>20?3:0),d:c=>{const[px,py]=P(x,y,b.z);drawPigeon(c,b,px,py,fl.st==='fly');}});}}
  for(const L of ENV.lines){const mx=(L.a[0]+L.b[0])/2,my=(L.a[1]+L.b[1])/2;if(!inView(v,mx,my))continue;objs.push({k:Math.max(L.a[0]+L.a[1],L.b[0]+L.b[1])+.9,d:c=>drawLine(c,L)});}};
function drawLine(c,L){const a=P(L.a[0],L.a[1],L.z),b=P(L.b[0],L.b[1],L.z),sag=10;c.strokeStyle='rgba(40,40,40,.85)';c.lineWidth=1;
  c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+sag,b[0],b[1]);c.stroke();
  const n=L.cols.length;for(let i=0;i<n;i++){const t=(i+.7)/(n+.4),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t+sag*4*t*(1-t)*.5*2,sw=Math.sin(NOW*1.7+L.ph+i)*1.5;
    c.fillStyle=L.cols[i];c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.lineTo(x+4+sw,y+9);c.lineTo(x-4+sw,y+9);c.closePath();c.fill();c.strokeStyle='rgba(0,0,0,.25)';c.stroke();}}
/* steam and moths: light, drawn over the night layer */
const EN_drawGlow=drawGlow;drawGlow=function(){EN_drawGlow.apply(this,arguments);if(!G)return;const c=ctx;
  for(const s of ENV.steam){const[px,py]=P(s.x,s.y,s.z),a=.13*(1-s.t/s.max);c.fillStyle=`rgba(220,225,232,${a.toFixed(3)})`;ell(c,px+Math.sin(s.t*2+s.x)*3,py,s.s,s.s*.7);c.fill();}
  if(G.power!==false&&typeof LAMPS!=='undefined'){c.fillStyle='rgba(255,240,200,.75)';for(const[i,l]of LAMPS.entries()){for(let k=0;k<3;k++){const a=NOW*(2.2+k*.7)+i*1.7+k*2.1,r=6+k*3;const[px,py]=P(l.x,l.y,58+Math.sin(a*1.3)*4);c.fillRect(px+Math.cos(a)*r,py+Math.sin(a)*r*.5,1.4,1.4);}}}};
/* ---------- street props (Gemini sheet), placed on sidewalks against buildings, never on routes or doorways ---------- */
const PROP_ROAD=['hydrant','trashcan','newsbox','mailbox','bench','trashcan','hydrant','bicycle'],PROP_LOT=['pallets','bags','tires','firedrum','fruitcrate','barricade','bags','trashcan'];
const PROP_ALG=['pallets','bags','fruitcrate','tires','firedrum'];
let PROP_CELL=null;
function propsPlace(){ENV.props=[];PROP_CELL=null;if(typeof MISSION==='undefined'||!MISSION||MISSION.training||THEME()==='arctic')return;
  const W=MAP.w,H=MAP.h,R=seeded(MISSION.id+'props'),alg=THEME()==='algiers';PROP_CELL=new Uint8Array(W*H);
  const wall=(x,y)=>{const q=tileAt(x,y);return q==='B'||q==='H'||q==='T'||q==='#';};
  const avoid=[];for(const s of MISSION.squad)avoid.push([s.x,s.y,3]);for(const it of MISSION.items||[])avoid.push([it.x,it.y,1.5]);for(const o of MISSION.objectives)if(o.x!=null)avoid.push([o.x,o.y,2.5]);
  for(const p of(MISSION.dist?MISSION.dist.pois:[]))avoid.push([p.x,p.y,1.5]);for(const z of MISSION.zones||[])avoid.push([z.x,z.y,1]);
  if(typeof BLD!=='undefined')for(const b of BLD){if(b.door)avoid.push([b.door.x+b.door.dx+.5,b.door.y+b.door.dy+.5,1.6]);for(const q of b.pts)if(q.lad)avoid.push([q.bx,q.by,1.6]);}
  const segs=[];for(const g of MISSION.guards){if(g.route)for(let i=0;i<g.route.length;i++){const a=g.route[i],b=g.route[(i+1)%g.route.length];if(i===g.route.length-1&&!g.loop)break;segs.push([a,b]);}if(g.post)avoid.push([g.post[0],g.post[1],1.5]);}
  const dSeg=(px,py,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],L=vx*vx+vy*vy||1;let t=((px-a[0])*vx+(py-a[1])*vy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-vx*t,py-a[1]-vy*t);};
  const walk=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&MAP.move[y*W+x]===0&&!PROP_CELL[y*W+x];
  const ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
  for(let y=2;y<H-2&&ENV.props.length<64;y++)for(let x=2;x<W-2&&ENV.props.length<64;x++){const t=MAP.t[y][x];
    if(!(t==='.'||t===',')||!walk(x,y)||MAP.bush[y*W+x])continue;
    const nearWall=wall(x+1,y)||wall(x-1,y)||wall(x,y+1)||wall(x,y-1);if(!nearWall)continue;if(R()>.22)continue;
    const cx=x+.5,cy=y+.5;if(avoid.some(([ax,ay,r])=>Math.hypot(ax-cx,ay-cy)<r))continue;if(segs.some(([a,b])=>dSeg(cx,cy,a,b)<1.1))continue;
    if(ENV.props.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<3))continue;
    // keep the neighbours connected: walkable ring cells must form one run
    const wr=ring.map(([dx,dy])=>walk(x+dx,y+dy));let runs=0;for(let i=0;i<8;i++)if(wr[i]&&!wr[(i+7)%8])runs++;if(wr.every(Boolean))runs=1;
    if(runs!==1||wr.filter(Boolean).length<3)continue;
    const nearRoad=[[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]].some(([dx,dy])=>tileAt(x+dx,y+dy)==='r');
    const list=alg?PROP_ALG:nearRoad?PROP_ROAD:PROP_LOT;const kind=list[Math.floor(R()*list.length)];
    ENV.props.push({x,y,kind,flip:R()<.5});PROP_CELL[y*W+x]=1;MAP.move[y*W+x]=1;}}
const EN_loadMap=loadMap;loadMap=function(rows){EN_loadMap(rows);propsPlace();};
const EN_refreshCell=refreshCell;refreshCell=function(x,y){EN_refreshCell(x,y);if(PROP_CELL&&PROP_CELL[y*MAP.w+x]&&MAP.move[y*MAP.w+x]===0&&(MAP.t[y][x]==='.'||MAP.t[y][x]===','))MAP.move[y*MAP.w+x]=1;};
const EN_buildStatic=buildStatic;buildStatic=function(){EN_buildStatic();for(const p of ENV.props){const x=p.x,y=p.y;
  STATIC.push({k:x+y+.95,x:x+.5,y:y+.5,d:c=>{const[px,py]=P(x+.5,y+.5);c.fillStyle='rgba(0,0,0,.3)';ell(c,px,py+1,p.kind==='bench'||p.kind==='pallets'?16:9,p.kind==='bench'?6:4);c.fill();drawPropArt(c,p.kind,px,py,p.flip);}});}};
const EN_staticLights=staticLights;staticLights=function(){const L=EN_staticLights();for(const p of ENV.props)if(p.kind==='firedrum')L.push({x:p.x+.5,y:p.y+.5,r:2.4,a:.8});return L;};
if(typeof V3!=='undefined'){const EN_build=V3.build;V3.build=function(){EN_build.apply(V3,arguments);if(!V3.world)return;for(const p of ENV.props)addBill(p.kind,p.x+.5,p.y+.5,{flip:p.flip});};}
/* a little flicker of fire over burning drums */
const EN_drawGlow2=drawGlow;drawGlow=function(){EN_drawGlow2.apply(this,arguments);if(!G)return;const c=ctx;
  for(const p of ENV.props){if(p.kind!=='firedrum')continue;const[px,py]=P(p.x+.5,p.y+.5,24);const r=14+Math.sin(NOW*13+p.x)*2;
    const g=c.createRadialGradient(px,py,0,px,py,r*2.2);g.addColorStop(0,'rgba(255,170,60,.35)');g.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g;c.beginPath();c.arc(px,py,r*2.2,0,TAU);c.fill();}};
