extends Node
## Mission 5 chain test: Velvet chats up + sedates a gate guard, plain guard can't see her,
## then Sutter cuffed → evidence file → press charge → exfil → win.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var vel = g.crew[3]; var otis = g.crew[2]
	print("VIP=", g.vip.nick, " velvet disguised=", vel.disguised)
	var gate = g.enemies[0]
	vel.position = Vector3(25.0, 0, 7.5)
	await _wait(0.5)
	print("plain guard sees Velvet? ", gate.sees(vel), " state=", Unit.S.keys()[gate.state])
	g.order_distract(vel, gate)
	await _wait(5)
	print("distracted_t=", snappedf(gate.distracted_t, 0.1))
	g.order_sedate(vel, gate)
	await _wait(4)
	print("gate guard down=", not gate.active_enemy(), " sedatives=", g.sedatives, " disguised=", vel.disguised)
	var sup = g.enemies[3]
	sup.position = vel.position + Vector3(2.5, 0, 0); sup.face(vel.position)
	await _wait(0.3)
	print("supervisor sees Velvet up close? ", sup.sees(vel))
	g.vip.go_down(false); g.vip.set_meta("tied", true); g.arrests += 1
	for e in g.enemies:
		if e.active_enemy(): e.go_down(false)
	var d = g.crew[0]
	d.position = Vector3(34.0, 0, 18.5)
	g.order_tapes(d)
	await _wait(8)
	print("FILE taken=", g.tapes_taken)
	otis.position = Vector3(34.0, 0, 22.0)
	g.order_charge(otis)
	await _wait(16)
	print("PRESS blown=", g.fuel_blown, " ready=", g.mission_ready())
	for c in g.crew: c.position = Vector3(-9.0 + randf(), 0, 5.0)
	await _wait(2)
	print("ENDED=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
