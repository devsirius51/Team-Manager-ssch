const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface DeepSeekRequest {
  model: string;
  messages: ChatMessage[];
  max_tokens: number;
  temperature?: number;
}

export async function callDeepSeek(
  request: DeepSeekRequest,
  options?: { timeoutMs?: number },
): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not configured");
  }

  const timeoutMs = options?.timeoutMs ?? 90_000;
  const maxRetries = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(body || `DeepSeek request failed (${response.status})`);
      }

      const data = (await response.json()) as {
        choices?: {
          message?: { content?: string; reasoning_content?: string };
        }[];
      };

      return data.choices?.[0]?.message?.content?.trim()
        ?? data.choices?.[0]?.message?.reasoning_content?.trim()
        ?? "";
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const shouldRetry =
        attempt < maxRetries &&
        (message.includes("abort") ||
          message.includes("timeout") ||
          message.includes("ECONNRESET"));

      if (!shouldRetry) break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("DeepSeek request failed");
}
