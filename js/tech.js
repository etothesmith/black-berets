'use strict';
/* ============================================================
   TECH — minimap radar, adaptive procedural music, photo mode,
   colorblind-safe vision cones.
   ============================================================ */

/* ---------- minimap (iso-rotated radar, tap to jump the camera) ---------- */
const MINI={cv:null,base:null,mid:null,S:140};
function miniBuild(){
  const cv=document.getElementById('mini');if(!cv||!MAP)return;MINI.cv=cv;MINI.mid=MISSION.id;
  const W=MAP.w,H=MAP.h,b=document.createElement('canvas');b.width=W;b.height=H;const c=b.getContext('2d'),im=c.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=MAP.t[y][x],i=(y*W+x)*4;let col=[70,72,78];
    if(t==='~'||t==='U'||t==='v')col=[22,48,72];else if(t==='e')col=[60,170,70];else if(t==='r'||t==='h'||t==='j')col=[40,42,48];
    else if('TBH#O'.includes(t))col=THEME()==='algiers'?(t==='T'?[50,90,50]:[190,180,160]):[120,60,48];else if(t==='g')col=[40,80,40];
    else if('cAoXP'.includes(t))col=[95,95,105];else if(t==='f')col=[150,150,160];else if(t==='D')col=[110,80,50];
    im.data[i]=col[0];im.data[i+1]=col[1];im.data[i+2]=col[2];im.data[i+3]=255;}
  c.putImageData(im,0,0);MINI.base=b;
}
function miniXf(){const W=MAP.w,H=MAP.h,S=MINI.S,k=S/((W+H)*.72);return{k,ox:S/2+(H-W)*k*.5*.0,oy:0,W,H};}
function miniPt(x,y){const S=MINI.S,W=MAP.w,H=MAP.h,k=S/(W+H);return[S/2+(x-y)*k,(x+y)*k*.5+S*.25-((W+H)*k*.5-S*.5)*.5];}
function drawMinimap(){
  const cv=MINI.cv||document.getElementById('mini');if(!cv||!G||!MAP)return;if(MINI.mid!==MISSION.id||!MINI.base)miniBuild();
  if(SETTINGS.minimap===false){cv.style.display='none';return;}cv.style.display='block';
  const c=cv.getContext('2d'),S=MINI.S,W=MAP.w,H=MAP.h,k=S/(W+H),dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==S*dpr){cv.width=S*dpr;cv.height=S*.62*dpr;}
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,S,S);
  const oy=(S*.62-(W+H)*k*.5)/2;
  c.save();c.translate(S/2,oy);c.transform(k,k*.5,-k,k*.5,0,0);c.imageSmoothingEnabled=false;c.globalAlpha=.9;c.drawImage(MINI.base,0,0);c.globalAlpha=1;
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r/k,0,TAU);c.fill();};
  for(const o of MISSION.objectives){if(G.obj[o.id].done||o.x==null)continue;dot(o.x,o.y,3,o.type==='destroy'?'#ffb24a':'#8fd2ff');}
  for(const it of G.items)if(!it.taken)dot(it.x,it.y,1.6,'#ffe9a0');
  for(const g of G.guards){if(g.dead)continue;const col=g.state==='alert'?'#ff3b2f':(g.state==='suspicious'||g.state==='body')?'#ffd24a':'#9aa4ae';
    dot(g.x,g.y,g.vip?2.6:1.8,g.vip?'#ffe9a0':col);c.strokeStyle=col;c.lineWidth=.25;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+Math.cos(g.facing)*2,g.y+Math.sin(g.facing)*2);c.stroke();}
  for(const cm of G.squad){if(cm.dead)continue;dot(cm.x,cm.y,2.6,SQUAD_DEFS[cm.key].color);}
  // camera view
  const corners=[[0,0],[VW,0],[VW,VH],[0,VH]].map(([sx,sy])=>toGrid(sx,sy));
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.35;c.beginPath();corners.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.stroke();
  if(typeof miniExtra==='function')miniExtra(c,dot,k);
  c.restore();
}
function miniTap(e){if(!G||!MAP)return;e.stopPropagation();const r=MINI.cv.getBoundingClientRect(),S=MINI.S,W=MAP.w,H=MAP.h,k=S/(W+H),oy=(S*.62-(W+H)*k*.5)/2;
  const px=(e.clientX-r.left)*(S/r.width)-S/2,py=(e.clientY-r.top)*(S/r.width)-oy;
  // invert [x,y] -> [k(x-y), k(x+y)/2]
  const a=px/k,b=py*2/k,x=(a+b)/2,y=(b-a)/2;cam.follow=-1;centerOn(clamp(x,0,W),clamp(y,0,H));sfx('ui');}

/* ---------- adaptive procedural music ---------- */
const MUS={on:false,next:0,step:0,lvl:0,drone:null};
const SCALE=[0,3,5,7,10];                       // minor pentatonic
function musicLevel(){if(!G||UI.mode!=='play')return-1;if(G.alarm.t>0)return 2;if(G.guards.some(g=>!g.dead&&(g.state==='suspicious'||g.state==='body'||Math.max(...g.aw)>.3)))return 1;return 0;}
function musNote(f,t,dur,type,gain,dest){const a=AUDIO.ctx;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest||AUDIO.master);o.start(t);o.stop(t+dur+.05);}
function musHat(t,gain){const a=AUDIO.ctx,len=Math.floor(a.sampleRate*.05),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  const s=a.createBufferSource();s.buffer=buf;const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=7000;const g=a.createGain();g.gain.value=gain;s.connect(f);f.connect(g);g.connect(AUDIO.master);s.start(t);}
function musKick(t,gain){const a=AUDIO.ctx,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(AUDIO.master);o.start(t);o.stop(t+.25);}
function musSnare(t,gain){const a=AUDIO.ctx,len=Math.floor(a.sampleRate*.14),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);
  const s=a.createBufferSource();s.buffer=buf;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.8;const g=a.createGain();g.gain.value=gain;s.connect(f);f.connect(g);g.connect(AUDIO.master);s.start(t);}
/* 1969 funk: a syncopated bass riff in E minor pentatonic, kick on 1 and the "a" of 2, snare on 2 and 4 */
const FUNK_BASS=[0,null,null,0,null,12,null,10,7,null,null,7,null,5,3,null];
function musicTick(){
  const a=AUDIO.ctx;const want=SETTINGS.music&&AUDIO.settings.sound&&!ART.audio.music_mission;const lvl=want?musicLevel():-1;
  if(!a||lvl<0){if(MUS.drone){try{MUS.drone.g.gain.setTargetAtTime(0,a.currentTime,.4);const d=MUS.drone;setTimeout(()=>{try{d.o1.stop();d.o2.stop();}catch(e){}},1500);}catch(e){}MUS.drone=null;}return;}
  if(!MUS.drone){const o1=a.createOscillator(),o2=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o1.type='sawtooth';o2.type='sawtooth';
    o1.frequency.value=55;o2.frequency.value=55*1.498;o2.detune.value=8;f.type='lowpass';f.frequency.value=260;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(AUDIO.master);o1.start();o2.start();
    MUS.drone={o1,o2,f,g};MUS.next=a.currentTime+.1;}
  const D=MUS.drone;D.g.gain.setTargetAtTime([.03,.04,.05][lvl],a.currentTime,.8);D.f.frequency.setTargetAtTime([240,420,900][lvl],a.currentTime,.6);
  const bpm=[72,92,128][lvl],st=60/bpm/2;
  while(MUS.next<a.currentTime+.25){const t=MUS.next,s=MUS.step++,bar=Math.floor(s/16)%4,root=[0,0,-2,-5][bar];
    const b=FUNK_BASS[s%16];
    if(b!==null)musNote(41.2*Math.pow(2,(b+root)/12),t,st*(lvl===2?.8:1.4),'triangle',[.11,.12,.1][lvl]);
    if(s%16===0||s%16===7||(lvl>=1&&s%16===10))musKick(t,[.18,.24,.28][lvl]);
    if(s%8===4)musSnare(t,[.05,.08,.11][lvl]);
    if(lvl>=1&&s%2===0)musNote(110*Math.pow(2,(root+(s%4===0?0:7))/12),t,st*.9,'square',.025);
    if(lvl>=1&&s%4===2)musHat(t,.04);
    if(lvl===2&&s%2===1)musHat(t,.05);
    if(lvl===2&&s%16===0)musNote(220*Math.pow(2,root/12),t,st*3,'sawtooth',.03);
    if(lvl===0&&s%16===12&&Math.random()<.6){const n=SCALE[Math.floor(Math.random()*SCALE.length)];musNote(440*Math.pow(2,(n+root)/12),t,st*6,'sine',.022);}
    MUS.next+=st;}
}

/* ---------- photo mode ---------- */
function photoMode(on){UI.photo=on;if(on){setHUD(false);$('photoX').style.display='block';toast('Photo mode: drag to pan, pinch or scroll to zoom. Time is frozen.','#8fd2ff');}
  else{$('photoX').style.display='none';setHUD(true);hudDirty();}}

/* ---------- colorblind-safe cones ---------- */
function coneRGBSafe(g){return g.state==='alert'?'255,90,200':(g.state==='suspicious'||g.state==='body')?'255,180,40':'80,160,255';}
addEventListener('load',()=>{const m=document.getElementById('mini');if(m){m.addEventListener('pointerdown',e=>e.stopPropagation());m.addEventListener('pointerup',miniTap);}
  const x=document.getElementById('photoX');if(x)x.addEventListener('click',e=>{e.stopPropagation();photoMode(false);});});

/* ---------- spoken radio lines (browser voices, no download needed) ---------- */
const VOICE_CAST={overlord:{pitch:.95,rate:1,f:1},vale:{pitch:.7,rate:.92,f:0},gaunt:{pitch:.8,rate:.95,f:0},
  hawk:{pitch:.75,rate:.98,f:0},ghost:{pitch:1.15,rate:1.02,f:1},sparks:{pitch:1.05,rate:1.12,f:0},drift:{pitch:.85,rate:1,f:0},veil:{pitch:1.05,rate:.95,f:1},wren:{pitch:1.2,rate:1,f:1}};
let VOICES=[];function loadVoices(){try{VOICES=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));}catch(e){VOICES=[];}}
if('speechSynthesis' in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
function pickVoice(fem,seed){if(!VOICES.length)return null;const fn=/(female|samantha|victoria|karen|moira|tessa|zira|aria|jenny|susan|allison|ava|serena|fiona)/i,mn=/(male|daniel|alex|fred|david|mark|guy|aaron|tom|oliver|arthur|rishi)/i;
  const pool=VOICES.filter(v=>fem?fn.test(v.name):mn.test(v.name));const list=pool.length?pool:VOICES;return list[seed%list.length];}
let VO_AUDIO=null;
function speakLine(who,text){if(!SETTINGS.voice||!AUDIO.settings.sound)return;stopSpeech();
  const clean=String(text).replace(/<[^>]+>/g,''),f=typeof VO_LINES!=='undefined'&&VO_LINES[clean];
  if(f){try{VO_AUDIO=new Audio('assets/audio/vo/'+f);VO_AUDIO.volume=.95;VO_AUDIO.play().catch(()=>{});return;}catch(e){}}
  return; /* robotic browser voices removed: only recorded performances play */
  try{const c=VOICE_CAST[who]||{pitch:1,rate:1,f:0};const u=new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g,''));
    const seed=Object.keys(VOICE_CAST).indexOf(who);u.voice=pickVoice(c.f,Math.max(0,seed));u.pitch=c.pitch;u.rate=c.rate;u.volume=.9;speechSynthesis.speak(u);}catch(e){}}
function stopSpeech(){try{if(VO_AUDIO){VO_AUDIO.pause();VO_AUDIO=null;}if('speechSynthesis' in window)speechSynthesis.cancel();}catch(e){}}
