/* Black Berets: guard routines.
   · RADIO CHECK-IN every ~50 s: posts call in. A guard you've taken down misses it; after a second miss
     command sends someone to his post and the heat goes up. Strike right after a check-in.
   · SHIFT CHANGE every ~2 min at one fixed post: a relief walks over from the barracks or the street.
     The two stop and talk for a few seconds (both blind), then the old one leaves.
     If the post is empty when the relief arrives, he raises the alarm.
   · SMOKE BREAKS: patrolmen sometimes step off their route for a cigarette, facing a wall, half-blind. */
const RT={CHECK:50,SHIFT:120};
const rtOk=g=>!g.civ&&!g.vip&&!g.rail&&!g.water&&!g.dog&&!g.heatUnit&&!g.vanish;
function rtInit(){G.rt={check:RT.CHECK,shift:RT.SHIFT*.6,missed:{},shiftOn:null};}
const RT_startMission=startMission;startMission=function(i,d){RT_startMission(i,d);rtInit();};
function rtDown(g){return g.dead||g.ko||g.tied;}
function rtCheckIn(){const R=G.rt,downs=G.guards.filter(g=>rtOk(g)&&!g.fixed&&rtDown(g));
  if(!downs.length){R.missed={};return;}
  let sent=0;for(const g of downs){R.missed[g.idn]=(R.missed[g.idn]||0)+1;
    if(R.missed[g.idn]===1){if(!sent){toast(`Radio check-in… ${downs.length>1?downs.length+' posts':'one post'} didn't answer. Next call in ${RT.CHECK}s.`,'#ffd24a');sent=1;}}
    else if(R.missed[g.idn]===2){const p=g.route?{x:g.route[0][0],y:g.route[0][1]}:g.post?{x:g.post[0],y:g.post[1]}:{x:g.x,y:g.y};
      const s=G.guards.filter(q=>!q.dead&&rtOk(q)&&!q.fixed&&q.state==='patrol').sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      if(s){investigate(s,p.x,p.y,'sus');bark(s,['Command wants eyes on that post.','On my way. Probably his radio.']);}
      if(typeof addHeat==='function'&&G.heat&&G.heat.lvl===0)addHeat(1,p.x,p.y,'A post stopped answering the radio.');
      toast('Second missed check-in. They\'re sending someone to look.','#ff9a5a');}}}
function rtShiftStart(){const R=G.rt;
  const posts=G.guards.filter(g=>rtOk(g)&&g.post&&!g.route&&!g.fixed&&!g.relief&&!g.leaving&&g.state!=='alert');if(!posts.length)return;
  const old=posts[Math.floor(Math.random()*posts.length)];
  const src=MISSION.reinforce?[MISSION.reinforce.x,MISSION.reinforce.y]:(MISSION.dist&&MISSION.dist.spawns[0])||null;if(!src)return;
  const g=addGuard({post:[old.post[0],old.post[1]],a1:old.a1,a2:old.a2,tag:'relief',type:old.type==='officer'?'rifle':old.type});
  g.x=src[0];g.y=src[1];g.home={x:src[0],y:src[1]};g.aw=G.squad.map(()=>0);g.relief=old.idn;g.path=findPath(g.x,g.y,old.post[0],old.post[1],gMode(g))||[];
  R.shiftOn={g:g.idn,old:old.idn,t:0};
  const near=G.squad.some(c=>active(c)&&Math.hypot(c.x-old.x,c.y-old.y)<18);
  if(near)toast('Shift change: a relief guard is walking to a post near you. They\'ll stop to talk for a few seconds.','#8fd2ff');}
const RT_updateGuard=updateGuard;updateGuard=function(g,dt){
  if(g.dead)return RT_updateGuard(g,dt);
  // relief walking in
  if(g.relief!=null&&g.state!=='alert'){const old=G.guards[g.relief],p=g.post;
    if(Math.hypot(g.x-p[0],g.y-p[1])>1.3){if(!g.path||!g.path.length)g.path=findPath(g.x,g.y,p[0],p[1],gMode(g))||[];g.moving=true;moveAlong(g,GT(g).speed,dt);g.wph+=dt*8;perceive(g,dt);return;}
    if(!old||rtDown(old)||old.leaving){g.relief=null;if(old&&rtDown(old)&&!old.stashed){setState(g,'alert');bark(g,['Where\'s Hendricks? MAN DOWN!']);raiseAlarm(g.x,g.y);}
      else if(old&&rtDown(old)){setState(g,'suspicious');investigate(g,p[0],p[1],'sus');bark(g,['Post\'s empty. Where\'d he go?']);if(typeof addHeat==='function'&&G.heat.lvl===0)addHeat(1,p[0],p[1],'The relief found an empty post.');}
      return RT_updateGuard(g,dt);}
    // the chat
    g.chatT=(g.chatT||0)+dt;g.moving=false;g.facing=Math.atan2(old.y-g.y,old.x-g.x);old.facing=Math.atan2(g.y-old.y,g.x-old.x);g.distractT=Math.max(g.distractT,.2);old.distractT=Math.max(old.distractT,.2);
    if(!g.chatSaid){g.chatSaid=1;bark(g,['Your shift\'s up.','Go get some coffee.']);setTimeout(()=>old&&!old.dead&&bark(old,['About time. Quiet night.','Freezing out here.']),1200);}
    if(g.chatT>5.5){g.relief=null;old.leaving={x:g.home.x,y:g.home.y};old.post=null;old.distractT=0;g.distractT=0;}
    return;}
  // relieved guard walks off and clocks out
  if(g.leaving&&g.state!=='alert'){const L=g.leaving;if(Math.hypot(g.x-L.x,g.y-L.y)<1.4){g.dead=true;g.vanish=true;g.stashed=true;g.reported=true;return;}
    if(!g.path||!g.path.length)g.path=findPath(g.x,g.y,L.x,L.y,gMode(g))||[];g.moving=true;moveAlong(g,GT(g).speed,dt);g.wph+=dt*8;perceive(g,dt);return;}
  // smoke break
  if(g.brk){const b=g.brk;if(g.state!=='patrol'){g.brk=null;g.near=b.near;g.far=b.far;}
    else{b.t-=dt;if(b.st==='go'){if(!g.path||!g.path.length){b.st='smoke';g.facing=b.face;}else{g.moving=true;moveAlong(g,GT(g).speed*.8,dt);g.wph+=dt*7;}}
      else{g.moving=false;if(Math.random()<dt*.6)RS.fx.push({type:'text',x:g.x+.2,y:g.y,z:44,text:'~',t:1,max:1,col:'rgba(220,220,220,.6)'});}
      perceive(g,dt);if(b.t<=0||g.state!=='patrol'){g.brk=null;g.near=b.near;g.far=b.far;}return;}}
  else if(g.route&&rtOk(g)&&g.state==='patrol'&&!g.decoyT){g.brkT=(g.brkT==null?50+Math.random()*90:g.brkT)-dt;
    if(g.brkT<=0){g.brkT=90+Math.random()*90;if(Math.random()<.55){let spot=null;for(let k=0;k<14&&!spot;k++){const x=Math.floor(g.x+rnd(-3,3)),y=Math.floor(g.y+rnd(-3,3));if(walkable(x,y)&&!inBush(x+.5,y+.5)&&tileAt(x,y)!=='~')spot={x:x+.5,y:y+.5};}
      if(spot){let face=g.facing+PI;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(!walkable(Math.floor(spot.x)+dx,Math.floor(spot.y)+dy)){face=Math.atan2(dy,dx);break;}
        g.brk={st:'go',t:16+Math.random()*8,face,near:g.near,far:g.far};g.near*=.55;g.far*=.5;g.path=findPath(g.x,g.y,spot.x,spot.y,gMode(g))||[];bark(g,['Smoke break.','Two minutes. Nobody\'s watching.']);}}}}
  return RT_updateGuard(g,dt);};
const RT_updateWorld=updateWorld;updateWorld=function(dt){RT_updateWorld(dt);if(!G||!G.rt||G.over||G.training||MISSION.hub||G.demo){rtHUD();return;}const R=G.rt;
  R.check-=dt;if(R.check<=0){R.check=RT.CHECK;rtCheckIn();}
  R.shift-=dt;if(R.shift<=0){R.shift=RT.SHIFT+Math.random()*30;if(G.alarm.t<=0)rtShiftStart();}
  rtHUD();};
function rtHUD(){let el=$('rtHud');if(!el){el=document.createElement('div');el.id='rtHud';document.body.appendChild(el);}
  if(!G||!G.rt||UI.mode!=='play'||MISSION.hub||G.training){el.style.display='none';return;}const R=G.rt,down=G.guards.some(g=>rtOk(g)&&!g.fixed&&rtDown(g));
  const s=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`;
  el.style.display='block';el.innerHTML=`<span class="${down&&R.check<10?'hot':''}">📻 CHECK-IN ${s(Math.max(0,R.check))}</span><span>🔁 SHIFT ${s(Math.max(0,R.shift))}</span>`;}
/* cigarette ember on guards on a break */
const RT_drawGlow=drawGlow;drawGlow=function(){RT_drawGlow.apply(this,arguments);if(!G||!G.guards)return;
  for(const g of G.guards){if(!g.brk||g.brk.st!=='smoke'||g.dead)continue;const[px,py]=P(g.x+Math.cos(g.facing)*.15,g.y+Math.sin(g.facing)*.15,40);
    ctx.fillStyle=`rgba(255,${120+Math.sin(NOW*5)*60|0},40,.95)`;ctx.beginPath();ctx.arc(px,py,1.8,0,TAU);ctx.fill();}};
