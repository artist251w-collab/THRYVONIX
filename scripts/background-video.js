/* Decorative second video. Never unmuted, never used as the entry video.
   Source remains on the user's external host; no local copy is claimed. */
export function initBackgroundVideo(isMain) {
  const video = document.querySelector("#site-background-video");
  const layer = document.querySelector("#site-atmosphere");
  const button = document.querySelector("#background-motion");
  const status = document.querySelector("#background-video-status");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let manualPaused = false,
    motionOverride = false,
    needsGesture = false,
    failed = false,
    attempt = 0;
  function canRun() {
    return (
      isMain() &&
      !document.hidden &&
      !manualPaused &&
      (!reduced.matches || motionOverride)
    );
  }
  function keepSilent() {
    if (!video.muted) video.muted = true;
    if (video.volume !== 0) video.volume = 0;
  }
  function update(state, text) {
    layer.dataset.videoState = state;
    status.textContent = text;
    button.setAttribute(
      "aria-pressed",
      String(manualPaused || (reduced.matches && !motionOverride)),
    );
    button.textContent = failed
      ? "RETRY BACKGROUND"
      : manualPaused || (reduced.matches && !motionOverride) || needsGesture
        ? "PLAY BACKGROUND"
        : "PAUSE BACKGROUND";
    button.setAttribute(
      "aria-label",
      failed
        ? "Retry background video"
        : button.textContent === "PLAY BACKGROUND"
          ? "Play background video"
          : "Pause background video",
    );
  }
  function pause(release = false) {
    attempt++;
    video.pause();
    if (release) {
      video.removeAttribute("src");
      video.load();
    }
  }
  async function start() {
    if (!canRun()) return;
    const id = ++attempt;
    failed = false;
    keepSilent();
    if (!video.hasAttribute("src")) {
      video.src = video.dataset.src;
      video.load();
    }
    update("loading", "Background video is loading, muted.");
    try {
      await video.play();
      if (id !== attempt) return;
      if (!canRun()) {
        video.pause();
        return;
      }
      needsGesture = false;
      update(
        "playing",
        "Background video playing in a continuous, muted loop.",
      );
    } catch (error) {
      if (id !== attempt) return;
      if (error.name === "NotAllowedError") {
        needsGesture = true;
        update(
          "blocked",
          "Tap the page or Play Background to enable the muted background.",
        );
      } else if (error.name !== "AbortError") {
        failed = true;
        update(
          "unavailable",
          "Background video unavailable. You can retry; the site remains usable.",
        );
      }
    }
  }
  button.disabled = false;
  button.addEventListener("click", () => {
    if (!video.paused && canRun() && !failed) {
      manualPaused = true;
      needsGesture = false;
      pause();
      update("paused", "Background video paused by you.");
    } else {
      manualPaused = false;
      motionOverride = true;
      needsGesture = false;
      if (failed) {
        pause(true);
        failed = false;
      }
      start();
    }
  });
  video.addEventListener("volumechange", keepSilent);
  video.addEventListener("playing", () => {
    if (!canRun()) {
      video.pause();
      return;
    }
    failed = false;
    needsGesture = false;
    update("playing", "Background video playing in a continuous, muted loop.");
  });
  video.addEventListener("waiting", () => {
    if (canRun())
      update(
        "buffering",
        "Background video buffering. It will continue when data arrives.",
      );
  });
  video.addEventListener("error", () => {
    if (!video.hasAttribute("src") || !isMain()) return;
    failed = true;
    update(
      "unavailable",
      "Background video unavailable. Use Retry Background to try again.",
    );
  });
  // The loop attribute handles normal endings; this also covers browsers that
  // dispatch ended instead of looping automatically. No page/content changes.
  video.addEventListener("ended", () => {
    if (canRun()) {
      video.currentTime = 0;
      start();
    }
  });
  document.addEventListener(
    "pointerup",
    (event) => {
      if (
        !event.target.closest?.("#background-motion") &&
        needsGesture &&
        canRun()
      )
        start();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (canRun() && !failed) start();
  });
  addEventListener("cinematic:start", () => {
    pause(true);
    update("suspended", "Background waits while the entry video plays.");
  });
  addEventListener("cinematic:exit", () => {
    if (canRun()) start();
  });
  reduced.addEventListener?.("change", () => {
    motionOverride = false;
    if (reduced.matches) {
      pause();
      update(
        "motion-off",
        "Reduced motion: background video is off. Play Background is optional.",
      );
    } else if (canRun()) start();
  });
  addEventListener("pagehide", () => pause());
  addEventListener("pageshow", (e) => {
    if (e.persisted && canRun() && !failed) start();
  });
  keepSilent();
  update(
    reduced.matches ? "motion-off" : "idle",
    reduced.matches
      ? "Reduced motion: background video will not start automatically."
      : "Background video starts after the entry screen.",
  );
  return { start, pause };
}
