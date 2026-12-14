class_name Sfx
extends Node
## Sound: positional one-shots from a pooled set of players, a looping street bed, and a
## two-layer score (stealth / alarm) that crossfades on the same groove.

static var me: Sfx
var _cache := {}
var _pool: Array[AudioStreamPlayer3D] = []
var _pool2d: Array[AudioStreamPlayer] = []
var _stealth: AudioStreamPlayer
var _alarm: AudioStreamPlayer
var _amb: AudioStreamPlayer
var _rain: AudioStreamPlayer
var _alarm_mix := 0.0
var _alarm_target := 0.0
var _music_on := false
var _duck := 0.0  # dips the music under big moments (flashbang ring)

const VARIANTS := {"step_concrete": 5, "step_wood": 5, "step_carpet": 5}

func _ready() -> void:
	me = self
	for i in 24:
		var p := AudioStreamPlayer3D.new(); p.unit_size = 6.0; p.max_distance = 60.0
		p.attenuation_filter_cutoff_hz = 6000.0; add_child(p); _pool.append(p)
	for i in 8:
		var p := AudioStreamPlayer.new(); add_child(p); _pool2d.append(p)
	_stealth = _loop_player("res://assets/music/score_stealth.ogg", -9.0)
	_alarm = _loop_player("res://assets/music/score_alarm.ogg", -80.0)
	_amb = _loop_player("res://assets/sfx/amb_city.ogg", -16.0)
	_rain = _loop_player("res://assets/sfx/amb_rain.ogg", -15.0)

func _loop_player(path: String, db: float) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new(); add_child(p)
	var s: AudioStreamOggVorbis = load(path)
	if s: s.loop = true
	p.stream = s; p.volume_db = db
	return p

func _stream(name: String) -> AudioStream:
	var key := name
	if VARIANTS.has(name): key = "%s_%03d" % [name, randi() % int(VARIANTS[name])]
	if not _cache.has(key):
		_cache[key] = load("res://assets/sfx/%s.ogg" % key)
	return _cache[key]

## Positional one-shot. pitch_var gives each repeat its own voice.
static func at(name: String, pos: Vector3, db := 0.0, pitch_var := 0.08) -> void:
	if me == null: return
	var s := me._stream(name)
	if s == null: return
	var best: AudioStreamPlayer3D = null
	for p in me._pool:
		if not p.playing: best = p; break
	if best == null: best = me._pool[randi() % me._pool.size()]
	best.stream = s; best.global_position = pos; best.volume_db = db
	best.pitch_scale = 1.0 + randf_range(-pitch_var, pitch_var)
	best.play()

## Non-positional (UI, radio voice, stingers).
static func ui(name: String, db := 0.0) -> void:
	if me == null: return
	var s := me._stream(name)
	if s == null: return
	for p in me._pool2d:
		if not p.playing:
			p.stream = s; p.volume_db = db; p.pitch_scale = 1.0; p.play(); return

static func start_music() -> void:
	if me == null or me._music_on: return
	me._music_on = true
	me._stealth.play(); me._alarm.play(); me._amb.play(); me._rain.play()

static func alarm(on: bool) -> void:
	if me: me._alarm_target = 1.0 if on else 0.0

static func duck(t: float) -> void:
	if me: me._duck = t if t <= 0.0 or t > 100.0 else max(me._duck, t)

static func stop_music() -> void:
	if me:
		me._stealth.stop(); me._alarm.stop(); me._music_on = false

func _process(dt: float) -> void:
	_alarm_mix += (_alarm_target - _alarm_mix) * (1.0 - exp(-1.5 * dt))
	_duck = max(0.0, _duck - dt)
	var d := -14.0 * clampf(_duck, 0.0, 1.0)
	_stealth.volume_db = linear_to_db(max(0.0005, 1.0 - _alarm_mix)) - 9.0 + d
	_alarm.volume_db = linear_to_db(max(0.0005, _alarm_mix)) - 7.0 + d
	# keep both layers on the same bar
	if _music_on and absf(_alarm.get_playback_position() - _stealth.get_playback_position()) > 0.08:
		_alarm.seek(_stealth.get_playback_position())
