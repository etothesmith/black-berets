'use strict';
/* ============================================================
   WORLD — game state, guard AI, squad orders, objectives,
   story events, weather, rewind / save system.
   G is plain JSON data (ids, never object references), so the
   whole game can be snapshotted for rewind, saves and checkpoints.
   RS holds render-only things (particles, slow-mo, rays).
   ============================================================ */
const DIFFS={
  story:   {name:'Story',     detect:.5, acc:.35,hp:5,alarm:12,wake:120,desc:'For the story: guards are slow to notice you and miss a lot. 5 HP.'},
  recruit: {name:'Volunteer', detect:.7, acc:.55,hp:4,alarm:18,wake:75, desc:'Slower detection, weaker guard aim, 4 HP.'},
  veteran: {name:'Cadre',     detect:1,  acc:1,  hp:3,alarm:25,wake:50, desc:'The intended experience. Knocked-out guards wake after 50 seconds.'},
  commando:{name:'Panther',   detect:1.35,acc:1.3,hp:2,alarm:35,wake:35,desc:'Sharp-eyed guards, 2 HP, long alarms, guards wake fast.'}
};
const SQUAD_DEFS={
  hawk:  {name:'DEACON',full:'Marcus "Deacon" Hale',     role:'Infiltrator', color:'#7fe06b',uniform:'#2a2522',hat:'beret',hatColor:'#121212',skin:'#5e3d28',gunLen:10,
          desc:'Knife takedowns are silent. Carries bodies. Whistles to lure a guard over. Subdues VIPs alive.'},
  ghost: {name:'SOL',   full:'Solange "Sol" Baptiste',   role:'Marksman',    color:'#8fd2ff',uniform:'#33302c',hat:'afroberet',hatColor:'#121212',skin:'#7a4c32',gunLen:18,
          desc:'Scoped rifle with a suppressor (9 tiles, shoots through fences, sets off oil drums). Smoke grenades block sight.'},
  sparks:{name:'OTIS',  full:'Otis "Boom-Boom" Freeman', role:'Sapper',      color:'#ffb24a',uniform:'#3f4a5a',hat:'watch',hatColor:'#1d1d1d',skin:'#4a2f1f',gunLen:9,pack:'#8a5a2a',
          desc:'Noisemakers lure guards. Demolition charges destroy targets (6-second fuse).'},
  drift: {name:'TIDE',  full:'Isaiah "Tide" Grant',      role:'Combat diver',color:'#5fe0d0',uniform:'#1d2a2e',hat:'mask', hatColor:'#121c20',skin:'#5a3a26',gunLen:12,
          desc:'Swims rivers and harbors, hard to spot in the water. Silent speargun (6 tiles). Limpet mines sink ships.'},
  veil:  {name:'VELVET',full:'Lorraine "Velvet" Moreau', role:'Spy',         color:'#e08fff',uniform:'#4a1f3c',hat:'scarf',hatColor:'#c99a2e',skin:'#8a5a3a',gunLen:0,
          desc:'Disguised as a HALBERD contractor: riflemen ignore her, but supervisors and dogs see through it. Distracts guards and sedates them silently.'},
  wren:  {name:'NIA',   full:'Dr. Nia Rhodes',           role:'Party medic', color:'#ff9ab0',uniform:'#d9d3c7',hat:'afro', hatColor:'#1a1410',skin:'#6b4430',gunLen:0,
          desc:'Party doctor held by HALBERD. Once freed she moves like the rest of the crew, but she has only 2 HP and no weapon.'}
};
const QUIPS={hawk:['Ready.','On it.','Quiet as Sunday.','Amen.'],ghost:['Eyes on.','In position.','Say the word, baby.'],sparks:['Got the goods.','Let\'s make noise. Later.','Fuse is dry.','Smooth like Motown.'],
  drift:['Water\'s fine.','Going under.','Tide\'s coming in.'],wren:['Right behind you.','Get me home.','Mama is going to kill me.'],veil:['Honey, I\'m invisible.','Papers in order.','Let me talk to him.','Watch and learn.']};
const GUARD_TYPES={
  rifle:  {near:3.5,far:8,  fov:1.22,speed:1.4, look:'guard'},
  officer:{near:4,  far:9,  fov:1.3, speed:1.25,look:'officer',detect:1.3,officer:true},
  general:{near:4,  far:9,  fov:1.3, speed:1.1, look:'general',detect:1.3,officer:true},
  tower:  {near:4.5,far:11, fov:.8,  speed:0,   look:'guard',z:64,fixed:true},
  boat:   {near:4,  far:9.5,fov:.8,  speed:1.3, look:'guard',z:8,water:true},
  dog:    {near:2.5,far:5.5,fov:2.4, speed:1.7, look:'dog',dog:true,smell:2.2},
  train:  {near:3,  far:10, fov:.75, speed:2.6, look:'train',rail:true,z:14},
  civ:    {near:3,  far:7,  fov:1.3, speed:1.2, look:'scientist',civ:true}
};
const BARKS={
  sus:['Hm? What was that?',"Who's there?",'Something moved…'], noise:['What was that noise?','Came from over there…'],
  tracks:['Footprints… fresh ones.'], body:['Man down!',"He's not moving!"], alert:['CONTACT!','Over there!','Halberd, we got company!'],
  calm:['Must have been a cat.','Nothing. Back to my post.','Probably rats.'], officerAlert:['Sound the alarm! NOW!'], officerBody:['Man down! Lock it all down!'],
  dogSus:['*sniff sniff*','Grrr…'], dogAlert:['WOOF! WOOF!'], chat:['Badge? …Fine.','Long night, huh?','You new? Thought so.','Ha! Good one.'],
  vchat:['Long shift, sugar?','Got a light?','The boss wants a word…','You hear about the cook?']
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const SETTINGS=Object.assign({grain:true,voice:false,narrate:false,minimap:true,cbCones:false,diff:'veteran',cones:true,sound:true,music:true,haptics:true,danger:true,dialogue:true,tour:true},store.get('settings',{}));
const saveSettings=()=>store.set('settings',SETTINGS);

let G=null,MISSION=null,RS=null;
const W={};
function newRS(){return{rays:{},parts:[],flashes:[],fx:[],anim:{},shake:0,marker:null,hist:[],histT:0,cp:null,qs:null,rewinds:0,trainCatch:0,dirtyGfx:true,slowT:0,zoneT:0};}

function startMission(idx,diffKey){
  MISSION=MISSIONS[idx];const D=DIFFS[diffKey]||DIFFS.veteran;
  loadMap(MISSION.map);
  G={mi:idx,diff:diffKey,time:0,squad:[],guards:[],prints:[],noises:[],throws:[],smokes:[],charges:[],chains:[],items:[],tileChanges:[],
     obj:{},alarm:{t:0,x:0,y:0},sel:0,skill:null,plan:{on:false,orders:{}},stats:{kills:0,alarms:0,shots:0,silent:0,intel:0,chain:0,lethal:0,ko:0,ties:0,stash:0,vaults:0},
     tut:{step:0},failT:0,winT:0,over:false,reinforced:0,training:!!MISSION.training,said:{},streak:{n:0,t:0},
     wx:(MISSION.weather==='blizzard'||MISSION.weather==='storm')?{phase:'calm',t:14}:null,power:true,timer:null,crash:null};
  const to=MISSION.objectives.find(o=>o.type==='timer');if(to){const k={story:1.6,recruit:1.3,veteran:1,commando:.85}[diffKey]||1;G.timer={id:to.id,t:Math.round(to.t*k),total:Math.round(to.t*k)};}
  SMOKES=G.smokes;
  for(const s of MISSION.squad){const lo=(MISSION.loadout||{})[s.key]||{};
    G.squad.push({id:G.squad.length,key:s.key,x:s.x,y:s.y,hp:D.hp,maxHp:D.hp,gait:'walk',runOnce:false,path:[],facing:-PI/4,want:-PI/4,
      phase:0,moving:false,dead:false,carrying:-1,action:null,ammo:lo.ammo||0,smoke:lo.smoke||0,noise:lo.noise||0,charges:lo.charges||0,
      sedate:lo.sedate||0,disguised:!!lo.disguised,distract:-1,stepAcc:0,noiseAcc:0,atkT:0,wcd:0,bark:null,swim:false,
      npc:!!s.npc,freed:!s.npc});
    if(s.npc){const c=G.squad[G.squad.length-1];c.hp=c.maxHp=2;}else applyPerks(G.squad[G.squad.length-1]);}
  for(const d of MISSION.guards)addGuard(d);
  assignBuddies();
  for(const it of MISSION.items||[])G.items.push(Object.assign({},it,{taken:false}));
  for(const o of MISSION.objectives)G.obj[o.id]={done:false};
  RS=newRS();RS.cp=snapshot();
}
/* each foot guard watches over the nearest other foot guard and notices when he stops answering the radio */
function assignBuddies(){const ok=g=>!g.fixed&&!g.water&&!g.dog&&!g.civ&&!g.rail&&!g.vip;
  for(const g of G.guards){if(!ok(g))continue;let best=-1,bd=9;for(const o of G.guards){if(o===g||!ok(o))continue;const d=Math.hypot(o.x-g.x,o.y-g.y);if(d<bd){bd=d;best=o.idn;}}g.buddy=best;g.buddyT=0;}}
const BUDDY_DELAY={story:0,recruit:40,veteran:25,commando:15};
function addGuard(d){
  const T=GUARD_TYPES[d.type||'rifle'],p=d.route?d.route[0]:d.post;
  const g={idn:G.guards.length,tag:d.tag||'',type:d.type||'rifle',name:d.name||'',x:p[0],y:p[1],z:T.z||0,route:d.route||null,loop:!!d.loop,waits:d.waits||null,
    idx:1,dir:1,post:d.post||null,a1:d.a1||0,a2:d.a2||0,near:T.near,far:T.far,fov:T.fov,state:'patrol',path:[],wait:0,aw:G.squad.map(()=>0),
    fireCd:0,trackCd:0,repath:0,phase:Math.random()*TAU,dead:false,lookT:0,lookBase:0,inv:null,bodyT:-1,alertPos:null,seen:-1,focus:false,
    moving:false,wph:0,reported:false,carriedBy:-1,facing:0,atkT:0,bark:null,water:!!T.water,fixed:!!T.fixed,dog:!!T.dog,officer:!!T.officer,
    distractT:0,distractBy:-1,stripped:false,biteCd:0,rail:!!T.rail,civ:!!T.civ,vip:!!d.vip,ko:false};
  if(d.route&&d.route.length>1){const q=d.route[1];g.facing=Math.atan2(q[1]-p[1],q[0]-p[0]);}else g.facing=(g.a1+g.a2)/2;
  G.guards.push(g);return g;
}
const GT=g=>GUARD_TYPES[g.type];
const sel=()=>G.squad[G.sel];
const isUnreachable=g=>g.fixed||g.water||g.rail;
const active=c=>!c.dead&&c.freed!==false;
const moveMode=c=>c.key==='drift'?'amph':false;
const gMode=g=>g.rail?'rail':g.water;
const cmdName=c=>SQUAD_DEFS[c.key].name;

/* ---------- snapshots ---------- */
function snapshot(){return JSON.stringify(G);}
function restore(str){
  if(!str)return false;const s=JSON.parse(str);MISSION=MISSIONS[s.mi];
  loadMap(MISSION.map);for(const t of s.tileChanges)setTile(t.x,t.y,t.ch);
  G=s;G.plan={on:false,orders:{}};SMOKES=G.smokes;
  RS.parts=[];RS.flashes=[];RS.fx=[];RS.rays={};RS.anim={};RS.marker=null;RS.shake=0;RS.dirtyGfx=true;RS.trainCatch=0;RS.slowT=0;
  if(typeof onRestored==='function')onRestored();return true;
}
function rewind(sec=5){
  const target=G.time-sec;let i=RS.hist.length-1;while(i>0&&RS.hist[i].t>target)i--;
  const h=RS.hist[i];if(!h)return false;RS.hist.length=i;restore(h.s);RS.rewinds++;sfx('rewind');return true;
}
function quickSave(){RS.qs=snapshot();store.set('qs_'+MISSION.id,RS.qs);toast('Game saved','#8fd2ff');sfx('ui');}
function quickLoad(){const s=RS.qs||store.get('qs_'+MISSION.id,null);if(!s){toast('No save for this mission yet.');return false;}restore(typeof s==='string'?s:JSON.stringify(s));toast('Save loaded','#8fd2ff');return true;}
function checkpoint(){RS.cp=snapshot();}
W.raiseAlarm=(...a)=>raiseAlarm(...a);W.spawnReinforcement=f=>spawnReinforcement(f);W.toast=(...a)=>toast(...a);W.say=k=>say(k);

/* ---------- story / radio ---------- */
function say(key){
  if(G.said[key])return;let lines=MISSION.dialogue&&MISSION.dialogue[key];
  if(!lines&&typeof GLOBAL_LINES!=='undefined'&&GLOBAL_LINES[key]){const have=new Set(G.squad.filter(c=>!c.dead&&c.freed!==false).map(c=>c.key));have.add('overlord');
    const opts=GLOBAL_LINES[key].filter(set=>set.every(l=>have.has(l.who)));if(opts.length)lines=opts[Math.floor(Math.random()*opts.length)];}
  if(!lines)return;G.said[key]=1;
  if(typeof queueDialogue==='function')queueDialogue(lines);
}
function cbark(c,list){c.bark={text:pick(list),t:1.8};}

/* ---------- weather ---------- */
function wxFactor(g){let f=1;if(g.fixed&&G.power===false)f*=.5;if(!G.wx||G.wx.phase!=='gust')return f;return f*(g.fixed||g.water?.75:.55);}
const gFar=g=>g.far*wxFactor(g);
function updateWeather(dt){
  const w=G.wx;if(!w)return;w.t-=dt;
  if(w.t>0)return;
  if(w.phase==='calm'){w.phase='warn';w.t=3;toast(THEME()==='arctic'?'Blizzard gust incoming…':THEME()==='algiers'?'Sandstorm gust incoming…':'Downpour incoming…','#cfe6ff');}
  else if(w.phase==='warn'){w.phase='gust';w.t=7;say('gust');sfx('smoke');}
  else{w.phase='calm';w.t=18+Math.random()*7;}
}

/* ---------- senses ---------- */
function coneCheck(g,x,y,wide){
  const dx=x-g.x,dy=y-g.y,d=Math.hypot(dx,dy),far=gFar(g);
  if(d<.6&&!isUnreachable(g))return 2;if(d>far)return 0;
  const fov=wide?g.fov*1.5:g.fov;if(Math.abs(angDiff(Math.atan2(dy,dx),g.facing))>fov/2)return 0;
  if(!los(g.x,g.y,x,y))return 0;return d<=g.near?2:1;
}
/* Does guard g see commando c (optionally at a hypothetical spot x,y)? 0 none, 1 far, 2 near */
function seesCmd(g,c,x,y){
  if(x==null){x=c.x;y=c.y;}
  if(g.distractT>0||c.freed===false)return 0;
  const d=Math.hypot(x-g.x,y-g.y),swim=tileAtF(x,y)==='~';
  if(g.dog&&!swim&&d<GT(g).smell)return 2;                                   // dogs smell, cones or not
  const v=coneCheck(g,x,y,g.state==='alert');if(!v)return 0;
  if(c.key==='veil'&&c.disguised&&!g.dog&&!(g.officer&&d<=(perkOn('veil','friends')?2:g.near))&&!(c.moving&&(c.gait==='run'||c.runOnce)))return 0;
  const low=swim?!(g.fixed||g.water):(c.gait==='crouch'&&c.carrying<0);
  if(low&&!swim&&inBush(x,y)&&d>1.5)return 0;
  if(v===1&&low)return 0;return v;
}
function anyGuardSeesCmd(c,x,y){for(const g of G.guards)if(!g.dead&&seesCmd(g,c,x,y))return true;return false;}
const crouched=c=>c.gait==='crouch'&&c.carrying<0;
function bodyPos(b){return b.carriedBy>=0?G.squad[b.carriedBy]:b;}

function setState(g,s){g.state=s;g.path=[];g.lookT=0;g.repath=0;if(s!=='alert')g.sweep=0;}
/* search the hiding spots (hedges, cars, dumpsters) near the last known position first */
function searchPoint(x,y,g){const cands=[];for(let ty=Math.floor(y-4);ty<=y+4;ty++)for(let tx=Math.floor(x-4);tx<=x+4;tx++){if(!walkable(tx,ty))continue;
    let score=Math.random()*2;if(MAP.bush[ty*MAP.w+tx])score+=3;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=tileAt(tx+dx,ty+dy);if(t==='A'||t==='c')score+=1.5;}
    if(Math.hypot(tx+.5-g.x,ty+.5-g.y)<1.5)score-=3;cands.push({x:tx+.5,y:ty+.5,score});}
  cands.sort((a,b)=>b.score-a.score);return cands[0]||randomNear(x,y,3.5);}
function bark(g,list){g.bark={text:pick(list),t:2.4};if(g.dog&&list===BARKS.dogAlert)sfx('bark',panOf(g.x,g.y));}
function investigate(g,x,y,kind){
  if(g.dead||g.state==='alert'||g.state==='body'||g.distractT>0)return;
  if(g.fixed||g.water){g.inv={x,y};g.lookT=4;if(g.state!=='suspicious')bark(g,kind==='noise'?BARKS.noise:BARKS.sus);g.state='suspicious';return;}
  if(g.state!=='suspicious'){sfx('sus');bark(g,g.dog?BARKS.dogSus:kind==='noise'?BARKS.noise:kind==='tracks'?BARKS.tracks:BARKS.sus);}
  setState(g,'suspicious');g.inv={x,y};
}
function makeNoise(x,y,r,kind){
  for(const g of G.guards){if(g.dead)continue;const d=Math.hypot(g.x-x,g.y-y);if(d>r)continue;
    if(kind!=='boom'&&d>r*.55&&!los(g.x,g.y,x,y))continue;                     // walls muffle sound
    if(kind==='shot'||kind==='boom'){if(g.state!=='alert'){setState(g,'alert');g.distractT=0;}g.alertPos={x,y};continue;}
    investigate(g,x,y,'noise');}
  RS.fx.push({type:'ring',x,y,r,t:.6,max:.6});
}
function raiseAlarm(x,y,dur,all){
  if(G.demo)return;
  if(G.training){trainingCaught();return;}
  const D=DIFFS[G.diff],fresh=G.alarm.t<=0;
  if(fresh){G.stats.alarms++;sfx('alarm');vib([80,60,80]);say('alarm');}
  const off=G.guards.some(g=>!g.dead&&g.officer);
  G.alarm.t=Math.max(G.alarm.t,dur||D.alarm+(off?10:0));G.alarm.x=x;G.alarm.y=y;
  for(const g of G.guards){if(g.dead)continue;if(all||Math.hypot(g.x-x,g.y-y)<14){g.distractT=0;if(g.state!=='alert'){setState(g,'alert');if(Math.random()<.6)bark(g,g.dog?BARKS.dogAlert:g.officer?BARKS.officerAlert:BARKS.alert);}g.alertPos={x,y};}}
  for(const c of G.squad)if(c.distract>=0)c.distract=-1;
  if(fresh)spawnReinforcement(false);
}
function spawnReinforcement(force){
  const R=MISSION.reinforce;if(!R)return;if(!force&&G.reinforced>=R.max)return;G.reinforced++;
  const g=addGuard({post:[R.x,R.y],a1:R.a1??.3*PI,a2:R.a2??.9*PI,tag:'reinf',type:R.dog&&G.reinforced===2?'dog':'rifle'});setState(g,'alert');g.alertPos={x:G.alarm.x,y:G.alarm.y};
  if(!force){toast('Reinforcements are coming out!','#ff7a5a');say('reinf');}
}
function trainingCaught(){
  if(RS.trainCatch>0)return;RS.trainCatch=1.3;sfx('hurt');vib(120);
  toast('Spotted! Paint round. Back to the checkpoint…','#ffb24a');
}
function blowDisguise(c,by){
  if(!c.disguised)return;c.disguised=false;c.distract=-1;toast(`${cmdName(c)}'s disguise is blown!`,'#ff7a5a');sfx('sus');say('blown');
  if(by)by.aw[c.id]=1;refreshSkills();
}
function perceive(g,dt){
  const D=DIFFS[G.diff],T=GT(g);g.seen=-1;let best=1e9;if(G.demo)return;
  if(g.distractT>0)return;
  for(const c of G.squad){if(!active(c))continue;
    const v=seesCmd(g,c);
    if(v){const run=c.moving&&(c.gait==='run'||c.runOnce)?1.35:1;
      g.aw[c.id]=Math.min(1.25,g.aw[c.id]+dt*(v===2?2.1:.95)*(g.state==='alert'?4:1)*(c.carrying>=0?1.3:1)*run*D.detect*(T.detect||1)*(G.edge?1.2:1));
      if(g.aw[c.id]>=1){
        if(c.disguised&&(g.officer||g.dog))blowDisguise(c);
        if(g.state!=='alert'){if(G.training){trainingCaught();return;}
          setState(g,'alert');bark(g,g.dog?BARKS.dogAlert:g.officer?BARKS.officerAlert:BARKS.alert);raiseAlarm(c.x,c.y);
          toast(`${cmdName(c)} has been spotted!`,'#ff4a3a');vib(200);}
        const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<best){best=d;g.seen=c.id;}}
      else if(g.aw[c.id]>.35){if(g.state==='patrol')investigate(g,c.x,c.y,'sus');if(g.state==='suspicious'){g.inv={x:c.x,y:c.y};if(!g.fixed&&!g.water)g.lookT=0;}}}
    else g.aw[c.id]=Math.max(0,g.aw[c.id]-dt*.4);}
  if(g.seen>=0){const c=G.squad[g.seen];G.alarm.t=Math.max(G.alarm.t,DIFFS[G.diff].alarm);G.alarm.x=c.x;G.alarm.y=c.y;
    let px=c.x,py=c.y;if(c.moving&&c.path.length){const q=c.path[Math.min(1,c.path.length-1)];const d=Math.hypot(q.x-c.x,q.y-c.y)||1;px+=(q.x-c.x)/d*2;py+=(q.y-c.y)/d*2;if(!walkable(Math.floor(px),Math.floor(py))){px=c.x;py=c.y;}}
    for(const o of G.guards)if(!o.dead&&o.state==='alert'&&Math.hypot(o.x-c.x,o.y-c.y)<16)o.alertPos={x:px,y:py};}
  if(g.state!=='alert'&&g.state!=='body'){
    for(const b of G.guards){if(!b.dead||b.reported||b===g)continue;const p=bodyPos(b);
      if(b.stashed||(b.carriedBy<0&&b.tied&&b.reportedTie))continue;
      if(b.carriedBy<0&&inBush(p.x,p.y)&&Math.hypot(p.x-g.x,p.y-g.y)>1.2)continue;
      if(b.carriedBy<0&&tileAtF(p.x,p.y)==='~'&&Math.hypot(p.x-g.x,p.y-g.y)>2)continue;   // sunk bodies
      if(coneCheck(g,p.x,p.y)>0){
        if(g.fixed||g.water||g.officer||g.dog){b.reported=true;bark(g,g.dog?BARKS.dogAlert:g.officer?BARKS.officerBody:BARKS.body);toast('A body was found!','#ffd24a');raiseAlarm(p.x,p.y);say('body');}
        else{setState(g,'body');g.bodyT=b.idn;bark(g,BARKS.body);sfx('sus');}
        break;}}}
  if(g.state==='patrol'&&g.trackCd<=0&&!g.fixed&&!g.water){
    const r=g.dog?4:g.near;
    for(const p of G.prints){if(p.t>(g.dog?25:20)||p.seen.includes(g.idn))continue;if(Math.hypot(p.x-g.x,p.y-g.y)>r)continue;
      if(g.dog||coneCheck(g,p.x,p.y)===2){p.seen.push(g.idn);investigate(g,p.x,p.y,'tracks');g.trackCd=g.dog?2:6;break;}}}
}
function tryFire(g,c){
  if(G.training||g.civ)return;
  if(g.rail)return;
  if(g.dog){if(g.biteCd>0)return;if(Math.hypot(c.x-g.x,c.y-g.y)<1.1){g.biteCd=1.2;g.atkT=.3;sfx('hurt');hurt(c,1);}return;}
  if(g.fireCd>0)return;g.fireCd=.9+Math.random()*.35;g.atkT=.3;const d=Math.hypot(c.x-g.x,c.y-g.y);
  RS.flashes.push({x:g.x+Math.cos(g.facing)*.4,y:g.y+Math.sin(g.facing)*.4,z:g.z+20,t:.12});sfx('guardShot',panOf(g.x,g.y));
  RS.fx.push({type:'tracer',x1:g.x,y1:g.y,z1:g.z+20,x2:c.x,y2:c.y,z2:14,t:.08});
  makeNoise(g.x,g.y,10,'shot');
  const acc=(d<6?.55:.35)*DIFFS[G.diff].acc*(crouched(c)||c.swim?.8:1);
  if(Math.random()<acc)hurt(c,1);
}
function hurt(c,dmg){
  c.hp=Math.max(0,c.hp-dmg);sfx('hurt');vib(150);
  for(let i=0;i<8;i++)RS.parts.push({x:c.x,y:c.y,z:16,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:Math.random()*40,life:.6,max:.6,col:'#8a1010',size:2,grav:1});
  flashCard(c.id);if(c.disguised)blowDisguise(c);
  if(c.hp<=0){c.dead=true;c.path=[];c.action=null;c.deadT=0;if(c.carrying>=0){G.guards[c.carrying].carriedBy=-1;c.carrying=-1;}
    toast(`${cmdName(c)} is down. Mission failed.`,'#ff4a3a');G.failT=1.8;sfx('fail');}
  else{toast(`${cmdName(c)} hit! ${c.hp} HP left`,'#ff7a5a');if(c.hp===1)say('lowhp');}
}
function killGuard(g,how){
  if(g.vip&&how!=='sedate'&&how!=='subdue'){g.dead=true;g.state='dead';g.path=[];toast(`${g.name||'The target'} is dead. We needed them alive. Mission failed.`,'#ff4a3a');G.failT=1.8;sfx('fail');return;}
  if(how==='sedate'||how==='subdue'||how==='choke'){g.ko=true;G.stats.ko++;
    if(!g.vip&&!g.dog)g.wakeT=DIFFS[G.diff].wake*(how==='sedate'?1.5:1)*(how==='choke'&&perkOn('hawk','grip')?2:1);}
  else if(!g.dog)G.stats.lethal++;
  g.dead=true;g.state='dead';g.path=[];g.seen=-1;g.bark=null;g.distractT=0;G.stats.kills++;
  for(const c of G.squad)if(c.distract===g.idn)c.distract=-1;
  if(how!=='sedate'&&how!=='boom'&&how!=='choke'&&how!=='subdue')for(let i=0;i<10;i++)RS.parts.push({x:g.x,y:g.y,z:g.z+16,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:Math.random()*40,life:.6,max:.6,col:'#7a0d0d',size:2,grav:1});
  if(how&&how!=='boom'){G.stats.silent++;
    const s=G.streak;s.n=s.t>0?s.n+1:1;s.t=8;
    RS.slowT=.45;RS.fx.push({type:'text',x:g.x,y:g.y,z:g.z+50,text:s.n>1?`SILENT ×${s.n}`:how==='sedate'?'SEDATED':how==='subdue'?'SUBDUED':how==='choke'?'KNOCKED OUT':'SILENT TAKEDOWN',t:1.4,max:1.4,col:s.n>1?'#ffcf6a':'#e8eef5'});
    if(s.n>G.stats.chain)G.stats.chain=s.n;if(s.n===3)say('streak3');}
  say(how==='choke'||how==='sedate'?'choke':'kill');
}

/* ---------- guard brain ---------- */
function advanceRoute(g){
  if(g.loop)g.idx=(g.idx+1)%g.route.length;
  else{if(g.idx+g.dir<0||g.idx+g.dir>=g.route.length)g.dir=-g.dir;g.idx+=g.dir;}
  g.wait=g.waits?g.waits[g.idx]||1.5:g.dog?.6+Math.random():1.4+Math.random()*1.2;
}
function updateGuard(g,dt){
  if(g.dead)return;
  g.fireCd-=dt;g.trackCd-=dt;g.repath-=dt;g.atkT-=dt;g.biteCd-=dt;if(g.bark){g.bark.t-=dt;if(g.bark.t<=0)g.bark=null;}
  if(g.distractT>0){const v=G.squad[g.distractBy];g.distractT-=dt;g.moving=false;
    if(!v||v.dead||!v.disguised||Math.hypot(v.x-g.x,v.y-g.y)>2.6||g.distractT<=0){g.distractT=0;if(v&&v.distract===g.idn)v.distract=-1;bark(g,['Back to work.','Enough chatter.']);}
    else{turn(g,Math.atan2(v.y-g.y,v.x-g.x),4,dt);if(!g.bark&&Math.random()<dt*.5)bark(g,BARKS.chat);return;}}
  perceive(g,dt);if(g.dead)return;
  if(g.buddy>=0&&g.state==='patrol'&&BUDDY_DELAY[G.diff]&&!G.training){const b=G.guards[g.buddy];
    if(b&&b.dead&&!b.reported&&!b.buddyMissed){g.buddyT+=dt;if(g.buddyT>BUDDY_DELAY[G.diff]){b.buddyMissed=true;
      const nm=['Ramirez','Kowalski','Briggs Jr.','Dutch','Hollis','Pike'][b.idn%6];bark(g,[`${nm}, check in… ${nm}?`,`${nm}'s not answering the radio.`]);
      const p=b.route?b.route[0]:b.post;investigate(g,b.stashed?p[0]:b.x,b.stashed?p[1]:b.y,'sus');g.lookT=0;toast('A guard noticed his partner stopped answering the radio.','#ffd24a');say('buddy');}}}
  const T=GT(g),spd=(g.state==='alert'?(g.dog?2.2:2.15):g.state==='body'?1.6:g.state==='suspicious'?(g.dog?1.6:1.3):1)*T.speed;
  let moved=0;
  if(g.rail&&g.state!=='patrol'){setState(g,'patrol');}
  if(g.civ&&g.state==='alert'&&g.seen>=0){g.path=[];g.moving=false;turn(g,Math.atan2(G.squad[g.seen].y-g.y,G.squad[g.seen].x-g.x),6,dt);return;}
  if(g.fixed||(g.water&&g.state!=='patrol')){
    if(g.state==='alert'){if(g.seen>=0){const c=G.squad[g.seen];turn(g,Math.atan2(c.y-g.y,c.x-g.x),6,dt);tryFire(g,c);}
      else if(g.alertPos)turn(g,Math.atan2(g.alertPos.y-g.y,g.alertPos.x-g.x)+Math.sin(G.time*1.5)*.5,3,dt);
      if(G.alarm.t<=0){setState(g,'patrol');bark(g,BARKS.calm);}}
    else if(g.state==='suspicious'){g.lookT-=dt;turn(g,Math.atan2(g.inv.y-g.y,g.inv.x-g.x),3,dt);if(g.lookT<=0){setState(g,'patrol');}}
    else if(!g.water){const mid=(g.a1+g.a2)/2,amp=(g.a2-g.a1)/2;turn(g,mid+amp*Math.sin(G.time*.35+g.phase),1.2,dt);}
    g.moving=false;return;}
  switch(g.state){
    case'patrol':{
      if(g.route){
        if(g.wait>0){g.wait-=dt;g.facing+=Math.sin(G.time*1.3+g.phase)*.7*dt;}
        else{if(!g.path.length){const wp=g.route[g.idx];
            if(Math.hypot(wp[0]-g.x,wp[1]-g.y)<.15)advanceRoute(g);
            else{g.path=findPath(g.x,g.y,wp[0],wp[1],gMode(g))||[];if(!g.path.length){g.x=wp[0];g.y=wp[1];}}}
          moved=moveAlong(g,spd,dt);}}
      else{const dp=Math.hypot(g.x-g.post[0],g.y-g.post[1]);
        if(dp>.2){if(!g.path.length){g.path=findPath(g.x,g.y,g.post[0],g.post[1])||[];if(!g.path.length){g.x=g.post[0];g.y=g.post[1];}}moved=moveAlong(g,spd,dt);}
        else{const mid=(g.a1+g.a2)/2,amp=(g.a2-g.a1)/2;turn(g,mid+amp*Math.sin(G.time*.45+g.phase),1.5,dt);}}
      break;}
    case'suspicious':case'body':{
      const b=g.state==='body'?G.guards[g.bodyT]:null,tgt=b?bodyPos(b):g.inv;
      const d=Math.hypot(tgt.x-g.x,tgt.y-g.y);
      if(g.lookT>0){g.lookT-=dt;g.facing=g.lookBase+Math.sin((4-g.lookT)*1.7)*1.2;if(g.lookT<=0){setState(g,'patrol');bark(g,g.dog?['*huff*']:BARKS.calm);}}
      else if(d<(b?1.2:.6)){
        if(b){b.reported=true;toast('A guard found a body!','#ffd24a');setState(g,'alert');raiseAlarm(tgt.x,tgt.y);say('body');}
        else{g.lookT=g.dog?2.5:4;g.lookBase=g.facing;g.path=[];}}
      else{if(!g.path.length||g.repath<=0){g.path=findPath(g.x,g.y,tgt.x,tgt.y)||[];g.repath=1;if(!g.path.length){g.lookT=4;g.lookBase=g.facing;}}
        moved=moveAlong(g,spd,dt);}
      break;}
    case'alert':{
      if(g.seen>=0){const c=G.squad[g.seen];turn(g,Math.atan2(c.y-g.y,c.x-g.x),8,dt);
        if(g.dog){if(Math.hypot(c.x-g.x,c.y-g.y)>.9){if(!g.path.length||g.repath<=0){g.path=findPath(g.x,g.y,c.x,c.y)||[];g.repath=.4;}moved=moveAlong(g,spd*1.6,dt);}else g.path=[];}
        else g.path=[];
        tryFire(g,c);}
      else{const p=g.alertPos||{x:G.alarm.x,y:G.alarm.y};
        // flank: each hunter approaches the last known position from its own side, then sweeps nearby cover
        const fa=(g.idn*2.399)%TAU,fr=g.dog?0:1.6,tx=p.x+Math.cos(fa)*fr,ty=p.y+Math.sin(fa)*fr;
        if(!g.path.length||g.repath<=0){g.repath=1.2;
          if(Math.hypot(tx-g.x,ty-g.y)<1.3||g.sweep>0){g.sweep=(g.sweep||0)+1;const r=searchPoint(p.x,p.y,g);g.path=findPath(g.x,g.y,r.x,r.y)||[];
            if(!g.bark&&Math.random()<.25)bark(g,['Check behind the cars!','Spread out!','He went this way…','Watch the hedges!']);}
          else g.path=findPath(g.x,g.y,tx,ty)||findPath(g.x,g.y,p.x,p.y)||[];}
        moved=moveAlong(g,spd,dt);}
      if(G.alarm.t<=0){setState(g,'patrol');g.sweep=0;bark(g,g.dog?['*whine*']:BARKS.calm);}
      break;}
  }
  g.moving=moved>0;if(g.moving)g.wph+=dt*(g.state==='alert'?13:8);
}

/* ---------- movement ---------- */
function turn(u,target,rate,dt){const d=angDiff(target,u.facing);const m=rate*dt;u.facing+=Math.abs(d)<m?d:Math.sign(d)*m;}
function moveAlong(u,spd,dt){
  if(!u.path||!u.path.length)return 0;let left=spd*dt,total=0;
  while(left>0&&u.path.length){const p=u.path[0],dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy);
    if(d<1e-4){u.path.shift();continue;}u.want=Math.atan2(dy,dx);
    if(d<=left){u.x=p.x;u.y=p.y;u.path.shift();left-=d;total+=d;}else{u.x+=dx/d*left;u.y+=dy/d*left;total+=left;left=0;}}
  turn(u,u.want,9,dt);return total;
}

/* ---------- orders (real time, or queued in Plan Mode) ---------- */
function issue(c,o){
  if(!c||c.dead)return;
  if(G.plan.on){G.plan.orders[c.id]=o;sfx('ui');planChanged();return;}
  execOrder(c,o);
}
function execOrder(c,o){
  if(c.dead)return;
  if(c.distract>=0&&o.t!=='drop'){const g=G.guards[c.distract];if(g)g.distractT=0;c.distract=-1;}
  if(c.vault)return;if(o.t!=='overwatch'&&o.t!=='shoot'&&o.t!=='shootDrum'&&o.t!=='smoke')c.overwatch=false;
  switch(o.t){
    case'move':{c.action=null;const p=findPath(c.x,c.y,o.x,o.y,moveMode(c));
      if(p&&p.length){c.path=p;c.runOnce=!!o.run;const e=p[p.length-1];RS.marker={x:e.x,y:e.y,t:.9,color:SQUAD_DEFS[c.key].color};}
      else toast("Can't get there.");break;}
    case'knife':if(c.carrying>=0){toast('Drop the body first.');return;}c.action={t:'knife',g:o.g,cd:0};break;
    case'choke':if(c.carrying>=0){toast('Drop the body first.');return;}c.action={t:'choke',g:o.g,cd:0};break;
    case'tie':c.action={t:'tie',g:o.g,cd:0,prog:0};break;
    case'vault':c.action={t:'vault',fx:o.fx,fy:o.fy,cd:0};break;
    case'overwatch':c.overwatch=!c.overwatch;c.owCd=.4;c.path=[];c.action=null;toast(c.overwatch?`${cmdName(c)} on OVERWATCH: she fires at any guard who spots the crew.`:'Overwatch off.','#8fd2ff');if(c.overwatch)say('overwatch');break;
    case'carry':c.action={t:'carry',g:o.g,cd:0};break;
    case'drop':dropBody(c);break;
    case'shoot':shoot(c,G.guards[o.g]);break;
    case'shootDrum':shootDrum(c,o.x,o.y);break;
    case'noise':case'smoke':throwItem(c,o.x,o.y,o.t);break;
    case'whistle':whistle(c);break;
    case'charge':c.action={t:'charge',oi:o.oi,cd:0};c.path=[];break;
    case'pickup':c.action={t:'pickup',item:o.item,cd:0};c.path=[];break;
    case'distract':c.action={t:'distract',g:o.g,cd:0};c.path=[];break;
    case'sedate':c.action={t:'sedate',g:o.g,cd:0};c.path=[];break;
    case'uniform':c.action={t:'uniform',g:o.g,cd:0};c.path=[];break;
    case'interact':c.action={t:'interact',oi:o.oi,cd:0,prog:0};c.path=[];break;
  }
  refreshSkills();
}
function planGo(){
  const ords=G.plan.orders;G.plan={on:false,orders:{}};
  for(const id in ords)execOrder(G.squad[id],ords[id]);
  sfx('go');planChanged();
}
const weaponRange=c=>c.key==='drift'?6:(perkOn('ghost','barrel')?11:9);
function shotProblem(c,g){
  if(!g||g.dead)return'No target.';if(g.vip)return'We need this one ALIVE. Sedate or subdue (knife).';if(g.rail)return'Armored cab: the driver is behind steel.';if(c.ammo<=0)return c.key==='drift'?'Out of spears.':'Out of ammo.';
  if(Math.hypot(g.x-c.x,g.y-c.y)>weaponRange(c))return`Out of range (${weaponRange(c)} tiles).`;
  if(!los(c.x,c.y,g.x,g.y))return'No clear shot from here.';return null;
}
function shoot(c,g){
  const why=shotProblem(c,g);if(why){toast(why);return;}
  c.ammo--;G.stats.shots++;c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.path=[];c.action=null;c.atkT=.35;
  const harp=c.key==='drift';
  RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:crouched(c)||c.swim?8:20,x2:g.x,y2:g.y,z2:g.z+18,t:harp?.25:.12,col:harp?'rgba(200,255,240,.9)':'rgba(200,240,255,.9)'});
  if(!harp)RS.flashes.push({x:c.x,y:c.y,z:16,t:.06});sfx(harp?'pick':'rifle',panOf(c.x,c.y));killGuard(g,harp?'harpoon':'rifle');G.skill=null;
}
function shootDrum(c,x,y){
  const tx=Math.floor(x),ty=Math.floor(y);if(tileAt(tx,ty)!=='o'){toast('Tap the fuel drums.');return;}
  if(c.key!=='ghost'){toast('Only SOL\'s rifle can reach that.');return;}
  if(c.ammo<=0){toast('Out of ammo.');return;}
  if(Math.hypot(tx+.5-c.x,ty+.5-c.y)>weaponRange(c)){toast(`Out of range (${weaponRange(c)} tiles).`);return;}
  if(!los(c.x,c.y,tx+.5,ty+.5)){toast('No clear shot from here.');return;}
  c.ammo--;G.stats.shots++;c.facing=Math.atan2(ty+.5-c.y,tx+.5-c.x);c.atkT=.35;c.path=[];
  RS.fx.push({type:'tracer',x1:c.x,y1:c.y,z1:16,x2:tx+.5,y2:ty+.5,z2:10,t:.12,col:'rgba(200,240,255,.9)'});sfx('rifle');
  G.chains.push({x:tx,y:ty,t:.15});G.skill=null;
}
function throwItem(c,x,y,kind){
  const have=kind==='noise'?c.noise:c.smoke;if(have<=0){toast(kind==='noise'?'No noisemakers left.':'No smoke left.');return;}
  const d=Math.hypot(x-c.x,y-c.y);if(d>7){toast('Too far (7 tiles max).');return;}
  if(!walkable(Math.floor(x),Math.floor(y))&&!inBush(x,y)){toast('Throw it onto open ground.');return;}
  if(kind==='noise')c.noise--;else c.smoke--;c.facing=Math.atan2(y-c.y,x-c.x);c.path=[];c.atkT=.4;
  G.throws.push({sx:c.x,sy:c.y,tx:x,ty:y,t:0,kind});sfx('pick');G.skill=null;
}
function whistle(c){
  if(c.wcd>0){toast('Catch your breath first.');return;}c.wcd=3;c.atkT=.3;sfx('whistle',panOf(c.x,c.y));makeNoise(c.x,c.y,5,'whistle');G.skill=null;
}
function stashSpot(x,y){const tx=Math.floor(x),ty=Math.floor(y);let best=null;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const t=tileAt(tx+dx,ty+dy);
  if((t==='c'||t==='A')&&Math.hypot(tx+dx+.5-x,ty+dy+.5-y)<1.35)best={t,x:tx+dx,y:ty+dy};}return best;}
function dropBody(c){if(c.carrying<0)return;const b=G.guards[c.carrying];b.carriedBy=-1;b.x=c.x;b.y=c.y;c.carrying=-1;sfx('pick');
  const sp=!b.vip&&stashSpot(c.x,c.y);
  if(sp){b.stashed=true;b.stashTile=[sp.x,sp.y];G.stats.stash++;toast(sp.t==='A'?'Stuffed in a car trunk. Nobody will find him.':'Stashed in the container. Nobody will find him.','#8fd2ff');say('stash');
    RS.fx.push({type:'text',x:c.x,y:c.y,z:40,text:'STASHED',t:1.2,max:1.2,col:'#8fd2ff'});}
  else if(tileAtF(b.x,b.y)==='~')toast('The body slips under the dark water.','#8fd2ff');refreshSkills();}
function wakeGuard(g){
  g.dead=false;g.ko=false;g.wakeT=0;g.reported=true;g.aw=G.squad.map(()=>0);g.seen=-1;
  if(g.stashed){g.stashed=false;const t=g.stashTile||[Math.floor(g.x),Math.floor(g.y)],n=nearestWalkable(t[0],t[1],null,null,false);if(n){g.x=n.x+.5;g.y=n.y+.5;}}
  if(tileAtF(g.x,g.y)==='~'||!walkable(Math.floor(g.x),Math.floor(g.y))){const n=nearestWalkable(Math.floor(g.x),Math.floor(g.y),null,null,false);if(n){g.x=n.x+.5;g.y=n.y+.5;}}
  bark(g,['Ugh… my head…','Somebody jumped me! INTRUDERS!','Who hit me?! Sound the alarm!']);setState(g,'alert');g.alertPos={x:g.x,y:g.y};
  raiseAlarm(g.x,g.y);toast('A knocked-out guard woke up! Tie them up next time.','#ffd24a');say('wake');RS.fx.push({type:'text',x:g.x,y:g.y,z:50,text:'WOKE UP!',t:1.4,max:1.4,col:'#ffd24a'});}
function updateKO(dt){for(const g of G.guards){if(!g.dead||!g.ko||g.tied||!g.wakeT||g.carriedBy>=0)continue;g.wakeT-=dt;if(g.wakeT<=0&&!G.over)wakeGuard(g);}}
function explode(x,y,big){
  sfx('explosion');RS.shake=big?1:.7;vib([60,40,200]);RS.flashes.push({x,y,z:30,t:.6,big:true});
  for(let i=0;i<70;i++){const a=Math.random()*TAU,s=Math.random()*4;RS.parts.push({x,y,z:10,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:40+Math.random()*120,life:1+Math.random(),max:2,col:i%3?'#ff9a2a':'#ffd36a',size:3+Math.random()*3,grav:1,glow:true});}
  for(let i=0;i<40;i++)RS.parts.push({x:x+(Math.random()-.5),y:y+(Math.random()-.5),z:20,vx:(Math.random()-.5)*.6,vy:(Math.random()-.5)*.6,vz:20+Math.random()*30,life:3,max:3,col:'#2a2a2e',size:8+Math.random()*8,grav:0,smoke:true});
  for(const g of G.guards)if(!g.dead&&Math.hypot(g.x-x,g.y-y)<2.5)killGuard(g,'boom');
  for(const c of G.squad)if(!c.dead&&Math.hypot(c.x-x,c.y-y)<2.5)hurt(c,99);
  // chain reactions: drums within reach go up a moment later
  for(let ty=Math.floor(y-3);ty<=y+3;ty++)for(let tx=Math.floor(x-3);tx<=x+3;tx++)if(tileAt(tx,ty)==='o'&&Math.hypot(tx+.5-x,ty+.5-y)<2.6&&!G.chains.some(q=>q.x===tx&&q.y===ty))G.chains.push({x:tx,y:ty,t:.25+Math.random()*.2});
  for(const o of MISSION.objectives){if(o.type!=='destroy'||G.obj[o.id].done)continue;
    if(Math.hypot(o.x-x,o.y-y)<2.6){
      for(let ty=Math.floor(o.y-2);ty<=o.y+2;ty++)for(let tx=Math.floor(o.x-2);tx<=o.x+2;tx++){const t=tileAt(tx,ty);
        if((t==='U'||t==='R'||t==='M'||t==='P')||(t==='o'&&Math.hypot(tx+.5-o.x,ty+.5-o.y)<1.6)){setTile(tx,ty,'x');G.tileChanges.push({x:tx,y:ty,ch:'x'});}}
      if(o.collapse)for(let ty=0;ty<MAP.h;ty++)for(let tx=0;tx<MAP.w;tx++)if(tileAt(tx,ty)==='j'&&Math.hypot(tx+.5-o.x,ty+.5-o.y)<4){setTile(tx,ty,'v');G.tileChanges.push({x:tx,y:ty,ch:'v'});}
      RS.dirtyGfx=true;completeObjective(o);}}
  RS.dirtyGfx=true;
  if(!G.training&&!G.over){if(big)raiseAlarm(x,y,DIFFS[G.diff].alarm+15,true);else{makeNoise(x,y,14,'boom');raiseAlarm(x,y);}}
}
function detonateDrum(tx,ty){
  if(tileAt(tx,ty)!=='o')return;setTile(tx,ty,'x');G.tileChanges.push({x:tx,y:ty,ch:'x'});G.stats.chain2=(G.stats.chain2||0)+1;
  RS.fx.push({type:'text',x:tx+.5,y:ty+.5,z:60,text:'KA-BOOM!',t:1.2,max:1.2,col:'#ffb24a'});explode(tx+.5,ty+.5,false);
}

/* ---------- squad update ---------- */
const GAIT_SPEED={walk:2.6,run:4.2,crouch:1.35};
function blownIfWitnessed(c){
  for(const g of G.guards){if(g.dead||g.distractT>0)continue;const v=coneCheck(g,c.x,c.y);if(v===2||(v===1&&!crouched(c))){blowDisguise(c,g);return true;}}
  return false;
}
function takeItem(c,it){
  it.taken=true;it.by=c.id;sfx('pick');
  if(it.kind==='intel'){G.stats.intel++;const dos=store.get('dossier',{});dos[it.id]=1;store.set('dossier',dos);toast(`Intel found: ${it.label}`,'#ffe9a0');say('intel');
    RS.fx.push({type:'text',x:it.x,y:it.y,z:40,text:'INTEL +1',t:1.4,max:1.4,col:'#ffe9a0'});}
  else if(it.kind==='medkit'){const t=c.hp<c.maxHp?c:G.squad.filter(active).sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0]||c;t.hp=Math.min(t.maxHp,t.hp+1);
    RS.fx.push({type:'text',x:it.x,y:it.y,z:40,text:'+1 HP',t:1.2,max:1.2,col:'#3cd46a'});toast(`Field dressing: ${cmdName(t)} +1 HP`,'#3cd46a');flashCard(t.id);}
  else if(it.kind==='ammo'){const t=(c.key==='ghost'||c.key==='drift')?c:G.squad.find(q=>active(q)&&(q.key==='ghost'||q.key==='drift'));
    if(t){t.ammo+=2;toast(`Ammo: ${cmdName(t)} +2`,'#8fd2ff');RS.fx.push({type:'text',x:it.x,y:it.y,z:40,text:'+2 AMMO',t:1.2,max:1.2,col:'#8fd2ff'});}refreshSkills();}
  else toast(`${it.label} taken!`,'#7fe06b');
}
function updateCommando(c,dt){
  if(c.dead){c.deadT=(c.deadT||0)+dt;return;}
  if(c.freed===false)return;
  c.atkT-=dt;c.wcd-=dt;if(c.bark){c.bark.t-=dt;if(c.bark.t<=0)c.bark=null;}
  c.swim=tileAtF(c.x,c.y)==='~';
  const a=c.action,mm=moveMode(c);
  if(a){a.cd-=dt;
    if(a.t==='knife'){const g=G.guards[a.g];
      if(!g||g.dead)c.action=null;
      else if(isUnreachable(g)){toast("Can't reach him.");c.action=null;}
      else if(dist(c,g)<1.1){c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.atkT=.35;killGuard(g,g.vip?'subdue':'knife');sfx('knife');c.path=[];c.action=null;}
      else if(a.cd<=0){a.cd=.25;c.path=findPath(c.x,c.y,g.x,g.y,mm)||[];}}
    else if(a.t==='choke'){const g=G.guards[a.g];
      if(!g||g.dead)c.action=null;
      else if(isUnreachable(g)){toast("Can't reach him.");c.action=null;}
      else if(dist(c,g)<1.1){c.facing=Math.atan2(g.y-c.y,g.x-c.x);c.atkT=.5;killGuard(g,g.vip?'subdue':'choke');sfx('knife');c.path=[];c.action=null;}
      else if(a.cd<=0){a.cd=.25;c.path=findPath(c.x,c.y,g.x,g.y,mm)||[];}}
    else if(a.t==='tie'){const b=G.guards[a.g];
      if(!b||!b.dead||!b.ko||b.tied||b.carriedBy>=0)c.action=null;
      else if(dist(c,b)<1.15){c.path=[];a.prog+=dt;c.atkT=.2;const need=(c.key==='hawk'&&perkOn('hawk','grip'))?.6:1.4;
        if(a.prog>=need){b.tied=true;b.wakeT=0;G.stats.ties++;c.action=null;sfx('pick');say('tie');RS.fx.push({type:'text',x:b.x,y:b.y,z:30,text:'TIED UP',t:1.2,max:1.2,col:'#e8eef5'});}}
      else if(a.cd<=0){a.cd=1;a.prog=0;c.path=findPath(c.x,c.y,b.x,b.y,mm)||[];}}
    else if(a.t==='vault'){const fx=a.fx,fy=a.fy,cx=fx+.5,cy=fy+.5;
      if(!c.vault&&Math.hypot(c.x-cx,c.y-cy)<1.25){let dx=cx-c.x,dy=cy-c.y;if(Math.abs(dx)>Math.abs(dy)){dx=Math.sign(dx);dy=0;}else{dy=Math.sign(dy);dx=0;}
        const tx=fx+dx,ty=fy+dy;if(!walkable(tx,ty)){toast('No room on the other side.');c.action=null;}
        else{c.vault={sx:c.x,sy:c.y,tx:tx+.5,ty:ty+.5,t:0};c.path=[];c.gait='walk';G.stats.vaults++;makeNoise(c.x,c.y,2.2,'step');sfx('pick');}}
      else if(!c.vault&&a.cd<=0){a.cd=1;let best=null,bd=1e9;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(walkable(fx+dx,fy+dy)){const p=findPath(c.x,c.y,fx+dx+.5,fy+dy+.5,mm);if(p){const L=p.length;if(L<bd){bd=L;best=p;}}}
        if(best)c.path=best;else{toast("Can't get to that fence.");c.action=null;}}}
    else if(a.t==='carry'){const b=G.guards[a.g];
      if(!b||b.carriedBy>=0)c.action=null;
      else if(dist(c,b)<1.1){c.carrying=b.idn;b.carriedBy=c.id;if(c.gait==='crouch')c.gait='walk';c.path=[];c.action=null;sfx('pick');toast('Body picked up. Hide it, then tap Drop.');refreshSkills();}
      else if(a.cd<=0){a.cd=2;c.path=findPath(c.x,c.y,b.x,b.y,mm)||[];}}
    else if(a.t==='charge'){const o=MISSION.objectives.find(q=>q.id===a.oi);
      if(!o||G.obj[o.id].done||c.charges<=0)c.action=null;
      else if(Math.hypot(c.x-o.x,c.y-o.y)<1.7){const fuse=c.key==='sparks'&&perkOn('sparks','fuse')?4:6;G.charges.push({x:c.x,y:c.y,t:fuse,blink:0});c.charges--;c.action=null;c.path=[];c.atkT=.4;sfx('plant');vib(40);toast(c.key==='drift'?`Limpet mine set! ${fuse} seconds. Swim clear!`:`Charge set! ${fuse} seconds. Get clear!`,'#ffb24a');refreshSkills();}
      else if(a.cd<=0){a.cd=3;c.path=findPath(c.x,c.y,o.x,o.y,mm)||[];}}
    else if(a.t==='pickup'){const it=G.items.find(i=>i.id===a.item);
      if(!it||it.taken)c.action=null;
      else if(Math.hypot(c.x-it.x,c.y-it.y)<.9){c.action=null;c.path=[];takeItem(c,it);}
      else if(a.cd<=0){a.cd=3;c.path=findPath(c.x,c.y,it.x,it.y,mm)||[];}}
    else if(a.t==='distract'){const g=G.guards[a.g];
      if(!g||g.dead||!c.disguised){if(!c.disguised)toast(`${cmdName(c)} needs a disguise to chat them up.`);c.action=null;}
      else if(g.officer||g.dog){toast(g.dog?'Dogs don\'t do small talk.':'Supervisors see straight through her.');c.action=null;}
      else if(dist(c,g)<1.6){g.distractT=perkOn('veil','tongue')?20:12;g.distractBy=c.id;c.distract=g.idn;c.path=[];c.action=null;c.facing=Math.atan2(g.y-c.y,g.x-c.x);
        if(g.state==='suspicious')setState(g,'patrol');cbark(c,BARKS.vchat);bark(g,BARKS.chat);sfx('ui');toast(`${cmdName(c)} is keeping him busy. Don't move her!`,'#e08fff');}
      else if(a.cd<=0){a.cd=.4;c.path=findPath(c.x,c.y,g.x,g.y)||[];}}
    else if(a.t==='sedate'){const g=G.guards[a.g];
      if(!g||g.dead||c.sedate<=0)c.action=null;
      else if(isUnreachable(g)){toast("Can't reach him.");c.action=null;}
      else if(dist(c,g)<1.1){c.sedate--;c.atkT=.4;killGuard(g,'sedate');sfx('knife');c.path=[];c.action=null;if(c.disguised)blownIfWitnessed(c);refreshSkills();}
      else if(a.cd<=0){a.cd=.25;c.path=findPath(c.x,c.y,g.x,g.y)||[];}}
    else if(a.t==='interact'){const o=MISSION.objectives.find(q=>q.id===a.oi);
      if(!o||G.obj[o.id].done)c.action=null;
      else if(Math.hypot(c.x-o.x,c.y-o.y)<1.45){c.path=[];a.prog=(a.prog||0)+dt;c.atkT=.2;c.facing=Math.atan2(o.y-c.y,o.x-c.x);
        if(Math.random()<dt*3)sfx('beep');
        if(a.prog>=(o.dur||3)){c.action=null;completeObjective(o);}}
      else if(a.cd<=0){a.cd=3;a.prog=0;c.path=findPath(c.x,c.y,o.x,o.y,mm)||[];}}
    else if(a.t==='uniform'){const b=G.guards[a.g];
      if(!b||!b.dead||b.stripped||b.carriedBy>=0||b.dog||b.water||b.fixed){toast('No usable uniform there.');c.action=null;}
      else if(dist(c,b)<1.1){b.stripped=true;c.disguised=true;c.action=null;c.path=[];sfx('pick');toast(`${cmdName(c)} is in uniform again.`,'#e08fff');refreshSkills();}
      else if(a.cd<=0){a.cd=2;c.path=findPath(c.x,c.y,b.x,b.y)||[];}}}
  if(c.distract>=0&&c.path.length){const g=G.guards[c.distract];if(g)g.distractT=0;c.distract=-1;}
  if(c.vault){const v=c.vault;v.t+=dt/1.1;const k=Math.min(1,v.t);c.x=v.sx+(v.tx-v.sx)*k;c.y=v.sy+(v.ty-v.sy)*k;c.z=Math.sin(k*PI)*22;c.facing=Math.atan2(v.ty-v.sy,v.tx-v.sx);c.moving=true;c.phase+=dt*9;
    if(k>=1){c.vault=null;c.z=0;c.action=null;c.moving=false;}return;}
  if(c.overwatch){c.owCd-=dt;if(c.ammo<=0){c.overwatch=false;toast('Overwatch off: out of ammo.');}
    else if(c.owCd<=0&&!c.path.length){c.owCd=.25;const R=weaponRange(c);let tgt=null,bd=1e9;
      for(const g of G.guards){if(g.dead||g.vip||g.rail||g.civ)continue;const hot=g.state==='alert'||Math.max(...g.aw)>.55;if(!hot)continue;const d=Math.hypot(g.x-c.x,g.y-c.y);
        if(d<=R&&d<bd&&los(c.x,c.y,g.x,g.y)){bd=d;tgt=g;}}
      if(tgt){shoot(c,tgt);c.owCd=perkOn('ghost','eye')?.7:1.4;RS.fx.push({type:'text',x:c.x,y:c.y,z:56,text:'OVERWATCH',t:1,max:1,col:'#8fd2ff'});}}}
  const running=(c.gait==='run'||c.runOnce)&&c.carrying<0;
  let spd=c.carrying>=0?1.6:running?GAIT_SPEED.run:GAIT_SPEED[c.gait]||2.6;
  if(c.action&&(c.action.t==='knife'||c.action.t==='sedate')&&c.gait==='crouch')spd=2.3;
  if(c.swim)spd=Math.min(spd,2.3)*(c.key==='drift'&&perkOn('drift','lungs')?1.35:1);
  const moved=moveAlong(c,spd,dt);c.moving=moved>0;
  if(!c.path.length)c.runOnce=false;
  if(c.moving){c.phase+=dt*(running?14:c.gait==='crouch'&&c.carrying<0?7:10);c.stepAcc+=moved;
    if(c.stepAcc>.42){c.stepAcc=0;const t=tileAtF(c.x,c.y);if((t==='.'||t==='i')&&THEME()==='arctic')G.prints.push({x:c.x,y:c.y,a:c.facing,t:0,seen:[],side:G.prints.length%2?1:-1});
      if(c.swim&&Math.random()<.6)RS.fx.push({type:'ripple',x:c.x,y:c.y,t:1,max:1});}
    if(running&&!c.swim){c.noiseAcc+=moved;if(c.noiseAcc>.6){c.noiseAcc=0;makeNoise(c.x,c.y,c.key==='hawk'&&perkOn('hawk','quiet')?1.6:3.2,'step');}}}
  if(c.carrying>=0){const b=G.guards[c.carrying];b.x=c.x;b.y=c.y;}
  for(const it of G.items)if(!it.taken&&Math.hypot(c.x-it.x,c.y-it.y)<.6)takeItem(c,it);
}

/* ---------- objectives ---------- */
function objDef(id){return MISSION.objectives.find(o=>o.id===id);}
function completeObjective(o){
  if(G.obj[o.id].done)return;G.obj[o.id].done=true;sfx('objective');
  if(o.type!=='extract')toast('✓ '+o.text,'#7fe06b');
  if(o.effect==='power'){G.power=false;RS.dirtyGfx=true;toast('Power cut! Lamps and searchlights are dark.','#8fd2ff');makeNoise(o.x,o.y,12,'noise');
    for(const g of G.guards)if(!g.dead&&Math.hypot(g.x-o.x,g.y-o.y)<12&&!g.fixed)bark(g,['Who cut the lights?!','Generator\'s down!']);}
  if(o.effect==='free'){const c=G.squad.find(q=>q.npc);if(c){c.freed=true;cbark(c,['About time!','You came for me!']);buildCards();}
    if(o.door){setTile(o.door[0],o.door[1],'k');G.tileChanges.push({x:o.door[0],y:o.door[1],ch:'k'});RS.dirtyGfx=true;}}
  const h=MISSION.onDone&&MISSION.onDone[o.id];if(h)h(W);
  say('obj_'+o.id);
  if(o.type!=='extract')setTimeout(()=>{if(G&&!G.over&&G.failT<=0)checkpoint();},50);
  hudDirty();
}
function checkObjectives(dt){
  for(const o of MISSION.objectives){const st=G.obj[o.id];if(st.done)continue;
    if(o.type==='kill'){const g=G.guards.find(q=>q.tag===o.tag);if(g&&g.dead)completeObjective(o);}
    else if(o.type==='pickup'){const it=G.items.find(i=>i.id===o.item);if(it&&it.taken)completeObjective(o);}
    else if(o.type==='capture'){const g=G.guards.find(q=>q.tag===o.tag);if(g&&g.dead&&g.ko){const p=bodyPos(g);if(tileAtF(p.x,p.y)===o.tile)completeObjective(o);}}
    else if(o.type==='extract'){
      const ready=(o.needs||[]).every(id=>G.obj[id].done),alive=G.squad.filter(c=>!c.dead);
      if(ready)say('extract');
      if(ready&&alive.length&&alive.length===G.squad.length&&alive.every(c=>c.freed!==false&&tileAtF(c.x,c.y)===o.tile)){G.winT+=dt;if(G.winT>.6){completeObjective(o);endMission(true);}}
      else G.winT=0;}}
}
function checkZones(){
  for(const z of MISSION.zones||[]){if(G.said['zone_'+z.id])continue;
    if(G.squad.some(c=>!c.dead&&(!z.who||c.key===z.who)&&Math.hypot(c.x-z.x,c.y-z.y)<z.r))say('zone_'+z.id);}
}

/* ---------- main tick ---------- */
function updateWorld(dt){
  G.time+=dt;
  RS.histT-=dt;if(RS.histT<=0){RS.histT=1;RS.hist.push({t:G.time,s:snapshot()});if(RS.hist.length>16)RS.hist.shift();}
  if(RS.trainCatch>0){RS.trainCatch-=dt;if(RS.trainCatch<=0){restore(RS.cp);RS.hist=[];}return;}
  if(G.time<.1)say('start');
  updateWeather(dt);
  if(G.streak.t>0)G.streak.t-=dt;
  for(const c of G.squad)updateCommando(c,dt);
  for(const g of G.guards)if(!g.dead)RS.rays[g.idn]=null;
  for(const g of G.guards)updateGuard(g,dt);
  updateKO(dt);
  for(const g of G.guards)if(g.rail&&g.moving)for(const c of G.squad)if(active(c)&&Math.hypot(c.x-g.x,c.y-g.y)<.8){toast(`${cmdName(c)} was hit by the train!`,'#ff4a3a');hurt(c,99);}
  if(G.alarm.t>0&&!G.guards.some(g=>!g.dead&&g.seen>=0)){G.alarm.t-=dt;if(G.alarm.t<=0){G.alarm.t=0;G.edge=true;toast('The alarm is over, but HALBERD is on edge now: guards spot you faster.','#8fd2ff');say('calm');}}
  for(const p of G.prints)p.t+=dt;if(G.prints.length&&G.prints[0].t>25)G.prints=G.prints.filter(p=>p.t<25);if(G.prints.length>300)G.prints.splice(0,G.prints.length-300);
  for(const t of G.throws){t.t+=dt/.6;if(t.t>=1){t.done=true;
      if(t.kind==='noise'){G.noises.push({x:t.tx,y:t.ty,t:3.5,b:0});makeNoise(t.tx,t.ty,6,'noise');}
      else{G.smokes.push({x:t.tx,y:t.ty,r:.4,t:9});sfx('smoke');makeNoise(t.tx,t.ty,2.5,'noise');}}}
  if(G.throws.some(t=>t.done))G.throws=G.throws.filter(t=>!t.done);
  for(const n of G.noises){n.t-=dt;n.b-=dt;if(n.b<=0){n.b=.5;sfx('noise',panOf(n.x,n.y));}}if(G.noises.some(n=>n.t<=0))G.noises=G.noises.filter(n=>n.t>0);
  for(const s of G.smokes){s.t-=dt;s.r=s.t>7.5?Math.min(1.9,s.r+dt*2.5):s.t<1.5?Math.max(.1,s.r-dt*1.2):s.r;
    if(Math.random()<dt*14)RS.parts.push({x:s.x+(Math.random()-.5)*s.r*1.6,y:s.y+(Math.random()-.5)*s.r*1.6,z:4,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3,vz:6+Math.random()*8,life:2.2,max:2.2,col:'#c9d0d8',size:10+Math.random()*10,grav:0,smoke:true,soft:true});}
  if(G.smokes.some(s=>s.t<=0))G.smokes=G.smokes.filter(s=>s.t>0);SMOKES=G.smokes;
  for(const ch of G.charges){ch.t-=dt;ch.blink-=dt;if(ch.blink<=0){ch.blink=ch.t<2?.15:.5;sfx('beep');}if(ch.t<=0){ch.done=true;explode(ch.x,ch.y,true);}}
  if(G.charges.some(c=>c.done))G.charges=G.charges.filter(c=>!c.done);
  for(const q of G.chains){q.t-=dt;if(q.t<=0){q.done=true;detonateDrum(q.x,q.y);}}
  if(G.chains.some(q=>q.done))G.chains=G.chains.filter(q=>!q.done);
  if(G.timer&&!G.obj[G.timer.id].done){const to=objDef(G.timer.id);
    if([].concat(to.until).every(id=>G.obj[id].done)){completeObjective(to);if(to.crash)G.crash={t:to.crash.delay||12,run:0};}
    else{G.timer.t-=dt;if(G.timer.t<=30&&!G.said.timer30)say('timer30');if(G.timer.t<=0){G.timer.t=0;toast(to.fail,'#ff4a3a');G.failT=2;sfx('fail');G.timer=null;}}}
  if(G.crash){const cr=G.crash,to=objDef(MISSION.objectives.find(o=>o.type==='timer').id).crash;
    if(cr.t>0){cr.t-=dt;if(cr.t<=0){say('crash');sfx('train');}}
    else if(cr.run<1){cr.run=Math.min(1,cr.run+dt/to.dur);if(cr.run>=1){explode(to.x2,to.y,false);RS.fx.push({type:'text',x:to.x2,y:to.y,z:80,text:'DERAILED!',t:2.2,max:2.2,col:'#ffb24a'});G.crash.done=true;}}}
  if(G.failT>0){G.failT-=dt;if(G.failT<=0)endMission(false);}
  checkObjectives(dt);
  RS.zoneT-=dt;if(RS.zoneT<=0){RS.zoneT=.5;checkZones();}
  if(MISSION.tutorial&&!G.over){const st=MISSION.tutorial[G.tut.step];
    if(st&&st.check(G)){G.tut.step++;sfx('objective');checkpoint();const nx=MISSION.tutorial[G.tut.step];if(nx&&nx.tip)setTimeout(()=>toast(nx.tip,'#8fd2ff'),1200);hudDirty();}}
}
function computeStars(){
  if(MISSION.training)return{stars:[true],labels:['Training complete']};
  return{stars:[true,G.stats.alarms===0,G.time<=MISSION.par],labels:['Mission complete','No alarms raised',`Under ${Math.floor(MISSION.par/60)}:${String(MISSION.par%60).padStart(2,'0')}`]};
}
function rankTitle(){
  const s=G.stats;if(s.alarms===0&&s.lethal===0)return['PANTHER','No alarms, no lives taken. They never knew you were there.'];
  if(s.alarms===0)return['SHADOW','Not a single alarm.'];if(s.lethal===0)return['PEACEKEEPER','Nobody died tonight.'];if(s.alarms<=2)return['CADRE','A few close calls.'];return['LOUD','The whole block heard you.'];
}
