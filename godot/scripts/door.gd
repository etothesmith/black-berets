class_name Door
extends Node3D
## A door in a wall opening. Closed doors block movement and sight; they can be locked, picked, kicked or blown.

signal changed(door)

var level: Level
var axis := "x"                 # wall runs along x (door faces +/-z) or along z
var locked := false
var is_open := false
var broken := false
var door_name := ""
var panel: Node3D
var hinge: Node3D
var body: StaticBody3D
var _target_angle := 0.0
var _cells: Array = []

func setup(lv: Level, pos: Vector3, ax: String, lock: bool, nm: String, mat: Material, trim: Material) -> void:
	level = lv; axis = ax; locked = lock; door_name = nm; position = pos
	if axis == "z": rotation.y = PI / 2
	hinge = Node3D.new(); hinge.position = Vector3(-0.48, 0, 0); add_child(hinge)
	panel = Node3D.new(); hinge.add_child(panel)
	var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.94, 2.15, 0.06)
	mi.mesh = bm; mi.material_override = mat; mi.position = Vector3(0.48, 1.075, 0); panel.add_child(mi)
	var knob := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.04; sm.height = 0.08; knob.mesh = sm
	var km := StandardMaterial3D.new(); km.albedo_color = Color(0.8, 0.7, 0.4); km.metallic = 0.9; km.roughness = 0.3
	knob.material_override = km; knob.position = Vector3(0.85, 1.0, 0.06); panel.add_child(knob)
	var k2 := knob.duplicate(); k2.position.z = -0.06; panel.add_child(k2)
	# frame
	for sx in [-0.52, 0.52]:
		var f := MeshInstance3D.new(); var fb := BoxMesh.new(); fb.size = Vector3(0.06, 2.2, 0.24); f.mesh = fb; f.material_override = trim
		f.position = Vector3(sx, 1.1, 0); add_child(f)
	body = StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := BoxShape3D.new(); sh.size = Vector3(0.94, 2.15, 0.08)
	cs.shape = sh; cs.position = Vector3(0.48, 1.075, 0); body.add_child(cs); panel.add_child(body)
	body.set_meta("door", self)
	# grid cells under the door
	# (both sides of the wall line: a wall on a cell boundary blocks the row on each side)
	for off in [-0.12, 0.0, 0.12]:
		var a := global_position_from(Vector3(-0.5, 0, off)); var b := global_position_from(Vector3(0.5, 0, off))
		for t in [0.1, 0.3, 0.5, 0.7, 0.9]:
			var p: Vector3 = a.lerp(b, t)
			var c := level.cell_of(p)
			if not _cells.has(c): _cells.append(c)
	_apply_grid()

func global_position_from(local: Vector3) -> Vector3:
	return position + (Basis(Vector3.UP, rotation.y) * local)

func _apply_grid() -> void:
	# unlocked doors are passable (whoever walks through opens them); locked ones seal the opening
	var solid := locked and not broken
	for c in _cells:
		if level.grid.is_in_boundsv(c): level.grid.set_point_solid(c, solid)

func _process(dt: float) -> void:
	var cur := hinge.rotation.y
	hinge.rotation.y = lerp_angle(cur, _target_angle, 1.0 - exp(-dt * 9.0))

## Normal of the door's two faces (world): side +1 and side -1
func normal() -> Vector3:
	return Basis(Vector3.UP, rotation.y) * Vector3(0, 0, 1)

func side_of(p: Vector3) -> float:
	return sign((p - position).dot(normal())) if (p - position).dot(normal()) != 0.0 else 1.0

## Stack points on the given side: two left of the frame, two right, hugging the wall.
func stack_points(side: float) -> Array:
	var n := normal() * side
	var t := Basis(Vector3.UP, rotation.y) * Vector3(1, 0, 0)
	return [position + n * 0.75 - t * 1.05, position + n * 0.75 + t * 1.05, position + n * 0.95 - t * 1.75, position + n * 0.95 + t * 1.75]

func entry_point(side: float, depth := 1.4) -> Vector3:
	return position - normal() * side * depth

func open(from_side := 1.0) -> bool:
	if broken or is_open: return true
	if locked: return false
	is_open = true
	_target_angle = -PI * 0.55 * from_side
	Sfx.at("door_open", position + Vector3(0, 1.0, 0), -5.0)
	body.collision_layer = 0
	_apply_grid(); changed.emit(self)
	return true

func close() -> void:
	if broken or not is_open: return
	is_open = false; _target_angle = 0.0; body.collision_layer = 1
	Sfx.at("door_close", position + Vector3(0, 1.0, 0), -5.0)
	_apply_grid(); changed.emit(self)

func unlock() -> void:
	locked = false
	_apply_grid()

func breach(side := 1.0) -> void:
	# blown off its hinges
	broken = true; locked = false; is_open = true
	body.collision_layer = 0
	var tw := create_tween()
	tw.tween_property(panel, "rotation", Vector3(-PI / 2.2, randf_range(-0.4, 0.4), 0.2), 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(panel, "position", Vector3(0, 0.05, -side * 1.3), 0.35)
	_apply_grid(); changed.emit(self)
