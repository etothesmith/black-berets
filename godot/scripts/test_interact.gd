extends Node
## test helper: exercise the click-anything system (python drives it with the "tinteract" arg)
var g
var I
func _ready() -> void:
	g = get_parent()
	await get_tree().create_timer(1.2).timeout
	I = g.inter
	var kinds := {}
	for it in I.items: kinds[it.kind] = kinds.get(it.kind, 0) + 1
	print("ITEMS ", kinds)
	if OS.get_cmdline_user_args().has("countonly"):
		get_tree().quit(); return
	# keep the guards from shooting the test crew
	for e in g.enemies: e.accuracy = 0.0
	var c: Unit = g.crew[0]; g.select([c])
	var quick := OS.get_cmdline_user_args().has("quick")
	var car = _first(["car", "police_car"])
	if quick: car = null
	if car:
		c.position = g.level.nearest_walkable(car.pos + Vector3(2.5, 0, 1.5))
		g.piv = Vector3(car.pos.x, 0, car.pos.z); g._piv_s = g.piv; g.cam_dist = 13.0
		await _frames(40)
		I.object_menu(car, g.cam.unproject_position(car.pos + Vector3(0, 1.9, 0)))
		await _shot("/tmp/ti_car.png"); g.hud.close_menu()
	if quick:
		await _extras(c); get_tree().quit(); return
	var e0: Unit = g.enemies[0]
	g._tap_unit(e0, g.cam.unproject_position(e0.position + Vector3(0, 1, 0)))
	await _shot("/tmp/ti_enemy.png"); g.hud.close_menu()
	I.crew_menu(c, g.cam.unproject_position(c.position + Vector3(0, 1, 0)))
	await _shot("/tmp/ti_crew.png"); g.hud.close_menu()
	I.ground_menu(c.position + Vector3(3, 0, 0), g.cam.unproject_position(c.position + Vector3(3, 0, 0)))
	await _shot("/tmp/ti_ground.png"); g.hud.close_menu()
	# lamp
	var lamp = _first(["lamp"])
	if lamp:
		var before: int = g.level.lamps.size()
		c.position = g.level.nearest_walkable(lamp.pos + Vector3(3, 0, 2))
		I.shoot_light(c, lamp)
		await get_tree().create_timer(3.0).timeout
		print("LAMP shot used=", lamp.used, " lamps ", before, "->", g.level.lamps.size(), " bulbs=", lamp.get("bulbs", []).size())
	var lamp2 = null
	for it in I.items:
		if it.kind == "lamp" and not it.used: lamp2 = it; break
	if lamp2:
		I.cut_light(c, lamp2, 1.0)
		await get_tree().create_timer(6.0).timeout
		print("LAMP cut used=", lamp2.used)
	# car alarm
	if car:
		var n0: int = g.enemies.filter(func(e): return e.state == Unit.S.SEARCH).size()
		c.position = I._approach(c, car.pos, 1.5)
		var near := []
		for e in g.enemies: near.append(snappedf(e.position.distance_to(car.pos), 0.1))
		print("ALARM guard distances ", near)
		I.car_alarm(c, car)
		await get_tree().create_timer(6.0).timeout
		print("ALARM searching ", n0, "->", g.enemies.filter(func(e): return e.state == Unit.S.SEARCH).size())
	# body stash + search
	var e1: Unit = g.enemies[1]; e1.go_down(false)
	c.position = g.level.nearest_walkable(e1.position + Vector3(0.8, 0, 0))
	I.search(c, e1)
	await get_tree().create_timer(3.5).timeout
	print("SEARCH searched=", e1.get_meta("searched", false), " keys=", I.keys, " medkits=", I.medkits, " flash=", g.flashbangs)
	e1.pick_up_by(c)
	var spot = _first(["dumpster", "car", "police_car"])
	if spot:
		c.position = I._approach(c, spot.pos, spot.get("reach", 1.2) + 0.2)
		I.stash_body(c, spot)
		await _until(func(): return c.carrying == null, 10.0)
		print("STASH visible=", e1.visible, " stashed=", e1.get_meta("stashed", false), " carrying=", c.carrying)
	# patch and revive
	var c2: Unit = g.crew[1]; c2.hp = 40.0; c2.injured = true
	c.position = g.level.nearest_walkable(c2.position + Vector3(1, 0, 0))
	I.patch(c, c2)
	await get_tree().create_timer(5.0).timeout
	print("PATCH hp=", c2.hp, " injured=", c2.injured)
	c2.go_down(true)
	c.state = Unit.S.IDLE
	c.position = g.level.nearest_walkable(c2.position + Vector3(1, 0, 0))
	print("REVIVE pre medic state=", c.state, " alive=", c.alive(), " can_act=", c.can_act(), " dist=", c.position.distance_to(c2.position), " medkits=", I.medkits)
	I.patch(c, c2)
	await get_tree().create_timer(1.0).timeout
	print("REVIVE mid medic state=", c.state, " moving=", c.moving(), " c2state=", c2.state)
	await _until(func(): return c2.alive(), 10.0)
	print("REVIVE post medic state=", c.state, " c2state=", c2.state)
	print("REVIVE alive=", c2.alive(), " hp=", c2.hp)
	# hide in a dumpster
	var dump = _first(["dumpster"])
	if dump:
		var c3: Unit = g.crew[2]
		c3.position = g.level.nearest_walkable(dump.pos + Vector3(2, 0, 0))
		c3.position = I._approach(c3, dump.pos, 1.4)
		I.hide_in(c3, dump)
		await _until(func(): return c3.has_meta("hiding"), 10.0)
		var seen := false
		for e in g.enemies:
			if e.alive() and e.sees(c3, 360.0, 40.0): seen = true
		print("HIDE hiding=", c3.has_meta("hiding"), " model_visible=", c3.model.visible, " seen_by_any=", seen)
		c3.move_to(c3.position + Vector3(2, 0, 0))
		await get_tree().create_timer(0.5).timeout
		print("UNHIDE hiding=", c3.has_meta("hiding"), " model_visible=", c3.model.visible)
	# tag and ambush
	var e2: Unit = g.enemies[2] if g.enemies.size() > 2 else g.enemies[0]
	I.tag(e2); print("TAG ", e2.has_meta("tag"))
	I.set_ambush(g.crew[0]); print("AMBUSH ", I.ambush.size())
	for k in ["trash", "hydrant", "phone", "tv", "light"]:
		var it = _first([k])
		if it == null: continue
		c.position = g.level.nearest_walkable(it.pos + Vector3(2, 0, 1)); c.state = Unit.S.IDLE
		match k:
			"trash": I.kick_trash(c, it)
			"hydrant": I.open_hydrant(c, it)
			"phone": I.fake_call(c, it, 2)
			"tv": I.tv_on(c, it)
			"light": I.switch_light(c, it, false)
		c.position = I._approach(c, it.pos, it.get("reach", 0.8) + 0.1)
		await _until(func(): return it.used, 10.0)
		print(k.to_upper(), " used=", it.used)
	await _extras(c)
	g.piv = Vector3(c.position.x, 0, c.position.z); g._piv_s = g.piv; g.cam_dist = 16.0
	await _frames(30)
	await _shot("/tmp/ti_icons.png")
	print("TEST DONE")
	get_tree().quit()

func _extras(c: Unit) -> void:
	var mh = _first(["manhole"])
	print("EXTRAS manhole=", mh != null, " fuse=", _first(["fuse"]) != null)
	if mh:
		c.state = Unit.S.IDLE; c.position = I._approach(c, mh.pos, 0.6)
		g.piv = Vector3(mh.pos.x, 0, mh.pos.z); g._piv_s = g.piv; g.cam_dist = 11.0
		await _frames(30); await _shot("/tmp/ti_manhole.png")
		I.sewer(c, mh)
		await _until(func(): return c.position.distance_to(mh.other.pos) < 1.5, 15.0)
		print("SEWER arrived=", c.position.distance_to(mh.other.pos) < 1.5, " visible=", c.model.visible)
	var fz = _first(["fuse"])
	if fz:
		c.state = Unit.S.IDLE; c.position = I._approach(c, fz.pos, 0.9)
		g.piv = Vector3(fz.pos.x, 0, fz.pos.z); g._piv_s = g.piv; g.cam_dist = 11.0
		await _frames(30); await _shot("/tmp/ti_fuse.png")
		var before: int = I.items.filter(func(x): return x.kind == "light" and x.used).size()
		I.power(c, fz, false, 1.0)
		await _until(func(): return fz.get("off", false), 12.0)
		print("POWER off=", fz.get("off", false), " dark rooms ", before, "->", I.items.filter(func(x): return x.kind == "light" and x.used).size())
	g.piv = Vector3(c.position.x, 0, c.position.z); g._piv_s = g.piv; g.cam_dist = 16.0
	await _frames(30)
	await _shot("/tmp/ti_icons.png")
	print("TEST DONE")
	get_tree().quit()

func _first(kinds: Array):
	for it in I.items:
		if it.kind in kinds: return it
	return null

func _until(f: Callable, t: float) -> void:
	var acc := 0.0
	while not f.call() and acc < t:
		await get_tree().process_frame
		acc += get_process_delta_time()

func _frames(n: int) -> void:
	for i in n: await get_tree().process_frame

func _shot(path: String) -> void:
	await _frames(4)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(path)
