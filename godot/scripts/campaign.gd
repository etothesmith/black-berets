class_name Campaign
extends RefCounted
## Mission data. The level builder, objectives, briefing, radio and score all read from here.

static var current := 1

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
}

static func m() -> Dictionary:
	return MISSIONS[current]

static func has_next() -> bool:
	return MISSIONS.has(current + 1)
