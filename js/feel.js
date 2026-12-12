'use strict';
/* ============================================================
   FEEL — small things that make movement read as real:
   footfalls synced to the animation (by surface), dust / splash /
   snow kicks, breath in the cold, distant city ambience.
   ============================================================ */
const FEEL={last:new Map(),ambT:20+Math.random()*20,breathT:0};
function surfaceOf(x,y){const tx=Math.floor(x),ty=Math.floor(y);if(!inMap(tx,ty))return'pave';const t=MAP.t[ty][tx],k=floorKind(t,tx,ty);
  if(k==='water')return'water';if(k==='snow'||k==='ice'||/snow/i.test(MISSION.sub||''))return'snow';if(k==='dock'||k==='bridge'||k==='rail')return'metal';
  if(k==='sand'||k==='sandlot'||k==='gravel'||k==='lot')return'grit';return'pave';}
function stepSound(surf,gait,x,y,vol){if(!AUDIO.settings.sound||!AUDIO.ctx)return;const p=typeof panOf==='function'?panOf(x,y):0,g=vol*(gait==='run'?1:gait==='crawl'?.35:.6);
  if(g<.012)return;
  if(surf==='water'){_noise(.18,900,.6,g*2.2,'lowpass',p);return;}
  if(surf==='snow'){_noise(.11,700,.7,g*1.3,'lowpass',p);_noise(.06,2600,1,g*.35,'bandpass',p);return;}
  if(surf==='metal'){_noise(.07,420,6,g*1.8,'bandpass',p);return;}
  if(surf==='grit'){_noise(.08,2400,.8,g*1.2,'bandpass',p);return;}
  _noise(.05,1000+Math.random()*250,1.4,g*1.5,'bandpass',p);}
function kick(surf,x,y,big){const n=big?4:2;
  for(let i=0;i<n;i++){const a=Math.random()*TAU,s=.3+Math.random()*.5;
    if(surf==='water')RS.parts.push({x,y,z:2,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:30+Math.random()*30,life:.45,max:.45,col:'#cfe6ff',size:2,grav:1});
    else if(surf==='snow')RS.parts.push({x,y,z:2,vx:Math.cos(a)*s*.6,vy:Math.sin(a)*s*.6,vz:14+Math.random()*12,life:.6,max:.6,col:'#f2f6fa',size:2,grav:.5});
    else if(big)RS.parts.push({x,y,z:1,vx:Math.cos(a)*s*.5,vy:Math.sin(a)*s*.5,vz:6+Math.random()*6,life:.55,max:.55,col:surf==='grit'?'#b8a07a':'#8a8580',size:3,grav:.15,smoke:true,soft:true});}}
/* which frame of the cycle an actor is on, exactly as the renderer picks it */
function cycleFrame(u,isCmd){const anim=isCmd&&u.swim?'swim':animOf(u,isCmd);if(anim!=='walk'&&anim!=='run'&&anim!=='crawl'&&anim!=='carry')return null;
  const lk=isCmd?(u.key==='veil'&&u.disguised?'veil_uniform':u.key):u.type==='police'?(ART.actors.police?'police':'guard'):u.type==='officer'||u.type==='general'?u.type:u.dog?null:u.civ?'scientist':'guard';
  const set=lk&&ART.actors[lk];const A=set&&(set[anim]||set.walk);const key=(isCmd?'c':'g')+(isCmd?u.id:u.idn);const t=animTime(key,anim);
  if(!A)return{fr:Math.floor(t*9/PI),n:2,anim};const s=A.s,fpsK=(A===set.walk&&anim==='run')?1.7:(A===set.walk&&anim==='carry')?.75:1;
  return{fr:Math.floor(t*s.fps*fpsK)%s.frames,n:s.frames,anim};}
function footfalls(){const c0=sel(),ears=c0||G.squad[0];
  const each=(u,isCmd)=>{if(u.dead||!u.moving||u.swim||u.vault||(!isCmd&&(u.fixed||u.water||u.rail||u.civ)))return;
    const cf=cycleFrame(u,isCmd);if(!cf)return;const key=(isCmd?'c':'g')+(isCmd?u.id:u.idn),prev=FEEL.last.get(key);FEEL.last.set(key,cf.fr);
    if(prev===undefined||prev===cf.fr)return;const half=Math.max(1,Math.round(cf.n/2));if(cf.fr%half!==0)return;
    const d=ears?Math.hypot(u.x-ears.x,u.y-ears.y):0;const vol=isCmd?(u===c0?.9:.55):Math.max(0,1-d/11)*(u.dog?.4:.85);
    const surf=surfaceOf(u.x,u.y);const gait=cf.anim==='run'||(isCmd&&u.gait==='run')?'run':cf.anim==='crawl'?'crawl':'walk';
    stepSound(surf,gait,u.x,u.y,vol);if(gait==='run'||surf==='water'||surf==='snow')kick(surf,u.x+Math.cos(u.facing)*.1,u.y+Math.sin(u.facing)*.1,gait==='run');};
  for(const c of G.squad)each(c,true);for(const g of G.guards)each(g,false);}
/* breath in the cold */
function breath(dt){if(!/snow/i.test(MISSION.sub||'')&&THEME()!=='arctic')return;FEEL.breathT-=dt;if(FEEL.breathT>0)return;FEEL.breathT=1.6+Math.random();
  const who=[...G.squad.filter(c=>!c.dead&&!c.swim),...G.guards.filter(g=>!g.dead&&!g.dog&&!g.fixed)].slice(0,14);
  for(const u of who){const a=u.facing;RS.parts.push({x:u.x+Math.cos(a)*.18,y:u.y+Math.sin(a)*.18,z:(u.z||0)+(u.gait==='crouch'?30:42),vx:Math.cos(a)*.25,vy:Math.sin(a)*.25,vz:4,life:1.1,max:1.1,col:'#e8eef4',size:3,grav:-.05,smoke:true,soft:true});}}
/* a living city just out of sight */
function ambience(dt){FEEL.ambT-=dt;if(FEEL.ambT>0||!AUDIO.ctx||!AUDIO.settings.sound||G.alarm.t>0)return;FEEL.ambT=28+Math.random()*40;
  const p=Math.random()*1.6-.8,th=THEME(),r=Math.random();
  if(th!=='algiers'&&r<.35){for(let i=0;i<3;i++){_tone(620,880,.55,'sine',.012,i*1.1);_tone(880,620,.55,'sine',.012,i*1.1+.55);}}   // distant siren
  else if(r<.6){_noise(.09,600,3,.07,'bandpass',p);setTimeout(()=>_noise(.1,550,3,.06,'bandpass',p),170);setTimeout(()=>_noise(.09,580,3,.05,'bandpass',p),900);} // far dog
  else if(r<.8&&th==='city'){_tone(196,196,1.6,'sawtooth',.008);_tone(247,247,1.6,'sawtooth',.007);}  // far-off train
  else{_noise(1.6,300,.4,.05,'lowpass',p);}  // a car passing a block over
}
const FEEL_updateWorld=updateWorld;updateWorld=function(dt){FEEL_updateWorld(dt);if(!G||G.over||G.demo)return;try{footfalls();breath(dt);ambience(dt);}catch(e){}};
