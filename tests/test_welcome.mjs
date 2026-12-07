// Welcome is browser speech, not a network AI request. Speech is mocked here.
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
const ok = (value, message) => {
  assert(value, message);
  checks++;
};
const errors = [];
try {
  const fixture = await createVideoFixture(browser);
  async function make({
    reducedMotion = "no-preference",
    speech = true,
    volume = 0.35,
  } = {}) {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("https://files.catbox.moe/*.mp4", (r) =>
      r.fulfill({ status: 200, contentType: "video/webm", body: fixture }),
    );
    await p.addInitScript(
      ({ speech, volume }) => {
        localStorage.setItem("ap-effects-volume", String(volume));
        window.welcomes = [];
        window.spokenOverVideo = false;
        window.SpeechSynthesisUtterance = class {
          constructor(text) {
            this.text = text;
          }
        };
        Object.defineProperty(window, "speechSynthesis", {
          configurable: true,
          value: speech
            ? {
                speaking: false,
                cancel() {},
                addEventListener() {},
                getVoices() {
                  return [
                    { name: "Microsoft David", voiceURI: "d", lang: "en-US" },
                  ];
                },
                speak(u) {
                  welcomes.push({ text: u.text, voice: u.voice?.name });
                  spokenOverVideo ||=
                    !document.querySelector("#intro").hidden ||
                    document.querySelector("#intro-video").hasAttribute("src");
                  u.onstart?.();
                  u.onend?.();
                },
              }
            : undefined,
        });
      },
      { speech, volume },
    );
    await p.goto(process.env.PORTFOLIO_TEST_URL || "http://localhost:3000");
    return p;
  }
  const p = await make();
  ok(
    await p.evaluate(() => welcomes.length === 0),
    "No welcome before entry gesture",
  );
  await p.locator("#entry-start").click();
  await p.locator("#intro-enter").waitFor({ state: "visible" });
  ok(
    await p.evaluate(() => welcomes.length === 0),
    "No welcome over intro film",
  );
  await p.locator("#intro-enter").click();
  await p.waitForFunction(() => welcomes.length === 1);
  ok(
    await p.evaluate(() => welcomes[0].text === "Welcome to THRYVONIX."),
    "Speaks the website name after Enter",
  );
  ok(
    await p.evaluate(() => welcomes[0].voice === "Microsoft David"),
    "Uses preferred browser voice",
  );
  ok(
    await p.evaluate(() => !spokenOverVideo),
    "Homepage visible and video released before speech",
  );
  await p.locator("[data-replay-cinema]").first().click();
  await p.locator("#intro-skip").click();
  await p.locator("#intro").waitFor({ state: "hidden" });
  ok(
    await p.evaluate(() => welcomes.length === 1),
    "Replay does not repeat welcome",
  );
  await p.reload();
  await p.locator("#intro-skip").click();
  await p.waitForFunction(() => welcomes.length === 1);
  ok(
    await p.evaluate(() => welcomes[0].text === "Welcome to THRYVONIX."),
    "Fresh visit welcomes again even when skipping intro",
  );
  await p.close();
  const reduced = await make({ reducedMotion: "reduce" });
  await reduced.locator("#intro-skip").click();
  await reduced.waitForFunction(() => welcomes.length === 1);
  ok(
    await reduced.evaluate(() => !spokenOverVideo),
    "Reduced-motion immediate entry waits for audio",
  );
  await reduced.close();
  const silent = await make({ volume: 0 });
  await silent.locator("#intro-skip").click();
  await silent.locator("#intro").waitFor({ state: "hidden" });
  ok(
    await silent.evaluate(() => welcomes.length === 0),
    "Zero volume respected",
  );
  await silent.close();
  const unsupported = await make({ speech: false });
  await unsupported.locator("#intro-skip").click();
  await unsupported.locator("#intro").waitFor({ state: "hidden" });
  ok(
    await unsupported.locator("main").isVisible(),
    "Unsupported speech does not block homepage",
  );
  await unsupported.close();
  ok(errors.length === 0, "No runtime errors: " + errors.join("; "));
  console.log(
    `${checks} spoken welcome checks passed (mocked speech and fixture video).`,
  );
} finally {
  await browser.close();
}
