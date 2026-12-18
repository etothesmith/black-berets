extends Node
## test helper: close view from behind / side / front, plus the tactics view
var g
func _ready() -> void:
	g = get_parent()
	await get_tree().create_timer(2.0).timeout
	for e in g.enemies: e.accuracy = 0.0
	var tag: String = "x"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("tag="): tag = a.substr(4)
	if OS.get_cmdline_user_args().has("cars"):
		g.set_process(false)
		var n := 0
		for it in g.inter.items:
			if not (it.kind in ["car", "police_car"]) or n >= 3: continue
			var c: Vector3 = it.pos
			g.cam.position = c + Vector3(3.2, 1.6, 3.4); g.cam.look_at(c + Vector3(0, 0.6, 0), Vector3.UP)
			await get_tree().create_timer(0.5).timeout
			await _shot("/tmp/tv_car_%d.png" % n); n += 1
		get_tree().quit(); return
	if OS.get_cmdline_user_args().has("lineup"):
		g.set_process(false)
		var row: Array = g.crew.duplicate()
		for e in g.enemies:
			if row.size() >= 9: break
			if e.key not in row.map(func(x): return x.key): row.append(e)
		var base: Vector3 = g.crew[0].position
		for i in row.size():
			var u: Unit = row[i]; u.set_process(false)
			u.position = base + Vector3((i - (row.size() - 1) / 2.0) * 0.95, 0, 0); u.rotation.y = 0.0
			if u.cone: u.cone.visible = false
			u.play("Idle", 0.0)
		if OS.get_cmdline_user_args().has("faces"):
			for i in row.size():
				var hp: Vector3 = row[i].position + Vector3(0, 1.62 * row[i].scale.y, 0)
				g.cam.position = hp + Vector3(0.25, 0.05, 1.5); g.cam.look_at(hp, Vector3.UP); g.cam.fov = 30.0
				await get_tree().create_timer(0.3).timeout
				await _shot("/tmp/tv_face_%d.png" % i)
			get_tree().quit(); return
		for pair in [["front", 1.0], ["back", -1.0]]:
			g.cam.position = base + Vector3(0, 1.2, 6.5 * pair[1]); g.cam.look_at(base + Vector3(0, 0.95, 0), Vector3.UP)
			await get_tree().create_timer(0.6).timeout
			await _shot("/tmp/tv_line_%s.png" % pair[0])
		get_tree().quit(); return
	g.select([g.crew[0]]); g.leader = g.crew[0]
	g.set_view("close")
	var L: Unit = g.leader
	for pair in [["back", 0.0], ["side", PI / 2], ["front", PI]]:
		g.close_yaw = L.yaw + pair[1]; g.close_pitch = 0.05
		await get_tree().create_timer(0.8).timeout
		await _shot("/tmp/tv_%s_%s.png" % [tag, pair[0]])
	# walk forward with the crew following, then look again from behind
	g.close_yaw = L.yaw
	for i in 50:
		g.close_move(Vector2(0, -1), false); await get_tree().process_frame
	g.close_move(Vector2.ZERO, false)
	await get_tree().create_timer(1.2).timeout
	await _shot("/tmp/tv_%s_follow.png" % tag)
	# fixed camera: model +Z side vs -Z side, close up
	g.set_process(false)
	L.stop(); L.rotation.y = 0.0; L.yaw = 0.0; L.target_yaw = 0.0
	await get_tree().create_timer(0.5).timeout
	for pair in [["plusz", Vector3(0, 1.3, 2.2)], ["minusz", Vector3(0, 1.3, -2.2)], ["plusx", Vector3(2.2, 1.3, 0)]]:
		L.rotation.y = 0.0
		g.cam.position = L.position + pair[1]; g.cam.look_at(L.position + Vector3(0, 1.15, 0), Vector3.UP)
		await _shot("/tmp/tv_%s_%s.png" % [tag, pair[0]])
	print("FOV ", g.cam.fov, " keep ", g.cam.keep_aspect, " portrait ", g.portrait)
	get_tree().quit()

func _shot(path: String) -> void:
	for i in 4: await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(path)
