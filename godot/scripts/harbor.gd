class_name Harbor
extends RefCounted
## Mission 2 · Terminal Island, Port of Los Angeles, dawn.
## Land is z < 30 (concrete apron), the harbor is z > 30. Built from Level helpers.

var lv: Level
var M := {}
var boat: Node3D
var boat_t := 22.0   # the boat starts far down the quay
var beam: SpotLight3D
var beam_cone: MeshInstance3D
var spotted := 0.0
var water_mat: ShaderMaterial
var fuel_blown := false
var ship_lights: Array = []
var crane_pos := Vector3.ZERO
var _crane_a := 1.0

func _init(level: Level) -> void:
	lv = level

func _tm(path: String, scale: float, rough := 0.8, tint := Color.WHITE, metal := 0.0) -> StandardMaterial3D:
	var m := lv._tex_mat(path, scale, rough, tint); m.metallic = metal
	return m

func build() -> void:
	M.corr = _tm("res://assets/tex/corrugated.png", 3.0, 0.55, Color(0.75, 0.8, 0.82), 0.45)
	M.corr_dark = _tm("res://assets/tex/corrugated.png", 3.0, 0.6, Color(0.42, 0.44, 0.46), 0.4)
	M.planks = _tm("res://assets/tex/planks.png", 3.0, 0.75)
	M.hull = lv._m_color(Color(0.1, 0.11, 0.12), 0.6, 0.3)
	M.hull_red = lv._m_color(Color(0.45, 0.1, 0.08), 0.7)
	M.white = lv._m_color(Color(0.85, 0.84, 0.8), 0.6)
	M.crane = lv._m_color(Color(0.85, 0.55, 0.1), 0.5, 0.4)
	M.tank = lv._m_color(Color(0.78, 0.78, 0.74), 0.45, 0.5)
	M.fence = lv._m_color(Color(0.4, 0.42, 0.44), 0.5, 0.7)
	M.rubber = lv._m_color(Color(0.05, 0.05, 0.05), 0.9)
	_environment()
	_ground_and_water()
	_warehouse()
	_container_yard()
	_freighter()
	_crane(Vector3(86, 0, 27))
	_fuel_dump()
	_trailer()
	_quay_details()
	_patrol_boat()
	_backlot()
	_spawns()

# ---------------------------------------------------------------- sky, light, water
func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	var sky := Sky.new(); var ps := ProceduralSkyMaterial.new()
	ps.sky_top_color = Color(0.12, 0.16, 0.32); ps.sky_horizon_color = Color(0.85, 0.48, 0.36)
	ps.ground_horizon_color = Color(0.7, 0.45, 0.4); ps.ground_bottom_color = Color(0.1, 0.1, 0.14)
	ps.sun_angle_max = 12.0; ps.sun_curve = 0.08
	sky.sky_material = ps; e.sky = sky; e.background_mode = Environment.BG_SKY
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.42, 0.42, 0.58); e.ambient_light_energy = 0.42
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 0.82
	e.fog_enabled = true; e.fog_light_color = Color(0.45, 0.36, 0.42); e.fog_density = 0.0045; e.fog_sky_affect = 0.25
	e.glow_enabled = true; e.glow_intensity = 0.55; e.glow_bloom = 0.04
	Gfx.upgrade(e, false)
	we.environment = e; lv.add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-14, -105, 0)  # low, from the east
	sun.light_color = Color(1.0, 0.62, 0.4); sun.light_energy = 0.85; sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 70.0
	lv.add_child(sun)

func _ground_and_water() -> void:
	var conc := lv._tex_mat("res://assets/tex/concrete.jpg", 11.0, 0.85, Color(0.78, 0.76, 0.74))
	lv.floor_rect(-60, -60, 170, 30, conc, 0.0)
	# quay edge: a raised concrete lip with a rubber fender line, black water beyond
	lv.box(Vector3(55, 0.12, 29.85), Vector3(130, 0.24, 0.3), lv.mats.curb, false, false)
	for x in range(-8, 120, 4):
		lv.box(Vector3(x, -0.4, 30.05), Vector3(0.5, 0.8, 0.25), M.rubber, false, false)
	lv.block_rect(-10, 30, 120, 68)
	_water_plane(Vector3(55, -0.55, 72), Vector2(260, 120))
	# seawall face so the water edge has depth
	lv.box(Vector3(55, -0.3, 30.1), Vector3(130, 0.7, 0.2), lv.mats.concrete, false, false)

func _water_plane(center: Vector3, size: Vector2) -> void:
	water_mat = ShaderMaterial.new(); var sh := Shader.new()
	sh.code = """
shader_type spatial;
render_mode specular_schlick_ggx;
uniform vec3 deep : source_color = vec3(0.04, 0.09, 0.13);
uniform vec3 sky : source_color = vec3(0.95, 0.6, 0.45);
varying vec3 wp;
float h(vec2 p, float t) {
	return sin(p.x * 0.9 + t * 1.3) * 0.5 + sin(p.y * 1.3 - t * 1.1 + p.x * 0.4) * 0.35 + sin((p.x + p.y) * 2.7 + t * 2.2) * 0.15;
}
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float t = TIME;
	float e = 0.05;
	float hx = h(wp.xz + vec2(e, 0.0), t) - h(wp.xz - vec2(e, 0.0), t);
	float hz = h(wp.xz + vec2(0.0, e), t) - h(wp.xz - vec2(0.0, e), t);
	vec3 n = normalize(vec3(-hx * 0.9, 1.0, -hz * 0.9));
	NORMAL = (VIEW_MATRIX * vec4(n, 0.0)).xyz;
	float fres = pow(1.0 - clamp(dot(normalize(CAMERA_POSITION_WORLD - wp), n), 0.0, 1.0), 3.0);
	ALBEDO = mix(deep, sky * 0.55, fres * 0.85 + 0.08);
	ROUGHNESS = 0.08; METALLIC = 0.0; SPECULAR = 0.9;
}
"""
	water_mat.shader = sh
	var mi := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = size; pm.subdivide_width = 2; pm.subdivide_depth = 2
	mi.mesh = pm; mi.material_override = water_mat; mi.position = center; lv.add_child(mi)

# ---------------------------------------------------------------- warehouse 7
func _warehouse() -> void:
	lv.floor_rect(18, 4, 46, 22, lv.mats.concrete, 0.02)
	lv.floor_rect(18, 4, 26, 11, lv.mats.lino, 0.03)
	var W = M.corr
	lv.wall(18, 4, 46, 4, W, [[39.5, 40.5]], 4.2)            # north wall, door at x 40
	lv.wall(18, 22, 46, 22, W, [[30.0, 34.0]], 4.2)          # south wall, roll-up opening x 30–34
	lv.wall(18, 4, 18, 22, W, [[13.5, 14.5]], 4.2)           # west wall, side door at z 14
	lv.wall(46, 4, 46, 22, W, [], 4.2)
	lv.wall(18, 11, 26, 11, lv.mats.plaster_c, [[21.5, 22.5]])   # office partition
	lv.wall(26, 4, 26, 11, lv.mats.plaster_c)
	# raised roll-up door above the opening
	lv.box(Vector3(32, 3.7, 22), Vector3(4.2, 1.0, 0.3), M.corr_dark, false, false)
	for d in [[40.0, 4.0, "x", false, "North door"], [18.0, 14.0, "z", true, "Side door"], [22.0, 11.0, "x", false, "Office"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Kline's office", Rect2(18, 4, 8, 7), Color(1.0, 0.82, 0.55), 1.3)
	lv._room("Warehouse 7", Rect2(26, 4, 20, 18), Color(1.0, 0.85, 0.6), 1.6)
	var whl: OmniLight3D = lv.rooms[-1].light; whl.omni_range = 16.0
	lv.lamp(Vector3(22, 2.7, 16), Color(1.0, 0.8, 0.55), 1.1, 8.0)
	# crate stacks (cover), pallets of stolen goods
	var crate := lv._m_color(Color(0.55, 0.42, 0.26), 0.8)
	for c in [[29, 8, 2], [29, 15, 1], [37, 8, 2], [37, 16, 1], [43, 12, 2], [22, 18, 1], [42, 19, 1]]:
		for k in int(c[2]):
			lv.box(Vector3(c[0], 0.6 + k * 1.2, c[1]), Vector3(1.8, 1.2, 1.8), crate, k == 0, k == 0)
		lv.label("PROPERTY OF H.S.C.", Vector3(c[0], 0.7, c[1] + 0.91), 0.0, 20, Color(0.1, 0.08, 0.05))
	# office: desk, lamp, the medicine case sits here
	lv.box(Vector3(20.6, 0.4, 6.2), Vector3(2.2, 0.8, 1.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(21.4, 0.82, 6.0))
	lv.dress.filing(Vector3(24.6, 0, 4.45), 2)
	lv.dress.poster(Vector3(19.0, 1.8, 4.13), 0, Vector2(1.3, 0.9), Color(0.85, 0.8, 0.65), "MANIFEST — SS CORONADO — SAILS 0700")
	lv.label("WAREHOUSE 7", Vector3(32, 4.0, 22.2), 0.0, 120, Color(0.95, 0.92, 0.85))
	# a forklift by the opening
	var fk := Node3D.new(); fk.position = Vector3(35.5, 0, 19.5); lv.add_child(fk)
	lv.dress._box(fk, Vector3(0, 0.6, 0), Vector3(1.2, 1.0, 2.0), lv._m_color(Color(0.85, 0.65, 0.1), 0.5))
	lv.dress._box(fk, Vector3(0, 1.6, -0.3), Vector3(1.1, 0.1, 1.2), lv.mats.trim)
	lv.dress._box(fk, Vector3(0, 1.2, 1.15), Vector3(0.9, 2.2, 0.12), lv.mats.trim)
	lv.block_rect(34.8, 18.3, 36.2, 20.8)

# ---------------------------------------------------------------- containers (the stealth maze)
const BOX_COLS := [Color(0.62, 0.15, 0.1), Color(0.12, 0.3, 0.5), Color(0.15, 0.4, 0.3), Color(0.7, 0.5, 0.12), Color(0.45, 0.45, 0.47), Color(0.55, 0.3, 0.15)]
func container(p: Vector3, along_x: bool, col: Color, stack := 1) -> void:
	var size := Vector3(6.1, 2.6, 2.44) if along_x else Vector3(2.44, 2.6, 6.1)
	var m := lv._tex_mat("res://assets/tex/container.png", 1.6, 0.55, col); m.metallic = 0.35
	for k in stack:
		var b := lv.box(p + Vector3(0, 1.3 + k * 2.6, 0), size, m, k == 0, k == 0)
		if k > 0: b.rotation.y = randf_range(-0.02, 0.02)

func _container_yard() -> void:
	var i := 0
	for row in [[52.0, 2.5], [52.0, 9.5], [52.0, 16.5]]:
		for k in 3:
			var x: float = row[0] + k * 7.4
			if row[1] == 9.5 and k == 1: continue   # a gap: a crossing lane
			container(Vector3(x, 0, row[1]), true, BOX_COLS[i % BOX_COLS.size()], 1 + int((i * 7) % 3 == 0))
			i += 1
	for z in [6.0, 13.0, 20.0]:
		container(Vector3(76.5, 0, z), false, BOX_COLS[i % BOX_COLS.size()], 2 if z == 13.0 else 1); i += 1
	container(Vector3(60.0, 0, 23.5), true, BOX_COLS[2], 1)

# ---------------------------------------------------------------- the freighter SS Coronado
func _freighter() -> void:
	var n := Node3D.new(); n.position = Vector3(84, 0, 40); lv.add_child(n)
	var d := lv.dress
	d._box(n, Vector3(0, 1.4, 0), Vector3(64, 5.0, 12), M.hull)
	d._box(n, Vector3(0, -0.9, 0), Vector3(64.2, 0.6, 12.2), M.hull_red)
	d._box(n, Vector3(0, 4.0, 0), Vector3(62, 0.3, 11.4), lv.mats.concrete)
	# bow taper
	var bow := d._box(n, Vector3(-33, 1.6, 0), Vector3(6, 4.6, 8.5), M.hull); bow.rotation.y = PI / 4
	# superstructure aft with lit portholes
	d._box(n, Vector3(22, 7.0, 0), Vector3(10, 6.0, 9), M.white)
	d._box(n, Vector3(22, 10.4, 0), Vector3(7, 1.2, 8), M.white)
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.75, 0.45), 1.6)
	for k in 6: d._box(n, Vector3(17.5 + k * 1.6, 7.8, -4.52), Vector3(0.8, 0.6, 0.05), win)
	d._cyl(n, Vector3(25, 13.0, 0), 1.2, 4.0, M.hull_red)
	# cargo hatches + a hanging pallet (the case is meant for this hold)
	for x in [-20.0, -8.0, 4.0]: d._box(n, Vector3(x, 4.5, 0), Vector3(8, 0.8, 7), lv._m_color(Color(0.25, 0.3, 0.28), 0.6))
	lv.label("SS CORONADO", Vector3(84 - 26, 2.6, 33.95), 0.0, 160, Color(0.9, 0.88, 0.8))
	var mast := lv.dress._emis(Color(1, 0.3, 0.2), Color(1, 0.2, 0.1), 3.0)
	d._box(n, Vector3(-28, 9.0, 0), Vector3(0.3, 10.0, 0.3), M.white)
	d._box(n, Vector3(-28, 14.2, 0), Vector3(0.4, 0.4, 0.4), mast)
	ship_lights.append(mast)
	# gangway to the quay
	var g := d._box(n, Vector3(-6, 2.0, -7.2), Vector3(1.4, 0.15, 6.0), M.planks); g.rotation.x = 0.45

# ---------------------------------------------------------------- gantry crane
func _crane(p: Vector3) -> void:
	var n := Node3D.new(); n.position = p; lv.add_child(n)
	var d := lv.dress
	M.crane.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	crane_pos = p
	for lx in [-4.0, 4.0]:
		for lz in [-4.0, 12.0]:
			d._box(n, Vector3(lx, 7.0, lz), Vector3(0.8, 14.0, 0.8), M.crane)
	d._box(n, Vector3(0, 14.2, 4), Vector3(9.5, 1.2, 17), M.crane)
	d._box(n, Vector3(0, 14.6, 18), Vector3(2.0, 0.8, 26), M.crane)      # boom over the water
	d._box(n, Vector3(0, 12.4, 6.0), Vector3(3.0, 2.4, 3.0), M.crane)    # cab
	for lx in [-4.0, 4.0]: lv.block_rect(p.x + lx - 0.5, p.z - 4.5, p.x + lx + 0.5, p.z - 3.5)
	var l := SpotLight3D.new(); l.position = Vector3(0, 13.5, 0); l.rotation_degrees = Vector3(-90, 0, 0)
	l.light_color = Color(1.0, 0.75, 0.45); l.light_energy = 3.0; l.spot_range = 22.0; l.spot_angle = 28.0
	n.add_child(l); lv.lamps.append(Vector3(p.x, 0, p.z))

# ---------------------------------------------------------------- fuel dump (bonus target)
var fuel_center := Vector3(104, 0, 8)
var tanks: Array = []
var charge_center := Vector3(104, 0, 8)
func wreck() -> void:
	wreck_tanks()

## After Otis's charge: tanks burst into charred shells, each one burning.
func wreck_tanks() -> void:
	var char_m := lv._m_color(Color(0.06, 0.05, 0.05), 0.95)
	for n in tanks:
		var t: Node3D = n
		for c in t.get_children():
			if c is MeshInstance3D: (c as MeshInstance3D).material_override = char_m
		var tw := t.create_tween().set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
		tw.tween_property(t, "scale", Vector3(1.15, 0.45, 1.15), 0.35)
		tw.parallel().tween_property(t, "rotation", Vector3(randf_range(-0.2, 0.2), randf() * 2.0, randf_range(-0.2, 0.2)), 0.35)
		var fire := CPUParticles3D.new(); fire.position = t.position + Vector3(0, 3.2, 0)
		fire.amount = 40; fire.lifetime = 1.4; fire.direction = Vector3(0, 1, 0); fire.spread = 18.0
		fire.initial_velocity_min = 1.5; fire.initial_velocity_max = 3.5; fire.gravity = Vector3(0.4, 2.0, 0)
		fire.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; fire.emission_sphere_radius = 1.6
		fire.scale_amount_min = 1.2; fire.scale_amount_max = 2.6
		var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; sm.radial_segments = 8; sm.rings = 4
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; sm.material = m; fire.mesh = sm
		var g := Gradient.new(); g.set_color(0, Color(1, 0.85, 0.4, 0.9)); g.add_point(0.4, Color(1, 0.35, 0.08, 0.7)); g.set_color(1, Color(0.1, 0.08, 0.08, 0.0))
		fire.color_ramp = g; lv.add_child(fire)
		var smoke := CPUParticles3D.new(); smoke.position = t.position + Vector3(0, 5.0, 0)
		smoke.amount = 24; smoke.lifetime = 5.0; smoke.direction = Vector3(0.2, 1, 0); smoke.spread = 10.0
		smoke.initial_velocity_min = 1.5; smoke.initial_velocity_max = 2.5; smoke.gravity = Vector3(0.6, 0.3, 0)
		smoke.scale_amount_min = 2.0; smoke.scale_amount_max = 4.5
		var sm2 := SphereMesh.new(); sm2.radius = 0.6; sm2.height = 1.2; sm2.radial_segments = 8; sm2.rings = 4
		var m2 := StandardMaterial3D.new(); m2.albedo_color = Color(0.08, 0.07, 0.07, 0.35); m2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; sm2.material = m2; smoke.mesh = sm2
		var curve := Curve.new(); curve.add_point(Vector2(0, 0.4)); curve.add_point(Vector2(1, 2.2)); smoke.scale_amount_curve = curve
		lv.add_child(smoke)
		var l := OmniLight3D.new(); l.light_color = Color(1, 0.5, 0.15); l.light_energy = 2.5; l.omni_range = 14.0; l.position = t.position + Vector3(0, 4, 0); lv.add_child(l)
		lv.dress.flickers.append([l, Label3D.new(), 2.5, randf() * 5.0])
func _fuel_dump() -> void:
	var d := lv.dress
	M.fence.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; M.fence.albedo_color.a = 0.35
	for t in [Vector3(100, 0, 5), Vector3(108, 0, 5), Vector3(104, 0, 11.5)]:
		var n := Node3D.new(); n.position = t; lv.add_child(n); tanks.append(n)
		d._cyl(n, Vector3(0, 3.0, 0), 2.6, 6.0, M.tank)
		d._cyl(n, Vector3(0, 6.1, 0), 2.3, 0.3, M.tank)
		d._box(n, Vector3(0, 3.0, 2.62), Vector3(0.12, 6.0, 0.05), lv.mats.trim)
		lv.label("FLAMMABLE", t + Vector3(0, 2.6, 2.64), 0.0, 60, Color(0.85, 0.15, 0.1))
		lv.block_rect(t.x - 2.7, t.z - 2.7, t.x + 2.7, t.z + 2.7)
		var sb := StaticBody3D.new(); var cs := CollisionShape3D.new(); var cy := CylinderShape3D.new(); cy.radius = 2.6; cy.height = 6.0
		cs.shape = cy; sb.add_child(cs); sb.position = t + Vector3(0, 3, 0); lv.add_child(sb)
	for k in 10:
		var bp := Vector3(97 + (k % 5) * 0.75, 0, 13.5 + (k / 5) * 0.75)
		var bn := Node3D.new(); bn.position = bp; lv.add_child(bn)
		d._cyl(bn, Vector3(0, 0.45, 0), 0.3, 0.9, lv._m_color([Color(0.6, 0.12, 0.08), Color(0.12, 0.25, 0.45)][k % 2], 0.6, 0.3))
	lv.block_rect(96.6, 13.1, 100.8, 15.2)
	# chain-link fence with a gate gap on the west side
	for e in [[95, 1, 113, 1], [95, 17, 113, 17], [113, 1, 113, 17], [95, 1, 95, 7], [95, 11, 95, 17]]:
		var horiz: bool = e[1] == e[3]
		var L: float = (e[2] - e[0]) if horiz else (e[3] - e[1])
		lv.box(Vector3((e[0] + e[2]) / 2.0, 0.9, (e[1] + e[3]) / 2.0), Vector3(L if horiz else 0.06, 1.8, 0.06 if horiz else L), M.fence, true, true)
	lv.lamp(Vector3(104, 5.0, 16), Color(1.0, 0.7, 0.35), 2.2, 12.0)

# ---------------------------------------------------------------- Kline's trailer
func _trailer() -> void:
	lv.box(Vector3(86, 1.4, 7), Vector3(8, 2.8, 3.2), lv._m_color(Color(0.82, 0.8, 0.72), 0.7), true, true)
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.5), 1.2)
	for x in [83.5, 88.5]: lv.box(Vector3(x, 1.8, 8.63), Vector3(1.4, 0.8, 0.05), win, false, false)
	lv.label("HALBERD · HARBOR SECURITY", Vector3(86, 2.5, 8.64), 0.0, 44, Color(0.85, 0.35, 0.12))
	lv.lamp(Vector3(86, 3.2, 9.5), Color(1.0, 0.85, 0.6), 1.3, 7.0)

# ---------------------------------------------------------------- quay dressing
func _quay_details() -> void:
	var d := lv.dress
	for x in range(0, 118, 8):
		var b := Node3D.new(); b.position = Vector3(x + 2, 0, 29.3); lv.add_child(b)
		d._cyl(b, Vector3(0, 0.35, 0), 0.22, 0.7, lv.mats.trim)
		d._cyl(b, Vector3(0, 0.72, 0), 0.3, 0.08, lv.mats.trim)
	# sodium quay lamps
	for x in [6.0, 24.0, 44.0, 64.0, 100.0, 116.0]:
		var n := Node3D.new(); n.position = Vector3(x, 0, 28.2); lv.add_child(n)
		d._cyl(n, Vector3(0, 3.5, 0), 0.07, 7.0, lv.mats.trim)
		d._box(n, Vector3(0, 7.0, 0.4), Vector3(0.5, 0.2, 0.9), lv.mats.trim)
		d._box(n, Vector3(0, 6.88, 0.5), Vector3(0.4, 0.04, 0.6), lv.dress._emis(Color(1, 0.7, 0.3), Color(1, 0.6, 0.2), 4.0))
		lv.lamp(Vector3(x, 6.5, 28.8), Color(1.0, 0.62, 0.25), 2.4, 13.0)
	# the Party skiff at the seawall (insertion and exfil)
	var sk := Node3D.new(); sk.position = Vector3(1.5, -0.35, 32.2); sk.rotation.y = 0.15; lv.add_child(sk)
	d._box(sk, Vector3(0, 0, 0), Vector3(5.0, 0.7, 1.8), lv._m_color(Color(0.2, 0.25, 0.2), 0.7))
	d._box(sk, Vector3(-1.6, 0.5, 0), Vector3(0.8, 0.5, 0.6), lv.mats.trim)
	# ladder up the seawall
	d._box(lv.dress._node(Vector3(2.5, 0, 30.2)), Vector3(0, -0.2, 0), Vector3(0.7, 0.9, 0.08), M.fence)
	# gulls of steam from a vent, coiled ropes, a lifebuoy
	d.steam(Vector3(48, 0, 3))
	for p in [Vector3(14, 0, 28.6), Vector3(70, 0, 28.6)]:
		var r := d._node(p); d._cyl(r, Vector3(0, 0.1, 0), 0.5, 0.2, lv._m_color(Color(0.6, 0.5, 0.35), 0.9))
	# HALBERD vehicles by Kline's trailer and the gate
	lv.prop("res://assets/cars60/van.glb", Vector3(92.5, 0, 12.5), 0.0, 1.05)
	lv.prop("res://assets/cars60/sedan.glb", Vector3(79.5, 0, 2.0), PI / 2, 1.0)
	lv.prop("res://assets/cars60/wagon.glb", Vector3(10.0, 0, 2.5), PI / 2, 1.0)
	# harbor gate in the east
	lv.label("PORT OF LOS ANGELES · TERMINAL ISLAND", Vector3(60, 0.05, -2.5), 0.0, 90, Color(0.9, 0.85, 0.7))

# ---------------------------------------------------------------- patrol boat with searchlight
func _patrol_boat() -> void:
	boat = Node3D.new(); lv.add_child(boat)
	var d := lv.dress
	d._box(boat, Vector3(0, 0.0, 0), Vector3(2.4, 1.0, 7.0), lv._m_color(Color(0.3, 0.32, 0.34), 0.5, 0.3))
	d._box(boat, Vector3(0, 0.9, -0.6), Vector3(1.8, 1.2, 2.2), M.white)
	d._box(boat, Vector3(0, 1.6, -0.6), Vector3(1.9, 0.1, 2.3), lv.mats.trim)
	lv.label("HALBERD", Vector3(0, 0.25, 0), 0.0, 40, Color(0.9, 0.35, 0.12))
	var mast := Node3D.new(); mast.position = Vector3(0, 2.1, 0.8); boat.add_child(mast)
	beam = SpotLight3D.new(); beam.light_color = Color(1.0, 0.97, 0.88); beam.light_energy = 9.0
	beam.spot_range = 30.0; beam.spot_angle = 11.0; beam.spot_attenuation = 0.5; beam.shadow_enabled = false
	mast.add_child(beam)
	# visible beam volume
	beam_cone = MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.15; cm.bottom_radius = 4.0; cm.height = 22.0
	cm.cap_top = false; cm.cap_bottom = false; beam_cone.mesh = cm
	var bm := StandardMaterial3D.new(); bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; bm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bm.albedo_color = Color(1, 0.95, 0.8, 0.09); bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bm.cull_mode = BaseMaterial3D.CULL_DISABLED
	beam_cone.material_override = bm; beam_cone.position = Vector3(0, 0, -11); beam_cone.rotation.x = -PI / 2
	beam.add_child(beam_cone)

func _beam_aim(dirx: float, sweep: float) -> Vector3:
	return Vector3(boat.position.x + sin(sweep) * 14.0 + dirx * 4.0, 0, 22.0 - cos(sweep) * 4.0)

## Boat runs the quay back and forth; the beam sweeps the apron. A crew member caught standing
## in the beam for ~1.3 s alerts the dock (HALBERD guards converge), then trips the alarm.
func tick(dt: float, game) -> void:
	if water_mat: pass
	boat_t += dt
	var span := 92.0
	var ph := fmod(boat_t * 2.2, span * 2.0)
	var x := ph if ph < span else span * 2.0 - ph
	var dirx := 1.0 if ph < span else -1.0
	boat.position = Vector3(x - 4.0, -0.3 + sin(boat_t * 1.7) * 0.06, 35.5)
	boat.rotation = Vector3(sin(boat_t * 1.3) * 0.03, -PI / 2 * dirx, sin(boat_t * 1.1) * 0.02)
	# beam: aimed at the apron, sweeping
	var sweep := sin(boat_t * 0.55) * 0.75
	var aim := _beam_aim(dirx, sweep)
	beam.look_at(aim, Vector3.UP)
	# the crane fades away when the camera is looking at the ground around it
	var cam := lv.get_viewport().get_camera_3d()
	if cam:
		var o := cam.global_position; var f := -cam.global_transform.basis.z
		var tgt := o + f * (-o.y / f.y if f.y < -0.05 else 30.0)
		var near := Vector2(tgt.x - crane_pos.x, tgt.z - crane_pos.z).length() < 30.0 and o.y > 8.0
		_crane_a += ((0.18 if near else 1.0) - _crane_a) * (1.0 - exp(-4.0 * dt))
		M.crane.albedo_color.a = _crane_a
	for l in ship_lights:
		(l as StandardMaterial3D).emission_energy_multiplier = 3.0 if fmod(boat_t, 1.6) < 0.8 else 0.4
	if game == null or game.paused or game.planning or game.ended: return
	var seen := false
	var bpos: Vector3 = beam.global_position
	var bdir: Vector3 = -beam.global_transform.basis.z
	for c in game.crew:
		if not c.alive(): continue
		var to: Vector3 = (c.position + Vector3(0, 0.8, 0)) - bpos
		if to.length() > 30.0: continue
		if rad_to_deg(bdir.angle_to(to.normalized())) < 7.5 and not (c.crouched and game.is_dark(c.position)):
			seen = true
			break
	spotted = clampf(spotted + (dt / 1.3 if seen else -dt * 0.5), 0.0, 1.2)
	(beam_cone.material_override as StandardMaterial3D).albedo_color = Color(1, 0.95, 0.8, 0.09).lerp(Color(1, 0.3, 0.2, 0.16), clampf(spotted, 0.0, 1.0))
	if spotted >= 1.0 and not game.alarm_raised:
		var e = game.enemies.filter(func(u): return u.active_enemy())
		if e.size() > 0:
			game.hud.say("HALBERD", "Boat to shore — movement on the dock! Light 'em up!", 3.0, Color(1.0, 0.55, 0.45))
			for u in e:
				if u.position.distance_to(aim) < 30.0: u.go_alert(aim, false)
			game.raise_alarm(e[0])
		spotted = 0.0

# ---------------------------------------------------------------- north: rail spur, fence, backdrop
func _backlot() -> void:
	var d := lv.dress
	var rail := lv._m_color(Color(0.3, 0.28, 0.26), 0.4, 0.8)
	var tie := lv._m_color(Color(0.25, 0.18, 0.12), 0.9)
	for z in [-5.3, -3.9]: lv.box(Vector3(55, 0.08, z), Vector3(130, 0.12, 0.1), rail, false, false)
	for x in range(-8, 120, 1): lv.box(Vector3(x, 0.03, -4.6), Vector3(0.25, 0.06, 2.2), tie, false, false)
	var cols := [Color(0.45, 0.16, 0.1), Color(0.3, 0.22, 0.15), Color(0.5, 0.3, 0.12), Color(0.2, 0.25, 0.3)]
	for k in 5:
		var x: float = [6.0, 20.0, 34.0, 66.0, 80.0][k]
		var car := lv.box(Vector3(x, 2.0, -4.6), Vector3(12.0, 3.0, 3.0), lv._tex_mat("res://assets/tex/container.png", 2.0, 0.7, cols[k % 4]), true, true)
		lv.box(Vector3(x, 0.45, -4.6), Vector3(11.0, 0.5, 2.4), lv.mats.trim, false, false)
		for wx in [-4.0, -3.0, 3.0, 4.0]:
			var w := d._node(Vector3(x + wx, 0.42, -4.6)); d._cyl(w, Vector3.ZERO, 0.42, 2.6, lv.mats.trim, "z")
	lv.label("SOUTHERN PACIFIC", Vector3(20, 2.6, -3.08), 0.0, 70, Color(0.9, 0.85, 0.75))
	# perimeter fence with barbed top
	lv.box(Vector3(55, 1.2, -11.0), Vector3(130, 2.4, 0.06), M.fence, true, true)
	for x in range(-8, 120, 4): lv.box(Vector3(x, 1.25, -11.0), Vector3(0.1, 2.5, 0.1), M.fence, false, false)
	# backdrop: cannery and shed silhouettes beyond the fence
	var back := [[-2, 14, 9, "STARKIST"], [16, 12, 7, ""], [32, 20, 12, "VAN CAMP SEA FOOD CO."], [56, 14, 8, ""], [74, 16, 10, "PORT OF L.A."], [94, 22, 13, ""], [116, 12, 9, ""]]
	for b in back:
		var w: float = b[1]; var h: float = b[2]
		lv.box(Vector3(b[0] + w / 2, h / 2, -19.0), Vector3(w, h, 12.0), M.corr_dark if int(b[0]) % 2 == 0 else lv.mats.concrete, false, false)
		if b[3] != "": lv.label(b[3], Vector3(b[0] + w / 2, h - 1.6, -12.95), 0.0, 120, Color(0.9, 0.82, 0.6))
		var win := lv.dress._emis(Color(1, 0.8, 0.5), Color(1, 0.75, 0.4), 0.9)
		for k in int(w / 3):
			if randf() < 0.45: lv.box(Vector3(b[0] + 1.5 + k * 3, h * 0.55, -12.98), Vector3(1.2, 0.8, 0.05), win, false, false)
	# a smokestack with a red aviation light
	var st := d._node(Vector3(40, 0, -22)); d._cyl(st, Vector3(0, 14, 0), 1.2, 28.0, lv.mats.brick, "y", 1.6)
	var red := lv.dress._emis(Color(1, 0.2, 0.1), Color(1, 0.15, 0.1), 3.0); d._box(st, Vector3(0, 28.3, 0), Vector3(0.5, 0.5, 0.5), red); ship_lights.append(red)
	d.steam(Vector3(40, 28.5, -22))

# ---------------------------------------------------------------- spawns
func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(3.0, 0, 28.0), Vector3(4.4, 0, 27.4), Vector3(1.6, 0, 27.2), Vector3(5.6, 0, 28.2)]
	S.crew_yaw = 0.0
	S.exfil = Rect2(-1, 25.5, 8, 4.5)
	S.enemies = [
		["guard", Vector3(34, 0, 26.5), 0.0, [Vector3(20, 0, 26.5), Vector3(48, 0, 26.5)]],             # quay walk west
		["guard", Vector3(70, 0, 27.0), 0.0, [Vector3(50, 0, 27.0), Vector3(96, 0, 27.0)]],             # quay walk east
		["guard", Vector3(32, 0, 23.2), PI, null],                                                       # roll-up door
		["guard", Vector3(33, 0, 12.0), 0.0, [Vector3(33, 0, 12), Vector3(40, 0, 6.5), Vector3(42, 0, 16)]],   # warehouse floor
		["guard", Vector3(23.5, 0, 8.0), PI / 2, null],                                                  # office
		["guard", Vector3(24.0, 0, 17.5), -PI / 2, [Vector3(24, 0, 17.5), Vector3(24, 0, 13)]],          # side aisle
		["guard", Vector3(56, 0, 6.0), 0.0, [Vector3(50, 0, 6.0), Vector3(72, 0, 6.0)]],                 # container lane 1
		["guard", Vector3(70, 0, 13.0), PI, [Vector3(72, 0, 13.0), Vector3(50, 0, 13.0)]],               # container lane 2
		["guard", Vector3(73.5, 0, 20.0), PI / 2, null],                                                 # yard corner
		["officer", Vector3(84, 0, 10.5), 0.0, [Vector3(84, 0, 10.5), Vector3(86, 0, 21), Vector3(66, 0, 21), Vector3(84, 0, 10.5)]],   # KLINE
		["guard", Vector3(88.5, 0, 10.2), 0.0, null],                                                    # Kline's bodyguard
		["guard", Vector3(94.5, 0, 9.0), -PI / 2, null],                                                 # fuel dump gate
		["guard", Vector3(110, 0, 15.5), PI, [Vector3(110, 0, 15.5), Vector3(98, 0, 3), Vector3(111, 0, 3)]],  # inside the fence
	]
	S.vip_index = 9
	S.hostages = []
	S.tapes = Vector3(20.6, 0.95, 6.2)
	S.alarm = Vector3(82.5, 0, 8.8)
	S.reinf = Vector3(118, 0, 0)
	S.intro = [Vector3(100, 0, 26), Vector3(60, 0, 18)]
	S.charge_spot = Vector3(95.5, 0, 9.0)
