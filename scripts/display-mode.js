// Native fullscreen needs a user gesture and is not supported by every browser.
// The fixed, full-window entrance is the fallback (including iPhone Safari).
export function initDisplayMode() {
  const button = document.querySelector("#display-mode");
  const status = document.querySelector("#display-status");
  const root = document.documentElement;
  const active = () =>
    Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  function update() {
    button.textContent = active() ? "EXIT FULL SCREEN" : "FULL SCREEN";
    button.setAttribute("aria-pressed", String(active()));
  }
  async function request() {
    if (active()) return true;
    try {
      const enter = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!enter) throw new Error("Unsupported");
      await enter.call(root);
      update();
      status.textContent =
        "Fullscreen requested. Your browser controls availability and exit.";
      return true;
    } catch {
      status.textContent =
        "Using full-window view. This browser does not allow native fullscreen here.";
      return false;
    }
  }
  button.addEventListener("click", () => {
    if (active()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try {
        Promise.resolve(exit?.call(document)).catch(() => {});
      } catch {}
    } else request();
  });
  document.addEventListener("fullscreenchange", update);
  document.addEventListener("webkitfullscreenchange", update);
  update();
  return { request };
}
