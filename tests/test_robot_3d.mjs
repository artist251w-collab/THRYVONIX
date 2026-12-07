// Focused tests for the original 3D model and opt-in conversation.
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
if (process.env.CHROMIUM_SERVERLESS === "1") {
  const { default: binary } = await import("@sparticuz/chromium");
  launch.executablePath = await binary.executablePath();
  launch.args = [...binary.args, ...launch.args];
}
const browser = await chromium.launch(launch);
let checks = 0;
const errors = [];
const ok = (value, message) => {
  assert(value, message);
  checks++;
};
async function make(options = {}, noWebGL = false, configured = false) {
  const p = await browser.newPage(options);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://files.catbox.moe/*.mp4", (r) => r.abort("failed"));
  await p.addInitScript(
    ({ noWebGL }) => {
      try {
        sessionStorage.setItem("ap-video-intro-6w4oi1-v1", "1");
      } catch {}
      window.robotTest = {
        micStarts: 0,
        micAborts: 0,
        spoken: [],
        cancelled: 0,
      };
      class Recognition {
        constructor() {
          window.activeRecognition = this;
        }
        start() {
          robotTest.micStarts++;
          this.onstart?.();
        }
        abort() {
          robotTest.micAborts++;
        }
      }
      window.SpeechRecognition = Recognition;
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: {
          speaking: false,
          speak(u) {
            robotTest.spoken.push(u.text);
            u.onstart?.();
            window.robotUtterance = u;
          },
          cancel() {
            robotTest.cancelled++;
            window.robotUtterance?.onend?.();
          },
          getVoices() {
            return [];
          },
        },
      });
      if (noWebGL) {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return /webgl/.test(type) ? null : get.call(this, type, ...args);
        };
      }
    },
    { noWebGL },
  );
  await p.route("**/api/assistant/status", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ mode: "local" }),
    }),
  );
  if (configured)
    await p.route("**/*", async (route) => {
      if (!route.request().isNavigationRequest()) return route.fallback();
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          'const AI_API_URL = "";',
          'const AI_API_URL = "https://test-worker.workers.dev";',
        ),
      });
    });
  await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
  return p;
}
try {
  const p = await make({ viewport: { width: 1440, height: 1000 } });
  ok(
    !(await p.locator("#robot-slide").isVisible()),
    "Separate talk slide starts closed",
  );
  ok(
    await p
      .locator("#robot-photo")
      .evaluate((n) => getComputedStyle(n).opacity === "1"),
    "Supplied robot photograph restored to hero",
  );
  ok(
    (await p.locator("#robot-display #robot-3d-canvas").count()) === 0,
    "3D companion no longer replaces hero photo",
  );
  await p.locator("[data-open-robot-slide]").first().click();
  await p.locator("#companion-preview summary").click();
  await p.waitForFunction(
    () =>
      document.querySelector("#companion-lab").dataset.robotRenderer === "3d",
  );
  ok(
    await p.locator("#robot-3d-canvas").isVisible(),
    "Live WebGL robot canvas",
  );
  ok(
    (await p
      .locator(
        "#edge-machines, #edge-3d-canvas, #edge-motion, [data-edge-sensor]",
      )
      .count()) === 0,
    "Corner 3D shapes and controls removed",
  );
  ok(
    await p
      .locator("#robot-photo")
      .evaluate((n) => getComputedStyle(n).opacity === "1"),
    "Hero photo stays visible when companion opens",
  );
  ok(
    (await p.evaluate(() => robotTest.micStarts)) === 0,
    "No microphone on load",
  );
  ok(
    (await p.evaluate(() => robotTest.spoken.join(""))) ===
      "Welcome to THRYVONIX.",
    "Entry speaks the site welcome",
  );
  await p.locator("#robot-ai-connect").click();
  await p.waitForFunction(() =>
    document
      .querySelector("#robot-ai-status")
      .textContent.includes("not configured"),
  );
  ok(
    (await p.locator("#robot-mode-badge").textContent()) === "LOCAL GUIDE",
    "Unconfigured backend never pretends to be connected AI",
  );
  await p.locator("#robot-question").fill("What skills does Anuj have?");
  await p.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  ok(
    (await p.locator("#robot-dialogue").textContent()).includes("HTML"),
    "Robot uses existing local portfolio knowledge",
  );
  ok(
    (await p.evaluate(() => robotTest.spoken.length)) === 2,
    "Entry-enabled voice reads typed replies",
  );
  ok(
    (await p.locator("#robot-talk-voice").getAttribute("aria-pressed")) ===
      "true",
    "Voice already enabled by entry gesture",
  );
  await p.locator('[data-robot-prompt="Hello"]').click();
  ok(
    (await p.evaluate(() => robotTest.spoken.length)) === 3,
    "Robot speaks next response",
  );
  ok(
    (await p.locator("#companion-lab").getAttribute("data-speaking")) ===
      "true",
    "Speech starts model mouth state",
  );
  await p.locator("#robot-stop-talking").click();
  ok(
    (await p.locator("#companion-lab").getAttribute("data-speaking")) ===
      "false",
    "Stop clears speaking state",
  );
  await p.locator("#robot-listen").click();
  ok(
    (await p.evaluate(() => robotTest.micStarts)) === 1,
    "One recognition request per explicit tap",
  );
  ok(
    (await p.locator("#robot-listen").getAttribute("aria-pressed")) === "true",
    "Listening status",
  );
  await p.evaluate(() =>
    activeRecognition.onresult({
      results: [[{ transcript: "Tell me about the math games" }]],
    }),
  );
  ok(
    (await p.locator("#robot-dialogue").textContent()).includes(
      "Tell me about the math games",
    ),
    "Recognized question submitted",
  );
  ok(
    (await p.locator("#robot-listen").getAttribute("aria-pressed")) === "false",
    "Recognition stops after one question",
  );
  await p.locator("#robot-listen").click();
  await p.evaluate(() => activeRecognition.onerror({ error: "not-allowed" }));
  ok(
    (await p.locator("#robot-talk-status").textContent()).includes(
      "permission denied",
    ),
    "Permission denial offers typing",
  );
  await p.locator("#robot-listen").click();
  await p.locator("#robot-slide-sound").evaluate((b) => b.click());
  ok(
    (await p.locator("#robot-listen").getAttribute("aria-pressed")) === "false",
    "Global mute stops listening",
  );
  const before = await p.evaluate(() => robotTest.spoken.length);
  await p.locator('[data-robot-prompt="Hello"]').click();
  ok(
    (await p.evaluate(() => robotTest.spoken.length)) === before,
    "Global mute suppresses robot speech",
  );
  await p.locator("#robot-question").fill("<img src=x onerror=alert(1)>");
  await p.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  ok(
    (await p.locator("#robot-dialogue img").count()) === 0,
    "Conversation treats input as plain text",
  );
  await p.locator("#robot-slide-close").scrollIntoViewIfNeeded();
  await p.screenshot({ path: ".arena/robot-3d-desktop.png" });
  for (const width of [320, 375, 768, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "3D/chat no horizontal overflow " + width,
    );
  }
  await p.screenshot({ path: ".arena/robot-3d-responsive.png" });
  await p.locator("#robot-listen").click();
  await p.keyboard.press("Escape");
  ok(
    !(await p.locator("#robot-slide").isVisible()),
    "Escape closes separate slide",
  );
  await p.waitForFunction(
    () =>
      document.querySelector("#robot-listen").getAttribute("aria-pressed") ===
      "false",
  );
  ok(
    (await p.locator("#robot-listen").getAttribute("aria-pressed")) === "false",
    "Closing slide stops microphone",
  );
  ok(
    await p
      .locator("[data-open-robot-slide]")
      .first()
      .evaluate((n) => n === document.activeElement),
    "Slide returns focus to its opener",
  );
  await p.screenshot({ path: ".arena/robot-photo-restored.png" });
  await p.close();
  const r = await make({ reducedMotion: "reduce" });
  ok(
    await r.locator("#robot-motion").isDisabled(),
    "Reduced-motion disables robot animation",
  );
  await r.locator("[data-open-robot-slide]").first().click();
  await r.locator("#companion-preview summary").click();
  await r.waitForFunction(
    () => document.querySelector("#companion-motion").disabled,
  );
  ok(
    await r.locator("#companion-motion").isDisabled(),
    "Reduced motion stops companion animation",
  );
  await r.locator('[data-robot-prompt="Hello"]').click();
  ok(
    (await r.locator("#robot-dialogue").textContent()).includes("Hello!"),
    "Reduced-motion text conversation works",
  );
  await r.close();
  const f = await make({}, true);
  await f.locator("[data-open-robot-slide]").first().click();
  await f.locator("#companion-preview summary").click();
  await f.waitForFunction(
    () =>
      document.querySelector("#companion-lab").dataset.robotRenderer ===
      "fallback",
  );
  ok(
    (await f.locator("#companion-lab").getAttribute("data-robot-renderer")) ===
      "fallback",
    "No WebGL photograph fallback",
  );
  ok(
    await f.locator("#companion-photo").isVisible(),
    "Fallback photograph visible",
  );
  await f.locator('[data-robot-prompt="Hello"]').click();
  ok(
    (await f.locator("#robot-dialogue").textContent()).includes("Hello!"),
    "No WebGL conversation still works",
  );
  await f.close();
  const ai = await make({}, false, true);
  let calls = 0,
    payload;
  await ai.route("**/api/assistant/status", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: '{"mode":"ai"}',
    }),
  );
  await ai.route("**/api/assistant", async (r) => {
    calls++;
    payload = r.request().postDataJSON();
    await r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        reply:
          "A rainbow forms when sunlight is refracted and reflected in water droplets.",
      }),
    });
  });
  await ai.locator("[data-open-robot-slide]").first().click();
  ok(calls === 0, "Opening slide never sends a message to an AI provider");
  await ai.locator("#robot-ai-connect").click();
  await ai.waitForFunction(
    () =>
      document.querySelector("#robot-mode-badge").textContent ===
      "AI CONNECTED",
  );
  ok(true, "Explicit AI mode connects to configured gateway");
  await ai.locator("#robot-question").fill("Why does a rainbow appear?");
  await ai.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  await ai.waitForFunction(() =>
    document
      .querySelector("#robot-dialogue")
      .textContent.includes("water droplets"),
  );
  ok(
    calls === 1 &&
      payload.messages.at(-1).content === "Why does a rainbow appear?",
    "General question sent to configured Worker endpoint",
  );
  ok(
    (await ai.locator("#robot-dialogue").textContent()).includes(
      "AI companion:",
    ),
    "AI replies visibly labeled",
  );
  await ai.locator("#robot-clear-chat").click();
  ok(
    !(await ai.locator("#robot-dialogue").textContent()).includes(
      "water droplets",
    ),
    "Clear conversation removes on-page messages",
  );
  await ai.route("**/api/assistant", (r) =>
    r.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"unavailable"}',
    }),
  );
  await ai.locator("#robot-question").fill("What skills does Anuj have?");
  await ai.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  await ai.waitForFunction(
    () =>
      document.querySelector("#robot-mode-badge").textContent === "LOCAL GUIDE",
  );
  ok(
    (await ai.locator("#robot-dialogue").textContent()).includes(
      "AI service is unavailable",
    ),
    "AI failure has explicit local fallback",
  );
  await ai.locator("#robot-ai-connect").click();
  await ai.waitForFunction(
    () =>
      document.querySelector("#robot-mode-badge").textContent ===
      "AI CONNECTED",
  );
  let finish;
  await ai.route("**/api/assistant", async (route) => {
    await new Promise((resolve) => {
      finish = resolve;
    });
    try {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ reply: "This delayed reply must not appear." }),
      });
    } catch {}
  });
  await ai.locator("#robot-question").fill("Explain a delayed reply");
  await ai.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  await ai.waitForFunction(
    () =>
      document.querySelector("#robot-talk-form").getAttribute("aria-busy") ===
      "true",
  );
  await ai.locator("#robot-slide-close").click();
  finish?.();
  await ai.waitForFunction(
    () =>
      document.querySelector("#robot-talk-form").getAttribute("aria-busy") ===
      "false",
  );
  ok(
    !(await ai.locator("#robot-dialogue").textContent()).includes(
      "This delayed reply must not appear",
    ),
    "Closing panel cancels pending AI reply",
  );
  await ai.locator("[data-open-robot-slide]").first().click();
  await ai.locator("#robot-clear-chat").click();
  await ai.locator("#robot-slide-close").scrollIntoViewIfNeeded();
  await ai.screenshot({ path: ".arena/talk-lounge.png" });
  await ai.close();
  ok(errors.length === 0, "No runtime errors: " + errors.join("; "));
  console.log(
    `${checks} 3D robot and conversation checks passed. Speech recognition/synthesis mocked; no actual microphone or external service used.`,
  );
} finally {
  await browser.close();
}
