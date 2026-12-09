'use strict';
/* ============================================================
   PERKS — crew skill levels bought with MERIT.
   Merit: best stars per mission + 1 for a mission finished with
   no lives taken + 1 for every 2 intel documents found.
   Each crew member has 3 levels, bought in order.
   ============================================================ */
const PERKS={
  hawk:[{id:'quiet',name:'Quiet Feet',cost:1,desc:'Running makes half the noise.'},
        {id:'grip',name:'Iron Grip',cost:2,desc:'Chokeholds keep guards out twice as long, and tying up is twice as fast.'},
        {id:'tough',name:'Second Wind',cost:3,desc:'+1 HP in every mission.'}],
  ghost:[{id:'mag',name:'Extra Magazine',cost:1,desc:'+2 rounds in every mission.'},
         {id:'barrel',name:'Long Barrel',cost:2,desc:'Rifle range goes from 9 to 11 tiles.'},
         {id:'eye',name:'Eagle Eye',cost:3,desc:'+1 smoke grenade, and Overwatch fires twice as fast.'}],
  sparks:[{id:'pocket',name:'Deep Pockets',cost:1,desc:'+2 noisemakers in every mission.'},
          {id:'fuse',name:'Short Fuse',cost:2,desc:'Charges blow in 4 seconds instead of 6.'},
          {id:'spare',name:'Spare Charge',cost:3,desc:'+1 demolition charge in every mission.'}],
  drift:[{id:'lungs',name:'Deep Lungs',cost:1,desc:'Swims 35% faster.'},
         {id:'quiver',name:'Extra Spears',cost:2,desc:'+2 spears in every mission.'},
         {id:'tough',name:'Second Wind',cost:3,desc:'+1 HP in every mission.'}],
  veil:[{id:'vial',name:'Extra Vial',cost:1,desc:'+1 sedative in every mission.'},
        {id:'tongue',name:'Silver Tongue',cost:2,desc:'Distractions last 20 seconds instead of 12.'},
        {id:'friends',name:'Old Friends',cost:3,desc:'Supervisors only see through her disguise from 2 tiles away, not 4.'}]
};
const perkLevels=()=>store.get('perkLv',{});
const perkLevel=k=>perkLevels()[k]||0;
function perkOn(key,id){const L=PERKS[key];if(!L)return false;const i=L.findIndex(p=>p.id===id);return i>=0&&i<perkLevel(key);}
function applyPerks(c){
  const k=c.key,on=id=>perkOn(k,id);
  if(on('tough')){c.hp++;c.maxHp++;}
  if(k==='ghost'){if(on('mag'))c.ammo+=2;if(on('eye'))c.smoke+=1;}
  if(k==='sparks'){if(on('pocket'))c.noise+=2;if(on('spare'))c.charges+=1;}
  if(k==='drift'&&on('quiver'))c.ammo+=2;
  if(k==='veil'&&on('vial'))c.sedate+=1;
}
function meritEarned(){
  const pr=store.get('progress',{}),dos=store.get('dossier',{});let m=0;
  for(const id in pr){m+=pr[id].stars||0;if(pr[id].mercy)m+=1;}
  m+=Math.floor(Object.keys(dos).length/2);m+=store.get('bonusMerit',0);return m;
}
function meritSpent(){const L=perkLevels();let s=0;for(const k in L)for(let i=0;i<L[k];i++)s+=PERKS[k][i].cost;return s;}
const meritFree=()=>meritEarned()-meritSpent();
function buyPerk(k){const lv=perkLevel(k),p=PERKS[k][lv];if(!p)return false;if(meritFree()<p.cost)return false;
  const L=perkLevels();L[k]=lv+1;store.set('perkLv',L);return true;}
function resetPerks(){store.set('perkLv',{});}
