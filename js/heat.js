/* Black Berets: HEAT (wanted level, 0-5 stars).
   Heat rises when you're seen raising hell, and it lingers after the alarm ends.
   ★ local guards search     ★★ beat cops roll in from the district edge     ★★★ roadblocks + dog
   ★★★★ helicopter spotlight     ★★★★★ tactical squad sweeps the search zone
   Lose it by staying out of sight: outside the red search circle it cools much faster,
   inside a building or a SAFE HOUSE faster still. Guards who saw someone keep their description. */
const HEAT_NAMES=['','LOCAL SEARCH','PATROL CARS','ROADBLOCKS','HELICOPTER','TACTICAL SQUAD'];
const HEAT_COOL=[0,12,16,20,24,30];
function heatInit(){G.heat={lvl:0,cool:0,x:0,y:0,r:0,max:0,spawned:0,heli:null,known:{},seenT:0,units:[]};}
function heatHUD(){let el=$('heat');if(!el){el=document.createElement('div');el.id='heat';document.body.appendChild(el);}
  const H=G&&G.heat;if(!H||!H.lvl||UI.mode!=='play'){el.style.display='none';return;}
  el.style.display='block';const pct=Math.min(1,H.cool/HEAT_COOL[H.lvl]);
  el.innerHTML=`<div class="hs">${'★'.repeat(H.lvl)}<span>${'★'.repeat(5-H.lvl)}</span></div><div class="hl">${HEAT_NAMES[H.lvl]}${H.seenT>0?' · <b>SEEN</b>':' · cooling'}</div><div class="hb"><i style="width:${(pct*100).toFixed(0)}%"></i></div>`;}
function heatSpawnPts(){const M=MISSION.dist;if(M&&M.spawns.length)return M.spawns;const R=MISSION.reinforce;return R?[[R.x,R.y]]:[];}
function heatUnit(type,x,y,post){if(!G||G.heat.spawned>=14)return null;const g=addGuard({post:post||[x,y],a1:0,a2:TAU,tag:'heat',type});g.x=x;g.y=y;g.heatUnit=true;g.home={x,y};g.aw=G.squad.map(()=>0);
  G.heat.spawned++;G.heat.units.push(g.idn);setState(g,'alert');g.alertPos={x:G.heat.x,y:G.heat.y};return g;}
function heatEscalate(lvl){const H=G.heat,pts=heatSpawnPts();if(!pts.length&&lvl<4)return;
  const far=pts.slice().sort((a,b)=>Math.hypot(a[0]-H.x,a[1]-H.y)-Math.hypot(b[0]-H.x,b[1]-H.y));
  if(lvl===2){for(let i=0;i<2;i++){const p=far[i%far.length];heatUnit('police',p[0],p[1]);}toast('★★ Patrol cars pulling up at the district edge.','#ff7a5a');}
  if(lvl===3){for(let i=0;i<2&&i<far.length;i++){const p=far[far.length-1-i];const g=heatUnit('police',p[0],p[1],[p[0],p[1]]);if(g){g.roadblock=true;setState(g,'patrol');}}
    const p=far[0];if(p)heatUnit('dog',p[0],p[1]);toast('★★★ Roadblocks at the exits, and they brought a dog.','#ff7a5a');}
  if(lvl===4&&!H.heli){const e=pts[0]||[MAP.w-2,MAP.h-2];H.heli={x:e[0]+6,y:e[1]+6,sx:H.x,sy:H.y,a:0,t:0,spotT:0};toast('★★★★ Helicopter overhead. Stay under roofs, in buildings, or in the dark.','#ff7a5a');}
  if(lvl===5){for(let i=0;i<3;i++){const p=far[i%Math.max(1,far.length)]||[H.x,H.y];heatUnit(i===2?'officer':'police',p[0],p[1]);}toast('★★★★★ Tactical squad sweeping the search zone.','#ff3b2f');}}
function addHeat(n,x,y,why){if(!G||!G.heat||G.demo||G.training||MISSION.hub)return;const H=G.heat,was=H.lvl;
  H.lvl=Math.min(5,H.lvl+n);H.cool=0;H.seenT=3;if(x!=null){H.x=x;H.y=y;}H.r=5+H.lvl*1.6;H.max=Math.max(H.max,H.lvl);
  for(let l=was+1;l<=H.lvl;l++)heatEscalate(l);if(H.lvl>was&&why)toast(`HEAT ${'★'.repeat(H.lvl)} · ${why}`,'#ffb24a');}
function heatSeen(c){const H=G.heat;if(!H||!H.lvl)return;H.seenT=2;H.cool=0;H.x=c.x;H.y=c.y;
  if(!H.known[c.id]&&!c.disguised){H.known[c.id]=1;toast(`They have ${cmdName(c)}'s description now. Guards will spot ${cmdName(c)} faster.`,'#ffb24a');}}
/* hooks */
const HT_startMission=startMission;startMission=function(i,d){HT_startMission(i,d);heatInit();};
const HT_raiseAlarm=raiseAlarm;raiseAlarm=function(x,y,dur,all){const fresh=G.alarm.t<=0;HT_raiseAlarm(x,y,dur,all);
  if(G&&G.heat&&!G.training&&!G.demo){if(fresh)addHeat(G.heat.lvl===0?1:1,x,y,G.heat.lvl===0?'They know you\'re here.':'They called it in.');else{G.heat.x=x;G.heat.y=y;G.heat.cool=0;}}};
const HT_killGuard=killGuard;killGuard=function(g,how){const r=HT_killGuard(g,how);
  if(G&&G.heat&&G.alarm.t>0&&g&&!g.civ&&!/subdue|tie|choke|sedate/.test(how||'')){G.heat.kills=(G.heat.kills||0)+1;if(G.heat.kills%3===0)addHeat(1,g.x,g.y,'Bodies are piling up.');}return r;};
const HT_perceive=perceive;perceive=function(g,dt){HT_perceive(g,dt);
  if(g.seen>=0&&G.heat){const c=G.squad[g.seen];if(G.heat.known[c.id]&&g.aw[c.id]<1.25)g.aw[c.id]=Math.min(1.25,g.aw[c.id]+dt*.35);if(g.state==='alert')heatSeen(c);}};
/* heat units: sweep the zone, then go home and leave */
const HT_updateGuard=updateGuard;updateGuard=function(g,dt){
  if(g.heatUnit&&!g.dead){const H=G.heat;
    if(H.lvl>0&&!g.roadblock){g.sweepT=(g.sweepT||0)-dt;if(g.state!=='alert'||g.sweepT<=0){g.sweepT=7;setState(g,'alert');
        const a=Math.random()*TAU,r=Math.random()*H.r;g.alertPos={x:H.x+Math.cos(a)*r,y:H.y+Math.sin(a)*r};}
      if(G.alarm.t<=0)G.alarm.t=.01;}
    if(H.lvl===0&&g.state!=='alert'){if(Math.hypot(g.x-g.home.x,g.y-g.home.y)<1.6){g.dead=true;g.vanish=true;g.stashed=true;g.reported=true;return;}
      if(!g.path||!g.path.length)g.path=findPath(g.x,g.y,g.home.x,g.home.y,gMode(g))||[];g.moving=true;moveAlong(g,GT(g).speed,dt);g.wph+=dt*8;perceive(g,dt);return;}}
  return HT_updateGuard(g,dt);};
const HT_updateWorld=updateWorld;updateWorld=function(dt){HT_updateWorld(dt);if(!G||!G.heat||G.over)return;const H=G.heat;
  if(H.lvl>0){H.seenT-=dt;const anySee=G.guards.some(g=>!g.dead&&g.seen>=0&&!g.civ);if(anySee)H.seenT=Math.max(H.seenT,.5);
    if(H.seenT<=0){const out=G.squad.filter(active).every(c=>Math.hypot(c.x-H.x,c.y-H.y)>H.r);
      const inside=G.squad.filter(active).every(c=>(typeof bldNoSil==='function'&&BLD.some(b=>bInside(b,c.x,c.y)))||c.safe);
      H.cool+=dt*(out?1.8:1)*(inside?1.6:1)*(G.squad.some(c=>c.safe&&active(c))?1.5:1)*(typeof standingCool==='function'?standingCool():1);
      if(H.cool>=HEAT_COOL[H.lvl]){H.lvl--;H.cool=0;H.r=5+H.lvl*1.6;
        if(H.lvl===0){toast('Heat\'s off. They lost you.','#7fe06b');H.heli=null;if(G.alarm.t<.5)G.alarm.t=0;}
        else{toast(`Heat dropping: ${'★'.repeat(H.lvl)}`,'#8fd2ff');if(H.lvl<4)H.heli=null;}}}}
  heliStep(dt);heatHUD();};
/* helicopter: flies over the zone and sweeps a spotlight; crew in the light are seen unless under a roof */
function heliStep(dt){const H=G.heat,h=H.heli;if(!h)return;h.t+=dt;
  const tx=H.x+Math.cos(h.t*.45)*H.r*.6,ty=H.y+Math.sin(h.t*.31)*H.r*.6;h.sx+=(tx-h.sx)*Math.min(1,dt*.8);h.sy+=(ty-h.sy)*Math.min(1,dt*.8);
  const hx=h.sx-2,hy=h.sy-2;h.x+=(hx-h.x)*Math.min(1,dt*.6);h.y+=(hy-h.y)*Math.min(1,dt*.6);h.a+=dt*40;
  h.spotT-=dt;if(h.spotT>0)return;
  for(const c of G.squad){if(!active(c))continue;if(Math.hypot(c.x-h.sx,c.y-h.sy)>1.9)continue;
    if(BLD.some(b=>bInside(b,c.x,c.y))||inBush(c.x,c.y)&&c.gait==='crouch')continue;
    h.spotT=2.5;H.x=c.x;H.y=c.y;H.cool=0;H.seenT=2;toast(`Spotlight on ${cmdName(c)}!`,'#ff7a5a');raiseAlarm(c.x,c.y);sfx('sus');break;}}
/* drawing: search circle on the ground, the spotlight, the helicopter */
const HT_drawGlow=drawGlow;drawGlow=function(){HT_drawGlow.apply(this,arguments);if(!G||!G.heat||!G.heat.lvl)return;const H=G.heat,c=ctx;
  c.save();c.setLineDash([10,8]);c.lineDashOffset=-NOW*20;c.strokeStyle=H.seenT>0?'rgba(255,70,50,.75)':'rgba(255,120,80,.45)';c.lineWidth=2.5;
  const[px,py]=P(H.x,H.y);c.beginPath();c.ellipse(px,py,H.r*HW*1.414,H.r*HH*1.414,0,0,TAU);c.stroke();c.restore();
  const h=H.heli;if(h){const[sx,sy]=P(h.sx,h.sy);c.save();c.globalCompositeOperation='lighter';const gr=c.createRadialGradient(sx,sy,0,sx,sy,1.9*HW*1.414);
    gr.addColorStop(0,'rgba(255,250,220,.55)');gr.addColorStop(.7,'rgba(255,240,200,.25)');gr.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=gr;c.beginPath();c.ellipse(sx,sy,1.9*HW*1.414,1.9*HH*1.414,0,0,TAU);c.fill();c.restore();
    const[hx,hy]=P(h.x,h.y,150);c.save();c.strokeStyle='rgba(255,250,220,.12)';c.lineWidth=18;c.beginPath();c.moveTo(hx,hy+6);c.lineTo(sx,sy);c.stroke();
    const[shx,shy]=P(h.x,h.y);c.fillStyle='rgba(0,0,0,.35)';ell(c,shx,shy,26,10);c.fill();
    c.translate(hx,hy);c.fillStyle='#1d2228';c.strokeStyle='#5a646e';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,20,10,-.3,0,TAU);c.fill();c.stroke();
    c.fillRect(8,-3,26,5);c.fillStyle='rgba(180,220,255,.5)';c.beginPath();c.ellipse(-10,2,8,5,-.3,0,TAU);c.fill();
    c.fillStyle=Math.sin(NOW*14)>0?'#ff3b2f':'#3a0a0a';c.fillRect(-2,-11,4,3);
    c.strokeStyle='rgba(200,210,220,.55)';c.lineWidth=2.5;for(let k=0;k<2;k++){const a=h.a+k*PI/2;c.beginPath();c.moveTo(-Math.cos(a)*34,-Math.sin(a)*12-8);c.lineTo(Math.cos(a)*34,Math.sin(a)*12-8);c.stroke();}
    c.restore();}};
const HT_miniExtra=window.miniExtra||null;
window.miniExtra=function(c,dot,k){if(HT_miniExtra)HT_miniExtra(c,dot,k);if(!G||!G.heat)return;const H=G.heat;
  if(H.lvl){c.strokeStyle='rgba(255,70,50,.85)';c.lineWidth=.8;c.setLineDash([1.5,1.2]);c.beginPath();c.arc(H.x,H.y,H.r,0,TAU);c.stroke();c.setLineDash([]);
    c.fillStyle='rgba(255,60,40,.12)';c.fill();}
  if(H.heli)dot(H.heli.sx,H.heli.sy,2.2,'#fff3c0');
  for(const it of G.items)if(!it.taken&&it.poi)dot(it.x,it.y,2.2,it.kind==='fuse'?'#8fd2ff':'#ffe9a0');};
