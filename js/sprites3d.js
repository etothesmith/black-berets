/* Black Berets: painted figures in a 3D world, done properly ("HD-2D" style).
   · Figures lean back toward the camera so they keep their full height from the high camera.
   · Every street lamp throws a long soft shadow of each figure across the pavement, pointing away from the
     light; away from lamps the moon throws a faint one.
   · Your crew stays visible as a glowing outline when a wall or car is between them and the camera.
   · Guards ducked behind a car or crate are drawn crouched.
   · Neighbors on the street are painted figures too, walking and turning naturally. */
const S3={};
function s3extra(a){if(a.cs)return;const cm=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,alphaTest:.45,depthWrite:false,side:THREE.DoubleSide});
  const cg=new THREE.Group();const cs=new THREE.Mesh(V3.unitPlane,cm);cg.add(cs);V3.scene.add(cg);a.cg=cg;a.cs=cs;a.cm=cm;cs.renderOrder=1;}
function s3xray(a,col){if(a.xr)return;const xm=new THREE.MeshBasicMaterial({color:new THREE.Color(col).convertSRGBToLinear(),transparent:true,opacity:.55,alphaTest:.3,depthWrite:false,depthFunc:THREE.GreaterDepth,side:THREE.DoubleSide});
  xm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vUv);diffuseColor.a*=tx.a;');};xm.customProgramCacheKey=()=>'s3xray';
  const xr=new THREE.Mesh(V3.unitPlane,xm);xr.renderOrder=5;a.g.add(xr);a.xr=xr;a.xm=xm;}
function s3post(a,u,isCmd){if(!a||!a.g.visible||!a.mat.map){if(a&&a.cg)a.cg.visible=false;if(a&&a.xr)a.xr.visible=false;return;}
  const cp=V3.cam.position,gp=a.g.position,dead=!!a.g.rotation.x&&u.dead;
  // lean toward the camera (keeps the full painted figure readable from above)
  if(!dead){const dx=cp.x-gp.x,dz=cp.z-gp.z,hd=Math.hypot(dx,dz)||1,pitch=Math.atan2(cp.y-(gp.y+.5),hd);
    a.g.rotation.order='YXZ';a.g.rotation.y=Math.atan2(dx,dz);a.g.rotation.x=Math.max(0,Math.min(.55,pitch*.55))||1e-4;}
  // guards ducked behind cover
  if(!isCmd&&u.inCover&&!u.exposed&&!u.moving&&!u.dead){a.g.scale.set(1.08,.72,1);}
  // long lamp shadow
  s3extra(a);const show=!u.dead&&!u.swim&&(u.z||0)<1;a.cg.visible=show;
  if(show){let best=null,bd=7;for(const l of V3.lamps){const d=Math.hypot(l.x-u.x,l.y-u.y);if(d<bd){bd=d;best=l;}}
    let dx,dz,L,op;if(best){dx=u.x-best.x;dz=u.y-best.y;const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;L=Math.min(1.7,.55+bd*.22);op=.42*(1-bd/7)+.12;}
    else{dx=.85;dz=.52;L=.75;op=V3.mood&&V3.mood.day?.3:.18;}
    a.cm.map=a.mat.map;if(a.cm._m!==a.mat.map){a.cm._m=a.mat.map;a.cm.needsUpdate=true;}a.cm.opacity=op;
    a.cg.position.set(gp.x,.017+(u.z||0)*K3,gp.z);a.cg.rotation.set(-PI/2,Math.atan2(-dx,-dz),0,'YXZ');
    const sc=a.inner.scale,ip=a.inner.position;a.cs.scale.set(sc.x,sc.y*L*a.g.scale.y,1);a.cs.position.set(ip.x,ip.y*L,0);}
  // x-ray outline for the crew behind walls
  if(isCmd&&!u.dead){s3xray(a,(SQUAD_DEFS[u.key]||{}).color||'#9be0ff');a.xr.visible=true;a.xm.map=a.mat.map;if(a.xm._m!==a.mat.map){a.xm._m=a.mat.map;a.xm.needsUpdate=true;}
    a.xr.position.copy(a.inner.position);a.xr.scale.copy(a.inner.scale);}
  else if(a.xr)a.xr.visible=false;}
const S3_upd=updateActor3;updateActor3=function(u,isCmd){S3_upd(u,isCmd);if(SETTINGS.people3d)return;const a=V3.actors.get((isCmd?'c':'g')+(isCmd?u.id:u.idn));s3post(a,u,isCmd);
  if(!u.civLook&&G&&((!isCmd&&u===G.guards[G.guards.length-1])||(isCmd&&!G.guards.length&&u===G.squad[G.squad.length-1])))s3civs();};
/* neighbors as painted figures */
const S3_look=lookKeyOf;lookKeyOf=function(u,isCmd){return u&&u.civLook?u.civLook:S3_look(u,isCmd);};
function s3civs(){if(SETTINGS.people3d||!G||!G.civs)return;
  G.civs.forEach((c,i)=>{let p=c._s3;if(!p){p=c._s3={idn:'civ'+i,civLook:ART.actors[c.contact?'civ2':(c.look||'civ1')]?(c.contact?'civ2':(c.look||'civ1')):'civ1',x:c.x,y:c.y,z:0,facing:0,odo:0};}
    const dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy);p.moving=d>1e-4;if(p.moving){const t=Math.atan2(dy,dx);let e=t-p.facing;e=Math.atan2(Math.sin(e),Math.cos(e));p.facing+=e*Math.min(1,(S3.dt||.016)*8);p.odo+=d;}
    p.x=c.x;p.y=c.y;p.state=c.st==='flee'?'alert':'';updateActor3(p,false);});}
const S3_render=V3.render;V3.render=function(dt){S3.dt=Math.min(.05,dt||.016);return S3_render.apply(V3,arguments);};
