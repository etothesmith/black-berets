class_name Outfit
## Dresses a Quaternius mannequin in a Gemini outfit sheet (front | side facing right | back).
## The body is posed to match the drawing (arm angle measured from the art), every triangle picks the
## view it faces, and UVs are baked once per character key and cached. The result is an ordinary
## skinned mesh: all 86 animations play on it unchanged.

const FEMALE := ["ghost", "veil", "veil_uniform", "wren", "civ1", "overlord"]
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
			# bone lengths come from each body, not from the mannequin the clips were made on
			for t in range(a.get_track_count() - 1, -1, -1):
				if a.track_get_type(t) == Animation.TYPE_POSITION_3D:
					var bn := str(a.track_get_path(t)).get_slice(":", 1)
					if bn != "root" and bn != "pelvis":
						a.remove_track(t)
		m.free(); m2.free()
	return _lib

## Per-character finishing: hair colour, headwear, beard, height (the bodies are 1.69 m at scale 1).
const LOOK := {
	"hawk": {"skin": Color(0.36, 0.22, 0.14), "hair": Color(0.03, 0.025, 0.02), "hat": "beret", "hc": Color(0.04, 0.04, 0.045), "h": 1.09},
	"ghost": {"skin": Color(0.45, 0.28, 0.17), "hair": Color(0.04, 0.03, 0.025), "hat": "afro_beret", "hc": Color(0.04, 0.04, 0.045), "h": 1.02},
	"sparks": {"skin": Color(0.25, 0.15, 0.09), "hair": Color(0.03, 0.025, 0.02), "hat": "watch", "hc": Color(0.16, 0.16, 0.17), "beard": true, "h": 1.07},
	"drift": {"fit": "tight", "skin": Color(0.22, 0.13, 0.08), "hair": Color(0.03, 0.025, 0.02), "hat": "", "h": 1.05},
	"veil": {"skin": Color(0.6, 0.4, 0.26), "coat": Color(0.62, 0.45, 0.28), "cl": 0.42, "hair": Color(0.04, 0.03, 0.025), "hat": "wrap", "hc": Color(0.78, 0.55, 0.16), "h": 1.04},
	"overlord": {"skin": Color(0.38, 0.23, 0.15), "hair": Color(0.06, 0.05, 0.045), "hat": "beret", "hc": Color(0.04, 0.04, 0.045), "h": 1.03},
	"wren": {"skin": Color(0.42, 0.26, 0.16), "coat": Color(0.9, 0.9, 0.88), "cl": 0.45, "hair": Color(0.05, 0.035, 0.025), "hat": "bun", "h": 0.99},
	"guard": {"skin": Color(0.8, 0.6, 0.47), "hair": Color(0.25, 0.17, 0.1), "hat": "field", "hc": Color(0.22, 0.24, 0.19), "h": 1.06},
	"officer": {"skin": Color(0.76, 0.56, 0.44), "hair": Color(0.25, 0.17, 0.1), "hat": "peaked", "hc": Color(0.08, 0.1, 0.17), "h": 1.06},
	"police": {"skin": Color(0.82, 0.62, 0.49), "hair": Color(0.25, 0.17, 0.1), "hat": "peaked", "hc": Color(0.07, 0.09, 0.16), "h": 1.06},
	"veil_uniform": {"skin": Color(0.6, 0.4, 0.26), "hair": Color(0.04, 0.03, 0.025), "hat": "field", "hc": Color(0.22, 0.24, 0.19), "h": 1.04},
	"general": {"skin": Color(0.78, 0.57, 0.46), "coat": Color(0.6, 0.5, 0.36), "cl": 0.42, "hair": Color(0.55, 0.55, 0.55), "hat": "fedora", "hc": Color(0.36, 0.31, 0.25), "h": 1.06},
	"scientist": {"skin": Color(0.83, 0.64, 0.53), "coat": Color(0.26, 0.17, 0.11), "cl": 0.45, "hair": Color(0.3, 0.2, 0.12), "hat": "fedora", "hc": Color(0.26, 0.17, 0.1), "h": 1.05},
	"civ1": {"skin": Color(0.27, 0.16, 0.1), "coat": Color(0.42, 0.08, 0.12), "cl": 0.36, "hair": Color(0.6, 0.6, 0.6), "hat": "church", "hc": Color(0.88, 0.82, 0.66), "h": 0.98},
	"civ2": {"skin": Color(0.28, 0.17, 0.1), "hair": Color(0.03, 0.025, 0.02), "hat": "afro_short", "h": 1.05},
	"civ3": {"skin": Color(0.38, 0.24, 0.15), "hair": Color(0.36, 0.35, 0.34), "hat": "flat", "hc": Color(0.4, 0.4, 0.42), "h": 1.04},
}
static var _headinfo := {}
static var _bodyinfo := {}

static func shader() -> Shader:
	if _shader == null:
		_shader = Shader.new()
		_shader.code = """
shader_type spatial;
const bool DBG = false;
render_mode cull_disabled;
uniform sampler2D art : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 base : source_color = vec3(0.3);
uniform vec3 skin : source_color = vec3(0.45, 0.3, 0.2);
uniform vec3 pants : source_color = vec3(0.2);
uniform vec3 hair : source_color = vec3(0.06);
uniform bool sculpted = false;
uniform bool beard = false;
uniform vec3 shoe : source_color = vec3(0.07, 0.055, 0.045);
varying float leg;
varying vec3 hd;
void vertex() { leg = COLOR.r; hd = vec3(COLOR.g, COLOR.b, COLOR.a); }
uniform vec3 rim_color : source_color = vec3(0.55, 0.6, 0.75);
uniform float rim_amount = 0.25;
void fragment() {
	vec4 t = texture(art, UV);
	// transparent parts of the drawing hold the nearest cloth colour (bled in the PNGs), so use it as is
	float a = UV.x < 0.0 ? 0.0 : 1.0;
	vec3 c = mix(base, t.rgb, a);
	// legs never wear the drawing's hands (they hang against the thighs in the art)
	if (leg > 0.5) {
		// skin reads as red over green and blue; trousers (olive, grey, denim, brown cloth) do not
		float redness = (t.r - max(t.g, t.b)) / max(t.r, 0.02);
		float skinlike = smoothstep(0.18, 0.32, redness) * smoothstep(0.08, 0.16, t.r - t.b);
		float lp = max(dot(pants, vec3(0.3, 0.59, 0.11)), 0.02);
		vec3 cloth = pants * clamp(dot(t.rgb, vec3(0.3, 0.59, 0.11)) / lp, 0.75, 1.15);
		c = mix(c, cloth, max(skinlike, step(0.2, distance(t.rgb, pants)) * 0.85));
	}
	if (UV.x < -3.5) {
		ALBEDO = shoe; ROUGHNESS = 0.45;
	} else if (UV.x < -2.5) {
		// sculpted head: hd.x = height in head 0 chin..1 crown, hd.y = side -1..1 (as 0..1), hd.z = facing front 0..1
		float h = hd.x; float sx = hd.y * 2.0 - 1.0; float fr = hd.z;
		c = skin * (0.92 + 0.08 * fr);
		float line = sculpted ? 0.74 - 0.34 * (1.0 - fr) : 0.66 - 0.28 * (1.0 - fr);
		float cap = smoothstep(line - 0.02, line + 0.02, h);
		cap = max(cap, smoothstep(0.42, 0.32, fr) * smoothstep(0.3, 0.36, h));
		c = mix(c, hair, cap);
		if (sculpted && beard) {
			float bd = smoothstep(0.42, 0.36, h) * smoothstep(0.15, 0.3, fr);
			float lips = (1.0 - smoothstep(0.03, 0.05, abs(h - 0.27))) * (1.0 - smoothstep(0.17, 0.24, abs(sx))) * step(0.85, fr);
			c = mix(c, hair * 1.3, bd * (1.0 - lips) * 0.9);
		}
		if (!sculpted && fr > 0.6) {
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
	if (DBG) { ALBEDO = UV.x >= 0.0 ? (t.a < 0.5 ? vec3(1,0,1) : (UV.x < 0.333 ? vec3(0.5) : (UV.x < 0.667 ? vec3(1,1,0) : vec3(0,1,1)))) : (UV.x > -1.5 ? vec3(1,0,0) : (UV.x > -2.5 ? vec3(0,1,0) : (UV.x > -3.5 ? vec3(0,0,1) : vec3(1,1,0)))); }
	SPECULAR = 0.25;
	// anyone right up against the lens dissolves (ordered dither, no sorting problems)
	float camd = length(VERTEX);
	if (camd < 1.3) {
		ivec2 q = ivec2(FRAGCOORD.xy) % 4;
		int idx = q.x + q.y * 4;
		float th = float((idx * 11) % 16) / 16.0 + 0.03;
		if (smoothstep(0.45, 1.3, camd) < th) discard;
	}
	// readability rim (Mimimi rule: characters pop against the night)
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	vec3 rim = rim_color * f * rim_amount;
	// skin: the night fill light is flat, so give faces and hands their own form —
	// light from above and from the viewer, darker under the chin and round the sides,
	// and warm (blood under the skin) where the blue light would turn pale skin lavender
	if (UV.x < -1.5 && UV.x > -3.5) {
		vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
		float top = smoothstep(-0.7, 0.75, wn.y);
		float facing = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
		float form = mix(0.66, 1.0, top) * mix(0.8, 1.0, facing);
		ALBEDO *= form;
		float lum = dot(skin, vec3(0.3, 0.59, 0.11));
		ALBEDO = mix(ALBEDO, ALBEDO * vec3(1.03, 0.97, 0.93), smoothstep(0.35, 0.65, lum));
		EMISSION = ALBEDO * vec3(0.11, 0.06, 0.04) * form + rim * vec3(1.0, 0.82, 0.7) * 0.6;
	} else {
		EMISSION = rim;
	}
}
"""
	return _shader

## Build a dressed, animated character. Returns the root Node3D; its AnimationPlayer has the full library.
static func make(key: String) -> Node3D:
	var female := key in FEMALE
	var src := "res://assets/chars/Mannequin_F.glb" if female else "res://assets/chars/UAL1_Standard.glb"
	var real := ResourceLoader.exists("res://assets/chars/mh_%s.glb" % key)
	if real: src = "res://assets/chars/mh_%s.glb" % key
	var root: Node3D = load(src).instantiate()
	var ap: AnimationPlayer = root.find_child("AnimationPlayer", true, false)
	var sk: Skeleton3D = root.find_child("Skeleton3D", true, false)
	if ap == null:
		ap = AnimationPlayer.new(); ap.name = "AnimationPlayer"; root.add_child(ap)
		ap.root_node = ap.get_path_to(root)
	if ap.has_animation_library(""):
		ap.remove_animation_library("")
	ap.add_animation_library("", anim_library())
	var mi: MeshInstance3D = root.find_child("Body", true, false) if real else root.find_child("Mannequin", true, false)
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
		m.set_shader_parameter("sculpted", real)
		if real and LOOK.has(key):
			m.set_shader_parameter("beard", LOOK[key].get("beard", false))
		m.set_shader_parameter("art", tex)
		m.set_shader_parameter("base", _base_color(key))
		var sk_c: Array = _meta(key).get("skin", [0.45, 0.3, 0.2])
		m.set_shader_parameter("skin", LOOK[key]["skin"] if (real and LOOK.has(key)) else Color(sk_c[0], sk_c[1], sk_c[2]))
		var pc: Array = _meta(key).get("pants", [0.2, 0.2, 0.2])
		m.set_shader_parameter("pants", Color(pc[0], pc[1], pc[2]))
		m.set_shader_parameter("hair", LOOK[key]["hair"] if (real and LOOK.has(key)) else _hair_color(key))
		_mat_cache[key] = m
	for s in mi.mesh.get_surface_count():
		mi.set_surface_override_material(s, _mat_cache[key])
	sk.reset_bone_poses()
	if real and LOOK.has(key):
		_headwear(key, ck, sk)
		_coat(key, sk)
		root.scale = Vector3.ONE * float(LOOK[key].get("h", 1.0))
	return root

static func _hmat(c: Color, rough := 0.85) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough
	m.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_DITHER; m.distance_fade_min_distance = 0.45; m.distance_fade_max_distance = 1.3
	m.rim_enabled = true; m.rim = 0.25
	return m

static func _part(parent: Node3D, mesh: Mesh, mat: Material, pos: Vector3, scl := Vector3.ONE, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = mat
	mi.position = pos; mi.scale = scl; mi.rotation = rot; parent.add_child(mi)
	return mi

static func _sph(r: float, hemi := false) -> SphereMesh:
	var m := SphereMesh.new(); m.radius = r; m.height = r * (1.0 if hemi else 2.0); m.is_hemisphere = hemi
	m.radial_segments = 20; m.rings = 10
	return m

static func _cyl(rt: float, rb: float, h: float) -> CylinderMesh:
	var m := CylinderMesh.new(); m.top_radius = rt; m.bottom_radius = rb; m.height = h; m.radial_segments = 22
	return m

## A long coat's skirt: a flared open tube from the waist, riding the pelvis.
static func _coat(key: String, sk: Skeleton3D) -> void:
	var L: Dictionary = LOOK[key]
	if not L.has("coat") or not _bodyinfo.has(key): return
	var bi: Dictionary = _bodyinfo[key]
	var g := _globals(sk, {})
	var bones := ["pelvis", "thigh_l", "thigh_r", "calf_l", "calf_r"]
	var bidx := []
	for b in bones: bidx.append(sk.find_bone(b))
	var pc: Vector3 = (g[bidx[0]] as Transform3D).origin
	var top := pc.y + 0.16; var bot: float = L.cl
	var knee_l: float = (g[bidx[3]] as Transform3D).origin.y
	var rx: float = bi.hw + 0.014; var rz: float = bi.hd + 0.024
	var rows := 9; var cols := 28
	var V := PackedVector3Array(); var N := PackedVector3Array(); var UV := PackedVector2Array(); var CC := PackedColorArray()
	var B := PackedInt32Array(); var W := PackedFloat32Array(); var I := PackedInt32Array()
	for r in rows + 1:
		var t := float(r) / rows                      # 0 = waist, 1 = hem
		var y: float = lerp(top, bot, t)
		var flare := 1.0 + 0.4 * t * t
		for c in cols + 1:
			var a := TAU * float(c) / cols
			var sx := sin(a); var cz := cos(a)
			var p := Vector3(pc.x + sx * rx * flare, y, pc.z + cz * rz * flare * (1.0 + 0.12 * t * abs(cz)))
			# soft vertical folds that deepen toward the hem, shaded through the normals
			var fold := sin(a * 7.0) * 0.35 * t
			var n := Vector3(sx, -0.12 * t, cz).rotated(Vector3.UP, fold).normalized()
			p += Vector3(sx, 0, cz) * sin(a * 7.0) * 0.012 * t
			V.append(p); N.append(n); UV.append(Vector2(float(c) / cols, t))
			var shade := 1.0 - 0.18 * t - 0.08 * (0.5 + 0.5 * sin(a * 7.0)) * t
			CC.append(Color(shade, shade, shade))
			# skin: hips at the waist, then the thigh on that side (front/back split both ways)
			var side := clampf(sx * 1.6, -1.0, 1.0)   # +1 = character's left
			var leg = smoothstep(0.05, 0.9, t) * (0.6 + 0.25 * max(0.0, cz))
			var below := smoothstep(0.85, 1.0, t) * float(y < knee_l + 0.05)
			var wl = leg * (0.5 + 0.5 * side) * (1.0 - below); var wr = leg * (0.5 - 0.5 * side) * (1.0 - below)
			var cl = leg * (0.5 + 0.5 * side) * below; var cr = leg * (0.5 - 0.5 * side) * below
			var wp = 1.0 - leg
			# the four strongest of five, normalised
			var pairs := [[0, wp], [1, wl], [2, wr], [3, cl], [4, cr]]
			pairs.sort_custom(func(x, y2): return x[1] > y2[1])
			var tot := 0.0
			for k in 4: tot += pairs[k][1]
			for k in 4:
				B.append(pairs[k][0]); W.append(pairs[k][1] / max(tot, 0.0001))
	for r in rows:
		for c in cols:
			var a0 := r * (cols + 1) + c; var a1 := a0 + 1; var b0 := a0 + cols + 1; var b1 := b0 + 1
			I.append_array([a0, b0, a1, a1, b0, b1])
	var arr := []; arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = V; arr[Mesh.ARRAY_NORMAL] = N; arr[Mesh.ARRAY_TEX_UV] = UV; arr[Mesh.ARRAY_COLOR] = CC
	arr[Mesh.ARRAY_BONES] = B; arr[Mesh.ARRAY_WEIGHTS] = W; arr[Mesh.ARRAY_INDEX] = I
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	var skin := Skin.new()
	for k in bones.size():
		skin.add_named_bind(bones[k], (g[bidx[k]] as Transform3D).affine_inverse())
	var mi := MeshInstance3D.new(); mi.mesh = am; mi.skin = skin; mi.name = "Coat"
	var mat := _hmat(L.coat, 0.85); mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	# a little fabric life: darker toward the hem, a placket line down the front
	mat.albedo_color = L.coat; mat.vertex_color_use_as_albedo = true; mat.roughness = 0.9
	mi.material_override = mat
	sk.add_child(mi); mi.skeleton = NodePath("..")
	# a belt over the waist seam, trench-coat style
	var belt := MeshInstance3D.new(); var bcm := CylinderMesh.new(); bcm.top_radius = 1.0; bcm.bottom_radius = 1.0; bcm.height = 0.055; bcm.radial_segments = 28
	bcm.cap_top = false; bcm.cap_bottom = false; belt.mesh = bcm
	var bmat := _hmat((L.coat as Color).darkened(0.35), 0.6); bmat.cull_mode = BaseMaterial3D.CULL_DISABLED; belt.material_override = bmat
	var batt := BoneAttachment3D.new(); batt.bone_name = "pelvis"; sk.add_child(batt)
	var bh := Node3D.new(); batt.add_child(bh)
	bh.transform = (g[bidx[0]] as Transform3D).affine_inverse() * Transform3D(Basis().scaled(Vector3(rx + 0.012, 1.0, rz + 0.012)), Vector3(pc.x, top - 0.01, pc.z))
	bh.add_child(belt)
	# front placket / opening line
	var pl := MeshInstance3D.new(); var pm := BoxMesh.new(); pm.size = Vector3(0.025, top - bot, 0.01); pl.mesh = pm
	pl.material_override = _hmat((L.coat as Color).darkened(0.45), 0.8)
	var att := BoneAttachment3D.new(); att.bone_name = "pelvis"; sk.add_child(att)
	var hold := Node3D.new(); att.add_child(hold)
	hold.transform = (g[bidx[0]] as Transform3D).affine_inverse() * Transform3D(Basis(), Vector3(pc.x, (top + bot) * 0.5 + 0.05, pc.z + rz * 1.02))
	hold.add_child(pl)

## Hats and hair volumes, fitted to this body's head and riding the Head bone.
static func _headwear(key: String, ck: String, sk: Skeleton3D) -> void:
	var L: Dictionary = LOOK[key]
	var kind: String = L.get("hat", "")
	if kind == "" or not _headinfo.has(ck): return
	var hi: Dictionary = _headinfo[ck]
	var hb := sk.find_bone("Head")
	var g := _globals(sk, {})
	var att := BoneAttachment3D.new(); att.bone_name = "Head"; sk.add_child(att)
	var hw := Node3D.new(); att.add_child(hw)
	hw.transform = (g[hb] as Transform3D).affine_inverse() * Transform3D(Basis(), hi.top)
	var w: float = hi.w; var d: float = hi.d
	var hc: Color = L.get("hc", L.hair)
	var hat := _hmat(hc)
	var hairm := _hmat(L.hair, 0.95)
	var dark := _hmat(Color(0.02, 0.02, 0.02), 0.4)
	match kind:
		"beret":
			_part(hw, _sph(w * 1.22), hat, Vector3(-w * 0.12, -w * 0.18, -d * 0.05), Vector3(1.0, 0.32, 1.05), Vector3(0.12, 0, 0.3))
			_part(hw, _sph(w * 0.07), _hmat(Color(0.85, 0.65, 0.2), 0.3), Vector3(-w * 0.05, -w * 0.18, d * 1.05))
		"afro_beret", "afro_short":
			var big := kind == "afro_beret"
			var r := w * (1.42 if big else 1.18)
			var hairv := _hmat(L.hair, 1.0)
			_part(hw, _sph(r), hairv, Vector3(0, -r * 0.55, -d * 0.18), Vector3(1.0, 0.92, 0.98))
			if big:
				_part(hw, _sph(w * 1.1), hat, Vector3(-w * 0.1, r * 0.25, -d * 0.45), Vector3(1.0, 0.3, 1.0), Vector3(-0.45, 0, 0.2))
		"watch":
			_part(hw, _sph(w * 1.1, true), hat, Vector3(0, -w * 0.62, -d * 0.04), Vector3(1.0, 1.05, 1.12))
			_part(hw, _cyl(w * 1.12, w * 1.12, w * 0.42), hat, Vector3(0, -w * 0.72, -d * 0.04), Vector3(1.0, 1.0, 1.12))
		"wrap":
			_part(hw, _sph(w * 1.12), hat, Vector3(0, -w * 0.25, -d * 0.12), Vector3(1.0, 1.05, 1.15), Vector3(-0.35, 0, 0))
			_part(hw, _sph(w * 0.75), hat, Vector3(0, w * 0.55, -d * 0.35), Vector3(1.1, 0.8, 1.0), Vector3(-0.5, 0, 0))
		"bun":
			_part(hw, _sph(w * 0.62), hairm, Vector3(0, w * 0.32, -d * 0.1))
		"field":
			_part(hw, _cyl(w * 1.02, w * 1.1, w * 0.85), hat, Vector3(0, -w * 0.28, -d * 0.04), Vector3(1.0, 1.0, 1.12))
			_part(hw, BoxMesh.new(), hat, Vector3(0, -w * 0.62, d * 1.0), Vector3(w * 1.6, 0.012, w * 0.85), Vector3(0.18, 0, 0))
		"peaked":
			_part(hw, _cyl(w * 1.38, w * 1.08, w * 0.72), hat, Vector3(0, -w * 0.22, -d * 0.04), Vector3(1.0, 1.0, 1.1))
			_part(hw, _cyl(w * 1.1, w * 1.1, w * 0.2), dark, Vector3(0, -w * 0.52, -d * 0.04), Vector3(1.0, 1.0, 1.12))
			_part(hw, BoxMesh.new(), dark, Vector3(0, -w * 0.6, d * 1.05), Vector3(w * 1.6, 0.012, w * 0.7), Vector3(0.3, 0, 0))
			_part(hw, _sph(w * 0.1), _hmat(Color(0.85, 0.65, 0.2), 0.3), Vector3(0, -w * 0.12, d * 1.15))
		"fedora":
			_part(hw, _cyl(w * 0.9, w * 1.08, w * 0.95), hat, Vector3(0, -w * 0.05, -d * 0.03), Vector3(1.0, 1.0, 1.15))
			_part(hw, _cyl(w * 1.1, w * 1.1, w * 0.2), dark, Vector3(0, -w * 0.4, -d * 0.03), Vector3(1.0, 1.0, 1.16))
			_part(hw, _cyl(w * 1.8, w * 1.8, 0.012), hat, Vector3(0, -w * 0.5, -d * 0.03), Vector3(1.0, 1.0, 1.1), Vector3(-0.08, 0, 0))
		"church":
			_part(hw, _cyl(w * 0.85, w * 0.95, w * 0.42), hat, Vector3(0, -w * 0.1, -d * 0.15), Vector3(1.0, 1.0, 1.1), Vector3(-0.3, 0, 0))
			_part(hw, _cyl(w * 1.3, w * 1.3, 0.01), hat, Vector3(0, -w * 0.3, -d * 0.15), Vector3(1.0, 1.0, 1.1), Vector3(-0.3, 0, 0))
			_part(hw, _sph(w * 0.2), _hmat(Color(0.75, 0.08, 0.1), 0.6), Vector3(w * 0.8, -w * 0.15, d * 0.2))
		"flat":
			_part(hw, _sph(w * 1.18, true), hat, Vector3(0, -w * 0.45, d * 0.05), Vector3(1.0, 0.45, 1.12), Vector3(0.12, 0, 0))
			_part(hw, BoxMesh.new(), hat, Vector3(0, -w * 0.5, d * 1.12), Vector3(w * 1.5, 0.014, w * 0.6), Vector3(0.2, 0, 0))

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

## Push a limb vertex out from the bone axis to at least radius r (only the part of the
## limb that is narrower than the cloth tube moves), returning the offset.
static func _loosen(p: Vector3, seg: Array) -> Vector3:
	var r: float = seg[2]
	if r <= 0.0: return Vector3.ZERO
	var a: Vector3 = seg[0]; var b: Vector3 = seg[1]
	var ab := b - a; var L := ab.length()
	if L < 0.001: return Vector3.ZERO
	var t := clampf((p - a).dot(ab) / (L * L), 0.0, 1.0)
	var c := a + ab * t
	var rv := p - c; var d := rv.length()
	if d < 0.001 or d >= r: return Vector3.ZERO
	# blend in from the joint so knees and elbows do not balloon at the very ends
	var k := smoothstep(0.0, 0.12, t) if seg[0].y > seg[1].y or true else 1.0
	return rv / d * (r - d) * (0.55 + 0.45 * k)

static func _meta(key: String) -> Dictionary:
	var f := FileAccess.open("res://assets/outfits/%s.json" % key, FileAccess.READ)
	return JSON.parse_string(f.get_as_text())

## Pose the arms to the drawing's angle, then project the three views onto the skinned (posed) body.
static var _art: Image
static func _bake(key: String, mi: MeshInstance3D, sk: Skeleton3D) -> ArrayMesh:
	_art = load("res://assets/outfits/%s.png" % key).get_image()
	if _art.is_compressed(): _art.decompress()
	var real_body := mi.name == "Body"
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
		# clothes hang off the body: straight trouser legs, roomier sleeves (rest-pose offsets)
		var loose := PackedVector3Array(); loose.resize(V.size())
		var fit: String = LOOK.get(key, {}).get("fit", "regular") if real_body else "none"
		var bpos := func(n: String) -> Vector3: return (g0[sk.find_bone(n)] as Transform3D).origin
		var segs := {}
		if fit != "none":
			for sd in ["_l", "_r"]:
				var coated: bool = LOOK.get(key, {}).has("coat")
				segs["thigh" + sd] = [bpos.call("thigh" + sd), bpos.call("calf" + sd), 0.0 if (fit == "tight" or coated) else 0.082]
				segs["calf" + sd] = [bpos.call("calf" + sd), bpos.call("foot" + sd), 0.0 if fit == "tight" else (0.06 if coated else 0.072)]
				segs["upperarm" + sd] = [bpos.call("upperarm" + sd), bpos.call("lowerarm" + sd), 0.0 if fit == "tight" else 0.055]
				segs["lowerarm" + sd] = [bpos.call("lowerarm" + sd), bpos.call("hand" + sd), 0.0 if fit == "tight" else 0.047]
		var head_top := 0.0
		for v in V.size(): head_top = max(head_top, PV[v].y)
		var hip_joint_y: float = (g0[sk.find_bone("thigh_l")] as Transform3D).origin.y
		for v in V.size():
			var best := 0; var bw := -1.0
			for j in nb:
				if W[v * nb + j] > bw: bw = W[v * nb + j]; best = B[v * nb + j]
			if arm.has(best):
				var bn := skin.get_bind_name(best)
				if bn == "": bn = sk.get_bone_name(skin.get_bind_bone(best))
				is_arm[v] = 2 if (bn.contains("hand") or bn.contains("thumb") or bn.contains("index") or bn.contains("middle") or bn.contains("ring") or bn.contains("pinky")) else 1
				if segs.has(bn): loose[v] = _loosen(V[v], segs[bn])
				continue
			var bnm := skin.get_bind_name(best)
			if bnm == "": bnm = sk.get_bone_name(skin.get_bind_bone(best))
			if segs.has(bnm): loose[v] = _loosen(V[v], segs[bnm])
			if bnm.contains("thigh") or bnm.contains("calf"): is_leg[v] = 1
			# the seat of the trousers rides the pelvis bone: below the hip joints it is trousers, not jacket
			elif bnm == "pelvis" and V[v].y < hip_joint_y + 0.05: is_leg[v] = 1
			elif bnm == "Head": is_leg[v] = 2
			elif bnm.begins_with("foot") or bnm.begins_with("ball"): is_leg[v] = 3
			var bi2 := clampi(int(PV[v].y / top_y * bins), 0, bins - 1)
			mwx[bi2] = max(mwx[bi2], abs(PV[v].x)); mwz[bi2] = max(mwz[bi2], abs(PV[v].z - 0.0))
		var chin_y := head_top
		for v in V.size():
			if is_leg[v] == 2: chin_y = min(chin_y, PV[v].y)
		var head_w := 0.001
		for v in V.size():
			if is_leg[v] == 2: head_w = max(head_w, abs(PV[v].x))
		var hmin := Vector3(1e9, 1e9, 1e9); var hmax := Vector3(-1e9, -1e9, -1e9)
		for v in V.size():
			if is_leg[v] == 2:
				hmin = hmin.min(PV[v]); hmax = hmax.max(PV[v])
		if hmax.x > hmin.x:
			_headinfo[key + ("_f" if key in FEMALE else "_m")] = {"top": Vector3((hmin.x + hmax.x) * 0.5, hmax.y, (hmin.z + hmax.z) * 0.5), "w": (hmax.x - hmin.x) * 0.5, "d": (hmax.z - hmin.z) * 0.5}
		var hb_i := clampi(int(0.95 / top_y * bins), 0, bins - 1)
		var hip_w := 0.0; var hip_d := 0.0
		for bb in range(hb_i - 3, hb_i + 4):
			hip_w = max(hip_w, mwx[clampi(bb, 0, bins - 1)]); hip_d = max(hip_d, mwz[clampi(bb, 0, bins - 1)])
		_bodyinfo[key] = {"hw": hip_w, "hd": hip_d}
		# non-indexed copy with per-triangle view choice
		var oC := PackedColorArray(); oC.resize(I.size())
		var oV := PackedVector3Array(); var oN := PackedVector3Array(); var oB := PackedInt32Array(); var oW := PackedFloat32Array(); var oU := PackedVector2Array()
		var n_idx := I.size()
		oV.resize(n_idx); oN.resize(n_idx); oU.resize(n_idx); oB.resize(n_idx * nb); oW.resize(n_idx * nb)
		for t in range(0, n_idx, 3):
			var a := PV[I[t]]; var b := PV[I[t + 1]]; var c := PV[I[t + 2]]
			var fn := (b - a).cross(c - a).normalized()
			# winding-independent facing: agree with the surface's own normals (Godot winds clockwise)
			if fn.dot(N[I[t]] + N[I[t + 1]] + N[I[t + 2]]) < 0.0: fn = -fn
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
				# the drawing is narrower than the body in places (round the collar, under the arms):
				# slide a sample that lands on empty background inward onto the nearest painted cloth
				if is_arm[vi] == 0 and is_leg[vi] == 0 and px >= 2.0 and px <= PW - 2.0:
					var ix := int(view * PW + px); var iy := clampi(int(float(pan["bot"]) - p.y * kk), 0, _art.get_height() - 1)
					if py < float(pan["neck"]) + 90.0:
						# beside the neck the gap is sky above the shoulder: slide down onto the collar
						var dn := 0
						while dn < 70 and _art.get_pixel(clampi(ix, 0, _art.get_width() - 1), clampi(iy + dn, 0, _art.get_height() - 1)).a < 0.5:
							dn += 2
						if dn > 0 and dn < 70: py += dn
					else:
						var dirx := 1 if px < float(pan["cx"]) else -1
						var step := 0
						while step < 40 and _art.get_pixel(clampi(ix + dirx * step, 0, _art.get_width() - 1), iy).a < 0.5:
							step += 2
						if step > 0 and step < 40: px += dirx * step
				var u := (view * PW + px) / (PW * 3.0)
				var vv := py / PH
				if px < 2.0 or px > PW - 2.0: u = -1.0
				if is_arm[vi] == 2: u = -2.0
				# above the drawing's neckline the art is the face (front, profile or back of the head):
				# never paint that onto the neck — bare skin there, the sculpted head carries the face
				if is_arm[vi] == 0 and is_leg[vi] == 0 and py < float(pan["neck"]) + 2.0: u = -2.0
				oU[t + q] = Vector2(u, vv)
				var head := is_arm[vi] == 0 and is_leg[vi] == 2
				if is_leg[vi] == 3:
					oU[t + q] = Vector2(-4.0, vv)
				var th := 0.0
				if real_body and is_arm[vi] != 2 and is_leg[vi] != 2:
					th = 0.009 if is_leg[vi] == 1 else (0.012 if is_leg[vi] == 3 else 0.014)
					if p.y > neck_y - 0.02 and is_arm[vi] == 0: th = 0.004
				oV[t + q] = V[vi] + loose[vi] + N[vi] * th; oN[t + q] = N[vi]
				oC[t + q] = Color(1, 0, 0, 0) if is_leg[vi] == 1 else Color(0, 0, 0, 0)
				if head:
					oU[t + q] = Vector2(-3.0, vv)
					var hn := clampf((p.y - chin_y) / max(head_top - chin_y, 0.01), 0.0, 1.0)
					oC[t + q] = Color(0, hn, clampf(p.x / head_w * 0.5 + 0.5, 0.0, 1.0), clampf(N[vi].z * 0.5 + 0.5, 0.0, 1.0))
				for j in nb:
					oB[(t + q) * nb + j] = B[vi * nb + j]; oW[(t + q) * nb + j] = W[vi * nb + j]
			# one region per triangle: a corner of bare skin next to painted cloth would blend the
			# region codes and draw a dark unpainted band at the seam (the old ring round every neck)
			var has_skin := false; var has_art := false
			for q in 3:
				var ux := oU[t + q].x
				if is_equal_approx(ux, -2.0) or is_equal_approx(ux, -3.0): has_skin = true
				elif ux >= 0.0 or is_equal_approx(ux, -1.0): has_art = true
			if has_skin and has_art:
				for q in 3: oU[t + q] = Vector2(-2.0, oU[t + q].y)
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
