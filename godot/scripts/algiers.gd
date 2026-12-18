class_name Algiers
extends Harbor
## Mission 7 · Embassy of the Revolution — Algiers, autumn 1970, 1:30 AM, full moon.
## Cyrus Vale holds Dr. Nia Rhodes in an old Ottoman fort on a point below the Casbah, to force
## the Party's new International Section out of Algeria. All five Black Berets: Otis cuts the
## fort's power (the searchlight and every lamp die), the crew frees Nia from the cell block,
## takes Vale alive with his ledgers, and leaves by the motorboat at the jetty.
## Land is z < 30, the Mediterranean z > 30. The fort is x 24..84, z 2..28.

var fort := Rect2(24, 2, 60, 26)
var fort_lights: Array = []      # OmniLight3D / SpotLight3D inside the walls
var fort_glows: Array = []       # emissive materials of the lamps
var keep_light: SpotLight3D
var keep_cone: MeshInstance3D
var power_on := true
var _t := 0.0
var charge_center2 := Vector3(80.5, 0, 21.0)

func build() -> void:
	charge_center = charge_center2
	M.white = lv._tex_mat("res://assets/tex/alg_wall_side.jpg", 4.0, 0.92, Color(0.95, 0.93, 0.88))
	M.wall = lv._m_color(Color(0.86, 0.82, 0.74), 0.95)
	M.fortwall = lv._tex_mat("res://assets/tex/plaster_cream.png", 5.0, 0.95, Color(1.0, 0.98, 0.94))
	M.stone = lv._tex_mat("res://assets/tex/concrete.jpg", 9.0, 0.95, Color(0.86, 0.74, 0.58))
	M.sand = lv._tex_mat("res://assets/tex/concrete.jpg", 14.0, 0.97, Color(0.8, 0.68, 0.5))
	M.roof = lv._tex_mat("res://assets/tex/plaster_cream.png", 2.5, 0.97, Color(0.74, 0.71, 0.66))
	M.blue = lv._m_color(Color(0.12, 0.32, 0.55), 0.6)
	M.green = lv._m_color(Color(0.1, 0.3, 0.16), 0.8)
	M.pink = lv._m_color(Color(0.62, 0.1, 0.36), 0.85)
	M.wood = lv._m_color(Color(0.3, 0.2, 0.12), 0.85)
	M.steel = lv._m_color(Color(0.3, 0.31, 0.32), 0.45, 0.7)
	M.fence = lv._m_color(Color(0.4, 0.42, 0.44), 0.5, 0.7)
	_environment()
	_ground_and_sea()
	_casbah()
	_fort_walls()
	_keep()
	_residence()
	_cells()
	_generator()
	_courtyard()
	_jetty()
	lv.swim_rects = [Rect2(-10, 30.0, 88, 40.0), Rect2(82, 30.0, 38, 40.0), Rect2(78, 40.0, 4, 30.0), Rect2(50.6, 20.6, 2.8, 9.5)]
	_spawns()
	lv.build_swim_grid()

func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	var sky := Sky.new(); var ps := ProceduralSkyMaterial.new()
	ps.sky_top_color = Color(0.03, 0.05, 0.12); ps.sky_horizon_color = Color(0.16, 0.2, 0.34)
	ps.ground_horizon_color = Color(0.12, 0.14, 0.22); ps.ground_bottom_color = Color(0.03, 0.03, 0.05)
	ps.sun_angle_max = 6.0; ps.sun_curve = 0.2
	sky.sky_material = ps; e.sky = sky; e.background_mode = Environment.BG_SKY
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.45, 0.5, 0.72); e.ambient_light_energy = 0.55
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.1
	e.fog_enabled = true; e.fog_light_color = Color(0.12, 0.14, 0.24); e.fog_density = 0.006; e.fog_sky_affect = 0.2
	e.glow_enabled = true; e.glow_intensity = 0.6; e.glow_bloom = 0.05
	Gfx.upgrade(e, true)
	we.environment = e; lv.add_child(we)
	var moon := DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-38, 160, 0)   # over the sea
	moon.light_color = Color(0.72, 0.78, 1.0); moon.light_energy = 0.55; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 80.0
	lv.add_child(moon)
	# the moon itself, low over the Mediterranean, and its road on the water
	var mm := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 9.0; sm.height = 18.0; mm.mesh = sm
	mm.material_override = lv.dress._emis(Color(0.95, 0.95, 0.88), Color(1, 0.97, 0.88), 2.2); mm.position = Vector3(60, 46, 230); lv.add_child(mm)
	var road := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(10, 190); road.mesh = pm
	var rm := StandardMaterial3D.new(); rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; rm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; rm.albedo_color = Color(0.5, 0.55, 0.65, 0.16); road.material_override = rm
	road.position = Vector3(60, -0.5, 130); lv.add_child(road)

func _ground_and_sea() -> void:
	lv.floor_rect(-60, -60, 24, 30, M.sand, 0.0)
	lv.floor_rect(24, -60, 170, 2, M.sand, 0.0)
	lv.floor_rect(84, 2, 170, 30, M.sand, 0.0)
	lv.floor_rect(24, 28, 50, 30, M.sand, 0.0)
	lv.floor_rect(54, 28, 84, 30, M.sand, 0.0)
	lv.block_rect(-10, 30, 120, 70)
	_water_plane(Vector3(55, -0.55, 90), Vector2(260, 140))
	water_mat.set_shader_parameter("sky", Color(0.62, 0.68, 0.85))
	water_mat.set_shader_parameter("deep", Color(0.02, 0.06, 0.1))
	# rocky shore: the point's edge drops into the sea
	var rock := lv._m_color(Color(0.2, 0.18, 0.17), 0.97)
	var rng := RandomNumberGenerator.new(); rng.seed = 7
	for x in range(-10, 120, 3):
		if x > 47 and x < 56: continue
		var r := lv.box(Vector3(x + rng.randf_range(0, 1.5), -0.55, 30.5 + rng.randf_range(-0.2, 0.6)), Vector3(rng.randf_range(1.2, 2.6), rng.randf_range(0.6, 1.2), rng.randf_range(0.8, 1.6)), rock, false, false)
		r.rotation = Vector3(rng.randf_range(-0.2, 0.2), rng.randf(), rng.randf_range(-0.2, 0.2))

## The Casbah: white houses stacked up the hill, blue shutters, alleys, a minaret.
func _casbah() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 1962
	# the alley where the crew comes in (west of the fort)
	for b in [[-10, 2, -2, 10], [2, 2, 10, 9], [-10, 14, -3, 22], [2, 13, 12, 20], [14, 2, 20, 8], [14, 21, 20, 27]]:
		var x0: float = b[0]; var z0: float = b[1]; var x1: float = b[2]; var z1: float = b[3]
		var h := rng.randf_range(4.5, 8.0)
		lv.box(Vector3((x0 + x1) / 2, h / 2, (z0 + z1) / 2), Vector3(x1 - x0, h, z1 - z0), M.white)
		lv.box(Vector3((x0 + x1) / 2, h + 0.15, (z0 + z1) / 2), Vector3(x1 - x0 + 0.3, 0.3, z1 - z0 + 0.3), M.roof, false, false)
		_roof(x0, z0, x1, z1, h + 0.3, rng)
		for k in 2:
			var wx := x0 + (x1 - x0) * (0.3 + 0.4 * k)
			# open louvred shutters either side of the window, a dark frame, the window between
			for sd in [-1.0, 1.0]:
				lv.box(Vector3(wx + sd * 0.6, h * 0.55, z1 + 0.05), Vector3(0.42, 1.2, 0.05), _shutter_mat(), false, false)
			lv.box(Vector3(wx, h * 0.55, z1 + 0.015), Vector3(0.82, 1.22, 0.03), M.wood, false, false)
			lv.box(Vector3(wx, h * 0.55, z1 + 0.03), Vector3(0.7, 1.1, 0.04), lv.dress._emis(Color(1, 0.8, 0.5), Color(1, 0.75, 0.4), 0.9 if rng.randf() < 0.5 else 0.0), false, false)
			lv.box(Vector3(wx, h * 0.55, z1 + 0.06), Vector3(0.05, 1.1, 0.02), M.wood, false, false)
			lv.box(Vector3(wx, h * 0.62, z1 + 0.06), Vector3(0.7, 0.05, 0.02), M.wood, false, false)
	for p in [Vector3(-2, 4.0, 12), Vector3(12, 4.0, 11)]:
		lv.lamp(p, Color(1.0, 0.72, 0.42), 1.3, 7.0)
		lv.box(p + Vector3(0, 0.3, 0), Vector3(0.3, 0.4, 0.3), lv.dress._emis(Color(1, 0.8, 0.5), Color(1, 0.75, 0.4), 3.0), false, false)
	# the hill: rows of white cubes climbing north
	for row in 6:
		for k in 14:
			var x := -40.0 + k * 11.0 + rng.randf_range(-2, 2)
			var z := -14.0 - row * 9.0
			var h := 5.0 + row * 2.6 + rng.randf_range(0, 3)
			var b := lv.box(Vector3(x, h / 2 - 1.0, z), Vector3(rng.randf_range(6, 10), h, 7), M.white, false, false)
			if rng.randf() < 0.55:
				lv.box(Vector3(x + rng.randf_range(-2, 2), h - 2.5 - rng.randf() * 2, z + 3.55), Vector3(0.6, 0.8, 0.05), lv.dress._emis(Color(1, 0.82, 0.55), Color(1, 0.78, 0.45), 1.5), false, false)
	# minaret
	var mn := lv.dress._node(Vector3(10, 0, -34))
	lv.dress._box(mn, Vector3(0, 11, 0), Vector3(3.2, 22, 3.2), M.white)
	lv.dress._box(mn, Vector3(0, 22.5, 0), Vector3(3.8, 1.0, 3.8), M.wall)
	lv.dress._box(mn, Vector3(0, 24.5, 0), Vector3(2.2, 3.0, 2.2), M.white)
	lv.dress._box(mn, Vector3(0, 26.6, 0), Vector3(0.3, 1.2, 0.3), lv._m_color(Color(0.85, 0.7, 0.2), 0.4, 0.8))
	for x in [-6.0, 6.0, 16.0]:
		_palm(Vector3(x, 0, 11.5))

func _palm(p: Vector3) -> void:
	lv.dress.palm(p, randf_range(8.0, 12.0))
	_bougainvillea(p)

## A leafy bougainvillea: mottled green mounds studded with clusters of magenta bracts (one multimesh).
static var _leaf_mat: StandardMaterial3D
func _bougainvillea(p: Vector3) -> void:
	if _leaf_mat == null:
		var nt := NoiseTexture2D.new(); var fn := FastNoiseLite.new(); fn.frequency = 0.08; nt.noise = fn; nt.width = 128; nt.height = 128; nt.seamless = true
		var gr := Gradient.new(); gr.set_color(0, Color(0.05, 0.16, 0.07)); gr.set_color(1, Color(0.2, 0.42, 0.16)); nt.color_ramp = gr
		_leaf_mat = StandardMaterial3D.new(); _leaf_mat.albedo_texture = nt; _leaf_mat.roughness = 0.9; _leaf_mat.uv1_scale = Vector3(3, 3, 3)
	var mounds: Array = []
	for k in 5:
		var mi := MeshInstance3D.new(); var sm := SphereMesh.new(); var rr := randf_range(0.32, 0.5); sm.radius = rr; sm.height = rr * 1.5
		sm.radial_segments = 14; sm.rings = 7; mi.mesh = sm; mi.material_override = _leaf_mat
		var c := p + Vector3(randf_range(-0.8, 0.8), rr * 0.7 + randf_range(0.0, 0.5), randf_range(-0.8, 0.8))
		mi.position = c; mi.rotation.y = randf() * TAU; lv.add_child(mi); mounds.append([c, rr])
	var bm := SphereMesh.new(); bm.radius = 0.07; bm.height = 0.11; bm.radial_segments = 6; bm.rings = 3
	var fmat := StandardMaterial3D.new(); fmat.vertex_color_use_as_albedo = true; fmat.roughness = 0.7
	bm.material = fmat
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = bm; mm.instance_count = 90
	for i in mm.instance_count:
		var md: Array = mounds[i % mounds.size()]
		var d := Vector3(randf_range(-1, 1), randf_range(-0.1, 1.0), randf_range(-1, 1)).normalized()
		var pos: Vector3 = md[0] + Vector3(d.x, d.y * 0.75, d.z) * md[1] * 1.02
		var sc := randf_range(0.7, 1.4)
		mm.set_instance_transform(i, Transform3D(Basis().scaled(Vector3(sc, sc * 0.8, sc)), pos))
		mm.set_instance_color(i, [Color(0.78, 0.08, 0.42), Color(0.9, 0.18, 0.55), Color(0.62, 0.05, 0.32), Color(0.95, 0.4, 0.7)][randi() % 4])
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; lv.add_child(mmi)

## Thick whitewashed walls, crenellated, with the main gate west, a water gate south, a postern east of it.
func _fort_walls() -> void:
	var H := 5.0; var t := 1.0
	# courtyard paving, leaving the boat pool (x 50..54, z 20.5..28) open to the sea below
	lv.floor_rect(24, 2, 84, 20.5, M.stone, 0.01)
	lv.floor_rect(24, 20.5, 50, 28, M.stone, 0.01)
	lv.floor_rect(54, 20.5, 84, 28, M.stone, 0.01)
	# north and east
	lv.wall(24, 2, 84, 2, M.fortwall, [], H, t)
	lv.wall(84, 2, 84, 28, M.fortwall, [], H, t)
	# west: the main gate z 13..17
	lv.wall(24, 2, 24, 28, M.fortwall, [[13.0, 17.0]], H, t)
	# south (sea side): water gate x 50..54 (Tide), postern at x 76 (door)
	lv.wall(24, 28, 84, 28, M.fortwall, [[50.0, 54.0], [75.5, 76.5]], H, t)
	var post := Door.new(); post.setup(lv, Vector3(76.0, 0, 28.0), "x", true, "Sea postern", lv.mats.door, lv.mats.trim)
	lv.add_child(post); lv.doors.append(post)
	# crenellations
	for seg in [[24.0, 2.0, 84.0, 2.0], [24.0, 28.0, 84.0, 28.0], [24.0, 2.0, 24.0, 28.0], [84.0, 2.0, 84.0, 28.0]]:
		var horiz: bool = seg[1] == seg[3]
		var a: float = seg[0] if horiz else seg[1]; var b: float = seg[2] if horiz else seg[3]
		var x := a
		while x < b:
			var p := Vector3(x + 0.5, H + 0.4, seg[1]) if horiz else Vector3(seg[0], H + 0.4, x + 0.5)
			lv.box(p, Vector3(1.0, 0.8, t + 0.1) if horiz else Vector3(t + 0.1, 0.8, 1.0), M.fortwall, false, false)
			x += 2.0
	# gate arch and lanterns
	lv.box(Vector3(24, H - 0.4, 15), Vector3(1.4, 0.8, 4.4), M.wall, false, false)
	for z in [12.4, 17.6]: _fort_lamp(Vector3(23.2, 3.4, z), 1.4, 7.0)
	lv.label("FORT DE L'EAU · HALBERD MEDITERRANEAN", Vector3(23.4, 4.1, 15), -PI / 2, 44, Color(0.2, 0.18, 0.15))

func _fort_lamp(p: Vector3, e: float, r: float) -> void:
	var glow := lv.dress._emis(Color(1, 0.8, 0.5), Color(1, 0.76, 0.42), 3.0)
	lv.box(p + Vector3(0, 0.35, 0), Vector3(0.28, 0.42, 0.28), glow, false, false)
	fort_glows.append(glow)
	fort_lights.append(lv.lamp(p, Color(1.0, 0.74, 0.44), e, r))

## The keep with its white dome and gold finial; the searchlight sweeps the courtyard from its roof.
func _keep() -> void:
	lv.box(Vector3(39, 3.5, 7), Vector3(7, 7, 7), M.fortwall)
	var d := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 3.3; sm.height = 3.3; sm.is_hemisphere = true; sm.radial_segments = 32; sm.rings = 12
	d.mesh = sm; d.material_override = lv._m_color(Color(0.95, 0.94, 0.9), 0.6); d.position = Vector3(39, 7.0, 7); lv.add_child(d)
	lv.box(Vector3(39, 10.6, 7), Vector3(0.18, 0.9, 0.18), lv._m_color(Color(0.85, 0.7, 0.2), 0.35, 0.9), false, false)
	keep_light = SpotLight3D.new(); keep_light.position = Vector3(39, 8.2, 10.6); keep_light.light_energy = 7.0
	keep_light.spot_range = 30.0; keep_light.spot_angle = 10.0; keep_light.light_color = Color(1, 0.96, 0.86)
	lv.add_child(keep_light); fort_lights.append(keep_light)
	keep_cone = MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.12; cm.bottom_radius = 3.2; cm.height = 18.0
	cm.cap_top = false; cm.cap_bottom = false; keep_cone.mesh = cm
	var bm := StandardMaterial3D.new(); bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bm.albedo_color = Color(1, 0.95, 0.8, 0.08); bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bm.cull_mode = BaseMaterial3D.CULL_DISABLED
	keep_cone.material_override = bm; keep_cone.position = Vector3(0, 0, -9); keep_cone.rotation.x = -PI / 2
	keep_light.add_child(keep_cone)

## Vale's residence: a long whitewashed house with arcades — hall, study (Vale + ledgers), map room.
func _residence() -> void:
	var W = M.white
	lv.floor_rect(56, 4, 76, 16, lv.mats.wood, 0.02)
	lv.wall(56, 4, 76, 4, W, [], 3.6)
	lv.wall(56, 16, 76, 16, W, [[60.5, 61.5]], 3.6)
	lv.wall(56, 4, 56, 16, W, [[9.5, 10.5]], 3.6)
	lv.wall(76, 4, 76, 16, W, [], 3.6)
	lv.wall(66, 4, 66, 16, lv.mats.plaster_c, [[6.5, 7.5], [12.5, 13.5]])
	lv.wall(66, 10, 76, 10, lv.mats.plaster_c, [[70.5, 71.5]])
	for d in [[61.0, 16.0, "x", false, "Residence"], [56.0, 10.0, "z", false, "West door"], [66.0, 7.0, "z", false, "Vale's study"], [66.0, 13.0, "z", false, "Map room"], [71.0, 10.0, "x", false, "Study passage"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Residence hall", Rect2(56, 4, 10, 12), Color(1.0, 0.85, 0.6), 1.4)
	lv._room("Vale's study", Rect2(66, 4, 10, 6), Color(1.0, 0.78, 0.5), 1.3)
	lv._room("Map room", Rect2(66, 10, 10, 6), Color(0.95, 0.9, 0.8), 1.2)
	for r in lv.rooms.slice(-3): fort_lights.append(r.light)
	# arcade along the courtyard front
	for x in [57.0, 60.0, 63.0, 66.0, 69.0, 72.0, 75.0]:
		lv.box(Vector3(x, 1.6, 17.2), Vector3(0.45, 3.2, 0.45), W, true, true)
	lv.box(Vector3(66, 3.4, 17.2), Vector3(19.5, 0.5, 1.0), W, false, false)
	# study: desk with the ledgers, a big map of Africa on the wall, a radio set
	lv.box(Vector3(71.0, 0.4, 5.4), Vector3(2.4, 0.8, 1.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(70.2, 0.82, 5.3))
	lv.dress.poster(Vector3(71.0, 2.0, 4.6), 0, Vector2(2.6, 1.6), Color(0.55, 0.5, 0.38), "")
	lv.dress.filing(Vector3(75.2, 0, 8.6), 2, -PI / 2)
	lv.dress.wiretap_rig(Vector3(68.5, 0, 14.6), 0.0)
	lv.dress.poster(Vector3(71.0, 1.9, 15.86), PI, Vector2(2.2, 1.4), Color(0.78, 0.72, 0.55), "OPERATION CROSSWIRE — ALGIERS")

## The cell block. Nia is behind a locked door: Tide picks it, or Otis blows it.
func _cells() -> void:
	lv.floor_rect(28, 18, 42, 26, M.stone, 0.02)
	lv.wall(28, 18, 42, 18, M.fortwall, [[31.5, 32.5]], 3.4)
	lv.wall(28, 26, 42, 26, M.fortwall, [], 3.4)
	lv.wall(28, 18, 28, 26, M.fortwall, [], 3.4)
	lv.wall(42, 18, 42, 26, M.fortwall, [], 3.4)
	lv.wall(35, 18, 35, 26, lv.mats.plaster_y, [[21.5, 22.5]], 3.4)
	var d1 := Door.new(); d1.setup(lv, Vector3(32.0, 0, 18.0), "x", false, "Guardroom", lv.mats.door, lv.mats.trim)
	lv.add_child(d1); lv.doors.append(d1)
	var d2 := Door.new(); d2.setup(lv, Vector3(35.0, 0, 22.0), "z", true, "Nia's cell", lv.mats.door, lv.mats.trim)
	lv.add_child(d2); lv.doors.append(d2)
	lv._room("Guardroom", Rect2(28, 18, 7, 8), Color(1.0, 0.82, 0.55), 1.2)
	lv._room("Nia's cell", Rect2(35, 18, 7, 8), Color(0.85, 0.9, 1.0), 0.7)
	for r in lv.rooms.slice(-2): fort_lights.append(r.light)
	lv.box(Vector3(40.6, 0.25, 24.5), Vector3(1.8, 0.5, 0.8), M.wood, true, true)   # cot
	lv.box(Vector3(30.0, 0.4, 24.6), Vector3(1.8, 0.8, 0.9), lv.mats.wood, true, true)  # guard table
	lv.label("BLOC DISCIPLINAIRE", Vector3(32, 3.0, 17.85), PI, 40, Color(0.2, 0.18, 0.15))

## Generator shed: Otis's target. When it goes, the whole fort goes dark.
func _generator() -> void:
	lv.floor_rect(78, 18, 83, 24, M.stone, 0.02)
	lv.box(Vector3(80.5, 1.6, 18.1), Vector3(5.0, 3.2, 0.2), lv.mats.plaster_y)
	lv.box(Vector3(82.9, 1.6, 21), Vector3(0.2, 3.2, 6.0), lv.mats.plaster_y)
	lv.box(Vector3(80.5, 1.6, 23.9), Vector3(5.0, 3.2, 0.2), lv.mats.plaster_y)
	lv.box(Vector3(80.5, 3.3, 21), Vector3(5.4, 0.15, 6.2), _tm("res://assets/tex/corrugated.png", 2.0, 0.6, Color(0.55, 0.53, 0.5), 0.4), false, false)
	var g := lv.dress._node(Vector3(81.0, 0, 21.0))
	lv.dress._box(g, Vector3(0, 0.7, 0), Vector3(2.4, 1.4, 1.4), lv._m_color(Color(0.25, 0.35, 0.25), 0.5, 0.4))
	lv.dress._cyl(g, Vector3(0.5, 1.9, 0), 0.12, 1.4, M.steel)
	lv.dress._box(g, Vector3(-0.9, 1.0, 0.71), Vector3(0.5, 0.4, 0.02), lv.dress._emis(Color(0.3, 1, 0.4), Color(0.3, 1, 0.4), 2.0))
	lv.block_rect(79.6, 20.2, 82.4, 21.8)
	lv.dress.steam(Vector3(81.5, 2.6, 21.0))
	# the power line running from the shed to the residence and keep
	for x in range(46, 79, 8): lv.box(Vector3(x, 4.6, 19.5), Vector3(0.05, 0.05, 8.0), lv.mats.trim, false, false)
	lv.label("DANGER · HAUTE TENSION", Vector3(80.5, 2.2, 24.02), 0.0, 28, Color(0.85, 0.15, 0.1))

func _courtyard() -> void:
	for p in [Vector3(48, 0, 9), Vector3(48, 0, 22), Vector3(78, 0, 12)]:
		_palm(p)
	# a well, crates, a HALBERD Land-Rover style van, barrels
	var well := lv.dress._node(Vector3(46, 0, 15))
	lv.dress._cyl(well, Vector3(0, 0.5, 0), 1.0, 1.0, M.white)
	lv.dress._box(well, Vector3(0, 1.8, 0), Vector3(2.2, 0.15, 0.15), M.wood)
	lv.block_rect(45, 14, 47, 16)
	lv.prop("res://assets/cars60/van.glb", Vector3(30.5, 0, 9.0), PI / 2, 1.05)
	for k in 3: lv.box(Vector3(52.5 + k * 1.3, 0.6, 5.0), Vector3(1.2, 1.2, 1.2), lv._m_color(Color(0.45, 0.36, 0.24), 0.8), k == 0, k == 0)
	# boat pool inside the water gate (Tide's way in), with a small quay
	for b in [[Vector3(52, -0.3, 20.4), Vector3(4.4, 0.6, 0.3)], [Vector3(49.9, -0.3, 25.2), Vector3(0.3, 0.6, 9.6)], [Vector3(54.1, -0.3, 25.2), Vector3(0.3, 0.6, 9.6)]]:
		lv.box(b[0], b[1], M.stone, false, false)
	lv.block_rect(50.0, 20.5, 54.0, 30.0)
	for l in [Vector3(30, 4.6, 26.5), Vector3(46, 4.6, 3.5), Vector3(62, 4.6, 26.5), Vector3(82.5, 4.6, 10), Vector3(25.5, 4.6, 24)]:
		_fort_lamp(l, 1.8, 10.0)

## The jetty east of the postern, and the motorboat home.
func _jetty() -> void:
	lv.floor_rect(72, 28, 80, 30.5, M.stone, 0.02)
	lv.floor_rect(78, 30, 82, 40, lv.mats.wood, 0.03)
	lv.block_rect(78, 30, 82, 40, false)
	var boat := lv.dress._node(Vector3(84.2, -0.35, 37.0))
	lv.dress._box(boat, Vector3(0, 0, 0), Vector3(2.0, 0.8, 6.0), lv._m_color(Color(0.85, 0.83, 0.78), 0.5))
	lv.dress._box(boat, Vector3(0, 0.6, -0.6), Vector3(1.6, 0.6, 1.6), lv._m_color(Color(0.1, 0.3, 0.2), 0.6))
	lv.lamp(Vector3(80, 2.5, 38), Color(0.6, 0.9, 1.0), 0.8, 6.0)
	# ledge path outside the south wall from the postern to the jetty
	lv.floor_rect(56, 28.5, 78, 30, M.stone, 0.015)

## Searchlight sweeps until the power dies; standing in the pool for ~1.2 s brings the fort down on you.
func tick(dt: float, game) -> void:
	_t += dt
	if keep_light and power_on:
		var aim := Vector3(52.0 + sin(_t * 0.37) * 22.0, 0, 15.0 + sin(_t * 0.61) * 9.0)
		keep_light.look_at(aim, Vector3.UP)
		if game != null and not game.paused and not game.ended and not game.planning and game.started:
			var seen := false
			for c in game.crew:
				if c.alive() and Vector2(c.position.x - aim.x, c.position.z - aim.z).length() < 2.8 and not c.swimming and not c.disguised:
					seen = true; break
			spotted = clampf(spotted + (dt / 1.2 if seen else -dt * 0.5), 0.0, 1.2)
			(keep_cone.material_override as StandardMaterial3D).albedo_color = Color(1, 0.95, 0.8, 0.08).lerp(Color(1, 0.3, 0.2, 0.15), clampf(spotted, 0.0, 1.0))
			if spotted >= 1.0 and not game.alarm_raised:
				var e = game.enemies.filter(func(u): return u.active_enemy())
				if e.size() > 0:
					game.hud.say("HALBERD", "Projecteur! Movement in the courtyard!", 3.0, Color(1.0, 0.55, 0.45))
					for u in e:
						if u.position.distance_to(aim) < 25.0: u.go_alert(aim, false)
					game.raise_alarm(e[0])
				spotted = 0.0

## Otis's charge on the generator: every lamp in the fort dies; the courtyard falls into moonlight.
func wreck() -> void:
	power_on = false
	for l in fort_lights:
		if is_instance_valid(l):
			var lt := l as Light3D
			lt.light_energy = 0.0 if lt is SpotLight3D or lt.position.y > 3.0 else lt.light_energy * 0.12   # candles in the rooms
	if keep_cone: keep_cone.visible = false
	for m in fort_glows: (m as StandardMaterial3D).emission_energy_multiplier = 0.0
	var keep := []
	for p in lv.lamps:
		if not fort.grow(0.5).has_point(Vector2(p.x, p.z)): keep.append(p)
	lv.lamps = keep
	var spark := CPUParticles3D.new(); spark.position = charge_center + Vector3(0, 1.4, 0)
	spark.one_shot = true; spark.emitting = true; spark.amount = 60; spark.lifetime = 1.2; spark.explosiveness = 0.9
	spark.direction = Vector3(0, 1, 0); spark.spread = 80.0; spark.initial_velocity_min = 3.0; spark.initial_velocity_max = 8.0
	spark.gravity = Vector3(0, -9.8, 0); spark.scale_amount_min = 0.05; spark.scale_amount_max = 0.12
	var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; sm.radial_segments = 4; sm.rings = 2
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(1, 0.8, 0.4)
	sm.material = m; spark.mesh = sm; lv.add_child(spark)
	var game = lv.get_parent()
	if game and "enemies" in game:
		game.hud.say("HALBERD", "Les lumières! Who killed the lights?!", 3.0, Color(1.0, 0.55, 0.45))
		for u in game.enemies:
			if u.active_enemy() and fort.has_point(Vector2(u.position.x, u.position.z)) and u.position.distance_to(charge_center) < 22.0:
				u.investigate(charge_center + Vector3(-3, 0, 0))

func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(4.0, 0, 11.0), Vector3(5.4, 0, 12.0), Vector3(2.6, 0, 12.2), Vector3(4.0, 0, 13.2), Vector3(6.6, 0, 10.8)]
	S.crew_yaw = PI / 2
	S.exfil = Rect2(78, 34, 4, 6)
	S.enemies = [
		["guard", Vector3(22.5, 0, 13.0), -PI / 2, null],                                                  # main gate N
		["guard", Vector3(22.5, 0, 17.0), -PI / 2, null],                                                  # main gate S
		["guard", Vector3(26.5, 0, 6.0), 0.0, [Vector3(26.5, 0, 4), Vector3(26.5, 0, 26), Vector3(48, 0, 26)]],   # west wall walk
		["guard", Vector3(44, 0, 4.0), 0.0, [Vector3(30, 0, 4), Vector3(54, 0, 4)]],                       # north wall walk
		["guard", Vector3(31.5, 0, 22.0), 0.0, null],                                                      # guardroom
		["officer", Vector3(50, 0, 16.0), 0.0, [Vector3(50, 0, 16), Vector3(66, 0, 19), Vector3(80, 0, 14), Vector3(66, 0, 19)]],  # duty officer
		["guard", Vector3(61.0, 0, 18.2), 0.0, null],                                                      # residence door
		["guard", Vector3(60.0, 0, 10.0), PI / 2, [Vector3(58, 0, 6), Vector3(64, 0, 14)]],                # residence hall
		["scientist", Vector3(72.5, 0, 6.6), PI, null],                                                    # CYRUS VALE
		["guard", Vector3(69.5, 0, 8.6), -PI / 2, null],                                                   # Vale's bodyguard
		["guard", Vector3(77.0, 0, 21.0), PI / 2, null],                                                   # generator
		["guard", Vector3(76.0, 0, 26.6), 0.0, null],                                                      # postern inside
		["guard", Vector3(66.0, 0, 29.2), PI / 2, [Vector3(57, 0, 29.2), Vector3(77, 0, 29.2)]],           # sea ledge
		["guard", Vector3(80.0, 0, 33.0), PI, null],                                                       # jetty
	]
	S.vip_index = 8
	S.vip_name = "Vale"
	S.hostages = [["wren", Vector3(39.0, 0, 22.5)]]
	S.tapes = Vector3(71.6, 0.85, 5.4)
	S.alarm = Vector3(57.0, 0, 5.0)
	S.reinf = Vector3(-8, 0, 16.0)
	S.intro = [Vector3(60, 0, 40), Vector3(50, 0, 15)]
	S.charge_spot = Vector3(77.6, 0, 21.0)
	S.dogs = [[Vector3(44, 0, 24.0), [Vector3(44, 0, 24), Vector3(70, 0, 24)]]]

static var _shut: StandardMaterial3D
## painted blue louvres (slats with shadow lines), shared by every shutter
static func _shutter_mat() -> StandardMaterial3D:
	if _shut == null:
		var im := Image.create(8, 32, false, Image.FORMAT_RGB8)
		for y in 32:
			var k := y % 4
			var c := Color(0.16, 0.38, 0.62) if k == 0 else (Color(0.07, 0.17, 0.3) if k == 3 else Color(0.12, 0.31, 0.53))
			for x in 8:
				im.set_pixel(x, y, c.darkened(0.35) if x == 0 or x == 7 else c)
		_shut = StandardMaterial3D.new(); _shut.albedo_texture = ImageTexture.create_from_image(im)
		_shut.roughness = 0.6; _shut.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	return _shut

## A lived-in Casbah roof terrace: a low parapet, a water cistern, laundry on a line, a rug airing.
func _roof(x0: float, z0: float, x1: float, z1: float, y: float, rng: RandomNumberGenerator) -> void:
	var cx := (x0 + x1) / 2; var cz := (z0 + z1) / 2
	var w := x1 - x0 + 0.3; var d := z1 - z0 + 0.3
	for e in [[Vector3(cx, y + 0.2, z0 - 0.1), Vector3(w, 0.4, 0.14)], [Vector3(cx, y + 0.2, z1 + 0.1), Vector3(w, 0.4, 0.14)],
			[Vector3(x0 - 0.1, y + 0.2, cz), Vector3(0.14, 0.4, d)], [Vector3(x1 + 0.1, y + 0.2, cz), Vector3(0.14, 0.4, d)]]:
		lv.box(e[0], e[1], M.white, false, false)
	# cistern on short legs
	var tx := x0 + 1.0 + rng.randf() * (x1 - x0 - 2.0); var tz := z0 + 1.0 + rng.randf() * 1.2
	lv.dress._cyl(lv.dress._node(Vector3(tx, y, tz)), Vector3(0, 0.75, 0), 0.45, 0.9, M.steel)
	lv.dress._cyl(lv.dress._node(Vector3(tx, y, tz)), Vector3(0, 0.15, 0), 0.5, 0.3, M.wood)
	# a washing line with clothes
	var lz := z1 - 1.2 - rng.randf() * 1.5
	var lx0 := x0 + 0.8; var lx1 := minf(x1 - 0.8, lx0 + 4.5)
	for lx in [lx0, lx1]: lv.box(Vector3(lx, y + 0.8, lz), Vector3(0.06, 1.6, 0.06), M.wood, false, false)
	lv.box(Vector3((lx0 + lx1) / 2, y + 1.55, lz), Vector3(lx1 - lx0, 0.015, 0.015), M.steel, false, false)
	var cols := [Color(0.92, 0.9, 0.84), Color(0.75, 0.2, 0.15), Color(0.2, 0.35, 0.6), Color(0.85, 0.7, 0.3), Color(0.9, 0.9, 0.9)]
	var x := lx0 + 0.4
	while x < lx1 - 0.4:
		var cw := rng.randf_range(0.35, 0.7); var ch := rng.randf_range(0.45, 0.85)
		lv.box(Vector3(x + cw / 2, y + 1.55 - ch / 2, lz), Vector3(cw, ch, 0.02), lv._m_color(cols[rng.randi() % cols.size()], 0.95), false, false)
		x += cw + rng.randf_range(0.1, 0.35)
	# a patterned rug laid out to air
	if rng.randf() < 0.7:
		var rug := lv._m_color([Color(0.55, 0.12, 0.1), Color(0.18, 0.22, 0.45), Color(0.6, 0.38, 0.12)][rng.randi() % 3], 0.95)
		lv.box(Vector3(x1 - 1.6, y + 0.02, cz), Vector3(1.4, 0.02, 2.0), rug, false, false)
		lv.box(Vector3(x1 - 1.6, y + 0.03, cz), Vector3(1.0, 0.02, 1.6), lv._m_color(Color(0.85, 0.75, 0.5), 0.95), false, false)
