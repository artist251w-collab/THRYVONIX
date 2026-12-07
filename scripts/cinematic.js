/* User-supplied, remotely hosted video intro. No claim of a local video copy.
   The robot, car-photo motion and optional sensory audio remain independent. */
import { createAIClient } from "./ai-client.js";
import { initSpeechVoice } from "./speech-voice.js";
import * as THREE from "three";
import { gsap } from "gsap";
import { initDisplayMode } from "./display-mode.js";
import { initBackgroundVideo } from "./background-video.js";
import { initInteractiveExperience } from "./robot-experience.js";
import { initRobotConversation } from "./robot-3d.js";
window.thryvonixAI = createAIClient(
  typeof AI_API_URL === "string" ? AI_API_URL : "",
);
initSpeechVoice();
const sensory = initInteractiveExperience();
initRobotConversation(sensory);

(() => {
  const $ = (s) => document.querySelector(s);
  const intro = $("#intro"),
    video = $("#intro-video"),
    enter = $("#intro-enter"),
    skip = $("#intro-skip"),
    pause = $("#cinema-pause"),
    play = $("#video-play"),
    notice = $("#video-notice"),
    message = $("#video-message");
  const poster = $("#poster-photo"),
    posterPause = $("#poster-pause"),
    canvas = $("#cinema-canvas");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    mobile = matchMedia("(max-width:700px)").matches;
  const displayMode = initDisplayMode();
  const gate = $("#entry-gate");
  const start = $("#entry-start");
  const backgroundNodes = () => [
    ...document.querySelectorAll(
      "body > header, main, body > footer, #guide-launcher, #portfolio-guide, #arcade, #lightbox, #sensory-console, #background-motion, #robot-slide, #display-mode",
    ),
  ];
  let welcomeSpoken = false;
  let entrySoundReady = Promise.resolve();
  let mode = "intro",
    ready = false,
    manualPause = false,
    autoPaused = false,
    homePaused = false,
    homeVisible = false,
    heroVisible = true;
  let renderer,
    scene,
    camera,
    points,
    resources = [],
    frame = 0,
    lastFrame = 0,
    homeTime = 0,
    engineBoost = 0,
    exitTimer,
    loadTimer,
    stallTimer,
    requestId = 0,
    returnFocus;
  const backgroundVideo = initBackgroundVideo(() => mode === "main");
  const homeView = { scale: 1.01, x: -0.5 };
  const homeMotion = gsap
    .timeline({ paused: true, repeat: -1, yoyo: true })
    .to(homeView, { scale: 1.075, x: 0.6, duration: 18, ease: "sine.inOut" });
  function inert(value) {
    backgroundNodes().forEach((n) => (n.inert = value));
  }
  function clearMediaTimers() {
    clearTimeout(loadTimer);
    clearTimeout(stallTimer);
  }
  function soundSync() {
    video.muted = !sensory.enabled;
    video.volume = sensory.volume;
  }
  addEventListener("sensory:change", soundSync);
  function timeLabel(value) {
    if (!Number.isFinite(value) || value < 0) return "--:--";
    const seconds = Math.floor(value);
    return (
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
    );
  }
  function progress() {
    const duration = video.duration;
    $("#cinema-time").textContent =
      timeLabel(video.currentTime) + " / " + timeLabel(duration);
    if (!ready)
      $("#cinema-progress").style.transform =
        `scaleX(${Number.isFinite(duration) && duration > 0 ? Math.min(video.currentTime / duration, 1) : 0})`;
  }
  function showNotice(text, action = "") {
    message.textContent = text;
    play.hidden = !action;
    if (action) play.textContent = action;
    notice.hidden = false;
  }
  function showEntrance(
    text = "Welcome. The introduction keeps moving until you enter.",
  ) {
    if (mode !== "intro") return;
    ready = true;
    clearMediaTimers();
    intro.classList.add("title-ready");
    $("#cinema-title").setAttribute("aria-hidden", "false");
    enter.disabled = false;
    enter.removeAttribute("tabindex");
    pause.disabled = !video.hasAttribute("src");
    $("#cinema-status").textContent = text;
    $("#cinema-progress").style.transform = "scaleX(1)";
  }
  function releaseVideo() {
    requestId++;
    clearMediaTimers();
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  function failVideo(text) {
    if (mode !== "intro") return;
    intro.classList.add("video-failed");
    showEntrance(text);
    showNotice(text + " You can retry or enter the website.", "RETRY VIDEO");
    // Abort an unavailable download; entry and skip remain usable.
    releaseVideo();
    pause.disabled = true;
  }
  async function attemptPlayback(reload = false) {
    if (mode !== "intro") return;
    const id = ++requestId;
    clearMediaTimers();
    ready = false;
    manualPause = false;
    autoPaused = false;
    intro.classList.remove("title-ready", "video-failed");
    $("#cinema-title").setAttribute("aria-hidden", "true");
    enter.disabled = true;
    enter.tabIndex = -1;
    pause.disabled = true;
    pause.textContent = "PAUSE";
    pause.setAttribute("aria-pressed", "false");
    showNotice("Loading your introduction…");
    $("#cinema-status").textContent = "Loading video. Skip Intro is available.";
    if (reload || !video.hasAttribute("src")) {
      video.src = video.dataset.src;
      video.load();
    }
    soundSync();
    loadTimer = setTimeout(() => {
      if (id === requestId && !ready)
        showNotice(
          "Still loading… playback will continue when the host responds. You can skip at any time.",
        );
    }, 12000);
    try {
      await video.play();
      if (id !== requestId || mode !== "intro") {
        video.pause();
        return;
      }
      if (document.hidden) {
        autoPaused = true;
        video.pause();
        return;
      }
      clearMediaTimers();
      notice.hidden = true;
      pause.disabled = false;
      $("#cinema-status").textContent =
        "Introduction playing. Pause, sound, and skip controls are available.";
    } catch (error) {
      if (id !== requestId || mode !== "intro") return;
      clearMediaTimers();
      if (error.name === "NotAllowedError") {
        showNotice(
          "Your browser needs a tap to play this video.",
          "PLAY VIDEO",
        );
        pause.disabled = true;
        $("#cinema-status").textContent = "Tap Play Video or Skip Intro.";
      } else if (error.name !== "AbortError")
        failVideo("This video could not be played from its host.");
    }
  }
  video.addEventListener("loadedmetadata", progress);
  video.addEventListener("timeupdate", progress);
  video.addEventListener("playing", () => {
    if (mode !== "intro") return;
    clearMediaTimers();
    notice.hidden = true;
    pause.disabled = false;
    pause.textContent = "PAUSE";
    pause.setAttribute("aria-pressed", "false");
  });
  video.addEventListener("ended", () => {
    if (mode !== "intro") return;
    notice.hidden = true;
    showEntrance();
    video.currentTime = 0;
    if (!manualPause && !document.hidden) resumeVideo();
    progress();
  });
  video.addEventListener("error", () => {
    if (mode === "intro")
      failVideo("This video is unavailable or unsupported in this browser.");
  });
  video.addEventListener("waiting", () => {
    if (mode !== "intro" || manualPause || ready) return;
    showNotice("Buffering video…");
    clearTimeout(stallTimer);
    stallTimer = setTimeout(() => {
      if (mode === "intro" && !manualPause)
        showNotice(
          "Still buffering… the video will resume when data arrives. Skip Intro is always available.",
        );
    }, 15000);
  });
  async function resumeVideo() {
    manualPause = false;
    autoPaused = false;
    try {
      await video.play();
    } catch (error) {
      if (mode !== "intro" || error.name === "AbortError") return;
      if (error.name === "NotAllowedError")
        showNotice(
          "Tap to continue the moving introduction.",
          "CONTINUE VIDEO",
        );
      else failVideo("The video could not continue from its host.");
    }
  }
  start.addEventListener("click", () => {
    if (mode !== "intro") return;
    gate.hidden = true;
    displayMode.request();
    entrySoundReady = sensory.enableSound();
    attemptPlayback(true);
    skip.focus({ preventScroll: true });
  });
  play.addEventListener("click", () => {
    entrySoundReady = sensory.enableSound();
    attemptPlayback(true);
  });
  pause.addEventListener("click", () => {
    if (mode !== "intro") return;
    if (video.paused) {
      if (ready) resumeVideo();
      else attemptPlayback(false);
    } else {
      manualPause = true;
      autoPaused = false;
      clearMediaTimers();
      video.pause();
      pause.textContent = "RESUME";
      pause.setAttribute("aria-pressed", "true");
      $("#cinema-status").textContent = "Video paused.";
    }
  });
  function disposeScene() {
    for (const r of resources) r.dispose?.();
    resources = [];
    scene = null;
    points = null;
    renderer?.renderLists.dispose();
  }
  function resize() {
    if (!renderer) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, mobile ? 0.65 : 0.85),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    if (camera) {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    }
  }
  function setupBackground() {
    if (reduced.matches || mode !== "main") return;
    try {
      if (!renderer) {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: false,
          powerPreference: "low-power",
        });
        renderer.setClearColor(0, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      disposeScene();
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(
        50,
        innerWidth / innerHeight,
        0.1,
        60,
      );
      camera.position.set(0, 3, 12);
      camera.lookAt(0, 0, -10);
      const geometry = new THREE.BufferGeometry(),
        positions = new Float32Array((mobile ? 45 : 100) * 3);
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] = (Math.random() - 0.5) * 40;
        positions[i + 1] = (Math.random() - 0.5) * 20;
        positions[i + 2] = -Math.random() * 30;
      }
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );
      const material = new THREE.PointsMaterial({
        color: 0xee3b5c,
        size: 0.035,
        transparent: true,
        opacity: 0.5,
      });
      points = new THREE.Points(geometry, material);
      scene.add(points);
      resources.push(geometry, material);
      canvas.hidden = false;
      $("#site-atmosphere").appendChild(canvas);
      canvas.id = "site-atmosphere-canvas";
      resize();
    } catch {
      disposeScene();
      renderer = null;
    }
  }
  function wantsMotion() {
    return (
      mode === "main" &&
      !document.hidden &&
      !reduced.matches &&
      ((homeVisible && !homePaused) || heroVisible)
    );
  }
  function requestFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (mode !== "main" || document.hidden) return;
    if (now - lastFrame < 1000 / (mobile ? 24 : 30)) {
      requestFrame();
      return;
    }
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.2) : 0;
    lastFrame = now;
    engineBoost = Math.max(0, engineBoost - dt * 0.6);
    if (homeVisible && !homePaused && !reduced.matches) {
      homeTime += dt * (1 + engineBoost * 10);
      homeMotion.totalTime(homeTime, false);
      poster.style.transform = `translate3d(${homeView.x}%,0,0) scale(${homeView.scale})`;
    }
    if (points && heroVisible) {
      points.rotation.z += dt * 0.006;
      renderer.render(scene, camera);
    }
    if (wantsMotion()) requestFrame();
  }
  function startIntro(replay = false) {
    if (mode === "transition") return;
    clearTimeout(exitTimer);
    cancelAnimationFrame(frame);
    frame = 0;
    releaseVideo();
    disposeScene();
    canvas.hidden = true;
    returnFocus = replay ? document.activeElement : null;
    mode = "intro";
    if (!replay) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    ready = false;
    manualPause = false;
    autoPaused = false;
    intro.hidden = false;
    intro.style.opacity = "1";
    intro.dataset.mode = "video";
    intro.classList.remove("title-ready", "cinema-exiting", "video-failed");
    $("#cinema-title").setAttribute("aria-hidden", "true");
    enter.disabled = true;
    enter.tabIndex = -1;
    $("#cinema-black").style.opacity = "0";
    document
      .querySelectorAll(".cinema-ui")
      .forEach((n) => (n.style.opacity = "1"));
    $("#cinema-progress").style.transform = "scaleX(0)";
    $("#cinema-time").textContent = "0:00 / --:--";
    document.documentElement.classList.add("cinematic-active");
    document.body.classList.add("locked");
    inert(true);
    window.dispatchEvent(new Event("cinematic:start"));
    gate.hidden = false;
    start.focus({ preventScroll: true });
    if (reduced.matches) {
      notice.hidden = true;
      showEntrance(
        "Reduced-motion mode. Enter the website, or choose Play Video.",
      );
      showNotice(
        "Reduced motion: the introduction will not play automatically.",
        "PLAY VIDEO",
      );
      return;
    }
    notice.hidden = true;
    pause.disabled = true;
    $("#cinema-status").textContent =
      "Start Experience enables sound and requests fullscreen. Skip Intro is also available.";
  }
  function exitIntro() {
    if (mode !== "intro") return;
    mode = "transition";
    gate.hidden = true;
    if (!sensory.enabled) entrySoundReady = sensory.enableSound();
    releaseVideo();
    sensory.stopAmbient();
    intro.classList.add("cinema-exiting");
    const finish = () => {
      if (mode !== "transition") return;
      clearTimeout(exitTimer);
      gsap.killTweensOf(intro);
      intro.hidden = true;
      intro.classList.remove("cinema-exiting");
      document.documentElement.classList.remove("cinematic-active");
      document.body.classList.remove("locked");
      inert(false);
      mode = "main";
      if (!returnFocus)
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      setupBackground();
      lastFrame = 0;
      requestFrame();
      window.dispatchEvent(new Event("cinematic:exit"));
      // One greeting per page visit, after the film is released and home is visible.
      // Wait for gesture-enabled audio, including the immediate reduced-motion exit.
      if (!welcomeSpoken) {
        welcomeSpoken = true;
        Promise.resolve(entrySoundReady)
          .then(() => {
            if (mode === "main" && !document.hidden)
              sensory.speak("Welcome to THRYVONIX.");
          })
          .catch(() => {}); // Unsupported/blocked speech must never block entry.
      }
      (returnFocus?.isConnected
        ? returnFocus
        : document.querySelector("body > header .logo")
      )?.focus({ preventScroll: true });
    };
    if (reduced.matches) finish();
    else {
      gsap.to(intro, {
        opacity: 0,
        duration: 0.7,
        ease: "power2.inOut",
        onComplete: finish,
      });
      exitTimer = setTimeout(finish, 800);
    }
  }
  skip.addEventListener("click", exitIntro);
  enter.addEventListener("click", exitIntro);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-replay-cinema]")) startIntro(true);
  });
  intro.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      exitIntro();
    }
    if (e.key === "Tab") {
      const buttons = [
        ...intro.querySelectorAll("button:not([disabled])"),
      ].filter(
        (n) =>
          !n.hidden &&
          n.getClientRects().length &&
          getComputedStyle(n).visibility !== "hidden" &&
          (gate.hidden || gate.contains(n) || n === skip),
      );
      const first = buttons[0],
        last = buttons.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
  });
  posterPause.disabled = reduced.matches;
  posterPause.addEventListener("click", () => {
    homePaused = !homePaused;
    posterPause.setAttribute("aria-pressed", String(homePaused));
    posterPause.setAttribute(
      "aria-label",
      homePaused
        ? "Resume homepage image animation"
        : "Pause homepage image animation",
    );
    posterPause.textContent = homePaused ? "RESUME MOTION" : "PAUSE MOTION";
    lastFrame = 0;
    requestFrame();
  });
  addEventListener("car:rev", () => {
    engineBoost = 1;
    if (mode === "main") requestFrame();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        homeVisible = entries[0].isIntersecting;
        lastFrame = 0;
        if (mode === "main") requestFrame();
      },
      { threshold: 0.05 },
    ).observe($("#motion-poster"));
    new IntersectionObserver((entries) => {
      heroVisible = entries[0].isIntersecting;
      lastFrame = 0;
      if (mode === "main") requestFrame();
    }).observe($("#home"));
  } else {
    homeVisible = heroVisible = true;
  }
  addEventListener(
    "resize",
    () => {
      resize();
      lastFrame = 0;
      if (mode === "main") requestFrame();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (mode === "intro" && !video.paused) {
        autoPaused = true;
        clearMediaTimers();
        video.pause();
      }
    } else {
      lastFrame = 0;
      if (mode === "intro" && autoPaused && !manualPause) {
        autoPaused = false;
        if (ready) resumeVideo();
        else attemptPlayback(false);
      } else if (mode === "main") requestFrame();
    }
  });
  reduced.addEventListener?.("change", () => {
    posterPause.disabled = reduced.matches;
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (mode === "intro") {
        releaseVideo();
        notice.hidden = true;
        showEntrance(
          "Reduced-motion mode enabled. Enter the website or play the video manually.",
        );
        showNotice(
          "Automatic playback stopped for reduced motion.",
          "PLAY VIDEO",
        );
      }
    } else if (mode === "main") {
      setupBackground();
      lastFrame = 0;
      requestFrame();
    }
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    disposeScene();
    renderer = null;
  });
  addEventListener("pagehide", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    clearMediaTimers();
    if (mode === "intro" && !video.paused) {
      autoPaused = true;
      video.pause();
    }
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      lastFrame = 0;
      if (mode === "main") requestFrame();
      else if (autoPaused && !manualPause) {
        autoPaused = false;
        if (ready) resumeVideo();
        else attemptPlayback(false);
      }
    }
  });
  soundSync();
  // Every fresh navigation/reload begins with the entrance, not a storage flag.
  startIntro();
  clearTimeout(window.entryBootTimer);
  document.documentElement.classList.remove("entry-pending");
})();
