import { expect, test } from "@playwright/test";
import snapshot from "../portfolioKnowledge.generated.json" with { type: "json" };

test.beforeEach(async ({ page, baseURL }) => {
  // Only the local preview is reachable. Default to the bundled portfolio.
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.abort();
    if (url.pathname.startsWith("/api/")) {
      return route.fulfill({ status: 503, json: { success: false } });
    }
    return route.continue();
  });
});

test("home shows featured work and serves a real résumé PDF offline", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Yuvraj Mehta/ })).toBeVisible();
  await page.getByRole("link", { name: "View projects" }).click();
  await expect(page.getByRole("heading", { name: "Featured projects" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/Yuvraj_Resume.pdf");
  const pdf = await request.get("/Yuvraj_Resume.pdf");
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("mobile home fits a narrow viewport and the navigation opens projects", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Yuvraj Mehta/ })).toBeVisible();
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(overflow).toBe(0);
  const launcher = page.getByRole("button", { name: "Open chat" });
  await expect(launcher).toHaveCSS("position", "static");
  await launcher.click();
  await expect(page.getByRole("textbox", { name: "Ask a question" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await page.getByRole("button", { name: "Navigation menu" }).click();
  await page.getByRole("menuitem", { name: "Projects" }).click();
  await expect(page.getByRole("searchbox", { name: "Search projects" })).toBeVisible();
});

test("direct project visits support filters, details and empty search recovery", async ({ page }) => {
  await page.goto("/projects");
  const gatherly = page.getByRole("button", { name: "SyncSpace" });
  await expect(gatherly).toBeVisible();
  await page.getByRole("button", { name: "Cloud" }).click();
  await expect(gatherly).toHaveCount(0);
  await page.getByRole("button", { name: "Watt When" }).click();
  const dialog = page.getByRole("dialog", { name: "Watt When" });
  await expect(dialog.getByRole("heading", { name: "My contribution" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Source code" })).toHaveAttribute("href", /\/WinterHack$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("searchbox").fill("WebRTC");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(gatherly).toBeVisible();
});

test("theme selection survives a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Daylight" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "daylight");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "daylight");
});

test("chat shows saved answers, returns focus and shares history with the chat page", async ({ page }) => {
  await page.goto("/");
  const launcher = page.getByRole("button", { name: "Open chat" });
  await launcher.click();
  const question = page.getByRole("textbox", { name: "Ask a question" });
  await question.fill("What has Yuvraj built?");
  await question.press("Enter");
  const history = page.getByRole("log", { name: "Chat history" });
  await expect(history).toContainText("AI chat is unavailable");
  await expect(history).toContainText("Watt When");
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await page.goto("/chat");
  await expect(history).toContainText("Watt When");
  await expect(launcher).toHaveCount(0);
  await page.getByRole("button", { name: "Clear chat" }).click();
  await expect(history.getByRole("button", { name: "What has Yuvraj built?" })).toBeVisible();
});

test("contact keeps a draft and offers a direct email address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  const emailLink = page.locator('main a[href^="mailto:"]');
  const address = await emailLink.innerText();
  await expect(emailLink).toHaveAttribute("href", "mailto:" + address);
  await page.getByRole("button", { name: "Copy email address" }).click();
  await expect(page.getByRole("status")).toHaveText("Email address copied.");
  const open = page.getByRole("button", { name: "Open email app" });
  await open.click();
  await expect(page.locator("input[name=name]")).toBeFocused();
  await page.getByLabel("Name", { exact: true }).fill("Ada");
  await page.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await page.getByLabel("Message", { exact: true }).fill("This is a draft.");
  expect(await page.locator("form").evaluate(form => form instanceof HTMLFormElement && form.checkValidity())).toBe(true);
  await expect(page.getByText("Send directly via FormSubmit or use your email app.")).toBeVisible();
});

test("coding profiles combine partial data with saved values and preserve real zeroes", async ({ page }) => {
  await page.route("**/api/codingPlatforms/all", r => r.fulfill({
    json: { success: true, data: {
      leetcode: { profile: { rating: 1800 }, problemsSolved: { total: 500 } },
      gfg: null, codechef: { problemsSolved: { total: 0 } }, codeforces: null,
    } },
  }));
  await page.goto("/coding");
  await expect(page.getByRole("main").getByRole("link", { name: /LeetCode/ })).toContainText("Updated");
  await expect(page.getByRole("main").getByRole("link", { name: /GeeksforGeeks/ })).toContainText("Saved");
  await expect(page.getByRole("main").getByRole("link", { name: /CodeChef/ })).toContainText("Partly updated");
  const saved = snapshot.achievements.competitiveProgramming;
  const expected = 500 + Number(saved.codeforces.problemsSolved) + Number(saved.geeksforgeeks.problemsSolved);
  await expect(page.locator(".coding-total")).toContainText(expected + " problems");
});

test("all routes render at mobile width without horizontal overflow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/overview", "/projects", "/experience", "/skills", "/coding", "/about", "/education", "/contact", "/chat", "/missing"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    const overflow = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth - document.documentElement.clientWidth;
    });
    expect.soft(overflow, path).toBe(0);
  }
  expect(errors).toEqual([]);
});

test("an old server cannot replace the current projects or production résumé", async ({ page }) => {
  await page.route("**/api/portfolio", route => route.fulfill({
    json: {
      success: true,
      data: {
        ...snapshot,
        meta: { ...snapshot.meta, generatedAt: "2025-01-01T00:00:00Z" },
        personalInfo: { ...snapshot.personalInfo, resume: "/src/assets/Yuvraj_Resume.pdf" },
        projects: [{ ...snapshot.projects[0], name: "Superseded" }],
      },
    },
  }));
  await page.goto("/projects");
  await expect(page.getByRole("button", { name: "Watt When" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/Yuvraj_Resume.pdf");
  await expect(page.getByRole("button", { name: "Superseded" })).toHaveCount(0);
});

test("the portfolio is usable before a pending API responds", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/portfolio", async route => {
    await gate;
    await route.fulfill({ status: 503, json: { success: false } });
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "SyncSpace" })).toBeVisible({ timeout: 3000 });
  } finally {
    release();
  }
});

test("desktop and tablet headers expose every page directly", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const width of [1366, 1024, 768, 700]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(nav.getByRole("link")).toHaveText([
      "Home", "About", "Experience", "Education", "Skills", "Coding", "Projects", "Chat", "Contact",
    ]);
    await expect(nav.getByRole("button")).toHaveCount(0);
    for (const link of await nav.getByRole("link").all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
    }
  }
  await nav.getByRole("link", { name: "Education" }).click();
  await expect(nav.getByRole("link", { name: "Education" })).toHaveAttribute("aria-current", "page");
});

test("home links open the right milestone and both timelines expand by keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Full timeline" })).toHaveAttribute("href", "/experience");
  await page.getByRole("link", { name: /Class Representative/ }).click();
  const entry = page.locator("#class-representative");
  await expect(entry).toHaveJSProperty("open", true);
  await expect(entry.locator("summary")).toBeInViewport();
  await entry.locator("summary").press("Enter");
  await expect(entry).toHaveJSProperty("open", false);
  await page.getByRole("button", { name: "Expand all" }).click();
  await expect(page.locator("details[open]")).toHaveCount(snapshot.experience.length);
  await page.getByRole("button", { name: "Collapse all" }).click();
  await expect(page.locator("details[open]")).toHaveCount(0);
  await page.getByRole("link", { name: "Academic timeline" }).click();
  await page.locator("#secondary summary").press("Space");
  await expect(page.getByText("Science Exhibitions", { exact: false })).toBeVisible();
});

test("skills support core skill shortcuts, category filters and project drill-down", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", {name:"Skills"}).click();
  await page.getByRole("link", { name: /React 90%/ }).click();
  const search = page.getByRole("searchbox", { name: "Search skills" });
  await expect(search).toHaveValue("React");
  await page.getByRole("button", { name: "Database" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("heading", { name: /Frontend/ })).toHaveCount(0);
  await search.fill("mongo");
  await expect(page.getByRole("heading", { name: "Related projects" })).toBeVisible();
  await page.getByRole("link", { name: /MongoDB Intermediate/ }).click();
  await expect(page.getByRole("searchbox", { name: "Search projects" })).toHaveValue("MongoDB");
  await expect(page.getByRole("button", { name: "BookHive" })).toBeVisible();
  await expect(page.getByRole("button", { name: "SyncSpace" })).toHaveCount(0);
  await page.goBack();
  await expect(search).toHaveValue("mongo");
  await search.fill("nonexistent");
  await page.getByRole("button", { name: "Show all skills" }).click();
  await expect(page.getByRole("heading", { name: /Frontend/ })).toBeVisible();
});

test("GitHub activity expands and switches from commits to repositories", async ({ page }) => {
  const date = "2026-01-10T01:00:00Z";
  await page.route("https://api.github.com/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/search/commits") return route.fulfill({ json: {
      items: Array.from({ length: 6 }, (_, i) => ({
        html_url: "https://github.com/example/project/commit/" + i, repository: { name: "project" },
        commit: { message: "Update number " + (i + 1), author: { date } },
      })),
    } });
    if (path.endsWith("/repos")) return route.fulfill({ json: [
      { name: "example-project", html_url: "https://github.com/example/project", pushed_at: date, language: "TypeScript", stargazers_count: 3, forks_count: 0, description: "Demo repository" },
    ] });
    return route.fulfill({ json: { public_repos: 8, followers: 4 } });
  });
  await page.goto("/coding");
  const activity = page.getByRole("region", { name: "GitHub activity" });
  await expect(activity.getByText("Update number 4")).toBeVisible();
  await expect(activity.getByText("Update number 5")).toHaveCount(0);
  await activity.getByRole("button", { name: "Show more" }).click();
  await expect(activity.getByText("Update number 6")).toBeVisible();
  await activity.getByRole("button", { name: "Repositories" }).click();
  await expect(activity.getByRole("link", { name: /example-project/ })).toContainText("3 stars · 0 forks");
  await expect(activity.getByText("Demo repository")).toBeVisible();
  await expect(activity.getByRole("link", { name: "All repositories" })).toHaveAttribute("href", /tab=repositories/);
});

test("offline activity and featured cards keep links to the original work", async ({ page }) => {
  await page.goto("/coding");
  const activity = page.getByRole("region", { name: "GitHub activity" });
  await expect(activity.getByText(/Showing saved project links/)).toBeVisible();
  await expect(activity.getByRole("link", { name: /Watt When/ })).toHaveAttribute("href", /WinterHack$/);
  await page.goto("/projects");
  const card = page.getByRole("article").filter({ hasText: "Watt When" });
  for (const name of ["Source", "Live", "Video"]) {
    const link = card.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", /^https:/);
    await link.click({ trial: true });
  }
});

test("mobile carousel browses the full featured set and opens archived previews", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const gallery = page.getByRole("region", { name: "Featured work" });
  await gallery.scrollIntoViewIfNeeded();
  const next = gallery.getByRole("button", { name: "Next project" });
  await expect(next).toBeEnabled();
  await next.click();
  await expect(gallery.getByRole("button", { name: "SyncSpace" })).toBeInViewport();
  await next.press("ArrowRight");
  await expect(gallery.getByRole("button", { name: "BookHive" })).toBeInViewport();
  await gallery.getByRole("button", { name: "Show project group 5" }).click();
  await expect(next).toBeDisabled();
  await gallery.getByRole("button", { name: "EcoGuardian" }).click();
  const dialog = page.getByRole("dialog", { name: "EcoGuardian" });
  await expect(dialog.getByText("Original project preview")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Live demo" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await gallery.getByRole("button", { name: "Previous project" }).click();
  await expect(gallery.getByRole("button", { name: "Developer Portfolio" })).toBeInViewport();
});

test("hero keeps essential actions, theme previews and a compact footer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Change theme" }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(7);
  await expect(page.getByText("Purple on soft white")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Resume" })).toHaveAttribute("download", /pdf$/);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "GitHub" })).toHaveAttribute("href", snapshot.socialLinks.github);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Featured projects", "Experience"]);
  await page.getByRole("link", { name: "Get in touch" }).click();
  await page.locator(".more-details summary").click();
  await expect(page.getByRole("link", { name: "CodeChef" })).toHaveAttribute("href", snapshot.socialLinks.codechef);
});

test("reduced motion uses the local planet render and keeps project details available", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".planet canvas")).toBeHidden();
  await expect(page.locator(".planet")).toHaveCSS("background-image", /planet.webp/);
  const width = await page.evaluate(async () => {
    const image = new Image();
    image.src = "/art/planet.webp";
    await image.decode();
    return image.naturalWidth;
  });
  expect(width).toBeGreaterThan(800);
  await page.getByRole("button", { name: "Watt When" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link", { name: "Live demo" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Watch demo" })).toBeVisible();
});

test("a browser without WebGL can still see the planet and navigate", async ({ page }) => {
  await page.emulateMedia({reducedMotion: "no-preference"});
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(getContext, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".planet canvas")).toBeHidden();
  await expect(page.locator(".planet")).toHaveCSS("background-image", /planet.webp/);
  await page.getByRole("link", { name: "All projects" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("chat prompts draft a question and saved details survive a rate limit", async ({ page }) => {
  await page.route("**/api/ask", route => route.fulfill({ status: 429, json: {
    error: { details: { limit: 5, timeWindow: "10 minutes", remainingTime: "2 minutes" } },
  } }));
  await page.goto("/chat");
  const prompts = page.getByRole("complementary", { name: "Chat suggestions" });
  await prompts.getByRole("button", { name: /competitive programming/ }).click();
  const input = page.getByRole("textbox", { name: "Ask a question" });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(/LeetCode rating/);
  await input.press("Enter");
  const log = page.getByRole("log");
  await expect(log).toContainText("5 questions per 10 minutes");
  await expect(log).toContainText("Try again in 2 minutes");
  await expect(log).toContainText(snapshot.achievements.competitiveProgramming.leetcode.rating);
  await prompts.getByRole("button", { name: "New chat" }).click();
  await expect(log).not.toContainText("Try again");
});

test("platform details show reported difficulty and streaks including zero", async ({ page }) => {
  await page.route("**/api/codingPlatforms/all", r => r.fulfill({ json: { success: true, data: {
    codeforces: { profile: { rating: 1180 }, problemsSolved: { total: 51, easy: 49, medium: 2, hard: 0 },
      contests: { attendedCount: 15, bestRank: 4662 }, lastUpdated: "2026-12-25T00:00:00Z" },
    gfg: { profile: { currentStreak: 0, maxStreak: 57 }, problemsSolved: { total: 317 } },
  } } }));
  await page.goto("/coding");
  for (const name of ["Codeforces", "GeeksforGeeks"]) {
    const details = page.getByRole("article").filter({ hasText: name }).locator("details");
    await expect(details).toHaveJSProperty("open", false);
    await details.locator("summary").click();
  }
  await expect(page.getByText("15 contests · Best rank #4662")).toBeVisible();
  await expect(page.getByText("49 easy · 2 medium · 0 hard")).toBeVisible();
  await expect(page.getByText("Streak 0 days · Best streak 57 days")).toBeVisible();
});

test("school and interest links reach the right entries on first visit", async ({ page }) => {
  await page.goto("/education#higher-secondary");
  await expect(page.locator("#higher-secondary")).toHaveJSProperty("open", true);
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "About" }).click();
  await page.getByRole("link", { name: /Athletics/ }).click();
  await expect(page.locator("#awards")).toBeInViewport();
});

test("the planet follows the pointer and switches to reduced motion without a reload", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const canvas = page.locator(".planet canvas");
  await canvas.waitFor({ state: "attached" });
  const supported = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  test.skip(!supported, "This browser has no WebGL 2 support");
  await expect(canvas).toBeVisible();
  await expect.poll(() => canvas.evaluate(c => c instanceof HTMLCanvasElement && c.width > 800)).toBe(true);
  const before = await canvas.screenshot();
  await page.mouse.move(1250, 245);
  await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toBeHidden();
  await expect(page.locator(".planet")).toHaveCSS("background-image", /planet.webp/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas).toBeVisible();
});

test("project search and category survive sharing or reloading the page", async ({ page }) => {
  await page.goto("/projects");
  const search = page.getByRole("searchbox", { name: "Search projects" });
  await page.getByRole("button", { name: "Featured" }).click();
  await search.fill("React");
  await page.reload();
  await expect(search).toHaveValue("React");
  await expect(page.getByRole("button", { name: "Featured" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "BookHive" })).toBeVisible();
  await expect(page.getByRole("button", { name: "SmartStock" })).toHaveCount(0);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByRole("button", { name: "SmartStock" })).toBeVisible();
});

test("mobile chat offers five editable drafts without sending a message", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/chat");
  const picker = page.getByRole("combobox", { name: "Draft a question" });
  await expect(picker.locator("option:enabled")).toHaveCount(5);
  await picker.selectOption({ label: "Robotics" });
  const input = page.getByRole("textbox", { name: "Ask a question" });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(/robotics projects/);
  await expect(page.getByRole("log")).toContainText("Ask about Yuvraj");
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(input).toHaveValue("");
});

test("the portrait and the core skills list link to supporting work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "About Yuvraj" }).click();
  await expect(page.getByRole("heading", { name: "About me" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Skills" }).click();
  await page.getByRole("link", { name: /BookHive.*MongoDB/ }).click();
  await expect(page.getByRole("searchbox", { name: "Search projects" })).toHaveValue("BookHive");
  await page.getByRole("button", { name: "BookHive" }).click();
  await expect(page.getByRole("dialog")).toContainText("MongoDB");
});

test("all nine pages have black skies and matching reduced-motion views", async ({ page }) => {
  const views = { home: "planet", about: "lunar", experience: "lunar", education: "horizon",
    skills: "rings", coding: "horizon", projects: "eclipse", chat: "eclipse", contact: "rings" };
  for (const [name, scene] of Object.entries(views)) {
    await page.goto(name === "home" ? "/" : "/" + name);
    const world = page.locator("main .planet");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(world).toHaveAttribute("data-scene", scene);
    await expect(world.locator("canvas")).toBeHidden();
    await expect(world).toHaveCSS("background-image", new RegExp(scene + "\\.webp"));
    const imageWidth = await world.evaluate(async element => {
      const img = new Image();
      img.src = getComputedStyle(element).backgroundImage.slice(5,-2);
      await img.decode();
      return img.naturalWidth;
    });
    expect(imageWidth).toBeGreaterThan(800);
  }
});

test("an inner page responds to camera movement and stops when reduced motion is enabled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/experience");
  const scene = page.locator(".panorama canvas");
  const near = page.locator(".sky canvas").last();
  const transform = () => near.evaluate(el => getComputedStyle(el).transform);
  await expect(near).toBeAttached();
  const start = await transform();
  await page.mouse.move(120, 285);
  await expect.poll(transform).not.toBe(start);
  if (await scene.isVisible()) {
    const before = await scene.screenshot();
    await page.mouse.move(1100, 210);
    await expect.poll(async () => (await scene.screenshot()).equals(before)).toBe(false);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene).toBeHidden();
  await expect.poll(transform).toBe("matrix(1, 0, 0, 1, 0, 0)");
  await page.mouse.move(90, 60);
  await page.mouse.wheel(0, 325);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await transform()).toBe("matrix(1, 0, 0, 1, 0, 0)");
});

test("successive flights reuse the planet canvas and WebGL program", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const world = page.locator(".planet canvas");
  await expect(world).toBeVisible();
  const program = await world.evaluateHandle(el => {
    const gl = (el as HTMLCanvasElement).getContext("webgl2")!;
    return gl.getParameter(gl.CURRENT_PROGRAM);
  });
  for (const name of ["Experience", "Projects", "Home"]) {
    await page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
    await expect(page.locator(".wormhole")).toBeVisible();
    await expect(page.locator(".wormhole")).toBeHidden();
    await expect(world).toBeVisible();
    expect(await world.evaluate((el, original) => {
      const gl = (el as HTMLCanvasElement).getContext("webgl2")!;
      return gl.getParameter(gl.CURRENT_PROGRAM) === original;
    }, program)).toBe(true);
  }
});

test("the disk keeps rendering through a busy page mount and stops after arrival", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const disk = page.locator(".wormhole");
  await expect(disk).toHaveAttribute("data-ready", /.+/);
  test.skip(await disk.getAttribute("data-ready") !== "worker", "No worker WebGL on this browser");
  const worker = page.workers().find(w => w.url().includes("accretion"))!;
  await worker.evaluate(() => {
    const draw = WebGL2RenderingContext.prototype.drawArrays;
    const samples: number[] = [];
    Object.assign(globalThis, { samples });
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      draw.apply(this, args);
      samples.push(performance.timeOrigin + performance.now());
    };
  });
  const frames = () => worker.evaluate(() => (globalThis as typeof globalThis & { samples: number[] }).samples);
  await page.getByRole("navigation").getByRole("link", { name: "Experience" }).click();
  await expect(disk).toBeVisible();
  await expect.poll(async () => (await frames()).length).toBeGreaterThan(1);
  // Simulate expensive application work, without blocking the disk's thread.
  const interval = await page.evaluate(() => {
    const from = performance.now();
    while (performance.now() - from < 180) { /* busy main thread */ }
    return [performance.timeOrigin + from, performance.timeOrigin + performance.now()];
  });
  await expect(disk).toBeHidden();
  const draws = await frames();
  expect(draws.filter(t => t > interval[0] && t < interval[1]).length).toBeGreaterThan(1);
  await page.waitForTimeout(100);
  expect(await frames()).toEqual(draws);
});

test("main-thread fallback animates around a dark center and stops on landing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "transferControlToOffscreen", { value: undefined });
    const draw = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      draw.apply(this, args);
      const canvas = this.canvas;
      if (!(canvas instanceof HTMLCanvasElement) || !canvas.matches(".wormhole:not([hidden]) > canvas")) return;
      const count = Number(canvas.dataset.draws || 0);
      canvas.dataset.draws = String(count + 1);
      if (count !== 2 && count !== 12) return;
      // Read the local canvas before compositing. CSS movement cannot change this slice.
      const pixels = new Uint8Array(canvas.height * 4);
      this.readPixels(canvas.width / 2, 0, 1, canvas.height, this.RGBA, this.UNSIGNED_BYTE, pixels);
      canvas.dataset[count === 2 ? "first" : "second"] = JSON.stringify(Array.from(pixels));
    };
  });
  await page.goto("/");
  const disk = page.locator(".wormhole");
  await page.getByRole("navigation").getByRole("link", { name: "Experience" }).click();
  await expect(disk).toBeVisible();
  await expect(disk).toBeHidden();
  const { first, second, draws } = await disk.locator("canvas").evaluate(el => ({ ...(el as HTMLElement).dataset }));
  expect(Number(draws)).toBeGreaterThan(12);
  const a: number[] = JSON.parse(first!);
  const b: number[] = JSON.parse(second!);
  expect(a.slice(a.length / 2, a.length / 2 + 4)).toEqual([0, 0, 0, 255]);
  for (const half of [0, a.length / 2]) {
    const changes = a.slice(half, half + a.length / 2).filter((v, i) => i % 4 === 0 && Math.abs(v - b[i + half]) > 5);
    expect(changes.length).toBeGreaterThan(5);
  }
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(disk.locator("canvas")).toHaveAttribute("data-draws", draws!);
});

test("the wormhole opens only between pages and stops after landing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const flight = page.locator(".wormhole");
  await expect(flight).toBeHidden();
  await page.getByRole("navigation").getByRole("link", { name: "Projects" }).click();
  await expect(flight).toBeVisible();
  await expect(flight).toHaveCSS("pointer-events", "none");
  await expect(page.getByRole("link", { name: "Projects", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(flight).toBeHidden();
  expect(await flight.evaluate(el => el.getAnimations().length)).toBe(0);
  await expect(page.locator("main")).toBeFocused();
  await expect(page).toHaveTitle(/Projects ·/);
  await page.getByRole("searchbox").fill("React");
  await expect(page).toHaveURL(/q=React/);
  await expect(flight).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toContainText("Yuvraj");
  await expect(flight).toBeHidden();
  await expect(page.locator("main")).toHaveCount(1);
  await page.goForward();
  await expect(page.getByRole("searchbox")).toHaveValue("React");
  await expect(flight).toBeHidden();
});

for (const width of [1280, 390]) {
  test(`the disk crosses the viewport and releases individual elements at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
    await page.goto("/");
    await expect(page.locator("#intro")).toBeVisible();
    await page.clock.pauseAt(new Date("2026-01-01T12:01:00Z"));
    const header = await page.locator(".site-header").boundingBox();
    const flight = page.locator(".wormhole");
    const home = ["#intro", ".hero .action", ".hero .secondary"];
    const roles = [".page-title h1", ".timeline li", ".timeline-heading button"];

    // Playwright's clock drives routing. Seek compositor animations separately.
    async function sample(fraction: number, selectors: string[]) {
      return page.evaluate(({ fraction, selectors }) => {
        const portal = document.querySelector(".wormhole")!;
        const duration = Number(portal.getAnimations()[0].effect!.getTiming().duration);
        for (const animation of document.getAnimations()) {
          if (animation instanceof CSSTransition || animation instanceof CSSAnimation) continue;
          animation.pause();
          animation.currentTime = fraction * duration;
        }
        const disk = portal.getBoundingClientRect();
        const incoming = document.querySelector("#main")!.parentElement!;
        const elements = selectors.length
          ? selectors.map(selector => document.querySelector<HTMLElement>(selector)!)
          : incoming.getAnimations({ subtree: true })
            .filter(a => !(a instanceof CSSAnimation || a instanceof CSSTransition))
            .map(a => (a.effect as KeyframeEffect).target as HTMLElement)
            .filter(el => el !== incoming);
        const parts = elements.map(el => {
          const rect = el.getBoundingClientRect();
          const m = new DOMMatrix(getComputedStyle(el).transform);
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, tx: m.m41, ty: m.m42,
            opacity: Number(getComputedStyle(el).opacity),
            extent: Math.hypot(rect.width, rect.height) / Math.hypot(el.offsetWidth, el.offsetHeight),
            stretch: Math.hypot(m.a, m.b), squeeze: Math.hypot(m.c, m.d) };
        });
        const layers = Array.from(document.querySelectorAll(".page-content")).map(el => Number(getComputedStyle(el).opacity));
        return { x: disk.x + disk.width / 2, y: disk.y + disk.height / 2, size: disk.height, parts, layers, duration };
      }, { fraction, selectors });
    }

    async function elementTimings(selectors: string[], departing = false) {
      return page.evaluate(({ selectors, departing }) => selectors.map(selector => {
        const animation = document.querySelector(selector)!.getAnimations()
          .find(a => !(a instanceof CSSAnimation || a instanceof CSSTransition))!;
        const timing = animation.effect!.getComputedTiming();
        if (departing) {
          const frames = (animation.effect as KeyframeEffect).getKeyframes();
          const start = frames[1].opacity === frames[0].opacity && frames[1].transform === frames[0].transform
            ? frames[1].computedOffset : 0;
          return { release: start * Number(timing.duration),
            end: frames[frames.length - 2].computedOffset * Number(timing.duration) };
        }
        return { release: timing.delay ?? 0, end: Number(timing.endTime) };
      }), { selectors, departing });
    }

    for (const direction of [1, -1]) {
      if (direction === 1) await page.locator('.main-links a[href="/experience"]').dispatchEvent("click");
      else await page.goBack();
      await expect(flight).toBeVisible();
      const source = direction === 1 ? home : roles;
      const destination = direction === 1 ? roles : home;
      const depart = await sample(.22, source);
      expect((depart.x - width / 2) * direction).toBeLessThan(-width * .15);
      const halfway = await sample(.5, source);
      expect(halfway.size).toBeLessThan(Math.min(width, 844 - header!.height));
      for (const t of [.08, .25, .45, .65, .91]) {
        const disk = await sample(t, source);
        expect(disk.y).toBeCloseTo(halfway.y, 1);
        expect(disk.size).toBeCloseTo(halfway.size, 1);
        expect((disk.x - halfway.x) / (t - .5)).toBeCloseTo((depart.x - halfway.x) / (.22 - .5), 0);
      }
      expect(depart.duration).toBe(width < 760 ? 1120 : 1240);
      expect(new Set(depart.parts.map(el => el.stretch.toFixed(3))).size).toBeGreaterThan(1);
      const departures = await elementTimings(source, true);
      expect(new Set(departures.map(timing => timing.end)).size).toBeGreaterThan(1);
      const initial = await sample(0, source);
      for (const [i, { release, end }] of departures.entries()) {
        // Project onto the moving radius so the tangent and travel of the
        // disk itself don't get counted as acceleration toward the shadow.
        const fractionFallen = async (progress: number) => {
          const t = (release + progress * (end - release)) / depart.duration;
          const frame = await sample(t, [source[i]]);
          const dx = frame.x - initial.parts[i].x, dy = frame.y - initial.parts[i].y;
          return (frame.parts[0].tx * dx + frame.parts[0].ty * dy) / (dx * dx + dy * dy);
        };
        const first = await fractionFallen(.3);
        const last = await fractionFallen(.7);
        expect(first).toBeGreaterThan(0);
        expect(1 - last).toBeGreaterThan(3 * first);
        const swallowed = await sample(end / depart.duration, [source[i]]);
        const part = swallowed.parts[0];
        expect(Math.hypot(part.x - swallowed.x, part.y - swallowed.y)).toBeLessThan(4);
        expect(part.opacity).toBeCloseTo(0);
        expect(part.extent).toBeLessThan(.01);
      }
      await page.clock.runFor(360);
      await expect(page.locator(destination[0])).toBeAttached();
      // Release items separately, but keep their effects alive until landing.
      const timings = await elementTimings(destination);
      expect(new Set(timings.map(timing => timing.release)).size).toBe(destination.length);
      for (const [index, { release, end }] of timings.entries()) {
        expect(end).toBeCloseTo(depart.duration, 2);
        const seed = await sample(release / depart.duration, [destination[index]]);
        const el = seed.parts[0];
        expect(Math.hypot(el.x - seed.x, el.y - seed.y)).toBeLessThan(4);
        expect(el.extent).toBeLessThan(.01);
        expect(el.opacity).toBeCloseTo(0);
      }
      const middle = await sample(.5, []);
      expect(middle.x).toBeCloseTo(width / 2, 0);
      expect(middle.layers[1]).toBeGreaterThan(.8);
      // A leading group is already emerging while later rows are still hidden.
      const visible = (frame: typeof middle) => frame.parts.filter(el => el.opacity > .7 && el.extent > .65);
      expect(visible(middle).length).toBeGreaterThan(0);
      expect(middle.parts.some(el => el.opacity === 0 && el.extent < .01)).toBe(true);
      const unfolding = await sample(.65, []);
      expect(visible(unfolding).length).toBeGreaterThan(visible(middle).length);
      expect(visible(await sample(.81, [])).length).toBeGreaterThan(visible(unfolding).length);
      expect((await sample(.99, [])).parts.every(el => Math.abs(el.extent - 1) < .01)).toBe(true);
      // The release must not project cards into long wedges behind the disk.
      for (const progress of [.5, .58, .62, .66, .70, .75, .80, .85]) {
        const frame = await sample(progress, []);
        if (progress >= .7) expect(frame.layers[0]).toBe(0);
        expect(Math.max(...frame.parts.map(el => el.extent))).toBeLessThan(1.3);
      }
      const arrival = await sample(.75, []);
      expect((arrival.x - width / 2) * direction).toBeGreaterThan(width * .12);
      expect(new Set(arrival.parts.map(el => el.stretch.toFixed(3))).size).toBeGreaterThan(1);
      expect(arrival.parts.some(el => Math.abs(el.stretch - el.squeeze) > .12)).toBe(true);
      expect(await page.locator(".site-header").boundingBox()).toEqual(header);
      await page.clock.runFor(arrival.duration - 360 + 100);
      await expect(flight).toBeHidden();
      await expect(page.locator(".page-content")).toHaveCount(1);
      await expect(page.locator("main h1")).toContainText(direction === 1 ? "Experience" : "Yuvraj");
      await expect(page.locator(destination[0])).toHaveCSS("transform", "none");
      await expect(page.locator(".page-content")).toHaveCSS("transform", "none");
    }
  });
}

test("a slow route still receives a full staggered reveal", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/assets\/Experience-.*\.js$/, async route => {
    await blocked;
    await route.continue();
  });
  await page.goto("/");
  const request = page.waitForRequest(/\/assets\/Experience-.*\.js$/);
  await page.getByRole("navigation").getByRole("link", { name: "Experience" }).click();
  await request;
  // Keep the module unavailable past the original 1240ms landing deadline.
  await page.waitForTimeout(1350);
  release();
  await expect(page.locator("#main h1")).toHaveText("Experience");
  await expect(page.locator("#main").locator("..")).toHaveAttribute("data-pulling", "");
  const releases = await page.locator("#main").evaluate(main =>
    main.getAnimations({ subtree: true }).map(a => a.effect!.getTiming().delay).filter(Boolean));
  expect(new Set(releases).size).toBeGreaterThan(3);
  await expect(page.locator(".wormhole")).toBeHidden();
});

test("a delayed mount keeps a staggered reveal, even after a second tap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.goto("/");
  await expect(page.locator("#intro")).toBeVisible();
  await page.clock.pauseAt(new Date("2026-01-01T12:01:00Z"));
  const link = page.locator('.main-links a[href="/experience"]');
  await link.dispatchEvent("click");
  const flight = page.locator(".wormhole");
  await expect(flight).toBeVisible();
  // Skip frame callbacks as if the main thread were busy during the mount.
  await page.clock.fastForward(950);
  await expect(page.locator("#main h1")).toHaveText("Experience");
  await page.clock.runFor(50);
  await link.dispatchEvent("click");
  await page.clock.runFor(350);
  await expect(flight).toBeVisible();
  await expect(page.locator(".page-content[data-pulling] #main h1")).toHaveText("Experience");
  await page.clock.runFor(1000);
  await expect(flight).toBeHidden();
  await expect(page.locator(".page-content")).toHaveCount(1);
});

test("small scrolls and mobile browser height changes keep the reveal running", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Navigation menu" }).click();
  await page.getByRole("menuitem", { name: "Experience" }).click();
  await expect(page.locator("#main h1")).toHaveText("Experience");
  await page.setViewportSize({ width: 390, height: 885 });
  await page.mouse.wheel(0, 1);
  await page.waitForTimeout(100);
  await expect(page.locator(".wormhole")).toBeVisible();
  await expect(page.locator(".wormhole")).toBeHidden();
  await expect(page.locator(".page-content")).toHaveCount(1);
});

test("rapid navigation animates the latest page and reduced motion cancels the flight", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const flight = page.locator(".wormhole");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "About" }).click();
  await expect(flight).toBeVisible();
  await nav.getByRole("link", { name: "Education" }).click();
  await expect(page.locator("#main h1")).toHaveText("Education");
  await expect(page.locator(".page-content[data-pulling] #main h1")).toHaveText("Education");
  await expect(flight).toBeVisible();
  await expect(flight).toBeHidden();
  await page.waitForTimeout(1100); // Verify the superseded trip cannot restore its destination.
  await expect(page.locator("main h1")).toHaveText("Education");
  await nav.getByRole("link", { name: "Skills" }).click();
  await expect(flight).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(flight).toHaveJSProperty("hidden", true);
  await expect(page.getByRole("searchbox", { name: "Search skills" })).toBeVisible();
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page.locator("main h1")).toContainText("Yuvraj");
  await expect(flight).toHaveJSProperty("hidden", true);
});

test("mobile flight works without artwork and respects the timeline destination", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/wormhole.webp", route => route.abort());
  await page.goto("/");
  const flight = page.locator(".wormhole");
  await page.getByRole("link", { name: "View projects" }).click();
  await expect(page).toHaveURL(/#projects/);
  await expect(flight).toBeHidden();
  await page.getByRole("link", { name: /Class Representative/ }).click();
  await expect(flight).toBeVisible();
  await expect(flight).toHaveCSS("pointer-events", "none");
  await expect(flight).toBeHidden();
  await expect(page.locator("#class-representative")).toHaveJSProperty("open", true);
  await expect(page.locator("#class-representative summary")).toBeInViewport();
  await expect(page.locator("main")).toHaveCSS("transform", "none");
  await expect(page.locator(".page-title h1")).toHaveCSS("transform", "none");
  await page.getByRole("button", { name: "Navigation menu" }).click();
  await page.getByRole("menuitem", { name: "Contact" }).click();
  await expect(flight).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(flight).toBeHidden();
  await expect(page.locator("main h1")).toHaveText("Get in touch");
});
