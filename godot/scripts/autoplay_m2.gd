extends Node
## Mission 2 objective-chain test: case → Kline → fuel charge → exfil → win.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var d = g.crew[0]; var otis = g.crew[2]
	# clear the office guard and send Deacon for the case
	for e in g.enemies:
		if e.position.distance_to(Vector3(23.5, 0, 8)) < 2.0: e.go_down(false)
	d.position = Vector3(22.0, 0, 9.5)
	g.order_tapes(d)
	await _wait(8)
	print("CASE taken=", g.tapes_taken)
	# Kline: knocked out and cuffed
	g.vip.go_down(false); g.vip.set_meta("tied", true); g.arrests += 1
	print("VIP done=", g.vip_done())
	# Otis to the fuel dump gate, guards nearby put down
	for e in g.enemies:
		if e.active_enemy() and e.position.distance_to(Vector3(100, 0, 9)) < 14.0: e.go_down(false)
	otis.position = Vector3(92.5, 0, 9.0)
	g.order_charge(otis)
	await _wait(16)
	print("FUEL blown=", g.fuel_blown, " charges=", g.charges)
	# everyone to the skiff
	print("READY=", g.mission_ready())
	for c in g.crew: c.position = Vector3(3.0 + randf(), 0, 27.5)
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
