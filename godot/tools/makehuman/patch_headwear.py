p = '/home/claude/bb2/scripts/outfit.gd'; s = open(p).read()
def rep(a, b):
    global s
    assert a in s, a[:70]; s = s.replace(a, b, 1)

rep('''static func shader() -> Shader:''', '''## Per-character finishing: hair colour, headwear, beard, height (the bodies are 1.69 m at scale 1).
const LOOK := {
	"hawk": {"hair": Color(0.03, 0.025, 0.02), "hat": "beret", "hc": Color(0.04, 0.04, 0.045), "h": 1.09},
	"ghost": {"hair": Color(0.04, 0.03, 0.025), "hat": "afro_beret", "hc": Color(0.04, 0.04, 0.045), "h": 1.02},
	"sparks": {"hair": Color(0.03, 0.025, 0.02), "hat": "watch", "hc": Color(0.16, 0.16, 0.17), "beard": true, "h": 1.07},
	"drift": {"hair": Color(0.03, 0.025, 0.02), "hat": "", "h": 1.05},
	"veil": {"hair": Color(0.04, 0.03, 0.025), "hat": "wrap", "hc": Color(0.78, 0.55, 0.16), "h": 1.04},
	"wren": {"hair": Color(0.05, 0.035, 0.025), "hat": "bun", "h": 0.99},
	"guard": {"hair": Color(0.25, 0.17, 0.1), "hat": "field", "hc": Color(0.22, 0.24, 0.19), "h": 1.06},
	"officer": {"hair": Color(0.25, 0.17, 0.1), "hat": "peaked", "hc": Color(0.08, 0.1, 0.17), "h": 1.06},
	"police": {"hair": Color(0.25, 0.17, 0.1), "hat": "peaked", "hc": Color(0.07, 0.09, 0.16), "h": 1.06},
	"veil_uniform": {"hair": Color(0.04, 0.03, 0.025), "hat": "field", "hc": Color(0.22, 0.24, 0.19), "h": 1.04},
	"general": {"hair": Color(0.55, 0.55, 0.55), "hat": "fedora", "hc": Color(0.36, 0.31, 0.25), "h": 1.06},
	"scientist": {"hair": Color(0.3, 0.2, 0.12), "hat": "fedora", "hc": Color(0.26, 0.17, 0.1), "h": 1.05},
	"civ1": {"hair": Color(0.6, 0.6, 0.6), "hat": "church", "hc": Color(0.88, 0.82, 0.66), "h": 0.98},
	"civ2": {"hair": Color(0.03, 0.025, 0.02), "hat": "afro_short", "h": 1.05},
	"civ3": {"hair": Color(0.36, 0.35, 0.34), "hat": "flat", "hc": Color(0.4, 0.4, 0.42), "h": 1.04},
}
static var _headinfo := {}

static func shader() -> Shader:''')
rep('''uniform bool sculpted = false;''', '''uniform bool sculpted = false;
uniform bool beard = false;''')
rep('''		c = mix(c, hair, cap);''', '''		c = mix(c, hair, cap);
		if (sculpted && beard) {
			float bd = smoothstep(0.42, 0.36, h) * smoothstep(0.15, 0.3, fr);
			float lips = (1.0 - smoothstep(0.03, 0.05, abs(h - 0.27))) * (1.0 - smoothstep(0.17, 0.24, abs(sx))) * step(0.85, fr);
			c = mix(c, hair * 1.3, bd * (1.0 - lips) * 0.9);
		}''')
rep('''		m.set_shader_parameter("sculpted", real)''', '''		m.set_shader_parameter("sculpted", real)
		if real and LOOK.has(key):
			m.set_shader_parameter("beard", LOOK[key].get("beard", false))''')
rep('''		m.set_shader_parameter("pants", Color(pc[0], pc[1], pc[2]))''', '''		m.set_shader_parameter("pants", Color(pc[0], pc[1], pc[2]))
		m.set_shader_parameter("hair", LOOK[key]["hair"] if (real and LOOK.has(key)) else _hair_color(key))''')
rep('''	sk.reset_bone_poses()
	return root''', '''	sk.reset_bone_poses()
	if real and LOOK.has(key):
		_headwear(key, ck, sk)
		root.scale = Vector3.ONE * float(LOOK[key].get("h", 1.0))
	return root

static func _hmat(c: Color, rough := 0.85) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough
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
			_part(hw, _cyl(w * 1.2, w * 1.08, w * 1.5), hat, Vector3(0, w * 0.1, -d * 0.12), Vector3(1.0, 1.0, 1.1), Vector3(-0.25, 0, 0))
			_part(hw, _sph(w * 0.6), hat, Vector3(0, w * 0.85, d * 0.15))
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
			_part(hw, BoxMesh.new(), hat, Vector3(0, -w * 0.5, d * 1.12), Vector3(w * 1.5, 0.014, w * 0.6), Vector3(0.2, 0, 0))''')
rep('''		# non-indexed copy with per-triangle view choice''', '''		var hmin := Vector3(1e9, 1e9, 1e9); var hmax := Vector3(-1e9, -1e9, -1e9)
		for v in V.size():
			if is_leg[v] == 2:
				hmin = hmin.min(PV[v]); hmax = hmax.max(PV[v])
		if hmax.x > hmin.x:
			_headinfo[key + ("_f" if key in FEMALE else "_m")] = {"top": Vector3((hmin.x + hmax.x) * 0.5, hmax.y, (hmin.z + hmax.z) * 0.5), "w": (hmax.x - hmin.x) * 0.5, "d": (hmax.z - hmin.z) * 0.5}
		# non-indexed copy with per-triangle view choice''')
open(p, 'w').write(s); print("ok")
