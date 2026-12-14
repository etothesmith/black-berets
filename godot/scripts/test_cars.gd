extends SceneTree
## Lineup of the 1960s cars: godot -s res://scripts/test_cars.gd -- out.png
func _init() -> void:
	var root := Node3D.new(); get_root().add_child(root)
	var we := WorldEnvironment.new(); var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.12, 0.13, 0.16)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(0.5, 0.52, 0.6); e.ambient_light_energy = 0.6
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.glow_enabled = true; we.environment = e; root.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-40, 30, 0); sun.light_energy = 1.2; sun.shadow_enabled = true; root.add_child(sun)
	var fl := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(60, 30); fl.mesh = pm
	var fm := StandardMaterial3D.new(); fm.albedo_color = Color(0.2, 0.2, 0.22); fm.roughness = 0.3; fl.material_override = fm; root.add_child(fl)
	var cols := [Color(0.13, 0.32, 0.33), Color(0.38, 0.08, 0.1), Color(0.8, 0.74, 0.58)]
	var i := 0
	for k in ["sedan", "wagon", "police", "taxi", "van"]:
		var n: Node3D = (load("res://assets/cars60/%s.glb" % k) as PackedScene).instantiate()
		n.position = Vector3(-12 + i * 6, 0, 0); n.rotation.y = 0.6; root.add_child(n)
		for m in n.find_children("*", "MeshInstance3D", true, false):
			var mi: MeshInstance3D = m
			for s in mi.mesh.get_surface_count():
				var mat = mi.mesh.surface_get_material(s)
				if mat and mat.resource_name == "Paint":
					var mm: StandardMaterial3D = mat.duplicate(); mm.albedo_color = cols[i % 3]; mm.clearcoat_enabled = true
					mi.set_surface_override_material(s, mm)
		i += 1
	var cam := Camera3D.new(); cam.fov = 40; root.add_child(cam); cam.look_at_from_position(Vector3(0, 5, 11), Vector3(0, 0.6, 0))
	cam.current = true
	for f in 8: await process_frame
	var img := get_root().get_texture().get_image()
	img.save_png(OS.get_cmdline_user_args()[0]); quit()
