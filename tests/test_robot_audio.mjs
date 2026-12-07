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
  let count = 0;
  const errors = [];
  const ok = (v, m) => {
    assert(v, m);
    count++;
  };
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    try {
      sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1");
    } catch {}
    window.audioChecks = { contexts: 0, starts: 0, stops: 0, speech: [] };
    const Base = window.AudioContext || window.webkitAudioContext;
    if (Base) {
      class AudioSpy extends Base {
        constructor(...args) {
          super(...args);
          window.audioChecks.contexts++;
        }
        createOscillator() {
          const n = super.createOscillator();
          const start = n.start.bind(n),
            stop = n.stop.bind(n);
          n.start = (...a) => {
            window.audioChecks.starts++;
            return start(...a);
          };
          n.stop = (...a) => {
            window.audioChecks.stops++;
            return stop(...a);
          };
          return n;
        }
        createBufferSource() {
          const n = super.createBufferSource();
          const start = n.start.bind(n),
            stop = n.stop.bind(n);
          n.start = (...a) => {
            window.audioChecks.starts++;
            return start(...a);
          };
          n.stop = (...a) => {
            window.audioChecks.stops++;
            return stop(...a);
          };
          return n;
        }
      }
      window.AudioContext = AudioSpy;
    }
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        speak(u) {
          window.audioChecks.speech.push(u.text);
          setTimeout(() => u.onend?.(), 20);
        },
        cancel() {},
        getVoices() {
          return [];
        },
      },
    });
  });
  await p.route("https://files.catbox.moe/*.mp4", (route) =>
    route.abort("failed"),
  );
  await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
  const onLoad = await p.evaluate(() => ({ ...window.audioChecks }));
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
  await p.waitForTimeout(500);
  const counts = () => p.evaluate(() => window.audioChecks);
  // Exercise the existing internal audio API silently, despite removed UI toggles.
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  await p.locator("#robot-voice").evaluate((b) => b.click());
  ok(onLoad.contexts === 0, "No AudioContext before entry gesture");
  ok(onLoad.starts === 0, "No sound before entry gesture");
  ok((await p.locator("#sculpture-canvas").count()) === 0, "Ring removed");
  ok(
    (await p.locator("#sculpture-fallback").count()) === 0,
    "Ring artwork removed",
  );
  ok(await p.locator("#robot-photo").isVisible(), "Robot replaces ring");
  ok(
    await p
      .locator("#robot-photo")
      .evaluate((n) =>
        getComputedStyle(n).backgroundImage.startsWith(
          'url("data:image/jpeg;base64,',
        ),
      ),
    "Uploaded robot image embedded",
  );
  const start = await p
    .locator("#robot-photo")
    .evaluate((n) => n.style.transform);
  await p.waitForFunction(
    (value) => document.querySelector("#robot-photo").style.transform !== value,
    start,
    { timeout: 10000 },
  );
  ok(
    (await p.locator("#robot-photo").evaluate((n) => n.style.transform)) !==
      start,
    "Robot photo moves",
  );
  await p.locator("#robot-motion").click();
  const frozen = await p
    .locator("#robot-photo")
    .evaluate((n) => n.style.transform);
  await p.waitForTimeout(350);
  ok(
    (await p.locator("#robot-photo").evaluate((n) => n.style.transform)) ===
      frozen,
    "Robot pause freezes image",
  );
  await p.locator("#robot-motion").click();
  await p.locator("[data-robot-zone=vision]").click();
  ok(
    (await p.locator("#robot-state").textContent()).includes("Vision sensor"),
    "Muted sensor still responds",
  );
  ok((await counts()).contexts === 1, "Sensor reuses the entry audio context");
  await p.screenshot({ path: ".arena/robot-hero.png" });
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  await p.waitForTimeout(250);
  ok((await counts()).contexts === 1, "Sound enable creates context");
  ok((await counts()).starts > 0, "Sound enable plays feedback");
  ok(
    (await p.locator("#effects-toggle").getAttribute("aria-pressed")) ===
      "true",
    "Sound UI on",
  );
  ok(
    (await p.locator("#cinema-sound").getAttribute("aria-pressed")) === "true",
    "Intro sound UI synchronized",
  );
  let prior = (await counts()).starts;
  await p.locator("[data-robot-zone=arm]").click();
  ok((await counts()).starts >= prior + 2, "Servo effect generated");
  await p.locator("[data-robot-zone=core]").click();
  ok((await counts()).starts >= prior + 4, "Core effect generated");
  await p.locator("#sound-settings").click();
  ok(await p.locator("#sound-panel").isVisible(), "Sound settings opens");
  ok(
    (await p.locator("#robot-voice").getAttribute("aria-pressed")) === "false",
    "Voice opt-in off by default",
  );
  await p.locator("#robot-voice").evaluate((b) => b.click());
  await p.locator("#effects-volume").fill("25");
  await p.locator("#effects-volume").dispatchEvent("input");
  ok(
    (await p.locator("#effects-volume-value").textContent()) === "25%",
    "Volume changes",
  );
  ok(
    (await p.evaluate(() => localStorage.getItem("ap-effects-volume"))) ===
      "0.25",
    "Guarded volume persistence",
  );
  await p.locator("#sound-panel-close").click();
  await p.locator("[data-robot-zone=vision]").focus();
  await p.keyboard.press("Enter");
  ok(
    (await counts()).speech.some((s) => s.includes("Vision interface")),
    "Optional robot voice, keyboard sensor",
  );
  await p.locator("#motion-poster").scrollIntoViewIfNeeded();
  prior = (await counts()).starts;
  await p.locator("#engine-demo").click();
  ok(
    await p
      .locator("#motion-poster")
      .evaluate((n) => n.classList.contains("car-sensing")),
    "Car touch feedback",
  );
  ok(
    (await counts()).starts >= prior + 4,
    "Engine harmonics and exhaust generated",
  );
  await p.waitForTimeout(1900);
  ok(
    !(await p
      .locator("#motion-poster")
      .evaluate((n) => n.classList.contains("car-sensing"))),
    "Engine feedback clears",
  );
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  ok(
    (await p.locator("#effects-toggle").getAttribute("aria-pressed")) ===
      "false",
    "Master mute",
  );
  prior = (await counts()).starts;
  await p.locator("#engine-demo").click();
  ok((await counts()).starts === prior, "Muted engine silent");
  await p.locator("[data-robot-zone=core]").click();
  ok((await counts()).starts === prior, "Muted robot silent");
  ok(
    (await counts()).speech.length === 2,
    "Muted robot does not speak after entry greeting",
  );
  await p.locator("#sound-toggle").evaluate((b) => b.click());
  await p.waitForTimeout(200);
  ok(
    (await p.locator("#effects-toggle").getAttribute("aria-pressed")) ===
      "true",
    "Arcade audio explicitly enables effects",
  );
  ok((await counts()).contexts === 1, "Arcade shares one audio context");
  await p.locator("#effects-toggle").evaluate((b) => b.click());
  ok(
    (await p.locator("#sound-toggle").getAttribute("aria-pressed")) === "false",
    "Master mute also resets arcade sound",
  );
  await p.locator("[data-replay-cinema]").first().click();
  ok(
    await p.locator("#sensory-console").evaluate((n) => n.inert),
    "Console inert behind intro",
  );
  await p.keyboard.press("Escape");
  await p.locator("#intro").waitFor({ state: "hidden", timeout: 15000 });
  ok(
    !(await p.locator("#sensory-console").evaluate((n) => n.inert)),
    "Console restored after intro",
  );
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
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator("#robot-display").scrollIntoViewIfNeeded();
  await p.screenshot({ path: ".arena/robot-mobile.png" });
  await p.locator("#sound-settings").click();
  await p.screenshot({ path: ".arena/robot-mobile-audio.png" });
  await p.reload();
  ok(
    (await counts()).contexts === 0,
    "No audio re-enabled automatically on reload",
  );
  ok(
    (await p.locator("#effects-volume").inputValue()) === "25",
    "Volume retained without auto-enabling sound",
  );
  await p.close();
  const r = await browser.newPage({ reducedMotion: "reduce" });
  r.on("pageerror", (e) => errors.push(e.message));
  await r.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
  await r.locator("#intro-skip").click();
  ok(
    await r.locator("#robot-motion").isDisabled(),
    "Reduced motion disables robot autoplay",
  );
  ok(
    (await r
      .locator("#robot-photo")
      .evaluate((n) => getComputedStyle(n).transform)) === "none",
    "Reduced motion no robot perspective",
  );
  await r.locator("[data-robot-zone=arm]").click();
  ok(
    (await r.locator("#robot-state").textContent()).includes("Arm sensor"),
    "Reduced motion sensors still function",
  );
  await r.close();
  ok(errors.length === 0, errors.join("\n"));
  console.log(
    `${count} robot + sensory audio checks passed; no runtime errors.`,
  );
} finally {
  await browser.close();
}
