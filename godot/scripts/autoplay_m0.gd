extends Node
## Mission 0 chain test: the Captain's coaching advances as each lesson is done, then win.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var ly = g.level.lumberyard
	var d = g.crew[0]; var sol = g.crew[1]; var otis = g.crew[2]
	print("crew=", g.crew.size(), " enemies=", g.enemies.size(), " stage=", ly.stage)
	await _wait(10)
	d.position = Vector3(20, 0, 15.5)
	await _wait(2)
	g.enemies[0].go_down(false)
	await _wait(2)
	sol.position = Vector3(70, 0, 26)
	await _wait(2)
	g.sleeper_shot(sol, g.enemies[2])
	await _wait(3)
	print("after sleeper stage=", ly.stage, " lookout down=", not g.enemies[2].active_enemy())
	for e in g.enemies:
		if e.active_enemy(): e.go_down(false)
	otis.position = Vector3(40, 0, 41.0)
	await _wait(2)
	g.order_charge(otis)
	await _wait(16)
	print("SAWMILL painted=", g.fuel_blown, " stage=", ly.stage)
	d.position = Vector3(77, 0, 46.5)
	for dr in g.level.doors: dr.open()
	await _wait(1.5)
	g.order_tapes(d)
	await _wait(8)
	var tgt = g.level.nearest_walkable(g.tapes_node.position + Vector3(0, 0, -1.0))
	print("d at ", d.position, " tgt ", tgt, " path ", g.level.find_path(Vector3(77, 0, 46.5), tgt).size(), " tapes ", g.tapes_node.position)
	print("STOPWATCH=", g.tapes_taken, " ready=", g.mission_ready(), " stage=", ly.stage)
	for c in g.crew: c.position = Vector3(20.0 + randf(), 0, 5.0)
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
