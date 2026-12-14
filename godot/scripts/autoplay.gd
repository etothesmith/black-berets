extends Node
## Scripted playthrough for testing: drives the squad through a full SWAT run and logs what happens.
var g
func _ready():
	g = get_parent()
	Engine.time_scale = 3.0
	await get_tree().create_timer(1.0).timeout
	g.start()
	var all = g.crew
	g.select(all)
	# cross the street in the dark gap, crouched, to the front door
	for u in all: u.crouched = true
	g.order_move(Vector3(24.5, 0, 8.6))
	await _wait(14)
	_state("at front")
	var front = g.level.doors[0]
	g.order_door(front, "pick")
	await _wait(12)
	_state("picked")
	g.select(all)
	g.order_door(front, "flash")
	await _wait(14)
	_state("lobby")
	# arrest anyone complying
	for e in g.enemies:
		if e.state == Unit.S.COMPLY:
			g.order_restrain(g._closest(g.crew.filter(func(c): return c.can_act()), e.position), e)
	await _wait(6)
	_state("after arrests")
	g.select(g.crew.filter(func(c): return c.alive()))
	g.order_door(g.level.doors[3], "flash")   # office
	await _wait(14)
	_state("office")
	for e in g.enemies:
		if e.state == Unit.S.COMPLY:
			g.order_restrain(g._closest(g.crew.filter(func(c): return c.can_act()), e.position), e)
	await _wait(6)
	g.select(g.crew.filter(func(c): return c.alive()))
	g.order_door(g.level.doors[4], "breach")  # radio room (locked)
	await _wait(16)
	_state("radio")
	print("SCORE-ish: arrests=", g.arrests, " incap=", g.incap, " alarm=", g.alarm_raised)
	get_tree().quit()
func _wait(s):
	await get_tree().create_timer(s).timeout
func _state(tag):
	var es = {}
	for e in g.enemies: es[Unit.S.keys()[e.state]] = es.get(Unit.S.keys()[e.state], 0) + 1
	var cs = []
	for c in g.crew: cs.append("%s:%s:%d" % [c.nick, Unit.S.keys()[c.state], int(c.hp)])
	print("== ", tag, " t=%.1f" % g.time, " enemies=", es, " crew=", cs)
