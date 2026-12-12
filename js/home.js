/* =====================================================================
if(!store.get("voice_v3",false)){SETTINGS.voice=true;try{saveSettings();}catch(e){}store.set("voice_v2",true);store.set("voice_v3",true);}
   HOME PAGE · full-bleed crew key art, title lockup, menu, roster strip
   Replaces showTitle() and dresses the cold open.
   ===================================================================== */
const HOME_CREW=['overlord','hawk','ghost','sparks','drift','veil','wren'];
function homeNext(){const pr=store.get('progress',{});for(let i=0;i<MISSIONS.length;i++)if(!MISSIONS[i].hub&&!pr[MISSIONS[i].id])return i;return-1;}
function homeEmbers(){let h='';for(let i=0;i<26;i++)h+=`<i style="left:${(i*37)%100}%;animation-delay:${(i*.73)%9}s;animation-duration:${7+(i*1.3)%6}s"></i>`;return`<div class="embers">${h}</div>`;}
showTitle=function(){
  UI.mode='title';setHUD(false);
  const nx=homeNext(),started=Object.keys(store.get('progress',{})).length>0,m=nx>=0?MISSIONS[nx]:null;
  const crew=HOME_CREW.map((k,n)=>{const d=SQUAD_DEFS[k]||{name:'CAPTAIN',role:'Party defense captain',color:'#ffcf6a'},b=(typeof CREW_BIOS!=='undefined'&&CREW_BIOS[k])||{};
    return`<button class="hcard" data-k="${k}" style="--c:${d.color};animation-delay:${.5+n*.08}s"><span class="hpic" style="background-image:url(assets/ui/portrait_${k}.png)"></span><b>${d.name}</b><small>${d.role}</small>${b.quote?`<em>${b.quote}</em>`:''}</button>`;}).join('');
  screen(`<div class="home">
    <div class="hbg"></div><div class="hcrewart"></div><div class="hshade"></div>${homeEmbers()}
    <div class="hmain">
      <div class="hlock"><small>A REAL-TIME STEALTH TACTICS GAME · 1969</small><h1>BLACK<span>BERETS</span></h1><div class="hsub">SURVIVAL PENDING REVOLUTION</div>
        <p>Hired guns. A private army. A free breakfast program worth fighting for. From Oakland to Algiers.</p></div>
      <div class="hmenu">
        <button class="hpro" id="tPro"><span class="hproPic"></span><span class="hproTxt"><small>${store.get('seen_prologue_v2',false)?'THE STORY':'START HERE · 2 MIN'}</small><b>▶ WATCH THE PROLOGUE</b><em>Oakland, 1969. How three hired guns became the Black Berets.</em></span></button>
        ${started&&m?`<button class="hbtn hgo" id="tCont"><b>▶ CONTINUE</b><small>Chapter ${m.no} · ${m.name}</small></button>`:''}
        <button class="hbtn ${started&&m?'':'hgo'}" id="tPlay"><b>${started?'CAMPAIGN':'▶ START THE CAMPAIGN'}</b><small>${MISSIONS.filter(m=>!m.hub).length} missions · LA · Chicago · Detroit · New York · Algiers</small></button>
        <div class="hrow"><button class="hbtn sm" id="tOff">The Office</button><button class="hbtn sm" id="tCrew">Crew &amp; Skills</button></div>
        <div class="hrow"><button class="hbtn sm" id="tDos">Dossier</button><button class="hbtn sm" id="tLb">Leaderboard</button></div>
        <div class="hrow"><button class="hbtn sm" id="tSet">Settings</button><button class="hbtn sm" id="tHelp">How to play</button></div>
      </div>
    </div>
    <div class="hcrew"><div class="hcrewT">THE CREW · tap to meet them</div><div class="hcards">${crew}</div></div>
  </div>`);
  OV.classList.add('homeOV');
  btn('tPlay',showMissions);if(m)btn('tCont',()=>showBriefing(nx));
  btn('tOff',()=>showOffice(showTitle));btn('tCrew',()=>showCrew(showTitle));btn('tPro',()=>{store.set('seen_prologue_v2',true);showScene(PROLOGUE,{title:'PROLOGUE',after:showTitle});});
  btn('tHelp',()=>showHelp(showTitle));btn('tSet',()=>showSettings(showTitle));btn('tDos',()=>showArchive(showTitle));btn('tLb',()=>showBoard(showTitle));
  OV.querySelectorAll('.hcard').forEach(c=>c.onclick=()=>{ac();sfx('ui');const k=c.dataset.k,L=CREW_TALK[k];showScene([{who:k,text:L[store.get('talk_'+k,0)%Math.min(L.length,2)]}],{title:'THE CREW',after:showTitle});});
};
/* the screen() helper resets OV.className, so the home class only lives while the home page is up */
const _coldOpen=coldOpen;coldOpen=function(){_coldOpen();const co=OV.querySelector('.coldopen');if(co)OV.insertAdjacentHTML('afterbegin','<div class="hbg street"></div><div class="hshade"></div>'+homeEmbers());};
/* menu music: plays on every non-gameplay screen, fades out when a mission starts */
(function(){let cur=0;
  setInterval(()=>{const m=ART.audio&&ART.audio.music_menu;if(!m)return;
    const want=SETTINGS.music!==false&&AUDIO.settings.sound&&UI.mode!=='play'&&UI.mode!=='pause'&&!UI.radio&&!UI.story;
    const tgt=want?.32:0;cur+=(tgt-cur)*.25;if(Math.abs(cur-tgt)<.01)cur=tgt;
    try{m.loop=true;m.volume=cur;if(cur>0&&m.paused)m.play().catch(()=>{});if(cur===0&&!m.paused)m.pause();}catch(e){}},200);
  addEventListener('pointerdown',()=>{const m=ART.audio&&ART.audio.music_menu;if(m&&m.paused&&UI.mode!=='play'&&SETTINGS.music!==false&&AUDIO.settings.sound)m.play().catch(()=>{});},{passive:true});})();
