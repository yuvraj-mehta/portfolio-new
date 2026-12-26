# Portfolio artwork

## [Ringed planet](src/scene/planet.frag)

The WebGL 2 shader draws the ringed planet, lunar crescent, eclipse and sunrise. Each page uses the same camera for the planets, two planes of stars and the rocky foreground. The cursor and scroll position control the camera. The scene rests when the camera stops moving.

Visitors who prefer reduced motion see the matching local WebP stills without parallax. The stills also replace the planet if WebGL 2 is unavailable. Run `PW_CHANNEL=chrome node scripts/render-space.mjs` from `client` to regenerate the five views and detailed foreground using Playwright and Chrome.

## [Black hole](src/scene/wormhole.frag)

The [flight path](src/scene/flightPath.ts) carries the black hole horizontally at constant size and speed, from left to right on forward navigation and from right to left on Back. The center stays halfway between the header and the bottom of the viewport. Crossings take 1.24 seconds on desktop and 1.12 seconds on compact or touch screens. The [page transition](src/components/usePageFlight.ts) keeps the current page available while the next route loads. The crossing starts once the destination code and styles are ready. The departing page holds its scroll position while the destination mounts and scrolls to any linked milestone.

The [element animations](src/scene/tidalPull.ts) measure visible headings, controls, images and cards once on each page. Each one starts falling according to its position along the crossing and its distance above or below the path. The animation approximates gravity with a precomputed radial free-fall curve. As an element accelerates toward the moving shadow, its leading edge narrows, its length stretches and its path curves slightly. The stretch is bounded near the shadow to keep wide cards from filling the screen.

Incoming elements unfold from the disk in travel order, with more weight on top-to-bottom position on narrow screens. Their start times span 18% to 61% of the crossing. Each grows in both dimensions over the next 36% to avoid thin streaks. The disk and both sets of elements share one Web Animations timeline. If a main-thread stall delays mounting past the start of the fade, the reveal gets extra time to finish.

After the first frame, the scheduler allows up to 100 ms from the start of the crossing to find an idle slot with at least 9 ms available. React mounts the destination during that slot. Browsers without idle callbacks mount on the first animation frame. A paint separates the mount from measuring the incoming controls. Each arriving element holds its final pose until landing so the browser can release the incoming effects together.

The header stays available throughout. Choosing a different destination fades the partially revealed page and starts a fresh crossing. Repeated taps on the same link, trackpad momentum and height changes from the mobile browser toolbar leave the reveal running. Escape, Tab and interaction with a page control finish the animation immediately. Reduced motion skips it.

A [worker](src/scene/accretion.worker.ts) draws the gas independently of route layout on browsers with OffscreenCanvas and worker animation frames. If the worker cannot start, the [disk controller](src/scene/disk.ts) runs the same shader on the main thread. The [live WebGL 2 renderer](src/scene/accretion.ts) warms its program on load, draws into a bounded canvas and animates only during navigation. Orbiting gas shares a periodic texture across the front of the disk, the upper fold and the lower arc. Faster inner orbits shear the gas into streaks. The shadow and thin copper ring stay steady relative to the disk. The shader uses an artistic lens approximation. The [visual reference](https://www.space.com/black-holes-event-horizon-explained.html) is not embedded in the site.

The sky camera rests during a crossing. The same planet canvas and WebGL program move to the destination on landing. Visible elements can prepare their transforms in idle time and reuse them if their bounds still match at navigation. Incoming planets use their matching baked views until interactive parallax resumes. On browsers without WebGL 2, the [rendered disk](public/art/wormhole.webp) follows the same flight path. Run `PW_CHANNEL=chrome node scripts/render-space.mjs wormhole` from `client` to regenerate it.

From `client`, run `npm run build` followed by `PW_CHANNEL=chrome node scripts/profile-flight.mjs` to measure first navigation from Home to Experience. Add `--repeat` for 24 first and repeat transitions across Home, Experience, Projects and Skills, or `--all` for 48 transitions covering all nine pages. The probe uses Chromium compositor timestamps during the visible sweep, reports click-to-start separately and logs where intervals above 25 ms occur. It uses a desktop viewport and touch emulation. Frame intervals depend on display timing, load and hardware.

## Project artwork

The generated WebP illustrations below are hosted locally. The desk scene is retained as an earlier design. Project screenshots are labeled in the project dialogs.

## [hero.webp](public/art/hero.webp)

Create one stunning wide landscape 3:2 pixel art illustration to be used as the right-hand visual in a software developer's personal website. Artwork only, full bleed. No text, typography, watermark, logo or UI overlay.

A cinematic cozy computer science student's desk in a dark high-rise apartment at violet twilight, looking out a huge open window over a layered Indian city skyline. Pixel artist's carefully composed, highly detailed 16-bit scene, like a premium indie game background. Side-back three-quarter view of a young adult man with tousled short black hair, large dark over-ear headphones and a dark navy hoodie in a desk chair, on the RIGHT third, turned toward the LEFT, typing at his keyboard, face mostly unseen. Warm pink edge lighting on his silhouette. In the middle-left, a pair of angled slim dark desktop monitors displaying a dark code editor with little bright cyan, coral, yellow and lavender pixel strokes of syntax (NO readable letters), keyboard with lavender keycaps, a small white steaming coffee cup, a leafy plant on left of desk, a few books. Through the very large window behind is a striking luminous sky with violet and lavender clouds and a narrow ribbon of warm apricot and coral sunset at the horizon, a small ivory crescent moon and a few twinkling stars above the skyline, hazy silhouetted dark buildings studded with golden lit windows. A slender broadcast tower in the distance. Top right has a trailing hanging plant. The sky and colorful high-contrast monitor glow are the light sources. Calm, thoughtful after-hours coding mood.

Make the composition very legible at small scale, bold silhouettes, a few delightful little details. True crisp hand-placed square pixel clusters and pixel stair steps, limited rich palette, evocative lighting, no soft brush, no realism or 3D. Frame the scene with deep midnight navy shadows, nearly black towards bottom of desk and especially the far LEFT side of the frame, which should be a dark interior in shadow. All principal objects in central 70%, leave some space above his head. The top half features the beautiful violet sky. Do NOT put text in the art.

## [watt-when.webp](public/art/watt-when.webp)

Make one wide 16:9 full-bleed pixel-art illustration for a project cover, shown as a small thumbnail. No words, lettering, text, signage, icons, numbers, UI overlay, framing, borders or logos. Authentic hand-drawn detailed pixel-art like a classic cinematic 16-bit adventure game, still, visible stepped edges, crisp square pixel clusters, rich luminous lighting, deep ink navy shadowed foregrounds with a vibrant contrasting main color. Clear bold shapes that read well at small scale, uncluttered graphic composition with a striking focal point in central 65%. An enchanting, warm amber sunset looking across a residential city neighborhood at dusk, all about electricity in the community. Cinematic view from a rooftop overlooking warm lights in blocky apartment buildings, rooftop water tanks, several glittering lit apartment windows at dusk. Two silhouetted wooden electricity poles with transformers and a few gracefully swooping overhead power lines, dominant pole at left third. Huge circular glowing pale golden sun low behind a few peach orange clouds in the center above the skyline, silhouetted birds flying, black navy foreground roofs. Rich sunset orange, gold, salmon and peach with very deep indigo navy shadows. Horizontally panoramic. No text.

## [gatherly.webp](public/art/gatherly.webp)

Make one wide 16:9 full-bleed pixel-art illustration for a project cover, shown as a small thumbnail. No words, lettering, text, signage, icons, numbers, UI overlay, framing, borders or logos. Authentic hand-drawn detailed pixel-art like a classic cinematic 16-bit adventure game, still, visible stepped edges, crisp square pixel clusters, rich luminous lighting, deep ink navy shadowed foregrounds with a vibrant contrasting main color. Clear bold shapes that read well at small scale, uncluttered graphic composition with a striking focal point in central 65%. A cozy retro desktop computer showing a group video call on the glowing screen, straight-on slightly 3/4 angle, a large blue CRT computer monitor with four cute small different adult pixel people faces chatting in a 2x2 grid of differently colored tiles (a black-haired woman in a pink t-shirt, a bespectacled man with a beard, a man in yellow with headphones and a brown-skinned curly haired woman). The large centered screen takes up 55% of the frame width and most of frame height. A keyboard, a small desk plant, and a cup to the side. Background moody bedroom lit by luminous periwinkle blue and cyan dusk through venetian blinds. Rich cobalt, cornflower blue and periwinkle palette, pink highlights, navy shadows. Charming, inviting, professional. No lettering.

## [bookhive.webp](public/art/bookhive.webp)

Make one wide 16:9 full-bleed pixel-art illustration for a project cover, shown as a small thumbnail. No words, lettering, text, signage, icons, numbers, UI overlay, framing, borders or logos. Authentic hand-drawn detailed pixel-art like a classic cinematic 16-bit adventure game, still, visible stepped edges, crisp square pixel clusters, rich luminous lighting, deep ink navy shadowed foregrounds with a vibrant contrasting main color. Clear bold shapes that read well at small scale, uncluttered graphic composition with a striking focal point in central 65%. Atmospheric teal and emerald green library, close-up of a little stack of colorful old hardback library books in the center, a pair of round eyeglasses perched on the top book, and a glowing warm gold green glass banker's reading lamp to the right on a wooden desk. Background shelves full of books and daylight through an arched library window, a hanging vine on the top left. Magical green sunbeams, few sparkling dust motes. Dominant luminous teal green, seafoam and emerald palette with contrasting golden yellow light, warm highlights and inky navy shadows. Books spines have absolutely no words. No text.

## Current use

The SyncSpace cover keeps its original `gatherly.webp` asset name for compatibility. BookHive, the earlier portfolio, EcoGuardian and Stickify use locally stored product screenshots for previews. The labeled project artwork is separate from those screenshots. The SmartStock illustration is local SVG. Project Vasundhra uses the repository's optical and radar inputs rendered as two sample views.

To regenerate the lighter phone backdrops from the same shaders, run the following inside the client directory.

```sh
PW_CHANNEL=chrome node scripts/render-space.mjs planet --mobile
PW_CHANNEL=chrome node scripts/render-space.mjs terrain --mobile
PW_CHANNEL=chrome node scripts/render-space.mjs wormhole
```
