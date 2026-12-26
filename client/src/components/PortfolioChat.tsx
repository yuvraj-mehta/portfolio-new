import { Panorama } from "./Planet";
import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Markdown from "react-markdown";
import { ArrowUp, ArrowUpRight, Maximize2, MessageSquareMore, Plus, Trash2, X } from "lucide-react";
import { usePortfolio } from "@/contexts/PortfolioContext";
import { clearChat, sendQuestion, usePortfolioChat } from "@/hooks/usePortfolioChat";
import "@/styles/chat.css";

const suggestions = [
  "What has Yuvraj built?",
  "Which projects demonstrate backend APIs?",
  "Which tools does he use?",
  "How can I reach him?",
];

const prompts = [
  ["BookHive", "Tell me about your BookHive project and tech stack"],
  ["Competitive programming", "What's your competitive programming journey and LeetCode rating?"],
  ["Robotics", "What robotics projects have you built at NIT Patna?"],
  ["MERN stack", "What's your experience with the MERN stack?"],
  ["Career interests", "What roles are you looking for and what domains interest you?"],
];

// Parse a reply once, without loading remote images or rendering raw HTML.
const Answer = memo(function Answer({ content, onClose }: { content: string; onClose?: () => void }) {
  return (
    <Markdown
      skipHtml
      disallowedElements={["img"]}
      components={{
        a({ href, children }) {
          if (href && /^\/[a-z]+(?:\/[a-z0-9-]+)?$/i.test(href)) {
            return <Link to={href} onClick={onClose}>{children}</Link>;
          }
          if (!href || !/^(https?:\/\/|mailto:|\/[^/\\])/i.test(href)) return <>{children}</>;
          return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
        },
      }}
    >
      {content}
    </Markdown>
  );
});

export default function PortfolioChat({ onClose }: { onClose?: () => void }) {
  const { portfolio } = usePortfolio();
  const { messages, pending } = usePortfolioChat();
  const lastReply = messages[messages.length-1];
  const focus = lastReply?.role==="assistant" && portfolio.projects.find(p=>lastReply.content.includes("/projects/"+p.id));
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = transcript.current;
    const latest = log?.lastElementChild;
    if (!latest) return;
    // Keep the start of a long answer, including its source note, in view.
    log.scrollTop = messages.length ? log.scrollHeight - latest.clientHeight - 64 : 0;
  }, [messages, pending]);

  useEffect(() => {
    if (onClose && window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, [onClose]);

  function submit(question: string) {
    const query = question.trim();
    if (pending || query.length < 3) return;
    setDraft("");
    input.current?.focus();
    void sendQuestion(query, portfolio);
  }

  function draftQuestion(prompt: string) {
    setDraft(prompt);
    input.current?.focus();
  }

  function startOver() {
    clearChat();
    setDraft("");
    input.current?.focus();
  }

  return (
    <>
    {!onClose && <aside className="chat-prompts" aria-label="Chat suggestions">
      <button type="button" onClick={startOver}><Plus size={17} aria-hidden /> New chat</button>
      <h2>Draft a question</h2>
      {prompts.map(([topic, prompt]) => (
        <button key={topic} type="button" onClick={() => draftQuestion(prompt)}>{prompt}</button>
      ))}
      <select aria-label="Draft a question" value="" onChange={e => draftQuestion(e.target.value)}>
        <option value="" disabled>Draft a question</option>
        {prompts.map(([topic, prompt]) => <option key={topic} value={prompt}>{topic}</option>)}
      </select>
    </aside>}
    <section className="portfolio-chat" aria-label="Conversation">
      <div className="chat-toolbar">
        <MessageSquareMore size={21} aria-hidden />
        {onClose ? <span aria-hidden>Portfolio chat</span> : <h1>Portfolio chat</h1>}
        {!onClose && <Panorama scene="eclipse" />}
        <button
          type="button"
          disabled={!messages.length && !draft}
          onClick={startOver}
          aria-label="Clear chat"
          title="Clear chat"
        >
          <Trash2 size={17} aria-hidden />
        </button>
        {onClose && (
          <>
            <Link to="/chat" onClick={onClose} aria-label="Open full chat" title="Open full chat">
              <Maximize2 size={17} aria-hidden />
            </Link>
            <button type="button" onClick={onClose} aria-label="Close chat" title="Close chat">
              <X size={19} aria-hidden />
            </button>
          </>
        )}
      </div>
      <div className="chat-thread" ref={transcript} role="log" aria-label="Chat history" tabIndex={0}>
        {!messages.length && (
          <div className="chat-welcome">
            <h2>Ask about Yuvraj</h2>
            <p>{import.meta.env.VITE_HOSTED_CHAT==="true" ? "Send a question or write your own." : "Answers use the portfolio saved on this device."}</p>
            {suggestions.map(question => (
              <button type="button" key={question} onClick={() => submit(question)}>
                {question}
                <ArrowUpRight size={16} aria-hidden />
              </button>
            ))}
          </div>
        )}
        {messages.map(({ role, content, note }, index) => (
          <div key={index} className={role === "user" ? "chat-question" : "chat-reply"}>
            <span className="sr-only">{role === "user" ? "You" : "Portfolio assistant"}</span>
            {note && <p className="chat-note">{note}</p>}
            {role === "user" ? content : <Answer content={content} onClose={onClose} />}
            {focus && index===messages.length-1 && <button type="button" className="text-link"
              onClick={()=>draftQuestion("What engineering decisions shaped "+focus.name+"?")}>
              Ask about {focus.name} decisions <ArrowUpRight size={15} aria-hidden/>
            </button>}
          </div>
        ))}
        {pending && <p className="chat-note">Looking through the portfolio…</p>}
      </div>
      <form className="chat-composer" onSubmit={event => {
        event.preventDefault();
        submit(draft);
      }}>
        <div>
          <textarea
            ref={input}
            rows={2}
            value={draft}
            placeholder="Ask a question…"
            aria-label="Ask a question"
            maxLength={500}
            minLength={3}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit(draft);
              }
            }}
          />
          <button type="submit" disabled={pending || draft.trim().length < 3} aria-label="Send message">
            <ArrowUp size={20} aria-hidden />
          </button>
        </div>
        <p>{draft.trim() && draft.trim().length < 3
          ? "Use at least 3 characters."
          : import.meta.env.VITE_HOSTED_CHAT === "true" ? "AI receives your question and recent messages." : "History stays here until you clear it."}</p>
        <p className="composer-help">{draft.length} / 500 · Enter to send · Shift+Enter for a new line</p>
      </form>
    </section>
    </>
  );
}
