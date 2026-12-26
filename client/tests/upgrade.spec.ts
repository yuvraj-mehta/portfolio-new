import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== baseURL) return r.abort();
    if (url.pathname.startsWith("/api/")) return r.fulfill({ status: 503, json: { success: false } });
    return r.continue();
  });
});

test("recruiter page links the three featured projects and the PDF", async ({ page }) => {
  await page.goto("/recruiter");
  await expect(page.locator("main h1")).toHaveText("Yuvraj Mehta");
  await expect(page.locator("main a[href^='/projects/']")).toHaveCount(3);
  await expect(page.locator("main a[download]")).toHaveAttribute("href", "/Yuvraj_Resume.pdf");
});

test("old names, contributions and filters lead to shareable case studies", async ({ page }) => {
  await page.goto("/projects?q=Gatherly");
  await expect(page.locator(".project-open")).toHaveText(["SyncSpace"]);
  await page.getByRole("searchbox").fill("REST API");
  await expect(page.locator(".project-open")).toContainText(["BookHive", "SmartStock"]);
  await page.getByRole("button", { name: "BookHive" }).click();
  await page.getByRole("link", { name: "Read case study" }).click();
  await expect(page).toHaveURL(/projects\/bookhive$/);
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("REST API");
});

const cases = [
  "watt-when",
  "syncspace",
  "bookhive",
  "vasundhra",
  "smartstock",
  "portfolio-website",
  "ecoguardian",
  "stickify",
];
test("all eight interactive studies load independently on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const slug of cases) {
    await page.goto("/projects/" + slug);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Architecture" })).toBeVisible();
    await page.getByRole("button", { name: "Try demo" }).click();
    const demo = page.getByRole("region", { name: "Interactive demo" });
    await expect(demo).toBeVisible();
    const summary = demo.locator("output").first();
    const before = await summary.innerText();
    await demo.locator("button").first().click();
    await expect(summary).not.toHaveText(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), slug).toBe(true);
    await page.getByRole("link", { name: /Next project/ }).click();
    await expect(page).not.toHaveURL(new RegExp(slug + "$"));
  }
});

test("motion preference persists and motion can be disabled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByText("Reduced motion", { exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await page.locator('.main-links a[href="/about"]').click();
  await expect(page.locator(".wormhole")).toBeHidden();
  await expect(page.locator(".planet canvas")).toHaveCount(0);
});

test("chat links evidence for backend recommendations offline", async ({ page }) => {
  await page.goto("/chat");
  await page.locator("textarea").fill("Which projects demonstrate backend APIs?");
  await page.locator("textarea").press("Enter");
  await expect(page.locator('.chat-reply a[href="/projects/bookhive"]')).toBeVisible();
});
test("case study links have crawlable previews and a sitemap", async ({ request }) => {
  const html = await (await request.get("/projects/syncspace")).text();
  expect(html).toContain("<title>SyncSpace");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/projects/syncspace</loc>");
});
test("skill constellation includes direct examples", async ({ page }) => {
  await page.goto("/skills");
  await page.getByRole("button", { name: "Constellation" }).click();
  await expect(page.locator('main a[href="/projects/syncspace"]')).toBeVisible();
});

test("failed mail delivery keeps the draft and the email fallback", async ({ page }) => {
  await page.route("**/api/contact", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { enabled: true } })
      : r.fulfill({ status: 429, json: { success: false } }),
  );
  await page.goto("/contact");
  await page.locator("[name=name]").fill("Test");
  await page.locator("[name=email]").fill("test@example.com");
  await page.locator("[name=message]").fill("Sample message");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("form")).toContainText("couldn’t confirm");
  await expect(page.locator("[name=message]")).toHaveValue("Sample message");
  await expect(page.getByRole("button", { name: "Open email app" })).toBeVisible();
});

test("rating chart reports real contest results in time order", async ({ page }) => {
  await page.route("**/api/codingPlatforms/all", (r) =>
    r.fulfill({
      json: {
        success: true,
        data: {
          codeforces: {
            profile: { rating: 1300 },
            problemsSolved: { total: 100 },
            contests: {
              history: [
                { name: "Round B", time: 1701000000, rating: 1300 },
                { name: "Round A", time: 1700000000, rating: 1120 },
              ],
            },
          },
        },
      },
    }),
  );
  await page.goto("/coding");
  await expect(page.locator(".rating-chart")).toContainText("1300");
  await page.locator(".rating-chart input").press("Home");
  await expect(page.locator(".rating-chart output")).toContainText("Round A");
});

test("an interactive flight can be shortened and a hidden solar system explored", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByText("Fast", { exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Explore solar system" }).click();
  await expect(page.getByRole("dialog")).toContainText("Saturn");
  await page.keyboard.press("Escape");
  await page.locator('.main-links a[href="/education"]').click();
  await expect(page.locator(".wormhole")).toBeVisible();
  expect(
    await page
      .locator(".wormhole")
      .evaluate((el) => Number(el.getAnimations()[0].effect?.getTiming().duration)),
  ).toBeLessThan(850);
});

test("recruiters can match an opening to supporting projects locally", async ({ page }) => {
  await page.goto("/recruiter");
  await page.getByText("Match a job description").click();
  await page.getByLabel("Job description").fill("Full-stack, React, Node.js, MongoDB, AWS Lambda");
  await expect(page.locator(".role-match")).toContainText("BookHive");
  await expect(page.locator(".role-match")).toContainText("Watt When");
  await page.getByLabel("Job description").fill("Haskell and Erlang");
  await expect(page.locator(".role-match")).toContainText("No matching project");
});

test("chat follows an older project name to the architecture", async ({ page }) => {
  await page.goto("/chat");
  const input = page.locator("textarea");
  await input.fill("Tell me about Gatherly");
  await input.press("Enter");
  await expect(page.locator(".chat-reply")).toContainText("SyncSpace");
  await input.fill("What is its architecture?");
  await input.press("Enter");
  await expect(page.locator(".chat-reply").last().locator("li")).toHaveCount(4);
  await page.locator(".chat-reply").last().getByRole("link", { name: "Case study" }).click();
  await expect(page.locator("main h1")).toHaveText("SyncSpace");
});

test("mobile contact sends to the published inbox even without the API", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const sent: URLSearchParams[] = [];
  await page.route("https://formsubmit.co/ajax/**", async (route) => {
    expect(route.request().url()).toBe("https://formsubmit.co/ajax/yuvraj.mehta.pr@gmail.com");
    sent.push(new URLSearchParams(route.request().postData()!));
    await route.fulfill({ json: { success: "true", message: "Thanks for your submission!" } });
  });
  await page.goto("/contact");
  await page.locator("[name=name]").fill("Ada Lovelace");
  await page.locator("[name=email]").fill("ada@example.com");
  await page.locator("[name=subject]").fill("Hi");
  const message = page.locator("[name=message]");
  await message.fill("            ");
  const submit = page.getByRole("button", { name: "Send message" });
  await submit.click({ timeout: 2500 });
  await expect(message).toBeFocused();
  expect(sent).toHaveLength(0);
  await message.fill("Hello Yuvraj! Let's talk about React & Node.js.");
  await submit.click();
  await expect(page.locator("form [role=status]")).toContainText("accepted");
  await expect(message).toHaveValue("");
  expect(sent).toHaveLength(1);
  expect(Object.fromEntries(sent[0])).toMatchObject({
    name: "Ada Lovelace",
    email: "ada@example.com",
    _subject: "Portfolio · Hi",
    message: "Hello Yuvraj! Let's talk about React & Node.js.",
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("contact keeps the draft during activation, rejection and network errors", async ({ page }) => {
  let attempts = 0;
  await page.route("https://formsubmit.co/ajax/**", (r) => {
    attempts++;
    if (attempts === 1)
      return r.fulfill({ json: { success: "true", message: "This form needs Activation." } });
    if (attempts === 2) return r.fulfill({ json: { success: "false", message: "Unable to submit" } });
    return r.abort();
  });
  await page.goto("/contact");
  await page.locator("[name=name]").fill("Test");
  await page.locator("[name=email]").fill("test@example.com");
  await page.locator("[name=message]").fill("Hello Yuvraj");
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Send message" }).click({ timeout: 2500 });
    await expect(page.locator("form [role=alert]")).toContainText(
      i === 0 ? "activation" : "couldn’t confirm",
    );
    await expect(page.locator("[name=message]")).toHaveValue("Hello Yuvraj");
  }
  await page.evaluate(() => {
    window.open = (url) => {
      document.body.dataset.compose = String(url);
      return null;
    };
  });
  await page.getByRole("button", { name: "Compose in Gmail" }).click();
  const draft = new URL((await page.locator("body").getAttribute("data-compose"))!);
  expect(draft.origin).toBe("https://mail.google.com");
  expect(draft.searchParams.get("to")).toBe("yuvraj.mehta.pr@gmail.com");
  expect(draft.searchParams.get("body")).toContain("Hello Yuvraj");
  expect(draft.searchParams.get("body")).toContain("test@example.com");
  expect(attempts).toBe(3);
});
