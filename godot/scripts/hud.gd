class_name Hud
extends CanvasLayer
## Phone HUD: squad bar, objectives, comms log, context menus, view toggle, close-view joystick + action buttons,
## briefing and the end-of-mission report.

var game: Node
var root: Control
var squad_box: HBoxContainer
var obj_label: RichTextLabel
var comms: VBoxContainer
var menu_panel: PanelContainer
var plan_btn: Button
var ability_btn: Button
var _plan_tint: ColorRect
var _plan_bar: Label
var tac_buttons: Control
var close_buttons: Control
var stick: Control
var stick_knob: Control
var stick_vec := Vector2.ZERO
var run_lock := false
var _stick_ms := -10000
var _stick_fr := -100
var menu_btn: Button
var _op: PanelContainer
var stick_touch := -1
var stick_center := Vector2.ZERO
var run_toggle := false
var brief: Control
var white: ColorRect
var alarm_bar: ColorRect
var pings: Array = []
var font_big := 30
const GOLD := Color(0.98, 0.82, 0.38)
const INK := Color(0.06, 0.05, 0.05, 0.86)

func _style(bg: Color, border := Color(0, 0, 0, 0), r := 10) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = bg; s.set_corner_radius_all(r)
	if border.a > 0: s.border_color = border; s.set_border_width_all(2)
	s.content_margin_left = 14; s.content_margin_right = 14; s.content_margin_top = 8; s.content_margin_bottom = 8
	return s

func _btn(text: String, cb: Callable, w := 150, h := 64, col := Color(0.12, 0.11, 0.1, 0.88)) -> Button:
	var b := Button.new(); b.text = text; b.custom_minimum_size = Vector2(w, h)
	b.add_theme_font_size_override("font_size", 24)
	b.add_theme_stylebox_override("normal", _style(col, Color(1, 1, 1, 0.18)))
	b.add_theme_stylebox_override("hover", _style(col.lightened(0.12), GOLD))
	b.add_theme_stylebox_override("pressed", _style(GOLD.darkened(0.3), GOLD))
	b.add_theme_color_override("font_color", Color(0.96, 0.93, 0.86))
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(func(): Sfx.ui("ui_click", -10.0))
	b.pressed.connect(cb)
	return b

func build() -> void:
	if "nohud" in OS.get_cmdline_user_args(): visible = false
	root = Control.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(root)
	# objectives (top-left)
	var op := PanelContainer.new(); op.add_theme_stylebox_override("panel", _style(INK)); op.position = Vector2(14, 12); root.add_child(op); _op = op
	obj_label = RichTextLabel.new(); obj_label.bbcode_enabled = true; obj_label.fit_content = true; obj_label.custom_minimum_size = Vector2(470, 10)
	obj_label.add_theme_font_size_override("normal_font_size", 20); obj_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	op.add_child(obj_label); op.mouse_filter = Control.MOUSE_FILTER_IGNORE
	# alarm strip
	alarm_bar = ColorRect.new(); alarm_bar.color = Color(0.9, 0.1, 0.1, 0.0); alarm_bar.set_anchors_preset(Control.PRESET_TOP_WIDE); alarm_bar.custom_minimum_size = Vector2(0, 6); alarm_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(alarm_bar)
	# comms (top-center/right)
	comms = VBoxContainer.new(); comms.position = Vector2(520, 14); comms.custom_minimum_size = Vector2(620, 0); comms.mouse_filter = Control.MOUSE_FILTER_IGNORE
	comms.set_anchors_preset(Control.PRESET_TOP_RIGHT); comms.offset_left = -760; comms.offset_right = -20
	root.add_child(comms)
	# squad bar (bottom-left)
	squad_box = HBoxContainer.new(); squad_box.add_theme_constant_override("separation", 10)
	squad_box.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); squad_box.offset_left = 14; squad_box.offset_top = -150; squad_box.offset_bottom = -14
	root.add_child(squad_box)
	refresh_squad()
	# tactics buttons (right)
	tac_buttons = VBoxContainer.new(); (tac_buttons as VBoxContainer).add_theme_constant_override("separation", 10)
	tac_buttons.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT); tac_buttons.offset_left = -190; tac_buttons.offset_top = -528; tac_buttons.offset_right = -14; tac_buttons.offset_bottom = -14
	root.add_child(tac_buttons)
	var mb := _btn("MENU", func(): toggle_pause(), 110, 58, Color(0.08, 0.08, 0.1, 0.85))
	mb.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); mb.position = Vector2(770 if Campaign.m().get("crew", []).size() >= 5 else 640, -82); root.add_child(mb); menu_btn = mb
	plan_btn = _btn("PLAN", func(): game.toggle_plan(), 170, 64, Color(0.12, 0.2, 0.4, 0.92))
	tac_buttons.add_child(plan_btn)
	ability_btn = _btn("ABILITY", func(): game.use_ability(), 170, 64, Color(0.35, 0.25, 0.05, 0.92))
	ability_btn.visible = false
	tac_buttons.add_child(ability_btn)
	tac_buttons.move_child(ability_btn, 0)
	tac_buttons.add_child(_btn("HANDS UP!", func(): game.shout(game.leader), 170, 64, Color(0.45, 0.12, 0.08, 0.9)))
	tac_buttons.add_child(_btn("CROUCH", func():
		var c = not game.selected.any(func(u): return u.crouched)
		for u in game.selected: u.crouched = c
		refresh_squad(), 170))
	tac_buttons.add_child(_btn("RUN HERE…", func(): run_toggle = not run_toggle; say("", "Next move order: " + ("RUN" if run_toggle else "walk"), 1.5), 170))
	tac_buttons.add_child(_btn("ROTATE", func(): game.cam_yaw += PI / 4, 170))
	tac_buttons.add_child(_btn("CLOSE VIEW", func(): game.set_view("close"), 170, 64, Color(0.1, 0.25, 0.14, 0.9)))
	# close view controls
	close_buttons = Control.new(); close_buttons.set_anchors_preset(Control.PRESET_FULL_RECT); close_buttons.mouse_filter = Control.MOUSE_FILTER_IGNORE; close_buttons.visible = false
	root.add_child(close_buttons)
	var cb := VBoxContainer.new(); cb.add_theme_constant_override("separation", 10)
	cb.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT); cb.offset_left = -200; cb.offset_top = -470; cb.offset_right = -14; cb.offset_bottom = -14
	close_buttons.add_child(cb)
	cb.add_child(_btn("FIRE", func(): game.close_fire(), 180, 96, Color(0.5, 0.1, 0.06, 0.92)))
	cb.add_child(_btn("HANDS UP!", func(): game.shout(game.leader), 180, 64, Color(0.4, 0.14, 0.08, 0.9)))
	cb.add_child(_btn("ACT", func(): game.close_act(), 180, 64))
	cb.add_child(_btn("CROUCH", func(): if game.leader: game.leader.crouched = not game.leader.crouched, 180))
	cb.add_child(_btn("TACTICS VIEW", func(): game.set_view("tactics"), 180, 64, Color(0.1, 0.25, 0.14, 0.9)))
	# joystick
	stick = Control.new(); stick.set_anchors_preset(Control.PRESET_BOTTOM_LEFT); stick.offset_left = 30; stick.offset_top = -420; stick.offset_right = 330; stick.offset_bottom = -170
	stick.mouse_filter = Control.MOUSE_FILTER_STOP; close_buttons.add_child(stick)
	var ring := Panel.new(); ring.add_theme_stylebox_override("panel", _style(Color(1, 1, 1, 0.08), Color(1, 1, 1, 0.3), 110)); ring.size = Vector2(220, 220); ring.position = Vector2(40, 15); ring.mouse_filter = Control.MOUSE_FILTER_IGNORE; stick.add_child(ring)
	stick_knob = Panel.new(); stick_knob.add_theme_stylebox_override("panel", _style(Color(GOLD, 0.6), Color(1, 1, 1, 0.6), 45)); stick_knob.size = Vector2(90, 90); stick_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE; stick.add_child(stick_knob)
	stick_center = Vector2(150, 125); stick_knob.position = stick_center - Vector2(45, 45)
	stick.gui_input.connect(_stick_input)
	var cross := Label.new(); cross.text = "+"; cross.add_theme_font_size_override("font_size", 40); cross.add_theme_color_override("font_color", Color(1, 1, 1, 0.7))
	cross.set_anchors_preset(Control.PRESET_CENTER); cross.position = Vector2(-10, -45); cross.mouse_filter = Control.MOUSE_FILTER_IGNORE
	close_buttons.add_child(cross)
	cross.anchor_top = 0.45; cross.anchor_bottom = 0.45
	# flash overlay
	white = ColorRect.new(); white.color = Color(1, 1, 1, 0); white.set_anchors_preset(Control.PRESET_FULL_RECT); white.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(white)
	set_view("tactics")

func refresh_squad() -> void:
	if ability_btn:
		var ab: String = game.ability_for(game.selected[0]) if game.selected.size() == 1 else ""
		ability_btn.visible = ab != ""
		ability_btn.text = ab
	if squad_box == null: return
	for c in squad_box.get_children(): c.queue_free()
	for u in game.crew:
		var sel: bool = game.selected.has(u)
		var p := PanelContainer.new()
		p.add_theme_stylebox_override("panel", _style(Color(0.08, 0.07, 0.06, 0.88), GOLD if sel else Color(1, 1, 1, 0.15), 10))
		var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 2); p.add_child(v)
		var tr := TextureRect.new(); tr.texture = load("res://assets/ui/portrait_%s.png" % u.key); tr.custom_minimum_size = Vector2(92, 80)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		if not u.alive(): tr.modulate = Color(0.4, 0.3, 0.3)
		v.add_child(tr)
		var nm := Label.new(); nm.text = u.nick + (" ·low" if u.crouched else ""); nm.add_theme_font_size_override("font_size", 18); nm.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		nm.add_theme_color_override("font_color", GOLD if sel else Color(0.9, 0.88, 0.8)); v.add_child(nm)
		var hp := ProgressBar.new(); hp.max_value = 100; hp.value = max(0, u.hp); hp.show_percentage = false; hp.custom_minimum_size = Vector2(92, 7)
		var fill := StyleBoxFlat.new(); fill.bg_color = Color(0.3, 0.9, 0.4) if u.hp > 50 else Color(0.95, 0.5, 0.2); hp.add_theme_stylebox_override("fill", fill)
		v.add_child(hp)
		p.gui_input.connect(func(ev):
			if (ev is InputEventScreenTouch and ev.pressed) or (ev is InputEventMouseButton and ev.pressed):
				if u.alive():
					if game.selected.size() == 1 and game.selected[0] == u: game.focus(u)
					game.select([u]))
		squad_box.add_child(p)
	var all := _btn("ALL", func(): game.select(game.crew.filter(func(c): return c.alive())), 86, 120)
	squad_box.add_child(all)

func set_view(v: String) -> void:
	if tac_buttons == null: return
	tac_buttons.visible = v == "tactics"
	close_buttons.visible = v == "close"
	squad_box.visible = true

func set_objectives(lines: Array, arrests: int, flashes: int, charges: int) -> void:
	var t := "[b][color=#f6d26a]%s · %s[/color][/b]\n" % [Campaign.m().title.to_upper(), {0: "WEST OAKLAND · SPRING 1969", 1: "LOS ANGELES · DEC 1969", 2: "LA HARBOR · DEC 1969", 3: "CHICAGO · DEC 1969", 4: "CHICAGO · DEC 1969", 5: "HARLEM · FEB 1970", 6: "BROOKLYN · MAR 1970", 7: "ALGIERS · OCT 1970"}.get(Campaign.current, "")]
	for l in lines:
		if l[1] == "—": continue
		t += ("[color=#7dff9a]DONE[/color]  [color=#9a9a8a]%s[/color]\n" % l[1]) if l[0] else ("[color=#f6d26a]•[/color] %s\n" % l[1])
	t += "[color=#c8c0b0]Arrests %d   ·   Flashbangs %d   ·   Charges %d[/color]" % [arrests, flashes, charges]
	obj_label.text = t

func say(who: String, text: String, t := 3.0, col := Color(0.95, 0.9, 0.8)) -> void:
	print("[%.1f] %s: %s" % [game.time if game else 0.0, who, text])
	if comms == null: return
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", _style(INK)); p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var l := RichTextLabel.new(); l.bbcode_enabled = true; l.fit_content = true; l.custom_minimum_size = Vector2(700, 0); l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.add_theme_font_size_override("normal_font_size", 22)
	l.text = ("[color=#%s][b]%s[/b][/color]  " % [col.to_html(false), who] if who != "" else "") + text
	if who == "CAPTAIN":
		var hb := HBoxContainer.new(); hb.add_theme_constant_override("separation", 10); hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var pic := TextureRect.new(); pic.texture = load("res://assets/ui/portrait_overlord.png"); pic.custom_minimum_size = Vector2(64, 64)
		pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; pic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; pic.mouse_filter = Control.MOUSE_FILTER_IGNORE
		l.custom_minimum_size = Vector2(630, 0)
		hb.add_child(pic); hb.add_child(l); p.add_child(hb)
	else:
		p.add_child(l)
	comms.add_child(p)
	while comms.get_child_count() > 4: comms.get_child(0).queue_free(); comms.remove_child(comms.get_child(0))
	var tw := p.create_tween(); tw.tween_interval(t); tw.tween_property(p, "modulate:a", 0.0, 0.6); tw.tween_callback(p.queue_free)

func menu(sp: Vector2, items: Array, title := "") -> void:
	close_menu()
	menu_panel = PanelContainer.new(); menu_panel.add_theme_stylebox_override("panel", _style(Color(0.05, 0.04, 0.04, 0.94), GOLD, 12))
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 8); menu_panel.add_child(v)
	if title != "":
		var l := Label.new(); l.text = title; l.add_theme_font_size_override("font_size", 22); l.add_theme_color_override("font_color", GOLD); v.add_child(l)
	var cols := 2 if items.size() > 4 else 1
	var holder: Container = v
	if cols == 2:
		var g := GridContainer.new(); g.columns = 2; g.add_theme_constant_override("h_separation", 8); g.add_theme_constant_override("v_separation", 8); v.add_child(g); holder = g
	for it in items:
		var cb: Callable = it[1]
		var b := _btn(it[0], func(): close_menu(); cb.call(), 330 if cols == 1 else 300, 58)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.add_theme_font_size_override("font_size", 22)
		holder.add_child(b)
	root.add_child(menu_panel)
	await get_tree().process_frame
	var vs := root.get_viewport_rect().size
	menu_panel.position = Vector2(clamp(sp.x + 16, 10, vs.x - menu_panel.size.x - 10), clamp(sp.y - menu_panel.size.y / 2, 10, vs.y - menu_panel.size.y - 10))

func close_menu() -> void:
	if menu_panel and is_instance_valid(menu_panel): menu_panel.queue_free()
	menu_panel = null

func ping(p: Vector3, col: Color) -> void:
	var mi := MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.25; tm.outer_radius = 0.32; mi.mesh = tm
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = col; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mi.material_override = m; mi.position = p + Vector3(0, 0.05, 0); mi.scale = Vector3(1, 0.05, 1)
	game.add_child(mi)
	var tw := mi.create_tween(); tw.tween_property(mi, "scale", Vector3(2.4, 0.05, 2.4), 0.5); tw.parallel().tween_property(m, "albedo_color:a", 0.0, 0.5); tw.tween_callback(mi.queue_free)

func flash_white(t: float) -> void:
	white.color.a = 1.0
	var tw := white.create_tween(); tw.tween_property(white, "color:a", 0.0, t)

func alarm(on: bool) -> void:
	alarm_bar.custom_minimum_size.y = 10 if on else 0

func tick(_dt: float) -> void:
	if game.alarm_raised:
		alarm_bar.color.a = 0.5 + 0.4 * sin(Time.get_ticks_msec() * 0.008)
	if game.view == "close":
		var run := run_lock or stick_vec.length() > 0.85
		game.close_move(stick_vec, run)
	# refresh hp occasionally
	if Engine.get_process_frames() % 20 == 0: refresh_squad()

func _stick_input(ev: InputEvent) -> void:
	if ev is InputEventScreenTouch:
		if ev.pressed and stick_touch == -1:
			stick_touch = ev.index; _stick_set(ev.position)
			# double-tap the stick to lock running on (and again to walk)
			var now := Time.get_ticks_msec()
			var fr := Engine.get_process_frames()
			if now - _stick_ms < 500 or fr - _stick_fr <= 6:
				run_lock = not run_lock; _stick_ms = -10000; _stick_fr = -100
				say("", "Running" if run_lock else "Walking", 1.0)
				stick_knob.add_theme_stylebox_override("panel", _style(Color(1.0, 0.45, 0.15, 0.8) if run_lock else Color(GOLD, 0.6), Color(1, 1, 1, 0.6), 45))
			else: _stick_ms = now; _stick_fr = fr
		elif not ev.pressed and ev.index == stick_touch:
			stick_touch = -1; stick_vec = Vector2.ZERO; stick_knob.position = stick_center - Vector2(45, 45)
	elif ev is InputEventScreenDrag and ev.index == stick_touch:
		_stick_set(ev.position)
	stick.accept_event()

## Portrait phones: comms drop below the objectives, MENU moves above the squad bar.
func layout(portrait: bool) -> void:
	if comms == null: return
	if portrait:
		comms.set_anchors_preset(Control.PRESET_TOP_WIDE); comms.offset_left = 14; comms.offset_right = -14; comms.offset_top = 150; comms.custom_minimum_size = Vector2(0, 0)
		if menu_btn: menu_btn.position = Vector2(14, -232)
		if _op: _op.scale = Vector2(0.95, 0.95)
	else:
		comms.set_anchors_preset(Control.PRESET_TOP_RIGHT); comms.offset_left = -760; comms.offset_right = -20; comms.offset_top = 14; comms.custom_minimum_size = Vector2(620, 0)
		if menu_btn: menu_btn.position = Vector2(770 if Campaign.m().get("crew", []).size() >= 5 else 640, -82)
		if _op: _op.scale = Vector2.ONE

func _stick_set(p: Vector2) -> void:
	var d := (p - stick_center).limit_length(110.0)
	stick_knob.position = stick_center + d - Vector2(45, 45)
	stick_vec = d / 110.0

# ------------------------------------------------------------------ briefing / end
func show_briefing() -> void:
	brief = Control.new(); brief.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(brief)
	var M := Campaign.m()
	var bg := TextureRect.new(); bg.texture = load(M.brief_bg) if ResourceLoader.exists(M.brief_bg) else load("res://assets/ui/mission_m1.jpg"); bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; brief.add_child(bg)
	var shade := ColorRect.new(); shade.color = Color(0, 0, 0, 0.55); shade.set_anchors_preset(Control.PRESET_FULL_RECT); brief.add_child(shade)
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", _style(Color(0.05, 0.04, 0.03, 0.9), GOLD, 14))
	p.set_anchors_preset(Control.PRESET_CENTER); p.offset_left = -520; p.offset_right = 520; p.offset_top = -330; p.offset_bottom = 330
	brief.add_child(p)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 14); p.add_child(v)
	var t := Label.new(); t.text = "BLACK BERETS"; t.add_theme_font_size_override("font_size", 54); t.add_theme_color_override("font_color", GOLD); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t)
	# mission tabs
	var tabs := GridContainer.new(); tabs.columns = 4 if Campaign.MISSIONS.size() > 6 else Campaign.MISSIONS.size()
	tabs.add_theme_constant_override("h_separation", 10); tabs.add_theme_constant_override("v_separation", 8)
	var tw := 236 if tabs.columns == 4 else 158
	var tcc := CenterContainer.new(); v.add_child(tcc); tcc.add_child(tabs)
	for k in Campaign.MISSIONS:
		var on: bool = k == Campaign.current
		var tb := _btn("%d · %s" % [k, Campaign.MISSIONS[k].title.to_upper()], func():
			if Campaign.current != k:
				Campaign.current = k; game.get_tree().reload_current_scene(), 158, 56, Color(0.45, 0.12, 0.08, 0.95) if on else Color(0.12, 0.12, 0.14, 0.9))
		tb.add_theme_font_size_override("font_size", 15); tb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		tb.custom_minimum_size = Vector2(tw, 44 if tabs.columns == 4 else 56)
		tabs.add_child(tb)
	var st := Label.new(); st.text = M.place; st.add_theme_font_size_override("font_size", 24); st.add_theme_color_override("font_color", GOLD); st.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(st)
	var b := RichTextLabel.new(); b.bbcode_enabled = true; b.fit_content = true; b.custom_minimum_size = Vector2(980, 0); b.add_theme_font_size_override("normal_font_size", 22); b.add_theme_font_size_override("bold_font_size", 22)
	b.text = M.story + "\n\n[color=#f6d26a]• " + M.goals + "[/color]\n\n[b]Tactics view:[/b] tap a crew member to select, tap the ground to move, [b]double-tap to run[/b]. Tap a selected crew member for their orders; tap anything with a [b]gold diamond[/b] (lamps, cars, dumpsters, hydrants, manholes…) to use it; press and hold the ground for more orders. Tap a [b]door[/b] for SWAT entries — Stack up, Open & clear, Flash & clear, Breach & clear (Otis), Pick lock (Tide). Tap a guard to shout, sneak up, or zip-tie.\n[b]Close view:[/b] left stick moves, drag right side to look, FIRE / HANDS UP! / ACT.\nGuards see in cones — crouch in the dark. [b]PLAN[/b] freezes time: give each crew member one action, then GO!\n[b]Abilities:[/b] select one crew member — Deacon WHISTLES guards over, Sol fires silent SLEEPER rounds, Otis throws FIRECRACKERS to pull guards away. Knocked-out guards can be [b]carried[/b] and hidden in the dark." + ("\n[b]Tide[/b] swims: tap the water. Guards can't see a swimmer beyond a few metres, but the patrol boat's searchlight can. Next to the target hull, his ability becomes LIMPET." if Campaign.m().get("crew", []).any(func(c): return c[0] == "drift") else "")
	var sc := ScrollContainer.new(); sc.custom_minimum_size = Vector2(980, 290 if Campaign.MISSIONS.size() > 6 else 330); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; v.add_child(sc)
	var inner := VBoxContainer.new(); inner.add_theme_constant_override("separation", 12); sc.add_child(inner)
	b.custom_minimum_size = Vector2(950, 0); inner.add_child(b)
	var hist := RichTextLabel.new(); hist.bbcode_enabled = true; hist.fit_content = true; hist.custom_minimum_size = Vector2(950, 0)
	hist.add_theme_font_size_override("normal_font_size", 20); hist.add_theme_font_size_override("bold_font_size", 20)
	hist.text = "[color=#bcd7ff]" + M.history + "[/color]"; inner.add_child(hist)
	var go := _btn("BEGIN MISSION", func():
		if Campaign.CHAPTERS.has(Campaign.current) and not Campaign.chapter_seen.get(Campaign.current, false):
			Campaign.chapter_seen[Campaign.current] = true
			brief.visible = false
			story(Campaign.CHAPTERS[Campaign.current], func(): game.start())
		else:
			game.start(), 360, 76, Color(0.45, 0.12, 0.08, 0.95)); go.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	v.add_child(go)

func hide_briefing() -> void:
	if brief: brief.queue_free(); brief = null

func show_end(win: bool, rows: Array, score: int) -> void:
	var e := ColorRect.new(); e.color = Color(0, 0, 0, 0.72); e.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(e)
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", _style(Color(0.05, 0.04, 0.03, 0.95), GOLD, 14))
	p.set_anchors_preset(Control.PRESET_CENTER); p.offset_left = -430; p.offset_right = 430; p.offset_top = -300; p.offset_bottom = 300; e.add_child(p)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 10); p.add_child(v)
	var t := Label.new(); t.text = "MISSION COMPLETE" if win else "MISSION FAILED"; t.add_theme_font_size_override("font_size", 48)
	t.add_theme_color_override("font_color", GOLD if win else Color(1, 0.4, 0.35)); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t)
	for r in rows:
		var h := HBoxContainer.new(); var a := Label.new(); a.text = r[0]; a.add_theme_font_size_override("font_size", 24); a.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var b := Label.new(); b.text = ("+%d" % r[1]) if r[1] >= 0 else str(r[1]); b.add_theme_font_size_override("font_size", 24)
		b.add_theme_color_override("font_color", Color(0.5, 1, 0.6) if r[1] >= 0 else Color(1, 0.5, 0.45))
		h.add_child(a); h.add_child(b); v.add_child(h)
	var grade := "A" if score >= 100 else ("B" if score >= 75 else ("C" if score >= 50 else ("D" if score >= 25 else "F")))
	var s := Label.new(); s.text = "SCORE %d   ·   RATING %s" % [score, grade]; s.add_theme_font_size_override("font_size", 34); s.add_theme_color_override("font_color", GOLD); s.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(s)
	var row := HBoxContainer.new(); row.alignment = BoxContainer.ALIGNMENT_CENTER; row.add_theme_constant_override("separation", 18); v.add_child(row)
	var again := _btn("PLAY AGAIN", func(): game.get_tree().reload_current_scene(), 300, 70, Color(0.22, 0.2, 0.2, 0.95))
	row.add_child(again)
	if win and Campaign.has_next():
		var nx := _btn("NEXT MISSION", func(): Campaign.current += 1; game.get_tree().reload_current_scene(), 320, 70, Color(0.45, 0.12, 0.08, 0.95))
		row.add_child(nx)
	elif win and not Campaign.has_next():
		var ep := _btn("EPILOGUE", func(): story(Campaign.EPILOGUE, func(): stamp("BLACK BERETS · SURVIVAL PENDING REVOLUTION")), 320, 70, Color(0.45, 0.12, 0.08, 0.95))
		row.add_child(ep)


## Big centred stamp for SWAT beats ("LOBBY — CLEAR").
func stamp(text: String) -> void:
	var l := Label.new(); l.text = text
	l.add_theme_font_size_override("font_size", 46)
	l.add_theme_color_override("font_color", Color(0.55, 1.0, 0.6))
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9)); l.add_theme_constant_override("outline_size", 12)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.set_anchors_preset(Control.PRESET_CENTER_TOP); l.position.y = 150
	l.size = Vector2(900, 60); l.position.x = -450
	add_child(l)
	l.pivot_offset = Vector2(450, 30); l.scale = Vector2(1.6, 1.6); l.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(l, "scale", Vector2.ONE, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(l, "modulate:a", 1.0, 0.12)
	tw.tween_interval(1.4)
	tw.tween_property(l, "modulate:a", 0.0, 0.5)
	tw.tween_callback(l.queue_free)

## Lower-third title card for the opening shot.
func title_card(title: String, sub: String) -> void:
	var box := VBoxContainer.new(); add_child(box)
	box.position = Vector2(60, get_viewport().get_visible_rect().size.y * 0.42)
	var bar := ColorRect.new(); bar.color = GOLD; bar.custom_minimum_size = Vector2(120, 5); box.add_child(bar)
	var t := Label.new(); t.text = title; t.add_theme_font_size_override("font_size", 64)
	t.add_theme_color_override("font_color", Color(0.97, 0.93, 0.85))
	t.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8)); t.add_theme_constant_override("outline_size", 10)
	box.add_child(t)
	var st := Label.new(); st.text = sub; st.add_theme_font_size_override("font_size", 28)
	st.add_theme_color_override("font_color", GOLD); box.add_child(st)
	box.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(box, "modulate:a", 1.0, 0.6)
	tw.tween_interval(3.0)
	tw.tween_property(box, "modulate:a", 0.0, 0.8)
	tw.tween_callback(box.queue_free)


## Showdown look: time frozen, cool tint, banner, PLAN becomes GO!
func plan_mode(on: bool) -> void:
	if _plan_tint == null:
		_plan_tint = ColorRect.new(); _plan_tint.color = Color(0.1, 0.25, 0.55, 0.16)
		_plan_tint.set_anchors_preset(Control.PRESET_FULL_RECT); _plan_tint.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(_plan_tint); move_child(_plan_tint, 0)
		_plan_bar = Label.new(); _plan_bar.text = "SHOWDOWN · time frozen — one action per crew member, then GO!"
		_plan_bar.add_theme_font_size_override("font_size", 28); _plan_bar.add_theme_color_override("font_color", Color(0.75, 0.9, 1.0))
		_plan_bar.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9)); _plan_bar.add_theme_constant_override("outline_size", 8)
		var vs := get_viewport().get_visible_rect().size
		_plan_bar.position = Vector2((vs.x - 220) * 0.5 - 420, vs.y - 196); _plan_bar.size = Vector2(840, 40)
		_plan_bar.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _plan_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(_plan_bar)
	_plan_tint.visible = on; _plan_bar.visible = on
	plan_btn.text = "GO!" if on else "PLAN"
	plan_btn.add_theme_stylebox_override("normal", _style(Color(0.15, 0.45, 0.2, 0.95) if on else Color(0.12, 0.2, 0.4, 0.92), GOLD if on else Color(1, 1, 1, 0.18)))


# ------------------------------------------------------------------ pause menu (Esc / ☰)
var _pause: Control
func toggle_pause() -> void:
	if _pause:
		_pause.queue_free(); _pause = null; game.paused = false; return
	if brief or game.ended: return
	game.paused = true
	_pause = ColorRect.new(); (_pause as ColorRect).color = Color(0, 0, 0, 0.6); _pause.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(_pause)
	var p := PanelContainer.new(); p.add_theme_stylebox_override("panel", _style(Color(0.05, 0.04, 0.03, 0.95), GOLD, 14))
	p.set_anchors_preset(Control.PRESET_CENTER); p.offset_left = -230; p.offset_right = 230; p.offset_top = -230; p.offset_bottom = 230; _pause.add_child(p)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 12); v.alignment = BoxContainer.ALIGNMENT_CENTER; p.add_child(v)
	var t := Label.new(); t.text = "PAUSED"; t.add_theme_font_size_override("font_size", 44); t.add_theme_color_override("font_color", GOLD); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(t)
	v.add_child(_btn("RESUME", func(): toggle_pause(), 380, 64, Color(0.1, 0.25, 0.14, 0.95)))
	v.add_child(_btn("RESTART MISSION", func(): game.get_tree().reload_current_scene(), 380, 64))
	v.add_child(_btn("MISSION SELECT", func(): game.get_tree().reload_current_scene(), 380, 64))
	if Gfx.capable():
		var gb: Button
		gb = _btn("GRAPHICS: %s" % Gfx.tier().to_upper(), func():
			Gfx.cycle(); gb.text = "GRAPHICS: %s (restart to apply)" % Gfx.tier().to_upper(), 380, 64, Color(0.12, 0.2, 0.4, 0.92))
		v.add_child(gb)

func _unhandled_key_input(ev: InputEvent) -> void:
	if ev is InputEventKey and ev.pressed and not ev.echo and ev.keycode == KEY_ESCAPE: toggle_pause()


# ------------------------------------------------------------------ title screen & story panels
func show_title(next: Callable) -> void:
	var t := Control.new(); t.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(t)
	var bg := TextureRect.new(); bg.texture = load("res://assets/ui/title.jpg"); bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; t.add_child(bg)
	var shade := ColorRect.new(); shade.color = Color(0, 0, 0, 0.35); shade.set_anchors_preset(Control.PRESET_FULL_RECT); t.add_child(shade)
	var v := VBoxContainer.new(); v.set_anchors_preset(Control.PRESET_CENTER_BOTTOM); v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.position = Vector2(-400, -330); v.size = Vector2(800, 300); v.add_theme_constant_override("separation", 6); t.add_child(v)
	var a := Label.new(); a.text = "BLACK BERETS"; a.add_theme_font_size_override("font_size", 96); a.add_theme_color_override("font_color", GOLD)
	a.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9)); a.add_theme_constant_override("outline_size", 18); a.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(a)
	var b := Label.new(); b.text = "SURVIVAL PENDING REVOLUTION"; b.add_theme_font_size_override("font_size", 30); b.add_theme_color_override("font_color", Color(0.95, 0.9, 0.82))
	b.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9)); b.add_theme_constant_override("outline_size", 10); b.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(b)
	var sp := Control.new(); sp.custom_minimum_size = Vector2(0, 24); v.add_child(sp)
	var play := _btn("PLAY", func(): t.queue_free(); next.call(), 320, 76, Color(0.45, 0.12, 0.08, 0.95)); play.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	v.add_child(play)
	bg.pivot_offset = get_viewport().get_visible_rect().size * 0.5
	var tw := bg.create_tween().set_loops(); tw.tween_property(bg, "scale", Vector2(1.06, 1.06), 14.0); tw.tween_property(bg, "scale", Vector2(1.0, 1.0), 14.0)

## Illustrated story panels: slow push-in on each painting, typed caption, tap to advance.
func story(panels: Array, done: Callable) -> void:
	var s := Control.new(); s.set_anchors_preset(Control.PRESET_FULL_RECT); root.add_child(s)
	var black := ColorRect.new(); black.color = Color(0, 0, 0); black.set_anchors_preset(Control.PRESET_FULL_RECT); s.add_child(black)
	var img := TextureRect.new(); img.set_anchors_preset(Control.PRESET_FULL_RECT); img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; s.add_child(img)
	var vs := get_viewport().get_visible_rect().size
	img.pivot_offset = vs * 0.5
	var cap := PanelContainer.new(); cap.add_theme_stylebox_override("panel", _style(Color(0.04, 0.03, 0.03, 0.86), GOLD, 10))
	cap.position = Vector2(vs.x * 0.08, vs.y - 190); cap.size = Vector2(vs.x * 0.84, 150); s.add_child(cap)
	var txt := RichTextLabel.new(); txt.bbcode_enabled = true; txt.fit_content = true; txt.add_theme_font_size_override("normal_font_size", 28)
	txt.custom_minimum_size = Vector2(vs.x * 0.8, 110); cap.add_child(txt)
	var hint := Label.new(); hint.text = "tap to continue"; hint.add_theme_font_size_override("font_size", 18); hint.add_theme_color_override("font_color", Color(1, 1, 1, 0.55))
	hint.position = Vector2(vs.x * 0.5 - 70, vs.y - 34); s.add_child(hint)
	var skip := _btn("SKIP", func(): pass, 120, 52, Color(0.1, 0.1, 0.12, 0.85)); skip.position = Vector2(vs.x - 150, 24); s.add_child(skip)
	var state := {"i": -1, "tw": null}
	var show_next := func(self_ref: Callable) -> void:
		state.i += 1
		if state.i >= panels.size():
			var fo := s.create_tween(); fo.tween_property(s, "modulate:a", 0.0, 0.4); fo.tween_callback(func(): s.queue_free(); done.call())
			return
		img.texture = load(panels[state.i][0])
		img.scale = Vector2(1.0, 1.0); img.modulate.a = 0.0
		var t2 := s.create_tween(); t2.tween_property(img, "modulate:a", 1.0, 0.5)
		var drift := s.create_tween(); drift.tween_property(img, "scale", Vector2(1.08, 1.08), 9.0)
		txt.text = panels[state.i][1]; txt.visible_ratio = 0.0
		var ty := s.create_tween(); ty.tween_property(txt, "visible_ratio", 1.0, 0.025 * str(panels[state.i][1]).length())
		Sfx.ui("tick", -14.0)
	var adv := func() -> void:
		if txt.visible_ratio < 1.0: txt.visible_ratio = 1.0
		else: show_next.call(show_next)
	black.gui_input.connect(func(ev): if (ev is InputEventMouseButton and ev.pressed) or (ev is InputEventScreenTouch and ev.pressed): adv.call())
	img.gui_input.connect(func(ev): if (ev is InputEventMouseButton and ev.pressed) or (ev is InputEventScreenTouch and ev.pressed): adv.call())
	skip.pressed.connect(func(): state.i = panels.size() - 1; show_next.call(show_next))
	show_next.call(show_next)
