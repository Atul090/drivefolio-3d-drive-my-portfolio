# Atul's garage — the drivable portfolio

A small 3D world you drive a car around to discover the content, in the spirit of
[bruno-simon.com](https://bruno-simon.com/). It is a companion to the regular site at
[atuldeepsingh.com](https://atuldeepsingh.com), which stays as it is; every "site" link in the world
points back there, and visitors whose browser can't run WebGL get a card that sends them there too.

React 19 + Vite 7 + TypeScript, Three.js via `@react-three/fiber` / `@react-three/drei`, physics via
`@react-three/rapier`, Tailwind v4 for the HUD. No other runtime dependencies.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview
```

URL flags: `?view=play` forces the world even where detection would show the fallback card
(`?view=fallback` the reverse; both saved under `localStorage` key `ads:view`). `?theme=day|night`
(saved under `ads:theme`; default follows the OS colour scheme). `?quality=low|high`. `?grass=N` sets the
blade count. `?world=letters,signs,…` mounts only some props. `?spawn=x,z` starts the car elsewhere
(the playground is around `52,64`). The last four exist for slow machines and headless testing.

## The world

| Area | Where | What's there |
| --- | --- | --- |
| Home | centre | Your name as physical 3D letters you can knock over, the tagline painted on the ground, start pad, painted arrows to every area. |
| About | west | The 11 tools from `primaryStack` as a pyramid of crates (dynamic bodies, labels on both faces). `E`/Read opens the bio, principles and full stack. |
| Experience | east | One pillar per role plus education, height proportional to months in the role, newest first. `E` opens the full bullets. |
| Projects | north | Five billboards in an arc, one per project. Drive onto a parking ring and the board lights up; `E`/Open shows the case study in a dialog with prev/next and a link to the write-up on the main site. |
| Contact | south | Mailbox with your email, five knockable blocks with the social handles. `E` opens the links. |
| Blog | south-west | A notice board under a little roof with the six posts from blog.atuldeepsingh.com pinned to it as paper cards (date, title, tags), a stack of journals to scatter, a bench. `E` opens the post list with links to each write-up and to the blog index. |
| Playground | south-east | A Hot Wheels stunt park: two orange booster pads, a loop, a jump ramp with a hoop to fly through, a quarter pipe. Bowling (ten pins, counted on the HUD) and a brick wall at the back. |

The island: a painted ground map (tiled paths with grout running from the start to every area, worn
earth along their edges, tiled plazas, grass with large and fine mottling, dry drifts, sand patches, a
beach), a cliff edge, animated water with shoreline foam and sparkle, a sky dome with sun, stars and
drifting clouds, curved wind-swayed grass blades, wildflowers in drifts, four kinds of tree (oak,
cherry, birch, pine) with bare earth under the canopy, bushes, rocks, lanterns, benches and fences.
Invisible walls at ±96 m keep the car out of the sea.

### Sound

Everything is synthesised with the Web Audio API; there are no audio files. The graph is built on the
Start click (browsers keep audio locked until a gesture) and runs through a compressor:

- **Engine**: saw + sub-square through a soft clipper and a low-pass whose pitch and cutoff follow speed,
  plus a band-passed noise layer for exhaust; **tyres** (noise ∝ speed while grounded) and **wind**
  (noise ∝ speed²).
- **Impacts**: the car compares the velocity it set with what the solver returned; a large jump means a
  collision, and plays a noise burst plus a low thump scaled by the difference. Landings add a short
  suspension "boing".
- **Stunts**: a rising sweep for the booster pad, an arpeggio for a loop, a two-note chime for the hoop,
  a clatter for each bowling pin.
- **Ambience**: a slow breeze swell; bird chirps by day, pulsed crickets by night, cross-fading with the
  theme's lamp value.
- **Horn**: `H` (or the touch button), two detuned saws.

`M` or the ♪ button mutes; the choice is saved under `localStorage` key `ads:sound`. The context is
suspended while the tab is hidden.

### The stunt park

Drive north over a booster pad and the car is set to 34 m/s, enough to carry it round the loop or off
the jump without holding Shift. The loop is a helix: over one turn the track shifts 6 m east, so the
descending side lands beside the entry lane. The jump ramp throws the car through a yellow hoop about
5 m up; the quarter pipe along the south edge sends it skywards for air time. Stunts are tallied under
the minimap (best air time, longest jump, loops, hoops) and announced with a short toast.

Physics (`world/Car.tsx`): the body is free to rotate. Each step a ray along the body's own down finds
the surface under the wheels; throttle, grip and drag act along that surface, and the angular velocity
is set to steering about the body's up plus a torque that turns the body's up toward the surface normal
(world up when airborne), with a feed-forward term for how fast the surface itself is turning. That is
what lets the car climb ramps, ride the loop ceiling and land on its wheels. On the loop a channel
assist keeps the car on the helix centreline and points the nose along the track, the way a real Hot
Wheels track holds the car in its groove. Curved track is built from short cuboid planks (48 on the
loop, 12 on the pipe); the chassis collider is rounded so it glides over the seams.

### Day and night

`N`, the ☾/☀ button, or `?theme=` switches between day and night; the default follows
`prefers-color-scheme`. The change is a two-second dusk: sky, fog, both lights, the grass and water
shaders and every in-world label ease between the two palettes in `world/theme.ts`. At night the
lanterns glow and throw warm pools on the ground, the billboards get a lamp bar and a wash of light,
the car's headlights come on (one spotlight), and fireflies drift over the grass.

### Controls

`W A S D` / arrows drive, `Shift` boosts, `Space` brakes, `E`/`Enter` opens what you're next to, `R`
teleports back to the start (also the "I'm stuck" button; the car also resets itself if it falls off
the island or is flung above 40 m), `H` horn, `N` toggles night, `M` mutes, `Esc` closes panels. Touch
devices get an on-screen joystick, brake, horn and reset.

## How it works

- **Car** (`world/Car.tsx`): one dynamic rigid body, free to rotate, with a frictionless rounded
  chassis collider and continuous collision detection. Every physics step reads `lib/input.ts` and
  applies lateral grip (removes 88 % of sideways velocity on flat ground, far less on walls so the loop's
  rails can steer), drag, braking, a forward impulse up to 21 m/s (×1.5 boost) along the surface under
  the wheels, and the righting/steering angular velocity described under *The stunt park*. Position,
  heading, grounded state and up-vector are published to `carState` for the camera, minimap and zone
  detection without React re-renders.
- **Camera** (`world/CameraRig.tsx`): fixed-angle follow camera, never rotates, eased toward the car,
  follows jumps part of the way up, pulls back with speed, on portrait screens, and by 35 % inside the
  playground so the loop and hoop stay in frame. The shadow-casting light rides along so shadows stay
  sharp around the car.
- **Ground** (`world/groundMap.ts`, `world/Island.tsx`): the island's surface is painted once into a
  2048 px canvas (1024 on low quality) and used as the texture of an extruded rounded square. A second
  512 px mask (grass / sand / paved) drives where grass blades grow and where trees and rocks may stand.
- **Grass** (`world/Grass.tsx`): 70 000 blades (30 000 on low) in one instanced draw. Each blade is a
  tapered seven-vertex strip bent along a quadratic curve; blades are placed in clumps of 3–7 with
  shared height and dryness, lean a little, and sway in a wind field of two travelling waves plus a slow
  gust band. Shading is a wrapped half-Lambert from the sun direction with translucency when lit from
  behind and mild occlusion at the root. The patch wraps around the car with a modulo, so the ground
  always looks covered while the count stays fixed; blades on paving, sand or water collapse to zero
  through the mask. `world/Flowers.tsx` uses the same trick for billboarded wildflowers.
- **Sky** (`world/Sky.tsx`): a gradient dome (horizon → zenith) drawn behind everything with a sun/moon
  disc and glow along `SUN_DIR`, hashed stars that fade in at night, and sixteen billboard clouds
  ringing the camera. Fog, sea haze and sky horizon share one colour from the theme.
- **Lighting** (`world/World.tsx`, `world/theme.ts`): no tone mapping (`flat`), so colours render as
  authored. Light intensities are in three.js's physically-correct units, where an upward face receives
  about (hemisphere + sun × 0.82) / π of its albedo; day is tuned to ≈ 1.1.
- **Text in the world** (`world/Label.tsx`): every label is a canvas texture on a plane (wrapped,
  aligned, mipmapped). No font downloads and no suspense on the hot path. Ground paint is rotated by
  `GROUND_TEXT_ROT` so it reads horizontally from the fixed camera.
- **Zones** (`world/Zones.tsx`): distance checks eight times a second set `activeZone` and
  `focusedProject`; the HUD prompt, panel content and billboard highlight follow.
- **HUD** (`ui/Hud.tsx`): welcome card, top bar (controls, "I'm stuck", day/night, quality, link to the
  main site), zone prompt, slide-in content panel, minimap (SVG, updated by rAF), touch controls, project
  dialog (native `<dialog>`, Esc/backdrop close, focus trapped and returned, prev/next).
- **Fallback** (`ui/Fallback.tsx`): a card linking to atuldeepsingh.com with a "try anyway" button.
  Shown when WebGL is missing, the renderer is software, data-saver is on, memory/cores are very low,
  the visitor prefers reduced motion, the world throws, or it hasn't rendered within 15 s.
- **Content** lives only in `src/data/portfolio.ts` (bio, stack, experience, projects, links, blog
  posts, zone copy, welcome and fallback text, controls list). World layout constants are in
  `world/layout.ts`. The blog list was read from blog.atuldeepsingh.com's bundle on 6 Dec 2026; the
  site is hash-routed, so post links are `/#/writing/<slug>`. Add new posts to `blog.posts` and both
  the board and the panel update.

## Accessibility and non-negotiables

- Panels, the dialog and the fallback card are real HTML, keyboard-navigable with visible focus; the
  in-world text is decorative duplication. Skip link jumps to the HUD.
- Reduced motion: the world is motion by definition, so these visitors get the fallback card (and the
  regular site) with the 3D version one click away.
- Pixel ratio capped at 2 (1.5 on low-power devices). Phones and devices reporting ≤ 2 cores or
  ≤ 2 GB start on low quality; everything else starts high and `PerformanceMonitor` lowers DPR to 1 under
  45 fps, then switches quality to low (no shadows, 30 000 blades instead of 70 000, fewer trees, bushes,
  rocks and bricks, a 1024 px ground map). The Quality button toggles manually.
- Loading screen with real milestones: fonts → world chunk → physics init → first frames.
- Meta/OG tags copied from the current site, with `og:url` and `canonical` pointing at this build's own
  URL (see Deploy).

## Bundle

Shell (loader, HUD, fallback): 46 kB app + 9 kB vendor + 27 kB CSS ≈ 25 kB gzip. The world then lazily
loads three (193 kB gzip), fiber + drei (124 kB), rapier (841 kB gzip; the `rapier3d-compat` package
embeds its WASM as base64) and the world code (14 kB). The loader covers this. Switching to
`@dimforge/rapier3d` with a real `.wasm` asset would roughly halve the rapier chunk and is the first
optimisation to make if load time matters.

## Deploy

The regular site keeps `atuldeepsingh.com`. Host this build on a subdomain and link to it from there.
`drive.atuldeepsingh.com` is used below and in `index.html` (`og:url`, `canonical`); change both if you
pick another name.

### Vercel

1. Push to GitHub, import at vercel.com. `vercel.json` sets build, output, SPA rewrite and cache headers.
2. Settings → Domains → add `drive.atuldeepsingh.com`.
3. At your DNS provider add **CNAME** `drive` → `cname.vercel-dns.com` (use the value Vercel shows if it
   differs). Nothing else changes: the apex, `www`, `blog`, `gipher`, `genify`, MX and TXT records stay.
4. Verify `curl -sI https://drive.atuldeepsingh.com | head -5` and that `/logo.png` resolves for OG.

### Netlify

Import from Git; `netlify.toml` provides build, publish, redirect and headers. Add
`drive.atuldeepsingh.com` as a custom domain; **CNAME** `drive` → `<site>.netlify.app`.

### Linking from the main site

A line in the hero or footer of atuldeepsingh.com such as "Prefer to drive? → drive.atuldeepsingh.com"
is enough; the world links back on the welcome card, the top bar, every panel and the project dialog.

## Verified

Headless Chrome (SwiftShader) via CDP, simulating key presses, against `vite preview` of the production
build: load → welcome → start → drive to the project boards → `E` opens the case study (with the link
back to the site); the fallback card at `?view=fallback`. Earlier runs covered About, Experience and
Contact panels via `E`, mobile 390×844 with joystick, and both themes at `?quality=low&grass=3000`
(SwiftShader cannot run the full grass count).

Blog area: `?spawn=-46,52`, drive north onto the ring, `E` → panel with the six posts and links; the
board shows the cards; the zone appears on the minimap and gets its own painted arrow and lanterns.

After the free-rotation car landed, the production build was re-run: home → project boards → `E`
(zone panel, then the middle board's case study from its parking ring), and mobile 390×844 in the
stunt park (booster toast, prompt above the touch controls). No console errors.

Terrain, sky and both themes re-checked after the grass/scenery rewrite at `?quality=low&grass=9000`
from the start pad and from the island's south-west edge (`?spawn=-60,86`): blades green with lit tips,
flowers, pine, rocks, beach and water; night with moonlit grass and fireflies. The loop still completes
with the slower car (pad-driven). Sound cannot be heard headlessly; the audio graph is constructed
without errors and every call is a no-op until the context is running.

Stunt park, sampled from in-page physics state while holding forward from `?spawn=50,64` and
`?spawn=64,66`: booster to 36 m/s → full loop, grounded throughout, inverted at the top (up-vector
y = −0.95 at 10 m), upright exit at 25 m/s → `loops: 1`; booster → jump ramp → 1.2 s airborne, 44 m
flight, through the hoop → `hoops: 1`, landed on its wheels. Note that rapier clamps each frame's
physics to 0.5 s, so in SwiftShader (≈ 2 s per frame) the car moves at roughly a quarter speed;
screenshots from headless runs under-report distance, the physics samples do not.

## Assumed or stubbed

1. **Subdomain** `drive.atuldeepsingh.com` is a placeholder for wherever you host this.
2. **Car and world geometry** are primitives (boxes, cylinders, cones), not modelled assets. Swapping in
   a GLTF car is a one-component change in `world/Car.tsx`.
3. **Content** mirrors the current site. "HUFT mobile app APIs" problem/decisions text is my wording.
   The dialog's "atuldeepsingh.com ↗" link goes to `/#work` on the main site.
4. **Zone copy** (hints, welcome and fallback text, "Atul's garage") is mine; edit `zones` and `world`
   in the data file.
5. **Audio is synthesised**, so it sounds like a toy car rather than a recording. If you want a real
   engine, replace the oscillator stack in `lib/audio.ts › buildEngine` with a looped sample whose
   `playbackRate` follows speed; the rest of the graph stays.
6. **Night palette** values (moonlight colour, lamp warmth, firefly count) are my taste; all in
   `world/theme.ts`.
7. **Pillar heights** are computed from `start`/`end` months in `experience`; the HUFT pillar is capped
   at 7 m.
7b. **Stunt park tuning** (loop radius 5.5 m, helix shift 6 m, pad speed 34 m/s, ramp 9 × 2.8 m, hoop at
   5.2 m) is set so the loop and the hoop both work from a pad without Shift. The car's own top speed is
   21 m/s (was 25) after the request to slow it a little; pads are independent of it; constants in
   `world/layout.ts › stuntPark` and the top of `world/Car.tsx`. The quarter pipe has no scripted stunt,
   it just launches the car.
8. **Headless only.** SwiftShader confirms correctness, not frame rate. Check 60 fps on your laptop and
   on a phone; the Quality toggle and the automatic DPR step-down are the levers.
