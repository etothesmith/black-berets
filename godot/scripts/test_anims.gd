extends SceneTree
func _init():
	for f in ["res://assets/chars/UAL1_Standard.glb", "res://assets/chars/UAL2_Standard.glb"]:
		if not ResourceLoader.exists(f): continue
		var n: Node = (load(f) as PackedScene).instantiate()
		var ap: AnimationPlayer = n.find_child("AnimationPlayer", true, false)
		print(f.get_file(), ": ", " ".join(ap.get_animation_list()))
	quit()
