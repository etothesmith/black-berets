"""Build a MakeHuman (CC0) body for one Black Berets character and pose it into the
Quaternius UAL T-pose so it can be bound to the UAL skeleton (all 86 animations).
Output: npz with posed verts (Blender Z-up, metres, facing -Y), quads, uvs,
per-UAL-bone weights, UAL bone head positions, eye centres."""
import json, sys, os, numpy as np

MH = "/tmp/mh/makehuman/data"
_tcache = {}

def target(rel):
    if rel in _tcache: return _tcache[rel]
    p = os.path.join(MH, "targets", rel + ".target")
    idx, d = [], []
    for ln in open(p):
        if ln[0] == "#" or not ln.strip(): continue
        a = ln.split(); idx.append(int(a[0])); d.append([float(a[1]), float(a[2]), float(a[3])])
    _tcache[rel] = (np.array(idx, dtype=int), np.array(d, dtype=float).reshape(-1, 3))
    return _tcache[rel]

def load_obj():
    V, VT, F, FT, G = [], [], [], [], []
    g = ""
    for ln in open(os.path.join(MH, "3dobjs/base.obj")):
        if ln.startswith("v "): V.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith("vt "): VT.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith("g "): g = ln.split()[1]
        elif ln.startswith("f "):
            a = [p.split("/") for p in ln.split()[1:]]
            F.append([int(x[0]) - 1 for x in a]); FT.append([int(x[1]) - 1 for x in a]); G.append(g)
    return np.array(V), np.array(VT), F, FT, G

def three(v):  # min/avg/max blend weights for a 0..1 slider
    if v < 0.5: return {"min": 1 - v * 2, "average": v * 2, "max": 0.0}
    return {"min": 0.0, "average": 1 - (v - 0.5) * 2, "max": (v - 0.5) * 2}

def morph(V, s):
    V = V.copy()
    gw = {"male": s["gender"], "female": 1 - s["gender"]}
    a = s.get("age", 0.5)  # 0.5 = 25 yrs, 1.0 = 90 yrs
    aw = {"young": 1.0, "old": 0.0} if a <= 0.5 else {"young": 1 - (a - 0.5) * 2, "old": (a - 0.5) * 2}
    mw = three(s.get("muscle", 0.5)); ww = three(s.get("weight", 0.5))
    race = s.get("race", {"african": 1.0})
    def add(rel, w):
        if w <= 1e-4: return
        i, d = target(rel); V[i] += d * w
    for g, g_w in gw.items():
        for ag, a_w in aw.items():
            for r, r_w in race.items():
                add(f"macrodetails/{r}-{g}-{ag}", g_w * a_w * r_w)
            for m, m_w in mw.items():
                for w_, w_w in ww.items():
                    add(f"macrodetails/universal-{g}-{ag}-{m}muscle-{w_}weight", g_w * a_w * m_w * w_w)
    for rel, w in s.get("extra", {}).items():
        add(rel, w)
    return V

# MakeHuman bone -> UAL bone
def ual_of(b):
    side = "_l" if b.endswith(".L") else ("_r" if b.endswith(".R") else "")
    n = b[:-2] if side else b
    if n in ("root", "spine05") or n == "pelvis": return "pelvis"
    if n == "spine04": return "spine_01"
    if n == "spine03": return "spine_02"
    if n in ("spine02", "spine01", "breast"): return "spine_03"
    if n in ("neck01", "neck02"): return "neck_01"
    if n == "clavicle": return "clavicle" + side
    if n in ("shoulder01", "upperarm01", "upperarm02"): return "upperarm" + side
    if n in ("lowerarm01", "lowerarm02"): return "lowerarm" + side
    if n in ("wrist",) or n.startswith("metacarpal"): return "hand" + side
    if n.startswith("finger"):
        f, k = n[6:].split("-")
        return ["thumb", "index", "middle", "ring", "pinky"][int(f) - 1] + "_0" + k + side
    if n in ("upperleg01", "upperleg02"): return "thigh" + side
    if n in ("lowerleg01", "lowerleg02"): return "calf" + side
    if n == "foot": return "foot" + side
    if n.startswith("toe"): return "ball" + side
    return "Head"  # neck03, head, jaw, eyes, face muscles, tongue, specials

def build(spec, ual_bones, out):
    V0, VT, F, FT, G = load_obj()
    V = morph(V0, spec)
    sk = json.load(open(os.path.join(MH, "rigs/default.mhskel")))
    J = {k: V[np.array(v)].mean(0) for k, v in sk["joints"].items()}
    bones = sk["bones"]
    H = lambda b: J[bones[b]["head"]]; T = lambda b: J[bones[b]["tail"]]
    # MH (Y-up, decimetres, faces +Z) -> Blender (Z-up, metres, faces -Y)
    def cv(p): p = np.asarray(p); return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) * 0.1
    V = cv(V); J = {k: cv(v) for k, v in J.items()}
    # weights merged onto UAL bones
    mw = json.load(open(os.path.join(MH, "rigs/default_weights.mhw")))["weights"]
    names = list(ual_bones.keys()); bi = {n: i for i, n in enumerate(names)}
    W = np.zeros((len(V), len(names)), np.float32)
    for b, lst in mw.items():
        u = ual_of(b)
        if u not in bi: u = "Head" if u.startswith("Head") else u.split("_0")[0]
        if u not in bi: continue
        for v, w in lst: W[v, bi[u]] += w
    s = W.sum(1); W[s > 0] /= s[s > 0, None]
    # joint (head) of each UAL bone in MH space
    def Hb(b): return J[bones[b]["head"]]
    def Tb(b): return J[bones[b]["tail"]]
    jh = {"pelvis": Hb("spine05"), "spine_01": Hb("spine04"), "spine_02": Hb("spine03"), "spine_03": Hb("spine02"),
          "neck_01": Hb("neck01"), "Head": Hb("head")}
    for sd, S in (("_l", ".L"), ("_r", ".R")):
        jh["clavicle" + sd] = Hb("clavicle" + S); jh["upperarm" + sd] = Hb("upperarm01" + S)
        jh["lowerarm" + sd] = Hb("lowerarm01" + S); jh["hand" + sd] = Hb("wrist" + S)
        jh["thigh" + sd] = Hb("upperleg01" + S); jh["calf" + sd] = Hb("lowerleg01" + S)
        jh["foot" + sd] = Hb("foot" + S); jh["ball" + sd] = Tb("foot" + S)
        jh["ball_leaf" + sd] = jh["ball" + sd] + np.array([0, -0.06, 0])
        for fi, fn in enumerate(["thumb", "index", "middle", "ring", "pinky"]):
            for k in (1, 2, 3):
                jh[f"{fn}_0{k}{sd}"] = Hb(f"finger{fi+1}-{k}{S}")
            jh[f"{fn}_04_leaf{sd}"] = Tb(f"finger{fi+1}-3{S}")
    jh["root"] = np.array([0, 0, 0.0])
    # scale so the hip joint sits at the UAL height; feet on the floor
    floor = V[:, 2].min()
    hipz = (jh["pelvis"][2] - floor)
    k = (ual_bones["pelvis"]["head"][2]) / hipz
    def nz(p): p = np.array(p, float); p[..., 2] -= floor; return p * k
    V = nz(V); jh = {n: nz(p) for n, p in jh.items()}; jh["root"] = np.zeros(3)
    eyes = [nz(J[bones["eye.L"]["head"]]), nz(J[bones["eye.R"]["head"]])]
    # pose into UAL T-pose: per chain, swing each limb onto the UAL bone direction
    R = {n: np.eye(3) for n in names}
    P = {n: jh[n].copy() for n in names if n in jh}  # posed head positions
    par = {n: ual_bones[n]["parent"] for n in names}
    def rot_to(a, b):
        a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = np.dot(a, b)
        if np.linalg.norm(v) < 1e-8: return np.eye(3)
        vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
        return np.eye(3) + vx + vx @ vx * (1 / (1 + c))
    child = {"clavicle": "upperarm", "upperarm": "lowerarm", "lowerarm": "hand", "thigh": "calf", "calf": "foot", "foot": "ball"}
    order = [n for n in names]  # glTF/Blender order is parent-first
    for n in order:
        p = par[n]
        Rp = R[p] if p else np.eye(3)
        if p and n in jh:
            P[n] = P[p] + Rp @ (jh[n] - jh[p])
        base = n[:-2] if n.endswith(("_l", "_r")) else n
        sd = n[-2:]
        if base in child and (child[base] + sd) in jh:
            c = child[base] + sd
            d_mh = Rp @ (jh[c] - jh[n])
            d_q = np.array(ual_bones[c]["head"]) - np.array(ual_bones[n]["head"])
            R[n] = rot_to(d_mh, d_q) @ Rp
        elif base == "hand":
            d_mh = Rp @ (jh["middle_01" + sd] - jh[n]); d_q = np.array(ual_bones["middle_01" + sd]["head"]) - np.array(ual_bones[n]["head"])
            R[n] = rot_to(d_mh, d_q) @ Rp
        else:
            R[n] = Rp
    # skin the vertices (linear blend)
    out_v = np.zeros_like(V)
    for i, n in enumerate(names):
        w = W[:, i]
        m = w > 0
        if not m.any() or n not in jh: continue
        out_v[m] += w[m, None] * ((V[m] - jh[n]) @ R[n].T + P[n])
    unw = W.sum(1) == 0
    out_v[unw] = V[unw]
    eyes = [P["Head"] + R["Head"] @ (e - jh["Head"]) for e in eyes]
    # body faces only
    bf = [i for i, g in enumerate(G) if g == "body"]
    np.savez(out, V=out_v, F=np.array([F[i] for i in bf]), FT=np.array([FT[i] for i in bf]), VT=VT,
             W=W, names=np.array(names), P=np.array([P.get(n, np.zeros(3)) for n in names]),
             has=np.array([n in P for n in names]), eyes=np.array(eyes), eyer=np.float32(0.0122 * k))
    print("built", out, "height", out_v[:, 2].max().round(3), "verts", len(out_v), "faces", len(bf))

if __name__ == "__main__":
    spec = json.loads(sys.argv[1]); ual = json.load(open(sys.argv[2])); build(spec, ual, sys.argv[3])
