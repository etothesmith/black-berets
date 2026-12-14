/* =====================================================================
   BLACK BERETS — ART MANIFEST
   Internal character keys (file names) → in-game names:
     hawk = DEACON · ghost = SOL · sparks = OTIS · drift = TIDE
     veil = VELVET · wren = NIA · overlord = CAPTAIN RHODES
     guard / officer = HALBERD contractors and supervisors
     general = Royce Sutter (station chief) · scientist = VIPs (Gaunt, Cyrus Vale)
   ---------------------------------------------------------------------
   Every visual in the game has a "slot" here. Drop a PNG at the listed
   path and the game uses it automatically. If a file is missing, the
   game draws its built-in placeholder, so you can add art one piece at
   a time. Open  Title → Art Slots  in the game to see which slots are
   filled.

   COORDINATES: the world uses 64x32 isometric diamonds. A character
   about 40 world-px tall looks right next to a 64x32 tile.
   ===================================================================== */
window.SS_ASSET_MANIFEST = {
  basePath: 'assets/',

  /* ---------- CHARACTERS (8-direction sprite sheets) ----------
     One PNG per animation. Each sheet: ROWS = directions, COLUMNS = frames.
     frame:  pixel size of one frame
     anchor: the pixel (inside a frame) where the feet touch the ground
     scale:  world px per sprite px (0.42 makes a 128px frame ~54 px tall)
     dirs:   row order of directions in the sheet. S = facing the camera.
             Give only 5 rows (S,SE,E,NE,N) and set mirror:true to flip
             them for the W side. */
  /* Painted turnaround sheets from Gemini: one pose per direction (rows S, SE, E, NE, N; the
     west-facing rows are mirrored). The game animates walking, running, crouching and falling in code.
     You can still drop in full animated sheets (more frames, more anims) using the same layout. */
  actorDefaults: { frame:[128,192], anchor:[64,186], scale:0.3,
                   dirs:['S','SE','E','NE','N'], mirror:true },
  actors: {
    hawk:{ anims:{ idle:{file:'actors/hawk_idle.png',frames:12,fps:6}, walk:{file:'actors/hawk_walk.png',frames:12,fps:20}, run:{file:'actors/hawk_run.png',frames:12,fps:22}, crawl:{file:'actors/hawk_crawl.png',frames:12,fps:16}, throw:{file:'actors/hawk_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/hawk_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/hawk_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    ghost:{ anims:{ idle:{file:'actors/ghost_idle.png',frames:12,fps:6}, walk:{file:'actors/ghost_walk.png',frames:12,fps:20}, run:{file:'actors/ghost_run.png',frames:12,fps:22}, crawl:{file:'actors/ghost_crawl.png',frames:12,fps:16}, throw:{file:'actors/ghost_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/ghost_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/ghost_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    sparks:{ anims:{ idle:{file:'actors/sparks_idle.png',frames:12,fps:6}, walk:{file:'actors/sparks_walk.png',frames:12,fps:20}, run:{file:'actors/sparks_run.png',frames:12,fps:22}, crawl:{file:'actors/sparks_crawl.png',frames:12,fps:16}, throw:{file:'actors/sparks_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/sparks_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/sparks_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    drift:{ anims:{ idle:{file:'actors/drift_idle.png',frames:12,fps:6}, walk:{file:'actors/drift_walk.png',frames:12,fps:20}, run:{file:'actors/drift_run.png',frames:12,fps:22}, crawl:{file:'actors/drift_crawl.png',frames:12,fps:16}, throw:{file:'actors/drift_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/drift_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/drift_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    veil:{ anims:{ idle:{file:'actors/veil_idle.png',frames:12,fps:6}, walk:{file:'actors/veil_walk.png',frames:12,fps:20}, run:{file:'actors/veil_run.png',frames:12,fps:22}, crawl:{file:'actors/veil_crawl.png',frames:12,fps:16}, throw:{file:'actors/veil_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/veil_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/veil_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    veil_uniform:{ anims:{ idle:{file:'actors/veil_uniform_idle.png',frames:1,fps:1}, walk:{file:'actors/veil_uniform_walk.png',frames:12,fps:20} } },
    wren:{ anims:{ idle:{file:'actors/wren_idle.png',frames:12,fps:6}, walk:{file:'actors/wren_walk.png',frames:12,fps:20}, run:{file:'actors/wren_run.png',frames:12,fps:22}, crawl:{file:'actors/wren_crawl.png',frames:12,fps:16}, throw:{file:'actors/wren_throw.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},work:{file:'actors/wren_work.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]},reach:{file:'actors/wren_reach.png',frames:1,fps:1,frame:[192,192],anchor:[96,186]} } },
    guard:{ anims:{ idle:{file:'actors/guard_idle.png',frames:12,fps:6}, walk:{file:'actors/guard_walk.png',frames:12,fps:20}, run:{file:'actors/guard_run.png',frames:12,fps:22} } },
    police:{ anims:{ idle:{file:'actors/police_idle.png',frames:12,fps:6}, walk:{file:'actors/police_walk.png',frames:12,fps:20}, run:{file:'actors/police_run.png',frames:12,fps:22} } },
    civ1:{ anims:{ idle:{file:'actors/civ1_idle.png',frames:1,fps:1}, walk:{file:'actors/civ1_walk.png',frames:12,fps:18} } },
    civ2:{ anims:{ idle:{file:'actors/civ2_idle.png',frames:1,fps:1}, walk:{file:'actors/civ2_walk.png',frames:12,fps:18} } },
    civ3:{ anims:{ idle:{file:'actors/civ3_idle.png',frames:1,fps:1}, walk:{file:'actors/civ3_walk.png',frames:12,fps:18} } },
    officer:{ anims:{ idle:{file:'actors/officer_idle.png',frames:1,fps:1}, walk:{file:'actors/officer_walk.png',frames:12,fps:20}, run:{file:'actors/officer_run.png',frames:12,fps:22} } },
    general:{ anims:{ idle:{file:'actors/general_idle.png',frames:1,fps:1}, walk:{file:'actors/general_walk.png',frames:12,fps:20} } },
    scientist:{ anims:{ idle:{file:'actors/scientist_idle.png',frames:1,fps:1}, walk:{file:'actors/scientist_walk.png',frames:12,fps:20} } }
  },

  /* ---------- PROPS (single images standing on a tile) ----------
     anchor: pixel in the image that sits on the tile's centre point on the ground. */
  props: {
    hydrant:{ file:'props/hydrant.png', anchor:[8,33], scale:0.5 },
    trashcan:{ file:'props/trashcan.png', anchor:[13,37], scale:0.5 },
    newsbox:{ file:'props/newsbox.png', anchor:[14,49], scale:0.5 },
    mailbox:{ file:'props/mailbox.png', anchor:[16,51], scale:0.5 },
    bench:{ file:'props/bench.png', anchor:[42,76], scale:0.5 },
    firedrum:{ file:'props/firedrum.png', anchor:[13,43], scale:0.5 },
    pallets:{ file:'props/pallets.png', anchor:[36,63], scale:0.5 },
    bags:{ file:'props/bags.png', anchor:[33,54], scale:0.5 },
    tires:{ file:'props/tires.png', anchor:[15,41], scale:0.5 },
    fruitcrate:{ file:'props/fruitcrate.png', anchor:[28,50], scale:0.5 },
    bicycle:{ file:'props/bicycle.png', anchor:[37,66], scale:0.5 },
    barricade:{ file:'props/barricade.png', anchor:[33,72], scale:0.5 },
    bush:     { file:'props/hedge.png',     anchor:[55,88],  scale:0.5 },   // 96x80, dark city hedge (hides crouched crew)
    palm:     { file:'props/palm.png',      anchor:[75,222], scale:0.5 },   // 128x256, Algiers palm tree
    car:      { file:'props/car.png',       anchor:[75,64],  scale:0.5 },   // 128x96, 1960s sedan, iso view, nose toward screen-right; flipped for the other axis
    crate:    { file:'props/dumpster.png',  anchor:[60,108], scale:0.5 },   // 128x112 (city dumpster; containers are drawn in code)
    tripwire: { file:'props/tripwire.png',  anchor:[44,62], scale:0.5 },
    knife_stuck:{ file:'props/knife_stuck.png', anchor:[16,38], scale:0.5 },
    spear:    { file:'props/spear.png',     anchor:[32,26], scale:0.5 },
    orders_doc:{ file:'props/orders_doc.png', anchor:[20,12], scale:0.5 },
    medbag:   { file:'props/medbag.png',    anchor:[18,28], scale:0.5 },
    radio:    { file:'props/radio.png',     anchor:[15,20], scale:0.5 },
    drums:    { file:'props/drums.png',     anchor:[64,118], scale:0.5 },   // 128x112, oil drums
    rocks:    { file:'props/rubble.png',    anchor:[64,84],  scale:0.5 },
    lamp:     { file:'props/streetlamp.png',anchor:[35,188], scale:0.5 },   // 64x256 street lamp
    tower:    { file:'props/watchtower.png',anchor:[75,272], scale:0.5 },   // 160x320 HALBERD lookout tower
    mast:     { file:'props/mast.png',      anchor:[80,484], scale:0.5 },   // 128x512 listening mast
    wreck:    { file:'props/wreck.png',     anchor:[70,78],  scale:0.5 },
    boat:     { file:'props/patrol_boat.png',anchor:[96,58], scale:0.5 },   // 192x128 side view facing right; flipped when heading left
    ship:     { file:'props/freighter.png', anchor:[160,195],scale:0.5 },   // 320x192 freighter Gravesend, drawn once at its west-most tile
    press:    { file:'props/printing_press.png',anchor:[100,152],scale:0.5 },// 192x160 printing press
    generator:{ file:'props/generator.png', anchor:[64,94], scale:0.5 },   // 128x112 diesel generator
    bomb:     { file:'props/firebomb.png',  anchor:[45,80],  scale:0.5 },   // 96x80 firebomb crate, red light
    bomb_off: { file:'props/firebomb_off.png',anchor:[45,80],scale:0.5 },   // same crate, defused (green light)
    dome:     { file:'props/fort_dome.png', anchor:[160,210], scale:0.5 },  // 320x288 whitewashed fort dome, covers 3x3 tiles
    van:      { file:'props/raid_van.png', anchor:[85,122], scale:0.5 },
    train:    { file:'props/locomotive.png', anchor:[96,60], scale:0.5 }    // 192x128 side view facing right; flipped when heading left
  },

  /* ---------- GROUND TEXTURES (seamless, square) ----------
     Drawn flat onto the isometric grid. tiles: how many map tiles one copy of the image covers. */
  tiles: {
    pave:       { file:'tiles/sidewalk.jpg', tiles:2 },
    road:       { file:'tiles/asphalt.jpg',  tiles:4 },
    lot:        { file:'tiles/vacant_lot.jpg', tiles:4 },
    sand:       { file:'tiles/algiers_stone.jpg', tiles:2 },
    sandlot:    { file:'tiles/algiers_dust.jpg', tiles:4 },
    dock:       { file:'tiles/dock.jpg',     tiles:2 },
    water:      { file:'tiles/water.jpg',    tiles:4 },
    extraction: { file:'tiles/extraction.png', tiles:1 },
    concrete:   { file:'tiles/concrete.jpg', tiles:2 }
  },

  /* ---------- WALL TEXTURES (square, mapped onto each wall face) ---------- */
  walls: {
    wall:          { side:'walls/brick_side.jpg',      top:'walls/brick_top.jpg' },
    building:      { side:'walls/tenement_side.jpg',   top:'walls/tar_roof.jpg' },
    warehouse:     { side:'walls/warehouse_side.jpg',  top:'walls/warehouse_roof.jpg' },
    storefront:    { side:'walls/storefront_side.jpg', top:'walls/tar_roof.jpg' },
    alg_wall:      { side:'walls/alg_wall_side.jpg',   top:'walls/alg_wall_top.jpg' },
    alg_warehouse: { side:'walls/alg_fort_side.jpg',   top:'walls/alg_fort_roof.jpg' },
    alg_storefront:{ side:'walls/alg_wall_side.jpg',  top:'walls/alg_house_roof.jpg' }
  },

  /* ---------- UI ---------- */
  ui: {
    title:           'ui/title.jpg',          // 1920x1080 key art (dark area in the middle for the logo)
    portrait_hawk:   'ui/portrait_hawk.png',  // 256x256 square
    portrait_ghost:  'ui/portrait_ghost.png',
    portrait_sparks: 'ui/portrait_sparks.png',
    portrait_drift:  'ui/portrait_drift.png',
    portrait_veil:   'ui/portrait_veil.png',
    portrait_overlord:'ui/portrait_overlord.png',
    portrait_wren:   'ui/portrait_wren.png',  // Dr. Nia Rhodes (overlord = Capt. Ella Rhodes, the radio voice)
    world_map:       'ui/world_map.jpg',      // 1600x1200 campaign map: USA left, Atlantic, North Africa right (pins placed by the game)
    mission_m0:'ui/mission_m0.jpg', mission_m1:'ui/mission_m1.jpg', mission_m2:'ui/mission_m2.jpg', mission_m3:'ui/mission_m3.jpg', mission_m4:'ui/mission_m4.jpg',
    mission_det:'ui/mission_det.jpg', mission_m5:'ui/mission_m5.jpg', mission_m6:'ui/mission_m6.jpg', mission_cas:'ui/mission_cas.jpg', mission_m7:'ui/mission_m7.jpg',
    portrait_vale:'ui/portrait_vale.png', portrait_gaunt:'ui/portrait_gaunt.png'
  },

  /* ---------- AUDIO (optional .mp3 / .ogg; synth sounds are used if missing) ---------- */
  audio: {
    music_menu:'audio/music_menu.mp3', music_mission:'audio/music_mission.mp3', wind:'audio/city_night_loop.mp3',
    knife:'audio/knife.mp3', rifle:'audio/rifle_silenced.mp3', guardShot:'audio/guard_shot.mp3', explosion:'audio/explosion.mp3',
    alarm:'audio/alarm.mp3', whistle:'audio/whistle.mp3', noise:'audio/noisemaker.mp3', hurt:'audio/hurt.mp3', smoke:'audio/smoke.mp3',
    train:'audio/train_horn.mp3', bark:'audio/dog_bark.mp3', radio:'audio/radio_click.mp3', splash:'audio/splash.mp3'
  }
};

/* 3D outfit sheets (optional, high resolution). One image per character key: assets/tex3d/<key>.jpg,
   three equal panels left to right = FRONT, RIGHT-FACING SIDE, BACK, full body in the A-pose, on flat magenta.
   List a key here once its file is in place; the 3D views then paint that sheet instead of the small sprite.
   Prompts: "Black Berets 3D Outfit Prompts.md". */
const TEX3D=['hawk','ghost','sparks','drift','veil','wren','guard','officer','police','veil_uniform','general','scientist','civ1','civ2','civ3'];
