// Chromium/emulated viewport tests, not actual Safari/iOS/Android device tests.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createVideoFixture } from "./media_fixture.mjs";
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
const browser = await chromium.launch(launch);
let checks = 0;
const errors = [];
const ok = (v, m) => {
  assert(v, m);
  checks++;
};
try {
  const fixture = await createVideoFixture(browser);
  async function make(width, height, api = "standard", fail = false) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("https://files.catbox.moe/*.mp4", (r) =>
      fail
        ? r.abort("failed")
        : r.fulfill({ status: 200, contentType: "video/webm", body: fixture }),
    );
    await p.addInitScript(
      ({ api }) => {
        window.entryTest = {
          contexts: 0,
          fullscreenRequests: 0,
          active: false,
        };
        const Base = window.AudioContext || window.webkitAudioContext;
        if (Base)
          window.AudioContext = class extends Base {
            constructor(...args) {
              super(...args);
              entryTest.contexts++;
            }
          };
        Object.defineProperty(document, "fullscreenElement", {
          configurable: true,
          get() {
            return entryTest.active ? document.documentElement : null;
          },
        });
        const enter = function () {
          entryTest.fullscreenRequests++;
          if (api === "reject") return Promise.reject(new Error("Denied"));
          entryTest.active = true;
          document.dispatchEvent(new Event("fullscreenchange"));
          return Promise.resolve();
        };
        Element.prototype.requestFullscreen =
          api === "standard" || api === "reject" ? enter : undefined;
        Element.prototype.webkitRequestFullscreen =
          api === "webkit" ? enter : undefined;
        document.exitFullscreen = () => {
          entryTest.active = false;
          document.dispatchEvent(new Event("fullscreenchange"));
          return Promise.resolve();
        };
        try {
          sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1");
        } catch {}
      },
      { api },
    );
    await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
    return p;
  }
  const p = await make(1440, 900);
  ok(
    await p.locator("#entry-gate").isVisible(),
    "Entry gate always precedes homepage despite old viewed flag",
  );
  ok(
    !(await p.locator("main").isVisible()),
    "Homepage is hidden, not displayed under an unlocked entry",
  );
  ok(
    await p.locator("#intro").evaluate((n) => {
      const r = n.getBoundingClientRect();
      return r.width === innerWidth && Math.abs(r.height - innerHeight) < 2;
    }),
    "Entrance covers full viewport",
  );
  ok(
    await p.locator("#intro-video").evaluate((n) => !n.hasAttribute("src")),
    "No video/audio download before entry action",
  );
  ok(
    (await p.evaluate(() => entryTest.contexts)) === 0,
    "No blocked audio-context startup before user gesture",
  );
  ok(
    await p
      .locator("#entry-start")
      .evaluate((n) => document.activeElement === n),
    "Keyboard starts on entry action",
  );
  await p.screenshot({ path: ".arena/full-window-entry.png" });
  await p.locator("#entry-start").click();
  await p.waitForFunction(() => !document.querySelector("#intro-video").paused);
  ok(
    (await p.evaluate(() => entryTest.fullscreenRequests)) === 1,
    "Start requests native fullscreen from gesture",
  );
  ok(
    await p.locator("#intro-video").evaluate((n) => !n.muted && n.volume > 0),
    "Introduction sound enabled after Start",
  );
  ok(
    (await p.locator("html").getAttribute("data-effects-sound")) === "on",
    "Shared website sound enabled by same gesture",
  );
  ok(
    (await p.locator("#robot-voice").getAttribute("aria-pressed")) === "true",
    "Robot voice enabled with entry",
  );
  const offVisible = await p.evaluate(
    () =>
      [...document.querySelectorAll("button")].filter(
        (n) =>
          /SOUND OFF|VOICE: OFF/.test(n.textContent) &&
          n.getClientRects().length &&
          getComputedStyle(n).visibility !== "hidden",
      ).length,
  );
  ok(offVisible === 0, "No visible sound-off controls");
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
  ok(
    await p.evaluate(() => entryTest.active),
    "Fullscreen maintained for whole site after entering",
  );
  ok(
    await p.locator("main").isVisible(),
    "Only explicit entry reveals homepage",
  );
  ok(await p.locator("#sound-settings").isVisible(), "Volume control retained");
  await p.locator("#display-mode").click();
  ok(
    !(await p.evaluate(() => entryTest.active)),
    "Visitor can leave native fullscreen",
  );
  await p.reload();
  ok(
    await p.locator("#entry-gate").isVisible(),
    "Reload starts at entry again, not homepage",
  );
  await p.close();
  for (const [width, height, api] of [
    [375, 812, "absent"],
    [390, 844, "webkit"],
    [412, 915, "reject"],
    [1024, 768, "standard"],
    [812, 375, "absent"],
  ]) {
    const mobile = await make(width, height, api);
    ok(
      await mobile.locator("#entry-start").isVisible(),
      `Start action visible at ${width}×${height}`,
    );
    ok(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `No horizontal overflow at ${width}×${height}`,
    );
    await mobile.locator("#entry-start").click();
    await mobile.waitForFunction(
      () => !document.querySelector("#intro-video").paused,
    );
    ok(
      await mobile.locator("#intro").isVisible(),
      `Film stays in entry for ${api} fullscreen support`,
    );
    if (api === "absent" || api === "reject")
      ok(
        (await mobile.locator("#display-status").textContent()).includes(
          "full-window",
        ),
        "Unsupported/denied fullscreen has honest window fallback",
      );
    await mobile.close();
  }
  const error = await make(375, 812, "absent", true);
  await error.locator("#entry-start").click();
  await error.locator("#intro.video-failed").waitFor();
  ok(
    !(await error.locator("main").isVisible()),
    "Video source failure never automatically opens homepage",
  );
  ok(
    await error.locator("#intro-enter").isEnabled(),
    "Source failure leaves explicit Enter action",
  );
  await error.close();
  ok(errors.length === 0, "No runtime errors: " + errors.join("; "));
  console.log(
    `${checks} entry, sound and display checks passed with fixture media and mocked native fullscreen. No physical-device or external-media verification claimed.`,
  );
} finally {
  await browser.close();
}
