extends Node
## Mission 3 chain test: dog treat → bomb 1 → bomb 2 → envelope → win. Arg "fail" lets the clock run out.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	if "fail" in OS.get_cmdline_user_args():
		g.bomb_timer = 4.0
		await _wait(8)
		print("FAIL ended=", g.ended, " bombs_left=", g.bombs_left())
		get_tree().quit(); return
	var d = g.crew[0]; var otis = g.crew[2]
	for e in g.enemies:
		if e.position.distance_to(Vector3(35, 0, 26)) < 4.0 or e.position.distance_to(Vector3(61, 0, 27.5)) < 4.0: e.go_down(false)
	var dog = g.dogs[0]
	d.position = dog.position + Vector3(-6, 0, 0)
	g.order_treat(d, dog)
	await _wait(4)
	print("DOG state=", Dog.D.keys()[dog.state], " treats=", g.treats)
	otis.position = Vector3(33.0, 0, 25.8)
	g.order_defuse(otis, g.bombs[0])
	await _wait(6)
	print("BOMB1 defused=", g.bombs[0].defused, " left=", g.bombs_left())
	otis.position = Vector3(59.0, 0, 26.0)
	g.order_defuse(otis, g.bombs[1])
	await _wait(6)
	print("BOMB2 defused=", g.bombs[1].defused, " left=", g.bombs_left(), " timer=", int(g.bomb_timer))
	await _wait(4)
	print("WIN ended=", g.ended)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
