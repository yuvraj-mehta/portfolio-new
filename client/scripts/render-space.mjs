// Run from client with PW_CHANNEL=chrome node scripts/render-space.mjs.
// Bake the static camera positions and a larger, more detailed foreground.
import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

const shader = await readFile(new URL("../src/scene/planet.frag", import.meta.url), "utf8");
const terrain = shader.slice(0, shader.indexOf("float belt")) + `
// A grazing view across a rocky sphere. Bump mapping comes from the
// local slope of the crater field, lit from beyond the horizon.
float crater(vec2 p) {
  vec2 cell=floor(p), f=fract(p)-.5;
  f+=vec2(hash(cell),hash(cell+3.12))*.23-.115;
  float d=length(f)/(.11+.2*hash(cell+8.3));
  return .16*exp(-pow(abs(d-1.)*5.,2.))-.5*(1.-smoothstep(.24,1.,d));
}
float terrainHeight(vec2 p) {
  return clouds(p*2.)+.4*clouds(p*16.)+.54*crater(p)+.2*crater(p*3.);
}
void main() {
  vec2 p=(uv-vec2(1.05,-6.22))*vec2(4.,1.);
  p.y+=.003*(noise(vec2(p.x*72.,.3))-.5);
  float d=6.92-length(p);
  float sunlight=exp(-abs(uv.x-.66)*5.);
  float rim=exp(-abs(d)*380.)+.14*exp(-abs(d)*15.);
  float color=rim*(.3+.7*sunlight);
  float alpha=color;
  if(d>0.) {
    float z=sqrt(6.92*6.92-dot(p,p));
    vec2 rock=vec2(p.x,z)*1.92;
    float h=terrainHeight(rock);
    vec2 slope=vec2(terrainHeight(rock+vec2(.007,0)), terrainHeight(rock+vec2(0,.007)))-h;
    vec3 normal=normalize(vec3(-slope,.054));
    float light=max(dot(normal,normalize(vec3(-.66,-1.,.26-z*.22))),0.);
    float textureValue=light*(.24+.86*h);
    color+=(textureValue+.07)*(.46+.82*sunlight)*exp(-d*2.65);
    alpha=1.;
  }
  frag=vec4(silver*color,clamp(alpha,0.,1.));
}`;

const wormhole = await readFile(new URL("../src/scene/wormhole.frag", import.meta.url), "utf8");

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
try {
  const page = await browser.newPage();
  const scenes = ["planet", "lunar", "eclipse", "horizon", "rings", "terrain", "wormhole"];
  for (const [id, name] of scenes.entries()) {
    if (process.argv[2] && process.argv[2] !== name) continue;
    const portal = name === "wormhole";
    const panorama = name === "terrain";
    const small = process.argv.includes("--mobile");
    const width = small ? (panorama ? 1200 : 960) : portal ? 1800 : panorama ? 2400 : id === 0 ? 1800 : 960;
    const height = width / (portal ? 2 : panorama ? 4 : id === 0 ? 1.5 : 3);
    const url = await page.evaluate(({ id, width, height, fragment }) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const gl = canvas.getContext("webgl2", { antialias: false });
      if (!gl) throw new Error("Rendering requires WebGL 2");
      const program = gl.createProgram();
      const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`;
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.uniform1i(gl.getUniformLocation(program, "scene"), id);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas.toDataURL("image/webp", .92);
    }, { id, width, height, fragment: portal ? wormhole : panorama ? terrain : shader });
    if (!url.startsWith("data:image/webp;") || url.length < 4000) throw new Error("Empty render for " + name);
    await writeFile(new URL("../public/art/" + name + (small ? "-mobile" : "") + ".webp", import.meta.url), Buffer.from(url.split(",")[1],"base64"));
  }
} finally {
  await browser.close();
}
