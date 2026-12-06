import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Sparkles } from "lucide-react";
import { db } from "@/database/db";
import { findLesson, findOutline } from "@/data/grammar";
import { AIError, aiRequest } from "@/services/ai";
import { logEvent, logMistake } from "@/services/tracking";
import { ExerciseRunner } from "@/components/ExerciseRunner";
import { AudioButton } from "@/components/AudioButton";
import { NotesBox } from "@/components/NotesBox";
import { LevelTag, Notice, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { Exercise, GrammarLesson } from "@/types";

export function LessonPage() {
  const { id = "" } = useParams();
  const staticLesson = findLesson(id);
  const outline = findOutline(id);
  const generated = useLiveQuery(async () => (await db.generatedLessons.get(id)) ?? null, [id]);
  const lesson: GrammarLesson | undefined = staticLesson ?? generated ?? undefined;
  const history = useLiveQuery(() => db.grammarResults.where("lessonId").equals(id).toArray(), [id]) ?? [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useTitle(lesson?.titleIt ?? outline?.titleIt ?? "Grammar");

  async function generate() {
    if (!outline) return;
    setBusy(true);
    setError(null);
    try {
      const res = await aiRequest("generateLesson", { lessonId: outline.id, title: outline.titleIt, summary: outline.summary, targetLevel: outline.level }, "Grammar");
      const exercises: Exercise[] = res.exercises
        .map((e): Exercise | null => {
          if (e.type === "mc" && e.options.length >= 2 && e.answerIndex >= 0 && e.answerIndex < e.options.length) return { type: "mc", prompt: e.prompt, options: e.options, answer: e.answerIndex, explain: e.explain };
          if (e.type === "fill" && e.answers.length) return { type: "fill", prompt: e.prompt, answers: e.answers, explain: e.explain };
          if (e.type === "correct" && e.answers.length) return { type: "correct", sentence: e.prompt, answers: e.answers, explain: e.explain };
          if (e.type === "translate" && e.answers.length) return { type: "translate", es: e.prompt, answers: e.answers, explain: e.explain };
          return null;
        })
        .filter((e): e is Exercise => !!e);
      if (exercises.length < 4 || res.explanation.length === 0) throw new AIError("invalid_output", "The generated lesson was incomplete. Please try again.");
      await db.generatedLessons.put({
        id: outline.id,
        level: outline.level,
        title: outline.title,
        titleIt: outline.titleIt,
        summary: outline.summary,
        explanation: res.explanation,
        rules: res.rules,
        examples: res.examples,
        mistakes: res.mistakes,
        exceptions: res.exceptions,
        exercises,
        generated: true,
      });
    } catch (e) {
      setError(e instanceof AIError ? e.message : "The lesson could not be generated.");
    } finally {
      setBusy(false);
    }
  }

  async function onFinish(correct: number, total: number, wrong: number[]) {
    if (!lesson) return;
    await db.grammarResults.add({ lessonId: lesson.id, correct, total, ts: Date.now() });
    await logEvent({ skill: "grammar", kind: "lesson", refId: lesson.id, score: correct / total, level: lesson.level, detail: lesson.title });
    for (const k of wrong) await logMistake("grammar", lesson.id, lesson.level, `exercise ${k + 1}`);
  }

  const back = (
    <Link to="/grammar" className="btn-ghost btn-sm mb-8">
      <ArrowLeft className="h-3.5 w-3.5" /> All lessons
    </Link>
  );

  if (!lesson && outline && generated !== undefined) {
    return (
      <div>
        {back}
        <div className="eyebrow">
          Grammatica · <LevelTag level={outline.level} />
        </div>
        <h1 className="display mt-3">{outline.titleIt}</h1>
        <p className="mt-3 text-ink-2">{outline.summary}</p>
        <div className="rule my-8" />
        <p className="mb-5 max-w-xl text-sm text-ink-2">
          Advanced lessons are written by your AI tutor the first time you open them (explanation, rules, examples, typical mistakes and 8 exercises), then saved on this device for offline use.
        </p>
        <button className="btn" onClick={generate} disabled={busy}>
          {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />} {busy ? "Writing the lesson…" : "Generate this lesson"}
        </button>
        {error && (
          <div className="mt-4 max-w-xl">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
      </div>
    );
  }
  if (!lesson) return generated === undefined ? <Spinner label="Loading…" /> : <div>{back}<p>Lesson not found.</p></div>;

  const best = history.reduce((m, h) => Math.max(m, h.correct / h.total), 0);

  return (
    <div>
      {back}
      <header className="mb-10">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Grammatica</span>
          <LevelTag level={lesson.level} />
          {lesson.generated && <span className="chip">AI-generated</span>}
        </div>
        <h1 className="display mt-3">{lesson.titleIt}</h1>
        <p className="mt-2 font-serif text-lg italic text-ink-2">{lesson.title}</p>
        {history.length > 0 && (
          <p className="mt-3 text-xs text-ink-3">
            {history.length} attempt{history.length > 1 ? "s" : ""} · best {Math.round(best * 100)}%
          </p>
        )}
        <div className="rule mt-6" />
      </header>

      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Section title="Spiegazione" eyebrow="Explicación">
            <div className="space-y-4 text-[16px] leading-relaxed">
              {lesson.explanation.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </Section>

          <Section title="Esempi" eyebrow="Ejemplos">
            <ul className="space-y-4">
              {lesson.examples.map((e, i) => (
                <li key={i} className="flex items-start gap-3">
                  <AudioButton text={e.it} />
                  <div>
                    <p className="font-serif text-lg italic">{e.it}</p>
                    <p className="text-sm text-ink-2">{e.es}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Errori comuni" eyebrow="Errores frecuentes">
            <ul className="space-y-4">
              {lesson.mistakes.map((m, i) => (
                <li key={i} className="border-l-2 border-line pl-4">
                  <p className="font-serif">
                    <span className="text-wine line-through decoration-wine/40">{m.wrong}</span>
                    <span className="mx-2 text-ink-3">→</span>
                    <span className="text-olive">{m.right}</span>
                  </p>
                  <p className="mt-1 text-sm text-ink-2">{m.note}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <aside>
          <Section title="Regole" eyebrow="Reglas">
            <ol className="space-y-3">
              {lesson.rules.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed">
                  <span className="font-serif italic text-wine">{i + 1}.</span>
                  <span>{r}</span>
                </li>
              ))}
            </ol>
          </Section>
          {lesson.exceptions.length > 0 && (
            <Section title="Eccezioni" eyebrow="Excepciones">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
                {lesson.exceptions.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="Le mie note" eyebrow="Notas personales">
            <NotesBox noteKey={`lesson:${lesson.id}`} />
          </Section>
        </aside>
      </div>

      <Section title="Esercizi" eyebrow={`${lesson.exercises.length} interactive exercises`}>
        <ExerciseRunner exercises={lesson.exercises} onFinish={onFinish} />
      </Section>
    </div>
  );
}
