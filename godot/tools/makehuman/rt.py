import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/home/claude/bb2/assets/chars/UAL1_Standard.glb")
bpy.ops.export_scene.gltf(filepath="/tmp/rt.glb", export_format='GLB', export_animations=False)
