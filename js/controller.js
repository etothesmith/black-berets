/* Black Berets: simple on-screen controller for phones and tablets.
   A clean, console-style layout instead of a screen full of buttons:
     left thumb   – floating stick (appears where you touch, bottom-left)
     right thumb  – four buttons in a diamond:  ACT (bottom) · RUN/ROLL (right) · CROUCH (left) · SKILLS (top)
     top centre   – SELECT (map, squad, camera, plan, vision cones, fast-forward) and START (pause menu)
     top corners  – the objective (left) and the active crew member with ◀ ▶ to switch (right)
   Tapping the world still moves, targets and opens rings as before. Everything else is in SELECT or START. */
if(SETTINGS.padUI==null)SETTINGS.padUI=true;
const PC={stickId:null,c0:null,runHold:null,map:false};
function padWanted(){return SETTINGS.padUI!==false&&isTouch()&&UI.mode==='play'&&G&&!G.demo&&!UI.tour&&!UI.photo;}
(function buildPad(){const d=document.createElement('div');d.id='pc';
  d.innerHTML=`
  <div id="pcObj"><b id="pcObjT"></b><span id="pcHeat"></span></div>
  <div id="pcMid"><button id="pcSel" aria-label="Select menu"><i></i><i></i><i></i></button><button id="pcStart" aria-label="Start: pause menu"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>
  <div id="pcCrew"><button id="pcL" aria-label="Previous crew member">◀</button><div id="pcWho"><img id="pcImg" alt=""><span><b id="pcName"></b><em id="pcHp"></em></span></div><button id="pcR" aria-label="Next crew member">▶</button></div>
  <div id="pcZone"><div id="pcBase"><div id="pcKnob"></div></div></div>
  <div id="pcPad">
    <div id="pcHint"></div>
    <button id="pcSk" class="pb" aria-label="Skills">${icon('charge')}<small>SKILLS</small></button>
    <button id="pcCr" class="pb" aria-label="Crouch">${icon('crouch')}<small>CROUCH</small></button>
    <button id="pcRn" class="pb" aria-label="Tap to roll, hold to run">${icon('run')}<small>RUN</small></button>
    <button id="pcAct" class="pb" aria-label="Action">${icon('interact')}<small>ACT</small></button>
  </div>
  <button id="pcGo">▶ GO</button><div id="pcMenu"></div>`;
  document.body.appendChild(d);
  const zone=$('pcZone'),base=$('pcBase'),knob=$('pcKnob'),R=50;
  zone.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ac();PC.stickId=e.pointerId;try{zone.setPointerCapture(e.pointerId);}catch(_){}PC.c0={x:e.clientX,y:e.clientY};
    const zr=zone.getBoundingClientRect();base.style.left=(e.clientX-zr.left)+'px';base.style.top=(e.clientY-zr.top)+'px';base.classList.add('on');knob.style.transform='translate(-50%,-50%)';INPUT.src='touch';});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==PC.stickId||!PC.c0)return;e.preventDefault();const c0=PC.c0;let dx=e.clientX-c0.x,dy=e.clientY-c0.y;const dd=Math.hypot(dx,dy);
    if(dd>R*1.4){const k=(dd-R*1.4)/dd;c0.x+=dx*k;c0.y+=dy*k;const zr=zone.getBoundingClientRect();base.style.left=(c0.x-zr.left)+'px';base.style.top=(c0.y-zr.top)+'px';dx=e.clientX-c0.x;dy=e.clientY-c0.y;}
    const m=Math.min(1,Math.hypot(dx,dy)/R),a=Math.atan2(dy,dx);knob.style.transform=`translate(calc(-50% + ${Math.cos(a)*m*R}px),calc(-50% + ${Math.sin(a)*m*R}px))`;
    const[x,y]=radial(Math.cos(a)*m,Math.sin(a)*m);INPUT.stick={x,y:-y};INPUT.src='touch';});
  const end=e=>{if(e.pointerId!==PC.stickId)return;PC.stickId=null;base.classList.remove('on');INPUT.stick={x:0,y:0};};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  const btn=(id,down,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ac();b.classList.add('down');vib(10);down&&down(e,b);});
    const u=e=>{if(!b.classList.contains('down'))return;b.classList.remove('down');up&&up(e,b);};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('pointerleave',u);
    b.addEventListener('click',e=>e.stopPropagation());};
  btn('pcAct',()=>{if(UI.dlg)advanceDialogue();else if(UI.ring)closeRing();else INPUT.action();});
  btn('pcCr',()=>{setGait('crouch');padRefresh(true);});
  // RUN: hold to sprint, quick tap to roll
  btn('pcRn',()=>{PC.runHold=setTimeout(()=>{PC.runHold='on';INPUT.touchRun=true;padRefresh(true);},220);},
    ()=>{if(PC.runHold==='on'){INPUT.touchRun=false;}else{clearTimeout(PC.runHold);INPUT.roll();}PC.runHold=null;padRefresh(true);});
  btn('pcSk',(e,b)=>{const c=sel();if(!c||c.dead)return;const r=b.getBoundingClientRect();const list=(SKILLS[c.key]||[]);
    if(!list.length){toast(`${cmdName(c)} has no special skills.`);return;}
    openRing(r.left+r.width/2-40,r.top-20,list.map(s=>({icon:s.icon||s.k,label:s.label+(s.count&&c[s.count]!=null?` ${c[s.count]}`:''),fn:()=>INPUT.skill(s.k)})));});
  btn('pcL',()=>{cycleCrew(-1);padRefresh(true);});btn('pcR',()=>{cycleCrew(1);padRefresh(true);});
  btn('pcStart',()=>{if(UI.ring)closeRing();if(G&&G.skill){G.skill=null;refreshSkills();}pause();});
  btn('pcSel',()=>padMenu(!PC.menu));
  btn('pcGo',()=>{if(G.plan.on)togglePlan();});
  $('pcObj').addEventListener('click',e=>{e.stopPropagation();if(!G)return;const L=MISSION.objectives.filter(o=>!(G.obj[o.id]&&G.obj[o.id].done)).map(o=>'• '+o.text);toast(L.length?L.join('  '):'Head for the exit.','#ffe9a0');});
  $('pcWho').addEventListener('click',e=>{e.stopPropagation();cycleCrew(1);padRefresh(true);});
})();
function padMap(on){PC.map=on;document.body.classList.toggle('pcMap',on);const S=on?Math.round(Math.min(innerWidth*.7,innerHeight*.8/.62)):140;MINI.S=S;const cv=$('mini');if(cv){cv.width=0;cv.style.width=on?S+'px':'';cv.style.height=on?Math.round(S*.62)+'px':'';}drawMinimap();}
let PC_last='';
function padRefresh(force){const on=!!padWanted();document.body.classList.toggle('padUI',on);if(!on){if(PC.map)padMap(false);return;}
  const c=sel();const o=MISSION.objectives.find(q=>!(G.obj[q.id]&&G.obj[q.id].done));const ot=o?o.text:'Head for the exit';
  const H=G.heat&&G.heat.lvl?'★'.repeat(G.heat.lvl):'';const hp=c?'▮'.repeat(Math.max(0,c.hp))+'▯'.repeat(Math.max(0,(c.maxHp||3)-c.hp)):'';
  const hint=INPUT.aimTarget?String(INPUT.aimTarget()||'').replace(/\[[^\]]*\]\s*/,''):'';
  const key=[ot,H,c&&c.id,hp,c&&c.gait,INPUT.touchRun,hint,G.plan.on].join('|');if(!force&&key===PC_last)return;PC_last=key;
  $('pcObjT').textContent=ot;$('pcHeat').textContent=H;
  if(c){$('pcName').textContent=cmdName(c);$('pcName').style.color=SQUAD_DEFS[c.key].color;$('pcHp').textContent=hp;const pi=ART.ui&&ART.ui['portrait_'+c.key];const src=pi&&(pi.src||pi.currentSrc);if(src&&$('pcImg').src!==src)$('pcImg').src=src;}
  $('pcCr').classList.toggle('lit',!!(c&&c.gait==='crouch'));$('pcRn').classList.toggle('lit',!!INPUT.touchRun);
  $('pcHint').textContent=hint;$('pcHint').style.opacity=hint?1:0;$('pcAct').classList.toggle('ready',!!hint);
  document.body.classList.toggle('pcPlan',!!G.plan.on);}
const PC_updateHUD=updateHUD;updateHUD=function(){PC_updateHUD();if((PC.t=(PC.t||0)+1)%6===0)padRefresh();};
const PC_refreshVpad=refreshVpad;refreshVpad=function(){PC_refreshVpad();padRefresh();if(document.body.classList.contains('padUI')){const v=$('vpad');if(v)v.classList.remove('on');document.body.classList.remove('vpadOn');}};
addEventListener('resize',()=>{if(PC.map)padMap(true);padRefresh(true);});
addEventListener('change',e=>{if(e.target&&e.target.dataset&&e.target.dataset.k==='padUI')setTimeout(()=>refreshVpad(),0);},true);
function padMenu(on){PC.menu=on;const m=$('pcMenu');if(!on){m.classList.remove('on');return;}
  const items=[['map',PC.map?'Hide map':'Map',()=>padMap(!PC.map)],['squad','Squad orders',()=>{const r=$('pcSel').getBoundingClientRect();sqMenu(r.left+r.width/2,r.bottom+110);}],
    ['view','Camera: '+({iso:'top-down','3rd':'3rd person','1st':'1st person'}[V3.mode]||V3.mode),()=>V3.cycle()],['plan',G.plan.on?'Plan: GO':'Plan moves',()=>togglePlan()],
    ['cones','Vision cones',()=>toggleCones()],['fast',UI.speed===2?'Normal speed':'Fast forward',()=>toggleFast()]];
  m.innerHTML=items.map(([k,l],i)=>`<button data-i="${i}">${l}</button>`).join('');m.classList.add('on');
  m.querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ac();vib(10);padMenu(false);items[+b.dataset.i][2]();padRefresh(true);}));}
addEventListener('pointerdown',e=>{if(PC.menu&&!e.target.closest('#pcMenu')&&!e.target.closest('#pcSel'))padMenu(false);},true);
const PC_pause=pause;pause=function(){PC_pause.apply(this,arguments);padMenu(false);if(PC.map)padMap(false);padRefresh(true);};
const PC_resume=resume;resume=function(){PC_resume.apply(this,arguments);padRefresh(true);};
const PC_endMission=endMission;endMission=function(w){PC_endMission(w);padMenu(false);if(PC.map)padMap(false);setTimeout(()=>padRefresh(true),50);};
/* the big map: tap a spot to jump the camera there, and the map closes */
$('mini')&&$('mini').addEventListener('pointerup',()=>{if(PC.map)setTimeout(()=>padMap(false),60);});
