# Oddwater

A peaceful 3D freshwater aquarium simulator. Tend a planted 180 L community tank, add compatible fish groups and plants as capacity and conditions allow, and leave it idle to watch a cinematic tour of the tank and its inhabitants. There is no currency. Aquarium progress saves locally, with no offline catch-up.

## Release conventions

The StarHermit listing is named **Oddwater**. `starhermit.txt` pins engine 1.58.0, declares keyboard/gamepad controls, and names `cover.jpg`. The official runtime generates `index.html` and `starhermit-files.json`; never hand-edit the loader. Both browser and native play use the same TypeScript source.

- `cover.jpg`: 1200 × 675 landscape library art; the high-resolution original is `coverart.png` (development only).
- `favicon.svg`, `favicon.png`: a pale lime and cyan fish, aquatic leaves and a gold pearl on deep teal; the generated loader names the raster favicon.
- `icon.png`: 256 × 256 launcher icon from the same SVG.
- `LICENSE.md`: root license, matching the engine license in `LICENSE`.
- The gear button, F1 or F10 opens the engine Options: graphics, frame limit, sound, remappable controls and accessibility. Graphics changes take effect during play and follow the engine's saved preferences.
- Help (`?` or H) explains care, controls and progression; the journal provides the first goals.

## Living water remaster (1.1)

The original four fish species now use distinct FLUX.2 klein references reconstructed by TRELLIS image-large. Source images, masters and generation receipts live in `art/fish/sources/`; `tools/remaster/fish.json` records prompts and seeds. The preparation pipeline normalizes the actual model axes to +X forward, repairs texture format to PNG, and uses UV-preserving mesh simplification. Models and textures are shared between fish; each fish has an independent continuous body/tail bending phase. Live graphics changes replace the models while retaining the simulation.

The tank includes seven cherry/Amano shrimp, three nerite/ramshorn snails and three aquatic insects (mayfly nymphs and a water boatman). They walk, graze, swim and paddle independently. The nerite climbs the front glass.

**Snails** (`src/snails.ts`, ported from SimPond's `life/shells.rs`): each shell is grown by Raup's coiling model (aperture outline swept round the axis, shrinking by W^(θ/2π), inner edge at share D, translation T, aperture shape S, shoulder, tilt and lean; wall thickness, a rolled lip, a closed apex) and painted by one shell program from shell coordinates in the `custom` and `uv` attributes: flames, spiral bands, mottle, growth lines and a paler glossy inside. The zebra nerite uses SimPond's river-nerite form (low spire, huge last whorl, D-shaped aperture) in olive-gold with dense black zigzag flames, about 0.3 units long; the great ramshorn (Planorbarius) is planispiral, red-brown, about 0.36 units across. The soft body (flat-soled foot reaching behind the shell, head, snout, tentacles, eyes) is one mesh per species whose vertex hook animates pedal waves travelling forward along the sole (also drawn as moving dark bands), the head scanning and dipping to rasp while grazing, waving tentacles, the fore-body bending into turns and the whole body withdrawing into the shell. The nerite crawls over the inside of the front glass, sole to the glass, wandering with pauses to graze; ramshorns creep over the gravel with the sole following its slope, browse leaf litter or a wafer, keep a shell's width apart, and at night withdraw and lower the shell to rest. Juveniles scale with growth. Clicking a resident opens its species card. Grazers make a small contribution to algae and leftover-food removal.

### Water and tissue lighting

`src/water/` adapts the StarHermit Engine 1.38 `ocean-gpu` reference's four-cascade GPU FFT, refracted wave caustics and planar reflection. The upstream MIT notice is included. Aquarium-scale capillary waves, filter-outlet ripples and care-action rings replace ocean surf. The bounded surface uses water's 1.333 refractive index and Schlick Fresnel, scene-color refraction and depth-dependent Beer–Lambert absorption. A finite water volume adds subtle refractive distortion and bounded light shafts; opaque scene depth terminates each ray at the fish, plants or rocks. Instanced bubbles have Fresnel rims, concentrated specular highlights, varied radii, helical drift, wobble and surface ripples.

Plants and fish use custom engine light hooks for subsurface diffusion and thin-tissue transmission: leaf thickness varies near the central vein; fish fins and tails transmit more light than their bodies. Transmission depends on actual incident light direction/color, shadowing, tissue thickness and absorption. Engine 1.38's unsupported MeshPhysicalMaterial scattering/transmission fields are not used. Wave-focused caustics compose with tissue lighting on the same materials. Shrimp and snails use dedicated thickness-aware light hooks: sphere thickness follows the model scale, rod diameters and spiral-shell wall thickness travel in custom vertex attributes, and juvenile scaling reduces the optical path. Cherry/Amano tissue and snail flesh have separate wavelength absorption profiles; thin appendages transmit more light, while mineral shells use a restrained amber response. Wrapped diffusion and view-dependent forward scattering respond to incident light and shadowing and compose with the same water caustics.

### Pebble physics

`VoxelBed` simulates up to 3,000 pebbles under gravity at 60 Hz with a bounded 62 × 12 × 27 voxel broad phase, linked cell occupants, sphere contacts, restitution, friction and tank-floor/wall constraints. Settled beds sleep. Water changes and clicks on empty substrate wake and disturb nearby stones. Graphics tiers on the same device change the drawn subset while sharing one physics bed. Invertebrates use its sampled surface height.

### Graphics budgets

The engine detects hardware, controls render resolution/frame pacing and supplies live Auto adjustments. All levels run the same aquarium simulation, resident behaviors and care actions. Devices capped at Cellular use at most 600 simulated pebbles.

| Tier | Fish triangles per species, at most | Texture side | Gravel drawn | Bubbles | Shadow | Water |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Low | 1,800 | 256 | 600 | 40 | Off | Built-in materials, lit scenery, animated water and bubbles |
| Balanced | 4,000 | 512 | 1,500 | 85 | 1,024 | Same water and materials, more gravel and bubbles |
| High | 8,000 | 768 | 3,000 | 150 | 2,048 | Four 256² FFT cascades / 4 frames; 512² caustics; reflection / 6 frames; 16-step shafts |
| Ultra | 16,000 | 1,024 | 3,000 | 240 | 4,096 | FFT and reflection / 2 frames; larger reflection; 24-step shafts |

The tank opens with lit scenery and colored fish silhouettes. Model and audio loading run after the first interactive frames, and the textured models replace the silhouettes as they arrive. Low/Balanced use built-in materials without caustic or tissue hooks, and a translucent animated surface without scene-color or depth reads. High/Ultra enable the full water and tissue effects after the opening frames. The action toolbar and notebook respect the runtime’s bottom safe-area inset. On wider compact screens, time controls sit next to the action buttons near the top of the toolbar. Low-capability devices initialize a smaller, already resting gravel bed and simulate it when disturbed.

Actual generated triangle counts and asset hashes are recorded in `assets/fish/models.json`. High/Ultra retain 8/16-sample ambient occlusion and half/full-resolution bloom. Advanced water uses 13 render targets within the engine's 16-target limit. The engine handles anti-aliasing, resolution limits and saved preferences.

### Sound

MOSS generated quiet filter ambience, feeding, water pouring and a dream chime; bindings are in `sfx/manifest.txt`. YuE generated the original 90-second instrumental `music/reverie.ogg`. Prompts/seeds/receipts live in `tools/remaster/`; lossless masters live under development-only `art/audio/sources/`. Runtime Opus clips are loudness-normalized, faded and use the engine's music/effects buses. Sound starts only when the player turns it on.

## Small worlds (1.3)

The fifth Notebook tab, **Habitat**, adds Layout, Colony and Field notes pages on desktop and phone. Three fixed foreground beds can hold open gravel, a moss garden, leaf litter or a pebble refuge. Replacement starts the habitat afresh; applying an unchanged habitat is refused, except renewing leaf litter below 50%. Moss begins at 15% maturity, grows 2.5 percentage points per daylight tank hour / 0.4 at night, and provides increasing shelter. Leaf litter supplies grazing food while decaying over 48 tank hours and adding a little organic waste. Refuges provide permanent cover. The 3D scene reflects placement, moss growth and remaining leaves, resting directly on the voxel gravel surface.

The original 13 invertebrates now have persistent distinct IDs, energy and growth. Shrimp moult every 20 tank hours and recover for 1.5 hours; juveniles grow faster with good water, food and cover. Residents seek moss, leaf litter, wafers and resting places; recovering shrimp slow down, juveniles remain near cover, and ramshorn snails / nymphs rest at night. Individual wafer nutrition persists. Their aggregate energy and population affect grazing in the chemistry model. This is a forgiving game approximation: residents are not killed by neglect.

A cherry shrimp brood needs four adult cherries, moss at 35% maturity, oxygen at least 6, 82% harmony, grazer energy at least 50%, and space below the 13-shrimp limit. Sixteen settled tank hours produce two claimable shrimplets at 32% growth. Losing prerequisites pauses the brood. Welcoming is idempotent and respects capacity. Sharing two extra adult cherries retains four adults, removes their visual state and makes room for later broods. Amano larvae and nerite young require different water conditions, so neither breeds here.

Inspect a resident directly or use Colony → Watch, then **Record behavior** to discover wafer browsing, actual night rest, moult recovery and juvenile growth. Each unique note is recorded once. Two additional milestones track six home-raised shrimp and all four notes. Notes and colony events enter the existing bounded tank log.

Save schema 3 remains in `oddwater-v1` and accepts schemas 1–3. Existing aquariums gain the original crew and three unmodified beds. Habitat maturity, brood progress, individuals, next resident ID, lifetime counts and field notes persist. Restoration validates species, IDs, numeric bounds, habitat kinds and note identifiers. All ecology time stops when paused, with no offline catch-up.

## Keeper progression (1.2)

The Notebook button / **J** opens four pages: Care, Goals, Guide and Log. Care includes meal, equipment and nursery sections. The same pages are available on phones, with a scaled layout on short displays. Opening the modal removes underlying interactive widgets; the tank remains visible behind it.

- **Diet and attachment.** Flakes, sinking pellets and algae wafers have different descent rates and feeding preferences. The Place food action / T lets the player target an area of the tank. Correct meals raise individual fish trust; trust reduces stress and draws fish toward the viewing glass. School size, cover, crowding, oxygen and long lighting periods affect comfort. Fish have persistent names and can be renamed in their inspection card.
- **Equipment and light.** The filter has two upgrades, sponge load and a rinse action that preserves bacteria. The air return has two upgrades, improving oxygen recovery and visibly increasing bubbles. A 6 / 8 / 10 / 12-hour photoperiod drives real daylight, plant growth, algae and rest. The existing lighting button cycles Auto / Moonlight / Daylight as a viewing preview without changing the ecosystem schedule.
- **Temperature.** The heater defaults to 25 °C for new and existing tanks. Equipment offers targets from 23–27 °C and shows the current water temperature. During simulation time the water approaches the target gradually. A fish outside its Field Guide temperature range loses comfort, and the average penalty affects harmony.
- **Planting.** Stem maturity follows nutrients and light. At 60% maturity, trimming produces two free cuttings and reduces maturity by 45 percentage points. Planting uses a saved cutting when there is one. Full planting/cutting baskets refuse the action without spending resources.
- **Nursery.** A complete mature school or adult pair, 11 plants, the first filter upgrade, room for two fish, and 82% harmony unlock a nursery. Eggs appear among the plants. Twelve tank hours of sufficient harmony, oxygen and cover produce two juveniles; adverse conditions pause development. Welcomed juveniles start at 32% growth and grow with care, using scaled versions of the existing species models.
- **Knowledge and projects.** First observation of each of ten resident species fills the field guide. Eight milestones (complete once their progress reaches the target) and repeating keeper projects add longer goals: varied meals, taking cuttings, sustained harmony and raising juveniles. Completing a project is idempotent; each project records a fresh baseline. A bounded 30-entry tank log records observations, care, upgrades, nursery events and rehoming.
- **Stewardship.** Confirmed rehoming removes that fish’s simulation and visual state while retaining minimum school sizes. This makes room for later nursery projects at the 35-fish capacity. New fish receive distinct IDs after removals. The clean-up crew seeks wafers and contributes to algae/detritus cycling through a simulated energy budget.

Save schema 2 uses the existing `oddwater-v1` storage slot. Migration accepts both schemas, preserves old aquarium state and journal claims, fills new fields, validates finite bounds, and clears transient food particles. New progression, names, nursery progress, juvenile growth and project baselines survive reloads. Time advances only while playing and unpaused.

## Fish-tank simulator and cinematic tour (1.4)

Wonder, dreams and all purchase prices are removed: fish groups (capacity 35), plants (36), equipment upgrades, habitats, nurseries and shrimp broods are free and gated only by capacity and conditions. The Dream tool and its three objects are gone; the fifth tool is **Watch** (V). The journal's fourth task is rinsing the filter sponge; journal tasks and milestones complete automatically and keeper projects have a Complete button, without rewards. Save schema 4 stays in `oddwater-v1`, accepts schemas 1–4 and drops `wonder`, `dreams`, `claimed` and `milestones` from older saves.

Schools are not in lockstep (after SimPond's `fish::quirk`): from its ID each fish has a steady cruising pace (±8 %, drifting ±5 %), tail-beat rate (±12 %) and school cohesion (±25 %).

**Cinematic tour** (`src/cinematic.ts`): after 45 s (`IDLE_SECONDS`) with no pointer movement, press, wheel, key, touch, action or gamepad input, and with no notebook, help, drag, food placement, hardscape drag or confirmation open, all UI/HUD overlays (including bars, captions and hint text) hide and the mouse cursor is hidden via `setCursor("none")` (`hideCursor()`), leaving an unobstructed view while the camera tours the tank. Shots last 11 s and alternate between a tank shot (slow push-in, arc, dolly along the gravel, through the end glass, crane over the top, light on the surface) and an inhabitant shot (a fish tracked along the glass, weighted toward the larger species; the largest school of four or more; a peppered cory at gravel level; a shrimp, snail or insect close-up, preferring the nerite on the glass), each drawn from a shuffled bag, never twice in a row, skipping shots without a subject. The eye always stays outside the glass. Fish shots trail the fish with lead room on a third, lenses are chosen so the subject keeps its size in frame, and the camera follows on critically damped springs, slower for the first 3 s so each shot eases in; moves over 8 units dip to black for 0.45 s. On tiers with bloom (High/Ultra) thin-lens bokeh with near-field gather (`bokeh.nearField`) focuses on the subject, with a wider aperture for longer lenses. Narrow screens widen the field of view. Reduce motion slows the springs. Any input ends the tour, immediately restores the HUD and game cursor (`showCursor()`), and does nothing else that frame; the camera eases back to the orbit over 1.4 s. The pointer is ignored for 1.5 s after the tour starts so clicking Watch does not end it.

## Keeper expansions (1.5)

- **Courting waits on the water.** Both fish nurseries and cherry shrimp broods pause whenever ammonia exceeds 0.05 mg/L, oxygen drops below 6 mg/L, or harmony falls below 82% (and fish nurseries also require 11 plants). Waiting state persists across saves, writes clear entries to the tank log when pausing and resuming, and displays the exact water reason in the notebook.
- **Movable hardscape.** Driftwood and river stone pieces can be placed, removed (up to 8 pieces) and dragged directly across the gravel bed via Notebook → Habitat → Scape (`Drag pieces in tank`). Placed pieces collide cleanly with fish (`obstacles.ts`), disturb pebbles while dragged, and act as cover that raises fish comfort and draws resting or stressed fish nearby.
- **Who is comfortable.** Notebook → Care → Comfort sorts every resident fish in the active tank worst-first, naming who is gasping (low oxygen, high ammonia or high nitrite), too cool, too warm, uneasy or fine, with a Visit shortcut for each fish.
- **Colour washes.** Neon tetras can display a pale or gold colour wash on both placeholder and textured models. Inspecting a pale-wash or gold-wash tetra records it once in the Field Guide and tank log, and displays its wash on its inspection card.
- **Shared flake rush.** Placing or serving flakes triggers a short cohesive surface rush (`rush`) drawing schooling flake-eaters upward toward the drop spot with light surface ripples; it changes only visible schooling behavior.
- **Second tank (45 L observation tank).** A 45 L side tank runs with its own independent water chemistry, heater, photoperiod, filter sponge, plants and up to 8 fish. Players switch between the 180 L main tank and 45 L side tank from the HUD. Moving a fish between tanks asks for confirmation in its inspection card and preserves minimum social groups in the main tank.
- **Optional shrimp hunter.** The dwarf cichlid (*Apistogramma cacatuoides*) is an optional fifth species whose Field Guide entry and neighbour card explain before adding that it hunts shrimp whenever moss cover is below 35% maturity, and that shrimp are not required. Thick moss (35% or higher) shelters the colony.
- **Named weeks.** Notebook → Goals → Named weeks offers three challenge tanks with set opening constraints (`Heavy bioload`, `Short winter day`, and `Still water`). Each week tracks how many tank hours the water holds its stability goal (6 hours) and records completed weeks across saves while preserving the player's main aquarium in `oddwater-sandbox-v1` so they can return at any time.

## Packaging and publishing

`npm run package` regenerates the loader and file index. Set `STARHERMIT` to another installed 1.58.0 runtime if needed. Type-check using the runtime's generated declarations and TypeScript 5 or later.

`npm run publish:starhermit` uses `../tools/upload-game.mjs`, the shared uploader, and credentials in `../.env`. It packages exactly the files indexed at a clean Git HEAD, creates the listing once, updates the existing game on subsequent releases, and records its ID, URL, source commit and archive hash in `publication.json`. Development documentation, tools, tests, the original cover and publication receipts stay out of the upload. Never ship credentials.

## Artwork provenance

Cover generated with the built-in imagegen tool. Prompt: a peaceful slightly impossible planted freshwater aquarium with neon tetras, harlequin rasboras, peppered corys, one pearl gourami, branching driftwood, aquatic leaves, gravel, and a luminous pearl orbiting a tiny underwater moon. Cinematic 3D key art in deep teal, moss green, pale lime and pearl gold, gentle caustics; no people, ocean coral, text, logos or watermarks. The SVG icon is authored in the repository; PNGs are rendered from it with `rsvg-convert`.

## Verification

`npm test` runs 15 ecosystem/save/progression tests, eight habitat/colony regressions and three voxel-physics regressions, validates every indexed package hash, invokes the official package check, and drives desktop, phone, notebook, complete fish and shrimp nursery progression, habitat placement, behavior recording, water/audio and Ultra rendering scripts. `tests/native/residents.play` also checks inspection and fish purchases. `npm run test:browser` starts the packaged game before any user gesture and checks care, sound activation, Options and all notebook pages at 1366 × 768 desktop and 390 × 844 / DPR 3 phone sizes. Screenshots and asset-generation receipts are retained under development-only `art/`.

The 1.1 release was checked on 2026-11-07: strict TypeScript, voxel physics, official package validation, native Low/Balanced/High/Ultra rendering, feeding/rewards/dreams, water-change gravel disturbance, day/night lighting, audio controls and fish purchases passed. Standard desktop and phone browser startup passed with no game console errors or warnings. Driver-only warnings from software WebGL are filtered. Startup audio loads in the background so the browser does not wait for audio unlock before showing the aquarium.

The forced-High browser capture exceeded the software renderer's screenshot timeout while the machine's hardware GPU was reserved by another benchmark; full High/Ultra effects were verified with the native runtime. These are functional rendering checks, not a 60 FPS certification. Ultra's maximum-feature water is intentionally demanding.

Oddwater's public URL remains https://141f9640-ec24-41b9-86b0-0115fd956448.starhermit.com/index.html. `publication.json` records the current published version, verified file hashes, source commit and archive hash.

Version 1.1 published on 2026-11-07 from source commit `b12b62f`. All 47 indexed production files matched their SHA-256 hashes and the library cover matched `cover.jpg`. Production browser checks passed on desktop and phone, including startup without input, care, sound activation and Options, with no game console errors or warnings.

The 1.2 validation includes 15 model/migration tests, three pebble-physics tests, the original care and dream flows, all notebook pages at desktop/phone sizes, a complete project-to-nursery playthrough, food placement, renaming and confirmed rehoming. Native rendering passed at Low, Balanced, High and Ultra. Desktop/phone browser tests use the engine’s actual accessible control bounds and require notebook controls to exist, with no game console errors or warnings.

Version 1.2 published on 2026-11-07 from source commit `fd9bf37`. All 48 indexed production files matched their release hashes. Desktop and phone production tests passed care, sound, Options and every notebook page with no game console errors or warnings. The publication receipt records the game ID, release hash and verification results.

The 1.3 validation covers 26 model/physics regressions (15 aquarium, eight ecology, three gravel), the official 120-frame package check, all existing care/notebook/nursery flows, habitat placement, a complete shrimp brood and juvenile behavior observation. Native Low/Balanced/High/Ultra checks passed. A separate fully stocked High test with 35 fish, 36 plants, 13 shrimp and all dreams rendered with no skipped objects. Desktop and phone packaged browser checks passed all notebook and Habitat pages with no game console errors or warnings. Review images and reports are in `art/review/1.3/`.

The final UI pass also completed the full shrimp grow/share/rebreed cycle, verified readable observation notifications above inspection cards, and exercised Habitat controls at both 390- and 320-pixel phone widths. All 50 indexed runtime files match the final package hashes.

Version 1.3 published on 2026-11-07 from source commit `9ee0bf7`. All 50 indexed production files and the library cover matched the release. Production desktop and phone checks passed startup, care, sound, Options, all notebook pages, and Habitat / Colony / Field notes with no game console errors or warnings. The final publication receipt and browser report record the verified release.

Version 1.3.1 adds species-specific shrimp and snail scattering. Strict TypeScript and the official 120-frame package check pass. An isolated scene renders the actual four resident meshes with front/back lighting and scattering toggled; image comparisons confirm visible transmission for cherry shrimp, Amano shrimp, nerite flesh and ramshorn flesh, a stronger backlight response, and weaker mineral-shell scattering. The High-quality aquarium/day/night render also passes with caustics composed. Captures and comparison measurements are retained in `art/review/1.3.1/`; the review scene and script are under `tests/` and excluded from the shipped game.

Version 1.3.1 published from `04ea100`; all 50 hosted runtime files and the library cover matched the release. Live desktop and phone browser checks passed with no game console errors or warnings. The publication receipt and `art/review/1.3.1/browser-production.json` record the verified build.

<!-- display-localization:start -->

### Display language

Authored UI text, canvas labels, selector options and composed messages resolve through the packaged string catalog. Message keys are short and stable, so long story passages fit the runtime’s string-key limit. Display translation preserves simulation and protocol values, interpolated player names and entered text. The source English catalog is shipped; additional languages are available only when their entire catalog has validated translations.

The language panel opens with F2, saves the player’s choice and offers Automatic to follow the account or device language. Packaged script fonts apply to both native and browser text.

<!-- display-localization:end -->

<!-- regional-localization:start -->

### Regional interface languages

The string tables include complete regional variants for `en-SG`, `en-HK`, `en-BQ`, `fr-BE`, `de-BE`, `de-BR`, `es-CO`, `de-IT`, `fr-IT`, `es-CL`, `es-AR`, `es-EC`. These reuse the corresponding existing translations in their language family. The runtime can resolve the exact regional tag. Language selection is available from the game’s Options panel or F2 and is saved per player in `ui.language`. Changes apply during play. Additional national, regional and indigenous language packs are only shipped once every English message has a translation with intact placeholders and markup. Complete additional language tables: `nl-BE`, `nl-NL`, `ja-JP`, `zh-SG`, `ms-SG`, `ta-SG`, `zh-HK`, `yue-HK`, `fi-FI`, `sv-FI`, `ru-FI`, `et-EE`, `ru-EE`, `id-ID`, `vi-VN`, `da-DE`, `lb-BE`, `co-FR`, `eu-FR`, `ca-FR`, `oc-FR`, `sl-IT`, `fur-IT`, `ca-IT`, `oc-IT`, `ca-ES`, `eu-ES`, `gl-ES`, `su-ID`, `bew-ID`, `km-VN`.

<!-- regional-localization:end -->

## Engine 1.58.0

Browser play uses the StarHermit 1.58.0 web runtime. The game uses the engine’s Auto and Custom graphics settings. The runtime reserves the scene-color copy for the aquarium’s water shaders before allocating cached shadows. Automatic ray-traced shadows are enabled on supported Vulkan devices, with mapped-shadow fallbacks elsewhere. Packaging creates block-compressed runtime textures and compressed glTF copies, retaining original image fallbacks.

Browser rendering uses the engine's asynchronous pipeline creation so newly encountered materials do not stall the page. Native play retains the engine's synchronous pipeline behavior.

Higher graphics tiers use native per-object motion blur for moving pieces and effects, with hooked `vertex_previous` tail-bend motion vectors on fish models. Camera motion stays sharp, lower tiers omit the effect, and the runtime's Motion blur and Reduce motion preferences remain authoritative. High and Ultra cinematic depth of field enables near-field bokeh (`bokeh.nearField`) so foreground plants and passing fish defocus smoothly over focused subjects, and directional light shadows use contact-hardening PCSS penumbra (`shadow.penumbra`).

On engine 1.53.0 and later, browser play through WebGL 2 compiles a frame's shader programs together and holds that frame until they are linked, blends skinned meshes in one pass, reuses the window pass's depth, and uses a hardware WebGL 2 context when WebGPU's adapter is software.

With host API minor 58, Auto graphics uses the engine’s device resolution and quality budgets.
