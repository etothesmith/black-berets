# Black Berets: Survival Pending Revolution · Gemini Prompt Pack

Use these prompts in **one Gemini chat** so the style stays consistent. They are ordered by impact, so if your credits run low, stop after Tier 1 and the game still looks finished. Every slot the game can use is listed in **Title → Art slots**.

**How to send the art back:** press Gemini's **Download full size** button on each image. Then tell Claude "the Black Berets art is in Downloads", and Claude will crop, resize and install it.

---

## Step 0 · Style lock (send first, no image)

> You are the art director for a mobile stealth-tactics game called **Black Berets: Survival Pending Revolution**, set in American cities and Algiers in 1969–1970. Lock this style for every image I ask for in this chat:
> - Painted, semi-realistic illustration, like a premium 1990s PC strategy game cover repainted today. Clean shapes, readable silhouettes, no photorealism.
> - Palette: warm night colors. Deep plum and indigo shadows, sodium-orange streetlight glow, brick red, and the movement's colors (black, with accents of Panther green and gold). Algiers images add whitewashed walls, sea blue and palm green.
> - Era details: late-1960s cars, storefronts, signs, clothing. Natural hair, afros, black berets, black leather jackets and turtlenecks for the heroes.
> - Tone: heroic, proud, cinematic, warm. The heroes protect their community. No gore, no blood, no real people's faces, no real logos or brand names, and no text unless I ask for it.
> - The villains are **HALBERD**, a private army in charcoal-olive fatigues, flat caps and orange armbands. They are faceless and generic.
> Reply "Style locked" and wait for my first request.

---

## Tier 1 · Biggest visual upgrade (8 images)

**1. Title key art (16:9)** → `ui/title.jpg`
> Create an image, wide 16:9 landscape: a city street corner at night in 1969, rain-wet asphalt reflecting orange streetlights. Brick row houses and a corner storefront with lit windows and a hand-painted banner for a free breakfast program (no readable words, just painted shapes). In the foreground, four figures stand ready in black leather jackets and black berets: a tall calm man with a knife at his belt, a woman with an afro holding a scoped rifle, a grinning man in a watch cap with a satchel of tools, and an elegant woman in a gold headwrap and long coat. Seen from a slightly high isometric angle, like a strategy game. Keep the centre third darker and empty enough for a title logo.

**2. Campaign map (4:3)** → `ui/world_map.jpg`
> Create an image, 4:3 landscape: a vintage hand-painted strategy map on aged paper laid on a dark desk. The United States fills the left two-thirds, the Atlantic Ocean is in the middle, and the North African coast with the Mediterranean is on the right. Small painted city markers (no labels) at roughly Oakland, Los Angeles, Chicago, New York and Algiers. Dotted travel lines, a compass rose, coffee rings, a few pushpins at the corners. Flat and readable, with no text.

**3. Portrait sheet A (3:1)** → `portrait_hawk`, `portrait_ghost`, `portrait_sparks`
> Create an image, very wide 3:1 landscape, made of THREE equal square panels side by side with thin black gaps between them. Head-and-shoulders character portraits for a strategy game HUD, same painted style and lighting in all three, dark plum background, warm rim light:
> 1) **DEACON**: a Black man in his early 30s, Vietnam veteran, calm and serious, short hair, black beret with a small gold pin, black leather jacket over a black turtleneck.
> 2) **SOL**: a Black woman in her late 20s from New Orleans, sharp eyes, a big round afro with a black beret, dark turtleneck, a rifle strap across her shoulder.
> 3) **OTIS**: a stocky Black man in his late 20s from Detroit, big warm grin, dark watch cap, denim work jacket, orange-brown tool satchel straps.

**4. Portrait sheet B (3:1)** → `portrait_drift`, `portrait_veil`, `portrait_wren`
> Same format as before: THREE equal square panels with thin black gaps, same style.
> 1) **TIDE**: a lean Black man in his 30s, a diver from the Georgia Sea Islands, dark wetsuit hood pulled back, dive mask pushed up on his forehead, water droplets.
> 2) **VELVET**: a glamorous Black woman in her 30s, a Harlem nightclub singer and spy, gold silk headwrap, gold earrings, plum coat with a fur collar, a knowing half-smile.
> 3) **NIA**: a young Black woman doctor in her mid-20s, natural afro, white doctor's coat over a green blouse, a stethoscope around her neck, tired but defiant.

**5. Portrait: Captain Rhodes (1:1)** → `portrait_overlord`
> Create a square head-and-shoulders portrait in the same style: **CAPTAIN ELLA RHODES**, a Black woman in her late 40s, a commanding officer of a community defense organization, short natural hair, black beret, black leather jacket, holding a radio handset near her chin. Steady, protective, warm eyes. Dark green-black background.

**6. Sidewalk texture (1:1)** → `tiles/sidewalk.jpg`
> Create a square, seamless, tileable game texture viewed straight from above: a worn 1960s city concrete sidewalk at night, square slabs with cracks, a little grime, faint orange streetlight tint. Even lighting, no shadows from objects, no perspective, no text.

**7. Asphalt texture (1:1)** → `tiles/asphalt.jpg`
> Same rules: square, seamless, viewed from above. Dark wet asphalt street at night with small puddles reflecting orange light, a few tar seams. No lane markings, no text.

**8. Algiers stone texture (1:1)** → `tiles/algiers_stone.jpg`
> Same rules: square, seamless, viewed from above. Warm sandstone paving from a North African old town, uneven stones with sandy joints, moonlit night tint.

---

## Tier 2 · Mission banners (8 images, 2:1) → `ui/mission_0` … `ui/mission_7`

For each one, start with: *"Create an image, wide 2:1 landscape banner for a mission briefing, same style, no text:"*

- **0 · Lumberyard Drills:** a West Oakland lumberyard at night, stacked timber, a chain-link fence, figures in berets practicing in the shadows, paint splatter on a plank.
- **1 · Central Avenue:** a fenced used-car lot at night across from a storefront community office, a tall radio antenna mast with a red light inside the lot, a guard tower, a palm tree silhouette, Los Angeles 1969.
- **2 · Terminal Island:** a harbor at dawn, colorful shipping containers, warehouses, a patrol boat with a searchlight on pink-purple water, a small medicine case glowing on a porch.
- **3 · Breakfast at Dawn:** a red-brick Chicago church before sunrise in pouring rain, warm light in a basement kitchen window, a sign-shaped banner, a long empty sidewalk where children will soon line up.
- **4 · The Handler:** a Chicago freight rail yard at night, a locomotive headlamp cutting through steam, an iron rail bridge over a dark river, a man in a trench coat and fedora waiting by a lamp.
- **5 · Lenox Avenue:** Harlem at night, 1970, a converted bus garage with a guard tower, a glowing nightclub marquee down the block, a subway entrance, neon reflections on wet streets.
- **6 · Red Hook Docks:** a Brooklyn pier in a rainstorm, a rusty freighter at the dock, cranes, stacked containers, a diver's head in the dark water.
- **7 · Embassy of the Revolution:** an old whitewashed Ottoman fort with a dome above the Algiers harbor at night, palm trees, the Mediterranean shining under the moon, a small group of figures moving along the wall.

---

## Tier 3 · Optional extras

**Ground and walls (square, seamless, from straight on):**
- `tiles/vacant_lot.jpg`: dry dirt and gravel lot with weeds and bottle caps, top-down.
- `tiles/algiers_dust.jpg`: dusty packed earth, top-down.
- `tiles/water.jpg`: dark night harbor water, small ripples, top-down.
- `walls/brick_side.jpg`: red brick wall, front view, square.
- `walls/tenement_side.jpg`: a brick tenement facade, two floors of lit and dark windows with a fire escape, front view, square.
- `walls/storefront_side.jpg`: a 1960s storefront facade with a glass window and awning, front view, square.
- `walls/alg_wall_side.jpg`: a whitewashed North African wall with blue shutters, front view, square.

**Props (each one: "single object, isometric 3/4 view from above, centered on a plain flat magenta background, same style"):**
- `props/car.png`: a 1960s American sedan, nose pointing to the lower right.
- `props/palm.png`: a tall date palm.
- `props/hedge.png`: a dark, dense city hedge.
- `props/dumpster.png`: a green metal dumpster.
- `props/firebomb.png`: a wooden crate wired with red sticks and a red blinking bulb.
- `props/printing_press.png`: a 1960s offset printing press with stacks of paper.
- `props/freighter.png`: a small rusty cargo freighter seen side-on, bow to the right.
- `props/fort_dome.png`: a whitewashed dome with a small gold finial.

Claude will remove the magenta background and size each prop.
