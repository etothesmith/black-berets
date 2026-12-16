extends Node3D
## Black Berets — mission director: world, squad orders, SWAT entries, cameras, touch input, objectives, score.

const CREW := [["hawk", "Deacon"], ["ghost", "Sol"], ["sparks", "Otis"], ["drift", "Tide"]]

var level: Level
var inter: Interact
var world: WorldLife
var _last_tap_ms := -10000
var _last_tap_pos := Vector2(-999, -999)
var _plan_last: Array = []
var _any_tap_ms := -10000
var _any_tap_pos := Vector2(-999, -999)
var _run_ms := -10000
var portrait := false
var _cam_reach := 1.0
var hud: Hud
var units: Array = []
var crew: Array = []
var enemies: Array = []
var civs: Array = []
var selected: Array = []
var leader: Unit
var view := "tactics"
var paused := true
var started := false

# camera
var cam: Camera3D
var piv := Vector3(6, 0, 6)
var cam_yaw := deg_to_rad(-20.0)
var cam_pitch := deg_to_rad(58.0)
var cam_dist := 20.0
var close_yaw := 0.0
var close_pitch := 0.12
var _piv_s := Vector3.ZERO
var shake := 0.0
var voice_t := 0.0
var fill: OmniLight3D

# touch
var touches := {}
var _drag_start := Vector2.ZERO
var _dragged := false
var _press_ms := 0
var _lp_fired := false
var _tap_press_ms := 0
var _last_tap_frame := -100
var _pinch_d := 0.0

# mission
var flashbangs := 4
var charges := 2
var vip: Unit = null
var fuel_blown := false
var charge_marker: Label3D
var bombs: Array = []        # [{node, pos, defused, light}]
var bomb_timer := 0.0
var dogs: Array = []
var treats := 3
var bombs_blown := false
# crew abilities: Deacon whistle, Sol sleeper rounds, Otis firecrackers
var ability_mode := ""
var sleepers := 3
var firecrackers := 3
var whistle_cd := 0.0
var sedatives := 3

func ability_for(u: Unit) -> String:
	if u == null: return ""
	match u.nick:
		"Deacon": return "WHISTLE"
		"Sol": return "SLEEPER x%d" % sleepers
		"Otis": return "FIRECRACKER x%d" % firecrackers
		"Velvet": return "DISTRACT" if u.disguised else ""
		"Tide":
			if level.builder != null and level.builder.has_method("limpet_ready") and level.builder.limpet_ready(u): return "LIMPET"
	return ""

func use_ability() -> void:
	if selected.size() != 1 or not selected[0].can_act(): return
	var u: Unit = selected[0]
	match u.nick:
		"Deacon":
			if whistle_cd > 0.0: return
			whistle_cd = 4.0
			u.play_once("Idle_Rail_Call", 0.1)
			Sfx.at("whistle", u.eye(), 2.0, 0.05)
			msg_crew(u, ["Over here, brother.", "Come on now... come on."][randi() % 2])
			for e in enemies:
				if e.position.distance_to(u.position) < 10.0 and e.state in [Unit.S.IDLE, Unit.S.PATROL, Unit.S.SUSPICIOUS, Unit.S.SEARCH]:
					e.investigate(u.position)
			hud.ping(u.position, Color(0.6, 0.9, 1.0))
		"Sol":
			if sleepers <= 0:
				msg_crew(u, "Out of sleepers, cher."); return
			ability_mode = "sleeper"; hud.say("", "Sleeper round: tap a guard within 22 m that Sol can see.", 3.0)
		"Tide":
			if level.builder != null and level.builder.has_method("limpet_ready") and level.builder.limpet_ready(u):
				level.builder.plant_limpet(u, self)
		"Velvet":
			ability_mode = "distract"; hud.say("", "Distract: tap a guard. Velvet strolls over and keeps him talking — his eyes stay on her.", 3.0)
		"Otis":
			if firecrackers <= 0:
				msg_crew(u, "Fresh out of firecrackers."); return
			ability_mode = "firecracker"; hud.say("", "Firecracker: tap where to throw it (up to 15 m). Guards nearby will go look.", 3.0)

func _ability_tap(sp: Vector2) -> bool:
	if ability_mode == "" or selected.is_empty(): return false
	var u: Unit = selected[0]
	var mode := ability_mode
	ability_mode = ""
	var o := cam.project_ray_origin(sp); var dir := cam.project_ray_normal(sp)
	if mode == "sleeper":
		var best: Unit = null; var bd := 60.0
		for e in enemies:
			if not e.active_enemy(): continue
			var d := cam.unproject_position(e.position + Vector3(0, 1.0, 0)).distance_to(sp)
			if d < bd: bd = d; best = e
		if best == null:
			hud.say("", "No guard there.", 1.5); return true
		if best.position.distance_to(u.position) > 22.0 or not los(u.eye(), best.chest()):
			msg_crew(u, "No clean shot from here, cher."); return true
		sleeper_shot(u, best)
		return true
	if mode == "distract":
		var best2: Unit = null; var bd2 := 60.0
		for e in enemies:
			if not e.active_enemy() or e.state == Unit.S.ALERT: continue
			var d2 := cam.unproject_position(e.position + Vector3(0, 1.0, 0)).distance_to(sp)
			if d2 < bd2: bd2 = d2; best2 = e
		if best2 == null:
			hud.say("", "No guard there.", 1.5); return true
		order_distract(u, best2)
		return true
	if mode == "firecracker":
		var gp = _ground(o, dir)
		if gp == null: return true
		throw_firecracker(u, gp)
		return true
	return false

func order_distract(u: Unit, e: Unit) -> void:
	if e.key == "officer":
		msg_crew(u, "A supervisor? Honey, he'd see right through me."); return
	u.order_lock = 999.0
	u.move_to(level.nearest_walkable(e.position + (u.position - e.position).normalized() * 1.3), false, func():
		if not u.disguised or not e.active_enemy(): return
		u.face(e.position)
		e.distracted_t = 18.0; e.distract_by = u
		u.play("Idle_Talking", 0.2)
		msg_crew(u, ["Evening, sugar. They got you on nights too?", "Honey, you look like you need a cigarette.", "You know the new girl at the switchboard? Let me tell you..."][randi() % 3])
		msg_enemy(e, ["Heh. Yeah, ma'am. Long shift.", "Didn't know they hired gals like you.", "Sure, I got a minute."][randi() % 3]))

## Velvet's syringe: silent, close, only on a guard she's distracting (or one with his back turned).
func order_sedate(u: Unit, e: Unit) -> void:
	if sedatives <= 0:
		msg_crew(u, "Out of sleep juice, sugar."); return
	u.order_lock = 999.0
	u.move_to(level.nearest_walkable(e.position + (u.position - e.position).normalized() * 0.8), false, func():
		if not e.active_enemy() or u.position.distance_to(e.position) > 1.8: return
		sedatives -= 1
		u.face(e.position); u.play_once("Interact", 0.1)
		get_tree().create_timer(0.5).timeout.connect(func():
			if e.active_enemy():
				e.go_down(false); e.distracted_t = 0.0
				msg_crew(u, "Shh. Sweet dreams, baby.")
				# anyone watching sees a "HALBERD girl" drop a guard
				for w in enemies:
					if w == e or not w.active_enemy(): continue
					var to: Vector3 = u.position - w.position; to.y = 0
					if to.length() < 12.0 and rad_to_deg(w.forward().angle_to(to.normalized())) < 55.0 and los(w.eye(), u.chest()):
						u.disguised = false; disguise_blown(w, u); break
				_update_objectives()))

func disguise_blown(by: Unit, u: Unit) -> void:
	msg_enemy(by, "Wait — that's no HALBERD girl! Grab her!")
	hud.stamp("VELVET'S COVER IS BLOWN")
	by.go_alert(u.position, false)
	hud.refresh_squad()

func sleeper_shot(u: Unit, tgt: Unit) -> void:
	sleepers -= 1
	u.face(tgt.position); u.play_once("Pistol_Shoot", 0.05)
	Sfx.at("sleeper", u.eye(), -2.0, 0.05)
	_tracer(u.eye(), tgt.chest(), Color(0.7, 0.9, 1.0))
	get_tree().create_timer(0.35).timeout.connect(func():
		if tgt.active_enemy():
			tgt.go_down(false); msg_crew(u, "Sweet dreams."); _update_objectives())
	hud.refresh_squad()

func throw_firecracker(u: Unit, gp: Vector3) -> void:
	var to: Vector3 = gp - u.position
	if to.length() > 15.0: gp = u.position + to.normalized() * 15.0
	firecrackers -= 1
	u.face(gp); u.play_once("OverhandThrow", 0.1)
	msg_crew(u, ["Fourth of July, baby!", "Little something for ya!"][randi() % 2])
	var fc := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.03; cm.bottom_radius = 0.03; cm.height = 0.2; fc.mesh = cm
	var fm := StandardMaterial3D.new(); fm.albedo_color = Color(0.85, 0.1, 0.08); fm.emission_enabled = true; fm.emission = Color(1, 0.4, 0.1); fc.material_override = fm; add_child(fc)
	var a: Vector3 = u.position + Vector3(0, 1.4, 0)
	var land: Vector3 = gp
	var tw := create_tween()
	tw.tween_method(func(t: float): fc.position = a.lerp(land, t) + Vector3(0, sin(t * PI) * 2.0, 0), 0.0, 1.0, 0.7)
	tw.tween_interval(0.8)
	tw.tween_callback(func(): _firecracker_bang(land, fc))
	hud.refresh_squad()

func _firecracker_bang(land: Vector3, fc: Node3D) -> void:
	Sfx.at("firecracker", land, 4.0, 0.03)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.7, 0.3); l.light_energy = 3.0; l.omni_range = 5.0; l.position = land + Vector3(0, 0.5, 0); add_child(l)
	var t2 := create_tween(); t2.tween_property(l, "light_energy", 0.0, 1.2); t2.tween_callback(l.queue_free)
	fc.queue_free()
	for e in enemies:
		if e.position.distance_to(land) < 14.0: e.investigate(land)
	for dg in dogs:
		if dg.position.distance_to(land) < 14.0 and not dg.distracted(): dg.treat(land)
var cover_t := 0.0           # a passing train drowns out noise
func noise_cover(t: float) -> void:
	cover_t = max(cover_t, t)
	if started: hud.say("", "The El thunders overhead — nobody can hear a thing for a few seconds.", 2.5, Color(0.7, 0.9, 0.75))
var alarm_raised := false
var alarm_runner: Unit
var heat := 0.0
var tapes_taken := false
var hostages_safe := 0
var arrests := 0
var incap := 0
var crew_injuries := 0
var time := 0.0
var reinf_t := -1.0
var ended := false
var squad_shout_t := 0.0
var _rooms_announced := {}

func _ready() -> void:
	if "m0" in OS.get_cmdline_user_args(): Campaign.current = 0
	if "m1" in OS.get_cmdline_user_args(): Campaign.current = 1
	if "m2" in OS.get_cmdline_user_args(): Campaign.current = 2
	if "m3" in OS.get_cmdline_user_args(): Campaign.current = 3
	if "m4" in OS.get_cmdline_user_args(): Campaign.current = 4
	if "m5" in OS.get_cmdline_user_args(): Campaign.current = 5
	if "m6" in OS.get_cmdline_user_args(): Campaign.current = 6
	if "m7" in OS.get_cmdline_user_args(): Campaign.current = 7
	add_child(Sfx.new())
	level = Level.new(); add_child(level); level.build()
	cam = Camera3D.new(); cam.fov = 42.0; cam.far = 200.0; add_child(cam); cam.current = true
	Gfx.apply_viewport(get_viewport())
	# soft character light riding the camera: lifts faces under hats in the close view
	fill = OmniLight3D.new(); fill.light_color = Color(1.0, 0.88, 0.75); fill.light_energy = 0.0; fill.omni_range = 7.0
	fill.shadow_enabled = false; fill.light_specular = 0.2; fill.position = Vector3(0.4, -0.3, -0.5); cam.add_child(fill)
	hud = Hud.new(); hud.game = self; add_child(hud)
	inter = Interact.new(self); add_child(inter)
	get_viewport().size_changed.connect(_apply_orientation)
	_apply_orientation.call_deferred()
	world = WorldLife.new(self); add_child(world)
	# crew
	var roster: Array = Campaign.m().get("crew", CREW)
	for i in roster.size():
		var u := _spawn("crew", roster[i][0], level.spawns.crew[i], level.spawns.get("crew_yaw", PI))
		u.nick = roster[i][1]; crew.append(u)
		if u.key == "veil_uniform": u.disguised = true
	var ei := 0
	for e in level.spawns.enemies:
		var u := _spawn("enemy", e[0], e[1], e[2])
		u.nick = "Sutter's man" if e[0] == "officer" else "Contractor"
		if level.spawns.get("vip_index", -1) == ei:
			vip = u; u.nick = level.spawns.get("vip_name", "Kline"); u.set_meta("vip", true)
			var tag := Label3D.new(); tag.text = u.nick.to_upper(); tag.font_size = 44; tag.pixel_size = 0.006; tag.position.y = 2.15
			tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED; tag.modulate = Color(1, 0.7, 0.2); tag.outline_size = 10; u.add_child(tag)
		ei += 1
		if e[3] != null: u.route = e[3]; u.state = Unit.S.PATROL
		enemies.append(u)
	for h in level.spawns.hostages:
		var u := _spawn("civ", h[0], h[1], randf() * TAU)
		u.state = Unit.S.HOSTAGE; u.nick = {"civ1": "Mrs. Harris", "wren": "Dr. Nia Rhodes"}.get(h[0], "Mr. Booker"); civs.append(u)
	_make_tapes()
	for bp in level.spawns.get("bombs", []): _make_bomb(bp)
	bomb_timer = level.spawns.get("timer", 0.0)
	for dg in level.spawns.get("dogs", []):
		var d = Dog.new(); add_child(d); d.setup(self, level, dg[0], dg[1]); dogs.append(d)
	if level.spawns.has("charge_spot"):
		charge_marker = Label3D.new(); charge_marker.text = Campaign.m().get("charge_marker", "FUEL DUMP\n(Otis: plant charge)"); charge_marker.font_size = 40; charge_marker.pixel_size = 0.01
		charge_marker.billboard = BaseMaterial3D.BILLBOARD_ENABLED; charge_marker.modulate = Color(1, 0.75, 0.3); charge_marker.outline_size = 10
		charge_marker.position = level.spawns.charge_spot + Vector3(0, 3.0, 0); add_child(charge_marker)
	select([crew[0]])
	leader = crew[0]
	_piv_s = piv
	hud.build()
	hud.show_briefing()
	if not Campaign.title_shown and not OS.get_cmdline_user_args().has("--autostart") and not "out=" in str(OS.get_cmdline_user_args()) or OS.get_cmdline_user_args().has("titletest"):
		Campaign.title_shown = true
		hud.brief.visible = false
		hud.show_title(func():
			var c := ConfigFile.new(); c.load("user://settings.cfg")
			if not c.get_value("story", "prologue_seen", false) or OS.get_cmdline_user_args().has("titletest"):
				c.set_value("story", "prologue_seen", true); c.save("user://settings.cfg")
				hud.story(Campaign.PROLOGUE, func(): hud.brief.visible = true)
			else:
				hud.brief.visible = true)
	var args := OS.get_cmdline_user_args()
	if args.has("--autostart"): start()
	for a in args:
		if a.begins_with("out="):
			var sh = load("res://scripts/shotter.gd").new(); add_child(sh)
		if a.begins_with("cam="):
			test_cam = true
			var v := a.substr(4).split(",")
			piv = Vector3(float(v[0]), 0, float(v[1])); _piv_s = piv
			if v.size() > 2: cam_dist = float(v[2])
			if v.size() > 3: cam_yaw = deg_to_rad(float(v[3]))
			if v.size() > 4: cam_pitch = deg_to_rad(float(v[4]))
		if a == "close": set_view("close")
		if a == "tinteract": add_child(load("res://scripts/test_interact.gd").new())
		if a == "tworld": add_child(load("res://scripts/test_world.gd").new())
		if a == "tview": add_child(load("res://scripts/test_view.gd").new())
		if a.begins_with("tide="):
			var tv := a.substr(5).split(",")
			for c in crew:
				if c.key == "drift": c.position = Vector3(float(tv[0]), 0, float(tv[1])); c.yaw = 0.6; c.target_yaw = 0.6
		if a == "autoplay_m0":
			add_child(load("res://scripts/autoplay_m0.gd").new())
		if a == "autoplay_m6":
			add_child(load("res://scripts/autoplay_m6.gd").new())
		if a == "autoplay_m7":
			add_child(load("res://scripts/autoplay_m7.gd").new())
		if a == "autoplay_m5":
			add_child(load("res://scripts/autoplay_m5.gd").new())
		if a == "autoplay_m4":
			add_child(load("res://scripts/autoplay_m4.gd").new())
		if a == "autoplay_m3":
			add_child(load("res://scripts/autoplay_m3.gd").new())
		if a == "autoplay_m2":
			add_child(load("res://scripts/autoplay_m2.gd").new())
		if a == "storytest":
			get_tree().create_timer(0.5).timeout.connect(func(): hud.story(Campaign.PROLOGUE, func(): pass))
		if a == "epiloguetest":
			get_tree().create_timer(0.5).timeout.connect(func(): hud.story(Campaign.EPILOGUE.slice(4), func(): pass))
		if a == "chaptertest":
			get_tree().create_timer(0.5).timeout.connect(func(): hud.story(Campaign.CHAPTERS[3], func(): pass))
		if a == "abiltest2":
			get_tree().create_timer(1.0).timeout.connect(func():
				var otis = crew[2]; var e0 = enemies[1]
				print("guard at ", e0.position, " state=", Unit.S.keys()[e0.state])
				throw_firecracker(otis, Vector3(e0.position.x - 6, 0, 6.0))
				get_tree().create_timer(2.2).timeout.connect(func(): print("AFTER BANG guard state=", Unit.S.keys()[e0.state], " heading to ", e0.last_seen))
				get_tree().create_timer(4.0).timeout.connect(get_tree().quit))
		if a == "abiltest":
			get_tree().create_timer(1.0).timeout.connect(func():
				var e0 = enemies[1]; var otis = crew[2]; var sol = crew[1]; var dea = crew[0]
				throw_firecracker(otis, e0.position + Vector3(3, 0, 0))
				get_tree().create_timer(2.0).timeout.connect(func(): print("FIRECRACKER guard state=", Unit.S.keys()[e0.state]))
				var e1 = enemies[0]
				sol.position = e1.position + Vector3(-12, 0, -1.0)
				get_tree().create_timer(0.5).timeout.connect(func():
					print("SLEEPER los=", los(sol.eye(), e1.chest()))
					sleeper_shot(sol, e1)
					get_tree().create_timer(1.0).timeout.connect(func(): print("SLEEPER target state=", Unit.S.keys()[e1.state], " sleepers=", sleepers)))
				select([dea]); dea.position = enemies[3].position + Vector3(-6, 0, 0)
				use_ability()
				get_tree().create_timer(1.0).timeout.connect(func(): print("WHISTLE lobby guard state=", Unit.S.keys()[enemies[3].state]); select([otis]); print("ABILITY BTN=", hud.ability_btn.text, " visible=", hud.ability_btn.visible))
				if not "out=" in str(OS.get_cmdline_user_args()): get_tree().create_timer(4.0).timeout.connect(get_tree().quit))
		if a == "pausetest":
			get_tree().create_timer(1.5).timeout.connect(func(): hud.toggle_pause())
		if a == "carrytest":
			get_tree().create_timer(1.0).timeout.connect(func():
				var e = enemies[0]; e.go_down(false)
				var d = crew[0]; d.position = e.position + Vector3(-1.5, 0, 0)
				order_carry(d, e)
				get_tree().create_timer(3.5).timeout.connect(func():
					print("CARRY d=", d.position, " e=", e.position, " off=", e._carry_off, " model=", e.model.position, " carrying=", d.carrying != null, " state=", Unit.S.keys()[d.state])
					d.move_to(Vector3(20.0, 0, 8.8))
					get_tree().create_timer(3.0).timeout.connect(func():
						order_drop(d); print("DROPPED hidden=", e.hidden_body, " dark=", is_dark(e.position), " at ", e.position); if not "out=" in str(OS.get_cmdline_user_args()): get_tree().create_timer(1.0).timeout.connect(get_tree().quit))))
		if a == "fueltest":
			get_tree().create_timer(1.5).timeout.connect(_blow_fuel)
		if a == "plandemo":
			get_tree().create_timer(1.5).timeout.connect(func():
				toggle_plan()
				var tgts := enemies.filter(func(e): return e.active_enemy())
				select([crew[0]]); _cmd(crew[0], "MOVE", Vector3(26, 0, 8.8), func(): crew[0].move_to(Vector3(26, 0, 8.8)))
				select([crew[1]]); _cmd(crew[1], "MOVE", Vector3(28, 0, 8.8), func(): crew[1].move_to(Vector3(28, 0, 8.8)))
				select([crew[2]]); _cmd(crew[2], "FIRE", tgts[0], func(): print("PLAN FIRE"))
				select([crew[3]]); _cmd(crew[3], "HANDS UP", crew[3].position + Vector3(4, 0, 3), func(): print("PLAN SHOUT"))
				get_tree().create_timer(3.0).timeout.connect(func(): toggle_plan(); print("PLAN EXECUTED planning=", planning)))
		if a == "autoplay": add_child(load("res://scripts/autoplay.gd").new())

func _spawn(t: String, k: String, p: Vector3, y: float) -> Unit:
	var u := Unit.new(); add_child(u); u.setup(self, level, t, k, p, y); units.append(u)
	return u

func start() -> void:
	Gfx.smooth.call_deferred(self)
	get_tree().create_timer(2.0).timeout.connect(func(): Gfx.smooth(self))
	if started: return
	paused = false; started = true
	hud.hide_briefing()
	Sfx.start_music(); Sfx.ui("ui_confirm", -4.0)
	# opening shot: sweep down Central Avenue past Sutter Printing to the crew
	var home := piv
	if test_cam or Array(OS.get_cmdline_user_args()).any(func(a): return str(a).begins_with("cam=") or str(a) == "close"):
		_brief_now(); return
	var I: Array = level.spawns.intro
	piv = I[0]; _piv_s = piv; var d0 := cam_dist; cam_dist = d0 * 1.35
	hud.title_card(Campaign.m().title.to_upper(), Campaign.m().place)
	var tw := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(self, "piv", I[1], 2.2)
	tw.tween_property(self, "piv", home, 2.6)
	tw.parallel().tween_property(self, "cam_dist", d0, 2.6)
	get_tree().create_timer(4.4).timeout.connect(_brief_now)

var test_cam := false
var nocones := "nocones" in OS.get_cmdline_user_args()
func _brief_now() -> void:
	hud.say("CAPTAIN", Campaign.m().captain, 8.0)
	_update_objectives()

var tapes_node: Node3D
func _make_tapes() -> void:
	tapes_node = Node3D.new(); tapes_node.position = level.spawns.tapes; add_child(tapes_node)
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.15, 0.12, 0.1); m.emission_enabled = true; m.emission = Color(1.0, 0.75, 0.2); m.emission_energy_multiplier = 0.6
	if Campaign.current == 0:
		# Captain Rhodes's stopwatch: chrome case, white face, a soft glow so it reads on the desk
		var ch := StandardMaterial3D.new(); ch.albedo_color = Color(0.8, 0.8, 0.82); ch.metallic = 1.0; ch.roughness = 0.25
		var face := StandardMaterial3D.new(); face.albedo_color = Color(0.95, 0.93, 0.85); face.emission_enabled = true; face.emission = Color(1, 0.95, 0.8); face.emission_energy_multiplier = 0.5
		var c0 := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 0.11; cy.bottom_radius = 0.11; cy.height = 0.04; c0.mesh = cy; c0.material_override = ch; c0.position.y = 0.03; tapes_node.add_child(c0)
		var f0 := MeshInstance3D.new(); var cf := CylinderMesh.new(); cf.top_radius = 0.09; cf.bottom_radius = 0.09; cf.height = 0.01; f0.mesh = cf; f0.material_override = face; f0.position.y = 0.055; tapes_node.add_child(f0)
		var k0 := MeshInstance3D.new(); var kb := BoxMesh.new(); kb.size = Vector3(0.04, 0.03, 0.06); k0.mesh = kb; k0.material_override = ch; k0.position = Vector3(0, 0.03, -0.14); tapes_node.add_child(k0)
		var l0 := OmniLight3D.new(); l0.light_color = Color(1, 0.9, 0.7); l0.light_energy = 0.7; l0.omni_range = 1.6; l0.position.y = 0.5; tapes_node.add_child(l0)
		return
	if Campaign.current == 2:
		var w := StandardMaterial3D.new(); w.albedo_color = Color(0.9, 0.9, 0.86); w.emission_enabled = true; w.emission = Color(1, 0.9, 0.7); w.emission_energy_multiplier = 0.3
		var c := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.6, 0.35, 0.4); c.mesh = bm; c.material_override = w; c.position.y = 0.17; tapes_node.add_child(c)
		var red := StandardMaterial3D.new(); red.albedo_color = Color(0.8, 0.08, 0.06); red.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		for sz in [Vector3(0.22, 0.01, 0.07), Vector3(0.07, 0.01, 0.22)]:
			var x := MeshInstance3D.new(); var xb := BoxMesh.new(); xb.size = sz; x.mesh = xb; x.material_override = red; x.position.y = 0.355; tapes_node.add_child(x)
		var l2 := OmniLight3D.new(); l2.light_color = Color(1, 0.85, 0.6); l2.light_energy = 0.8; l2.omni_range = 1.8; l2.position.y = 0.6; tapes_node.add_child(l2)
		return
	for i in 3:
		var mi := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.16; cm.bottom_radius = 0.16; cm.height = 0.05
		mi.mesh = cm; mi.material_override = m; mi.position = Vector3(i * 0.12 - 0.12, i * 0.055, 0); tapes_node.add_child(mi)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.8, 0.3); l.light_energy = 0.8; l.omni_range = 1.6; l.position.y = 0.4; tapes_node.add_child(l)

# ------------------------------------------------------------------ queries used by units
func los(a: Vector3, b: Vector3, _hearing := false) -> bool:
	var q := PhysicsRayQueryParameters3D.create(a, b); q.collision_mask = 1
	return get_world_3d().direct_space_state.intersect_ray(q).is_empty()

func ray(a: Vector3, b: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(a, b); q.collision_mask = 1
	return get_world_3d().direct_space_state.intersect_ray(q)

func is_dark(p: Vector3) -> bool:
	for l in level.lamps:
		if Vector2(l.x - p.x, l.z - p.z).length() < 5.5: return false
	return true

func formation_slot(u: Unit) -> Vector3:
	var others := crew.filter(func(c): return c != leader and c.alive())
	var i := others.find(u)
	var back := -leader.forward()
	var side := Vector3(back.z, 0, -back.x)
	# close view: wide wings, so nobody walks into the lens behind the leader's shoulder
	var offs := [back * 0.9 + side * 1.6, back * 0.9 - side * 1.6, back * 0.4 + side * 2.8, back * 0.4 - side * 2.8]
	if view != "close": offs = [back * 1.4 + side * 0.9, back * 1.4 - side * 0.9, back * 2.6, back * 2.6 + side * 1.2]
	return level.nearest_walkable(leader.position + offs[clampi(i, 0, offs.size() - 1)])

# ------------------------------------------------------------------ selection & orders
func select(list: Array) -> void:
	for u in selected: u.set_selected(false)
	selected = list.filter(func(u): return u.alive())
	for u in selected: u.set_selected(true)
	if selected.size() > 0 and (selected.size() == 1 or not selected.has(leader)): leader = selected[0]
	for c in crew: c.follow_leader = leader if view == "close" else null
	if hud: hud.refresh_squad()

func order_move(p: Vector3, running := false) -> void:
	var list := selected.filter(func(u): return u.can_act())
	if list.is_empty(): return
	var n := list.size()
	for i in n:
		var u: Unit = list[i]
		var off := Vector3.ZERO
		if n > 1:
			var a := TAU * i / n
			off = Vector3(cos(a), 0, sin(a)) * 0.9
		u.order_lock = 999.0 if view == "tactics" else 6.0
		u.state = Unit.S.MOVE
		u.move_to(level.nearest_walkable(p + off), running)
		if running: u.crouched = false
	hud.ping(p, Color(1.0, 0.6, 0.2) if running else Color(0.4, 1, 0.5))

## SWAT-style shout. Every active contractor the speaker can see within 10 m hears it.
func shout(from: Unit) -> void:
	if from == null or not from.can_act() or from.shout_t > 0.0: return
	from.shout_t = 1.2
	if voice_t <= 0.0:
		voice_t = 3.5
		Sfx.at(["vo_war_get_down", "vo_war_get_down", "vo_war_go_go_go"].pick_random(), from.eye(), 2.0, 0.04)
	msg_crew(from, ["HANDS UP! Nobody move!", "On the floor! Hands where I can see them!", "Drop it! Get down!"].pick_random())
	for e in enemies:
		if not e.active_enemy(): continue
		var d: float = from.position.distance_to(e.position)
		if d > 10.0 or not los(from.eye(), e.chest()): continue
		var guns := 0
		for c in crew:
			if c.alive() and c.can_act() and c.position.distance_to(e.position) < 12.0 and los(c.eye(), e.chest()):
				guns += 1
		e.hear_command(guns, from)

func order_restrain(u: Unit, e: Unit) -> void:
	u.order_lock = 999.0
	u.move_to(e.position + (u.position - e.position).normalized() * 0.8, false, func():
		if e.state == Unit.S.COMPLY or (e.state == Unit.S.DOWN and not e.down_lethal and false):
			u.face(e.position)
			u.do_action("Fixing_Kneeling", 1.6, func():
				if e.state == Unit.S.COMPLY:
					e.restrain(); arrests += 1
					msg_crew(u, ["Suspect secured.", "Zip-tied.", "This one's done."].pick_random())
					_update_objectives()))

func order_takedown(u: Unit, e: Unit) -> void:
	u.order_lock = 999.0
	u.crouched = true
	u.move_to(e.position - e.forward() * 0.7, false, func():
		if e.active_enemy() and e.state != Unit.S.ALERT and u.position.distance_to(e.position) < 1.6:
			u.crouched = false; u.face(e.position)
			u.do_action("Punch_Cross", 0.9, func():
				if e.active_enemy():
					e.go_down(false)
					Sfx.at("punch", e.chest(), 2.0)
					msg_crew(u, "Lights out.")
					hud.say("", "Knocked out — tap him to zip-tie.", 3.0))
		elif e.active_enemy():
			u.crouched = false
			hud.say("", "He saw it coming!", 2.0))

func order_free(u: Unit, h: Unit) -> void:
	u.order_lock = 999.0
	u.move_to(h.position + (u.position - h.position).normalized() * 0.8, false, func():
		if h.state == Unit.S.HOSTAGE:
			u.face(h.position)
			u.do_action("Interact", 1.2, func():
				h.state = Unit.S.FREED
				Sfx.ui("ui_confirm", -6.0)
				if h.key == "wren": msg_civ(h, "Mama sent you? ...Of course she did. Get me out of here — I've got patients.")
				else: msg_civ(h, ["Lord, thank you. I knew y'all would come.", "Bless you, brother. They had us tied up all night."].pick_random())
				_update_objectives()))

# ------------------------------------------------------------------ firebombs (mission 3)
func _make_bomb(p: Vector3) -> void:
	var n := Node3D.new(); n.position = p; add_child(n)
	var can := StandardMaterial3D.new(); can.albedo_color = Color(0.55, 0.12, 0.08); can.metallic = 0.4; can.roughness = 0.5
	for k in 3:
		var c := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.11; cm.bottom_radius = 0.11; cm.height = 0.4
		c.mesh = cm; c.material_override = can; c.position = Vector3(k * 0.23 - 0.23, 0.2, 0); n.add_child(c)
	var clock := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.22, 0.16, 0.06); clock.mesh = bm
	var cmat := StandardMaterial3D.new(); cmat.albedo_color = Color(0.9, 0.88, 0.8); clock.material_override = cmat; clock.position = Vector3(0, 0.3, 0.14); n.add_child(clock)
	var lm := StandardMaterial3D.new(); lm.albedo_color = Color(1, 0.1, 0.05); lm.emission_enabled = true; lm.emission = Color(1, 0.1, 0.05); lm.emission_energy_multiplier = 3.0
	var led := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.03; sm.height = 0.06; led.mesh = sm; led.material_override = lm; led.position = Vector3(0.12, 0.42, 0.1); n.add_child(led)
	var l := OmniLight3D.new(); l.light_color = Color(1, 0.15, 0.1); l.light_energy = 0.8; l.omni_range = 2.2; l.position.y = 0.5; n.add_child(l)
	var tag := Label3D.new(); tag.text = "FIREBOMB"; tag.font_size = 40; tag.pixel_size = 0.006; tag.position.y = 1.1
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED; tag.no_depth_test = true; tag.modulate = Color(1, 0.35, 0.25); tag.outline_size = 10; n.add_child(tag)
	var hiss := AudioStreamPlayer3D.new(); var st: AudioStreamOggVorbis = load("res://assets/sfx/fuse_hiss.ogg")
	if st: st.loop = true
	hiss.stream = st; hiss.volume_db = -14.0; hiss.unit_size = 2.0; hiss.max_distance = 14.0; n.add_child(hiss)
	bombs.append({"node": n, "pos": p, "defused": false, "led": lm, "light": l, "tag": tag, "hiss": hiss})

func bombs_left() -> int:
	return bombs.filter(func(b): return not b.defused).size()

func order_defuse(u: Unit, b: Dictionary) -> void:
	u.order_lock = 999.0
	var otis: bool = u.nick == "Otis"
	msg_crew(u, "Cut the red one? There's never a red one." if otis else "Easy... easy...")
	u.move_to(level.nearest_walkable(b.pos + Vector3(0, 0, 1.0)), false, func():
		if b.defused or u.position.distance_to(b.pos) > 2.6: return
		u.face(b.pos)
		u.do_action("Fixing_Kneeling", 2.5 if otis else 5.0, func():
			b.defused = true
			(b.led as StandardMaterial3D).emission = Color(0.2, 1.0, 0.3); (b.light as OmniLight3D).light_color = Color(0.2, 1.0, 0.3)
			(b.tag as Label3D).text = "SAFE"; (b.tag as Label3D).modulate = Color(0.4, 1.0, 0.5)
			(b.hiss as AudioStreamPlayer3D).stop()
			Sfx.ui("vo_objective_achieved", -2.0)
			hud.stamp("FIREBOMB DEFUSED  (%d LEFT)" % bombs_left() if bombs_left() > 0 else "BOTH FIREBOMBS DEFUSED")
			msg_crew(u, "Wires out. That's one." if bombs_left() > 0 else "That's both. The kids eat today.")
			_update_objectives()))

func _bombs_go_off() -> void:
	for b in bombs:
		if b.defused: continue
		var fl := OmniLight3D.new(); fl.light_color = Color(1, 0.5, 0.15); fl.light_energy = 10.0; fl.omni_range = 18.0; fl.position = b.pos + Vector3(0, 1, 0); add_child(fl)
		Sfx.at("breach", b.pos, 12.0, 0.0)
		(b.node as Node3D).visible = false
	shake = 1.0; hud.flash_white(0.4)
	hud.say("CAPTAIN", "...Seven o'clock. Mount Zion's burning. God help us.", 6.0)
	get_tree().create_timer(2.5).timeout.connect(func(): _end(false))

func order_treat(u: Unit, d: Dog) -> void:
	if treats <= 0:
		msg_crew(u, "Out of treats."); return
	u.order_lock = 999.0
	var spot: Vector3 = level.nearest_walkable(d.position + (u.position - d.position).normalized() * 2.0)
	var throw_from := func():
		treats -= 1; _update_objectives()
		u.face(spot); u.play_once("OverhandThrow", 0.1)
		msg_crew(u, ["Here, boy. Good boy.", "Sit. Stay. Good dog.", "Even a HALBERD dog likes bacon."][treats % 3])
		var meat := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.08; sm.height = 0.12; meat.mesh = sm
		var mm := StandardMaterial3D.new(); mm.albedo_color = Color(0.55, 0.2, 0.15); meat.material_override = mm; add_child(meat)
		var a: Vector3 = u.position + Vector3(0, 1.2, 0)
		var tw := create_tween()
		tw.tween_method(func(t: float): meat.position = a.lerp(spot, t) + Vector3(0, sin(t * PI) * 1.4, 0), 0.0, 1.0, 0.6)
		tw.tween_callback(func(): d.treat(spot); get_tree().create_timer(20.0).timeout.connect(meat.queue_free))
	if u.position.distance_to(d.position) < 10.0: throw_from.call()
	else: u.move_to(level.nearest_walkable(d.position + (u.position - d.position).normalized() * 8.5), false, throw_from)

# ------------------------------------------------------------------ bodies
func order_carry(u: Unit, b: Unit) -> void:
	u.order_lock = 999.0
	u.move_to(level.nearest_walkable(b.position + (u.position - b.position).normalized() * 0.7), false, func():
		if b.carried_by != null or u.position.distance_to(b.position) > 1.8: return
		u.face(b.position)
		u.do_action("PickUp_Table", 0.9, func():
			b.pick_up_by(u); u.state = Unit.S.IDLE
			msg_crew(u, ["Got him. Find me some shadow.", "Heavier than he looks.", "Upsy-daisy, contractor."][randi() % 3])
			hud.say("", "Carrying — walk him somewhere dark, then tap %s and drop him." % u.nick, 3.0)))

func order_drop(u: Unit) -> void:
	var b: Unit = u.carrying
	if b == null: return
	var p := level.nearest_walkable(u.position + u.forward() * 0.8)
	b.drop_at(p)
	Sfx.at("body_fall", p, -4.0)
	msg_crew(u, "Out of sight, out of mind." if b.hidden_body else "He's in the light — somebody'll see him.")

## A guard just spotted a downed or cuffed comrade.
func body_found(by: Unit, b: Unit) -> void:
	var cuffed: bool = b.state == Unit.S.RESTRAINED or b.get_meta("tied", false)
	msg_enemy(by, ("He's cuffed! They're inside!" if cuffed else ["Man down! We got a man down!", "Somebody took out Mike — eyes up!"][randi() % 2]))
	by.go_alert(b.position, false)
	for e in enemies:
		if e.active_enemy() and e.position.distance_to(b.position) < 14.0 and e.state != Unit.S.ALERT:
			e.go_alert(b.position, false)
	if b.down_lethal and not alarm_raised: raise_alarm(by)

func order_charge(u: Unit) -> void:
	var spot: Vector3 = level.spawns.charge_spot
	u.order_lock = 999.0
	msg_crew(u, Campaign.m().get("charge_quip", "Fuel dump? Oh, I been waiting all night for this one."))
	u.move_to(level.nearest_walkable(spot), false, func():
		if fuel_blown or u.position.distance_to(spot) > 2.5: return
		u.face(level.builder.charge_center)
		u.do_action("Fixing_Kneeling", 2.4, func():
			charges -= 1; _update_objectives()
			msg_crew(u, "Charge set. Ninety seconds — nah, I'm lyin', it's eight. MOVE!")
			for i in 8: get_tree().create_timer(i * 1.0).timeout.connect(func(): Sfx.at("tick", spot, -2.0 + i, 0.0))
			get_tree().create_timer(8.0).timeout.connect(_blow_fuel)))

func _blow_fuel() -> void:
	if fuel_blown: return
	fuel_blown = true
	var c: Vector3 = level.builder.charge_center
	if charge_marker: charge_marker.queue_free()
	level.builder.wreck()
	Sfx.at("breach", c, 12.0, 0.0); Sfx.at("flashbang", c, 6.0, 0.0); Sfx.duck(2.0)
	shake = 1.0
	# fireball: a bright flash, a rising orange plume, burning tanks
	var fl := OmniLight3D.new(); fl.light_color = Color(1, 0.55, 0.2); fl.light_energy = 14.0; fl.omni_range = 45.0; fl.position = c + Vector3(0, 6, 0); add_child(fl)
	create_tween().tween_property(fl, "light_energy", 2.5, 2.5)
	for k in 3:
		var ps := CPUParticles3D.new(); ps.position = c + Vector3(randf_range(-4, 4), 7.0, randf_range(-3, 3))
		ps.amount = 60; ps.lifetime = 2.2; ps.one_shot = k == 0; ps.explosiveness = 0.9 if k == 0 else 0.0
		ps.direction = Vector3(0, 1, 0); ps.spread = 35.0 if k == 0 else 12.0
		ps.initial_velocity_min = 4.0 if k == 0 else 1.5; ps.initial_velocity_max = 9.0 if k == 0 else 3.0
		ps.gravity = Vector3(0, 1.5, 0); ps.scale_amount_min = 1.5; ps.scale_amount_max = 3.5
		var sm := SphereMesh.new(); sm.radius = 0.6; sm.height = 1.2; sm.radial_segments = 8; sm.rings = 4
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		sm.material = m; ps.mesh = sm
		var g := Gradient.new(); g.set_color(0, Color(1, 0.9, 0.5, 1)); g.add_point(0.35, Color(1, 0.4, 0.1, 0.8)); g.set_color(1, Color(0.15, 0.1, 0.1, 0.0))
		ps.color_ramp = g
		add_child(ps)
	hud.flash_white(0.35)
	hud.stamp(Campaign.m().get("charge_stamp", "FUEL DUMP — GONE"))
	# everyone near is thrown down; the rest of the dock comes running
	for e in enemies:
		if not e.active_enemy(): continue
		var d = e.position.distance_to(c)
		if d < 12.0: e.go_down(false)
		elif d < 40.0: e.go_alert(c, false)
	for cr in crew:
		if cr.alive() and cr.position.distance_to(c) < 9.0: cr.take_hit(1.0, null)
	msg_crew(crew.filter(func(x): return x.nick == "Otis").front() if crew.any(func(x): return x.nick == "Otis") else crew[0], "BOOM-BOOM, baby! That's my name, don't wear it out!")
	_update_objectives()

func order_tapes(u: Unit) -> void:
	u.order_lock = 999.0
	# stand on the side of the desk the crew member comes from (behind it may be a wall)
	var tp := Vector3(tapes_node.position.x, 0, tapes_node.position.z)
	var side := (Vector3(u.position.x, 0, u.position.z) - tp)
	side = side.normalized() if side.length() > 0.1 else Vector3(0, 0, -1)
	var best := level.nearest_walkable(tp + side * 1.0)
	for off in [side * 1.0, Vector3(0, 0, -1.0), Vector3(0, 0, 1.0), Vector3(-1.0, 0, 0), Vector3(1.0, 0, 0)]:
		var q: Vector3 = tp + off
		if level.walkable(q): best = q; break
	u.move_to(best, false, func():
		if not tapes_taken and u.position.distance_to(tapes_node.position) < 2.2:
			u.face(tapes_node.position)
			u.do_action("PickUp_Table", 1.4, func():
				tapes_taken = true; tapes_node.visible = false
				Sfx.ui("vo_objective_achieved", -2.0)
				msg_crew(u, Campaign.m().pickup_got)
				_update_objectives()))

func order_door(d: Door, how: String) -> void:
	var squad := selected.filter(func(u): return u.can_act())
	if squad.is_empty(): return
	var side := d.side_of(_centroid(squad))
	if how == "open" or how == "close":
		var u: Unit = _closest(squad, d.position)
		u.order_lock = 999.0
		u.move_to(d.position + d.normal() * side * 0.9, false, func():
			if how == "open":
				if not d.open(side): msg_crew(u, "Locked.")
			else: d.close())
		return
	if how == "pick":
		var t: Unit = _find(squad, "drift")
		if t == null: hud.say("", "Only Tide can pick locks.", 2.5); return
		t.order_lock = 999.0; t.crouched = true
		t.move_to(d.position + d.normal() * side * 0.8, false, func():
			t.face(d.position)
			msg_crew(t, "Give me a second...")
			for i in 5: get_tree().create_timer(0.4 + i * 0.55).timeout.connect(func(): Sfx.at("pick" if i % 2 == 0 else "tick", d.position, -6.0, 0.15))
			t.do_action("Fixing_Kneeling", 3.0, func():
				d.unlock(); t.crouched = false
				Sfx.at("door_open", d.position, -4.0)
				msg_crew(t, "We're in. Quiet as church.")))
		return
	# stack up, then (optionally) enter
	_entry(d, side, squad, how)

func _entry(d: Door, side: float, squad: Array, how: String) -> void:
	var pts := d.stack_points(side)
	squad.sort_custom(func(a, b): return a.position.distance_to(d.position) < b.position.distance_to(d.position))
	var arrived := [0]
	for i in squad.size():
		var u: Unit = squad[i]
		u.order_lock = 999.0; u.crouched = false
		u.move_to(level.nearest_walkable(pts[min(i, 3)]), true, func(): arrived[0] += 1; u.face(d.position))
	hud.say("", "Stacking up on the %s." % (d.door_name.to_lower() if d.door_name.to_lower().ends_with("door") else d.door_name.to_lower() + " door"), 2.5)
	if how == "stack": return
	# wait until stacked (or 9 s)
	var waited := 0.0
	while arrived[0] < squad.size() and waited < 9.0:
		await get_tree().create_timer(0.25).timeout
		waited += 0.25
		if ended: return
	squad = squad.filter(func(u): return u.can_act())
	if squad.is_empty(): return
	var lead: Unit = squad[0]
	var room := level.room_at(d.entry_point(side, 2.0))
	match how:
		"clear":
			if not d.open(side):
				msg_crew(lead, "Locked! Pick it or blow it."); return
			msg_crew(lead, "Opening!")
		"flash":
			if flashbangs <= 0: hud.say("", "Out of flashbangs.", 2.0); return
			if d.locked:
				msg_crew(lead, "Locked! Pick it or blow it first."); return
			d.open(side)
			flashbangs -= 1
			var thrower: Unit = squad[min(1, squad.size() - 1)]
			thrower.face(d.position)
			thrower.do_action("OverhandThrow", 0.9, func(): pass)
			msg_crew(thrower, "Flash out!")
			await get_tree().create_timer(0.45).timeout
			_flashbang(thrower.eye(), d.entry_point(side, 2.6) + Vector3(0, 0.1, 0))
			await get_tree().create_timer(1.25).timeout
		"breach":
			var o: Unit = _find(squad, "sparks")
			if o == null: hud.say("", "Only Otis carries breaching charges.", 2.5); return
			if charges <= 0: hud.say("", "No charges left.", 2.0); return
			charges -= 1
			o.move_to(d.position + d.normal() * side * 0.6, false)
			await get_tree().create_timer(0.9).timeout
			o.face(d.position)
			o.do_action("Interact", 1.1, func(): pass)
			msg_crew(o, "Charge set — fire in the hole!")
			await get_tree().create_timer(1.3).timeout
			o.move_to(level.nearest_walkable(d.stack_points(side)[1]), true)
			await get_tree().create_timer(0.7).timeout
			_breach_blast(d, side)
			await get_tree().create_timer(0.6).timeout
	# pour in: each operator takes a point of domination, guns up
	var targets: Array = room.get("points", []).duplicate() if not room.is_empty() else []
	if targets.is_empty():
		targets = [d.entry_point(side, 2.0)]
	targets.sort_custom(func(a, b): return a.distance_to(d.position) > b.distance_to(d.position))
	for i in squad.size():
		var u: Unit = squad[i]
		if not u.can_act(): continue
		var p: Vector3 = level.nearest_walkable(targets[i % targets.size()])
		u.move_to(p, true, func(): u.face(Vector3(room.rect.get_center().x, 0, room.rect.get_center().y)) if not room.is_empty() else null)
		if i == 0:
			await get_tree().create_timer(0.55).timeout
			shout(u)
		else:
			await get_tree().create_timer(0.45).timeout
	# keep shouting while anyone in the room still has a choice to make
	for k in 4:
		await get_tree().create_timer(1.3).timeout
		if ended: return
		var any := false
		for e in enemies:
			if e.active_enemy() and not room.is_empty() and (room.rect as Rect2).has_point(Vector2(e.position.x, e.position.z)): any = true
		if not any: break
		var s := _closest(squad.filter(func(u): return u.can_act()), d.position)
		if s: s.shout_t = 0.0; shout(s)
	_check_room(room)

func _check_room(room: Dictionary) -> void:
	if room.is_empty() or room.cleared: return
	for e in enemies:
		if e.active_enemy() and (room.rect as Rect2).has_point(Vector2(e.position.x, e.position.z)): return
	room.cleared = true
	var speaker := _closest(crew.filter(func(u): return u.alive()), Vector3(room.rect.get_center().x, 0, room.rect.get_center().y))
	msg_crew(speaker, "%s clear!" % room.name)
	hud.stamp("%s  —  CLEAR" % room.name.to_upper())
	Sfx.ui("ui_confirm", -3.0)

func _flashbang(from: Vector3, at: Vector3) -> void:
	var fb := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.04; cm.bottom_radius = 0.04; cm.height = 0.14
	fb.mesh = cm; add_child(fb); fb.position = from
	Sfx.at("vo_war_fire_in_the_hole", from, 0.0, 0.03)
	var tw := create_tween()
	tw.tween_method(func(t: float): fb.position = from.lerp(at, t) + Vector3(0, sin(t * PI) * 1.0, 0), 0.0, 1.0, 0.55)
	await tw.finished
	await get_tree().create_timer(0.6).timeout
	fb.queue_free()
	var l := OmniLight3D.new(); l.position = at + Vector3(0, 1.0, 0); l.light_energy = 22.0; l.omni_range = 12.0; l.light_color = Color(1, 1, 0.95); add_child(l)
	var tl := create_tween(); tl.tween_property(l, "light_energy", 0.0, 0.5); tl.tween_callback(l.queue_free)
	shake = 0.35
	Sfx.at("flashbang", at, 8.0, 0.03); Sfx.duck(1.6)
	if view == "close" and leader and leader.position.distance_to(at) < 6.0 and los(leader.eye(), at + Vector3(0, 0.5, 0)): hud.flash_white(0.6)
	for e in enemies:
		if e.alive() and e.position.distance_to(at) < 7.5 and los(at + Vector3(0, 0.6, 0), e.eye()):
			e.flash(5.0 - e.position.distance_to(at) * 0.3)
	heat += 4.0

func _breach_blast(d: Door, side: float) -> void:
	d.breach(side)
	Sfx.at("breach", d.position, 9.0, 0.03); Sfx.at("breach_wood", d.position, 4.0); Sfx.duck(0.8)
	var l := OmniLight3D.new(); l.position = d.position + Vector3(0, 1.2, 0); l.light_energy = 14.0; l.omni_range = 9.0; l.light_color = Color(1, 0.7, 0.35); add_child(l)
	var tl := create_tween(); tl.tween_property(l, "light_energy", 0.0, 0.6); tl.tween_callback(l.queue_free)
	shake = 0.6
	for e in enemies:
		if e.alive() and e.position.distance_to(d.position) < 5.0:
			e.flash(2.6)
		elif e.active_enemy() and e.position.distance_to(d.position) < 18.0:
			e.go_alert(d.position, false)
	heat += 18.0

func shoot(a: Unit, b: Unit) -> void:
	if not a.can_act() or not b.alive(): return
	a.face(b.position)
	a.play_once("Pistol_Shoot", 0.05)
	var d := a.position.distance_to(b.position)
	var p := a.accuracy - d * 0.025
	if b.moving(): p -= 0.12
	if b.crouched: p -= 0.08
	if b.state == Unit.S.FLASHED: p += 0.2
	var hit = randf() < clamp(p, 0.08, 0.95)
	var from := a.chest() + a.forward() * 0.45 + Vector3(0, 0.15, 0)
	var to := b.chest() + (Vector3.ZERO if hit else Vector3(randf_range(-0.6, 0.6), randf_range(-0.3, 0.5), randf_range(-0.6, 0.6)))
	_tracer(from, to, Color(1, 0.85, 0.5) if a.team == "crew" else Color(1, 0.55, 0.4))
	Sfx.at("gun_shotgun" if a.weapon == "shotgun" else "gun_pistol", from, 3.0 if a.team == "crew" else 1.0, 0.07)
	heat += 1.5 if a.team == "crew" else 0.6
	if hit:
		var dmg = {"shotgun": 55.0, "rifle": 60.0}.get(a.weapon, 34.0) if a.team == "crew" else randf_range(16.0, 26.0)
		b.take_hit(dmg, a)
	# gunfire is loud: everyone nearby wakes up
	for e in enemies:
		if e.state in [Unit.S.IDLE, Unit.S.PATROL, Unit.S.SUSPICIOUS, Unit.S.SEARCH] and e.position.distance_to(a.position) < (4.0 if cover_t > 0.0 else 16.0):
			e.go_alert(a.position, false)

func _tracer(a: Vector3, b: Vector3, col: Color) -> void:
	var mi := MeshInstance3D.new(); var im := ImmediateMesh.new(); mi.mesh = im
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = col
	m.emission_enabled = true; m.emission = col; m.emission_energy_multiplier = 3.0
	mi.material_override = m
	im.surface_begin(Mesh.PRIMITIVE_LINES); im.surface_add_vertex(a); im.surface_add_vertex(b); im.surface_end()
	add_child(mi)
	var fl := OmniLight3D.new(); fl.position = a; fl.light_color = Color(1, 0.8, 0.5); fl.light_energy = 3.0; fl.omni_range = 4.0; add_child(fl)
	get_tree().create_timer(0.06).timeout.connect(func(): mi.queue_free(); fl.queue_free())

# ------------------------------------------------------------------ events
func raise_alarm(by: Unit) -> void:
	if alarm_raised: return
	alarm_raised = true; alarm_runner = null
	heat += 25.0
	hud.say("", "ALARM! HALBERD reinforcements are on the way — 60 seconds.", 5.0)
	hud.alarm(true)
	Sfx.alarm(true)
	for i in 4:
		get_tree().create_timer(i * 2.1).timeout.connect(func(): Sfx.at("alarm_bell", level.spawns.alarm, 6.0, 0.0))
	reinf_t = 60.0
	for e in enemies:
		if e.state in [Unit.S.IDLE, Unit.S.PATROL, Unit.S.SUSPICIOUS, Unit.S.SEARCH]: e.go_alert(by.position, false)

func on_comply(e: Unit) -> void:
	msg_enemy(e, ["Okay! Okay! Don't shoot!", "Easy, easy... I'm down.", "I ain't dying for Sutter."].pick_random())
	hud.say("", "He gave up — tap him and zip-tie.", 2.5)

func on_down(u: Unit, lethal: bool) -> void:
	if u.team == "enemy":
		if lethal: incap += 1
		_update_objectives()
		var r := level.room_at(u.position)
		if not r.is_empty(): _check_room(r)
	elif u.team == "crew":
		crew_injuries += 1
		hud.say("", "%s is down!" % u.nick, 3.0)
		if selected.has(u): select(crew.filter(func(c): return c.alive()).slice(0, 1))
		if crew.filter(func(c): return c.alive()).is_empty(): _end(false)
	hud.refresh_squad()

func on_hostage_safe(_h: Unit) -> void:
	hostages_safe += 1
	_update_objectives()

func msg_crew(u: Unit, text: String) -> void:
	if u: hud.say(u.nick.to_upper(), text, 2.8, Color(0.55, 1.0, 0.6))
func msg_enemy(u: Unit, text: String) -> void:
	hud.say("HALBERD", text, 2.4, Color(1.0, 0.55, 0.45))
func msg_civ(u: Unit, text: String) -> void:
	hud.say(u.nick.to_upper(), text, 3.2, Color(0.6, 0.85, 1.0))

func _update_objectives() -> void:
	var neutral := enemies.filter(func(e): return not e.active_enemy()).size()
	var freed := civs.filter(func(c): return c.state in [Unit.S.FREED] or not c.visible).size()
	var M := Campaign.m()
	var lines := []
	if bombs.size() > 0:
		var left := bomb_timer
		lines.append([bombs_left() == 0, "%s (%d/%d) — 7:00 AM in %d:%02d" % [M.bombs, bombs.size() - bombs_left(), bombs.size(), int(left) / 60, int(left) % 60]])
	if not M.get("pickup_bonus", false): lines.append([tapes_taken, M.pickup])
	if civs.size() > 0: lines.append([freed >= civs.size(), "%s (%d/%d)" % [M.hostages, freed, civs.size()]])
	if vip: lines.append([vip_done(), M.vip])
	lines.append([neutral >= enemies.size(), "Neutralize HALBERD — arrests preferred (%d/%d)" % [neutral, enemies.size()]])
	if M.has("bonus"): lines.append([fuel_blown, M.bonus])
	if M.has("charge_obj"): lines.append([fuel_blown, M.charge_obj])
	if M.get("pickup_bonus", false): lines.append([tapes_taken, M.pickup])
	if dogs.size() > 0: lines.append([false, "Dog treats: %d" % treats])
	if level.builder != null and level.builder.has_method("extra_lines"):
		for l in level.builder.extra_lines(self): lines.append(l)
	var ready := mission_ready()
	lines.append([false, M.exfil if ready else "—"])
	hud.set_objectives(lines, arrests, flashbangs, charges)

# ------------------------------------------------------------------ frame
func _process(dt: float) -> void:
	voice_t -= dt
	whistle_cd -= dt
	# press-and-hold opens the orders menu while the finger is still down (slow frames can't turn a tap into a hold)
	if touches.size() == 1 and not _dragged and not _lp_fired and _press_ms > 0 and Time.get_ticks_msec() - _press_ms > 520 and not paused:
		_lp_fired = true; inter.long_press(_drag_start)
	_camera(dt)
	if planning: _plan_viz_tick()
	if paused or ended or planning: return
	time += dt
	inter.tick(dt)
	world.tick(dt)
	if Engine.get_process_frames() > 120: Gfx.adapt(get_viewport(), dt)
	squad_shout_t -= dt
	heat = max(0.0, heat - dt * 0.6)
	if reinf_t > 0.0:
		reinf_t -= dt
		if reinf_t <= 0.0: _reinforcements()
	cover_t = max(0.0, cover_t - dt)
	if bombs.size() > 0 and bombs_left() > 0:
		var before := int(bomb_timer)
		bomb_timer -= dt
		if int(bomb_timer) != before: _update_objectives()
		if bomb_timer <= 30.0 and int(bomb_timer) != before and int(bomb_timer) % 5 == 0: Sfx.ui("tick", -2.0)
		if bomb_timer <= 0.0 and not bombs_blown: bombs_blown = true; _bombs_go_off(); bomb_timer = 0.0
	if Campaign.m().get("win_on_ready", false):
		if mission_ready() and not ended:
			hud.stamp("7:00 AM — BREAKFAST IS SERVED")
			ended = true
			get_tree().create_timer(2.5).timeout.connect(func(): ended = false; _end(true))
		hud.tick(dt)
		return
	# exfil
	if mission_ready():
		var ex: Rect2 = level.spawns.exfil
		var alive := crew.filter(func(c): return c.alive())
		if alive.size() > 0 and alive.all(func(c): return ex.grow(1.0).has_point(Vector2(c.position.x, c.position.z))):
			_end(true)
	hud.tick(dt)

func vip_done() -> bool:
	return vip == null or vip.state in [Unit.S.RESTRAINED, Unit.S.DOWN] or vip.get_meta("tied", false)

func mission_ready() -> bool:
	var M := Campaign.m()
	if M.get("charge_required", false) and not fuel_blown: return false
	if level.builder != null and level.builder.has_method("extra_ready") and not level.builder.extra_ready(): return false
	return (tapes_taken or M.get("pickup_bonus", false)) and civs.all(func(c): return c.state != Unit.S.HOSTAGE) and vip_done() and bombs_left() == 0

func _reinforcements() -> void:
	hud.say("", Campaign.m().reinf, 4.0)
	for i in 3:
		var u := _spawn("enemy", "guard", level.spawns.reinf + Vector3(-i * 1.2, 0, 0), -PI / 2)
		u.nick = "Contractor"; enemies.append(u)
		u.go_alert(crew[0].position, false)
	_update_objectives()

func _end(win: bool) -> void:
	if ended: return
	ended = true; paused = true
	Sfx.alarm(false); Sfx.ui("vo_mission_completed" if win else "vo_mission_failed", 0.0)
	var neutral := enemies.filter(func(e): return not e.active_enemy()).size()
	var score := 0
	var rows := []
	rows.append([Campaign.m().pickup_score, 25 if tapes_taken else 0])
	if civs.size() > 0: rows.append([Campaign.m().get("hostage_score", "Neighbors rescued") + " (%d)" % hostages_safe, hostages_safe * 20])
	if vip:
		var vn: String = vip.nick
		var vk := "arrested" if (vip.state == Unit.S.RESTRAINED or vip.get_meta("tied", false)) else ("shot" if vip.down_lethal else ("knocked out" if vip.state == Unit.S.DOWN else "got away"))
		rows.append(["%s %s" % [vn, vk], {"arrested": 30, "knocked out": 18, "shot": 4}.get(vk, 0)])
	if level.spawns.has("charge_spot"): rows.append([Campaign.m().get("charge_done", "Fuel dump destroyed") if fuel_blown else Campaign.m().get("charge_fail", "Fuel dump intact"), 20 if fuel_blown else 0])
	if bombs.size() > 0:
		rows.append(["Firebombs defused (%d/%d)" % [bombs.size() - bombs_left(), bombs.size()], (bombs.size() - bombs_left()) * 25])
		if win: rows.append(["Time to spare (%d s)" % int(bomb_timer), int(bomb_timer / 10.0)])
	if dogs.size() > 0: rows.append(["Dog never barked the alarm" if not alarm_raised else "—", 5 if not alarm_raised else 0])
	rows.append(["Arrests (%d)" % arrests, arrests * 8])
	rows.append(["Knocked out, not arrested (%d)" % max(0, neutral - arrests - incap), max(0, neutral - arrests - incap) * 3])
	rows.append(["Shot (%d)" % incap, -incap * 4])
	rows.append(["Crew injured (%d)" % crew.filter(func(c): return c.injured).size(), -crew.filter(func(c): return c.injured).size() * 6])
	rows.append(["Alarm raised" if alarm_raised else "Never raised the alarm", -15 if alarm_raised else 15])
	for r in rows: score += r[1]
	if not win: score = min(score, 20)
	hud.show_end(win, rows, score)

# ------------------------------------------------------------------ camera
func _camera(dt: float) -> void:
	shake = max(0.0, shake - dt)
	if fill: fill.light_energy += ((0.9 if view == "close" else 0.0) - fill.light_energy) * (1.0 - exp(-4.0 * dt))
	if view == "tactics":
		_piv_s = _piv_s.lerp(piv, 1.0 - exp(-dt * 8.0))
		var off := Vector3(sin(cam_yaw) * cos(cam_pitch), sin(cam_pitch), cos(cam_yaw) * cos(cam_pitch)) * cam_dist
		cam.position = _piv_s + off
		cam.look_at(_piv_s, Vector3.UP)
	else:
		if leader == null: return
		var target := leader.position + Vector3(0, 1.55 if not leader.crouched else 1.15, 0)
		_piv_s = _piv_s.lerp(target, 1.0 - exp(-dt * 12.0))
		var back := Vector3(sin(close_yaw), 0, cos(close_yaw))
		var right := Vector3(-back.z, 0, back.x)
		var sh := 0.22 if portrait else 0.55
		var arm := 2.3 if portrait else 2.6
		var want := _piv_s - back * arm * cos(close_pitch) + Vector3(0, arm * sin(close_pitch) + 0.15, 0) - right * sh
		# spring arm: never through walls — pull in instantly, ease back out slowly
		var allowed := 1.0
		var hit := ray(_piv_s, want)
		if not hit.is_empty(): allowed = clampf((hit.position - _piv_s).length() / max((want - _piv_s).length(), 0.01) * 0.85, 0.12, 1.0)
		if allowed < _cam_reach: _cam_reach = allowed
		else: _cam_reach += (allowed - _cam_reach) * (1.0 - exp(-2.5 * dt))
		cam.position = _piv_s + (want - _piv_s) * _cam_reach
		cam.look_at(_piv_s + back * (3.0 if portrait else 4.0) - right * sh + Vector3(0, -0.45 if portrait else -0.1, 0), Vector3.UP)
	if shake > 0.0:
		cam.position += Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * shake * 0.15

## Phone held upright or sideways: the HUD gets a tall layout and the cameras keep their width,
## so neither view collapses into a narrow slice.
func _apply_orientation() -> void:
	var ws := DisplayServer.window_get_size()
	portrait = ws.y > ws.x * 1.1
	get_tree().root.content_scale_size = Vector2i(720, 1280) if portrait else Vector2i(1280, 720)
	cam.keep_aspect = Camera3D.KEEP_WIDTH if portrait else Camera3D.KEEP_HEIGHT
	cam.fov = _fov()
	if hud and hud.has_method("layout"): hud.layout(portrait)

func _fov() -> float:
	if view == "close": return 76.0 if portrait else 62.0
	return 58.0 if portrait else 42.0

func set_view(v: String) -> void:
	view = v
	if v == "close":
		if leader == null or not leader.alive(): leader = crew.filter(func(c): return c.alive())[0]
		close_yaw = leader.yaw; close_pitch = 0.12
		_piv_s = leader.position + Vector3(0, 1.55, 0)
		for c in crew: c.follow_leader = leader; c.order_lock = 0.0
		cam.fov = _fov()
	else:
		piv = leader.position if leader else piv
		_piv_s = piv
		for c in crew: c.follow_leader = null
		cam.fov = _fov()
	hud.set_view(v)

func focus(u: Unit) -> void:
	piv = Vector3(u.position.x, 0, u.position.z)

# ------------------------------------------------------------------ input (world taps, drag, pinch)
func _unhandled_input(ev: InputEvent) -> void:
	if paused: return
	if ev is InputEventScreenTouch:
		if ev.pressed:
			touches[ev.index] = ev.position
			if touches.size() == 1: _drag_start = ev.position; _dragged = false; _press_ms = Time.get_ticks_msec(); _lp_fired = false
			if touches.size() == 2: _pinch_d = touches.values()[0].distance_to(touches.values()[1])
		else:
			touches.erase(ev.index)
			if touches.is_empty() and not _dragged and not _lp_fired:
				_tap_press_ms = _press_ms
				_tap(ev.position)
			if touches.is_empty(): _press_ms = 0
	elif ev is InputEventScreenDrag:
		touches[ev.index] = ev.position
		if ev.position.distance_to(_drag_start) > 14.0: _dragged = true
		if touches.size() == 2:
			var d: float = touches.values()[0].distance_to(touches.values()[1])
			if _pinch_d > 0.0 and view == "tactics": cam_dist = clamp(cam_dist * _pinch_d / d, 8.0, 46.0)
			_pinch_d = d
		elif touches.size() == 1:
			if view == "tactics":
				var k := cam_dist * 0.0016
				var fwd := Vector3(-sin(cam_yaw), 0, -cos(cam_yaw)); var rt := Vector3(cos(cam_yaw), 0, -sin(cam_yaw))
				piv -= rt * ev.relative.x * k - fwd * ev.relative.y * k * 1.3
				piv.x = clamp(piv.x, -6, 66); piv.z = clamp(piv.z, -4, 36)
			else:
				close_yaw -= ev.relative.x * 0.006
				close_pitch = clamp(close_pitch + ev.relative.y * 0.004, -0.35, 0.6)
	elif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_RIGHT:
		inter.long_press(ev.position)
	elif ev is InputEventMouseButton and ev.pressed and view == "tactics":
		if ev.button_index == MOUSE_BUTTON_WHEEL_UP: cam_dist = max(8.0, cam_dist * 0.9)
		if ev.button_index == MOUSE_BUTTON_WHEEL_DOWN: cam_dist = min(46.0, cam_dist * 1.1)

func _tap(sp: Vector2) -> void:
	hud.close_menu()
	if _ability_tap(sp): return
	# units first (screen-space pick)
	var best: Unit = null; var bd := 46.0
	for u in units:
		if not u.visible: continue
		if cam.is_position_behind(u.position + Vector3(0, 1, 0)): continue
		var s := cam.unproject_position(u.position + Vector3(0, 0.9, 0))
		var d := s.distance_to(sp)
		if d < bd: bd = d; best = u
	if best:
		_tap_unit(best, sp); return
	# dogs and bombs
	for d in dogs:
		if not cam.is_position_behind(d.position) and cam.unproject_position(d.position + Vector3(0, 0.5, 0)).distance_to(sp) < 55 and not d.distracted():
			var actor: Unit = _closest(selected.filter(func(c): return c.can_act()), d.position)
			if actor: hud.menu(sp, [["Toss the dog a treat (%d left)" % treats, func(): order_treat(actor, d)]])
			return
	for b in bombs:
		if not b.defused and not cam.is_position_behind(b.pos) and cam.unproject_position(b.pos).distance_to(sp) < 60:
			var actor2: Unit = _closest(selected.filter(func(c): return c.can_act()), b.pos)
			if actor2: hud.menu(sp, [["Defuse the firebomb" + (" (Otis: fast)" if actor2.nick == "Otis" else ""), func(): order_defuse(actor2, b)]])
			return
	# tapes
	if not tapes_taken and not cam.is_position_behind(tapes_node.position) and cam.unproject_position(tapes_node.position).distance_to(sp) < 50:
		hud.menu(sp, [[Campaign.m().pickup_short, func(): order_tapes(_closest(selected, tapes_node.position))]]); return
	# fuel dump charge (mission 2 bonus)
	if level.spawns.has("charge_spot") and not fuel_blown and not cam.is_position_behind(level.spawns.charge_spot) and cam.unproject_position(level.spawns.charge_spot + Vector3(0, 1.5, 0)).distance_to(sp) < 70:
		var otis: Unit = crew.filter(func(c): return c.nick == "Otis" and c.can_act()).front() if crew.any(func(c): return c.nick == "Otis" and c.can_act()) else null
		if otis and charges > 0: hud.menu(sp, [[Campaign.m().get("charge_menu", "Otis: plant a charge on the fuel tanks"), func(): order_charge(otis)]])
		elif charges <= 0: hud.say("OTIS", "I'm out of charges, man.", 2.0, Color(0.55, 1.0, 0.6))
		return
	# street furniture, lights, cars: anything with a gold diamond
	if inter.tap(sp): return
	# world ray
	var o := cam.project_ray_origin(sp); var dir := cam.project_ray_normal(sp)
	var hit := ray(o, o + dir * 200.0)
	if not hit.is_empty() and hit.collider and hit.collider.has_meta("door"):
		_door_menu(hit.collider.get_meta("door"), sp); return
	# doors by proximity of the ground hit
	var gp = _ground(o, dir)
	if gp != null:
		for d in level.doors:
			if Vector2(d.position.x - gp.x, d.position.z - gp.z).length() < 0.9 and not d.broken:
				_door_menu(d, sp); return
		if selected.is_empty(): return
		# double tap on the ground = run there (the first tap already set off at a walk)
		# timed finger-down to finger-down, so a hitch while the first move is planned can't break it
		var now_ms := _tap_press_ms if _tap_press_ms > 0 else Time.get_ticks_msec()
		_tap_press_ms = 0
		var fr := Engine.get_process_frames()
		var dbl := (now_ms - _last_tap_ms < 600 or fr - _last_tap_frame <= 6) and sp.distance_to(_last_tap_pos) < 90.0 and _last_tap_ms > 0
		# a third tap right after a run order keeps them running instead of dropping to a walk
		if not dbl and now_ms - _run_ms < 600 and sp.distance_to(_last_tap_pos) < 90.0: return
		_last_tap_ms = -10000 if dbl else now_ms; _last_tap_pos = sp; _last_tap_frame = -100 if dbl else fr
		if dbl: _run_ms = now_ms
		if planning:
			var list := selected.filter(func(c): return c.can_act())
			if dbl and _plan_last.size() > 0: list = _plan_last.filter(func(c): return is_instance_valid(c) and c.can_act())
			_plan_last = list.duplicate()
			for i in list.size():
				var c: Unit = list[i]
				var off := Vector3.ZERO if list.size() == 1 else Vector3(cos(TAU * i / list.size()), 0, sin(TAU * i / list.size())) * 0.9
				var dest: Vector3 = level.nearest_walkable(gp + off)
				_cmd(c, "RUN" if (hud.run_toggle or dbl) else "MOVE", dest, func(): c.order_lock = 999.0; c.state = Unit.S.MOVE; c.move_to(dest, hud.run_toggle or dbl))
			return
		order_move(gp, dbl)

func _ground(o: Vector3, dir: Vector3):
	if abs(dir.y) < 0.001: return null
	var t := -o.y / dir.y
	if t < 0: return null
	return o + dir * t

func _tap_unit(u: Unit, sp: Vector2) -> void:
	if u.team == "crew":
		# first tap selects; tap a selected crew member (or a downed one, or one who is hiding) for their orders
		if not u.alive() or u.has_meta("hiding") or (selected.size() == 1 and selected[0] == u):
			inter.crew_menu(u, sp); return
		if selected.size() >= 1 and selected.all(func(c): return c != u) and (u.injured or u.hp < 99.0) and inter.medkits > 0:
			inter.crew_menu(u, sp); return
		select([u])
		return
	var actor: Unit = _closest(selected.filter(func(c): return c.can_act()), u.position)
	if planning and selected.size() >= 1: actor = selected[0] if selected[0].can_act() else actor
	if actor == null: return
	if u.team == "civ":
		if u.state == Unit.S.HOSTAGE: hud.menu(sp, [["Free %s" % u.nick, func(): order_free(actor, u)]])
		return
	var items := []
	if u.carried_by == null and (u.state == Unit.S.DOWN or u.state == Unit.S.RESTRAINED or u.get_meta("tied", false)) and actor.carrying == null:
		items.append(["Carry him (hide him in the dark)", func(): order_carry(actor, u)])
	if u.state == Unit.S.COMPLY: items.append(["Zip-tie him", func(): order_restrain(actor, u)])
	elif u.state == Unit.S.DOWN and not u.down_lethal and not u.get_meta("tied", false):
		items.append(["Zip-tie him", func():
			actor.move_to(u.position + (actor.position - u.position).normalized() * 0.8, false, func():
				actor.do_action("Fixing_Kneeling", 1.4, func(): u.set_meta("tied", true); arrests += 1; msg_crew(actor, "Cuffed while he's out."); _update_objectives()))])
	elif u.active_enemy() and actor.nick == "Velvet" and actor.disguised:
		items.append(["Velvet: chat him up (distract)", func(): order_distract(actor, u)])
		if u.distracted_t > 0.0 or u.position.distance_to(actor.position) < 3.0: items.append(["Velvet: sedate him (%d left)" % sedatives, func(): order_sedate(actor, u)])
	elif u.active_enemy():
		items.append(["HANDS UP! (shout)", func(): _cmd(actor, "HANDS UP", u, func(): shout(actor))])
		if u.state != Unit.S.ALERT: items.append(["Sneak up & knock out", func(): _cmd(actor, "KNOCK OUT", u, func(): order_takedown(actor, u))])
		items.append(["Open fire", func(): _cmd(actor, "FIRE", u, func(): actor.order_lock = 999.0; actor.face(u.position); shoot(actor, u))])
	items.append_array(inter.enemy_extras(actor, u))
	var who: String = "HALBERD OFFICER" if u.key == "officer" else ("POLICE" if u.key == "police" else "HALBERD GUARD")
	var st: String = {Unit.S.IDLE: "on post", Unit.S.PATROL: "patrolling", Unit.S.SUSPICIOUS: "suspicious", Unit.S.SEARCH: "searching", Unit.S.ALERT: "ALERT", Unit.S.ALARM_RUN: "running for the alarm", Unit.S.COMPLY: "hands up", Unit.S.RESTRAINED: "cuffed", Unit.S.DOWN: "down"}.get(u.state, "")
	if u.get_meta("tied", false): st = "out cold, cuffed"
	if items.size() > 0: hud.menu(sp, items, who + (" — " + st if st != "" else ""))

# ------------------------------------------------------------------ showdown (plan & execute together)
var planning := false
var plan := {}          # Unit -> {kind, tgt, call, viz}

func toggle_plan() -> void:
	if ended or paused: return
	if not planning:
		planning = true; plan.clear()
		for u in units: _anim_speed(u, 0.0)
		hud.plan_mode(true); Sfx.ui("ui_select", -4.0); Sfx.duck(999.0)
		if selected.is_empty(): select([crew[0]])
	else:
		_execute_plan()

func _anim_speed(u: Unit, s: float) -> void:
	var ap: AnimationPlayer = u.find_child("AnimationPlayer", true, false)
	if ap: ap.speed_scale = s

## Queue (or, outside a showdown, just run) one crew action.
func _cmd(u: Unit, kind: String, tgt, c: Callable) -> void:
	if not planning:
		c.call(); return
	if plan.has(u) and is_instance_valid(plan[u].viz): plan[u].viz.queue_free()
	var viz := Node3D.new(); add_child(viz)
	var lb := Label3D.new(); lb.text = "%s: %s" % [u.nick, kind]; lb.font_size = 56; lb.pixel_size = 0.009
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.outline_size = 12
	lb.modulate = Color(0.75, 0.92, 1.0) if kind == "MOVE" else Color(1, 0.82, 0.35)
	viz.add_child(lb)
	var line := MeshInstance3D.new(); line.mesh = ImmediateMesh.new(); viz.add_child(line)
	var lm := StandardMaterial3D.new(); lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; lm.albedo_color = lb.modulate; lm.no_depth_test = true
	line.material_override = lm
	plan[u] = {"kind": kind, "tgt": tgt, "call": c, "viz": viz, "lb": lb, "line": line}
	Sfx.ui("tick", -4.0)
	# hand the selection on to the next crew member without an action, so planning flows
	for c2 in crew:
		if c2.can_act() and not plan.has(c2): select([c2]); return

func _plan_viz_tick() -> void:
	for u in plan:
		var p: Dictionary = plan[u]
		if not is_instance_valid(p.viz): continue
		var to: Vector3 = (p.tgt as Unit).position if p.tgt is Unit else p.tgt
		(p.lb as Label3D).position = to + Vector3(0, 2.6, 0)
		var im: ImmediateMesh = (p.line as MeshInstance3D).mesh
		im.clear_surfaces(); im.surface_begin(Mesh.PRIMITIVE_LINES)
		var a: Vector3 = u.position + Vector3(0, 0.15, 0); var b := to + Vector3(0, 0.15, 0)
		var segs := 14
		for i in segs:   # dashed
			if i % 2 == 0:
				im.surface_add_vertex(a.lerp(b, float(i) / segs)); im.surface_add_vertex(a.lerp(b, float(i + 1) / segs))
		im.surface_end()

func _execute_plan() -> void:
	planning = false
	for u in units: _anim_speed(u, 1.0)
	hud.plan_mode(false); Sfx.duck(0.0)
	if plan.size() > 1: Sfx.at("vo_war_go_go_go", leader.eye() if leader else piv, 2.0, 0.02)
	for u in plan:
		var p: Dictionary = plan[u]
		if is_instance_valid(p.viz): p.viz.queue_free()
		if u.can_act(): (p.call as Callable).call()
	plan.clear()

func _door_menu(d: Door, sp: Vector2) -> void:
	var items := []
	var has_otis := selected.any(func(u): return u.key == "sparks" and u.can_act())
	var has_tide := selected.any(func(u): return u.key == "drift" and u.can_act())
	var many := selected.filter(func(u): return u.can_act()).size() >= 2
	if many:
		items.append(["Stack up", func(): order_door(d, "stack")])
		items.append(["Open & clear", func(): order_door(d, "clear")])
		items.append(["Flash & clear (%d)" % flashbangs, func(): order_door(d, "flash")])
		if has_otis: items.append(["Breach & clear (%d)" % charges, func(): order_door(d, "breach")])
	if d.locked and has_tide: items.append(["Pick the lock", func(): order_door(d, "pick")])
	if d.locked and inter.keys > 0: items.append(["Unlock with the guard's keys (%d)" % inter.keys, func(): inter.use_keys(d)])
	if not d.is_open and not d.broken: items.append(["Open quietly", func(): order_door(d, "open")])
	elif d.is_open and not d.broken: items.append(["Close", func(): order_door(d, "close")])
	if not many: items.append(["Select the squad for SWAT entries", func(): select(crew.filter(func(c): return c.alive()))])
	hud.menu(sp, items, d.door_name + (" — LOCKED" if d.locked else ""))

func _centroid(list: Array) -> Vector3:
	var c := Vector3.ZERO
	for u in list: c += u.position
	return c / max(1, list.size())

func _closest(list: Array, p: Vector3) -> Unit:
	var b: Unit = null; var bd := 1e9
	for u in list:
		if u == null: continue
		var d: float = u.position.distance_to(p)
		if d < bd: bd = d; b = u
	return b

func _find(list: Array, k: String) -> Unit:
	for u in list:
		if u.key == k: return u
	return null

# ------------------------------------------------------------------ close-view controls (called by HUD)
func close_move(v: Vector2, running: bool) -> void:
	if leader == null or not leader.can_act() or leader.state == Unit.S.ACTION: return
	if v.length() < 0.15:
		if leader.moving() and leader.path.size() == 2 and leader.get_meta("stick", false): leader.stop()
		leader.set_meta("stick", false)
		return
	var back := Vector3(sin(close_yaw), 0, cos(close_yaw)); var right := Vector3(-back.z, 0, back.x)
	var dir := (back * -v.y + right * v.x).normalized()
	var to := leader.position + dir * 0.9
	if level.walkable(to):
		leader.path = PackedVector3Array([leader.position, to]); leader.path_i = 1
		leader.run = running and v.length() > 0.85
		leader.set_meta("stick", true)
		leader.order_lock = 0.0

func close_fire() -> void:
	if leader == null or not leader.can_act() or leader.fire_cd > 0.0: return
	var center := get_viewport().get_visible_rect().size * Vector2(0.5, 0.45)
	var best: Unit = null; var bd := 90.0
	for e in enemies:
		if not e.alive() or e.state == Unit.S.RESTRAINED: continue
		if cam.is_position_behind(e.chest()): continue
		var d := cam.unproject_position(e.chest()).distance_to(center)
		if d < bd and los(leader.eye(), e.chest()): bd = d; best = e
	leader.target_yaw = close_yaw + PI
	leader.fire_cd = 0.45
	if best:
		shoot(leader, best)
	else:
		leader.play_once("Pistol_Shoot", 0.05)
		var o := cam.project_ray_origin(center); var dir := cam.project_ray_normal(center)
		var hit := ray(o, o + dir * 60.0)
		_tracer(leader.chest() + leader.forward() * 0.4, hit.position if not hit.is_empty() else o + dir * 60.0, Color(1, 0.85, 0.5))
		for e in enemies:
			if e.state in [Unit.S.IDLE, Unit.S.PATROL, Unit.S.SUSPICIOUS] and e.position.distance_to(leader.position) < 16.0: e.go_alert(leader.position, false)

func close_act() -> void:
	if leader == null or not leader.can_act(): return
	var p := leader.position
	# nearest thing worth doing
	for e in enemies:
		if e.state == Unit.S.COMPLY and e.position.distance_to(p) < 2.2: order_restrain(leader, e); return
	for e in enemies:
		if e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(p) < 2.0: order_takedown(leader, e); return
	for h in civs:
		if h.state == Unit.S.HOSTAGE and h.position.distance_to(p) < 2.2: order_free(leader, h); return
	if not tapes_taken and tapes_node.position.distance_to(p) < 2.5: order_tapes(leader); return
	var d: Door = null; var bd := 2.2
	for dd in level.doors:
		var k: float = dd.position.distance_to(p)
		if k < bd and not dd.broken: bd = k; d = dd
	if d:
		var side := d.side_of(p)
		if d.is_open: d.close()
		elif not d.open(side):
			if leader.key == "drift": order_door(d, "pick")
			else: msg_crew(leader, "Locked. Tide can pick it — or Otis can blow it.")
