/* =====================================================================
   ONLINE — shared leaderboard.
   Works when the game runs as a Claude artifact with the `db` capability.
   Anywhere else (GitHub Pages, a local file) it quietly stays offline and
   the rest of the game is unaffected.
   Data: scores/<playerId> = { callsign, best:{missionId:{score,stars,time}}, total, at }
   ===================================================================== */
const ONLINE={db:null,me:null,ready:false,tried:false};

async function onlineInit(){
  if(ONLINE.tried)return ONLINE.ready;ONLINE.tried=true;
  try{
    if(!window.claude||typeof window.claude.use!=='function')return false;
    const db=await window.claude.use('db');const user=await window.claude.use('user');
    if(!db||!user)return false;
    ONLINE.db=db;ONLINE.me=await user.id();ONLINE.ready=!!ONLINE.me;
  }catch(e){ONLINE.ready=false;}
  return ONLINE.ready;
}

/* score: stars carry the most weight, then speed, then mercy and difficulty */
function missionScore(stars,time,mercy){
  const dm={story:.6,recruit:1,veteran:1.3,commando:1.6}[(window.G&&G.diff)||SETTINGS.diff]||1;
  return Math.round((stars*1000+Math.max(0,900-time)*2+(mercy?400:0))*dm);
}

function callsign(){return store.get('callsign','');}
function escTxt(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

async function submitScore(mid,stars,time,mercy){
  if(!(await onlineInit()))return null;
  const score=missionScore(stars,time,mercy);
  try{
    const ref=ONLINE.db.doc('scores/'+ONLINE.me);
    const snap=await ref.get();const cur=snap.exists?JSON.parse(JSON.stringify(snap.data())):{best:{}};
    cur.best=cur.best||{};const old=cur.best[mid];
    if(old&&old.score>=score&&cur.callsign===(callsign()||cur.callsign))return {score,best:old.score,improved:false};
    if(!old||score>old.score)cur.best[mid]={score,stars,time:Math.round(time)};
    cur.callsign=(callsign()||cur.callsign||'Recruit').slice(0,18);
    cur.total=Object.values(cur.best).reduce((a,b)=>a+(b.score||0),0);cur.at=Date.now();
    await ref.set(cur);return {score,best:cur.best[mid].score,improved:!old||score>old.score};
  }catch(e){return {score,error:true};}
}

async function showBoard(back){
  screen(`<div class="panel" style="max-width:560px"><h2>LEADERBOARD</h2><p id="lbMsg" style="color:#9fb0c2">Connecting…</p><div id="lbBody"></div>
    <div class="row"><button class="btn" id="lbBack">Back</button></div></div>`);
  btn('lbBack',back||showTitle);
  const msg=$('lbMsg'),body=$('lbBody');
  const t=setTimeout(()=>{if(msg&&!ONLINE.ready)msg.textContent='The leaderboard only works in the shared Claude version of the game.';},10000);
  if(!(await onlineInit())){clearTimeout(t);msg.textContent='The leaderboard only works in the shared Claude version of the game. Your stars and best times are still saved on this device.';return;}
  clearTimeout(t);
  let rows=[];
  try{const q=await ONLINE.db.collection('scores').orderBy('total','desc').limit(25).get();rows=q.docs.map(d=>({id:d.id,...d.data()}));}
  catch(e){msg.textContent='Could not load scores right now.';return;}
  if(!$('lbBody'))return;
  msg.innerHTML=`Your callsign: <input id="lbName" maxlength="18" value="${escTxt(callsign())}" placeholder="Pick a callsign" style="background:#0f1923;color:#fff;border:1px solid #33465a;border-radius:6px;padding:6px 8px;width:170px"> <button class="btn" id="lbSave" style="padding:6px 12px">Save</button><br><small>Win missions to post scores. Stars count most, then speed, difficulty and taking no lives.</small>`;
  btn('lbSave',async()=>{const v=$('lbName').value.trim().slice(0,18);store.set('callsign',v);
    try{const ref=ONLINE.db.doc('scores/'+ONLINE.me);const s=await ref.get();if(s.exists){const d=JSON.parse(JSON.stringify(s.data()));d.callsign=v||d.callsign;await ref.set(d);}}catch(e){}
    toast('Callsign saved.');showBoard(back);});
  if(!rows.length){body.innerHTML='<p>No scores yet. Be the first on the board.</p>';return;}
  const per=MISSIONS.filter(m=>!m.hub).map(m=>{let top=null;rows.forEach(r=>{const b=(r.best||{})[m.id];if(b&&(!top||b.score>top.b.score))top={r,b};});return {m,top};});
  body.innerHTML=`<table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map((r,i)=>`<tr style="${r.id===ONLINE.me?'color:#ffcf6a;font-weight:bold':''}"><td style="padding:4px 6px">${i+1}</td><td>${escTxt(r.callsign||'Recruit')}</td><td style="text-align:right">${Object.keys(r.best||{}).length} missions</td><td style="text-align:right;padding-right:6px">${(r.total||0).toLocaleString()}</td></tr>`).join('')}</table>
    <h3 style="margin-top:16px">Best per mission</h3><div style="font-size:13px;color:#c6d3df">${per.map(({m,top})=>`<div>${m.no} · ${escTxt(m.name)}: ${top?`<b>${escTxt(top.r.callsign||'Recruit')}</b> ${top.b.score.toLocaleString()} (${'★'.repeat(top.b.stars||0)}, ${fmtT(top.b.time)})`:'<i>open</i>'}</div>`).join('')}</div>`;
}
