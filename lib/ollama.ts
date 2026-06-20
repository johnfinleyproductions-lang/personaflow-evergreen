// Null-safe Ollama client. Every function swallows ALL errors and returns null
// on any failure, so the demo works perfectly with Ollama OFF (its normal
// state). Callers MUST treat null as "use the deterministic fallback".

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3.2:3b";

async function withTimeout<T>(
  ms: number,
  fn: (signal: AbortSignal) => Promise<T>
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fn(controller.signal);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Detect a usable chat model. Returns the configured model name if present in
 * the tag list, else the first available model, else null. 1.5s hard timeout.
 */
export async function detectModel(): Promise<string | null> {
  return withTimeout(1500, async (signal) => {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: { name?: string }[] };
    const names = (data.models ?? [])
      .map((m) => m.name)
      .filter((n): n is string => Boolean(n));
    if (names.length === 0) return null;
    const exact = names.find(
      (n) => n === OLLAMA_MODEL || n.startsWith(OLLAMA_MODEL.split(":")[0])
    );
    return exact ?? names[0];
  });
}

/**
 * Run a single-turn chat completion. Returns the model text, or null on any
 * failure (unreachable, timeout, bad JSON). 20s hard timeout.
 */
export async function chat(
  prompt: string,
  model?: string
): Promise<string | null> {
  const useModel = model ?? OLLAMA_MODEL;
  return withTimeout(20000, async (signal) => {
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: useModel,
        prompt,
        stream: false,
        options: { temperature: 0.4 },
      }),
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { response?: string };
    const text = (data.response ?? "").trim();
    return text.length > 0 ? text : null;
  });
}
