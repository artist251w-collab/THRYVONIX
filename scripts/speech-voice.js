// Browsers expose names/languages, not reliable voice gender metadata.
// Prefer a known male-labelled voice; never claim a fallback changes gender.
export function preferredVoice(voices, selection = "male") {
  if (selection === "default") return null;
  const explicit = voices.find((v) => v.voiceURI === selection);
  if (explicit) return explicit;
  const english = voices.filter((v) => /^en(?:-|$)/i.test(v.lang));
  return (
    english.find(
      (v) =>
        /\b(david|mark|daniel|james|alex|fred|rishi|ravi|aaron|arthur|guy|christopher|eric|roger|male)\b/i.test(
          v.name,
        ) && !/female/i.test(v.name),
    ) ||
    english.find((v) => v.default) ||
    english[0] ||
    voices[0] ||
    null
  );
}
export function initSpeechVoice() {
  let selection = "male";
  try {
    selection = localStorage.getItem("thryvonix-voice") || "male";
  } catch {}
  const select = document.querySelector("#speech-voice");
  const note = document.querySelector("#robot-voice-note");
  function voices() {
    try {
      return window.speechSynthesis?.getVoices?.() || [];
    } catch {
      return [];
    }
  }
  function update() {
    const available = voices();
    select.replaceChildren();
    for (const [value, text] of [
      ["male", "Male voice preferred"],
      ["default", "Device default"],
      ...available.map((v) => [v.voiceURI, `${v.name} (${v.lang})`]),
    ]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = text;
      select.append(option);
    }
    if (
      selection !== "male" &&
      selection !== "default" &&
      available.length > 0 &&
      !available.some((v) => v.voiceURI === selection)
    )
      selection = "male";
    select.value = selection;
    const chosen = preferredVoice(available, selection);
    note.textContent = chosen
      ? `Voice: ${chosen.name}. Gender/availability depend on your device; choose another installed voice here.`
      : "Your device has not listed voices yet. A male voice will be preferred when available; otherwise the device voice is used.";
    select.disabled = !window.speechSynthesis;
  }
  select.addEventListener("change", () => {
    selection = select.value;
    window.speechSynthesis?.cancel();
    try {
      localStorage.setItem("thryvonix-voice", selection);
    } catch {}
    update();
  });
  window.speechSynthesis?.addEventListener?.("voiceschanged", update);
  update();
  const helper = {
    apply(utterance) {
      const voice = preferredVoice(voices(), selection);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else utterance.lang = "en-IN";
      const volume =
        Number(document.querySelector("#effects-volume")?.value ?? 35) / 100;
      utterance.volume = Math.max(0, Math.min(1, volume));
      utterance.rate = 0.95;
      utterance.pitch = 1;
      return utterance;
    },
  };
  window.thryvonixSpeech = helper;
  return helper;
}
