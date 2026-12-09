/* =====================================================================
   PRESENTATION — graphic-novel cutscenes, print-shop art, newsprint
   Research notes (see README): comic-panel cutscenes with voice-over
   (Max Payne), documentary testimony framing (Mafia III), and the 1960s
   movement print look: thick woodcut outlines, Ben-Day dots and two-colour
   ink on newsprint. Everything here is drawn in code from the game's own
   Gemini paintings, so no extra downloads are needed.
   ===================================================================== */

/* ---------- print-shop filter: thick outlines + halftone + 2 inks on newsprint ---------- */
const PRINT_CACHE={};
function printify(img,w,h,ink){
  if(!img||!img.complete||!img.naturalWidth)return null;
  const key=img.src+'|'+w+'x'+h+'|'+ink;if(PRINT_CACHE[key])return PRINT_CACHE[key];
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  // cover-fit source
  const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=img.naturalWidth*s,sh=img.naturalHeight*s;
  x.drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh);
  let d;try{d=x.getImageData(0,0,w,h);}catch(e){return null;}
  const L=new Float32Array(w*h);for(let i=0;i<w*h;i++){const p=i*4;L[i]=(d.data[p]*.3+d.data[p+1]*.59+d.data[p+2]*.11)/255;}
  // normalise contrast
  let lo=1,hi=0;for(let i=0;i<L.length;i+=7){if(L[i]<lo)lo=L[i];if(L[i]>hi)hi=L[i];}const rg=Math.max(.15,hi-lo);
  for(let i=0;i<L.length;i++)L[i]=Math.min(1,Math.max(0,(L[i]-lo)/rg));
  const paper=[236,226,203],inkC=ink==='gold'?[214,152,40]:ink==='green'?[46,120,70]:[196,44,32],black=[22,18,16];
  const o=x.createImageData(w,h),od=o.data,cell=Math.max(4,Math.round(w/150));
  for(let y=1;y<h-1;y++)for(let X=1;X<w-1;X++){const i=y*w+X;
    const gx=L[i+1]-L[i-1],gy=L[i+w]-L[i-w],edge=Math.hypot(gx,gy);
    const v=L[i];let col=paper;
    // Ben-Day dots for mid-tones (red ink), solid black for deep shadow
    const cx=(X%cell)-cell/2,cy=(y%cell)-cell/2,dot=Math.hypot(cx,cy)/(cell*.72);
    if(v<.18||edge>.16)col=black;
    else if(v<.42)col=dot<(.42-v)*3.2?black:inkC;
    else if(v<.7)col=dot<(.7-v)*1.9?inkC:paper;
    const p=i*4;od[p]=col[0];od[p+1]=col[1];od[p+2]=col[2];od[p+3]=255;}
  x.putImageData(o,0,0);
  // paper fibre + slight misregistration
  x.globalAlpha=.06;for(let n=0;n<w*h/60;n++){x.fillStyle=Math.random()<.5?'#000':'#fff';x.fillRect(Math.random()*w,Math.random()*h,1,1);}x.globalAlpha=1;
  const url=c.toDataURL('image/jpeg',.86);PRINT_CACHE[key]=url;return url;
}

/* ---------- newsprint front page after a win ---------- */
const HEADLINES={
  m0:['RECRUITS PASS THE LUMBERYARD TEST','Three hired guns, one captain, and a long night in the Oakland hills.'],
  m1:['SPY MAST FALLS ON CENTRAL AVENUE','Neighbors wake to find the "radio tower" across from the Party office gone dark.'],
  m2:['STOLEN MEDICINE RETURNED TO FREE CLINIC','Vaccines and testing kits reach the Pasadena clinic in time for Saturday hours.'],
  m3:['BREAKFAST SERVED AS USUAL AT ST. COLUMBA\'S','Two hundred children eat at seven. Nobody inside heard a thing.'],
  m4:['RAIL YARD HANDLER TAKEN ALIVE','A ledger, a train ticket and a name: Cyrus Vale.'],
  det:['ARMORED VANS NEVER LEAVE DETROIT','Auto workers on the East Side say the night shift "just stopped."'],
  m5:['FORGED EVIDENCE REACHES THE DEFENSE','Thirteen on trial in New York; the case against them begins to unravel.'],
  m6:['GUN SHIP SINKS AT RED HOOK','Forty rifles and six cases of dynamite will never be "found" in a Party office.'],
  cas:['A LINE TAPPED IN THE CASBAH','"East cells. The boat leaves Friday." She is alive.'],
  m7:['THE DOCTOR COMES HOME','Algiers, before dawn. The Black Berets are not for hire anymore.']
};
function newsHtml(m){const h=HEADLINES[m.id];const ban=ART.ui['mission_'+m.id]||ART.ui.title;if(!h)return'';
  const pic=ban?printify(ban,560,260,m.theme==='algiers'?'gold':'red'):null;
  const no=MISSIONS.indexOf(m)+1,d=['April','May','June','July','August','September','October','November','December','January'][Math.max(0,no-1)%10];
  return`<div class="news"><div class="mast"><span>VOL. 1 · NO. ${no}</span><b>THE PEOPLE'S DISPATCH</b><span>${d} 1969 · 25¢</span></div>
    <h3>${h[0]}</h3>${pic?`<img src="${pic}" alt="">`:''}<p>${h[1]}</p><small>All power to the people · Free breakfast for children, every morning</small></div>`;}

/* ---------- documentary testimony (Mafia III–style framing) ---------- */
const TESTIMONY={
  m0:['hawk','Deacon Ross, 2009','We were mercenaries. I want to be honest about that. We took the job for the money. The money is not why we stayed.'],
  m1:['sparks','Otis Freeman, 2009','That mast across from the office? Everybody thought it was a radio station. It was listening to us breathe.'],
  m2:['overlord','Ella Rhodes, 2009','People forget the clinics. Sickle cell tests, vaccines, a doctor who knew your name. That is what they came to steal.'],
  m3:['ghost','Sol Batiste, 2009','I have been in a lot of places I was not supposed to be. A church kitchen at six in the morning is still my favorite.'],
  m4:['hawk','Deacon Ross, 2009','Gaunt was scared of us. He should have been more scared of the man paying him.'],
  det:['sparks','Otis Freeman, 2009','My daddy built cars on that line. I went back to stop it building something else.'],
  m5:['veil','Velvet Moreau, 2009','Sugar, I filed every lie Royce Sutter ever told. Then I mailed them to his enemies.'],
  m6:['drift','Isaiah "Tide" Grant, 2009','The harbor was black as ink. I could hear the guns before I could see the ship.'],
  cas:['overlord','Ella Rhodes, 2009','When I heard her name on that tapped line, I stopped being anybody\'s captain for about ten seconds.'],
  m7:['wren','Dr. Nia Rhodes, 2009','They came for me because I was a doctor. My mother came for me because I was hers.']
};
function testimonyLine(mid){const t=TESTIMONY[mid];return t?{who:t[0],text:t[2],doc:t[1]}:null;}

/* ---------- graphic-novel cutscene ---------- */
function showComic(lines,opts){
  opts=opts||{};let i=0;UI.mode=UI.mode==='play'?'play':'menu';
  const ban=opts.banner||ART.ui.title;const kb=['kbA','kbB','kbC','kbD'];
  const next=()=>{i++;if(i>=lines.length){stopSpeech();opts.after&&opts.after();}else draw();};
  const draw=()=>{const l=lines[i],sp=l.who?speaker(l.who):null,doc=!!l.doc;
    screen(`<div class="comic ${doc?'doc':''}">
      <div class="cTitle">${opts.title||''}</div>
      <div class="cPanel est"><div class="kb ${kb[i%4]}" style="background-image:url('${ban?ban.src:''}')"></div><i class="dots"></i>
        ${!l.who?`<div class="cap">${l.text}</div>`:''}${doc?`<div class="docTag">● REC &nbsp;${l.doc}</div>`:''}</div>
      ${l.who?`<div class="cRow ${i%2?'flip':''}"><div class="cPanel face"><canvas width="220" height="220" data-k="${l.who}"></canvas><span class="nm" style="background:${sp?sp.color:'#ccc'}">${sp?sp.name:''}</span></div>
        <div class="balloon">${doc?`<small>${l.doc}</small>`:''}<p>${l.text}</p></div></div>`:''}
      <div class="cNav"><div class="scDots">${lines.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
        <button class="btn big" id="scN">${i<lines.length-1?'Next ▸':'Continue ▸'}</button><button class="btn" id="scS">Skip</button></div></div>`);
    const cn=OV.querySelector('canvas[data-k]');if(cn)drawPortrait(cn,cn.dataset.k,false);
    if(l.who)speakLine(l.who,l.text);else if(SETTINGS.narrate)speakLine('narrator',l.text);else stopSpeech();
    btn('scN',next);btn('scS',()=>{stopSpeech();opts.after&&opts.after();});
    OV.querySelector('.comic').onclick=e=>{if(e.target.closest('button'))return;ac();next();};};
  draw();
}

/* ---------- film grain over the whole game ---------- */
(function grain(){
  const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d'),urls=[];
  for(let f=0;f<4;f++){const d=x.createImageData(180,180);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()<.55?30:0;}x.putImageData(d,0,0);urls.push(c.toDataURL());}
  const el=document.createElement('div');el.id='grain';document.body.appendChild(el);let k=0;
  setInterval(()=>{el.style.display=SETTINGS.grain===false?'none':'block';el.style.backgroundImage=`url(${urls[k++%4]})`;},110);
})();
