class_name Outfit
## Dresses a Quaternius mannequin in a Gemini outfit sheet (front | side facing right | back).
## The body is posed to match the drawing (arm angle measured from the art), every triangle picks the
## view it faces, and UVs are baked once per character key and cached. The result is an ordinary
## skinned mesh: all 86 animations play on it unchanged.

const FEMALE := ["ghost", "veil", "veil_uniform", "wren", "civ1"]
const PW := 512.0
const PH := 1024.0

static var _mesh_cache := {}
static var _mat_cache := {}
static var _lib: AnimationLibrary
static var _lib2: AnimationLibrary
static var _shader: Shader

static func anim_library() -> AnimationLibrary:
	if _lib == null:
		var m: Node = load("res://assets/chars/UAL1_Standard.glb").instantiate()
		var ap: AnimationPlayer = m.find_child("AnimationPlayer", true, false)
		_lib = ap.get_animation_library("")
		var m2: Node = load("res://assets/chars/UAL2_Standard.glb").instantiate()
		var ap2: AnimationPlayer = m2.find_child("AnimationPlayer", true, false)
		_lib2 = ap2.get_animation_library("")
		for n in _lib2.get_animation_list():
			if not _lib.has_animation(n):
				_lib.add_animation(n, _lib2.get_animation(n))
		# loop the locomotion and idles
		for n in _lib.get_animation_list():
			var a: Animation = _lib.get_animation(n)
			if n.begins_with("Idle") or n in ["Walk", "Walk_Formal", "Jog_Fwd", "Sprint", "Crouch_Fwd", "Crouch_Idle", "Pistol_Idle", "Push", "Sitting_Idle", "Walk_Carry", "Zombie_Walk_Fwd", "Swim_Fwd", "Swim_Idle", "Dance", "Idle_Talking", "Idle_FoldArms", "Idle_TalkingPhone"]:
				a.loop_mode = Animation.LOOP_LINEAR
		m.free(); m2.free()
	return _lib

static func shader() -> Shader:
	if _shader == null:
		_shader = Shader.new()
		_shader.code = """
shader_type spatial;
render_mode cull_disabled;
uniform sampler2D art : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 base : source_color = vec3(0.3);
uniform vec3 skin : source_color = vec3(0.45, 0.3, 0.2);
uniform vec3 pants : source_color = vec3(0.2);
uniform vec3 hair : source_color = vec3(0.06);
varying float leg;
varying vec3 hd;
void vertex() { leg = COLOR.r; hd = vec3(COLOR.g, COLOR.b, COLOR.a); }
uniform vec3 rim_color : source_color = vec3(0.55, 0.6, 0.75);
uniform float rim_amount = 0.25;
void fragment() {
	vec4 t = texture(art, UV);
	float a = UV.x < 0.0 ? 0.0 : smoothstep(0.35, 0.85, t.a);
	vec3 c = mix(base, t.rgb, a);
	// legs never wear the drawing's hands (they hang against the thighs in the art)
	if (leg > 0.5 && distance(t.rgb, skin) < 0.16) c = pants;
	if (UV.x < -2.5) {
		// sculpted head: hd.x = height in head 0 chin..1 crown, hd.y = side -1..1 (as 0..1), hd.z = facing front 0..1
		float h = hd.x; float sx = hd.y * 2.0 - 1.0; float fr = hd.z;
		c = skin * (0.92 + 0.08 * fr);
		float cap = step(0.66 - 0.28 * (1.0 - fr), h);
		cap = max(cap, smoothstep(0.42, 0.32, fr) * step(0.3, h));
		c = mix(c, hair, cap);
		if (fr > 0.6) {
			float eye = 1.0 - smoothstep(0.035, 0.06, length(vec2((abs(sx) - 0.33) * 0.9, h - 0.52)));
			float brow = (1.0 - smoothstep(0.012, 0.03, abs(h - 0.6))) * step(abs(abs(sx) - 0.33), 0.13);
			c = mix(c, vec3(0.03), max(eye, brow * 0.85) * (1.0 - cap));
			float mouth = (1.0 - smoothstep(0.01, 0.025, abs(h - 0.24))) * step(abs(sx), 0.2);
			c = mix(c, skin * 0.45, mouth * (1.0 - cap));
		}
		ALBEDO = c;
	} else {
		ALBEDO = UV.x < -1.5 ? skin : c;
	}
	ROUGHNESS = 0.82;
	SPECULAR = 0.25;
	// readability rim (Mimimi rule: characters pop against the night)
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	EMISSION = rim_color * f * rim_amount;
}
"""
	return _shader

## Build a dressed, animated character. Returns the root Node3D; its AnimationPlayer has the full library.
static func make(key: String) -> Node3D:
	var female := key in FEMALE
	var src := "res://assets/chars/Mannequin_F.glb" if female else "res://assets/chars/UAL1_Standard.glb"
	var root: Node3D = load(src).instantiate()
	var ap: AnimationPlayer = root.find_child("AnimationPlayer", true, false)
	var sk: Skeleton3D = root.find_child("Skeleton3D", true, false)
	if ap == null:
		ap = AnimationPlayer.new(); ap.name = "AnimationPlayer"; root.add_child(ap)
		ap.root_node = ap.get_path_to(root)
	if ap.has_animation_library(""):
		ap.remove_animation_library("")
	ap.add_animation_library("", anim_library())
	var mi: MeshInstance3D = root.find_child("Mannequin", true, false)
	if mi == null:
		for n in root.find_children("*", "MeshInstance3D", true, false):
			mi = n; break
	var ck := key + ("_f" if female else "_m")
	if not _mesh_cache.has(ck):
		_mesh_cache[ck] = _bake(key, mi, sk)
	mi.mesh = _mesh_cache[ck]
	if not _mat_cache.has(key):
		var m := ShaderMaterial.new(); m.shader = shader()
		var tex: Texture2D = load("res://assets/outfits/%s.png" % key)
		m.set_shader_parameter("art", tex)
		m.set_shader_parameter("base", _base_color(key))
		var sk_c: Array = _meta(key).get("skin", [0.45, 0.3, 0.2])
		m.set_shader_parameter("skin", Color(sk_c[0], sk_c[1], sk_c[2]))
		var pc: Array = _meta(key).get("pants", [0.2, 0.2, 0.2])
		m.set_shader_parameter("pants", Color(pc[0], pc[1], pc[2]))
		_mat_cache[key] = m
	for s in mi.mesh.get_surface_count():
		mi.set_surface_override_material(s, _mat_cache[key])
	sk.reset_bone_poses()
	return root

static func _base_color(key: String) -> Color:
	var img: Image = load("res://assets/outfits/%s.png" % key).get_image()
	img.decompress()
	# average of the torso on the front panel
	var r := 0.0; var g := 0.0; var b := 0.0; var n := 0
	for y in range(420, 600, 6):
		for x in range(200, 312, 6):
			var c := img.get_pixel(x, y)
			if c.a > 0.5:
				r += c.r; g += c.g; b += c.b; n += 1
	return Color(r / max(n, 1), g / max(n, 1), b / max(n, 1)) * 0.85

static func _hair_color(key: String) -> Color:
	var img: Image = load("res://assets/outfits/%s.png" % key).get_image()
	img.decompress()
	var pan: Dictionary = (_meta(key)["panels"] as Array)[0]
	var cx := int(pan["cx"]); var top := int(pan["top"])
	var r := 0.0; var g := 0.0; var b := 0.0; var n := 0
	for y in range(top + 4, top + 22, 2):
		for x in range(cx - 14, cx + 15, 3):
			var c := img.get_pixel(clampi(x, 0, img.get_width() - 1), clampi(y, 0, img.get_height() - 1))
			if c.a > 0.5:
				r += c.r; g += c.g; b += c.b; n += 1
	if n == 0: return Color(0.06, 0.05, 0.05)
	return Color(r / n, g / n, b / n)

static func _meta(key: String) -> Dictionary:
	var f := FileAccess.open("res://assets/outfits/%s.json" % key, FileAccess.READ)
	return JSON.parse_string(f.get_as_text())

## Pose the arms to the drawing's angle, then project the three views onto the skinned (posed) body.
static func _bake(key: String, mi: MeshInstance3D, sk: Skeleton3D) -> ArrayMesh:
	var meta := _meta(key)
	var P: Array = meta["panels"]
	sk.reset_bone_poses()
	var neck_i := sk.find_bone("neck_01")
	var head_i := sk.find_bone("Head")
	var rot := {}
	var g0 := _globals(sk, rot)
	var neck_y := ((g0[neck_i] as Transform3D).origin.y + (g0[head_i] as Transform3D).origin.y) * 0.5
	# art scale from the front panel: pixels per metre, feet -> neck
	var k := (float(P[0]["bot"]) - float(P[0]["neck"])) / neck_y
	# arm angle
	var ang := 0.32
	var spans: Array = meta.get("armSpan", [])
	if spans.size() > 0:
		var sh := (g0[sk.find_bone("upperarm_l")] as Transform3D).origin
		var acc := 0.0
		for s in spans:
			var ax: float = float(s[0]) / k
			var y: float = float(s[1]) * neck_y
			acc += atan2(max(ax - abs(sh.x), 0.0), sh.y - y)
		ang = clamp(acc / spans.size(), 0.12, 0.7)
	for side in ["l", "r"]:
		_aim_arm(sk, side, ang, rot)
	var G := _globals(sk, rot)
	# skin matrices for the posed body
	var skin: Skin = mi.skin
	var mats := []
	for i in skin.get_bind_count():
		var bi := skin.get_bind_bone(i)
		if bi < 0: bi = sk.find_bone(skin.get_bind_name(i))
		mats.append((G[bi] as Transform3D) * skin.get_bind_pose(i))
	var src: ArrayMesh = mi.mesh
	var out := ArrayMesh.new()
	for s in src.get_surface_count():
		var A := src.surface_get_arrays(s)
		var fmt := src.surface_get_format(s)
		var nb := 8 if (fmt & Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS) else 4
		var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]
		var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL]
		var B: PackedInt32Array = A[Mesh.ARRAY_BONES]
		var W: PackedFloat32Array = A[Mesh.ARRAY_WEIGHTS]
		var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]
		var T: PackedFloat32Array = A[Mesh.ARRAY_TANGENT] if A[Mesh.ARRAY_TANGENT] != null else PackedFloat32Array()
		# posed positions
		var PV := PackedVector3Array(); PV.resize(V.size())
		for v in V.size():
			var p := Vector3.ZERO
			for j in nb:
				var w := W[v * nb + j]
				if w > 0.0:
					p += (mats[B[v * nb + j]] as Transform3D) * V[v] * w
			PV[v] = p
		# body half-width of the posed mesh per height (arms and hands excluded) for each view axis
		var bins := 120
		var arm := {}
		for i in skin.get_bind_count():
			var nm := skin.get_bind_name(i)
			if nm == "": nm = sk.get_bone_name(skin.get_bind_bone(i))
			if nm.contains("arm") or nm.contains("hand") or nm.contains("thumb") or nm.contains("index") or nm.contains("middle") or nm.contains("ring") or nm.contains("pinky"):
				arm[i] = true
		var mwx := PackedFloat32Array(); mwx.resize(bins); var mwz := PackedFloat32Array(); mwz.resize(bins)
		var top_y := neck_y / 0.86
		var is_arm := PackedByteArray(); is_arm.resize(V.size())
		var is_leg := PackedByteArray(); is_leg.resize(V.size())
		var head_top := 0.0
		for v in V.size(): head_top = max(head_top, PV[v].y)
		var chin_y := neck_y + (head_top - neck_y) * 0.12
		var head_w := 0.001
		for v in V.size():
			if PV[v].y > chin_y + (head_top - chin_y) * 0.4: head_w = max(head_w, abs(PV[v].x))
		for v in V.size():
			var best := 0; var bw := -1.0
			for j in nb:
				if W[v * nb + j] > bw: bw = W[v * nb + j]; best = B[v * nb + j]
			if arm.has(best):
				var bn := skin.get_bind_name(best)
				if bn == "": bn = sk.get_bone_name(skin.get_bind_bone(best))
				is_arm[v] = 2 if (bn.contains("hand") or bn.contains("thumb") or bn.contains("index") or bn.contains("middle") or bn.contains("ring") or bn.contains("pinky")) else 1
				continue
			var bnm := skin.get_bind_name(best)
			if bnm == "": bnm = sk.get_bone_name(skin.get_bind_bone(best))
			if bnm.contains("thigh") or bnm.contains("calf"): is_leg[v] = 1
			var bi2 := clampi(int(PV[v].y / top_y * bins), 0, bins - 1)
			mwx[bi2] = max(mwx[bi2], abs(PV[v].x)); mwz[bi2] = max(mwz[bi2], abs(PV[v].z - 0.0))
		# non-indexed copy with per-triangle view choice
		var oC := PackedColorArray(); oC.resize(I.size())
		var oV := PackedVector3Array(); var oN := PackedVector3Array(); var oB := PackedInt32Array(); var oW := PackedFloat32Array(); var oU := PackedVector2Array()
		var n_idx := I.size()
		oV.resize(n_idx); oN.resize(n_idx); oU.resize(n_idx); oB.resize(n_idx * nb); oW.resize(n_idx * nb)
		for t in range(0, n_idx, 3):
			var a := PV[I[t]]; var b := PV[I[t + 1]]; var c := PV[I[t + 2]]
			var fn := (b - a).cross(c - a).normalized()
			var view := 0
			if abs(fn.x) > abs(fn.z) * 0.75: view = 1
			elif fn.z < 0.0: view = 2
			for q in 3:
				var vi := I[t + q]
				var p := PV[vi]
				var hx := p.x
				if view == 1: hx = p.z
				elif view == 2: hx = -p.x
				var pan: Dictionary = P[view]
				var kk := (float(pan["bot"]) - float(pan["neck"])) / neck_y
				var sc := 1.0
				if is_arm[vi] == 0:
					var hwa: Array = pan["hw"]
					var row := clampi(int(float(pan["bot"]) - p.y * kk), 0, hwa.size() - 1)
					var bi3 := clampi(int(p.y / top_y * bins), 0, bins - 1)
					var mw: float = (mwz[bi3] if view == 1 else mwx[bi3]) * kk
					if mw > 4.0 and float(hwa[row]) > 2.0:
						sc = clamp(float(hwa[row]) / mw, 0.6, 1.25)
				var px := float(pan["cx"]) + hx * kk * sc
				var py := float(pan["bot"]) - p.y * kk
				var u := (view * PW + px) / (PW * 3.0)
				var vv := py / PH
				if px < 2.0 or px > PW - 2.0: u = -1.0
				if is_arm[vi] == 2: u = -2.0
				oU[t + q] = Vector2(u, vv)
				var head := is_arm[vi] == 0 and p.y > chin_y
				oV[t + q] = V[vi]; oN[t + q] = N[vi]
				oC[t + q] = Color(1, 0, 0, 0) if is_leg[vi] == 1 else Color(0, 0, 0, 0)
				if head:
					oU[t + q] = Vector2(-3.0, vv)
					var hn := clampf((p.y - chin_y) / max(head_top - chin_y, 0.01), 0.0, 1.0)
					oC[t + q] = Color(0, hn, clampf(p.x / head_w * 0.5 + 0.5, 0.0, 1.0), clampf(N[vi].z * 0.5 + 0.5, 0.0, 1.0))
				for j in nb:
					oB[(t + q) * nb + j] = B[vi * nb + j]; oW[(t + q) * nb + j] = W[vi * nb + j]
		var arr := []; arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = oV; arr[Mesh.ARRAY_NORMAL] = oN; arr[Mesh.ARRAY_TEX_UV] = oU
		arr[Mesh.ARRAY_COLOR] = oC
		arr[Mesh.ARRAY_BONES] = oB; arr[Mesh.ARRAY_WEIGHTS] = oW
		out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr, [], {}, fmt & Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS)
	sk.reset_bone_poses()
	return out

## Rotate an upper arm so it hangs `ang` radians out from straight down (in the frontal plane), forearm straight.
## Forward kinematics on our own (the skeleton does not refresh poses outside the running scene tree).
static func _globals(sk: Skeleton3D, rot: Dictionary) -> Array:
	var g := []; g.resize(sk.get_bone_count())
	var done := {}
	for i in sk.get_bone_count():
		_g_of(sk, i, rot, g, done)
	return g

static func _g_of(sk: Skeleton3D, i: int, rot: Dictionary, g: Array, done: Dictionary) -> Transform3D:
	if done.has(i): return g[i]
	var local := sk.get_bone_pose(i)
	if rot.has(i):
		local = Transform3D(Basis(rot[i]).scaled(sk.get_bone_pose_scale(i)), sk.get_bone_pose_position(i))
	var p := sk.get_bone_parent(i)
	var t := local if p < 0 else _g_of(sk, p, rot, g, done) * local
	g[i] = t; done[i] = true
	return t

## Rotate an upper arm so it hangs `ang` radians out from straight down (frontal plane), forearm and hand straight.
static func _aim_arm(sk: Skeleton3D, side: String, ang: float, rot: Dictionary) -> void:
	var chain := [sk.find_bone("upperarm_" + side), sk.find_bone("lowerarm_" + side), sk.find_bone("hand_" + side), sk.find_bone("middle_01_" + side)]
	var g := _globals(sk, rot)
	var sx := 1.0 if (g[chain[0]] as Transform3D).origin.x > 0.0 else -1.0
	var target := Vector3(sx * sin(ang), -cos(ang), 0.0).normalized()
	for k in 3:
		g = _globals(sk, rot)
		var bi: int = chain[k]; var ci: int = chain[k + 1]
		var gb: Transform3D = g[bi]
		var d := ((g[ci] as Transform3D).origin - gb.origin).normalized()
		var q := Quaternion(d, target)
		var new_basis := Basis(q) * gb.basis
		var pg: Transform3D = g[sk.get_bone_parent(bi)]
		rot[bi] = (pg.basis.inverse() * new_basis).get_rotation_quaternion()
