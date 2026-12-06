import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Languages, Mic, MicOff, Plus, RotateCcw, Send, Volume2, VolumeX } from "lucide-react";
import { db } from "@/database/db";
import { SCENARIOS } from "@/data/speaking";
import { AIError, aiRequest } from "@/services/ai";
import { recognitionSupported, speak, startRecognition, stopSpeaking, type RecognitionHandle } from "@/services/speech";
import { logEvent } from "@/services/tracking";
import { useProfile } from "@/hooks/useData";
import { AudioButton } from "@/components/AudioButton";
import { LevelTag, Notice, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { ChatMessage, ConversationSession } from "@/types";

const RESUME_WINDOW = 6 * 60 * 60 * 1000;

export function ConversationPage() {
  const { id = "" } = useParams();
  const scenario = SCENARIOS.find((s) => s.id === id);
  const profile = useProfile();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const session = useLiveQuery(() => (sessionId ? db.conversations.get(sessionId) : undefined), [sessionId]);
  const [input, setInput] = useState("");
  const [viaSpeech, setViaSpeech] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const recRef = useRef<RecognitionHandle | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useTitle(scenario?.title ?? "Speaking");

  // Resume a recent session for this scenario, or start a new one with the scenario's opener.
  const initFor = useRef<string | null>(null);
  useEffect(() => {
    if (!scenario || initFor.current === scenario.id) return; // guard against StrictMode double-run
    initFor.current = scenario.id;
    void (async () => {
      const last = await db.conversations.where("scenarioId").equals(scenario.id).last();
      if (last && Date.now() - last.updatedAt < RESUME_WINDOW) setSessionId(last.id!);
      else await startNew();
    })();
    return () => {
      stopSpeaking();
      recRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [session?.messages.length, busy]);

  if (!scenario) return <p>Scenario not found.</p>;

  async function startNew() {
    const now = Date.now();
    const s: ConversationSession = { scenarioId: scenario!.id, title: scenario!.title, mode: scenario!.mode, messages: [{ role: "assistant", content: scenario!.opener }], errorTags: [], createdAt: now, updatedAt: now };
    const newId = await db.conversations.add(s);
    setSessionId(newId);
    setError(null);
    if (autoSpeak) void speak(scenario!.opener);
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    setError(null);
    stopSpeaking();
    setListening(true);
    recRef.current = startRecognition({
      onText: (t) => {
        setInput(t);
        setViaSpeech(true);
      },
      onEnd: () => setListening(false),
      onError: (m) => {
        setError(m);
        setListening(false);
      },
    });
    if (!recRef.current) setListening(false);
  }

  async function send(text: string, fromSpeech = viaSpeech) {
    const content = text.trim();
    if (!content || !session || busy) return;
    setInput("");
    setViaSpeech(false);
    setError(null);
    const messages: ChatMessage[] = [...session.messages, { role: "user", content, viaSpeech: fromSpeech }];
    await db.conversations.update(session.id!, { messages, updatedAt: Date.now() });
    setBusy(true);
    try {
      const res = await aiRequest(
        "conversation",
        {
          scenario: { title: scenario!.title, situation: scenario!.situation, aiRole: scenario!.aiRole, mode: scenario!.mode, goals: scenario!.goals },
          messages: messages.slice(-20).map((m) => ({ role: m.role, content: m.content })),
          sessionErrors: session.errorTags.slice(-10),
        },
        "Speaking",
      );
      // Attach the correction to the learner's message it refers to.
      const withCorrection = messages.map((m, i) => (i === messages.length - 1 ? { ...m, correction: res.correction } : m));
      const reply: ChatMessage = { role: "assistant", content: res.reply, newVocab: res.newVocab, explanationEs: res.explanationEs || undefined };
      const errorTags = [...session.errorTags, ...res.errorTags].slice(-30);
      await db.conversations.update(session.id!, { messages: [...withCorrection, reply], errorTags, updatedAt: Date.now() });
      await logEvent({ skill: "speaking", kind: "speaking", refId: scenario!.id, score: res.correction ? 0 : 1, level: profile.level });
      if (autoSpeak) void speak(res.reply);
    } catch (e) {
      setError(e instanceof AIError ? `${e.message} Your message is saved.` : "The tutor could not reply. Your message is saved — try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveWord(it: string, es: string) {
    await db.customWords.put({ id: `custom-conv-${it.toLowerCase().replace(/\W+/g, "-")}`, it, es, topic: "expressions", level: profile.level, pos: "expr", example: { it: "", es: "" }, custom: true });
    setSavedWords((s) => new Set(s).add(it));
  }

  const lastIsUser = session?.messages[session.messages.length - 1]?.role === "user";
  const userTurns = session?.messages.filter((m) => m.role === "user").length ?? 0;
  const corrections = session?.messages.filter((m) => m.correction).length ?? 0;

  return (
    <div>
      <Link to="/speaking" className="btn-ghost btn-sm mb-8">
        <ArrowLeft className="h-3.5 w-3.5" /> All scenarios
      </Link>
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Conversazione · {scenario.mode}</span>
          <LevelTag level={scenario.level} />
        </div>
        <h1 className="display mt-3">{scenario.title}</h1>
        <p className="mt-3 max-w-2xl text-ink-2">{scenario.situation}</p>
        <div className="rule mt-6" />
      </header>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <span>
              {userTurns} turns · {corrections} corrections
            </span>
            <button className="btn-ghost btn-sm ml-auto" onClick={() => setAutoSpeak((a) => !a)} aria-pressed={autoSpeak}>
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Voice replies {autoSpeak ? "on" : "off"}
            </button>
            <button className="btn-ghost btn-sm" onClick={startNew}>
              <RotateCcw className="h-3.5 w-3.5" /> New conversation
            </button>
          </div>

          <div className="panel min-h-[380px] space-y-5 p-5">
            {!session && <Spinner label="Loading…" />}
            {session?.messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-10" : "mr-10"}>
                <div className={`flex items-start gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`px-4 py-2.5 ${m.role === "user" ? "bg-paper-2" : "border border-line bg-paper"}`}>
                    <p className={`font-serif text-[17px] leading-relaxed ${m.role === "assistant" ? "italic" : ""}`}>{m.content}</p>
                    {m.role === "user" && m.viaSpeech && <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-3">via speech recognition</p>}
                  </div>
                  {m.role === "assistant" && <AudioButton text={m.content} />}
                </div>
                {m.correction && (
                  <div className="mt-2 border-l-2 border-wine/50 pl-3 text-sm">
                    <div className="eyebrow mb-1 !text-wine">AI feedback</div>
                    <p className="font-serif">
                      <span className="text-wine line-through decoration-wine/30">{m.correction.original}</span> → <span className="text-olive">{m.correction.corrected}</span>
                    </p>
                    <p className="text-ink-2">{m.correction.explanation}</p>
                  </div>
                )}
                {m.explanationEs && (
                  <div className="mt-2 border-l-2 border-olive/50 pl-3 text-sm text-ink-2">
                    <div className="eyebrow mb-1">Explicación</div>
                    {m.explanationEs}
                  </div>
                )}
                {m.newVocab && m.newVocab.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.newVocab.map((v) => (
                      <button key={v.it} onClick={() => saveWord(v.it, v.es)} disabled={savedWords.has(v.it)} className="chip hover:!border-olive" title="Save to vocabulary">
                        <span className="font-serif italic">{v.it}</span> = {v.es} {savedWords.has(v.it) ? "✓" : <Plus className="h-3 w-3" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <Spinner label="Sta rispondendo…" />}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="mt-4">
              <Notice tone="error" onClose={() => setError(null)}>
                {error}
              </Notice>
            </div>
          )}
          {lastIsUser && !busy && (
            <button className="btn-ghost btn-sm mt-3" onClick={async () => {
              // Retry: resend the last saved user message.
              const last = session!.messages[session!.messages.length - 1];
              await db.conversations.update(session!.id!, { messages: session!.messages.slice(0, -1) });
              await send(last.content, !!last.viaSpeech);
            }}>
              <RotateCcw className="h-3.5 w-3.5" /> Retry last message
            </button>
          )}

          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <div className="flex items-end gap-2">
              {recognitionSupported() && (
                <button type="button" onClick={toggleMic} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors ${listening ? "animate-pulse border-wine bg-wine text-paper" : "border-ink text-ink hover:bg-paper-2"}`} aria-label={listening ? "Stop recording" : "Speak (speech recognition)"} title="Speak in Italian">
                  {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
              )}
              <textarea
                className="input min-h-[48px] resize-none font-serif !text-[16px]"
                rows={2}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (!e.target.value) setViaSpeech(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder={recognitionSupported() ? "Tap the mic and speak, or type your answer in Italian…" : "Type your answer in Italian…"}
                aria-label="Your reply"
                lang="it"
              />
              <button type="submit" className="btn h-12" disabled={!input.trim() || busy} aria-label="Send">
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-ink-3">
              {listening && <span className="text-wine">● Listening… (browser speech recognition, it-IT)</span>}
              {viaSpeech && !listening && <span>Transcribed by your browser — edit it if needed before sending.</span>}
              {!recognitionSupported() && <span>Speech recognition isn't available in this browser (try Chrome or Edge); text mode works everywhere.</span>}
              <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => send("Puoi spiegarmi in spagnolo la tua ultima correzione, per favore?", false)} disabled={busy}>
                <Languages className="h-3 w-3" /> Explain in Spanish
              </button>
            </div>
          </form>
        </div>

        <aside>
          <Section title="Obiettivi" eyebrow="Goals">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {scenario.goals.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Section>
          <Section title="Frasi utili" eyebrow="Useful phrases">
            <ul className="space-y-3">
              {scenario.phrases.map((p) => (
                <li key={p.it} className="flex items-start gap-2">
                  <AudioButton text={p.it} />
                  <div>
                    <div className="font-serif italic">{p.it}</div>
                    <div className="text-xs text-ink-2">{p.es}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
          {session && session.errorTags.length > 0 && (
            <Section title="Recurring errors" eyebrow="This session">
              <div className="flex flex-wrap gap-2">
                {[...new Set(session.errorTags)].map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </div>
            </Section>
          )}
          <p className="text-[11px] leading-relaxed text-ink-3">
            <strong>Speech recognition</strong> (what you said → text) is done by your browser. <strong>Feedback and replies</strong> are generated by the AI tutor from that text, so they cannot judge pronunciation — use the pronunciation drills for that.
          </p>
        </aside>
      </div>
    </div>
  );
}
