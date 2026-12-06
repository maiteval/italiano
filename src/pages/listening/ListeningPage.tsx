import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Headphones, Sparkles } from "lucide-react";
import { db } from "@/database/db";
import { LISTENING } from "@/data/listening";
import { AIError, aiRequest } from "@/services/ai";
import { useProfile } from "@/hooks/useData";
import { Field, LevelTag, Notice, PageHeader, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { ListeningActivity } from "@/types";

const TOPICS = ["Everyday conversations", "Restaurants", "Travel", "Interviews", "News", "Podcasts", "Stories", "Cultural discussions", "University and work"];

export function ListeningPage() {
  useTitle("Listening");
  const profile = useProfile();
  const navigate = useNavigate();
  const generated = useLiveQuery(() => db.generatedListening.orderBy("createdAt").reverse().toArray(), []) ?? [];
  const results = useLiveQuery(() => db.listeningResults.toArray(), []) ?? [];
  const [topic, setTopic] = useState(TOPICS[0]);
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = [...LISTENING, ...generated];
  const best = new Map<string, number>();
  for (const r of results) best.set(r.activityId, Math.max(best.get(r.activityId) ?? 0, r.correct / r.total));

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await aiRequest("generateListening", { topic: detail ? `${topic}: ${detail}` : topic }, "Listening");
      const speakers = res.speakers.length ? res.speakers : [{ name: "Anna", gender: "f" as const }];
      if (res.lines.length < 4 || res.questions.length < 3 || res.questions.some((q) => q.options.length !== 4 || q.answer < 0 || q.answer > 3)) {
        throw new AIError("invalid_output", "The generated dialogue did not pass validation. Please try again.");
      }
      const act: ListeningActivity = {
        id: `genl-${Date.now().toString(36)}`,
        title: res.title,
        level: profile.level,
        topic,
        description: res.description,
        speakers,
        lines: res.lines.map((l) => ({ ...l, s: Math.min(Math.max(0, l.s), speakers.length - 1) })),
        vocab: res.vocab,
        questions: res.questions,
        generated: true,
        createdAt: Date.now(),
      };
      await db.generatedListening.put(act);
      navigate(`/listening/${act.id}`);
    } catch (e) {
      setError(e instanceof AIError ? e.message : "Generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        number="04"
        eyebrow="Ascolto"
        title="Listening"
        subtitle="Dialogues voiced by your browser's Italian text-to-speech, with speed control and replay. Transcripts stay hidden until you choose to reveal them."
      />
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Activities" eyebrow={`${all.length} available`}>
          <ul className="divide-y divide-line border-y border-line">
            {all.map((a) => (
              <li key={a.id}>
                <Link to={`/listening/${a.id}`} className="group flex items-center gap-4 py-4">
                  <Headphones className="h-5 w-5 shrink-0 text-ink-3 group-hover:text-wine" />
                  <div className="min-w-0 flex-1">
                    <div className="font-serif text-lg group-hover:text-wine">{a.title}</div>
                    <div className="truncate text-xs text-ink-3">
                      {a.topic} · {a.lines.length} lines · {a.speakers.length} voice{a.speakers.length > 1 ? "s" : ""}
                    </div>
                  </div>
                  {a.generated && <span className="chip !text-[10px]">AI</span>}
                  <LevelTag level={a.level} />
                  {best.has(a.id) && (
                    <span className="inline-flex w-12 items-center justify-end gap-1 text-xs text-olive">
                      <Check className="h-3 w-3" />
                      {Math.round(best.get(a.id)! * 100)}%
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="New dialogue" eyebrow="AI listening assistant">
          <p className="mb-4 text-sm text-ink-2">The tutor writes an original dialogue at your level; your browser reads it aloud with Italian voices.</p>
          <div className="space-y-4">
            <Field label="Topic">
              <select className="input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Situation (optional)">
              <input className="input" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="e.g. returning a broken phone" />
            </Field>
            <button className="btn w-full" onClick={generate} disabled={busy}>
              {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />} {busy ? "Writing…" : "Generate dialogue"}
            </button>
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        </Section>
      </div>
    </div>
  );
}
