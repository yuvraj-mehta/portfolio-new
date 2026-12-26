import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const data = JSON.parse(readFileSync("portfolioKnowledge.generated.json", "utf8"));
const read = (file) => readFileSync("dist/" + file, "utf8");
const paths = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]));
assert.equal(paths.length, 10 + data.projects.length);
assert.equal(new Set(paths.map((p) => p.pathname)).size, paths.length);
assert.ok(read("robots.txt").includes(paths[0].origin + "/sitemap.xml"));
const local = (file) => {
  assert.ok(file.startsWith("/") && !file.includes(".."));
  assert.ok(statSync("dist" + file).size > 0, file);
};
for (const path of paths) {
  const html = read(path.pathname === "/" ? "index.html" : path.pathname.slice(1) + ".html");
  assert.ok(html.includes('rel="canonical" href="' + path.href + '"'), path.href);
  assert.ok(html.includes('property="og:url" content="' + path.href + '"'));
  const image = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
  assert.equal(image.origin, path.origin);
  local(image.pathname);
  const structured = JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1]);
  assert.equal(structured.url, path.href);
  const project = data.projects.find((p) => path.pathname === "/projects/" + p.id);
  if (project) assert.equal(structured.name, project.name);
}
const links = new Set(Object.values(data.socialLinks));
for (const project of data.projects) {
  assert.ok(
    paths.some((url) => url.pathname === "/projects/" + project.id),
    project.id,
  );
  local(project.image);
  if (project.preview) local(project.preview);
  for (const link of Object.values(project.links)) links.add(link);
}
for (const link of links) assert.equal(new URL(link).protocol, "https:", link);
local(data.personalInfo.profileImage);
for(const asset of ["planet","planet-mobile","terrain","terrain-mobile","wormhole"]) local("/art/"+asset+".webp");
assert.ok(
  readFileSync("dist" + data.personalInfo.resume)
    .subarray(0, 5)
    .equals(Buffer.from("%PDF-")),
);
const entry = read("index.html").match(/src="(\/assets\/[^"]+\.js)"/)[1];
const bytes = gzipSync(readFileSync("dist" + entry)).length;
assert.ok(bytes < 170 * 1024, "Initial JavaScript exceeds 170 KiB compressed");
console.log(
  paths.length +
    " static previews, " +
    links.size +
    " HTTPS targets, local images and PDF checked. Entry JS " +
    Math.round(bytes / 1024) +
    " KiB gzip.",
);
if (process.argv.includes("--live")) {
  for (const link of links) {
    try {
      const result = await fetch(link, { signal: AbortSignal.timeout(10000) });
      await result.body?.cancel();
      console.log(result.status, link);
      if (!result.ok) process.exitCode = 1;
    } catch {
      console.error("Unavailable", link);
      process.exitCode = 1;
    }
  }
}
