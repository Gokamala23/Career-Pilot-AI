"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };
const suggestions = ["Which applications have I not heard back from?", "Help me prepare for my next interview.", "What should I prioritize this week?", "Which tasks are coming up?"];

export function WorkspaceAssistant({ workspaceId }: { workspaceId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, pending]);

  async function send(value: string) {
    const content = value.trim();
    if (!content || pending) return;
    setError(""); setPending(true);
    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setInput("");
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/assistant`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: nextMessages }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The assistant is unavailable.");
      setMessages([...nextMessages, { role: "assistant", content: data.response }]);
    } catch (reason) {
      setInput(content);
      setError(reason instanceof Error ? reason.message : "The assistant is unavailable. Please try again.");
    } finally { setPending(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void send(input); }
  return <section className="panel workspace-assistant" aria-label="Workspace assistant"><header className="assistant-header"><span className="assistant-mark">✦</span><div><b>CareerPilot Assistant</b><small>Uses current, authorized workspace records</small></div></header><div className="assistant-messages" ref={scrollRef} aria-live="polite">{messages.length === 0 ? <div className="assistant-welcome"><span>✦</span><h2>Ask a question about your search.</h2><p>I can help you review current roles, interviews, contacts, and tasks.</p><div className="assistant-suggestions">{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => void send(suggestion)} disabled={pending}>{suggestion}</button>)}</div></div> : messages.map((message, index) => <article className={`assistant-message ${message.role}`} key={`${index}-${message.role}`}><span>{message.role === "user" ? "You" : "CareerPilot"}</span><p>{message.content}</p></article>)}{pending && <div className="assistant-message assistant"><span>CareerPilot</span><p className="assistant-thinking">Looking over your workspace…</p></div>}{error && <p className="assistant-error" role="alert">{error}</p>}</div><form className="assistant-composer" onSubmit={submit}><label htmlFor="assistant-input">Message</label><div><textarea id="assistant-input" value={input} maxLength={2000} rows={2} placeholder="Ask about applications, interviews, contacts, or tasks…" onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(input); } }} /><button className="button button-primary" type="submit" disabled={pending || !input.trim()}>{pending ? "Thinking…" : "Send"}</button></div><small>Conversation stays in this browser session. Context is limited to current workspace records.</small></form></section>;
}
