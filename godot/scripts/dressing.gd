class_name Dressing
extends RefCounted
## Hand-built set dressing for Central Avenue, Dec 1969: things that say "LA, Black
## neighborhood, late sixties" at a glance, plus the props the mission revolves around.
## Everything is built from primitives with shared materials (cheap on phones).

var lv: Level
var M := {}
var spinners: Array = []     # [node, speed] reels that turn
var blinkers: Array = []     # [material, base energy, rate, phase]
var flickers: Array = []     # [light, material, base]

func _init(level: Level) -> void:
	lv = level
	M.iron = _m(Color(0.12, 0.17, 0.15), 0.55, 0.5)
	M.steel = _m(Color(0.45, 0.46, 0.48), 0.4, 0.7)
	M.dark = _m(Color(0.06, 0.06, 0.07), 0.6, 0.3)
	M.paper = _m(Color(0.9, 0.88, 0.8), 0.95)
	M.brass = _m(Color(0.75, 0.58, 0.25), 0.3, 0.8)
	M.red = _m(Color(0.62, 0.08, 0.06), 0.5)
	M.wood = _m(Color(0.35, 0.22, 0.13), 0.7)
	M.cream = _m(Color(0.85, 0.8, 0.68), 0.8)
	M.green_shade = _emis(Color(0.1, 0.45, 0.25), Color(0.15, 0.6, 0.3), 0.6)
	M.bulb = _emis(Color(1, 0.85, 0.6), Color(1, 0.75, 0.45), 3.0)
	M.trunk = _m(Color(0.28, 0.22, 0.16), 0.95)
	M.frond = _m(Color(0.12, 0.2, 0.1), 0.9)
	M.glass = _m(Color(0.25, 0.32, 0.35, 0.35), 0.1); M.glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	M.mail = _m(Color(0.1, 0.22, 0.45), 0.5)
	M.olive = _m(Color(0.3, 0.33, 0.22), 0.6)

func _m(c: Color, rough := 0.8, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal
	return m

func _emis(c: Color, e: Color, energy: float) -> StandardMaterial3D:
	var m := _m(c, 0.4); m.emission_enabled = true; m.emission = e; m.emission_energy_multiplier = energy
	return m

func _box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = size; mi.mesh = bm
	mi.material_override = mat; mi.position = pos; parent.add_child(mi)
	return mi

func _cyl(parent: Node3D, pos: Vector3, r: float, h: float, mat: Material, axis := "y", r2 := -1.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = r; cm.bottom_radius = r if r2 < 0 else r2; cm.height = h
	cm.radial_segments = 16; mi.mesh = cm; mi.material_override = mat; mi.position = pos
	if axis == "x": mi.rotation.z = PI / 2
	elif axis == "z": mi.rotation.x = PI / 2
	parent.add_child(mi)
	return mi

func _node(pos: Vector3, rot_y := 0.0) -> Node3D:
	var n := Node3D.new(); n.position = pos; n.rotation.y = rot_y; lv.add_child(n)
	return n

func _solid(x0: float, z0: float, x1: float, z1: float, h := 1.2) -> void:
	lv.block_rect(x0, z0, x1, z1)
	var sb := StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := BoxShape3D.new()
	sh.size = Vector3(x1 - x0, h, z1 - z0); cs.shape = sh; sb.add_child(cs); lv.add_child(sb)
	sb.position = Vector3((x0 + x1) / 2, h / 2, (z0 + z1) / 2)

# ------------------------------------------------------------------ interiors
## A Heidelberg-style platen press: cast-iron body, flywheel, ink disc, paper on the feed board.
func press(p: Vector3, rot := 0.0) -> void:
	var n := _node(p, rot)
	_box(n, Vector3(0, 0.75, 0), Vector3(1.3, 1.5, 1.0), M.iron)
	_box(n, Vector3(0, 1.55, 0.1), Vector3(1.0, 0.3, 0.7), M.iron)
	var fly := _cyl(n, Vector3(0.75, 0.9, -0.1), 0.55, 0.08, M.iron, "x")
	spinners.append([fly, 1.2, "x"])
	_cyl(n, Vector3(0, 1.78, -0.2), 0.32, 0.05, M.steel)
	_box(n, Vector3(0, 1.0, 0.62), Vector3(0.8, 0.04, 0.35), M.steel)
	for i in 6: _box(n, Vector3(randf_range(-0.2, 0.2), 1.03 + i * 0.012, 0.62), Vector3(0.42, 0.01, 0.3), M.paper)
	_box(n, Vector3(0, 0.06, 0), Vector3(1.5, 0.12, 1.2), M.dark)
	var w := Vector3(1.6, 0, 1.3).rotated(Vector3.UP, rot).abs()
	_solid(p.x - w.x / 2, p.z - w.z / 2, p.x + w.x / 2, p.z + w.z / 2, 1.8)

## Bundled stacks of printed paper (flyers, forms).
func paper_stacks(p: Vector3, count := 4) -> void:
	var n := _node(p)
	for i in count:
		var h := randf_range(0.25, 0.7)
		var o := Vector3(randf_range(-0.4, 0.4), h / 2, randf_range(-0.4, 0.4))
		var b := _box(n, o, Vector3(0.45, h, 0.32), M.paper); b.rotation.y = randf() * 0.5
		_box(n, o + Vector3(0, 0, 0), Vector3(0.46, 0.03, 0.33), M.olive).position.y = h * 0.5

## The wiretap: a rack of receivers with blinking lamps and two reel-to-reel decks turning.
func wiretap_rig(p: Vector3, rot := 0.0) -> Node3D:
	var n := _node(p, rot)
	_box(n, Vector3(0, 0.95, 0), Vector3(1.6, 1.9, 0.5), M.dark)
	for row in 4:
		for col in 6:
			var lm := _emis(Color(0.2, 0.05, 0.02), [Color(1, 0.25, 0.1), Color(1, 0.75, 0.2), Color(0.3, 1, 0.4)][(row + col) % 3], 2.0)
			_box(n, Vector3(-0.6 + col * 0.24, 0.6 + row * 0.32, 0.26), Vector3(0.06, 0.06, 0.02), lm)
			blinkers.append([lm, 2.0, randf_range(0.6, 3.5), randf() * TAU])
	# desk with two tape decks
	_box(n, Vector3(0, 0.74, 0.75), Vector3(1.8, 0.06, 0.8), M.wood)
	for lx in [-0.8, 0.8]: _box(n, Vector3(lx, 0.36, 0.75), Vector3(0.06, 0.72, 0.7), M.wood)
	for dx in [-0.45, 0.45]:
		_box(n, Vector3(dx, 0.85, 0.75), Vector3(0.62, 0.16, 0.45), M.steel)
		for rx in [-0.15, 0.15]:
			var reel := _cyl(n, Vector3(dx + rx, 0.95, 0.72), 0.12, 0.02, M.dark)
			_cyl(reel, Vector3(0, 0.012, 0), 0.04, 0.01, M.steel)
			spinners.append([reel, 2.6, "y"])
	# headphones and a lamp
	_cyl(n, Vector3(0.0, 0.8, 1.0), 0.06, 0.05, M.dark, "x")
	desk_lamp_at(n, Vector3(0.75, 0.77, 0.95))
	_solid(p.x - 1.0, p.z - 0.4, p.x + 1.0, p.z + 1.2, 1.0)
	return n

## Green-shaded banker's lamp with a small warm pool of light.
func desk_lamp_at(parent: Node3D, local: Vector3) -> void:
	_cyl(parent, local + Vector3(0, 0.02, 0), 0.07, 0.03, M.brass)
	_cyl(parent, local + Vector3(0, 0.18, 0), 0.012, 0.3, M.brass)
	_cyl(parent, local + Vector3(0, 0.34, 0.04), 0.1, 0.07, M.green_shade, "x", 0.12)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.8, 0.5); l.light_energy = 1.2; l.omni_range = 2.6
	l.position = local + Vector3(0, 0.28, 0.06); parent.add_child(l)

func desk_lamp(p: Vector3) -> void:
	var n := _node(Vector3.ZERO)
	desk_lamp_at(n, p)
	lv.lamps.append(Vector3(p.x, 0, p.z))
	var dl: Light3D = null
	for ch in n.get_children():
		if ch is OmniLight3D: dl = ch
	lv.interactables.append({"kind": "light", "name": "DESK LAMP", "pos": Vector3(p.x, 0, p.z), "light": dl, "icon_h": p.y + 0.6, "reach": 0.7})

## Steel filing cabinets in a row.
func filing(p: Vector3, count := 2, rot := 0.0) -> void:
	var n := _node(p, rot)
	for i in count:
		var c := _box(n, Vector3(i * 0.52, 0.66, 0), Vector3(0.48, 1.32, 0.6), M.steel)
		for d in 4: _box(c, Vector3(0, -0.5 + d * 0.32, 0.305), Vector3(0.38, 0.22, 0.01), _m(Color(0.38, 0.39, 0.41), 0.45, 0.6))
	var w := Vector3(count * 0.52, 0, 0.6).rotated(Vector3.UP, rot)
	_solid(min(p.x, p.x + w.x) - 0.25, min(p.z, p.z + w.z) - 0.3, max(p.x, p.x + w.x) + 0.25, max(p.z, p.z + w.z) + 0.3)

## A framed poster or sign on a wall (facing +z of rot).
func poster(p: Vector3, rot: float, size: Vector2, col: Color, text := "") -> void:
	var n := _node(p, rot)
	_box(n, Vector3.ZERO, Vector3(size.x + 0.06, size.y + 0.06, 0.03), M.dark)
	_box(n, Vector3(0, 0, 0.018), Vector3(size.x, size.y, 0.01), _m(col, 0.85))
	if text != "":
		var lb := Label3D.new(); lb.text = text; lb.font_size = 48
		# size the lettering so the wrapped text fits inside the board (about 27 px a letter, 60 px a line)
		var px := 0.004 * size.x
		for i in 12:
			var per_line := floorf(size.x * 0.85 / px / 31.0)
			var lines := ceilf(float(text.length()) / maxf(per_line, 1.0)) + 0.6
			if lines * 66.0 * px <= size.y * 0.8: break
			px *= 0.88
		lb.pixel_size = px
		# ink that reads against the board: dark on a light board, cream on a dark one
		var lum := col.r * 0.3 + col.g * 0.59 + col.b * 0.11
		lb.modulate = Color(0.12, 0.08, 0.06) if lum > 0.5 else Color(0.95, 0.92, 0.82)
		lb.position = Vector3(0, 0, 0.03); lb.outline_size = 0
		lb.autowrap_mode = TextServer.AUTOWRAP_WORD; lb.width = size.x / lb.pixel_size * 0.9
		n.add_child(lb)

# ------------------------------------------------------------------ street
## Mexican fan palm: tall leaning trunk, a crown of fronds. The skyline of LA.
func palm(p: Vector3, h := 11.0) -> void:
	var n := _node(p, randf() * TAU)
	var lean := Vector3(randf_range(-0.05, 0.05), 1, randf_range(-0.05, 0.05)).normalized()
	var segs := 8
	var top := Vector3.ZERO
	for i in segs:
		var t := float(i) / segs
		var c := _cyl(n, lean * h * (t + 0.5 / segs) + Vector3(sin(t * 2.0) * 0.25, 0, 0), 0.2 - t * 0.07, h / segs + 0.05, M.trunk)
		c.rotation.z = 0.04
		top = lean * h + Vector3(sin(2.0) * 0.25, 0, 0)
	_cyl(n, top + Vector3(0, -0.3, 0), 0.35, 0.8, M.trunk)
	# feathered fronds: an arching, V-folded midrib with cut-out leaflets (one shared mesh)
	var fm := _frond_mesh()
	for i in 16:
		var a := TAU * i / 16.0 + randf() * 0.25
		var f := MeshInstance3D.new(); f.mesh = fm; f.position = top
		var up := randf_range(-0.35, 0.55) if i % 2 == 0 else randf_range(-0.1, 0.35)
		f.rotation = Vector3(up, a, randf_range(-0.15, 0.15))
		var sc := randf_range(0.85, 1.15); f.scale = Vector3(sc, sc, sc)
		n.add_child(f)
	lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)

func hydrant(p: Vector3) -> void:
	var n := _node(p)
	_cyl(n, Vector3(0, 0.3, 0), 0.11, 0.6, M.red)
	_cyl(n, Vector3(0, 0.66, 0), 0.08, 0.14, M.red, "y", 0.12)
	_cyl(n, Vector3(0, 0.42, 0), 0.05, 0.36, M.red, "x")
	lv.block_rect(p.x - 0.2, p.z - 0.2, p.x + 0.2, p.z + 0.2)
	lv.interactables.append({"kind": "hydrant", "name": "FIRE HYDRANT", "pos": p, "node": n, "icon_h": 1.15, "reach": 0.7})

func meter(p: Vector3) -> void:
	var n := _node(p)
	_cyl(n, Vector3(0, 0.55, 0), 0.025, 1.1, M.steel)
	_box(n, Vector3(0, 1.22, 0), Vector3(0.16, 0.24, 0.12), M.steel)
	_box(n, Vector3(0, 1.26, 0.065), Vector3(0.11, 0.08, 0.01), _m(Color(0.8, 0.85, 0.85), 0.1))

func news_box(p: Vector3, col: Color, rot := 0.0) -> void:
	var n := _node(p, rot)
	_box(n, Vector3(0, 0.55, 0), Vector3(0.5, 1.1, 0.45), _m(col, 0.5, 0.2))
	_box(n, Vector3(0, 0.8, 0.23), Vector3(0.4, 0.3, 0.01), _m(Color(0.75, 0.75, 0.7), 0.3))
	lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)

func trash_can(p: Vector3) -> void:
	var n := _node(p)
	_cyl(n, Vector3(0, 0.45, 0), 0.28, 0.9, _m(Color(0.32, 0.33, 0.3), 0.55, 0.6), "y", 0.25)
	_cyl(n, Vector3(0, 0.93, 0), 0.3, 0.06, M.steel)
	lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)
	lv.interactables.append({"kind": "trash", "name": "TRASH CAN", "pos": p, "node": n, "icon_h": 1.4, "reach": 0.8})

func mailbox(p: Vector3, rot := 0.0) -> void:
	var n := _node(p, rot)
	_box(n, Vector3(0, 0.75, 0), Vector3(0.5, 0.75, 0.5), M.mail)
	_cyl(n, Vector3(0, 1.12, 0), 0.25, 0.5, M.mail, "x")
	for x in [-0.2, 0.2]:
		for z in [-0.2, 0.2]: _box(n, Vector3(x, 0.19, z), Vector3(0.05, 0.38, 0.05), M.mail)
	lv.block_rect(p.x - 0.3, p.z - 0.3, p.x + 0.3, p.z + 0.3)

func phone_booth(p: Vector3, rot := 0.0) -> void:
	var n := _node(p, rot)
	var frame := _m(Color(0.55, 0.57, 0.6), 0.4, 0.7)
	for x in [-0.45, 0.45]:
		for z in [-0.45, 0.45]: _box(n, Vector3(x, 1.1, z), Vector3(0.06, 2.2, 0.06), frame)
	_box(n, Vector3(0, 2.25, 0), Vector3(0.98, 0.1, 0.98), frame)
	var sign := _emis(Color(0.9, 0.95, 1.0), Color(0.8, 0.9, 1.0), 1.8)
	_box(n, Vector3(0, 2.4, 0), Vector3(0.7, 0.18, 0.7), sign)
	for side in [[Vector3(0, 1.2, -0.45), Vector3(0.9, 1.8, 0.02)], [Vector3(-0.45, 1.2, 0), Vector3(0.02, 1.8, 0.9)], [Vector3(0.45, 1.2, 0), Vector3(0.02, 1.8, 0.9)]]:
		_box(n, side[0], side[1], M.glass)
	_box(n, Vector3(0, 1.3, -0.4), Vector3(0.25, 0.4, 0.1), M.dark)
	var l := OmniLight3D.new(); l.light_color = Color(0.85, 0.92, 1.0); l.light_energy = 0.9; l.omni_range = 3.5
	l.position = Vector3(0, 2.0, 0); n.add_child(l)
	lv.lamps.append(Vector3(p.x, 0, p.z))
	lv.interactables.append({"kind": "phone", "name": "PHONE BOOTH", "pos": p, "node": n, "icon_h": 2.9, "reach": 0.95})
	_solid(p.x - 0.5, p.z - 0.5, p.x + 0.5, p.z + 0.5, 2.2)

## Neon sign on a facade, gently buzzing (flicker) and lighting the sidewalk in its colour.
func neon(p: Vector3, rot: float, text: String, col: Color, size := 120) -> void:
	var lb := Label3D.new(); lb.text = text; lb.font_size = size; lb.pixel_size = 0.006
	lb.modulate = col * 2.2; lb.outline_modulate = Color(col.r, col.g, col.b, 0.35); lb.outline_size = 18
	lb.shaded = false; lb.double_sided = false
	lb.position = p; lb.rotation.y = rot; lv.add_child(lb)
	var l := OmniLight3D.new(); l.light_color = col; l.light_energy = 1.1; l.omni_range = 5.0
	l.position = p + Vector3(sin(rot), 0, cos(rot)) * 0.8; lv.add_child(l)
	flickers.append([l, lb, 1.1, randf() * 10.0])

func steam(p: Vector3) -> void:
	var ps := CPUParticles3D.new(); ps.position = p; ps.amount = 18; ps.lifetime = 3.0
	ps.direction = Vector3(0, 1, 0); ps.spread = 12.0; ps.initial_velocity_min = 0.4; ps.initial_velocity_max = 0.8
	ps.gravity = Vector3(0.15, 0.05, 0); ps.scale_amount_min = 0.6; ps.scale_amount_max = 1.4
	var sm := SphereMesh.new(); sm.radius = 0.35; sm.height = 0.7; sm.radial_segments = 8; sm.rings = 4
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.8, 0.82, 0.85, 0.08); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.material = m; ps.mesh = sm
	var curve := Curve.new(); curve.add_point(Vector2(0, 0.3)); curve.add_point(Vector2(1, 1.6)); ps.scale_amount_curve = curve
	lv.add_child(ps)
	# manhole cover
	var n := _node(p)
	_cyl(n, Vector3(0, 0.015, 0), 0.38, 0.03, M.dark)

# ------------------------------------------------------------------ animation
var _t := 0.0
func tick(dt: float) -> void:
	_t += dt
	weather_tick()
	for s in spinners:
		var nd: Node3D = s[0]
		if not is_instance_valid(nd): continue
		if s[2] == "x": nd.rotate_x(dt * s[1])
		else: nd.rotate_y(dt * s[1])
	for b in blinkers:
		var m: StandardMaterial3D = b[0]
		m.emission_energy_multiplier = b[1] * (0.25 + 0.75 * float(sin(_t * b[2] + b[3]) > -0.2))
	for f in flickers:
		var l: OmniLight3D = f[0]; var lb: Label3D = f[1]
		var on := 1.0
		var ph: float = fmod(_t + f[3], 9.0)
		if ph > 8.3 and ph < 8.6: on = 0.25 if fmod(_t * 23.0, 1.0) > 0.5 else 1.0
		l.light_energy = f[2] * on * (0.94 + 0.06 * sin(_t * 47.0))
		lb.modulate.a = 0.35 + 0.65 * on

# ------------------------------------------------------------------ weather
var _rain: CPUParticles3D
var _snow := false
var _splash: CPUParticles3D
var _streaks: Array = []   # [mesh_instance, light_pos]
const NO_RAIN := Vector4(22.0, 10.0, 46.0, 30.0)  # Sutter Printing, open-topped for the camera
var _holes: Array = [NO_RAIN]

func _rain_mat(col: Color, extra := "") -> ShaderMaterial:
	var sh := Shader.new()
	sh.code = """
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;
uniform vec4 col : source_color;
uniform vec4 hole;
uniform vec4 hole2;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	if (wp.x > hole.x && wp.x < hole.z && wp.z > hole.y && wp.z < hole.w && wp.y < 4.6) discard;
	if (wp.x > hole2.x && wp.x < hole2.z && wp.z > hole2.y && wp.z < hole2.w && wp.y < 4.6) discard;
	%s
	ALBEDO = col.rgb; ALPHA = col.a * COLOR.a;
}
""" % [extra]
	var m := ShaderMaterial.new(); m.shader = sh; m.set_shader_parameter("col", col)
	m.set_shader_parameter("hole", _holes[0]); m.set_shader_parameter("hole2", _holes[1] if _holes.size() > 1 else Vector4(0, 0, 0, 0))
	return m

## Light December rain around the camera, splashes on the ground, glossy wet street,
## and lamps/neon smeared into long reflections on the asphalt.
func rain(holes: Array = [], snow := false) -> void:
	if holes.size() > 0: _holes = holes
	_rain = CPUParticles3D.new(); _rain.amount = 1600 if Gfx.high() else 650; _rain.lifetime = 0.75; _rain.local_coords = false
	_rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; _rain.emission_box_extents = Vector3(17, 0.5, 17)
	_rain.direction = Vector3(0.12, -1, 0.05); _rain.spread = 2.0; _rain.gravity = Vector3.ZERO
	_rain.initial_velocity_min = 17.0; _rain.initial_velocity_max = 20.0
	_rain.particle_flag_align_y = true
	if snow:
		_rain.amount = 1800 if Gfx.high() else 700; _rain.lifetime = 4.5
		_rain.direction = Vector3(0.25, -1, 0.1); _rain.spread = 20.0
		_rain.initial_velocity_min = 1.6; _rain.initial_velocity_max = 2.6
		_rain.gravity = Vector3(0.3, 0, 0); _rain.particle_flag_align_y = false
		_rain.emission_box_extents = Vector3(17, 4, 17)
	if snow:
		# soft round flakes that always face the camera, in a spread of sizes
		var qm := QuadMesh.new(); qm.size = Vector2(0.075, 0.075)
		var tex := GradientTexture2D.new(); var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1)); g.set_color(1, Color(1, 1, 1, 0)); g.add_point(0.45, Color(1, 1, 1, 0.75)); tex.gradient = g
		tex.fill = GradientTexture2D.FILL_RADIAL; tex.fill_from = Vector2(0.5, 0.5); tex.fill_to = Vector2(0.5, 0.0); tex.width = 32; tex.height = 32
		var fm := StandardMaterial3D.new(); fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fm.albedo_texture = tex
		fm.albedo_color = Color(0.95, 0.97, 1.0, 0.9); fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		fm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; fm.vertex_color_use_as_albedo = true
		qm.material = fm; _rain.mesh = qm
		_rain.scale_amount_min = 0.45; _rain.scale_amount_max = 1.35
	else:
		var bm := BoxMesh.new(); bm.size = Vector3(0.012, 0.5, 0.012)
		bm.material = _rain_mat(Color(0.72, 0.8, 0.95, 0.14 if Gfx.high() else 0.32)); _rain.mesh = bm
	_snow = snow
	lv.add_child(_rain)
	if _snow:
		return
	_splash = CPUParticles3D.new(); _splash.amount = 500 if Gfx.high() else 170; _splash.lifetime = 0.32; _splash.local_coords = false
	_splash.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; _splash.emission_box_extents = Vector3(15, 0, 15)
	_splash.gravity = Vector3.ZERO; _splash.initial_velocity_min = 0.0; _splash.initial_velocity_max = 0.0
	var curve := Curve.new(); curve.add_point(Vector2(0, 0.2)); curve.add_point(Vector2(1, 1.0)); _splash.scale_amount_curve = curve
	var grad := Gradient.new(); grad.set_color(0, Color(1, 1, 1, 0.8)); grad.set_color(1, Color(1, 1, 1, 0)); _splash.color_ramp = grad
	var tm := TorusMesh.new(); tm.inner_radius = 0.07; tm.outer_radius = 0.09; tm.rings = 10; tm.ring_segments = 3
	tm.material = _rain_mat(Color(0.8, 0.86, 1.0, 0.35)); _splash.mesh = tm
	lv.add_child(_splash)
	# wet street
	for k in ["asphalt", "sidewalk", "concrete"]:
		if lv.mats.has(k):
			var m: StandardMaterial3D = lv.mats[k]
			m.roughness = (0.06 if Gfx.high() else 0.18) if k == "asphalt" else (0.2 if Gfx.high() else 0.35)
			m.metallic_specular = 0.85
			m.albedo_color = m.albedo_color * 0.82
	# reflections of street lamps and neon in the wet asphalt
	var tex := GradientTexture2D.new(); var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1)); g.set_color(1, Color(1, 1, 1, 0)); tex.gradient = g
	tex.fill = GradientTexture2D.FILL_RADIAL; tex.fill_from = Vector2(0.5, 0.5); tex.fill_to = Vector2(0.5, 0.0)
	var srcs: Array = []
	for p in lv.lamps:
		if p.z > -1.5 and p.z < 11.0 and (p.x < 22.0 or p.x > 46.0 or p.z < 10.0): srcs.append([p, Color(1.0, 0.78, 0.45), 0.9])
	for f in flickers:
		var l: OmniLight3D = f[0]; srcs.append([l.position, l.light_color, 1.3])
	for s in srcs:
		var mi := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(0.9, 5.5); q.orientation = PlaneMesh.FACE_Y
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.albedo_texture = tex; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.albedo_color = Color(s[1].r, s[1].g, s[1].b, (0.16 if Gfx.high() else 0.32) * s[2]); m.no_depth_test = false
		q.material = m; mi.mesh = q; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		lv.add_child(mi); _streaks.append([mi, Vector3(s[0].x, 0.025, s[0].z)])

func weather_tick() -> void:
	var cam := lv.get_viewport().get_camera_3d()
	if cam == null or _rain == null: return
	var o := cam.global_position; var f := -cam.global_transform.basis.z
	var t := 0.0
	if f.y < -0.05: t = -o.y / f.y
	var c := o + f * clampf(t, 0.0, 40.0)
	var close := f.y > -0.45
	if close: c = o + Vector3(f.x, 0, f.z).normalized() * 6.0   # close view: rain around the player
	_rain.emission_box_extents = Vector3(7, 3, 7) if close else (Vector3(17, 4, 17) if _snow else Vector3(17, 0.5, 17))
	_rain.global_position.y = 5.5 if close else (9.0 if _snow else 13.0)
	_rain.global_position = Vector3(c.x, _rain.global_position.y, c.z)
	if _splash: _splash.global_position = Vector3(c.x, 0.04, c.z)
	var yaw := atan2(f.x, f.z)
	for s in _streaks:
		var mi: MeshInstance3D = s[0]; var p: Vector3 = s[1]
		# a flat reflection only reads from above; at eye level it would stand up as a white bar
		mi.visible = not close
		var dir := Vector3(sin(yaw), 0, cos(yaw))
		mi.global_position = p - dir * 2.4    # the reflection runs toward the viewer
		mi.rotation = Vector3(0, yaw, 0)

static var _frond: ArrayMesh
## One palm frond: 2.8 m midrib arching down, leaflets cut out of a generated texture, folded in a shallow V.
static func _frond_mesh() -> ArrayMesh:
	if _frond: return _frond
	var W := 64; var H := 256
	var im := Image.create(W, H, true, Image.FORMAT_RGBA8)
	for y in H:
		var v := float(y) / H
		var span := sin(PI * clampf(v * 1.15, 0.0, 1.0)) * 0.5            # leaflet length along the frond
		for x in W:
			var u := absf(float(x) / (W - 1) - 0.5)
			var leaflet := fposmod(v * 46.0 - u * 5.0, 1.0) < 0.5 and u < span
			var rib := u < 0.025
			if leaflet or rib:
				var k := 0.75 + 0.35 * (1.0 - u / 0.5) - 0.2 * fposmod(v * 46.0 - u * 5.0, 1.0)
				var c := Color(0.13, 0.27, 0.1) * k if not rib else Color(0.32, 0.3, 0.14)
				im.set_pixel(x, y, Color(c.r, c.g, c.b, 1.0))
			else:
				im.set_pixel(x, y, Color(0.12, 0.24, 0.09, 0.0))
	im.generate_mipmaps()
	var mat := StandardMaterial3D.new(); mat.albedo_texture = ImageTexture.create_from_image(im)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; mat.alpha_scissor_threshold = 0.5
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED; mat.roughness = 0.85
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var L := 2.8; var segs := 10; var half := 0.75
	for i in segs:
		for j in 2:
			var t0 := float(i) / segs; var t1 := float(i + 1) / segs
			var s0 := -1.0 if j == 0 else 0.0; var s1 := s0 + 1.0
			var quad: Array = []
			for tv in [[t0, s0], [t0, s1], [t1, s1], [t1, s0]]:
				var t: float = tv[0]; var sx: float = tv[1]
				var z := L * t; var y := 0.35 * t - 1.25 * t * t     # rises, then arches down
				var fold := 0.12 * (1.0 - absf(sx)) * (1.0 - t)       # V fold, flattening to the tip
				quad.append([Vector3(sx * half, y + fold, z), Vector2(0.5 + sx * 0.5, t)])
			for idx in [0, 1, 2, 0, 2, 3]:
				st.set_uv(quad[idx][1]); st.add_vertex(quad[idx][0])
	st.generate_normals()
	st.set_material(mat)
	_frond = st.commit()
	return _frond
