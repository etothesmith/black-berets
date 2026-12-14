class_name Harlem
extends RefCounted
## Mission 5 · Lenox Avenue — Harlem, February 1970, 1:10 AM.
## HALBERD runs its New York station out of an old trolley barn behind a fence on Lenox:
## a counterfeit press printing fake Black Panther papers, Royce Sutter's study and his files.

var lv: Level
var M := {}
var charge_center := Vector3(34, 0, 26)
var press_nodes: Array = []
var tower_light: SpotLight3D
var _t := 0.0

func _init(level: Level) -> void:
	lv = level

func build() -> void:
	M.steel = lv._m_color(Color(0.16, 0.17, 0.18), 0.5, 0.6)
	M.green_globe = lv.dress._emis(Color(0.5, 1.0, 0.6), Color(0.35, 1.0, 0.5), 3.0)
	M.wood = lv._m_color(Color(0.28, 0.2, 0.14), 0.85)
	_environment()
	_street()
	_depot()
	_compound()
	lv.dress.rain([Vector4(20, 10, 48, 32), Vector4(0, 0, 0, 0)])
	_spawns()

func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.05, 0.05, 0.09)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.38, 0.4, 0.62); e.ambient_light_energy = 0.5
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.12
	e.fog_enabled = true; e.fog_light_color = Color(0.12, 0.12, 0.2); e.fog_density = 0.012
	e.glow_enabled = true; e.glow_intensity = 0.65; e.glow_bloom = 0.05
	Gfx.upgrade(e, true)
	we.environment = e; lv.add_child(we)
	var moon := DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-55, -30, 0)
	moon.light_color = Color(0.6, 0.68, 1.0); moon.light_energy = 0.36; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 70.0
	lv.add_child(moon)

func _street() -> void:
	lv.floor_rect(-14, -2, 90, 10.5, lv.mats.sidewalk, 0.0)
	lv.floor_rect(-14, 1.8, 90, 8.2, lv.mats.asphalt, 0.01)
	lv.floor_rect(-14, 10.5, 90, 44, lv.mats.concrete, 0.0)
	for z in [1.8, 8.2]: lv.box(Vector3(38, 0.07, z), Vector3(104, 0.14, 0.18), lv.mats.curb, false, false)
	var dash := lv._m_color(Color(0.9, 0.85, 0.6), 0.6)
	for x in range(-12, 88, 6): lv.box(Vector3(x, 0.02, 5.0), Vector3(2.5, 0.02, 0.15), dash, false, false)
	# north side: tenements, the Lenox Lounge, a theater marquee
	var north := [[-14.0, 4.0, "tenement_side"], [4.0, 20.0, "storefront_side"], [20.0, 36.0, "tenement_side"], [36.0, 52.0, "brick_side"], [52.0, 70.0, "storefront_side"], [70.0, 90.0, "tenement_side"]]
	for b in north:
		var x0: float = b[0]; var x1: float = b[1]
		lv.box(Vector3((x0 + x1) / 2, 4.5, -8.0), Vector3(x1 - x0 - 0.1, 9.0, 12.0), lv.mats.brick_dark)
		lv._facade(x0, x1, -2.0, lv.mats[b[2]], 0.0)
	lv.dress.neon(Vector3(12.0, 3.4, -1.85), 0.0, "LENOX LOUNGE", Color(1.0, 0.25, 0.3), 110)
	lv.dress.neon(Vector3(44.0, 3.6, -1.85), 0.0, "HOTEL THERESA", Color(0.95, 0.85, 0.4), 90)
	lv.dress.neon(Vector3(61.0, 3.3, -1.85), 0.0, "BARBECUE · CHICKEN · WAFFLES", Color(0.3, 0.85, 1.0), 70)
	# theater marquee with chaser bulbs
	var mq := lv.dress._node(Vector3(76, 0, -1.2))
	lv.dress._box(mq, Vector3(0, 3.8, 0.8), Vector3(9.0, 1.6, 1.6), lv._m_color(Color(0.15, 0.12, 0.1), 0.6))
	lv.dress._box(mq, Vector3(0, 3.8, 1.62), Vector3(8.6, 1.2, 0.04), lv.dress._emis(Color(0.95, 0.9, 0.75), Color(1, 0.92, 0.7), 1.6))
	lv.label("TONIGHT · THE SOUL REVUE", Vector3(76, 3.8, 0.45), 0.0, 60, Color(0.12, 0.1, 0.08))
	for k in 22:
		var bulb := lv.dress._box(mq, Vector3(-4.4 + k * 0.42, 4.66, 1.62), Vector3(0.12, 0.12, 0.12), lv.dress._emis(Color(1, 0.85, 0.5), Color(1, 0.8, 0.4), 4.0))
		lv.dress.blinkers.append([bulb.material_override, 4.0, 6.0, k * 0.9])
	lv.lamp(Vector3(76, 3.0, 2.0), Color(1.0, 0.85, 0.55), 2.0, 9.0)
	# the subway entrance with its green globes
	var sw := lv.dress._node(Vector3(30, 0, 9.0))
	for x in [-1.6, 1.6]:
		lv.dress._box(sw, Vector3(x, 0.55, 0), Vector3(0.08, 1.1, 3.0), M.steel)
		var post := lv.dress._node(Vector3(30 + x, 0, 7.7)); lv.dress._cyl(post, Vector3(0, 1.3, 0), 0.06, 2.6, M.steel)
		var globe := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.24; sm.height = 0.48; globe.mesh = sm; globe.material_override = M.green_globe
		globe.position = Vector3(0, 2.75, 0); post.add_child(globe)
		var gl := OmniLight3D.new(); gl.light_color = Color(0.4, 1.0, 0.55); gl.light_energy = 1.0; gl.omni_range = 5.0; gl.position = Vector3(0, 2.7, 0); post.add_child(gl)
	lv.dress._box(sw, Vector3(0, 0.02, 0), Vector3(3.0, 0.04, 3.0), lv._m_color(Color(0.02, 0.02, 0.03), 0.9))
	lv.label("SUBWAY · 125 ST", Vector3(30, 1.2, 7.48), 0.0, 40, Color(0.9, 0.9, 0.85))
	lv.block_rect(28.3, 7.5, 31.7, 10.5)
	for x in [-6.0, 10.0, 22.0, 40.0, 56.0, 70.0, 86.0]:
		var n := lv.dress._node(Vector3(x, 0, 9.4))
		lv.dress._cyl(n, Vector3(0, 2.6, 0), 0.07, 5.2, lv.mats.trim)
		lv.dress._box(n, Vector3(0, 5.2, -0.4), Vector3(0.45, 0.18, 0.8), lv.mats.trim)
		lv.dress._box(n, Vector3(0, 5.1, -0.5), Vector3(0.35, 0.04, 0.55), lv.dress._emis(Color(1, 0.85, 0.6), Color(1, 0.78, 0.5), 3.0))
		lv.lamp(Vector3(x, 4.9, 8.6), Color(1.0, 0.78, 0.5), 1.7, 10.0)
	lv.dress.hydrant(Vector3(4, 0, 9.0)); lv.dress.trash_can(Vector3(16, 0, 9.4)); lv.dress.news_box(Vector3(36.5, 0, 9.4), Color(0.6, 0.1, 0.08), PI)
	lv.dress.phone_booth(Vector3(66, 0, 1.0)); lv.dress.steam(Vector3(48, 0, 5.0)); lv.dress.steam(Vector3(8, 0, 4.0))
	lv.prop("res://assets/cars60/sedan.glb", Vector3(6, 0, 7.0), -PI / 2, 1.0)
	lv.prop("res://assets/cars60/taxi.glb", Vector3(46, 0, 3.0), PI / 2, 1.0)
	lv.prop("res://assets/cars60/police.glb", Vector3(60, 0, 7.0), -PI / 2, 1.0)
	lv.prop("res://assets/cars60/wagon.glb", Vector3(80, 0, 7.0), -PI / 2, 1.0)

## The old trolley barn: brick, tall arched windows; office, Sutter's study, archive, press hall.
func _depot() -> void:
	var B = lv.mats.brick
	lv.floor_rect(22, 12, 30, 20, lv.mats.lino, 0.02)       # front office
	lv.floor_rect(30, 12, 38, 20, lv.mats.wood, 0.02)       # Sutter's study
	lv.floor_rect(38, 12, 46, 20, lv.mats.lino, 0.02)       # archive
	lv.floor_rect(22, 20, 46, 30, lv.mats.concrete, 0.02)   # press hall
	lv.wall(22, 12, 46, 12, B, [[25.5, 26.5]], 4.4)
	lv.wall(22, 30, 46, 30, B, [[41.0, 43.0]], 4.4)
	lv.wall(22, 12, 22, 30, B, [[25.5, 26.5]], 4.4)
	lv.wall(46, 12, 46, 30, B, [], 4.4)
	lv.wall(22, 20, 46, 20, lv.mats.plaster_c, [[25.5, 26.5], [33.5, 34.5], [41.5, 42.5]])
	lv.wall(30, 12, 30, 20, lv.mats.plaster_c, [[15.5, 16.5]])
	lv.wall(38, 12, 38, 20, lv.mats.plaster_y)
	for d in [[26.0, 12.0, "x", true, "Depot front door"], [22.0, 26.0, "z", false, "Side door"], [42.0, 30.0, "x", false, "Loading doors"],
			[26.0, 20.0, "x", false, "Office to hall"], [34.0, 20.0, "x", false, "Study to hall"], [42.0, 20.0, "x", true, "Archive"], [30.0, 16.0, "z", false, "Study"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Front office", Rect2(22, 12, 8, 8), Color(1.0, 0.85, 0.6), 1.3)
	lv._room("Sutter's study", Rect2(30, 12, 8, 8), Color(1.0, 0.78, 0.5), 1.3)
	lv._room("Archive", Rect2(38, 12, 8, 8), Color(0.9, 0.95, 1.0), 1.2)
	lv._room("Press hall", Rect2(22, 20, 24, 10), Color(1.0, 0.88, 0.65), 1.7)
	(lv.rooms[-1].light as OmniLight3D).omni_range = 16.0
	# arched windows on the street face
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.45), 1.3)
	for x in [24.0, 29.0, 34.0, 39.0, 44.0]:
		lv.box(Vector3(x, 2.4, 11.88), Vector3(1.6, 2.2, 0.05), win, false, false)
	lv.label("HALBERD SECURITY CORP. · NEW YORK", Vector3(34, 3.9, 11.84), PI, 54, Color(0.92, 0.88, 0.75))
	# the counterfeit press and its product
	lv.dress.press(Vector3(30.0, 0, 26.0), 0.0); lv.dress.press(Vector3(38.0, 0, 26.0), 0.0)
	lv.dress.paper_stacks(Vector3(26.0, 0, 23.0), 5); lv.dress.paper_stacks(Vector3(43.5, 0, 24.5), 4)
	lv.dress.poster(Vector3(34.0, 2.2, 29.86), PI, Vector2(2.6, 1.6), Color(0.85, 0.82, 0.7), "THE BLACK PANTHER — \"PARTY SPLITS, LEADERS FLEE\"  (proof · not for release)")
	# study: Sutter's desk with the evidence file, a liquor cart, a big map
	lv.box(Vector3(34.0, 0.4, 13.6), Vector3(2.4, 0.8, 1.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(33.2, 0.82, 13.6))
	lv.dress.poster(Vector3(34.0, 2.0, 12.13), 0, Vector2(2.4, 1.4), Color(0.5, 0.55, 0.45), "")
	lv.dress.filing(Vector3(31.0, 0, 19.0), 2, PI)
	# archive: rows of filing cabinets
	for r in 3: lv.dress.filing(Vector3(39.0, 0, 13.0 + r * 2.0), 3, 0.0)

func _compound() -> void:
	# chain-link compound fence with a gate on Lenox, a watchtower in the corner
	var fence := lv._m_color(Color(0.42, 0.44, 0.46, 0.35), 0.5, 0.7); fence.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lv.box(Vector3(18.0, 1.2, 10.6), Vector3(12.0, 2.4, 0.05), fence, true, true)
	lv.box(Vector3(43.0, 1.2, 10.6), Vector3(18.0, 2.4, 0.05), fence, true, true)
	lv.box(Vector3(12.0, 1.2, 22.0), Vector3(0.05, 2.4, 23.0), fence, true, true)
	lv.box(Vector3(52.0, 1.2, 22.0), Vector3(0.05, 2.4, 23.0), fence, true, true)
	lv.box(Vector3(32.0, 1.2, 34.0), Vector3(40.0, 2.4, 0.05), fence, true, true)
	for x in range(12, 53, 4): lv.box(Vector3(x, 1.3, 10.6), Vector3(0.08, 2.6, 0.08), M.steel, false, false)
	lv.label("RESTRICTED · HALBERD PERSONNEL ONLY", Vector3(18, 1.8, 10.55), PI, 36, Color(0.95, 0.4, 0.15))
	# the gate gap is x 24..34 on the fence line z 10.6 (covered by the gate guards)
	# watchtower (decor) with a sweeping lamp
	var tw := lv.dress._node(Vector3(14.5, 0, 31.5))
	for x in [-1.2, 1.2]:
		for z in [-1.2, 1.2]: lv.dress._box(tw, Vector3(x, 3.0, z), Vector3(0.18, 6.0, 0.18), M.wood)
	lv.dress._box(tw, Vector3(0, 6.1, 0), Vector3(3.2, 0.2, 3.2), M.wood)
	lv.dress._box(tw, Vector3(0, 7.4, 0), Vector3(3.4, 0.2, 3.4), M.wood)
	lv.block_rect(13.0, 30.0, 16.0, 33.0)
	tower_light = SpotLight3D.new(); tower_light.position = Vector3(14.5, 6.8, 31.5); tower_light.light_energy = 5.0
	tower_light.spot_range = 26.0; tower_light.spot_angle = 14.0; tower_light.light_color = Color(1, 0.95, 0.85)
	lv.add_child(tower_light)
	# yard: a HALBERD truck, barrels, a guard dog's run
	lv.prop("res://assets/cars60/van.glb", Vector3(48.0, 0, 26.0), PI, 1.05)
	for k in 4:
		var b := lv.dress._node(Vector3(17.0 + k * 0.7, 0, 24.0)); lv.dress._cyl(b, Vector3(0, 0.45, 0), 0.3, 0.9, lv._m_color(Color(0.3, 0.32, 0.3), 0.6, 0.4))
	lv.block_rect(16.5, 23.5, 20.0, 24.5)
	lv._low_block(-14, 12, 10, 40, "")
	lv._low_block(54, 12, 90, 40, "")

func tick(dt: float, _game) -> void:
	_t += dt
	if tower_light:
		var a := sin(_t * 0.4) * 0.9
		tower_light.look_at(Vector3(24.0 + sin(a) * 10.0, 0, 26.0 - cos(a) * 4.0), Vector3.UP)

## Otis's charge: the counterfeit presses go up.
func wreck() -> void:
	var char_m := lv._m_color(Color(0.05, 0.045, 0.04), 0.95)
	for n in lv.dress.spinners:
		var nd: Node3D = n[0]
		if is_instance_valid(nd) and nd.global_position.distance_to(charge_center) < 8.0: n[1] = 0.0
	for c in lv.get_children():
		if c.get_class() == "Node3D" and (c as Node3D).position.distance_to(charge_center) < 7.0:
			for m in (c as Node3D).find_children("*", "MeshInstance3D", true, false):
				(m as MeshInstance3D).material_override = char_m
	var fire := CPUParticles3D.new(); fire.position = charge_center + Vector3(0, 1.5, 0)
	fire.amount = 50; fire.lifetime = 1.4; fire.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; fire.emission_box_extents = Vector3(6, 0.5, 1.5)
	fire.direction = Vector3(0, 1, 0); fire.spread = 15.0; fire.initial_velocity_min = 1.0; fire.initial_velocity_max = 3.0; fire.gravity = Vector3(0, 2.0, 0)
	fire.scale_amount_min = 1.0; fire.scale_amount_max = 2.2
	var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; sm.radial_segments = 8; sm.rings = 4
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; sm.material = m; fire.mesh = sm
	var g := Gradient.new(); g.set_color(0, Color(1, 0.85, 0.4, 0.9)); g.add_point(0.4, Color(1, 0.35, 0.08, 0.7)); g.set_color(1, Color(0.1, 0.08, 0.08, 0.0))
	fire.color_ramp = g; lv.add_child(fire)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.5, 0.15); l.light_energy = 3.0; l.omni_range = 14.0; l.position = charge_center + Vector3(0, 3, 0); lv.add_child(l)
	lv.dress.flickers.append([l, Label3D.new(), 3.0, 1.0])

func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(-4.0, 0, 4.5), Vector3(-5.2, 0, 5.6), Vector3(-6.4, 0, 4.4), Vector3(-2.6, 0, 5.6)]
	S.crew_yaw = PI / 2
	S.exfil = Rect2(-12, 2, 6, 6)
	S.enemies = [
		["guard", Vector3(25.0, 0, 10.0), PI, null],                                                  # gate left
		["guard", Vector3(33.0, 0, 10.0), PI, null],                                                  # gate right
		["guard", Vector3(10.0, 0, 9.3), 0.0, [Vector3(4, 0, 9.3), Vector3(50, 0, 9.3)]],              # sidewalk
		["officer", Vector3(18.0, 0, 16.0), 0.0, [Vector3(18, 0, 14), Vector3(18, 0, 31), Vector3(48, 0, 32), Vector3(49, 0, 14)]],  # compound supervisor
		["guard", Vector3(26.0, 0, 15.0), 0.0, null],                                                 # front office
		["officer", Vector3(34.0, 0, 15.5), PI, null],                                                # ROYCE SUTTER
		["guard", Vector3(36.6, 0, 18.4), -PI / 2, null],                                             # Sutter's bodyguard
		["guard", Vector3(42.0, 0, 16.0), PI / 2, [Vector3(40, 0, 13.5), Vector3(44.5, 0, 18.5)]],     # archive
		["guard", Vector3(26.0, 0, 27.5), 0.0, [Vector3(24, 0, 22), Vector3(44, 0, 22)]],              # press hall
		["guard", Vector3(34.0, 0, 23.0), 0.0, null],                                                 # pressman
		["guard", Vector3(42.0, 0, 31.0), PI, null],                                                  # loading doors
		["guard", Vector3(20.0, 0, 33.0), 0.0, [Vector3(14, 0, 33), Vector3(50, 0, 33)]],              # back fence
	]
	S.vip_index = 5
	S.vip_name = "Sutter"
	S.hostages = []
	S.tapes = Vector3(34.6, 0.85, 13.6)
	S.alarm = Vector3(22.6, 0, 18.5)
	S.reinf = Vector3(86, 0, 5.0)
	S.intro = [Vector3(70, 0, 6), Vector3(34, 0, 20)]
	S.charge_spot = Vector3(34.0, 0, 28.6)
	S.dogs = [[Vector3(30, 0, 32.5), [Vector3(16, 0, 32.5), Vector3(48, 0, 32.5)]]]
