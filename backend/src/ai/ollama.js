const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const DEFAULT_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 60000);

/**
 * Send a prompt to the local Ollama chat API and return the assistant's text response.
 *
 * @param {string} prompt - User prompt to send to the model.
 * @param {boolean} [asJson=false] - Request JSON-formatted output from Ollama.
 * @param {{ timeoutMs?: number, model?: string, baseUrl?: string }} [options]
 * @returns {Promise<string>}
 */
async function ask(prompt, asJson = false, options = {}) {
  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("Ollama prompt must be a non-empty string");
  }

  const baseUrl = (options.baseUrl || OLLAMA_URL).replace(/\/+$/, "");
  const model = options.model || MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let res;
  try {
    res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        stream: false,
        ...(asJson ? { format: "json" } : {}),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const timedOut = err.name === "TimeoutError" || err.name === "AbortError";
    const error = new Error(
      timedOut
        ? `Ollama request timed out after ${timeoutMs}ms`
        : `Ollama service unreachable at ${baseUrl}: ${err.message}`,
    );
    error.status = timedOut ? 504 : 503;
    error.cause = err;
    throw error;
  }

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    const error = new Error(
      `Ollama returned HTTP ${res.status}${bodyText ? `: ${bodyText}` : ""}`,
    );
    error.status = 502;
    throw error;
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    const error = new Error("Ollama returned invalid JSON");
    error.status = 502;
    error.cause = err;
    throw error;
  }

  const content = data?.message?.content;
  if (typeof content !== "string") {
    const error = new Error("Ollama response missing message.content");
    error.status = 502;
    throw error;
  }

  return content;
}

module.exports = { ask, OLLAMA_URL, MODEL };
