'use strict';
/* ============================================================
   INPUT — direct control of the selected crew member.
   · Keyboard: WASD/arrows move · Shift sprint · C crouch · Space act
     · X roll · Q/E/F/G skills · Tab next crew · V camera view · B plan
   · Gamepad (USB or Bluetooth, standard mapping): left stick move,
     right stick camera, A act, B roll, X/Y/RT/R3 skills, LT sprint,
     L3 crouch, LB/RB crew, D-pad up camera, D-pad down plan, Start pause
   · Touch: floating thumbstick on the left, action buttons on the right
   Tap/click-to-move still works everywhere.
   ============================================================ */
const INPUT={mx:0,my:0,run:false,moving:false,src:'kb',padIdx:-1,prevBtn:[],stick:{x:0,y:0},touchRun:false,keys:new Set(),pushT:0,lastLook:0};
const DEAD=.18;
function radial(x,y){const m=Math.hypot(x,y);if(m<DEAD)return[0,0];const k=Math.min(1,(m-DEAD)/(1-DEAD))/m;return[x*k,y*k];}

/* ---------- keyboard (capture phase, so these keys don't reach the old pan/plan bindings) ---------- */
const MOVE_KEYS={w:[0,1],arrowup:[0,1],s:[0,-1],arrowdown:[0,-1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
  const k=e.key.toLowerCase();if(UI.mode!=='play'||UI.photo||!G||G.demo)return;
  const grab=()=>{e.preventDefault();e.stopImmediatePropagation();};
  if(MOVE_KEYS[k]){INPUT.keys.add(k);INPUT.src='kb';grab();return;}
  if(k==='shift'){INPUT.keys.add('shift');grab();return;}
  if(e.repeat)return;
  if(k===' '){grab();if(UI.dlg){advanceDialogue();return;}INPUT.action();return;}
  if(k==='x'){grab();INPUT.roll();return;}
  if(k==='v'){grab();V3.cycle();return;}
  if(k==='b'){grab();togglePlan();return;}
  if(k==='n'){grab();toggleCones();return;}
  if(k==='tab'){grab();cycleCrew(e.shiftKey?-1:1);return;}
  if((k==='q'||k==='e'||k==='f'||k==='g')&&V3.mode!=='iso'){grab();const c=sel();if(!c)return;const s=(SKILLS[c.key]||[]).find(q=>q.key===k.toUpperCase())||(SKILLS[c.key]||[])['qefg'.indexOf(k)];if(s)INPUT.skill(s.k);return;}
},true);
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(MOVE_KEYS[k]||k==='shift'){INPUT.keys.delete(k);if(UI.mode==='play')e.stopImmediatePropagation();}},true);
addEventListener('blur',()=>INPUT.keys.clear());
function cycleCrew(d){if(!G)return;const n=G.squad.length;for(let i=1;i<=n;i++){const j=((G.sel+d*i)%n+n)%n,c=G.squad[j];if(c&&!c.dead&&c.freed!==false){select(j);if(V3.mode==='iso'){cam.follow=j;centerOn(c.x,c.y);}return;}}}

/* ---------- gamepad ---------- */
addEventListener('gamepadconnected',e=>{INPUT.padIdx=e.gamepad.index;toast(`Controller connected: ${e.gamepad.id.replace(/\(.*\)/,'').trim().slice(0,32)||'gamepad'}`,'#9fd0ff');document.body.classList.add('pad');});
addEventListener('gamepaddisconnected',e=>{if(INPUT.padIdx===e.gamepad.index)INPUT.padIdx=-1;toast('Controller disconnected');document.body.classList.remove('pad');});
function readPad(){if(!navigator.getGamepads)return null;const ps=navigator.getGamepads();let p=INPUT.padIdx>=0?ps[INPUT.padIdx]:null;
  if(!p)for(const q of ps)if(q&&q.connected){p=q;INPUT.padIdx=q.index;break;}return p;}
function padPressed(p,i){const b=p.buttons[i];const now=!!(b&&(b.pressed||b.value>.5)),was=!!INPUT.prevBtn[i];return now&&!was;}
function pollPad(dt){const p=readPad();if(!p)return;
  const b=i=>{const x=p.buttons[i];return!!(x&&(x.pressed||x.value>.5));};
  const[lx,ly]=radial(p.axes[0]||0,p.axes[1]||0),[rx,ry]=radial(p.axes[2]||0,p.axes[3]||0);
  if(UI.mode==='play'&&G&&!G.demo){
    if(lx||ly){INPUT.src='pad';INPUT.stick={x:lx,y:-ly};}else if(INPUT.src==='pad')INPUT.stick={x:0,y:0};
    INPUT.padRun=b(6);
    if(rx||ry){if(V3.mode!=='iso'){V3.look(rx*900*dt,ry*700*dt);}else{cam.follow=-1;cam.x+=rx*900*dt/cam.zoom;cam.y+=ry*900*dt/cam.zoom;clampCam();}}
    const c=sel(),sk=c?(SKILLS[c.key]||[]):[];
    if(padPressed(p,0)){if(UI.dlg)advanceDialogue();else INPUT.action();}
    if(padPressed(p,1))INPUT.roll();
    if(padPressed(p,2)&&sk[0])INPUT.skill(sk[0].k);
    if(padPressed(p,3)&&sk[1])INPUT.skill(sk[1].k);
    if(padPressed(p,7)&&sk[2])INPUT.skill(sk[2].k);
    if(padPressed(p,11)&&sk[3])INPUT.skill(sk[3].k);
    if(padPressed(p,10))setGait('crouch');
    if(padPressed(p,4)||padPressed(p,14))cycleCrew(-1);
    if(padPressed(p,5)||padPressed(p,15))cycleCrew(1);
    if(padPressed(p,12))V3.cycle();
    if(padPressed(p,13)||padPressed(p,8))togglePlan();
    if(padPressed(p,9))pause();
  }else{
    // menus: D-pad / stick moves focus between buttons, A presses, B goes back, Start resumes
    const nav=(padPressed(p,12)||(ly<-.6&&!INPUT.navLock))?[0,-1]:(padPressed(p,13)||(ly>.6&&!INPUT.navLock))?[0,1]:(padPressed(p,14)||(lx<-.6&&!INPUT.navLock))?[-1,0]:(padPressed(p,15)||(lx>.6&&!INPUT.navLock))?[1,0]:null;
    INPUT.navLock=Math.abs(lx)>.4||Math.abs(ly)>.4;
    if(nav)menuFocusMove(nav[0],nav[1]);
    if(padPressed(p,0)){const f=document.activeElement;if(f&&f!==document.body&&f.click)f.click();else menuFocusMove(0,1);}
    if(padPressed(p,1)||padPressed(p,9)){if(UI.mode==='pause'&&padPressed(p,9))resume();else{const back=[...document.querySelectorAll('#overlay button')].find(x=>/^(back|done|resume|close|continue)/i.test(x.textContent.trim()));if(back)back.click();}}
  }
  INPUT.prevBtn=p.buttons.map(x=>!!(x&&(x.pressed||x.value>.5)));
  if(p.vibrationActuator&&INPUT.rumble){try{p.vibrationActuator.playEffect('dual-rumble',{duration:INPUT.rumble,strongMagnitude:.6,weakMagnitude:.4});}catch(e){}INPUT.rumble=0;}
}
function menuFocusMove(dx,dy){const els=[...document.querySelectorAll('#overlay button:not([disabled]),#overlay .btn:not([disabled]),#overlay [data-buy],#overlay input')].filter(e=>e.offsetParent);
  if(!els.length)return;const cur=document.activeElement;if(!els.includes(cur)){els[0].focus();return;}
  const r0=cur.getBoundingClientRect(),c0={x:r0.left+r0.width/2,y:r0.top+r0.height/2};let best=null,bs=1e9;
  for(const e of els){if(e===cur)continue;const r=e.getBoundingClientRect(),c={x:r.left+r.width/2,y:r.top+r.height/2},vx=c.x-c0.x,vy=c.y-c0.y,along=vx*dx+vy*dy;if(along<=4)continue;
    const s=along+Math.abs(vx*dy-vy*dx)*2.5;if(s<bs){bs=s;best=e;}}
  if(best){best.focus();best.scrollIntoView({block:'nearest'});}}

/* ---------- combine sources, drive the selected crew member ---------- */
function moveBasis(){if(V3.mode!=='iso'){const f=V3.fwd();return{fx:f.x,fy:f.y,rx:-f.y,ry:f.x};}
  return{fx:-Math.SQRT1_2,fy:-Math.SQRT1_2,rx:Math.SQRT1_2,ry:-Math.SQRT1_2};}
function blockedAt(c,x,y){const mm=moveMode(c);const ok=(px,py)=>walkable(Math.floor(px),Math.floor(py),mm);const r=.2;
  return!(ok(x,y)&&ok(x+r,y)&&ok(x-r,y)&&ok(x,y+r)&&ok(x,y-r));}
INPUT.update=function(dt){
  pollPad(dt);
  let mx=0,my=0;for(const k of INPUT.keys)if(MOVE_KEYS[k]){mx+=MOVE_KEYS[k][0];my+=MOVE_KEYS[k][1];}
  const km=Math.hypot(mx,my);if(km){mx/=km;my/=km;}
  if(!km&&(INPUT.src==='pad'||INPUT.src==='touch')){mx=INPUT.stick.x;my=INPUT.stick.y;}
  INPUT.mx=mx;INPUT.my=my;INPUT.run=INPUT.keys.has('shift')||INPUT.padRun||INPUT.touchRun;
  if(UI.mode!=='play'||!G||G.demo||G.over||UI.tour||UI.photo||G.plan.on){INPUT.moving=false;return;}
  const c=sel();if(!c||c.dead||c.freed===false){INPUT.moving=false;return;}
  if(V3.mode==='1st'&&!c.action&&!c.roll&&!c.vault&&c.atkT<=0)c.facing=V3.yaw;
  const mag=Math.hypot(mx,my);
  if(mag<.05){if(INPUT.moving){c.path=[];c.analog=1;}INPUT.moving=false;INPUT.pushT=0;return;}
  if(c.vault||c.roll)return;
  const B=moveBasis();let wx=B.rx*mx+B.fx*my,wy=B.ry*mx+B.fy*my;const wl=Math.hypot(wx,wy);wx/=wl;wy/=wl;
  if(c.action){c.action=null;}if(c.overwatch){c.overwatch=false;refreshSkills();}
  INPUT.moving=true;c.analog=Math.max(.35,Math.min(1,mag));
  c.runOnce=INPUT.run&&c.carrying<0;
  if(V3.mode==='iso')cam.follow=c.id;
  const step=.55;let tx=c.x+wx*step,ty=c.y+wy*step;
  if(blockedAt(c,tx,ty)){
    // push against a fence for a moment to climb it
    const fx=Math.floor(c.x+wx*.7),fy=Math.floor(c.y+wy*.7);
    if(tileAt(fx,fy)==='f'&&c.carrying<0){INPUT.pushT+=dt;if(INPUT.pushT>.35){INPUT.pushT=0;execOrder(c,{t:'vault',fx,fy});return;}}
    if(!blockedAt(c,c.x+wx*step,c.y)){tx=c.x+wx*step;ty=c.y;}else if(!blockedAt(c,c.x,c.y+wy*step)){tx=c.x;ty=c.y+wy*step;}else{c.path=[];c.facing=Math.atan2(wy,wx);return;}}
  else INPUT.pushT=0;
  c.path=[{x:tx,y:ty}];
};
/* analog stick: a light push creeps, a full push walks */
const IN_moveAlong=moveAlong;moveAlong=function(u,spd,dt){if(u.key!=null&&INPUT.moving&&u.id===G.sel&&u.analog<1)spd*=u.analog;return IN_moveAlong(u,spd,dt);};

/* ---------- context action: the right thing for whatever is in front of you ---------- */
function aimYaw(c){return V3.mode!=='iso'?V3.yaw:c.facing;}
function inFront(c,x,y,maxA){const a=Math.atan2(y-c.y,x-c.x);return Math.abs(angDiff(a,aimYaw(c)))<=maxA;}
function bestGuard(c,range,maxA,needSight){let best=null,bs=1e9;
  for(const g of G.guards){if(g.dead||g.civ||g.carriedBy>=0)continue;const d=Math.hypot(g.x-c.x,g.y-c.y);if(d>range)continue;
    const a=Math.abs(angDiff(Math.atan2(g.y-c.y,g.x-c.x),aimYaw(c)));if(a>maxA&&d>1)continue;if(needSight&&!los(c.x,c.y,g.x,g.y))continue;
    const s=d+a*3;if(s<bs){bs=s;best=g;}}return best;}
function nearestBody(c,range){let best=null,bd=range;for(const g of G.guards){if(!g.dead||g.carriedBy>=0||g.stashed||g.sunk)continue;const d=Math.hypot(g.x-c.x,g.y-c.y);if(d<bd){bd=d;best=g;}}return best;}
function nearestObjective(c,range){let best=null,bd=range;for(const o of MISSION.objectives||[]){if((o.type!=='destroy'&&o.type!=='interact')||!G.obj[o.id]||G.obj[o.id].done||o.x==null)continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(d<bd){bd=d;best=o;}}return best;}
function nearestItem(c,range){let best=null,bd=range;for(const it of G.items||[]){if(it.taken)continue;const d=Math.hypot(it.x-c.x,it.y-c.y);if(d<bd){bd=d;best=it;}}return best;}
function contextHit(c){
  const ranged=(c.key==='ghost'||c.key==='drift')&&c.ammo>0;
  const g=bestGuard(c,ranged?weaponRange(c):2.2,ranged?.35:1.1,ranged);if(g)return{kind:'guard',o:g};
  const it=nearestItem(c,1.6);if(it)return{kind:'item',o:it};
  const o=nearestObjective(c,2.4);if(o)return{kind:'target',o};
  const b=nearestBody(c,1.6);if(b)return{kind:'body',o:b};
  return null;}
INPUT.action=function(){if(UI.mode!=='play'||!G||G.plan.on&&false)return;const c=sel();if(!c||c.dead)return;
  if(c.carrying>=0){issue(c,{t:'drop'});return;}
  const fx=Math.floor(c.x+Math.cos(aimYaw(c))*.9),fy=Math.floor(c.y+Math.sin(aimYaw(c))*.9);
  const hit=contextHit(c);
  if(!hit){if(tileAt(fx,fy)==='f'){execOrder(c,{t:'vault',fx,fy});return;}toast(V3.mode==='1st'?'Nothing to use here. Aim at a guard, body or target.':'Nothing in reach. Walk up to a guard, body, item or target.');return;}
  const opts=contextActions(hit,c).filter(o=>o.cls!=='watch');
  const ok=opts.find(o=>o.cls!=='bad')||opts[0];
  if(ok){ok.fn();INPUT.rumble=60;return;}
  if(hit.kind==='guard')toast(c.key==='ghost'||c.key==='drift'?'No clean shot.':`${cmdName(c)} can't take him out. Switch to DEACON or TIDE, or use a skill.`);
  else if(hit.kind==='body')toast('Only DEACON can carry bodies; anyone can tie up a knocked-out guard.');
  else if(hit.kind==='target')toast('Only OTIS or TIDE can blow that up.');};
INPUT.aimTarget=function(){const c=sel();if(!c||c.dead)return null;const h=contextHit(c);if(!h)return null;
  const o=contextActions(h,c).filter(x=>x.cls!=='watch'&&x.cls!=='bad')[0];return o?`[${INPUT.src==='pad'?'A':V3.mobile?'ACT':'SPACE'}] ${o.label}`:null;};

/* skills without a tap: aim with the camera / facing */
INPUT.skill=function(k){const c=sel();if(!c||c.dead)return;const def=(SKILLS[c.key]||[]).find(q=>q.k===k);if(!def)return;
  if(def.instant||k==='carry'&&c.carrying>=0){useSkill(k);return;}
  if(V3.mode==='iso'&&INPUT.src==='kb'){useSkill(k);return;}   // mouse users keep tap-to-target
  const tg=def.target,yaw=aimYaw(c);
  if(tg==='guard'){const ranged=k==='shoot'||k==='tknife'||k==='ping';const g=bestGuard(c,ranged?(k==='tknife'?5:weaponRange(c)):14,ranged?.4:.7,ranged||k==='orders'||k==='distract');
    if(!g){toast('No guard in your sights. Face one first.');return;}
    if(k==='shoot'){const why=shotProblem(c,g);if(why&&!G.plan.on){toast(why);return;}}
    issue(c,{t:k,g:g.idn});}
  else if(tg==='body'){const b=nearestBody(c,6);if(!b){toast('No body nearby.');return;}issue(c,{t:k==='uniform'?'uniform':'carry',g:b.idn});}
  else if(tg==='objective'){const o=nearestObjective(c,30);if(!o){toast('No target left.');return;}issue(c,{t:'charge',oi:o.id});}
  else if(tg==='crew'){let best=null,bd=1e9;for(const q of G.squad){if(!active(q)||q.hp>=q.maxHp)continue;const d=Math.hypot(q.x-c.x,q.y-c.y);if(d<bd){bd=d;best=q;}}if(!best){toast('Nobody is hurt.');return;}issue(c,{t:k,c:best.id});}
  else if(tg==='ground'){let p=null;if(V3.mode!=='iso')p=V3.groundAt(VW/2,V3.mode==='1st'?VH/2:VH*.42);
    const maxR=k==='ping'?12:k==='trap'?3:7;if(!p||Math.hypot(p.x-c.x,p.y-c.y)>maxR){const r=k==='trap'?1.2:5;p={x:c.x+Math.cos(yaw)*r,y:c.y+Math.sin(yaw)*r};}
    issue(c,{t:k,x:p.x,y:p.y});}
  G.skill=null;refreshSkills();sfx('ui');};

/* ---------- dodge roll (from City Squirrel): a quick low dash ---------- */
INPUT.roll=function(){const c=sel();if(!c||c.dead||c.carrying>=0||c.swim||c.vault||c.roll||(c.rollCd||0)>0)return;
  let dx=INPUT.mx,dy=INPUT.my,wx,wy;if(Math.hypot(dx,dy)>.1){const B=moveBasis();wx=B.rx*dx+B.fx*dy;wy=B.ry*dx+B.fy*dy;}else{wx=Math.cos(c.facing);wy=Math.sin(c.facing);}
  const l=Math.hypot(wx,wy)||1;c.roll={dx:wx/l,dy:wy/l,t:0};c.rollCd=.9;c.action=null;c.path=[];c.facing=Math.atan2(wy,wx);makeNoise(c.x,c.y,2.2,'step');sfx('step');INPUT.rumble=40;};
const IN_updateCommando=updateCommando;updateCommando=function(c,dt){
  if(c.rollCd>0)c.rollCd-=dt;
  if(c.roll&&!c.dead){const r=c.roll;r.t+=dt;const sp=5.2*(1-r.t/.45)+1.5,nx=c.x+r.dx*sp*dt,ny=c.y+r.dy*sp*dt;
    if(!blockedAt(c,nx,ny)){c.x=nx;c.y=ny;}else r.t=1;c.moving=true;c.phase+=dt*12;
    if(r.t>=.45){c.roll=null;c.moving=false;}
    c.atkT-=dt;return;}
  IN_updateCommando(c,dt);};
/* a rolling crew member is low and fast: harder to pick out at range */
const IN_seesCmd=seesCmd;seesCmd=function(g,c,x,y){const v=IN_seesCmd(g,c,x,y);if(v===1&&c.roll)return 0;return v;};
const IN_animOf=animOf;animOf=function(u,isCmd){if(isCmd&&u.roll)return'crawl';return IN_animOf(u,isCmd);};

/* ---------- touch controller ---------- */
function isTouch(){return matchMedia('(pointer:coarse)').matches||'ontouchstart'in window;}
function vpadWanted(){return UI.mode==='play'&&G&&!G.demo&&!UI.tour&&!UI.photo&&isTouch()&&(V3.mode!=='iso'||SETTINGS.vpad);}
function refreshVpad(){const v=$('vpad');if(!v)return;const on=!!vpadWanted();v.classList.toggle('on',on);document.body.classList.toggle('vpadOn',on&&innerHeight<520);const c=G&&sel();
  const r=$('vpRun');if(r)r.classList.toggle('lit',!!INPUT.touchRun);const cr=$('vpCrouch');if(cr)cr.classList.toggle('lit',!!(c&&c.gait==='crouch'));}
(function buildVpad(){const v=document.createElement('div');v.id='vpad';
  v.innerHTML=`<div id="vpZone"><div id="vpBase"><div id="vpKnob"></div></div><span id="vpHint">MOVE</span></div>
    <div id="vpBtns"><button id="vpAct">ACT</button><button id="vpRoll">ROLL</button><button id="vpRun">RUN</button><button id="vpCrouch">CROUCH</button><button id="vpCam">VIEW</button></div>`;
  document.body.appendChild(v);
  const zone=$('vpZone'),base=$('vpBase'),knob=$('vpKnob');let id=null,c0=null;const R=56;
  zone.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ac();id=e.pointerId;zone.setPointerCapture(id);c0={x:e.clientX,y:e.clientY};
    const zr=zone.getBoundingClientRect();base.style.left=(e.clientX-zr.left)+'px';base.style.top=(e.clientY-zr.top)+'px';base.classList.add('on');knob.style.transform='translate(-50%,-50%)';INPUT.src='touch';});
  zone.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;e.preventDefault();let dx=e.clientX-c0.x,dy=e.clientY-c0.y;const d=Math.hypot(dx,dy);
    // drag far and the base follows the thumb
    if(d>R*1.4){const k=(d-R*1.4)/d;c0.x+=dx*k;c0.y+=dy*k;const zr=zone.getBoundingClientRect();base.style.left=(c0.x-zr.left)+'px';base.style.top=(c0.y-zr.top)+'px';dx=e.clientX-c0.x;dy=e.clientY-c0.y;}
    const m=Math.min(1,Math.hypot(dx,dy)/R),a=Math.atan2(dy,dx);knob.style.transform=`translate(calc(-50% + ${Math.cos(a)*m*R}px),calc(-50% + ${Math.sin(a)*m*R}px))`;
    const[x,y]=radial(Math.cos(a)*m,Math.sin(a)*m);INPUT.stick={x,y:-y};INPUT.src='touch';});
  const end=e=>{if(e.pointerId!==id)return;id=null;base.classList.remove('on');INPUT.stick={x:0,y:0};};
  zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
  const tapBtn=(bid,fn)=>{const b=$(bid);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ac();b.classList.add('down');fn();vib(12);refreshVpad();});
    b.addEventListener('pointerup',()=>b.classList.remove('down'));b.addEventListener('pointerleave',()=>b.classList.remove('down'));};
  tapBtn('vpAct',()=>{if(UI.dlg)advanceDialogue();else INPUT.action();});tapBtn('vpRoll',()=>INPUT.roll());
  tapBtn('vpRun',()=>{INPUT.touchRun=!INPUT.touchRun;});tapBtn('vpCrouch',()=>setGait('crouch'));tapBtn('vpCam',()=>V3.cycle());
})();

/* ---------- top bar: camera view button ---------- */
(function(){const t=$('top'),m=$('bMenu');if(!t||!m)return;const b=document.createElement('button');b.className='ibtn';b.id='bView';b.title='Camera view (V)';b.setAttribute('aria-label','Camera view');b.textContent='2D';
  b.addEventListener('click',e=>{e.stopPropagation();ac();V3.cycle();});t.insertBefore(b,m);})();

/* ---------- hook into the frame loop ---------- */
const IN_updateHUD=updateHUD;updateHUD=function(){IN_updateHUD();if((INPUT.hudT=(INPUT.hudT||0)+1)%10===0)refreshVpad();};
const IN_updateWorld=updateWorld;updateWorld=function(dt){INPUT.update(dt);IN_updateWorld(dt);};
/* keep reading the pad in menus too */
(function padLoop(){if(UI.mode!=='play'||!G||G.demo)pollPad(1/60);else if(G&&G.plan&&G.plan.on)pollPad(1/60);requestAnimationFrame(padLoop);})();
/* restore the saved camera view when a mission starts */
const IN_startMission=startMission;startMission=function(i,d){IN_startMission(i,d);if(!G.demo&&SETTINGS.view&&SETTINGS.view!==V3.mode)V3.setMode(SETTINGS.view,true);setTimeout(refreshVpad,50);};

addEventListener('change',e=>{if(e.target&&e.target.dataset&&e.target.dataset.k==='vpad')setTimeout(refreshVpad,0);},true);
