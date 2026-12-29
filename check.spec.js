import { test, expect } from "@playwright/test";
test("dashboard", async ({ page: p }) => {
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:5173/#Dashboard");
  await expect(p.locator("article").first()).toBeVisible();
  await p.screenshot({ path: "/tmp/d.png" });
  await p.locator("article").first().getByLabel("Save").click();
  await p.locator(".details").first().click();
  await p.getByText("Track application").click();
  await p.locator("section[role] select").selectOption("2");
  await p.reload();
  await expect(p.locator("article").first().getByLabel("Unsave")).toBeVisible();
  await p.locator(".details").first().click();
  await expect(p.locator("section[role] select")).toHaveValue("2");
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 390, height: 850 });
  await p.screenshot({ path: "/tmp/m.png" });
  await p.locator("#search").fill("Spotify");
  await expect(p.locator("article")).toHaveCount(2);
});
test("profile and filters", async ({ page: p }) => {
  await p.goto("http://127.0.0.1:5173/#Dashboard");
  await p.getByText("Complete Profile").click();
  await p.getByLabel("Name", { exact: true }).fill("Maya");
  await p.keyboard.press("Escape");
  await expect(p.locator("h1")).toContainText("Maya");
  await p.getByRole("button", { name: "Jobs", exact: true }).click();
  await expect(p.locator("article").first()).toContainText("Spotify");
  await p.locator(".brand").first().click();
  await expect(p.locator("h1")).toContainText("Matched to You");
  await p.getByText("Get Started").first().click();
  await expect(p.getByRole("dialog")).toContainText("Create account");
});
test("public home", async ({ page: p }) => {
  await p.goto("http://127.0.0.1:5173/");
  await expect(p.locator("h1")).toContainText("Matched to You");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/home.png" });
  await p.locator(".pin0").click();
  await expect(p.getByRole("dialog")).toContainText("Clarendon");
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 390, height: 844 });
  await expect(p.locator(".pin2")).toContainText("Gates Foundation");
  await p.locator(".pin2").click();
  await expect(p.getByRole("dialog")).toContainText("Global Innovation Grant");
  await p.keyboard.press("Escape");
  await p.screenshot({ path: "/tmp/phone.png" });
  await p.locator(".hamburger").click();
  await p.locator(".navigation a").click();
  await expect(p.locator("#how")).toBeInViewport();
  await p.locator(".actions button").click();
  await expect(p.locator("article").first()).toBeVisible();
});
test("full screen landing sections", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/");
  const panels = page.locator(".scene");
  await expect(panels).toHaveCount(7);
  await page.locator(".scroll-cue").click();
  await expect(page.locator(".scene-nav button").nth(1)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(panels.first()).toHaveCSS("--out", "1.0000");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    for (let i = 0; i < 7; i++) {
      const panel = panels.nth(i);
      await panel.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await expect
        .poll(() =>
          panel.evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
        )
        .toBeLessThan(0.5);
      await expect(panel).toHaveCSS("--in", "0.0000");
      if (i === 3) {
        const samples = await panel.evaluate((el) => {
          const ship = el.querySelector(".spacecraft");
          const text = el.querySelector("blockquote").getBoundingClientRect();
          const animations = ship.parentElement.getAnimations({
            subtree: true,
          });
          return Array.from({ length: 100 }, (_, i) => {
            for (const a of animations) {
              a.pause();
              a.currentTime = (i * a.effect.getTiming().duration) / 100;
            }
            const r = ship.getBoundingClientRect();
            return {
              width: r.width,
              below: r.top >= text.bottom,
              clear:
                r.left >= text.right ||
                r.right <= text.left ||
                r.top >= text.bottom ||
                r.bottom <= text.top,
              visible:
                r.left >= 0 &&
                r.top >= 0 &&
                r.right <= innerWidth &&
                r.bottom <= innerHeight,
            };
          });
        });

        expect(samples.filter((p) => !p.clear || !p.visible)).toEqual([]);
        expect(samples[25].below).toBe(true);
        expect(samples[25].width).toBeGreaterThan(samples[75].width);
        const sizes = samples.map((p) => p.width);
        expect(Math.max(...sizes)).toBeGreaterThan(3 * Math.min(...sizes));
        await expect(panel.locator(".orbiter")).toHaveCSS(
          "animation-name",
          "cruise",
        );
        await page.screenshot({ path: "/tmp/craft" + width + ".png" });
      }
      const height = (await panel.boundingBox()).height;
      expect(height).toBeGreaterThanOrEqual(844);
      await expect(page.locator(".scene-nav button").nth(i)).toHaveAttribute(
        "aria-current",
        "true",
      );
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(panels.first()).toHaveCSS("--out", "0");
  await expect(page.locator(".orbiter")).toHaveCSS("animation-name", "none");
});
test("wordmark in header, how it works and footer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("http://127.0.0.1:5173/");
  await expect(
    page.getByRole("heading", { name: "How NESVIST works" }),
  ).toBeVisible();
  await expect(page.locator(".wordmark")).toHaveCount(3);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    for (const selector of [".mast", "#how h2", "footer"]) {
      const area = page.locator(selector);
      const logo = area.locator(".wordmark");
      await expect(logo).toBeVisible();
      await logo.evaluate((img) => img.decode());
      await area.screenshot({ path: "/tmp/nv" + width + selector + ".png" });
    }
  }
});
test("FAQ keyboard and mobile layout", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/");
  const faq = page.getByRole("region", { name: "Frequently asked questions" });
  await expect(faq).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await faq.evaluate((el) => el.scrollIntoView());
    await expect(faq).toHaveCSS("--in", "0.0000");
    const buttons = faq.getByRole("button");
    await buttons.nth(1).press("Enter");
    await expect(buttons.first()).toHaveAttribute("aria-expanded", "false");
    await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "true");
    await faq.screenshot({
      path: "/tmp/newfaq" + width + ".png",
      animations: "disabled",
    });
    await buttons.first().press("Space");
    await expect(buttons.first()).toHaveAttribute("aria-expanded", "true");
  }
});
test("landing illustrations respond to motion preferences", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:5173/");
  const art = page.locator(".orbit-art");
  await expect(art).toHaveCount(5);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const i of [1, 2, 4, 5, 6]) {
      const panel = page.locator(".scene").nth(i);
      await panel.evaluate((el) => el.scrollIntoView());
      await expect(panel).toHaveAttribute("data-visible", "");
      await expect(panel.locator(".art-ring span").last()).toHaveCSS(
        "animation-play-state",
        "running",
      );
      await (i === 1 ? panel.locator(".guide-stage") : panel).screenshot({
        path: "/tmp/art" + width + i + ".png",
        animations: "disabled",
      });
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".art-ring span").first()).toHaveCSS(
    "animation-name",
    "none",
  );
});
test("AI guide examples and application assistant", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/");
  const guide = page.locator(".ai-guide");
  await guide.scrollIntoViewIfNeeded();
  const steps = guide.locator(".guide-options button");
  for (const [index, expected] of [
    "full tuition",
    "92% match",
    "two references",
    "water tests",
    "15 May",
    "university portal",
  ].entries()) {
    await steps.nth(index).click();
    await expect(guide.locator("#ai-example .current")).toContainText(expected);
  }
  await steps.nth(3).click();
  await guide.getByText("Open application assistant").click();
  await expect(page.locator("textarea").first()).toBeVisible();
});
test("guide controls and responsive steps", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/#how");
  const guide = page.locator("#how");
  await expect(guide).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (let i = 0; i < 6; i++) {
      await guide.locator(".guide-options button").nth(i).click();
      await expect(guide.locator(".current .guide-index")).toContainText(
        "STEP 0" + (i + 1),
      );
      expect(
        await guide.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy();
      if ([0, 2, 3].includes(i))
        await guide.locator(".guide-stage").screenshot({
          path: "/tmp/gd" + width + i + ".png",
          animations: "disabled",
        });
    }
    await guide.getByLabel("Next step").click();
    await expect(guide.locator(".current .guide-index")).toContainText(
      "STEP 01",
    );
    await page.keyboard.press("ArrowLeft");
    await expect(guide.locator(".current .guide-index")).toContainText(
      "STEP 06",
    );
  }
});
test("scroll advances and reverses all pinned steps", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/#how");
  const panel = page.locator("#how");
  const stage = panel.locator(".guide-stage");
  await expect(stage).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await panel.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await page.mouse.move(width / 2, 400);
    for (let tick = 0; tick < 4; tick++) await page.mouse.wheel(0, 110);
    await expect(panel.locator(".current .guide-index")).toContainText(
      "STEP 02",
    );
    for (const index of [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0]) {
      await panel.evaluate(
        (el, i) =>
          window.scrollBy({
            top: el.getBoundingClientRect().top + innerHeight * 0.68 * i,
            behavior: "instant",
          }),
        index,
      );
      await expect(panel.locator(".current .guide-index")).toContainText(
        "STEP 0" + (index + 1),
      );
      await expect
        .poll(async () => Math.abs((await stage.boundingBox()).y))
        .toBeLessThan(1);
      expect((await stage.boundingBox()).height).toBeLessThanOrEqual(845);
    }
    await panel.evaluate((el) =>
      el.nextElementSibling.scrollIntoView({ behavior: "instant" }),
    );
    await expect(stage).not.toBeInViewport();
  }
});
test("guide slides vertically with scroll and horizontally with controls", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:5173/#how");
  const guide = page.locator("#how");
  await expect(guide.locator(".current")).toBeVisible();
  async function checkSwipe(axis, sign) {
    await expect(guide.locator(".guide-window")).toHaveAttribute(
      "data-axis",
      axis,
    );
    const motion = await guide.evaluate((el) =>
      [".current", ".leaving"].map((selector) => {
        const slide = el.querySelector(selector);
        const anim = slide.getAnimations()[0];
        anim.currentTime = 180;
        const matrix = new DOMMatrix(getComputedStyle(slide).transform);
        return [Math.sign(matrix.m41), Math.sign(matrix.m42)];
      }),
    );
    expect(motion).toEqual(
      axis === "vertical"
        ? [
            [0, sign],
            [0, -sign],
          ]
        : [
            [sign, 0],
            [-sign, 0],
          ],
    );
    await expect(guide.locator(".leaving")).toHaveCount(0);
  }
  await page.mouse.wheel(0, 430);
  await expect(guide.locator(".current .guide-index")).toContainText("02");
  await checkSwipe("vertical", 1);
  await page.mouse.wheel(0, -430);
  await expect(guide.locator(".current .guide-index")).toContainText("01");
  await checkSwipe("vertical", -1);
  await guide.getByLabel("Next step").click();
  await checkSwipe("horizontal", 1);
});
test("production SEO, visitor tracking and admin report", async ({ page }) => {
  // Use a private, disposable database for this server. No production account is changed.
  Object.assign(process.env, {
    NESVIST_DB: ":memory:",
    ADMIN_EMAIL: "report@example.org",
    SITE_URL: "https://example.org",
    OPENAI_API_KEY: "",
    SMTP_URL: "",
    NODE_ENV: "production",
  });
  const { productionApp } = await import("./server/web.mjs");
  const { default: api } = await import("./api.mjs");
  const { sql } = await import("./server/db.mjs");
  const server = await new Promise((resolve) => {
    const s = productionApp(api).listen(0, "127.0.0.1", () => resolve(s));
  });
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.text().includes("Content Security Policy"))
        errors.push(msg.text());
    });
    const view = page.waitForResponse((r) => r.url() === url + "/api/visit");
    await page.goto(url);
    expect((await view).status()).toEqual(200);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      "https://example.org/",
    );
    await expect(page.locator("h1")).toContainText("Matched to You");
    const again = page.waitForResponse((r) => r.url() === url + "/api/visit");
    await page.reload();
    expect((await again).status()).toEqual(200);
    sql(
      "INSERT INTO users(email,token,expires,data) VALUES('report@example.org','exampleadmin',?,?)",
    ).run(
      Date.now() + 60000,
      JSON.stringify({ profile: { Name: "Reporter" } }),
    );
    await page
      .context()
      .addCookies([{ name: "nv", value: "exampleadmin", url }]);
    await page.goto(url + "/#Administration");
    await page.reload();
    await expect(page.locator(".traffic .totals strong").first()).toHaveText(
      "1",
    );
    await expect(page.locator(".traffic .totals strong").nth(1)).toHaveText(
      "2",
    );
    await page.getByLabel("Report period").selectOption("7");
    await expect(page.locator(".traffic .bars span")).toHaveCount(7);
    await page.screenshot({ path: "/tmp/nv-traffic.png" });
    const missing = await page.goto(url + "/unknown");
    expect(missing.status()).toEqual(404);
    await expect(page.locator("h1")).toHaveText("Page not found");
    expect(errors).toEqual([]);
  } finally {
    server.close();
  }
});
test("dashboard sidebar and stage reports", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("http://127.0.0.1:5173/#Dashboard");
  await expect(page.locator(".overview")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "/tmp/updated-dashboard.png" });
  await page.getByLabel("Collapse sidebar").click();
  await page.getByLabel("Expand sidebar").click();
  await page.locator(".report").first().click();
  await expect(page.getByLabel("Application stage")).toHaveValue("0");
  await expect(page.locator("article")).toHaveCount(4);
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await page.getByText("View interviews").click();
  await expect(page.getByLabel("Application stage")).toHaveValue("3");
  await expect(page.locator("article")).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Open navigation").click();
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await expect(page.locator(".overview")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
