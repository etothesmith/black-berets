class_name Dog
extends Node3D
## HALBERD guard dog. Smells the crew through darkness (shorter range if they crouch),
## barks to pull guards over, and trips the alarm if it keeps barking. Toss it a treat and
## it sits down to eat for a while. Trot is driven by distance travelled (no foot slide).

enum D { PATROL, BARK, TREAT, EAT, RETURN }
var game; var level: Level
var state := D.PATROL
var route: Array = []
var ri := 0
var path := PackedVector3Array()
var pi_ := 0
var yaw := 0.0
var odo := 0.0
var bark_t := 0.0
var bark_total := 0.0
var lost_t := 0.0
var eat_t := 0.0
var treat_at := Vector3.ZERO
var target = null
var legs := {}
var tail: Node3D; var head: Node3D; var body: Node3D
var woof: Label3D
var ring: MeshInstance3D
var _t := 0.0
const SMELL := 7.5
const SMELL_CROUCH := 4.0

func setup(g, lv: Level, pos: Vector3, r: Array) -> void:
	game = g; level = lv; position = pos; route = r
	var m: Node3D = (load("res://assets/chars/dog.glb") as PackedScene).instantiate()
	add_child(m)
	for k in ["leg_fl", "leg_fr", "leg_bl", "leg_br"]: legs[k] = m.find_child(k, true, false)
	tail = m.find_child("tail", true, false); head = m.find_child("head", true, false); body = m.find_child("body", true, false)
	m.rotation.y = PI   # model faces -Z; we steer along +Z like the units
	woof = Label3D.new(); woof.text = ""; woof.font_size = 64; woof.pixel_size = 0.006; woof.position.y = 1.5
	woof.billboard = BaseMaterial3D.BILLBOARD_ENABLED; woof.no_depth_test = true; woof.outline_size = 14
	woof.modulate = Color(1, 0.45, 0.2); add_child(woof)
	# smell radius: a soft orange ring on the ground so the player can read it
	ring = MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = SMELL - 0.08; tm.outer_radius = SMELL; tm.rings = 48; tm.ring_segments = 3
	ring.mesh = tm; ring.scale = Vector3(1, 0.02, 1); ring.position.y = 0.05
	var rm := StandardMaterial3D.new(); rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; rm.albedo_color = Color(1, 0.6, 0.2, 0.45)
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; ring.material_override = rm; add_child(ring)

func _go(to: Vector3) -> void:
	path = level.find_path(position, to); pi_ = 0

func _process(dt: float) -> void:
	_t += dt
	if game == null or game.paused or game.planning or game.ended:
		_animate(0.0, dt); return
	var speed := 0.0
	match state:
		D.PATROL, D.RETURN:
			if path.is_empty() or pi_ >= path.size():
				if route.size() > 0:
					ri = (ri + 1) % route.size(); _go(route[ri])
			speed = 1.7
			_sniff(dt)
		D.BARK:
			_bark(dt)
		D.TREAT:
			speed = 4.5
			if position.distance_to(treat_at) < 0.7:
				state = D.EAT; eat_t = 22.0; path = PackedVector3Array()
				woof.text = "nom nom"; woof.modulate = Color(1, 0.7, 0.75)
		D.EAT:
			eat_t -= dt
			if eat_t <= 0.0:
				state = D.RETURN; woof.text = ""; _go(route[ri] if route.size() > 0 else position)
	var moved := 0.0
	if speed > 0.0 and pi_ < path.size():
		var tgt: Vector3 = path[pi_]; tgt.y = 0
		var d := Vector3(tgt.x - position.x, 0, tgt.z - position.z)
		if d.length() < 0.25: pi_ += 1
		else:
			var step: float = min(d.length(), speed * dt)
			position += d.normalized() * step; moved = step
			var want := atan2(d.x, d.z)
			yaw = lerp_angle(yaw, want, 1.0 - exp(-10.0 * dt))
	rotation.y = yaw
	odo += moved
	_animate(speed if moved > 0.0 else 0.0, dt)
	(ring.material_override as StandardMaterial3D).albedo_color.a = 0.0 if state == D.EAT else (0.7 if state == D.BARK else 0.35)

func _sniff(dt: float) -> void:
	for c in game.crew:
		if not c.alive(): continue
		var r := SMELL_CROUCH if c.crouched else SMELL
		if c.position.distance_to(position) < r:
			state = D.BARK; target = c; bark_t = 0.0; lost_t = 0.0
			path = PackedVector3Array()
			return

func _bark(dt: float) -> void:
	if target == null or not target.alive():
		state = D.RETURN; return
	var to: Vector3 = target.position - position
	yaw = lerp_angle(yaw, atan2(to.x, to.z), 1.0 - exp(-12.0 * dt))
	bark_t -= dt; bark_total += dt
	if bark_t <= 0.0:
		bark_t = 0.9
		Sfx.at("dog_bark", position + Vector3(0, 0.8, 0), 4.0, 0.1)
		woof.text = "WOOF!"; woof.modulate = Color(1, 0.45, 0.2)
		woof.scale = Vector3.ONE * 1.5
		var tw := create_tween(); tw.tween_property(woof, "scale", Vector3.ONE, 0.25)
		for e in game.enemies:
			if e.active_enemy() and e.position.distance_to(position) < 20.0 and e.state != Unit.S.ALERT:
				e.go_alert(target.position, false)
	if bark_total > 4.0 and not game.alarm_raised:
		var near = game.enemies.filter(func(u): return u.active_enemy())
		if near.size() > 0:
			game.hud.say("HALBERD", "The dog's onto something — hit the alarm!", 2.5, Color(1.0, 0.55, 0.45))
			game.raise_alarm(near[0])
	var r := SMELL_CROUCH if target.crouched else SMELL
	if to.length() > r + 2.0:
		lost_t += dt
		if lost_t > 2.5:
			state = D.RETURN; woof.text = ""; bark_total = 0.0; _go(route[ri] if route.size() > 0 else position)
	else:
		lost_t = 0.0

## A treat lands at p: the dog trots over and eats.
func treat(p: Vector3) -> void:
	treat_at = p; state = D.TREAT; target = null; woof.text = "?"; woof.modulate = Color(1, 0.9, 0.5)
	_go(p)

func distracted() -> bool:
	return state in [D.TREAT, D.EAT]

func _animate(speed: float, dt: float) -> void:
	var ph := odo * 6.5
	var amp := clampf(speed / 3.0, 0.0, 1.0) * 0.55
	if legs.size() == 4:
		# trot: diagonal pairs move together
		legs.leg_fl.rotation.x = sin(ph) * amp; legs.leg_br.rotation.x = sin(ph) * amp
		legs.leg_fr.rotation.x = sin(ph + PI) * amp; legs.leg_bl.rotation.x = sin(ph + PI) * amp
		if state == D.EAT:
			legs.leg_bl.rotation.x = -0.9; legs.leg_br.rotation.x = -0.9   # sitting
	if tail:
		var wag := 0.5 if state == D.EAT else (0.12 if speed > 0 else 0.05)
		tail.rotation.y = sin(_t * (11.0 if state == D.EAT else 4.0)) * wag
		tail.rotation.x = -0.3 if state == D.BARK else 0.0
	if head:
		var hx := 0.0
		if state == D.EAT: hx = 0.6 + sin(_t * 6.0) * 0.1
		elif state == D.BARK: hx = -0.25 + (0.15 if bark_t > 0.75 else 0.0)
		else: hx = sin(odo * 3.25) * 0.05
		head.rotation.x = hx
	if body:
		body.position.y = (-0.12 if state == D.EAT else 0.0) + abs(sin(ph)) * 0.015 * amp
