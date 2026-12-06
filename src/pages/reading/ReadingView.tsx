import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, BookOpen, Minus, Plus, Star, Trash2, X } from "lucide-react";
import { db } from "@/database/db";
import { READINGS } from "@/data/readings";
import { TOPICS } from "@/data/topics";
import { logEvent } from "@/services/tracking";
import { updateSettings, useSettings } from "@/services/settings";
import { InteractiveText } from "@/components/InteractiveText";
import { MCQuiz } from "@/components/MCQuiz";
import { AudioButton } from "@/components/AudioButton";
import { LevelTag, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";

export function ReadingView() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const focus = params.has("focus");
  const settings = useSettings();
  const generated = useLiveQuery(async () => (await db.generatedReadings.get(id)) ?? null, [id]);
  const reading = READINGS.find((r) => r.id === id) ?? generated;
  const fav = useLiveQuery(() => db.favorites.get(`reading:${id}`), [id]);
  const [showGlossary, setShowGlossary] = useState(false);
  useTitle(reading?.title ?? "Reading");

  if (!reading) {
    return generated === undefined ? <Spinner label="Loading…" /> : <p>Text not found.</p>;
  }
  const vocabTopic = TOPICS.some((t) => t.id === reading.topic) ? reading.topic : "everyday";

  async function toggleFav() {
    if (fav) await db.favorites.delete(`reading:${id}`);
    else await db.favorites.put({ key: `reading:${id}`, ts: Date.now() });
  }

  async function onSubmit(answers: number[], correct: number) {
    await db.readingResults.add({ readingId: id, answers, correct, total: reading!.questions.length, ts: Date.now() });
    await logEvent({ skill: "reading", kind: "reading", refId: id, score: correct / reading!.questions.length, level: reading!.level, detail: reading!.title });
  }

  const size = (d: number) => updateSettings({ readingSize: Math.max(1, Math.min(1.8, +(settings.readingSize + d).toFixed(2))) });

  return (
    <article className={focus ? "mx-auto max-w-2xl px-6 py-12" : ""}>
      <div className="mb-8 flex flex-wrap items-center gap-2">
        {focus ? (
          <button onClick={() => setParams({})} className="btn-ghost btn-sm">
            <X className="h-3.5 w-3.5" /> Exit reading mode
          </button>
        ) : (
          <Link to="/reading" className="btn-ghost btn-sm">
            <ArrowLeft className="h-3.5 w-3.5" /> Library
          </Link>
        )}
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-ghost btn-sm" onClick={() => size(-0.1)} aria-label="Smaller text">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-8 text-center text-xs text-ink-3">Aa</span>
          <button className="btn-ghost btn-sm" onClick={() => size(0.1)} aria-label="Larger text">
            <Plus className="h-3.5 w-3.5" />
          </button>
          {!focus && (
            <button className="btn-ghost btn-sm" onClick={() => setParams({ focus: "1" })}>
              <BookOpen className="h-3.5 w-3.5" /> Reading mode
            </button>
          )}
          <button className="btn-ghost btn-sm" onClick={toggleFav} aria-pressed={!!fav} aria-label="Favourite">
            <Star className={`h-3.5 w-3.5 ${fav ? "fill-ochre text-ochre" : ""}`} />
          </button>
        </div>
      </div>

      <header className="mx-auto mb-10 max-w-2xl text-center">
        <div className="eyebrow">
          {reading.category === "fiction" ? "Narrativa" : "Saggistica"} · {reading.genre}
        </div>
        <h1 className="mt-4 font-serif text-4xl font-light leading-tight md:text-5xl">{reading.title}</h1>
        <p className="mt-4 font-serif italic text-ink-2">{reading.author}</p>
        <div className="mt-4 flex items-center justify-center gap-3 text-xs text-ink-3">
          <LevelTag level={reading.level} />
          <span>{reading.minutes} min read</span>
          <span>·</span>
          <span>{TOPICS.find((t) => t.id === reading.topic)?.name ?? reading.topic}</span>
          <AudioButton text={reading.paragraphs.join(" ")} label="Read aloud" />
        </div>
        <div className="mx-auto mt-8 h-px w-16 bg-wine/60" />
      </header>

      <div className="mx-auto max-w-2xl">
        <p className="mb-6 text-center text-xs text-ink-3">Tap any word for its translation.</p>
        <InteractiveText paragraphs={reading.paragraphs} glossary={reading.glossary} topic={vocabTopic} />

        <div className="mt-10 border-t border-line pt-6">
          <button className="text-sm text-ink-2 hover:text-ink" onClick={() => setShowGlossary((s) => !s)}>
            {showGlossary ? "Hide" : "Show"} vocabulary assistance ({reading.glossary.length})
          </button>
          {showGlossary && (
            <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {reading.glossary.map((g) => (
                <div key={g.it} className="flex justify-between gap-3 border-b border-line py-1.5 text-sm">
                  <dt className="font-serif italic">{g.it}</dt>
                  <dd className="text-right text-ink-2">{g.es}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {!focus && (
          <Section title="Comprensione" eyebrow="Five questions" className="mt-14">
            <MCQuiz questions={reading.questions} onSubmit={onSubmit} />
          </Section>
        )}
        {focus && (
          <div className="mt-12 text-center">
            <button className="btn" onClick={() => setParams({})}>
              Continue to the comprehension test
            </button>
          </div>
        )}

        {reading.generated && !focus && (
          <button
            className="btn-ghost btn-sm mt-4 !text-wine"
            onClick={async () => {
              if (!confirm("Delete this generated text from your library?")) return;
              await db.generatedReadings.delete(id);
              navigate("/reading");
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete generated text
          </button>
        )}
      </div>
    </article>
  );
}
