// Start the site first: python3 server.py --port 3000
// Install Chromium once: npx playwright install chromium
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".arena", { recursive: true });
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
// Optional CI/serverless Chromium support, not needed on normal developer machines.
if (process.env.CHROMIUM_SERVERLESS === "1") {
  const { default: binary } = await import("@sparticuz/chromium");
  launch.executablePath = await binary.executablePath();
  launch.args = [...binary.args, ...launch.args];
}
const browser = await chromium.launch(launch);
try {
  const { createVideoFixture } = await import("./media_fixture.mjs");
  const fixture = await createVideoFixture(browser);
  let checks = 0;
  const errors = [];
  const ok = (v, m) => {
    assert(v, m);
    checks++;
  };
  const url = "https://files.catbox.moe/6w4oi1.mp4";
  async function make(options = {}, init, routeType = "ok") {
    const p = await browser.newPage(options);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log("ERROR", e.message);
    });
    await p.route(url, (route) =>
      routeType === "error"
        ? route.abort("failed")
        : route.fulfill({
            status: 200,
            contentType: "video/webm",
            body: fixture,
          }),
    );
    await p.route("https://files.catbox.moe/vwcsr8.mp4", (route) =>
      routeType === "bg-error"
        ? route.abort("failed")
        : route.fulfill({
            status: 200,
            contentType: "video/webm",
            body: fixture,
          }),
    );
    await p.addInitScript(() => {
      Element.prototype.requestFullscreen = () =>
        Promise.reject(new Error("Test full-window fallback"));
    });
    if (init) await p.addInitScript(init);
    await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
    if (
      options.reducedMotion !== "reduce" &&
      options.javaScriptEnabled !== false
    )
      await p.locator("#entry-start").click();
    return p;
  }
  async function exit(p, selector = "#intro-skip") {
    await p.locator(selector).click();
    await p.locator("#intro").waitFor({ state: "hidden", timeout: 15000 });
    ok(
      !(await p.locator("main").evaluate((n) => n.inert)),
      "Background restored",
    );
  }
  const p = await make({ viewport: { width: 1440, height: 900 } });
  ok(
    (await p.locator("#intro").getAttribute("data-mode")) === "video",
    "Video intro mode",
  );
  ok(
    (await p.locator("#intro-video").getAttribute("data-src")) === url,
    "Exact user-provided URL",
  );
  ok(
    await p.locator("main").evaluate((n) => n.inert),
    "Main inert behind intro",
  );
  ok(
    await p.locator("#sensory-console").evaluate((n) => n.inert),
    "Sound console inert",
  );
  await p.waitForFunction(() => {
    const v = document.querySelector("#intro-video");
    return !v.paused && v.currentTime > 0.08;
  });
  ok(
    await p.locator("#intro-video").evaluate((v) => !v.muted),
    "Start gesture enables video sound",
  );
  ok(
    await p.locator("#intro-video").evaluate((v) => v.playsInline),
    "Android inline video",
  );
  ok(
    await p
      .locator("#site-background-video")
      .evaluate((v) => !v.hasAttribute("src")),
    "Background not downloaded during entry",
  );
  await p.locator("#cinema-pause").click();
  const paused = await p.locator("#intro-video").evaluate((v) => v.currentTime);
  await p.waitForTimeout(300);
  ok(await p.locator("#intro-video").evaluate((v) => v.paused), "Video pause");
  ok(
    Math.abs(
      (await p.locator("#intro-video").evaluate((v) => v.currentTime)) - paused,
    ) < 0.05,
    "Paused clock freezes",
  );
  await p.locator("#cinema-sound").evaluate((b) => b.click());
  ok(
    await p.locator("#intro-video").evaluate((v) => v.muted),
    "Internal mute API syncs video",
  );
  await p.locator("#cinema-sound").evaluate((b) => b.click());
  ok(
    await p.locator("#intro-video").evaluate((v) => !v.muted),
    "Internal sound API restores audio",
  );
  await p.screenshot({ path: ".arena/video-playback-fixture.png" });
  await p.locator("#cinema-pause").click();
  await p.locator("#intro.title-ready").waitFor({ timeout: 15000 });
  ok(
    await p.locator("#intro-enter").isEnabled(),
    "Real media ended reveals entrance",
  );
  ok(
    (await p.locator("#cinema-title").textContent()).includes("WELCOME TO"),
    "Welcome title preserved",
  );
  await p.waitForFunction(() => {
    const v = document.querySelector("#intro-video");
    return !v.paused && v.currentTime > 0.1;
  });
  ok(true, "Welcome keeps video moving after first ending");
  await p.locator("#cinema-pause").click();
  ok(
    await p.locator("#intro-video").evaluate((v) => v.paused),
    "Welcome motion can still be paused manually",
  );
  await p.locator("#cinema-pause").click();
  await p.waitForFunction(() => !document.querySelector("#intro-video").paused);
  ok(
    await p
      .locator("#intro")
      .evaluate((n) => n.classList.contains("title-ready")),
    "Resume preserves welcome",
  );
  await exit(p, "#intro-enter");
  await p.waitForFunction(() => {
    const v = document.querySelector("#site-background-video");
    return !v.paused && v.currentTime > 0.1;
  });
  ok(
    await p
      .locator("#site-background-video")
      .evaluate((v) => v.muted && v.volume === 0 && v.loop && v.playsInline),
    "Background muted inline continuous loop",
  );
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  ok(
    await p
      .locator("#site-background-video")
      .evaluate((v) => v.muted && v.volume === 0),
    "Background stays silent when effects enabled",
  );
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  await p.locator("#background-motion").click();
  ok(
    await p.locator("#site-background-video").evaluate((v) => v.paused),
    "Background pause control",
  );
  await p.locator("#background-motion").click();
  await p.waitForFunction(
    () => !document.querySelector("#site-background-video").paused,
  );
  ok(true, "Background manual resume");
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  ok(
    await p.locator("#site-background-video").evaluate((v) => v.paused),
    "Hidden tab pauses background",
  );
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(
    () => !document.querySelector("#site-background-video").paused,
  );
  ok(true, "Visible tab resumes background");
  await p.waitForTimeout(3500);
  ok(
    await p
      .locator("#site-background-video")
      .evaluate((v) => !v.paused && !v.ended),
    "Background continues beyond fixture duration",
  );
  ok(
    await p
      .locator("#intro-video")
      .evaluate((v) => !v.hasAttribute("src") && v.paused),
    "Exit releases media source",
  );
  ok(
    await p
      .locator("#portrait")
      .evaluate(
        (n) =>
          n.complete &&
          n.naturalWidth > 0 &&
          n.src.startsWith("data:image/jpeg;base64,"),
      ),
    "Supplied profile photo embedded and loaded",
  );
  ok(
    await p.evaluate(() => scrollY === 0),
    "Initial entry lands at the top of the site",
  );
  await p.locator("#profile-open").click();
  await p.waitForFunction(() => {
    const n = document.querySelector("#lightbox img");
    return n?.complete && n.naturalWidth > 0;
  });
  ok(
    await p
      .locator("#lightbox img")
      .evaluate((n) => n.complete && n.naturalWidth > 0),
    "Profile opens full photograph in lightbox",
  );
  await p.keyboard.press("Escape");
  await p.screenshot({ path: ".arena/background-video-fixture.png" });
  await p.locator("#motion-poster").scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  const before = await p
    .locator("#poster-photo")
    .evaluate((n) => n.style.transform);
  await p.waitForFunction(
    (value) =>
      document.querySelector("#poster-photo").style.transform !== value,
    before,
    { timeout: 10000 },
  );
  ok(
    (await p.locator("#poster-photo").evaluate((n) => n.style.transform)) !==
      before,
    "Car photo motion preserved",
  );
  await p.locator("#poster-pause").click();
  const freeze = await p
    .locator("#poster-photo")
    .evaluate((n) => n.style.transform);
  await p.waitForTimeout(250);
  ok(
    (await p.locator("#poster-photo").evaluate((n) => n.style.transform)) ===
      freeze,
    "Car pause preserved",
  );
  await p.locator(".poster-play").click();
  await p.locator("#entry-start").click();
  await p.waitForFunction(() => !document.querySelector("#intro-video").paused);
  ok(
    await p
      .locator("#site-background-video")
      .evaluate((v) => v.paused && !v.hasAttribute("src")),
    "Replay releases background media",
  );
  ok(
    await p.locator("#intro-video").evaluate((v) => v.currentTime < 2),
    "Replay restarts video",
  );
  await p.keyboard.press("Escape");
  await p.locator("#intro").waitFor({ state: "hidden", timeout: 15000 });
  ok(
    await p
      .locator(".poster-play")
      .evaluate((n) => n === document.activeElement),
    "Replay focus restored",
  );
  await p.locator("#guide-launcher").click();
  await p.locator("#guide-input").fill("What skills does Anuj have?");
  await p.locator("#guide-form").evaluate((f) => f.requestSubmit());
  await p.waitForTimeout(350);
  ok(
    (await p.locator("#guide-log").textContent()).includes("HTML"),
    "Guide preserved",
  );
  await p.locator("#guide-close").click();
  for (let i = 0; i < 6; i++) {
    await p.locator(".game-card button").nth(i).click();
    ok(await p.locator("#arcade").isVisible(), "Game " + i + " opens");
    await p.keyboard.press("Escape");
  }
  await p.evaluate(() => {
    try {
      sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1");
    } catch {}
  });
  await p.reload();
  ok(
    await p.locator("#intro").isVisible(),
    "Entry appears again on reload even with old viewed flag",
  );
  ok(
    await p.locator("main").evaluate((n) => n.inert),
    "Reloaded entrance blocks underlying controls",
  );
  await exit(p);
  for (const width of [320, 375, 600, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    await p.waitForTimeout(100);
    ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "No overflow " + width,
    );
  }
  await p.close();
  const blocked = await make({}, () => {
    const play = HTMLMediaElement.prototype.play;
    let first = true;
    HTMLMediaElement.prototype.play = function () {
      if (this.id === "intro-video" && first) {
        first = false;
        return Promise.reject(
          new DOMException("Gesture required", "NotAllowedError"),
        );
      }
      return play.call(this);
    };
  });
  await blocked.locator("#video-play").waitFor({ state: "visible" });
  ok(
    (await blocked.locator("#video-message").textContent()).includes("tap"),
    "Autoplay-blocked explanation",
  );
  await blocked.locator("#video-play").click();
  await blocked.waitForFunction(
    () => !document.querySelector("#intro-video").paused,
  );
  ok(true, "User gesture playback retry");
  await exit(blocked);
  await blocked.close();
  const fail = await make(
    { viewport: { width: 375, height: 812 } },
    null,
    "error",
  );
  await fail.locator("#intro.video-failed").waitFor();
  ok(
    await fail.locator("#intro-enter").isEnabled(),
    "Unavailable host still allows entry",
  );
  ok(
    (await fail.locator("#video-play").textContent()) === "RETRY VIDEO",
    "Host failure retry",
  );
  await fail.screenshot({ path: ".arena/video-error-mobile.png" });
  await exit(fail, "#intro-enter");
  await fail.close();
  const reduced = await make({ reducedMotion: "reduce" });
  ok(
    await reduced.locator("#intro-enter").isEnabled(),
    "Reduced motion immediate entry",
  );
  ok(
    await reduced
      .locator("#intro-video")
      .evaluate((v) => !v.hasAttribute("src")),
    "Reduced motion no automatic media request",
  );
  ok(
    await reduced.locator("#video-play").isVisible(),
    "Reduced motion optional Play",
  );
  await reduced.locator("#entry-start").click();
  await reduced.waitForFunction(
    () => !document.querySelector("#intro-video").paused,
  );
  ok(true, "Reduced motion explicit playback");
  await exit(reduced);
  ok(
    await reduced
      .locator("#site-background-video")
      .evaluate((v) => !v.hasAttribute("src")),
    "Reduced motion avoids background request after entry",
  );
  await reduced.locator("#background-motion").click();
  await reduced.waitForFunction(
    () => !document.querySelector("#site-background-video").paused,
  );
  ok(true, "Reduced motion explicit background playback");
  await reduced.close();
  const timeout = await make({}, () => {
    const timer = window.setTimeout;
    window.setTimeout = function (fn, ms, ...args) {
      return timer(fn, ms === 12000 || ms === 15000 ? 100 : ms, ...args);
    };
    HTMLMediaElement.prototype.play = function () {
      return new Promise(() => {});
    };
  });
  await timeout.waitForFunction(() =>
    document
      .querySelector("#video-message")
      .textContent.includes("Still loading"),
  );
  ok(
    (await timeout.locator("#video-message").textContent()).includes(
      "Still loading",
    ),
    "Slow loading keeps source alive instead of failing",
  );
  ok(
    await timeout
      .locator("#intro-video")
      .evaluate((v) => v.hasAttribute("src")),
    "Slow source not released",
  );
  await timeout
    .locator("#intro-video")
    .evaluate((v) => v.dispatchEvent(new Event("waiting")));
  await timeout.waitForFunction(() =>
    document
      .querySelector("#video-message")
      .textContent.includes("Still buffering"),
  );
  ok(
    await timeout
      .locator("#intro-video")
      .evaluate((v) => v.hasAttribute("src")),
    "Long buffering does not kill intro source",
  );
  await exit(timeout);
  await timeout.close();
  const bgFail = await make(
    {},
    () => sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1"),
    "bg-error",
  );
  await exit(bgFail);
  await bgFail.waitForFunction(
    () =>
      document.querySelector("#site-atmosphere").dataset.videoState ===
      "unavailable",
  );
  ok(
    await bgFail.locator("main").evaluate((n) => !n.inert),
    "Background failure does not block site",
  );
  ok(
    (await bgFail.locator("#background-motion").textContent()).includes(
      "RETRY",
    ),
    "Background failure retry available",
  );
  await bgFail.route("https://files.catbox.moe/vwcsr8.mp4", (route) =>
    route.fulfill({ status: 200, contentType: "video/webm", body: fixture }),
  );
  await bgFail.locator("#background-motion").click();
  await bgFail.waitForFunction(
    () => !document.querySelector("#site-background-video").paused,
  );
  ok(true, "Background recovers after failed-host retry");
  await bgFail.close();
  const bgBlocked = await make({}, () => {
    sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1");
    const original = HTMLMediaElement.prototype.play;
    let first = true;
    HTMLMediaElement.prototype.play = function () {
      if (this.id === "site-background-video" && first) {
        first = false;
        return Promise.reject(
          new DOMException("Gesture required", "NotAllowedError"),
        );
      }
      return original.call(this);
    };
  });
  await exit(bgBlocked);
  await bgBlocked.waitForFunction(
    () =>
      document.querySelector("#site-atmosphere").dataset.videoState ===
      "blocked",
  );
  ok(
    (await bgBlocked.locator("#background-motion").textContent()).includes(
      "PLAY",
    ),
    "Background autoplay-blocked control",
  );
  await bgBlocked.locator("#background-motion").click();
  await bgBlocked.waitForFunction(
    () => !document.querySelector("#site-background-video").paused,
  );
  ok(true, "Background gesture recovers blocked autoplay");
  await bgBlocked.close();
  const noGL = await make({}, () => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/.test(type) ? null : get.call(this, type, ...args);
    };
  });
  await noGL.waitForFunction(
    () => !document.querySelector("#intro-video").paused,
  );
  ok(true, "Video playback independent of WebGL");
  await exit(noGL);
  ok(
    await noGL.locator("#robot-photo").isVisible(),
    "Robot photo fallback intact",
  );
  await noGL.close();
  const denied = await make({ reducedMotion: "reduce" }, () => {
    Storage.prototype.getItem = Storage.prototype.setItem = function () {
      throw new DOMException("Denied", "SecurityError");
    };
  });
  await exit(denied);
  ok(await denied.locator("main").isVisible(), "Blocked storage safe");
  await denied.close();
  const nojs = await make({ javaScriptEnabled: false });
  ok(!(await nojs.locator("#intro").isVisible()), "No JS never traps");
  ok(
    await nojs.locator("#intro-video").evaluate((v) => !v.hasAttribute("src")),
    "No JS no background video download",
  );
  ok(await nojs.locator("#robot-photo").isVisible(), "No JS content");
  await nojs.close();
  ok(errors.length === 0, errors.join("\n"));
  console.log(
    `${checks} video + portfolio checks passed using a local generated test clip. Actual Catbox delivery is not verified.`,
  );
} finally {
  await browser.close();
}
