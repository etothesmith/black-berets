"""German shepherd guard dog for Black Berets (bpy). Separate parts named for procedural
animation in Godot: body, head, tail, leg_fl, leg_fr, leg_bl, leg_br (each leg's origin
at the hip/shoulder so it swings). Faces +Y in Blender (-Z in Godot). Shoulder ~0.62 m."""
import bpy, math, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, rough=0.85):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    return m
TAN = mat("Tan", (0.34, 0.19, 0.075)); BLACK = mat("Saddle", (0.035, 0.03, 0.028)); NOSE = mat("Nose", (0.01, 0.01, 0.01), 0.3)
EYE = mat("Eye", (0.25, 0.15, 0.05), 0.15); COLLAR = mat("Collar", (0.55, 0.12, 0.05), 0.5)

def blob(loc, scale, m, name=None, rot=(0, 0, 0), segs=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.scale = scale
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m)
    if name: o.name = name
    return o

def taper(p0, p1, r0, r1, m, verts=10):
    p0 = Vector(p0); p1 = Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.active_object
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    bpy.ops.object.transform_apply(rotation=True)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m)
    return o

def join(objs, name, origin):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o

# body: tan underside, black saddle on top
body = [blob((0, 0.05, 0.62), (0.17, 0.42, 0.17), TAN),
        blob((0, 0.02, 0.68), (0.165, 0.36, 0.13), BLACK),
        blob((0, 0.36, 0.64), (0.16, 0.18, 0.19), TAN),      # chest
        blob((0, -0.3, 0.6), (0.15, 0.17, 0.15), TAN),       # haunch
        taper((0, 0.42, 0.7), (0, 0.56, 0.86), 0.11, 0.085, TAN)]   # neck
body_o = join(body, "body", (0, 0, 0))
# head with long snout, black muzzle, upright ears
head = [blob((0, 0.0, 0.0), (0.095, 0.11, 0.09), TAN),
        blob((0, 0.12, -0.03), (0.055, 0.1, 0.05), BLACK),
        blob((0, 0.215, -0.025), (0.022, 0.018, 0.02), NOSE),
        blob((0.045, 0.06, 0.035), (0.014, 0.01, 0.012), EYE), blob((-0.045, 0.06, 0.035), (0.014, 0.01, 0.012), EYE),
        taper((0.05, -0.02, 0.06), (0.07, -0.03, 0.17), 0.04, 0.004, BLACK, 4),
        taper((-0.05, -0.02, 0.06), (-0.07, -0.03, 0.17), 0.04, 0.004, BLACK, 4)]
for o in head: o.location += Vector((0, 0.6, 0.92))
bpy.ops.object.select_all(action="DESELECT")
for o in head: o.select_set(True); bpy.context.view_layer.objects.active = o
bpy.ops.object.transform_apply(location=True)
head_o = join(head, "head", (0, 0.58, 0.88))
bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.014, location=(0, 0.53, 0.84), rotation=(math.radians(70), 0, 0))
c = bpy.context.active_object; c.data.materials.append(COLLAR); c.name = "collar"
# legs: origin at the top so they swing
def leg(name, x, y, front):
    top = Vector((x, y, 0.62)); knee = Vector((x, y + (0.02 if front else -0.06), 0.3)); foot = Vector((x, y + (0.04 if front else 0.0), 0.035))
    parts = [taper(top, knee, 0.06 if front else 0.075, 0.035, TAN), taper(knee, foot, 0.033, 0.028, TAN),
             blob(foot + Vector((0, 0.03, 0)), (0.035, 0.05, 0.025), TAN)]
    return join(parts, name, top)
legs = [leg("leg_fl", 0.08, 0.36, True), leg("leg_fr", -0.08, 0.36, True), leg("leg_bl", 0.085, -0.3, False), leg("leg_br", -0.085, -0.3, False)]
tail = join([taper((0, -0.42, 0.66), (0, -0.75, 0.42), 0.045, 0.02, BLACK, 8)], "tail", (0, -0.42, 0.66))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True)
print("dog", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons), "tris")
