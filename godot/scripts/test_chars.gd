extends Node3D
func _ready():
	var env := WorldEnvironment.new(); var e := Environment.new(); e.background_mode=Environment.BG_COLOR; e.background_color=Color(0.22,0.23,0.27); e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color=Color(0.75,0.78,0.9); e.ambient_light_energy=0.7; e.tonemap_mode=Environment.TONE_MAPPER_FILMIC; env.environment=e; add_child(env)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees=Vector3(-40,25,0); sun.light_energy=1.1; add_child(sun)
	var args := OS.get_cmdline_user_args()
	var keys: PackedStringArray = (args[1] if args.size()>1 else "hawk,ghost,sparks,drift,veil,wren").split(",")
	var anim: String = args[2] if args.size()>2 else "Idle"
	var t0 := Time.get_ticks_msec()
	for i in keys.size():
		var m := Outfit.make(keys[i]); add_child(m); m.position.x = (i-(keys.size()-1)/2.0)*0.9
		var ap:AnimationPlayer = m.find_child("AnimationPlayer",true,false)
		ap.play(anim); ap.seek(0.5,true)
	print("build ms ", Time.get_ticks_msec()-t0)
	var cam := Camera3D.new(); add_child(cam); cam.fov=30; cam.position=Vector3(0,1.0,keys.size()*0.9/ (2*tan(deg_to_rad(15))*1.77)+1.5); cam.look_at(Vector3(0,0.9,0))
	if args.size() > 3 and args[3] == "face":
		cam.fov = 12; cam.position = Vector3(0.25, 1.62, 2.2); cam.look_at(Vector3(0, 1.55, 0))
	var g := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size=Vector2(30,30); g.mesh=pm; add_child(g)
	await get_tree().create_timer(0.4).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(args[0] if args.size()>0 else "/tmp/shot.png")
	get_tree().quit()
