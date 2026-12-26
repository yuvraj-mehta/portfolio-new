#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform float seconds;
uniform float center;

// Approximate lens in shadow radii. The direct image and both bent images
// sample the same differentially rotating, turbulent disk.
float hash(vec2 q) {
  vec3 p = fract(q.xyx * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec2 p, float period) {
  vec2 i = floor(p), f = fract(p);
  // Periodic along azimuth so the near and far images join at both limbs.
  i.x = mod(i.x, period);
  vec2 j = vec2(mod(i.x + 1., period), i.y);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(j), f.x),
             mix(hash(i + vec2(0,1)), hash(j + vec2(0,1)), f.x), f.y);
}
// Orbit varies from the inner cutoff to the cool outer edge. Thread the
// same bands through all three projections. Only the gas orbits, so the
// silhouette stays steady even while the bright knots move through a bend.
float gas(float orbit, float azimuth) {
  if (orbit <= 1.37 || orbit >= 5.55) return 0.;
  float inverseRadius = 1. / orbit;
  float speed = inverseRadius * sqrt(inverseRadius);
  float phase = (azimuth - seconds * 10.4 * speed) / 6.2831853;
  vec2 q = vec2(phase * 12. + orbit, orbit * 5.);
  float density = noise(q, 12.);
  float swirl = orbit + .055 * (density - .5);
  float streaks = noise(vec2(phase * 16., swirl * 17.), 16.);
  float veins = noise(vec2(phase * 24., swirl * 38. + streaks * .43), 24.);
  float plasma = .385 + .35 * density + .34 * streaks + .15 * veins;
  float heat = smoothstep(1.37, 1.86, orbit) * (1. - smoothstep(2.2, 5.55, orbit));
  return heat * plasma * plasma;
}

vec3 thermal(float heat) {
  // Deep red at the outer boundary, burning amber at the approaching limb.
  return 1. - exp(-vec3(2.45 * heat, .54 * heat * heat, .064 * heat * heat * heat));
}

void main() {
  vec2 p = (uv - .5) * vec2(11.6, 5.8);
  float r = length(p);
  // Evaluate derivatives before the transparent corners exit the shader.
  float width = max(.007, fwidth(r) * .75);
  if (abs(p.x) > 2.75 && abs(p.y) > .8) { frag = vec4(0); return; }
  float beam = 1. - .44 * clamp(p.x * .57, -1., 1.);
  float disk = 0.;
  float tilt = .086 + .003 * sin(seconds * 2.7);
  if (p.y >= 0.) {
    // Invert a family of projected orbits. Near the equator the rays
    // flatten into the wings, near the pole they climb over the shadow.
    float slope = p.y / max(.001, r);
    float shoulder = 1. / (1. + pow(slope / .118, 2.65));
    float inner = 1.24 + .13 * shoulder;
    float orbit = 1.37 + (r - inner) / (.302 + .698 * shoulder);
    disk = gas(orbit, atan(p.x, max(.001, p.y)));
  } else {
    // The foreground occultation separates the two images. Reverse the
    // line of sight on the lower arc and compress its apparent thickness.
    float orbit = length(vec2(p.x, p.y / tilt));
    disk = gas(orbit, atan(-p.x, -p.y / tilt) + 3.14159265);
    float lower = 1.37 + (r - 1.16) / .235;
    disk += gas(lower, atan(p.x, -p.y)) * smoothstep(.58, .69, -p.y) * .86;
  }
  float separation = abs(r - 1. - .12 * exp(-abs(p.y + .06) * 20.));
  float ring = (1. - smoothstep(width * .3, width * 1.48, separation)) * .72;
  ring *= 1. - smoothstep(.03, .12, -p.y) * (1. - smoothstep(.59, .68, -p.y));
  float light = 1.19 * disk * beam;
  vec3 color = thermal(light) + vec3(1., .42, .15) * ring;
  // Trace a small star field through a point lens. The field is anchored
  // to the viewport, so stars bend past the rim in either travel direction.
  if (r > 1.06 && r < 2.72) {
    vec2 source = (p * (1. - 1.56 / (r*r)) + vec2(center, 0.)) * 2.6;
    vec2 cell = floor(source);
    vec2 delta = fract(source) - .16 - .68 * vec2(hash(cell),hash(cell + 97.));
    float radius = max(.029, width * 3.1);
    float star = 1. - smoothstep(0., radius, length(delta));
    float fade = smoothstep(1.06,1.32,r) * (1. - smoothstep(2.,2.72,r));
    color += vec3(.54,.52,.48) * star * fade * hash(cell + 22.);
  }
  float shadow = 1. - smoothstep(1.35, 2.52, r);
  float alpha = max(shadow, max(color.r, smoothstep(0., .45, disk)));
  frag = vec4(min(color, vec3(1)), alpha);
}
