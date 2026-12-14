extends SceneTree
func _init() -> void:
	var root := Node3D.new(); get_root().add_child(root)
	var we := WorldEnvironment.new(); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.15, 0.16, 0.2)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.6, 0.6, 0.65); e.ambient_light_energy = 0.7; we.environment = e; root.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-35, 40, 0); sun.shadow_enabled = true; root.add_child(sun)
	var fl := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(10, 10); fl.mesh = pm; root.add_child(fl)
	for i in 2:
		var n: Node3D = (load("res://assets/chars/dog.glb") as PackedScene).instantiate(); root.add_child(n)
		n.position = Vector3(-0.8 + i * 1.6, 0, 0); n.rotation.y = 1.2 if i == 0 else -0.4
	var cam := Camera3D.new(); root.add_child(cam); cam.fov = 35; cam.look_at_from_position(Vector3(0, 1.4, 4.0), Vector3(0, 0.5, 0)); cam.current = true
	for f in 8: await process_frame
	get_root().get_texture().get_image().save_png(OS.get_cmdline_user_args()[0]); quit()
