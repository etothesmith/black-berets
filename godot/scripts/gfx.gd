class_name Gfx
extends RefCounted
## Quality tiers. The phone/web build runs the Compatibility renderer; the PC build runs
## Forward+ and gets screen-space reflections, AO, indirect light, SDFGI, volumetric fog.

static var _tier := ""

static func high() -> bool:
	return RenderingServer.get_current_rendering_method() != "gl_compatibility" and tier() != "low"

static func capable() -> bool:
	return RenderingServer.get_current_rendering_method() != "gl_compatibility"

## "high" | "medium" | "low" — saved in user://settings.cfg (PC only)
static func tier() -> String:
	if _tier == "":
		var c := ConfigFile.new()
		_tier = "high"
		if c.load("user://settings.cfg") == OK: _tier = str(c.get_value("gfx", "tier", "high"))
	return _tier

static func cycle() -> String:
	var order := ["high", "medium", "low"]
	_tier = order[(order.find(tier()) + 1) % 3]
	var c := ConfigFile.new(); c.load("user://settings.cfg"); c.set_value("gfx", "tier", _tier); c.save("user://settings.cfg")
	return _tier

## Resolution scaling for the low tier (FSR upscale keeps edges crisp).
static func apply_viewport(vp: Viewport) -> void:
	if not capable(): return
	vp.use_debanding = true
	if tier() == "low":
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR; vp.scaling_3d_scale = 0.7
		vp.use_taa = false; vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
	else:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR; vp.scaling_3d_scale = 1.0
		# TAA on High settles SSR/SDFGI shimmer and smooths thin geometry (fences, rails, rain)
		vp.use_taa = tier() == "high"
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED if tier() == "high" else Viewport.SCREEN_SPACE_AA_FXAA

## Upgrade a level's Environment for PC. `night` picks fog/GI tuning for Central Ave.
static func upgrade(e: Environment, night: bool) -> void:
	if not high(): return
	e.ssr_enabled = true; e.ssr_max_steps = 96; e.ssr_fade_in = 0.1; e.ssr_fade_out = 2.0; e.ssr_depth_tolerance = 0.3
	e.ssao_enabled = true; e.ssao_radius = 1.4; e.ssao_intensity = 2.2; e.ssao_power = 1.6
	e.ssil_enabled = tier() == "high"; e.ssil_radius = 6.0; e.ssil_intensity = 1.0
	var med := tier() == "medium"
	e.sdfgi_enabled = not med; e.sdfgi_use_occlusion = true; e.sdfgi_cascades = 4; e.sdfgi_min_cell_size = 0.25
	e.sdfgi_energy = 0.9 if night else 1.0; e.sdfgi_bounce_feedback = 0.5
	e.volumetric_fog_enabled = true
	e.volumetric_fog_density = 0.02 if night else 0.0055
	e.volumetric_fog_albedo = Color(0.75, 0.8, 0.95) if night else Color(0.95, 0.8, 0.75)
	e.volumetric_fog_emission = Color(0.01, 0.012, 0.03) if night else Color(0.04, 0.025, 0.02)
	e.volumetric_fog_anisotropy = 0.55
	e.volumetric_fog_length = 80.0
	e.volumetric_fog_ambient_inject = 0.25
	e.fog_density *= 0.35
	e.glow_intensity = 0.55; e.glow_bloom = 0.03; e.glow_hdr_threshold = 1.2
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	e.adjustment_enabled = true; e.adjustment_contrast = 1.08; e.adjustment_saturation = 1.06

## Lights that should cast real shadows on PC (street lamps, room bulbs).
static func shadow(l: Light3D) -> void:
	if not high() or l == null or tier() != "high": return
	l.shadow_enabled = true; l.shadow_blur = 1.5
	l.light_volumetric_fog_energy = 1.6
