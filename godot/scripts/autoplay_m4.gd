extends Node
## Mission 4 chain test: Gaunt cuffed → bridge charge → ledger → exfil → win.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var d = g.crew[0]; var otis = g.crew[2]
	print("VIP=", g.vip.nick, " done=", g.vip_done(), " ready=", g.mission_ready())
	g.vip.go_down(false); g.vip.set_meta("tied", true); g.arrests += 1
	for e in g.enemies:
		if e.active_enemy() and e.position.distance_to(Vector3(91, 0, 10)) < 14.0: e.go_down(false)
	otis.position = Vector3(88.0, 0, 10.0)
	g.order_charge(otis)
	await _wait(16)
	print("BRIDGE blown=", g.fuel_blown, " ready=", g.mission_ready())
	for c in g.crew: c.position = Vector3(-5.0 + randf(), 0, 31.0)
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
