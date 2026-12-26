// Measure first navigation on a production build with Chromium's compositor
// timeline. This is a local performance probe, not a wall-clock CI assertion.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { readFileSync } from "node:fs";

const all = process.argv.includes("--all");
const repeat = all || process.argv.includes("--repeat");
const routes = repeat ? ["Experience", "Home", "Experience", "Projects", "Skills", "Home"] : ["Experience"];
if (all) {
  const {projects} = JSON.parse(readFileSync("portfolioKnowledge.generated.json","utf8"));
  routes.push("About", "Education", "Coding", "Chat", "Contact", "Home", "Recruiter", ...projects.map(p=>p.id));
}

const server = await preview({ preview: { host: "127.0.0.1", port: 4185, strictPort: true } });
const url = server.resolvedUrls.local[0];

async function measure(browser, mobile, wait) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 800 },
    deviceScaleFactor: mobile ? 3 : 2, isMobile: mobile, hasTouch: mobile,
    reducedMotion: "no-preference", serviceWorkers: "block",
  });
  await page.route("**/*", route => route.request().url().startsWith(url) ? route.continue() : route.abort());
  await page.goto(url);
  await page.locator("h1").waitFor();
  await page.waitForTimeout(wait);
  const trace = await page.context().newCDPSession(page);
  const events = [];
  trace.on("Tracing.dataCollected", ({ value }) => {
    for (const event of value) {
      if (event.name === "Display::FrameDisplayed" || event.name.startsWith("flight-")) events.push(event);
    }
  });
  await trace.send("Tracing.start", { categories: "viz,blink.user_timing" });
  await page.evaluate(() => {
    window.addEventListener("click", e => {
      if (e.target.closest("a")) performance.mark("flight-click");
    }, { capture: true });
    const disk = document.querySelector(".wormhole");
    new MutationObserver(() => performance.mark(disk.hidden ? "flight-end" : "flight-start"))
      .observe(disk, { attributes: true, attributeFilter: ["hidden"] });
  });
  for (const [index, name] of routes.entries()) {
    if (name==="Recruiter") await page.locator("main .recruiter-link").click();
    else if (name===name.toLowerCase()) {
      const link=page.locator('main a[href="/projects/'+name+'"]').first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
    } else {
      if (mobile) await page.getByRole("button", { name: "Navigation menu" }).click();
      await page.getByRole(mobile ? "menuitem" : "link", { name, exact: true }).click();
    }
    await page.waitForFunction(i => performance.getEntriesByName("flight-end").length > i, index,
      { polling: 100, timeout: 5000 });
    if (repeat) await page.waitForTimeout(220);
  }
  const complete = new Promise(resolve => trace.once("Tracing.tracingComplete", resolve));
  await trace.send("Tracing.end");
  await complete;
  const renderer = await page.locator(".wormhole").getAttribute("data-ready") ?? "still";
  const viewport = page.viewportSize().width;
  await page.close();
  const marks = name => events.filter(e => e.name === name).map(e => e.ts).sort((a, b) => a - b);
  const clicks = marks("flight-click"), starts = marks("flight-start"), ends = marks("flight-end");
  if (starts.length !== routes.length || ends.length !== routes.length || clicks.length !== routes.length) {
    throw new Error("Incomplete transition trace");
  }
  return routes.map((route, index) => {
    const start = starts[index], end = ends[index];
    const times = events.filter(e => e.name === "Display::FrameDisplayed" && e.ts >= start && e.ts <= end)
      .map(e => e.ts / 1000).sort((a, b) => a - b);
    if (times.length < 2) throw new Error("No Chromium compositor timings");
    const ms = n => Number(n.toFixed(2));
    const gaps = times.slice(1).map((t, i) => {
      const gap = t - times[i];
      if (gap > 25) {
        console.log(`${viewport}px → ${route} (${wait}ms wait)  ${ms(gap)}ms gap at +${ms(times[i] - start / 1000)}ms`);
      }
      return gap;
    }).sort((a, b) => a - b);
    return {
      viewport, wait, renderer, route,
      clickToStartMs: ms((start - clicks[index]) / 1000),
      fps: ms(1000 * gaps.length / (times.at(-1) - times[0])),
      medianMs: ms(gaps[Math.floor(gaps.length / 2)]),
      p95Ms: ms(gaps[Math.ceil(gaps.length * .95) - 1]),
      maxMs: ms(gaps.at(-1)), over25ms: gaps.filter(n => n > 25).length,
    };
  });
}

try {
  const results = [];
  for (const wait of repeat ? [650, 100] : [650, 650, 100]) {
    const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
    try {
      for (const mobile of [false, true]) results.push(...await measure(browser, mobile, wait));
    } finally {
      await browser.close();
    }
  }
  console.table(results);
} finally {
  await server.close();
}
