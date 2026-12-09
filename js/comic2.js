/* =====================================================================
   COMIC ENGINE v2 · graphic-novel cutscenes with real speech balloons
   Lettering rules followed (comic craft):
   - art is never covered by a full-width text bar: words live in balloons
     and caption boxes placed in the quiet top band of each panel
   - balloons read top-left → bottom-right, tails point at the speaker's head
   - narration sits in yellow caption boxes anchored to the panel border
   - an off-panel speaker gets a portrait inset in a lower corner, and the
     balloon tail points at that inset
   - panel delivery (Max Payne style): one balloon per tap, the page keeps
     the last two so a conversation reads as a page, not a slideshow
   ===================================================================== */
const ART2='assets/ui/';
/* the prologue, page by page: art file + where each speaker's head is (in % of the panel) */
(function stagePrologue(){
  const P=PROLOGUE,pool={sparks:[17,34],ghost:[39,38],hawk:[65,35],overlord:[86,42]};
  const map=[['pro_street'],['pro_breakfast'],['pro_sabotage'],['pro_office',[21,33]],['pro_office',[21,33]],['pro_poolhall'],['pro_poolhall'],['pro_poolhall'],['pro_poolhall'],['pro_poolhall']];
  P.forEach((l,i)=>{const m=map[i];if(!m)return;l.art=ART2+m[0]+'.jpg';if(m[1])l.at=m[1];else if(m[0]==='pro_poolhall'&&l.who)l.at=pool[l.who];});
  P.splash=ART2+'key_crew.jpg';
})();

function comicSize(){const g=innerWidth<620&&innerHeight>innerWidth;if(g){const w=innerWidth*.96,a=w*9/16;return{w,h:a+Math.min(300,innerHeight*.36),a,g};}const w=Math.min(innerWidth*.96,1040,(innerHeight-118)*16/9);return{w,h:w*9/16,a:w*9/16,g:false};}
showComic=function(lines,opts){
  opts=opts||{};let i=0,page=null,shown=[],typing=null;UI.mode=UI.mode==='play'?'play':'menu';UI.story=true;
  const banner=opts.banner||ART.ui.title;const fallback=banner?banner.src:ART2+'title.jpg';
  const amb=ART.audio&&ART.audio.wind;if(amb&&UI.mode!=='play'){try{amb.loop=true;amb.volume=AUDIO.settings.sound?.16:0;amb.play().catch(()=>{});}catch(e){}}
  const finish=()=>{clearInterval(typing);UI.story=false;stopSpeech();if(amb&&UI.mode!=='play')try{amb.pause();}catch(e){}removeEventListener('resize',fit);};
  const done=()=>{finish();opts.after&&opts.after();};
  let SZ=comicSize();const fit=()=>{const st=OV.querySelector('.c2stage');if(!st)return;SZ=comicSize();st.style.width=SZ.w+'px';st.style.height=SZ.h+'px';st.style.setProperty('--artH',SZ.a+'px');st.classList.toggle('gut',SZ.g);layoutTails();};
  addEventListener('resize',fit);
  const sig=l=>(l.art||fallback);
  screen(`<div class="c2"><div class="c2title">${opts.title||''}</div>
    <div class="c2stage"><div class="c2zoom"><img class="c2art" alt=""><i class="c2dots"></i><svg class="c2tails"></svg><div class="c2ov"></div></div></div>
    <div class="c2nav"><div class="scDots">${lines.map(()=>'<i></i>').join('')}${lines.splash?'<i></i>':''}</div>
      <button class="btn big" id="scN">Next ▸</button><button class="btn" id="scS">Skip</button></div></div>`);
  OV.classList.add('c2OV');
  const stage=OV.querySelector('.c2stage'),zoom=OV.querySelector('.c2zoom'),img=OV.querySelector('.c2art'),ov=OV.querySelector('.c2ov'),svg=OV.querySelector('.c2tails');fit();
  function layoutTails(){
    if(!svg)return;const W=stage.offsetWidth,H=stage.offsetHeight;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height=H+'px';let d='';
    for(const s of shown){if(!s.el||!s.to||s.gone)continue;const b=s.el.getBoundingClientRect(),z=zoom.getBoundingClientRect(),k=W/z.width;
      const bx=(b.left-z.left)*k,by=(b.top-z.top)*k,bw=b.width*k,bh=b.height*k;
      const tx=s.to[0]/100*W,ty=s.to[1]/100*SZ.a,half=Math.min(13,Math.max(7,bw*.07));let p1,p2,mx,my;
      if(ty<by){const cx=Math.max(bx+bw*.25,Math.min(bx+bw*.75,tx)),cy=by+4;p1=[cx-half,cy];p2=[cx+half,cy];}
      else if(ty>by+bh*.85){const cx=Math.max(bx+bw*.25,Math.min(bx+bw*.75,tx)),cy=by+bh-4;p1=[cx-half,cy];p2=[cx+half,cy];}
      else{const left=tx<bx+bw/2,ex=left?bx+5:bx+bw-5,ey=Math.max(by+bh*.35,Math.min(by+bh*.7,ty));p1=[ex,ey-half];p2=[ex,ey+half];}
      mx=(p1[0]+p2[0])/2;my=(p1[1]+p2[1])/2;const qx=(mx+tx)/2,qy=(my+ty)/2;
      d+=`<path d="M${p1[0]},${p1[1]} Q${qx-3},${qy-3} ${tx},${ty} Q${qx+3},${qy+3} ${p2[0]},${p2[1]} Z"/>`;}
    svg.innerHTML=d;
  }
  function typeOut(el,text){clearInterval(typing);let n=0;el.textContent='';const step=Math.max(1,Math.round(text.length/60));
    typing=setInterval(()=>{n=Math.min(text.length,n+step);el.textContent=text.slice(0,n);layoutTails();if(n>=text.length){clearInterval(typing);typing=null;}},22);
    el._full=text;}
  function setPage(src){page=src;shown.forEach(s=>s.el&&s.el.remove());shown=[];ov.innerHTML='';svg.innerHTML='';
    zoom.classList.remove('kbgo');void zoom.offsetWidth;zoom.style.transformOrigin=`${30+Math.random()*40}% ${30+Math.random()*30}%`;zoom.classList.add('kbgo');
    img.src=src;stage.classList.remove('turn');void stage.offsetWidth;stage.classList.add('turn');}
  function inset(who,side){const sp=speaker(who);const d=document.createElement('div');d.className='c2inset '+side;d.innerHTML=`<canvas width="200" height="200"></canvas><b style="background:${sp.color}">${sp.name}</b>`;ov.appendChild(d);drawPortrait(d.querySelector('canvas'),who,false);return d;}
  function show(){
    const dots=OV.querySelectorAll('.scDots i');dots.forEach((d,k)=>d.classList.toggle('on',k===i));
    if(i>=lines.length){if(lines.splash&&page!==lines.splash){setPage(lines.splash);const t=document.createElement('div');t.className='c2splash';t.innerHTML='<b>BLACK</b><b>BERETS</b><span>SURVIVAL PENDING REVOLUTION</span>';ov.appendChild(t);stopSpeech();$('scN').textContent='Continue ▸';return;}done();return;}
    const l=lines[i],src=sig(l);if(src!==page)setPage(src);
    /* retire older balloons so at most two stay on the page */
    const live=shown.filter(s=>!s.gone);if(live.length>=2){const o=live[0];o.gone=true;o.el.classList.add('out');setTimeout(()=>o.el.remove(),300);}
    shown.forEach(s=>{if(!s.gone)s.el.classList.add('old');});
    const top=4+shown.filter(s=>!s.gone).reduce((a,s)=>a+(s.el.offsetHeight/SZ.a*100)+2.5,0);
    let el;
    if(l.doc){el=document.createElement('div');el.className='c2doc';el.innerHTML=`<small>● REC · ${l.doc}</small><p></p>`;ov.appendChild(el);typeOut(el.querySelector('p'),l.text);shown.push({el,to:null});}
    else if(!l.who){if(SZ.g)shown.forEach(o=>{if(!o.gone){o.gone=true;o.el.remove();}});el=document.createElement('div');el.className='c2cap';el.style.top=SZ.g?(SZ.a+12)+'px':top+'%';el.innerHTML='<p></p>';ov.appendChild(el);typeOut(el.querySelector('p'),l.text);shown.push({el,to:null});}
    else{const sp=speaker(l.who);let to=l.at;
      if(!to){const side=(i%2)?'r':'l';ov.querySelectorAll('.c2inset').forEach(x=>x.remove());inset(l.who,side);to=side==='l'?[11,64]:[89,64];}
      el=document.createElement('div');el.className='c2bal'+(/!$/.test(l.text)&&l.text.length<40?' shout':'');
      const w=Math.min(48,Math.max(26,l.text.length*.5));el.style.width=w+'%';
      el.innerHTML=`<small style="color:${sp.color}">${sp.name}</small><p></p>`;el.querySelector('p').textContent=l.text;el.style.visibility='hidden';ov.appendChild(el);
      const hp=el.offsetHeight/SZ.a*100;let left,tp,tip;
      if(SZ.g){shown.forEach(o=>{if(!o.gone&&o.el!==el){o.gone=true;o.el.remove();}});ov.querySelectorAll('.c2inset').forEach(x=>{if(l.at)x.remove();});
        el.style.width='92%';el.style.left='4%';el.style.top=(SZ.a+12)+'px';el.style.visibility='';typeOut(el.querySelector('p'),l.text);
        shown.push({el,to:l.at?[l.at[0],l.at[1]+4]:(to[0]<50?[12,90]:[88,90])});requestAnimationFrame(layoutTails);if(l.who)speakLine(l.who,l.text);else stopSpeech();$('scN').textContent=(i<lines.length-1||lines.splash)?'Next ▸':'Continue ▸';return;}
      if(!l.at){left=to[0]<50?Math.min(30,to[0]+10):Math.max(2,to[0]-w-10);tp=Math.max(top,to[1]-hp-6);tip=[to[0]+(to[0]<50?5:-5),to[1]-12];}
      else if(to[1]>=24){left=Math.max(2,Math.min(98-w,to[0]-w*.5));tp=(to[1]-8-top>=hp+3)?top:3;tip=[to[0],Math.max(to[1]-7,tp+hp+3)];}
      else{const right=to[0]<55;left=right?Math.min(98-w,to[0]+7):Math.max(2,to[0]-w-7);tp=Math.max(top,to[1]-hp*.8);tip=[to[0]+(right?4:-4),to[1]];}
      el.style.left=left+'%';el.style.top=(tp*SZ.a/100)+'px';el.style.visibility='';
      const r=el.getBoundingClientRect();for(const o of shown){if(o.gone||o.el===el)continue;const q=o.el.getBoundingClientRect();
        if(r.left<q.right-4&&r.right>q.left+4&&r.top<q.bottom-4&&r.bottom>q.top+4){o.gone=true;o.el.classList.add('out');const e2=o.el;setTimeout(()=>e2.remove(),300);}}typeOut(el.querySelector('p'),l.text);
      shown.push({el,to:tip});}
    requestAnimationFrame(layoutTails);
    if(l.who)speakLine(l.who,l.text);else if(SETTINGS.narrate)speakLine('narrator',l.text);else stopSpeech();
    $('scN').textContent=(i<lines.length-1||lines.splash)?'Next ▸':'Continue ▸';
  }
  const next=()=>{if(typing){clearInterval(typing);typing=null;const s=shown[shown.length-1];const p=s&&s.el.querySelector('p');if(p&&p._full)p.textContent=p._full;layoutTails();return;}i++;show();};
  btn('scN',next);btn('scS',done);stage.onclick=()=>{ac();next();};
  img.onload=()=>layoutTails();show();
};
/* menu music must not play under story scenes */
(function(){setInterval(()=>{const m=ART.audio&&ART.audio.music_menu;if(m&&UI.story&&!m.paused){m.volume=Math.max(0,m.volume-.08);if(m.volume<=.02)m.pause();}},100);})();
/* chapter intros: narration plays over the mission banner, dialogue cuts to a staged panel of the speakers */
const CHAPTER_STAGING={
  m1:[0,{ghost:[17,38],hawk:[50,35],sparks:[80,41]}],m2:[0,{sparks:[22,30],hawk:[50,28],ghost:[80,33]}],
  m3:[0,{overlord:[19,31],sparks:[50,30],ghost:[82,34]}],m4:[0,{overlord:[29,34],ghost:[50,37],sparks:[76,34]}],
  det:[0,{sparks:[21,38],hawk:[49,41],ghost:[78,44]}],m5:[0,{sparks:[21,38],hawk:[50,38],ghost:[80,44]}],
  m6:[0,{overlord:[20,37],drift:[50,36],ghost:[80,41]}],cas:[0,{overlord:[20,37],veil:[50,36],drift:[78,37]}],
  m7:[0,{overlord:[27,41],hawk:[52,38]}]};
(function stageChapters(){for(const[mid,[,pos]]of Object.entries(CHAPTER_STAGING)){const sc=SCENES[mid];if(!sc||!sc.intro)continue;
  for(const l of sc.intro){if(!l.who)continue;l.art=ART2+'ch_'+mid+'.jpg';if(pos[l.who]&&!/^\(over the radio\)/.test(l.text))l.at=pos[l.who];}}})();
