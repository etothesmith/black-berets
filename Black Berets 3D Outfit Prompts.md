# Black Berets · 3D Outfit Sheets for Gemini

These sheets give every 3D character sharp, hand-painted clothes. Right now the 3D bodies borrow the small 2D sprites, which are about 150 pixels tall, so jackets and pants look soft up close. Each sheet below is about 5 times sharper.

**How the game uses a sheet:** the game paints the **front, side and back** drawings straight onto the 3D body, like a projector. That only works if the drawing lines up with the body underneath it. So the pose, proportions, lighting and background rules matter more than anything else. A beautiful drawing in the wrong pose will look worse in the game than a plain one in the right pose.

**Cost:** one image per character. There are 15 characters, split into tiers by how much they matter. Tier 1 (the crew) is the biggest win.

**How to send them back:** press **Download full size** on each image. Then tell Claude "the 3D outfit sheets are in Downloads", and say which character each one is if the file names don't make it clear. Claude will name them, install them in `assets/tex3d/` and turn them on.

---

## Step 0 · Style lock (start a new chat, send this first, no image)

> You are the lead character artist for **Black Berets: Survival Pending Revolution**, a premium stealth-tactics game set in American cities and Algiers in 1969–1970. In this chat you will paint **3D texture turnaround sheets**: the 3D engine projects each drawing onto a 3D character model, so accuracy of pose, proportion and alignment matters as much as beauty. Lock these rules for every image in this chat:
>
> **Style:** painted, semi-realistic illustration with a premium hand-painted finish, like concept art for a high-end strategy game. Rich fabric rendering: visible weave and texture, stitching, seams, top-stitching, buttons, zippers, rivets, pocket flaps, creases at the elbows, knees and waist, soft wear on cuffs and hems. Every material must read as itself: leather has a subtle sheen and creased grain, wool looks matte and soft, canvas looks stiff, cotton is light and wrinkled, rubber is dull. Era-accurate 1969 cuts and details. Proud and dignified; heroes look strong and capable.
>
> **Lighting (very important):** flat, even, neutral studio light from the front, like a texture reference. Only gentle form shading to show folds. **No** rim light, **no** dramatic shadows, **no** cast shadows, **no** bright highlights, no colored light, no night tint. The game adds its own lighting, so colors must be the true colors of the clothes in daylight.
>
> **Layout:** one image, wide **16:9 landscape**, divided into **three equal vertical thirds**. The same character appears once in each third, centered: **left third = FRONT view**, **middle third = SIDE view facing RIGHT** (the character's nose points to the right edge of the image), **right third = BACK view**. **Orthographic** drawing, as if the camera were infinitely far away at chest height: no perspective, no foreshortening, no tilted ground. All three figures are **exactly the same height**, with the soles of the feet on one shared invisible line near the bottom (about 4% above the bottom edge) and the top of the head or hat about 4% below the top edge. Keep clear space between the figures; nothing touches or crosses into a neighboring third.
>
> **Pose (identical in all three views):** standing perfectly straight and symmetrical in a relaxed **A-pose**. Legs straight, feet **hip-width apart**, toes pointing straight ahead. Arms straight and relaxed, hanging down and **angled away from the body by about 17 degrees** (between straight down and a T-pose; a little more than "hands in pockets", much less than "jumping jack"), so there is a **clear gap of background between each arm and the torso** from armpit to hand. Hands open and relaxed, fingers together, palms facing the thighs. Head level, looking straight ahead, neutral calm expression, mouth closed. In the side view the near arm hangs straight down along the side.
>
> **Proportions:** a heroic adult figure **8 heads tall**, head included. Head (chin to crown) = 1/8 of the height. Shoulders at 80% of the height from the floor, elbows at 63%, wrists at 49%, crotch at 48–50%, knees at 27%. Natural adult proportions, not chibi, not cartoon, no oversized head, hands or feet.
>
> **Background:** solid flat **pure magenta (#FF00FF)** everywhere behind the figures. No floor, no shadow on the ground, no gradient, no vignette, no frame, no grid, no text, no labels, no arrows, no watermark. Hair and fabric edges are clean and crisp against the magenta, with no magenta glow inside the figure.
>
> **Never draw:** anything held in the hands, weapons, guns, knives, bags, satchels, straps across the body, backpacks, air tanks, stethoscopes, badges, armbands, belts with holsters, or fur stoles. The 3D engine builds those itself. Clothes only.
>
> Reply "Sheets locked" and wait for my first character.

---

## Checking each image before you download it

Download it only if **all** of these are true. If one fails, ask Gemini again with the fix in a short message, for example: *"Same character, but the arms must be held away from the body with a clear gap of magenta between arm and torso."*

1. **Three figures:** front, then side facing **right**, then back, all the same height, each in its own third.
2. **Clear gap** between each arm and the body in the front and back views.
3. **Flat light:** no dark shadow side, no glowing rim, no shadow on the ground.
4. **Pure magenta** background, with nothing else behind the figures.
5. **No props:** nothing in the hands, no straps or bags.
6. The **same outfit** in all three views (same colors, same buttons, same pockets).
7. No perspective: the feet are not drawn from above, and the figure doesn't lean.

Useful fix-up lines:
- *"Remove all shadows and rim light; flat even front light like a texture reference."*
- *"Make the middle figure a true side profile facing right, not a three-quarter view."*
- *"Draw all three figures exactly the same height, feet on the same line."*
- *"Smaller head: the figure must be 8 heads tall."*
- *"Remove the [bag / strap / weapon]; clothes only."*

---

## Tier 1 · The crew (6 images)

Start each request with **"Next sheet, same rules:"** and then paste the character.

**1 · DEACON** → `tex3d/hawk.png`
> Next sheet, same rules: **DEACON**, a tall, athletic Black man in his early 30s, a Vietnam veteran, broad but lean, medium-dark brown skin, short close-cropped black hair, calm serious face. A **black wool beret** tilted to his right with a small gold pin on the front. A fitted **black leather motorcycle-style jacket**, open at the front, wide notched leather lapels, slightly broad shoulders, zip cuffs, worn creases at the elbows, a soft sheen on the leather. Under it a **black ribbed turtleneck**. A plain black leather belt with a dull brass buckle. **Dark olive-drab fatigue trousers**, straight cut, with side cargo pockets on the thighs and a crease at the knee. Black leather combat boots with laces, scuffed toes.

**2 · SOL** → `tex3d/ghost.png`
> Next sheet, same rules: **SOL**, a Black woman in her late 20s from New Orleans, a marksman, slim and athletic, warm brown skin, sharp intelligent eyes. A **big round natural afro** with a **black beret** pinned on top toward the back (the afro shows around it). A fitted **black leather biker jacket**, zipped halfway, asymmetric diagonal zip, small snap collar, zipped cuffs, a few creases at the elbows. A **charcoal turtleneck** underneath. A black belt with a square silver buckle. **Dark olive fitted trousers** tucked into black lace-up boots that reach mid-calf.

**3 · OTIS** → `tex3d/sparks.png`
> Next sheet, same rules: **OTIS**, a big, stocky, strong Black man in his late 20s from Detroit, an army engineer and auto worker, dark brown skin, a short full black beard, a warm, cheerful face (calm for this sheet). A **dark charcoal knit watch cap** with a folded cuff. A **tan canvas work jacket** (chore coat), buttoned, with four flap pockets (two on the chest, two at the hips), a corduroy collar, sturdy top-stitching, worn edges, a few faint grease marks. A **brown cotton work shirt** showing at the collar. **Dark gray-brown work trousers**, sturdy and a little baggy, with the knees worn lighter. Brown leather work boots with thick soles.

**4 · TIDE** → `tex3d/drift.png`
> Next sheet, same rules: **TIDE**, a lean, wiry Black man in his 30s, a Navy diver from the Georgia Sea Islands, deep brown skin, short black hair, calm patient face. A **full-body black neoprene wetsuit** from neck to ankles, with long sleeves, subtle gray seam panels down the sides of the torso, arms and legs, a short zipper at the front of the neck, and reinforced knee pads in matte dark gray. **Dark gray diving booties** with ribbed rubber soles. **Dive goggles pushed up on his forehead**, with a black rubber strap around the head. The neoprene is matte with a soft sheen, not shiny.

**5 · VELVET** → `tex3d/veil.png`
> Next sheet, same rules: **VELVET**, a tall, glamorous Black woman in her 30s, a Harlem nightclub singer and spy, light-brown skin, elegant poised face, small gold hoop earrings. A tall **gold-and-amber silk headwrap** tied on top, with folds and a soft shine. A **knee-length camel wool coat**, double-breasted with large brown buttons, a fitted waist and a flared skirt, with wide lapels in a darker caramel. Underneath, a **cream silk blouse** with a soft high collar. **Dark espresso-brown slim trousers** showing below the coat, and **brown leather heeled ankle boots**. Classy 1970 Harlem style.

**6 · NIA** → `tex3d/wren.png`
> Next sheet, same rules: **DR. NIA**, a young Black woman doctor in her mid-20s, medium-brown skin, focused, kind face. Natural hair gathered into a **high round puff bun** on top of her head. A **knee-length white cotton doctor's coat**, open at the front, with notched lapels, two hip pockets and one chest pocket holding two pens, slight creases and a lived-in look. Under it, a **teal-green blouse** with a V-neck. **Slate-blue cotton trousers** and **clean white leather nurse's shoes**.

---

## Tier 2 · The enemy (4 images)

**7 · HALBERD contractor** → `tex3d/guard.png`
> Next sheet, same rules: a **HALBERD private-army contractor**, a generic white man in his 30s with a plain, forgettable, stern face, light skin, short brown hair. A **charcoal-olive field cap** with a short stiff brim. A **charcoal-olive military fatigue shirt**, buttoned, with two flap chest pockets, shoulder epaulettes and sleeves rolled down. Matching **charcoal-olive fatigue trousers** with thigh cargo pockets, bloused into **black combat boots**. No insignia, no armband, no patches, no weapons.

**8 · HALBERD supervisor** → `tex3d/officer.png`
> Next sheet, same rules: a **HALBERD supervisor**, a stiff white man in his 40s, light skin, short brown hair, cold stare. A **dark navy peaked officer's cap** with a black visor, a black band and a small brass emblem. A **dark navy wool uniform jacket**, single-breasted with brass buttons, two pleated chest pockets with flaps, epaulettes, and a crisp fit. A white shirt and black tie at the collar. Matching **dark navy trousers** with a sharp crease, and polished **black oxford shoes**. No armband, no belt holster, no weapons.

**9 · City police officer, 1969** → `tex3d/police.png`
> Next sheet, same rules: a **1969 big-city police patrolman**, a white man in his 30s, light skin, short brown hair, neutral face. A **dark navy police eight-point cap** with a black visor and a plain band (no readable text or real emblems). A **dark navy long-sleeved uniform shirt** with two flap chest pockets, epaulettes and a black tie. **Dark navy trousers** with a black stripe down the outer leg. **Black patrol shoes.** No badge, no gun belt, no weapons, no patches with words.

**10 · VELVET in disguise** → `tex3d/veil_uniform.png`
> Next sheet, same rules: **VELVET disguised as a HALBERD contractor**: the same tall Black woman (light-brown skin, elegant face, small gold earrings hidden), hair tucked completely under a **charcoal-olive field cap**. A **charcoal-olive fatigue shirt** that is a little too big for her, sleeves slightly long, with two flap chest pockets and epaulettes. Matching **fatigue trousers** bloused into **black combat boots**. No armband, no weapons.

---

## Tier 3 · Villains and neighbors (5 images)

**11 · Royce Sutter, HALBERD chief** → `tex3d/general.png`
> Next sheet, same rules: **a HALBERD station chief**, a heavyset white man in his 50s, light skin, gray hair, hard face. A **gray-brown felt fedora** with a dark band. A **long tan gabardine trench coat** reaching the knees, belted at the waist with a buckled cloth belt, double-breasted, with epaulettes, storm flap and turned-up collar. A white shirt and dark tie at the neck. **Dark brown trousers** and **brown leather oxfords**.

**12 · Gaunt, the handler** → `tex3d/scientist.png`
> Next sheet, same rules: **a thin, nervous handler** in his 40s, light skin, brown hair, narrow face. A **brown felt fedora**. A **knee-length dark brown wool overcoat**, single-breasted, buttoned, with a velvet collar. A white shirt and a narrow tie. **Gray flannel trousers** and **brown oxfords**.

**13 · Church mother (neighbor)** → `tex3d/civ1.png`
> Next sheet, same rules: **an older Black woman** in her 60s on her way to church, dark brown skin, short gray hair, dignified face. A small **cream straw church hat** with a red flower. A **burgundy wool coat-dress** reaching below the knees, with covered buttons, a neat collar and a small brooch. **Dark stockings** and **brown low-heeled shoes**.

**14 · Young man from the block (neighbor)** → `tex3d/civ2.png`
> Next sheet, same rules: **a young Black man** around 20, dark brown skin, a **short rounded afro**, easygoing face. An open **black leather car coat** (hip length, with a pointed collar) over a **mustard-gold knit polo shirt**. **Charcoal slim trousers** and **brown leather Chelsea boots**.

**15 · Neighbor with groceries (no groceries drawn)** → `tex3d/civ3.png`
> Next sheet, same rules: **a Black man in his 50s**, a factory worker on his way home, brown skin, short graying hair, kind tired face. A **gray wool flat cap**. A **tan zip-up work jacket**, open, over a **light-blue button-up shirt**. **Dark gray work trousers** and **brown work boots**.

---

*If credits run out, stop after Tier 1. Any character without a sheet keeps using its sprite, so nothing breaks.*
