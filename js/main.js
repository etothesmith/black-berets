'use strict';
/* ============================================================
   MAIN — boot + game loop
   ============================================================ */
let NOW=0,last=performance.now();
AUDIO.settings.sound=SETTINGS.sound;AUDIO.settings.music=SETTINGS.music;AUDIO.settings.haptics=SETTINGS.haptics;

/* the menus sit on top of a live view of Central Avenue at night */
function menuBackdrop(){startMission(1,'veteran');G.demo=true;UI.mode=UI.mode==='play'?'menu':UI.mode;cam.zoom=VW<700?.72:1;centerOn(22,9);}

function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;NOW+=dt;
  if(G){
    if(UI.mode==='play'&&UI.photo){panInput(dt);}
    else if(UI.mode==='play'&&UI.tour){updateTour(dt);updateParticles(dt);updateHUD();}
    else if(UI.mode==='play'){panInput(dt);let wdt=dt*(UI.speed||1);if(RS.slowT>0){RS.slowT-=dt;wdt=dt*.3;}if(!G.plan.on&&!G.over)updateWorld(wdt);updateParticles(wdt);updateHUD();updateDialogue(dt);}
    else if(G.demo){G.time+=dt;for(const g of G.guards){RS.rays[g.idn]=null;updateGuard(g,dt);}updateParticles(dt);
      const[X,Y]=P(22,10);cam.x=X+Math.sin(NOW*.1)*260;cam.y=Y+Math.cos(NOW*.08)*100;}
    else if(UI.mode==='end')updateParticles(dt);
    render(UI.mode==='pause'||UI.photo?0:dt);
    if(UI.mode==='play'&&!UI.photo&&(MINI.f=(MINI.f||0)+1)%3===0)drawMinimap();else if(UI.mode!=='play'&&MINI.cv)MINI.cv.style.display='none';
    try{musicTick();}catch(e){}
  }
  requestAnimationFrame(frame);
}
setHUD(false);
menuBackdrop();
coldOpen();
loadArt(()=>{RS.dirtyGfx=true;if(UI.mode==='title'&&store.get('opened',false))showTitle();});
requestAnimationFrame(frame);
