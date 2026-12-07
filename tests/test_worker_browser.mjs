// Browser integration with a mocked cross-origin Worker, not live inference.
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
const browser = await chromium.launch(launch);
let checks = 0;
const ok = (v, m) => {
  assert(v, m);
  checks++;
};
const errors = [];
async function page(configured = true) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://files.catbox.moe/**", (r) => r.abort());
  await p.addInitScript(() => {
    window.speechChecks = [];
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        cancel() {},
        getVoices() {
          return [
            { name: "Samantha", lang: "en-US", voiceURI: "s" },
            { name: "Microsoft David", lang: "en-US", voiceURI: "d" },
          ];
        },
        addEventListener() {},
        speak(u) {
          speechChecks.push({ text: u.text, voice: u.voice?.name });
          u.onstart?.();
          u.onend?.();
        },
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });
  if (configured)
    await p.route("**/*", async (r) => {
      if (!r.request().isNavigationRequest()) return r.fallback();
      const response = await r.fetch();
      await r.fulfill({
        response,
        body: (await response.text()).replace(
          'const AI_API_URL = "";',
          'const AI_API_URL = "https://test-worker.workers.dev";',
        ),
      });
    });
  await p.route(
    "https://test-worker.workers.dev/api/assistant/status",
    async (r) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      await r.fulfill({ json: { mode: "ai" } });
    },
  );
  await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
  return p;
}
try {
  const p = await page();
  let payloads = [];
  let quota = false;
  await p.route("https://test-worker.workers.dev/api/assistant", async (r) => {
    payloads.push(r.request().postDataJSON());
    await r.fulfill(
      quota
        ? { status: 429, json: { code: "free_limit_reached" } }
        : { json: { reply: "Mock Worker answer." } },
    );
  });
  ok(
    (await p.locator("nav [data-open-robot-slide]").count()) > 0,
    "Top navigation opens robot",
  );
  ok(
    (await p
      .locator("strong")
      .filter({ hasText: "Anuj Kumar Pandey" })
      .count()) > 0,
    "Creator name bold",
  );
  await p.locator("#robot-display").click();
  ok(
    (await p.locator("#robot-motion").getAttribute("aria-pressed")) === "true",
    "Hero touch pauses",
  );
  await p.locator("#robot-display").click();
  ok(
    (await p.locator("#robot-motion").getAttribute("aria-pressed")) === "true",
    "Second hero touch stays paused",
  );
  await p.locator("#robot-motion").click();
  ok(
    (await p.locator("#robot-motion").getAttribute("aria-pressed")) === "false",
    "Explicit Resume restores motion",
  );
  await p.locator("[data-open-robot-slide]").first().click();
  await p.locator("#robot-ai-connect").click();
  await p.waitForFunction(
    () =>
      document.querySelector("#robot-mode-badge").textContent ===
      "AI CONNECTED",
  );
  ok(
    (await p.locator("#speech-voice option").count()) === 4,
    "Installed voices in selector",
  );
  for (const agent of ["general", "code", "study", "creative", "portfolio"]) {
    await p.locator(`[data-ai-agent="${agent}"]`).click();
    await p.locator("#robot-question").fill("Hello mode " + agent);
    await p.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
    await p.waitForFunction(
      () =>
        document.querySelector("#robot-talk-form").getAttribute("aria-busy") ===
        "false",
    );
    ok(
      payloads.at(-1)?.agent === agent && payloads.at(-1).messages.length === 1,
      "Mode routes and resets context: " + agent,
    );
  }
  ok(
    await p.evaluate(() =>
      speechChecks.some(
        (s) =>
          s.text === "Mock Worker answer." && s.voice === "Microsoft David",
      ),
    ),
    "Robot replies use preferred installed male voice",
  );
  await p.locator("#companion-preview summary").click();
  await p.locator("#companion-motion").waitFor();
  await p.locator("[data-companion-zone]").first().click();
  ok(
    (await p.locator("#companion-motion").getAttribute("aria-pressed")) ===
      "true",
    "Companion touch pauses",
  );
  await p.locator("#robot-question").fill("Can we still talk?");
  await p.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  await p.waitForFunction(
    () =>
      document.querySelector("#robot-talk-form").getAttribute("aria-busy") ===
      "false",
  );
  ok(
    payloads.at(-1).messages.at(-1).content === "Can we still talk?",
    "Paused companion can still converse",
  );
  quota = true;
  await p.locator("#robot-question").fill("What skills does Anuj have?");
  await p.locator("#robot-talk-form").evaluate((f) => f.requestSubmit());
  await p.waitForFunction(
    () =>
      document.querySelector("#robot-mode-badge").textContent === "LOCAL GUIDE",
  );
  ok(
    (await p.locator("#robot-dialogue").textContent()).includes("00:00 UTC"),
    "Robot quota message",
  );
  ok(
    (await p.locator("#robot-dialogue").textContent()).includes("HTML"),
    "Robot quota local answer",
  );
  await p.locator("#robot-slide-close").click();
  quota = false;
  await p.locator("#guide-launcher").click();
  await p.locator("#guide-send").waitFor({ state: "visible" });
  await p.waitForFunction(
    () => !document.querySelector("#guide-send").disabled,
  );
  await p.locator("#guide-input").fill("Separate chat question");
  await p.locator("#guide-form").evaluate((f) => f.requestSubmit());
  await p.waitForFunction(() =>
    document
      .querySelector("#guide-log")
      .textContent.includes("Mock Worker answer."),
  );
  ok(
    payloads.at(-1).agent === "general",
    "Separate chat uses Worker general mode",
  );
  quota = true;
  await p.locator("#guide-input").fill("What skills does Anuj have?");
  await p.locator("#guide-form").evaluate((f) => f.requestSubmit());
  await p.waitForFunction(() =>
    document.querySelector("#guide-log").textContent.includes("00:00 UTC"),
  );
  ok(
    (await p.locator("#guide-log").textContent()).includes("HTML"),
    "Separate chat quota local answer",
  );
  await p.locator("#guide-close").click();
  await p.setViewportSize({ width: 375, height: 850 });
  await p.locator(".upper-robot-talk").click();
  ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Mobile no page overflow",
  );
  await p.screenshot({ path: ".arena/worker-mobile.png", timeout: 60000 });
  await p.close();
  const offline = await page(false);
  let accidental = 0;
  offline.on("request", (r) => {
    if (r.url().includes("/api/assistant")) accidental++;
  });
  await offline.locator("#guide-launcher").click();
  await offline.locator("#guide-input").fill("skills");
  await offline.locator("#guide-form").evaluate((f) => f.requestSubmit());
  ok(
    (await offline.locator("#guide-log").textContent()).includes("HTML"),
    "Blank config guide works",
  );
  await offline.locator("#guide-close").click();
  await offline.locator("[data-open-robot-slide]").first().click();
  await offline.locator("#robot-ai-connect").click();
  await offline.waitForFunction(() =>
    document
      .querySelector("#robot-ai-status")
      .textContent.includes("not configured"),
  );
  ok(accidental === 0, "Blank config never calls same-origin API");
  await offline.close();
  ok(errors.length === 0, "No page errors: " + errors.join("; "));
  console.log(
    `${checks} Worker browser integration checks passed (mocked AI/voices).`,
  );
} finally {
  await browser.close();
}
