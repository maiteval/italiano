import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { RotateCcw, Send, X } from "lucide-react";
import { db } from "@/database/db";
import { AIError, aiRequest, LESSON_IDS } from "@/services/ai";
import { lessonTitle } from "@/data/grammar";
import type { ChatMessage, ConversationSession } from "@/types";
import { Markdown, Notice, Spinner } from "./ui";

const TUTOR_ID = "tutor";

const STARTERS = [
  "¿Cuándo uso el passato prossimo y cuándo el imperfetto?",
  "¿Es correcta esta frase? «Ieri ho andato al mare»",
  "Explícame la diferencia entre «lo» y «gli».",
  "Hazme 5 ejercicios sobre las preposiciones articuladas.",
];

/** Chat with the personal tutor. History is stored locally; only the last turns are sent. */
export function TutorChat({ module, compact }: { module?: string; compact?: boolean }) {
  const session = useLiveQuery(() => db.conversations.where("scenarioId").equals(TUTOR_ID).last(), []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const messages = session?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setError(null);
    setInput("");
    const now = Date.now();
    const userMsg: ChatMessage = { role: "user", content };
    let s: ConversationSession = session ?? { scenarioId: TUTOR_ID, title: "Tutor", mode: "free", messages: [], errorTags: [], createdAt: now, updatedAt: now };
    s = { ...s, messages: [...s.messages, userMsg], updatedAt: now };
    const id = await db.conversations.put(s);
    s.id = id;
    setBusy(true);
    try {
      const res = await aiRequest("tutor", { messages: s.messages.slice(-12).map((m) => ({ role: m.role, content: m.content })), lessonIds: LESSON_IDS }, module ?? "Tutor");
      await db.conversations.put({ ...s, messages: [...s.messages, { role: "assistant", content: res.reply }], updatedAt: Date.now() });
      setSuggested(res.suggestedLessons.filter((l) => LESSON_IDS.includes(l)));
    } catch (e) {
      // The question stays saved in the history, so nothing is lost.
      setError(e instanceof AIError ? e.message : "Something went wrong. Your message is saved — try again.");
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    await db.conversations.put({ scenarioId: TUTOR_ID, title: "Tutor", mode: "free", messages: [], errorTags: [], createdAt: Date.now(), updatedAt: Date.now() });
    setSuggested([]);
  }

  return (
    <div className="flex h-full flex-col">
      <div className={`flex-1 space-y-5 overflow-y-auto ${compact ? "pr-1" : ""}`}>
        {messages.length === 0 && (
          <div>
            <p className="font-serif text-lg italic text-ink-2">Ciao! Sono il tuo tutor. Pregúntame lo que quieras sobre el italiano.</p>
            <div className="mt-4 space-y-2">
              {STARTERS.map((s) => (
                <button key={s} onClick={() => send(s)} className="block w-full border border-line px-3 py-2 text-left text-sm text-ink-2 hover:border-ink-3 hover:text-ink">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-8 border-l-2 border-wine/50 pl-3 text-sm text-ink" : "text-[15px] text-ink"}>
            {m.role === "user" ? <p className="whitespace-pre-wrap">{m.content}</p> : <Markdown text={m.content} />}
          </div>
        ))}
        {busy && <Spinner label="Il tutor sta scrivendo…" />}
        {error && <Notice tone="error">{error}</Notice>}
        {suggested.length > 0 && (
          <div className="border-t border-line pt-3">
            <div className="eyebrow mb-2">Suggested lessons</div>
            <div className="flex flex-wrap gap-2">
              {suggested.map((id) => (
                <Link key={id} to={`/grammar/${id}`} className="chip hover:border-wine hover:text-wine">
                  {lessonTitle(id)}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="mt-4 flex items-end gap-2 border-t border-line pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          rows={2}
          placeholder="Escribe tu pregunta (en español o en italiano)…"
          className="input resize-none"
          aria-label="Message to the tutor"
        />
        <div className="flex flex-col gap-2">
          <button type="submit" className="btn px-3" disabled={busy || !input.trim()} aria-label="Send">
            <Send className="h-4 w-4" />
          </button>
          <button type="button" onClick={reset} className="btn-ghost px-3" title="New conversation" aria-label="New conversation">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export function TutorDrawer({ open, onClose, module }: { open: boolean; onClose: () => void; module?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-ink/20" onClick={onClose}>
      <aside
        className="fade-up absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-paper p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="AI tutor"
      >
        <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
          <div>
            <div className="eyebrow">Il tuo tutor{module ? ` · ${module}` : ""}</div>
            <div className="font-serif text-xl">Ask anything</div>
          </div>
          <button onClick={onClose} aria-label="Close tutor" className="text-ink-3 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>
        <TutorChat module={module} compact />
      </aside>
    </div>
  );
}
