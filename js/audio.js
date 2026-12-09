'use strict';
/* ============================================================
   AUDIO — synthesized effects (no files needed) + optional
   recorded overrides / music from the manifest. Haptics too.
   ============================================================ */
const AUDIO={ctx:null,master:null,wind:null,music:null,settings:{sound:true,music:true,haptics:true}};
function ac(){
  if(!AUDIO.ctx){try{AUDIO.ctx=new(window.AudioContext||window.webkitAudioContext)();AUDIO.master=AUDIO.ctx.createGain();AUDIO.master.gain.value=.8;AUDIO.master.connect(AUDIO.ctx.destination);}catch(e){}}
  if(AUDIO.ctx&&AUDIO.ctx.state==='suspended')AUDIO.ctx.resume();return AUDIO.ctx;
}
function _noise(dur,freq,q,gain,type='bandpass',pan=0){const a=ac();if(!a||!AUDIO.settings.sound)return;
  const len=Math.floor(a.sampleRate*dur),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);
  const s=a.createBufferSource();s.buffer=buf;const f=a.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
  const g=a.createGain();g.gain.value=gain;let out=g;
  if(a.createStereoPanner){const p=a.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);out=p;}
  s.connect(f);f.connect(g);out.connect(AUDIO.master);s.start();}
function _tone(f1,f2,dur,type='square',gain=.06,delay=0){const a=ac();if(!a||!AUDIO.settings.sound)return;
  const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;o.type=type;
  o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(AUDIO.master);o.start(t);o.stop(t+dur+.02);}
const SYNTH={
  knife:()=>_noise(.12,3500,1,.5,'highpass'),
  rifle:p=>{_noise(.16,1200,.7,.7,'bandpass',p);_tone(180,60,.12,'sine',.12);},
  guardShot:p=>_noise(.35,700,.4,1.1,'lowpass',p),
  explosion:()=>{_noise(1.8,140,.3,2.2,'lowpass');_tone(90,30,1.2,'sine',.3);},
  alarm:()=>{_tone(480,900,.42,'sawtooth',.05);_tone(480,900,.42,'sawtooth',.05,.48);_tone(480,900,.42,'sawtooth',.05,.96);},
  whistle:()=>{_tone(1500,1900,.18,'sine',.07);_tone(1900,1400,.25,'sine',.07,.2);},
  noise:()=>_tone(1300,1300,.07,'square',.04),
  hurt:()=>_tone(240,80,.25,'square',.07),
  smoke:()=>_noise(1.2,500,.3,.5,'lowpass'),
  select:()=>_tone(660,990,.07,'triangle',.05),
  pick:()=>_tone(320,180,.12,'triangle',.06),
  plant:()=>{_tone(900,900,.05,'square',.05);_tone(1200,1200,.05,'square',.05,.1);},
  beep:()=>_tone(1500,1500,.05,'square',.035),
  sus:()=>_tone(520,700,.15,'triangle',.05),
  step:()=>_noise(.05,900,1.5,.06,'bandpass'),
  ui:()=>_tone(800,800,.03,'triangle',.03),
  radio:()=>{_noise(.12,2500,2,.12,'bandpass');_tone(1800,1800,.04,'square',.02,.1);},
  bark:p=>{_noise(.09,600,3,.5,'bandpass',p);_noise(.09,500,3,.45,'bandpass',p);setTimeout(()=>_noise(.1,550,3,.5,'bandpass',p),160);},
  splash:()=>_noise(.3,900,.6,.25,'lowpass'),
  train:()=>{_tone(196,196,1.1,'sawtooth',.06);_tone(247,247,1.1,'sawtooth',.05);_tone(196,196,.9,'sawtooth',.06,1.3);_tone(247,247,.9,'sawtooth',.05,1.3);},
  plan:()=>{_tone(300,600,.18,'sine',.06);},
  go:()=>{_tone(600,900,.1,'triangle',.07);_tone(900,1200,.12,'triangle',.07,.1);},
  rewind:()=>{_tone(1200,200,.45,'sawtooth',.04);},
  objective:()=>{[660,880,1100].forEach((f,i)=>_tone(f,f,.18,'triangle',.07,i*.12));},
  win:()=>{[523,659,784,1046].forEach((f,i)=>_tone(f,f,.28,'triangle',.08,i*.15));},
  fail:()=>_tone(300,70,1.1,'sawtooth',.07)
};
/* pan: -1 (left of screen) .. 1 (right) */
function sfx(k,pan=0){
  if(!AUDIO.settings.sound)return;
  const rec=ART.audio&&ART.audio[k];
  try{if(rec){const n=rec.cloneNode();n.volume=.8;n.play().catch(()=>{});return;}SYNTH[k]&&SYNTH[k](pan);}catch(e){}
}
function vib(ms){if(!AUDIO.settings.haptics)return;try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}}
/* ambient: recorded wind loop or synthesized filtered noise */
function startAmbience(level=.05){
  const a=ac();if(!a)return;stopAmbience();
  if(ART.audio.wind){const w=ART.audio.wind;w.loop=true;w.volume=AUDIO.settings.sound?.35:0;w.play().catch(()=>{});AUDIO.wind={el:w};}
  else{const len=a.sampleRate*4,buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);let v=0;
    for(let i=0;i<len;i++){v=v*.985+(Math.random()*2-1)*.015;d[i]=v*6;}
    const s=a.createBufferSource();s.buffer=buf;s.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=520;
    const g=a.createGain();g.gain.value=AUDIO.settings.sound?level:0;s.connect(f);f.connect(g);g.connect(AUDIO.master);s.start();AUDIO.wind={src:s,g};}
  const mk=ART.audio.music_mission;if(mk&&AUDIO.settings.music){mk.loop=true;mk.volume=.4;mk.currentTime=0;mk.play().catch(()=>{});AUDIO.music=mk;}
}
function stopAmbience(){const w=AUDIO.wind;if(w){try{w.src&&w.src.stop();w.el&&w.el.pause();}catch(e){}AUDIO.wind=null;}if(AUDIO.music){try{AUDIO.music.pause();}catch(e){}AUDIO.music=null;}}
function setSoundOn(on){AUDIO.settings.sound=on;if(AUDIO.wind){if(AUDIO.wind.g)AUDIO.wind.g.gain.value=on?.05:0;if(AUDIO.wind.el)AUDIO.wind.el.volume=on?.35:0;}}
