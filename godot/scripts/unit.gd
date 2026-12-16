class_name Unit
extends Node3D
var _odo := randf() * 0.7
## One person in the world: a crew operator, a HALBERD contractor, or a neighbour held hostage.

enum S { IDLE, MOVE, PATROL, SUSPICIOUS, SEARCH, ALERT, ALARM_RUN, FLASHED, COMPLY, RESTRAINED, DOWN, HOSTAGE, FREED, ACTION }

var game: Node
var level: Level
var team := "crew"              # crew | enemy | civ
var key := ""
var nick := ""
var hp := 100.0
var state := S.IDLE
var model: Node3D
var carrying: Unit = null        # crew: the body on my shoulders
var _wake: Array = []
var _wake_t := 0.0
var swimming := false            # Tide in the water: low, slow to spot, only the searchlight or a close look finds him
var disguised := false           # Velvet in a HALBERD uniform: plain guards look right past her
var distracted_t := 0.0          # a guard chatting with Velvet: eyes locked on her
var distract_by: Unit = null
var carried_by: Unit = null      # enemy: who is carrying me
var hidden_body := false         # dropped in the dark: guards only notice it up close
var body_seen := false
var _body_t := 0.0
var _carry_off := Vector3.ZERO
var body_tag: Label3D
var ap: AnimationPlayer
var skel: Skeleton3D
var gun: Node3D
var cur_anim := ""

# movement
var path := PackedVector3Array()
var path_i := 0
var run := false
var crouched := false
var yaw := 0.0
var target_yaw := 0.0
var aim_yaw_override := false
var speed_mult := 1.0
var _repath_t := 0.0
var _goal := Vector3.ZERO
var arrived_cb: Callable

# combat / senses
var target: Unit
var fire_cd := 0.0
var react_t := 0.0
var suspicion := 0.0
var last_seen := Vector3.ZERO
var flashed_t := 0.0
var route: Array = []
var route_i := 0
var wait_t := 0.0
var home := Vector3.ZERO
var home_yaw := 0.0
var surprised := true          # never been alerted: big compliance bonus
var shout_t := 0.0
var comply_resist := 0.0       # personal stubbornness
var accuracy := 0.6
var weapon := "pistol"
var down_lethal := false
var watched_by := 0
var action_t := 0.0
var action_cb: Callable
var follow_leader: Unit
var order_lock := 0.0          # crew: seconds an explicit order keeps them from auto-follow
var injured := false

# visuals
var ring: MeshInstance3D
var cone: MeshInstance3D
var cone_mesh: ImmediateMesh
var cone_mat: StandardMaterial3D
var _cone_t := 0.0
static var _stripe_mat: StandardMaterial3D
var marker: Label3D

const EYE := 1.6
const GUN_ROT := Vector3(0, 0, -90)
const GUN_POS := Vector3(0.0, 0.1, 0.02)
const CHEST := 1.3

func setup(g: Node, lv: Level, t: String, k: String, pos: Vector3, y: float) -> void:
	game = g; level = lv; team = t; key = k; position = pos; yaw = y; target_yaw = y
	home = pos; home_yaw = y
	model = Outfit.make(k); add_child(model)
	model.rotation.y = 0
	ap = model.find_child("AnimationPlayer", true, false)
	skel = model.find_child("Skeleton3D", true, false)
	rotation.y = yaw
	comply_resist = randf_range(-0.15, 0.2)
	if team == "crew":
		_attach_gun({"hawk": "Pistol_1", "ghost": "Revolver_1", "sparks": "Shotgun_1", "drift": "Pistol_3"}.get(k, "Pistol_1"))
		weapon = {"hawk": "pistol", "ghost": "rifle", "sparks": "shotgun", "drift": "pistol"}.get(k, "pistol")
		accuracy = {"hawk": 0.78, "ghost": 0.92, "sparks": 0.7, "drift": 0.72}.get(k, 0.7)
		_make_ring()
	elif team == "enemy":
		_attach_gun("Pistol_3" if k == "officer" else "SubmachineGun_1")
		accuracy = 0.42 if k == "guard" else 0.5
		hp = 100.0
		_make_cone()
		_make_marker()
	else:
		_make_marker()
	play("Idle", 0.0)
	if team == "enemy": _make_aware()

func _attach_gun(name: String) -> void:
	var ba := BoneAttachment3D.new(); ba.bone_name = "hand_r"; skel.add_child(ba)
	var s: PackedScene = load("res://assets/guns/%s.glb" % name)
	if s == null: return
	var g: Node3D = s.instantiate()
	# normalise the model: longest axis -> real-world length, centred on the grip
	var aabb := AABB(); var first := true
	for m in g.find_children("*", "MeshInstance3D", true, false):
		var a: AABB = (m as MeshInstance3D).transform * (m as MeshInstance3D).get_aabb()
		if first: aabb = a; first = false
		else: aabb = aabb.merge(a)
	var L: float = max(aabb.size.x, max(aabb.size.y, aabb.size.z))
	var want: float = {"Pistol": 0.22, "Revolver": 0.27, "Shotgun": 0.78, "SubmachineGun": 0.5, "AssaultRifle": 0.85}.get(name.split("_")[0], 0.3)
	var k = want / max(L, 0.001)
	gun = Node3D.new(); ba.add_child(gun)
	g.scale = Vector3.ONE * k
	g.position = -aabb.get_center() * k + Vector3(0, 0, aabb.size.z * k * 0.25)
	gun.add_child(g)
	gun.rotation_degrees = GUN_ROT
	gun.position = GUN_POS

func _make_ring() -> void:
	ring = MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.45; tm.outer_radius = 0.5; tm.rings = 24
	ring.mesh = tm; ring.scale = Vector3(1, 0.05, 1); ring.position.y = 0.04
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.3, 1.0, 0.45); m.emission_enabled = true; m.emission = Color(0.3, 1.0, 0.45); m.emission_energy_multiplier = 1.5
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring.material_override = m; ring.visible = false; add_child(ring)

func _make_marker() -> void:
	marker = Label3D.new(); marker.position.y = 2.25; marker.font_size = 52; marker.pixel_size = 0.005
	marker.billboard = BaseMaterial3D.BILLBOARD_ENABLED; marker.no_depth_test = true; marker.outline_size = 14
	marker.text = ""; add_child(marker)

var aware: Label3D
var _aware_pop := 0.0
var _last_state := -1
func _make_aware() -> void:
	aware = Label3D.new(); aware.position.y = 2.45; aware.font_size = 96; aware.pixel_size = 0.006
	aware.billboard = BaseMaterial3D.BILLBOARD_ENABLED; aware.no_depth_test = true; aware.outline_size = 22
	aware.outline_modulate = Color(0, 0, 0, 0.85); aware.text = ""; aware.render_priority = 10
	add_child(aware)

## Shadow Tactics-style awareness: a "?" that fills from white to amber as suspicion grows,
## a red "!" that pops when he spots you.
func _update_aware(dt: float) -> void:
	if aware == null: return
	if not active_enemy():
		aware.text = ""; return
	var s := int(state)
	if s != _last_state:
		if state in [S.ALERT, S.ALARM_RUN] and _last_state not in [S.ALERT, S.ALARM_RUN]:
			_aware_pop = 1.0
			Sfx.at("ui_error", eye(), -8.0, 0.05)
		_last_state = s
	_aware_pop = max(0.0, _aware_pop - dt * 2.5)
	var sc := 1.0 + _aware_pop * 0.8
	if state in [S.ALERT, S.ALARM_RUN]:
		aware.text = "!"; aware.modulate = Color(1, 0.18, 0.12)
	elif suspicion > 0.05 or state in [S.SUSPICIOUS, S.SEARCH]:
		var k := clampf(suspicion, 0.0, 1.0)
		aware.text = "?"; aware.modulate = Color(1, 1, 1).lerp(Color(1, 0.72, 0.1), k)
		sc *= 0.7 + 0.5 * k
	else:
		aware.text = ""
	aware.scale = Vector3.ONE * sc

func _make_cone() -> void:
	cone = MeshInstance3D.new(); cone_mesh = ImmediateMesh.new(); cone.mesh = cone_mesh
	cone_mat = StandardMaterial3D.new(); cone_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	cone_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; cone_mat.vertex_color_use_as_albedo = true
	cone_mat.cull_mode = BaseMaterial3D.CULL_DISABLED; cone_mat.no_depth_test = false
	# Shadow Tactics-style reading: solid near zone (seen even crouched), striped far zone (crouch and you're safe).
	# The stripes are a world-space texture, so they stay put on the ground while the cone sweeps.
	if _stripe_mat == null:
		var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
		for y in 32:
			for x in 32:
				var on: bool = ((x + y) % 16) < 7
				img.set_pixel(x, y, Color(1, 1, 1, 1.0 if on else 0.1))
		img.generate_mipmaps()
		_stripe_mat = StandardMaterial3D.new(); _stripe_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_stripe_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; _stripe_mat.vertex_color_use_as_albedo = true
		_stripe_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		_stripe_mat.albedo_texture = ImageTexture.create_from_image(img)
		_stripe_mat.texture_repeat = true
		_stripe_mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	cone.top_level = true
	add_child(cone)

# ------------------------------------------------------------------ state helpers
func alive() -> bool:
	return state != S.DOWN

func active_enemy() -> bool:
	return team == "enemy" and state not in [S.DOWN, S.RESTRAINED, S.COMPLY]

func can_act() -> bool:
	return state not in [S.DOWN, S.RESTRAINED, S.COMPLY, S.FLASHED, S.HOSTAGE]

func set_selected(on: bool) -> void:
	if ring: ring.visible = on

func play(anim: String, blend := 0.2, spd := 1.0) -> void:
	if anim == cur_anim or ap == null: return
	if not ap.has_animation(anim): return
	cur_anim = anim
	ap.play(anim, blend, spd)

func play_once(anim: String, blend := 0.15, spd := 1.0) -> void:
	if ap == null or not ap.has_animation(anim): return
	cur_anim = anim
	ap.play(anim, blend, spd)
	ap.seek(0.0, true)

# ------------------------------------------------------------------ movement
func move_to(p: Vector3, running := false, cb := Callable()) -> void:
	_goal = p
	path = level.find_path(position, p, key == "drift")
	path_i = 1 if path.size() > 1 else 0
	if path.size() > 0 and path[path.size() - 1].distance_to(p) < 0.8:
		path[path.size() - 1] = Vector3(p.x, 0, p.z)
	run = running
	arrived_cb = cb
	if team == "crew" and state in [S.IDLE, S.MOVE]: state = S.MOVE   # an action in progress finishes first

func stop() -> void:
	path = PackedVector3Array(); path_i = 0

func moving() -> bool:
	return path.size() > 0 and path_i < path.size()

func _step_move(dt: float) -> void:
	if not moving(): return
	var tgt := path[path_i]
	var to := Vector3(tgt.x - position.x, 0, tgt.z - position.z)
	var d := to.length()
	var spd := (3.6 if run else 1.75) * speed_mult
	if carrying: spd = 1.25
	if crouched: spd = 1.2 * speed_mult
	if d < 0.12:
		path_i += 1
		if path_i >= path.size():
			path = PackedVector3Array()
			if arrived_cb.is_valid():
				var cb := arrived_cb; arrived_cb = Callable(); cb.call()
		return
	var step: float = min(d, spd * dt)
	_odo += step
	var stride := 0.62 if crouched else (0.95 if run else 0.74)
	if _odo > stride:
		_odo -= stride
		var surf := "step_wood" if not level.room_at(position).is_empty() else "step_concrete"
		if level.room_at(position).get("name", "") in ["Sutter's office"]: surf = "step_carpet"
		var db := -20.0 if crouched else (-6.0 if run else -12.0)
		if team == "enemy": db += 2.0
		Sfx.at(surf, position + Vector3(0, 0.1, 0), db, 0.12)
	var dir := to / d
	for dr in level.doors:
		if not dr.is_open and not dr.broken and not dr.locked and dr.position.distance_to(position + dir * 0.5) < 0.75:
			dr.open(dr.side_of(position))
	# gentle separation from friends so the squad never stacks into one body
	var push := Vector3.ZERO
	for u in game.units:
		if u == self or not u.alive(): continue
		var o: Vector3 = position - u.position; o.y = 0
		var l := o.length()
		if l < 0.6 and l > 0.001: push += o / l * (0.6 - l)
	var nxt := position + dir * step + push * dt * 2.0
	if level.walkable(nxt): position = nxt
	else: position += dir * step
	if not aim_yaw_override: target_yaw = atan2(dir.x, dir.z)

func _step_turn(dt: float) -> void:
	yaw = lerp_angle(yaw, target_yaw, 1.0 - exp(-dt * 10.0))
	rotation.y = yaw

func face(p: Vector3) -> void:
	var d := p - position
	if Vector2(d.x, d.z).length() > 0.05: target_yaw = atan2(d.x, d.z)

func forward() -> Vector3:
	return Vector3(sin(yaw), 0, cos(yaw))

# ------------------------------------------------------------------ senses
func eye() -> Vector3: return position + Vector3(0, EYE if not crouched else 1.05, 0)
func chest() -> Vector3: return position + Vector3(0, CHEST if not crouched else 0.85, 0)

func sees(u: Unit, fov_deg := 110.0, rng := 13.0) -> bool:
	var to := u.position - position; to.y = 0
	var d := to.length()
	if u.has_meta("hiding") and d > 1.2: return false
	# a disguised Velvet passes — unless a supervisor gets a close look, or she's doing something no guard does
	if u.disguised and u.carrying == null and not (key == "officer" and d < 4.5) and not (u.run and u.moving() and d < 8.0): return false
	if u.swimming and d > 3.5: return false
	var r := rng
	if u.crouched: r *= 0.62
	if game.is_dark(u.position): r *= 0.7
	if d > r: return false
	if d > 1.6:
		var ang := rad_to_deg(forward().angle_to(to.normalized()))
		if ang > fov_deg * 0.5: return false
	return game.los(eye(), u.chest())

func hears(u: Unit) -> bool:
	if not u.moving() or u.crouched or game.cover_t > 0.0 or u.disguised: return false
	var d := position.distance_to(u.position)
	return d < (6.0 if u.run else 2.5) and game.los(eye(), u.chest(), true)

# ------------------------------------------------------------------ main loop
func _process(dt: float) -> void:
	_update_aware(dt)
	if carried_by != null:
		carry_follow(); return
	if game == null or game.paused or game.planning: return
	fire_cd -= dt; shout_t -= dt; order_lock -= dt
	if state == S.DOWN:
		return
	if state == S.FLASHED:
		flashed_t -= dt
		if flashed_t <= 0.0:
			state = S.ALERT if team == "enemy" else S.IDLE
			surprised = false
	if state == S.ACTION:
		action_t -= dt
		if action_t <= 0.0:
			state = S.IDLE
			if action_cb.is_valid():
				var cb := action_cb; action_cb = Callable(); cb.call()
	match team:
		"enemy": _enemy_ai(dt)
		"crew": _crew_ai(dt)
		"civ": _civ_ai(dt)
	if state not in [S.ACTION, S.COMPLY, S.RESTRAINED, S.HOSTAGE, S.FLASHED]:
		_step_move(dt)
	_step_turn(dt)
	_animate()
	if cone and game.view == "tactics": _update_cone(dt)
	elif cone: cone.visible = false

## Two expanding ripple rings on the water around a swimmer, so the player can always find him.
func _wake_tick(dt: float) -> void:
	if _wake.is_empty():
		for k in 2:
			var mi := MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.45; tm.outer_radius = 0.5; tm.rings = 24; tm.ring_segments = 6
			mi.mesh = tm; mi.scale = Vector3(1, 0.04, 1)
			var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.albedo_color = Color(0.55, 0.85, 1.0, 0.5)
			mi.material_override = m; mi.position.y = -0.5; add_child(mi); _wake.append(mi)
	_wake_t += dt
	for k in _wake.size():
		var mi: MeshInstance3D = _wake[k]
		mi.visible = swimming
		if not swimming: continue
		var ph := fmod(_wake_t * (0.9 if moving() else 0.55) + k * 0.5, 1.0)
		var sc := 0.8 + ph * 1.6
		mi.scale = Vector3(sc, 0.04, sc)
		(mi.material_override as StandardMaterial3D).albedo_color.a = 0.42 * (1.0 - ph)

func _animate() -> void:
	if key == "drift" and level.sgrid != null:
		var was := swimming
		swimming = level.in_water(position) and state != S.DOWN
		var dt := get_process_delta_time()
		model.position.y += ((-0.5 if swimming else 0.0) - model.position.y) * (1.0 - exp(-7.0 * dt))
		_wake_tick(dt)
		if gun: gun.visible = not swimming
		if swimming != was and swimming: Sfx.at("splash", position, -4.0)
		if swimming and state in [S.IDLE, S.MOVE]:
			play("Swim_Fwd" if moving() else "Swim_Idle", 0.25); return
	match state:
		S.ACTION, S.DOWN: return
		S.COMPLY: play("Idle_No" if false else "Crouch_Idle", 0.25); return
		S.RESTRAINED: play("Sitting_Idle", 0.3); return
		S.HOSTAGE: play("Sitting_Idle", 0.3); return
		S.FLASHED: play("Hit_Head" if flashed_t > 3.6 else "Crouch_Idle", 0.2); return
	if carrying:
		play("Walk_Carry", 0.2, 1.0 if moving() else 0.0); return
	if moving():
		if crouched: play("Crouch_Fwd", 0.2, speed_mult)
		elif run: play("Jog_Fwd", 0.2, speed_mult)
		else: play("Walk", 0.2, speed_mult)
	else:
		if crouched: play("Crouch_Idle", 0.25)
		elif target != null and target.alive() and fire_cd > -2.5: play("Pistol_Aim_Neutral", 0.15)
		elif team == "enemy" and state == S.ALERT: play("Pistol_Idle", 0.25)
		else: play("Idle", 0.3)

# ------------------------------------------------------------------ enemy brain
func _enemy_ai(dt: float) -> void:
	if state in [S.COMPLY, S.RESTRAINED, S.FLASHED, S.ACTION]:
		if marker:
			marker.text = "GIVES UP" if state == S.COMPLY else ("CUFFED" if state == S.RESTRAINED else ("STUNNED" if state == S.FLASHED else ""))
			marker.modulate = Color(1, 1, 0.6)
		return
	# bodies: a downed or cuffed comrade in plain sight sets off the whole floor
	_body_t -= dt
	if _body_t <= 0.0 and state in [S.IDLE, S.PATROL, S.SUSPICIOUS, S.SEARCH]:
		_body_t = 0.35
		for b in game.enemies:
			if b == self or b.body_seen or b.carried_by != null or b.get_meta("stashed", false) or not (b.state in [S.DOWN, S.RESTRAINED] or b.get_meta("tied", false)): continue
			var to = b.position - position; to.y = 0
			var lim := 3.0 if b.hidden_body else 12.0
			if to.length() > lim: continue
			if to.length() > 1.6 and rad_to_deg(forward().angle_to(to.normalized())) > 55.0: continue
			if not game.los(eye(), b.position + Vector3(0, 0.4, 0)): continue
			b.body_seen = true
			game.body_found(self, b)
			break
	# perception
	var seen: Unit = null; var best := 1e9
	for u in game.crew:
		if not u.alive(): continue
		if sees(u) or hears(u):
			var d := position.distance_to(u.position)
			if d < best: best = d; seen = u
	# chatting with Velvet: stand still, face her, don't patrol
	if distracted_t > 0.0 and state in [S.IDLE, S.PATROL, S.SUSPICIOUS, S.SEARCH] and distract_by != null:
		distracted_t -= dt
		stop(); face(distract_by.position)
		if distracted_t <= 0.0:
			distract_by = null
			if marker: marker.text = ""
		else:
			if marker: marker.text = "chatting"; marker.modulate = Color(1, 0.8, 0.9)
	if seen:
		if seen.disguised and key == "officer":
			seen.disguised = false
			game.disguise_blown(self, seen)
		last_seen = seen.position
		if state == S.ALERT:
			suspicion = 1.0
		else:
			var rate = 0.55 + 2.8 * clamp(1.0 - best / 12.0, 0.0, 1.0)
			if seen.moving() and seen.run: rate *= 1.6
			if game.is_dark(seen.position): rate *= 0.6
			suspicion = min(1.0, suspicion + rate * dt)
			if suspicion >= 1.0:
				go_alert(seen.position, true)
			elif suspicion > 0.3 and state != S.SUSPICIOUS:
				state = S.SUSPICIOUS; stop(); face(last_seen); wait_t = 2.5
	else:
		suspicion = max(0.0, suspicion - dt * (0.12 if state == S.SEARCH else 0.25))
	if marker:
		marker.text = "!" if state in [S.ALERT, S.ALARM_RUN] else ("?" if state in [S.SUSPICIOUS, S.SEARCH] else "")
		marker.modulate = Color(1, 0.25, 0.2) if marker.text == "!" else Color(1, 0.85, 0.3)
	match state:
		S.IDLE, S.PATROL:
			if route.size() > 1:
				state = S.PATROL
				if not moving():
					wait_t -= dt
					if wait_t <= 0.0:
						route_i = (route_i + 1) % route.size()
						move_to(route[route_i], false, func(): wait_t = randf_range(1.5, 3.5))
			else:
				if not moving() and position.distance_to(home) > 0.4: move_to(home)
				elif not moving(): target_yaw = home_yaw
		S.SUSPICIOUS:
			face(last_seen); wait_t -= dt
			if wait_t <= 0.0:
				if suspicion > 0.55:
					state = S.SEARCH; move_to(last_seen, false, func(): wait_t = 3.0)
				else:
					state = S.IDLE; suspicion = 0.0
		S.SEARCH:
			if not moving():
				wait_t -= dt; target_yaw += dt * 1.2
				if wait_t <= 0.0: state = S.IDLE; suspicion = 0.0
		S.ALERT:
			_combat(dt, seen)
		S.ALARM_RUN:
			if seen and best < 5.0:
				state = S.ALERT
			elif not moving():
				game.raise_alarm(self)
				state = S.ALERT

func go_alert(at: Vector3, shout_out := true) -> void:
	if state in [S.DOWN, S.RESTRAINED, S.COMPLY]: return
	var was := state
	surprised = false
	suspicion = 1.0
	last_seen = at
	if was == S.ALERT or was == S.ALARM_RUN: return
	state = S.ALERT
	react_t = randf_range(0.55, 0.9)
	stop()
	if shout_out:
		game.msg_enemy(self, ["Intruders!", "Hey! Who's there?", "We got company!", "Contact!"].pick_random())
		for e in game.enemies:
			if e != self and e.state in [S.IDLE, S.PATROL, S.SUSPICIOUS, S.SEARCH] and e.position.distance_to(position) < 11.0:
				e.go_alert(at, false)
	# someone runs for the alarm box
	if not game.alarm_raised and not game.alarm_runner and level.room_at(position).is_empty() == false and randf() < 0.75:
		game.alarm_runner = self
		state = S.ALARM_RUN
		move_to(level.spawns.alarm, true)

func _combat(dt: float, seen: Unit) -> void:
	# choose the closest visible operator
	if seen: target = seen
	if target and (not target.alive() or not sees(target, 200.0, 18.0)):
		target = null
	if target:
		stop(); face(target.position)
		react_t -= dt
		if react_t <= 0.0 and fire_cd <= 0.0:
			game.shoot(self, target)
			fire_cd = randf_range(0.9, 1.4)
	else:
		# hunt the last known position, then hold
		if not moving() and position.distance_to(last_seen) > 1.0:
			move_to(last_seen, true)
		elif not moving():
			target_yaw += dt * 0.9

## Reaction to "HANDS UP!" — returns true if he complies.
func hear_command(guns_on_me: int, from: Unit) -> bool:
	if not active_enemy(): return false
	if state == S.FLASHED: return _comply()
	var p := 0.32 + 0.16 * guns_on_me - comply_resist
	if surprised: p += 0.3
	if state == S.ALERT and target != null: p -= 0.22
	if hp < 70.0: p += 0.2
	if key == "officer": p -= 0.15
	if randf() < clamp(p, 0.05, 0.95):
		return _comply()
	surprised = false
	go_alert(from.position, false)
	react_t = min(react_t, 0.35)
	return false

func _comply() -> bool:
	state = S.COMPLY; stop(); target = null
	if gun: gun.visible = false
	game.on_comply(self)
	return true

func restrain() -> void:
	state = S.RESTRAINED
	Sfx.at("zip_tie", chest(), 0.0)
	if gun: gun.visible = false
	if cone: cone.visible = false

func flash(t: float) -> void:
	if state in [S.DOWN, S.RESTRAINED]: return
	if state == S.COMPLY: return
	state = S.FLASHED; flashed_t = t; stop(); target = null; surprised = false
	play_once("Hit_Head", 0.1)

func take_hit(dmg: float, from: Unit) -> void:
	if state == S.DOWN: return
	hp -= dmg
	if team == "enemy":
		surprised = false
		if state in [S.IDLE, S.PATROL, S.SUSPICIOUS, S.SEARCH]: go_alert(from.position)
	if team == "crew": injured = true
	if hp <= 0.0:
		go_down(true)
	else:
		play_once("Hit_Chest", 0.08)
		if team == "enemy" and state == S.COMPLY: pass

func go_down(by_gunfire := false) -> void:
	state = S.DOWN; stop(); target = null; down_lethal = by_gunfire
	get_tree().create_timer(0.55).timeout.connect(func(): Sfx.at("body_fall", position, -2.0))
	play_once("Death01", 0.12)
	if cone: cone.visible = false
	if marker: marker.text = ""
	if ring: ring.visible = false
	game.on_down(self, by_gunfire)

# ------------------------------------------------------------------ crew brain
func _crew_ai(dt: float) -> void:
	if disguised: return   # Velvet keeps her cover: no shouting, no shooting on her own
	if not can_act() or state == S.ACTION: return
	# fire discipline (SWAT rules): fire only on contractors who are engaging; order everyone else down
	var threat: Unit = null; var best := 1e9
	var shout_at: Unit = null
	for e in game.enemies:
		if not e.active_enemy(): continue
		var d := position.distance_to(e.position)
		if d > 16.0 or not game.los(eye(), e.chest()): continue
		var engaging: bool = e.state in [S.ALERT, S.ALARM_RUN] and (e.target != null or e.fire_cd > -1.0 and e.state == S.ALERT and e.react_t <= 0.0 and e.target != null)
		if engaging and d < best: best = d; threat = e
		elif d < 9.0 and e.state in [S.ALERT, S.ALARM_RUN, S.SUSPICIOUS, S.SEARCH]: shout_at = e
	if threat:
		target = threat
		aim_yaw_override = true; face(threat.position)
		if fire_cd <= 0.0 and not (game.view == "close" and game.leader == self):
			game.shoot(self, threat)
			fire_cd = {"rifle": 1.3, "shotgun": 1.2}.get(weapon, 0.85) + randf() * 0.25
	elif shout_at:
		target = shout_at
		aim_yaw_override = true; face(shout_at.position)
		if shout_t <= 0.0 and game.squad_shout_t <= 0.0:
			game.squad_shout_t = 2.2
			game.shout(self)
	else:
		target = null
		aim_yaw_override = false
	# follow the leader in close view when idle
	if follow_leader and follow_leader != self and order_lock <= 0.0 and not moving() and state in [S.IDLE, S.MOVE]:
		var slot: Vector3 = game.formation_slot(self)
		if position.distance_to(slot) > 1.6:
			move_to(slot, follow_leader.run)
			crouched = follow_leader.crouched
	if state == S.MOVE and not moving(): state = S.IDLE

func do_action(anim: String, t: float, cb: Callable, spd := 1.0) -> void:
	state = S.ACTION; action_t = t; action_cb = cb; stop()
	play_once(anim, 0.15, spd)

# ------------------------------------------------------------------ hostages
func _civ_ai(_dt: float) -> void:
	if state == S.HOSTAGE:
		if marker: marker.text = "HELP"; marker.modulate = Color(0.6, 0.9, 1.0); marker.font_size = 44
		return
	if state == S.FREED:
		if marker: marker.text = ""
		if not moving():
			var ex: Rect2 = level.spawns.exfil
			var goal := Vector3(ex.get_center().x, 0, ex.get_center().y)
			if position.distance_to(goal) > 1.5: move_to(goal, true)
			else:
				game.on_hostage_safe(self); visible = false; state = S.DOWN

# ------------------------------------------------------------------ vision cone
func _update_cone(dt: float) -> void:
	_cone_t -= dt
	cone.visible = active_enemy() and not game.get("nocones")
	if _cone_t > 0.0 or not cone.visible: return
	_cone_t = 0.1
	var col := Color(0.45, 0.95, 1.0, 0.3)
	if state == S.SUSPICIOUS or state == S.SEARCH or suspicion > 0.25: col = Color(1, 0.8, 0.15, 0.34)
	if state in [S.ALERT, S.ALARM_RUN]: col = Color(1, 0.18, 0.12, 0.36)
	var o := position + Vector3(0, 0.12, 0)
	var rng := 13.0
	var n := 14; var half := deg_to_rad(55.0)
	cone_mesh.clear_surfaces()
	var near: Array = []; var far: Array = []      # [pos, color] triples
	var prev := Vector3.ZERO
	var prev_n := Vector3.ZERO
	for i in range(n + 1):
		var a := yaw - half + 2.0 * half * float(i) / n
		var dir := Vector3(sin(a), 0, cos(a))
		var r := rng
		var hit: Dictionary = game.ray(o + Vector3(0, 1.0, 0), o + Vector3(0, 1.0, 0) + dir * rng)
		if not hit.is_empty(): r = (hit.position - (o + Vector3(0, 1.0, 0))).length()
		var p := o + dir * r
		var pn = o + dir * min(r, rng * 0.62)
		if i > 0:
			near.append_array([[o, col.a * 1.7], [prev_n, col.a * 1.1], [pn, col.a * 1.1]])
			if r > rng * 0.62 + 0.05 or prev.distance_to(o) > rng * 0.62 + 0.05:
				far.append_array([[prev_n, col.a * 2.2], [prev, col.a * 1.0], [pn, col.a * 2.2], [pn, col.a * 2.2], [prev, col.a * 1.0], [p, col.a * 1.0]])
		prev = p; prev_n = pn
	cone_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, cone_mat)
	for v in near:
		cone_mesh.surface_set_color(Color(col.r, col.g, col.b, v[1])); cone_mesh.surface_add_vertex(v[0])
	cone_mesh.surface_end()
	if far.size() > 0:
		cone_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, _stripe_mat)
		for v in far:
			cone_mesh.surface_set_uv(Vector2(v[0].x, v[0].z) * 0.55)
			cone_mesh.surface_set_color(Color(col.r, col.g, col.b, v[1])); cone_mesh.surface_add_vertex(v[0])
		cone_mesh.surface_end()


# ------------------------------------------------------------------ bodies: carry, drop, hide
func pick_up_by(c: Unit) -> void:
	carried_by = c; c.carrying = self; hidden_body = false
	if body_tag: body_tag.text = ""
	if cone: cone.visible = false
	# lay the limp body across the carrier's shoulders (lying pose, lifted and turned)
	var sk: Skeleton3D = model.find_child("Skeleton3D", true, false) if model else null
	_carry_off = Vector3.ZERO
	if sk:
		var pb := sk.find_bone("pelvis")
		if pb >= 0: _carry_off = to_local(sk.to_global(sk.get_bone_global_pose(pb).origin))
	play("LayToIdle", 0.1, 0.0)

func carry_follow() -> void:
	if carried_by == null: return
	var c := carried_by
	position = c.position
	rotation.y = c.rotation.y + PI / 2
	if model: model.position = Vector3(-_carry_off.x, 1.32 - _carry_off.y, -_carry_off.z) + Vector3(0, 0, 0)

func drop_at(p: Vector3) -> void:
	if carried_by: carried_by.carrying = null
	carried_by = null
	position = p
	if model: model.position = Vector3.ZERO
	hidden_body = game.is_dark(p)
	body_seen = false
	if body_tag == null:
		body_tag = Label3D.new(); body_tag.font_size = 34; body_tag.pixel_size = 0.006; body_tag.position.y = 0.9
		body_tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED; body_tag.outline_size = 10; add_child(body_tag)
	body_tag.text = "HIDDEN" if hidden_body else "EXPOSED"
	body_tag.modulate = Color(0.5, 1.0, 0.6) if hidden_body else Color(1.0, 0.55, 0.35)
	if state == S.RESTRAINED: play("Sitting_Idle", 0.2)
	else: play("Death01", 0.0, 3.0)


## Heard something at p (whistle, firecracker): go and look, then drift back to the routine.
func investigate(p: Vector3) -> void:
	if not (state in [S.IDLE, S.PATROL, S.SUSPICIOUS, S.SEARCH]): return
	last_seen = p; suspicion = max(suspicion, 0.6)
	state = S.SEARCH
	move_to(game.level.nearest_walkable(p), false, func(): wait_t = 4.0)
