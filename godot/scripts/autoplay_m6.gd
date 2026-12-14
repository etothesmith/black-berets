extends Node
## Mission 6 chain test: Tide swims the slip to the hull, plants the limpet (ship sinks),
## Otis blows the depot, Deacon takes the manifest, everyone back to the rowboat.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var rh = g.level.redhook
	var d = g.crew[0]; var otis = g.crew[2]; var tide = g.crew[3]
	print("tide key=", tide.key, " sgrid=", g.level.sgrid != null)
	for e in g.enemies: e.go_down(false)
	tide.position = Vector3(8.0, 0, 29.0)
	tide.move_to(Vector3(72.0, 0, 42.4))
	for i in 30:
		await _wait(2)
		if i % 3 == 0: print("tide at ", tide.position.snapped(Vector3.ONE * 0.1), " swimming=", tide.swimming, " anim=", tide.cur_anim)
		if not tide.moving(): break
	print("limpet ready=", rh.limpet_ready(tide), " ability=", g.ability_for(tide))
	g.selected = [tide]
	g.use_ability()
	await _wait(9)
	print("LIMPET set=", rh.limpet_set, " sunk=", rh.ship_sunk)
	otis.position = Vector3(92.0, 0, 9.0)
	g.order_charge(otis)
	await _wait(16)
	print("DEPOT blown=", g.fuel_blown, " sunk=", rh.ship_sunk)
	for dr in g.level.doors: dr.open()
	await _wait(1.5)
	d.position = Vector3(21.5, 0, 12.0)
	g.order_tapes(d)
	await _wait(12)
	print("MANIFEST=", g.tapes_taken, " ready=", g.mission_ready())
	for c in g.crew: c.position = Vector3(2.0 + randf(), 0, 27.5)
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
