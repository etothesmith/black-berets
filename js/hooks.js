/* =====================================================================
   HOOKS — things that pull players in and bring them back
   · Tap-to-begin cold open that drops new players straight into the story
   · "Next time on Black Berets" cliffhangers after every win
   · "Previously on…" recap when a player returns
   · Daily Op: a daily challenge with a streak and bonus merit
   · Heartbeat + red edge pulse when a guard is about to spot the crew
   · Cinematic letterbox during mission flyovers
   ===================================================================== */
const TEASERS={
  m0:'Training is over. In Los Angeles, someone is listening to every word the Party says.',
  m1:'The mast is down. But HALBERD is moving something through the harbor at dawn.',
  m2:'The medicine is safe. Now a church in Chicago is on a list, and the children eat at seven.',
  m3:'Someone inside the chapter sold out that church. His handler meets him tonight in a rail yard.',
  m4:'Gaunt talked. Armored vans are rolling off a line in Detroit, and Otis knows that plant.',
  det:'The ledger names Royce Sutter. Thirteen Panthers go on trial in New York on his evidence.',
  m5:'Sutter\'s letter ends with five words: Vale has gone to Algiers. The Captain\'s daughter is there.',
  m6:'The Gravesend is on the bottom of the harbor. Next stop: the Casbah.',
  cas:'She\'s alive. East cells. The boat leaves Friday.'
};
function teaserHtml(mi){const m=MISSIONS[mi],nx=MISSIONS[mi+1],t=m&&TEASERS[m.id];if(!t||!nx)return'';
  return`<div class="tease"><small>NEXT TIME ON BLACK BERETS</small><p>${t}</p><b>Chapter ${nx.no}: ${nx.name}</b></div>`;}

/* ---------- return visits ---------- */
function markPlayed(){store.set('lastPlay',Date.now());}
function lastWon(){const pr=store.get('progress',{});let best=-1;MISSIONS.forEach((m,i)=>{if(!m.training&&pr[m.id]&&pr[m.id].stars)best=i;});return best;}
function showRecap(after){
  const i=lastWon();const m=MISSIONS[i];const sc=SCENES[m.id]||{};const out=(sc.outro||[]).filter(l=>l.who).slice(-2);
  const lines=[{text:`Previously on Black Berets: ${m.name}, ${m.sub.split('·')[0].trim()}.`}].concat(out);
  if(TEASERS[m.id])lines.push({text:TEASERS[m.id]});
  showScene(lines,{title:'PREVIOUSLY ON BLACK BERETS',banner:ART.ui['mission_'+m.id],after});
}
function wantsRecap(){if(UI.recapped||lastWon()<0)return false;const t=store.get('lastPlay',0);return t&&Date.now()-t>20*60*1000;}

/* ---------- daily op ---------- */
const DAILY_MODS=[
  {k:'ghost',name:'GHOST',desc:'Finish without raising a single alarm.',ok:()=>G.stats.alarms===0},
  {k:'mercy',name:'MERCY',desc:'Finish without taking a life.',ok:()=>G.stats.lethal===0},
  {k:'blitz',name:'BLITZ',desc:'Finish in under 75% of par time.',ok:()=>G.time<=MISSION.par*.75},
  {k:'quiet',name:'QUIET HANDS',desc:'Finish without firing a shot.',ok:()=>G.stats.shots===0}
];
function todayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function dailyOp(){
  const pr=store.get('progress',{});const pool=MISSIONS.map((m,i)=>i).filter(i=>!MISSIONS[i].training&&pr[MISSIONS[i].id]&&pr[MISSIONS[i].id].stars);
  if(!pool.length)return null;const key=todayKey();let h=0;for(const ch of key)h=(h*31+ch.charCodeAt(0))>>>0;
  return{key,mi:pool[h%pool.length],mod:DAILY_MODS[(h>>3)%DAILY_MODS.length],done:!!store.get('daily',{})[key]};
}
function dailyStreak(){const d=store.get('daily',{});let n=0;const t=new Date();for(;;){const k=t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate();if(d[k]){n++;t.setDate(t.getDate()-1);}else if(n===0&&k===todayKey()){t.setDate(t.getDate()-1);}else break;if(n>365)break;}return n;}
function dailyCardHtml(){const o=dailyOp();if(!o)return'<div class="daily locked"><b>DAILY OP</b><span>Win your first mission to unlock a new challenge every day.</span></div>';
  const m=MISSIONS[o.mi],st=dailyStreak();
  return`<div class="daily ${o.done?'done':''}"><b>DAILY OP · ${o.mod.name}</b><span>${m.name}: ${o.mod.desc}</span><span class="rw">${o.done?'✔ Done for today. Come back tomorrow.':'Reward: +2 merit'}${st?` · 🔥 ${st}-day streak`:''}</span>${o.done?'':'<button class="btn" id="dGo">Play Daily Op</button>'}</div>`;}
function bindDaily(){btn('dGo',()=>{const o=dailyOp();if(!o)return;UI.daily=o;showBriefing(o.mi,true);toast(`Daily Op: ${o.mod.desc}`,'#ffcf6a');});}
function dailyResult(win){const o=UI.daily;UI.daily=null;if(!o||!win||!G||G.mi!==o.mi||o.done)return'';
  if(!o.mod.ok())return`<div class="tease"><small>DAILY OP FAILED</small><p>${o.mod.desc} Try again any time today.</p></div>`;
  const d=store.get('daily',{});d[o.key]=true;store.set('daily',d);store.set('bonusMerit',store.get('bonusMerit',0)+2);
  return`<div class="tease"><small>DAILY OP COMPLETE · +2 MERIT</small><p>🔥 ${dailyStreak()}-day streak. A new op unlocks tomorrow.</p></div>`;}

/* ---------- cold open ---------- */
function coldOpen(){
  if(store.get('opened',false)||lastWon()>=0){showTitle();return;}
  UI.mode='title';setHUD(false);
  screen(`<div class="coldopen"><div class="title">BLACK<br>BERETS</div><div class="sub">SURVIVAL PENDING REVOLUTION</div>
    <p>Oakland, 1969. A free breakfast program. A private army that wants it gone.<br>And three hired guns who are about to pick a side.</p>
    <button class="btn big" id="coGo">▶ TAP TO BEGIN</button><button class="btn" id="coMenu">Main menu</button></div>`);
  btn('coGo',()=>{store.set('opened',true);store.set('seen_prologue',true);try{ac();}catch(e){}showScene(PROLOGUE,{title:'PROLOGUE',after:()=>showBriefing(0)});});
  btn('coMenu',()=>{store.set('opened',true);showTitle();});
}

/* ---------- danger heartbeat + cinematic bars ---------- */
const HB={t:0,el:null};
function heartbeatTick(dt){
  if(!HB.el){HB.el=document.createElement('div');HB.el.id='danger';document.body.appendChild(HB.el);}
  let a=0;if(G&&UI.mode==='play'&&!G.over&&!G.demo&&!UI.photo){for(const g of G.guards){if(g.dead||g.ko)continue;for(const v of g.aw||[])if(v>a)a=v;}}
  a=Math.min(1,a);document.body.classList.toggle('cine',!!(UI.tour&&UI.mode==='play'));
  if(a<.4){HB.el.style.opacity=0;HB.t=0;return;}
  HB.t-=dt;const period=1.05-a*.55;
  if(HB.t<=0){HB.t=period;HB.el.style.opacity=(.25+a*.5).toFixed(2);setTimeout(()=>{if(HB.el)HB.el.style.opacity=(.1+a*.2).toFixed(2);},140);
    try{if(AUDIO.ctx&&AUDIO.settings.sound&&SETTINGS.heartbeat!==false){const c=AUDIO.ctx,t=c.currentTime;[0,.17].forEach((o,n)=>{const os=c.createOscillator(),g=c.createGain();os.type='sine';os.frequency.setValueAtTime(70,t+o);os.frequency.exponentialRampToValueAtTime(38,t+o+.12);
      g.gain.setValueAtTime(0,t+o);g.gain.linearRampToValueAtTime((n?.18:.26)*(.6+a*.4),t+o+.01);g.gain.exponentialRampToValueAtTime(.0001,t+o+.18);os.connect(g);g.connect(AUDIO.master);os.start(t+o);os.stop(t+o+.2);});}}catch(e){}}
}
(function hbLoop(){let l=performance.now();const f=t=>{const dt=Math.min(.1,(t-l)/1000);l=t;try{heartbeatTick(dt);}catch(e){}requestAnimationFrame(f);};requestAnimationFrame(f);})();
