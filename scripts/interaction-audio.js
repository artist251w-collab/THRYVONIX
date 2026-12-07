/* Local, opt-in sound design. These are synthesized effects, not recordings.
   No AudioContext, microphone, or speech request is created on page load. */
export function initInteractionAudio() {
  const $ = (s) => document.querySelector(s);
  const toggles = [...document.querySelectorAll("[data-audio-toggle]")];
  const panel = $("#sound-panel"),
    settings = $("#sound-settings"),
    feedback = $("#audio-feedback");
  const slider = $("#effects-volume"),
    voiceButton = $("#robot-voice");
  let context,
    master,
    compressor,
    enabled = false,
    voice = false,
    speechEnabled = false,
    volume = 0.35,
    version = 0,
    lastTap = -1000,
    lastRev = -2000,
    ambient = [],
    ownSpeech = null;
  const active = new Set();
  try {
    const saved = localStorage.getItem("ap-effects-volume");
    if (saved !== null && Number.isFinite(Number(saved)))
      volume = Math.max(0, Math.min(1, Number(saved)));
  } catch {}
  slider.value = String(Math.round(volume * 100));
  $("#effects-volume-value").textContent = Math.round(volume * 100) + "%";
  const sayStatus = (text) => {
    feedback.textContent = text;
  };
  function update() {
    document.documentElement.dataset.effectsSound = enabled ? "on" : "off";
    for (const b of toggles) {
      b.setAttribute("aria-pressed", String(enabled));
      b.setAttribute(
        "aria-label",
        enabled ? "Mute website sound effects" : "Enable website sound effects",
      );
      const label = b.querySelector("[data-sound-label]");
      if (label) label.textContent = enabled ? "SOUND ON" : "SOUND OFF";
      else b.textContent = enabled ? "SOUND ON" : "SOUND OFF";
    }
    window.dispatchEvent(
      new CustomEvent("sensory:change", { detail: { enabled, volume } }),
    );
    voiceButton.setAttribute("aria-pressed", String(voice));
    voiceButton.textContent = voice ? "ROBOT VOICE: ON" : "ROBOT VOICE: OFF";
  }
  function ensureContext() {
    if (context) return;
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain();
    master.gain.value = 0;
    compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 12;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.15;
    master.connect(compressor);
    compressor.connect(context.destination);
  }
  function track(node) {
    active.add(node);
    node.addEventListener?.(
      "ended",
      () => {
        active.delete(node);
        try {
          node.disconnect();
        } catch {}
      },
      { once: true },
    );
    return node;
  }
  function stopNodes(nodes) {
    for (const n of nodes) {
      try {
        n.stop();
        n.disconnect();
      } catch {}
      active.delete(n);
    }
  }
  function stopAmbient() {
    stopNodes(ambient);
    ambient = [];
  }
  function stopSpeech() {
    if (ownSpeech && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      ownSpeech = null;
      window.dispatchEvent(
        new CustomEvent("robot:speech", { detail: { speaking: false } }),
      );
    }
  }
  function stopAll() {
    stopNodes([...active]);
    stopAmbient();
    stopSpeech();
  }
  function canPlay() {
    return (
      enabled && context?.state === "running" && !document.hidden && volume > 0
    );
  }
  function tone(
    frequency,
    duration = 0.08,
    type = "sine",
    gain = 0.08,
    when = 0,
    endFrequency = frequency,
  ) {
    if (!canPlay()) return;
    const now = context.currentTime + when,
      o = track(context.createOscillator()),
      g = context.createGain();
    o.type = type;
    o.frequency.setValueAtTime(frequency, now);
    o.frequency.exponentialRampToValueAtTime(
      Math.max(12, endFrequency),
      now + duration,
    );
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    o.connect(g);
    g.connect(master);
    o.start(now);
    o.stop(now + duration + 0.02);
    o.addEventListener("ended", () => g.disconnect(), { once: true });
  }
  function tap() {
    if (performance.now() - lastTap < 85) return;
    lastTap = performance.now();
    tone(840, 0.055, "sine", 0.075, 0, 520);
  }
  function sensor(kind) {
    if (!canPlay()) return false;
    if (kind === "arm") {
      tone(140, 0.3, "triangle", 0.09, 0, 450);
      tone(1500, 0.18, "sine", 0.025, 0.05, 650);
    } else if (kind === "vision") {
      [740, 1110, 1480].forEach((f, i) =>
        tone(f, 0.12, "sine", 0.065, i * 0.085),
      );
    } else {
      tone(240, 0.19, "triangle", 0.085);
      tone(480, 0.2, "sine", 0.07, 0.16);
    }
    return true;
  }
  function rev() {
    if (!canPlay()) return false;
    if (performance.now() - lastRev < 1600) return false;
    lastRev = performance.now();
    const now = context.currentTime,
      duration = 1.65;
    // Engine-like combustion harmonics and filtered exhaust noise, not a real engine recording.
    for (const multiplier of [1, 2, 3]) {
      const o = track(context.createOscillator()),
        g = context.createGain(),
        filter = context.createBiquadFilter();
      o.type = multiplier === 1 ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(36 * multiplier, now);
      o.frequency.exponentialRampToValueAtTime(135 * multiplier, now + 0.55);
      o.frequency.exponentialRampToValueAtTime(44 * multiplier, now + duration);
      filter.type = "lowpass";
      filter.frequency.value = 550;
      filter.Q.value = 0.7;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.065 / multiplier, now + 0.09);
      g.gain.setValueAtTime(0.055 / multiplier, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      o.connect(filter);
      filter.connect(g);
      g.connect(master);
      o.start(now);
      o.stop(now + duration + 0.03);
      o.addEventListener(
        "ended",
        () => {
          g.disconnect();
          filter.disconnect();
        },
        { once: true },
      );
    }
    const buffer = context.createBuffer(
        1,
        Math.ceil(context.sampleRate * duration),
        context.sampleRate,
      ),
      data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = (brown + Math.random() * 0.04 - 0.02) / 1.02;
      data[i] = brown * 3;
    }
    const noise = track(context.createBufferSource()),
      filter = context.createBiquadFilter(),
      g = context.createGain();
    noise.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.linearRampToValueAtTime(900, now + 0.5);
    filter.frequency.linearRampToValueAtTime(150, now + duration);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(g);
    g.connect(master);
    noise.start();
    noise.stop(now + duration);
    noise.addEventListener(
      "ended",
      () => {
        g.disconnect();
        filter.disconnect();
      },
      { once: true },
    );
    sayStatus("Synthesized engine effect. Tap again after it finishes.");
    return true;
  }
  function startAmbient() {
    if (!canPlay() || ambient.length) return;
    for (const f of [48, 72]) {
      const o = track(context.createOscillator()),
        g = context.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.value = 0.015;
      o.connect(g);
      g.connect(master);
      o.start();
      o.addEventListener("ended", () => g.disconnect(), { once: true });
      ambient.push(o);
    }
  }
  function speak(text) {
    if (
      !voice ||
      !speechEnabled ||
      document.hidden ||
      volume <= 0 ||
      !window.speechSynthesis ||
      !window.SpeechSynthesisUtterance
    )
      return;
    stopSpeech();
    const u = new SpeechSynthesisUtterance(text);
    window.thryvonixSpeech?.apply(u);
    u.volume = volume;
    ownSpeech = u;
    u.onstart = () =>
      window.dispatchEvent(
        new CustomEvent("robot:speech", { detail: { speaking: true } }),
      );
    u.onend = u.onerror = () => {
      if (ownSpeech === u) {
        ownSpeech = null;
        window.dispatchEvent(
          new CustomEvent("robot:speech", { detail: { speaking: false } }),
        );
      }
    };
    try {
      speechSynthesis.resume?.();
      speechSynthesis.speak(u);
    } catch {
      ownSpeech = null;
      sayStatus(
        "Voice playback is unavailable. Try Test Voice or type instead.",
      );
    }
  }
  async function setEnabled(next) {
    const current = ++version;
    enabled = next;
    speechEnabled = next;
    update();
    if (!next) {
      stopAll();
      window.dispatchEvent(new Event("sensory:mute"));
      if (context) {
        master.gain.setTargetAtTime(0, context.currentTime, 0.01);
        context.suspend().catch(() => {});
      }
      sayStatus("All sensory effects and robot voice muted.");
      return;
    }
    try {
      ensureContext();
      await context.resume();
      if (current !== version) return;
      master.gain.setTargetAtTime(volume, context.currentTime, 0.02);
      tap();
      sayStatus("Sound enabled. Tap sensors, the car image, or page controls.");
      if (
        document.documentElement.classList.contains("cinematic-active") &&
        document.querySelector("#intro").dataset.mode !== "video" &&
        $("#cinema-pause").getAttribute("aria-pressed") !== "true"
      )
        startAmbient();
    } catch {
      enabled = false;
      update();
      sayStatus(
        "Sound is unavailable in this browser. The website still works.",
      );
    }
  }
  toggles.forEach((b) =>
    b.addEventListener("click", () => setEnabled(!enabled)),
  );
  slider.addEventListener("input", () => {
    volume = Math.max(0, Math.min(1, Number(slider.value) / 100));
    $("#effects-volume-value").textContent = Math.round(volume * 100) + "%";
    if (master && enabled)
      master.gain.setTargetAtTime(volume, context.currentTime, 0.02);
    if (volume === 0) stopSpeech();
    window.dispatchEvent(
      new CustomEvent("sensory:change", { detail: { enabled, volume } }),
    );
    try {
      localStorage.setItem("ap-effects-volume", String(volume));
    } catch {}
  });
  voiceButton.disabled = !(
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
  );
  voiceButton.addEventListener("click", () => {
    voice = !voice;
    if (!voice) stopSpeech();
    update();
    sayStatus(
      voice
        ? "Robot voice enabled. Enable sound, then activate a robot sensor."
        : "Robot voice disabled.",
    );
  });
  function panelOpen(open) {
    panel.hidden = !open;
    settings.setAttribute("aria-expanded", String(open));
    if (open) $("#sound-panel-close").focus();
  }
  settings.addEventListener("click", () => panelOpen(panel.hidden));
  $("#sound-panel-close").addEventListener("click", () => {
    panelOpen(false);
    settings.focus();
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      panelOpen(false);
      settings.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!panel.hidden && !e.target.closest("#sensory-console"))
      panelOpen(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAll();
  });
  addEventListener("pagehide", stopAll);
  addEventListener("cinematic:start", stopAll);
  addEventListener("arcade:audio-toggle", (e) => {
    if (e.detail?.enabled && !enabled) setEnabled(true);
  });
  addEventListener("arcade:sound", () => tone(640, 0.22, "sine", 0.08, 0, 960));
  update();
  return {
    tap,
    sensor,
    rev,
    speak,
    stopSpeech,
    enableSound() {
      voice = Boolean(
        window.speechSynthesis && window.SpeechSynthesisUtterance,
      );
      return setEnabled(true);
    },
    async enableVoice() {
      if (!(
        "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
      ))
        return false;
      voice = true;
      await setEnabled(true);
      return enabled;
    },
    startAmbient,
    stopAmbient,
    get enabled() {
      return enabled;
    },
    get volume() {
      return volume;
    },
    get voiceEnabled() {
      return voice && speechEnabled;
    },
    status: sayStatus,
  };
}
