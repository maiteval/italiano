import { useState } from "react";
import { Link } from "react-router-dom";
import { PLACEMENT, scorePlacement } from "@/data/placement";
import { lessonTitle } from "@/data/grammar";
import { saveProfile } from "@/services/profile";
import { logEvent, logMistake } from "@/services/tracking";
import { useProfile } from "@/hooks/useData";
import { MCQuiz } from "@/components/MCQuiz";
import { LevelTag, Notice, PageHeader, Section } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { CEFR } from "@/types";

export function PlacementPage() {
  useTitle("Placement test");
  const profile = useProfile();
  const [result, setResult] = useState<ReturnType<typeof scorePlacement> | null>(null);
  const [applied, setApplied] = useState(false);
  const [attempt, setAttempt] = useState(0);

  async function onSubmit(answers: number[], correct: number) {
    const r = scorePlacement(answers);
    setResult(r);
    setApplied(false);
    const gaps = [...new Set(r.gaps)];
    await saveProfile({ placement: { date: Date.now(), level: r.level, score: correct / PLACEMENT.length, gaps } });
    for (const q of PLACEMENT.filter((q, i) => answers[i] !== q.answer && q.tag !== "vocab")) await logMistake("grammar", q.tag, q.level, "placement");
    await logEvent({ skill: "grammar", kind: "placement", score: correct / PLACEMENT.length, level: r.level });
  }

  async function apply(level: CEFR) {
    await saveProfile({ level });
    setApplied(true);
  }

  const gapTags = result ? [...new Set(result.gaps.filter((g) => g !== "vocab"))] : [];

  return (
    <div>
      <PageHeader
        eyebrow="Test di livello"
        title="Placement test"
        subtitle={`Optional. ${PLACEMENT.length} questions from A1 to B1, about 10 minutes. It estimates your level and points out which grammar topics to review. Don't guess: leave a question blank if you don't know.`}
      />
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Domande">
          <MCQuiz key={attempt} questions={PLACEMENT} onSubmit={onSubmit} />
        </Section>
        <aside className="lg:sticky lg:top-10 lg:self-start">
          {!result ? (
            <Section title="Come funziona" eyebrow="How it works">
              <p className="text-sm text-ink-2">A level counts as passed with 70% or more of its questions correct. The result is an estimate from a short test, so treat it as a starting point; your progress page will show readiness based on real work over time.</p>
              <p className="mt-3 text-sm text-ink-3">
                Current level: <LevelTag level={profile.level} />
              </p>
            </Section>
          ) : (
            <Section title="Risultato" eyebrow="Your result">
              <div className="mb-4 flex items-center gap-3">
                <span className="text-sm text-ink-2">Estimated level</span>
                <LevelTag level={result.level} />
              </div>
              <ul className="mb-6 space-y-1 text-sm">
                {Object.entries(result.byLevel).map(([lv, b]) => (
                  <li key={lv} className="flex justify-between">
                    <span>{lv}</span>
                    <span className="tabular-nums text-ink-3">
                      {b.correct}/{b.total}
                    </span>
                  </li>
                ))}
              </ul>
              {result.level !== profile.level && !applied ? (
                <div className="space-y-3">
                  <p className="text-sm text-ink-2">
                    Your profile is set to <LevelTag level={profile.level} />.
                  </p>
                  <button className="btn w-full" onClick={() => apply(result.level)}>
                    Set my level to {result.level}
                  </button>
                </div>
              ) : (
                applied && <Notice tone="success">Level updated to {result.level}.</Notice>
              )}
              {gapTags.length > 0 && (
                <div className="mt-6">
                  <h3 className="mb-2 font-serif text-lg">Topics to review</h3>
                  <ul className="space-y-1 text-sm">
                    {gapTags.map((t) => (
                      <li key={t}>
                        <Link className="link" to={`/grammar/${t}`}>
                          {lessonTitle(t)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <button
                className="btn-ghost btn-sm mt-6"
                onClick={() => {
                  setResult(null);
                  setAttempt((a) => a + 1);
                  window.scrollTo({ top: 0 });
                }}
              >
                Retake
              </button>
            </Section>
          )}
        </aside>
      </div>
    </div>
  );
}
