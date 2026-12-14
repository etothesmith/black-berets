class_name Railyard
extends RefCounted
## Mission 4 · The Handler — the 47th Street rail yard, Chicago, 11:20 PM, snow.
## Gaunt (HALBERD's informant handler) meets his man in the switch tower. Take Gaunt alive,
## blow the rail bridge HALBERD uses to move its armored cars, and get back to the Buick.

var lv: Level
var M := {}
var loco: Node3D
var loco_t := 0.0
var beam: SpotLight3D
var beam_cone: MeshInstance3D
var spotted := 0.0
var charge_center := Vector3(100, 0, 12)
var bridge_parts: Array = []
var water_mat: ShaderMaterial

func _init(level: Level) -> void:
	lv = level

func build() -> void:
	M.snow_ground = lv._tex_mat("res://assets/tex/concrete.jpg", 9.0, 0.8, Color(0.82, 0.84, 0.9))
	M.gravel = lv._tex_mat("res://assets/tex/concrete.jpg", 4.0, 0.95, Color(0.36, 0.33, 0.31))
	M.rail = lv._m_color(Color(0.42, 0.4, 0.38), 0.35, 0.85)
	M.tie = lv._m_color(Color(0.2, 0.15, 0.11), 0.95)
	M.steel = lv._m_color(Color(0.18, 0.2, 0.22), 0.5, 0.7)
	M.rust = lv._m_color(Color(0.4, 0.2, 0.1), 0.8, 0.3)
	M.loco = lv._m_color(Color(0.08, 0.09, 0.1), 0.45, 0.5)
	M.stripe = lv._m_color(Color(0.85, 0.75, 0.2), 0.5)
	_environment()
	_ground()
	_tracks()
	_boxcars()
	_buildings()
	_bridge()
	_yard_lights()
	_locomotive()
	lv.dress.rain([Vector4(16, 26, 28, 34), Vector4(38, 24, 52, 34)], true)
	_spawns()

func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.05, 0.06, 0.1)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.4, 0.45, 0.65); e.ambient_light_energy = 0.55
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.1
	e.fog_enabled = true; e.fog_light_color = Color(0.16, 0.18, 0.26); e.fog_density = 0.012
	e.glow_enabled = true; e.glow_intensity = 0.6; e.glow_bloom = 0.05
	Gfx.upgrade(e, true)
	we.environment = e; lv.add_child(we)
	var moon := DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-52, 35, 0)
	moon.light_color = Color(0.65, 0.72, 1.0); moon.light_energy = 0.38; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 70.0
	lv.add_child(moon)

func _ground() -> void:
	lv.floor_rect(-60, -40, 92, 60, M.snow_ground, 0.0)
	lv.floor_rect(-14, 1.5, 92, 22.5, M.gravel, 0.01)
	# the river under the bridge
	water_mat = ShaderMaterial.new(); var sh := Shader.new()
	sh.code = """
shader_type spatial;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float t = TIME;
	vec3 n = normalize(vec3(sin(wp.x * 1.3 + t) * 0.08, 1.0, sin(wp.z * 0.9 - t * 1.2) * 0.08));
	NORMAL = (VIEW_MATRIX * vec4(n, 0.0)).xyz;
	ALBEDO = vec3(0.02, 0.035, 0.05); ROUGHNESS = 0.06; SPECULAR = 0.9;
}
"""
	water_mat.shader = sh
	var w := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(26, 120); w.mesh = pm; w.material_override = water_mat
	w.position = Vector3(105, -2.2, 10); lv.add_child(w)
	lv.block_rect(92, -10, 118, 45)
	# river banks: dark concrete walls
	for x in [92.0, 118.0]: lv.box(Vector3(x, -1.0, 10), Vector3(0.6, 2.6, 120), lv.mats.concrete, false, false)
	lv.floor_rect(118, -40, 170, 60, M.snow_ground, 0.0)

func _tracks() -> void:
	# ties as one MultiMesh (hundreds of them, one draw call)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D
	var bm := BoxMesh.new(); bm.size = Vector3(0.24, 0.1, 2.5); bm.material = M.tie; mm.mesh = bm
	var xs := []
	for z in [4.0, 8.0, 12.0, 16.0, 20.0]:
		var x1 := 118.0 if z == 12.0 else 92.0
		for x in range(-14, int(x1), 1): xs.append(Vector3(x + 0.5, 0.05, z))
	mm.instance_count = xs.size()
	for i in xs.size(): mm.set_instance_transform(i, Transform3D(Basis(), xs[i]))
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; lv.add_child(mi)
	for z in [4.0, 8.0, 12.0, 16.0, 20.0]:
		var x1 := 118.0 if z == 12.0 else 92.0
		var L := x1 + 14.0
		for off in [-0.72, 0.72]:
			lv.box(Vector3(-14 + L / 2, 0.16, z + off), Vector3(L, 0.12, 0.09), M.rail, false, false)
	# switch stands and signals
	for p in [[30.0, 6.0, true], [60.0, 14.0, false], [86.0, 10.0, true]]:
		var n := lv.dress._node(Vector3(p[0], 0, p[1]))
		lv.dress._cyl(n, Vector3(0, 1.6, 0), 0.06, 3.2, M.steel)
		var col: Color = Color(0.2, 1.0, 0.3) if p[2] else Color(1.0, 0.15, 0.1)
		lv.dress._box(n, Vector3(0, 3.2, 0.12), Vector3(0.35, 0.35, 0.2), lv.dress._emis(col, col, 4.0))
		var l := OmniLight3D.new(); l.light_color = col; l.light_energy = 0.8; l.omni_range = 4.0; l.position = Vector3(0, 3.2, 0.3); n.add_child(l)

func _boxcar(x: float, z: float, col: Color, label := "") -> void:
	var b := lv.box(Vector3(x, 2.0, z), Vector3(12.0, 3.0, 2.9), lv._tex_mat("res://assets/tex/container.png", 2.0, 0.7, col), true, true)
	lv.box(Vector3(x, 0.5, z), Vector3(11.0, 0.45, 2.3), lv.mats.trim, false, false)
	lv.box(Vector3(x, 3.6, z), Vector3(12.1, 0.2, 3.0), lv._m_color(Color(0.85, 0.87, 0.92), 0.9), false, false)   # snow on the roof
	for wx in [-4.0, -3.0, 3.0, 4.0]:
		var w := lv.dress._node(Vector3(x + wx, 0.45, z)); lv.dress._cyl(w, Vector3.ZERO, 0.42, 2.5, lv.mats.trim, "z")
	if label != "": lv.label(label, Vector3(x, 2.6, z + 1.47), 0.0, 60, Color(0.9, 0.85, 0.75))

func _boxcars() -> void:
	var cols := [Color(0.45, 0.16, 0.1), Color(0.3, 0.22, 0.15), Color(0.5, 0.3, 0.12), Color(0.2, 0.25, 0.3), Color(0.35, 0.33, 0.3)]
	var i := 0
	for spec in [[2, 4, "ROCK ISLAND"], [16, 4, ""], [44, 4, "SANTA FE"], [70, 4, ""], [8, 8, ""], [36, 8, "ILLINOIS CENTRAL"], [52, 8, ""], [80, 8, ""],
			[4, 16, "MILWAUKEE ROAD"], [24, 16, ""], [62, 16, "GREAT NORTHERN"], [12, 20, ""], [48, 20, ""], [76, 20, "SOUTHERN PACIFIC"]]:
		_boxcar(spec[0], spec[1], cols[i % cols.size()], spec[2]); i += 1

func _room_box(x0: float, z0: float, x1: float, z1: float, door: Array, h: float, mat: Material) -> void:
	lv.floor_rect(x0, z0, x1, z1, lv.mats.wood, 0.02)
	lv.wall(x0, z0, x1, z0, mat, [], h)
	lv.wall(x0, z1, x1, z1, mat, [], h)
	lv.wall(x0, z0, x0, z1, mat, [], h)
	lv.wall(x1, z0, x1, z1, mat, [], h)

func _buildings() -> void:
	# yard office (HALBERD's break room): x 16..28, z 26..34, door on the track side
	lv.floor_rect(16, 26, 28, 34, lv.mats.lino, 0.02)
	lv.wall(16, 26, 28, 26, lv.mats.brick, [[21.5, 22.5]], 3.2)
	lv.wall(16, 34, 28, 34, lv.mats.brick, [], 3.2)
	lv.wall(16, 26, 16, 34, lv.mats.brick, [], 3.2)
	lv.wall(28, 26, 28, 34, lv.mats.brick, [[29.5, 30.5]], 3.2)
	for d in [[22.0, 26.0, "x", false, "Yard office"], [28.0, 30.0, "z", false, "Office side door"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim); lv.add_child(door); lv.doors.append(door)
	lv._room("Yard office", Rect2(16, 26, 12, 8), Color(1.0, 0.85, 0.6), 1.3)
	lv.box(Vector3(22, 0.4, 31), Vector3(4.0, 0.8, 1.4), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(21, 0.82, 31))
	lv.box(Vector3(26.8, 0.8, 32.5), Vector3(1.2, 1.6, 1.0), lv._m_color(Color(0.3, 0.32, 0.3), 0.5, 0.6), true, true)  # stove
	var smoke := lv.dress._node(Vector3(26.8, 3.4, 32.5)); lv.dress._cyl(smoke, Vector3(0, 0.6, 0), 0.15, 1.2, lv.mats.trim)
	lv.dress.steam(Vector3(26.8, 4.0, 32.5))
	lv.label("C&WI YARD OFFICE", Vector3(22, 2.7, 25.88), PI, 46, Color(0.9, 0.85, 0.7))
	# switch tower: two storeys — Gaunt's office on the ground floor, lit windows above
	lv.floor_rect(38, 24, 52, 34, lv.mats.wood, 0.02)
	lv.wall(38, 24, 52, 24, lv.mats.brick, [[44.5, 45.5]], 3.4)
	lv.wall(38, 34, 52, 34, lv.mats.brick, [[47.5, 48.5]], 3.4)
	lv.wall(38, 24, 38, 34, lv.mats.brick, [], 3.4)
	lv.wall(52, 24, 52, 34, lv.mats.brick, [], 3.4)
	lv.wall(38, 29, 46, 29, lv.mats.plaster_c, [[41.5, 42.5]])
	lv.wall(46, 24, 46, 34, lv.mats.plaster_c, [[27.5, 28.5]])
	for d in [[45.0, 24.0, "x", true, "Tower door"], [48.0, 34.0, "x", false, "Tower back door"], [42.0, 29.0, "x", false, "Gaunt's office"], [46.0, 28.0, "z", false, "Lever room"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim); lv.add_child(door); lv.doors.append(door)
	lv._room("Stairwell", Rect2(38, 24, 8, 5), Color(1.0, 0.85, 0.65), 1.0)
	lv._room("Gaunt's office", Rect2(38, 29, 8, 5), Color(1.0, 0.8, 0.5), 1.4)
	lv._room("Lever room", Rect2(46, 24, 6, 10), Color(0.85, 0.95, 1.0), 1.3)
	# interlocking lever frame
	for k in 8:
		var lvr := lv.box(Vector3(47.2 + k * 0.5, 0.7, 31.5), Vector3(0.08, 1.4, 0.08), [lv._m_color(Color(0.8, 0.1, 0.1), 0.4, 0.5), lv._m_color(Color(0.1, 0.2, 0.7), 0.4, 0.5), lv._m_color(Color(0.1, 0.1, 0.1), 0.4, 0.5)][k % 3], false, false)
		lvr.rotation.x = 0.25 if k % 2 else -0.15
	lv.block_rect(46.8, 31.0, 51.0, 32.0)
	# Gaunt's desk: the ledger sits here
	lv.box(Vector3(40.2, 0.4, 32.0), Vector3(1.0, 0.8, 2.2), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(40.2, 0.82, 31.2))
	lv.dress.filing(Vector3(44.6, 0, 33.5), 2, PI)
	lv.dress.poster(Vector3(38.13, 1.8, 31.5), PI / 2, Vector2(1.2, 0.8), Color(0.82, 0.78, 0.65), "SOURCES: CHI-14 · CHI-22 · CHI-31")
	# signal-box lamp on a post, the tower's name on the track side
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.45), 1.6)
	for k in 4: lv.box(Vector3(40.0 + k * 3.2, 2.0, 23.88), Vector3(1.4, 1.0, 0.05), win, false, false)
	lv.label("47TH ST. TOWER", Vector3(45, 3.0, 23.86), PI, 56, Color(0.95, 0.9, 0.75))
	# Gaunt's car and a HALBERD truck behind the tower
	lv.prop("res://assets/cars60/sedan.glb", Vector3(56, 0, 30), 0.0, 1.0)
	lv.prop("res://assets/cars60/van.glb", Vector3(60, 0, 30), 0.0, 1.05)
	# the crew's Buick at the west fence
	lv.prop("res://assets/cars60/wagon.glb", Vector3(-6, 0, 32), PI / 2, 1.0)
	# perimeter fence
	var fence := lv._m_color(Color(0.4, 0.42, 0.44, 0.35), 0.5, 0.7); fence.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lv.box(Vector3(39, 1.0, -4.0), Vector3(106, 2.0, 0.05), fence, true, true)
	lv.box(Vector3(39, 1.0, 38.0), Vector3(106, 2.0, 0.05), fence, true, true)

func _bridge() -> void:
	# a steel through-truss over the river carrying track 12
	var d := lv.dress
	var n := Node3D.new(); n.position = Vector3(105, 0, 12); lv.add_child(n)
	d._box(n, Vector3(0, -0.1, 0), Vector3(26, 0.5, 4.2), M.steel)
	for side in [-2.1, 2.1]:
		d._box(n, Vector3(0, 5.6, side), Vector3(26, 0.4, 0.4), M.steel)
		for k in 7:
			var x := -12.0 + k * 4.0
			d._box(n, Vector3(x, 2.8, side), Vector3(0.35, 5.6, 0.35), M.steel)
			if k < 6:
				var diag := d._box(n, Vector3(x + 2.0, 2.8, side), Vector3(0.25, 6.6, 0.25), M.steel); diag.rotation.z = 0.62 * (1 if k % 2 else -1)
	for k in 7: d._box(n, Vector3(-12.0 + k * 4.0, 5.6, 0), Vector3(0.3, 0.3, 4.2), M.steel)
	# piers
	for x in [-13.0, 0.0, 13.0]: d._box(n, Vector3(x, -1.6, 0), Vector3(2.0, 3.0, 5.0), lv.mats.concrete)
	lv.label("HALBERD SUPPLY · NO TRESPASS", Vector3(92.6, 1.4, 14.2), 0.0, 40, Color(0.9, 0.4, 0.15))
	bridge_parts.append(n)

## Otis's charge: the west span drops into the river.
func wreck() -> void:
	var n: Node3D = bridge_parts[0]
	var tw := n.create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_property(n, "rotation", Vector3(0.25, 0, -0.32), 1.6)
	tw.parallel().tween_property(n, "position", n.position + Vector3(0, -2.6, 0.5), 1.6)
	for k in 2:
		var smoke := CPUParticles3D.new(); smoke.position = charge_center + Vector3(k * 6.0, 1.5, 0)
		smoke.amount = 30; smoke.lifetime = 6.0; smoke.direction = Vector3(0.3, 1, 0); smoke.spread = 15.0
		smoke.initial_velocity_min = 1.5; smoke.initial_velocity_max = 3.0; smoke.gravity = Vector3(0.6, 0.4, 0)
		smoke.scale_amount_min = 2.0; smoke.scale_amount_max = 5.0
		var sm := SphereMesh.new(); sm.radius = 0.6; sm.height = 1.2; sm.radial_segments = 8; sm.rings = 4
		var m := StandardMaterial3D.new(); m.albedo_color = Color(0.1, 0.09, 0.09, 0.35); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; sm.material = m; smoke.mesh = sm
		lv.add_child(smoke)

func _yard_lights() -> void:
	for p in [Vector3(10, 0, 10), Vector3(40, 0, 18), Vector3(70, 0, 10), Vector3(30, 0, 24.5), Vector3(60, 0, 24.5)]:
		var n := lv.dress._node(p)
		lv.dress._cyl(n, Vector3(0, 5, 0), 0.1, 10.0, M.steel)
		lv.dress._box(n, Vector3(0, 10.0, 0), Vector3(1.4, 0.3, 0.5), M.steel)
		lv.dress._box(n, Vector3(0, 9.84, 0), Vector3(1.2, 0.04, 0.4), lv.dress._emis(Color(1, 0.7, 0.35), Color(1, 0.6, 0.25), 4.0))
		var l := lv.lamp(p + Vector3(0, 9.6, 0), Color(1.0, 0.65, 0.3), 3.2, 16.0)
		l.omni_attenuation = 1.6
		lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)

## The yard's switch engine shuttles up and down track 12 with its headlight blazing.
func _locomotive() -> void:
	loco = Node3D.new(); lv.add_child(loco)
	var d := lv.dress
	d._box(loco, Vector3(0, 1.9, 0), Vector3(11.0, 2.6, 2.8), M.loco)
	d._box(loco, Vector3(-3.2, 3.6, 0), Vector3(3.2, 1.4, 2.9), M.loco)
	d._box(loco, Vector3(0, 1.1, 1.42), Vector3(11.0, 0.18, 0.02), M.stripe)
	d._box(loco, Vector3(0, 1.1, -1.42), Vector3(11.0, 0.18, 0.02), M.stripe)
	d._box(loco, Vector3(0, 3.3, 0), Vector3(11.2, 0.15, 2.9), lv._m_color(Color(0.85, 0.87, 0.92), 0.9))
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.5), 1.4)
	d._box(loco, Vector3(-3.2, 3.8, 1.46), Vector3(1.2, 0.6, 0.02), win)
	for wx in [-4.0, -2.6, 2.6, 4.0]:
		d._cyl(loco, Vector3(wx, 0.55, 0), 0.5, 2.6, lv.mats.trim, "z")
	var head := Node3D.new(); head.position = Vector3(5.6, 2.6, 0); loco.add_child(head)
	beam = SpotLight3D.new(); beam.light_color = Color(1.0, 0.95, 0.8); beam.light_energy = 10.0
	beam.spot_range = 34.0; beam.spot_angle = 12.0; beam.shadow_enabled = false; head.add_child(beam)
	beam_cone = MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.2; cm.bottom_radius = 4.5; cm.height = 26.0
	cm.cap_top = false; cm.cap_bottom = false; beam_cone.mesh = cm
	var bm := StandardMaterial3D.new(); bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bm.albedo_color = Color(1, 0.95, 0.8, 0.08); bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bm.cull_mode = BaseMaterial3D.CULL_DISABLED
	beam_cone.material_override = bm; beam_cone.position = Vector3(0, 0, -13); beam_cone.rotation.x = -PI / 2
	beam.add_child(beam_cone)
	var hum := AudioStreamPlayer3D.new(); var st: AudioStreamOggVorbis = load("res://assets/sfx/train_pass.ogg")
	if st: st.loop = true
	hum.stream = st; hum.volume_db = -6.0; hum.unit_size = 6.0; hum.max_distance = 40.0; loco.add_child(hum); hum.autoplay = true

func tick(dt: float, game) -> void:
	loco_t += dt
	var span := 86.0
	var ph := fmod(loco_t * 3.5, span * 2.0)
	var x := ph if ph < span else span * 2.0 - ph
	var dirx := 1.0 if ph < span else -1.0
	loco.position = Vector3(x - 6.0, 0, 12.0)
	loco.rotation.y = 0.0 if dirx > 0 else PI
	beam.rotation = Vector3(-0.12, -PI / 2, 0)
	if game == null or game.paused or game.planning or game.ended: return
	var bpos: Vector3 = beam.global_position
	var bdir: Vector3 = -beam.global_transform.basis.z
	var seen := false
	for c in game.crew:
		if not c.alive(): continue
		var to: Vector3 = (c.position + Vector3(0, 0.8, 0)) - bpos
		if to.length() > 32.0: continue
		if rad_to_deg(bdir.angle_to(to.normalized())) < 8.0 and not (c.crouched and game.is_dark(c.position)):
			if game.los(bpos, c.position + Vector3(0, 1.0, 0)): seen = true; break
	spotted = clampf(spotted + (dt / 1.2 if seen else -dt * 0.5), 0.0, 1.2)
	(beam_cone.material_override as StandardMaterial3D).albedo_color = Color(1, 0.95, 0.8, 0.08).lerp(Color(1, 0.3, 0.2, 0.16), clampf(spotted, 0.0, 1.0))
	if spotted >= 1.0 and not game.alarm_raised:
		var e = game.enemies.filter(func(u): return u.active_enemy())
		if e.size() > 0:
			game.hud.say("HALBERD", "Engineer here — I got people on the tracks! Sound the yard!", 3.0, Color(1.0, 0.55, 0.45))
			for u in e:
				if u.position.distance_to(bpos) < 35.0: u.go_alert(bpos + bdir * 12.0, false)
			game.raise_alarm(e[0])
		spotted = 0.0

func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(-3.0, 0, 30.0), Vector3(-4.2, 0, 28.8), Vector3(-5.4, 0, 30.2), Vector3(-4.0, 0, 31.4)]
	S.crew_yaw = PI / 2
	S.exfil = Rect2(-9, 28.5, 7, 7)
	S.enemies = [
		["guard", Vector3(10, 0, 24.6), 0.0, [Vector3(4, 0, 24.6), Vector3(34, 0, 24.6)]],          # yard path
		["guard", Vector3(22, 0, 25.2), PI, null],                                                  # yard office door
		["guard", Vector3(19, 0, 30.5), PI / 2, null],                                              # in the office
		["guard", Vector3(25, 0, 32.5), -PI / 2, null],                                             # by the stove
		["guard", Vector3(30, 0, 6.0), 0.0, [Vector3(24, 0, 6.0), Vector3(58, 0, 6.0)]],            # between tracks 4 and 8
		["guard", Vector3(56, 0, 18.0), PI, [Vector3(66, 0, 18.0), Vector3(30, 0, 18.0)]],          # between tracks 16 and 20
		["guard", Vector3(45, 0, 23.2), PI, null],                                                  # tower door
		["general", Vector3(41, 0, 31.5), PI / 2, null],                                            # GAUNT
		["guard", Vector3(44.5, 0, 32.6), -PI / 2, null],                                           # Gaunt's man
		["guard", Vector3(49, 0, 26.0), 0.0, null],                                                 # lever room
		["guard", Vector3(84, 0, 6.0), 0.0, [Vector3(76, 0, 2.5), Vector3(90, 0, 2.5), Vector3(90, 0, 21), Vector3(76, 0, 21)]],  # bridge approach
		["guard", Vector3(91, 0, 14.6), -PI / 2, null],                                             # bridge sentry
		["guard", Vector3(58, 0, 31.5), PI, null],                                                  # by the cars
	]
	S.vip_index = 7
	S.vip_name = "Gaunt"
	S.hostages = []
	S.tapes = Vector3(40.2, 0.85, 32.6)
	S.alarm = Vector3(38.4, 0, 26.5)
	S.reinf = Vector3(70, 0, 36.0)
	S.intro = [Vector3(96, 0, 14), Vector3(44, 0, 26)]
	S.charge_spot = Vector3(91.2, 0, 10.0)
	S.dogs = [[Vector3(34, 0, 14), [Vector3(26, 0, 14), Vector3(56, 0, 14), Vector3(56, 0, 10), Vector3(26, 0, 10)]]]
