import { initInteractionAudio } from "./interaction-audio.js";

export function initInteractiveExperience() {
  const audio = initInteractionAudio();
  const lab = document.querySelector("#robot-lab"),
    display = document.querySelector("#robot-display"),
    photo = document.querySelector("#robot-photo"),
    scan = document.querySelector("#robot-scan"),
    motion = document.querySelector("#robot-motion"),
    state = document.querySelector("#robot-state");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true,
    paused = false,
    frame = 0,
    last = 0,
    time = 0,
    targetX = 0,
    targetY = 0,
    x = 0,
    y = 0,
    resetTimer,
    engineTimer;
  const zones = {
    vision: {
      label: "VISION SENSOR",
      message: "Vision sensor selected. Scan visualization active.",
      spoken: "Vision interface selected. Explore the world of technology.",
    },
    core: {
      label: "CORE SENSOR",
      message: "Core sensor selected. Interface response received.",
      spoken: "Core interface selected. Welcome to Anuj’s world.",
    },
    arm: {
      label: "SERVO SENSOR",
      message: "Arm sensor selected. Simulated servo feedback active.",
      spoken: "Arm interface selected. Precision begins with curiosity.",
    },
  };
  function allowed() {
    return (
      visible &&
      !paused &&
      !reduced.matches &&
      !document.hidden &&
      !document.documentElement.classList.contains("cinematic-active")
    );
  }
  function request() {
    if (!frame && allowed()) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!allowed()) return;
    if (now - last < 1000 / 30) {
      request();
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.08) : 0;
    last = now;
    time += dt;
    x += (targetX - x) * 0.07;
    y += (targetY - y) * 0.07;
    photo.style.transform = `perspective(1100px) translate3d(${x * 5}px,${y * 3 + Math.sin(time * 0.45) * 2}px,0) rotateX(${-y * 2.1}deg) rotateY(${x * 3.1}deg) scale(${1.025 + Math.sin(time * 0.23) * 0.008})`;
    scan.style.transform = `translateY(${(Math.sin(time * 0.45) * 0.5 + 0.5) * display.clientHeight}px)`;
    lab.style.setProperty("--robot-light-x", 50 + x * 32 + "%");
    request();
  }
  motion.disabled = reduced.matches;
  function setPaused(next) {
    paused = next;
    motion.setAttribute("aria-pressed", String(paused));
    motion.setAttribute(
      "aria-label",
      paused ? "Resume robot animation" : "Pause robot animation",
    );
    motion.textContent = paused ? "RESUME MOTION" : "PAUSE MOTION";
    lab.classList.toggle("robot-paused", paused);
    last = 0;
    if (paused) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else request();
  }
  motion.addEventListener("click", () => setPaused(!paused));
  display.addEventListener("click", () => setPaused(true));
  display.addEventListener("pointermove", (e) => {
    if (!allowed()) return;
    const r = display.getBoundingClientRect();
    targetX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    targetY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  display.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
  });
  for (const b of lab.querySelectorAll("[data-robot-zone]")) {
    b.disabled = false;
    b.addEventListener("click", () => {
      const zone = zones[b.dataset.robotZone];
      clearTimeout(resetTimer);
      for (const other of lab.querySelectorAll("[data-robot-zone]"))
        other.classList.remove("sensor-active");
      b.classList.add("sensor-active");
      lab.dataset.activeSensor = b.dataset.robotZone;
      state.textContent =
        zone.message +
        (audio.enabled ? "" : " Enable sound for audio feedback.");
      audio.sensor(b.dataset.robotZone);
      audio.speak(zone.spoken);
      resetTimer = setTimeout(() => {
        b.classList.remove("sensor-active");
        delete lab.dataset.activeSensor;
        state.textContent = "Tap a sensor to explore.";
      }, 2600);
    });
  }
  function carResponse(surface) {
    if (!surface) return;
    surface.classList.add("car-sensing");
    clearTimeout(engineTimer);
    const played = audio.rev();
    const button = document.querySelector("#engine-demo");
    button.textContent = played
      ? "ENGINE / SYNTHESIZED"
      : audio.enabled
        ? "ENGINE / COOLING DOWN"
        : "ENABLE SOUND TO HEAR";
    window.dispatchEvent(new Event("car:rev"));
    engineTimer = setTimeout(() => {
      surface.classList.remove("car-sensing");
      button.textContent = "IGNITION ↗";
    }, 1800);
  }
  document
    .querySelector("#engine-demo")
    .addEventListener("click", () =>
      carResponse(document.querySelector("#motion-poster")),
    );
  document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    if (
      e.target.closest(
        '[data-audio-toggle],#sensory-console,[data-robot-zone],#robot-3d-canvas,[data-engine-demo],input,textarea,select,[contenteditable="true"]',
      )
    )
      return;
    const car = e.target.closest("[data-car-surface],#cinema-photo");
    if (car && !e.target.closest("button,a")) {
      carResponse(car);
      return;
    }
    // Discrete taps/clicks, including keyboard-generated button clicks. No hover,
    // scrolling, key logging, microphone, or continuous contact sound.
    audio.tap();
  });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (!visible) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else {
          last = 0;
          request();
        }
      },
      { threshold: 0.05 },
    ).observe(display);
  addEventListener("cinematic:start", () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  addEventListener("cinematic:exit", () => {
    last = 0;
    request();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      last = 0;
      request();
    }
  });
  reduced.addEventListener?.("change", () => {
    motion.disabled = reduced.matches;
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      photo.style.transform = "none";
      scan.style.transform = "none";
    } else {
      last = 0;
      request();
    }
  });
  addEventListener("pagehide", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(resetTimer);
    clearTimeout(engineTimer);
  });
  addEventListener("pageshow", () => {
    last = 0;
    request();
  });
  request();
  return audio;
}
