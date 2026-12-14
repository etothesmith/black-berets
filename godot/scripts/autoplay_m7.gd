extends Node
## Mission 7 chain test: Otis cuts the power (lamps die), Nia's cell is opened and she is freed,
## Vale cuffed, ledgers taken, the postern opened, everyone (and Nia) to the jetty — then the epilogue button.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var al = g.level.algiers
	var d = g.crew[0]; var otis = g.crew[2]; var tide = g.crew[3]
	print("crew=", g.crew.size(), " vip=", g.vip.nick, " civs=", g.civs.size(), " civ=", g.civs[0].nick, " lamps=", g.level.lamps.size())
	print("courtyard dark before? ", g.is_dark(Vector3(46, 0, 22)))
	for e in g.enemies: e.go_down(false)
	g.vip.set_meta("tied", true); g.arrests += 1
	otis.position = Vector3(76.5, 0, 21.0)
	g.order_charge(otis)
	await _wait(16)
	print("POWER cut=", g.fuel_blown, " power_on=", al.power_on, " lamps=", g.level.lamps.size(), " courtyard dark? ", g.is_dark(Vector3(46, 0, 22)))
	for dr in g.level.doors:
		dr.unlock(); dr.open()
	await _wait(1.5)
	tide.position = Vector3(33.0, 0, 22.0)
	g.order_free(tide, g.civs[0])
	await _wait(8)
	print("NIA state=", Unit.S.keys()[g.civs[0].state])
	d.position = Vector3(70.0, 0, 8.6)
	g.order_tapes(d)
	await _wait(10)
	print("LEDGERS=", g.tapes_taken, " ready=", g.mission_ready())
	await _wait(14)
	print("nia at ", g.civs[0].position.snapped(Vector3.ONE * 0.1), " visible=", g.civs[0].visible)
	for c in g.crew: c.position = Vector3(80.0 + randf(), 0, 36.0 + randf())
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
