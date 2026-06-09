// MERIDIAN AI — OpenRouter streaming adapter
const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const DEFAULT_MODEL = "openrouter/free";

export const MODEL_LABEL = "Auto Free Router";

// ── Streaming call ─────────────────────────────────────────────────────────
// onChunk(text) is called each time a new token arrives.
// onDone()      is called when the stream is complete.
export const callGeminiAPIStream = async (messages, systemPrompt = null, onChunk, onDone) => {
  if (!API_KEY) throw new Error("OpenRouter API key not configured.");

  const payloadMessages = buildPayload(messages, systemPrompt);

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages: payloadMessages,
      max_tokens: 4096,
      stream: true,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `API Error ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop(); // keep incomplete last line

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === "data: [DONE]") continue;
      if (!trimmed.startsWith("data: ")) continue;

      try {
        const json = JSON.parse(trimmed.slice(6));
        const delta = json?.choices?.[0]?.delta?.content;
        if (delta) onChunk(delta);
        if (json?.choices?.[0]?.finish_reason === "stop") {
          onDone?.();
          return;
        }
      } catch {
        // skip malformed chunks
      }
    }
  }

  onDone?.();
};

// ── Non-streaming fallback (used if streaming fails) ────────────────────────
export const callGeminiAPI = async (messages, systemPrompt = null) => {
  if (!API_KEY) throw new Error("OpenRouter API key not configured.");

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages: buildPayload(messages, systemPrompt),
      max_tokens: 4096,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "API Error");
  return data?.choices?.[0]?.message?.content || "No response";
};

// ── Shared payload builder ──────────────────────────────────────────────────
function buildPayload(messages, systemPrompt) {
  const payload = [];

  if (systemPrompt) {
    payload.push({ role: "system", content: systemPrompt });
  }

  if (typeof messages === "string") {
    payload.push({ role: "user", content: messages });
  } else if (Array.isArray(messages)) {
    for (const m of messages) {
      if (!m) continue;
      if (m.image) {
        payload.push({
          role: m.role,
          content: [
            { type: "text", text: m.text || m.content || "Analyze this image." },
            { type: "image_url", image_url: { url: m.image } },
          ],
        });
      } else {
        payload.push({ role: m.role, content: m.content || m.text || "" });
      }
    }
  }

  return payload;
}

export const MAX_TOKENS = 4096;
