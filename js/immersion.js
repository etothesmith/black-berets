/* =====================================================================
   IMMERSION PACK
   choices · living neighborhood · guard chatter · the Office hub · radio
   weather & time · history archive · finale montage · papers checks
   plan polish · guards that learn · rescues · signature takedowns
   cutscene parallax · photo album
   Everything hooks in by wrapping existing global functions.
   ===================================================================== */
const IMM={chatT:12,learnT:10,sigT:-99};
const rnd=(a,b)=>a+Math.random()*(b-a);
const seeded=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296;};};
const won=id=>!!(store.get('progress',{})[id]);
const choices=()=>store.get('choices',{});
function addMerit(n){store.set('bonusMerit',store.get('bonusMerit',0)+n);}

/* ---------- 1 · CHOICES WITH CONSEQUENCES ---------- */
const CHOICES={
  m2:{key:'medicine',title:'THE MEDICINE CASE',who:'overlord',
    text:'The case holds vaccines, testing kits, and four crates of morphine HALBERD was going to plant on us. The morphine alone would buy this crew a month of gear. Your call, mercenaries.',
    opts:[{v:'clinic',label:'Every crate goes to the clinic',note:'The neighborhood remembers. Civilians tip you off more often.',reply:'Then it all goes to Pasadena. The clinic opens Saturday with full shelves.'},
          {v:'trade',label:'Sell the morphine, buy gear',note:'+1 noisemaker and +1 smoke for the crew in every later mission.',reply:'…Fine. But it never touches this street. And I never heard about it.'}]},
  m4:{key:'gaunt',title:'WHAT TO DO WITH GAUNT',who:'overlord',
    text:'Gaunt is sweating in the back room. He\'ll testify about CROSSWIRE if we hand him to the Party\'s lawyers. Or we let him crawl back to Vale, and feed HALBERD whatever lies we want.',
    opts:[{v:'testify',label:'Hand him to the lawyers',note:'+1 merit now. His testimony shows up in the epilogue.',reply:'Done. Garry\'s office will keep him breathing until the hearing.'},
          {v:'release',label:'Send him back as our puppet',note:'Detroit and later: HALBERD sends fewer reinforcements.',reply:'Gaunt goes home tonight, carrying a story we wrote for him.'}]},
  det:{key:'ledger',title:'THE PURCHASE LEDGER',who:'overlord',
    text:'This ledger proves HALBERD bought the guns it "found" in our offices. The defense lawyers in New York want it for the Panther 21 trial. A reporter at the Amsterdam News wants it tomorrow morning.',
    opts:[{v:'defense',label:'Give it to the defense',note:'+1 merit. Quiet and legal. The trial gets its evidence.',reply:'The lawyers get it by courier tonight. Slow and sure.'},
          {v:'press',label:'Leak it to the press now',note:'Harlem rallies to you (more tip-offs) but HALBERD guards are on edge.',reply:'It runs on the front page Thursday. Vale will know exactly who did it.'}]}
};
const CHOICE_EPI={
  clinic:{who:null,text:'The Pasadena clinic kept a framed photo of the medicine case on the wall for years. Nobody there ever knew who brought it back.'},
  trade:{who:null,text:'Some of the morphine money bought rifles. Some bought a new roof for the breakfast church. Captain Rhodes never asked which.'},
  testify:{who:null,text:'Gaunt testified before a Senate subcommittee in 1971. He wore a wig and called himself "Witness K."'},
  release:{who:null,text:'Gaunt fed HALBERD false reports for two years. Vale never figured out why his raids kept hitting empty buildings.'},
  defense:{who:null,text:'The ledger was entered into evidence. It is still in a box in a Manhattan courthouse archive, stamped EXHIBIT 114.'},
  press:{who:null,text:'The Amsterdam News ran the ledger across four pages. Three other papers picked it up within a week.'}
};
const CHOICE_START={
  trade:'Gear from the "medical fund" is in the trunk. Don\'t tell me where it came from.',
  clinic:'Folks around here heard about the clinic. Some of them may want to help you.',
  release:'Gaunt\'s fake report has HALBERD chasing shadows across town. Fewer reinforcements tonight.',
  testify:'Gaunt is talking to the lawyers. Vale is nervous, and nervous men make mistakes.',
  press:'After that front page, every HALBERD guard in the city is jumpy. Watch yourselves.',
  defense:'The ledger reached the defense. Keep it clean tonight. The trial is watching.'
};
function showChoice(mid,after){
  const C=CHOICES[mid];
  screen(`<div class="comic choice"><div class="cTitle">A DECISION · ${C.title}</div>
    <div class="cRow"><div class="cPanel face"><canvas width="220" height="220" data-k="${C.who}"></canvas><span class="nm" style="background:#ffcf6a">CAPTAIN</span></div>
    <div class="balloon"><p>${C.text}</p></div></div>
    <div class="chOpts">${C.opts.map((o,i)=>`<button class="chOpt" data-c="${i}"><b>${o.label}</b><small>${o.note}</small></button>`).join('')}</div>
    <p class="chWarn">This choice is permanent. It changes later missions, the radio and the ending.</p></div>`);
  const cn=OV.querySelector('canvas[data-k]');if(cn)drawPortrait(cn,C.who,false);speakLine(C.who,C.text);
  OV.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ac();sfx('objective');const o=C.opts[+b.dataset.c];const ch=choices();ch[C.key]=o.v;store.set('choices',ch);
    if(o.v==='testify'||o.v==='defense')addMerit(1);
    showScene([{who:C.who,text:o.reply}],{title:C.title,after});});
}
const _showBriefing=showBriefing;
showBriefing=function(i,noScene){
  const prev=MISSIONS[i-1];
  if(!noScene&&prev&&CHOICES[prev.id]&&won(prev.id)&&!choices()[CHOICES[prev.id].key]){showChoice(prev.id,()=>showBriefing(i,noScene));return;}
  return _showBriefing(i,noScene);
};

/* ---------- 12 · OPTIONAL RESCUES (placement) ---------- */
const CAPTIVES={m1:'Brother Ray, the breakfast van driver',m2:'Mrs. Odom, a clinic nurse',m3:'Pastor Lyle\'s nephew Curtis',m4:'Jimmy Dale, a Young Patriot organizer',
  det:'Wanda, a union steward from the Hollis plant',m5:'Felix, a Young Lords medic',m6:'Big Sal, a longshoreman who refused to unload HALBERD crates',cas:'Karim, a printer who sets type for the Party paper',m7:'Amina, an embassy translator'};
function placeRescue(){
  const ix=MISSION.objectives.findIndex(o=>o.id==='rescue');if(ix>=0)MISSION.objectives.splice(ix,1);
  if(MISSION.training||!CAPTIVES[MISSION.id])return;
  const R=seeded(MISSION.id+'resc'),s=MISSION.squad[0],pts=[];
  for(const d of MISSION.guards){if(d.post)pts.push(d.post);for(const p of d.route||[])pts.push(p);}
  let best=null,bs=-1;
  for(let n=0;n<90;n++){const x=Math.floor(R()*MAP.w),y=Math.floor(R()*MAP.h);if(!walkable(x,y)||tileAt(x,y)==='~')continue;
    const d=Math.hypot(x-s.x,y-s.y),gd=Math.min(99,...pts.map(p=>Math.hypot(p[0]-x-.5,p[1]-y-.5)));if(d<10||gd<2.5)continue;
    const sc=Math.min(gd,6)+R()*3+(MAP.bush[y*MAP.w+x]?-2:0);if(sc<=bs)continue;
    const p=findPath(s.x,s.y,x+.5,y+.5);if(!p||!p.length)continue;best={x:x+.5,y:y+.5};bs=sc;}
  if(!best)return;
  MISSION.objectives.push({id:'rescue',type:'interact',x:best.x,y:best.y,dur:2,verb:'Untie',optional:true,rescue:true,text:'Optional: free '+CAPTIVES[MISSION.id]});
}

/* ---------- 2 · LIVING NEIGHBORHOOD ---------- */
const CIV_COATS=['#7a4a2a','#2f4a6a','#6a2f3a','#4a5a2a','#8a7a5a','#3a3a46','#a05a2a','#5a3a6a'];
const CIV_TIPS=['Psst. The one by the gate dozes off when the radio\'s quiet.','That guard walks the same loop every night. Watch.','Careful, baby. That one there has a mean dog-eye.',
  'They keep the good stuff by the back. Saw them unload it.','Go on, I didn\'t see nothing.','Power to the people. That one\'s route is marked for you.'];
const CIV_HELLO=['Evening.','Mm-hm. Y\'all be careful.','Saw you on the news. Or somebody like you.','Breakfast still on Saturday?','Get home safe.'];
function spawnCivs(){
  G.civs=[];if(MISSION.training)return;const ch=choices();
  const n=MISSION.theme==='algiers'?4:6,R=seeded(MISSION.id+'civ');
  for(let k=0,tries=0;k<n&&tries<400;tries++){const x=Math.floor(R()*MAP.w),y=Math.floor(R()*MAP.h);
    if(!walkable(x,y)||tileAt(x,y)==='~'||MAP.bush[y*MAP.w+x])continue;
    if(G.squad.some(c=>Math.hypot(c.x-x,c.y-y)<5))continue;
    G.civs.push({x:x+.5,y:y+.5,path:[],st:'walk',wait:R()*4,f:0,coat:CIV_COATS[k%8],hat:R()<.5,tall:.9+R()*.2,ph:R()*6,
      tipper:R()<((ch.medicine==='clinic'||(ch.ledger==='press'&&MISSION.arc==='II'))?.85:.5),tipped:false,bark:null});k++;}
}
function civTarget(c){for(let n=0;n<12;n++){const x=Math.floor(c.x+rnd(-8,8)),y=Math.floor(c.y+rnd(-8,8));if(walkable(x,y)&&tileAt(x,y)!=='~'){const p=findPath(c.x,c.y,x+.5,y+.5);if(p&&p.length)return p;}}return[];}
function updateCivs(dt){
  if(!G.civs)return;const alarm=G.alarm.t>0;
  for(const c of G.civs){if(c.bark){c.bark.t-=dt;if(c.bark.t<=0)c.bark=null;}
    if(alarm&&c.st!=='hide'&&c.st!=='flee'){const near=G.guards.find(g=>!g.dead&&g.state==='alert'&&Math.hypot(g.x-c.x,g.y-c.y)<6);
      if(near){c.st='flee';const ax=c.x+(c.x-near.x)*2,ay=c.y+(c.y-near.y)*2;c.path=findPath(c.x,c.y,ax,ay)||[];c.bark={text:pick(['Lord have mercy!','Get inside!','Run!']),t:1.6};}
      else{c.st='hide';c.path=[];if(Math.random()<.5)c.bark={text:pick(['Shh…','Not my business.']),t:1.4};}}
    if(!alarm&&c.st==='hide'){c.st='walk';c.wait=rnd(2,5);}
    if(c.st==='hide')continue;
    if(c.st==='walk'&&!c.path.length){c.wait-=dt;if(c.wait<=0){c.path=civTarget(c);c.wait=rnd(3,8);}}
    if(c.path.length){const q=c.path[0],dx=q.x-c.x,dy=q.y-c.y,d=Math.hypot(dx,dy),sp=(c.st==='flee'?2.4:.75)*dt;
      if(d<=sp){c.x=q.x;c.y=q.y;c.path.shift();if(!c.path.length&&c.st==='flee'){c.st='hide';}}
      else{c.x+=dx/d*sp;c.y+=dy/d*sp;c.f=Math.atan2(dy,dx);c.ph+=dt*8;}}
    if(!alarm&&!c.tipped)for(const s of G.squad){if(!active(s)||Math.hypot(s.x-c.x,s.y-c.y)>1.6)continue;c.tipped=true;c.path=[];c.wait=4;
      if(c.tipper){let g=null,bd=14;for(const q of G.guards){if(q.dead||q.civ||q.vip||q.fixed)continue;const d=Math.hypot(q.x-c.x,q.y-c.y);if(d<bd){bd=d;g=q;}}
        c.bark={text:pick(CIV_TIPS),t:3.4};if(g){g.focus=true;g.focusT=10;}toast('A neighbor tipped you off: a guard\'s route is marked.','#7fe06b');sfx('pick');}
      else c.bark={text:pick(CIV_HELLO),t:2.4};break;}}
  for(const g of G.guards)if(g.focusT>0){g.focusT-=dt;if(g.focusT<=0)g.focus=false;}
}
function drawCiv(ctx,c){
  const hide=c.st==='hide',bob=c.path.length?Math.abs(Math.sin(c.ph))*2:0,h=(hide?24:38)*c.tall;
  const[px,py]=P(c.x,c.y);ctx.fillStyle='rgba(0,0,0,.35)';ell(ctx,px,py,9,4);ctx.fill();
  const lx=Math.sin(c.ph)*3*(c.path.length?1:0);ctx.strokeStyle='#1d1a1a';ctx.lineWidth=3;
  if(!hide){ctx.beginPath();ctx.moveTo(px-2,py-14);ctx.lineTo(px-2+lx,py);ctx.moveTo(px+2,py-14);ctx.lineTo(px+2-lx,py);ctx.stroke();}
  ctx.fillStyle=c.coat;rr(ctx,px-6,py-h+8-bob,12,h-(hide?8:20),3);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#5a3a26';ctx.beginPath();ctx.arc(px,py-h+3-bob,5,0,TAU);ctx.fill();ctx.stroke();
  if(c.hat){ctx.fillStyle='#1a1a1e';ctx.fillRect(px-7,py-h-1-bob,14,2.5);ctx.fillRect(px-4,py-h-5-bob,8,4);}
  if(c.bark)label(ctx,c.bark.text,px,py-h-14,'#ffe9c0',11);
}

/* ---------- 3 · GUARD CHATTER ---------- */
const CHATTER=[
  ['You hear the Panthers feed kids breakfast down here?','Don\'t get soft. Vale doesn\'t pay for soft.'],
  ['Supervisor says the north side\'s covered.','Covered by who? It\'s just me until two.'],
  ['Who\'s on the back fence tonight?','Nobody. They pulled him up front.'],
  ['Radio\'s been dead on my side ten minutes.','Probably the weather. Walk your loop.'],
  ['They say the Panthers hired ghosts.','Ghosts don\'t cost three hundred a week.'],
  ['My cousin eats at that church on Saturdays.','Then keep your mouth shut about it.'],
  ['What are we even guarding?','Paper. Somebody\'s very expensive paper.'],
  ['Same route, every night. A child could time us.','Then don\'t tell the child.']];
const CHATTER_ALG=[['The embassy lights stay on all night.','So do ours. Stay sharp.'],['Paris pays double for this.','Paris doesn\'t have to stand here.'],['The locals stare at us.','We\'re the ones in their city.']];
function updateChatter(dt){
  if(G.training||G.alarm.t>0||G.chat){if(G.chat){const C=G.chat;C.t-=dt;
      if(C.t<=0){const a=G.guards[C.a],b=G.guards[C.b];
        if(C.n===0&&b&&!b.dead&&b.state==='patrol'){b.bark={text:C.lines[1],t:3.4};C.n=1;C.t=3.4;}
        else{if(C.heard){for(const g of[a,b])if(g&&!g.dead){g.focus=true;g.focusT=9;}toast('Overheard the guards. Their routes are marked.','#8fd2ff');}G.chat=null;IMM.chatT=rnd(16,26);}}
      else if(!C.heard){const a=G.guards[C.a];if(G.squad.some(c=>active(c)&&Math.hypot(c.x-a.x,c.y-a.y)<7))C.heard=true;}}return;}
  IMM.chatT-=dt;if(IMM.chatT>0)return;IMM.chatT=6;
  const ok=g=>!g.dead&&g.state==='patrol'&&!g.dog&&!g.civ&&!g.rail&&!g.vip&&!g.water&&!g.fixed&&g.distractT<=0;
  G.chatted=G.chatted||[];
  for(const a of G.guards){if(!ok(a)||G.chatted.includes(a.idn))continue;
    for(const b of G.guards){if(a===b||!ok(b)||Math.hypot(a.x-b.x,a.y-b.y)>4.5)continue;
      if(!G.squad.some(c=>active(c)&&Math.hypot(c.x-a.x,c.y-a.y)<10))continue;
      const L=pick(MISSION.theme==='algiers'?CHATTER_ALG:CHATTER);a.bark={text:L[0],t:3.4};G.chat={a:a.idn,b:b.idn,lines:L,n:0,t:3.4,heard:false};G.chatted.push(a.idn,b.idn);return;}}
}

/* ---------- 6 · WEATHER & TIME OF DAY ---------- */
const FOG={m2:.55,m6:.35,det:.2};
function updateTimeOfDay(){
  const L=MISSION.light;if(L._d0==null)L._d0=L.dark;let d=L._d0;
  if(MISSION.id==='m3'&&G.timer){const k=1-G.timer.t/G.timer.total;d=L._d0-.32*k;L.tint=k>.6?'70,40,40':'10,20,40';}
  else if(MISSION.id==='m2')d=L._d0-Math.min(.15,G.time/600*.15);
  else if(L._d0>.5)d=L._d0+Math.min(.08,G.time/600*.08);
  L.dark=Math.max(.15,d);
}
const _wxFactor=wxFactor;wxFactor=function(g){let f=_wxFactor(g);const fg=FOG[MISSION.id];if(fg&&!g.dog)f*=1-fg*.35;return f;};
const _makeNoise=makeNoise;makeNoise=function(x,y,r,kind){if(kind==='step'&&MISSION.rain)r*=G.wx&&G.wx.phase==='gust'?.45:.7;return _makeNoise(x,y,r,kind);};
function drawFog(ctx){const fg=FOG[MISSION.id];if(!fg)return;
  for(let b=0;b<4;b++){const y=VH*(.2+b*.22)+Math.sin(NOW*.15+b)*30,x=((NOW*(12+b*6))%(VW*1.6))-VW*.3;
    const g=ctx.createRadialGradient(x,y,10,x,y,VW*.55);g.addColorStop(0,`rgba(190,200,210,${.16*fg})`);g.addColorStop(1,'rgba(190,200,210,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);}
  ctx.fillStyle=`rgba(170,180,195,${.1*fg})`;ctx.fillRect(0,0,VW,VH);}

/* ---------- 9 · PAPERS, PLEASE ---------- */
function updatePapers(dt){
  if(G.papers){const P=G.papers,g=G.guards[P.g],c=G.squad[P.c];P.t-=dt;
    if(!g||g.dead||!c||!active(c)||!c.disguised){G.papers=null;return;}
    g.distractT=Math.max(g.distractT,.2);g.distractBy=c.id;
    if(Math.hypot(c.x-g.x,c.y-g.y)>2.4||(c.moving&&(c.gait==='run'||c.runOnce))){G.papers=null;g.distractT=0;bark(g,['HEY! Get back here!']);blowDisguise(c,g);return;}
    if(P.t<=0){G.papers=null;g.distractT=0;const ok=Math.random()<(perkOn('veil','friends')?.95:.8);
      if(ok){bark(g,['Contractor pass. Fine. Move along.','Huh. Looks real. Go on.']);RS.fx.push({type:'text',x:c.x,y:c.y,z:50,text:'PAPERS OK',t:1.3,max:1.3,col:'#7fe06b'});sfx('objective');}
      else{bark(g,['This stamp is wrong… HOLD IT!']);blowDisguise(c,g);}}
    return;}
  for(const c of G.squad){if(!active(c)||!c.disguised)continue;
    for(const g of G.guards){if(g.dead||g.officer||g.dog||g.civ||g.vip||g.rail||g.fixed||g.water||g.papered||g.state!=='patrol'||g.distractT>0)continue;
      if(Math.hypot(c.x-g.x,c.y-g.y)>2.1||!coneCheck(g,c.x,c.y))continue;
      if(Math.random()>dt*.3)continue;
      g.papered=true;G.papers={g:g.idn,c:c.id,t:3.2};bark(g,['Hold up, miss. Papers.','You. Let\'s see some ID.']);c.path=[];c.action=null;
      if(!store.get('tip_papers',false)){store.set('tip_papers',true);toast('PAPERS CHECK: keep VELVET still and close until he\'s done. Walk off and her cover is blown.','#ffcf6a');}
      else toast(`Papers check on ${cmdName(c)}. Stand still.`,'#ffcf6a');sfx('sus');return;}}
}

/* ---------- 11 · GUARDS THAT LEARN ---------- */
const _say=say;say=function(key){if((key==='body'||key==='buddy')&&G&&!G.learned){G.learned=true;setTimeout(()=>{if(G&&!G.over&&UI.mode==='play')toast('HALBERD is wise to you now. Guards will start checking dumpsters and car trunks.','#ffd24a');},1800);}return _say(key);};
function updateLearning(dt){
  if(!G.learned||G.training||G.diff==='story')return;
  const L=G.lcheck;
  if(L){const g=G.guards[L.g];L.t-=dt;if(!g||g.dead||g.state==='alert'){G.lcheck=null;return;}
    if(Math.hypot(g.x-L.x-.5,g.y-L.y-.5)<1.7){G.lcheck=null;const b=G.guards.find(q=>q.stashed&&q.stashTile&&q.stashTile[0]===L.x&&q.stashTile[1]===L.y&&!q.reported);
      if(b){b.stashed=false;b.reported=true;const n=nearestWalkable(L.x,L.y,null,null,false);if(n){b.x=n.x+.5;b.y=n.y+.5;}bark(g,['There\'s a MAN in here!','Body in the dumpster!']);toast('A guard checked a hiding spot and found a body!','#ff7a5a');raiseAlarm(b.x,b.y);}
      else bark(g,['Clear.','Nothing. Just garbage.']);return;}
    if(L.t<=0)G.lcheck=null;return;}
  IMM.learnT-=dt;if(IMM.learnT>0)return;IMM.learnT=rnd(9,15);
  G.lchecked=G.lchecked||[];
  for(const g of G.guards){if(g.dead||g.state!=='patrol'||g.dog||g.civ||g.vip||g.fixed||g.water||g.rail||g.distractT>0)continue;
    for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const x=Math.floor(g.x)+dx,y=Math.floor(g.y)+dy,t=tileAt(x,y);if(t!=='c'&&t!=='A')continue;const k=x+','+y;if(G.lchecked.includes(k))continue;
      const n=nearestWalkable(x,y,g.x,g.y,false);if(!n)continue;G.lchecked.push(k);investigate(g,n.x+.5,n.y+.5,'sus');bark(g,['Better check the dumpsters.','Sarge says check every trunk.','Let\'s see what\'s in here…']);
      G.lcheck={g:g.idn,x,y,t:18};return;}}
}

/* ---------- 13 · SIGNATURE TAKEDOWNS ---------- */
const SIGS={hawk:'THE QUIET SERMON',ghost:'ONE BREATH',drift:'UNDERTOW',veil:'KISS GOODNIGHT',wren:'BEDSIDE MANNER',sparks:'BOOM-BOOM'};
const _killGuard=killGuard;killGuard=function(g,how){
  const was=g.dead;_killGuard(g,how);if(was||!g.dead||!how||how==='boom'||G.training||G.demo||G.over)return;
  let who=how==='rifle'?G.squad.find(c=>c.key==='ghost'):how==='harpoon'?G.squad.find(c=>c.key==='drift'):null;
  if(!who){let bd=3;for(const c of G.squad){if(!active(c))continue;const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<bd){bd=d;who=c;}}}
  if(!who||!SIGS[who.key])return;G.sigs=G.sigs||{};
  if(NOW-IMM.sigT<18||(G.sigs[who.key]&&G.streak.n<3))return;G.sigs[who.key]=1;IMM.sigT=NOW;
  RS.slowT=1.1;const d=SQUAD_DEFS[who.key];let el=$('sig');if(!el){el=document.createElement('div');el.id='sig';document.body.appendChild(el);}
  el.innerHTML=`<small style="color:${d.color}">${d.name}</small><b>${SIGS[who.key]}</b>`;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  document.body.classList.add('sigFlash');setTimeout(()=>document.body.classList.remove('sigFlash'),900);sfx('knife');vib(60);
};

/* ---------- world tick + mission start ---------- */
const _startMission=startMission;startMission=function(idx,diff){
  const m=MISSIONS[idx];if(m&&m.light&&m.light._d0!=null){m.light.dark=m.light._d0;if(m.id==='m3')m.light.tint='10,20,40';}
  _startMission(idx,diff);if(G.demo)return;
  placeRescue();const ro=MISSION.objectives.find(o=>o.id==='rescue');if(ro)G.obj.rescue={done:false};
  spawnCivs();G.learned=false;G.chat=null;G.papers=null;IMM.chatT=10;IMM.learnT=10;
  const ch=choices(),ix=MISSIONS.indexOf(MISSION);const after=k=>ix>MISSIONS.findIndex(q=>q.id===k);
  if(ch.medicine==='trade'&&after('m2'))for(const c of G.squad){if(c.key==='sparks')c.noise++;if(c.key==='ghost')c.smoke++;}
  if(ch.gaunt==='release'&&after('m4')&&MISSION.reinforce)G.reinforced=Math.min(G.reinforced+1,MISSION.reinforce.max);
  if(ch.ledger==='press'&&after('det'))G.edge=true;
  const lines=[];for(const[k,ck]of[['m2','medicine'],['m4','gaunt'],['det','ledger']])if(ch[ck]&&MISSIONS.indexOf(MISSION)===MISSIONS.findIndex(q=>q.id===k)+1)lines.push({who:'overlord',text:CHOICE_START[ch[ck]]});
  if(lines.length)setTimeout(()=>{if(UI.mode==='play'&&!G.over)queueDialogue(lines);},7000);
  RS.cp=snapshot();
};
const _checkObjectives=checkObjectives;checkObjectives=function(dt){for(const o of MISSION.objectives)if(!G.obj[o.id])G.obj[o.id]={done:false};return _checkObjectives(dt);};
const _completeObjective=completeObjective;completeObjective=function(o){const first=!G.obj[o.id]||!G.obj[o.id].done;_completeObjective(o);
  if(o.rescue&&first){const r=store.get('rescued',{});const nm=CAPTIVES[MISSION.id];
    RS.fx.push({type:'text',x:o.x,y:o.y,z:50,text:'FREED',t:1.6,max:1.6,col:'#7fe06b'});
    if(!r[MISSION.id]){r[MISSION.id]=1;store.set('rescued',r);addMerit(1);toast(`${nm.split(',')[0]} is free and slips away. +1 merit`,'#7fe06b');}
    else toast(`${nm.split(',')[0]} is free and slips away.`,'#7fe06b');
    G.civs&&G.civs.push({x:o.x,y:o.y,path:findPath(o.x,o.y,G.squad[0].x,G.squad[0].y)||[],st:'flee',wait:0,f:0,coat:'#b0a080',hat:false,tall:1,ph:0,tipper:false,tipped:true,bark:{text:'God bless you!',t:2.4}});}};
const _updateWorld=updateWorld;updateWorld=function(dt){_updateWorld(dt);if(G.demo||G.over)return;
  try{updateTimeOfDay();updateCivs(dt);updateChatter(dt);updatePapers(dt);updateLearning(dt);}catch(e){console.warn('imm',e);}};

/* render hooks (called from render.js) */
function immObjs(objs,v){if(!G||G.demo)return;
  for(const c of G.civs||[])if(inView(v,c.x,c.y))objs.push({k:c.x+c.y,d:x=>drawCiv(x,c)});
  const ro=MISSION.objectives.find(o=>o.id==='rescue');
  if(ro&&G.obj.rescue&&!G.obj.rescue.done&&inView(v,ro.x,ro.y))objs.push({k:ro.x+ro.y,d:c=>{const[px,py]=P(ro.x,ro.y);
    c.fillStyle='rgba(0,0,0,.35)';ell(c,px,py,9,4);c.fill();c.fillStyle='#4a5a6a';rr(c,px-6,py-20,12,16,3);c.fill();c.fillStyle='#5a3a26';c.beginPath();c.arc(px,py-24,5,0,TAU);c.fill();
    c.strokeStyle='#d9c27a';c.lineWidth=1.5;c.beginPath();c.moveTo(px-7,py-12);c.lineTo(px+7,py-10);c.stroke();
    label(c,'CAPTIVE',px,py-36+Math.sin(NOW*3)*2,'#7fe06b',10);}});}
function immOverlay(ctx){if(!G||G.demo)return;drawFog(ctx);
  if(G.papers){const p=G.papers;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(VW/2-110,78,220,30);ctx.fillStyle='#ffcf6a';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
    ctx.fillText(`PAPERS CHECK · stand still · ${Math.max(0,p.t).toFixed(1)}s`,VW/2,98);}}

/* ---------- 10 · PLAN MODE POLISH ---------- */
const _planChanged=planChanged;planChanged=function(){_planChanged();if(G&&G.plan.on){sfx('ui');
  if(!store.get('tip_plan',false)){store.set('tip_plan',true);toast('PLAN MODE: time is frozen. Give each crew member one order, then tap GO to fire them all at once.','#ffcf6a');}}};
const _deploy=deploy;deploy=function(i){_deploy(i);
  if(!MISSION.training&&!store.get('tip_plan',false))setTimeout(()=>{if(UI.mode==='play'&&!G.plan.on)toast('Try PLAN (Space): freeze time, line up a double takedown, then GO.','#ffcf6a');},13000);};

/* ---------- 15 · PHOTO ALBUM ---------- */
function snapAlbum(){
  try{const w=360,h=Math.round(w*cv.height/cv.width),o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.drawImage(cv,0,0,w,h);
    x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,h-22,w,22);x.fillStyle='#fff';x.font='bold 12px sans-serif';x.fillText(`${MISSION.name.toUpperCase()} · ${fmtT(G.time)}`,8,h-7);
    const a=store.get('album',{});a[MISSION.id]={img:o.toDataURL('image/jpeg',.62),at:Date.now(),name:MISSION.name,sub:MISSION.sub,silent:G.stats.silent,alarms:G.stats.alarms,lethal:G.stats.lethal};store.set('album',a);}catch(e){}
}
const _endMission=endMission;endMission=function(win){if(win&&!G.over&&!G.demo&&!MISSION.training)snapAlbum();return _endMission(win);};

/* ---------- 8 · FINALE MONTAGE ---------- */
const _showEpilogue=showEpilogue;showEpilogue=function(){
  const pages=MISSIONS.filter(m=>!m.training&&won(m.id));let i=0;
  const ch=choices(),extra=['medicine','gaunt','ledger'].map(k=>CHOICE_EPI[ch[k]]).filter(Boolean);
  const run=()=>{const base=EPILOGUE.lines;EPILOGUE.lines=base.concat(extra);_showEpilogue();EPILOGUE.lines=base;};
  if(!pages.length)return run();UI.mode='menu';
  const step=()=>{if(i>=pages.length){run();return;}
    screen(`<div class="montage"><div class="mTag">THE STORY SO FAR · ${i+1}/${pages.length}</div>${newsHtml(pages[i])}<button class="btn" id="mtS">Skip ▸</button></div>`);
    btn('mtS',()=>{i=pages.length;clearTimeout(IMM.mt);step();});i++;IMM.mt=setTimeout(step,2600);};
  step();
};

/* ---------- 14 · PARALLAX LOOK-AROUND IN CUTSCENES ---------- */
(function(){const R=document.documentElement.style;let tx=0,ty=0,x=0,y=0;
  addEventListener('mousemove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;});
  addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tx=Math.max(-1,Math.min(1,e.gamma/25));ty=Math.max(-1,Math.min(1,(e.beta-40)/25));});
  (function loop(){x+=(tx-x)*.08;y+=(ty-y)*.08;R.setProperty('--px',x.toFixed(3));R.setProperty('--py',y.toFixed(3));requestAnimationFrame(loop);})();})();

/* ---------- 7 · HISTORY ARCHIVE ---------- */
const HISTORY_CARDS=[
  {id:'tenpoint',after:'m0',title:'The Ten-Point Program · October 1966',text:'Huey P. Newton and Bobby Seale founded the Black Panther Party for Self-Defense in Oakland in October 1966. Their Ten-Point Program demanded jobs, decent housing, education, an end to police brutality, and "land, bread, housing, education, clothing, justice and peace."'},
  {id:'paper',after:'m1',title:'The Black Panther newspaper · 1967',text:'The Party\'s weekly paper first came out in April 1967. Minister of Culture Emory Douglas gave it its look: thick black outlines, bold color and fierce, dignified portraits of ordinary people. At its peak it sold more than 100,000 copies a week.'},
  {id:'clinics',after:'m2',title:'People\'s Free Medical Clinics',text:'Starting in 1969, Party chapters opened free health clinics across the country, staffed by volunteer doctors and nurses. In 1971 the Party launched a national campaign to test Black Americans for sickle cell anemia, a disease the medical system had largely ignored.'},
  {id:'breakfast',after:'m3',title:'Free Breakfast for Children · 1969',text:'The first Free Breakfast for Children Program opened in January 1969 at St. Augustine\'s Church in Oakland. By the end of that year Party volunteers were feeding thousands of children every school morning in cities across the country. Federal school breakfast programs later expanded.'},
  {id:'rainbow',after:'m4',title:'Fred Hampton & the Rainbow Coalition',text:'In 1969 Fred Hampton, chairman of the Illinois Party, built the original Rainbow Coalition with the Young Lords and the Young Patriots: Black, Puerto Rican and poor white organizations working together. He was killed in a police raid on December 4, 1969. He was 21.'},
  {id:'labor',after:'det',title:'Detroit: the League of Revolutionary Black Workers',text:'In Detroit, Black auto workers formed the Dodge Revolutionary Union Movement (DRUM) in 1968 and the League of Revolutionary Black Workers in 1969, organizing against dangerous conditions and discrimination on the assembly lines.'},
  {id:'p21',after:'m5',title:'The Panther 21',text:'In April 1969, twenty-one New York Panthers were indicted on conspiracy charges. Bail was set at $100,000 each. After one of the longest trials in New York history, the jury acquitted every defendant on every charge in May 1971, after less than an hour of deliberation on the verdicts.'},
  {id:'cointel',after:'m6',title:'COINTELPRO revealed · 1971',text:'In March 1971, activists broke into an FBI field office in Media, Pennsylvania, and mailed stolen files to newspapers. The files exposed COINTELPRO, a secret FBI program to surveil, infiltrate and disrupt political groups, including the Black Panther Party.'},
  {id:'algiers',after:'cas',title:'The International Section in Algiers',text:'Algeria, independent since 1962, hosted liberation movements from around the world. In 1970 the Party opened its International Section in Algiers, led by Eldridge and Kathleen Cleaver, and the Algerian government gave it the status of an embassy.'},
  {id:'women',after:'m7',title:'The women of the Party',text:'By the early 1970s, women made up a majority of the Party\'s members. Elaine Brown led the Party from 1974 to 1977. Ericka Huggins directed the Oakland Community School, one of the most praised schools in California.'}];
function showArchive(back){
  const open=HISTORY_CARDS.filter(h=>won(h.after)).length;
  screen(`<div class="panel"><h2>HISTORY ARCHIVE</h2><p>Real history behind the fiction. Each mission you finish opens a file: <b>${open}/${HISTORY_CARDS.length}</b>.</p>
    ${HISTORY_CARDS.map(h=>won(h.after)?`<div class="dos hist"><b>${h.title}</b><p>${h.text}</p></div>`:`<div class="dos lock">🔒 Finish ${MISSIONS.find(m=>m.id===h.after).name} to open this file</div>`).join('')}
    <div class="row"><button class="btn" id="arD">Field intel (Dossier)</button><button class="btn big" id="arB">Back</button></div></div>`);
  btn('arB',back);btn('arD',()=>showDossier(()=>showArchive(back)));
}

/* ---------- 5 · WBPP · THE PEOPLE'S RADIO ---------- */
const ADS=['This hour is brought to you by Sister Odessa\'s Beauty Parlor on Fifty-Fifth. Pressing, curling, and the best gossip on the South Side.',
  'Free Breakfast for Children, every school morning at seven. Grits, eggs, toast and milk. No questions, no forms. Just come hungry.',
  'Deacon Lou\'s Auto Repair. If HALBERD shot it, Lou can fix it. Probably.',
  'The People\'s Free Clinic is open Saturdays. Blood pressure, sickle cell testing, and a nurse who will actually listen to you.',
  'Freedom Books on Lenox Avenue. Read up. Then pass it on.'];
const DJ=['You\'re locked in to WBPP, ninety-eight point three, the voice of the block. This is Brother Midnight, keeping you company till the sun comes up.',
  'If you\'re just tuning in, turn it up and lock your doors. Not because of us. Because of them.',
  'Here\'s one for the night-shift nurses and the breakfast cooks. Y\'all are the real army.'];
function radioSegments(){
  const segs=[{k:'DJ',t:DJ[0]}],ch=choices();
  for(const m of MISSIONS){if(m.training||!won(m.id)||!HEADLINES[m.id])continue;const h=HEADLINES[m.id];segs.push({k:'NEWS',t:`News on the hour. ${h[0].charAt(0)+h[0].slice(1).toLowerCase()}. ${h[1]}`});}
  if(ch.medicine==='clinic')segs.push({k:'CALL-IN',t:'Caller from Pasadena: "I just want to thank whoever brought them vaccines back. My grandbaby got her shots Saturday."'});
  if(ch.medicine==='trade')segs.push({k:'NEWS',t:'Police say a shipment of hospital morphine is still missing. HALBERD says it was stolen. Nobody on this block believes a word HALBERD says.'});
  if(ch.gaunt==='testify')segs.push({k:'NEWS',t:'Word is a HALBERD insider is talking to lawyers. Somebody downtown is very, very nervous tonight.'});
  if(ch.gaunt==='release')segs.push({k:'NEWS',t:'HALBERD raided an empty warehouse on Forty-Seventh Street last night. Again. Third time this month. Somebody\'s feeding them bad maps.'});
  if(ch.ledger==='press')segs.push({k:'NEWS',t:'The Amsterdam News front page has Harlem talking: a purchase ledger showing HALBERD bought the very guns it claims it "found" in Party offices.'});
  if(ch.ledger==='defense')segs.push({k:'NEWS',t:'Lawyers for the Panther 21 say they have new evidence. They won\'t say what. They are smiling.'});
  segs.push({k:'AD',t:pick(ADS)},{k:'DJ',t:pick(DJ.slice(1))},{k:'AD',t:pick(ADS)});
  return segs;
}
function crackle(){try{const a=AUDIO.ctx;if(!a)return;const len=a.sampleRate*.5|0,b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*.25*(1-i/len);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2200;g.gain.value=.4;s.connect(f);f.connect(g);g.connect(AUDIO.master);s.start();}catch(e){}}
const _musicLevel=musicLevel;musicLevel=function(){if(UI.radio&&UI.mode!=='play')return 1;return _musicLevel();};
function showRadio(back){
  const segs=radioSegments();let i=0;UI.radio=true;
  const leave=()=>{UI.radio=false;stopSpeech();clearTimeout(IMM.rt);back();};
  const draw=()=>{const s=segs[i];crackle();
    screen(`<div class="panel radio"><div class="dial"><b>WBPP</b><span>98.3 FM · THE PEOPLE'S STATION</span><i style="left:${10+i/segs.length*80}%"></i></div>
      <div class="onair">● ON AIR · ${s.k}</div><p class="rTxt">${s.t}</p>
      <div class="scDots">${segs.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
      <div class="row"><button class="btn big" id="rN">Next ▸</button><button class="btn" id="rX">Turn it off</button></div></div>`);
    speakLine('narrator',s.t);btn('rN',()=>{i=(i+1)%segs.length;draw();});btn('rX',leave);
    clearTimeout(IMM.rt);IMM.rt=setTimeout(()=>{if(UI.radio&&OV.querySelector('.radio')){i=(i+1)%segs.length;draw();}},Math.max(6000,s.t.length*70));};
  draw();
}

/* ---------- 4 · THE OFFICE (home base hub) ---------- */
const CREW_TALK={
  overlord:['You\'re mercenaries. I know that. I\'m paying you because I can\'t afford to lose any more volunteers.','The breakfast program fed four hundred kids this week. Some of that is on you.','Vale doesn\'t hate us. That\'s what scares me. To him we\'re just a contract.','When this is over, I want to go back to teaching. Fourth grade. Fractions.'],
  hawk:['I did two tours. Came home and couldn\'t get a job sweeping floors. Rhodes pays on Fridays. That\'s my politics.','A kid at the breakfast asked me if I was a Panther. Didn\'t know what to tell him.','My mama prayed for me every night in \'Nam. She\'d be praying harder now.','Don\'t call me a hero. Heroes don\'t get paid.'],
  ghost:['I count breaths before every shot. Four in, hold, four out.','Rhodes reminds me of my aunt in Port-au-Prince. She ran a school out of her kitchen.','I\'ve never missed. I\'ve chosen not to shoot. Different thing.','After Chicago, I sent half my pay to the clinic. Don\'t tell Deacon.'],
  sparks:['Twenty-two years on the line at Hollis. Then they automated my job and the union shrugged.','A charge is just a promise you make to a wall.','I keep a list of everyone HALBERD put out of work. It\'s long.','My granddaughter thinks I fix cars for a living. Let\'s keep it that way.'],
  drift:['Water doesn\'t care what color you are. Only how long you can hold your breath.','My daddy fished the Gulf. HALBERD\'s contractors bought the dock out from under him.','Brooklyn harbor tastes like diesel and pennies.','You notice the guards never look down at the water? Arrogance.'],
  veil:['A uniform is just a costume everybody agrees to believe.','I learned French in Paris and lying in Washington.','The trick to a papers check: stand like you\'re bored. Bored people are never guilty.','Vale and I have met. He doesn\'t remember. I do.'],
  wren:['I\'m a doctor. I patch up whoever\'s bleeding. That includes HALBERD boys.','We tested two hundred people for sickle cell last Saturday. Two hundred!','Rhodes is my sister. Yes, she was bossy as a child too.','Every free clinic is a protest that also takes your blood pressure.']};
function showOffice(back){
  const done=MISSIONS.filter(m=>!m.training&&won(m.id)).length,ch=choices(),album=store.get('album',{}),bg=ART.ui.title;
  const crew=['overlord','hawk','ghost','sparks','drift','veil','wren'].filter(k=>k==='overlord'||MISSIONS.some(m=>won(m.id)&&m.squad.some(s=>s.key===k))||k==='hawk'||k==='ghost'||k==='sparks');
  const pick1=['medicine','gaunt','ledger'].filter(k=>ch[k]).map(k=>{const C=Object.values(CHOICES).find(c=>c.key===k);return`<li><b>${C.title}</b>: ${C.opts.find(o=>o.v===ch[k]).label}</li>`;}).join('');
  screen(`<div class="panel office"><div class="ofHead" style="background-image:linear-gradient(#0008,#000d),url(${bg?bg.src:''})"><small>BLACK PANTHER PARTY · STOREFRONT OFFICE</small><h2>THE OFFICE</h2><p>Leaflets drying on a line. A mimeograph clacking. Somebody always has coffee on.</p></div>
    <h3>THE CREW · tap someone to talk</h3><div class="ofCrew">${crew.map(k=>`<button class="ofC" data-k="${k}"><canvas width="84" height="84" data-k="${k}"></canvas><span>${speaker(k).name}</span></button>`).join('')}</div>
    <div class="ofGrid">
      <button class="ofT" id="ofR"><b>📻 WBPP radio</b><small>News about your missions, call-ins and ads</small></button>
      <button class="ofT" id="ofW"><b>📰 Front-page wall</b><small>${done} front pages pinned up</small></button>
      <button class="ofT" id="ofA"><b>🗄 History archive</b><small>${HISTORY_CARDS.filter(h=>won(h.after)).length}/${HISTORY_CARDS.length} files open</small></button>
      <button class="ofT" id="ofP"><b>📷 Photo album</b><small>${Object.keys(album).length} snapshots</small></button></div>
    ${pick1?`<h3>DECISIONS YOU MADE</h3><ul class="ofDec">${pick1}</ul>`:''}
    <p style="font-size:12px;color:#8a9aac">Neighbors rescued: ${Object.keys(store.get('rescued',{})).length}/${Object.keys(CAPTIVES).length}</p>
    <div class="row"><button class="btn big" id="ofB">Back</button></div></div>`);
  OV.querySelectorAll('canvas[data-k]').forEach(cn=>drawPortrait(cn,cn.dataset.k,false));
  const me=()=>showOffice(back);
  OV.querySelectorAll('.ofC').forEach(b=>b.onclick=()=>{ac();const k=b.dataset.k,L=CREW_TALK[k],n=store.get('talk_'+k,0),open=Math.min(L.length,1+Math.floor(done/2));
    store.set('talk_'+k,n+1);showScene([{who:k,text:L[n%open]}],{title:'THE OFFICE',after:me});});
  btn('ofR',()=>showRadio(me));btn('ofW',()=>showWall(me));btn('ofA',()=>showArchive(me));btn('ofP',()=>showAlbum(me));btn('ofB',back);
}
function showWall(back){
  const pages=MISSIONS.filter(m=>!m.training&&won(m.id));
  screen(`<div class="panel"><h2>FRONT-PAGE WALL</h2>${pages.length?pages.map(m=>newsHtml(m)).join(''):'<p>Nothing pinned up yet. Finish a mission and the Dispatch will cover it.</p>'}
    <div class="row"><button class="btn big" id="wB">Back</button></div></div>`);btn('wB',back);
}
function showAlbum(back){
  const a=store.get('album',{}),ks=MISSIONS.map(m=>m.id).filter(k=>a[k]);
  screen(`<div class="panel"><h2>PHOTO ALBUM</h2><p>A snapshot from the end of every mission you win. Replay a mission to retake its photo.</p>
    <div class="album">${ks.length?ks.map(k=>{const p=a[k];return`<figure><img src="${p.img}" alt="${p.name}"><figcaption><b>${p.name}</b><br>${p.sub}<br>${p.alarms?p.alarms+' alarm'+(p.alarms>1?'s':''):'no alarms'} · ${p.lethal?p.lethal+' lethal':'no lives taken'}</figcaption></figure>`;}).join(''):'<p>No photos yet.</p>'}</div>
    <div class="row"><button class="btn big" id="alB">Back</button></div></div>`);btn('alB',back);
}
/* entry points: title + campaign screens */
const _showTitle=showTitle;showTitle=function(){_showTitle();const b=$('tDos');if(b){b.insertAdjacentHTML('beforebegin','<button class="btn big" id="tOff">The Office</button>');btn('tOff',()=>showOffice(showTitle));}};
const _showMissions=showMissions;showMissions=function(){_showMissions();const b=$('mBack');if(b&&!$('mOff')){b.insertAdjacentHTML('afterend','<button class="btn" id="mOff">The Office</button>');btn('mOff',()=>showOffice(showMissions));}};
