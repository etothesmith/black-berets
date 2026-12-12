/* Black Berets: THE BLOCK — a walkable home neighborhood between missions.
   The Party office, the free-breakfast church, the clinic, neighbors who remember what you did,
   beat cops who can't touch you here, and the van at the curb that takes you to the next job. */
const HUB=(()=>{const g=gridNew(30,22,'.');gridBox(g,0,0,29,21,'T');
  gridRect(g,1,10,28,11,'r');gridRect(g,13,1,14,20,'r');                       // main street + cross street
  gridRect(g,3,3,10,8,'B');                                                     // Party office
  gridRect(g,17,3,24,8,'H');                                                    // church: free breakfast
  gridRect(g,3,14,8,18,'B');                                                    // people's clinic
  gridRect(g,17,14,27,20,',');gridSet(g,[[19,16],[20,16],[24,18],[25,18],[22,15]],'g');gridSet(g,[[18,19],[26,15]],'T'); // park
  gridSet(g,[[11,9],[16,9],[11,12],[16,12],[2,12],[27,9]],'L');gridSet(g,[[25,12],[26,12],[5,12]],'A');
  gridRect(g,20,12,22,12,'e');                                                  // the van at the curb
  return gridRows(g);})();
const HUB_M={id:'hub',hub:true,arc:'I',theme:'city',no:'·',name:'The Block',sub:'West Oakland · Party office · Evening',
  light:{dark:.42,tint:'40,20,50'},par:99999,brief:'',history:'',debrief:'',map:HUB,
  squad:[{key:'hawk',x:12.5,y:9.5},{key:'ghost',x:11.5,y:10.5},{key:'sparks',x:12.5,y:11.5},{key:'drift',x:15.5,y:9.5},{key:'veil',x:15.5,y:10.5},{key:'wren',x:15.5,y:11.5}],
  loadout:{ghost:{ammo:2},drift:{ammo:2}},guards:[],objectives:[{id:'van',type:'hub',text:'Walk the block. The van by the church takes you to a job'}],items:[],zones:[],
  decor:[{k:'sign',x:6.5,y:9,text:'BLACK PANTHER PARTY · OFFICE'},{k:'sign',x:20.5,y:9,text:'FREE BREAKFAST FOR CHILDREN'},{k:'sign',x:5.5,y:13,text:'PEOPLE\'S FREE CLINIC'}],
  dialogue:{start:[{who:'overlord',text:'Evening on the block. Walk around, say hello. Folks remember what you do out there.'},{who:'overlord',text:'When you\'re ready to work, the van\'s at the curb by the church.'}]},
  cam:[14,11],mapPos:[0,0]};
MISSIONS.push(HUB_M);distGrow(HUB_M);
const HUB_IDX=MISSIONS.length-1;
function startHub(){stopAmbience&&stopAmbience();deploy(HUB_IDX);G.hubT=0;
  toast(`Community standing: ${standingTier().n} (${standing()}). The van at the curb takes you to a job.`,standingTier().c);}
/* in the hub nobody hunts you and nothing ends the "mission" */
const HB_perceive=perceive;perceive=function(g,dt){if(MISSION&&MISSION.hub){g.seen=-1;return;}return HB_perceive(g,dt);};
const HB_checkObjectives=checkObjectives;checkObjectives=function(dt){if(!MISSION.hub)return HB_checkObjectives(dt);
  G.hubT=(G.hubT||0)+dt;if(G.hubT<2)return;
  const c=G.squad.find(q=>active(q)&&tileAtF(q.x,q.y)==='e');if(c&&!G.hubGo){G.hubGo=1;toast('Into the van…','#ffe9a0');setTimeout(()=>{if(MISSION.hub){stopAmbience();menuBackdrop();showMissions();}},700);}
  if(!c)G.hubGo=0;
  // places on the block
  for(const p of HUB_PLACES){const n=G.squad.find(q=>active(q)&&Math.hypot(q.x-p.x,q.y-p.y)<1.3);if(n&&!p.on){p.on=1;p.fn(n);}if(!n)p.on=0;}};
const HUB_PLACES=[
  {x:6.5,y:9.5,fn:()=>{toast('The Office: crew talk, the photo album, the radio.','#ffe9a0');setTimeout(()=>{if(MISSION.hub){UI.mode='pause';setHUD(false);showOffice(()=>{resume();});}},500);}},
  {x:20.5,y:9.5,fn:()=>{const T=standingTier();toast(`Breakfast program volunteers: "${standing()>=55?'Y\'all are always welcome at this table.':standing()>=40?'Long as you keep it away from the kids.':'We heard what happened. Keep your trouble off this street.'}" · Community: ${T.n} ${standing()}`,T.c);}},
  {x:5.5,y:13.5,fn:()=>{let n=0;for(const c of G.squad)if(c.hp<c.maxHp){c.hp=c.maxHp;n++;}toast(n?'The clinic patched everyone up.':'The clinic nurse waves you on: "Nobody bleeding? Good."','#3cd46a');}}];
/* neighbors greet according to standing */
const HB_updateCivs=updateCivs;updateCivs=function(dt){HB_updateCivs(dt);if(!MISSION.hub||!G.civs)return;const v=standing();
  for(const c of G.civs){if(c.hubSaid)continue;const s=G.squad.find(q=>active(q)&&Math.hypot(q.x-c.x,q.y-c.y)<1.5);if(!s)continue;c.hubSaid=1;
    c.bark={text:pick(v>=70?['Power to the people, baby!','My grandbaby eats breakfast at that church because of y\'all.','Anything you need, you ask.']:
      v>=55?['Evening.','Heard about Central Avenue. Good work.','Y\'all be careful out there.']:v>=40?['Mm-hm.','Just keep it moving.','Not on my stoop.']:['Y\'all bring the police down on us.','Don\'t look at me.','We don\'t want that trouble here.']),t:3};}};
/* hub has no heat, routines, POIs or district patrols chasing anyone; police just walk */
/* menu entry points */
const HB_showTitle=showTitle;showTitle=function(){HB_showTitle();const r=$('tOff');if(r&&!$('tBlock')){const b=document.createElement('button');b.className='hbtn';b.id='tBlock';
    b.innerHTML=`<b>🏠 WALK THE BLOCK</b><small>Your neighborhood · community: ${standingTier().n} ${standing()}</small>`;const row=r.parentNode;row.parentNode.insertBefore(b,row);b.onclick=()=>{ac&&ac();startHub();};}};
const HB_showMissions=showMissions;showMissions=function(){HB_showMissions();const p=document.querySelector('#overlay .panel')||OV.firstElementChild;if(!p||$('mBlock'))return;
  const b=document.createElement('button');b.className='btn';b.id='mBlock';b.textContent='🏠 Walk the Block';b.style.margin='6px 0';b.onclick=()=>startHub();p.insertBefore(b,p.firstChild?.nextSibling||null);};
const HB_endMission=endMission;endMission=function(win){const was=G&&!G.over,hub=MISSION.hub;HB_endMission(win);if(!was||hub)return;
  setTimeout(()=>{const host=$('eScore')?$('eScore').parentNode:null;if(!host||$('eBlock'))return;const b=document.createElement('button');b.className='btn';b.id='eBlock';b.textContent='🏠 Back to the Block';b.onclick=()=>startHub();host.appendChild(b);},1000);};
const HB_startTour=startTour;startTour=function(){if(MISSION&&MISSION.hub)return;return HB_startTour.apply(this,arguments);};
