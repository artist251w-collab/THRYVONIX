// Create a tiny, local VP8 clip for playback integration tests. This is test-only
// colored geometry, not the user's Catbox file and never used by the website.
export async function createVideoFixture(browser) {
  const page = await browser.newPage();
  try {
    return Buffer.from(
      await page.evaluate(async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 160;
        canvas.height = 90;
        const ctx = canvas.getContext("2d"),
          stream = canvas.captureStream(10),
          recorder = new MediaRecorder(stream, {
            mimeType: "video/webm;codecs=vp8",
          }),
          chunks = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        const stopped = new Promise((resolve) => (recorder.onstop = resolve));
        let frame = 0;
        const timer = setInterval(() => {
          ctx.fillStyle = frame++ % 2 ? "#3f143a" : "#122d4e";
          ctx.fillRect(0, 0, 160, 90);
          ctx.fillStyle = "#ddd";
          ctx.fillRect(10 + ((frame * 2) % 130), 40, 10, 10);
        }, 80);
        recorder.start();
        await new Promise((resolve) => setTimeout(resolve, 3200));
        recorder.stop();
        await stopped;
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        return [
          ...new Uint8Array(
            await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
          ),
        ];
      }),
    );
  } finally {
    await page.close();
  }
}
