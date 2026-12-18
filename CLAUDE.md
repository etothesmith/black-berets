# Black Berets — standing orders for Claude

You are the lead developer on a game that is meant to win awards. Coach Smith (the owner) judges it on a phone, by eye. "It works" is not done. "It looks and moves like a shipped game in this genre" is done.

Reference bar: Desperados III, Shadow Tactics, Shadow Gambit (Mimimi), Commandos Origins. Mimimi's own rule: readability comes first — big shapes and colour over small granular detail; the important things pop; nothing the player needs is hidden.

## 0. Where the game lives (Dec 2026 rebuild)
- The live game is the **Godot 4.4 project in `godot/`** (GL Compatibility renderer). The web build is exported to `play/` (preset "Web", single-threaded, so it runs on GitHub Pages with no special headers). The three.js game at the repo root is the old version, kept for reference.
- Characters: real human bodies from **MakeHuman** (CC0) built per character by `godot/tools/makehuman/` (specs.json = gender/age/build/ancestry; mhbuild.py shapes and poses the body, mhbind.py binds it to the Quaternius UAL skeleton in Blender's Python module `bpy`, giving `assets/chars/mh_<key>.glb`). All 86 UAL animations play on them; bone-position tracks are stripped so each body keeps its own proportions. `outfit.gd` projects the Gemini outfit sheets onto the clothes, adds cloth thickness, coat skirts, and fitted hats/hair from its `LOOK` table (skin tone, hair, headwear, beard, height). Faces are sculpted geometry with real eyes — never painted from the art.
- Campaign: `campaign.gd` holds each mission's text, objectives and History File; `Campaign.current` picks the map. Mission 1 is built by `level.gd` (+ `dressing.gd` props, rain), Mission 2 by `harbor.gd` (dawn, water, patrol-boat searchlight, fuel dump). New missions: add a builder class, an entry in `MISSIONS`, and spawns (crew, enemies, vip_index, tapes = the pickup, alarm, reinf, intro, exfil). Test a mission directly with the `m2` command-line arg.
- Missions so far: 0 Lumberyard Drills (`lumberyard.gd`: the campaign's first mission, as in the Design Script — West Oakland training yard, paint rounds, Captain Rhodes coaches each move from her porch via `tick()` stages; `autoplay_m0`), 1 Central Avenue (`level.gd`), 2 Terminal Island (`harbor.gd`), 3 Breakfast at Dawn (`chicago.gd`: firebomb timer, dog, El train noise cover), 4 The Handler (`railyard.gd`: snow, locomotive headlight, rail bridge charge), 5 Lenox Avenue (`harlem.gd`: Harlem night, HALBERD trolley-barn depot, counterfeit press charge, watchtower). Velvet (key `veil_uniform`) is disguised: plain guards ignore her unless she runs close or carries a body; officers see through it under 4.5 m; DISTRACT/SEDATE with witness check (`autoplay_m5`), 6 Red Hook Docks (`redhook.gd` extends `Harbor`: storm with lightning and thunder, Tide swims — `Level.swim_rects` + `sgrid`, land costs 3x for swimmers, `Unit.swimming` hides him beyond 3.5 m and shows a wake — limpet the MV Meridian via `limpet_ready/plant_limpet`, builder hooks `extra_lines/extra_ready` for objectives; `autoplay_m6`). 7 Embassy of the Revolution (`algiers.gd` extends `Harbor`: Ottoman fort on the point below the Casbah, full moon; all five crew; Otis's charge on the generator kills every fort lamp and the keep searchlight (`wreck()` drops them from `lv.lamps`, so the courtyard really goes dark); Nia (`wren`) is a hostage behind a locked cell door; Vale (`scientist`) is the VIP; Tide can swim in through the water gate; exit by the sea postern to the jetty; `autoplay_m7`). After the mission 7 win, the end screen offers EPILOGUE (`Campaign.EPILOGUE`: "what really happened" panels). `level.builder` is the active builder: it provides `charge_center`, `wreck()`, `tick(dt, game)`. Story: `Campaign.PROLOGUE`/`CHAPTERS` play through `hud.story()` with the Gemini paintings in `assets/ui` (import those as lossy WebP).
- Click-anything (`interact.gd`, `game.inter`): Level.prop/lamp and the Dressing hydrant/trash/phone/desk-lamp builders register `level.interactables`; Interact turns them into usable objects with gold diamond icons near the crew (lamps: shoot out / cut wires; room lights and the per-mission POWER BOX: lights off; cars: cover, car alarm lure, stash a body in the trunk, police radio fake call; dumpsters: hide inside, dump bodies, bang; trash: kick over; hydrant: noise cover; phone booth: fake tip; TV: lure; a pair of sewer MANHOLES per mission: travel). Tapping a selected crew member opens their orders (crouch, hold, ambush, ability, patch up/revive with medkits, close view); guards get whistle/sleeper/firecracker/tag, downed guards can be searched (keys open locked doors). Press-and-hold the ground (or right-click) for move/run/sneak/ambush. Test: `-- m1 --autostart tinteract [quick]`.
- Street life (`world.gd`, `game.world`): pigeon flocks that burst up (and draw guards) unless you crouch past; puddles in rain missions that splash loudly when run through; snow footprints in Mission 4 that guards notice and follow; noise rings under running crew; windblown newspapers. Double-tap the ground = run (plan mode too). Guard cones: solid near zone + world-space striped far zone (crouch-safe). Smoothing: 4x MSAA everywhere, 8x anisotropic, alpha-to-coverage on cut-outs (`Gfx.smooth`), and `Gfx.adapt` steps MSAA down if fps sags. Test: `-- m1 --autostart tworld [cones]`.
- Outfit wrapping (`outfit.gd::_bake`): each triangle's facing is checked against its own vertex normals (Godot winds clockwise; the MakeHuman bodies face +Z), so front art lands on the front; above the drawing's neckline the body gets plain skin (the sculpted head carries the face). Every triangle keeps one region (bare skin/head vs painted cloth) — mixed corners would blend the UV region codes into the "unpainted" band. The outfit PNGs have their transparent pixels filled with nearby cloth colour (above the shoulders: filled up from the collar), so the chroma-key magenta never bleeds and the shader uses the art everywhere on painted regions. Skin gets its own form in the shader (light from above and from the viewer, warm shadow), because every mission's fill light is a flat colour. Check faces with `-- m7 --autostart tview lineup faces` (one close portrait per character). Characters within ~1.3 m of the camera dissolve with an ordered dither (body shader + `_hmat` distance fade) so nobody blocks the close view.
- Phones: portrait is supported (`game._apply_orientation`: HUD base 720x1280, cameras KEEP_WIDTH, wider FOV, `hud.layout`). Taps: press-and-hold fires while the finger is down (`_process`), double-tap is timed finger-down to finger-down with a frame-count fallback (slow phones). Close view: double-tap the joystick toggles run-lock; followers take wide wing slots; the camera eases back out from walls. Test: `--resolution 540x1170 ... -- m0 --autostart tview [lineup]`; web touch test drives `play/` with CDP touch events.
- Systems: guard dogs (`dog.gd`), bodies (carry/drop/hide, guards discover bodies), crew abilities (whistle, sleeper rounds, firecrackers), Showdown planning, pause menu, PC graphics tiers (`gfx.gd`). Each mission has a chain test (`autoplay_m2/m3/m4` args) — run them after gameplay changes.
- Audio: `sfx.gd` (pooled 3D one-shots, score that crossfades stealth/alarm). Music and custom SFX are synthesized by `tools/synth_audio.py`.
- World: `level.gd`. Units/AI: `unit.gd`. Orders, SWAT entries, camera, input: `game.gd`. Touch HUD: `hud.gd`.
- Pickups (`order_tapes`) path to the side of the desk the crew member approaches from.
- Grid cells are 0.5 m: level `SIZE` is in cells, not metres. Doors free the cells on both sides of their wall line.
- Gemini art can be pulled straight from a gemini.google.com tab in Claude in Chrome: draw the result image into an on-page overlay and save full-size screenshot tiles, then stitch them (see the Mission 0 art).
- Test rig: `xvfb-run Godot --rendering-driver opengl3 res://scenes/main.tscn -- out=shot.png --autostart [close] [autoplay]`. `autoplay` runs a scripted mission and logs states — run it after any gameplay change.
- After changing anything in `godot/`, re-export to `play/` before committing.

## 1. Before you change anything visual, look at it
- Serve the folder (`python3 -m http.server`) and screenshot with Playwright + Chrome (swiftshader is fine).
- Always look at three things: the 2D top-down view, the 3rd-person view in a mission, and a character lineup (all keys of `C3_DEF` side by side, front view, neutral light).
- Take a "before" shot, make the change, take an "after" shot of the same framing. Compare them yourself before calling it done.
- Zero new console errors.

## 2. Characters (js/chars3d.js builds the person; js/body3d.js sculpts the skin)
Measurable targets for a 1.0-unit-tall adult:
- **Head = 1/7.5 to 1/8 of height** (chin to crown 0.125–0.135). Hair and hats on top of that: an afro adds at most 35% to head width; no hat or hair makes the head read more than 1/6.5 of height.
- Landmarks: chin ≈ 0.87, shoulder line ≈ 0.80, elbow ≈ 0.63, wrist ≈ 0.49, crotch ≈ 0.48–0.50, knee ≈ 0.27.
- Shoulder span (outside of the deltoids) ≈ 2 head-heights for men, ≈ 1.75 for women. No square "coat-hanger" shoulders, no ball shoulders.
- One continuous skin: neck flows into the trapezius, arms into the shoulders, legs into the pelvis. No visible gaps or tube joins at elbows and knees; joints bend with blended skin weights, not as rigid tubes.
- Smooth shading (normals from the surface, not faceted).
- Painted art from the 2D sprites goes only where it lines up (torso and legs). Never paint a 20-pixel sprite face onto a 3D head; faces are sculpted.
- Each crew member must be recognisable by silhouette and colour alone at gameplay distance.

## 3. Motion
- Every visual follow uses frame-rate-independent damping: `x += (target - x) * (1 - exp(-rate * dt))`. Never `lerp(x, target, 0.1)` per frame.
- Turning is damped along the shortest arc; nobody snaps to a new facing.
- Walk/run cycles are driven by distance travelled (odometer), so feet do not slide; gait changes blend.
- The camera follows a damped pivot and looks at that same damped pivot (never a damped position looking at a raw target — that jitters). Wall pull-in may be instant; easing back out is slow.
- Nothing pops: resolution changes, LOD switches and model swaps happen gradually or off-screen.

## 4. Phone first
- Target 60 fps on a mid-range phone; never below 30. Budget a person at ≤ 15k triangles, one draw call.
- Build heavy things once and cache them (per character key, not per instance).
- Test at 844×390 landscape, device pixel ratio 2.

## 5. Process
- Read this file and the Design Script before starting. Keep changes inside the existing structure (each file patches the one before it).
- Old three.js game: bump the `?v=` cache-busting stamp in index.html for every file you change. Godot game: re-export `play/`.
- Commit with a message that says what the player will notice. Push to `main` on etothesmith/black-berets.
- If a change makes something look worse anywhere, it is not finished.
