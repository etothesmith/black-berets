class_name WorldLife
extends Node
## Street life that plays (researched from Shadow Tactics / Desperados III: environmental hazards you can
## use or that give you away, and readable noise):
##  · PIGEONS peck on the sidewalks. Walk or run close and the flock bursts into the air — guards nearby
##    turn to look. Crouch and creep past and they keep pecking.
##  · PUDDLES in the rain missions: run through one and the splash carries; walk or crouch and it doesn't.
##  · FOOTPRINTS in the snow (Mission 4): the crew leaves tracks, and a guard who sees fresh tracks follows
##    them. Lay a trail on purpose to lead one into an ambush.
##  · NOISE RINGS: a faint ring under a running crew member shows how far the footsteps carry.
##  · NEWSPAPERS tumble down the street in the wind.

var game
var level: Level
var flocks: Array = []        # {center, birds:[{n, home, vel, t}], state, t}
var puddles: Array = []       # {pos, r, cd, node}
var prints: Array = []        # {node, mat, pos, age, trail}
var papers: Array = []        # {node, start, t, spd}
var _init_done := false
var _ring_t := {}
var _print_odo := {}
var _snow := false
var _rain := false
var _tip_pigeons := false
var _tip_prints := false
var _wind := Vector3(1, 0, 0.25).normalized()
var rng := RandomNumberGenerator.new()
var _print_mat_base: StandardMaterial3D
var _paper_tex: Texture2D

func _init(g) -> void:
	game = g; level = g.level

# ------------------------------------------------------------------ placement
func _outdoor_points(n: int, min_gap: float, avoid: Array) -> Array:
	var out: Array = []
	for i in 2500:
		if out.size() >= n: break
		var c := Vector2i(rng.randi_range(4, level.SIZE.x - 5), rng.randi_range(4, level.SIZE.y - 5))
		var p := level.pos_of(c)
		if not level.walkable(p) or not level.room_at(p).is_empty(): continue
		# open ground: the cells around must be walkable too
		var open := true
		for d in [Vector3(1.2, 0, 0), Vector3(-1.2, 0, 0), Vector3(0, 0, 1.2), Vector3(0, 0, -1.2)]:
			if not level.walkable(p + d): open = false; break
		if not open: continue
		var ok := true
		for q in out:
			if p.distance_to(q) < min_gap: ok = false; break
		if ok:
			for a in avoid:
				if p.distance_to(a[0]) < a[1]: ok = false; break
		if ok: out.append(p)
	return out

func _setup() -> void:
	_init_done = true
	rng.seed = 1969 + Campaign.current * 77
	var d: Dressing = level.dress
	if d:
		_snow = d._snow
		_rain = d._rain != null and not d._snow
	var avoid: Array = []
	for c in game.crew: avoid.append([c.position, 6.0])
	for dr in level.doors: avoid.append([dr.position, 2.0])
	if level.spawns.has("exfil"):
		var ex: Rect2 = level.spawns.exfil; avoid.append([Vector3(ex.get_center().x, 0, ex.get_center().y), 4.0])
	for p in _outdoor_points(3 if Campaign.current != 0 else 2, 12.0, avoid): _flock(p)
	if _rain:
		for p in _outdoor_points(9, 5.0, avoid): _puddle(p)
	if not _snow and Campaign.current != 7:
		for p in _outdoor_points(4, 10.0, avoid): _paper(p)
	_print_mat_base = StandardMaterial3D.new(); _print_mat_base.albedo_color = Color(0.32, 0.34, 0.42, 0.75)
	_print_mat_base.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; _print_mat_base.roughness = 0.9

# ------------------------------------------------------------------ pigeons
func _bird_mesh() -> Node3D:
	var n := Node3D.new()
	var grey := StandardMaterial3D.new(); grey.albedo_color = Color(0.48, 0.5, 0.58); grey.roughness = 0.8
	var dark := StandardMaterial3D.new(); dark.albedo_color = Color(0.25, 0.27, 0.33)
	var neck := StandardMaterial3D.new(); neck.albedo_color = Color(0.25, 0.42, 0.38); neck.metallic = 0.5; neck.roughness = 0.35
	var body := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.075; sm.height = 0.13; sm.radial_segments = 10; sm.rings = 6
	body.mesh = sm; body.material_override = grey; body.scale = Vector3(1, 0.85, 1.45); body.position.y = 0.09; n.add_child(body)
	var head := MeshInstance3D.new(); var hm := SphereMesh.new(); hm.radius = 0.04; hm.height = 0.08; hm.radial_segments = 8; hm.rings = 5
	head.mesh = hm; head.material_override = dark; head.position = Vector3(0, 0.16, 0.08); head.name = "head"; n.add_child(head)
	var nk := MeshInstance3D.new(); var nm := SphereMesh.new(); nm.radius = 0.045; nm.height = 0.07; nm.radial_segments = 8; nm.rings = 4
	nk.mesh = nm; nk.material_override = neck; nk.position = Vector3(0, 0.13, 0.06); n.add_child(nk)
	for s in [-1.0, 1.0]:
		var w := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.11, 0.012, 0.13); w.mesh = bm; w.material_override = dark
		w.position = Vector3(s * 0.06, 0.11, -0.01); w.name = "wl" if s < 0 else "wr"; n.add_child(w)
	var tail := MeshInstance3D.new(); var tb := BoxMesh.new(); tb.size = Vector3(0.06, 0.01, 0.08); tail.mesh = tb; tail.material_override = dark
	tail.position = Vector3(0, 0.09, -0.13); n.add_child(tail)
	return n

func _flock(c: Vector3) -> void:
	var f := {"center": c, "birds": [], "state": "ground", "t": 0.0}
	for i in rng.randi_range(5, 8):
		var b := _bird_mesh(); game.add_child(b)
		var home := level.nearest_walkable(c + Vector3(rng.randf_range(-1.3, 1.3), 0, rng.randf_range(-1.3, 1.3)))
		b.position = home; b.rotation.y = rng.randf() * TAU
		f.birds.append({"n": b, "home": home, "vel": Vector3.ZERO, "t": rng.randf() * 5.0, "peck": 0.0})
	flocks.append(f)

func _scare(f: Dictionary, by: Unit) -> void:
	f.state = "air"; f.t = 0.0
	Sfx.at("pigeons", f.center + Vector3(0, 0.5, 0), 2.0, 0.05)
	for b in f.birds:
		var away: Vector3 = b.n.position - (by.position if by else f.center); away.y = 0
		if away.length() < 0.05: away = Vector3(rng.randf() - 0.5, 0, rng.randf() - 0.5)
		b.vel = away.normalized() * rng.randf_range(3.0, 5.0) + Vector3(0, rng.randf_range(2.5, 4.0), 0)
	if by and by.team == "crew":
		var n := 0
		for e in game.enemies:
			if e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(f.center) < 10.0:
				e.investigate(f.center); n += 1
		if n > 0 and not _tip_pigeons:
			_tip_pigeons = true
			game.hud.say("", "The pigeons scattered and %d guard%s turned to look. Crouch to creep past a flock." % [n, "" if n == 1 else "s"], 3.5)

func _flocks_tick(dt: float) -> void:
	for f in flocks:
		f.t += dt
		if f.state == "ground":
			# who is close enough to spook them?
			var by: Unit = null
			for c in game.crew:
				if not c.alive() or c.has_meta("hiding"): continue
				var d: float = c.position.distance_to(f.center)
				var lim: float = 1.2 if c.crouched else (4.0 if c.run and c.moving() else 2.6)
				if d < lim + 1.0: by = c; break
			if by == null:
				for e in game.enemies:
					if e.alive() and e.moving() and e.position.distance_to(f.center) < 2.0: by = e; break
			if by: _scare(f, by)
			for b in f.birds:
				b.t -= dt
				if b.t <= 0.0:
					b.t = rng.randf_range(0.8, 3.0)
					if rng.randf() < 0.35:
						b.n.rotation.y += rng.randf_range(-1.2, 1.2)
						var hop: Vector3 = b.n.position + Vector3(sin(b.n.rotation.y), 0, cos(b.n.rotation.y)) * 0.18
						if level.walkable(hop) and hop.distance_to(b.home) < 1.6: b.n.position = hop
					else: b.peck = 0.5
				b.peck = max(0.0, b.peck - dt)
				var hd: Node3D = b.n.get_node("head")
				hd.position = Vector3(0, 0.16 - sin(b.peck * TAU * 2.0) * 0.06 * float(b.peck > 0.0), 0.08 + sin(b.peck * TAU * 2.0) * 0.03 * float(b.peck > 0.0))
		elif f.state == "air":
			for b in f.birds:
				b.vel.y = max(b.vel.y - dt * 0.6, 0.8)
				b.n.position += b.vel * dt
				b.n.rotation.y = atan2(b.vel.x, b.vel.z)
				var flap: float = sin(f.t * 38.0 + b.home.x) * 0.9
				b.n.get_node("wl").rotation.z = flap; b.n.get_node("wr").rotation.z = -flap
			if f.t > 3.5:
				for b in f.birds: b.n.visible = false
				f.state = "gone"; f.t = 0.0
		elif f.state == "gone" and f.t > 30.0:
			var clear := true
			for c in game.crew:
				if c.alive() and c.position.distance_to(f.center) < 6.0: clear = false
			if clear:
				f.state = "ground"
				for b in f.birds:
					b.n.visible = true; b.n.position = b.home; b.vel = Vector3.ZERO
					b.n.get_node("wl").rotation.z = 0.0; b.n.get_node("wr").rotation.z = 0.0

# ------------------------------------------------------------------ puddles
func _puddle(p: Vector3) -> void:
	var mi := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 1.0; cm.bottom_radius = 1.0; cm.height = 0.01; cm.radial_segments = 24
	mi.mesh = cm
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.05, 0.06, 0.09, 0.72); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.roughness = 0.04; m.metallic = 0.3; m.metallic_specular = 1.0
	mi.material_override = m
	var r := rng.randf_range(0.6, 1.0)
	mi.scale = Vector3(r * rng.randf_range(1.0, 1.7), 1, r); mi.rotation.y = rng.randf() * PI
	mi.position = p + Vector3(0, 0.045, 0); game.add_child(mi)
	puddles.append({"pos": p, "r": r * 1.1, "cd": 0.0, "node": mi})

func _puddles_tick(dt: float) -> void:
	for pd in puddles:
		pd.cd = max(0.0, pd.cd - dt)
		if pd.cd > 0.0: continue
		for c in game.crew:
			if not c.alive() or not c.moving() or c.position.distance_to(pd.pos) > pd.r: continue
			pd.cd = 1.6
			var loud: bool = c.run and not c.crouched
			Sfx.at("splash", pd.pos, -2.0 if loud else -16.0, 0.1)
			_ring(pd.pos, 7.0 if loud else 1.5, Color(0.7, 0.85, 1.0))
			if loud:
				for e in game.enemies:
					if e.active_enemy() and e.state != Unit.S.ALERT and e.position.distance_to(pd.pos) < 7.0: e.investigate(pd.pos)
			break

# ------------------------------------------------------------------ snow footprints
func _footprints_tick(dt: float) -> void:
	for c in game.crew:
		if not c.alive() or not c.moving() or c.swimming: continue
		if not level.room_at(c.position).is_empty(): continue
		if not _print_odo.has(c): _print_odo[c] = c.position; continue
		var last: Vector3 = _print_odo[c]
		if c.position.distance_to(last) < 0.62: continue
		_print_odo[c] = c.position
		var side: float = 1.0 if (prints.size() % 2) == 0 else -1.0
		var dir: Vector3 = c.position - last; dir.y = 0
		if dir.length() < 0.01: continue
		dir = dir.normalized()
		var right := Vector3(dir.z, 0, -dir.x)
		var mi := MeshInstance3D.new(); var qm := QuadMesh.new(); qm.size = Vector2(0.13, 0.27); qm.orientation = PlaneMesh.FACE_Y; mi.mesh = qm
		var m: StandardMaterial3D = _print_mat_base.duplicate(); mi.material_override = m
		mi.position = c.position + right * side * 0.11 + Vector3(0, 0.035, 0); mi.rotation.y = atan2(dir.x, dir.z)
		game.add_child(mi)
		prints.append({"node": mi, "mat": m, "pos": mi.position, "age": 0.0, "by": c, "dir": dir})
		if prints.size() > 160:
			var old = prints.pop_front(); old.node.queue_free()
	for pr in prints:
		pr.age += dt
		pr.mat.albedo_color.a = 0.75 * clamp(1.0 - (pr.age - 40.0) / 20.0, 0.0, 1.0)
	while prints.size() > 0 and prints[0].age > 60.0:
		var o = prints.pop_front(); o.node.queue_free()
	# guards notice fresh tracks in front of them and follow them
	if Engine.get_process_frames() % 12 != 0: return
	for e in game.enemies:
		if not e.active_enemy() or e.state in [Unit.S.ALERT, Unit.S.ALARM_RUN, Unit.S.SEARCH]: continue
		if e.get_meta("track_cd", 0.0) > game.time: continue
		var best = null; var bage := 1e9
		for pr in prints:
			if pr.age > 35.0: continue
			var to: Vector3 = pr.pos - e.position; to.y = 0
			var d := to.length()
			if d > 7.0 or d < 0.5: continue
			if rad_to_deg(e.forward().angle_to(to.normalized())) > 50.0: continue
			if pr.age < bage: bage = pr.age; best = pr
		if best == null: continue
		# follow the trail forward: the newest print within reach along it
		var target: Vector3 = best.pos
		for pr in prints:
			if pr.by == best.by and pr.age < best.age and pr.pos.distance_to(best.pos) < 12.0: target = pr.pos
		e.set_meta("track_cd", game.time + 12.0)
		game.msg_enemy(e, ["Tracks... fresh ones.", "Who's been walking out here?", "Footprints. Somebody's out here."].pick_random())
		e.investigate(target)
		if not _tip_prints:
			_tip_prints = true
			game.hud.say("", "A guard spotted your tracks in the snow and is following them. Use it: lead him into an ambush.", 4.0)

# ------------------------------------------------------------------ newspapers in the wind
func _paper_texture() -> Texture2D:
	if _paper_tex: return _paper_tex
	var img := Image.create(64, 80, false, Image.FORMAT_RGBA8); img.fill(Color(0.86, 0.84, 0.76))
	for y in range(6, 76, 5):
		for x in range(5, 59):
			if (x / 9 + y / 5) % 7 != 0: img.set_pixel(x, y, Color(0.35, 0.34, 0.32))
	for y in range(3, 12):
		for x in range(5, 59): img.set_pixel(x, y, Color(0.15, 0.15, 0.15))
	_paper_tex = ImageTexture.create_from_image(img)
	return _paper_tex

func _paper(p: Vector3) -> void:
	var mi := MeshInstance3D.new(); var qm := QuadMesh.new(); qm.size = Vector2(0.36, 0.45); mi.mesh = qm
	var m := StandardMaterial3D.new(); m.albedo_texture = _paper_texture(); m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.roughness = 0.95
	mi.material_override = m; mi.position = p + Vector3(0, 0.05, 0); game.add_child(mi)
	papers.append({"node": mi, "start": p, "t": rng.randf() * 10.0, "spd": rng.randf_range(0.6, 1.3), "gust": 0.0})

func _papers_tick(dt: float) -> void:
	for pp in papers:
		pp.t += dt
		var n: MeshInstance3D = pp.node
		var g: float = 0.5 + 0.5 * sin(pp.t * 0.45 + pp.spd * 3.0)      # gusts come and go
		var v: Vector3 = _wind * pp.spd * (0.3 + 1.7 * g * g)
		var next: Vector3 = n.position + v * dt
		if not level.walkable(Vector3(next.x, 0, next.z)) or next.distance_to(pp.start) > 22.0:
			next = pp.start + Vector3(0, 0.05, 0); pp.t = rng.randf() * 3.0
		n.position = next
		n.position.y = 0.05 + abs(sin(pp.t * 3.1)) * 0.35 * g * g
		n.rotation = Vector3(-PI / 2 + sin(pp.t * 4.0) * 0.9 * g, pp.t * 0.7, sin(pp.t * 2.3) * 0.6 * g)

# ------------------------------------------------------------------ noise rings
func _ring(p: Vector3, radius: float, col: Color) -> void:
	var mi := MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.96; tm.outer_radius = 1.0; tm.rings = 32; tm.ring_segments = 4
	mi.mesh = tm
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(col.r, col.g, col.b, 0.55)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.no_depth_test = false
	mi.material_override = m; mi.position = p + Vector3(0, 0.07, 0); mi.scale = Vector3(0.3, 0.02, 0.3)
	game.add_child(mi)
	var tw := mi.create_tween()
	tw.tween_property(mi, "scale", Vector3(radius, 0.02, radius), 0.55).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tw.parallel().tween_property(m, "albedo_color:a", 0.0, 0.6)
	tw.tween_callback(mi.queue_free)

func _rings_tick(dt: float) -> void:
	if game.view != "tactics": return
	for c in game.crew:
		if not c.alive() or not c.moving() or not c.run or c.crouched or c.disguised or c.swimming: continue
		var t: float = _ring_t.get(c, 0.0) - dt
		if t <= 0.0:
			t = 0.55
			_ring(c.position, 6.0 if game.cover_t <= 0.0 else 1.5, Color(1, 1, 1))
		_ring_t[c] = t

# ------------------------------------------------------------------ main
func tick(dt: float) -> void:
	if not _init_done:
		if game.started and game.crew.size() > 0: _setup()
		return
	_flocks_tick(dt)
	if _rain: _puddles_tick(dt)
	if _snow: _footprints_tick(dt)
	_papers_tick(dt)
	_rings_tick(dt)
