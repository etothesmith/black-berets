class_name Lumberyard
extends RefCounted
## Mission 0 · Lumberyard Drills — West Oakland, spring 1969, 10:30 PM.
## Captain Rhodes tests the three veterans she just hired. Party volunteers play HALBERD,
## everybody shoots paint, and she coaches each move over the radio as the crew reaches it.

var lv: Level
var M := {}
var charge_center := Vector3(40, 0, 49)
var _t := 0.0
var stage := 0
var _said := {}

func _init(level: Level) -> void:
	lv = level

func build() -> void:
	M.dirt = lv._tex_mat("res://assets/tex/concrete.jpg", 16.0, 0.97, Color(0.66, 0.54, 0.4))
	M.lumber = _lumber_mat(Color(0.74, 0.62, 0.47))
	M.lumber_old = _lumber_mat(Color(0.52, 0.45, 0.37))
	M.planks = lv._tex_mat("res://assets/tex/planks.png", 1.4, 0.85, Color(0.95, 0.82, 0.62))
	M.planks_dark = lv._tex_mat("res://assets/tex/planks.png", 1.4, 0.9, Color(0.6, 0.5, 0.38))
	M.sticker = lv._m_color(Color(0.16, 0.12, 0.09), 0.9)
	M.post = lv._m_color(Color(0.3, 0.22, 0.15), 0.9)
	M.steel = lv._m_color(Color(0.3, 0.31, 0.32), 0.45, 0.7)
	M.band = lv._m_color(Color(0.32, 0.33, 0.35), 0.35, 0.85)
	M.tin = lv._tex_mat("res://assets/tex/corrugated.png", 2.0, 0.6, Color(0.62, 0.6, 0.56))
	_environment()
	_street()
	_yard()
	_stacks()
	_sawmill()
	_office()
	_tower()
	_paint_marks()
	_spawns()

func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.06, 0.05, 0.1)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.42, 0.38, 0.62); e.ambient_light_energy = 0.55
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.15
	e.fog_enabled = true; e.fog_light_color = Color(0.16, 0.12, 0.2); e.fog_density = 0.01
	e.glow_enabled = true; e.glow_intensity = 0.6; e.glow_bloom = 0.05
	Gfx.upgrade(e, true)
	we.environment = e; lv.add_child(we)
	var moon := DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-50, -40, 0)
	moon.light_color = Color(0.62, 0.66, 1.0); moon.light_energy = 0.4; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 70.0
	lv.add_child(moon)

func _street() -> void:
	lv.floor_rect(-60, -40, 140, 90, M.dirt, 0.0)
	lv.floor_rect(-14, -4, 110, 1.5, lv.mats.sidewalk, 0.005)
	lv.floor_rect(-14, 1.5, 110, 8.5, lv.mats.asphalt, 0.01)
	lv.floor_rect(-14, 8.5, 110, 11.0, lv.mats.sidewalk, 0.005)
	for z in [1.5, 8.5]: lv.box(Vector3(48, 0.07, z), Vector3(124, 0.14, 0.18), lv.mats.curb, false, false)
	# West Oakland Victorians and a corner store across Wood Street
	var row := [[-14.0, 2.0, "tenement_side"], [2.0, 14.0, "storefront_side"], [14.0, 30.0, "tenement_side"], [30.0, 46.0, "brick_side"], [46.0, 62.0, "tenement_side"], [62.0, 80.0, "storefront_side"], [80.0, 110.0, "tenement_side"]]
	for b in row:
		var x0: float = b[0]; var x1: float = b[1]
		lv.box(Vector3((x0 + x1) / 2, 3.6, -10.0), Vector3(x1 - x0 - 0.1, 7.2, 12.0), lv.mats.brick_dark)
		lv._facade(x0, x1, -4.0, lv.mats[b[2]], 0.0)
	lv.dress.neon(Vector3(8.0, 3.0, -3.85), 0.0, "WOOD ST. MARKET", Color(0.35, 1.0, 0.45), 80)
	lv.dress.poster(Vector3(24.0, 1.8, -3.9), 0.0, Vector2(1.6, 1.0), Color(0.9, 0.85, 0.7), "FREE BREAKFAST FOR CHILDREN — ST. AUGUSTINE'S, 7 AM")
	for x in [-6.0, 16.0, 38.0, 60.0, 84.0]:
		var n := lv.dress._node(Vector3(x, 0, 9.8))
		lv.dress._cyl(n, Vector3(0, 2.5, 0), 0.07, 5.0, M.post)
		lv.dress._box(n, Vector3(0, 5.0, -0.5), Vector3(0.35, 0.16, 0.7), lv.mats.trim)
		lv.dress._box(n, Vector3(0, 4.98, -0.12), Vector3(0.09, 0.09, 0.3), M.post)
		lv.dress._box(n, Vector3(0, 4.9, -0.6), Vector3(0.28, 0.04, 0.5), lv.dress._emis(Color(1, 0.8, 0.5), Color(1, 0.72, 0.4), 3.0))
		lv.lamp(Vector3(x, 4.7, 8.8), Color(1.0, 0.72, 0.42), 1.6, 10.0)
	lv.dress.hydrant(Vector3(12, 0, 9.4)); lv.dress.mailbox(Vector3(30, 0, 9.4)); lv.dress.trash_can(Vector3(46, 0, 9.6))
	lv.dress.phone_booth(Vector3(4, 0, -2.5))
	lv.prop("res://assets/cars60/sedan.glb", Vector3(-4, 0, 3.0), PI / 2, 1.0)
	lv.prop("res://assets/cars60/wagon.glb", Vector3(52, 0, 7.0), -PI / 2, 1.0)
	lv.prop("res://assets/cars60/van.glb", Vector3(70, 0, 3.0), PI / 2, 1.0)
	for x in [-10.0, 94.0]: lv.dress.palm(Vector3(x, 0, -3.0), 9.0)

func _yard() -> void:
	# chain-link fence around the yard, gate on Wood Street at x 18..24
	var fence := lv._m_color(Color(0.5, 0.52, 0.54, 0.3), 0.5, 0.7); fence.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	fence.cull_mode = BaseMaterial3D.CULL_DISABLED
	lv.box(Vector3(13.0, 1.3, 12.0), Vector3(10.0, 2.6, 0.05), fence, true, true)
	lv.box(Vector3(57.0, 1.3, 12.0), Vector3(66.0, 2.6, 0.05), fence, true, true)
	lv.box(Vector3(8.0, 1.3, 37.0), Vector3(0.05, 2.6, 50.0), fence, true, true)
	lv.box(Vector3(90.0, 1.3, 37.0), Vector3(0.05, 2.6, 50.0), fence, true, true)
	lv.box(Vector3(49.0, 1.3, 62.0), Vector3(82.0, 2.6, 0.05), fence, true, true)
	for x in range(8, 91, 4):
		lv.box(Vector3(x, 1.4, 12.0), Vector3(0.08, 2.8, 0.08), M.steel, false, false)
		lv.box(Vector3(x, 1.4, 62.0), Vector3(0.08, 2.8, 0.08), M.steel, false, false)
	for z in range(12, 63, 4):
		lv.box(Vector3(8.0, 1.4, z), Vector3(0.08, 2.8, 0.08), M.steel, false, false)
		lv.box(Vector3(90.0, 1.4, z), Vector3(0.08, 2.8, 0.08), M.steel, false, false)
	# open gate leaf swung inward
	var leaf := lv.box(Vector3(18.4, 1.3, 14.6), Vector3(0.05, 2.6, 5.2), fence, false, false)
	leaf.rotation.y = 0.3
	lv.label("MORENO LUMBER · WEST OAKLAND", Vector3(31.0, 2.9, 11.95), PI, 56, Color(0.95, 0.88, 0.7))
	lv.box(Vector3(31.0, 2.9, 11.98), Vector3(7.5, 0.7, 0.04), lv._m_color(Color(0.32, 0.16, 0.08), 0.8), false, false)

## Timber stacks in rows: they block sight, the aisles are the routes.
func _stacks() -> void:
	var spots := []
	for row in [[18.0, 22.0], [28.0, 32.0]]:
		for x in [14.0, 22.0, 30.0, 48.0, 56.0, 64.0, 72.0, 80.0]:
			spots.append(Vector3(x, 0, (row[0] + row[1]) / 2.0))
	for x in [56.0, 64.0]: spots.append(Vector3(x, 0, 40.0))
	spots.append(Vector3(16.0, 0, 46.0)); spots.append(Vector3(16.0, 0, 54.0))
	var rng := RandomNumberGenerator.new(); rng.seed = 69
	for p in spots:
		var h := rng.randf_range(1.6, 2.9); var w := 5.6; var d := 3.0
		lv.box(p + Vector3(0, h / 2, 0), Vector3(w, h, d), M.lumber if rng.randf() < 0.65 else M.lumber_old)
		# steel bands, like a real mill bundle
		for bx in [-1.6, 1.6]:
			lv.box(p + Vector3(bx, h / 2, 0), Vector3(0.05, h + 0.02, d + 0.03), M.band, false, false)
			lv.box(p + Vector3(bx, h + 0.005, 0), Vector3(0.05, 0.02, d + 0.03), M.band, false, false)
		# dunnage: the stack sits on dark cross-timbers
		for dx in [-2.2, 0.0, 2.2]: lv.box(p + Vector3(dx, 0.06, 0), Vector3(0.22, 0.12, d + 0.3), M.sticker, false, false)
		# a few loose boards on top, for a less boxy silhouette
		for k in 2:
			var b := lv.box(p + Vector3(rng.randf_range(-1.5, 1.5), h + 0.05, rng.randf_range(-0.8, 0.8)), Vector3(4.2, 0.08, 0.28), M.planks, false, false)
			b.rotation.y = rng.randf_range(-0.25, 0.25)
	# work lamps on poles between the rows (pools of light to avoid)
	for p in [Vector3(26, 0, 25), Vector3(60, 0, 25), Vector3(40, 0, 36), Vector3(76, 0, 40)]:
		var n := lv.dress._node(p)
		lv.dress._cyl(n, Vector3(0, 2.6, 0), 0.08, 5.2, M.post)
		lv.dress._box(n, Vector3(0, 5.25, 0), Vector3(0.6, 0.12, 0.08), M.post)
		lv.dress._box(n, Vector3(0.25, 4.95, 0), Vector3(0.24, 0.24, 0.24), lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.78, 0.45), 4.0))
		lv.lamp(p + Vector3(0.25, 4.7, 0), Color(1.0, 0.75, 0.45), 2.0, 11.0)
		lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)

## The old sawmill shed: open-fronted, tin roof, the big blade — Otis's practice target.
func _sawmill() -> void:
	var x0 := 32.0; var x1 := 48.0; var z0 := 44.0; var z1 := 56.0
	lv.floor_rect(x0, z0, x1, z1, lv.mats.concrete, 0.02)
	lv.wall(x0, z1, x1, z1, M.planks_dark, [], 3.6)
	lv.wall(x0, z0, x0, z1, M.planks_dark, [[48.0, 50.0]], 3.6)
	lv.wall(x1, z0, x1, z1, M.planks_dark, [], 3.6)
	for x in [x0 + 0.2, 40.0, x1 - 0.2]: lv.box(Vector3(x, 1.8, z0 + 0.2), Vector3(0.3, 3.6, 0.3), M.post)
	# open rafters instead of a roof, so the tactics camera sees inside
	for z in [46.0, 50.0, 54.0]: lv.box(Vector3(40, 3.7, z), Vector3(16.4, 0.22, 0.22), M.post, false, false)
	lv.box(Vector3(40, 3.9, 50), Vector3(0.25, 0.25, 12.4), M.post, false, false)
	lv._room("Old sawmill", Rect2(x0, z0, x1 - x0, z1 - z0), Color(1.0, 0.8, 0.55), 1.2)
	# saw bench + blade
	lv.box(Vector3(40, 0.45, 51.5), Vector3(7.0, 0.9, 1.2), M.steel)
	var blade := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.9; cm.bottom_radius = 0.9; cm.height = 0.03
	blade.mesh = cm; blade.material_override = lv._m_color(Color(0.7, 0.72, 0.74), 0.25, 1.0)
	blade.position = Vector3(40, 1.1, 51.5); blade.rotation.z = PI / 2; lv.add_child(blade)
	lv.dress.spinners.append([blade, 5.0, "x"])
	for k in 4: lv.box(Vector3(34.5 + k * 0.5, 0.15 + k * 0.0, 54.6), Vector3(0.4, 0.3, 2.0), M.planks, false, false)

## Foreman's office: where Captain Rhodes left her stopwatch.
func _office() -> void:
	var x0 := 72.0; var x1 := 82.0; var z0 := 48.0; var z1 := 56.0
	lv.floor_rect(x0, z0, x1, z1, lv.mats.wood, 0.02)
	lv.wall(x0, z0, x1, z0, lv.mats.plaster_g, [[76.5, 77.5]])
	lv.wall(x0, z1, x1, z1, lv.mats.plaster_g)
	lv.wall(x0, z0, x0, z1, lv.mats.plaster_g)
	lv.wall(x1, z0, x1, z1, lv.mats.plaster_g)
	var door := Door.new(); door.setup(lv, Vector3(77.0, 0, 48.0), "x", false, "Foreman's office", lv.mats.door, lv.mats.trim)
	lv.add_child(door); lv.doors.append(door)
	lv._room("Foreman's office", Rect2(x0, z0, x1 - x0, z1 - z0), Color(1.0, 0.85, 0.6), 1.2)
	lv.box(Vector3(77.0, 0.4, 54.3), Vector3(2.2, 0.8, 1.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(76.2, 0.82, 54.3))
	lv.dress.filing(Vector3(80.8, 0, 50.0), 2, -PI / 2)
	lv.dress.poster(Vector3(77.0, 2.0, 55.86), PI, Vector2(1.8, 1.2), Color(0.12, 0.12, 0.12), "ALL POWER TO THE PEOPLE")
	lv.label("OFFICE", Vector3(77.0, 2.95, 47.85), PI, 40)
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.45), 1.2)
	for x in [74.0, 80.0]: lv.box(Vector3(x, 1.6, 47.88), Vector3(1.4, 1.0, 0.04), win, false, false)

## Loading dock with a lookout post — Sol's long shot.
func _tower() -> void:
	# the Captain's covered porch (as in the briefing painting): plank deck, posts, rail, tin roof
	var deck := lv.box(Vector3(64.0, 0.55, 52.0), Vector3(6.0, 1.1, 4.0), M.planks_dark)
	for x in [61.2, 66.8]:
		for z in [50.2, 53.8]:
			lv.box(Vector3(x, 1.9, z), Vector3(0.22, 3.8, 0.22), M.post, false, false)
	lv.box(Vector3(64.0, 1.6, 50.1), Vector3(5.8, 0.1, 0.1), M.post, false, false)
	for z in [50.2, 53.8]: lv.box(Vector3(64.0, 3.75, z), Vector3(6.2, 0.18, 0.18), M.post, false, false)
	for k in 3: lv.box(Vector3(60.4, 0.12 + k * 0.36, 52.6), Vector3(0.9, 0.06, 1.6), M.planks, false, false)
	lv.lamp(Vector3(64.0, 3.4, 51.0), Color(1.0, 0.78, 0.5), 1.4, 7.0)
	_captain(Vector3(64.6, 1.1, 50.9), deg_to_rad(200.0))
	# pallets stacked by the porch
	for k in 5:
		var pl := lv.box(Vector3(58.6, 0.08 + k * 0.17, 49.0), Vector3(1.2, 0.14, 1.0), M.planks, false, false)
		pl.rotation.y = randf_range(-0.08, 0.08)
	lv.block_rect(58.0, 48.4, 59.2, 49.6)
	var tw := lv.dress._node(Vector3(86.0, 0, 16.0))
	for x in [-1.0, 1.0]:
		for z in [-1.0, 1.0]: lv.dress._box(tw, Vector3(x, 2.6, z), Vector3(0.16, 5.2, 0.16), M.post)
	lv.dress._box(tw, Vector3(0, 5.25, 0), Vector3(2.8, 0.16, 2.8), M.planks_dark)
	lv.dress._box(tw, Vector3(0, 6.5, 0), Vector3(3.0, 0.14, 3.0), M.tin)
	lv.block_rect(84.6, 14.6, 87.4, 17.4)
	lv.lamp(Vector3(86.0, 4.8, 16.0), Color(1, 0.85, 0.6), 1.4, 8.0)
	# the paint range: plank targets on sawhorses near the lookout
	for k in 3:
		var n := lv.dress._node(Vector3(66.0 + k * 3.0, 0, 46.0))
		lv.dress._box(n, Vector3(0, 0.5, 0), Vector3(1.6, 0.1, 0.12), M.post)
		lv.dress._box(n, Vector3(0, 1.1, 0), Vector3(0.9, 1.2, 0.06), M.planks)
		lv.dress._box(n, Vector3(0, 1.15, -0.04), Vector3(0.35, 0.35, 0.02), lv._m_color([Color(0.1, 0.6, 0.25), Color(0.95, 0.75, 0.1), Color(0.85, 0.15, 0.1)][k], 0.6))

## Captain Ella Rhodes watches the drill from the porch with her stopwatch.
func _captain(p: Vector3, yaw: float) -> void:
	var m := Outfit.make("overlord"); m.position = p; m.rotation.y = yaw; lv.add_child(m)
	var ap: AnimationPlayer = m.find_child("AnimationPlayer", true, false)
	if ap:
		for a in ["Idle_Talking", "Idle"]:
			if ap.has_animation(a):
				ap.play(a); break
	var tag := Label3D.new(); tag.text = "CAPT. RHODES"; tag.font_size = 40; tag.outline_size = 10
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED; tag.no_depth_test = true; tag.modulate = Color(0.96, 0.82, 0.4)
	tag.position = p + Vector3(0, 2.15, 0); lv.add_child(tag)

func _paint_marks() -> void:
	# rain puddles catching the work lamps
	var pud := StandardMaterial3D.new(); pud.albedo_color = Color(0.1, 0.1, 0.16, 0.42); pud.roughness = 0.03; pud.metallic = 0.3
	pud.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var prng := RandomNumberGenerator.new(); prng.seed = 7
	for i in 14:
		var mi := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 1.0; cm.bottom_radius = 1.0; cm.height = 0.005; cm.radial_segments = 14
		mi.mesh = cm; mi.material_override = pud
		mi.position = Vector3(prng.randf_range(12, 86), 0.02, prng.randf_range(14, 60))
		mi.scale = Vector3(prng.randf_range(0.6, 1.8), 1, prng.randf_range(0.4, 1.0)); mi.rotation.y = prng.randf() * PI; lv.add_child(mi)
	var cols := [Color(0.1, 0.65, 0.3), Color(0.98, 0.78, 0.12), Color(0.85, 0.15, 0.12)]
	var rng := RandomNumberGenerator.new(); rng.seed = 1969
	for i in 26:
		var p := Vector3(rng.randf_range(12, 86), 0.03, rng.randf_range(14, 60))
		var mi := MeshInstance3D.new(); var cm := CylinderMesh.new()
		var r := rng.randf_range(0.08, 0.22); cm.top_radius = r; cm.bottom_radius = r; cm.height = 0.01; cm.radial_segments = 10
		mi.mesh = cm; mi.material_override = lv._m_color(cols[i % 3], 0.4); mi.position = p
		mi.scale = Vector3(rng.randf_range(0.8, 1.6), 1, rng.randf_range(0.6, 1.2)); lv.add_child(mi)

## Fresh-sawn lumber: board faces with gaps and stickers on the long sides, end grain on the ends.
func _lumber_mat(base: Color) -> ShaderMaterial:
	var sh := Shader.new()
	sh.code = """
shader_type spatial;
uniform vec3 base;
varying vec3 wp; varying vec3 wn;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void vertex(){ wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment(){
	vec3 c = base; float rough = 0.85;
	float bh = 0.16;                       // board thickness
	float row = floor(wp.y / bh);
	float fy = fract(wp.y / bh);
	if (abs(wn.y) > 0.5) {                 // top: boards running along x
		float bw = 0.3; float col = floor(wp.z / bw); float fz = fract(wp.z / bw);
		c *= 0.85 + 0.3 * h(vec2(col, 7.0));
		c *= 0.85 + 0.15 * sin(wp.x * 9.0 + h(vec2(col, 3.0)) * 20.0);
		c *= smoothstep(0.0, 0.06, fz) * smoothstep(1.0, 0.94, fz) * 0.6 + 0.4;
	} else if (abs(wn.x) > 0.5) {          // end grain: a grid of board ends with rings
		float bw = 0.3; float col = floor(wp.z / bw); float fz = fract(wp.z / bw);
		vec2 q = vec2(fz - 0.5, fy - 0.5) * vec2(1.0, 0.55);
		float ring = 0.5 + 0.5 * sin(length(q + vec2(h(vec2(col, row)) - 0.5, 0.3)) * 60.0);
		c = mix(base * 1.08, base * 0.82, ring * 0.5) * (0.85 + 0.3 * h(vec2(col, row)));
		float gap = smoothstep(0.0, 0.07, fz) * smoothstep(1.0, 0.93, fz) * smoothstep(0.0, 0.09, fy) * smoothstep(1.0, 0.91, fy);
		c *= mix(0.5, 1.0, gap);
	} else {                               // long side: board edges with gaps, stickers every 4 rows
		c *= 0.92 + 0.16 * h(vec2(row, 5.0));
		c *= 0.95 + 0.05 * sin(wp.x * 5.0 + row * 3.1);
		float gap = smoothstep(0.0, 0.1, fy) * smoothstep(1.0, 0.9, fy);
		c *= mix(0.55, 1.0, gap);
	}
	ALBEDO = c; ROUGHNESS = rough;
}
"""
	var m := ShaderMaterial.new(); m.shader = sh; var lb := base.srgb_to_linear(); m.set_shader_parameter("base", Vector3(lb.r, lb.g, lb.b))
	return m

## Coaching: the Captain talks the crew through each move as they reach it.
func tick(dt: float, game) -> void:
	_t += dt
	if game == null or game.ended or not game.started: return
	var down := func(i): return i < game.enemies.size() and not game.enemies[i].active_enemy()
	var lines := [
		[9.0, func(): return true, "First lesson: tap Deacon, tap the ground to move. Stay out of the lamplight and CROUCH when you're close to a cone."],
		[0.0, func(): return game.crew[0].position.z > 13.0, "You're in. Sentry on the fence line. Deacon — WHISTLE him into the dark, then tap him to sneak up and take him."],
		[0.0, func(): return down.call(0), "Clean. Now tie him — or carry him behind the timber. A volunteer who finds a body sounds the alarm."],
		[0.0, func(): return game.crew[1].position.z > 24.0 or down.call(1), "Lookout on the tower by the fence, Sol. Select her and fire a SLEEPER round. Silent."],
		[0.0, func(): return down.call(2), "Good shot, Sol. Nobody heard a thing. Otis: the old sawmill is yours. Plant your paint charge."],
		[0.0, func(): return game.crew.any(func(c): return c.position.distance_to(Vector3(40, 0, 44)) < 9.0) and not down.call(3) and not down.call(4), func(): return down.call(3) or down.call(4), "Two by the sawmill. Tap PLAN, give each of you one move, then GO — all at once."],
		[0.0, func(): return game.fuel_blown, "That's a sawmill painted in Party colors. Last thing: my stopwatch is in the foreman's office. Bring it to the gate."],
		[0.0, func(): return game.tapes_taken, "Clock's stopped. Back out the gate on Wood Street."],
	]
	if stage >= lines.size(): return
	var L: Array = lines[stage]
	# a lesson the player already got past on their own is skipped silently
	if L.size() > 3 and L[2].call():
		stage += 1; return
	if _t > L[0] and L[1].call():
		game.hud.say("CAPTAIN", L[L.size() - 1], 7.0)
		stage += 1

## Otis's charge: paint bombs. The sawmill gets Panther green, gold and red.
func wreck() -> void:
	var cols := [Color(0.1, 0.65, 0.3), Color(0.98, 0.78, 0.12), Color(0.85, 0.15, 0.12)]
	var i := 0
	for c in lv.get_children():
		if c is MeshInstance3D and (c as Node3D).position.distance_to(charge_center) < 9.0 and (c as Node3D).position.y < 3.7:
			(c as MeshInstance3D).material_override = lv._m_color(cols[i % 3], 0.5); i += 1
	for k in 3:
		var p := CPUParticles3D.new(); p.position = charge_center + Vector3(-4 + k * 4, 1.2, 0)
		p.one_shot = true; p.emitting = true; p.amount = 70; p.lifetime = 2.2; p.explosiveness = 0.95
		p.direction = Vector3(0, 1, 0); p.spread = 70.0; p.initial_velocity_min = 4.0; p.initial_velocity_max = 9.0
		p.gravity = Vector3(0, -9.8, 0); p.scale_amount_min = 0.1; p.scale_amount_max = 0.25
		var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; sm.radial_segments = 6; sm.rings = 3
		var m := StandardMaterial3D.new(); m.albedo_color = cols[k]; m.emission_enabled = true; m.emission = cols[k]; m.emission_energy_multiplier = 0.6
		sm.material = m; p.mesh = sm; lv.add_child(p)

func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(20.0, 0, 5.0), Vector3(18.6, 0, 6.2), Vector3(21.6, 0, 6.4)]
	S.crew_yaw = 0.0
	S.exfil = Rect2(16, 2, 10, 7)
	S.enemies = [
		["guard", Vector3(30.0, 0, 14.5), PI / 2, [Vector3(12, 0, 14.5), Vector3(44, 0, 14.5)]],   # fence-line sentry (whistle lesson)
		["guard", Vector3(40.0, 0, 26.0), 0.0, [Vector3(38, 0, 25), Vector3(38, 0, 36), Vector3(86, 0, 36), Vector3(86, 0, 25)]],  # aisle patrol
		["guard", Vector3(86.0, 0, 19.5), PI, null],                                                  # lookout by the tower (sleeper lesson)
		["guard", Vector3(38.5, 0, 42.5), PI / 2, null],                                              # sawmill pair (PLAN lesson)
		["guard", Vector3(41.5, 0, 42.5), -PI / 2, null],
		["guard", Vector3(77.0, 0, 46.0), 0.0, [Vector3(70, 0, 46), Vector3(86, 0, 46)]],              # office walk
	]
	S.vip_index = -1
	S.hostages = []
	S.tapes = Vector3(77.4, 0.85, 54.3)
	S.alarm = Vector3(64.0, 0, 49.5)
	S.reinf = Vector3(104, 0, 5.0)
	S.intro = [Vector3(60, 0, 4), Vector3(40, 0, 30)]
	S.charge_spot = Vector3(40.0, 0, 46.2)
	S.dogs = []
