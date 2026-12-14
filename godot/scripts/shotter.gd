extends Node
## test helper: wait N seconds of game time, run an optional setup expression, save a screenshot, quit
var out := "/tmp/s.png"
var wait := 3.0
func _ready():
	var a := OS.get_cmdline_user_args()
	for s in a:
		if s.begins_with("out="): out = s.substr(4)
		if s.begins_with("wait="): wait = float(s.substr(5))
	await get_tree().create_timer(wait).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(out)
	get_tree().quit()
