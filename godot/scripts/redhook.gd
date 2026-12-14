class_name RedHook
extends Harbor
## Mission 6 · Red Hook Docks — Brooklyn, March 1970, 2:40 AM, a nor'easter.
## HALBERD loads the MV Meridian at Pier 9 with guns and men bound for Algiers. Tide joins:
## he swims the slip under the patrol boat's beam and limpets the hull; Otis blows the fuel
## depot that runs HALBERD's boats; Deacon lifts the ship's manifest from the pier office.

var limpet_spot := Vector3(72.0, 0, 42.6)   # the hull's quay-facing side, only reachable by water
var limpet_set := false
var limpet_t := -1.0
var ship: Node3D
var ship_sunk := false
var moon: DirectionalLight3D
var env: Environment
var flash_t := 6.0
var _flash := 0.0
var _limpet_node: Node3D

func build() -> void:
	M.corr = _tm("res://assets/tex/corrugated.png", 3.0, 0.55, Color(0.62, 0.66, 0.7), 0.45)
	M.corr_dark = _tm("res://assets/tex/corrugated.png", 3.0, 0.6, Color(0.36, 0.38, 0.4), 0.4)
	M.planks = _tm("res://assets/tex/planks.png", 3.0, 0.75)
	M.hull = lv._m_color(Color(0.16, 0.13, 0.11), 0.7, 0.35)
	M.rust = lv._m_color(Color(0.42, 0.2, 0.1), 0.85, 0.2)
	M.hull_red = lv._m_color(Color(0.4, 0.1, 0.08), 0.7)
	M.white = lv._m_color(Color(0.78, 0.77, 0.72), 0.6)
	M.crane = lv._m_color(Color(0.55, 0.15, 0.1), 0.6, 0.4)
	M.tank = lv._m_color(Color(0.7, 0.7, 0.66), 0.45, 0.5)
	M.fence = lv._m_color(Color(0.4, 0.42, 0.44), 0.5, 0.7)
	M.rubber = lv._m_color(Color(0.05, 0.05, 0.05), 0.9)
	_environment()
	_ground_and_water()
	water_mat.set_shader_parameter("sky", Color(0.5, 0.58, 0.78))
	water_mat.set_shader_parameter("deep", Color(0.045, 0.07, 0.1))
	_pier_office()
	_containers()
	_ship()
	_crane(Vector3(40, 0, 27))
	_fuel_dump()
	_quay()
	_patrol_boat()
	_brooklyn()
	_skyline()
	lv.dress.rain([Vector4(18, 4, 34, 18)])
	lv.swim_rects = [Rect2(-10, 29.95, 140, 13.65), Rect2(-10, 43.6, 61.6, 24.4), Rect2(116.4, 43.6, 13.6, 24.4), Rect2(-10, 56.4, 140, 11.6)]
	_spawns()
	lv.build_swim_grid()

func _environment() -> void:
	var we := WorldEnvironment.new(); env = Environment.new()
	env.background_mode = Environment.BG_COLOR; env.background_color = Color(0.035, 0.04, 0.06)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.38, 0.42, 0.58); env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.tonemap_exposure = 1.1
	env.fog_enabled = true; env.fog_light_color = Color(0.12, 0.14, 0.2); env.fog_density = 0.014
	env.glow_enabled = true; env.glow_intensity = 0.65; env.glow_bloom = 0.05
	Gfx.upgrade(env, true)
	we.environment = env; lv.add_child(we)
	moon = DirectionalLight3D.new(); moon.rotation_degrees = Vector3(-58, 30, 0)
	moon.light_color = Color(0.6, 0.68, 0.95); moon.light_energy = 0.3; moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 70.0
	lv.add_child(moon)

## Pier 9 office and shed (brick, Brooklyn-style): the manifest is on the dock boss's desk.
func _pier_office() -> void:
	var B = lv.mats.brick
	lv.floor_rect(18, 4, 34, 18, lv.mats.concrete, 0.02)
	lv.floor_rect(18, 4, 25, 10, lv.mats.lino, 0.03)
	lv.wall(18, 4, 34, 4, B, [[28.5, 29.5]], 4.2)
	lv.wall(18, 18, 34, 18, B, [[24.0, 28.0]], 4.2)
	lv.wall(18, 4, 18, 18, B, [[13.5, 14.5]], 4.2)
	lv.wall(34, 4, 34, 18, B, [[10.5, 11.5]], 4.2)
	lv.wall(18, 10, 25, 10, lv.mats.plaster_c, [[21.0, 22.0]])
	lv.wall(25, 4, 25, 10, lv.mats.plaster_c)
	lv.box(Vector3(26, 3.7, 18), Vector3(4.2, 1.0, 0.3), M.corr_dark, false, false)
	for d in [[29.0, 4.0, "x", false, "North door"], [18.0, 14.0, "z", true, "Side door"], [21.5, 10.0, "x", false, "Dock office"], [34.0, 11.0, "z", false, "East door"]]:
		var door := Door.new(); door.setup(lv, Vector3(d[0], 0, d[1]), d[2], d[3], d[4], lv.mats.door, lv.mats.trim)
		lv.add_child(door); lv.doors.append(door)
	lv._room("Dock office", Rect2(18, 4, 7, 6), Color(1.0, 0.82, 0.55), 1.3)
	lv._room("Pier 9 shed", Rect2(25, 4, 9, 14), Color(1.0, 0.85, 0.6), 1.5)
	lv.box(Vector3(21.0, 0.4, 6.4), Vector3(2.2, 0.8, 1.0), lv.mats.wood, true, true)
	lv.dress.desk_lamp(Vector3(21.8, 0.82, 6.3))
	lv.dress.filing(Vector3(24.4, 0, 4.45), 2)
	lv.dress.poster(Vector3(19.4, 1.8, 4.13), 0, Vector2(1.4, 0.9), Color(0.85, 0.8, 0.65), "MV MERIDIAN — PIER 9 — SAILS FOR ALGIERS 0600")
	var crate := lv._m_color(Color(0.45, 0.4, 0.3), 0.8)
	for c in [[28, 7, 2], [31, 9, 1], [28, 14, 1], [31.5, 15, 2]]:
		for k in int(c[2]):
			lv.box(Vector3(c[0], 0.6 + k * 1.2, c[1]), Vector3(1.8, 1.2, 1.8), crate, k == 0, k == 0)
		lv.label("MACHINE PARTS · H.S.C.", Vector3(c[0], 0.7, c[1] + 0.91), 0.0, 20, Color(0.1, 0.08, 0.05))
	lv.label("PIER 9", Vector3(26, 4.0, 18.2), 0.0, 120, Color(0.95, 0.92, 0.85))

func _containers() -> void:
	var i := 0
	for p in [[44.0, 4.0, true, 2], [51.4, 4.0, true, 1], [44.0, 11.0, true, 1], [58.8, 11.0, true, 2],
			[44.0, 18.0, true, 1], [51.4, 18.0, true, 2], [66.0, 4.0, false, 1], [70.0, 15.0, false, 2], [78.0, 6.0, false, 1], [62.0, 23.0, true, 1]]:
		container(Vector3(p[0], 0, p[1]), p[2], BOX_COLS[i % BOX_COLS.size()], p[3]); i += 1

## The MV Meridian, a rust-streaked freighter on the far side of the slip.
func _ship() -> void:
	ship = Node3D.new(); ship.position = Vector3(84, 0, 50); lv.add_child(ship)
	var d := lv.dress
	d._box(ship, Vector3(0, 1.4, 0), Vector3(64, 5.0, 12), M.hull)
	d._box(ship, Vector3(0, -0.9, 0), Vector3(64.2, 0.6, 12.2), M.hull_red)
	for k in 9: d._box(ship, Vector3(-28 + k * 7.0, 1.6, -6.03), Vector3(0.5, 3.6, 0.04), M.rust)
	d._box(ship, Vector3(0, 4.0, 0), Vector3(62, 0.3, 11.4), _tm("res://assets/tex/planks.png", 2.0, 0.8, Color(0.32, 0.27, 0.22)))
	for side in [-5.8, 5.8]: d._box(ship, Vector3(0, 4.6, side), Vector3(62, 0.9, 0.12), M.rust)
	var bow := d._box(ship, Vector3(-33, 1.6, 0), Vector3(6, 4.6, 8.5), M.hull); bow.rotation.y = PI / 4
	d._box(ship, Vector3(22, 7.0, 0), Vector3(10, 6.0, 9), M.white)
	d._box(ship, Vector3(22, 10.4, 0), Vector3(7, 1.2, 8), M.white)
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.75, 0.45), 1.6)
	for k in 6: d._box(ship, Vector3(17.5 + k * 1.6, 7.8, -4.52), Vector3(0.8, 0.6, 0.05), win)
	d._cyl(ship, Vector3(25, 13.0, 0), 1.2, 4.0, M.hull_red)
	for x in [-20.0, -8.0, 4.0]: d._box(ship, Vector3(x, 4.5, 0), Vector3(8, 0.8, 7), lv._m_color(Color(0.22, 0.26, 0.24), 0.6))
	lv.label("MV MERIDIAN", Vector3(84 - 26, 2.6, 43.95), 0.0, 160, Color(0.88, 0.86, 0.78))
	var mast := lv.dress._emis(Color(1, 0.3, 0.2), Color(1, 0.2, 0.1), 3.0)
	d._box(ship, Vector3(-28, 9.0, 0), Vector3(0.3, 10.0, 0.3), M.white)
	d._box(ship, Vector3(-28, 14.2, 0), Vector3(0.4, 0.4, 0.4), mast)
	ship_lights.append(mast)
	var hl := OmniLight3D.new(); hl.position = Vector3(22, 9, -6); hl.light_color = Color(1, 0.8, 0.55); hl.light_energy = 1.6; hl.omni_range = 14.0; ship.add_child(hl)
	# a glinting X on the hull marks Tide's spot (seen from the water side)
	var mk := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(1.0, 1.0, 0.04); mk.mesh = bm
	mk.material_override = lv.dress._emis(Color(0.3, 0.9, 1.0), Color(0.3, 0.9, 1.0), 1.5)
	mk.position = Vector3(limpet_spot.x - 84, 0.2, -6.05); ship.add_child(mk); _limpet_node = mk
	lv.dress.blinkers.append([mk.material_override, 1.5, 3.0, 0.0])

func _quay() -> void:
	var d := lv.dress
	for x in range(0, 118, 8):
		var b := Node3D.new(); b.position = Vector3(x + 2, 0, 29.3); lv.add_child(b)
		d._cyl(b, Vector3(0, 0.35, 0), 0.22, 0.7, lv.mats.trim)
		d._cyl(b, Vector3(0, 0.72, 0), 0.3, 0.08, lv.mats.trim)
	for x in [6.0, 24.0, 52.0, 76.0, 100.0, 116.0]:
		var n := Node3D.new(); n.position = Vector3(x, 0, 28.2); lv.add_child(n)
		d._cyl(n, Vector3(0, 3.5, 0), 0.07, 7.0, lv.mats.trim)
		d._box(n, Vector3(0, 7.0, 0.4), Vector3(0.5, 0.2, 0.9), lv.mats.trim)
		d._box(n, Vector3(0, 6.88, 0.5), Vector3(0.4, 0.04, 0.6), lv.dress._emis(Color(1, 0.7, 0.3), Color(1, 0.6, 0.2), 4.0))
		lv.lamp(Vector3(x, 6.5, 28.8), Color(1.0, 0.62, 0.25), 2.4, 13.0)
	# the crew's rowboat by the seawall ladder (in and out)
	var sk := Node3D.new(); sk.position = Vector3(1.5, -0.35, 32.2); sk.rotation.y = 0.15; lv.add_child(sk)
	d._box(sk, Vector3(0, 0, 0), Vector3(5.0, 0.7, 1.8), lv._m_color(Color(0.18, 0.22, 0.2), 0.7))
	d._box(sk, Vector3(-1.6, 0.5, 0), Vector3(0.8, 0.5, 0.6), lv.mats.trim)
	d._box(lv.dress._node(Vector3(2.5, 0, 30.2)), Vector3(0, -0.2, 0), Vector3(0.7, 0.9, 0.08), M.fence)
	# gangway the guards use (blocked by the slip: the ship is out on the far side)
	lv.prop("res://assets/cars60/van.glb", Vector3(92.5, 0, 12.5), 0.0, 1.05)
	lv.prop("res://assets/cars60/police.glb", Vector3(10.0, 0, 2.5), PI / 2, 1.0)
	lv.label("PIER 9 · RED HOOK · BROOKLYN", Vector3(60, 0.05, -2.5), 0.0, 90, Color(0.9, 0.85, 0.7))
	d.steam(Vector3(36, 0, 2))

## Brooklyn behind the fence: brick warehouses and stores.
func _brooklyn() -> void:
	lv.box(Vector3(55, 1.2, -11.0), Vector3(130, 2.4, 0.06), M.fence, true, true)
	for x in range(-8, 120, 4): lv.box(Vector3(x, 1.25, -11.0), Vector3(0.1, 2.5, 0.1), M.fence, false, false)
	var back := [[-2, 16, 10, "BEARD ST. STORES"], [16, 14, 8, ""], [32, 20, 13, "NEW YORK DOCK CO."], [54, 14, 9, ""], [70, 18, 11, "RED HOOK"], [90, 22, 14, ""], [114, 14, 9, ""]]
	for b in back:
		var w: float = b[1]; var h: float = b[2]
		lv.box(Vector3(b[0] + w / 2, h / 2, -19.0), Vector3(w, h, 12.0), lv.mats.brick_dark, false, false)
		lv._facade(b[0], b[0] + w, -12.98, lv.mats.brick_side, 0.0)
		if b[3] != "": lv.label(b[3], Vector3(b[0] + w / 2, h - 1.6, -12.9), 0.0, 120, Color(0.88, 0.85, 0.75))

## Manhattan across the harbor, and a small torch-lit statue out in the bay.
func _skyline() -> void:
	var dark := lv._m_color(Color(0.05, 0.055, 0.075), 0.9)
	var win := lv.dress._emis(Color(1, 0.85, 0.55), Color(1, 0.8, 0.5), 1.4)
	var rng := RandomNumberGenerator.new(); rng.seed = 1970
	for k in 26:
		var x := -40.0 + k * 7.5 + rng.randf_range(-2, 2)
		var h := rng.randf_range(18, 70) if k % 5 != 2 else rng.randf_range(90, 130)
		lv.box(Vector3(x, h / 2 - 2, 190), Vector3(rng.randf_range(5, 9), h, 6), dark, false, false)
		for j in 6:
			lv.box(Vector3(x + rng.randf_range(-2, 2), rng.randf_range(4, h - 4), 186.9), Vector3(0.6, 0.5, 0.05), win, false, false)
	var st := lv.dress._node(Vector3(-30, -1, 130))
	lv.dress._box(st, Vector3(0, 3, 0), Vector3(6, 6, 6), dark)
	lv.dress._cyl(st, Vector3(0, 9, 0), 0.9, 6.0, lv._m_color(Color(0.18, 0.3, 0.27), 0.8))
	lv.dress._box(st, Vector3(0.9, 13.5, 0), Vector3(0.3, 3.0, 0.3), lv._m_color(Color(0.18, 0.3, 0.27), 0.8))
	lv.dress._box(st, Vector3(0.9, 15.2, 0), Vector3(0.5, 0.5, 0.5), lv.dress._emis(Color(1, 0.85, 0.4), Color(1, 0.8, 0.3), 6.0))

## The beam sweeps the apron and, on the back stroke, the slip where a swimmer would be.
func _beam_aim(dirx: float, sweep: float) -> Vector3:
	var z := 24.0 + (sin(boat_t * 0.31) * 0.5 + 0.5) * 16.0
	return Vector3(boat.position.x + sin(sweep) * 14.0 + dirx * 4.0, 0, z)

func tick(dt: float, game) -> void:
	super.tick(dt, game)
	# lightning: a flash every 10–20 s lights the whole pier for a beat
	flash_t -= dt
	if flash_t <= 0.0:
		flash_t = randf_range(10.0, 20.0); _flash = 1.0
		var cam := lv.get_viewport().get_camera_3d()
		if cam: Sfx.at("thunder", cam.global_position + Vector3(randf_range(-30, 30), 20, 40), -2.0, 0.1)
	_flash = max(0.0, _flash - dt * 5.0)
	var f := _flash * (0.6 + 0.4 * sin(_flash * 40.0))
	if moon: moon.light_energy = 0.3 + f * 2.2
	if env: env.ambient_light_energy = 0.5 + f * 0.8
	if limpet_t > 0.0 and game != null and not game.paused:
		limpet_t -= dt
		if limpet_t <= 0.0: _sink(game)

func limpet_ready(u) -> bool:
	return not limpet_set and u.swimming and u.position.distance_to(limpet_spot) < 3.2

func plant_limpet(u, game) -> void:
	u.order_lock = 3.0; u.stop()
	u.face(limpet_spot + Vector3(0, 0, 2))
	game.msg_crew(u, "Tide always wins. Limpet's on her belly — twenty seconds.")
	game.get_tree().create_timer(1.2).timeout.connect(func():
		limpet_set = true; limpet_t = 20.0
		if _limpet_node: _limpet_node.material_override = lv.dress._emis(Color(1, 0.2, 0.1), Color(1, 0.15, 0.05), 3.0)
		game.hud.stamp("LIMPET SET")
		Sfx.ui("vo_objective_achieved", -2.0)
		game._update_objectives())

func extra_lines(_game) -> Array:
	return [[limpet_set, "Limpet the Meridian's hull (Tide — swim the slip)" + (" — %d s" % int(limpet_t) if limpet_t > 0.0 else "")]]

func extra_ready() -> bool:
	return limpet_set

## The Meridian takes the mine: a column of water, then she settles by the stern and lists.
func _sink(game) -> void:
	if ship_sunk: return
	ship_sunk = true
	Sfx.at("water_blast", limpet_spot, 8.0)
	game.hud.stamp("THE MERIDIAN IS GOING DOWN")
	game.shake = 1.0
	var plume := CPUParticles3D.new(); plume.position = limpet_spot + Vector3(0, 0, 0.5)
	plume.one_shot = true; plume.emitting = true; plume.amount = 90; plume.lifetime = 2.4; plume.explosiveness = 0.9
	plume.direction = Vector3(0, 1, 0); plume.spread = 18.0; plume.initial_velocity_min = 8.0; plume.initial_velocity_max = 16.0
	plume.gravity = Vector3(0, -9.8, 0); plume.scale_amount_min = 0.4; plume.scale_amount_max = 1.1
	var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; sm.radial_segments = 6; sm.rings = 3
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.8, 0.88, 0.95, 0.75); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sm.material = m; plume.mesh = sm; lv.add_child(plume)
	var tw := ship.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(ship, "rotation", Vector3(0.09, 0.0, -0.05), 9.0)
	tw.parallel().tween_property(ship, "position:y", -2.6, 12.0)
	for e in game.enemies:
		if e.active_enemy() and e.position.distance_to(limpet_spot) < 26.0: e.investigate(Vector3(e.position.x, 0, 28.5))
	game.msg_crew(game.crew[3] if game.crew.size() > 3 else game.crew[0], "No guns for Algiers tonight.")

func _spawns() -> void:
	var S := lv.spawns
	S.crew = [Vector3(3.0, 0, 28.0), Vector3(4.4, 0, 27.4), Vector3(1.6, 0, 27.2), Vector3(5.6, 0, 28.2)]
	S.crew_yaw = 0.0
	S.exfil = Rect2(-1, 25.5, 8, 4.5)
	S.enemies = [
		["guard", Vector3(30, 0, 26.5), 0.0, [Vector3(16, 0, 26.5), Vector3(46, 0, 26.5)]],             # quay walk west
		["guard", Vector3(70, 0, 27.0), 0.0, [Vector3(50, 0, 27.0), Vector3(96, 0, 27.0)]],             # quay walk east
		["guard", Vector3(26, 0, 19.2), PI, null],                                                       # shed roll-up door
		["guard", Vector3(29, 0, 12.0), 0.0, [Vector3(29, 0, 12), Vector3(32, 0, 6.5), Vector3(32, 0, 16)]],   # shed floor
		["officer", Vector3(22.5, 0, 7.0), PI / 2, null],                                                # the dock boss
		["guard", Vector3(48, 0, 7.5), 0.0, [Vector3(40, 0, 7.5), Vector3(62, 0, 7.5)]],                 # container lane 1
		["guard", Vector3(62, 0, 14.5), PI, [Vector3(66, 0, 14.5), Vector3(40, 0, 14.5)]],               # container lane 2
		["guard", Vector3(74.0, 0, 22.0), PI / 2, null],                                                 # crane corner
		["guard", Vector3(86.0, 0, 10.0), 0.0, [Vector3(84, 0, 10.0), Vector3(86, 0, 21), Vector3(66, 0, 21)]],   # yard walk
		["guard", Vector3(94.5, 0, 9.0), -PI / 2, null],                                                 # depot gate
		["guard", Vector3(110, 0, 15.5), PI, [Vector3(110, 0, 15.5), Vector3(98, 0, 3), Vector3(111, 0, 3)]],  # inside the depot fence
		["guard", Vector3(56, 0, 29.0), PI / 2, null],                                                   # watching the slip
	]
	S.vip_index = -1
	S.hostages = []
	S.tapes = Vector3(20.6, 0.95, 6.4)
	S.alarm = Vector3(82.5, 0, 8.8)
	S.reinf = Vector3(118, 0, 0)
	S.intro = [Vector3(90, 0, 40), Vector3(50, 0, 20)]
	S.charge_spot = Vector3(95.5, 0, 9.0)
	S.dogs = [[Vector3(104, 0, 15.5), [Vector3(98, 0, 15.5), Vector3(111, 0, 15.5), Vector3(111, 0, 3)]]]
