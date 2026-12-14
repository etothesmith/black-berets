class_name Campaign
extends RefCounted
## Mission data. The level builder, objectives, briefing, radio and score all read from here.

static var current := 1
static var title_shown := false
static var chapter_seen := {}

const PROLOGUE := [
	["res://assets/ui/pro_street.jpg", "West Oakland, spring 1969. The war in Vietnam is still going. So is the one at home."],
	["res://assets/ui/pro_breakfast.jpg", "Every morning, the Black Panther Party feeds children before school. Free. In church basements, in storefronts, in anybody's kitchen."],
	["res://assets/ui/pro_sabotage.jpg", "Then the kitchens start burning. Presses print lies under the Party's name. Somebody is paying for all of it."],
	["res://assets/ui/pro_office.jpg", "Captain Ella Rhodes follows the money to a private army called HALBERD — and finds a click on every Party phone line."],
	["res://assets/ui/pro_poolhall.jpg", "She needs soldiers. In a pool hall on Seventh Street she finds three veterans who fight for pay. \"For now,\" says Deacon."],
]
const CHAPTERS := {
	1: [["res://assets/ui/ch_m1.jpg", "Los Angeles. The Party's office on Central Avenue has been bugged for months — from the print shop across the street."],
		["res://assets/ui/mission_m1.jpg", "CAPTAIN: \"You're contractors. I'm paying you to bring back tapes and neighbors, not bodies. Understood?\""]],
	2: [["res://assets/ui/ch_m2.jpg", "The tapes named a supervisor — Kline — and a freighter. Before dawn the crew rows a borrowed skiff into the Port of Los Angeles."],
		["res://assets/ui/mission_m2.jpg", "Otis: \"Medicine for a clinic. That's what we're stealing back? ...Huh. Feels different than I figured.\""]],
	4: [["res://assets/ui/ch_m4.jpg", "Chicago, near midnight. The crew sits in a borrowed Buick with the lights off, watching the 47th Street switch tower glow through the snow."],
		["res://assets/ui/mission_m4.jpg", "Deacon: \"Judas got thirty pieces. Let's go see what Gaunt pays.\""]],
	3: [["res://assets/ui/ch_m3.jpg", "Chicago. Days after the police raid that killed Fred Hampton, the South Side chapter still opens its kitchens at seven."],
		["res://assets/ui/mission_m3.jpg", "Otis counts the envelope, then slides it back across the table. \"Keep it, Captain. Buy the kids some eggs.\""]],
}

const MISSIONS := {
	1: {
		"title": "Central Avenue",
		"place": "Los Angeles  ·  December 8, 1969  ·  11:40 PM",
		"brief_bg": "res://assets/ui/mission_m1.jpg",
		"captain": "HALBERD's been taping our phones from Sutter Printing. Get the tapes, get our neighbors out. Arrests, not bodies.",
		"story": "HALBERD has been wiretapping the Party office from [b]Sutter Printing[/b], straight across the street. Last night they grabbed two neighbors who saw too much.",
		"goals": "Seize the tapes · Free Mrs. Harris and Mr. Booker · Arrest Sutter's crew · Bring everyone home",
		"pickup": "Seize the wiretap tapes (radio room)",
		"pickup_short": "Grab the tapes",
		"pickup_got": "Got the tapes. Every call we made since spring.",
		"pickup_score": "Wiretap tapes seized",
		"hostages": "Free Mrs. Harris and Mr. Booker",
		"exfil": "Get everyone back to the Party office",
		"reinf": "A HALBERD van screeches onto Central Ave!",
		"history": "[b]History file · The LA chapter and COINTELPRO.[/b] The Southern California chapter of the Black Panther Party opened its office at 4115 South Central Avenue in 1968. On December 8, 1969, police raided that office with a SWAT team; the members inside held out for hours and survived. The FBI's COINTELPRO program spied on the Party, planted informants and wiretapped its offices — exposed only in 1971, when activists broke into an FBI field office in Media, Pennsylvania and mailed the files to the press.",
	},
	2: {
		"title": "Terminal Island",
		"place": "Port of Los Angeles  ·  December 10, 1969  ·  5:50 AM",
		"brief_bg": "res://assets/ui/mission_m2.jpg",
		"captain": "Those tapes named a HALBERD supervisor — Kline. He stole the clinic's sickle cell test kits and he's shipping them out at sunrise. Bring the case home. Bring Kline in.",
		"story": "The wiretap tapes led to [b]Terminal Island[/b]. HALBERD supervisor [b]Kline[/b] hijacked a shipment of sickle cell test kits bound for the Party's free clinic, and he's loading them on a freighter at dawn. A patrol boat sweeps the docks with a searchlight.",
		"goals": "Recover the medicine case · Arrest Supervisor Kline · BONUS: blow the fuel dump (Otis) · Back to your skiff",
		"pickup": "Recover the medicine case (warehouse office)",
		"pickup_short": "Take the medicine case",
		"pickup_got": "Test kits. Hundreds of 'em. This is a whole neighborhood's worth.",
		"pickup_score": "Medicine case recovered",
		"vip": "Neutralize Supervisor Kline — alive",
		"bonus": "BONUS: blow the fuel dump",
		"exfil": "Back to the skiff at the seawall",
		"reinf": "A HALBERD truck roars through the harbor gate!",
		"history": "[b]History file · Free clinics and sickle cell.[/b] The Party ran free People's Free Medical Clinics in more than a dozen cities. In 1971 it launched a national campaign to test Black Americans for sickle cell anemia — a disease the medical establishment had long neglected — screening hundreds of thousands of people. The pressure helped pass the National Sickle Cell Anemia Control Act in 1972.",
	},
	3: {
		"title": "Breakfast at Dawn",
		"place": "South Side, Chicago  ·  December 1969  ·  6:53 AM",
		"brief_bg": "res://assets/ui/mission_m3.jpg",
		"captain": "Two firebombs in Mount Zion — the church kitchen and the boiler room next door. They're set for seven, when the kids line up. Seven minutes. Move.",
		"story": "Every morning at seven, [b]Mount Zion Baptist[/b] on 43rd Street feeds sixty children through the Party's Free Breakfast program. Last night HALBERD planted [b]two firebombs[/b] — one in the church kitchen, one on the gas line in the community center's boiler room. A handler walks the alley with a [b]guard dog[/b] that can smell you in the dark. The El rumbles overhead; when a train passes, nobody hears a thing.",
		"goals": "Defuse both firebombs before 7:00 · Neutralize HALBERD · BONUS: find the informant's envelope (pastor's office) · Toss the dog a treat instead of fighting it",
		"pickup": "BONUS: the informant's envelope (pastor's office)",
		"pickup_short": "Take the envelope",
		"pickup_got": "Three hundred dollars. Same as our first job paid. Somebody in the chapter took this.",
		"pickup_score": "Informant's envelope found",
		"pickup_bonus": true,
		"bombs": "Defuse the firebombs",
		"exfil": "Breakfast is safe",
		"win_on_ready": true,
		"reinf": "A HALBERD car skids onto 43rd Street!",
		"history": "[b]History file · Free Breakfast and the Rainbow Coalition.[/b] The Party's Free Breakfast for Children program began at St. Augustine's Church in Oakland in January 1969 and spread to dozens of cities, feeding tens of thousands of children before school. In Chicago, chairman Fred Hampton built the original Rainbow Coalition, uniting the Panthers with the Young Lords and the Young Patriots across racial lines. On December 4, 1969, Chicago police killed Hampton, 21, in a predawn raid on his apartment; the FBI's informant inside the chapter had supplied the floor plan.",
	},
	4: {
		"title": "The Handler",
		"place": "47th Street rail yard, Chicago  ·  December 1969  ·  11:20 PM",
		"brief_bg": "res://assets/ui/mission_m4.jpg",
		"captain": "Gaunt runs HALBERD's informants. He's in the switch tower tonight, paying one of ours. I want him alive — and I want that bridge in the river.",
		"story": "The envelope from Mount Zion led to [b]Gaunt[/b], the HALBERD handler who pays informants inside the Party. Tonight he's in the [b]47th Street switch tower[/b], counting out cash. HALBERD moves its armored cars over the [b]rail bridge[/b] at the east end of the yard. A switch engine shuttles up and down track 12 with its headlight blazing, and a dog works the tracks.",
		"goals": "Capture Gaunt alive · Blow the rail bridge (Otis) · BONUS: Gaunt's ledger of informants · Back to the Buick",
		"pickup": "BONUS: Gaunt's ledger (his office)",
		"pickup_short": "Take the ledger",
		"pickup_got": "Code names, dates, amounts. Three hundred a month for CHI-22. Lord.",
		"pickup_score": "Informant ledger taken",
		"pickup_bonus": true,
		"vip": "Capture Gaunt — alive",
		"charge_obj": "Blow the rail bridge (Otis)",
		"charge_required": true,
		"charge_marker": "RAIL BRIDGE\n(Otis: plant charge)",
		"charge_menu": "Otis: wire the bridge",
		"charge_quip": "A whole bridge? Somebody call Motown, 'cause this is a hit.",
		"charge_stamp": "THE BRIDGE IS IN THE RIVER",
		"charge_done": "Rail bridge destroyed",
		"charge_fail": "Rail bridge standing",
		"exfil": "Back to the Buick at the west fence",
		"reinf": "Headlights at the gate — a HALBERD truck is coming in!",
		"history": "[b]History file · Informants and the Media break-in.[/b] COINTELPRO paid informants inside Black Panther chapters; in Chicago, William O'Neal — the chapter's head of security — supplied the FBI with the floor plan of Fred Hampton's apartment before the December 4, 1969 raid. The program stayed secret until March 8, 1971, when eight activists broke into the FBI field office in Media, Pennsylvania, took over a thousand files and mailed them to newspapers. None were ever caught; they revealed themselves in 2014.",
	},
}

static func m() -> Dictionary:
	return MISSIONS[current]

static func has_next() -> bool:
	return MISSIONS.has(current + 1)
