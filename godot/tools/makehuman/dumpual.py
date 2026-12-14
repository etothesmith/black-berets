import bpy, sys, json
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/home/claude/bb2/assets/chars/UAL1_Standard.glb")
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
d={}
for b in arm.data.bones:
    d[b.name]={"parent": b.parent.name if b.parent else None, "head": list(arm.matrix_world@b.head_local), "tail": list(arm.matrix_world@b.tail_local)}
json.dump(d, open("/home/claude/mhtools/ual.json","w"))
print(len(d))
