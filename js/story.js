'use strict';
/* ============================================================
   STORY — crew bios, chapter scenes, prologue, epilogue, and
   shared radio lines for new moves. All characters are fictional.
   Scene line: {who:'hawk'|...|'overlord'|null, text}. who:null = narration.
   ============================================================ */
const CREW_BIOS={
  hawk:{from:'Watts, Los Angeles',age:31,quote:'"The Lord sees in the dark. So should we."',
    bio:'A preacher\'s son who sang in the choir at Grant AME before the Army made him a Ranger. Two tours in Vietnam taught him to move without a sound. He came home in 1967 to a neighborhood that still burned from the 1965 uprising, and found that his medals didn\'t get him a job. He leads the Black Berets because somebody has to, and he prays before every mission.'},
  ghost:{from:'Tremé, New Orleans',age:28,quote:'"I don\'t miss, cher. I just wait."',
    bio:'Her father taught her to shoot ducks on Lake Pontchartrain. She outscored every man at a state rifle match in 1962, and the club wouldn\'t let her in the door. The Army took her as a weapons instructor and never let her near a battlefield, so she found her own. Patient, dry, and the best shot on two continents.'},
  sparks:{from:'Detroit',age:27,quote:'"Smooth like Motown, loud like the Fourth of July."',
    bio:'Grew up on the east side next to the Chrysler plant, fixing radios for a nickel. An Army combat engineer who can wire anything to blow, then a line worker at the plant who got fired for organizing. He talks about money constantly. He also gives most of his away to his mother, his sisters, and anybody else who asks.'},
  drift:{from:'St. Helena Island, South Carolina',age:34,quote:'"Tide come in, tide go out. Tide always wins."',
    bio:'Gullah Geechee, raised on the Sea Islands by a fisherman grandfather who taught him to read the water before he could read words. One of the very few Black divers in the Navy, he spent eight years salvaging wrecks before the service decided it didn\'t need him. He speaks slowly, swims fast, and never panics.'},
  veil:{from:'Harlem, New York',age:33,quote:'"Honey, the best disguise is a smile they think they deserve."',
    bio:'The headliner at the Blue Lantern Lounge on Lenox Avenue, with three records and a voice that stops conversations. During the war she carried messages in her sheet music for a resistance network in Paris. She has been filing paperwork inside HALBERD\'s Harlem office for a month, and nobody there has noticed she remembers everything.'},
  wren:{from:'Oakland',age:25,quote:'"I took an oath to heal people. Nobody said I had to be quiet about it."',
    bio:'Captain Rhodes\'s daughter, a medical school graduate who turned down a hospital job to run the Party\'s sickle cell screening clinic. In 1970 she volunteers at the clinic attached to the International Section in Algiers. Brave, stubborn, and very much her mother\'s child.'},
  overlord:{from:'West Oakland',age:48,quote:'"Survival pending revolution. Breakfast first."',
    bio:'Captain Ella Rhodes ran a church kitchen for twenty years before she ran a defense captaincy. She hires the Black Berets with money the Party can barely spare, because the people trying to destroy the breakfast programs are professionals, and she wants professionals of her own.'}
};

const PROLOGUE=[
  {who:null,text:'Oakland, California. Spring 1969.'},
  {who:null,text:'Every morning before school, in church basements across America, the Black Panther Party serves free breakfast to children. Grits, eggs, toast, milk. Thousands of kids eat because of it.'},
  {who:null,text:'Somebody wants it stopped. Kitchens burn. Volunteers\' phones click. Newspapers print stories about crimes nobody committed.'},
  {who:'overlord',text:'I know who they are. A private outfit called HALBERD. Ex-soldiers, ex-spies, paid by people who never sign their names.'},
  {who:'overlord',text:'We can\'t fight professionals with volunteers. So I\'m hiring professionals.'},
  {who:null,text:'In a pool hall on Seventh Street, three Vietnam veterans are waiting for a job offer.'},
  {who:'sparks',text:'Three hundred a week, each? Captain, for three hundred a week I\'ll guard the Pope\'s breakfast.'},
  {who:'ghost',text:'He means yes.'},
  {who:'hawk',text:'We\'re hired guns, Captain. We don\'t do speeches. We do the job.'},
  {who:'overlord',text:'Good. Because I don\'t have time for speeches either. Welcome to the Black Berets.'}
];

const SCENES={
  m0:{outro:[
    {who:'overlord',text:'You move well. All three of you.'},
    {who:'sparks',text:'So we\'re hired? For real? Do I get a beret?'},
    {who:'overlord',text:'You get a plane ticket. Los Angeles. HALBERD has set up shop across the street from our office.'},
    {who:'hawk',text:'What do they want with an office?'},
    {who:'overlord',text:'To hear everything we say, and twist it before the newspapers print it.'}]},
  m1:{intro:[
    {who:null,text:'Los Angeles. 41st Street and Central Avenue.'},
    {who:null,text:'Every phone call from the Party office passes through a mast in a fenced lot across the street. Breakfast volunteers. A grandmother asking about the clinic. A pastor offering his kitchen.'},
    {who:'ghost',text:'Fence on the Central Avenue side. I can see through it. They can too.'},
    {who:'hawk',text:'Then we stay low and we stay quiet. In and out.'},
    {who:'sparks',text:'Anybody else think it\'s funny we\'re sneaking around to stop people from sneaking around?'}],
   outro:[
    {who:null,text:'In the HALBERD trailer, a contract is pinned to the wall. PROJECT CROSSWIRE. Phase 1: listen. Phase 2: discredit. Phase 3: dismantle.'},
    {who:'overlord',text:'"Discredit." That\'s the next part. Watch the harbor. They\'re moving something by ship.'},
    {who:'ghost',text:'Whoever wrote that contract never signed it.'},
    {who:'hawk',text:'Somebody always signs eventually.'}]},
  m2:{intro:[
    {who:null,text:'Terminal Island, Los Angeles Harbor. Dawn.'},
    {who:'overlord',text:'A doctor in Pasadena donated a case of vaccines and testing kits to our free clinic. It never arrived.'},
    {who:'overlord',text:'HALBERD stole it. In three days the newspapers will say the Panthers stole it.'},
    {who:'sparks',text:'That is the dirtiest trick I\'ve ever heard. And I grew up with four sisters.'}],
   outro:[
    {who:null,text:'At the free clinic on Central Avenue, the line wraps around the block by nine o\'clock.'},
    {who:'sparks',text:'Captain… I saw a little girl get her shot. She didn\'t even cry. She asked the nurse if she could help.'},
    {who:'overlord',text:'That\'s what we\'re fighting for, Freeman.'},
    {who:'hawk',text:'Briggs had a train ticket to Chicago in his coat. And a church address, circled twice.'},
    {who:'overlord',text:'St. Columba\'s. Our Chicago chapter feeds two hundred children there every morning.'}]},
  m3:{intro:[
    {who:null,text:'South Side, Chicago. 5:52 AM. The rain off Lake Michigan hasn\'t stopped all night.'},
    {who:null,text:'In the basement of St. Columba\'s Chapel, volunteers are already cracking eggs. They don\'t know about the two firebombs HALBERD planted at midnight.'},
    {who:'overlord',text:'The Young Lords are watching the north corner for us. The Young Patriots are keeping the milk truck rolling. Different blocks, same enemy.'},
    {who:'sparks',text:'Captain. Don\'t pay us for this one.'},
    {who:'ghost',text:'…Otis Freeman, turning down money. Now I\'ve seen everything.'}],
   outro:[
    {who:null,text:'Seven o\'clock. The doors open. Two hundred children file in out of the rain.'},
    {who:'sparks',text:'(wearing an apron) Orange juice! Who wants orange juice? Little man, you want orange juice?'},
    {who:'hawk',text:'Look at him. The Lord works in mysterious ways.'},
    {who:'overlord',text:'Somebody in our own chapter told HALBERD about this church. There\'s an informant, and his handler meets him in the 47th Street rail yard.'},
    {who:'hawk',text:'Then we\'ll go and meet the handler.'}]},
  m4:{intro:[
    {who:null,text:'The 47th Street rail yard. Midnight.'},
    {who:'overlord',text:'I want the handler alive. A dead man can\'t tell us who signs the checks.'},
    {who:'ghost',text:'And the train?'},
    {who:'overlord',text:'Forty rifles and six cases of dynamite, bound for our offices in three states, to be "found" during raids. That bridge goes in the river.'},
    {who:'sparks',text:'Finally. A job description I understand.'}],
   outro:[
    {who:null,text:'In the back of the truck, Gaunt doesn\'t last ten minutes.'},
    {who:'gaunt',text:'You don\'t understand. Vale doesn\'t lose. He has vans being built in Detroit right now. Armored ones. For every city you\'re in.'},
    {who:'overlord',text:'HALBERD belongs to a man named Cyrus Vale. Vale answers to CROSSWIRE. And his vans are being built in Detroit.'},
    {who:'sparks',text:'Detroit? …Which plant?'},{who:'gaunt',text:'Hollis Motors. East Side.'},
    {who:'sparks',text:'That\'s my plant. That\'s my old plant.'},
    {who:'sparks',text:'Captain… the informant got paid three hundred dollars. That\'s what you pay us.'},
    {who:'overlord',text:'The difference, Freeman, is what you do with it.'},
    {who:'hawk',text:'Then keep this week\'s. Put it toward the clinic.'}]},
  det:{intro:[
    {who:null,text:'Detroit. East Side. Winter 1969.'},
    {who:null,text:'Hollis Motors laid off eleven hundred men last spring. Otis Freeman was one of them. Now the lights are on again in the yard, and the men inside aren\'t building cars.'},
    {who:'sparks',text:'My daddy worked that line. I worked that line. And they\'re using it to build machines to bust down doors on breakfast programs.'},
    {who:'hawk',text:'Then we take it back from them. One van at a time.'},
    {who:'ghost',text:'Snow tonight. Footsteps get quiet, cher. Use it.'}],
   outro:[
    {who:null,text:'Three columns of black smoke rise over the East Side. Across the street, a few men from the morning shift at the Dodge plant have come out to watch.'},
    {who:'sparks',text:'(waving) Evening, gentlemen! Union business!'},
    {who:'overlord',text:'The ledger has a name in New York: Royce Sutter. And thirteen of our people are on trial there on evidence he printed.'},
    {who:'veil',text:'(a new voice on the radio) Then you\'ll want someone on the inside, sugar. I\'ve been filing his paperwork for a month.'}]},
  m5:{intro:[
    {who:null,text:'Harlem, New York. Winter 1970.'},
    {who:null,text:'Thirteen Harlem Panthers face prison on charges built from photographs and confessions that were never real. The forgeries come out of an old bus garage on Lenox Avenue.'},
    {who:'veil',text:'(over the radio) Evening, sugar. I\'ve been filing HALBERD\'s paperwork for a month. The press is in the middle of the yard. Sutter sleeps in the office.'},
    {who:'sparks',text:'Is that… Velvet Moreau? From the Blue Lantern?'},
    {who:'veil',text:'Keep it down, honey. Autographs after the job.'}],
   outro:[
    {who:null,text:'On the A train platform, Velvet tears her HALBERD badge in half.'},
    {who:'veil',text:'That evidence file goes to the defense lawyers tonight. Every forged photo, every fake confession, with receipts.'},
    {who:'veil',text:'One more thing. Sutter got a letter. Vale has gone to Algiers. He wants "the Rhodes girl."'},
    {who:'overlord',text:'…My daughter is at the embassy clinic in Algiers.'},
    {who:'hawk',text:'Then that\'s where we\'re going, Captain. No charge.'}]},
  m6:{intro:[
    {who:null,text:'Red Hook, Brooklyn. A storm off the harbor.'},
    {who:'overlord',text:'Before we fly, there\'s a freighter. The Gravesend. Every crate on it is meant to be planted in a Party office.'},
    {who:'drift',text:'Isaiah Grant. Folks call me Tide. Captain says you need someone who\'s comfortable underwater.'},
    {who:'ghost',text:'Are you?'},
    {who:'drift',text:'My granddaddy put me in the water before I could walk. I\'m more comfortable down there than up here.'}],
   outro:[
    {who:null,text:'The Gravesend settles into the mud of Buttermilk Channel. A dockworker named Mr. Lewis drives the crew to the airport without asking a single question.'},
    {who:'drift',text:'Mr. Lewis said he reads the paper. Said his grandkids eat breakfast at a church in Bed-Stuy.'},
    {who:'veil',text:'Funny how many people turn out to be on our side, once you ask.'},
    {who:'overlord',text:'Next stop: Algiers.'}]},
  cas:{intro:[
    {who:null,text:'Algiers. The Casbah, the old city, climbing from the harbor in a thousand whitewashed steps.'},
    {who:null,text:'The International Section\'s villa sits on the hill above. Three nights ago, its clinic doctor, Nia Rhodes, didn\'t come home.'},
    {who:'overlord',text:'Vale has a safehouse in the Casbah and a phone line to wherever he\'s holding her. I need both.'},
    {who:'veil',text:'I spent the war in Paris passing notes in sheet music, darling. A few stairs won\'t scare me.'},
    {who:'drift',text:'And if the stairs do, there\'s always the sea.'}],
   outro:[
    {who:'overlord',text:'(listening to the tapped line) "…the doctor stays in the east cells until the boat on Friday." …She\'s alive.'},
    {who:'veil',text:'Tomorrow night, Captain. All of us. No charge.'},
    {who:'hawk',text:'We\'ve been ready since Chicago.'}]},
  m7:{intro:[
    {who:null,text:'Algiers, Algeria. Autumn 1970.'},
    {who:null,text:'In a villa above the harbor, the Black Panther Party has opened an International Section: an embassy for a revolution, welcomed by a country that won its own independence only eight years earlier.'},
    {who:null,text:'Three nights ago, HALBERD took Dr. Nia Rhodes from the embassy clinic. She is held in an old Ottoman fort above the sea, and Cyrus Vale himself is inside.'},
    {who:'overlord',text:'Black Berets. I\'m not your employer tonight. I\'m a mother.'},
    {who:'hawk',text:'We know, Captain. We\'ll bring her home. And we\'ll bring Vale to the newspapers.'}],
   outro:[
    {who:'wren',text:'Hi, Mama.'},
    {who:'overlord',text:'…Hi, baby. Are you hurt?'},
    {who:'wren',text:'I patched up half the night shift. They didn\'t even say thank you.'},
    {who:null,text:'Cyrus Vale is on a boat to a press conference he didn\'t plan, his ledgers open on the table: every wiretap, every theft, every forged photo, every contract signed CROSSWIRE.'},
    {who:'hawk',text:'Captain. About the money.'},
    {who:'overlord',text:'I know. You\'ve earned every dollar.'},
    {who:'hawk',text:'Keep it. Put it toward the clinic. The Black Berets aren\'t for hire anymore.'},
    {who:'sparks',text:'…Can I keep the beret, though?'}]}
};

const EPILOGUE={
  lines:[
    {who:null,text:'The Black Berets never existed. HALBERD and CROSSWIRE never existed.'},
    {who:null,text:'But the breakfasts did. So did the clinics, the free ambulances, the sickle cell tests, the newspaper, and the embassy in Algiers.'},
    {who:null,text:'And so did the government program that tried to destroy them.'}],
  history:`<p>In March 1971, a small group of activists broke into an FBI office in Media, Pennsylvania, and released the files they found. The documents revealed <b>COINTELPRO</b>, the FBI's secret program to watch, infiltrate and disrupt political groups, including the Black Panther Party.</p>
    <p>The revelations led to the Senate's <b>Church Committee</b>, whose 1976 report included a chapter on the FBI's covert plan to destroy the Black Panther Party.</p>
    <p>In May 1971, the jury in the Panther 21 trial acquitted all thirteen defendants. In 1972, Congress passed the National Sickle Cell Anemia Control Act after the Party's screening campaign drew national attention to the disease.</p>
    <p><b>All power to the people.</b></p>`
};

/* Shared radio lines for the new moves. Each entry is one exchange; the game
   picks one whose speakers are all in the current squad. */
const GLOBAL_LINES={
  choke:[[{who:'hawk',text:'Sleep tight. He\'ll wake up with a headache, not a funeral.'}],[{who:'overlord',text:'Knocked out, not killed. Good. Tie him up, or he\'ll wake up angry.'}],
         [{who:'veil',text:'Sweet dreams, sugar. Somebody tie him before he wakes.'}]],
  tie:[[{who:'hawk',text:'Tied and gagged. He\'s not going anywhere.'}],[{who:'sparks',text:'I learned this knot at summer camp. Also on a Chrysler line.'}],[{who:'ghost',text:'Trussed up like a Sunday chicken.'}]],
  wake:[[{who:'overlord',text:'One of the guards you knocked out just woke up! Tie them up next time!'}],[{who:'hawk',text:'He\'s awake! Should have tied him.'}]],
  stash:[[{who:'sparks',text:'In the dumpster. Garbage day is Thursday.'}],[{who:'hawk',text:'Out of sight. Let\'s keep moving.'}],[{who:'drift',text:'Tucked away. Nobody\'s going to look in there.'}]],
  overwatch:[[{who:'ghost',text:'I\'m on overwatch. Anybody looks at you funny, I\'ll handle it.'}],[{who:'ghost',text:'Watching your backs, cher. Move.'}]],
  streak3:[[{who:'overlord',text:'Three down without a sound. That\'s the Black Berets I hired.'}],[{who:'veil',text:'Now that\'s what I call a quiet night, honey.'}],[{who:'sparks',text:'Three in a row! Somebody\'s getting a raise!'}]],
  kill:[[{who:'hawk',text:'One down. Hide him before somebody trips over him.'}]],
  body:[[{who:'overlord',text:'They found a body! Get out of sight.'}]],
  alarm:[[{who:'overlord',text:'They\'re onto you! Break line of sight and let it cool down.'}]],
  calm:[[{who:'hawk',text:'They\'re settling down. Easy now.'}]]
};
GLOBAL_LINES.buddy=[[{who:'overlord',text:'One of them noticed his partner went quiet. He\'s coming to look. Stay out of sight.'}],[{who:'hawk',text:'They do radio checks. Somebody\'s missing a friend.'}]];
