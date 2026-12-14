extends Node3D
func _ready():
	var env := WorldEnvironment.new(); var e := Environment.new(); e.background_mode=Environment.BG_COLOR; e.background_color=Color(0.25,0.26,0.3); e.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color=Color(0.8,0.8,0.9); e.ambient_light_energy=0.8; env.environment=e; add_child(env)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees=Vector3(-40,25,0); add_child(sun)
	var rots := [Vector3(0,0,-90), Vector3(0,90,-90), Vector3(-90,0,-90), Vector3(0,-90,-90), Vector3(90,0,90), Vector3(0,180,-90)]
	for i in rots.size():
		var u := Unit.new()
		add_child(u)
		u.model = Outfit.make("hawk"); u.add_child(u.model)
		u.ap = u.model.find_child("AnimationPlayer",true,false); u.skel = u.model.find_child("Skeleton3D",true,false)
		u._attach_gun("SubmachineGun_1")
		u.gun.rotation_degrees = rots[i]
		u.position.x = (i-2.5)*1.0
		u.ap.play("Pistol_Aim_Neutral"); u.ap.seek(0.3,true)
		u.set_process(false)
	var cam := Camera3D.new(); add_child(cam); cam.position=Vector3(1.2,1.6,4.5); cam.look_at(Vector3(0,1.2,0))
	await get_tree().create_timer(0.4).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(OS.get_cmdline_user_args()[0])
	get_tree().quit()
