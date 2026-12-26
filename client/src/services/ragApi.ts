import { getApiBaseUrl } from "./apiConfig";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export async function askPortfolio(
  query: string,
  history: ChatMessage[],
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(`${getApiBaseUrl()}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, history }),
    signal,
  });

  const result = await response.json();
  if (response.status === 429) {
    const { remainingTime, limit, timeWindow } = result.error?.details ?? {};
    const quota = limit && timeWindow ? `${limit} questions per ${timeWindow}. ` : "";
    throw new RangeError(quota + (remainingTime ? `Try again in ${remainingTime}.` : "Try again later."));
  }
  if (!response.ok || !result.success || typeof result.answer !== "string" || !result.answer.trim()) {
    throw new Error("The chat service could not answer.");
  }
  return result.answer;
}
