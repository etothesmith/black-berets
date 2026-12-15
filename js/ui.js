'use strict';
/* ============================================================
   UI — touch-first input, HUD, action ring, Plan Mode, screens.
   Phone:  tap = select / move / act    double-tap ground = run
           drag = pan    pinch = zoom   long-press guard = watch
   Keys:   1-3 select · C crouch · R run · Q/E/F skills · Space plan/GO
           V cones · Z rewind · F5 save · F9 load · P/Esc pause · WASD pan
   ============================================================ */
const UI={mode:'title',dirty:true,ring:null,lastTap:null};
const $=id=>document.getElementById(id);
const ICON={
  rewind:'M11 18l-6-6 6-6M19 18l-6-6 6-6', save:'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  menu:'M5 7h14M5 12h14M5 17h14', crouch:'M14 6.5a1.8 1.8 0 1 0 0 .1M7 19h4l2-4 3 4h3M9 12l4-2 3 3', run:'M14 4.5a1.8 1.8 0 1 0 0 .1M6 20l3.5-5 3 2 2.5 3M7 10l4-3 3 2 2 3h3M11 7l-1 6',
  knife:'M5 19l8-8M13 11l6-7 1 1-5 8zM5 19l-1 1', carry:'M8 8h8v4H8zM6 20l2-8M18 20l-2-8M12 4v4', drop:'M12 4v12M7 11l5 5 5-5M5 20h14',
  whistle:'M3 13h9a4 4 0 1 1-4 4M12 13l5-4M16 7l3 2M19 5v2', shoot:'M12 3v5M12 16v5M3 12h5M16 12h5M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  smoke:'M6 17a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1.5A4 4 0 0 1 18 17zM9 20h6', noise:'M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11',
  charge:'M10 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM13 9l3-3M16 6l1-2 2 1', take:'M7 12V6a1.5 1.5 0 0 1 3 0v5M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6a1.5 1.5 0 0 1 3 0v6c0 4-2 7-6 7s-5-2-6-5l-1-3a1.5 1.5 0 0 1 3-1l1 2',
  watch:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  harpoon:'M3 21l14-14M17 7l1-4 3 3-4 1M14 6l4 4M6 18l-2-2', limpet:'M5 15a7 4 0 0 0 14 0zM12 11V6M9 6h6M4 19h16',
  distract:'M4 5h12v8H9l-4 3v-3H4zM15 9h5v7h-1v3l-3-3h-3', sedate:'M5 19l4-4M8 12l4 4M10 10l6-6 4 4-6 6zM15 5l4 4',
  uniform:'M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4z', interact:'M14 6a4 4 0 0 0-5 5l-5 5 3 3 5-5a4 4 0 0 0 5-5l-3 2-2-2z', intel:'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7'
};
const icon=k=>`<svg class="i" viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>`;
const SKILLS={
  hawk:[{k:'knife',label:'Knife',key:'Q',target:'guard'},{k:'carry',label:'Carry',key:'E',target:'body'},{k:'whistle',label:'Whistle',key:'F',instant:true}],
  ghost:[{k:'shoot',label:'Shoot',key:'Q',target:'guard',count:'ammo'},{k:'smoke',label:'Smoke',key:'E',target:'ground',count:'smoke'},{k:'overwatch',label:'Overwatch',icon:'watch',key:'F',instant:true}],
  sparks:[{k:'noise',label:'Noise',key:'Q',target:'ground',count:'noise'},{k:'charge',label:'Charge',key:'E',target:'objective',count:'charges'}],
  drift:[{k:'shoot',label:'Speargun',icon:'harpoon',key:'Q',target:'guard',count:'ammo'},{k:'charge',label:'Limpet',icon:'limpet',key:'E',target:'objective',count:'charges'}],
  wren:[],
  veil:[{k:'distract',label:'Distract',key:'Q',target:'guard'},{k:'sedate',label:'Sedate',key:'E',target:'guard',count:'sedate'},{k:'uniform',label:'Uniform',key:'F',target:'body'}]
};
const HINTS={knife:'Tap a guard: DEACON sneaks up and takes him down (tap a guard instead for Choke, the non-lethal option)',carry:'Tap a body to pick it up',shoot:'Tap a guard within 9 tiles with a clear shot',
  smoke:'Tap the ground (7 tiles max) to throw smoke, which blocks sight',noise:'Tap the ground (7 tiles max) to throw a noisemaker',charge:'Tap the target to plant the explosive',
  distract:'Tap a rifleman: VELVET walks over and keeps him talking (he turns his back)',sedate:'Tap a guard next to VELVET: silent, but witnesses blow her cover',uniform:'Tap a body to take its uniform'};

/* ---------- toasts ---------- */
function toast(msg,color='#fff'){const el=document.createElement('div');el.className='toast';el.style.borderColor=color;el.textContent=msg;
  const box=$('toasts');box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),3000);}
function hudDirty(){UI.dirty=true;}

/* ---------- squad cards ---------- */
function drawPortrait(canvas,key,dead){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  const im=ART.ui['portrait_'+key];
  if(im)c.drawImage(im,0,0,w,h);
  else{const P_=PORTRAIT_LOOK[key]||PORTRAIT_LOOK.hawk,g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,P_.bg||'#1c2a3c');g.addColorStop(1,'#0a0f16');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.save();c.scale(w/60,h/60);
    c.fillStyle=P_.uniform;ell(c,30,64,26,18);c.fill();c.fillStyle=shade(P_.uniform,-.3);c.fillRect(24,40,12,10);
    if(P_.hat==='afro'||P_.hat==='afroberet'){c.fillStyle='#17120e';ell(c,30,24,20,18);c.fill();}
    if(P_.hair){c.fillStyle=P_.hair;ell(c,30,27,14,15);c.fill();}
    c.fillStyle=P_.skin;ell(c,30,30,12,14);c.fill();c.fillStyle='#111';c.fillRect(24,29,3,2.4);c.fillRect(33,29,3,2.4);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(27,38,6,1.6);
    c.fillStyle=P_.hatColor;
    if(P_.hat==='beret'){c.beginPath();c.ellipse(32,18,15,6,-.2,0,TAU);c.fill();c.fillStyle='#c9a227';c.fillRect(20,18,3,3);}
    else if(P_.hat==='afro'||P_.hat==='afroberet'){c.fillStyle='#17120e';c.beginPath();c.ellipse(30,22,14,7,0,PI,0);c.fill();
      if(P_.hat==='afroberet'){c.fillStyle=P_.hatColor;c.beginPath();c.ellipse(33,8,15,5,-.15,0,TAU);c.fill();c.fillStyle='#c9a227';c.fillRect(22,8,3,3);}}
    else if(P_.hat==='headwrap'){c.beginPath();c.ellipse(30,17,15,10,0,PI,0);c.fill();c.fillRect(15,16,30,5);c.fillStyle=shade(P_.hatColor,.25);c.fillRect(16,12,28,2);c.beginPath();c.ellipse(40,10,5,4,.4,0,TAU);c.fill();}
    else if(P_.hat==='hood'){c.beginPath();c.ellipse(30,28,18,20,0,0,TAU);c.fill();c.fillStyle=P_.skin;ell(c,30,32,10,12);c.fill();c.fillStyle='#4a7aa0';c.fillRect(25,30,2.4,2);c.fillRect(33,30,2.4,2);}
    else if(P_.hat==='watch'){c.beginPath();c.ellipse(30,22,13,10,0,PI,0);c.fill();c.fillStyle=shade(P_.hatColor,.15);c.fillRect(17,19,26,5);c.fillStyle='#c4661c';c.fillRect(8,46,6,14);c.fillRect(46,46,6,14);}
    else if(P_.hat==='mask'){c.beginPath();c.ellipse(30,24,14,12,0,PI,0);c.fill();c.fillRect(16,23,28,3);c.fillStyle='rgba(120,200,220,.55)';rr(c,20,24,20,9,3);c.fill();c.strokeStyle='#0c1418';c.lineWidth=1.5;c.stroke();
      c.fillStyle='#e6c23a';c.fillRect(44,30,3,14);}
    else if(P_.hat==='scarf'){c.fillStyle='#2a1f12';c.beginPath();c.ellipse(30,22,14,9,0,PI,0);c.fill();c.fillStyle=P_.hatColor;c.fillRect(18,40,24,6);c.fillStyle='#b0303c';c.fillRect(27,35,6,2);}
    else if(P_.hat==='officer'){c.beginPath();c.ellipse(30,18,16,5,0,0,TAU);c.fill();c.fillRect(19,10,22,8);c.fillStyle='#111';c.beginPath();c.ellipse(30,21,12,3,0,0,TAU);c.fill();c.fillStyle='#d9b23a';c.fillRect(28,11,4,3);c.fillStyle='#d9b23a';c.fillRect(8,48,10,3);c.fillRect(42,48,10,3);}
    c.restore();}
  if(dead){c.fillStyle='rgba(120,0,0,.5)';c.fillRect(0,0,w,h);}
}
const PORTRAIT_LOOK={
  hawk:{uniform:'#2a2522',skin:'#5e3d28',hat:'beret',hatColor:'#121212',bg:'#2a1c18'},ghost:{uniform:'#33302c',skin:'#7a4c32',hat:'afroberet',hatColor:'#121212',bg:'#1c2430'},
  sparks:{uniform:'#3f4a5a',skin:'#4a2f1f',hat:'watch',hatColor:'#1d1d1d',bg:'#2a2418'},drift:{uniform:'#1d2a2e',skin:'#5a3a26',hat:'mask',hatColor:'#121c20',bg:'#123038'},
  veil:{uniform:'#4a1f3c',skin:'#8a5a3a',hat:'headwrap',hatColor:'#c99a2e',bg:'#2a1830'},
  wren:{uniform:'#d9d3c7',skin:'#6b4430',hat:'afro',hatColor:'#17120e',bg:'#30202a'},
  overlord:{uniform:'#1a1a1a',skin:'#6a4430',hat:'afroberet',hatColor:'#121212',bg:'#2b2418'},
  vale:{uniform:'#5a5a60',skin:'#e6c4a8',hat:'bare',hatColor:'#c9c9c9',hair:'#c9c9c9',bg:'#201818'},gaunt:{uniform:'#6a5d4a',skin:'#e0c0a0',hat:'officer',hatColor:'#4a4a48',bg:'#1c2024'}
};
const SPEAKER={overlord:{name:'CAPTAIN',full:'Capt. Ella Rhodes',color:'#ffcf6a'},vale:{name:'CYRUS VALE',full:'Cyrus Vale',color:'#ff8a5a'},gaunt:{name:'GAUNT',full:'Gaunt',color:'#c9b8a0'}};
const speaker=k=>SQUAD_DEFS[k]?{name:SQUAD_DEFS[k].name,color:SQUAD_DEFS[k].color}:SPEAKER[k]||{name:k.toUpperCase(),color:'#fff'};
function buildCards(){
  const box=$('cards');box.innerHTML='';box.classList.toggle('many',G.squad.length>=5);
  for(const c of G.squad){const s=SQUAD_DEFS[c.key],d=document.createElement('div');d.className='card';d.dataset.id=c.id;d.style.setProperty('--c',s.color);
    d.innerHTML=`<canvas width="108" height="108"></canvas><div class="nm" style="color:${s.color}">${s.name}</div><div class="hp">${'<i></i>'.repeat(c.maxHp)}</div><div class="ord">ORDER</div><div class="st"></div>`;
    d.addEventListener('click',()=>{if(UI.mode!=='play')return;ac();if(G.sel===c.id&&!c.dead){cam.follow=c.id;centerOn(c.x,c.y);}select(c.id);});box.appendChild(d);}
  for(const d of box.children)drawPortrait(d.querySelector('canvas'),G.squad[+d.dataset.id].key,false);
  cardsState();resize();
}
function cardsState(){document.querySelectorAll('.card').forEach(d=>{const c=G.squad[+d.dataset.id];if(!c)return;
  d.classList.toggle('sel',G.sel===c.id);if(c.dead&&!d.classList.contains('dead')){d.classList.add('dead');drawPortrait(d.querySelector('canvas'),c.key,true);}
  d.querySelectorAll('.hp i').forEach((i,n)=>i.classList.toggle('x',n>=c.hp));
  d.classList.toggle('hasord',!!(G.plan.on&&G.plan.orders[c.id]));
  d.style.opacity=c.freed===false?.55:'';
  const st=d.querySelector('.st');st.textContent=c.freed===false?'CAPTIVE':c.dead?'':c.carrying>=0?'BODY':c.distract>=0?'TALK':c.swim?'SWIM':c.gait==='crouch'?'LOW':c.gait==='run'?'RUN':c.disguised?'DISG':'';});}
function flashCard(id){const d=document.querySelector(`.card[data-id="${id}"]`);if(d){d.classList.remove('hurt');void d.offsetWidth;d.classList.add('hurt');}cardsState();}
function select(i){const c=G.squad[i];if(!c||c.dead)return;if(c.freed===false){toast('Free her first: pick the cell lock.');return;}if(G.sel!==i){sfx('select');if(Math.random()<.45)cbark(c,QUIPS[c.key]);}G.sel=i;G.skill=null;closeRing();cardsState();refreshSkills();}
/* ---------- skill bar ---------- */
function refreshSkills(){
  const box=$('skills');box.innerHTML='';const c=sel();if(!c)return;
  const mk=(ic,label,key,on,fn,dis,cnt)=>{const b=document.createElement('button');b.className='sk'+(on?' on':'');b.disabled=!!dis;
    b.innerHTML=`${icon(ic)}${label}${cnt!=null?` <span class="n">${cnt}</span>`:''}<small>${key}</small>`;b.addEventListener('click',e=>{e.stopPropagation();ac();fn();});box.appendChild(b);};
  mk('crouch','Crouch','C',c.gait==='crouch',()=>setGait('crouch'),c.dead||c.carrying>=0);
  mk('run','Run','R',c.gait==='run',()=>setGait('run'),c.dead||c.carrying>=0);
  for(const s of SKILLS[c.key]){let label=s.label,ic=s.icon||s.k,dis=c.dead,cnt=s.count?c[s.count]:null;
    if(s.k==='uniform'&&c.disguised)dis=true;if(s.k==='distract'&&!c.disguised)dis=true;
    if(s.k==='shoot'&&c.key==='ghost'&&G.skill==='shoot')label='Shoot';
    if(s.k==='carry'&&c.carrying>=0){label='Drop';ic='drop';}
    if(cnt!=null&&cnt<=0)dis=true;
    if(s.k==='charge'&&MISSION.objectives.every(o=>o.type!=='destroy'||G.obj[o.id].done))dis=true;
    mk(ic,label,s.key,G.skill===s.k||(s.k==='overwatch'&&c.overwatch),()=>useSkill(s.k),dis||(s.k==='overwatch'&&c.ammo<=0),cnt);}
  const h=$('hint');if(G.skill&&HINTS[G.skill]){h.textContent=HINTS[G.skill]+' · tap the button again to cancel';h.style.display='block';}else h.style.display='none';
  cardsState();
}
function setGait(g){const c=sel();if(!c||c.dead)return;if(c.carrying>=0){toast("Can't do that while carrying a body.");return;}c.gait=c.gait===g?'walk':g;sfx('ui');refreshSkills();}
function useSkill(k){
  const c=sel();if(!c||c.dead)return;closeRing();
  if(k==='carry'&&c.carrying>=0){issue(c,{t:'drop'});return;}
  if(k==='whistle'){issue(c,{t:'whistle'});return;}
  if(k==='overwatch'){issue(c,{t:'overwatch'});refreshSkills();return;}
  if(G.skill===k){G.skill=null;refreshSkills();return;}
  if(k==='knife'&&c.carrying>=0){toast('Drop the body first.');return;}
  if(k==='charge'){const targets=MISSION.objectives.filter(o=>o.type==='destroy'&&!G.obj[o.id].done);if(targets.length===1&&!G.plan.on&&false){issue(c,{t:'charge',oi:targets[0].id});return;}}
  G.skill=k;sfx('ui');refreshSkills();
}

/* ---------- HUD ---------- */
function updateHUD(){
  if(!UI.dirty&&(G.time*10|0)===UI._t)return;UI._t=G.time*10|0;UI.dirty=false;
  const objs=MISSION.objectives,main=objs.filter(o=>!o.optional),done=main.filter(o=>G.obj[o.id].done).length;
  const next=main.find(o=>!G.obj[o.id].done&&(o.needs||[]).every(id=>G.obj[id].done))||main.find(o=>!G.obj[o.id].done);
  $('objText').innerHTML=`<b>OBJECTIVE</b>${next?next.text:'Complete'}`;$('objCount').textContent=`${done}/${main.length} ▾`;
  $('objList').innerHTML=objs.map(o=>`<div class="${G.obj[o.id].done?'done':''} ${o.optional?'opt':''}"><span class="ck">${G.obj[o.id].done?'✓':'○'}</span><span>${o.text}${o.type==='timer'&&G.timer&&!G.obj[o.id].done?` (${fmtT(Math.ceil(G.timer.t))})`:''}</span></div>`).join('')
    +`<div class="opt" style="font-size:12px"><span class="ck"></span><span>${DIFFS[G.diff].name} · alarms raised: ${G.stats.alarms}</span></div>`;
  const wx=$('wx');if(G.wx){wx.className=G.wx.phase==='gust'?'on gust':'on';{const ic=THEME()==='arctic'?'❄':'☔',nm=THEME()==='arctic'?'BLIZZARD':'RAIN';wx.textContent=G.wx.phase==='gust'?ic+' DOWNPOUR: THEY CAN\'T SEE FAR':G.wx.phase==='warn'?ic+' DOWNPOUR INCOMING':ic+' '+nm;}}else wx.className='';
  document.body.classList.toggle('alarmed',G.alarm.t>0);
  const tm=$('timer');if(G.timer&&!G.obj[G.timer.id].done){tm.style.display='block';tm.textContent='⏱ '+fmtT(Math.ceil(G.timer.t));tm.classList.toggle('low',G.timer.t<60);}else tm.style.display='none';
  const al=$('alarm');if(G.alarm.t>0){al.style.display='block';al.textContent=(VW<520?'⚠ ':'ALARM ')+Math.ceil(G.alarm.t);}else al.style.display='none';
  const t=Math.floor(G.time);$('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('bCones').classList.toggle('on',G.showCones);$('bRewind').disabled=RS.hist.length<2;
  const tut=MISSION.tutorial&&MISSION.tutorial[G.tut.step];
  if(tut&&UI.mode==='play'){$('tut').style.display='block';$('tutStep').textContent=`TRAINING ${G.tut.step+1}/${MISSION.tutorial.length} · ${tut.title}`;$('tutText').innerHTML=tut.text;}
  else $('tut').style.display='none';
  let tb=$('tut').style.display==='block'?$('tut').getBoundingClientRect().bottom:($('top').getBoundingClientRect().bottom||50);
  for(const id of['alarm','timer']){const e=$(id);if(e.style.display==='block'&&VW<=520)tb=Math.max(tb,e.getBoundingClientRect().bottom);}
  $('toasts').style.top=(tb+6)+'px';$('tut').style.marginTop=(VW<=520&&(G.alarm.t>0||(G.timer&&!G.obj[G.timer.id].done)))?'34px':'0';
  cardsState();
}
function planChanged(){document.body.classList.toggle('planning',!!G.plan.on);cardsState();refreshSkills();}
function setHUD(show){for(const id of['top','bottom'])$(id).style.display=show?'':'none';if(!show){$('wx').className='';document.body.classList.remove('alarmed');closeDialogue();$('hint').style.display='none';$('tut').style.display='none';$('objList').classList.remove('open');closeRing();document.body.classList.remove('planning');}else resize();}
function onRestored(){G.skill=null;buildCards();refreshSkills();planChanged();hudDirty();closeRing();}

/* ---------- picking ---------- */
function pickAt(sx,sy){
  const k=1.35;let best=null,bd=1e9;
  const test=(kind,o,x,y,z,w,h,flat)=>{const[px,py]=toScreen(x,y,z);const zw=w*cam.zoom*k,zh=h*cam.zoom*k;
    if(Math.abs(sx-px)<zw&&sy<py+(flat?8:6)*cam.zoom*k&&sy>py-zh){const d=Math.hypot(sx-px,sy-(py-(flat?0:h*cam.zoom/2)));if(d<bd){bd=d;best={kind,o};}}};
  for(const c of G.squad)if(!c.dead)test('cmd',c,c.x,c.y,0,12,36);
  for(const g of G.guards){if(g.carriedBy>=0||g.stashed)continue;if(g.dead)test('body',g,g.x,g.y,g.z,15,9,true);else test('guard',g,g.x,g.y,g.z,g.dog?14:13,g.dog?22:40);}
  for(const it of G.items)if(!it.taken)test('item',it,it.x,it.y,0,14,14,true);
  if(!best)for(const o of MISSION.objectives){if((o.type!=='destroy'&&o.type!=='interact')||G.obj[o.id].done)continue;const[px,py]=toScreen(o.x,o.y);const t=tileAtF(o.x,o.y),tall=t==='R'||t==='M';
    if(Math.abs(sx-px)<30*cam.zoom&&sy<py+14*cam.zoom&&sy>py-(tall?175:30)*cam.zoom)best={kind:'target',o};}
  if(!best){for(const dy of[0,10,20]){const w=toGrid(sx,sy+dy*cam.zoom),tx=Math.floor(w.x),ty=Math.floor(w.y);if(tileAt(tx,ty)==='o'){best={kind:'drums',o:{x:tx+.5,y:ty+.5}};break;}}}
  return best;
}
/* ---------- action ring ---------- */
function openRing(sx,sy,opts){
  const r=$('ring');r.innerHTML=`<div class="rc" style="left:${sx}px;top:${sy}px"></div>`;
  const R=72,n=opts.length,start=-PI/2-(n-1)*.45;
  opts.forEach((o,i)=>{let a=start+i*.9,x=sx+Math.cos(a)*R,y=sy+Math.sin(a)*R;x=clamp(x,40,VW-40);y=clamp(y,90,VH-40);
    const b=document.createElement('button');b.className='rb'+(o.cls?' '+o.cls:'');b.style.left=x+'px';b.style.top=y+'px';b.innerHTML=icon(o.icon)+o.label;
    b.addEventListener('pointerup',e=>{e.stopPropagation();closeRing();o.fn();});r.appendChild(b);});
  r.classList.add('open');UI.ring=true;
}
function closeRing(){const r=$('ring');r.classList.remove('open');r.innerHTML='';UI.ring=false;}
$('ring').addEventListener('pointerup',e=>{if(e.target.id==='ring')closeRing();});
function contextActions(hit,c){
  const opts=[];
  if(hit.kind==='target'&&hit.o.type==='interact'){opts.push({icon:'interact',label:hit.o.verb||'Use',fn:()=>issue(c,{t:'interact',oi:hit.o.id})});return opts;}
  if(hit.kind==='guard'){const g=hit.o;
    if(c.key==='hawk'&&c.carrying<0&&!isUnreachable(g))opts.push({icon:'knife',label:g.vip?'Subdue':'Knife',fn:()=>issue(c,{t:'knife',g:g.idn})});
    if((c.key==='hawk'||c.key==='drift')&&c.carrying<0&&!isUnreachable(g)&&!g.vip&&!g.dog)opts.push({icon:'carry',label:'Choke',fn:()=>issue(c,{t:'choke',g:g.idn})});
    if(c.key==='drift'&&g.vip&&!isUnreachable(g))opts.push({icon:'carry',label:'Subdue',fn:()=>issue(c,{t:'choke',g:g.idn})});
    if(c.key==='ghost'||c.key==='drift'){const why=G.plan.on?null:shotProblem(c,g);const nm=c.key==='drift'?'Spear':'Shoot';
      opts.push({icon:c.key==='drift'?'harpoon':'shoot',label:c.ammo>0?`${nm} ${c.ammo}`:'Empty',cls:why?'bad':'',fn:()=>{if(c.ammo<=0){toast(why||'Empty.');return;}if(!G.plan.on&&why){toast(why);return;}issue(c,{t:'shoot',g:g.idn});}});}
    if(c.key==='veil'){
      if(c.disguised&&!g.officer&&!g.dog&&!isUnreachable(g))opts.push({icon:'distract',label:'Distract',fn:()=>issue(c,{t:'distract',g:g.idn})});
      if(c.sedate>0&&!isUnreachable(g))opts.push({icon:'sedate',label:`Sedate ${c.sedate}`,fn:()=>issue(c,{t:'sedate',g:g.idn})});}
    opts.push({icon:'watch',label:g.focus?'Unwatch':'Watch',cls:'watch',fn:()=>toggleWatch(g)});}
  else if(hit.kind==='body'){const b=hit.o;
    if(b.ko&&!b.tied&&!b.vip&&b.wakeT>0&&!isUnreachable(b)&&c.carrying<0)opts.push({icon:'interact',label:'Tie up',fn:()=>issue(c,{t:'tie',g:b.idn})});
    if(c.key==='hawk'&&!isUnreachable(b))opts.push({icon:'carry',label:'Carry',fn:()=>issue(c,{t:'carry',g:b.idn})});
    if(c.key==='veil'&&!c.disguised&&!b.stripped&&!b.dog&&!isUnreachable(b))opts.push({icon:'uniform',label:'Uniform',fn:()=>issue(c,{t:'uniform',g:b.idn})});}
  else if(hit.kind==='target'){if((c.key==='sparks'||c.key==='drift')&&c.charges>0)opts.push({icon:c.key==='drift'?'limpet':'charge',label:c.key==='drift'?'Limpet':'Plant',fn:()=>issue(c,{t:'charge',oi:hit.o.id})});
    if(c.key==='ghost'&&c.ammo>0&&tileAtF(hit.o.x,hit.o.y)==='o')opts.push({icon:'shoot',label:'Shoot',fn:()=>issue(c,{t:'shootDrum',x:hit.o.x,y:hit.o.y})});}
  else if(hit.kind==='drums'){if(c.key==='ghost'&&c.ammo>0)opts.push({icon:'shoot',label:'Detonate',fn:()=>issue(c,{t:'shootDrum',x:hit.o.x,y:hit.o.y})});}
  else if(hit.kind==='item')opts.push({icon:hit.o.kind==='intel'?'intel':'take',label:'Take',fn:()=>issue(c,{t:'pickup',item:hit.o.id})});
  return opts;
}
function toggleWatch(g){g.focus=!g.focus;sfx('ui');if(g.focus)toast(g.route?'Showing his cone and patrol route.':'Showing his cone. He stands guard here.','#ffe9a0');}

/* ---------- taps ---------- */
function onTap(sx,sy,btn){
  if(UI.photo)return;
  if(UI.dlg&&sy>VH-($('bottom').offsetHeight||150)-120&&sy<VH-($('bottom').offsetHeight||150)){advanceDialogue();return;}
  for(const e of RS.edge||[])if(Math.hypot(sx-e.x,sy-e.y)<22){select(e.id);const c=G.squad[e.id];centerOn(c.x,c.y);return;}
  const hit=pickAt(sx,sy),w=toGrid(sx,sy),c=sel();
  if(btn===2){if(G.skill){G.skill=null;refreshSkills();return;}if(hit&&hit.kind==='cmd'){select(hit.o.id);return;}if(c&&!c.dead)issue(c,{t:'move',x:w.x,y:w.y});return;}
  if(G.skill&&c&&!c.dead){const sk=G.skill,def=(SKILLS[c.key]||[]).find(q=>q.k===sk)||{},tg=def.target;
    if(tg==='guard'){if(sk==='shoot'&&hit&&(hit.kind==='drums'||(hit.kind==='target'&&tileAtF(hit.o.x,hit.o.y)==='o'))&&c.key==='ghost'){issue(c,{t:'shootDrum',x:hit.o.x,y:hit.o.y});G.skill=null;refreshSkills();return;}
      if(!(hit&&hit.kind==='guard')){toast('Tap a guard.');return;}const g=hit.o;
      if((sk==='knife'||sk==='sedate'||sk==='distract')&&isUnreachable(g)){toast("Can't reach him.");return;}
      if(sk==='distract'&&(g.officer||g.dog)){toast(g.dog?'Dogs don\'t do small talk.':'Officers see straight through her.');return;}
      if(sk==='shoot'&&!G.plan.on){const why=shotProblem(c,g);if(why){toast(why);return;}}
      issue(c,{t:sk,g:g.idn});G.skill=null;}
    else if(tg==='body'){if(!(hit&&hit.kind==='body')){toast('Tap a body.');return;}if(isUnreachable(hit.o)){toast("Can't reach that body.");return;}issue(c,{t:sk==='uniform'?'uniform':'carry',g:hit.o.idn});G.skill=null;}
    else if(tg==='ground'){issue(c,{t:sk,x:w.x,y:w.y});if(G.plan.on)G.skill=null;}
    else if(tg==='objective'){let tgt=hit&&hit.kind==='target'?hit.o:MISSION.objectives.find(o=>o.type==='destroy'&&!G.obj[o.id].done&&Math.hypot(o.x-w.x,o.y-w.y)<2.5);
      if(tgt){issue(c,{t:'charge',oi:tgt.id});G.skill=null;}else{toast('Tap the target.');return;}}
    refreshSkills();return;}
  if(hit&&hit.kind==='cmd'){select(hit.o.id);UI.lastTap=null;return;}
  if(hit&&c&&!c.dead){const opts=contextActions(hit,c);
    if(hit.kind==='guard'&&opts.length===1){toggleWatch(hit.o);return;}
    if(opts.length){openRing(sx,sy,opts);return;}
    if(hit.kind==='body'){toast(c.key==='veil'?(c.disguised?'VELVET is already in uniform.':'That uniform is taken.'):hit.o.tied?'Tied up tight. Only DEACON can carry bodies.':'Only DEACON can carry bodies. VELVET can take a uniform.');return;}
    if(hit.kind==='target'){toast(c.charges>0?'':'Only OTIS (charges) or TIDE (limpets) can blow that up.');return;}
    if(hit.kind==='drums'){toast('Oil drums: SOL can set them off from range.');return;}}
  if(c&&!c.dead&&c.carrying<0&&!G.skill){const fx=Math.floor(w.x),fy=Math.floor(w.y);
    if(tileAt(fx,fy)==='f'){openRing(sx,sy,[{icon:'run',label:'Climb over',fn:()=>issue(c,{t:'vault',fx,fy})}]);return;}}
  if(!c||c.dead)return;
  const now=performance.now(),lt=UI.lastTap;
  if(lt&&now-lt.t<340&&Math.hypot(sx-lt.x,sy-lt.y)<40&&lt.id===c.id){issue(c,{t:'move',x:w.x,y:w.y,run:true});UI.lastTap=null;toast('Running (loud!)','#ffb24a');return;}
  issue(c,{t:'move',x:w.x,y:w.y,run:c.gait==='run'});UI.lastTap={t:now,x:sx,y:sy,id:c.id};
}
function onLongPress(sx,sy){const hit=pickAt(sx,sy);if(hit&&hit.kind==='guard'){toggleWatch(hit.o);vib(20);}}

/* ---------- pointer / gestures ---------- */
const pointers=new Map();let drag=null,pinch=null,mouse=null,lpTimer=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{ac();if(UI.ring)closeRing();cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const[a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:cam.zoom};drag=null;clearTimeout(lpTimer);}
  else if(pointers.size===1){drag={x:e.clientX,y:e.clientY,moved:false,btn:e.button,lp:false};
    if(e.pointerType!=='mouse'&&UI.mode==='play'){clearTimeout(lpTimer);lpTimer=setTimeout(()=>{if(drag&&!drag.moved){drag.lp=true;onLongPress(drag.x,drag.y);}},480);}}});
cv.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse')mouse={x:e.clientX,y:e.clientY};
  if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size===2){const[a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);cam.zoom=clamp(pinch.z*d/pinch.d,.45,2.4);return;}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)>10){drag.moved=true;clearTimeout(lpTimer);cam.follow=-1;}
    if(drag.moved){cam.x-=(e.clientX-prev.x)/cam.zoom;cam.y-=(e.clientY-prev.y)/cam.zoom;clampCam();}}});
function endPointer(e){
  if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);clearTimeout(lpTimer);
  if(pinch){if(pointers.size<2){pinch=null;drag=null;}return;}
  if(drag&&!drag.moved&&!drag.lp&&UI.mode==='play')onTap(e.clientX,e.clientY,drag.btn);
  drag=null;}
cv.addEventListener('pointerup',endPointer);
cv.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);drag=null;pinch=null;clearTimeout(lpTimer);});
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouse=null;});
cv.addEventListener('wheel',e=>{e.preventDefault();const before=toGrid(e.clientX,e.clientY);cam.zoom=clamp(cam.zoom*Math.exp(-e.deltaY*.0015),.45,2.4);
  const after=toGrid(e.clientX,e.clientY),[bx,by]=P(before.x,before.y),[ax,ay]=P(after.x,after.y);cam.x+=bx-ax;cam.y+=by-ay;clampCam();},{passive:false});
const keys=new Set();
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();keys.add(k);
  if(UI.mode==='pause'&&(k==='p'||k==='escape')){resume();return;}
  if(UI.mode!=='play')return;
  if(UI.photo){if(k==='escape'||k==='h')photoMode(false);return;}
  if(k>='1'&&k<='6')select(+k-1);
  else if(k==='t')toggleFast();
  else if(k==='m'){SETTINGS.minimap=SETTINGS.minimap===false;saveSettings();}else if(k==='h')photoMode(true);
  else if(k==='c')setGait('crouch');else if(k==='r')setGait('run');
  else if(k==='q'||k==='e'||k==='f'){const s=SKILLS[sel().key][k==='q'?0:k==='e'?1:2];if(s)useSkill(s.k);}
  else if(k==='enter'){advanceDialogue();}
  else if(k===' '){e.preventDefault();togglePlan();}
  else if(k==='v')toggleCones();else if(k==='z')doRewind();
  else if(k==='f5'){e.preventDefault();quickSave();}else if(k==='f9'){e.preventDefault();quickLoad();}
  else if(k==='p'||k==='escape'){if(G.skill){G.skill=null;refreshSkills();}else if(UI.ring)closeRing();else pause();}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function panInput(dt){
  let dx=0,dy=0;const sp=700*dt/cam.zoom;
  if(keys.has('w')||keys.has('arrowup'))dy-=sp;if(keys.has('s')||keys.has('arrowdown'))dy+=sp;
  if(keys.has('a')||keys.has('arrowleft'))dx-=sp;if(keys.has('d')||keys.has('arrowright'))dx+=sp;
  if(mouse&&document.hasFocus()){const m=12;if(mouse.x<m)dx-=sp;if(mouse.x>VW-m)dx+=sp;if(mouse.y<m)dy-=sp;}
  if(dx||dy){cam.x+=dx;cam.y+=dy;cam.follow=-1;clampCam();}
  if(cam.follow>=0){const c=G.squad[cam.follow];if(c&&!c.dead){const lead=(typeof INPUT!=='undefined'&&INPUT.moving&&c.id===G.sel)?(c.gait==='run'||c.runOnce?2.2:1.4):0;cam.lead=(cam.lead||0)+(lead-(cam.lead||0))*Math.min(1,dt*2.5);const[X,Y]=P(c.x+Math.cos(c.facing)*cam.lead,c.y+Math.sin(c.facing)*cam.lead);cam.x+=(X-cam.x)*Math.min(1,dt*4);cam.y+=(Y-cam.y)*Math.min(1,dt*4);}}
}

/* ---------- top buttons ---------- */
$('bRewind').innerHTML=icon('rewind');$('bSave').innerHTML=icon('save');$('bCones').innerHTML=icon('eye');$('bMenu').innerHTML=icon('menu');
$('bRewind').onclick=()=>doRewind();$('bSave').onclick=()=>quickSave();$('bCones').onclick=()=>toggleCones();$('bMenu').onclick=()=>pause();
$('objChip').onclick=()=>$('objList').classList.toggle('open');
$('bPlan').onclick=()=>{ac();togglePlan();};$('bGo').onclick=()=>{planGo();};
$('bPlanX').onclick=()=>{if(Object.keys(G.plan.orders).length){G.plan.orders={};toast('Orders cleared');planChanged();}else{G.plan.on=false;planChanged();}};
function togglePlan(){if(UI.mode!=='play')return;if(G.plan.on){planGo();return;}G.plan.on=true;G.skill=null;sfx('plan');closeRing();planChanged();}
function toggleCones(){G.showCones=!G.showCones;toast(G.showCones?'All vision cones shown':'Cones hidden. Tap a guard and choose Watch to see his.');hudDirty();}
function doRewind(){if(UI.mode!=='play'&&UI.mode!=='end')return;if(rewind(5)){toast('Rewound 5 seconds','#8fd2ff');if(UI.mode==='end'){UI.mode='play';$('overlay').className='hidden';setHUD(true);onRestored();}}else toast('Nothing to rewind yet.');}

/* ---------- screens ---------- */
const OV=$('overlay');
function screen(html,bg){const cc=$('chapCard');if(cc)cc.classList.remove('show');OV.className='';OV.style.backgroundImage=bg||'';OV.innerHTML=html;OV.scrollTop=0;}
function btn(id,fn){const b=$(id);if(b)b.onclick=()=>{ac();sfx('ui');fn();};}
function progress(){return store.get('progress',{});}
function starStr(n,max){return'<span class="stars">'+'★'.repeat(n)+'<i>'+'★'.repeat(max-n)+'</i></span>';}
function showTitle(){
  UI.mode='title';setHUD(false);
  screen(`<div class="panel" style="text-align:center;background:#0a1019b0;max-width:480px">
    <div class="title">BLACK<br>BERETS</div><div class="sub">SURVIVAL PENDING REVOLUTION</div>
    <p>Real-time stealth tactics. 1969. Hired guns, a private army, and a free breakfast program worth fighting for. From Oakland to Algiers.</p>
    <div class="row" style="flex-direction:column"><button class="btn big" id="tPlay">Campaign</button>
    <div class="row" style="margin:0"><button class="btn wide" id="tHelp">How to play</button><button class="btn wide" id="tSet">Settings</button></div>
    <div class="row" style="margin:0"><button class="btn wide" id="tCrew">Crew &amp; Skills</button><button class="btn wide" id="tStory">Prologue</button></div>
    <button class="btn" id="tDos">Dossier</button><button class="btn" id="tLb">Leaderboard</button><button class="btn" id="tArt">Art slots (${ART.count}/${ART.slots.length} filled)</button></div></div>`,
    ART.ui.title?`linear-gradient(#0003,#000b),url(${ART.ui.title.src})`:'');
  btn('tPlay',showMissions);btn('tCrew',()=>showCrew(showTitle));btn('tStory',()=>showScene(PROLOGUE,{title:'PROLOGUE',after:showTitle}));btn('tHelp',()=>showHelp(showTitle));btn('tSet',()=>showSettings(showTitle));btn('tArt',()=>showArtSlots(showTitle));btn('tDos',()=>showDossier(showTitle));btn('tLb',()=>showBoard(showTitle));
}
function showMissions(){
  UI.mode='menu';const pr=progress();
  screen(`<div class="panel"><h2>CAMPAIGN</h2><p>New to the crew? Start with training. It teaches everything in about ten minutes.</p>
    ${MISSIONS.map((m,i)=>{if(m.hub)return'';const p=pr[m.id]||{},max=m.training?1:3;return`<button class="mcard" data-i="${i}"><div class="no">${m.no}</div><div><b>${m.name}</b><span>${m.sub}</span><br>${starStr(p.stars||0,max)} ${p.best?`<span>· best ${fmtT(p.best)}</span>`:''}</div></button>`;}).join('')}
    <div class="row"><button class="btn" id="mBack">Back</button></div></div>`);
  OV.querySelectorAll('.mcard').forEach(b=>b.onclick=()=>{ac();sfx('ui');showBriefing(+b.dataset.i);});btn('mBack',showTitle);
}
const fmtT=t=>{t=Math.floor(t);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
function showBriefing(i,noScene){
  const m=MISSIONS[i],banner=ART.ui['mission_'+m.id];
  const sc=SCENES[m.id];if(!noScene&&sc&&sc.intro&&!store.get('seen_'+m.id,false)){store.set('seen_'+m.id,true);showScene((testimonyLine(m.id)?[testimonyLine(m.id)]:[]).concat(sc.intro),{title:`CHAPTER ${m.no} · ${m.name.toUpperCase()}`,banner,after:()=>showBriefing(i,true)});return;}
  screen(`<div class="panel">${banner?`<img src="${banner.src}" alt="" style="width:100%;border-radius:6px;margin-bottom:10px">`:''}
    <h2>${m.name.toUpperCase()}</h2><p style="color:#8fa3b8;margin-top:-6px">${m.sub}</p>${m.brief}
    ${m.history?`<div class="hist"><b>HISTORY FILE</b><p>${m.history}</p><small>The crew, HALBERD and this mission are fiction. This box is real history.</small></div>`:''}
    <h3>OBJECTIVES</h3>${m.objectives.map(o=>`<p style="margin:3px 0">${o.optional?'◇':'◆'} ${o.text}</p>`).join('')}
    <h3>SQUAD</h3><div class="sq">${m.squad.map(s=>`<canvas width="96" height="96" data-k="${s.key}"></canvas><div><b style="color:${SQUAD_DEFS[s.key].color}">${SQUAD_DEFS[s.key].name}</b> · ${SQUAD_DEFS[s.key].role}<br><span style="font-size:13px;color:#9fb0c2">${SQUAD_DEFS[s.key].desc}</span>${PERKS[s.key]?`<br><span style="font-size:12px;color:#ffcf6a">Skill level ${perkLevel(s.key)}/3${perkLevel(s.key)?' · '+PERKS[s.key].slice(0,perkLevel(s.key)).map(p=>p.name).join(', '):''}</span>`:''}</div>`).join('')}</div>
    <h3>DIFFICULTY</h3><div class="seg" id="diffSeg">${Object.entries(DIFFS).map(([k,d])=>`<button data-k="${k}" class="${SETTINGS.diff===k?'on':''}">${d.name}</button>`).join('')}</div>
    <p id="diffDesc" style="font-size:12px;color:#9fb0c2">${DIFFS[SETTINGS.diff].desc}</p>
    <div class="row"><button class="btn big wide" id="bDeploy">Deploy</button>${sc&&sc.intro?'<button class="btn" id="bStory">Story</button>':''}<button class="btn" id="bBack">Back</button></div></div>`);
  OV.querySelectorAll('canvas[data-k]').forEach(cn=>drawPortrait(cn,cn.dataset.k,false));
  OV.querySelectorAll('#diffSeg button').forEach(b=>b.onclick=()=>{SETTINGS.diff=b.dataset.k;saveSettings();OV.querySelectorAll('#diffSeg button').forEach(x=>x.classList.toggle('on',x===b));$('diffDesc').textContent=DIFFS[b.dataset.k].desc;sfx('ui');});
  btn('bDeploy',()=>deploy(i));btn('bBack',showMissions);btn('bStory',()=>showScene(sc.intro,{title:`CHAPTER ${m.no} · ${m.name.toUpperCase()}`,after:()=>showBriefing(i,true)}));
}
function deploy(i){
  closeDialogue();markPlayed();if(UI.daily&&UI.daily.mi!==i)UI.daily=null;startMission(i,SETTINGS.diff);G.showCones=SETTINGS.cones;UI.mode='play';OV.className='hidden';OV.style.backgroundImage='';
  setHUD(true);buildCards();refreshSkills();planChanged();hudDirty();
  cam.zoom=VW<700?.85:1.1;cam.follow=-1;const cc=MISSION.cam||[MISSION.squad[0].x,MISSION.squad[0].y];centerOn(cc[0],cc[1]);
  startAmbience(MISSION.light.dark>.5?.05:.035);
  chapterCard(MISSION);UI.speed=1;$('bFast').classList.remove('on');
  if(SETTINGS.tour!==false&&!MISSION.training)startTour();
  const TIPS={m1:['New move: tap a guard with DEACON → Choke. Silent and non-lethal, but tie him up or he wakes.','Chain-link fences can be climbed: tap the fence.'],
    m2:['Carry a body next to a shipping container and Drop it to stash it for good.','SOL: Overwatch makes her shoot any guard about to spot the crew.'],
    m3:['Rain gusts shorten every guard\'s sight. Move when the downpour hits.'],m5:['VELVET can Distract riflemen. Supervisors (★) see through her.'],m6:['TIDE swims and can Choke from the water\'s edge.']};
  (TIPS[MISSION.id]||[]).forEach((t,n)=>setTimeout(()=>{if(UI.mode==='play'&&G&&G.mi===MISSIONS.indexOf(MISSION))toast(t,'#8fd2ff');},4200+n*4200));
}
function pause(){
  if(UI.mode!=='play')return;UI.mode='pause';setHUD(false);
  screen(`<div class="panel" style="max-width:420px;text-align:center"><h2>PAUSED</h2><p>${MISSION.name} · ${DIFFS[G.diff].name} · ${fmtT(G.time)}</p>
    <div class="row" style="flex-direction:column"><button class="btn big" id="pR">Resume</button>
    <div class="row" style="margin:0"><button class="btn wide" id="pW">Rewind 5 s</button><button class="btn wide" id="pL">Load save</button></div>
    <div class="row" style="margin:0"><button class="btn wide" id="pC">Last checkpoint</button><button class="btn wide" id="pX">Restart</button></div>
    <div class="row" style="margin:0"><button class="btn wide" id="pH">Controls</button><button class="btn wide" id="pS">Settings</button></div>
    <button class="btn" id="pP">📷 Photo mode</button>
    <button class="btn" id="pQ">Quit to campaign</button></div></div>`);
  btn('pR',resume);btn('pP',()=>{resume();photoMode(true);});btn('pW',()=>{resume();doRewind();});btn('pL',()=>{if(quickLoad())resume();});btn('pC',()=>{restore(RS.cp);resume();toast('Back to the last checkpoint','#8fd2ff');});
  btn('pX',()=>deploy(G.mi));btn('pH',()=>showHelp(()=>{UI.mode='play';pause();}));btn('pS',()=>showSettings(()=>{UI.mode='play';pause();}));btn('pQ',()=>{stopAmbience();menuBackdrop();showMissions();});
}
function resume(){UI.mode='play';OV.className='hidden';setHUD(true);refreshSkills();planChanged();hudDirty();}
function endMission(win){
  if(G.over)return;G.over=true;markPlayed();const gRef=G;
  setTimeout(()=>{if(G!==gRef||UI.mode!=='play')return;
    UI.mode='end';setHUD(false);stopAmbience();if(win)sfx('win');
    let starsHtml='',stars=0,starsHtml_m='';
    if(win){const st=computeStars();stars=st.stars.filter(Boolean).length;const pr=progress(),p=pr[MISSION.id]||{};
      const m0=meritEarned(),mercy=!MISSION.training&&G.stats.lethal===0;
      pr[MISSION.id]={stars:Math.max(p.stars||0,stars),best:p.best?Math.min(p.best,G.time):G.time,mercy:!!(p.mercy||mercy)};store.set('progress',pr);
      const gain=meritEarned()-m0;
      starsHtml_m=(mercy?'<div style="font-size:13px;color:#7fe06b">✊ No lives taken: +1 merit</div>':'')+(gain>0?`<div style="margin-top:6px;color:#ffcf6a;font-weight:bold">+${gain} merit · ${meritFree()} to spend in Crew &amp; Skills</div>`:'');
      starsHtml=`<div style="font-size:30px">${starStr(stars,st.stars.length)}</div>${st.labels.map((l,i)=>`<div style="font-size:13px;color:${st.stars[i]?'#ffcf6a':'#6d7f92'}">${st.stars[i]?'★':'☆'} ${l}</div>`).join('')}`;
      if(!MISSION.training){const mid=MISSION.id,tt=G.time;setTimeout(()=>submitScore(mid,stars,tt,mercy).then(r=>{const el=$('eScore');if(!el)return;if(!r)return;
        el.innerHTML=r.error?'Score '+r.score.toLocaleString()+' · could not post online':('Score <b>'+r.score.toLocaleString()+'</b>'+(r.improved?' · new personal best posted to the leaderboard':' · your best: '+r.best.toLocaleString()));}),50);}}
    const nxt=win&&MISSIONS[G.mi+1];
    screen(`<div class="panel" style="text-align:center;max-width:460px">
      ${win&&!MISSION.training?newsHtml(MISSION):''}      <h2 style="color:${win?'#7fe06b':'#ff5a4a'};font-size:30px">${win?'MISSION COMPLETE':'MISSION FAILED'}</h2>
      <p>${win?(MISSION.debrief||'Mission accomplished.'):'The squad was caught out. Rewind a few seconds, or go back to your last save or checkpoint.'}</p>
      ${starsHtml}${starsHtml_m}${dailyResult(win)}${win?teaserHtml(G.mi):''}${win&&!MISSION.training?`<div id="eScore" style="margin-top:6px;font-size:14px;color:#ffcf6a">Score ${missionScore(stars,G.time,!MISSION.training&&G.stats.lethal===0).toLocaleString()}</div>`:''}
      ${win&&!MISSION.training?`<div style="margin-top:8px">Rank</div><div class="rank">${rankTitle()[0]}</div><div style="font-size:12px;color:#9fb0c2">${rankTitle()[1]}</div>`:''}
      <div class="stat"><span>Time</span><b>${fmtT(G.time)}</b><span>Guards neutralized</span><b>${G.stats.kills}</b><span>Knocked out / tied up</span><b>${G.stats.ko} / ${G.stats.ties}</b><span>Bodies stashed</span><b>${G.stats.stash}</b><span>Silent takedowns</span><b>${G.stats.silent}</b><span>Best silent chain</span><b>×${G.stats.chain||0}</b><span>Alarms raised</span><b>${G.stats.alarms}</b><span>Shots fired</span><b>${G.stats.shots}</b><span>Intel found</span><b>${G.stats.intel}/${(MISSION.items||[]).filter(i=>i.kind==='intel').length}</b><span>Rewinds used</span><b>${RS.rewinds}</b></div>
      <div class="row" style="flex-direction:column">
      ${win?(nxt?`<button class="btn big" id="eN">Next: ${nxt.name}</button>`:(SCENES[MISSION.id]&&SCENES[MISSION.id].outro?'<button class="btn big" id="eS">Finish the story</button>':'')):`<button class="btn big" id="eW">Rewind 5 seconds</button><div class="row" style="margin:0"><button class="btn wide" id="eC">Last checkpoint</button><button class="btn wide" id="eL">Load save</button></div>`}
      <div class="row" style="margin:0"><button class="btn wide" id="eA">Restart</button><button class="btn wide" id="eM">Campaign</button></div></div></div>`);
    const sc=SCENES[MISSION.id]||{},mi=G.mi;
    btn('eN',()=>{if(sc&&sc.outro)showScene(sc.outro,{title:'AFTER THE MISSION',after:()=>showBriefing(mi+1)});else showBriefing(mi+1);});
    btn('eS',()=>showScene(sc.outro,{title:'AFTER THE MISSION',after:mi===MISSIONS.filter(m=>!m.hub).length-1?showEpilogue:showMissions}));btn('eW',()=>{G.over=false;G.failT=0;if(!rewind(5)){toast('Nothing to rewind.');return;}UI.mode='play';OV.className='hidden';setHUD(true);onRestored();startAmbience();});
    btn('eC',()=>{restore(RS.cp);G.over=false;UI.mode='play';OV.className='hidden';setHUD(true);onRestored();startAmbience();});
    btn('eL',()=>{if(quickLoad()){G.over=false;UI.mode='play';OV.className='hidden';setHUD(true);onRestored();startAmbience();}});
    btn('eA',()=>deploy(G.mi));btn('eM',()=>{menuBackdrop();showMissions();});
  },win?900:1200);
}
function showHelp(back){
  screen(`<div class="panel"><h2>HOW TO PLAY</h2>
  <h3>ON A PHONE</h3><table>
  <tr><td><b>Select</b></td><td>Tap a commando or his portrait. Tap the portrait again to follow him with the camera.</td></tr>
  <tr><td><b>Move</b></td><td>Tap the ground. <b>Double-tap</b> to run (fast but loud).</td></tr>
  <tr><td><b>Act</b></td><td>Tap a guard, body, target or item to open the action ring.</td></tr>
  <tr><td><b>Watch</b></td><td>Long-press a guard to see his cone and patrol route.</td></tr>
  <tr><td><b>Camera</b></td><td>Drag to pan, pinch to zoom. Arrows at the screen edge point to off-screen commandos; tap one to jump there.</td></tr>
  <tr><td><b>PLAN</b></td><td>Freezes time. Give each commando one order, then tap <b>GO</b> and they all act at once.</td></tr>
  <tr><td><b>↺</b></td><td>Rewinds 5 seconds. Use it freely, there's no penalty except your pride.</td></tr></table>
  <h3>MOVES AND TACTICS</h3><table>
  <tr><td><b>Choke</b></td><td>DEACON or TIDE: tap a guard → <b>Choke</b>. Silent and non-lethal, but he <b>wakes up</b> after a while and raises the alarm.</td></tr>
  <tr><td><b>Tie up</b></td><td>Anyone: tap a knocked-out guard → <b>Tie up</b> (1.5 s). He never wakes.</td></tr>
  <tr><td><b>Stash</b></td><td>DEACON: carry a body next to a dumpster, shipping container or parked car and <b>Drop</b> it. It goes inside, and nobody will ever find it.</td></tr>
  <tr><td><b>Climb</b></td><td>Tap a chain-link fence → <b>Climb over</b>. Makes a little noise, and you're visible at the top.</td></tr>
  <tr><td><b>Overwatch</b></td><td>SOL: tap <b>Overwatch</b> and stand still. She automatically shoots any guard who is about to spot the crew.</td></tr>
  <tr><td><b>Distract</b></td><td>VELVET (disguised): keeps a rifleman talking with his back turned. Supervisors and dogs see through her.</td></tr></table>
  <h3>SKILL LEVELS</h3><p>Stars earn <b>merit</b>. So does finishing a mission without taking a life, and finding intel. Spend merit on each crew member's 3 skill levels in <b>Crew &amp; Skills</b>.</p>
  <h3>STEALTH RULES</h3><p>• <b>Bright cone</b> = near: sees everyone. <b>Pale cone</b> = far: only sees anyone standing up.<br>• Crouched in a <b>hedge</b> or dark doorway = invisible unless a guard is almost on top of you.<br>• Running is heard within 3 tiles. Rain and dust storms shorten how far guards see.<br>• Bodies get found, so hide them in hedges or stash them in dumpsters. Supervisors raise the alarm the moment they see one.<br>• Every alarm brings out reinforcements.<br>• The path line turns <b>red</b> wherever you'd be seen right now.</p>
  <h3>SQUAD ORDERS</h3><p style="font-size:13px">Tap a teammate you're <b>not</b> playing for an order ring: <b>Control</b> (switch to them) · <b>Follow me</b> (they keep formation and copy your crouch and sprint) · <b>Hold</b> · <b>Go to…</b> then tap a spot → <b>Move here</b>, <b>Hide here</b> (they find the nearest hedge and crouch) or <b>Snipe here</b> · <b>Hold fire / Fire at will</b>. The <b>SQUAD</b> button (or <b>Y</b> / <b>U</b>) orders everyone at once. Teammates aren't statues: SOL and TIDE shoot guards who are onto the crew, DEACON and TIDE take down guards who get close, and anyone standing near a guard ducks.</p>
  <h3>BUILDINGS &amp; ROOFS</h3><p style="font-size:13px">Big warehouses and storefronts have a <b>doorway</b>: walk in and the roof lifts away. Guards outside can't see in except through the door, and some buildings hold supplies. Tap a roof → <b>Ladder up</b> (or <b>Climb up</b>: DEACON and SOL can use any drainpipe). On a roof you can walk to the edge, <b>crouch</b> in the middle and nobody below sees you, and rifles reach <b>3 tiles further</b>. Tap the ground to climb back down. Direct control: <b>Space / A</b> next to a ladder.</p>
  <h3>STEALTH MOVES</h3><p style="font-size:13px">Stop with your back to a <b>wall, car, fence or crate</b> and you blend in: guards farther than 4 tiles miss you while you're crouched (6&frac12; standing), unless you're under a streetlamp. Stop at the <b>corner</b> of a wall to <b>peek</b>: guards around the corner get marked. Crouch-walking right along walls or hedges is a bit quicker.</p>
  <h3>CAMERA VIEWS</h3><p>Tap <b>2D / 3P / 1P</b> in the top bar (or press <b>V</b>) to switch between the classic top-down view, a <b>third-person</b> camera behind your crew member, and <b>first person</b>. Drag the screen (or move the right stick) to look around; pinch or scroll to zoom the third-person camera.</p>
  <h3>KEYBOARD &amp; MOUSE</h3><p style="font-size:13px"><b>WASD / arrows</b> move · <b>Shift</b> sprint · <b>C</b> crouch · <b>X</b> dodge roll · <b>Space</b> act (takedown, carry, use) · <b>Q/E/F/G</b> skills · <b>Tab</b> next crew · 1–6 select · <b>V</b> camera view · <b>B</b> plan/GO · <b>N</b> cones · Z rewind · T fast · M minimap · H photo · F5/F9 save/load · Esc pause. Click to move still works. In first person, click to aim with the mouse.</p>
  <h3>CONTROLLER</h3><p style="font-size:13px">Any Bluetooth or USB controller (Xbox, PlayStation, Switch Pro, MFi). Pair it with your phone, tablet or computer, then press any button.<br><b>Left stick</b> move · <b>Right stick</b> camera · <b>A</b> act · <b>B</b> roll · <b>X / Y / RT / R3</b> skills · <b>LT</b> sprint · <b>L3</b> crouch · <b>LB / RB</b> switch crew · <b>D-pad ↑</b> camera view · <b>D-pad ↓</b> plan · <b>Start</b> pause. In menus: D-pad to move, A to choose, B to go back.</p>
  <h3>PHONE &amp; TABLET CONTROLLER</h3><p style="font-size:13px"><b>Left thumb:</b> touch anywhere bottom-left and a stick appears. <b>Right thumb:</b> <b>ACT</b> (bottom, glows green and shows what it will do), <b>RUN</b> (right: hold to sprint, tap to roll), <b>CROUCH</b> (left), <b>SKILLS</b> (top: pick a skill, then it aims at what you face or tap a target). <b>SELECT</b> (top centre, three lines) opens the map, squad orders, camera, plan, vision cones and fast forward. <b>START</b> (top centre, play symbol) pauses: save, rewind, help, settings. Switch crew with <b>◀ ▶</b> or tap their name (top right). Tap the objective (top left) to read it all. You can still tap the street to walk there. Prefer the old full layout? Settings → Simple controller layout.</p>
  <div class="row"><button class="btn big" id="hB">Back</button></div></div>`);btn('hB',back);
}
function showSettings(back){
  const tg=(k,l,d)=>`<label class="toggle"><span>${l}<br><small style="color:#7d8ea0">${d}</small></span><input type="checkbox" data-k="${k}" ${SETTINGS[k]?'checked':''} style="width:24px;height:24px"></label>`;
  screen(`<div class="panel" style="max-width:480px"><h2>SETTINGS</h2>
    ${tg('cones','Show all vision cones','Off: only alert guards, or guards you Watch')}${tg('danger','Red danger path','Mark where a planned path would be seen')}
    ${tg('chars3d','3D buildings and props','Solid 3D street props, fire escapes, water tanks, awnings and wires in the 3D views')}${tg('people3d','Experimental 3D people','Build people from 3D shapes instead of the painted figures')}${tg('padUI','Simple controller layout (phones and tablets)','A clean console-style screen: stick, 4 buttons, SELECT and START. Turn off for the full button layout')}${tg('vpad','Touch controller in top-down view','Thumbstick + buttons instead of tap-to-move (always on in 3D views)')}${tg('invertY','Invert look up/down','For the 3D cameras')}${tg('dialogue','Radio dialogue','Story chatter from HQ and the squad')}${tg('tour','Mission flyover','Camera tour of the objectives at mission start')}${tg('sound','Sound effects','')}${tg('music','Adaptive music','1969 funk groove that tightens up when guards get suspicious')}${tg('voice','Voice acting','Recorded voices for the crew, Captain Rhodes and the villains')}${tg('grain','Film grain','16mm grain over the picture for a 1969 film look')}${tg('narrate','Narrator','Reads the story narration aloud too')}${tg('minimap','Minimap radar','Tap it to move the camera (M)')}${tg('cbCones','Colorblind-safe cones','Blue, orange and magenta instead of green, yellow and red')}${tg('haptics','Vibration','Android phones')}
    <h3>DEFAULT DIFFICULTY</h3><div class="seg" id="dS">${Object.entries(DIFFS).map(([k,d])=>`<button data-k="${k}" class="${SETTINGS.diff===k?'on':''}">${d.name}</button>`).join('')}</div>
    <div class="row"><button class="btn big" id="sB">Done</button><button class="btn" id="sR">Reset progress</button></div></div>`);
  OV.querySelectorAll('input[data-k]').forEach(i=>i.onchange=()=>{SETTINGS[i.dataset.k]=i.checked;saveSettings();AUDIO.settings.sound=SETTINGS.sound;AUDIO.settings.music=SETTINGS.music;AUDIO.settings.haptics=SETTINGS.haptics;setSoundOn(SETTINGS.sound);if(G&&i.dataset.k==='cones')G.showCones=i.checked;});
  OV.querySelectorAll('#dS button').forEach(b=>b.onclick=()=>{SETTINGS.diff=b.dataset.k;saveSettings();OV.querySelectorAll('#dS button').forEach(x=>x.classList.toggle('on',x===b));});
  btn('sB',back);btn('sR',()=>{store.set('progress',{});toast('Progress reset');});
}
function showArtSlots(back){
  const groups={};for(const s of ART.slots)(groups[s.group]=groups[s.group]||[]).push(s);
  screen(`<div class="panel"><h2>ART SLOTS</h2><p>Drop a file at the path shown (inside the game's <code>assets/</code> folder) and it replaces the built-in placeholder. Sizes and anchors are in <code>assets/manifest.js</code>. <b>${ART.count}</b> of ${ART.slots.length} slots are filled.</p>
    ${Object.entries(groups).map(([g,l])=>`<h3>${g.toUpperCase()} · ${l.filter(s=>s.ok).length}/${l.length}</h3><table class="art">${l.map(s=>`<tr><td class="${s.ok?'ok':'miss'}">${s.ok?'✓':'○'} ${s.key}</td><td><code>${s.file}</code><br><small style="color:#7d8ea0">${s.spec}</small></td></tr>`).join('')}</table>`).join('')}
    <div class="row"><button class="btn big" id="aB">Back</button></div></div>`);btn('aB',back);
}

/* ---------- radio dialogue ---------- */
UI.dlgQ=[];UI.dlg=null;
function queueDialogue(lines){if(!SETTINGS.dialogue)return;UI.dlgQ.push(...lines);if(!UI.dlg)nextDialogue();}
function nextDialogue(){
  const l=UI.dlgQ.shift();const box=$('dlg');if(!l){closeDialogue();return;}
  const sp=speaker(l.who);UI.dlg={l,t:0,dur:Math.max(3.2,l.text.length*.055+1.2),shown:0};speakLine(l.who,l.text);
  box.style.setProperty('--spk',sp.color);$('dlgName').textContent=sp.name;$('dlgText').textContent='';drawPortrait(box.querySelector('canvas'),l.who,false);
  box.classList.add('open');sfx('radio');
}
function closeDialogue(){stopSpeech();UI.dlg=null;UI.dlgQ=[];$('dlg').classList.remove('open');}
function advanceDialogue(){if(!UI.dlg)return;if(UI.dlg.shown<UI.dlg.l.text.length){UI.dlg.shown=UI.dlg.l.text.length;$('dlgText').textContent=UI.dlg.l.text;UI.dlg.t=Math.max(UI.dlg.t,UI.dlg.dur-1.5);}else nextDialogue();}
function updateDialogue(dt){const d=UI.dlg;if(!d)return;d.t+=dt;const n=Math.min(d.l.text.length,Math.floor(d.t*48));if(n!==d.shown){d.shown=n;$('dlgText').textContent=d.l.text.slice(0,n);}if(d.t>d.dur)nextDialogue();}
$('dlg').addEventListener('click',e=>{e.stopPropagation();advanceDialogue();});

/* ---------- campaign map ---------- */
function drawWorldMap(cn){
  const c=cn.getContext('2d'),w=cn.width,h=cn.height;
  if(ART.ui.world_map){c.drawImage(ART.ui.world_map,0,0,w,h);}
  else{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1c1410');g.addColorStop(1,'#0e0b09');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.strokeStyle='rgba(220,180,120,.06)';c.lineWidth=1;for(let i=1;i<16;i++){c.beginPath();c.moveTo(i*w/16,0);c.lineTo(i*w/16,h);c.stroke();}for(let i=1;i<12;i++){c.beginPath();c.moveTo(0,i*h/12);c.lineTo(w,i*h/12);c.stroke();}
    const shape=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.fill();};
    shape([[.03,.28],[.2,.2],[.4,.2],[.52,.24],[.6,.18],[.7,.2],[.72,.3],[.66,.38],[.6,.5],[.5,.66],[.4,.7],[.34,.82],[.3,.7],[.2,.68],[.1,.62],[.06,.5]],'#3a2c22');
    shape([[.8,.38],[.9,.34],[.99,.36],[.99,.98],[.92,.96],[.86,.8],[.8,.62],[.78,.48]],'#3a2c22');
    c.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<80;i++)c.fillRect(hash(i,1,9)*w,hash(i,2,9)*h,2,2);
    c.font=`bold ${w*.026}px Impact,'Arial Black',sans-serif`;c.fillStyle='rgba(230,190,130,.35)';c.textAlign='center';
    c.fillText('UNITED STATES',.36*w,.48*h);c.fillText('ATLANTIC OCEAN',.75*w,.72*h);c.fillText('AFRICA',.9*w,.7*h);
    c.font=`bold ${w*.016}px Impact,'Arial Black',sans-serif`;c.fillStyle='rgba(230,190,130,.55)';
    for(const[t,x,y]of[['OAKLAND',.07,.22],['LOS ANGELES',.17,.44],['CHICAGO',.44,.21],['NEW YORK',.66,.24],['ALGIERS',.92,.43]])c.fillText(t,x*w,y*h);}
  c.setLineDash([6,6]);c.strokeStyle='rgba(127,224,107,.75)';c.lineWidth=2.5;c.beginPath();MISSIONS.forEach((m,i)=>{if(m.hub)return;const[x,y]=m.mapPos;i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h);});c.stroke();c.setLineDash([]);
}
function showMissions(){
  if(wantsRecap()){UI.recapped=true;showRecap(showMissions);return;}UI.recapped=true;
  if(!store.get('seen_prologue',false)){store.set('seen_prologue',true);showScene(PROLOGUE,{title:'PROLOGUE',after:showMissions});return;}
  UI.mode='menu';const pr=progress();
  const unlocked=i=>i===0||i<=1||!!(pr[MISSIONS[i-1].id]);
  screen(`<div class="panel"><h2>CAMPAIGN</h2>
    <p style="margin-top:-4px">Tap a mission. Training first if you're new. Each mission unlocks the next.</p>
    ${dailyCardHtml()}<div class="map"><canvas width="800" height="600"></canvas>${MISSIONS.map((m,i)=>{if(m.hub)return'';const p=pr[m.id]||{};const st=unlocked(i)?(p.stars?'done':''):'locked';
      return`<button class="pin ${st}" data-i="${i}" style="left:${m.mapPos[0]*100}%;top:${m.mapPos[1]*100}%">${m.no}<span>${m.name} ${p.stars?'★'.repeat(p.stars):''}</span></button>`;}).join('')}</div>
    ${MISSIONS.map((m,i)=>{if(m.hub)return'';const p=pr[m.id]||{},max=m.training?1:3,ok=unlocked(i);const hdr=(i===0||MISSIONS[i-1].arc!==m.arc)?`<h3>${m.arc==='II'?'PART II · ALL POWER TO THE PEOPLE':'PART I · THE BREAKFAST WAR'}</h3>`:'';return hdr+`<button class="mcard" data-i="${i}" ${ok?'':'style="opacity:.5"'}><div class="no">${m.no}</div><div><b>${m.name}${ok?'':' 🔒'}</b><span>${m.sub}</span><br>${starStr(p.stars||0,max)} ${p.best?`<span>· best ${fmtT(p.best)}</span>`:''} ${(m.items||[]).some(it=>it.kind==='intel')?`<span>· intel ${(m.items||[]).filter(it=>it.kind==='intel'&&store.get('dossier',{})[it.id]).length}/${(m.items||[]).filter(it=>it.kind==='intel').length}</span>`:''}</div></button>`;}).join('')}
    <div class="row"><button class="btn" id="mBack">Back</button><button class="btn" id="mCrew">Crew &amp; Skills (${meritFree()} merit)</button><button class="btn" id="mDos">Dossier</button><button class="btn" id="mLb">Leaderboard</button></div></div>`);
  drawWorldMap(OV.querySelector('.map canvas'));
  OV.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ac();const i=+b.dataset.i;if(!unlocked(i)){toast('Finish the previous mission first.');return;}sfx('ui');showBriefing(i);});
  bindDaily();btn('mBack',showTitle);btn('mCrew',()=>showCrew(showMissions));btn('mDos',()=>showDossier(showMissions));btn('mLb',()=>showBoard(showMissions));
}
function showDossier(back){
  const dos=store.get('dossier',{});const all=MISSIONS.flatMap(m=>(m.items||[]).filter(i=>i.kind==='intel').map(i=>({...i,m})));
  screen(`<div class="panel"><h2>DOSSIER · PROJECT CROSSWIRE</h2><p>Intel recovered in the field: <b>${all.filter(i=>dos[i.id]).length}/${all.length}</b>. Find it in the missions. It glows faintly.</p>
    ${all.map(i=>dos[i.id]?`<div class="dos"><b>${i.title}</b><br><small style="color:#7d8ea0">${i.m.name}</small><p>${i.text}</p></div>`:`<div class="dos lock">??? · ${i.m.name}<br><small>Not yet recovered</small></div>`).join('')}
    <div class="row"><button class="btn big" id="dB">Back</button></div></div>`);btn('dB',back);
}

/* ---------- mission flyover ---------- */
function startTour(){
  const stops=[];
  for(const o of MISSION.objectives){
    if(o.x!=null)stops.push({x:o.x,y:o.y,label:o.text});
    else if(o.type==='kill'||o.type==='capture'){const g=G.guards.find(q=>q.tag===o.tag);if(g)stops.push({x:g.x,y:g.y,label:o.text});}
    else if(o.type==='pickup'){const it=G.items.find(i=>i.id===o.item);if(it)stops.push({x:it.x,y:it.y,label:o.text});}
    else if(o.type==='extract'){let f=null;for(let y=0;y<MAP.h&&!f;y++)for(let x=0;x<MAP.w;x++)if(MAP.t[y][x]===o.tile){f={x:x+1,y:y+.5};break;}if(f)stops.push({x:f.x,y:f.y,label:'Extraction: '+o.text});}}
  const c0=MISSION.cam||[G.squad[0].x,G.squad[0].y];stops.push({x:c0[0],y:c0[1],label:'Your squad. Good luck.'});
  UI.tour={stops,i:0,t:0};$('tour').classList.add('open');
}
function updateTour(dt){
  const T=UI.tour;if(!T)return false;T.t+=dt;const st=T.stops[T.i];
  const[X,Y]=P(st.x,st.y);cam.x+=(X-cam.x)*Math.min(1,dt*3.2);cam.y+=(Y-cam.y)*Math.min(1,dt*3.2);
  $('tourText').textContent=st.label;$('tourStep').textContent=`${T.i+1}/${T.stops.length} · tap to skip`;
  if(T.t>1.9){T.i++;T.t=0;if(T.i>=T.stops.length)endTour();}
  return true;
}
function endTour(){if(!UI.tour)return;UI.tour=null;$('tour').classList.remove('open');const c0=MISSION.cam||[G.squad[0].x,G.squad[0].y];centerOn(c0[0],c0[1]);}
$('tour').addEventListener('click',e=>{e.stopPropagation();endTour();});

/* ---------- story scenes ---------- */
function showScene(lines,opts){if(typeof showComic==='function')return showComic(lines,opts);
  opts=opts||{};let i=0;UI.mode=UI.mode==='play'?'play':'menu';
  const draw=()=>{const l=lines[i],sp=l.who?speaker(l.who):null;
    screen(`<div class="panel scene">${opts.banner&&i===0?`<img src="${opts.banner.src}" alt="" class="scBan">`:''}<div class="scTitle">${opts.title||''}</div>
      <div class="scBody ${l.who?'':'narr'}">${l.who?`<canvas width="120" height="120" data-k="${l.who}"></canvas>`:''}
      <div>${sp?`<b style="color:${sp.color}">${sp.name}</b>`:''}<p>${l.text}</p></div></div>
      <div class="scDots">${lines.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
      <div class="row"><button class="btn big wide" id="scN">${i<lines.length-1?'Next':'Continue'}</button><button class="btn" id="scS">Skip</button></div></div>`);
    const cn=OV.querySelector('canvas[data-k]');if(cn)drawPortrait(cn,cn.dataset.k,false);if(l.who)speakLine(l.who,l.text);else if(SETTINGS.narrate)speakLine('narrator',l.text);else stopSpeech();
    btn('scN',()=>{i++;if(i>=lines.length){opts.after&&opts.after();}else draw();});btn('scS',()=>{stopSpeech();opts.after&&opts.after();});
    OV.querySelector('.scBody').onclick=()=>{ac();i++;if(i>=lines.length){opts.after&&opts.after();}else draw();};};
  draw();
}
function showEpilogue(){
  showScene(EPILOGUE.lines,{title:'EPILOGUE',banner:ART.ui.mission_m7,after:()=>{
    screen(`<div class="panel"><h2>WHAT REALLY HAPPENED</h2>${EPILOGUE.history}
      <p style="font-size:12px;color:#7d8ea0">The Black Berets, HALBERD and Project CROSSWIRE are fiction. Everything on this page is history.</p>
      <div class="row"><button class="btn big" id="epC">Campaign</button><button class="btn" id="epCrew">Crew &amp; Skills</button></div></div>`);
    btn('epC',showMissions);btn('epCrew',()=>showCrew(showMissions));}});
}
/* ---------- crew & skills ---------- */
function showCrew(back){
  const keys=['hawk','ghost','sparks','drift','veil','wren','overlord'];
  const card=k=>{const d=SQUAD_DEFS[k]||{name:'CAPTAIN',full:'Capt. Ella Rhodes',role:'Party defense captain',color:'#ffcf6a'},b=CREW_BIOS[k],P=PERKS[k],lv=perkLevel(k);
    return`<div class="crew"><div class="crTop"><canvas width="96" height="96" data-k="${k}"></canvas><div><b style="color:${d.color}">${d.name}</b> · ${d.role}<br><span class="crFull">${d.full} · ${b.from} · age ${b.age}</span><br><i class="crQ">${b.quote}</i></div></div>
      <p class="crBio">${b.bio}</p>
      ${P?`<div class="perks">${P.map((p,n)=>{const own=n<lv,next=n===lv,can=next&&meritFree()>=p.cost;
        return`<div class="perk ${own?'own':next?'next':'lock'}"><div><b>Lv ${n+1} · ${p.name}</b><br><small>${p.desc}</small></div>${own?'<span class="pk">✓</span>':next?`<button class="btn" data-buy="${k}" ${can?'':'disabled'}>${p.cost} merit</button>`:`<span class="pk">${p.cost}</span>`}</div>`;}).join('')}</div>`:''}</div>`;};
  screen(`<div class="panel"><h2>CREW &amp; SKILLS</h2>
    <p>Merit to spend: <b style="color:#ffcf6a;font-size:20px">${meritFree()}</b> <small style="color:#7d8ea0">(earned ${meritEarned()}: stars, +1 per mission with no lives taken, +1 per 2 intel)</small></p>
    ${keys.map(card).join('')}
    <div class="row"><button class="btn big" id="crB">Back</button><button class="btn" id="crR">Refund all merit</button></div></div>`);
  OV.querySelectorAll('canvas[data-k]').forEach(cn=>drawPortrait(cn,cn.dataset.k,false));
  OV.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{ac();if(buyPerk(b.dataset.buy)){sfx('objective');toast('Skill learned!','#7fe06b');}showCrew(back);});
  btn('crB',back);btn('crR',()=>{resetPerks();toast('Merit refunded. Spend it again.');showCrew(back);});
}
/* ---------- chapter title card ---------- */
function chapterCard(m){const el=$('chapCard');if(!el)return;
  el.querySelector('small').textContent=m.training?'TRAINING':`CHAPTER ${m.no}`;el.querySelector('b').textContent=m.name.toUpperCase();el.querySelector('span').textContent=m.sub;
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}

function toggleFast(){if(UI.mode!=='play')return;UI.speed=UI.speed===2?1:2;$('bFast').classList.toggle('on',UI.speed===2);toast(UI.speed===2?'Fast forward ×2':'Normal speed','#8fd2ff');sfx('ui');}
$('bFast').onclick=e=>{e.stopPropagation();ac();toggleFast();};
