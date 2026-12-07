// Browser smoke audit of public entry, profile media and site navigation.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const launch = {
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
};
if (process.env.CHROMIUM_EXECUTABLE_PATH)
  launch.executablePath = process.env.CHROMIUM_EXECUTABLE_PATH;
if (process.env.CHROMIUM_SERVERLESS === "1") {
  const { default: binary } = await import("@sparticuz/chromium");
  launch.executablePath = await binary.executablePath();
  launch.args = [...binary.args, ...launch.args];
}
const browser = await chromium.launch(launch),
  errors = [];
let checks = 0;
const ok = (v, m) => {
  assert(v, m);
  checks++;
};
const url = process.env.PORTFOLIO_TEST_URL || "http://localhost:3000";
async function make(options = {}, blocked = false) {
  const p = await browser.newPage(options);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://files.catbox.moe/*.mp4", (r) => r.abort("failed"));
  if (blocked)
    await p.addInitScript(() => {
      Storage.prototype.getItem = Storage.prototype.setItem = function () {
        throw new Error("Storage blocked for test");
      };
    });
  await p.goto(url);
  return p;
}
async function enter(p) {
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
}
try {
  const p = await make({ viewport: { width: 1440, height: 1000 } });
  ok((await p.title()).startsWith("THRYVONIX"), "Site title uses THRYVONIX");
  ok(
    (await p.locator("body > header .brand-name").textContent()) ===
      "THRYVONIX",
    "Navigation uses THRYVONIX, not old studio brand",
  );
  await p.waitForFunction(() =>
    [...document.querySelectorAll("[data-brand-logo]")].every(
      (n) => n.complete && n.naturalWidth > 0,
    ),
  );
  ok(
    await p
      .locator("[data-brand-logo]")
      .evaluateAll(
        (nodes) =>
          nodes.length === 4 &&
          nodes.every((n) => n.src.startsWith("data:image/png;base64,")),
      ),
    "All four supplied logo placements are embedded and decode",
  );
  ok(
    (await p.locator('link[rel="icon"]').getAttribute("href")).startsWith(
      "data:image/png;base64,",
    ),
    "Supplied emblem is also the browser icon",
  );
  ok(
    (await p.locator("footer .brand-name").textContent()) === "THRYVONIX",
    "Footer shares the same brand",
  );

  ok(
    await p.locator("#intro").isVisible(),
    "Entrance visible to a fresh visitor",
  );
  ok(
    await p.locator("#intro-video").evaluate((n) => n.muted),
    "No intro audio before opt-in",
  );
  ok(
    !(await p
      .locator("html")
      .evaluate((n) => n.classList.contains("entry-pending"))),
    "Boot screen released once entry is ready",
  );
  await enter(p);
  await p.screenshot({ path: ".arena/thryvonix-home.png" });
  ok(
    await p
      .locator("#portrait")
      .evaluate((n) => n.complete && n.naturalWidth === 384),
    "Face crop decoded",
  );
  ok(
    await p.locator("#avatar-fallback").evaluate((n) => n.hidden),
    "Initials hidden after real profile loads",
  );
  const duplicate = await p.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((n) => n.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  ok(duplicate.length === 0, "No duplicate IDs: " + duplicate.join(", "));
  const broken = await p.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .filter(
        (n) =>
          n.hash.length > 1 &&
          !document.getElementById(decodeURIComponent(n.hash.slice(1))),
      )
      .map((n) => n.hash),
  );
  ok(
    broken.length === 0,
    "Internal navigation targets exist: " + broken.join(", "),
  );
  ok(
    (await p.locator('a[href^="tel:"]').count()) === 0,
    "No phone number links",
  );
  await p.locator("#profile-open").click();
  await p.waitForFunction(() => {
    const n = document.querySelector("#lightbox img");
    return n?.complete && n.naturalWidth > 0;
  });
  ok(
    await p
      .locator("#lightbox img")
      .evaluate((n) => n.naturalWidth === 1200 && n.naturalHeight === 1600),
    "Full supplied photograph opens, not avatar crop",
  );
  await p.keyboard.press("Escape");
  ok(
    await p
      .locator("#profile-open")
      .evaluate((n) => n === document.activeElement),
    "Profile viewer restores focus",
  );
  await p.locator("#contact").scrollIntoViewIfNeeded();
  await p.reload();
  ok(
    await p.locator("#intro").isVisible(),
    "Refresh from lower page shows entry again",
  );
  await enter(p);
  ok(
    await p.evaluate(() => scrollY === 0),
    "Refresh enters at homepage top, not stale scroll position",
  );
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator("#menu-toggle").click();
  ok(
    (await p.locator("#menu-toggle").getAttribute("aria-expanded")) === "true",
    "Mobile navigation opens",
  );
  await p.locator('#navigation a[href="#about"]').click();
  ok(
    (await p.locator("#menu-toggle").getAttribute("aria-expanded")) === "false",
    "Mobile navigation closes on selection",
  );
  await p.locator("[data-open-robot-slide]").first().click();
  ok(
    await p.locator("#robot-slide").evaluate((n) => n.open),
    "Talk Lounge opens on mobile",
  );
  await p.waitForTimeout(500);
  const slideMetrics = await p.locator("#robot-slide").evaluate((n) => ({
    width: n.clientWidth,
    scroll: n.scrollWidth,
    items: [...n.querySelectorAll("*")]
      .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
      .map((e) => ({
        tag: e.tagName,
        id: e.id,
        cls: e.className,
        width: e.getBoundingClientRect().width,
        right: e.getBoundingClientRect().right,
      })),
  }));
  if (slideMetrics.scroll > slideMetrics.width + 1) {
    console.log(slideMetrics);
    await p.screenshot({ path: ".arena/mobile-slide-overflow.png" });
  }
  ok(
    slideMetrics.scroll <= slideMetrics.width + 1,
    "Talk Lounge content fits mobile width",
  );
  await p.keyboard.press("Escape");
  for (const width of [320, 375, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Page fits width " + width,
    );
  }
  await p.close();
  const blocked = await make({ reducedMotion: "reduce" }, true);
  ok(
    await blocked.locator("#intro-enter").isEnabled(),
    "Storage-blocked reduced-motion entry works",
  );
  await blocked.locator("#intro-skip").click();
  ok(
    await blocked.locator("#portrait").evaluate((n) => n.naturalWidth > 0),
    "Profile works with storage disabled",
  );
  await blocked.close();
  const nojs = await make({ javaScriptEnabled: false });
  ok(
    await nojs.locator("main").isVisible(),
    "Portfolio readable without JavaScript",
  );
  ok(
    !(await nojs.locator("#intro").isVisible()),
    "No-JavaScript visitors are not trapped in entry",
  );
  ok(
    await nojs.locator("#portrait").evaluate((n) => n.naturalWidth > 0),
    "Embedded profile loads without JavaScript",
  );
  await nojs.close();
  ok(errors.length === 0, "No runtime errors: " + errors.join("; "));
  console.log(
    `${checks} site health checks passed. External video hosts, live AI and Firebase are not verified.`,
  );
} finally {
  await browser.close();
}
