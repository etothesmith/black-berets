/* Black Berets: solid 3D street props for the 3D views (replaces the flat painted cards).
   Each prop is built once in code from simple shapes, merged into one mesh with vertex colours,
   and reused everywhere. Glowing bits (fire, lamp bulbs, headlights) use an unlit material. */
const P3={geo:{},mat:null,glow:null};
function p3mats(){if(!P3.mat){P3.mat=new THREE.MeshLambertMaterial({vertexColors:true});P3.glow=new THREE.MeshBasicMaterial({vertexColors:true});}}
const P3_DEF={
  hydrant(p,g){const r='#b8322a',d='#8a2420';p(cyl(.1,.12,.05),d,M4(0,.025,0));p(cyl(.075,.08,.32),r,M4(0,.21,0));p(sph(.08,12,8),r,M4(0,.37,0,0,0,0,1,.8,1));
    p(cyl(.025,.025,.04,8),'#c8c0a0',M4(0,.44,0));p(cyl(.035,.035,.08,10),r,M4(.09,.27,0,0,0,PI/2));p(cyl(.035,.035,.08,10),r,M4(-.09,.27,0,0,0,PI/2));p(cyl(.04,.04,.06,10),r,M4(0,.25,.09,PI/2,0,0));p(cyl(.09,.09,.03),d,M4(0,.34,0));},
  trashcan(p){const c='#6a7076',d='#4a5056';p(cyl(.17,.15,.5,16),c,M4(0,.25,0));for(const y of[.08,.25,.42])p(cyl(.175,.175,.02,16),d,M4(0,y,0));p(cyl(.19,.19,.04,16),d,M4(0,.52,0));p(box(.08,.03,.02),d,M4(0,.56,0));},
  newsbox(p){const c='#2a5a9a';p(box(.36,.5,.32),c,M4(0,.45,0));p(box(.3,.18,.01),'#c8d4dc',M4(0,.58,.165));p(box(.2,.12,.008),'#e8e0c8',M4(0,.57,.17));p(box(.3,.06,.01),'#e8c830',M4(0,.42,.165));
    for(const x of[.14,-.14])for(const z of[.12,-.12])p(box(.03,.2,.03),'#222',M4(x,.1,z));},
  mailbox(p){const c='#2a3e7a';p(box(.36,.5,.36),c,M4(0,.4,0));p(new THREE.CylinderGeometry(.18,.18,.36,16,1,false,0,PI),c,M4(0,.65,0,0,0,PI/2));p(box(.22,.03,.02),'#1a2650',M4(0,.6,.185));
    for(const x of[.15,-.15])for(const z of[.15,-.15])p(box(.04,.16,.04),'#1a1a1a',M4(x,.08,z));p(box(.14,.08,.005),'#e8e0d0',M4(0,.4,.183));},
  bench(p){const w='#7a5a36',m='#2a2a2a';for(let i=0;i<3;i++)p(box(1.1,.035,.08),w,M4(0,.3,-.1+i*.1));for(let i=0;i<2;i++)p(box(1.1,.06,.03),w,M4(0,.45+i*.1,-.17,-.15,0,0));
    for(const x of[.45,-.45]){p(box(.04,.3,.04),m,M4(x,.15,.08));p(box(.04,.62,.04),m,M4(x,.31,-.16,-.12,0,0));p(box(.04,.04,.32),m,M4(x,.29,-.03));}},
  firedrum(p,g){const c='#5a3a28',r='#7a4a2a';p(cyl(.19,.19,.55,16),c,M4(0,.275,0));for(const y of[.15,.4])p(cyl(.195,.195,.025,16),r,M4(0,y,0));p(cyl(.17,.17,.01,14),'#1a1010',M4(0,.545,0));
    for(let i=0;i<5;i++){const a=i/5*TAU;p(box(.04,.18,.04),'#3a2418',M4(Math.cos(a)*.08,.6,Math.sin(a)*.08,Math.sin(a)*.5,0,Math.cos(a)*.5));}
    g(new THREE.ConeGeometry(.13,.3,8),'#ff9a2a',M4(0,.7,0));g(new THREE.ConeGeometry(.08,.22,7),'#ffe070',M4(.03,.68,.02));},
  pallets(p){const w='#a08050',d='#7a603a';for(let k=0;k<3;k++){const y=k*.13;for(let i=0;i<5;i++)p(box(.9,.025,.12),k%2?d:w,M4(0,y+.11,-.36+i*.18));for(const z of[-.36,0,.36])p(box(.9,.08,.09),d,M4(0,y+.05,z));}},
  bags(p){const c=['#2a2a2a','#3a3a34','#22262a'];const P=[[0,0,.28],[.3,.05,.24],[-.22,.12,.22],[.12,.3,.2],[-.05,-.28,.25]];P.forEach(([x,z,r],i)=>{p(sph(r,12,8),c[i%3],M4(x,r*.75,z,0,i,0,1,.8,1));p(cyl(.03,.05,.08,8),c[i%3],M4(x,r*1.55,z));});},
  tires(p){const t='#1c1c1c',h='#555';for(let i=0;i<3;i++){p(new THREE.TorusGeometry(.2,.09,8,18),t,M4(i%2?.03:-.02,.09+i*.17,0,PI/2,0,0));p(cyl(.12,.12,.06,12),h,M4(i%2?.03:-.02,.09+i*.17,0));}
    p(new THREE.TorusGeometry(.2,.09,8,18),t,M4(.42,.29,0,0,0,0));p(cyl(.12,.12,.06,12),h,M4(.42,.29,0,PI/2,0,0));},
  fruitcrate(p){const w='#b08a56';for(const[x,y,z,c]of[[0,0,0,'#d8462a'],[.36,0,.05,'#e8a030'],[.18,.26,.02,'#6aa83a']]){p(box(.34,.24,.3),w,M4(x,y+.12,z));for(let i=0;i<9;i++)p(sph(.045,8,6),c,M4(x-.1+(i%3)*.1,y+.25,z-.09+Math.floor(i/3)*.09));}},
  bicycle(p){const f='#8a2a2a',t='#181818';for(const z of[.38,-.38]){p(new THREE.TorusGeometry(.22,.02,6,20),t,M4(0,.24,z,0,PI/2,0));p(cyl(.008,.008,.42,4),'#999',M4(0,.24,z,PI/2,0,0));}
    p(box(.025,.025,.5),f,M4(0,.42,.03,.15,0,0));p(box(.025,.34,.025),f,M4(0,.3,-.06,.35,0,0));p(box(.025,.025,.45),f,M4(0,.25,-.1,-.3,0,0));p(box(.025,.3,.025),f,M4(0,.3,.3,-.25,0,0));
    p(box(.1,.03,.16),'#222',M4(0,.5,-.1));p(box(.4,.02,.02),'#888',M4(0,.5,.36));},
  barricade(p){const w='#e8e2d0',o='#e06a1a';for(const y of[.55,.35]){p(box(1.1,.1,.04),w,M4(0,y,0));for(let i=0;i<5;i++)p(box(.12,.1,.045),o,M4(-.44+i*.22,y,0,0,0,0));}
    for(const x of[.45,-.45]){p(box(.05,.7,.05),'#bbb',M4(x,.35,.1,-.2,0,0));p(box(.05,.7,.05),'#bbb',M4(x,.35,-.1,.2,0,0));}},
  lamp(p,g){const m='#2a2c2e';p(cyl(.08,.1,.15,10),m,M4(0,.075,0));p(cyl(.035,.045,2.3,10),m,M4(0,1.2,0));p(box(.04,.04,.6),m,M4(0,2.32,.26));
    p(cyl(.05,.16,.1,12),m,M4(0,2.3,.55));g(cyl(.1,.1,.01,12),'#ffe8a8',M4(0,2.245,.55));},
  drums(p){const C=['#8a3a20','#2a5a7a','#6a6a2a'];[[0,0],[.3,.1],[.12,-.28]].forEach(([x,z],i)=>{p(cyl(.15,.15,.46,14),C[i],M4(x,.23,z));for(const y of[.12,.34])p(cyl(.155,.155,.02,14),'#3a3a3a',M4(x,y,z));p(cyl(.13,.13,.005,12),'#222',M4(x,.46,z));});},
  crate(p){const w='#8a6a40',d='#5a4228';p(box(.7,.6,.7),w,M4(0,.3,0));for(const s of[1,-1]){p(box(.72,.06,.06),d,M4(0,.3,s*.34));p(box(.06,.62,.06),d,M4(s*.34,.3,.34));p(box(.06,.62,.06),d,M4(s*.34,.3,-.34));p(box(.72,.06,.72),d,M4(0,s>0?.6:.03,0,0,0,0,1,.5,1));}},
  generator(p,g){p(box(.8,.5,.55),'#556070',M4(0,.35,0));p(box(.85,.1,.6),'#2a2e34',M4(0,.08,0));p(cyl(.03,.03,.4,8),'#333',M4(.25,.7,0));for(let i=0;i<6;i++)p(box(.3,.02,.01),'#2a2e34',M4(-.15,.25+i*.05,.28));
    p(box(.15,.1,.01),'#e8d040',M4(.22,.45,.28));g(sph(.02,6,4),'#ff3030',M4(.3,.52,.28));},
  car(p,g,k){const C=['#6a2a24','#2a3a5a','#c8b890','#2a4a3a','#e0e0d4','#5a2a4a'][k%6],ch='#c8ccd0';
    p(box(.86,.3,1.7),C,M4(0,.32,0));p(box(.76,.25,.85),C,M4(0,.6,-.08));p(box(.72,.2,.86),'#1a2430',M4(0,.6,-.08,0,0,0,1.07,1,.98));p(box(.88,.06,.06),ch,M4(0,.22,.86));p(box(.88,.06,.06),ch,M4(0,.22,-.86));
    for(const x of[.4,-.4])for(const z of[.55,-.55]){p(cyl(.14,.14,.12,14),'#141414',M4(x,.14,z,0,0,PI/2));p(cyl(.07,.07,.13,10),ch,M4(x,.14,z,0,0,PI/2));}
    for(const x of[.3,-.3]){g(cyl(.05,.05,.02,10),'#fff4c8',M4(x,.36,.86,PI/2,0,0));g(box(.1,.05,.01),'#c02020',M4(x,.36,-.86));}},
};
function p3geo(key,k){const id=key+(key==='car'?k%6:'');if(P3.geo[id])return P3.geo[id];const L=[],Gl=[];
  P3_DEF[key]((geo,c,m)=>c3part(L,geo,c,m),(geo,c,m)=>c3part(Gl,geo,c,m),k);return P3.geo[id]={lit:c3merge(L),glow:Gl.length?c3merge(Gl):null};}
const P3_addBill=addBill;addBill=function(key,x,y,opts={}){
  if(!SETTINGS.chars3d||!P3_DEF[key])return P3_addBill(key,x,y,opts);p3mats();
  const k=Math.floor(hash(Math.floor(x),Math.floor(y),11)*997),G=p3geo(key,k),g=new THREE.Group();g.add(new THREE.Mesh(G.lit,P3.mat));if(G.glow)g.add(new THREE.Mesh(G.glow,P3.glow));
  const turn=key==='lamp'||key==='car'?Math.floor(hash(Math.floor(x),Math.floor(y),5)*4)*PI/2:hash(Math.floor(x),Math.floor(y),7)*TAU;
  if(key==='car'){const tx=Math.floor(x),ty=Math.floor(y),rd=(a,b)=>{const q=tileAt(a,b);return q==='r'||q==='A';};const v=rd(tx,ty-1)||rd(tx,ty+1),hz=rd(tx-1,ty)||rd(tx+1,ty);g.rotation.y=v&&!hz?0:hz&&!v?PI/2:(k%2?0:PI/2);}else g.rotation.y=turn;g.position.set(x,opts.y||0,y);V3.world.add(g);
  if(!opts.noShadow&&key!=='lamp')addShadow(x,y,key==='car'?.9:key==='bench'||key==='barricade'||key==='pallets'?.6:.32);
  return{g,inner:g.children[0],solid:true};};
