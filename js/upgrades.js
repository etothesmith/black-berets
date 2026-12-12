'use strict';
/* ============================================================
   UPGRADE PACK · movement, new crew abilities, smarter guards,
   branching skill choices.
   Loaded after immersion.js; wraps the core functions it needs.
   ============================================================ */

/* ---------- 1 · MOVEMENT: momentum, turning, footfall-synced animation, spacing ---------- */
const MOVE_ACC={crew:11,guard:7},MOVE_DEC=9;
moveAlong=function(u,spd,dt){
  if(!u.path||!u.path.length){u.v=0;return 0;}
  const isCrew=u.key!=null;
  if(isCrew){                                   // skill-choice speed bonuses
    if(u.key==='hawk'&&u.gait==='crouch'&&u.carrying<0&&perkOn('hawk','shadow'))spd*=1.4;
    if(u.carrying>=0&&perkOn('hawk','mule'))spd*=1.6;}
  const p0=u.path[0],want=Math.atan2(p0.y-u.y,p0.x-u.x),off=Math.abs(angDiff(want,u.facing));
  // slow down for sharp turns, so people pivot instead of sliding sideways
  let cap=spd*Math.max(.3,Math.cos(Math.min(off,2.6)/2));
  // ease into the final stop
  if(u.path.length===1){const rem=Math.hypot(p0.x-u.x,p0.y-u.y);cap=Math.min(cap,Math.sqrt(2*MOVE_DEC*rem)+.35);}
  const acc=(isCrew?MOVE_ACC.crew:MOVE_ACC.guard)*dt;let v=u.v||0;
  v=v<cap?Math.min(cap,v+acc*Math.max(1,spd/2)):Math.max(cap,v-MOVE_DEC*dt);u.v=v;
  let left=v*dt,total=0;
  while(left>0&&u.path.length){const p=u.path[0],dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy);
    if(d<1e-4){u.path.shift();continue;}u.want=Math.atan2(dy,dx);
    if(d<=left){u.x=p.x;u.y=p.y;u.path.shift();left-=d;total+=d;}else{u.x+=dx/d*left;u.y+=dy/d*left;total+=left;left=0;}}
  turn(u,u.want,isCrew?10:8,dt);
  u.odo=(u.odo||0)+total;
  if(!u.path.length)u.v=0;
  return total;
};
/* walk cycles follow the distance actually covered, so feet stop sliding */
const UP_animTime=animTime;
animTime=function(key,anim){
  if((anim==='walk'||anim==='run'||anim==='carry'||anim==='crawl')&&G&&!G.demo){
    const u=key[0]==='c'?G.squad[+key.slice(1)]:G.guards[+key.slice(1)];
    if(u&&u.odo!=null){RS.anim[key]={n:anim,t:NOW};return u.odo/(anim==='run'?4.42:anim==='carry'?1.25:anim==='crawl'?1.1:1.7);}}
  return UP_animTime(key,anim);
};
/* crew members standing on top of each other step apart */
function separateCrew(dt){
  const S=G.squad.filter(c=>active(c)&&!c.vault&&!c.swim);
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j];if(a.moving&&b.moving)continue;
    let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>.55)continue;if(d<1e-3){dx=.7;dy=.7;d=1;}
    const push=Math.min(.55-d,dt*1.6),nx=dx/d*push,ny=dy/d*push;
    const mv=(u,sx,sy)=>{if(u.moving||u.action)return;const x=u.x+sx,y=u.y+sy;if(walkable(Math.floor(x),Math.floor(y)))  {u.x=x;u.y=y;}};
    mv(b,nx,ny);mv(a,-nx,-ny);}
}

/* ---------- 2 · BRANCHING SKILL CHOICES ---------- */
/* Each level offers two upgrades: pick one. Old saves keep option A. */
const PERK_ALT={
  hawk:[{id:'shadow',name:'Shadow Step',desc:'Moves 40% faster while crouched.'},
        {id:'thrower',name:'Knife Belt',desc:'+2 throwing knives in every mission.'},
        {id:'mule',name:'Strong Back',desc:'Carries bodies 60% faster.'}],
  ghost:[{id:'subsonic',name:'Subsonic Rounds',desc:'Ricochet lures cost no ammo.'},
         {id:'tranq',name:'Tranquilizer Rounds',desc:'Rifle shots knock guards out instead of killing them.'},
         {id:'ghillie',name:'Ghillie Wrap',desc:'Crouched, SOL can\'t be seen beyond 3 tiles, even head-on.'}],
  sparks:[{id:'wire',name:'Extra Wire',desc:'+1 tripwire trap in every mission.'},
          {id:'bigbang',name:'Big Bang',desc:'Noisemakers carry 50% farther.'},
          {id:'flash',name:'Flash Trap',desc:'Tripwires knock out everyone within 2 tiles.'}],
  drift:[{id:'cold',name:'Cold Water',desc:'Drag Under reaches guards up to 2.5 tiles from the water.'},
         {id:'reload',name:'Spear Recovery',desc:'Walk over a speared guard to get the spear back.'},
         {id:'mine2',name:'Spare Limpet',desc:'+1 limpet mine in every mission that has them.'}],
  veil:[{id:'forger',name:'Forger',desc:'+1 set of false orders in every mission.'},
        {id:'dart',name:'Dart Pen',desc:'Sedates from 2.5 tiles away.'},
        {id:'charm',name:'Charm Offensive',desc:'The first time her cover is blown, she talks her way out of it.'}]
};
for(const k in PERK_ALT)PERK_ALT[k].forEach((alt,i)=>{if(PERKS[k]&&PERKS[k][i])PERKS[k][i].alt=alt;});
const perkPicks=()=>store.get('perkPick',{});
const perkPick=(k,i)=>(perkPicks()[k]||[])[i]||'a';
perkOn=function(key,id){const L=PERKS[key];if(!L)return false;const lv=perkLevel(key);
  for(let i=0;i<L.length&&i<lv;i++){const w=perkPick(key,i);if((w==='a'&&L[i].id===id)||(w==='b'&&L[i].alt&&L[i].alt.id===id))return true;}
  return false;};
buyPerk=function(k,which){const lv=perkLevel(k),p=PERKS[k][lv];if(!p)return false;if(meritFree()<p.cost)return false;
  const L=perkLevels();L[k]=lv+1;store.set('perkLv',L);const P_=perkPicks();P_[k]=(P_[k]||[]).slice(0,lv);P_[k][lv]=which==='b'?'b':'a';store.set('perkPick',P_);return true;};
const UP_resetPerks=resetPerks;resetPerks=function(){UP_resetPerks();store.set('perkPick',{});};
const UP_applyPerks=applyPerks;applyPerks=function(c){UP_applyPerks(c);const on=id=>perkOn(c.key,id);
  if(c.key==='hawk'&&on('thrower'))c.tknives=(c.tknives||0)+2;
  if(c.key==='sparks'&&on('wire'))c.traps=(c.traps||0)+1;
  if(c.key==='veil'&&on('forger'))c.forged=(c.forged||0)+1;
  if(c.key==='drift'&&on('mine2')&&c.charges>0)c.charges++;};

showCrew=function(back){
  const keys=['hawk','ghost','sparks','drift','veil','wren','overlord'];
  const opt=(k,n,o,which,state,cost)=>`<div class="pkOpt ${state}"><b>${o.name}</b><small>${o.desc}</small>${state==='buy'?`<button class="btn" data-buy="${k}" data-w="${which}" ${meritFree()>=cost?'':'disabled'}>Learn · ${cost}</button>`:state==='own'?'<span class="pk">✓ CHOSEN</span>':''}</div>`;
  const card=k=>{const d=SQUAD_DEFS[k]||{name:'CAPTAIN',full:'Capt. Ella Rhodes',role:'Party defense captain',color:'#ffcf6a'},b=CREW_BIOS[k],P_=PERKS[k],lv=perkLevel(k);
    return`<div class="crew"><div class="crTop"><canvas width="96" height="96" data-k="${k}"></canvas><div><b style="color:${d.color}">${d.name}</b> · ${d.role}<br><span class="crFull">${d.full} · ${b.from} · age ${b.age}</span><br><i class="crQ">${b.quote}</i></div></div>
      <p class="crBio">${b.bio}</p>${CREW_TOOLS[k]?`<p class="crTools"><b>Field kit:</b> ${CREW_TOOLS[k]}</p>`:''}
      ${P_?`<div class="perks">${P_.map((p,n)=>{const own=n<lv,next=n===lv,w=perkPick(k,n);
        const sa=own?(w==='a'?'own':'off'):next?'buy':'lock',sb=own?(w==='b'?'own':'off'):next?'buy':'lock';
        return`<div class="pkTier ${own?'done':next?'next':'lock'}"><div class="pkLv">LEVEL ${n+1}${next?' · choose one':own?'':` · ${p.cost} merit`}</div><div class="pkPair">${opt(k,n,p,'a',sa,p.cost)}<span class="pkOr">or</span>${p.alt?opt(k,n,p.alt,'b',sb,p.cost):''}</div></div>`;}).join('')}</div>`:''}</div>`;};
  screen(`<div class="panel"><h2>CREW &amp; SKILLS</h2>
    <p>Merit to spend: <b style="color:#ffcf6a;font-size:20px">${meritFree()}</b> <small style="color:#7d8ea0">(earned ${meritEarned()}: stars, +1 per mission with no lives taken, +1 per 2 intel)</small></p>
    <p style="color:#9fb0c2;font-size:13px">Every level is a choice between two skills. You can refund and choose again at any time.</p>
    ${keys.map(card).join('')}
    <div class="row"><button class="btn big" id="crB">Back</button><button class="btn" id="crR">Refund all merit</button></div></div>`);
  OV.querySelectorAll('canvas[data-k]').forEach(cn=>drawPortrait(cn,cn.dataset.k,false));
  OV.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{ac();if(buyPerk(b.dataset.buy,b.dataset.w)){sfx('objective');toast('Skill learned!','#7fe06b');}showCrew(back);});
  btn('crB',back);btn('crR',()=>{resetPerks();toast('Merit refunded. Choose again.');showCrew(back);});
};
const CREW_TOOLS={hawk:'Knife, chokehold, carry bodies, whistle, <b>throwing knife</b> (silent, 5 tiles).',
  ghost:'Suppressed rifle, smoke, overwatch, <b>ricochet</b> (a shot off metal makes noise up to 12 tiles away).',
  sparks:'Noisemakers, demolition charges, <b>tripwire traps</b> (knock out the first guard who walks through).',
  drift:'Speargun, limpets, chokehold, swimming, <b>drag under</b> (pull a guard into the water; the body sinks out of sight).',
  veil:'Disguise, distraction, sedatives, <b>false orders</b> (send a rifleman away from his post for 30 seconds).',
  wren:'<b>Patch up</b>: heals a crew member by 1 HP (2 field kits).'};

/* ---------- 3 · NEW CREW ABILITIES ---------- */
Object.assign(ICON,{
  tknife:'M13 11l7-7v3l-5 5zM13 11l-3 3M10 14l-2.5 2.5M2.5 9H7M2 13h5M3.5 17H7',
  ping:'M18 3v18M3 19l15-9M18 10L6 4M20 8l1.6-1.6M20.4 10h2.1M20 12l1.6 1.6',
  trap:'M5 20V9M19 20V9M5 12l14 3M3 20h18M12 13.6V16M10.4 16a1.6 1.6 0 0 0 3.2 0z',
  drag:'M3 13c2-1.5 3 1.5 5 0s3 1.5 5 0 3 1.5 5 0 2 1.5 3 0M12 2v8M9 7l3 3 3-3M3 19c2-1.5 3 1.5 5 0s3 1.5 5 0 3 1.5 5 0 2 1.5 3 0',
  orders:'M6 3h9l4 4v14H6zM15 3v4h4M9 10h7M9 13h7M9 16h3M14 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  heal:'M4 8h16v12H4zM9 8V5h6v3M12 11v6M9 14h6'});
SKILLS.hawk.push({k:'tknife',label:'Throw',key:'G',target:'guard',count:'tknives'});
SKILLS.ghost.push({k:'ping',label:'Ricochet',key:'G',target:'ground'});
SKILLS.sparks.push({k:'trap',label:'Tripwire',key:'F',target:'ground',count:'traps'});
SKILLS.drift.push({k:'drag',label:'Drag under',key:'F',target:'guard'});
SKILLS.veil.push({k:'orders',label:'Orders',key:'G',target:'guard',count:'forged'});
SKILLS.wren.push({k:'heal',label:'Patch up',key:'Q',target:'crew',count:'kits'});
Object.assign(HINTS,{
  tknife:'Tap a guard within 5 tiles with a clear line: DEACON throws a knife (silent)',
  ping:'Tap the ground up to 12 tiles away in SOL\'s line of sight: the ricochet makes a noise there',
  trap:'Tap the ground: OTIS walks there and rigs a tripwire. The first guard to cross it is knocked out',
  drag:'Tap a guard standing by the water: TIDE swims up and pulls him under. The body sinks out of sight',
  orders:'Tap a rifleman: VELVET hands him forged orders and he leaves his post for 30 seconds',
  heal:'Tap a hurt crew member: NIA walks over and patches them up (+1 HP)'});
const TKNIFE_RANGE=5,PING_RANGE=12;
const dragReach=()=>perkOn('drift','cold')?2.5:1.5;
function waterNear(x,y,r){let best=null,bd=1e9;for(let ty=Math.floor(y-r-1);ty<=y+r+1;ty++)for(let tx=Math.floor(x-r-1);tx<=x+r+1;tx++){if(tileAt(tx,ty)!=='~')continue;
  const d=Math.hypot(tx+.5-x,ty+.5-y);if(d<=r+.5&&d<bd){bd=d;best={x:tx+.5,y:ty+.5};}}return best;}
function crewProblem(c,k,g){
  if(k==='tknife'){if(!g||g.dead)return'No target.';if(c.tknives<=0)return'No throwing knives left.';if(g.vip)return'We need this one ALIVE.';if(isUnreachable(g))return"Can't reach him with a knife.";
    if(Math.hypot(g.x-c.x,g.y-c.y)>TKNIFE_RANGE)return`Too far to throw (${TKNIFE_RANGE} tiles).`;if(!los(c.x,c.y,g.x,g.y))return'No clear throw from here.';}
  if(k==='drag'){if(!g||g.dead)return'No target.';if(g.fixed||g.rail)return"Can't reach him.";if(g.water&&!g.dog)return null;if(!waterNear(g.x,g.y,dragReach()))return'He has to be standing by the water.';}
  if(k==='orders'){if(!c.disguised)return'VELVET needs her disguise to hand out orders.';if(c.forged<=0)return'No forged orders left.';
    if(!g||g.dead||g.officer||g.dog||g.civ||g.vip||isUnreachable(g))return'Only riflemen take orders from a contractor.';if(g.state==='alert')return'Not while he\'s hunting.';}
  return null;
}
const UP_execOrder=execOrder;execOrder=function(c,o){
  if(!c||c.dead)return;
  switch(o.t){
    case'tknife':{const g=G.guards[o.g],why=crewProblem(c,'tknife',g);if(why){toast(why);return;}
      c.tknives--;c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.path=[];c.action=null;c.atkT=.35;
      RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:18,x2:g.x,y2:g.y,z2:g.z+16,t:.18,col:'rgba(230,230,230,.9)'});sfx('knife');killGuard(g,'knife');g.knifeIn=true;G.skill=null;refreshSkills();return;}
    case'ping':{const d=Math.hypot(o.x-c.x,o.y-c.y),free=perkOn('ghost','subsonic');
      if(d>PING_RANGE){toast(`Too far (${PING_RANGE} tiles).`);return;}if(!los(c.x,c.y,o.x,o.y)){toast('No line of sight to that spot.');return;}
      if(!free&&c.ammo<=0){toast('Out of ammo.');return;}if(!free)c.ammo--;
      c.facing=Math.atan2(o.y-c.y,o.x-c.x);c.path=[];c.action=null;c.atkT=.35;c.overwatch=false;
      RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:16,x2:o.x,y2:o.y,z2:6,t:.12,col:'rgba(200,240,255,.9)'});sfx('rifle',panOf(c.x,c.y));
      for(let i=0;i<6;i++)RS.parts.push({x:o.x,y:o.y,z:6,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:20+Math.random()*30,life:.4,max:.4,col:'#ffe9a0',size:2,grav:1});
      setTimeout(()=>{if(G&&!G.over){sfx('noise',panOf(o.x,o.y));makeNoise(o.x,o.y,4.5,'ping');}},120);G.skill=null;refreshSkills();return;}
    case'trap':if(c.traps<=0){toast('No tripwires left.');return;}if(!walkable(Math.floor(o.x),Math.floor(o.y))){toast('Rig it on open ground.');return;}
      c.action={t:'trap',x:o.x,y:o.y,cd:0};c.path=[];G.skill=null;refreshSkills();return;
    case'drag':{const g=G.guards[o.g],why=crewProblem(c,'drag',g);if(why){toast(why);return;}c.action={t:'drag',g:o.g,cd:0};c.path=[];G.skill=null;refreshSkills();return;}
    case'orders':{const g=G.guards[o.g],why=crewProblem(c,'orders',g);if(why){toast(why);return;}c.action={t:'orders',g:o.g,cd:0};c.path=[];G.skill=null;refreshSkills();return;}
    case'heal':{const t=G.squad[o.c];if(!t||!active(t)){toast('Tap a crew member.');return;}if(t.hp>=t.maxHp){toast(`${cmdName(t)} isn't hurt.`);return;}if(c.kits<=0){toast('No field kits left.');return;}
      c.action={t:'heal',c:o.c,cd:0,prog:0};c.path=[];G.skill=null;refreshSkills();return;}
  }
  UP_execOrder(c,o);
};
function sendAway(g,from){
  let best=null,bs=-1e9;
  for(let k=0;k<40;k++){const a=Math.random()*TAU,r=8+Math.random()*6,x=Math.floor(g.x+Math.cos(a)*r),y=Math.floor(g.y+Math.sin(a)*r);if(!walkable(x,y))continue;
    let s=Math.hypot(x-from.x,y-from.y);for(const c of G.squad)if(active(c))s+=Math.min(6,Math.hypot(x-c.x,y-c.y))*.4;
    const p=findPath(g.x,g.y,x+.5,y+.5);if(!p)continue;if(s>bs){bs=s;best={x:x+.5,y:y+.5};}}
  return best;
}
const UP_updateCommando=updateCommando;updateCommando=function(c,dt){
  const a=c.action;
  if(a&&!c.dead&&c.freed!==false){
    if(a.t==='trap'){a.cd-=dt;
      if(c.traps<=0)c.action=null;
      else if(Math.hypot(c.x-a.x,c.y-a.y)<.75){c.path=[];a.prog=(a.prog||0)+dt;c.atkT=.2;
        if(a.prog>=1.2){c.traps--;G.traps=G.traps||[];G.traps.push({x:a.x,y:a.y,arm:.6});c.action=null;sfx('plant');toast('Tripwire rigged.','#ffb24a');refreshSkills();}}
      else if(a.cd<=0){a.cd=2;a.prog=0;c.path=findPath(c.x,c.y,a.x,a.y,moveMode(c))||[];if(!c.path.length){toast("Can't get there.");c.action=null;}}}
    else if(a.t==='drag'){a.cd-=dt;const g=G.guards[a.g];
      if(!g||g.dead)c.action=null;
      else{const w=g.water?{x:g.x,y:g.y}:waterNear(g.x,g.y,dragReach());
        if(!w){toast('He stepped away from the water.');c.action=null;}
        else if(c.swim&&dist(c,g)<(g.water?1.2:dragReach()+.3)){c.path=[];c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.atkT=.5;
          killGuard(g,'choke');g.x=c.x;g.y=c.y;g.sunk=true;sfx('splash',panOf(c.x,c.y));
          RS.fx.push({type:'ripple',x:c.x,y:c.y,t:1.2,max:1.2});RS.fx.push({type:'text',x:c.x,y:c.y,z:30,text:'DRAGGED UNDER',t:1.3,max:1.3,col:'#5fe0d0'});c.action=null;}
        else if(a.cd<=0){a.cd=.5;c.path=findPath(c.x,c.y,w.x,w.y,'amph')||[];}}}
    else if(a.t==='orders'){a.cd-=dt;const g=G.guards[a.g];
      if(!g||g.dead||!c.disguised||g.state==='alert'){c.action=null;}
      else if(dist(c,g)<1.6){const to=sendAway(g,c);c.action=null;c.path=[];c.facing=Math.atan2(g.y-c.y,g.x-c.x);
        if(!to){toast('He has nowhere to go.');}
        else{c.forged--;g.sent={x:to.x,y:to.y,t:30,arrived:false};setState(g,'patrol');g.path=findPath(g.x,g.y,to.x,to.y)||[];
          cbark(c,['Orders from upstairs, sugar.','The boss wants you over there. Now.','Signed and stamped. Move along.']);bark(g,['Yes ma\'am.','Huh. Fine.','Nobody tells me nothing…']);
          sfx('ui');toast(`${cmdName(c)} sent him off his post for 30 seconds.`,'#e08fff');if(blownIfWitnessed(c)){}}
        refreshSkills();}
      else if(a.cd<=0){a.cd=.4;c.path=findPath(c.x,c.y,g.x,g.y)||[];}}
    else if(a.t==='heal'){a.cd-=dt;const t=G.squad[a.c];
      if(!t||!active(t)||t.hp>=t.maxHp||c.kits<=0)c.action=null;
      else if(dist(c,t)<1.1){c.path=[];a.prog+=dt;c.atkT=.2;c.facing=Math.atan2(t.y-c.y,t.x-c.x);
        if(a.prog>=1.6){c.kits--;t.hp++;c.action=null;sfx('pick');flashCard(t.id);toast(`NIA patched up ${cmdName(t)}: +1 HP`,'#3cd46a');
          RS.fx.push({type:'text',x:t.x,y:t.y,z:40,text:'+1 HP',t:1.2,max:1.2,col:'#3cd46a'});refreshSkills();}}
      else if(a.cd<=0){a.cd=.6;a.prog=0;c.path=findPath(c.x,c.y,t.x,t.y,moveMode(c))||[];}}
    else if(a.t==='sedate'&&c.key==='veil'&&perkOn('veil','dart')){const g=G.guards[a.g];
      if(g&&!g.dead&&c.sedate>0&&!isUnreachable(g)&&dist(c,g)<=2.5&&dist(c,g)>=1.1&&los(c.x,c.y,g.x,g.y)){
        c.sedate--;c.atkT=.4;c.facing=Math.atan2(g.y-c.y,g.x-c.x);RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:16,x2:g.x,y2:g.y,z2:g.z+16,t:.1,col:'rgba(224,143,255,.9)'});
        killGuard(g,'sedate');sfx('knife');c.path=[];c.action=null;if(c.disguised)blownIfWitnessed(c);refreshSkills();}}}
  UP_updateCommando(c,dt);
  if(c.key==='drift'&&active(c)&&perkOn('drift','reload'))for(const g of G.guards)if(g.dead&&g.spear&&g.carriedBy<0&&Math.hypot(g.x-c.x,g.y-c.y)<.8){g.spear=false;c.ammo++;sfx('pick');toast('Spear recovered.','#5fe0d0');refreshSkills();}
};
/* tap handling for crew-targeted skills (Nia) */
const UP_onTap=onTap;onTap=function(sx,sy,btn){
  const c=G&&G.squad?sel():null;
  if(btn!==2&&G.skill&&c&&!c.dead){const def=(SKILLS[c.key]||[]).find(q=>q.k===G.skill)||{};
    if(def.target==='crew'){const hit=pickAt(sx,sy);if(!(hit&&hit.kind==='cmd')){toast('Tap a crew member.');return;}issue(c,{t:G.skill,c:hit.o.id});G.skill=null;refreshSkills();return;}
    if(def.target==='guard'&&(G.skill==='tknife'||G.skill==='drag'||G.skill==='orders')&&!G.plan.on){const hit=pickAt(sx,sy);
      if(hit&&hit.kind==='guard'){const why=crewProblem(c,G.skill,hit.o);if(why){toast(why);return;}}}}
  return UP_onTap(sx,sy,btn);
};
const UP_contextActions=contextActions;contextActions=function(hit,c){
  const opts=UP_contextActions(hit,c);
  if(hit.kind==='guard'){const g=hit.o,add=(o)=>opts.splice(Math.max(0,opts.length-1),0,o);
    if(c.key==='hawk'&&c.tknives>0&&!g.vip&&!isUnreachable(g)&&c.carrying<0)add({icon:'tknife',label:`Throw ${c.tknives}`,cls:crewProblem(c,'tknife',g)?'bad':'',fn:()=>{const w=G.plan.on?null:crewProblem(c,'tknife',g);if(w){toast(w);return;}issue(c,{t:'tknife',g:g.idn});}});
    if(c.key==='drift'&&!g.fixed&&!g.rail&&(g.water||waterNear(g.x,g.y,dragReach())))add({icon:'drag',label:'Drag under',fn:()=>issue(c,{t:'drag',g:g.idn})});
    if(c.key==='veil'&&c.disguised&&c.forged>0&&!crewProblem(c,'orders',g))add({icon:'orders',label:`Orders ${c.forged}`,fn:()=>issue(c,{t:'orders',g:g.idn})});}
  return opts;
};
addEventListener('keydown',e=>{if(e.key!=='g'&&e.key!=='G')return;if(typeof UI==='undefined'||UI.mode!=='play'||!G||!G.squad)return;
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
  const c=sel();if(!c)return;const s=(SKILLS[c.key]||[]).find(q=>q.key==='G');if(s)useSkill(s.k);});
/* the original keyboard handler maps Q/E/F by position; keep F pointed at the F skill */
const UP_useSkill=useSkill;useSkill=function(k){const c=sel();
  if(c&&(k==='heal'||k==='tknife'||k==='ping'||k==='trap'||k==='drag'||k==='orders')){closeRing();if(G.skill===k){G.skill=null;refreshSkills();return;}
    if(k==='tknife'&&c.carrying>=0){toast('Drop the body first.');return;}G.skill=k;sfx('ui');refreshSkills();return;}
  return UP_useSkill(k);};

/* traps go off */
function updateTraps(dt){
  if(!G.traps||!G.traps.length)return;
  for(const t of G.traps){if(t.arm>0){t.arm-=dt;continue;}
    const hitG=G.guards.find(g=>!g.dead&&!g.fixed&&!g.water&&!g.rail&&!g.civ&&Math.hypot(g.x-t.x,g.y-t.y)<.7);
    if(!hitG)continue;t.done=true;const R=perkOn('sparks','flash')?2:0;
    for(const g of G.guards){if(g.dead||g.fixed||g.water||g.rail||g.civ)continue;const d=Math.hypot(g.x-t.x,g.y-t.y);if(g===hitG||d<=R){if(g.vip){killGuard(g,'subdue');}else killGuard(g,'choke');}}
    RS.flashes.push({x:t.x,y:t.y,z:10,t:.15});sfx('smoke',panOf(t.x,t.y));
    RS.fx.push({type:'text',x:t.x,y:t.y,z:40,text:R?'FLASH TRAP':'TRIPPED',t:1.3,max:1.3,col:'#ffb24a'});makeNoise(t.x,t.y,3,'noise');}
  G.traps=G.traps.filter(t=>!t.done);
}

/* ---------- 4 · SMARTER GUARDS ---------- */
/* a) seeing a comrade drop from a ranged shot: dive for cover, then radio it in */
const UP_killGuard=killGuard;killGuard=function(g,how){
  const how0=how;if(how==='rifle'&&perkOn('ghost','tranq')&&!g.dog)how='sedate';
  if(how==='harpoon')g.spear=true;
  UP_killGuard(g,how);
  if(G.demo||G.training||!g.dead)return;
  const ranged=how0==='rifle'||how0==='harpoon';
  let shooter=null;if(ranged||how0==='knife'){let bd=1e9;for(const c of G.squad){if(!active(c))continue;const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<bd){bd=d;shooter=c;}}}
  for(const o of G.guards){if(o===g||o.dead||o.civ||o.rail||o.distractT>0)continue;
    if(Math.hypot(o.x-g.x,o.y-g.y)>o.far||!coneCheck(o,g.x,g.y))continue;
    // witness!
    if(o.state!=='alert'){setState(o,'alert');}
    o.alertPos=shooter?{x:shooter.x,y:shooter.y}:{x:g.x,y:g.y};g.reported=true;
    if(!o.fixed&&!o.water&&shooter&&Math.hypot(shooter.x-g.x,shooter.y-g.y)>2.2){const cv=coverFrom(o,shooter.x,shooter.y);if(cv){o.path=findPath(o.x,o.y,cv.x,cv.y)||[];o.coverT=2.5;}}
    if(o.dog){raiseAlarm(g.x,g.y);bark(o,BARKS.dogAlert);continue;}
    if(!o.radioT&&G.alarm.t<=0){o.radioT=o.radioT0=o.officer?1.2:2.6;bark(o,['Man down! Man DOWN!','Sniper! Get down!','He just dropped! Radio it in!']);}
  }
};
function coverFrom(g,sx,sy){
  let best=null,bd=1e9;
  for(let ty=Math.floor(g.y-4);ty<=g.y+4;ty++)for(let tx=Math.floor(g.x-4);tx<=g.x+4;tx++){if(!walkable(tx,ty))continue;
    const x=tx+.5,y=ty+.5;if(los(sx,sy,x,y))continue;const d=Math.hypot(x-g.x,y-g.y);if(d<bd){bd=d;best={x,y};}}
  return best;
}
/* b) shared search memory: hunters don't all check the same hedge */
const UP_searchPoint=searchPoint;searchPoint=function(x,y,g){
  G.searched=(G.searched||[]).filter(s=>G.time-s.t<25);
  let p=null;for(let k=0;k<4;k++){const q=UP_searchPoint(x,y,g);if(!G.searched.some(s=>Math.hypot(s.x-q.x,s.y-q.y)<1.6)){p=q;break;}p=p||q;}
  G.searched.push({x:p.x,y:p.y,t:G.time});return p;
};
/* c) one guard checks a noise, a second covers him from a few steps back, the rest just look */
const UP_makeNoise=makeNoise;makeNoise=function(x,y,r,kind){
  if(kind==='noise'&&r===6&&perkOn('sparks','bigbang'))r=9;
  const k=kind==='ping'?'noise':kind;
  const before=new Set(G.guards.filter(g=>g.state==='suspicious').map(g=>g.idn));
  UP_makeNoise(x,y,r,k);
  if(k!=='noise'&&k!=='whistle')return;
  const fresh=G.guards.filter(g=>!g.dead&&g.state==='suspicious'&&!before.has(g.idn)&&!g.fixed&&!g.water&&!g.dog&&g.inv&&Math.hypot(g.inv.x-x,g.inv.y-y)<.01)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  fresh.forEach((g,i)=>{if(i===0)return;
    if(i===1){const d=Math.hypot(x-g.x,y-g.y);if(d>3.5){const f=(d-3)/d;let cx=g.x+(x-g.x)*f,cy=g.y+(y-g.y)*f;if(!walkable(Math.floor(cx),Math.floor(cy))){cx=g.x;cy=g.y;}g.inv={x:cx,y:cy};}g.covering=true;bark(g,['I got your back.','Go check it, I\'ll cover.']);}
    else{setState(g,'patrol');g.glance={a:Math.atan2(y-g.y,x-g.x),t:2.2};}});
};
/* d) guard brain additions: radio calls, cover, sent-away orders, glances, dogs following scent */
const UP_updateGuard=updateGuard;updateGuard=function(g,dt){
  if(g.dead){UP_updateGuard(g,dt);return;}
  // radio call in progress: kill or distract him before he finishes
  if(g.radioT>0){g.radioT-=dt;if(g.radioT<=0){g.radioT=0;if(G.alarm.t<=0){const p=g.alertPos||{x:g.x,y:g.y};raiseAlarm(p.x,p.y);toast('A guard radioed it in!','#ff7a5a');}}}
  // sent away by forged orders
  if(g.sent){const s=g.sent;
    if(g.state!=='patrol'||g.distractT>0){g.sent=null;}
    else{s.t-=dt;g.fireCd-=dt;g.trackCd-=dt;if(g.bark){g.bark.t-=dt;if(g.bark.t<=0)g.bark=null;}
      perceive(g,dt);if(g.dead||g.state!=='patrol'){g.sent=null;return;}
      const d=Math.hypot(s.x-g.x,s.y-g.y);let moved=0;
      if(d>.3){if(!g.path.length)g.path=findPath(g.x,g.y,s.x,s.y)||[];moved=moveAlong(g,GT(g).speed,dt);if(!g.path.length&&d>.3){g.x=s.x;g.y=s.y;}}
      else{if(!s.arrived){s.arrived=true;bark(g,['Nothing here… who signed this?','Okay, I\'m here. Now what?']);}g.facing+=Math.sin(G.time*.9+g.phase)*.8*dt;}
      g.moving=moved>0;if(g.moving)g.wph+=dt*8;
      if(s.t<=0){g.sent=null;g.path=[];bark(g,['Waste of time. Back to my post.']);}
      return;}}
  // taking cover after seeing a comrade shot
  if(g.coverT>0&&g.state==='alert'&&g.seen<0){g.coverT-=dt;g.fireCd-=dt;g.repath-=dt;if(g.bark){g.bark.t-=dt;if(g.bark.t<=0)g.bark=null;}
    perceive(g,dt);if(g.dead)return;
    if(g.seen<0){const moved=moveAlong(g,2.15*GT(g).speed,dt);g.moving=moved>0;if(g.moving)g.wph+=dt*13;
      if(g.alertPos)turn(g,Math.atan2(g.alertPos.y-g.y,g.alertPos.x-g.x),5,dt);if(g.coverT<=0)g.path=[];return;}
    g.coverT=0;}
  // a short look toward something (noise someone else is checking, or nerves after an alarm)
  if(g.glance&&g.glance.t>0&&g.state==='patrol'&&!g.fixed&&!g.water&&!g.rail){const gl=g.glance;gl.t-=dt;g.fireCd-=dt;if(g.bark){g.bark.t-=dt;if(g.bark.t<=0)g.bark=null;}
    perceive(g,dt);if(g.dead)return;if(g.state==='patrol'){g.moving=false;g.v=0;turn(g,gl.a,4,dt);return;}g.glance=null;}
  if(g.state==='patrol'&&!g.fixed&&!g.water&&!g.rail&&!g.dog&&!g.civ){g.glT=(g.glT==null?6+Math.random()*20:g.glT)-dt;
    if(g.glT<=0){g.glT=G.edge?7+Math.random()*7:22+Math.random()*25;g.glance={a:g.facing+PI*(Math.random()<.5?.8:-.8),t:G.edge?1.4:1};}}
  // dogs follow a fresh scent once they're curious
  if(g.dog&&g.state==='suspicious'){g.sniffT=(g.sniffT||0)-dt;if(g.sniffT<=0){g.sniffT=1;let best=null,bd=GT(g).smell*3;
    for(const c of G.squad){if(!active(c)||c.swim)continue;const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<bd){bd=d;best=c;}}
    if(best){g.inv={x:best.x,y:best.y};g.lookT=0;}}}
  const st=g.state;UP_updateGuard(g,dt);
  if(g.covering&&(g.state!=='suspicious'||st!=='suspicious'&&g.state!=='suspicious'))g.covering=false;
};
/* guards are a little sharper after an alarm, and Sol's ghillie wrap */
const UP_seesCmd=seesCmd;seesCmd=function(g,c,x,y){let v=UP_seesCmd(g,c,x,y);
  if(v&&c.key==='ghost'&&c.gait==='crouch'&&perkOn('ghost','ghillie')&&!g.dog){const px=x==null?c.x:x,py=y==null?c.y:y;if(Math.hypot(px-g.x,py-g.y)>3)v=0;}
  return v;};
/* Velvet's charm: shrug off the first blown cover */
const UP_blowDisguise=blowDisguise;blowDisguise=function(c,by){
  if(c&&c.disguised&&perkOn('veil','charm')&&!c.charmUsed){c.charmUsed=true;if(by){by.aw[c.id]=.3;bark(by,['…Oh. Sorry, ma\'am.','My mistake. Carry on.']);}
    cbark(c,['Honey, do I look like trouble?']);toast('VELVET talked her way out of it. That only works once.','#e08fff');return;}
  UP_blowDisguise(c,by);
};

/* ---------- 5 · per-mission kit + world hooks ---------- */
const UP_startMission=startMission;startMission=function(idx,diffKey){
  UP_startMission(idx,diffKey);G.traps=[];G.searched=[];
  const base={hawk:{tknives:1},sparks:{traps:2},veil:{forged:1},wren:{kits:2}};
  for(const c of G.squad){const b=base[c.key]||{};for(const k in b)c[k]=(c[k]||0)+b[k];}
  RS.cp=snapshot();
};
const UP_updateWorld=updateWorld;updateWorld=function(dt){
  UP_updateWorld(dt);
  if(!G||G.over)return;
  updateTraps(dt);separateCrew(dt);
};
const UP_immObjs=immObjs;immObjs=function(objs,v){
  UP_immObjs(objs,v);if(!G||G.demo)return;
  for(const t of G.traps||[])if(inView(v,t.x,t.y))objs.push({k:t.x+t.y-.3,d:c=>{const[px,py]=P(t.x,t.y);
    if(drawPropArt(c,'tripwire',px,py)){if(t.arm<=0&&Math.floor(NOW*2)%2){c.fillStyle='#ff3b2f';c.fillRect(px-1,py-26,2,2);}return;}
    c.strokeStyle=t.arm>0?'rgba(255,178,74,.5)':'rgba(255,178,74,.9)';c.lineWidth=1.2;c.beginPath();c.moveTo(px-10,py-2);c.lineTo(px+10,py+2);c.stroke();
    c.fillStyle='#3a2a1a';c.fillRect(px-11,py-6,3,6);c.fillRect(px+8,py-2,3,6);if(Math.floor(NOW*2)%2){c.fillStyle='#ff3b2f';c.fillRect(px-11,py-8,3,2);}}});
  for(const g of G.guards){if(g.dead||!inView(v,g.x,g.y))continue;
    if(g.radioT>0)objs.push({k:g.x+g.y+.05,d:c=>drawRadioMarker(c,g)});
    else if(g.sent)objs.push({k:g.x+g.y+.05,d:c=>{const[px,py]=P(g.x,g.y,64);drawPropArt(c,'orders_doc',px,py-4+Math.sin(NOW*3)*1.5);c.textAlign='center';label(c,`${Math.ceil(g.sent.t)}s`,px,py+10,'#e08fff',10);}});}
  for(const g of G.guards){if(!g.dead||g.carriedBy>=0||g.stashed||g.sunk||!inView(v,g.x,g.y))continue;
    if(g.knifeIn)objs.push({k:g.x+g.y+.02,d:c=>{const[px,py]=P(g.x+.25,g.y-.1);drawPropArt(c,'knife_stuck',px,py);}});
    if(g.spear)objs.push({k:g.x+g.y+.02,d:c=>{const[px,py]=P(g.x+.3,g.y+.2);drawPropArt(c,'spear',px,py);}});}
  for(const cm of G.squad)if(active(cm)&&cm.action&&cm.action.t==='heal'&&cm.action.prog>0)objs.push({k:cm.x+cm.y+.01,d:c=>{const[px,py]=P(cm.x+.35,cm.y+.15);drawPropArt(c,'medbag',px,py);}});
};

/* radio call marker: walkie-talkie with a countdown ring */
function drawRadioMarker(c,g){const[px,py]=P(g.x,g.y,96),k=Math.max(0,g.radioT/(g.radioT0||2.6)),pulse=.5+.5*Math.sin(NOW*14);
  c.save();c.translate(px,py);
  c.fillStyle='rgba(10,6,6,.78)';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();
  c.strokeStyle='rgba(255,90,70,.25)';c.lineWidth=3;c.beginPath();c.arc(0,0,13,0,TAU);c.stroke();
  c.strokeStyle='#ff5a46';c.beginPath();c.arc(0,0,13,-PI/2,-PI/2+TAU*k);c.stroke();
  if(!drawPropArt(c,'radio',0,2)){c.fillStyle='#d9d3c7';rr(c,-4,-5,8,12,2);c.fill();c.fillStyle='#2a2a2a';c.fillRect(-2.5,-2.5,5,3.2);
  c.strokeStyle='#d9d3c7';c.lineWidth=1.6;c.beginPath();c.moveTo(2.5,-5);c.lineTo(2.5,-10);c.stroke();}
  c.fillStyle=`rgba(255,70,50,${.5+.5*pulse})`;c.beginPath();c.arc(2.5,-10.5,1.8,0,TAU);c.fill();
  c.strokeStyle=`rgba(255,120,90,${.35+.5*pulse})`;c.lineWidth=1.3;c.beginPath();c.arc(5,-8,4,-PI/3,PI/6);c.stroke();c.beginPath();c.arc(5,-8,7,-PI/3,PI/6);c.stroke();
  c.restore();c.textAlign='center';label(c,'RADIOING',px,py-19,'#ff7a5a',9);}

/* ---------- 6 · ACTION POSES (painted sheets: throw / work / reach) ---------- */
const POSE_OF={knife:'throw',tknife:'throw',shoot:'throw',ping:'throw',noise:'throw',smoke:'throw',
  tie:'work',interact:'work',charge:'work',trap:'work',heal:'work',pickup:'work',uniform:'work',
  choke:'reach',sedate:'reach',distract:'reach',orders:'reach',drag:'reach',carry:'reach'};
const UP_animOf=animOf;animOf=function(u,isCmd){const a=UP_animOf(u,isCmd);
  if(isCmd&&a==='attack'&&u.pose){const set=ART.actors[u.key==='veil'&&u.disguised?'veil_uniform':u.key];if(set&&set[u.pose])return u.pose;}
  return a;};
const UP2_execOrder=execOrder;execOrder=function(c,o){if(c&&POSE_OF[o.t])c.pose=POSE_OF[o.t];UP2_execOrder(c,o);};
const UP2_updateCommando=updateCommando;updateCommando=function(c,dt){if(c.action&&POSE_OF[c.action.t])c.pose=POSE_OF[c.action.t];UP2_updateCommando(c,dt);};
