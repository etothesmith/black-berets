extends Node
## test helper: street life (pigeons, puddles, snow tracks), double-tap run, striped cones
var g
var W
func _ready() -> void:
	g = get_parent()
	await get_tree().create_timer(1.5).timeout
	W = g.world
	await _until(func(): return W._init_done, 10.0)
	print("WORLD flocks=", W.flocks.size(), " puddles=", W.puddles.size(), " papers=", W.papers.size(), " snow=", W._snow, " rain=", W._rain, " msaa=", get_viewport().msaa_3d)
	for e in g.enemies: e.accuracy = 0.0
	if OS.get_cmdline_user_args().has("cones"):
		var ge: Unit = g.enemies[2]
		for x in g.enemies:
			if g.level.room_at(x.position).is_empty() and x.active_enemy(): ge = x; break
		g.piv = Vector3(ge.position.x, 0, ge.position.z) + ge.forward() * 4.0; g._piv_s = g.piv; g.cam_dist = 15.0
		await get_tree().create_timer(6.0).timeout
		g.piv = Vector3(ge.position.x, 0, ge.position.z) + ge.forward() * 6.0; g._piv_s = g.piv; g.cam_dist = 20.0
		await _frames(10)
		print("CONE visible=", ge.cone.visible, " surfaces=", ge.cone_mesh.get_surface_count(), " paused=", g.paused, " state=", ge.state)
		await _shot("/tmp/tw_cone2.png")
		get_tree().quit(); return
	var c: Unit = g.crew[0]; g.select([c])
	# double tap: two ground taps in a row on the same spot
	var tgt: Vector3 = g.level.nearest_walkable(c.position + Vector3(4, 0, 0))
	g.piv = Vector3(c.position.x, 0, c.position.z); g._piv_s = g.piv; g.cam_dist = 16.0
	await _frames(20)
	var sp: Vector2 = g.cam.unproject_position(tgt)
	print("DT dist_px_to_crew=", sp.distance_to(g.cam.unproject_position(c.position + Vector3(0, 0.9, 0))), " pick=", g.inter._screen_pick(sp))
	g._tap(sp); var r1: bool = c.run
	print("DT after1 moving=", c.moving(), " last_ms=", g._last_tap_ms)
	g._tap(sp); var r2: bool = c.run
	print("DOUBLETAP first_run=", r1, " second_run=", r2)
	await _frames(30)
	await _shot("/tmp/tw_cones.png")
	if W.flocks.size() > 0:
		var f = W.flocks[0]
		g.piv = Vector3(f.center.x, 0, f.center.z); g._piv_s = g.piv; g.cam_dist = 9.0
		c.position = g.level.nearest_walkable(f.center + Vector3(7, 0, 0)); c.stop()
		await _frames(30); await _shot("/tmp/tw_pigeons.png")
		c.crouched = true; c.move_to(f.center + Vector3(2.3, 0, 0))
		await _until(func(): return not c.moving(), 8.0)
		print("PIGEONS crouched at 2.3m state=", f.state)
		c.crouched = false; c.move_to(f.center + Vector3(0.6, 0, 0))
		await _until(func(): return f.state != "ground", 8.0)
		print("PIGEONS walking close state=", f.state, " searching=", g.enemies.filter(func(e): return e.state == Unit.S.SEARCH).size())
		await get_tree().create_timer(0.6).timeout
		await _shot("/tmp/tw_takeoff.png")
	if W.puddles.size() > 0:
		var pd = W.puddles[0]
		c.state = Unit.S.IDLE; c.position = g.level.nearest_walkable(pd.pos + Vector3(-3, 0, 0))
		c.move_to(pd.pos + Vector3(3, 0, 0), true)
		await _until(func(): return pd.cd > 0.0, 8.0)
		print("PUDDLE splashed=", pd.cd > 0.0)
	if W._snow:
		c.state = Unit.S.IDLE
		var start: Vector3 = c.position
		c.move_to(g.level.nearest_walkable(start + Vector3(6, 0, 0)), false)
		await _until(func(): return not c.moving(), 10.0)
		print("SNOW prints=", W.prints.size(), " moved=", c.position.distance_to(start), " room=", g.level.room_at(start).get("name", ""))
		var e: Unit = null
		for x in g.enemies:
			if x.active_enemy() and x.state != Unit.S.ALERT: e = x; break
		if e and W.prints.size() > 0:
			var pr = W.prints[W.prints.size() - 1]
			e.position = g.level.nearest_walkable(pr.pos - Vector3(3.5, 0, 0)); e.yaw = atan2(pr.pos.x - e.position.x, pr.pos.z - e.position.z); e.rotation.y = e.yaw
			e.state = Unit.S.IDLE; e.stop()
			await _until(func(): return e.state == Unit.S.SEARCH, 6.0)
			print("SNOW guard following tracks=", e.state == Unit.S.SEARCH)
		g.piv = Vector3(c.position.x, 0, c.position.z); g._piv_s = g.piv; g.cam_dist = 10.0
		await _frames(20); await _shot("/tmp/tw_snow.png")
	print("WORLD TEST DONE")
	get_tree().quit()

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
