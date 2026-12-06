import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, FilePlus, Send, Trash2 } from "lucide-react";
import { db } from "@/database/db";
import { WRITING_PROMPTS } from "@/data/writing";
import { ALL_LESSON_IDS, findLesson, lessonTitle } from "@/data/grammar";
import { AIError, aiRequest, LESSON_IDS } from "@/services/ai";
import { logEvent, logMistake } from "@/services/tracking";
import { useProfile } from "@/hooks/useData";
import { LevelTag, Notice, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { formatDate } from "@/utils/date";
import { wordCount } from "@/utils/text";
import type { WritingCorrection, WritingEntry } from "@/types";

const CAT_LABEL: Record<string, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  spelling: "Spelling",
  structure: "Sentence structure",
  conjugation: "Verb conjugation",
  prepositions: "Prepositions",
  naturalness: "Naturalness",
};

export function WritingWorkspace() {
  const { promptId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const profile = useProfile();
  const prompt = WRITING_PROMPTS.find((p) => p.id === promptId);
  const entryId = params.get("entry") ? Number(params.get("entry")) : null;
  const entry = useLiveQuery(() => (entryId ? db.writing.get(entryId) : undefined), [entryId]);
  const history = useLiveQuery(() => db.writing.where("promptId").equals(promptId).reverse().sortBy("updatedAt"), [promptId]) ?? [];
  const [text, setText] = useState("");
  const [saveState, setSaveState] = useState<"" | "saving" | "saved">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedFor = useRef<number | null | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const currentId = useRef<number | null>(entryId);
  useTitle(prompt?.title ?? "Writing");

  // Load the selected entry's text once.
  useEffect(() => {
    if (entryId == null) {
      if (loadedFor.current !== null) {
        setText("");
        loadedFor.current = null;
        currentId.current = null;
      }
      return;
    }
    if (entry && loadedFor.current !== entryId) {
      setText(entry.text);
      loadedFor.current = entryId;
      currentId.current = entryId;
    }
  }, [entry, entryId]);

  if (!prompt) return <p>Prompt not found.</p>;
  const words = wordCount(text);
  const submitted = entry?.status === "submitted";

  async function persist(value: string, extra: Partial<WritingEntry> = {}): Promise<number> {
    const now = Date.now();
    if (currentId.current) {
      await db.writing.update(currentId.current, { text: value, wordCount: wordCount(value), updatedAt: now, ...extra });
      return currentId.current;
    }
    const id = await db.writing.add({ promptId: prompt!.id, title: prompt!.title, text: value, wordCount: wordCount(value), status: "draft", createdAt: now, updatedAt: now, ...extra });
    currentId.current = id;
    loadedFor.current = id;
    setParams({ entry: String(id) }, { replace: true });
    return id;
  }

  function onChange(v: string) {
    setText(v);
    if (submitted) return;
    setSaveState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (v.trim()) await persist(v);
      setSaveState("saved");
    }, 700);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    clearTimeout(timer.current);
    // Save first: the text is preserved even if the AI is unavailable.
    const id = await persist(text);
    try {
      const res = await aiRequest(
        "correctWriting",
        { promptTitle: prompt!.title, instructions: prompt!.instructions, text, lessonIds: LESSON_IDS },
        "Writing",
      );
      const correction: WritingCorrection = { ...res, suggestedLessons: res.suggestedLessons.filter((l) => ALL_LESSON_IDS.includes(l)) };
      await db.writing.update(id, { status: "submitted", correction, updatedAt: Date.now() });
      const score = Math.max(0, 1 - res.corrections.length / Math.max(3, words / 8));
      await logEvent({ skill: "writing", kind: "writing", refId: prompt!.id, score, level: profile.level, detail: `${res.corrections.length} corrections` });
      for (const l of correction.suggestedLessons) {
        const lesson = findLesson(l);
        if (lesson) await logMistake("writing", l, lesson.level, prompt!.title);
      }
    } catch (e) {
      setError(e instanceof AIError ? `${e.message} Your text has been saved as a draft.` : "The correction failed. Your text has been saved as a draft.");
    } finally {
      setBusy(false);
    }
  }

  function newVersion() {
    const carry = entry?.text ?? "";
    loadedFor.current = null; // keep the carried-over text when the entry param is cleared
    currentId.current = null;
    setParams({}, { replace: false });
    setText(carry);
  }

  const tooShort = words < Math.min(prompt.minWords, 20);

  return (
    <div>
      <Link to="/writing" className="btn-ghost btn-sm mb-8">
        <ArrowLeft className="h-3.5 w-3.5" /> All prompts
      </Link>
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Scrittura · {prompt.kind}</span>
          <LevelTag level={prompt.level} />
        </div>
        <h1 className="display mt-3">{prompt.title}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-2">{prompt.instructions}</p>
        <p className="mt-2 text-xs text-ink-3">
          Suggested length: {prompt.minWords}–{prompt.maxWords} words
        </p>
        {prompt.hints.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {prompt.hints.map((h) => (
              <span key={h} className="chip font-serif !text-[13px] italic">
                {h}
              </span>
            ))}
          </div>
        )}
        <div className="rule mt-6" />
      </header>

      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <textarea
            className="input min-h-[360px] resize-y p-5 font-serif !text-[18px] leading-relaxed"
            value={text}
            onChange={(e) => onChange(e.target.value)}
            readOnly={submitted}
            placeholder="Scrivi qui il tuo testo…"
            aria-label="Your text"
            spellCheck={false}
            lang="it"
          />
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-3">
            <span className={words > prompt.maxWords ? "text-wine" : words >= prompt.minWords ? "text-olive" : ""}>
              {words} words
            </span>
            <span>{submitted ? "Submitted — read-only" : saveState === "saving" ? "Saving draft…" : saveState === "saved" ? "Draft saved" : ""}</span>
            <div className="ml-auto flex gap-2">
              {submitted && (
                <button className="btn-ghost btn-sm" onClick={newVersion}>
                  <FilePlus className="h-3.5 w-3.5" /> Rewrite as new version
                </button>
              )}
              {!submitted && (
                <button className="btn" disabled={busy || tooShort} onClick={submit}>
                  {busy ? <Spinner /> : <Send className="h-4 w-4" />} {busy ? "Correcting…" : "Submit for correction"}
                </button>
              )}
            </div>
          </div>
          {tooShort && !submitted && <p className="mt-2 text-xs text-ink-3">Write at least {Math.min(prompt.minWords, 20)} words to request a correction.</p>}
          {error && (
            <div className="mt-4">
              <Notice tone="error">{error}</Notice>
            </div>
          )}
          {entry?.correction && <CorrectionView c={entry.correction} original={entry.text} />}
        </div>

        <aside>
          <Section title="Versions" eyebrow="History for this prompt">
            {history.length === 0 ? (
              <p className="text-sm text-ink-3">No saved versions yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center gap-2 py-2">
                    <button onClick={() => setParams({ entry: String(h.id) })} className={`flex-1 text-left text-sm ${h.id === entryId ? "font-medium text-ink" : "text-ink-2 hover:text-ink"}`}>
                      {formatDate(h.updatedAt)} · {h.wordCount} words
                      <span className={`ml-2 text-[11px] ${h.status === "submitted" ? "text-olive" : "text-ink-3"}`}>{h.status === "submitted" ? h.correction?.estimatedLevel ?? "sent" : "draft"}</span>
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm("Delete this version?")) return;
                        await db.writing.delete(h.id!);
                        if (h.id === entryId) navigate(`/writing/${promptId}`);
                      }}
                      className="text-ink-3 hover:text-wine"
                      aria-label="Delete version"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </aside>
      </div>
    </div>
  );
}

function CorrectionView({ c, original }: { c: WritingCorrection; original: string }) {
  return (
    <div className="mt-12 fade-up">
      <Section title="Correzione" eyebrow="AI tutor feedback">
        <p className="leading-relaxed">{c.overall}</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <div className="eyebrow mb-2 !text-olive">Strengths</div>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {c.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="eyebrow mb-2 !text-wine">Most important mistakes</div>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {c.mainMistakes.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-6 border border-line bg-paper-2 px-4 py-3 text-sm">
          <span className="font-medium">Estimated writing level: {c.estimatedLevel}</span>
          <span className="ml-2 text-ink-3">— an informal AI estimate, not an official CEFR certification.</span>
        </div>
      </Section>

      <Section title={`Corrections (${c.corrections.length})`} eyebrow="Sentence by sentence">
        {c.corrections.length === 0 ? (
          <p className="text-sm text-olive">No mistakes found. Ottimo lavoro!</p>
        ) : (
          <ol className="space-y-6">
            {c.corrections.map((x, i) => (
              <li key={i} className="border-l-2 border-line pl-4">
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-serif italic text-wine">{i + 1}.</span>
                  <span className="chip">{CAT_LABEL[x.category] ?? x.category}</span>
                </div>
                <p className="font-serif text-lg text-wine line-through decoration-wine/30">{x.original}</p>
                <p className="font-serif text-lg text-olive">{x.corrected}</p>
                <p className="mt-2 text-sm">{x.explanation}</p>
                <p className="mt-1 text-sm text-ink-2">
                  <span className="font-medium">Por qué: </span>
                  {x.why}
                </p>
                {x.natural && (
                  <p className="mt-1 text-sm text-ink-2">
                    <span className="font-medium">Más natural: </span>
                    <span className="font-serif italic">{x.natural}</span>
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="Corrected text" eyebrow="Testo corretto">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="eyebrow mb-2">Your original</div>
            <p className="whitespace-pre-wrap font-serif text-[16px] leading-relaxed text-ink-2">{original}</p>
          </div>
          <div>
            <div className="eyebrow mb-2">Corrected</div>
            <p className="whitespace-pre-wrap font-serif text-[16px] leading-relaxed">{c.correctedText}</p>
          </div>
        </div>
      </Section>

      {c.suggestedLessons.length > 0 && (
        <Section title="Suggested lessons" eyebrow="Ripassa">
          <div className="flex flex-wrap gap-2">
            {c.suggestedLessons.map((l) => (
              <Link key={l} to={`/grammar/${l}`} className="chip !px-3 !py-1 hover:!border-wine hover:!text-wine">
                {lessonTitle(l)}
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
