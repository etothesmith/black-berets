"""Bind a posed MakeHuman body (npz from mhbuild.py) to the UAL skeleton and export a GLB.
usage: python mhbind.py -- in.npz out.glb target_tris"""
import bpy, bmesh, sys, numpy as np
from mathutils import Matrix, Vector

a = sys.argv[sys.argv.index("--") + 1:]
D = np.load(a[0]); OUT = a[1]; TRIS = int(a[2]) if len(a) > 2 else 14000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/home/claude/bb2/assets/chars/UAL1_Standard.glb")
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    bpy.data.objects.remove(o, do_unlink=True)
for act in list(bpy.data.actions): bpy.data.actions.remove(act)
if arm.animation_data: arm.animation_data_clear()

names = [str(n) for n in D["names"]]; P = D["P"]; has = D["has"]
pos = {n: Vector(P[i]) for i, n in enumerate(names) if has[i]}
inv = arm.matrix_world.inverted()

bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
for b in eb: b.use_connect = False
for b in eb:  # keep every bone's orientation, move it to the new joint
    if b.name not in pos: continue
    m = b.matrix.copy(); L = b.length
    m.translation = inv @ pos[b.name]
    b.matrix = m; b.length = L
# bone lengths: reach to the first child where there is one
for b in eb:
    if b.children:
        c = b.children[0]; d = (c.head - b.head).length
        if d > 0.005:
            m = b.matrix.copy(); b.length = d; b.matrix = m; b.length = d
bpy.ops.object.mode_set(mode="OBJECT")

# body mesh
V = D["V"]; F = D["F"]; FT = D["FT"]; VT = D["VT"]; W = D["W"]
me = bpy.data.meshes.new("Body")
me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F])
uv = me.uv_layers.new(name="UVMap")
li = 0
for poly in me.polygons:
    ft = FT[poly.index]
    for k, l in enumerate(poly.loop_indices):
        uv.data[l].uv = (VT[ft[k]][0], VT[ft[k]][1])
me.update()
body = bpy.data.objects.new("Body", me); bpy.context.collection.objects.link(body)
for i, n in enumerate(names):
    w = W[:, i]; idx = np.nonzero(w > 0.002)[0]
    if len(idx) == 0: continue
    g = body.vertex_groups.new(name=n)
    for v in idx: g.add([int(v)], float(w[v]), "REPLACE")
# drop unused verts (the base mesh carries helper geometry that is no longer referenced)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(me); bm.free()
mat = bpy.data.materials.new("Skin"); me.materials.append(mat)
for p in me.polygons: p.use_smooth = True
# decimate to the phone budget (vertex groups and UVs are kept)
bpy.context.view_layer.objects.active = body
tris = sum(len(p.vertices) - 2 for p in me.polygons)
dm = body.modifiers.new("dec", "DECIMATE"); dm.ratio = min(1.0, TRIS / tris)
bpy.ops.object.modifier_apply(modifier="dec")
body.parent = arm
am = body.modifiers.new("Armature", "ARMATURE"); am.object = arm

# eyes: white sclera, dark-brown iris, black pupil, looking forward (-Y)
img = bpy.data.images.new("eye", 8, 64)
px = []
for y in range(64):
    t = y / 63.0
    c = (0.02, 0.015, 0.01, 1) if t > 0.95 else ((0.16, 0.08, 0.04, 1) if t > 0.84 else (0.86, 0.84, 0.8, 1))
    for x in range(8): px += c
img.pixels = px; img.pack()
em = bpy.data.materials.new("Eye"); em.use_nodes = True
tn = em.node_tree.nodes.new("ShaderNodeTexImage"); tn.image = img
bsdf = em.node_tree.nodes["Principled BSDF"]
em.node_tree.links.new(tn.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.15
r = float(D["eyer"])
eye_objs = []
for e in D["eyes"]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=tuple(e), rotation=(np.pi / 2, 0, 0))
    o = bpy.context.active_object; o.data.materials.append(em); eye_objs.append(o)
    bpy.ops.object.shade_smooth()
bpy.ops.object.select_all(action="DESELECT")
for o in eye_objs: o.select_set(True)
bpy.context.view_layer.objects.active = eye_objs[0]
bpy.ops.object.join()
eyes = bpy.context.active_object; eyes.name = "Eyes"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
g = eyes.vertex_groups.new(name="Head"); g.add(list(range(len(eyes.data.vertices))), 1.0, "REPLACE")
eyes.parent = arm
am = eyes.modifiers.new("Armature", "ARMATURE"); am.object = arm

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_skins=True,
                          export_yup=True, use_selection=False)
print("tris", sum(len(p.vertices) - 2 for p in body.data.polygons), "->", OUT)
