import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import schema from "../src/schema/portfolio.schema.json" with { type: "json" };
import profile from "../src/data/portfolio.json" with { type: "json" };
import index from "../src/data/normalized.json" with { type: "json" };

test("published portfolio matches the schema, browser snapshot and local search index", () => {
  const validate = addFormats(new Ajv()).compile(schema);
  assert.equal(validate(profile), true, JSON.stringify(validate.errors));
  const snapshot = JSON.parse(readFileSync(new URL("../../client/portfolioKnowledge.generated.json", import.meta.url)));
  assert.deepEqual(snapshot, profile);
  const projects = index.chunks.filter(chunk => chunk.chunkType === "project");
  assert.equal(projects.length, profile.projects.length);
  for (const project of profile.projects) {
    const entry = projects.find(chunk => chunk.text.includes(project.name));
    assert.ok(entry?.text.includes(project.description), project.name);
    if (project.contribution) assert.ok(entry.text.includes(project.contribution));
  }
  const stats = Object.values(profile.achievements.competitiveProgramming);
  assert.equal(stats.reduce((sum, row) => sum + Number(row.problemsSolved), 0),
    Number(profile.achievements.overallStats.totalProblemsSolved));
});

// The coding service warms its cache on import. Keep the whole suite offline.
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => new Response(null, { status: 503 });
after(() => { globalThis.fetch = originalFetch; });
const platforms = await import("../src/services/codingPlatforms.service.js");
await platforms.getCachedCodingStats();

test("GeeksforGeeks handles inline data and a shared Next.js prop", async () => {
  const stats = { total_problems_solved: 317, institute_rank: 438 };
  for (const data of [
    { userData: { message: "success", data: stats, error: null } },
    { articleCount: stats, userData: { message: "success", data: "$a:props:articleCount" } },
  ]) {
    globalThis.fetch = async () => new Response(JSON.stringify(JSON.stringify(data)));
    const result = await platforms.fetchGFG("example");
    assert.deepEqual(result.problemsSolved, { total: 317 });
    assert.equal(result.profile.instituteRank, "438");
  }
});

test("CodeChef distinguishes zero solved from a missing count", async () => {
  globalThis.fetch = async () => new Response("Total Problems Solved: 0");
  assert.deepEqual((await platforms.fetchCodeChef("example")).problemsSolved, { total: 0 });
  globalThis.fetch = async () => new Response("Profile unavailable");
  await assert.rejects(platforms.fetchCodeChef("example"), /solved count unavailable/);
});

test("failed submissions cannot become zero solved", async () => {
  globalThis.fetch = async () => Response.json({ data: { matchedUser: { profile: {} } } });
  await assert.rejects(platforms.fetchLeetCode("example"), /solved count unavailable/);
  globalThis.fetch = async url => url.includes("user.info")
    ? Response.json({ status: "OK", result: [{ handle: "example" }] })
    : new Response(null, { status: 429 });
  await assert.rejects(platforms.fetchCodeforces("example"), /submissions unavailable/);
});

test("saved coding breakdown and timeline highlights agree with published data", () => {
  const leetcode = profile.achievements.competitiveProgramming.leetcode;
  assert.equal(Object.values(leetcode.difficulty).reduce((sum, n) => sum + n, 0), Number(leetcode.problemsSolved));
  for (const role of profile.experience) {
    const item = index.chunks.find(c => c.chunkType === "experience" && c.text.includes(role.role));
    for (const highlight of role.highlights) assert.ok(item?.text.includes(highlight), highlight);
  }
});

test("every study has a unique URL, a local cover and a documented design decision", () => {
  assert.equal(new Set(profile.projects.map(p=>p.id)).size,8);
  assert.equal(profile.projects[1].name,"SyncSpace");
  for(const p of profile.projects){
    assert.match(p.id,/^[a-z0-9-]+$/);
    assert.ok(p.architecture.length>=3 && p.decision && p.limitation,p.name);
    for(const asset of [p.image,p.preview].filter(Boolean)) {
      assert.ok(asset.startsWith("/art/"));
      assert.ok(readFileSync(new URL("../../client/public"+asset,import.meta.url)).length>200);
    }
    assert.ok(p.image);
  }
});

test("Codeforces preserves the dated contest results and filters malformed entries",async()=>{
  globalThis.fetch = async url => Response.json({status:"OK",result:url.includes("user.info")
    ? [{handle:"example"}] : url.includes("user.rating")
    ? [{newRating:1140,ratingUpdateTimeSeconds:1700000000,contestName:"Round A",rank:11},{rank:3}] : []});
  const data=await platforms.fetchCodeforces("example");
  assert.deepEqual(data.contests.history,[{rating:1140,time:1700000000,name:"Round A"}]);
});

test("profile validation rejects a broken architecture step", () => {
  const validate=addFormats(new Ajv()).compile(schema);
  const broken=structuredClone(profile);
  delete broken.projects[0].architecture[1].detail;
  assert.equal(validate(broken),false);
});
