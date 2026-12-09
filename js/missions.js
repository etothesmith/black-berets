'use strict';
/* ============================================================
   MISSIONS — BLACK BERETS: SURVIVAL PENDING REVOLUTION
   A fictional campaign set in 1969–1970. The squad and the enemy
   (HALBERD, a private army) are invented. Real history appears in
   each briefing's "History file" box.

   Map legend (city theme):  . sidewalk  r street  , vacant lot
     T building block  B warehouse/church  H storefront/row house
     # brick wall  f chain-link fence  g hedge or dark stoop (hides you)
     c dumpster / shipping container  o oil drums (explode)  A parked car
     L street lamp  W lookout tower  R radio mast  P machine / device
     ~ river or harbor  D pier  e extraction  h rail  j rail bridge
     k concrete floor  Y cell door  X rubble  M printing press
   Algiers theme: T palm tree, H whitewashed house, B fort building,
     # white wall, O old fort dome, X rocks.
   Guard fields: route (waypoints) + loop, or post + a1/a2 sweep angles
                 (radians, grid space: 0 = +x, PI/2 = +y).
   ============================================================ */

/* ---------- Mission 0: training (West Oakland lumberyard) ---------- */
function buildTrainingMap(){
  const g=gridNew(30,22,'.');
  gridBox(g,0,0,29,21,'T');
  gridRect(g,1,12,18,12,'#');gridRect(g,11,12,13,12,'.');       // brick wall with a gap
  gridRect(g,19,12,19,20,'#');                                     // wall east of the clearing
  gridRect(g,19,2,19,11,'f');                                      // fence, open at the north end
  gridBox(g,20,13,28,20,'#');g[13][24]=',';                        // walled pen + gate
  gridRect(g,21,14,27,19,',');
  gridSet(g,[[21,14],[27,14]],'c');gridSet(g,[[26,19]],'o');
  gridSet(g,[[9,10],[10,10],[9,11],[10,11],[4,5],[5,5],[4,6],[5,6],[6,6],[17,3],[17,4],[17,5]],'g');
  gridSet(g,[[2,2],[3,2],[2,3],[16,2],[7,8],[3,9],[15,15],[16,14],[5,14]],'c');   // lumber stacks
  gridRect(g,24,2,27,3,'e');gridSet(g,[[22,2]],'L');
  gridRect(g,20,12,28,12,'.');
  return gridRows(g);
}
const anyIn=(G,x,y,r)=>G.squad.some(c=>!c.dead&&Math.hypot(c.x-x,c.y-y)<r);
const sqIn=(G,key,x0,y0,x1,y1)=>{const c=G.squad.find(s=>s.key===key);return c&&!c.dead&&c.x>=x0&&c.x<=x1+1&&c.y>=y0&&c.y<=y1+1;};
const guardDead=(G,tag)=>{const g=G.guards.find(q=>q.tag===tag);return g&&g.dead;};
const bodyHidden=(G,tag)=>{const g=G.guards.find(q=>q.tag===tag);return g&&g.dead&&g.carriedBy<0&&inBush(g.x,g.y);};
/* turn single interior building tiles of an old wilderness layout into props (containers, cars) */
function interiorT(g,ch,alt){const h=g.length,w=g[0].length;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(g[y][x]==='T')g[y][x]=alt&&hash(x,y,5)<.35?alt:ch;}

const MISSIONS=[
{
  id:'m0', arc:'I', theme:'city', no:'0', name:'Lumberyard Drills', sub:'Training · West Oakland · Spring 1969',
  debrief:'Captain Rhodes counts out three envelopes of cash. Then she hands each of you a copy of the Ten-Point Program. "Read it on the plane. You\'re going to Los Angeles."',
  training:true, light:{dark:.5,tint:'20,10,30'}, par:0,
  brief:`<p>The Black Panther Party has hired your crew, the <b>Black Berets</b>: three veterans back from Vietnam who fight for whoever pays. Somebody is sabotaging the Party's community programs, and the Party wants professionals.</p>
         <p>First, Captain <b>Ella Rhodes</b> wants to see how you move. Party security runs this lumberyard course with <b>paint rounds</b>: if a sentry spots you, the drill rewinds to the last checkpoint. Nobody gets hurt.</p>`,
  history:`The Black Panther Party was founded in Oakland, California, in October 1966 by Huey P. Newton and Bobby Seale. Its <b>Ten-Point Program</b> called for freedom, jobs, decent housing, education, and an end to police brutality. In January 1969 the Party began serving <b>Free Breakfast for Children</b> in an Oakland church, a program that soon spread to cities across the country.`,
  map:buildTrainingMap(),
  squad:[{key:'hawk',x:2.5,y:19.5},{key:'ghost',x:3.5,y:19.5},{key:'sparks',x:2.5,y:18.5}],
  loadout:{ghost:{ammo:3,smoke:1},sparks:{noise:3,charges:1}},
  guards:[
    {tag:'g1',post:[15.5,19.5],a1:.88*PI,a2:1.12*PI},
    {tag:'g2',route:[[14.5,4.5],[14.5,10.5]],waits:[2.5,2.5]},
    {tag:'g3',post:[22.5,3.5],a1:.85*PI,a2:1.15*PI},
    {tag:'g4',post:[24.5,11.5],a1:1.5*PI,a2:1.7*PI},
    {tag:'g5',post:[22.5,16.5],a1:-.05,a2:.05},
    {tag:'g6',post:[26.5,16.5],a1:.95*PI,a2:1.05*PI}
  ],
  objectives:[
    {id:'dump',type:'destroy',x:26.5,y:19.5,text:'Blow up the oil drums'},
    {id:'out',type:'extract',tile:'e',needs:['dump'],text:'Get all three to the truck'}
  ],
  decor:[{k:'sign',x:23,y:1,text:'PEOPLE\'S LUMBER CO-OP'}],
  cam:[6,17], mapPos:[.07,.49],
  dialogue:{
    start:[{who:'overlord',text:'Evening, contractors. Captain Rhodes. The yard is yours for the night. Show me you can move like you belong to the people.'},
           {who:'sparks',text:'For three hundred a week, Captain, I\'ll belong to anybody.'},
           {who:'hawk',text:'Otis.'},{who:'sparks',text:'…Belong to the people. Got it.'}],
    obj_dump:[{who:'sparks',text:'Ha! Did everyone see that? Tell me everyone saw that.'},{who:'overlord',text:'The whole block saw it, Freeman. Now get to the truck.'}],
    extract:[{who:'overlord',text:'Not bad for hired guns. Pack light. Los Angeles is next.'}]
  },
  tutorial:[
    {title:'MOVE',text:'Tap <b>DEACON</b> (or his portrait), then tap near the yellow flag to walk there. <b>Double-tap</b> to run: faster, but sentries hear running.',flag:[6.5,16.5],check:G=>anyIn(G,6.5,16.5,1.6)},
    {title:'VISION CONES',text:'The <b>bright</b> part of a cone sees everything. The <b>pale</b> part only sees people who are standing. Tap <b>Crouch</b> and sneak to the flag. Your path line turns <b>red</b> wherever you would be seen.',flag:[12.5,16.5],check:G=>anyIn(G,12.5,16.5,1.4),tip:'Tip: ↺ at the top rewinds 5 seconds if anything goes wrong.'},
    {title:'HEDGES + KNIFE',text:'Go north through the gap in the wall. Crouch in the <b>hedges</b>, where you can\'t be seen. When the patrol turns his back, tap him and choose <b>Knife</b> (DEACON).',flag:[10,10.5],check:G=>guardDead(G,'g2')},
    {title:'HIDE THE BODY',text:'A sentry who finds a body raises the alarm. Tap the body and choose <b>Carry</b>, take it into the hedges to the west, then tap <b>Drop</b>.',flag:[5,5.5],check:G=>bodyHidden(G,'g2')},
    {title:'MARKSMAN',text:'Bring <b>SOL</b> to the fence. The hedges there hide her. Sentries can see through fences, and so can Sol\'s rifle: tap the sentry and choose <b>Shoot</b>.',flag:[17.5,4],check:G=>guardDead(G,'g3')},
    {title:'LURE + STRIKE',text:'Go round the north end of the fence. With <b>OTIS</b>, tap <b>Noise</b> and throw it <b>east</b> of the gate sentry. While he goes to check it, bring <b>DEACON</b> up behind him with the knife. Then get OTIS into the pen.',flag:[24.5,15],check:G=>guardDead(G,'g4')&&sqIn(G,'sparks',21,14,27,19)},
    {title:'PLAN MODE',text:'These two sentries watch each other, so if you drop one, the other sees it. Bring DEACON and SOL in, then tap <b>PLAN</b> to freeze time. Give DEACON a <b>Knife</b> order and SOL a <b>Shoot</b> order, then tap <b>GO</b>.',check:G=>guardDead(G,'g5')&&guardDead(G,'g6')},
    {title:'DEMOLITION',text:'Tap the oil drums with <b>OTIS</b> and choose <b>Plant charge</b>, then get clear. After that, move all three to the truck in the green zone.',flag:[26.5,19.5],check:G=>false}
  ]
},
{
  id:'m1', arc:'I', theme:'city', no:'1', name:'Central Avenue', sub:'Los Angeles · 1969 · Night',
  debrief:'The mast comes down across the used-car lot, and the Party office\'s phones go quiet in the best way. In the HALBERD trailer: a contract stamped PROJECT CROSSWIRE, and a shipping order for Terminal Island.',
  light:{dark:.64,tint:'25,10,40'}, par:540,
  brief:`<p>Across the street from the Party's Los Angeles office, a private outfit called <b>HALBERD</b> has fenced off an old used-car lot. Inside they've raised a <b>listening mast</b> that taps every phone line on the block: the office, the breakfast kitchens, the volunteers' homes.</p>
         <p>Bring the mast down and get back to the van in the alley. The lot has a <b>chain-link fence</b> on the Central Avenue side. Guards see through it, and so does Sol's rifle. A lookout tower covers the yard, and HALBERD's trailer sends out <b>more men every time an alarm sounds</b>.</p>`,
  history:`The Southern California chapter was founded in 1968 by Alprentice "Bunchy" Carter, a poet and organizer from South Central. Its headquarters stood near 41st Street and Central Avenue. Through the FBI's secret <b>COINTELPRO</b> program, the government spied on the Party, planted informants and spread false rumors to turn groups against each other.`,
  map:(()=>{const g=gridNew(40,28,'.');gridBox(g,0,0,39,27,'T');
    gridRect(g,10,1,11,26,'r');gridRect(g,1,15,38,16,'r');                  // Central Ave + 41st St
    gridRect(g,1,1,8,5,'T');gridRect(g,1,8,8,13,'T');                        // west blocks, alley between
    gridRect(g,1,18,8,21,'T');gridRect(g,1,22,8,26,',');gridRect(g,1,25,3,26,'e');
    gridRect(g,13,1,38,1,'T');
    gridRect(g,14,2,37,2,'#');gridRect(g,37,2,37,13,'#');gridRect(g,14,13,37,13,'#');gridRect(g,14,3,14,12,'f');
    gridRect(g,15,3,36,12,',');gridRect(g,25,13,26,14,'r');
    gridRect(g,30,4,35,7,'B');gridSet(g,[[21,7]],'R');
    gridSet(g,[[21,8],[17,9],[18,9],[28,9],[29,11],[30,11]],'c');gridSet(g,[[24,4],[25,4]],'o');
    gridSet(g,[[19,12],[33,12]],'L');gridSet(g,[[35,11]],'W');
    gridRect(g,13,18,24,20,'H');gridRect(g,26,18,38,21,'T');gridRect(g,13,22,38,26,',');
    gridSet(g,[[16,23],[17,23],[27,25],[32,23],[33,23]],'A');
    gridSet(g,[[11,4],[11,10],[10,21],[30,15]],'A');
    gridSet(g,[[13,5],[13,6],[13,10],[3,6],[4,6],[6,7],[7,23],[7,24],[22,21],[23,21]],'g');
    gridSet(g,[[9,2],[12,17],[25,17],[36,17],[9,24]],'L');gridSet(g,[[8,22]],'c');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:4.5,y:23.5},{key:'ghost',x:5.5,y:23.5},{key:'sparks',x:5.5,y:24.5}],
  loadout:{ghost:{ammo:4,smoke:2},sparks:{noise:3,charges:1}},
  guards:[
    {tag:'west',route:[[12.5,2.5],[12.5,13.5]]},
    {tag:'road',route:[[37.5,14.5],[13.5,14.5]]},
    {tag:'gateW',post:[24.5,14.5],a1:.45*PI,a2:.95*PI},
    {tag:'gateE',post:[27.5,14.5],a1:.05*PI,a2:.55*PI},
    {tag:'yard',route:[[16.5,4.5],[16.5,11.5],[24.5,11.5],[24.5,5.5]],loop:true},
    {tag:'tower',type:'tower',post:[35.5,11.5],a1:.92*PI,a2:1.45*PI},
    {tag:'mast',post:[22.5,8.5],a1:.6*PI,a2:1.3*PI},
    {tag:'lot',route:[[36.5,24.5],[14.5,24.5]]}
  ],
  reinforce:{x:32.5,y:8.5,max:3},
  objectives:[
    {id:'mast',type:'destroy',x:21.5,y:7.5,text:'Bring down the HALBERD listening mast',wreck:true},
    {id:'out',type:'extract',tile:'e',needs:['mast'],text:'Get all three back to the van'}
  ],
  onDone:{mast:(W)=>{W.raiseAlarm(21.5,7.5,40,true);W.spawnReinforcement(true);W.spawnReinforcement(true);W.toast('THE MAST IS DOWN! Everyone back to the van!','#7fe06b');}},
  items:[{id:'m1med',kind:'medkit',x:2.5,y:6.5,label:'First aid'},{id:'m1ammo',kind:'ammo',x:37.5,y:25.5,label:'Ammo'},
         {id:'i1a',kind:'intel',x:36.5,y:3.5,label:'Logbook',title:'HALBERD wiretap logbook',text:'Twelve pages of phone calls. Breakfast volunteers ordering eggs. A grandmother asking when the clinic opens. A pastor offering his kitchen. At the bottom, in red ink: "All subjects HOSTILE. Continue."'},
         {id:'i1b',kind:'intel',x:9.5,y:1.5,label:'Work order',title:'Torn work order',text:'"PROJECT CROSSWIRE — Phase 1: listen. Phase 2: discredit. Phase 3: dismantle. Contractor: HALBERD Group. Fee approved." The signature has been torn off.'}],
  zones:[{id:'fence',x:13,y:7,r:2.5},{id:'gate',x:25.5,y:15,r:3}],
  decor:[{k:'sign',x:16,y:20,text:'BLACK PANTHER PARTY · L.A.'},{k:'sign',x:21,y:20,text:'FREE BREAKFAST'},{k:'sign',x:33,y:7,text:'HALBERD'}],
  dialogue:{
    start:[{who:'overlord',text:'That lot across from our office is HALBERD\'s. Their mast hears every word we say. Bring it down and come home.'},
           {who:'ghost',text:'A used-car lot full of spies. Only in L.A., cher.'},
           {who:'hawk',text:'Quiet now. The Lord sees in the dark. So do they.'}],
    zone_fence:[{who:'ghost',text:'Chain-link fence. They can see through it, and so can my rifle.'},{who:'hawk',text:'And it\'s low enough to climb. Tap the fence when the yard patrol has his back turned.'}],
    zone_gate:[{who:'hawk',text:'Two on the gate, a tower behind them. We go around, or we go quiet.'}],
    alarm:[{who:'overlord',text:'They\'re onto you! Break line of sight and wait for it to blow over.'}],
    kill:[{who:'hawk',text:'One down. Hide him before somebody trips over him.'}],
    body:[{who:'sparks',text:'They found a body. This is gonna get loud.'}],
    reinf:[{who:'overlord',text:'That trailer keeps emptying out. Every alarm costs you.'}],
    intel:[{who:'overlord',text:'Hold on to that. Paper is how we prove what they\'re doing.'}],
    obj_mast:[{who:'sparks',text:'TIMBER!'},{who:'overlord',text:'Mast is down! Our lines are clear. Now get OUT of there.'}],
    lowhp:[{who:'hawk',text:'I\'m hit. Need to get out of sight.'}],
    extract:[{who:'overlord',text:'The van\'s in the alley, engine running. Everybody in.'}]
  },
  cam:[5,22], mapPos:[.105,.565]
},
{
  id:'m2', arc:'I', theme:'city', crate:'container', no:'2', name:'Terminal Island', sub:'Los Angeles Harbor · 1969 · Dawn',
  debrief:'The medicine case is back at the free clinic by breakfast, and the line out the door is longer than ever. In Briggs\'s pocket: a train ticket to Chicago, and a church address circled twice.',
  light:{dark:.4,tint:'60,25,50'}, par:660,
  brief:`<p>A shipment of vaccines and medical supplies donated to the Party's <b>free clinic</b> never arrived. HALBERD hijacked it and stashed it on Terminal Island. Their plan: "find" it later and tell the newspapers the Panthers stole it.</p>
         <p><b>Supervisor Briggs</b> runs the warehouses. At dawn he walks his rounds between the harbor office and the east pier, and he keeps the <b>medicine case</b> on the office porch. Neutralize Briggs, take the case, and reach the rowboat on the west shore. Supervisors notice a body instantly and keep an alarm going longer. A patrol boat sweeps the water with a searchlight.</p>
         <p><i>Bonus:</i> blow up HALBERD's fuel dump on the quay.</p>`,
  history:`The Party opened <b>People's Free Medical Clinics</b> in cities across the country from 1969. In 1971 it launched a national campaign to test for <b>sickle cell anemia</b>, a disease that mainly affects people of African descent and that the government had long neglected. The campaign helped push Congress to pass the National Sickle Cell Anemia Control Act in 1972.`,
  map:(()=>{const g=gridNew(40,30,'.');
    gridRect(g,0,22,39,29,'~');gridRect(g,36,0,39,29,'~');
    gridRect(g,0,0,35,0,'T');gridRect(g,0,0,0,21,'T');
    for(let y=1;y<=8;y++)for(let x=1;x<=35;x++)if(hash(x,y,77)<.2)g[y][x]='c';
    gridRect(g,1,1,6,4,'.');gridRect(g,2,4,3,9,'.');gridRect(g,1,9,35,9,'.');
    gridRect(g,7,10,29,10,'f');
    gridRect(g,1,11,35,21,',');gridRect(g,30,10,35,10,',');gridRect(g,1,10,6,10,',');
    gridRect(g,14,10,15,19,'r');gridRect(g,1,18,35,19,'r');
    gridRect(g,3,12,7,15,'B');gridRect(g,17,12,21,15,'B');gridRect(g,24,12,27,15,'B');gridRect(g,30,12,34,15,'H');
    gridRect(g,9,22,11,27,'D');gridRect(g,21,22,23,27,'D');gridRect(g,30,22,31,25,'D');
    gridRect(g,2,22,4,23,'e');
    gridSet(g,[[12,20],[13,20],[18,21],[26,20],[27,21],[25,16],[9,16]],'c');gridSet(g,[[19,20]],'o');gridSet(g,[[20,21]],'o');
    gridSet(g,[[10,17],[16,17],[23,17],[29,17]],'L');gridSet(g,[[7,20]],'W');
    gridSet(g,[[8,9],[9,9],[20,9],[21,9],[27,9],[28,9],[2,16],[2,17],[3,16],[11,11],[12,11],[34,20],[35,20],[1,21]],'g');
    gridSet(g,[[1,20],[5,21]],'X');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:2.5,y:2.5},{key:'ghost',x:3.5,y:2.5},{key:'sparks',x:2.5,y:3.5}],
  loadout:{ghost:{ammo:3,smoke:2},sparks:{noise:3,charges:1}},
  guards:[
    {tag:'briggs',type:'officer',name:'Supv. Briggs',route:[[32.5,16.5],[28.5,19.5],[22.5,19.5],[22.5,26.5]],waits:[4,1,1,4]},
    {tag:'hq',post:[35.5,16.5],a1:.85*PI,a2:1.15*PI},
    {tag:'gateW',post:[13.5,11.5],a1:1.35*PI,a2:1.65*PI},
    {tag:'gateE',post:[16.5,11.5],a1:1.35*PI,a2:1.65*PI},
    {tag:'quay',route:[[9.5,17.5],[28.5,17.5]]},
    {tag:'yard',route:[[1.5,11.5],[10.5,11.5],[10.5,16.5]]},
    {tag:'pier',post:[10.5,26.5],a1:.3*PI,a2:.8*PI},
    {tag:'tower',type:'tower',post:[7.5,20.5],a1:.55*PI,a2:1.1*PI},
    {tag:'boat',type:'boat',route:[[16.5,24.5],[26.5,28.5],[34.5,27.5],[37.5,20.5],[37.5,11.5]]},
    {tag:'containers',route:[[6.5,9.5],[30.5,9.5]]}
  ],
  items:[{id:'meds',x:32.5,y:16.5,kind:'codebook',label:'Medicine case'},{id:'m2med',kind:'medkit',x:4.5,y:16.5,label:'First aid'},{id:'m2ammo',kind:'ammo',x:28.5,y:21.5,label:'Ammo'},
         {id:'i2a',kind:'intel',x:1.5,y:12.5,label:'Telegram',title:'Telegram to Briggs',text:'"Medical cargo secured. Hold until the press is ready. Chicago team moves on the church next week. Burn this." Nobody burned it.'},
         {id:'i2b',kind:'intel',x:34.5,y:21.5,label:'Press release',title:'An unsent press release',text:'"PANTHERS LOOT CHARITY MEDICINE" — typed, dated three days from now, and ready to mail to every newspaper in Los Angeles.'}],
  reinforce:{x:34.5,y:17.5,max:3},
  objectives:[
    {id:'briggs',type:'kill',tag:'briggs',text:'Neutralize Supervisor Briggs'},
    {id:'book',type:'pickup',item:'meds',text:'Take back the medicine case (office porch)'},
    {id:'dump',type:'destroy',x:19.5,y:20.5,text:'Bonus: blow up the fuel dump',optional:true},
    {id:'out',type:'extract',tile:'e',needs:['briggs','book'],text:'Reach the rowboat on the west shore'}
  ],
  zones:[{id:'gate',x:14.5,y:11,r:3},{id:'quay',x:20,y:19,r:3}],
  decor:[{k:'sign',x:32,y:15,text:'HALBERD MARINE'}],
  dialogue:{
    start:[{who:'overlord',text:'Terminal Island. That case was meant for our free clinic. Vaccines for children. Bring it home.'},
           {who:'hawk',text:'Dawn already. Less dark to hide in.'},{who:'ghost',text:'And more light to aim by. Don\'t complain, Deacon.'},
           {who:'sparks',text:'So we\'re stealing medicine back from the people who stole it to say we stole it?'},{who:'overlord',text:'Welcome to 1969, Freeman.'}],
    zone_gate:[{who:'sparks',text:'Two on the gate. A noisemaker in the right spot and they\'ll look the wrong way.'}],
    zone_quay:[{who:'ghost',text:'Oil drums on the quay. One round and that whole pier lights up. Just saying.'}],
    alarm:[{who:'overlord',text:'Harbor\'s alerted. Briggs will keep them hunting longer than usual. Go to ground.'}],
    obj_briggs:[{who:'hawk',text:'Briggs is down. His men won\'t know for a while.'},{who:'overlord',text:'Good. Now the medicine.'}],
    obj_book:[{who:'overlord',text:'You have the case? …Thank you. There are three hundred kids on the vaccine list.'},{who:'sparks',text:'Put my name on the list too, Captain. I hate needles, but I hate measles more.'}],
    obj_dump:[{who:'sparks',text:'I didn\'t do it! …Okay, it was me.'}],
    intel:[{who:'overlord',text:'Keep anything that says CROSSWIRE. Someone is paying for all this.'}],
    body:[{who:'ghost',text:'Body\'s been found. The supervisors here don\'t investigate, they just ring the bell.'}],
    extract:[{who:'overlord',text:'The rowboat is on the west shore. Bring everyone home.'}]
  },
  cam:[4,4], mapPos:[.135,.625]
},
{
  id:'m3', arc:'I', theme:'city', no:'3', name:'Breakfast at Dawn', sub:'South Side, Chicago · 1969 · 5:52 AM · Rain',
  debrief:'At seven o\'clock the doors of St. Columba\'s open, and two hundred kids eat grits, eggs and toast under the same roof where two firebombs sat an hour ago. Otis is serving orange juice in an apron. Nobody mentions the money.',
  light:{dark:.6,tint:'10,20,40'}, rain:1, weather:'storm', par:420,
  brief:`<p>The church address in Briggs's pocket was <b>St. Columba's Chapel</b> on the South Side, where the Chicago chapter serves <b>Free Breakfast for Children</b> every morning. HALBERD has planted <b>two firebombs</b>: one by the kitchen door in the back alley, one under the front steps.</p>
         <p>The first kids line up at seven. You have a few minutes. Stand next to each device and hold <b>Defuse</b> for 3 seconds. HALBERD has men watching the church, and a dog working the side street.</p>
         <p><b>Downpour:</b> every 20 to 30 seconds a sheet of rain rolls off Lake Michigan and cuts how far guards can see. Time your moves.</p>`,
  history:`The Illinois chapter, led by 21-year-old chairman Fred Hampton, fed thousands of children through its breakfast program. In 1969 Hampton built the original <b>Rainbow Coalition</b>, an alliance with the Puerto Rican Young Lords and the poor white Young Patriots. On December 4, 1969, a police raid planned with FBI help killed Hampton and fellow Panther Mark Clark as they slept.`,
  map:(()=>{const g=gridNew(40,30,'.');gridBox(g,0,0,39,29,'T');
    gridRect(g,1,1,7,18,'T');gridRect(g,8,1,9,28,'r');                         // west block, Langley Ave
    gridRect(g,11,1,38,5,'T');                                                  // north row houses
    gridRect(g,1,19,7,28,',');gridRect(g,1,27,3,28,'e');gridRect(g,1,19,7,19,'.');
    gridRect(g,11,7,31,8,'.');                                                  // alley behind the church
    gridRect(g,33,7,38,18,'T');gridRect(g,11,9,17,18,',');gridRect(g,28,9,32,18,',');
    gridRect(g,18,9,27,15,'B');                                                 // the church
    gridRect(g,18,16,27,18,'.');
    gridRect(g,10,20,38,21,'r');                                                // 47th Street
    gridRect(g,11,23,38,26,'H');gridRect(g,11,27,38,28,'.');
    gridSet(g,[[22,8],[24,17]],'P');                                            // the two devices
    gridSet(g,[[12,10],[13,10],[16,13],[16,14],[29,12],[30,12],[30,13],[19,16],[26,16],[5,22],[6,22],[12,27],[13,27]],'g');
    gridSet(g,[[14,16],[15,16],[31,16],[11,13],[25,20],[13,20],[34,21]],'A');
    gridSet(g,[[28,7],[29,7],[12,7],[2,23]],'c');gridSet(g,[[31,10],[31,9]],'o');
    gridSet(g,[[10,6],[17,19],[28,19],[10,19],[36,22],[20,6],[32,6]],'L');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:4.5,y:24.5},{key:'ghost',x:5.5,y:24.5},{key:'sparks',x:4.5,y:25.5}],
  loadout:{ghost:{ammo:4,smoke:2},sparks:{noise:4,charges:1}},
  guards:[
    {tag:'alley',route:[[13.5,7.5],[31.5,7.5]],waits:[2,2]},
    {tag:'kitchen',post:[20.5,8.5],a1:-.15*PI,a2:.2*PI},
    {tag:'steps',type:'officer',name:'Supv. Oakes',post:[22.5,17.5],a1:.3*PI,a2:.7*PI},
    {tag:'yardW',route:[[14.5,11.5],[14.5,17.5],[11.5,17.5]]},
    {tag:'yardE',route:[[29.5,17.5],[29.5,9.5]]},
    {tag:'street',route:[[37.5,22.5],[11.5,22.5]]},
    {tag:'dog',type:'dog',route:[[10.5,2.5],[10.5,17.5]]},
    {tag:'corner',post:[32.5,19.5],a1:.9*PI,a2:1.3*PI},
    {tag:'van',post:[12.5,19.5],a1:-.2*PI,a2:.25*PI}
  ],
  reinforce:{x:36.5,y:19.5,max:2,dog:true},
  objectives:[
    {id:'defA',type:'interact',x:22.5,y:8.5,dur:3,verb:'Defuse',text:'Defuse the firebomb by the kitchen door (back alley)'},
    {id:'defB',type:'interact',x:24.5,y:17.5,dur:3,verb:'Defuse',text:'Defuse the firebomb under the front steps'},
    {id:'clock',type:'timer',t:330,until:['defA','defB'],text:'…before the children arrive at seven',fail:'Seven o\'clock. With a bomb still live, Captain Rhodes calls off breakfast and clears the block. The kids go to school hungry. Mission failed.'},
    {id:'out',type:'extract',tile:'e',needs:['defA','defB'],text:'Slip away to the car (southwest lot)'}
  ],
  items:[{id:'m3med',kind:'medkit',x:2.5,y:20.5,label:'First aid'},{id:'m3ammo',kind:'ammo',x:31.5,y:17.5,label:'Ammo'},
         {id:'i3a',kind:'intel',x:12.5,y:9.5,label:'Timer card',title:'Bomb timer card',text:'"Devices armed 0500. Ignition 0700 sharp. Make sure the newspapers say the Panthers stored gasoline in a church." Someone has written "nice touch" in the margin.'},
         {id:'i3b',kind:'intel',x:37.5,y:27.5,label:'Flyer',title:'Rainbow Coalition flyer',text:'"PANTHERS · YOUNG LORDS · YOUNG PATRIOTS. Different blocks, same enemy. Breakfast is served at 7." On the back, a hand-drawn map of where HALBERD parks its cars.'}],
  zones:[{id:'alley',x:16,y:7.5,r:3},{id:'steps',x:24,y:19.5,r:3}],
  decor:[{k:'cross',x:22,y:11},{k:'sign',x:23,y:15,text:'ST. COLUMBA\'S'},{k:'sign',x:20,y:15,text:'FREE BREAKFAST 7 AM'},{k:'sign',x:30,y:26,text:'RAINBOW COALITION'}],
  dialogue:{
    start:[{who:'overlord',text:'Two firebombs in a church that feeds two hundred children. The first kids line up at seven. You know what to do.'},
           {who:'sparks',text:'Captain… this one\'s free. Don\'t pay us for this one.'},
           {who:'ghost',text:'Rain\'s coming in off the lake. Good. Nobody looks up in weather like this.'}],
    zone_alley:[{who:'hawk',text:'Kitchen door\'s at the end of the alley. One man on it, one walking.'}],
    zone_steps:[{who:'ghost',text:'Their supervisor is sitting on the front steps like he owns the place. He\'s sitting on the bomb.'}],
    gust:[{who:'ghost',text:'Here comes the rain. Move now.'}],
    alarm:[{who:'overlord',text:'They\'re alerted! If they panic, they might set those devices off early. Go quiet!'}],
    obj_defA:[{who:'sparks',text:'Kitchen bomb\'s dead. Blue wire. It\'s always the blue wire.'}],
    obj_defB:[{who:'sparks',text:'Front steps are clean!'},{who:'overlord',text:'The Young Lords say the first kids just turned the corner. Get out of sight.'}],
    timer30:[{who:'overlord',text:'Thirty seconds! I can see children on Langley!'}],
    intel:[{who:'overlord',text:'Hold onto that. When this is over, the whole city is going to read it.'}],
    extract:[{who:'overlord',text:'Car\'s in the southwest lot. Leave the church to the cooks.'}]
  },
  cam:[5,23], mapPos:[.305,.475]
},
{
  id:'m4', arc:'I', theme:'city', crate:'container', no:'4', name:'The Handler', sub:'47th Street rail yard, Chicago · 1969 · Night',
  debrief:'Gaunt talks before the car reaches the Party office. HALBERD answers to a man named Cyrus Vale, and Vale answers to a program called CROSSWIRE. The bridge is in the river, along with a trainload of guns that would have been "found" in Party offices across the Midwest.',
  light:{dark:.66,tint:'20,12,30'}, par:600,
  brief:`<p>Someone inside the Chicago chapter is selling secrets. Tonight their <b>handler</b>, a HALBERD man called <b>Gaunt</b>, is waiting in the rail yard for a meeting. We want him <b>alive</b>: <b>Knife</b> him with DEACON (a VIP is subdued, not killed) or sedate him, then <b>carry</b> him to the truck in the northwest.</p>
         <p>HALBERD also has an armored train waiting to carry crates of planted guns east. <b>Blow the rail bridge</b> over the river so it never leaves. A <b>patrol locomotive</b> shuttles along the west track with a headlamp. It sees like a searchlight, and it <b>flattens anyone on the rails</b>. Cross behind it, never in front.</p>`,
  history:`COINTELPRO relied on <b>informants</b>. The Chicago chapter's own head of security, William O'Neal, was later revealed to be a paid FBI informant; he had given agents the floor plan of Fred Hampton's apartment. The program's methods became public in 1971, when activists broke into an FBI office in Media, Pennsylvania, and released the files.`,
  map:(()=>{const g=gridNew(48,34,'.');gridBox(g,0,0,47,33,'T');
    for(let y=1;y<=32;y++)for(let x=1;x<=21;x++)if(hash(x,y,51)<.13)g[y][x]='c';
    for(let y=1;y<=32;y++)for(let x=26;x<=46;x++)if(hash(x,y,52)<.22)g[y][x]=hash(x,y,53)<.3?'A':'c';
    gridRect(g,22,1,25,32,'~');
    gridRect(g,1,10,21,14,'.');gridRect(g,26,10,46,14,'.');
    gridRect(g,1,12,46,12,'h');gridRect(g,22,12,25,12,'j');
    gridRect(g,1,26,8,32,'.');gridRect(g,1,1,7,5,'.');gridRect(g,2,2,4,3,'e');
    gridRect(g,4,4,4,11,'r');gridRect(g,5,13,5,26,'r');
    gridRect(g,11,3,20,9,',');gridRect(g,12,4,15,6,'B');gridRect(g,18,4,20,5,'H');
    gridRect(g,8,15,9,16,'H');gridSet(g,[[19,15]],'W');
    gridSet(g,[[14,16],[15,16],[16,16]],'o');gridSet(g,[[12,10],[13,10],[17,9]],'c');
    gridSet(g,[[10,14],[16,10],[19,9],[6,11]],'L');
    gridSet(g,[[17,14],[18,14],[20,9],[20,10],[11,20],[12,20],[11,21],[2,8],[3,8],[14,24],[15,24]],'g');
    gridRect(g,1,15,4,25,'.');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:3.5,y:28.5},{key:'ghost',x:4.5,y:28.5},{key:'sparks',x:4.5,y:29.5}],
  loadout:{ghost:{ammo:3,smoke:2},sparks:{noise:3,charges:1}},
  guards:[
    {tag:'gaunt',type:'civ',name:'Gaunt',vip:true,route:[[16.5,7.5],[17.5,10.5],[8.5,10.5],[17.5,10.5]],waits:[8,1,7,1]},
    {tag:'train',type:'train',route:[[2.5,12.5],[20.5,12.5]],waits:[5,5]},
    {tag:'bridgeA',post:[21.5,11.5],a1:.85*PI,a2:1.15*PI},
    {tag:'bridgeB',type:'officer',name:'Supv. Kroll',post:[21.5,13.5],a1:.55*PI,a2:.95*PI},
    {tag:'tower',type:'tower',post:[19.5,15.5],a1:.95*PI,a2:1.35*PI},
    {tag:'qm',route:[[13.5,8.5],[19.5,8.5]]},
    {tag:'campN',post:[17.5,3.5],a1:.3*PI,a2:.7*PI},
    {tag:'south',route:[[6.5,20.5],[17.5,22.5]]},
    {tag:'dog',type:'dog',route:[[3.5,14.5],[18.5,14.5]]},
    {tag:'signal',post:[9.5,17.5],a1:1.3*PI,a2:1.7*PI},
    {tag:'north',route:[[5.5,6.5],[10.5,9.5]]}
  ],
  items:[{id:'m4med',kind:'medkit',x:11.5,y:24.5,label:'First aid'},{id:'m4ammo',kind:'ammo',x:16.5,y:20.5,label:'Ammo'},
         {id:'i4a',kind:'intel',x:14.5,y:3.5,label:'Waybill',title:'Armored train waybill',text:'"Car 2: rifles, 40. Car 3: dynamite, 6 cases. Deliver to field teams in Detroit, Milwaukee, Kansas City. To be discovered during raids." Signed with a single letter: V.'},
         {id:'i4b',kind:'intel',x:2.5,y:20.5,label:'Pay stub',title:'An informant\'s pay stub',text:'"Services rendered: one floor plan, one membership list. $300." The same amount Captain Rhodes pays the Black Berets each week. Otis goes very quiet when he reads it.'}],
  reinforce:{x:14.5,y:7.5,max:3},
  objectives:[
    {id:'gaunt',type:'capture',tag:'gaunt',tile:'e',text:'Take Gaunt ALIVE and carry him to the truck (northwest)'},
    {id:'bridge',type:'destroy',x:23.5,y:12.5,text:'Blow the rail bridge',collapse:true},
    {id:'out',type:'extract',tile:'e',needs:['gaunt','bridge'],text:'Everyone to the truck'}
  ],
  zones:[{id:'rails',x:8,y:12.5,r:2.2},{id:'bridge',x:20,y:12.5,r:3},{id:'drums',x:15,y:17,r:4,who:'ghost'}],
  decor:[{k:'sign',x:13,y:6,text:'HALBERD FREIGHT'}],
  dialogue:{
    start:[{who:'overlord',text:'Somebody in our chapter is selling us out. The man buying is in that yard. I want him alive, and I want that bridge in the river.'},
           {who:'hawk',text:'Alive. Understood.'},{who:'sparks',text:'And the bridge? Also understood. Very understood.'}],
    zone_rails:[{who:'hawk',text:'Rails. That locomotive doesn\'t stop for anybody. Cross behind it.'}],
    zone_bridge:[{who:'sparks',text:'Bridge is guarded both ends. The supervisor on the south side reads faces.'}],
    zone_drums:[{who:'ghost',text:'Drums by the tower. One round and that tower has a very bad night.'}],
    obj_gaunt:[{who:'hawk',text:'Got him. He\'s light. Fear does that.'},{who:'overlord',text:'Good. He\'s going to tell us everything.'}],
    obj_bridge:[{who:'sparks',text:'Bridge is in the river! That train ain\'t going nowhere.'}],
    alarm:[{who:'overlord',text:'Alarm! If they get Gaunt onto that train, we lose him. Stay on him!'}],
    caught:[{who:'hawk',text:'Lord have mercy. Watch the rails!'}],
    intel:[{who:'sparks',text:'…Three hundred dollars. That\'s what a man\'s friends cost.'}],
    extract:[{who:'overlord',text:'Truck\'s in the northwest corner. Bring Gaunt, and bring yourselves.'}]
  },
  cam:[5,26], mapPos:[.335,.545]
},
{
  id:'det', arc:'I', theme:'city', crate:'container', no:'5', name:'Motor City', sub:'East Side, Detroit · 1969 · Night · Snow',
  debrief:'Three armored raid vans burn in the snow behind the old Hollis plant. Otis stands at the fence a long time, looking at the line where he used to work. Then the ledger: every van was bought for a city where the Party runs a breakfast program. And at the bottom, a name in New York: R. Sutter.',
  light:{dark:.62,tint:'20,20,45'}, snow:.5, par:720,
  brief:`<p>Otis's old plant on the East Side closed last spring. HALBERD leased the yard and is quietly building <b>armored raid vans</b>, steel-plated trucks meant to smash the doors of Party offices in a dozen cities.</p>
         <p>Destroy all <b>three vans</b>. OTIS has three charges, and SOL can set off the oil drums parked next to one of them. Take the <b>purchase ledger</b> from the office porch, then get back to the car in the west lot. The whole yard is ringed with <b>chain-link fence</b>: climb it where nobody is looking.</p>`,
  history:`Detroit's Black autoworkers organized too. In May 1968, workers at Chrysler's Dodge Main plant formed the <b>Dodge Revolutionary Union Movement</b> (DRUM). In June 1969 DRUM and similar groups at other plants came together as the <b>League of Revolutionary Black Workers</b>. The Detroit Panthers ran their own breakfast and community programs in the same neighborhoods.`,
  map:(()=>{const g=gridNew(40,32,'.');gridBox(g,0,0,39,31,'T');
    gridRect(g,1,1,7,10,'H');gridRect(g,1,13,7,17,'T');gridRect(g,1,19,8,24,',');gridRect(g,1,21,3,22,'e');
    gridRect(g,10,3,37,3,'f');gridRect(g,10,3,10,24,'f');gridRect(g,37,3,37,24,'f');gridRect(g,10,24,37,24,'f');
    gridRect(g,11,4,36,23,',');gridRect(g,22,24,23,24,'r');gridRect(g,22,19,23,23,'r');
    gridRect(g,24,5,35,11,'B');gridRect(g,11,5,16,8,'H');
    gridSet(g,[[15,15],[19,19],[29,16]],'P');gridSet(g,[[30,18],[31,18],[30,17]],'o');
    gridSet(g,[[18,12],[19,12],[13,19],[14,20],[33,20],[34,20],[25,14],[17,7],[34,14]],'c');
    gridSet(g,[[12,22],[35,13]],'W');gridSet(g,[[20,10],[27,20],[14,13],[33,22]],'L');
    gridSet(g,[[11,12],[11,13],[36,17],[36,18],[21,4],[22,4]],'g');
    gridRect(g,1,25,38,26,'r');gridRect(g,1,28,38,30,'T');gridRect(g,9,28,12,30,'H');gridRect(g,24,28,29,30,'H');
    gridSet(g,[[6,25],[15,26],[30,25],[35,26],[8,20]],'A');gridSet(g,[[9,18],[9,9]],'L');
    gridSet(g,[[8,12],[9,12],[8,11],[38,14],[38,15]],'g');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:4.5,y:20.5},{key:'ghost',x:5.5,y:20.5},{key:'sparks',x:5.5,y:23.5}],
  loadout:{ghost:{ammo:4,smoke:2},sparks:{noise:3,charges:3}},
  guards:[
    {tag:'gateW',post:[21.5,23.2],a1:.35*PI,a2:.7*PI},
    {tag:'gateE',type:'officer',name:'Supv. Mercer',post:[24.5,23.2],a1:.3*PI,a2:.65*PI},
    {tag:'yard',route:[[13.5,10.5],[21.5,10.5],[21.5,17.5],[13.5,17.5]],loop:true},
    {tag:'vanA',post:[16.5,16.5],a1:-.2*PI,a2:.3*PI},
    {tag:'vanC',route:[[27.5,14.5],[27.5,21.5],[34.5,21.5]]},
    {tag:'plant',post:[29.5,12.5],a1:.3*PI,a2:.8*PI},
    {tag:'office',post:[17.5,9.5],a1:.6*PI,a2:1.1*PI},
    {tag:'twrW',type:'tower',post:[12.5,22.5],a1:1.55*PI,a2:1.95*PI},
    {tag:'twrE',type:'tower',post:[35.5,13.5],a1:.6*PI,a2:1.1*PI},
    {tag:'dog',type:'dog',route:[[9.5,2.5],[38.5,2.5],[38.5,24.5]]},
    {tag:'street',route:[[37.5,27.5],[9.5,27.5]]},
    {tag:'north',route:[[11.5,2.5],[33.5,2.5]]}
  ],
  reinforce:{x:30.5,y:13.5,max:3,dog:true},
  objectives:[
    {id:'van1',type:'destroy',x:15.5,y:15.5,look:'van',text:'Destroy armored van #1 (west yard)'},
    {id:'van2',type:'destroy',x:19.5,y:19.5,look:'van',text:'Destroy armored van #2 (by the gate road)'},
    {id:'van3',type:'destroy',x:29.5,y:16.5,look:'van',text:'Destroy armored van #3 (next to the oil drums)'},
    {id:'ledger',type:'pickup',item:'ledger',text:'Take the purchase ledger (office porch)'},
    {id:'out',type:'extract',tile:'e',needs:['van1','van2','van3','ledger'],text:'Back to the car in the west lot'}
  ],
  items:[{id:'ledger',x:13.5,y:9.5,kind:'codes',label:'Ledger'},{id:'detmed',kind:'medkit',x:2.5,y:12.5,label:'First aid'},{id:'detammo',kind:'ammo',x:38.5,y:20.5,label:'Ammo'},
         {id:'idA',kind:'intel',x:12.5,y:4.5,label:'Blueprint',title:'Raid van blueprint',text:'"Ram plate rated for steel doors. Gun ports both sides. Paint: plain white, no markings." In the margin: "Deliver to 12 cities by March."'},
         {id:'idB',kind:'intel',x:36.5,y:27.5,label:'Pay envelope',title:'Otis\'s last pay envelope',text:'Found taped inside the guard shack: a 1967 Hollis Motors pay envelope with "O. FREEMAN" on it. Otis folds it into his pocket without a word.'}],
  zones:[{id:'fence',x:9.5,y:12,r:2.2},{id:'drums',x:29,y:18,r:6,who:'ghost'},{id:'gate',x:22.5,y:25,r:3}],
  decor:[{k:'sign',x:29,y:11,text:'HOLLIS MOTORS'},{k:'sign',x:4,y:10,text:'FREE BREAKFAST · DETROIT'},{k:'sign',x:26,y:30,text:'DRUM · UNITY NOW'}],
  dialogue:{
    start:[{who:'sparks',text:'I used to punch in right there. Gate 3. Eleven years.'},
           {who:'overlord',text:'I\'m sorry, Otis. Three vans. Burn them, and bring me that ledger.'},
           {who:'sparks',text:'Three charges, three vans. Mama Freeman didn\'t raise a man who can\'t count.'}],
    zone_fence:[{who:'hawk',text:'Fence runs the whole way round. We climb where the tower isn\'t looking.'}],
    zone_drums:[{who:'ghost',text:'Oil drums right next to that van. One round, cher.'}],
    zone_gate:[{who:'ghost',text:'Supervisor on the gate. He reads faces. Don\'t give him one.'}],
    obj_van1:[{who:'sparks',text:'That\'s one! Sorry, Hollis Motors. No refunds.'}],
    obj_van3:[{who:'ghost',text:'Two birds, one bullet.'}],
    obj_ledger:[{who:'overlord',text:'Twelve cities. Every one of them has a breakfast program. Get out of there.'}],
    intel:[{who:'sparks',text:'…Give me a second, y\'all.'}],
    extract:[{who:'overlord',text:'The car is in the west lot. Snow\'s getting heavier. Go.'}]
  },
  cam:[6,20], mapPos:[.375,.425]
},
{
  id:'m5', arc:'II', theme:'city', no:'6', name:'Lenox Avenue', sub:'Harlem, New York · 1970 · Night',
  debrief:'The press is scrap, Sutter is finished, and the fake evidence file is on its way to the defense lawyers. Velvet tears up her HALBERD badge on the subway platform and drops it in the trash. "I hated that hat," she says.',
  light:{dark:.55,tint:'40,15,50'}, par:900,
  brief:`<p>HALBERD's New York station hides in an old bus garage off <b>Lenox Avenue</b>. Its chief, <b>Royce Sutter</b>, is printing fake evidence (staged photos of dynamite, forged confessions) to put thirteen Harlem Panthers in prison.</p>
         <p>Meet <b>VELVET</b>, a nightclub singer who has worked inside the garage as a HALBERD clerk for a month. <b>Riflemen ignore her. Supervisors within 4 tiles and dogs see right through her</b>, and so does any guard who sees her sedate someone. She can <b>Distract</b> a guard (he turns his back on everything) and <b>Sedate</b> one silently. If her cover is blown, she can take a uniform from any body.</p>
         <p>Take the evidence file, destroy the printing press, neutralize Sutter, and reach the subway entrance in the northeast.</p>`,
  history:`In April 1969, police arrested 21 members of the Harlem-based New York Panthers, the <b>Panther 21</b>, on conspiracy charges. The trial became the longest and costliest in New York State history up to that point. In May 1971, after testimony showed that undercover police agents had played key roles in the alleged plot, the jury acquitted all thirteen defendants on every charge.`,
  map:(()=>{const g=gridNew(46,40,'.');
    gridBox(g,0,0,45,39,'T');
    gridRect(g,1,1,9,14,'T');gridRect(g,1,21,9,29,'T');gridRect(g,1,16,9,17,'r');
    gridRect(g,10,1,36,2,'T');gridRect(g,40,7,44,30,'T');gridRect(g,28,34,44,38,'T');gridRect(g,10,33,22,35,'T');
    gridRect(g,12,6,38,7,'.');gridRect(g,12,31,38,32,'.');gridRect(g,12,6,13,32,'.');gridRect(g,37,6,38,32,'.');
    gridBox(g,14,8,36,30,'#');gridRect(g,15,9,35,29,',');
    gridRect(g,24,30,25,30,'r');g[18][14]=',';
    gridRect(g,24,31,25,37,'r');gridRect(g,4,37,25,37,'r');gridRect(g,37,3,44,4,'r');gridRect(g,38,4,38,6,'r');
    gridRect(g,40,1,44,3,'.');gridRect(g,41,1,43,2,'e');
    gridRect(g,3,32,9,36,'.');
    gridRect(g,17,10,23,14,'B');gridRect(g,28,10,33,13,'B');gridRect(g,16,23,21,26,'H');
    gridRect(g,27,18,31,22,'k');g[20][29]='M';
    gridSet(g,[[31,24],[32,24],[27,25]],'o');
    gridSet(g,[[15,9],[35,29]],'W');
    gridSet(g,[[18,17],[26,16],[33,17],[24,28],[19,28]],'L');
    gridSet(g,[[25,12],[26,12],[22,20],[33,26],[34,26]],'c');
    gridSet(g,[[11,17],[11,18],[12,19],[10,18],[16,36],[17,36],[39,15],[39,16],[22,5],[23,5]],'g');
    gridSet(g,[[11,8],[11,26],[39,10],[39,27],[27,36],[6,32],[9,36]],'A');
    gridSet(g,[[10,5],[30,5],[10,31],[20,36],[39,20]],'L');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:5.5,y:33.5},{key:'ghost',x:6.5,y:33.5},{key:'veil',x:5.5,y:34.5},{key:'sparks',x:6.5,y:34.5}],
  loadout:{ghost:{ammo:4,smoke:2},sparks:{noise:3,charges:1},veil:{sedate:3,disguised:true}},
  guards:[
    {tag:'chief',type:'general',name:'Royce Sutter',route:[[20.5,16.5],[27.5,16.5],[26.5,23.5],[22.5,23.5]],loop:true,waits:[5,2,4,2]},
    {tag:'gate1',post:[23.5,31.5],a1:.3*PI,a2:.7*PI},
    {tag:'gate2',type:'officer',name:'Supv. Kessler',post:[26.5,31.5],a1:.3*PI,a2:.7*PI},
    {tag:'twrNW',type:'tower',post:[15.5,9.5],a1:.05*PI,a2:.45*PI},
    {tag:'twrSE',type:'tower',post:[35.5,29.5],a1:1.05*PI,a2:1.45*PI},
    {tag:'hq',post:[19.5,15.5],a1:-.25*PI,a2:.3*PI},
    {tag:'pad1',route:[[26.5,17.5],[32.5,17.5],[32.5,22.5]]},
    {tag:'pad2',post:[28.5,23.5],a1:1.35*PI,a2:1.65*PI},
    {tag:'yard',route:[[16.5,20.5],[16.5,28.5],[22.5,28.5]]},
    {tag:'barr',post:[30.5,14.5],a1:.3*PI,a2:.7*PI},
    {tag:'postern',post:[15.5,18.5],a1:.85*PI,a2:1.15*PI},
    {tag:'dog1',type:'dog',route:[[12.5,6.5],[37.5,6.5],[37.5,31.5],[12.5,31.5]],loop:true},
    {tag:'outer',route:[[37.5,31.5],[12.5,31.5],[12.5,6.5],[37.5,6.5]],loop:true}
  ],
  items:[{id:'files',x:16.5,y:12.5,kind:'codes',label:'Evidence file'},{id:'m5med',kind:'medkit',x:8.5,y:30.5,label:'First aid'},{id:'m5ammo',kind:'ammo',x:39.5,y:24.5,label:'Ammo'},
         {id:'i5a',kind:'intel',x:18.5,y:27.5,label:'Photo proofs',title:'Staged photo proofs',text:'Six photographs of "Panther dynamite" on a kitchen table. In every one, the same HALBERD wristwatch is visible at the edge of the frame.'},
         {id:'i5b',kind:'intel',x:39.5,y:16.5,label:'Letter',title:'A letter to Sutter',text:'"The Harlem case must hold until the verdict. If it falls apart, CROSSWIRE falls with it. Vale is in Algiers. He wants the Rhodes girl." The next page is missing.'}],
  reinforce:{x:30.5,y:14.5,max:3,dog:true},
  objectives:[
    {id:'files',type:'pickup',item:'files',text:'Take the evidence file (west side of the office)'},
    {id:'press',type:'destroy',x:29.5,y:20.5,text:'Destroy the printing press',wreck:true},
    {id:'chief',type:'kill',tag:'chief',text:'Neutralize Royce Sutter'},
    {id:'out',type:'extract',tile:'e',needs:['files','press','chief'],text:'Reach the subway entrance (northeast)'}
  ],
  zones:[{id:'postern',x:12.5,y:18.5,r:3},{id:'gate',x:24.5,y:33,r:3.5},{id:'inside',x:22,y:20,r:4}],
  onDone:{press:(W)=>{W.raiseAlarm(29.5,20.5,45,true);}},
  decor:[{k:'sign',x:24,y:30,text:'HALBERD TRANSIT'},{k:'sign',x:42,y:3,text:'SUBWAY'},{k:'sign',x:18,y:34,text:'BLUE LANTERN LOUNGE'},{k:'sign',x:6,y:29,text:'PEOPLE\'S CLINIC'}],
  dialogue:{
    start:[{who:'overlord',text:'Lenox Avenue. Thirteen of our people are on trial because of what\'s printed in that garage. End it.'},
           {who:'veil',text:'Evening, sugar. I\'ve been filing their paperwork for a month. The coffee is a crime of its own.'},
           {who:'veil',text:'The riflemen think I\'m one of them. Keep the supervisors and the dogs away from me.'},
           {who:'sparks',text:'Velvet Moreau? From the Blue Lantern? I got all your records!'},{who:'veil',text:'Then you know I don\'t miss a note, honey.'}],
    zone_postern:[{who:'veil',text:'Side door on the west wall, one guard. Let me chat him up, and someone slips past while he\'s busy.'}],
    zone_gate:[{who:'veil',text:'Kessler is on the main gate. He knows every face in that building. I\'m not walking past him.'}],
    zone_inside:[{who:'hawk',text:'We\'re inside. Quiet now.'}],
    blown:[{who:'veil',text:'Well. That\'s my cover gone. Find me a uniform my size.'}],
    obj_files:[{who:'veil',text:'The evidence file. Every lie, with receipts.'},{who:'overlord',text:'The defense lawyers are going to frame that.'}],
    obj_press:[{who:'sparks',text:'Stop the presses! …I always wanted to say that.'}],
    obj_chief:[{who:'hawk',text:'Sutter\'s down.'},{who:'overlord',text:'Then the New York station is finished. Get out.'}],
    alarm:[{who:'overlord',text:'Alarm! Go to ground and let it cool down.'}],
    intel:[{who:'veil',text:'Algiers? The Rhodes girl? …Captain, you\'d better hear this.'}],
    lowhp:[{who:'veil',text:'Someone\'s bleeding on my good coat. Find cover!'}],
    extract:[{who:'overlord',text:'Subway entrance, northeast corner. Our people are holding the last train.'}]
  },
  cam:[6,32], mapPos:[.43,.45]
},
{
  id:'m6', arc:'II', theme:'city', crate:'container', ship:'GRAVESEND', no:'7', name:'Red Hook Docks', sub:'Brooklyn waterfront · 1970 · Night · Rain',
  debrief:'The Gravesend settles on the bottom of the channel with HALBERD\'s guns inside. A dockworker named Mr. Lewis pulls the crew into his truck without asking questions. "I read your paper," he says. "Saw your breakfast program on the news." Next stop: Algiers.',
  light:{dark:.7,tint:'10,20,35'}, rain:.8, weather:'storm', par:780,
  brief:`<p>Sutter's letter pointed to Red Hook. HALBERD's freighter <b>Gravesend</b> is loading crates of guns and dynamite meant to be "found" in Party offices during coordinated raids. Our new diver, <b>TIDE</b>, can swim the channel where nobody is watching.</p>
         <p>Sink the freighter with a <b>limpet mine</b>, destroy the fuel depot (SOL can set the drums off from range), and get everyone to the van in the northeast.</p>
         <p><b>Storm:</b> rain sweeps through every 20 to 30 seconds and cuts how far guards can see. <b>Dogs</b> smell anyone close by, hedges or not.</p>`,
  history:`Party members sold <b>The Black Panther</b> newspaper on street corners across the country. Under Minister of Culture <b>Emory Douglas</b>, its bold graphic art became famous, and by 1970 the paper sold about 139,000 copies a week. Rank-and-file members, many of them women, ran most of the Party's daily work and its community programs.`,
  map:(()=>{const g=gridNew(44,34,'.');
    gridRect(g,0,0,43,0,'T');gridRect(g,0,0,0,33,'T');gridRect(g,43,0,43,33,'T');gridRect(g,0,33,43,33,'T');
    for(let y=1;y<=11;y++)for(let x=1;x<=42;x++)if(hash(x,y,31)<.16)g[y][x]='c';
    for(let y=27;y<=32;y++)for(let x=1;x<=42;x++)if(hash(x,y,32)<.22)g[y][x]=hash(x,y,33)<.3?'A':'c';
    gridRect(g,0,13,43,20,'~');
    gridRect(g,1,7,6,11,'.');gridRect(g,1,12,42,12,'.');gridRect(g,1,21,42,21,'.');
    gridRect(g,6,10,29,10,'r');gridRect(g,30,5,31,12,'r');gridRect(g,30,5,41,5,'r');
    gridRect(g,36,2,42,4,'.');gridRect(g,39,2,42,3,'e');
    gridRect(g,16,3,21,8,'.');gridRect(g,17,4,20,6,'H');gridSet(g,[[22,11]],'W');
    gridRect(g,30,13,31,20,'D');
    gridRect(g,2,22,42,26,',');gridRect(g,2,23,42,23,'r');gridRect(g,30,21,31,22,'r');
    gridRect(g,8,21,17,21,'D');gridRect(g,11,20,14,20,'U');gridSet(g,[[6,22]],'W');
    gridRect(g,30,26,37,30,',');gridRect(g,32,27,34,28,'o');
    gridRect(g,36,24,41,26,'B');gridRect(g,18,25,22,27,'H');
    gridSet(g,[[10,22],[16,22],[29,22],[33,25],[24,24]],'L');
    gridSet(g,[[19,22],[20,22],[26,24],[27,24],[35,29]],'c');
    gridSet(g,[[3,24],[4,24],[25,26],[26,26],[14,25],[15,25],[28,11],[27,11],[12,11],[13,11],[38,10],[39,10],[24,4],[25,4]],'g');
    gridRect(g,30,24,31,25,'r');
    return gridRows(g);})(),
  squad:[{key:'drift',x:3.5,y:9.5},{key:'ghost',x:4.5,y:9.5},{key:'sparks',x:3.5,y:10.5},{key:'hawk',x:4.5,y:10.5}],
  loadout:{drift:{ammo:3,charges:2},ghost:{ammo:4,smoke:2},sparks:{noise:3,charges:1}},
  guards:[
    {tag:'north',route:[[8.5,10.5],[26.5,10.5]]},
    {tag:'battery',type:'tower',post:[22.5,11.5],a1:.3*PI,a2:.8*PI},
    {tag:'hut',post:[18.5,7.5],a1:.3*PI,a2:.7*PI},
    {tag:'bridgeN',post:[29.5,11.5],a1:1.3*PI,a2:1.7*PI},
    {tag:'bridgeS',post:[32.5,21.5],a1:1.35*PI,a2:1.65*PI},
    {tag:'pier',route:[[8.5,21.5],[17.5,21.5]]},
    {tag:'pierTower',type:'tower',post:[6.5,22.5],a1:1.6*PI,a2:2.1*PI},
    {tag:'dog',type:'dog',route:[[4.5,23.5],[41.5,23.5]]},
    {tag:'handler',route:[[41.5,22.5],[4.5,22.5]]},
    {tag:'depot',post:[31.5,28.5],a1:.9*PI,a2:1.3*PI},
    {tag:'barracks',post:[35.5,27.5],a1:.2*PI,a2:.7*PI},
    {tag:'yard',route:[[18.5,24.5],[28.5,25.5]]},
    {tag:'boat',type:'boat',route:[[2.5,15.5],[27.5,17.5],[14.5,14.5]],loop:true}
  ],
  items:[{id:'m6med',kind:'medkit',x:2.5,y:22.5,label:'First aid'},{id:'m6ammo',kind:'ammo',x:27.5,y:10.5,label:'Ammo'},
         {id:'i6a',kind:'intel',x:19.5,y:7.5,label:'Manifest',title:'Gravesend cargo manifest',text:'"Crates 1–9: rifles. Crates 10–12: dynamite, stamped with a Party office address. Unload during raids, photograph, notify press." Every address is a breakfast program site.'},
         {id:'i6b',kind:'intel',x:38.5,y:28.5,label:'Ticket',title:'Air ticket',text:'New York to Paris to Algiers, one way, first class. Passenger: C. VALE. Attached note: "Take the doctor before the embassy opens."'}],
  reinforce:{x:36.5,y:27.5,max:3,dog:true},
  objectives:[
    {id:'sub',type:'destroy',x:12.5,y:20.5,text:'Sink the freighter Gravesend (limpet mine)',wreck:true},
    {id:'depot',type:'destroy',x:33.5,y:27.5,text:'Destroy the fuel depot'},
    {id:'out',type:'extract',tile:'e',needs:['sub','depot'],text:'Everyone to the van (northeast)'}
  ],
  zones:[{id:'water',x:6,y:14,r:2.5,who:'drift'},{id:'bridge',x:30.5,y:12,r:3},{id:'depotz',x:33,y:27,r:7,who:'ghost'}],
  decor:[{k:'sign',x:38,y:24,text:'HALBERD SHIPPING'},{k:'sign',x:19,y:6,text:'DOCKWORKERS LOCAL'}],
  dialogue:{
    start:[{who:'overlord',text:'Red Hook. That freighter is loaded with guns they plan to "find" in our offices. Sink it.'},
           {who:'drift',text:'Isaiah Grant. Call me Tide. My granddaddy fished the Sea Islands. Water and me, we go back.'},
           {who:'sparks',text:'Man, it\'s pouring. My shoes are crying.'},{who:'drift',text:'Then take them off and swim with me.'}],
    zone_water:[{who:'drift',text:'Guards barely see a head in the water. The searchlights are another story.'}],
    zone_bridge:[{who:'ghost',text:'Pier\'s watched from both ends. Somebody\'s going swimming.'}],
    zone_depotz:[{who:'ghost',text:'Fuel drums in range. Say the word and the whole depot goes up.'}],
    gust:[{who:'drift',text:'Rain\'s here. They can\'t see past their own hats. Go!'}],
    alarm:[{who:'overlord',text:'Alarm! Get under cover until it passes.'}],
    body:[{who:'drift',text:'Tip: drop a body in the water and it\'s gone.'}],
    obj_sub:[{who:'drift',text:'The Gravesend is going down. Tide always wins.'},{who:'overlord',text:'Every one of those guns is on the bottom of the channel now. Beautiful.'}],
    obj_depot:[{who:'ghost',text:'Depot\'s gone. That\'ll light up Brooklyn.'}],
    intel:[{who:'overlord',text:'Algiers… Vale is going after the embassy. And my daughter works at the embassy clinic.'}],
    extract:[{who:'overlord',text:'Van\'s in the northeast. Everyone aboard. We have a plane to catch.'}]
  },
  cam:[5,9], mapPos:[.47,.535]
},
{
  id:'cas', arc:'II', theme:'algiers', no:'8', name:'The Casbah', sub:'Old city, Algiers · 1970 · Night',
  debrief:'The line is tapped, and the plans are in hand: Nia is in the cell block on the east side of the old fort, under the dome. Velvet hums a song from the Blue Lantern all the way back to the embassy. Tomorrow night, the fort.',
  light:{dark:.52,tint:'30,15,50'}, par:780,
  brief:`<p>HALBERD has a safehouse deep in the <b>Casbah</b>, the old city of Algiers: a maze of whitewashed stairways where a stranger gets lost in two turns. Somewhere in there are the <b>plans of the fort</b> where Nia is held, and the <b>phone line</b> Vale uses to call his men.</p>
         <p><b>Tap the phone line</b> at the junction box (hold for 3 seconds), take the <b>fort plans</b> from the safehouse courtyard in the northeast, and reach the embassy garden gate in the northwest. VELVET is in disguise. TIDE can swim up the harbor from the south. HALBERD's men here wear plain clothes, but the supervisors still know every face.</p>`,
  history:`In July 1969, Algiers hosted the first <b>Pan-African Cultural Festival</b>, a gathering of artists and liberation movements from across Africa and the diaspora. Members of the Black Panther Party attended, and the Party's newspaper ran photographs of Panthers in the Casbah. A year later, the Party opened its International Section in the city.`,
  map:(()=>{const g=gridNew(40,34,'H');
    for(const[x0,y0,x1,y1]of[[1,6,38,6],[1,13,38,14],[1,21,38,21],[1,27,38,29],[5,1,5,28],[19,1,20,28],[11,6,11,21],[28,1,29,28],[34,13,34,28],[1,1,4,4],[24,6,24,13],[15,21,15,27]])gridRect(g,x0,y0,x1,y1,'.');
    gridRect(g,13,8,17,11,'.');gridRect(g,22,16,26,19,'.');gridRect(g,30,2,36,5,'.');gridRect(g,6,16,10,19,'.');
    gridRect(g,0,0,39,0,'#');gridRect(g,0,0,0,33,'#');gridRect(g,39,0,39,33,'#');
    gridRect(g,0,30,39,33,'~');gridRect(g,8,30,12,31,'D');gridRect(g,1,1,3,2,'e');
    gridRect(g,1,28,38,28,'r');
    gridSet(g,[[15,9],[8,17],[2,3]],'T');gridSet(g,[[23,17],[25,18],[24,17]],'c');gridSet(g,[[31,4],[35,2]],'c');
    gridSet(g,[[13,11],[17,8],[26,19],[9,19],[36,5],[4,4],[30,13],[2,13]],'g');
    gridSet(g,[[24,10]],'P');gridSet(g,[[20,15],[13,8],[29,24],[20,3],[23,16]],'L');
    gridRect(g,24,14,24,15,'.');gridRect(g,21,17,21,17,'.');gridSet(g,[[12,9],[16,12]],'.');gridSet(g,[[17,14]],'W');
    gridSet(g,[[6,28],[22,28],[31,28]],'A');
    return gridRows(g);})(),
  squad:[{key:'veil',x:36.5,y:27.5},{key:'ghost',x:37.5,y:27.5},{key:'drift',x:36.5,y:31.5}],
  loadout:{ghost:{ammo:4,smoke:2},veil:{sedate:3,disguised:true},drift:{ammo:3,charges:0}},
  guards:[
    {tag:'box',post:[24.5,12.5],a1:-.1*PI,a2:.4*PI},
    {tag:'safeO',type:'officer',name:'Supv. Laurent',post:[32.5,5.5],a1:.4*PI,a2:.9*PI},
    {tag:'safe',route:[[30.5,2.5],[36.5,2.5]]},
    {tag:'stair',route:[[19.5,2.5],[19.5,20.5]]},
    {tag:'alley6',route:[[6.5,6.5],[27.5,6.5]]},
    {tag:'alley13',route:[[2.5,13.5],[33.5,13.5]]},
    {tag:'market',route:[[22.5,16.5],[26.5,16.5],[26.5,19.5],[22.5,19.5]],loop:true},
    {tag:'alley21',route:[[37.5,21.5],[12.5,21.5]]},
    {tag:'lookout',type:'tower',post:[17.5,14.5],a1:.1*PI,a2:.6*PI},
    {tag:'west',route:[[5.5,2.5],[5.5,26.5]]},
    {tag:'garden',post:[4.5,6.5],a1:1.2*PI,a2:1.6*PI},
    {tag:'quay',route:[[6.5,27.5],[30.5,27.5]]},
    {tag:'dog',type:'dog',route:[[28.5,7.5],[28.5,26.5]]},
    {tag:'boat',type:'boat',route:[[3.5,32.5],[37.5,32.5]]}
  ],
  reinforce:{x:33.5,y:3.5,max:2},
  objectives:[
    {id:'tap',type:'interact',x:24.5,y:10.5,dur:3,verb:'Tap the line',text:'Tap HALBERD\'s phone line at the junction box'},
    {id:'plans',type:'pickup',item:'plans',text:'Take the fort plans (safehouse courtyard, northeast)'},
    {id:'out',type:'extract',tile:'e',needs:['tap','plans'],text:'Reach the embassy garden gate (northwest)'}
  ],
  items:[{id:'plans',x:34.5,y:3.5,kind:'codes',label:'Fort plans'},{id:'casmed',kind:'medkit',x:8.5,y:16.5,label:'First aid'},{id:'casammo',kind:'ammo',x:25.5,y:17.5,label:'Ammo'},
         {id:'icA',kind:'intel',x:14.5,y:10.5,label:'Postcard',title:'A postcard home',text:'A HALBERD man\'s unsent postcard: "Algiers is beautiful. The locals smile at us. I don\'t think they know who we are. Or maybe they do."'},
         {id:'icB',kind:'intel',x:1.5,y:13.5,label:'Festival poster',title:'A festival poster, 1969',text:'A faded poster from last summer\'s Pan-African Cultural Festival, still pasted to a wall. Someone has added a small hand-drawn panther in the corner.'}],
  zones:[{id:'maze',x:19.5,y:14,r:4},{id:'harbor',x:20,y:30,r:4,who:'drift'},{id:'safe',x:32,y:6,r:3}],
  decor:[{k:'sign',x:3,y:0,text:'EMBASSY'},{k:'sign',x:24,y:15,text:'SOUK'},{k:'sign',x:12,y:26,text:'CAFÉ EL DJAZAÏR'}],
  dialogue:{
    start:[{who:'veil',text:'The Casbah, darlings. Every alley turns twice and every door has an aunt behind it.'},
           {who:'drift',text:'I\'ll come up from the harbor. Nobody watches the water at night.'},
           {who:'overlord',text:'Find out where they\'re keeping my daughter. Quietly. We are guests in this city.'}],
    zone_maze:[{who:'ghost',text:'Lookout on the roof over the stairs. He sees down every alley that crosses.'}],
    zone_harbor:[{who:'drift',text:'Patrol boat along the quay. I\'ll wait for its back.'}],
    zone_safe:[{who:'veil',text:'Laurent runs the safehouse. He has met me. I\'d rather he didn\'t again.'}],
    obj_tap:[{who:'overlord',text:'We\'re on the line. Vale is calling the fort every hour… Nia\'s alive. She\'s alive.'}],
    obj_plans:[{who:'veil',text:'Cell block, east side, under the dome. I could sing.'}],
    intel:[{who:'overlord',text:'Keep it. One day somebody should write all this down.'}],
    extract:[{who:'overlord',text:'The embassy garden gate is in the northwest. Come home.'}]
  },
  cam:[34,26], mapPos:[.85,.615]
},
{
  id:'m7', arc:'II', theme:'algiers', no:'9', name:'Embassy of the Revolution', sub:'Algiers, Algeria · 1970 · Night',
  debrief:'Nia Rhodes is free, and the first thing she says over the radio is "Hi, Mama." The Captain takes a long moment before she answers. Cyrus Vale is on a boat to a press conference he didn\'t plan, with his ledgers open on the table. Deacon hands back his last envelope. "Put it toward the clinic, Captain." The Black Berets aren\'t for hire anymore. All power to the people.',
  light:{dark:.55,tint:'30,15,45'}, par:960,
  brief:`<p>The Party has opened an <b>International Section</b> in Algiers, an embassy for a revolution. <b>Cyrus Vale</b>, the man behind HALBERD, has followed it here. His men have taken <b>Dr. Nia Rhodes</b>, a Party doctor at the embassy clinic and Captain Rhodes's daughter, and are holding her in an old Ottoman fort above the harbor.</p>
         <p><b>Cut the power</b> at the generator (hold <b>Sabotage</b> for 3 seconds), then <b>pick the cell lock</b> to free Nia. Once she's free she's yours to control: 2 HP, no weapon. <b>Take Vale ALIVE</b> (Knife with DEACON to subdue him, or sedate him with VELVET) and carry him to the car on the north road. Tide can swim the sea inlets on both sides of the fort.</p>`,
  history:`In September 1970, the Party opened its <b>International Section</b> in Algiers, in a villa the Algerian government provided. Algeria, newly independent after its own war of liberation, welcomed liberation movements from around the world, and the Section worked as an embassy for the Party. Kathleen Cleaver, the Party's communications secretary, called it an "embassy of the American revolution."`,
  map:(()=>{const g=gridNew(44,40,'.');gridBox(g,0,0,43,39,'X');
    for(let y=1;y<=38;y++)for(let x=1;x<=42;x++){if(x>=9&&x<=34&&y>=7&&y<=25)continue;const h=hash(x,y,61);if(h<.07)g[y][x]='X';else if(h<.15)g[y][x]='T';}
    gridRect(g,2,10,5,30,'~');gridRect(g,38,14,41,32,'~');
    gridRect(g,9,6,35,6,'.');gridRect(g,9,26,35,27,'.');gridRect(g,9,6,9,27,'.');gridRect(g,35,6,35,27,'.');
    gridBox(g,10,7,34,25,'#');gridRect(g,11,8,33,24,',');g[25][21]='r';g[25][22]='r';
    gridRect(g,21,26,22,35,'r');gridRect(g,18,34,25,37,'.');
    gridRect(g,36,2,41,5,'.');gridRect(g,38,2,40,3,'e');gridRect(g,35,4,35,6,'r');gridRect(g,36,4,37,4,'r');
    gridRect(g,18,11,20,13,'O');gridRect(g,24,9,30,12,'B');gridRect(g,12,16,16,19,'B');
    gridBox(g,26,17,30,21,'#');gridRect(g,27,18,29,20,'k');g[21][28]='Y';
    gridSet(g,[[13,10]],'P');gridSet(g,[[14,9]],'c');gridSet(g,[[11,8],[33,24]],'W');
    gridSet(g,[[15,14],[22,15],[31,15],[17,22],[25,22],[22,9],[12,23]],'L');
    gridSet(g,[[23,18],[24,18],[19,21],[32,9]],'c');
    gridSet(g,[[8,15],[8,16],[7,16],[36,20],[36,21],[20,30],[23,30],[24,30],[31,28]],'g');
    gridRect(g,14,35,17,37,'H');gridRect(g,26,35,29,37,'H');gridSet(g,[[25,33],[18,33]],'A');
    return gridRows(g);})(),
  squad:[{key:'hawk',x:20.5,y:35.5},{key:'ghost',x:21.5,y:35.5},{key:'veil',x:22.5,y:35.5},{key:'sparks',x:23.5,y:35.5},{key:'drift',x:21.5,y:36.5},{key:'wren',x:28.5,y:19.5,npc:true}],
  loadout:{ghost:{ammo:4,smoke:2},sparks:{noise:3,charges:1},veil:{sedate:3,disguised:true},drift:{ammo:3,charges:1}},
  guards:[
    {tag:'vale',type:'civ',name:'Cyrus Vale',vip:true,route:[[21.5,15.5],[32.5,14.5],[32.5,23.5],[23.5,23.5]],loop:true,waits:[6,3,6,3]},
    {tag:'twrNW',type:'tower',post:[11.5,8.5],a1:.05*PI,a2:.45*PI},
    {tag:'twrSE',type:'tower',post:[33.5,24.5],a1:1.05*PI,a2:1.45*PI},
    {tag:'gateW',post:[20.5,26.5],a1:.3*PI,a2:.7*PI},
    {tag:'gateE',type:'officer',name:'Supv. Dekker',post:[23.5,26.5],a1:.3*PI,a2:.7*PI},
    {tag:'yard',route:[[13.5,21.5],[24.5,21.5],[24.5,14.5],[13.5,14.5]],loop:true},
    {tag:'lab',route:[[24.5,13.5],[32.5,13.5]]},
    {tag:'cell',post:[28.5,22.5],a1:.3*PI,a2:.7*PI},
    {tag:'gen',post:[14.5,11.5],a1:.1*PI,a2:.6*PI},
    {tag:'barr',post:[17.5,17.5],a1:-.2*PI,a2:.2*PI},
    {tag:'dog',type:'dog',route:[[9.5,6.5],[35.5,6.5],[35.5,26.5],[9.5,26.5]],loop:true},
    {tag:'road',post:[22.5,30.5],a1:.85*PI,a2:1.15*PI},
    {tag:'car',post:[37.5,5.5],a1:.8*PI,a2:1.2*PI},
    {tag:'boat',type:'boat',route:[[3.5,12.5],[3.5,28.5]]}
  ],
  items:[{id:'m7med',kind:'medkit',x:31.5,y:28.5,label:'First aid'},{id:'m7med2',kind:'medkit',x:12.5,y:9.5,label:'First aid'},{id:'m7ammo',kind:'ammo',x:8.5,y:20.5,label:'Ammo'},
         {id:'i7a',kind:'intel',x:32.5,y:10.5,label:'Ledger',title:'Vale\'s ledger',text:'Every HALBERD contract since 1968: wiretaps in Los Angeles, the Terminal Island cargo, a church in Chicago, a garage in Harlem. Each line ends with the same client code: CROSSWIRE.'},
         {id:'i7b',kind:'intel',x:16.5,y:23.5,label:'Guard\'s notes',title:'A guard\'s notes',text:'"Day 3. The doctor patched up Pruitt\'s hand when nobody else would. Day 4. She taught the night shift a song about a train. Day 5. Pruitt requested a transfer home."'}],
  reinforce:{x:14.5,y:20.5,max:3,dog:true},
  objectives:[
    {id:'power',type:'interact',x:13.5,y:10.5,dur:3,verb:'Sabotage',effect:'power',text:'Cut the power at the generator'},
    {id:'rescue',type:'interact',x:28.5,y:21.5,dur:3,verb:'Pick lock',effect:'free',door:[28,21],text:'Pick the cell lock and free NIA'},
    {id:'vale',type:'capture',tag:'vale',tile:'e',text:'Take Cyrus Vale ALIVE and carry him to the car'},
    {id:'out',type:'extract',tile:'e',needs:['power','rescue','vale'],text:'Everyone, Nia included, to the car on the north road'}
  ],
  zones:[{id:'gate',x:21.5,y:29,r:3},{id:'cell',x:28.5,y:22.5,r:3},{id:'water',x:6,y:22,r:3,who:'drift'}],
  decor:[{k:'sign',x:16,y:37,text:'BLACK PANTHER PARTY · INTERNATIONAL SECTION'},{k:'sign',x:27,y:37,text:'CAFÉ DE LA CASBAH'}],
  dialogue:{
    start:[{who:'overlord',text:'This is the end of the line, Black Berets. Vale is in that fort, and so is my daughter.'},
           {who:'veil',text:'We\'ll bring her home, Captain. And we\'ll bring him to the newspapers, gift-wrapped.'},
           {who:'drift',text:'Sea on both sides of the wall. That\'s my road.'},
           {who:'sparks',text:'Captain? This one\'s on the house too.'}],
    zone_gate:[{who:'veil',text:'A supervisor on the gate. Supervisors read faces. Let\'s not give him mine.'}],
    zone_cell:[{who:'wren',text:'(through the door) Took your time! There\'s a guard right outside, by the way.'}],
    zone_water:[{who:'drift',text:'Patrol boat in the west inlet. I\'ll time it.'}],
    obj_power:[{who:'ghost',text:'Fort\'s dark. Only the stars now.'}],
    obj_rescue:[{who:'wren',text:'Oh, thank God. Hi! Who are you people? Never mind. Which way is out?'},{who:'overlord',text:'Nia. …Stay close to them, baby.'}],
    obj_vale:[{who:'hawk',text:'Got him. The Lord delivered.'},{who:'veil',text:'One Cyrus Vale, gift-wrapped.'},{who:'overlord',text:'…Hello, Mr. Vale. The newspapers are waiting.'}],
    alarm:[{who:'wren',text:'That\'s the alarm. They\'ll check my cell first!'}],
    intel:[{who:'overlord',text:'That ledger is worth more than this whole fort. Keep it safe.'}],
    lowhp:[{who:'hawk',text:'I\'m bleeding. Cover me.'}],
    extract:[{who:'overlord',text:'The car is on the north road. Bring everyone home. That includes Vale.'}]
  },
  cam:[21,33], mapPos:[.9,.53]
}];
