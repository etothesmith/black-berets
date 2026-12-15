class_name Interact
extends Node
## Click anything. Every street lamp, room light, parked car, police car, dumpster, trash can, hydrant,
## phone booth and TV in every mission is something the crew can use, and every person has a menu:
##  · your crew: crouch/stand, hold this spot, ambush, their ability, patch up or revive a teammate,
##    hide in a dumpster, take control in the close view
##  · guards: whistle him over (Deacon), sleeper round (Sol), firecracker at his feet (Otis), tag him;
##    downed or cuffed guards can be searched for keys and gear
##  · press and hold the ground (right-click on a PC): move, run, sneak, ambush, throw a firecracker
## Small gold diamonds float over the things you can use when a crew member is near.

var game
var level: Level
var items: Array = []        # {kind, name, pos, node, light, icon, used, cap, ...}
var keys := 0
var medkits := 3
var ambush := {}             # Unit -> label
var _tick_t := 0.0
var _alarms: Array = []      # {pos, t, light, next}
var _noises: Array = []      # {name, pos, t, every, next}
var _icon_tex: Texture2D
var _tip_shown := false
var _extras_done := false

func _init(g) -> void:
	game = g; level = g.level

func _ready() -> void:
	_icon_tex = _make_icon()
	for it in level.interactables:
		if it.kind == "lamp" and not level.room_at(it.pos).is_empty(): it.kind = "light"; it.name = "ROOM LIGHTS"
		_add(it)
	level.interactables.clear()

# ------------------------------------------------------------------ registry
func _add(it: Dictionary) -> void:
	it["used"] = false
	if not it.has("cap"): it["cap"] = 1
	var s := Sprite3D.new(); s.texture = _icon_tex; s.pixel_size = 0.0085; s.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	s.modulate = Color(1.0, 0.82, 0.35, 0.9); s.position = it.pos + Vector3(0, it.get("icon_h", 1.6), 0); s.visible = false
	s.no_depth_test = false; s.shaded = false
	game.add_child(s); it["icon"] = s
	items.append(it)

func _make_icon() -> Texture2D:
	var n := 48; var img := Image.create(n, n, false, Image.FORMAT_RGBA8)
	for y in n:
		for x in n:
			var d: float = absf(x - n / 2.0 + 0.5) + absf(y - n / 2.0 + 0.5)
			var a := 0.0
			if d < 21.0 and d > 13.0: a = 1.0
			elif d <= 13.0 and d > 8.0: a = 0.25
			img.set_pixel(x, y, Color(1, 1, 1, a))
	return ImageTexture.create_from_image(img)

# ------------------------------------------------------------------ helpers
func _actors() -> Array:
	return game.selected.filter(func(c): return c.can_act() and not c.has_meta("hiding"))

func _actor_for(p: Vector3, prefer := "") -> Unit:
	if prefer != "":
		for c in game.crew:
			if c.nick == prefer and c.can_act() and not c.has_meta("hiding") and game.selected.has(c): return c
	var a: Unit = game._closest(_actors(), p)
	return a

func _crew(nick: String) -> Unit:
	for c in game.crew:
		if c.nick == nick and c.can_act() and not c.has_meta("hiding"): return c
	return null

func _approach(u: Unit, p: Vector3, r: float) -> Vector3:
	var d: Vector3 = u.position - p; d.y = 0
	if d.length() < 0.01: d = Vector3(1, 0, 0)
	return level.nearest_walkable(p + d.normalized() * r)

## walk over, do it, then run cb
func _go_do(u: Unit, p: Vector3, r: float, anim: String, t: float, cb: Callable, running := false) -> void:
	u.order_lock = 999.0
	u.move_to(_approach(u, p, r), running, func():
		if not u.can_act(): return
		u.face(p)
		u.do_action(anim, t, func():
			u.state = Unit.S.IDLE
			cb.call()))

func _lure(p: Vector3, radius: float, max_n := 99) -> int:
	var list: Array = []
	for e in game.enemies:
		if e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(p) < radius: list.append(e)
	list.sort_custom(func(a, b): return a.position.distance_to(p) < b.position.distance_to(p))
	var n := 0
	for e in list:
		if n >= max_n: break
		e.investigate(p); n += 1
	for dg in game.dogs:
		if dg.position.distance_to(p) < radius * 0.8 and not dg.distracted(): dg.treat(p)
	return n

func _say(u: Unit, lines: Array) -> void:
	game.msg_crew(u, lines.pick_random())

func _screen_pick(sp: Vector2) -> Dictionary:
	var best := {}; var bd := 1e9
	for it in items:
		var lim: float = 58.0 if it.icon.visible else 28.0
		for q in [it.pos + Vector3(0, it.get("icon_h", 1.6), 0), it.pos + Vector3(0, it.get("pick_h", 0.7), 0)]:
			if game.cam.is_position_behind(q): continue
			var d: float = game.cam.unproject_position(q).distance_to(sp)
			if d < lim and d < bd: bd = d; best = it
	return best

# ------------------------------------------------------------------ input entry points (called by game.gd)
func tap(sp: Vector2) -> bool:
	if game.planning: return false
	var it := _screen_pick(sp)
	if it.is_empty(): return false
	object_menu(it, sp)
	return true

func long_press(sp: Vector2) -> void:
	game.hud.close_menu()
	if game.paused or game.ended or game.planning or game.view != "tactics": return
	# a person?
	var best: Unit = null; var bd := 46.0
	for u in game.units:
		if not u.visible or game.cam.is_position_behind(u.position + Vector3(0, 1, 0)): continue
		var d: float = game.cam.unproject_position(u.position + Vector3(0, 0.9, 0)).distance_to(sp)
		if d < bd: bd = d; best = u
	if best:
		if best.team == "crew": crew_menu(best, sp, true)
		else: game._tap_unit(best, sp)
		return
	if tap(sp): return
	var o: Vector3 = game.cam.project_ray_origin(sp); var dir: Vector3 = game.cam.project_ray_normal(sp)
	var gp = game._ground(o, dir)
	if gp != null: ground_menu(gp, sp)

# ------------------------------------------------------------------ objects
func object_menu(it: Dictionary, sp: Vector2) -> void:
	var a: Unit = _actor_for(it.pos)
	var items_m := []
	var title: String = it.name
	if a == null:
		game.hud.menu(sp, [["Select a crew member first", func(): pass]], title); return
	var carrying: bool = a.carrying != null
	match it.kind:
		"lamp":
			if it.used: title += " — out"
			else:
				items_m.append(["%s: shoot out the light (loud)" % a.nick, func(): shoot_light(a, it)])
				var otis := _crew("Otis")
				if otis: items_m.append(["Otis: cut the wires (quiet)", func(): cut_light(otis, it, 2.4)])
				else: items_m.append(["%s: pull the wires (quiet, slow)" % a.nick, func(): cut_light(a, it, 5.0)])
		"light":
			if it.used: items_m.append(["%s: switch the lights back on" % a.nick, func(): switch_light(a, it, true)])
			else: items_m.append(["%s: switch the lights off (quiet)" % a.nick, func(): switch_light(a, it, false)])
		"car", "police_car":
			if carrying and it.cap > 0: items_m.append(["Stash the body in the trunk", func(): stash_body(a, it)])
			items_m.append(["%s: crouch behind it (cover)" % a.nick, func(): take_cover(a, it)])
			if not it.get("alarmed", false): items_m.append(["%s: set off the car alarm (lure)" % a.nick, func(): car_alarm(a, it)])
			if it.kind == "police_car" and not it.get("radio", false):
				items_m.append(["%s: fake call on the police radio" % a.nick, func(): fake_call(a, it, 1)])
		"dumpster":
			if carrying and it.cap > 0: items_m.append(["Dump the body inside (%d room)" % it.cap, func(): stash_body(a, it)])
			if not carrying and not it.get("occupied", false): items_m.append(["%s: hide inside" % a.nick, func(): hide_in(a, it)])
			items_m.append(["%s: crouch behind it (cover)" % a.nick, func(): take_cover(a, it)])
			items_m.append(["%s: bang on it (lure)" % a.nick, func(): bang(a, it, "trash_clang", 12.0)])
		"trash":
			if not it.used: items_m.append(["%s: kick it over (lure)" % a.nick, func(): kick_trash(a, it)])
			else: title += " — knocked over"
		"hydrant":
			if not it.used:
				var w := _crew("Otis")
				if w: items_m.append(["Otis: open the hydrant (the roar covers noise)", func(): open_hydrant(w, it)])
				else: items_m.append(["%s: open the hydrant (the roar covers noise)" % a.nick, func(): open_hydrant(a, it)])
			else: title += " — gushing"
		"phone":
			if not it.used: items_m.append(["%s: call in a fake tip (pulls 2 guards away)" % a.nick, func(): fake_call(a, it, 2)])
			else: title += " — line's dead"
		"tv":
			if not it.used: items_m.append(["%s: turn it up loud (lure)" % a.nick, func(): tv_on(a, it)])
			else: title += " — blaring"
		"manhole":
			if carrying: items_m.append(["Can't climb down carrying a body", func(): pass])
			else: items_m.append(["%s: go through the sewer (come up at the other manhole)" % a.nick, func(): sewer(a, it)])
		"fuse":
			var otis2 := _crew("Otis")
			var who: Unit = otis2 if otis2 else a
			var tt := 2.5 if otis2 else 5.0
			if it.get("off", false): items_m.append(["%s: switch the power back on" % who.nick, func(): power(who, it, true, tt)])
			else: items_m.append(["%s: cut the power to the building%s" % [who.nick, "" if otis2 else " (slow)"], func(): power(who, it, false, tt)])
	if items_m.is_empty(): items_m.append(["Nothing more to do here", func(): pass])
	game.hud.menu(sp, items_m, title)

# --- lights
func _kill_light(it: Dictionary, on: bool) -> void:
	var l: Light3D = it.light
	if l and is_instance_valid(l): l.visible = on
	var g := Vector3(it.pos.x, 0, it.pos.z)
	if on:
		if not level.lamps.has(g): level.lamps.append(g)
	else:
		for i in range(level.lamps.size() - 1, -1, -1):
			if Vector2(level.lamps[i].x - g.x, level.lamps[i].z - g.z).length() < 0.6: level.lamps.remove_at(i); break
	# the glowing bulb or shade near the light
	if not it.has("bulbs"):
		var list := []
		var lp: Vector3 = l.global_position if l and is_instance_valid(l) else it.pos
		for mi in level.find_children("*", "MeshInstance3D", true, false):
			var m = mi.material_override
			if m is StandardMaterial3D and m.emission_enabled and mi.global_position.distance_to(lp) < 1.4:
				var dark: StandardMaterial3D = m.duplicate(); dark.emission_enabled = false; dark.albedo_color = m.albedo_color.darkened(0.6)
				list.append([mi, m, dark])
		it["bulbs"] = list
	for b in it.bulbs:
		if is_instance_valid(b[0]): b[0].material_override = b[1] if on else b[2]
	it.used = not on
	game.hud.refresh_squad()

func shoot_light(a: Unit, it: Dictionary) -> void:
	var l: Light3D = it.light
	var lp: Vector3 = l.global_position if l and is_instance_valid(l) else it.pos + Vector3(0, 4, 0)
	var fire := func():
		if it.used or not a.can_act(): return
		a.face(lp); a.play_once("Pistol_Shoot", 0.05)
		Sfx.at("gun_pistol", a.eye(), 0.0)
		game._tracer(a.chest() + a.forward() * 0.3, lp, Color(1, 0.85, 0.5))
		get_tree().create_timer(0.12).timeout.connect(func():
			Sfx.at("glass", lp, 2.0); _kill_light(it, false)
			_sparks(lp)
			var n := _lure(a.position, 15.0)
			_say(a, ["Lights out on Central.", "That's better.", "Now we got shadows."])
			if n > 0: game.hud.say("", "The shot was heard — %d guard%s coming to look." % [n, "" if n == 1 else "s"], 2.5))
	var d := a.position.distance_to(Vector3(lp.x, a.position.y, lp.z))
	if d > 16.0 or not game.los(a.eye(), lp):
		a.order_lock = 999.0
		a.move_to(_approach(a, it.pos, 5.0), false, func(): fire.call())
	else:
		a.order_lock = 999.0; a.stop(); fire.call()

func cut_light(u: Unit, it: Dictionary, t: float) -> void:
	_go_do(u, it.pos, 0.7, "Fixing_Kneeling", t, func():
		Sfx.at("fuse_hiss", it.pos + Vector3(0, 1, 0), -6.0)
		_kill_light(it, false); _sparks(it.pos + Vector3(0, 1.2, 0))
		_say(u, ["Snip. Dark as a coal bin.", "Wire's cut.", "Nobody's reading by that lamp tonight."]))

func switch_light(u: Unit, it: Dictionary, on: bool) -> void:
	_go_do(u, it.pos, 0.6, "Interact", 0.6, func():
		Sfx.ui("tick", -8.0)
		_kill_light(it, on)
		_say(u, ["Lights on." if on else "Lights off.", "There." if on else "Darker in here now."]))

func _sparks(p: Vector3) -> void:
	var s := CPUParticles3D.new(); s.amount = 24; s.one_shot = true; s.explosiveness = 0.9; s.lifetime = 0.7
	s.direction = Vector3(0, -1, 0); s.spread = 70.0; s.initial_velocity_min = 1.5; s.initial_velocity_max = 3.5; s.gravity = Vector3(0, -9, 0)
	var qm := QuadMesh.new(); qm.size = Vector2(0.04, 0.04); s.mesh = qm
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(1, 0.8, 0.4)
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; s.material_override = m
	s.position = p; game.add_child(s); s.emitting = true
	get_tree().create_timer(1.5).timeout.connect(s.queue_free)

# --- cars, dumpsters
func stash_body(u: Unit, it: Dictionary) -> void:
	var b: Unit = u.carrying
	if b == null: return
	_go_do(u, it.pos, it.get("reach", 1.2), "PickUp_Table", 1.1, func():
		if u.carrying != b: return
		u.carrying = null; b.carried_by = null
		b.position = it.pos; b.visible = false; b.hidden_body = true; b.body_seen = true; b.set_meta("stashed", true)
		if b.body_tag: b.body_tag.text = ""
		it.cap -= 1
		Sfx.at("door_close" if it.kind != "dumpster" else "trash_clang", it.pos, -4.0)
		_say(u, ["Nobody's finding him in there.", "In you go.", "Out of sight for good."])
		game.hud.say("", "Body stashed — guards will never find it.", 2.5))

func take_cover(u: Unit, it: Dictionary) -> void:
	var threat: Unit = null; var bd := 1e9
	for e in game.enemies:
		if e.active_enemy():
			var d: float = e.position.distance_to(it.pos)
			if d < bd: bd = d; threat = e
	var away: Vector3 = (it.pos - threat.position) if threat else (u.position - it.pos)
	away.y = 0
	if away.length() < 0.01: away = Vector3(1, 0, 0)
	var spot := level.nearest_walkable(it.pos + away.normalized() * it.get("reach", 1.2) * 1.15)
	u.order_lock = 999.0
	u.move_to(spot, true, func():
		u.crouched = true
		if threat: u.face(threat.position)
		_say(u, ["In cover.", "Got the engine block between us.", "Keeping low."]))
	u.crouched = true

func car_alarm(u: Unit, it: Dictionary) -> void:
	it["alarmed"] = true
	_go_do(u, it.pos, it.get("reach", 1.4), "Punch_Cross", 0.6, func():
		var l := OmniLight3D.new(); l.light_color = Color(1.0, 0.7, 0.25); l.light_energy = 2.2; l.omni_range = 7.0
		l.position = it.pos + Vector3(0, 0.8, 0); game.add_child(l)
		_alarms.append({"pos": it.pos, "t": 9.0, "light": l, "next": 0.0, "lured": false})
		_say(u, ["Somebody's gonna come check on that.", "Honk honk.", "Let's see who comes running."])
		# then slip away from the car
		var back := _approach(u, it.pos, 4.0)
		u.move_to(back, true))

func hide_in(u: Unit, it: Dictionary) -> void:
	_go_do(u, it.pos, it.get("reach", 1.2), "PickUp_Table", 0.8, func():
		if it.get("occupied", false): return
		it["occupied"] = true
		u.set_meta("hiding", it); u.crouched = true; u.order_lock = 999.0
		u.set_meta("hide_from", u.position)
		u.position = level.nearest_walkable(it.pos + (u.position - it.pos).normalized() * 0.5)
		if u.model: u.model.visible = false
		if u.marker: u.marker.text = "HIDING"; u.marker.modulate = Color(0.6, 1.0, 0.7)
		Sfx.at("trash_clang", it.pos, -10.0)
		game.hud.say("", "%s is hiding. Guards walk right past unless they open the lid. Tap %s to climb out." % [u.nick, u.nick], 3.0))

func unhide(u: Unit) -> void:
	if not u.has_meta("hiding"): return
	var it: Dictionary = u.get_meta("hiding"); it["occupied"] = false
	u.remove_meta("hiding")
	if u.model: u.model.visible = true
	if u.marker: u.marker.text = ""
	u.order_lock = 0.0

func bang(u: Unit, it: Dictionary, snd: String, r: float) -> void:
	_go_do(u, it.pos, it.get("reach", 1.2), "Punch_Cross", 0.6, func():
		Sfx.at(snd, it.pos, 2.0)
		var n := _lure(it.pos, r)
		var back := _approach(u, it.pos, 4.5)
		u.move_to(back, true)
		_say(u, ["Clang.", "Come and get it."])
		if n > 0: game.hud.say("", "%d guard%s heard it." % [n, "" if n == 1 else "s"], 2.0))

func kick_trash(u: Unit, it: Dictionary) -> void:
	it.used = true
	_go_do(u, it.pos, 0.8, "Punch_Cross", 0.5, func():
		Sfx.at("trash_clang", it.pos, 3.0)
		var nd: Node3D = it.node
		if nd and is_instance_valid(nd):
			var tw := nd.create_tween(); tw.tween_property(nd, "rotation:x", PI / 2.1, 0.35).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(nd, "position:y", 0.28, 0.35)
		var n := _lure(it.pos, 12.0)
		u.move_to(_approach(u, it.pos, 4.5), true)
		if n > 0: game.hud.say("", "%d guard%s heard the clatter." % [n, "" if n == 1 else "s"], 2.0))

func open_hydrant(u: Unit, it: Dictionary) -> void:
	it.used = true
	_go_do(u, it.pos, 0.7, "Fixing_Kneeling", 2.0, func():
		var s := CPUParticles3D.new(); s.amount = 140; s.lifetime = 1.3
		s.direction = Vector3(1, 0.9, 0); s.spread = 18.0; s.initial_velocity_min = 4.0; s.initial_velocity_max = 6.0; s.gravity = Vector3(0, -9.8, 0)
		s.scale_amount_min = 0.6; s.scale_amount_max = 1.4
		var qm := QuadMesh.new(); qm.size = Vector2(0.09, 0.09); s.mesh = qm
		var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(0.75, 0.85, 1.0, 0.7)
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; s.material_override = m
		s.position = it.pos + Vector3(0, 0.45, 0); s.rotation.y = randf() * TAU; game.add_child(s); s.emitting = true
		game.noise_cover(25.0)
		_noises.append({"name": "water_blast", "pos": it.pos, "t": 25.0, "every": 2.2, "next": 0.0, "db": -6.0})
		get_tree().create_timer(25.0).timeout.connect(func(): s.emitting = false; get_tree().create_timer(1.5).timeout.connect(s.queue_free))
		_lure(it.pos, 14.0, 1)
		_say(u, ["Summer in the city.", "That'll cover our footsteps.", "Free car wash."])
		game.hud.say("", "The hydrant's roar covers your noise for 25 s. One guard comes to see.", 3.0))

func fake_call(u: Unit, it: Dictionary, n: int) -> void:
	if it.kind == "police_car": it["radio"] = true
	else: it.used = true
	_go_do(u, it.pos, it.get("reach", 0.9), "Idle_Talking", 2.4, func():
		var cen: Vector3 = game._centroid(game.crew.filter(func(c): return c.alive()))
		var list: Array = game.enemies.filter(func(e): return e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(cen) < 40.0)
		list.sort_custom(func(a, b): return a.position.distance_to(cen) < b.position.distance_to(cen))
		var sent := 0
		for e in list:
			if sent >= n: break
			var away: Vector3 = e.position - cen; away.y = 0
			if away.length() < 0.1: away = Vector3(1, 0, 0)
			var far := level.nearest_walkable(e.position + away.normalized() * 16.0)
			e.investigate(far); e.wait_t = 8.0; sent += 1
			game.hud.ping(far, Color(0.6, 0.9, 1.0))
		Sfx.at("phone_ring", it.pos + Vector3(0, 1.2, 0), -8.0)
		if it.kind == "police_car":
			game.hud.say("DISPATCH", "All units, disturbance reported two blocks over. Check it out.", 3.0, Color(0.7, 0.85, 1.0))
		else:
			_say(u, ["Yes ma'am, there's a man with a gun on Fourth Street... yes, right now.", "Operator? Somebody's breaking into the depot round back."])
		game.hud.say("", ("%d guard%s sent away." % [sent, "" if sent == 1 else "s"]) if sent > 0 else "Nobody close enough to take the bait.", 2.5))

func tv_on(u: Unit, it: Dictionary) -> void:
	it.used = true
	_go_do(u, it.pos, 0.8, "Interact", 0.6, func():
		_noises.append({"name": "tv_radio", "pos": it.pos + Vector3(0, 1, 0), "t": 18.0, "every": 5.9, "next": 0.0, "db": 0.0})
		var l := OmniLight3D.new(); l.light_color = Color(0.6, 0.75, 1.0); l.light_energy = 1.2; l.omni_range = 4.0; l.position = it.pos + Vector3(0, 1.1, 0.4); game.add_child(l)
		var tw := l.create_tween().set_loops(30); tw.tween_property(l, "light_energy", 0.4, 0.3); tw.tween_property(l, "light_energy", 1.3, 0.3)
		get_tree().create_timer(18.0).timeout.connect(l.queue_free)
		var n := _lure(it.pos, 12.0, 2)
		u.move_to(_approach(u, it.pos, 4.0), true)
		if n > 0: game.hud.say("", "%d guard%s coming to turn it off." % [n, "" if n == 1 else "s"], 2.0))

# ------------------------------------------------------------------ people
func crew_menu(u: Unit, sp: Vector2, full := false) -> void:
	var m := []
	var sel: Array = _actors()
	var others: Array = sel.filter(func(c): return c != u)
	if not u.alive():
		var medic: Unit = game._closest(others if others.size() > 0 else game.crew.filter(func(c): return c.can_act() and c != u), u.position)
		if medic and medkits > 0: m.append(["%s: revive %s (%d kits)" % [medic.nick, u.nick, medkits], func(): patch(medic, u)])
		elif medkits <= 0: m.append(["Out of medkits", func(): pass])
		game.hud.menu(sp, m, "%s — DOWN" % u.nick.to_upper()); return
	var is_sel: bool = game.selected.has(u)
	if not is_sel:
		m.append(["Select %s" % u.nick, func(): game.select([u])])
		if sel.size() > 0: m.append(["Add %s to the squad" % u.nick, func(): game.select(sel + [u])])
		var medic2: Unit = game._closest(others, u.position)
		if medic2 and (u.injured or u.hp < 99.0) and medkits > 0: m.append(["%s: patch %s up (%d kits)" % [medic2.nick, u.nick, medkits], func(): patch(medic2, u)])
		if not full and m.size() == 1: game.select([u]); return
	if u.has_meta("hiding"):
		m.append(["%s: climb out" % u.nick, func(): unhide(u)])
		game.hud.menu(sp, m, u.nick.to_upper()); return
	if is_sel or full:
		if u.carrying != null:
			m.append(["Drop him here" + (" (in the dark: hidden)" if game.is_dark(u.position) else " (in the light: exposed)"), func(): game.order_drop(u)])
		m.append([("Stand up" if u.crouched else "Crouch (harder to see and hear)"), func(): u.crouched = not u.crouched])
		if u.order_lock > 100.0 and not ambush.has(u): m.append(["Free to move again", func(): u.order_lock = 0.0; game.msg_crew(u, "Moving.")])
		else: m.append(["Hold this spot", func(): u.stop(); u.order_lock = 999.0; game.msg_crew(u, ["Holding.", "I'll be right here."].pick_random())])
		if u.carrying == null:
			if ambush.has(u): m.append(["Cancel the ambush", func(): _end_ambush(u)])
			else: m.append(["Ambush here (knock out whoever walks by)", func(): set_ambush(u)])
		var ab: String = game.ability_for(u)
		if ab != "": m.append(["Use %s" % ab.capitalize(), func(): game.select([u]); game.use_ability()])
		if (u.injured or u.hp < 99.0) and medkits > 0: m.append(["%s: patch himself up (%d kits)" % [u.nick, medkits], func(): patch(u, u)])
		m.append(["Take control (close view)", func(): game.select([u]); game.leader = u; game.set_view("close")])
	game.hud.menu(sp, m, "%s — %d HP" % [u.nick.to_upper(), int(u.hp)])

func patch(medic: Unit, u: Unit) -> void:
	if medkits <= 0: return
	var self_heal := medic == u
	var finish := func():
		if medkits <= 0: return
		medkits -= 1
		var was_down: bool = not u.alive()
		if was_down:
			u.state = Unit.S.IDLE; u.hp = 45.0; u.play("Idle", 0.4)
			game.hud.say("", "%s is back on his feet." % u.nick, 2.5)
		else:
			u.hp = min(100.0, u.hp + 45.0)
		if u.hp >= 70.0: u.injured = false
		Sfx.ui("ui_confirm", -8.0)
		game.msg_crew(medic, ["Hold still, this'll sting.", "You'll live, brother.", "Patched up."].pick_random())
		game.hud.refresh_squad()
	if self_heal:
		medic.stop(); medic.do_action("Fixing_Kneeling", 2.2, func(): medic.state = Unit.S.IDLE; finish.call())
	else:
		_go_do(medic, u.position, 0.8, "Fixing_Kneeling", 3.0, finish)

func set_ambush(u: Unit) -> void:
	u.stop(); u.crouched = true; u.order_lock = 999.0
	var lb := Label3D.new(); lb.text = "AMBUSH"; lb.font_size = 40; lb.pixel_size = 0.005; lb.position.y = 2.0
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.outline_size = 10; lb.modulate = Color(1.0, 0.6, 0.3); u.add_child(lb)
	ambush[u] = lb
	game.msg_crew(u, ["I'll wait for him.", "Come on by, contractor.", "Patience."].pick_random())

func _end_ambush(u: Unit) -> void:
	if ambush.has(u):
		var lb = ambush[u]
		if is_instance_valid(lb): lb.queue_free()
		ambush.erase(u)
	u.order_lock = 0.0

## extra lines for the guard menu (game._tap_unit calls this)
func enemy_extras(actor: Unit, e: Unit) -> Array:
	var out := []
	var dead_or_tied: bool = e.state == Unit.S.DOWN or e.state == Unit.S.RESTRAINED or e.get_meta("tied", false)
	if dead_or_tied:
		if not e.get_meta("searched", false) and e.carried_by == null: out.append(["Search him (keys, gear)", func(): search(actor, e)])
		return out
	if not e.active_enemy(): return out
	var deacon := _crew("Deacon")
	if deacon and e.state != Unit.S.ALERT and deacon.position.distance_to(e.position) < 16.0:
		out.append(["Deacon: whistle him over", func():
			deacon.play_once("Idle_Rail_Call", 0.1); Sfx.at("whistle", deacon.eye(), 2.0, 0.05)
			e.investigate(deacon.position); game.hud.ping(deacon.position, Color(0.6, 0.9, 1.0))
			game.msg_crew(deacon, "Over here, brother.")])
	var sol := _crew("Sol")
	if sol and game.sleepers > 0 and sol.position.distance_to(e.position) < 22.0 and game.los(sol.eye(), e.chest()):
		out.append(["Sol: sleeper round (%d left)" % game.sleepers, func(): game.sleeper_shot(sol, e)])
	var otis := _crew("Otis")
	if otis and game.firecrackers > 0 and otis.position.distance_to(e.position) < 15.0 and e.state != Unit.S.ALERT:
		out.append(["Otis: firecracker behind him (%d left)" % game.firecrackers, func(): game.throw_firecracker(otis, level.nearest_walkable(e.position - e.forward() * 2.5))])
	if e.has_meta("tag"): out.append(["Untag him", func(): _untag(e)])
	else: out.append(["Tag him (keep an eye on him)", func(): tag(e)])
	return out

func tag(e: Unit) -> void:
	var lb := Label3D.new(); lb.text = "TAGGED"; lb.font_size = 36; lb.pixel_size = 0.005; lb.position.y = 2.55
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.outline_size = 10; lb.modulate = Color(1.0, 0.45, 0.35)
	e.add_child(lb); e.set_meta("tag", lb)
	game.hud.ping(e.position, Color(1.0, 0.45, 0.35))

func _untag(e: Unit) -> void:
	var lb = e.get_meta("tag")
	if is_instance_valid(lb): lb.queue_free()
	e.remove_meta("tag")

func search(u: Unit, e: Unit) -> void:
	_go_do(u, e.position, 0.75, "PickUp_Table", 1.4, func():
		e.set_meta("searched", true)
		var locked := level.doors.filter(func(d): return d.locked and not d.broken).size()
		var found := []
		if locked > keys: keys += 1; found.append("a ring of keys (opens a locked door)")
		var r := randf()
		if r < 0.35 and game.flashbangs < 6: game.flashbangs += 1; found.append("a flashbang")
		elif r < 0.6 and _crew("Otis") and game.firecrackers < 5: game.firecrackers += 1; found.append("a pack of firecrackers")
		elif r < 0.8 and _crew("Sol") and game.sleepers < 5: game.sleepers += 1; found.append("a tranquilizer dart for Sol")
		elif medkits < 5: medkits += 1; found.append("a first-aid kit")
		if found.is_empty(): found.append("cigarettes and a HALBERD ID card")
		Sfx.ui("ui_confirm", -10.0)
		game.hud.say("", "Found " + ", ".join(found) + ".", 3.0)
		game.hud.refresh_squad())

func use_keys(d: Door) -> void:
	var u: Unit = _actor_for(d.position)
	if u == null or keys <= 0: return
	_go_do(u, d.position, 0.8, "Interact", 1.0, func():
		keys -= 1; d.locked = false
		Sfx.at("pick", d.position + Vector3(0, 1, 0), -2.0)
		_say(u, ["One of these has gotta fit... there.", "Unlocked."]))

func ground_menu(gp: Vector3, sp: Vector2) -> void:
	var sel: Array = _actors()
	if sel.is_empty(): return
	var p := level.nearest_walkable(gp)
	var m := []
	m.append(["Move here", func(): game.order_move(p, false)])
	m.append(["Run here", func(): game.order_move(p, true)])
	m.append(["Sneak here (crouched)", func():
		game.order_move(p, false)
		for c in sel: c.crouched = true])
	if sel.size() == 1:
		var u: Unit = sel[0]
		m.append(["Ambush here", func():
			u.order_lock = 999.0; u.crouched = true
			u.move_to(p, false, func(): set_ambush(u))])
		if u.nick == "Otis" and game.firecrackers > 0 and u.position.distance_to(p) < 15.0:
			m.append(["Throw a firecracker here (%d)" % game.firecrackers, func(): game.throw_firecracker(u, p)])
		if u.nick == "Deacon": m.append(["Whistle from here", func():
			u.move_to(p, false, func(): game.select([u]); game.use_ability())])
	game.hud.menu(sp, m, "ORDERS")

# ------------------------------------------------------------------ new things in every mission: sewer manholes and a power box
func _outdoor_near(c: Vector3, r0: float, r1: float, avoid: Array = []) -> Variant:
	for ring in range(int(r0), int(r1) + 1):
		for k in 16:
			var a := TAU * k / 16.0 + ring * 0.37
			var p := level.nearest_walkable(c + Vector3(cos(a), 0, sin(a)) * ring)
			if not level.walkable(p) or not level.room_at(p).is_empty(): continue
			if p.distance_to(c) < r0 * 0.7: continue
			var ok := true
			for q in avoid:
				if p.distance_to(q) < 2.0: ok = false
			if ok: return p
	return null

func _place_extras() -> void:
	_extras_done = true
	var start: Vector3 = game._centroid(game.crew)
	var goal: Vector3 = level.spawns.get("tapes", start + Vector3(20, 0, 0)); goal.y = 0
	var avoid: Array = []
	for d in level.doors: avoid.append(d.position)
	# manholes: one a few steps from the start, one near the objective, joined by the sewer
	var a = _outdoor_near(start.lerp(goal, 0.12), 3.0, 9.0, avoid)
	var b = _outdoor_near(goal, 5.0, 14.0, avoid)
	if a != null and b != null and (a as Vector3).distance_to(b) > 14.0:
		var ma := _manhole(a); var mb := _manhole(b)
		ma["other"] = mb; mb["other"] = ma
	# power box outside the door of the building nearest the objective
	var doors := level.doors.filter(func(d): return not d.broken)
	doors.sort_custom(func(x, y): return x.position.distance_to(goal) < y.position.distance_to(goal))
	for d in doors:
		var p = null
		for r in [1.8, 2.6, 3.4]:
			var q = _outdoor_near(d.position, r, r + 0.6, [])
			if q != null and (q as Vector3).distance_to(d.position) > 1.3 and (a == null or (q as Vector3).distance_to(a) > 2.0) and (b == null or (q as Vector3).distance_to(b) > 2.0): p = q; break
		if p != null:
			_power_box(p); break

func _manhole(p: Vector3) -> Dictionary:
	var mi := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.42; cm.bottom_radius = 0.42; cm.height = 0.03; cm.radial_segments = 20
	mi.mesh = cm; var m := StandardMaterial3D.new(); m.albedo_color = Color(0.16, 0.15, 0.14); m.metallic = 0.7; m.roughness = 0.45; mi.material_override = m
	mi.position = p + Vector3(0, 0.035, 0); game.add_child(mi)
	for i in 3:
		var r := MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.1 + i * 0.1; tm.outer_radius = 0.12 + i * 0.1; r.mesh = tm
		r.material_override = m; r.scale = Vector3(1, 0.3, 1); r.position = Vector3(0, 0.018, 0); mi.add_child(r)
	var it := {"kind": "manhole", "name": "MANHOLE", "pos": p, "node": mi, "icon_h": 1.0, "pick_h": 0.1, "reach": 0.55}
	_add(it); return it

func _power_box(p: Vector3) -> void:
	var n := Node3D.new(); n.position = p; game.add_child(n)
	var grey := StandardMaterial3D.new(); grey.albedo_color = Color(0.42, 0.45, 0.42); grey.metallic = 0.5; grey.roughness = 0.6
	var stripe := StandardMaterial3D.new(); stripe.albedo_color = Color(0.95, 0.75, 0.1)
	var red := StandardMaterial3D.new(); red.albedo_color = Color(1, 0.1, 0.05); red.emission_enabled = true; red.emission = Color(1, 0.15, 0.05); red.emission_energy_multiplier = 3.0
	for spec in [[Vector3(0, 0.65, 0), Vector3(0.6, 1.3, 0.38), grey], [Vector3(0, 1.1, 0.195), Vector3(0.5, 0.08, 0.01), stripe], [Vector3(0.18, 1.22, 0.195), Vector3(0.05, 0.05, 0.02), red], [Vector3(0, 1.33, 0), Vector3(0.66, 0.05, 0.44), grey]]:
		var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = spec[1]; mi.mesh = bm; mi.material_override = spec[2]; mi.position = spec[0]; n.add_child(mi)
	n.rotation.y = randf() * 0.3
	_add({"kind": "fuse", "name": "POWER BOX", "pos": p, "node": n, "icon_h": 1.85, "reach": 0.75, "red": red})

func sewer(u: Unit, it: Dictionary) -> void:
	var other: Dictionary = it.other
	_go_do(u, it.pos, 0.55, "PickUp_Table", 0.7, func():
		u.position = it.pos
		u.set_meta("hiding", {"occupied": true})
		if u.model: u.model.visible = false
		if u.marker: u.marker.text = "IN THE SEWER"; u.marker.modulate = Color(0.6, 0.9, 0.7)
		Sfx.at("splash", it.pos, -10.0)
		var travel: float = clamp(it.pos.distance_to(other.pos) / 7.0, 2.5, 7.0)
		get_tree().create_timer(travel).timeout.connect(func():
			if not is_instance_valid(u) or not u.alive(): return
			u.remove_meta("hiding")
			u.position = level.nearest_walkable(other.pos + Vector3(0.6, 0, 0))
			if u.model: u.model.visible = true
			if u.marker: u.marker.text = ""
			u.order_lock = 999.0; u.crouched = true; u.state = Unit.S.IDLE
			Sfx.at("splash", other.pos, -10.0)
			game.msg_crew(u, ["Smells like the whole city down there.", "Popped up right where I wanted.", "Nobody watches the sewer."].pick_random())
			game.hud.ping(other.pos, Color(0.6, 1.0, 0.7))))
	game.hud.say("", "%s goes down the manhole and comes up at the other one." % u.nick, 2.5)

func power(u: Unit, it: Dictionary, on: bool, t: float) -> void:
	_go_do(u, it.pos, 0.75, "Fixing_Kneeling", t, func():
		var n := 0
		for li in items:
			if li.kind == "light" and li.used == on: _kill_light(li, on); n += 1
		it["off"] = not on
		var red: StandardMaterial3D = it.red; red.emission_enabled = on
		Sfx.at("fuse_hiss", it.pos + Vector3(0, 1, 0), -2.0)
		if not on:
			_sparks(it.pos + Vector3(0, 1.2, 0))
			_say(u, ["Lights out for the whole building.", "Power's cut. Let's move.", "Now they're in the dark."])
			# somebody inside comes out to check the box
			var best: Unit = null; var bd := 1e9
			for e in game.enemies:
				if e.active_enemy() and e.state != Unit.S.ALERT:
					var d: float = e.position.distance_to(it.pos)
					if d < bd and d < 30.0: bd = d; best = e
			if best:
				game.msg_enemy(best, ["Who killed the lights?", "Damn fuse again. I'll check the box."].pick_random())
				best.investigate(it.pos)
			game.hud.say("", "%d rooms are dark now. One guard is coming to check the box." % n if best else "%d rooms are dark now." % n, 3.0)
		else:
			_say(u, ["Power's back on.", "Let there be light."]))

# ------------------------------------------------------------------ per-frame
func tick(dt: float) -> void:
	if not _extras_done and game.crew.size() > 0 and game.started: _place_extras()
	# ambushes
	for u in ambush.keys():
		if not is_instance_valid(u) or not u.can_act() or u.moving() or u.carrying != null:
			_end_ambush(u); continue
		for e in game.enemies:
			if e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(u.position) < 1.9:
				_end_ambush(u); game.order_takedown(u, e); break
	# hiding: any move order climbs out
	for c in game.crew:
		if c.has_meta("hiding") and (c.moving() or not c.alive()): unhide(c)
	# car alarms
	for a in _alarms:
		a.t -= dt; a.next -= dt
		if is_instance_valid(a.light): a.light.visible = fmod(a.t, 0.5) > 0.25
		if a.next <= 0.0 and a.t > 0.0:
			a.next = 2.6; Sfx.at("car_alarm", a.pos + Vector3(0, 0.8, 0), 4.0, 0.0)
			var n := _lure(a.pos, 20.0)
			if not a.lured and n > 0:
				a.lured = true; game.hud.say("", "The car alarm is pulling %d guard%s over." % [n, "" if n == 1 else "s"], 2.5)
	for a in _alarms.filter(func(x): return x.t <= 0.0):
		if is_instance_valid(a.light): a.light.queue_free()
	_alarms = _alarms.filter(func(x): return x.t > 0.0)
	# looping noises (hydrant, TV)
	for n in _noises:
		n.t -= dt; n.next -= dt
		if n.next <= 0.0 and n.t > 0.0: n.next = n.every; Sfx.at(n.name, n.pos, n.db, 0.0)
	_noises = _noises.filter(func(x): return x.t > 0.0)
	# gold diamonds over usable things near the crew
	_tick_t -= dt
	if _tick_t <= 0.0:
		_tick_t = 0.3
		var near_any := false
		for it in items:
			var usable: bool = not it.used or it.kind in ["light", "car", "police_car", "dumpster", "manhole", "fuse"]
			var near := false
			if usable:
				for c in game.crew:
					if c.alive() and c.position.distance_to(it.pos) < 9.0: near = true; break
			it.icon.visible = near and game.view == "tactics" and not game.planning
			near_any = near_any or near
		if near_any and not _tip_shown and game.time > 6.0:
			_tip_shown = true
			game.hud.say("", "Gold diamonds mark things you can use — tap them. Press and hold the ground (or right-click) for more orders.", 4.5)
	for it in items:
		if it.icon.visible: it.icon.position.y = it.pos.y + it.get("icon_h", 1.6) + sin(game.time * 2.5 + it.pos.x) * 0.06
