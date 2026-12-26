import { useSyncExternalStore } from "react";
import type { PortfolioData } from "@/data/types";
import { askPortfolio, type ChatMessage } from "@/services/ragApi";
import { portfolioAnswer } from "@/services/portfolioAnswers";

type Message = ChatMessage & { note?: string };
const storageKey = "portfolio_chat_messages";

function readMessages(): Message[] {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(saved)) {
      return saved.filter(m =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m.content === "string" && (!m.note || typeof m.note === "string")
      );
    }
  } catch {
    // Private browsing or invalid history. Start with an empty conversation.
  }
  return [];
}

// Keep the conversation (including an in-flight reply) when switching between
// the floating panel and /chat, even if browser storage is disabled.
let request: AbortController | undefined;
let state = { messages: readMessages(), pending: false };
const listeners = new Set<() => void>();

function update(messages: Message[], persist = true) {
  state = { messages, pending: Boolean(request) };
  if (persist) {
    try {
      if (messages.length) localStorage.setItem(storageKey, JSON.stringify(messages));
      else localStorage.removeItem(storageKey);
    } catch {
      // The in-memory conversation is still usable.
    }
  }
  listeners.forEach(notify => notify());
}

function reset(messages: Message[], persist: boolean) {
  request?.abort();
  request = undefined;
  update(messages, persist);
}

function syncHistory(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) reset(readMessages(), false);
}

window.addEventListener("storage", syncHistory);
if (import.meta.hot) {
  import.meta.hot.dispose(() => window.removeEventListener("storage", syncHistory));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function usePortfolioChat() {
  return useSyncExternalStore(subscribe, () => state);
}

export function clearChat() {
  reset([], true);
}

export async function sendQuestion(query: string, portfolio: PortfolioData) {
  if (request || query.length < 3 || query.length > 500) return;

  const history = state.messages.slice(-5).map(({ role, content }) => ({ role, content }));
  const messages: Message[] = [...state.messages, { role: "user", content: query }];
  // Keep questions on this device unless a hosted endpoint was explicitly enabled.
  if (import.meta.env.VITE_HOSTED_CHAT !== "true") {
    const previous = history.filter(m=>m.role==="user").map(m=>m.content);
    update([...messages, {role:"assistant",note:"From the saved portfolio",content:portfolioAnswer(query,portfolio,previous)}]);
    return;
  }
  const controller = new AbortController();
  request = controller;
  update(messages);
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  let reply: Message;
  try {
    const answer = await askPortfolio(query, history, controller.signal);
    reply = { role: "assistant", content: answer };
  } catch (error) {
    if (request !== controller) return;
    const note = error instanceof RangeError
      ? `Chat limit reached. ${error.message} Showing saved details.`
      : "AI chat is unavailable. Showing saved portfolio details.";
    reply = {
      role: "assistant",
      note,
      content: portfolioAnswer(query, portfolio, history.filter(message => message.role === "user").map(message => message.content)),
    };
  } finally {
    window.clearTimeout(timeout);
  }

  if (request === controller) {
    request = undefined;
    update([...messages, reply]);
  }
}
