// Shared transport for both chat UIs. The URL is public configuration, not a key.
export class AIServiceError extends Error {
  constructor(message, code = "ai_unavailable") {
    super(message);
    this.code = code;
  }
}
export function createAIClient(
  configuredURL,
  fetcher = globalThis.fetch.bind(globalThis),
) {
  let base = "";
  try {
    const url = new URL(String(configuredURL || "").trim());
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error("invalid");
    // Accept either a workers.dev base or its /api/assistant endpoint.
    base =
      url.origin +
      url.pathname.replace(/\/api\/assistant\/?$/, "").replace(/\/$/, "");
  } catch {}
  return {
    configured: Boolean(base),
    async status(signal) {
      if (!base) return { mode: "local" };
      const response = await fetcher(base + "/api/assistant/status", {
        signal,
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
      });
      if (!response.ok)
        throw new AIServiceError(
          "AI service unavailable. Use the local guide.",
        );
      const data = await response.json();
      return { mode: data.mode === "ai" ? "ai" : "local" };
    },
    async chat(messages, { signal, agent = "general" } = {}) {
      if (!base)
        throw new AIServiceError(
          "The AI Worker URL has not been set yet. The local guide is available.",
          "not_configured",
        );
      const recent = messages.slice(-6).map((m) => ({
        role: m.role,
        content: String(m.content).slice(0, 500),
      }));
      const response = await fetcher(base + "/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        redirect: "error",
        signal,
        body: JSON.stringify({ messages: recent, agent }),
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new AIServiceError(
          "AI returned an unreadable reply. Please try the local guide.",
        );
      }
      if (!response.ok)
        throw new AIServiceError(
          data.code === "free_limit_reached"
            ? "Our free AI allowance is resting for today. Please try after 00:00 UTC, or use the local guide."
            : "AI is unavailable right now. The local guide is still available.",
          data.code,
        );
      if (typeof data.reply !== "string" || !data.reply.trim())
        throw new AIServiceError(
          "AI returned an empty reply. Try the local guide.",
        );
      return data.reply.trim().slice(0, 500);
    },
  };
}
