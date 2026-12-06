import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Mic, MessageCircle } from "lucide-react";
import { db } from "@/database/db";
import { PRONUNCIATION_DRILLS, SCENARIOS } from "@/data/speaking";
import { recognitionSupported } from "@/services/speech";
import { LevelTag, Notice, PageHeader, Section } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { formatDate } from "@/utils/date";
import type { ConversationMode } from "@/types";

const MODES: { mode: ConversationMode; title: string; note: string }[] = [
  { mode: "free", title: "Free conversation", note: "Talk about anything; the tutor follows your lead." },
  { mode: "everyday", title: "Everyday situations", note: "Short, practical exchanges you'll meet in Italy." },
  { mode: "roleplay", title: "Role-play", note: "The tutor plays a character; you have a goal to reach." },
  { mode: "guided", title: "Guided conversation", note: "Structured questions that recycle target grammar." },
  { mode: "debate", title: "Debate", note: "Give opinions and argue a position (B1 and up)." },
];

export function SpeakingPage() {
  useTitle("Speaking");
  const sessions = useLiveQuery(() => db.conversations.orderBy("updatedAt").reverse().toArray(), []) ?? [];
  const practice = sessions.filter((s) => s.scenarioId !== "tutor");

  return (
    <div>
      <PageHeader
        number="06"
        eyebrow="Parlato"
        title="Speaking"
        subtitle="Speak with an AI conversation partner using your microphone (or by typing), and practise Italian sounds with pronunciation drills."
      />
      {!recognitionSupported() && (
        <div className="mb-8">
          <Notice>This browser has no speech recognition, so you can type your answers instead. For microphone input, use Chrome or Edge.</Notice>
        </div>
      )}
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {MODES.map(({ mode, title, note }) => {
            const list = SCENARIOS.filter((s) => s.mode === mode);
            if (!list.length) return null;
            return (
              <Section key={mode} title={title} eyebrow={note}>
                <ul className="divide-y divide-line">
                  {list.map((s) => (
                    <li key={s.id}>
                      <Link to={`/speaking/${s.id}`} className="group flex items-center gap-4 py-3">
                        <MessageCircle className="h-4 w-4 shrink-0 text-ink-3 group-hover:text-wine" />
                        <div className="min-w-0 flex-1">
                          <div className="font-serif text-lg group-hover:text-wine">{s.title}</div>
                          <div className="line-clamp-1 text-xs text-ink-3">{s.situation}</div>
                        </div>
                        <LevelTag level={s.level} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            );
          })}
        </div>
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <Section title="Pronuncia" eyebrow="Pronunciation drills">
            <ul className="divide-y divide-line">
              {PRONUNCIATION_DRILLS.map((d) => (
                <li key={d.id}>
                  <Link to={`/speaking/drill/${d.id}`} className="group flex items-center gap-3 py-3">
                    <Mic className="h-4 w-4 shrink-0 text-ink-3 group-hover:text-wine" />
                    <div className="min-w-0 flex-1">
                      <div className="font-serif group-hover:text-wine">{d.title}</div>
                      <div className="text-xs text-ink-3">{d.focus}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Conversazioni" eyebrow="Past sessions">
            {practice.length === 0 ? (
              <p className="text-sm text-ink-3">Your conversations will be saved here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {practice.slice(0, 15).map((s) => (
                  <li key={s.id}>
                    <Link to={`/speaking/${s.scenarioId}`} className="group block py-2.5">
                      <div className="font-serif group-hover:text-wine">{s.title}</div>
                      <div className="text-xs text-ink-3">
                        {formatDate(s.updatedAt)} · {s.messages.filter((m) => m.role === "user").length} turns
                        {s.errorTags.length ? ` · ${s.errorTags.length} corrections` : ""}
                      </div>
                    </Link>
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
