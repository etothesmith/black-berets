class_name Chicago
extends RefCounted
## Mission 3 · Breakfast at Dawn — 43rd Street, South Side of Chicago, 6:53 AM, rain.
## Mount Zion Baptist hosts the Party's Free Breakfast for Children. HALBERD has planted two
## firebombs (church kitchen, community-center boiler room) set for 7:00, when the kids arrive.

var lv: Level
var M := {}
var train: Node3D
var train_t := 8.0
var train_x := -200.0
var el_lights: Array = []

func _init(level: Level) -> void:
	lv = level

func build() -> void:
	M.grey = lv._tex_mat("res://assets/tex/plaster_grey.png", 3.0, 0.9, Color(0.72, 0.72, 0.7))
	M.steel = lv._m_color(Color(0.16, 0.2, 0.18), 0.55, 0.6)
	M.pew = lv._m_color(Color(0.3, 0.17, 0.08), 0.6)
	M.table = lv._m_color(Color(0.82, 0.8, 0.74), 0.7)
	M.red_carpet = lv._m_color(Color(0.42, 0.06, 0.08), 0.95)
	_environment()
	_street()
	_el_tracks()
	_church()
	_community_center()
	_neighbors()
	lv.dress.rain([Vector4(14, 10, 40, 32), Vector4(46, 10, 64, 30)])
	_spawns()
	if Gfx.high():
		for r in lv.rooms: (r.light as OmniLight3D).light_energy *= 1.35

func _environment() -> void:
	var we := WorldEnvironment.new(); var e := Environment.new()
	e.background_mode = Environment.BG_COLOR; e.background_color = Color(0.2, 0.22, 0.27)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.48, 0.52, 0.62); e.ambient_light_energy = 0.5
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e.tonemap_exposure = 1.0
	e.fog_enabled = true; e.fog_light_color = Color(0.3, 0.33, 0.4); e.fog_density = 0.01
	e.glow_enabled = true; e.glow_intensity = 0.55; e.glow_bloom = 0.04
	Gfx.upgrade(e, true)
	if Gfx.high(): e.volumetric_fog_density = 0.009; e.volumetric_fog_albedo = Color(0.7, 0.74, 0.82); e.ambient_light_energy = 0.65
	we.environment = e; lv.add_child(we)
	var sky := DirectionalLight3D.new(); sky.rotation_degrees = Vector3(-50, 25, 0)
	sky.light_color = Color(0.7, 0.75, 0.9); sky.light_energy = 0.4; sky.shadow_enabled = true
	sky.directional_shadow_max_distance = 70.0
	lv.add_child(sky)

func _street() -> void:
	lv.floor_rect(-14, -2, 96, 10.5, lv.mats.sidewalk, 0.0)
	lv.floor_rect(-14, 1.8, 96, 8.2, lv.mats.asphalt, 0.01)
	lv.floor_rect(-14, 10.5, 96, 46, lv.mats.concrete, 0.0)
	for z in [1.8, 8.2]: lv.box(Vector3(41, 0.07, z), Vector3(110, 0.14, 0.18), lv.mats.curb, false, false)
	var dash := lv._m_color(Color(0.85, 0.75, 0.3), 0.6)
	for x in range(-12, 94, 6): lv.box(Vector3(x, 0.02, 5.0), Vector3(2.5, 0.02, 0.15), dash, false, false)
	# north side: two-flats and storefronts (painted facades over solid blocks)
	var north := [[-14.0, 2.0, "tenement_side"], [2.0, 18.0, "storefront_side"], [18.0, 34.0, "brick_side"], [34.0, 50.0, "tenement_side"], [50.0, 66.0, "storefront_side"], [66.0, 82.0, "brick_side"], [82.0, 96.0, "tenement_side"]]
	for b in north:
		var x0: float = b[0]; var x1: float = b[1]
		lv.box(Vector3((x0 + x1) / 2, 4.5, -8.0), Vector3(x1 - x0 - 0.1, 9.0, 12.0), lv.mats.brick_dark)
		lv._facade(x0, x1, -2.0, lv.mats[b[2]], 0.0)
	lv.label("43RD STREET", Vector3(-6, 0.04, 9.4), 0.0, 60, Color(0.85, 0.85, 0.8))
	for x in [-6.0, 10.0, 26.0, 42.0, 58.0, 74.0, 90.0]:
		var n := lv.dress._node(Vector3(x, 0, 9.3))
		lv.dress._cyl(n, Vector3(0, 2.6, 0), 0.07, 5.2, lv.mats.trim)
		lv.dress._box(n, Vector3(0, 5.2, -0.4), Vector3(0.45, 0.18, 0.8), lv.mats.trim)
		lv.dress._box(n, Vector3(0, 5.1, -0.5), Vector3(0.35, 0.04, 0.55), lv.dress._emis(Color(1, 0.85, 0.6), Color(1, 0.78, 0.5), 3.0))
		lv.lamp(Vector3(x, 4.9, 8.6), Color(1.0, 0.78, 0.5), 1.8, 10.0)
	lv.dress.neon(Vector3(10.0, 3.4, -1.85), 0.0, "BAR-B-Q", Color(1.0, 0.35, 0.15))
	lv.dress.neon(Vector3(58.0, 3.5, -1.85), 0.0, "CURRENCY EXCHANGE", Color(0.3, 0.9, 0.5), 90)
	lv.dress.neon(Vector3(74.0, 3.4, -1.85), 0.0, "CHESS RECORDS", Color(1.0, 0.3, 0.6))
	lv.dress.hydrant(Vector3(4, 0, 9.0)); lv.dress.trash_can(Vector3(44.5, 0, 9.4)); lv.dress.mailbox(Vector3(31, 0, 9.4), PI)
	lv.dress.news_box(Vector3(65.5, 0, 9.4), Color(0.12, 0.25, 0.5), PI)
	lv.dress.steam(Vector3(20, 0, 5.0))
	lv.prop("res://assets/cars60/sedan.glb", Vector3(8, 0, 7.0), -PI / 2, 1.0)
	lv.prop("res://assets/cars60/wagon.glb", Vector3(36, 0, 7.0), -PI / 2, 1.0)
	lv.prop("res://assets/cars60/van.glb", Vector3(72, 0, 7.0), -PI / 2, 1.05)   # HALBERD's van
	lv.prop("res://assets/cars60/taxi.glb", Vector3(84, 0, 3.0), PI / 2, 1.0)

## The Green Line 'L' over the north sidewalk: steel bents, girders, a deck, and a train
## that thunders through every so often (its roar covers gunfire for a few seconds).
func _el_tracks() -> void:
	for x in range(-12, 96, 8):
		for z in [-1.0, 1.0]:
			lv.box(Vector3(x, 3.0, z), Vector3(0.35, 6.0, 0.35), M.steel, true, true)
		lv.box(Vector3(x, 5.7, 0), Vector3(0.4, 0.4, 2.6), M.steel, false, false)
		var br := lv.box(Vector3(x + 1.3, 4.9, -1.0), Vector3(0.15, 2.4, 0.15), M.steel, false, false); br.rotation.z = 0.8
	lv.box(Vector3(41, 6.1, 0), Vector3(110, 0.5, 3.6), M.steel, false, false)
	lv.box(Vector3(41, 6.38, -0.7), Vector3(110, 0.08, 0.1), lv.mats.trim, false, false)
	lv.box(Vector3(41, 6.38, 0.7), Vector3(110, 0.08, 0.1), lv.mats.trim, false, false)
	lv.label("43RD  ▸  GREEN LINE", Vector3(30, 5.5, 1.85), PI, 50, Color(0.4, 0.85, 0.5))
	# the train: four cars, lit windows
	train = Node3D.new(); lv.add_child(train)
	var body := lv._m_color(Color(0.55, 0.58, 0.5), 0.4, 0.5)
	var win := lv.dress._emis(Color(1, 0.9, 0.7), Color(1, 0.85, 0.6), 2.0)
	for k in 4:
		var cx := k * 15.0
		lv.dress._box(train, Vector3(cx, 7.9, 0), Vector3(14.4, 2.8, 2.8), body)
		lv.dress._box(train, Vector3(cx, 9.35, 0), Vector3(14.0, 0.15, 2.6), lv.mats.trim)
		for s in [-1.0, 1.0]:
			for w in 6:
				lv.dress._box(train, Vector3(cx - 5.5 + w * 2.2, 8.3, s * 1.41), Vector3(1.4, 0.8, 0.02), win)
	var hl := SpotLight3D.new(); hl.position = Vector3(-7.4, 7.9, 0); hl.rotation_degrees = Vector3(0, 90, 0)
	hl.light_energy = 6.0; hl.spot_range = 30.0; hl.spot_angle = 18.0; train.add_child(hl)
	train.position.x = train_x

func tick(dt: float, game) -> void:
	if game == null or not game.started: return
	train_t -= dt
	if train_t <= 0.0 and train_x < -100.0:
		train_x = -80.0; Sfx.at("train_pass", Vector3(30, 7, 0), 10.0, 0.0)
		if game.has_method("noise_cover"): game.noise_cover(7.0)
	if train_x > -100.0:
		train_x += dt * 22.0
		if train_x > 160.0:
			train_x = -200.0; train_t = randf_range(38.0, 55.0)
	train.position.x = train_x

# ---------------------------------------------------------------- Mount Zion Baptist Church
func _church() -> void:
	var B = lv.mats.brick
	lv.floor_rect(14, 10, 40, 22, lv.mats.wood, 0.02)          # sanctuary
	lv.floor_rect(14, 22, 30, 32, lv.mats.lino, 0.02)          # fellowship hall
	lv.floor_rect(30, 22, 40, 32, lv.mats.lino, 0.02)          # kitchen
	lv.floor_rect(24.5, 10.5, 29.5, 20, M.red_carpet, 0.03)    # aisle runner
	lv.wall(14, 10, 40, 10, B, [[26.0, 28.0]], 4.2)            # front, double doors x 27
	lv.wall(14, 32, 40, 32, B, [[35.5, 36.5]], 3.4)            # back, kitchen door x 36
	lv.wall(14, 10, 14, 32, B, [[26.5, 27.5]], 4.2)            # west, side door z 27
	lv.wall(40, 10, 40, 32, B, [], 4.2)
	lv.wall(14, 22, 40, 22, lv.mats.plaster_c, [[21.5, 22.5], [34.5, 35.5]])
	lv.wall(30, 22, 30, 32, lv.mats.plaster_c, [[26.5, 27.5]])
	for d in [[27.0, 10.0, "x", false, "Church doors"], [36.0, 32.0, "x", true, "Kitchen back door"], [14.0, 27.0, "z", true, "Side door"],
			[22.0, 22.0, "x", false, "Fellowship hall"], [35.0, 22.0, "x", false, "Kitchen"], [30.0, 27.0, "z", false, "Serving hatch door"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Sanctuary", Rect2(14, 10, 26, 12), Color(1.0, 0.85, 0.65), 1.6)
	(lv.rooms[-1].light as OmniLight3D).omni_range = 18.0
	lv._room("Fellowship hall", Rect2(14, 22, 16, 10), Color(1.0, 0.92, 0.75), 1.5)
	lv._room("Kitchen", Rect2(30, 22, 10, 10), Color(0.95, 1.0, 0.9), 1.6)
	# pews either side of the aisle, the pulpit, a cross
	for r in 6:
		for side in [[18.8, 5.2], [34.2, 5.2]]:
			lv.box(Vector3(side[0], 0.45, 12.4 + r * 1.35), Vector3(side[1], 0.9, 0.5), M.pew, r % 2 == 0, true)
	lv.box(Vector3(27, 0.35, 20.6), Vector3(7, 0.7, 2.2), M.pew, false, true)       # chancel step
	lv.box(Vector3(27, 1.3, 20.5), Vector3(1.2, 1.2, 0.8), lv.mats.wood, true, true)  # pulpit
	var gold := lv.dress._emis(Color(0.9, 0.7, 0.3), Color(1, 0.8, 0.4), 1.2)
	lv.box(Vector3(27, 3.2, 21.85), Vector3(0.18, 1.6, 0.06), gold, false, false)
	lv.box(Vector3(27, 3.4, 21.85), Vector3(0.9, 0.18, 0.06), gold, false, false)
	# stained glass on the street front and sides — the colour that pops through the rain
	var cols := [Color(0.9, 0.2, 0.15), Color(0.2, 0.4, 0.95), Color(0.95, 0.75, 0.15), Color(0.2, 0.75, 0.35)]
	for i in 5:
		var x := 16.5 + i * 2.2 + (11.0 if i > 2 else 0.0)
		lv.box(Vector3(x, 2.4, 9.86), Vector3(1.0, 2.0, 0.05), lv.dress._emis(cols[i % 4], cols[i % 4], 1.8), false, false)
	for z in [13.0, 17.0]:
		for x in [13.86, 40.14]:
			lv.box(Vector3(x, 2.4, z), Vector3(0.05, 2.0, 1.0), lv.dress._emis(cols[int(z) % 4], cols[int(z) % 4], 1.6), false, false)
	# steeple at the front-west corner
	lv.box(Vector3(16, 6.0, 11.5), Vector3(3.6, 12.0, 3.0), B, true, true)
	var sp := lv.dress._node(Vector3(16, 12.0, 11.5)); lv.dress._cyl(sp, Vector3(0, 2.2, 0), 0.02, 4.4, lv.mats.trim, "y", 1.9)
	lv.box(Vector3(16, 17.0, 11.5), Vector3(0.15, 1.4, 0.15), gold, false, false)
	lv.box(Vector3(16, 17.3, 11.5), Vector3(0.7, 0.15, 0.15), gold, false, false)
	lv.label("MOUNT ZION BAPTIST CHURCH", Vector3(27, 4.6, 9.84), PI, 64, Color(0.95, 0.9, 0.75))
	lv.label("FREE BREAKFAST FOR CHILDREN · 7 AM · ALL WELCOME", Vector3(27, 0.6, 9.4), PI, 34, Color(1, 0.85, 0.35))
	# fellowship hall: long tables set for breakfast — bowls, milk cartons, chairs
	var bowl := lv._m_color(Color(0.95, 0.95, 0.92), 0.4)
	var milk := lv._m_color(Color(0.9, 0.9, 0.95), 0.6)
	for t in 3:
		var tz := 24.4 + t * 2.7
		lv.box(Vector3(21.5, 0.38, tz), Vector3(10.0, 0.06, 1.0), M.table, true, true)
		for k in 9:
			var bx := 17.4 + k * 1.0
			var b := lv.dress._node(Vector3(bx, 0.42, tz - 0.25 + (0.5 if k % 2 else 0.0)))
			lv.dress._cyl(b, Vector3(0, 0.03, 0), 0.08, 0.06, bowl, "y", 0.05)
			if k % 3 == 0: lv.dress._box(b, Vector3(0.15, 0.08, 0), Vector3(0.07, 0.16, 0.07), milk)
	lv.dress.poster(Vector3(22, 2.0, 31.86), PI, Vector2(3.0, 0.8), Color(0.55, 0.08, 0.08), "BLACK PANTHER PARTY · FREE BREAKFAST FOR CHILDREN")
	# kitchen: stove, counters, the first firebomb hides by the stove
	lv.box(Vector3(38.6, 0.45, 27), Vector3(1.2, 0.9, 6.0), lv.mats.wood, true, true)
	lv.box(Vector3(34, 0.45, 31.3), Vector3(5.0, 0.9, 1.0), lv._m_color(Color(0.85, 0.85, 0.82), 0.4, 0.3), true, true)
	lv.box(Vector3(31.2, 0.45, 23.2), Vector3(2.0, 0.9, 1.2), lv._m_color(Color(0.2, 0.2, 0.22), 0.4, 0.6), true, true)  # stove

# ---------------------------------------------------------------- community center (parsonage, boiler room)
func _community_center() -> void:
	var B = lv.mats.brick
	lv.floor_rect(46, 10, 54, 18, lv.mats.wood, 0.02)          # pastor's office
	lv.floor_rect(46, 18, 54, 30, lv.mats.lino, 0.02)          # hallway / storage
	lv.floor_rect(54, 10, 64, 30, lv.mats.concrete, 0.02)      # gym + boiler room
	lv.wall(46, 10, 64, 10, B, [[49.5, 50.5]], 3.6)
	lv.wall(46, 30, 64, 30, B, [[59.5, 60.5]], 3.6)
	lv.wall(46, 10, 46, 30, B, [], 3.6)
	lv.wall(64, 10, 64, 30, B, [], 3.6)
	lv.wall(46, 18, 54, 18, lv.mats.plaster_g, [[49.5, 50.5]])
	lv.wall(54, 10, 54, 30, lv.mats.plaster_g, [[21.5, 22.5]])
	lv.wall(54, 24, 64, 24, lv.mats.plaster_y, [[58.5, 59.5]])
	for d in [[50.0, 10.0, "x", false, "Community center"], [60.0, 30.0, "x", false, "Back door"], [50.0, 18.0, "x", true, "Pastor's office"],
			[54.0, 22.0, "z", false, "Gym"], [59.0, 24.0, "x", true, "Boiler room"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Pastor's office", Rect2(46, 10, 8, 8), Color(1.0, 0.82, 0.55), 1.3)
	lv._room("Hallway", Rect2(46, 18, 8, 12), Color(1.0, 0.9, 0.7), 1.0)
	lv._room("Gym", Rect2(54, 10, 10, 14), Color(0.9, 0.95, 1.0), 1.5)
	lv._room("Boiler room", Rect2(54, 24, 10, 6), Color(1.0, 0.6, 0.3), 1.0)
	lv.label("43RD ST. COMMUNITY CENTER", Vector3(55, 3.0, 9.84), PI, 54, Color(0.95, 0.88, 0.7))
	# office: desk, lamp, the informant's envelope sits in the drawer
	lv.box(Vector3(48.4, 0.4, 13.0), Vector3(1.0, 0.8, 2.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(48.4, 0.82, 12.4))
	lv.dress.filing(Vector3(52.6, 0, 10.45), 2)
	# gym: hoops, a free-throw lane, folded tables
	var line := lv._m_color(Color(0.85, 0.82, 0.7), 0.6)
	lv.box(Vector3(59, 0.03, 17), Vector3(3.6, 0.01, 0.08), line, false, false)
	lv.box(Vector3(59, 2.9, 10.3), Vector3(1.8, 1.2, 0.08), lv._m_color(Color(0.9, 0.9, 0.9), 0.5), false, false)
	var rim := lv.dress._node(Vector3(59, 2.6, 10.75)); lv.dress._cyl(rim, Vector3.ZERO, 0.23, 0.03, lv._m_color(Color(0.9, 0.35, 0.1), 0.4, 0.6))
	for k in 3: lv.box(Vector3(62.8, 0.9, 13 + k * 0.4), Vector3(0.1, 1.8, 2.4), M.table, false, k == 0)
	# boiler room: the boiler and pipes; the second bomb is strapped to the gas line
	var boiler := lv.dress._node(Vector3(56.5, 0, 27.3)); lv.dress._cyl(boiler, Vector3(0, 1.1, 0), 1.0, 2.2, lv._m_color(Color(0.3, 0.32, 0.3), 0.5, 0.6))
	lv.block_rect(55.4, 26.2, 57.6, 28.4)
	for k in 3: lv.box(Vector3(60 + k * 1.2, 2.6, 29.7), Vector3(0.18, 0.18, 0.18 + k * 0.0), lv._m_color(Color(0.5, 0.3, 0.15), 0.5, 0.7), false, false)
	lv.box(Vector3(61, 2.6, 29.7), Vector3(6.0, 0.14, 0.14), lv._m_color(Color(0.75, 0.65, 0.1), 0.5, 0.6), false, false)

func _neighbors() -> void:
	lv._low_block(-14, 10, 10, 30, "MAXWELL ST. CLEANERS")
	lv._low_block(68, 10, 96, 18, "ROBERTS' BARBERSHOP")
	lv._low_block(-14, 36, 96, 44, "")
	# vacant lot: chain-link, a burned-out car, puddles
	var fence := lv._m_color(Color(0.4, 0.42, 0.44, 0.35), 0.5, 0.7); fence.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lv.box(Vector3(80, 0.9, 30.0), Vector3(24, 1.8, 0.05), fence, true, true)
	var burnt := lv.prop("res://assets/cars60/sedan.glb", Vector3(80, 0, 24.0), 0.4, 1.0)
	if burnt:
		var char_m := lv._m_color(Color(0.05, 0.045, 0.04), 0.95)
		for m in burnt.find_children("*", "MeshInstance3D", true, false):
			var mi: MeshInstance3D = m
			for i in mi.mesh.get_surface_count(): mi.set_surface_override_material(i, char_m)
	# garages in the alley behind
	for x in [0.0, 8.0, 50.0, 70.0, 78.0]:
		lv.box(Vector3(x, 1.4, 34.6), Vector3(6.0, 2.8, 1.2), lv.mats.brick_dark, true, true)
		lv.box(Vector3(x, 1.2, 33.98), Vector3(4.6, 2.2, 0.04), lv._m_color(Color(0.3, 0.34, 0.32), 0.6, 0.3), false, false)
	lv.lamp(Vector3(43, 4.0, 33), Color(1.0, 0.75, 0.45), 1.4, 9.0)
	lv.lamp(Vector3(12, 4.0, 33), Color(1.0, 0.75, 0.45), 1.2, 9.0)

# ---------------------------------------------------------------- spawns
func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(-4.0, 0, 4.0), Vector3(-5.2, 0, 5.2), Vector3(-6.4, 0, 4.2), Vector3(-5.0, 0, 3.0)]
	S.crew_yaw = PI / 2
	S.exfil = Rect2(-12, 2, 6, 6)
	S.enemies = [
		["guard", Vector3(27, 0, 9.0), PI, null],                                                       # church doors
		["guard", Vector3(12, 0, 9.4), 0.0, [Vector3(12, 0, 9.4), Vector3(44, 0, 9.4)]],                # sidewalk
		["guard", Vector3(20, 0, 15), 0.0, [Vector3(20, 0, 14.5), Vector3(34, 0, 14.5), Vector3(34, 0, 19), Vector3(20, 0, 19)]],  # sanctuary
		["guard", Vector3(18, 0, 27), PI / 2, [Vector3(17, 0, 27), Vector3(28, 0, 27)]],                # fellowship hall
		["guard", Vector3(35, 0, 26), -PI / 2, null],                                                  # kitchen (by the bomb)
		["guard", Vector3(43, 0, 20), 0.0, [Vector3(43, 0, 12), Vector3(43, 0, 33)]],                   # alley between
		["guard", Vector3(50, 0, 9.2), PI, null],                                                      # center door
		["officer", Vector3(50, 0, 14), PI / 2, null],                                                 # in the pastor's office
		["guard", Vector3(58, 0, 15), 0.0, [Vector3(56, 0, 13), Vector3(62, 0, 20)]],                   # gym
		["guard", Vector3(61, 0, 27.5), -PI / 2, null],                                                # boiler room
		["guard", Vector3(70, 0, 9.3), PI, [Vector3(66, 0, 9.3), Vector3(88, 0, 9.3)]],                 # by the van
		["guard", Vector3(30, 0, 33.5), 0.0, [Vector3(14, 0, 33.5), Vector3(46, 0, 33.5)]],             # back alley
	]
	S.hostages = []
	S.tapes = Vector3(48.4, 0.85, 13.4)       # the informant's envelope (bonus)
	S.alarm = Vector3(46.6, 0, 20.5)
	S.reinf = Vector3(92, 0, 5.0)
	S.intro = [Vector3(60, 0, 18), Vector3(27, 0, 20)]
	S.bombs = [Vector3(31.4, 0.95, 24.2), Vector3(57.8, 1.4, 27.5)]
	S.timer = 420.0
	S.dogs = [[Vector3(43, 0, 26), [Vector3(43, 0, 13), Vector3(43, 0, 33), Vector3(30, 0, 34), Vector3(43, 0, 33)]]]
