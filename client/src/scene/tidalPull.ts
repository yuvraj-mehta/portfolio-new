import { position, shadowRadius, type Flight } from "./flightPath";

// Each target is one visual unit. Stop at cards so their labels and images
// stay attached as the card stretches. Leave the fixed navigation alone.
const targets = [
  ".study-hero > *, .study-sections > *, .study-nav > *, .study-intro > *, .recruit-hero > *, .recruit-projects > a, .recruit-info > *, .demo-shell, .constellation, .rating-chart, .difficulty, .role-match, .recruiter > .text-link",
  ".hero-identity > a", ".hero-copy > :is(h1,p)", ".actions > *", ".connect > *", ".planet-scene",
  ".section-heading > *", ".gallery-controls > button", ".gallery-dots", ".journey li", ".site-footer .wrap > *",
  ".page-title > *", ".about-intro p", ".about-intro > img", ".about-block > :is(p,h3)", ".interests > a", ".awards > div",
  ".timeline-heading > *", ".timeline ol > li", ".timeline-side > :is(h2,a)", ".timeline-side article",
  ".filters button", ".search-box", ".project", ".archive-item", ".archive > h2", ".empty > *",
  ".skill-section h2", ".skill-item", ".skill-examples a", ".core-skills > :is(h2,p)", ".core-skills a",
  ".coding-total", ".platform", ".reading > .stats-note", ".coding-extras > *",
  ".chat-prompts > *", ".chat-toolbar > *", ".chat-thread", ".chat-composer",
  ".contact section > :is(p,details)", ".contact-list > *", ".contact-form > *",
].join(",");

// Prime the same set in CSS, including late arrivals like carousel controls.
// An identity translation establishes coordinates without requesting a GPU layer.
export const flightStyles = `@media (prefers-reduced-motion: no-preference) {
  :where(.page-content :is(${targets})) { translate: 0; }
  :where([data-flight-layer]) { will-change: transform; }
}`;

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

// Radial free fall from rest under inverse-square gravity, parameterized by
// angle. End at a finite radius (before pi) and map that point to capture.
// This puts more samples in the final, fastest part of the fall.
const capture = 2.35;
const infall = Array.from({ length: 21 }, (_, i) => {
  const angle = capture * i / 20;
  return {
    progress: (angle + Math.sin(angle)) / (capture + Math.sin(capture)),
    pull: (1 - Math.cos(angle)) / (1 - Math.cos(capture)),
  };
});
const emergence = Array.from({ length: 16 }, (_, i) => ({
  progress: i / 15, pull: 1 - smooth(i / 15),
}));

// Prepare forward paths while the browser is idle. A layout, scroll or
// direction change invalidates the corresponding geometry at click time.
const prepared = new WeakMap<HTMLElement, { geometry: string; effect: KeyframeEffect }>();

function paths(page: HTMLElement, flight: Flight, arriving: boolean) {
  const { width, height, top, duration, direction } = flight;
  const side = arriving ? direction : -direction;
  const horizon = top + height / 2;
  const gallery = page.querySelector(".gallery-viewport")?.getBoundingClientRect();
  // Soften the field inside three shadow radii to bound the stretch.
  const fieldRadius = Math.max(1, 3 * shadowRadius(flight));
  // On narrow screens most cards share a column. Let the wave travel down
  // those rows while still following the disk across side-by-side controls.
  const across = width < 760 ? .32 : .72;

  // Read the whole visible set before writing styles. Coordinates remain in
  // viewport space even when departing from a scrolled timeline or gallery.
  const parts = Array.from(page.querySelectorAll<HTMLElement>(targets)).flatMap(el => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom <= top || box.top >= top + height ||
        box.right <= 0 || box.left >= width) return [];
    if (gallery && el.matches(".gallery .project") &&
        (box.left >= gallery.right || box.right <= gallery.left)) return [];
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const along = Math.min(1, Math.max(0, .5 + direction * (x / width - .5)));
    const altitude = Math.min(1, Math.abs(y - horizon) * 2 / height);
    const order = across * along + (1 - across) * (y - top) / height;
    const opacity = Number(getComputedStyle(el).opacity);
    return [{ el, x, y, along, altitude, order, opacity, w: box.width, h: box.height }];
  });
  // Spread even closely packed controls over the crossing. Rank only the
  // visible elements so a long list below the fold cannot delay the reveal.
  if (arriving) parts.sort((a, b) => a.order - b.order);
  // Sample the curved paths once. The compositor can then interpolate each
  // transform independently, even while React is busy mounting the next page.
  const samples = arriving ? emergence : infall;
  return parts.map(({ el, x, y, along, altitude, opacity, w, h }, index) => {
    const geometry = [width, height, top, direction, duration, x, y, w, h, opacity].join(",");
    const cached = prepared.get(el);
    if (!arriving && cached?.geometry === geometry) return cached.effect;
    const rank = parts.length > 1 ? index / (parts.length - 1) : .5;
    // The leading edge of the page feels the pull first. Elements farther
    // above or below the path have farther to fall into the moving shadow.
    const release = arriving ? .18 + .43 * rank : .19 * along + .035 * altitude;
    const travel = arriving ? .36 : .275 + .115 * along + .09 * altitude;
    const delay = arriving ? release : 0;
    const remaining = 1 - delay;
    let previous = 0;
    const keyframes = samples.map(({ progress, pull }) => {
      // After release, shed the disk's horizontal velocity in its wake.
      const drift = arriving ? progress / (1 + 2.5 * progress) : progress;
      const center = position(release + travel * drift, flight);
      const dx = center.x - x, dy = center.y - y;
      const axis = Math.atan2(dy, dx);
      // Use a continuous angle so interpolation never spins through a full
      // turn when the moving center crosses atan2's branch cut.
      const angle = axis + Math.round((previous - axis) / (2 * Math.PI)) * 2 * Math.PI;
      previous = angle;
      const length = Math.max(1, Math.abs(w * Math.cos(axis)) + Math.abs(h * Math.sin(axis)));
      // Stretch along the local radius and compress across it. A projective
      // taper makes the edge nearest the shadow thinner than the trailing edge.
      const tension = Math.sin(Math.PI * pull);
      const distance = Math.hypot(dx, dy);
      const gap = distance * (1 - pull);
      const gravity = 1 / (1 + (gap / fieldRadius) ** 2);
      const strain = arriving ? tension : tension * (.65 + .7 * gravity);
      const stretch = Math.min(1.15, .8 * distance / length) * strain;
      // On release grow both axes together. Inverting the outgoing stretch
      // exposed full-length slivers while cards were still almost flat.
      const radial = Math.max(.001, arriving
        ? (1 - pull) * (1 + Math.min(stretch, .48 * tension))
        : (1 + stretch) * (1 - pull ** 2.3));
      const transverse = Math.max(.001, (1 - pull) ** (arriving ? 1.12 : 1.4));
      const taper = (arriving ? .16 : .3) * strain / length;
      const spin = side * .36 * pull;
      const orbit = side * (arriving ? .24 * pull * (1 - pull) : .12 * strain);
      const advance = arriving ? pull + .21 * tension * (1 - pull) : pull;
      const tx = dx * advance - dy * orbit;
      const ty = dy * advance + dx * orbit;
      const transform = `translate3d(${tx}px,${ty}px,0) rotate(${angle + spin}rad)
        matrix3d(${radial},0,0,${taper},0,${transverse},0,0,0,0,1,0,0,0,0,1)
        rotate(${-angle}rad)`;
      const offset = (release - delay + progress * travel) / remaining;
      const visibility = arriving ? smooth(progress / .65) : 1 - smooth((pull - .68) / .32);
      return { offset, transform, opacity: opacity * visibility };
    });
    // Stagger departures inside the keyframes. Starting and retiring a new
    // layer for every falling item competes with mounting the incoming page.
    if (!arriving && release > 0) keyframes.unshift({ ...keyframes[0], offset: 0 });
    keyframes.push({ ...keyframes[keyframes.length - 1], offset: 1 });
    const effect = new KeyframeEffect(el, keyframes, {
      delay: duration * delay,
      duration: duration * remaining,
      fill: "both",
    });
    if (!arriving) prepared.set(el, { geometry, effect });
    return effect;
  });
}

export function prepareDeparture(page: HTMLElement, flight: Flight) {
  const elements = paths(page, flight, false).map(effect => effect.target as HTMLElement);
  // Limit layer promotion to the measured viewport. A project archive can
  // contain dozens of offscreen cards that never participate in this flight.
  for (const el of elements) el.dataset.flightLayer = "";
  return () => {
    for (const el of elements) delete el.dataset.flightLayer;
  };
}

export function tidalPull(page: HTMLElement, flight: Flight, arriving = false) {
  const { start, duration } = flight;
  const effects = paths(page, flight, arriving);
  page.dataset.pulling = "";
  // Crossfade the static panel backgrounds while the first elements grow.
  // Each element controls its own visibility for the rest of the sweep.
  const fade = Array.from({ length: 11 }, (_, i) => {
    const progress = i / 10;
    const offset = arriving ? .3 + .2 * progress : .45 + .25 * progress;
    return { offset, opacity: arriving ? smooth(progress) : 1 - smooth(progress) };
  });
  fade.unshift({ offset: 0, opacity: arriving ? 0 : 1 });
  fade.push({ offset: 1, opacity: arriving ? 1 : 0 });
  const surface = page.animate(fade, { duration, fill: "both" });
  surface.startTime = start;

  const animations = effects.map(effect => {
    const animation = new Animation(effect, document.timeline);
    animation.startTime = start;
    return animation;
  });
  return () => {
    for (const animation of animations) animation.cancel();
    surface.cancel();
    delete page.dataset.pulling;
  };
}
