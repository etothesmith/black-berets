class_name Level
extends Node3D
## Central Avenue, Los Angeles, December 1969.
## North of the street: the Party office and its neighbours. South: Sutter Printing Co. — HALBERD's wiretap post —
## seven rooms on one floor, a back alley, and a two-metre passage between buildings.
## Everything that blocks movement also blocks the A* grid; everything that blocks sight has a collider on layer 1.

const CELL := 0.5
var ORIGIN := Vector2(-8.0, -16.0)
var SIZE := Vector2i(156, 116)          # 78 m x 58 m (mission 1)
var harbor: Harbor
var builder        # the mission builder (harbor, chicago, railyard): charge_center, wreck(), tick()
var chicago: Chicago
var railyard: Railyard
var harlem: Harlem
var lumberyard: Lumberyard
var redhook: RedHook
var algiers: Algiers
var swim_rects: Array = []     # Rect2 (x,z) water that Tide can swim
var sgrid: AStarGrid2D         # the grid as a swimmer sees it (water open)
const WALL_H := 3.0

var grid := AStarGrid2D.new()
var doors: Array = []                      # Door nodes
var rooms: Array = []                      # {name, rect: Rect2 (x,z), points: [Vector3], light}
var spawns := {}                           # name -> Array of Vector3 / dicts
var interactables: Array = []              # {kind, pos, node, done}
var lamps: Array = []                      # Vector3 of street/room lights (for stealth darkness)
var mats := {}
var dress: Dressing

func build() -> void:
	if Campaign.current == 2:
		ORIGIN = Vector2(-10.0, -12.0); SIZE = Vector2i(260, 160)
	if Campaign.current == 3:
		ORIGIN = Vector2(-14.0, -14.0); SIZE = Vector2i(220, 120)
	if Campaign.current == 4:
		ORIGIN = Vector2(-14.0, -10.0); SIZE = Vector2i(264, 110)
	if Campaign.current == 7:
		ORIGIN = Vector2(-10.0, -12.0); SIZE = Vector2i(260, 164)
	if Campaign.current == 6:
		ORIGIN = Vector2(-10.0, -12.0); SIZE = Vector2i(260, 160)
	if Campaign.current == 0:
		ORIGIN = Vector2(-14.0, -10.0); SIZE = Vector2i(232, 156)
	if Campaign.current == 5:
		ORIGIN = Vector2(-14.0, -10.0); SIZE = Vector2i(208, 110)
	grid.region = Rect2i(0, 0, SIZE.x, SIZE.y)
	grid.cell_size = Vector2(1, 1)
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	grid.update()
	_materials()
	if Campaign.current == 2:
		dress = Dressing.new(self)
		harbor = Harbor.new(self); builder = harbor; harbor.build()
		return
	if Campaign.current == 7:
		dress = Dressing.new(self)
		algiers = Algiers.new(self); builder = algiers; algiers.build()
		return
	if Campaign.current == 6:
		dress = Dressing.new(self)
		redhook = RedHook.new(self); harbor = redhook; builder = redhook; redhook.build()
		return
	if Campaign.current == 0:
		dress = Dressing.new(self)
		lumberyard = Lumberyard.new(self); builder = lumberyard; lumberyard.build()
		return
	if Campaign.current == 5:
		dress = Dressing.new(self)
		harlem = Harlem.new(self); builder = harlem; harlem.build()
		return
	if Campaign.current == 4:
		dress = Dressing.new(self)
		railyard = Railyard.new(self); builder = railyard; railyard.build()
		return
	if Campaign.current == 3:
		dress = Dressing.new(self)
		chicago = Chicago.new(self); chicago.build()
		return
	_environment()
	_street()
	_background_blocks()
	_halberd_building()
	_props()
	_spawns()

# ---------------------------------------------------------------- helpers
func cell_of(p: Vector3) -> Vector2i:
	return Vector2i(int(floor((p.x - ORIGIN.x) / CELL)), int(floor((p.z - ORIGIN.y) / CELL)))

func pos_of(c: Vector2i) -> Vector3:
	return Vector3(ORIGIN.x + (c.x + 0.5) * CELL, 0.0, ORIGIN.y + (c.y + 0.5) * CELL)

func block_rect(x0: float, z0: float, x1: float, z1: float, solid := true) -> void:
	var a := cell_of(Vector3(min(x0, x1) + 0.01, 0, min(z0, z1) + 0.01))
	var b := cell_of(Vector3(max(x0, x1) - 0.01, 0, max(z0, z1) - 0.01))
	for x in range(a.x, b.x + 1):
		for y in range(a.y, b.y + 1):
			if grid.is_in_boundsv(Vector2i(x, y)):
				grid.set_point_solid(Vector2i(x, y), solid)

func walkable(p: Vector3) -> bool:
	var c := cell_of(p)
	return grid.is_in_boundsv(c) and not grid.is_point_solid(c)

func nearest_walkable(p: Vector3, g: AStarGrid2D = null) -> Vector3:
	if g == null: g = grid
	var c := cell_of(p)
	if g.is_in_boundsv(c) and not g.is_point_solid(c): return pos_of(c)
	for r in range(1, 8):
		for dx in range(-r, r + 1):
			for dy in range(-r, r + 1):
				var q := c + Vector2i(dx, dy)
				if g.is_in_boundsv(q) and not g.is_point_solid(q): return pos_of(q)
	return p

func in_water(p: Vector3) -> bool:
	for r in swim_rects:
		if (r as Rect2).has_point(Vector2(p.x, p.z)): return true
	return false

## Called by a builder once its blocks are in: a copy of the grid with the water opened up.
func build_swim_grid() -> void:
	if swim_rects.is_empty(): return
	sgrid = AStarGrid2D.new(); sgrid.region = grid.region; sgrid.cell_size = grid.cell_size
	sgrid.diagonal_mode = grid.diagonal_mode; sgrid.default_compute_heuristic = grid.default_compute_heuristic
	sgrid.update()
	for x in SIZE.x:
		for y in SIZE.y:
			var c := Vector2i(x, y)
			var w := in_water(pos_of(c))
			if grid.is_point_solid(c) and not w: sgrid.set_point_solid(c, true)
			elif not w: sgrid.set_point_weight_scale(c, 3.0)   # a swimmer keeps to the water when he can

func find_path(a: Vector3, b: Vector3, swimmer := false) -> PackedVector3Array:
	var g := grid
	if swimmer and sgrid != null and (in_water(a) or in_water(b)): g = sgrid
	var ca := cell_of(nearest_walkable(a, g)); var cb := cell_of(nearest_walkable(b, g))
	var pts := g.get_id_path(ca, cb, true)
	var out := PackedVector3Array()
	# string-pull: drop points that are in straight line of sight on the grid
	var last := 0
	out.append(pos_of(pts[0]) if pts.size() > 0 else a)
	var i := 1
	while i < pts.size():
		if i == pts.size() - 1 or not _grid_clear(pts[last], pts[i + 1], g):
			out.append(pos_of(pts[i])); last = i
		i += 1
	return out

func _grid_clear(a: Vector2i, b: Vector2i, g: AStarGrid2D = null) -> bool:
	if g == null: g = grid
	var n := maxi(abs(b.x - a.x), abs(b.y - a.y)) * 2
	for k in range(n + 1):
		var t = float(k) / max(n, 1)
		var p = Vector2(a) + (Vector2(b) - Vector2(a)) * t
		for o in [Vector2(0.3, 0.3), Vector2(-0.3, 0.3), Vector2(0.3, -0.3), Vector2(-0.3, -0.3)]:
			var q := Vector2i(int(round(p.x + o.x)), int(round(p.y + o.y)))
			if not g.is_in_boundsv(q) or g.is_point_solid(q): return false
	return true

func _tex_mat(path: String, scale: float, rough := 0.9, tint := Color.WHITE) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = load(path)
	m.albedo_color = tint
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_scale = Vector3.ONE / scale
	m.roughness = rough
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

func _materials() -> void:
	mats.asphalt = _tex_mat("res://assets/tex/asphalt.jpg", 8.0, 0.7)
	mats.sidewalk = _tex_mat("res://assets/tex/sidewalk.jpg", 4.0)
	mats.concrete = _tex_mat("res://assets/tex/concrete.jpg", 4.0)
	mats.brick = _tex_mat("res://assets/tex/brick.png", 2.4)
	mats.brick_dark = _tex_mat("res://assets/tex/brick.png", 2.4, 0.9, Color(0.62, 0.6, 0.62))
	mats.plaster_g = _tex_mat("res://assets/tex/plaster_green.png", 3.0)
	mats.plaster_c = _tex_mat("res://assets/tex/plaster_cream.png", 3.0)
	mats.plaster_y = _tex_mat("res://assets/tex/plaster_grey.png", 3.0)
	mats.wood = _tex_mat("res://assets/tex/wood.png", 3.0, 0.6)
	mats.lino = _tex_mat("res://assets/tex/lino.png", 2.0, 0.5)
	mats.door = _tex_mat("res://assets/tex/doormetal.png", 1.5, 0.6)
	mats.trim = StandardMaterial3D.new(); mats.trim.albedo_color = Color(0.18, 0.16, 0.14); mats.trim.roughness = 0.7
	mats.curb = StandardMaterial3D.new(); mats.curb.albedo_color = Color(0.5, 0.5, 0.48)
	for f in ["brick_side", "storefront_side", "tenement_side"]:
		var m := StandardMaterial3D.new(); m.albedo_texture = load("res://assets/tex/%s.jpg" % f); m.roughness = 0.9
		m.emission_enabled = true; m.emission_texture = m.albedo_texture; m.emission_energy_multiplier = 0.18  # lit windows glow at night
		mats[f] = m

func box(pos: Vector3, size: Vector3, mat: Material, collide := true, block := true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new(); bm.size = size
	mi.mesh = bm; mi.material_override = mat; mi.position = pos
	add_child(mi)
	if collide:
		var sb := StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := BoxShape3D.new()
		sh.size = size; cs.shape = sh; sb.add_child(cs); mi.add_child(sb)
	if block:
		block_rect(pos.x - size.x / 2, pos.z - size.z / 2, pos.x + size.x / 2, pos.z + size.z / 2)
	return mi

## Axis-aligned wall from (x0,z0) to (x1,z1) with gaps [start,end] measured along the wall.
func wall(x0: float, z0: float, x1: float, z1: float, mat: Material, gaps := [], h := WALL_H, t := 0.2) -> void:
	var horiz: bool = abs(z1 - z0) < 0.01
	var a: float = min(x0, x1) if horiz else min(z0, z1)
	var b: float = max(x0, x1) if horiz else max(z0, z1)
	var segs := []
	var cur := a
	var gs := gaps.duplicate(); gs.sort_custom(func(p, q): return p[0] < q[0])
	for g in gs:
		if g[0] > cur: segs.append([cur, g[0]])
		cur = max(cur, g[1])
		# lintel over the opening
		var mid: float = (g[0] + g[1]) / 2.0; var w: float = g[1] - g[0]
		if horiz: box(Vector3(mid, h - 0.4, z0), Vector3(w, 0.8, t), mat, true, false)
		else: box(Vector3(x0, h - 0.4, mid), Vector3(t, 0.8, w), mat, true, false)
	if cur < b: segs.append([cur, b])
	for s in segs:
		var L: float = s[1] - s[0]; var m: float = (s[0] + s[1]) / 2.0
		if L < 0.02: continue
		if horiz: box(Vector3(m, h / 2, z0), Vector3(L + t, h, t), mat)
		else: box(Vector3(x0, h / 2, m), Vector3(t, h, L + t), mat)

func floor_rect(x0: float, z0: float, x1: float, z1: float, mat: Material, y := 0.0) -> void:
	var mi := MeshInstance3D.new(); var pm := PlaneMesh.new()
	pm.size = Vector2(x1 - x0, z1 - z0); mi.mesh = pm; mi.material_override = mat
	mi.position = Vector3((x0 + x1) / 2, y, (z0 + z1) / 2); add_child(mi)

func lamp(p: Vector3, color: Color, energy: float, rng: float, shadow := false) -> OmniLight3D:
	var l := OmniLight3D.new(); l.position = p; l.light_color = color; l.light_energy = energy
	l.omni_range = rng; l.omni_attenuation = 1.2; l.shadow_enabled = shadow
	add_child(l); lamps.append(Vector3(p.x, 0, p.z))
	interactables.append({"kind": "lamp", "name": "STREET LAMP", "pos": Vector3(p.x, 0, p.z), "light": l, "icon_h": min(2.4, p.y - 0.4), "pick_h": p.y, "reach": 0.7})
	if Gfx.high() and p.y > 2.0: Gfx.shadow(l)
	return l

func prop(path: String, pos: Vector3, rot_y := 0.0, scale := 1.0, block := true, foot := Vector2(0, 0)) -> Node3D:
	var s: PackedScene = load(path)
	if s == null: return null
	var n: Node3D = s.instantiate(); n.position = pos; n.rotation.y = rot_y; n.scale = Vector3.ONE * scale
	add_child(n)
	if path.contains("furniture"): _period_tint(n)
	if path.contains("/cars/") and not path.contains("police") and not path.contains("taxi"): _car_paint(n)
	if path.contains("/cars60/"): _car60_paint(n)
	_register_prop(path, n)
	if block:
		var aabb := _aabb(n)
		var fx: float = foot.x if foot.x > 0.0 else aabb.size.x
		var fz: float = foot.y if foot.y > 0.0 else aabb.size.z
		var c := aabb.get_center()
		block_rect(c.x - fx / 2, c.z - fz / 2, c.x + fx / 2, c.z + fz / 2)
		var sb := StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := BoxShape3D.new()
		sh.size = Vector3(fx, aabb.size.y, fz); cs.shape = sh; sb.add_child(cs); add_child(sb)
		sb.position = c
	return n

func _register_prop(path: String, n: Node3D) -> void:
	var kind := ""; var nm := ""
	if path.contains("/cars"):
		kind = "police_car" if path.contains("police") else "car"
		nm = "POLICE CAR" if kind == "police_car" else ("TAXI" if path.contains("taxi") else ("VAN" if path.contains("van") else ("STATION WAGON" if path.contains("wagon") else "PARKED CAR")))
	elif path.contains("dumpster"): kind = "dumpster"; nm = "DUMPSTER"
	elif path.contains("Television"): kind = "tv"; nm = "TELEVISION"
	if kind == "": return
	var c := _aabb(n).get_center()
	var it := {"kind": kind, "name": nm, "pos": Vector3(c.x, 0, c.z), "node": n, "icon_h": 1.9, "reach": 1.4}
	if kind == "dumpster": it["cap"] = 2; it["reach"] = 1.25
	if kind == "tv": it["icon_h"] = 1.7; it["reach"] = 0.9
	interactables.append(it)

func _period_tint(n: Node3D) -> void:
	for m in n.find_children("*", "MeshInstance3D", true, false):
		var mi: MeshInstance3D = m
		for i in mi.mesh.get_surface_count():
			var mat = mi.mesh.surface_get_material(i)
			if mat is StandardMaterial3D:
				var mm: StandardMaterial3D = mat.duplicate()
				var c: Color = mm.albedo_color
				var l := c.r * 0.3 + c.g * 0.59 + c.b * 0.11
				# desaturate 45%, pull toward warm walnut/cream, darken slightly
				c = Color(lerp(c.r, l, 0.45), lerp(c.g, l, 0.45), lerp(c.b, l, 0.45)) * Color(1.0, 0.9, 0.78) * 0.82
				mm.albedo_color = c
				mm.roughness = 0.7
				mi.set_surface_override_material(i, mm)

const CAR_PAINT := [Color(0.13, 0.32, 0.33), Color(0.8, 0.74, 0.58), Color(0.38, 0.08, 0.1), Color(0.6, 0.46, 0.12), Color(0.12, 0.2, 0.13), Color(0.08, 0.08, 0.09), Color(0.42, 0.5, 0.58)]
var _car_i := 0
## 1960s factory colours: teal, cream, maroon, mustard, forest green, black, powder blue.
func _car_paint(n: Node3D) -> void:
	var pc: Color = CAR_PAINT[_car_i % CAR_PAINT.size()]; _car_i += 1
	for m in n.find_children("*", "MeshInstance3D", true, false):
		var mi: MeshInstance3D = m
		for i in mi.mesh.get_surface_count():
			var mat = mi.mesh.surface_get_material(i)
			if mat is StandardMaterial3D and (mat as StandardMaterial3D).albedo_texture != null:
				var sm := ShaderMaterial.new(); sm.shader = _car_shader()
				sm.set_shader_parameter("tex", (mat as StandardMaterial3D).albedo_texture)
				sm.set_shader_parameter("paint", pc)
				mi.set_surface_override_material(i, sm)
			elif mat is StandardMaterial3D:
				var mm: StandardMaterial3D = mat.duplicate()
				var c: Color = mm.albedo_color
				var l := c.r * 0.3 + c.g * 0.59 + c.b * 0.11
				var sat: float = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))
				if sat > 0.25 and l > 0.2:   # the body colour
					mm.albedo_color = pc; mm.metallic = 0.35; mm.roughness = 0.3
				else:
					mm.albedo_color = c * 0.8
				mm.clearcoat_enabled = sat > 0.25
				mi.set_surface_override_material(i, mm)

static var _cs: Shader
## Repaints the saturated body colour of a texture-atlas car, keeps glass, chrome and tyres.
## Period paint on the modeled cars: recolours the "Paint" surface, glossy with clear coat.
func _car60_paint(n: Node3D) -> void:
	var pc: Color = CAR_PAINT[_car_i % CAR_PAINT.size()]; _car_i += 1
	for m in n.find_children("*", "MeshInstance3D", true, false):
		var mi: MeshInstance3D = m
		for i in mi.mesh.get_surface_count():
			var mat = mi.mesh.surface_get_material(i)
			if mat is StandardMaterial3D:
				var nm: String = mat.resource_name
				if nm == "Paint":
					var mm: StandardMaterial3D = mat.duplicate(); mm.albedo_color = pc
					mm.metallic = 0.3; mm.roughness = 0.28; mm.clearcoat_enabled = true; mm.clearcoat = 0.8
					mi.set_surface_override_material(i, mm)
				elif nm == "Glass":
					var g: StandardMaterial3D = mat.duplicate(); g.roughness = 0.04; g.metallic_specular = 0.9
					mi.set_surface_override_material(i, g)

func _car_shader() -> Shader:
	if _cs == null:
		_cs = Shader.new()
		_cs.code = """
shader_type spatial;
uniform sampler2D tex : source_color, filter_nearest;
uniform vec3 paint : source_color;
void fragment() {
	vec3 c = texture(tex, UV).rgb;
	float mx = max(c.r, max(c.g, c.b)); float mn = min(c.r, min(c.g, c.b));
	float sat = mx - mn;
	float l = dot(c, vec3(0.3, 0.59, 0.11));
	float body = smoothstep(0.18, 0.3, sat) * step(0.15, l);
	vec3 painted = paint * (0.55 + 0.9 * mx);
	ALBEDO = mix(c * 0.8, painted, body);
	ROUGHNESS = mix(0.6, 0.25, body);
	METALLIC = mix(0.2, 0.35, body);
	SPECULAR = 0.6;
}
"""
	return _cs

func _aabb(n: Node3D) -> AABB:
	var out := AABB(); var first := true
	for m in n.find_children("*", "MeshInstance3D", true, false):
		var mi: MeshInstance3D = m
		var a := mi.global_transform * mi.get_aabb() if mi.is_inside_tree() else mi.get_aabb()
		if first: out = a; first = false
		else: out = out.merge(a)
	return out

func label(text: String, pos: Vector3, rot_y: float, size := 64, color := Color(0.95, 0.9, 0.75)) -> void:
	var l := Label3D.new(); l.text = text; l.position = pos; l.rotation.y = rot_y
	l.font_size = size; l.pixel_size = 0.006; l.modulate = color; l.outline_size = 12
	l.outline_modulate = Color(0.05, 0.03, 0.02); l.shaded = false; l.double_sided = false
	add_child(l)

# ---------------------------------------------------------------- world
func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.03, 0.04, 0.08)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.32, 0.38, 0.6); e.ambient_light_energy = 0.55
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.15
	e.fog_enabled = true; e.fog_light_color = Color(0.1, 0.12, 0.2); e.fog_density = 0.012
	e.glow_enabled = true; e.glow_intensity = 0.6; e.glow_bloom = 0.05
	Gfx.upgrade(e, true)
	we.environment = e; add_child(we)
	var moon := DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-58, -35, 0)
	moon.light_color = Color(0.62, 0.7, 1.0); moon.light_energy = 0.42; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 60.0
	if Gfx.high(): moon.directional_shadow_max_distance = 90.0; moon.shadow_blur = 1.2
	add_child(moon)

func _street() -> void:
	floor_rect(-8, 2, 70, 8, mats.asphalt, 0.0)                    # Central Ave
	floor_rect(-8, -0.2, 70, 2, mats.sidewalk, 0.03)                 # north sidewalk
	floor_rect(-8, 8, 70, 10.2, mats.sidewalk, 0.03)                 # south sidewalk
	floor_rect(20, 10, 22, 30, mats.concrete, 0.02)                  # passage
	floor_rect(-8, 30, 70, 34, mats.concrete, 0.01)                  # back alley
	box(Vector3(31, 0.06, 2.0), Vector3(78, 0.12, 0.25), mats.curb, false, false)
	box(Vector3(31, 0.06, 8.0), Vector3(78, 0.12, 0.25), mats.curb, false, false)
	# lane paint
	var paint := StandardMaterial3D.new(); paint.albedo_color = Color(0.85, 0.75, 0.35); paint.roughness = 0.8
	for i in range(0, 26):
		box(Vector3(-6 + i * 3, 0.012, 5.0), Vector3(1.6, 0.02, 0.14), paint, false, false)
	# street lamps (warm sodium) with poles
	var pole := StandardMaterial3D.new(); pole.albedo_color = Color(0.12, 0.12, 0.13); pole.metallic = 0.6; pole.roughness = 0.5
	var bulb := StandardMaterial3D.new(); bulb.albedo_color = Color(1, 0.8, 0.5); bulb.emission_enabled = true; bulb.emission = Color(1, 0.75, 0.4); bulb.emission_energy_multiplier = 4
	for x in [2.0, 18.0, 34.0, 50.0, 64.0]:
		for z in [0.5, 9.5]:
			var zz: float = z
			box(Vector3(x, 2.4, zz), Vector3(0.14, 4.8, 0.14), pole, true, true)
			box(Vector3(x, 4.8, zz + (0.6 if zz < 5 else -0.6)), Vector3(0.5, 0.18, 0.9), bulb, false, false)
			box(Vector3(x, 4.78, zz + (0.12 if zz < 5 else -0.12)), Vector3(0.1, 0.1, 0.32), pole, false, false)
			lamp(Vector3(x, 4.5, zz + (1.0 if zz < 5 else -1.0)), Color(1.0, 0.72, 0.42), 2.2, 11.0)
	# alley lamp (one bulb over the back door, a pool of light the crew must cross)
	lamp(Vector3(42, 3.2, 30.6), Color(1.0, 0.85, 0.6), 1.4, 6.0)

func _background_blocks() -> void:
	# north side of the street — the Party office is the storefront at x -6..10
	var north := [[-8.0, 10.0, "storefront_side"], [10.0, 24.0, "tenement_side"], [24.0, 40.0, "brick_side"], [40.0, 56.0, "tenement_side"], [56.0, 70.0, "storefront_side"]]
	for b in north:
		var x0: float = b[0]; var x1: float = b[1]
		box(Vector3((x0 + x1) / 2, 4.5, -6.0), Vector3(x1 - x0 - 0.1, 9.0, 12.0), mats.brick_dark)
		_facade(x0, x1, 0.01, mats[b[2]], 0.0)
	# south side blocks either side of Sutter Printing
	_low_block(-8, 10, 20, 30, "LIQUOR · CHECKS CASHED")
	_low_block(46, 10, 70, 30, "CENTRAL AVE RADIO & TV")
	# far side of the alley
	_low_block(-8, 34, 70, 40, "")
	# signs
	label("BLACK PANTHER PARTY", Vector3(1.0, 3.95, -0.25), PI, 96, Color(1, 0.85, 0.35))
	label("FREE BREAKFAST FOR CHILDREN  •  ALL POWER TO THE PEOPLE", Vector3(1.0, 3.35, -0.25), PI, 40)
	label("SUTTER PRINTING CO.", Vector3(34, 3.4, 9.85), PI, 88, Color(0.9, 0.9, 0.85))
	# Party office door (crew entry / extraction)
	var glow := StandardMaterial3D.new(); glow.albedo_color = Color(1, 0.8, 0.5); glow.emission_enabled = true; glow.emission = Color(1, 0.78, 0.45); glow.emission_energy_multiplier = 1.4
	box(Vector3(1.0, 1.1, -0.05), Vector3(1.4, 2.2, 0.08), glow, false, false)
	lamp(Vector3(1.0, 2.4, 0.8), Color(1, 0.8, 0.5), 1.6, 6.0)

func _low_block(x0: float, z0: float, x1: float, z1: float, sign_text: String) -> void:
	var h := 3.6
	box(Vector3((x0 + x1) / 2, h / 2, (z0 + z1) / 2), Vector3(x1 - x0, h, z1 - z0), mats.brick_dark)
	var roof := _tex_mat("res://assets/tex/concrete.jpg", 3.0, 0.95, Color(0.34, 0.33, 0.36))
	box(Vector3((x0 + x1) / 2, h + 0.08, (z0 + z1) / 2), Vector3(x1 - x0, 0.16, z1 - z0), roof, false, false)
	# brick parapet around the roof edge
	for e in [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]:
		var horiz: bool = e[1] == e[3]
		var L: float = (e[2] - e[0]) if horiz else (e[3] - e[1])
		box(Vector3((e[0] + e[2]) / 2.0, h + 0.45, (e[1] + e[3]) / 2.0), Vector3(L if horiz else 0.3, 0.7, 0.3 if horiz else L), mats.brick, false, false)
	# a water tank on stilts and a lit skylight
	var tank := StandardMaterial3D.new(); tank.albedo_color = Color(0.36, 0.27, 0.2); tank.roughness = 0.9
	var tm := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 1.1; cm.bottom_radius = 1.1; cm.height = 2.0; tm.mesh = cm; tm.material_override = tank
	tm.position = Vector3(x0 + (x1 - x0) * 0.7, h + 2.1, (z0 + z1) / 2 + 1.0); add_child(tm)
	var sky := StandardMaterial3D.new(); sky.albedo_color = Color(0.9, 0.75, 0.45); sky.emission_enabled = true; sky.emission = Color(1, 0.75, 0.4); sky.emission_energy_multiplier = 0.9
	box(Vector3(x0 + (x1 - x0) * 0.3, h + 0.2, (z0 + z1) / 2), Vector3(2.4, 0.1, 1.6), sky, false, false)
	# rooftop clutter: vents, a water tank, a skylight glow
	var vent := StandardMaterial3D.new(); vent.albedo_color = Color(0.4, 0.4, 0.42); vent.metallic = 0.5
	for i in int((x1 - x0) / 7):
		box(Vector3(x0 + 3 + i * 7, h + 0.5, (z0 + z1) / 2 + (1.5 if i % 2 else -2.0)), Vector3(1.2, 0.8, 1.2), vent, false, false)
	if sign_text != "":
		label(sign_text, Vector3((x0 + x1) / 2, 2.9, z0 - 0.02), PI, 56, Color(0.95, 0.55, 0.35))
		# shopfront glow
		var g := StandardMaterial3D.new(); g.albedo_color = Color(0.9, 0.7, 0.4); g.emission_enabled = true; g.emission = Color(1, 0.7, 0.35); g.emission_energy_multiplier = 0.8
		box(Vector3((x0 + x1) / 2, 1.3, z0 - 0.02), Vector3(min(8.0, x1 - x0 - 4), 1.8, 0.04), g, false, false)

func _facade(x0: float, x1: float, z: float, mat: Material, rot: float) -> void:
	var mi := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(x1 - x0, 9.0)
	mi.mesh = q; mi.material_override = mat
	mi.position = Vector3((x0 + x1) / 2, 4.5, z); mi.rotation.y = rot
	add_child(mi)

func _halberd_building() -> void:
	var B = mats.brick
	# floors
	floor_rect(22, 10, 32, 18, mats.lino, 0.02)      # lobby
	floor_rect(32, 10, 40, 18, mats.wood, 0.02)      # Sutter's office
	floor_rect(40, 10, 46, 18, mats.lino, 0.02)      # radio room
	floor_rect(22, 18, 46, 20, mats.lino, 0.02)      # hallway
	floor_rect(22, 20, 30, 30, mats.concrete, 0.02)  # storage
	floor_rect(30, 20, 38, 30, mats.lino, 0.02)      # break room
	floor_rect(38, 20, 46, 30, mats.concrete, 0.02)  # loading
	# outer walls (brick outside)
	wall(22, 10, 46, 10, B, [[26.5, 27.5]])          # street front, front door at x 27
	wall(22, 30, 46, 30, B, [[41.5, 42.5]])          # alley, back door at x 42
	wall(22, 10, 22, 30, B)
	wall(46, 10, 46, 30, B)
	# interior
	wall(22, 18, 46, 18, mats.plaster_c, [[26.5, 27.5], [35.5, 36.5], [42.5, 43.5]])
	wall(22, 20, 46, 20, mats.plaster_g, [[25.5, 26.5], [33.5, 34.5], [41.5, 42.5]])
	wall(32, 10, 32, 18, mats.plaster_c)
	wall(40, 10, 40, 18, mats.plaster_y)
	wall(30, 20, 30, 30, mats.plaster_g)
	wall(38, 20, 38, 30, mats.plaster_y)
	# street-side windows: dark glass panels with bars of light
	var glass := StandardMaterial3D.new(); glass.albedo_color = Color(0.05, 0.07, 0.1); glass.metallic = 0.4; glass.roughness = 0.15
	for x in [23.8, 30.2, 34.0, 38.0, 43.0]:
		box(Vector3(x, 1.7, 9.88), Vector3(1.6, 1.2, 0.04), glass, false, false)
	# doors: [x, z, axis ("x" = wall runs along x), locked, name]
	var dd := [[27.0, 10.0, "x", true, "Front door"], [42.0, 30.0, "x", false, "Back door"],
		[27.0, 18.0, "x", false, "Lobby"], [36.0, 18.0, "x", false, "Office"], [43.0, 18.0, "x", true, "Radio room"],
		[26.0, 20.0, "x", true, "Storage"], [34.0, 20.0, "x", false, "Break room"], [42.0, 20.0, "x", false, "Loading"]]
	for d in dd:
		var door := Door.new()
		door.setup(self, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], mats.door, mats.trim)
		add_child(door); doors.append(door)
	# rooms (for clearing logic and lights)
	_room("Lobby", Rect2(22, 10, 10, 8), Color(1.0, 0.86, 0.62), 1.5)
	_room("Sutter's office", Rect2(32, 10, 8, 8), Color(1.0, 0.8, 0.55), 1.4)
	_room("Radio room", Rect2(40, 10, 6, 8), Color(0.75, 0.9, 1.0), 1.5)
	_room("Hallway", Rect2(22, 18, 24, 2), Color(1.0, 0.9, 0.7), 1.0)
	_room("Storage", Rect2(22, 20, 8, 10), Color(1.0, 0.75, 0.5), 0.7)
	_room("Break room", Rect2(30, 20, 8, 10), Color(0.95, 1.0, 0.85), 1.5)
	_room("Loading", Rect2(38, 20, 8, 10), Color(1.0, 0.85, 0.6), 1.1)

func _room(name: String, r: Rect2, col: Color, e: float) -> void:
	var c := Vector3(r.position.x + r.size.x / 2, 2.7, r.position.y + r.size.y / 2)
	var l := lamp(c, col, e, max(r.size.x, r.size.y) * 0.85)
	if r.size.y > 3.0: l.shadow_enabled = false
	# hallway gets a second bulb
	if name == "Hallway":
		l.position.x = 28; lamp(Vector3(40, 2.7, 19), col, e, 9.0)
	var pts := []
	var m := 1.0
	for p in [Vector2(r.position.x + m, r.position.y + m), Vector2(r.end.x - m, r.position.y + m), Vector2(r.position.x + m, r.end.y - m), Vector2(r.end.x - m, r.end.y - m)]:
		pts.append(Vector3(p.x, 0, p.y))
	rooms.append({"name": name, "rect": r, "points": pts, "light": l, "cleared": false})

func room_at(p: Vector3) -> Dictionary:
	for r in rooms:
		if (r.rect as Rect2).has_point(Vector2(p.x, p.z)): return r
	return {}

func _props() -> void:
	dress = Dressing.new(self)
	var F := "res://assets/furniture/%s.glb"
	var U := "res://assets/urban/%s.glb"
	var C := "res://assets/cars/%s.glb"
	# lobby: reception desk, waiting bench, filing cabinets, plant
	prop(F % "desk", Vector3(25, 0, 13.5), 0, 1.6)
	prop(F % "chairDesk", Vector3(25, 0, 12.6), PI, 1.6)
	prop(F % "benchCushion", Vector3(30.6, 0, 14), PI / 2, 1.6)
	prop(F % "bookcaseClosed", Vector3(22.5, 0, 16.6), PI / 2, 1.6)
	prop(F % "pottedPlant", Vector3(31.2, 0, 10.8), 0, 1.6)
	prop(F % "lampSquareFloor", Vector3(22.8, 0, 10.8), 0, 1.6, false)
	dress.desk_lamp(Vector3(25.4, 0.78, 13.7))
	dress.filing(Vector3(29.4, 0, 10.45), 2)
	dress.poster(Vector3(25.0, 1.8, 17.87), PI, Vector2(1.4, 0.9), Color(0.55, 0.15, 0.1), "SUTTER PRINTING CO.  EST. 1951  LETTERPRESS · FORMS · FLYERS")
	# Sutter's office
	prop(F % "desk", Vector3(36, 0, 12.5), 0, 1.8)
	prop(F % "chairDesk", Vector3(36, 0, 11.6), PI, 1.6)
	prop(F % "bookcaseClosedWide", Vector3(39.4, 0, 15), -PI / 2, 1.6)
	prop(F % "loungeChair", Vector3(33.4, 0, 16.4), PI * 0.75, 1.6)
	dress.desk_lamp(Vector3(36.6, 0.78, 12.3))
	dress.filing(Vector3(32.45, 0, 11.2), 2, -PI / 2)
	dress.poster(Vector3(36.0, 1.8, 10.13), 0, Vector2(1.6, 1.0), Color(0.55, 0.62, 0.5), "")
	dress.poster(Vector3(39.88, 1.7, 12.0), -PI / 2, Vector2(0.7, 0.9), Color(0.3, 0.25, 0.2), "HALBERD SECURITY — CONTRACT 7")
	prop(F % "rugRectangle", Vector3(36, 0.03, 14.5), 0, 2.2, false)
	# radio room: listening desks, the tapes
	dress.wiretap_rig(Vector3(42.8, 0, 10.5), 0.0)
	prop(F % "chairDesk", Vector3(42.8, 0, 12.4), PI, 1.6, false)
	dress.filing(Vector3(40.5, 0, 10.45), 2)
	dress.poster(Vector3(40.12, 1.7, 14.0), PI / 2, Vector2(1.1, 0.8), Color(0.75, 0.72, 0.6), "SUBJECTS: B.P.P. CENTRAL AVE. — ALL LINES")
	prop(F % "deskCorner", Vector3(45.0, 0, 15.5), -PI / 2, 1.6)
	prop(F % "cabinetTelevision", Vector3(40.7, 0, 16.8), PI / 2, 1.6)
	# storage: shelving, boxes (hostages sit here)
	for i in 4:
		prop(F % "bookcaseOpen", Vector3(22.6, 0, 21.5 + i * 2.0), PI / 2, 1.6)
	for p in [Vector3(28.5, 0, 28.6), Vector3(27.3, 0, 29.0), Vector3(28.8, 0, 27.2)]:
		prop(F % "cardboardBoxClosed", p, randf() * PI, 1.8)
	# break room
	prop(F % "table", Vector3(34, 0, 25), 0, 1.8)
	for p in [Vector3(33, 0, 24.2), Vector3(35, 0, 24.2), Vector3(33, 0, 25.8), Vector3(35, 0, 25.8)]:
		prop(F % "chair", p, (0.0 if p.z > 25 else PI), 1.6, false)
	prop(F % "kitchenFridge", Vector3(37.3, 0, 21.0), -PI / 2, 1.6)
	prop(F % "kitchenCabinet", Vector3(37.4, 0, 22.4), -PI / 2, 1.6)
	prop(F % "kitchenCoffeeMachine", Vector3(37.4, 1.2, 22.4), -PI / 2, 1.6, false)
	prop(F % "loungeSofa", Vector3(31.0, 0, 28.6), PI / 2, 1.6)
	# loading bay: pallets and crates, the HALBERD van outside in the alley
	for p in [Vector3(39.5, 0, 22), Vector3(39.5, 0, 24), Vector3(44.5, 0, 22.5), Vector3(44.6, 0, 26.5)]:
		prop(U % "pallet", p, 0, 1.4)
		prop(F % "cardboardBoxClosed", p + Vector3(0, 0.3, 0), randf() * PI, 1.8, false)
	var C6 := "res://assets/cars60/%s.glb"
	prop(C6 % "van", Vector3(35, 0, 32), PI / 2, 1.05)
	dress.press(Vector3(39.9, 0, 27.6), 0.0)
	dress.press(Vector3(44.9, 0, 24.4), -PI / 2)
	dress.paper_stacks(Vector3(40.6, 0, 25.8), 4)
	dress.poster(Vector3(38.13, 1.7, 26.0), PI / 2, Vector2(0.9, 1.2), Color(0.85, 0.8, 0.3), "COUNTER-PROGRAM\nLEAFLETS — RUSH")
	# street: parked cars, a HALBERD sedan by the front door, dumpsters and barriers
	prop(C6 % "sedan", Vector3(12, 0, 3.4), PI / 2, 1.0)
	prop(C6 % "taxi", Vector3(47, 0, 3.4), -PI / 2, 1.0)
	prop(C6 % "sedan", Vector3(30, 0, 6.7), -PI / 2, 1.0)
	prop(C6 % "wagon", Vector3(21, 0, 6.7), -PI / 2, 1.0)
	prop(C6 % "van", Vector3(56, 0, 6.6), -PI / 2, 1.05)
	prop(C6 % "police", Vector3(-3, 0, 6.6), -PI / 2, 1.0)
	prop(U % "detail-dumpster-closed", Vector3(20.9, 0, 26), PI / 2, 1.3)
	prop(U % "detail-dumpster-open", Vector3(26, 0, 33.2), 0, 1.3)
	prop(U % "detail-barrier-type-a", Vector3(21, 0, 11.5), PI / 2, 1.2)
	prop(U % "detail-bench", Vector3(14, 0, 1.1), 0, 1.3)
	prop(U % "detail-bench", Vector3(52, 0, 9.0), PI, 1.3)
	# Central Avenue street life
	for x in [8.0, 26.0, 44.0, 58.0]: dress.palm(Vector3(x, 0, 1.55), randf_range(10.0, 13.0))
	for x in [-6.0, 68.0]: dress.palm(Vector3(x, 0, 9.65), randf_range(10.0, 13.5))
	for x in [-14.0, -2.0, 15.0, 30.0, 47.0, 63.0, 75.0]: dress.palm(Vector3(x, 0, -9.0 - randf() * 4.0), randf_range(13.0, 17.0))
	dress.hydrant(Vector3(6.0, 0, 1.55)); dress.hydrant(Vector3(39.0, 0, 9.4))
	for x in range(-5, 20, 3):
		if absf(x - 2.0) > 1.0 and absf(x - 18.0) > 1.0 and absf(x - 12.0) > 2.5: dress.meter(Vector3(x, 0, 8.35))
	for x in range(48, 69, 3):
		if absf(x - 50.0) > 1.0 and absf(x - 64.0) > 1.0 and absf(x - 56.0) > 2.5: dress.meter(Vector3(x, 0, 8.35))
	dress.news_box(Vector3(20.4, 0, 1.25), Color(0.75, 0.6, 0.1)); dress.news_box(Vector3(21.05, 0, 1.25), Color(0.12, 0.25, 0.5))
	dress.news_box(Vector3(47.2, 0, 9.45), Color(0.6, 0.1, 0.08), PI)
	dress.trash_can(Vector3(9.4, 0, 1.4)); dress.trash_can(Vector3(53.6, 0, 9.4)); dress.trash_can(Vector3(23.0, 0, 31.2))
	dress.mailbox(Vector3(36.6, 0, 1.3))
	dress.phone_booth(Vector3(61.5, 0, 1.0))
	dress.neon(Vector3(9.5, 3.7, 0.15), 0.0, "LIQUOR", Color(1.0, 0.2, 0.15))
	dress.neon(Vector3(26.0, 3.5, 0.15), 0.0, "RECORDS", Color(1.0, 0.35, 0.75))
	dress.neon(Vector3(42.0, 3.6, 0.15), 0.0, "BARBER", Color(0.3, 0.6, 1.0))
	dress.neon(Vector3(57.0, 3.6, 0.15), 0.0, "SOUL FOOD", Color(1.0, 0.6, 0.15))
	dress.steam(Vector3(40.0, 0, 5.2))
	dress.rain()

func _spawns() -> void:
	spawns.crew = [Vector3(0.0, 0, 0.9), Vector3(1.4, 0, 1.1), Vector3(-1.2, 0, 1.2), Vector3(2.6, 0, 0.9)]
	spawns.exfil = Rect2(-4, -0.5, 9, 3)
	# enemies: [key, pos, yaw, route(array of Vector3) or null, room]
	spawns.enemies = [
		["guard", Vector3(27.0, 0, 9.0), PI, null],                                                  # at the front door
		["guard", Vector3(14.0, 0, 9.1), 0.0, [Vector3(14, 0, 9.1), Vector3(44, 0, 9.1)]],              # street patrol
		["guard", Vector3(21.0, 0, 30.8), 0.0, [Vector3(21, 0, 12), Vector3(21, 0, 31.5), Vector3(44, 0, 31.5)]],  # passage + alley
		["guard", Vector3(29.0, 0, 15.0), -PI / 2, null],                                             # lobby
		["officer", Vector3(36.0, 0, 13.8), PI, [Vector3(36, 0, 13.8), Vector3(34, 0, 16), Vector3(38, 0, 16)]],  # Sutter's supervisor
		["guard", Vector3(43.0, 0, 13.6), PI, null],                                                  # radio operator
		["guard", Vector3(44.5, 0, 16.5), -PI / 2, null],                                             # radio room
		["guard", Vector3(28.5, 0, 24.5), PI / 2, null],                                              # watching the hostages
		["guard", Vector3(34.0, 0, 23.4), 0.0, null],                                                 # break room
		["guard", Vector3(35.0, 0, 26.6), PI, null],                                                  # break room
		["guard", Vector3(42.0, 0, 28.6), 0.0, [Vector3(42, 0, 28.6), Vector3(42, 0, 22), Vector3(45, 0, 24)]],   # loading bay
	]
	spawns.hostages = [["civ1", Vector3(24.0, 0, 28.6)], ["civ3", Vector3(25.4, 0, 28.8)]]
	spawns.tapes = Vector3(45.0, 0.95, 15.5)
	spawns.alarm = Vector3(22.4, 0, 12.5)
	spawns.crew_yaw = PI
	spawns.reinf = Vector3(60, 0, 5.0)
	spawns.intro = [Vector3(52, 0, 14), Vector3(34, 0, 16)]


func _process(dt: float) -> void:
	if dress: dress.tick(dt)
	if harbor: harbor.tick(dt, get_parent())
	if chicago: chicago.tick(dt, get_parent())
	if railyard: railyard.tick(dt, get_parent())
	if harlem: harlem.tick(dt, get_parent())
	if lumberyard: lumberyard.tick(dt, get_parent())
	if algiers: algiers.tick(dt, get_parent())

func _m_color(c: Color, rough := 0.8, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal
	return m
