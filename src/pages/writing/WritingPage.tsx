import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/database/db";
import { WRITING_PROMPTS } from "@/data/writing";
import { LevelTag, PageHeader, Section } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { formatDate } from "@/utils/date";

export function WritingPage() {
  useTitle("Writing");
  const entries = useLiveQuery(() => db.writing.orderBy("updatedAt").reverse().toArray(), []) ?? [];
  const kinds = [...new Set(WRITING_PROMPTS.map((p) => p.kind))];
  const doneIds = new Set(entries.filter((e) => e.status === "submitted").map((e) => e.promptId));

  return (
    <div>
      <PageHeader
        number="05"
        eyebrow="Scrittura"
        title="Writing"
        subtitle="Write in Italian, save drafts automatically, and send your text to the AI tutor for a detailed correction with explanations in Spanish."
      />
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {kinds.map((k) => (
            <Section key={k} title={k}>
              <ul className="divide-y divide-line">
                {WRITING_PROMPTS.filter((p) => p.kind === k).map((p) => (
                  <li key={p.id}>
                    <Link to={`/writing/${p.id}`} className="group flex items-center gap-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-serif text-lg group-hover:text-wine">{p.title}</div>
                        <div className="line-clamp-1 text-xs text-ink-3">{p.instructions}</div>
                      </div>
                      <span className="hidden text-xs text-ink-3 sm:inline">
                        {p.minWords}–{p.maxWords} words
                      </span>
                      <LevelTag level={p.level} />
                      {doneIds.has(p.id) && <span className="text-xs text-olive">✓</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ))}
        </div>
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <Section title="Il mio quaderno" eyebrow="Writing history">
            {entries.length === 0 ? (
              <p className="text-sm text-ink-3">Your texts and corrections will appear here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {entries.slice(0, 30).map((e) => (
                  <li key={e.id}>
                    <Link to={`/writing/${e.promptId}?entry=${e.id}`} className="group block py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif group-hover:text-wine">{e.title}</span>
                        <span className={`text-[11px] ${e.status === "submitted" ? "text-olive" : "text-ink-3"}`}>{e.status === "submitted" ? e.correction?.estimatedLevel ?? "sent" : "draft"}</span>
                      </div>
                      <div className="text-xs text-ink-3">
                        {formatDate(e.updatedAt)} · {e.wordCount} words{e.correction ? ` · ${e.correction.corrections.length} corrections` : ""}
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
