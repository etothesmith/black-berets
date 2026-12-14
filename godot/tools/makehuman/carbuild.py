"""1960s cars for Black Berets, modeled in Blender (bpy): rounded bevelled bodies with
cut wheel arches, chrome bumpers and grilles, glass cabins, whitewall tyres, dual
headlights, taillights. One mesh per car (one draw call per material). Car faces +Y in
Blender (= -Z in glTF/Godot). Paint material is named "Paint" so the game can recolour it.
usage: python carbuild.py -- kind out.glb"""
import bpy, bmesh, sys, math
from mathutils import Vector

kind, OUT = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, rough=0.5, metal=0.0, emit=None, e=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = e
    return m

PAINT = {"sedan": (0.5, 0.5, 0.5), "wagon": (0.5, 0.5, 0.5), "van": (0.5, 0.5, 0.5), "pickup": (0.5, 0.5, 0.5),
         "police": (0.02, 0.02, 0.025), "taxi": (0.85, 0.62, 0.05)}[kind]
M = {
    "paint": mat("Paint" if kind not in ("police", "taxi") else "PaintFixed", PAINT, 0.28, 0.35),
    "white": mat("White", (0.85, 0.85, 0.82), 0.3, 0.2),
    "chrome": mat("Chrome", (0.9, 0.9, 0.92), 0.12, 1.0),
    "glass": mat("Glass", (0.04, 0.06, 0.08), 0.05, 0.4),
    "dark": mat("Dark", (0.02, 0.02, 0.02), 0.8),
    "tyre": mat("Tyre", (0.03, 0.03, 0.03), 0.9),
    "wall": mat("Whitewall", (0.88, 0.87, 0.82), 0.6),
    "head": mat("Headlight", (1, 0.95, 0.8), 0.1, 0.0, (1, 0.9, 0.7), 4.0),
    "tail": mat("Taillight", (0.6, 0.02, 0.02), 0.2, 0.0, (1, 0.05, 0.02), 3.0),
    "red": mat("BarRed", (0.8, 0.05, 0.05), 0.2, 0.0, (1, 0.05, 0.05), 5.0),
    "blue": mat("BarBlue", (0.05, 0.1, 0.8), 0.2, 0.0, (0.1, 0.2, 1.0), 5.0),
    "sign": mat("Sign", (1, 0.9, 0.6), 0.3, 0.0, (1, 0.85, 0.5), 2.5),
}
parts = []

def rbox(c, s, m, bevel=0.1, segs=4, taper=(1.0, 1.0), shift=0.0, cut=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    o = bpy.context.active_object; o.scale = s
    bpy.ops.object.transform_apply(scale=True)
    if taper != (1.0, 1.0) or shift:
        for v in o.data.vertices:
            if v.co.z > 0:
                v.co.x *= taper[0]; v.co.y = v.co.y * taper[1] + shift
    if cut:
        for cc in cut:
            bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=cc[1], depth=4.0, location=cc[0], rotation=(0, math.pi / 2, 0))
            cyl = bpy.context.active_object
            bm_ = o.modifiers.new("cut", "BOOLEAN"); bm_.object = cyl; bm_.operation = "DIFFERENCE"; bm_.solver = "EXACT"
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="cut")
            bpy.data.objects.remove(cyl, do_unlink=True)
    if bevel > 0:
        bv = o.modifiers.new("bev", "BEVEL"); bv.width = bevel; bv.segments = segs; bv.limit_method = "ANGLE"
        bv.angle_limit = math.radians(40); bv.harden_normals = False
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="bev")
    o.data.materials.clear()
    for p in o.data.polygons: p.use_smooth = True; p.material_index = 0
    o.data.materials.append(m); parts.append(o)
    return o

def cyl(c, r, d, m, axis="x", verts=24):
    rot = {"x": (0, math.pi / 2, 0), "y": (math.pi / 2, 0, 0), "z": (0, 0, 0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=c, rotation=rot)
    o = bpy.context.active_object
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); parts.append(o)
    return o

def strut(p0, p1, r, m):
    p0 = Vector(p0); p1 = Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.active_object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); parts.append(o)

def wheels(wb, track, r=0.36, z=None):
    z = z if z is not None else r
    for y in (wb / 2, -wb / 2):
        for sx in (-1, 1):
            x = sx * track
            cyl((x, y, z), r, 0.24, M["tyre"], verts=28)
            cyl((x + sx * 0.122, y, z), r * 0.72, 0.01, M["wall"], verts=28)
            cyl((x + sx * 0.128, y, z), r * 0.42, 0.012, M["chrome"], verts=20)
    # dark wheel-well liners so the arches read as holes
    for y in (wb / 2, -wb / 2):
        cyl((0, y, z), r + 0.06, 2 * track - 0.12, M["dark"], verts=24)

def car_front_rear(L, W, zb, dual=True):
    # bumpers
    for sy in (1, -1):
        rbox((0, sy * (L / 2 + 0.02), zb), (W + 0.06, 0.16, 0.17), M["chrome"], 0.07, 3)
    # grille + headlights
    rbox((0, L / 2 - 0.02, zb + 0.2), (W * 0.74, 0.06, 0.24), M["dark"], 0.02, 2)
    for k in range(5):
        rbox((0, L / 2 + 0.005, zb + 0.11 + k * 0.045), (W * 0.72, 0.02, 0.012), M["chrome"], 0, 1)
    for sx in (-1, 1):
        xs = (0.62, 0.84) if dual else (0.76,)
        for x in xs:
            cyl((sx * x * W / 2, L / 2 - 0.0, zb + 0.24), 0.085, 0.05, M["head"], "y", 16)
            cyl((sx * x * W / 2, L / 2 - 0.015, zb + 0.24), 0.1, 0.03, M["chrome"], "y", 16)
        rbox((sx * W * 0.42, -L / 2 - 0.0, zb + 0.32), (0.22, 0.05, 0.12), M["tail"], 0.02, 2)

if kind in ("sedan", "police", "taxi", "wagon"):
    L, W, wb, tr = 5.3, 2.0, 3.0, 0.86
    arches = [((0, wb / 2, 0.36), 0.43), ((0, -wb / 2, 0.36), 0.43)]
    rbox((0, 0, 0.6), (W, L, 0.72), M["paint"], 0.13, 5, cut=arches)          # lower body
    rbox((0, 0.15, 0.97), (W * 0.98, L * 0.97, 0.05), M["paint"], 0.02, 2)    # beltline lip
    for sx in (-1, 1):   # rear fins + side chrome
        rbox((sx * (W / 2 - 0.08), -L / 2 + 0.55, 0.98), (0.14, 1.0, 0.12), M["paint"], 0.05, 3, taper=(0.6, 0.8), shift=-0.1)
        rbox((sx * (W / 2 + 0.003), 0.0, 0.78), (0.012, L * 0.86, 0.035), M["chrome"], 0, 1)
    if kind == "wagon":
        rbox((0, -0.75, 1.2), (W * 0.88, 3.4, 0.48), M["glass"], 0.06, 3, taper=(0.9, 0.93), shift=-0.05)
        rbox((0, -0.85, 1.45), (W * 0.8, 3.1, 0.06), M["paint"], 0.03, 2)
    else:
        rbox((0, -0.3, 1.2), (W * 0.86, 2.45, 0.48), M["glass"], 0.08, 3, taper=(0.86, 0.72), shift=-0.12)
        rbox((0, -0.42, 1.445), (W * 0.74, 1.62, 0.06), M["paint"] if kind != "police" else M["white"], 0.03, 2)
        pm = M["paint"] if kind != "police" else M["white"]
        for sx in (-1, 1):  # A- and C-pillars along the glass slopes
            strut((sx * 0.8, 0.9, 0.97), (sx * 0.69, 0.47, 1.43), 0.04, pm)
            strut((sx * 0.8, -1.5, 0.97), (sx * 0.69, -1.31, 1.43), 0.05, pm)
        for sx in (-1, 1):  # B-pillars
            rbox((sx * W * 0.4, -0.35, 1.2), (0.05, 0.12, 0.46), M["paint"] if kind != "police" else M["white"], 0.01, 1, taper=(0.9, 1.0))
    wheels(wb, tr)
    car_front_rear(L, W, 0.42)
    if kind == "police":
        for sx in (-1, 1):
            rbox((sx * (W / 2 + 0.004), -0.15, 0.62), (0.012, 2.1, 0.5), M["white"], 0, 1)
        rbox((0, -0.4, 1.53), (1.2, 0.28, 0.12), M["dark"], 0.03, 2)
        rbox((-0.32, -0.4, 1.6), (0.42, 0.22, 0.12), M["red"], 0.04, 2)
        rbox((0.32, -0.4, 1.6), (0.42, 0.22, 0.12), M["blue"], 0.04, 2)
    if kind == "taxi":
        rbox((0, -0.4, 1.56), (0.7, 0.3, 0.18), M["sign"], 0.04, 2, taper=(0.9, 0.7))
        rbox((0, 0.0, 0.84), (W + 0.012, 0.9, 0.12), M["dark"], 0, 1)  # checker band (dark stripe)
elif kind == "van":
    L, W, wb, tr = 4.6, 1.95, 2.7, 0.84
    arches = [((0, wb / 2 - 0.2, 0.35), 0.42), ((0, -wb / 2 - 0.2, 0.35), 0.42)]
    rbox((0, 0, 1.1), (W, L, 1.75), M["paint"], 0.22, 5, cut=arches)
    rbox((0, L / 2 - 0.25, 1.45), (W * 0.9, 0.08, 0.55), M["glass"], 0.04, 2)
    for sx in (-1, 1):
        rbox((sx * (W / 2 + 0.003), 1.3, 1.45), (0.03, 0.9, 0.5), M["glass"], 0.03, 2)
        rbox((sx * (W / 2 + 0.003), -0.3, 0.75), (0.012, L * 0.8, 0.04), M["chrome"], 0, 1)
    rbox((0, 0, 1.3), (W + 0.01, L * 0.6, 0.35), M["white"], 0, 1)   # two-tone band
    for y in (wb / 2 - 0.2, -wb / 2 - 0.2):
        for sx in (-1, 1):
            cyl((sx * tr, y, 0.35), 0.35, 0.24, M["tyre"], verts=28)
            cyl((sx * (tr + 0.122), y, 0.35), 0.2, 0.012, M["chrome"], verts=20)
        cyl((0, y, 0.35), 0.4, 2 * tr - 0.12, M["dark"], verts=24)
    car_front_rear(L, W, 0.4, dual=False)

# join, weld, export
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
car = bpy.context.active_object; car.name = kind
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
tris = sum(len(p.vertices) - 2 for p in car.data.polygons)
from collections import Counter
cnt = Counter(p.material_index for p in car.data.polygons)
print("MATS", [((car.data.materials[i].name if car.data.materials[i] else None), n) for i, n in sorted(cnt.items())])
print("ATTRS", [a.name for a in car.data.attributes], [a.name for a in car.data.color_attributes])
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True)
print("car", kind, "tris", tris)
