/* Black Berets: squad orders. Tap a teammate (not the one you're playing) for an order ring:
   Control · Follow · Hold · Go to (move / hide / snipe / snipe from a roof) · Hold fire / Fire at will.
   Teammates you're not playing act on their own: followers keep formation and copy your crouch and sprint,
   armed ones return fire on guards who are onto the crew, DEACON and TIDE take down guards who come close. */
const SQ_LBL={follow:'FOLLOW',hold:'HOLD',goto:'MOVING'};
const sqArmed=c=>(c.key==='ghost'||c.key==='drift')&&c.ammo>0;
const sqHot=g=>!g.dead&&!g.civ&&!g.vip&&!g.rail&&g.carriedBy<0&&!g.stashed&&(g.state==='alert'||(g.aw&&Math.max(...g.aw)>.6));
const sqCol=c=>SQUAD_DEFS[c.key].color;
function sqSet(c,sq,quiet){c.sq=sq;if(sq.m==='hold'){c.path=[];c.action=null;}
  if(!quiet){sfx('ui');const msg={follow:`${cmdName(c)}: on you.`,hold:`${cmdName(c)}: holding here.`}[sq.m];if(msg)toast(msg,sqCol(c));}}
function sqPath(c,x,y){return withRoof(c,()=>findPath(c.x,c.y,x,y,moveMode(c)))||[];}
function sqSend(c,x,y,arr){c.sq={m:'goto',x,y,arr};c.overwatch=false;execOrder(c,{t:'move',x,y});
  toast(`${cmdName(c)}: ${arr==='hide'?'moving to hide':arr==='snipe'?'setting up to snipe':'moving'}.`,sqCol(c));}
function sqRoe(c,v){c.roe=v;}
function sqRing(c,sx,sy){const s=sel(),opts=[];
  opts.push({icon:'interact',label:'Control',fn:()=>select(c.id)});
  if(s&&s!==c&&!s.dead){if(c.sq&&c.sq.m==='follow'&&c.sq.lead===s.id)opts.push({icon:'drop',label:'Stay',fn:()=>sqSet(c,{m:'hold'})});
    else opts.push({icon:'run',label:'Follow me',fn:()=>sqSet(c,{m:'follow',lead:s.id})});}
  opts.push({icon:'crouch',label:'Hold',fn:()=>sqSet(c,{m:'hold'})});
  opts.push({icon:'eye',label:'Go to…',fn:()=>{UI.sqGo=c.id;toast(`Tap where ${cmdName(c)} should go.`,sqCol(c));}});
  opts.push(c.roe==='hold'?{icon:'shoot',label:'Fire at will',fn:()=>{sqRoe(c,'free');toast(`${cmdName(c)}: weapons free.`,sqCol(c));}}
                          :{icon:'whistle',label:'Hold fire',fn:()=>{sqRoe(c,'hold');toast(`${cmdName(c)}: holding fire.`,sqCol(c));}});
  openRing(sx,sy,opts);}
function sqAll(m){const s=sel();if(!s||!G)return;let n=0;for(const c of G.squad){if(c===s||!active(c))continue;n++;
    if(m==='follow')sqSet(c,{m:'follow',lead:s.id},true);else if(m==='hold')sqSet(c,{m:'hold'},true);else c.roe=m==='free'?'free':'hold';}
  sfx('ui');toast(!n?'No one else to order.':{follow:`Squad: on ${cmdName(s)}.`,hold:'Squad: hold positions.',free:'Squad: weapons free.',hold_fire:'Squad: hold fire.'}[m],'#ffe9a0');}
function sqMenu(sx,sy){const anyFree=G.squad.some(c=>active(c)&&c!==sel()&&c.roe!=='hold');
  openRing(sx,sy,[{icon:'run',label:'All follow',fn:()=>sqAll('follow')},{icon:'crouch',label:'All hold',fn:()=>sqAll('hold')},
    anyFree?{icon:'whistle',label:'Hold fire',fn:()=>sqAll('hold_fire')}:{icon:'shoot',label:'Fire at will',fn:()=>sqAll('free')}]);}

/* go-to target ring */
function sqGoRing(c,sx,sy){const w=toGrid(sx,sy),opts=[{icon:'run',label:'Move here',fn:()=>sqSend(c,w.x,w.y,null)},{icon:'crouch',label:'Hide here',fn:()=>sqSend(c,w.x,w.y,'hide')}];
  if(sqArmed(c))opts.push({icon:'shoot',label:'Snipe here',fn:()=>sqSend(c,w.x,w.y,'snipe')});
  if(V3.mode==='iso'&&typeof roofHit==='function'&&BLD.length){const rh=roofHit(sx,sy,c);if(rh&&(rh.b.pts.some(p=>p.lad)||CLIMBERS[c.key]))
    opts.push({icon:'eye',label:sqArmed(c)?'Snipe from roof':'Up to the roof',fn:()=>{c.sq={m:'goto',x:rh.w.x,y:rh.w.y,arr:sqArmed(c)?'snipe':'hide',roof:rh.b.id};execOrder(c,{t:'climb',b:rh.b.id,then:{x:rh.w.x,y:rh.w.y}});toast(`${cmdName(c)}: heading for the roof.`,sqCol(c));}});}
  openRing(sx,sy,opts);}

const SQ_onTap=onTap;onTap=function(sx,sy,btn){
  if(G&&UI.mode==='play'&&!UI.dlg){
    if(UI.sqGo!=null){const c=G.squad[UI.sqGo];UI.sqGo=null;if(btn===2||!c||!active(c))return;sqGoRing(c,sx,sy);return;}
    if(btn!==2&&!G.skill&&!G.plan.on&&!MISSION.training){const hit=pickAt(sx,sy),s=sel();
      if(hit&&hit.kind==='cmd'&&s&&hit.o!==s&&active(hit.o)){sqRing(hit.o,sx,sy);return;}}}
  return SQ_onTap(sx,sy,btn);};
/* a move order you give a teammate yourself cancels hold / go-to (follow stays) */
const SQ_issue=issue;issue=function(c,o){if(c&&c.sq&&c.sq.m!=='follow'&&c===sel()&&o&&o.t!=='overwatch')c.sq=null;return SQ_issue(c,o);};

/* ---------- teammate AI ---------- */
function sqFight(c){
  if(sqArmed(c)&&!c.overwatch&&(c.aiCd||0)<=0){let best=null,bd=1e9;
    for(const g of G.guards){if(!sqHot(g))continue;const d=Math.hypot(g.x-c.x,g.y-c.y);if(d<bd&&!shotProblem(c,g)){bd=d;best=g;}}
    if(best){const sk=G.skill;shoot(c,best);G.skill=sk;c.aiCd=c.key==='ghost'?1.7:2.3;c.sqT=.5;
      RS.fx.push({type:'text',x:c.x,y:c.y,z:(c.z||0)+56,text:'COVERING',t:.9,max:.9,col:sqCol(c)});refreshSkills();return true;}}
  const melee=c.key==='hawk'?'knife':c.key==='drift'?'choke':c.key==='veil'&&c.sedate>0?'sedate':null;
  if(melee&&c.roof==null&&c.carrying<0){let best=null,bd=3.2;
    for(const g of G.guards){if(!sqHot(g)||g.water||(melee!=='knife'&&g.dog))continue;const d=Math.hypot(g.x-c.x,g.y-c.y);if(d<bd&&!isUnreachable(g)){bd=d;best=g;}}
    if(best){execOrder(c,{t:melee,g:best.idn});return true;}}
  return false;}
function sqThink(c,dt){
  c.sqT=(c.sqT||0)-dt;c.aiCd=(c.aiCd||0)-dt;if(c.sqT>0)return;c.sqT=.3;
  if(c.carrying>=0||c.distract>=0||c.vault||c.roll)return;
  const busy=c.action&&c.action.t!=='climb'&&c.action.t!=='descend';
  if(c.roe!=='hold'&&!busy&&sqFight(c))return;
  if(busy||(c.action&&!c.sq))return;
  const sq=c.sq;
  if(sq&&sq.m==='follow'){const L=G.squad[sq.lead];if(!L||!active(L)||L===c){c.sq={m:'hold'};return;}
    if(c.action)return;
    if(L.roof!=null&&c.roof!==L.roof&&!L.climb){execOrder(c,{t:'climb',b:L.roof});return;}
    if(L.roof==null&&c.roof!=null&&!L.climb){execOrder(c,{t:'move',x:L.x,y:L.y});return;}
    const F=G.squad.filter(q=>q!==L&&q!==sel()&&active(q)&&q.sq&&q.sq.m==='follow'&&q.sq.lead===L.id),i=Math.max(0,F.indexOf(c));
    const side=i%2?1:-1,row=Math.floor(i/2),ang=(L.facing||0)+PI+side*(.5+row*.15),r=1.15+row*.75;
    let tx=L.x+Math.cos(ang)*r,ty=L.y+Math.sin(ang)*r;if(!withRoof(c,()=>walkable(Math.floor(tx),Math.floor(ty),moveMode(c)))){tx=L.x;ty=L.y;}
    const dL=Math.hypot(c.x-L.x,c.y-L.y),ds=Math.hypot(c.x-tx,c.y-ty);
    const lg=L.gait==='run'||L.runOnce?'run':L.gait==='crouch'?'crouch':'walk';c.gait=(dL>8&&lg==='walk')?'run':lg;c.runOnce=false;
    if(ds>.8&&dL>1.1){const end=c.path.length?c.path[c.path.length-1]:null;if(!end||Math.hypot(end.x-tx,end.y-ty)>.9){c.path=sqPath(c,tx,ty);}}
    else if(!L.moving&&ds<.5)c.path=[];
    if(!L.moving&&!c.path.length&&L.facing!=null)c.facing=L.facing;return;}
  if(sq&&sq.m==='goto'&&!c.path.length&&!c.action){
    if(sq.roof!=null&&c.roof!==sq.roof){sq.tries=(sq.tries||0)+1;if(sq.tries<3)execOrder(c,{t:'climb',b:sq.roof,then:{x:sq.x,y:sq.y}});else c.sq={m:'hold'};return;}
    const d=Math.hypot(c.x-sq.x,c.y-sq.y);if(d>1.4&&(sq.tries||0)<2){sq.tries=(sq.tries||0)+1;c.path=sqPath(c,sq.x,sq.y);return;}
    if(sq.arr==='hide'&&!sq.bush){sq.bush=1;let best=null,bd=3.2;const fx=Math.floor(c.x),fy=Math.floor(c.y);
      if(c.roof==null)for(let y=fy-3;y<=fy+3;y++)for(let x=fx-3;x<=fx+3;x++){if(!inBush(x+.5,y+.5)||!walkable(x,y))continue;const dd=Math.hypot(x+.5-c.x,y+.5-c.y);if(dd<bd&&!G.squad.some(q=>q!==c&&!q.dead&&Math.floor(q.x)===x&&Math.floor(q.y)===y)){bd=dd;best={x:x+.5,y:y+.5};}}
      c.gait='crouch';if(best&&bd>.3){c.path=sqPath(c,best.x,best.y);return;}}
    c.gait='crouch';
    if(sq.arr==='snipe'){if(c.key==='ghost'&&c.ammo>0){c.overwatch=true;c.owCd=0;}c.roe='free';}
    RS.fx.push({type:'text',x:c.x,y:c.y,z:(c.z||0)+56,text:sq.arr==='snipe'?'IN POSITION':sq.arr==='hide'?'HIDDEN':'HERE',t:1.2,max:1.2,col:sqCol(c)});
    c.sq={m:'hold'};return;}
  if(!c.path.length&&!c.action&&c.gait==='walk'){for(const g of G.guards)if(!g.dead&&!g.civ&&!g.rail&&Math.hypot(g.x-c.x,g.y-c.y)<7){c.gait='crouch';break;}}
}
const SQ_updateCommando=updateCommando;updateCommando=function(c,dt){
  if(G&&!G.over&&!c.dead&&c.freed!==false&&c!==sel()&&!c.climb&&!G.demo)sqThink(c,dt);
  SQ_updateCommando(c,dt);};

/* status tags over the teammates you're not playing */
const SQ_drawGlow=drawGlow;drawGlow=function(){SQ_drawGlow.apply(this,arguments);if(!G||!G.squad||UI.mode!=='play')return;const s=sel();
  for(const c of G.squad){if(c===s||!active(c))continue;let t=c.sq&&SQ_LBL[c.sq.m]||'';if(c.roe==='hold')t=(t?t+' · ':'')+'HOLD FIRE';if(UI.sqGo===c.id)t='TAP A SPOT';if(!t)continue;
    const[px,py]=P(c.x,c.y,(c.z||0)+50);sayText(ctx,t,px,py,sqCol(c),9);}};

/* SQUAD button in the top bar; Y = all follow, U = all hold */
(function(){const t=$('top'),v=$('bView');if(!t)return;const b=document.createElement('button');b.className='ibtn';b.id='bSquad';b.title='Squad orders (Y follow, U hold)';
  b.setAttribute('aria-label','Squad orders');b.textContent='SQUAD';b.style.fontSize='11px';b.style.fontWeight='700';b.style.width='auto';b.style.padding='0 8px';
  b.addEventListener('click',e=>{e.stopPropagation();ac();if(UI.mode!=='play'||!G)return;const r=b.getBoundingClientRect();sqMenu(r.left+r.width/2,r.bottom+80);});
  if(v&&v.parentNode===t)t.insertBefore(b,v);else t.appendChild(b);})();
addEventListener('keydown',e=>{if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;if(typeof UI==='undefined'||UI.mode!=='play'||!G||e.repeat)return;
  const k=e.key.toLowerCase();if(k==='y'){sqAll('follow');e.preventDefault();}else if(k==='u'){sqAll('hold');e.preventDefault();}});
