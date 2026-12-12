/* Black Berets: COMMUNITY STANDING (0-100, starts at 50, kept between missions).
   How you treat the block decides how the block treats you.
   70+  TRUSTED   neighbors warn you about guards coming your way and send the police the wrong way
   55+  FRIENDLY  neighbors misdirect the search (heat cools faster near them)
   40-54 WARY    neighbors mind their own business
   <40  SUSPICIOUS some neighbors run to the nearest guard and point you out. Get to them first and they back off.
   Goes up: missions without killing, knockouts and ties instead of killing, keeping heat low, the contact's favors.
   Goes down: killing in front of neighbors, letting the heat hit four or five stars. */
const standing=()=>Math.max(0,Math.min(100,store.get('standing',50)));
function standingTier(v=standing()){return v>=70?{n:'TRUSTED',c:'#7fe06b'}:v>=55?{n:'FRIENDLY',c:'#a8e07f'}:v>=40?{n:'WARY',c:'#e8d8a0'}:{n:'SUSPICIOUS',c:'#ff8a5a'};}
function standingAdd(n,why){if(!n)return;const v=standing(),nv=Math.max(0,Math.min(100,v+n));store.set('standing',nv);if(G)G.standDelta=(G.standDelta||0)+n;
  if(why)toast(`Community ${n>0?'+':''}${n}: ${why}`,n>0?'#7fe06b':'#ff8a5a');}
function standingCool(){if(!G||!G.civs)return 1;const v=standing();if(v<55)return 1;const H=G.heat;
  return G.civs.some(c=>c.st!=='flee'&&Math.hypot(c.x-H.x,c.y-H.y)<H.r+3)?(v>=70?1.6:1.3):1;}
/* neighbors: tips by standing, warn, misdirect, snitch */
const ST_spawnCivs=spawnCivs;spawnCivs=function(){ST_spawnCivs();if(!G.civs)return;const v=standing(),R=seeded(MISSION.id+'st');
  for(const[ci,c]of G.civs.entries()){c.look='civ'+(1+ci%3);c.tipper=!MISSION.hub&&R()<Math.min(.9,.15+v/100);c.snitch=v<40&&R()<(40-v)/40*.7;c.cd=0;}
  if(MISSION.dist&&!MISSION.hub){const M=MISSION.dist,R2=seeded(MISSION.id+'contact');for(let t=0;t<300;t++){const x=M.w+1+Math.floor(R2()*(M.W-M.w-3)),y=2+Math.floor(R2()*(M.h-4));
      if(!walkable(x,y)||MAP.bush[y*MAP.w+x])continue;G.civs.push({x:x+.5,y:y+.5,path:[],st:'stay',wait:999,f:PI/2,coat:'#1a1a1a',hat:true,tall:1.05,ph:0,contact:true,tipped:false,bark:null,cd:0});break;}}};
const ST_updateCivs=updateCivs;updateCivs=function(dt){
  // the contact stays put and doesn't get the generic tip logic
  const keep=G.civs?G.civs.filter(c=>c.contact):[];for(const c of keep)c.tipped=true;
  ST_updateCivs(dt);if(!G.civs||G.demo)return;const v=standing();
  for(const c of G.civs){c.cd=(c.cd||0)-dt;if(c.st==='flee'&&!c.snitching)continue;
    if(c.contact){c.path=[];c.st='stay';const s=G.squad.find(q=>active(q)&&Math.hypot(q.x-c.x,q.y-c.y)<1.6);
      if(s&&!c.met){c.met=1;if(v>=40){c.bark={text:'I been waiting on y\'all. Here, I marked every one of them.',t:4};for(const g of G.guards)if(!g.dead&&!g.civ){g.focus=true;g.focusT=45;}
          if(G.heat&&G.heat.lvl){G.heat.lvl--;G.heat.cool=0;toast('The contact made some calls: heat down one star.','#7fe06b');}
          const t=G.squad.find(q=>active(q)&&(q.key==='ghost'||q.key==='drift'));if(t){t.ammo++;refreshSkills();}
          toast('Neighbor contact: every guard is marked for 45 seconds.'+(t?` +1 ammo for ${cmdName(t)}.`:''),'#7fe06b');standingAdd(1);}
        else{c.bark={text:'Mm-mm. Not after what y\'all did. Keep walking.',t:3.5};toast('The contact won\'t talk: your community standing is too low.','#ff8a5a');}}
      continue;}
    if(c.st==='hide'&&!c.snitching)continue;
    // snitch: runs to the nearest guard
    if(c.snitching){const g=G.guards[c.snitching.g];const caught=G.squad.find(q=>active(q)&&Math.hypot(q.x-c.x,q.y-c.y)<1.3);
      if(caught){c.snitching=null;c.st='walk';c.path=[];c.bark={text:'Alright, alright. I didn\'t see nothing.',t:2.6};continue;}
      if(!g||g.dead){c.snitching=null;c.st='walk';continue;}
      if(Math.hypot(g.x-c.x,g.y-c.y)<1.6){const p=c.snitching.p;c.snitching=null;c.st='walk';c.bark={text:'They went that way! Over there!',t:2.6};bark(g,['Show me.']);
        setState(g,'suspicious');investigate(g,p.x,p.y,'sus');if(typeof addHeat==='function')addHeat(1,p.x,p.y,'A neighbor pointed you out.');continue;}
      if(!c.path.length)c.path=findPath(c.x,c.y,g.x,g.y)||[];c.st='flee';continue;}
    if(c.cd>0)continue;
    for(const s of G.squad){if(!active(s)||s.disguised)continue;const d=Math.hypot(s.x-c.x,s.y-c.y);if(d>6||!los(c.x,c.y,s.x,s.y))continue;
      if(c.snitch&&!c.snitched&&d<5){let g=null,bd=22;for(const q of G.guards){if(q.dead||q.civ||q.vip||q.fixed||q.water||q.rail)continue;const dd=Math.hypot(q.x-c.x,q.y-c.y);if(dd<bd){bd=dd;g=q;}}
        if(g){c.snitched=1;c.snitching={g:g.idn,p:{x:s.x,y:s.y}};c.path=findPath(c.x,c.y,g.x,g.y)||[];c.bark={text:'Hey! HEY, officer!',t:2};
          toast('A neighbor is running to tell a guard! Reach them first.','#ff8a5a');break;}}
      if(v>=70&&!G.alarm.t){const g=G.guards.find(q=>!q.dead&&!q.civ&&!q.vip&&q.state!=='alert'&&Math.hypot(q.x-s.x,q.y-s.y)<5&&q.aw[s.id]<.4);
        if(g){c.cd=30;c.bark={text:pick(['Heads up, one coming!','Psst! Behind you!','Pigs on the corner, baby!']),t:2.4};g.focus=true;g.focusT=10;break;}}
      if(v>=55&&G.heat&&G.heat.lvl>0&&G.heat.seenT<=0){c.cd=25;const H=G.heat,a=Math.atan2(H.y-c.y,H.x-c.x);H.x=clamp(H.x+Math.cos(a)*7,2,MAP.w-3);H.y=clamp(H.y+Math.sin(a)*7,2,MAP.h-3);H.cool+=4;
        c.bark={text:pick(['They went thataway, officer!','Ran down the alley, I saw it!']),t:2.6};break;}}}};
/* killing in front of neighbors costs standing */
const ST_killGuard=killGuard;killGuard=function(g,how){const lethal=how&&!/subdue|tie|ko|choke|sedate|stun/.test(how);const r=ST_killGuard(g,how);
  if(G&&G.civs&&g&&!g.civ&&lethal){const w=G.civs.filter(c=>!c.contact&&Math.hypot(c.x-g.x,c.y-g.y)<7&&los(c.x,c.y,g.x,g.y));
    if(w.length){standingAdd(-1,'a neighbor saw a killing.');for(const c of w){c.st='flee';c.path=findPath(c.x,c.y,c.x+(c.x-g.x)*2,c.y+(c.y-g.y)*2)||[];c.bark={text:'Lord, no!',t:1.6};if(Math.random()<.3)c.snitch=true;}}}
  return r;};
/* end of mission: tally */
const ST_endMission=endMission;endMission=function(win){const pre=G&&!G.over;ST_endMission(win);
  if(!pre||!win||!G||MISSION.training||MISSION.hub)return;const s=G.stats;let d=0;const why=[];
  if(s.lethal===0){d+=4;why.push('no lives taken +4');}else if(s.lethal>3){const k=-Math.min(6,s.lethal-3);d+=k;why.push(`${s.lethal} killed ${k}`);}
  const nl=Math.min(3,Math.floor(((s.ko||0)+(s.ties||0))/2));if(nl){d+=nl;why.push(`knockouts over killing +${nl}`);}
  const mh=G.heat?G.heat.max:0;if(mh<=1){d+=2;why.push('kept it quiet +2');}else if(mh>=4){d-=3;why.push(`${mh}-star manhunt -3`);}
  standingAdd(d);const tot=(G.standDelta||0),v=standing(),T=standingTier(v);
  setTimeout(()=>{const el=$('eScore');const host=el?el.parentNode:document.querySelector('#overlay .panel')||null;if(!host)return;const div=document.createElement('div');div.className='standRow';
    div.innerHTML=`<b style="color:${T.c}">COMMUNITY: ${T.n} ${v}</b> <span>(${tot>=0?'+':''}${tot} this mission${why.length?' · '+why.join(' · '):''})</span>`;host.insertBefore(div,el||null);},900);};
/* neighbors drawn with painted sprites when the sheets are loaded */
const ST_drawCiv=drawCiv;drawCiv=function(ctx,c){if(c.look==null)c.look='civ'+(1+Math.floor(hash(Math.floor(c.x*7),Math.floor(c.y*13),5)*3));
  const set=ART.actors&&ART.actors[c.look];if(!set||c.contact&&!ART.actors.civ2)return ST_drawCiv(ctx,c);
  const[px,py]=P(c.x,c.y);ctx.fillStyle='rgba(0,0,0,.35)';ell(ctx,px,py,9,4);ctx.fill();
  const mv=c.path&&c.path.length>0;if(mv)c.f=c.f||0;
  drawActorSprite(ctx,c.contact?'civ2':c.look,mv?'walk':'idle',c.f||0,(c.ph||0)/6,px,py,null);
  if(c.contact){ctx.fillStyle='#ffd24a';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText(c.met?'':'?',px,py-62);}
  if(c.snitching){ctx.fillStyle='#ff4a3a';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText('!',px,py-64);}
  if(c.bark)label(ctx,c.bark.text,px,py-70,'#ffe9c0',11);};
