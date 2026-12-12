/* Black Berets: movement feel.
   · steps that match the ground: walk/run/crouch cadence comes from distance travelled (set in upgrades.js)
   · no sprite flicker: a character only switches to a new facing sprite once clearly past the boundary
   · idle life: crew and neighbors glance around and shift their weight when standing still
   · neighbors turn smoothly and their legs follow their real speed */
let MV_ACT=null;
const MV_drawActor=drawActor;drawActor=function(c,u,isCmd,extra){MV_ACT=u;try{return MV_drawActor(c,u,isCmd,extra);}finally{MV_ACT=null;}};
const MV_dirName=dirName;dirName=function(f){const u=MV_ACT;if(!u)return MV_dirName(f);
  const[ux,uy]=screenDirVec(f);let a=Math.atan2(uy,ux);if(a<0)a+=TAU;const sec=TAU/8;let s=Math.round(a/sec)%8;
  if(u._ds!=null&&u._ds!==s){const ca=u._ds*sec;const d=Math.abs(angDiff(a,ca));if(d<sec/2+.14)s=u._ds;}
  u._ds=s;return DIR_NAMES[s];};
/* idle glances for crew you are not steering and for anyone standing still */
const MV_updateCommando=updateCommando;updateCommando=function(c,dt){MV_updateCommando(c,dt);
  if(c.dead||c.climb||(c===sel()&&typeof V3!=='undefined'&&V3.mode!=='iso'))return;const still=!c.moving&&(!c.path||!c.path.length)&&!c.action&&c.atkT<=0;
  if(!still){c._gl=null;c._glT=2+Math.random()*4;return;}
  c._glT=(c._glT==null?3+Math.random()*5:c._glT)-dt;
  if(c._glT<=0){if(c._gl==null){c._gl={base:c.facing,to:c.facing+(Math.random()<.5?-1:1)*(.45+Math.random()*.5),t:1.4+Math.random()};}
    else{c._gl.t-=dt;if(c._gl.t<=0){c.facing=c._gl.base;c._gl=null;c._glT=4+Math.random()*7;return;}}
    turn(c,c._gl.t>.5?c._gl.to:c._gl.base,2.4,dt);}};
/* neighbors: smooth turning and leg cadence from distance */
const MV_drawCiv=drawCiv;drawCiv=function(ctx,c){
  if(c._px!=null){const d=Math.hypot(c.x-c._px,c.y-c._py);if(d<.5)c.odo=(c.odo||0)+d;
    if(d>1e-4){const want=Math.atan2(c.y-c._py,c.x-c._px);c._fs=c._fs==null?want:c._fs+angDiff(want,c._fs)*.18;}}
  c._px=c.x;c._py=c.y;const f=c.f,ph=c.ph;if(c._fs!=null)c.f=c._fs;c.ph=(c.odo||0)/1.7*6;
  MV_ACT=c;try{MV_drawCiv(ctx,c);}finally{MV_ACT=null;c.f=f;c.ph=ph;}};
