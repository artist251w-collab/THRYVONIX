import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Original procedural geometry, not a captured person or a photoreal film asset.
// No microphone, speech engine, audio context, or network call starts here.
export function initRobot3D(audio) {
  const lab = document.querySelector("#companion-lab");
  const display = document.querySelector("#companion-display");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false,
    visible = true,
    speaking = false,
    suspended = false;
  let renderer, scene, camera, robot, head, jaw, leftArm, rightArm, core;
  let frame = 0,
    last = 0,
    time = 0,
    flash = 0,
    targetX = 0,
    targetY = 0;
  const pickables = [];
  const geometry = new Set(),
    materials = new Set(),
    environments = [];
  function mesh(g, m, parent, x = 0, y = 0, z = 0, zone) {
    geometry.add(g);
    materials.add(m);
    const n = new THREE.Mesh(g, m);
    n.position.set(x, y, z);
    parent.add(n);
    if (zone) {
      n.userData.zone = zone;
      pickables.push(n);
    }
    return n;
  }
  const metal = (color, roughness = 0.28, metalness = 0.8) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  function rounded(w, h, d, r = 0.08) {
    return new RoundedBoxGeometry(w, h, d, 3, r);
  }
  function lightWorld(s) {
    s.add(new THREE.HemisphereLight(0xb9d6ff, 0x1a0209, 2));
    for (const [color, intensity, x, y, z] of [
      [0xffffff, 65, 3, 5, 4],
      [0xff284c, 35, -4, 2, 2],
      [0x5bafff, 45, 2, 1, -3],
    ]) {
      const l = new THREE.PointLight(color, intensity, 25);
      l.position.set(x, y, z);
      s.add(l);
    }
  }
  function makeRenderer(canvas) {
    const r = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.3));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    return r;
  }
  function environment(r, s) {
    const pmrem = new THREE.PMREMGenerator(r),
      room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    s.environment = env.texture;
    environments.push(env);
    room.dispose();
    pmrem.dispose();
  }
  try {
    renderer = makeRenderer(document.querySelector("#robot-3d-canvas"));
    scene = new THREE.Scene();
    lightWorld(scene);
    environment(renderer, scene);
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(2.4, 0.7, 7.8);
    camera.lookAt(0, 0.05, 0);
    robot = new THREE.Group();
    scene.add(robot);
    const titanium = metal(0xc4cdd3, 0.25, 0.78),
      dark = metal(0x111620, 0.35, 0.75),
      chrome = metal(0x6a7e8d, 0.16, 0.95);
    const red = new THREE.MeshStandardMaterial({
      color: 0xff355a,
      emissive: 0xff123e,
      emissiveIntensity: 3,
      roughness: 0.2,
      metalness: 0.25,
    });
    const glass = metal(0x050b14, 0.13, 0.65);
    mesh(rounded(1.2, 1.15, 0.68, 0.16), titanium, robot, 0, 0.23, 0, "core");
    mesh(rounded(0.83, 0.65, 0.1, 0.09), dark, robot, 0, 0.27, 0.37, "core");
    core = mesh(
      new THREE.TorusGeometry(0.19, 0.035, 10, 32),
      red,
      robot,
      0,
      0.3,
      0.45,
      "core",
    );
    mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      chrome,
      robot,
      0,
      0.3,
      0.44,
      "core",
    );
    mesh(
      new THREE.CylinderGeometry(0.23, 0.26, 0.25, 20),
      dark,
      robot,
      0,
      0.98,
      0,
      "vision",
    );
    head = new THREE.Group();
    head.position.y = 1.45;
    robot.add(head);
    mesh(rounded(0.97, 0.75, 0.73, 0.17), titanium, head, 0, 0, 0, "vision");
    mesh(rounded(0.88, 0.3, 0.12, 0.08), glass, head, 0, 0.05, 0.39, "vision");
    for (const x of [-0.23, 0.23])
      mesh(rounded(0.2, 0.065, 0.04, 0.02), red, head, x, 0.06, 0.47, "vision");
    jaw = mesh(
      rounded(0.42, 0.055, 0.06, 0.02),
      red,
      head,
      0,
      -0.22,
      0.4,
      "vision",
    );
    for (const x of [-0.53, 0.53]) {
      const ear = mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.12, 24),
        chrome,
        head,
        x,
        0,
        0,
        "vision",
      );
      ear.rotation.z = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.82, 0.62, 0);
      robot.add(arm);
      mesh(new THREE.SphereGeometry(0.24, 20, 16), chrome, arm, 0, 0, 0, "arm");
      mesh(
        rounded(0.32, 0.6, 0.36),
        titanium,
        arm,
        side * 0.08,
        -0.43,
        0,
        "arm",
      );
      mesh(
        new THREE.SphereGeometry(0.17, 16, 12),
        dark,
        arm,
        side * 0.08,
        -0.83,
        0,
        "arm",
      );
      mesh(
        rounded(0.36, 0.63, 0.37),
        titanium,
        arm,
        side * 0.08,
        -1.2,
        0.04,
        "arm",
      );
      mesh(
        rounded(0.3, 0.25, 0.29),
        dark,
        arm,
        side * 0.08,
        -1.65,
        0.09,
        "arm",
      );
      for (let i = 0; i < 3; i++)
        mesh(
          rounded(0.06, 0.2, 0.09, 0.02),
          chrome,
          arm,
          side * 0.08 + (i - 1) * 0.095,
          -1.83,
          0.15,
          "arm",
        );
      if (side < 0) leftArm = arm;
      else rightArm = arm;
      mesh(
        new THREE.SphereGeometry(0.2, 16, 12),
        dark,
        robot,
        side * 0.32,
        -0.55,
        0,
        "core",
      );
      mesh(
        rounded(0.4, 0.65, 0.46),
        titanium,
        robot,
        side * 0.32,
        -0.94,
        0,
        "core",
      );
      mesh(
        new THREE.SphereGeometry(0.19, 16, 12),
        chrome,
        robot,
        side * 0.32,
        -1.37,
        0.03,
        "core",
      );
      mesh(
        rounded(0.34, 0.61, 0.38),
        titanium,
        robot,
        side * 0.32,
        -1.78,
        0.02,
        "core",
      );
      mesh(
        rounded(0.45, 0.2, 0.72),
        dark,
        robot,
        side * 0.32,
        -2.16,
        0.17,
        "core",
      );
    }
    mesh(rounded(0.82, 0.3, 0.55), dark, robot, 0, -0.51, 0, "core");
    const platform = mesh(
      new THREE.CylinderGeometry(1.6, 1.75, 0.12, 64),
      dark,
      scene,
      0,
      -2.34,
      0,
    );
    const ring = mesh(
      new THREE.TorusGeometry(1.57, 0.015, 8, 72),
      red,
      platform,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.07;
    lab.dataset.robotRenderer = "3d";
    document
      .querySelector("#companion-motion")
      .setAttribute("aria-label", "Pause robot animation");
    display.setAttribute(
      "aria-label",
      "Interactive 3D titanium robot. Touch vision, core or arm sensors. Use the conversation form below to talk.",
    );
    document
      .querySelector("#companion-photo")
      .setAttribute("aria-hidden", "true");
    document.querySelector(".companion-label").textContent =
      "LIVE 3D / TITANIUM COMPANION";
    document.querySelector("#robot-render-status").textContent =
      "Live 3D robot · original procedural model";
    renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lab.dataset.robotRenderer = "fallback";
      document.querySelector(".companion-topline span:last-child").textContent =
        "PHOTO FALLBACK";
      document.querySelector(".companion-label").textContent =
        "PHOTOGRAPH FALLBACK / TOUCH SENSORS";
      document.querySelector("#companion-photo").removeAttribute("aria-hidden");
      document.querySelector("#robot-render-status").textContent =
        "3D graphics interrupted. Photograph fallback; sensors and conversation still work.";
      renderer = null;
    });
  } catch {
    renderer?.dispose();
    renderer = null;
    lab.dataset.robotRenderer = "fallback";
    document.querySelector(".companion-topline span:last-child").textContent =
      "PHOTO FALLBACK";
    document.querySelector("#robot-render-status").textContent =
      "3D graphics unavailable. Photograph fallback; sensors and conversation still work.";
  }
  function resize() {
    if (renderer) {
      const r = display.getBoundingClientRect();
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      camera.aspect = r.width / Math.max(r.height, 1);
      camera.updateProjectionMatrix();
    }
    draw();
  }
  function allowed() {
    return (
      document.querySelector("#robot-slide").open &&
      document.querySelector("#companion-preview").open &&
      !document.hidden &&
      !suspended &&
      !document.documentElement.classList.contains("cinematic-active")
    );
  }
  function moving() {
    return allowed() && !reduced.matches && renderer && visible && !paused;
  }
  function draw() {
    if (!allowed()) return;
    if (renderer && visible) renderer.render(scene, camera);
  }
  function request() {
    if (!frame && moving()) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!moving()) return;
    if (now - last < 1000 / 24) {
      request();
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.08) : 0;
    last = now;
    time += dt;
    flash = Math.max(0, flash - dt);
    if (renderer && visible && !paused) {
      robot.position.y = Math.sin(time * 1.5) * 0.035;
      head.rotation.y += (targetX * 0.32 - head.rotation.y) * 0.09;
      head.rotation.x += (targetY * 0.16 - head.rotation.x) * 0.09;
      leftArm.rotation.z = -0.08 + Math.sin(time * 0.9) * 0.035;
      rightArm.rotation.z =
        flash > 0
          ? -0.7 - Math.sin(time * 8) * 0.12
          : 0.08 + Math.sin(time * 0.9) * 0.035;
      jaw.scale.y = speaking ? 1 + Math.abs(Math.sin(time * 16)) * 3 : 1;
      core.material.emissiveIntensity =
        flash > 0 ? 5 : 2 + Math.sin(time * 2) * 0.4;
      lab.dataset.speaking = String(speaking);
    }
    draw();
    request();
  }
  display.addEventListener("pointermove", (e) => {
    const r = display.getBoundingClientRect();
    targetX = ((e.clientX - r.left) / r.width) * 2 - 1;
    targetY = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  display.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
  });
  function pauseOnTouch() {
    paused = true;
    const button = document.querySelector("#companion-motion");
    button.setAttribute("aria-pressed", "true");
    button.textContent = "RESUME ROBOT";
    button.setAttribute("aria-label", "Resume companion animation");
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    document.querySelector("#companion-sensor-status").textContent =
      "Robot motion paused. You can keep talking; use Resume Robot to move again.";
  }
  const raycaster = new THREE.Raycaster();
  document.querySelector("#robot-3d-canvas").addEventListener("click", (e) => {
    pauseOnTouch();
    if (!renderer) return;
    const r = display.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    const hit = raycaster.intersectObjects(pickables)[0];
    if (hit)
      lab
        .querySelector(`[data-companion-zone="${hit.object.userData.zone}"]`)
        ?.click();
  });
  lab.querySelectorAll("[data-companion-zone]").forEach((b) =>
    b.addEventListener("click", () => {
      pauseOnTouch();
      flash = 2.6;
      audio.sensor(b.dataset.companionZone);
      document.querySelector("#companion-sensor-status").textContent =
        b.textContent + " sensor activated.";
      draw();
      request();
    }),
  );
  document.querySelector("#companion-motion").addEventListener("click", () => {
    paused = !paused;
    const button = document.querySelector("#companion-motion");
    button.setAttribute("aria-pressed", String(paused));
    button.textContent = paused ? "RESUME ROBOT" : "PAUSE ROBOT";
    button.setAttribute(
      "aria-label",
      paused ? "Resume companion animation" : "Pause companion animation",
    );
    last = 0;
    request();
  });
  if ("IntersectionObserver" in window)
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      last = 0;
      draw();
      request();
    }).observe(display);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(display);
  addEventListener("resize", resize, { passive: true });
  addEventListener("cinematic:start", () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  addEventListener("cinematic:exit", () => {
    last = 0;
    resize();
    request();
  });
  addEventListener("robot:speech", (e) => {
    speaking = e.detail.speaking;
    lab.dataset.speaking = String(speaking);
    if (!speaking && jaw) {
      jaw.scale.y = 1;
      draw();
    }
    request();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      last = 0;
      draw();
      request();
    }
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (jaw) jaw.scale.y = 1;
      draw();
    } else request();
  });
  addEventListener("pagehide", () => {
    suspended = true;
    cancelAnimationFrame(frame);
    frame = 0;
  });
  addEventListener("pageshow", () => {
    suspended = false;
    last = 0;
    draw();
    request();
  });
  document.querySelector("#companion-motion").disabled = reduced.matches;
  reduced.addEventListener("change", () => {
    document.querySelector("#companion-motion").disabled = reduced.matches;
  });
  addEventListener("robot:panel-open", () => {
    last = 0;
    resize();
    request();
  });
  addEventListener("robot:panel-close", () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  resize();
  request();
}

export function initRobotConversation(audio) {
  const form = document.querySelector("#robot-talk-form"),
    input = document.querySelector("#robot-question"),
    log = document.querySelector("#robot-dialogue"),
    status = document.querySelector("#robot-talk-status"),
    mic = document.querySelector("#robot-listen"),
    voice = document.querySelector("#robot-talk-voice");
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition,
    listening = false,
    turn = 0,
    listenTimer;
  const dialog = document.querySelector("#robot-slide");
  const aiButton = document.querySelector("#robot-ai-connect");
  const aiStatus = document.querySelector("#robot-ai-status");
  const badge = document.querySelector("#robot-mode-badge");
  let initialized = false,
    opener,
    aiMode = false,
    busy = false,
    history = [],
    pending,
    availability,
    requestVersion = 0,
    selectedAgent = "general";
  function updateMode(note = "") {
    badge.textContent = aiMode ? "AI CONNECTED" : "LOCAL GUIDE";
    aiButton.textContent = aiMode ? "USE LOCAL GUIDE" : "CONNECT AI";
    aiButton.setAttribute("aria-pressed", String(aiMode));
    aiStatus.textContent =
      note ||
      (aiMode
        ? "AI mode: messages are sent to the configured provider."
        : "Local mode: portfolio questions only. General AI is not connected.");
  }
  function setBusy(value) {
    busy = value;
    form.querySelector('[type="submit"]').disabled = value;
    document
      .querySelectorAll("[data-robot-prompt]")
      .forEach((b) => (b.disabled = value));
    mic.disabled = value || !Recognition || !isSecureContext;
    form.setAttribute("aria-busy", String(value));
  }
  function cancelPending() {
    requestVersion++;
    pending?.abort();
    pending = null;
    setBusy(false);
  }
  async function checkService(connect = false) {
    availability?.abort();
    const controller = new AbortController();
    availability = controller;
    const timer = setTimeout(() => controller.abort(), 6000);
    aiButton.disabled = true;
    try {
      const data = await window.thryvonixAI.status(controller.signal);
      if (!dialog.open || availability !== controller) return;
      if (data.mode === "ai") {
        if (connect) {
          aiMode = true;
          history = [];
        }
        updateMode(
          aiMode
            ? "AI connected. You can ask general questions. Messages go to the configured provider."
            : "AI service available. Choose Connect AI to send questions to it.",
        );
      } else {
        aiMode = false;
        updateMode(
          "AI service is not configured: deploy the Cloudflare Worker and set AI_API_URL in index.html. Local portfolio answers and browser voice still work.",
        );
      }
    } catch {
      if (!dialog.open || availability !== controller) return;
      aiMode = false;
      updateMode(
        "AI service unavailable. The local portfolio guide still works.",
      );
    } finally {
      clearTimeout(timer);
      if (availability === controller) {
        availability = null;
        aiButton.disabled = false;
      }
    }
  }
  aiButton.addEventListener("click", () => {
    cancelPending();
    audio.stopSpeech();
    if (aiMode) {
      aiMode = false;
      history = [];
      updateMode();
    } else checkService(true);
  });
  const agents = {
    general: "Atlas answers general questions.",
    code: "Forge helps with code and debugging.",
    study: "Sage explains study topics and math.",
    creative: "Muse helps with writing and ideas.",
    portfolio: "Orbit explains THRYVONIX and Anuj’s work.",
  };
  document.querySelectorAll("[data-ai-agent]").forEach((button) =>
    button.addEventListener("click", () => {
      cancelPending();
      audio.stopSpeech();
      stopListening();
      history = [];
      selectedAgent = button.dataset.aiAgent;
      document
        .querySelectorAll("[data-ai-agent]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      document.querySelector("#agent-description").textContent =
        agents[selectedAgent] + " Five modes share one model and allowance.";
      status.textContent =
        "Assistant changed. Conversation context reset; visible messages remain until cleared.";
    }),
  );
  const append = (role, text) => {
    const p = document.createElement("p"),
      b = document.createElement("strong");
    b.textContent = role + ": ";
    p.append(b, document.createTextNode(text));
    log.append(p);
    while (log.children.length > 8) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  };
  function localAnswer(question) {
    let response =
      "I am the local portfolio guide, not a general-purpose AI. Ask about Anuj, his skills, projects, games or contact details.";
    dispatchEvent(
      new CustomEvent("robot:question", {
        detail: {
          question,
          respond: (text) => {
            if (typeof text === "string") response = text.slice(0, 4000);
          },
        },
      }),
    );
    return response;
  }
  async function reply(question) {
    question = question.trim().slice(0, 500);
    if (!question || !dialog.open) return;
    if (busy) {
      status.textContent = "Please wait for the current reply, or press Stop.";
      return;
    }
    append("You", question);
    input.value = "";
    audio.stopSpeech();
    setBusy(true);
    const version = ++requestVersion;
    let response,
      role = aiMode ? "AI companion" : "Local guide";
    try {
      if (aiMode) {
        status.textContent = "AI is thinking…";
        const controller = new AbortController();
        pending = controller;
        const timer = setTimeout(() => controller.abort(), 28000);
        const messages = [
          ...history,
          { role: "user", content: question },
        ].slice(-6);
        if (messages[0]?.role === "assistant") messages.shift();
        try {
          response = await window.thryvonixAI.chat(messages, {
            signal: controller.signal,
            agent: selectedAgent,
          });
          if (version !== requestVersion || !dialog.open) return;
          history = [
            ...messages,
            { role: "assistant", content: response.slice(0, 500) },
          ].slice(-6);
        } finally {
          clearTimeout(timer);
        }
      } else response = localAnswer(question);
    } catch (error) {
      if (version !== requestVersion || !dialog.open) return;
      aiMode = false;
      history = [];
      updateMode(
        error.code === "free_limit_reached"
          ? error.message
          : "AI could not answer. Switched to the local portfolio guide.",
      );
      role = "Local guide";
      response =
        (error.code === "free_limit_reached"
          ? error.message
          : "The AI service is unavailable right now. Here is a local portfolio response instead:") +
        "\n\n" +
        localAnswer(question);
    } finally {
      if (version === requestVersion) {
        pending = null;
        setBusy(false);
      }
    }
    if (version !== requestVersion || !dialog.open) return;
    append(role, response);
    audio.speak(response);
    status.textContent = audio.voiceEnabled
      ? "Reply ready. Voice playback depends on your browser."
      : "Reply ready. Sound may be blocked by your browser; check the volume or restart the experience.";
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    stopListening();
    reply(input.value);
  });
  document
    .querySelectorAll("[data-robot-prompt]")
    .forEach((b) =>
      b.addEventListener("click", () => reply(b.dataset.robotPrompt)),
    );
  const testVoice = document.querySelector("#robot-test-voice");
  testVoice.disabled = !(
    window.speechSynthesis && window.SpeechSynthesisUtterance
  );
  testVoice.addEventListener("click", async () => {
    await audio.enableVoice();
    audio.stopSpeech();
    audio.speak("Welcome to THRYVONIX. Your browser voice is ready.");
    status.textContent =
      audio.volume === 0
        ? "Volume is zero. Increase Voice & sound volume, then tap Test Voice again."
        : "Voice test requested. If silent, check device media volume and browser sound permissions. No AI connection is needed.";
  });
  voice.disabled = !(window.speechSynthesis && window.SpeechSynthesisUtterance);
  voice.addEventListener("click", async () => {
    if (audio.voiceEnabled) {
      document.querySelector("#robot-voice").click();
      voice.textContent = "ENABLE ROBOT VOICE";
      voice.setAttribute("aria-pressed", "false");
      status.textContent =
        "Robot voice off. Text conversation remains available.";
      return;
    }
    await audio.enableVoice();
    voice.textContent = audio.voiceEnabled
      ? "ROBOT VOICE ON"
      : "ENABLE ROBOT VOICE";
    voice.setAttribute("aria-pressed", String(audio.voiceEnabled));
    status.textContent = audio.voiceEnabled
      ? "Voice enabled. Ask a question or touch a sensor."
      : "Audio is unavailable. You can still type to the robot.";
  });
  addEventListener("sensory:change", () => {
    const on = audio.voiceEnabled;
    voice.textContent = on ? "ROBOT VOICE ON" : "ENABLE ROBOT VOICE";
    voice.setAttribute("aria-pressed", String(on));
  });
  function stopListening() {
    turn++;
    clearTimeout(listenTimer);
    if (recognition) {
      recognition.abort();
      recognition = null;
    }
    listening = false;
    mic.textContent = "USE MICROPHONE";
    mic.setAttribute("aria-pressed", "false");
  }
  mic.disabled = !Recognition || !isSecureContext;
  if (mic.disabled)
    document.querySelector("#robot-mic-note").textContent =
      "Microphone input is unavailable here. Type a message instead. Local-mode text stays in this page. In AI mode messages are sent to the configured provider. Do not share sensitive information.";
  mic.addEventListener("click", () => {
    if (listening) {
      stopListening();
      status.textContent = "Microphone stopped.";
      return;
    }
    audio.stopSpeech();
    const id = ++turn;
    try {
      recognition = new Recognition();
      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      listening = true;
      recognition.onstart = () => {
        if (id !== turn) return;
        status.textContent = "Listening for one question…";
        mic.textContent = "STOP LISTENING";
        mic.setAttribute("aria-pressed", "true");
      };
      recognition.onresult = (e) => {
        if (id !== turn) return;
        const text = e.results[0]?.[0]?.transcript;
        stopListening();
        if (text) reply(text);
      };
      recognition.onerror = (e) => {
        if (id !== turn) return;
        stopListening();
        status.textContent =
          e.error === "not-allowed"
            ? "Microphone permission denied. Please type instead."
            : "Voice recognition unavailable or no speech detected. Please type or try again.";
      };
      recognition.onend = () => {
        if (id !== turn) return;
        stopListening();
        status.textContent = "Microphone stopped. You can type or try again.";
      };
      recognition.start();
      listenTimer = setTimeout(() => {
        if (id !== turn) return;
        stopListening();
        status.textContent =
          "Listening timed out. Type a question or tap the microphone to try again.";
      }, 20000);
    } catch {
      stopListening();
      status.textContent =
        "Could not start microphone input. Please type instead.";
    }
  });
  document
    .querySelector("#robot-stop-talking")
    .addEventListener("click", () => {
      stopListening();
      cancelPending();
      audio.stopSpeech();
      status.textContent = "Speech, microphone and pending reply stopped.";
    });
  document.querySelectorAll("[data-open-robot-slide]").forEach((button) =>
    button.addEventListener("click", () => {
      if (dialog.open) return;
      opener = button;
      dialog.showModal();
      document.body.classList.add("robot-slide-open");
      document
        .querySelectorAll("[data-open-robot-slide]")
        .forEach((b) => b.setAttribute("aria-expanded", "true"));
      if (!initialized && document.querySelector("#companion-preview").open) {
        initRobot3D(audio);
        initialized = true;
      }
      dispatchEvent(new Event("robot:panel-open"));
      checkService();
    }),
  );
  document
    .querySelector("#companion-preview")
    .addEventListener("toggle", (e) => {
      if (e.target.open && dialog.open) {
        if (!initialized) {
          initRobot3D(audio);
          initialized = true;
        }
        dispatchEvent(new Event("robot:panel-open"));
      } else dispatchEvent(new Event("robot:panel-close"));
    });
  document
    .querySelector("#robot-slide-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    stopListening();
    cancelPending();
    availability?.abort();
    availability = null;
    aiButton.disabled = false;
    audio.stopSpeech();
    document.body.classList.remove("robot-slide-open");
    document
      .querySelectorAll("[data-open-robot-slide]")
      .forEach((b) => b.setAttribute("aria-expanded", "false"));
    dispatchEvent(new Event("robot:panel-close"));
    opener?.focus({ preventScroll: true });
  });
  document.querySelector("#robot-clear-chat").addEventListener("click", () => {
    cancelPending();
    stopListening();
    audio.stopSpeech();
    history = [];
    log.replaceChildren();
    append("Robot", "Conversation cleared. What would you like to ask?");
    status.textContent =
      "On-page conversation cleared. This does not delete any provider-held records.";
  });
  addEventListener("cinematic:start", () => {
    if (dialog.open) dialog.close();
  });
  addEventListener("sensory:mute", stopListening);
  addEventListener("cinematic:start", stopListening);
  addEventListener("pagehide", stopListening);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopListening();
      cancelPending();
    }
  });
}
