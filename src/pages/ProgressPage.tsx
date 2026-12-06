import { Link } from "react-router-dom";
import { useProfile, useStats } from "@/hooks/useData";
import { topicName } from "@/data/topics";
import { SKILL_COLORS, SKILL_LABELS, MonthStrip, WeekChart } from "@/components/charts";
import { EmptyState, LevelTag, PageHeader, Progress, Section, Spinner, Stat, pct } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { formatDate } from "@/utils/date";
import { SKILLS } from "@/types";

function minutes(m: number): string {
  if (m < 60) return `${Math.round(m)} min`;
  return `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`;
}

export function ProgressPage() {
  useTitle("Progress");
  const profile = useProfile();
  const stats = useStats();
  if (!stats) return <Spinner label="Calculating…" />;

  const weekTotal = stats.week.reduce((a, d) => a + d.minutes, 0);
  const monthTotal = stats.month.reduce((a, d) => a + d.minutes, 0);
  const weekBySkill = SKILLS.map((s) => ({ skill: s, minutes: stats.week.reduce((a, d) => a + d.bySkill[s], 0) }));
  const topics = stats.vocab.byTopic.filter((t) => t.total > 0).sort((a, b) => b.learned / b.total - a.learned / a.total);

  return (
    <div>
      <PageHeader number="—" eyebrow="Progressi" title="Progress" subtitle="Accuracy comes from graded work only; time and activity are shown separately, so studying a lot is never mistaken for knowing a lot." />

      <div className="mb-14 grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4">
        <Stat label="Streak" value={`${stats.streak} ${stats.streak === 1 ? "day" : "days"}`} />
        <Stat label="This week" value={minutes(weekTotal)} note={`Goal ${profile.dailyMinutes * 7} min`} />
        <Stat label="Last 30 days" value={minutes(monthTotal)} note={`All time ${minutes(stats.totalMinutes)}`} />
        <Stat label="Words learned" value={stats.vocab.learned} note={`${stats.vocab.byStatus.mastered} mastered · ${stats.vocab.total} total`} />
      </div>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="Questa settimana" eyebrow="Study time by day">
          <WeekChart data={stats.week} goal={profile.dailyMinutes} />
          <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
            {weekBySkill.map(({ skill, minutes: m }) => (
              <li key={skill} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0" style={{ background: SKILL_COLORS[skill] }} />
                <span className="flex-1 text-ink-2">{SKILL_LABELS[skill]}</span>
                <span className="tabular-nums text-ink-3">{Math.round(m)}′</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Ultimi 30 giorni" eyebrow="Consistency">
          <MonthStrip data={stats.month} />
          <p className="mt-4 text-sm text-ink-3">{stats.month.filter((d) => d.minutes >= 1).length} active days out of 30.</p>
        </Section>
      </div>

      <Section title="Abilità" eyebrow="Skills · last 30 days">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-ink-3">
                <th className="py-2 font-normal">Skill</th>
                <th className="py-2 font-normal">Accuracy (graded work)</th>
                <th className="py-2 text-right font-normal">Samples</th>
                <th className="py-2 text-right font-normal">Activity</th>
              </tr>
            </thead>
            <tbody>
              {stats.skills.map((s) => (
                <tr key={s.skill} className="border-b border-line">
                  <td className="py-3 font-serif">{SKILL_LABELS[s.skill]}</td>
                  <td className="py-3 pr-6">
                    {s.accuracy == null ? (
                      <span className="text-ink-3">Not enough data yet</span>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Progress value={s.accuracy} tone={s.accuracy < 0.6 ? "wine" : "olive"} className="max-w-48 flex-1" />
                        <span className="tabular-nums">{pct(s.accuracy)}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 text-right tabular-nums text-ink-3">{s.samples}</td>
                  <td className="py-3 text-right tabular-nums text-ink-3">{s.activity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-3">Vocabulary accuracy = share of reviews not answered "Again" (needs ≥ 10 reviews). Writing accuracy is an estimate from the number of corrections per text. Speaking accuracy combines pronunciation-drill matches and conversation turns without corrections.</p>
      </Section>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="Livello" eyebrow={`Readiness to leave ${profile.level}`}>
          <div className="mb-4 flex items-center gap-3">
            <LevelTag level={profile.level} />
            <span className="text-ink-3">→</span>
            {stats.levelReadiness.next ? <LevelTag level={stats.levelReadiness.next} /> : <span className="text-sm">Top level</span>}
            {stats.levelReadiness.ready && <span className="chip !text-olive">Ready</span>}
          </div>
          <ul className="space-y-1.5 text-sm text-ink-2">
            {stats.levelReadiness.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {stats.levelReadiness.ready && (
            <p className="mt-4 text-sm">
              You can raise your level in{" "}
              <Link className="link" to="/settings">
                Settings
              </Link>
              .
            </p>
          )}
        </Section>
        <Section title="Punti deboli" eyebrow="Recurring mistakes · last 30 days">
          {stats.weakTags.length === 0 ? (
            <p className="text-sm text-ink-3">No recurring mistakes yet. They are detected from grammar exercises, quizzes, writing and conversation corrections.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.weakTags.map((w) => (
                <li key={w.tag} className="flex items-center gap-3 py-2.5">
                  <Link to={`/grammar/${w.tag}`} className="link flex-1 font-serif">
                    {w.title}
                  </Link>
                  <LevelTag level={w.level} />
                  <span className="w-16 text-right text-xs tabular-nums text-wine">{w.count} errors</span>
                </li>
              ))}
            </ul>
          )}
          {stats.a1Review && (
            <p className="mt-4 text-sm text-ink-2">
              A1 foundation to review:{" "}
              <Link className="link" to={`/grammar/${stats.a1Review.tag}`}>
                {stats.a1Review.title}
              </Link>
            </p>
          )}
        </Section>
      </div>

      <div className="grid gap-12 lg:grid-cols-2">
        <Section title="Vocabolario" eyebrow="By topic">
          {topics.length === 0 ? (
            <EmptyState title="No words yet" />
          ) : (
            <ul className="space-y-3">
              {topics.map((t) => (
                <li key={t.topic}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{topicName(t.topic)}</span>
                    <span className="tabular-nums text-ink-3">
                      {t.learned}/{t.total}
                      {t.mastered ? ` · ${t.mastered} mastered` : ""}
                    </span>
                  </div>
                  <Progress value={t.learned / t.total} />
                </li>
              ))}
            </ul>
          )}
        </Section>
        <div>
          <Section title="Per livello" eyebrow="Vocabulary by level">
            <ul className="space-y-3">
              {stats.vocab.byLevel
                .filter((l) => l.total > 0)
                .map((l) => (
                  <li key={l.level} className="flex items-center gap-3 text-sm">
                    <LevelTag level={l.level} />
                    <Progress value={l.learned / l.total} className="flex-1" />
                    <span className="w-16 text-right tabular-nums text-ink-3">
                      {l.learned}/{l.total}
                    </span>
                  </li>
                ))}
            </ul>
            <div className="mt-6 grid grid-cols-4 gap-4 text-center text-sm">
              {(["new", "learning", "review", "mastered"] as const).map((s) => (
                <div key={s}>
                  <div className="font-serif text-2xl">{stats.vocab.byStatus[s]}</div>
                  <div className="text-[11px] uppercase tracking-wider text-ink-3">{s}</div>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Altro" eyebrow="Other modules">
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-ink-3">Grammar lessons passed</dt>
              <dd className="text-right tabular-nums">
                {stats.grammar.lessonsCompleted}/{stats.grammar.lessonsTotal}
              </dd>
              <dt className="text-ink-3">Listening activities</dt>
              <dd className="text-right tabular-nums">
                {stats.listening.completed} · avg {pct(stats.listening.avgScore)}
              </dd>
              <dt className="text-ink-3">Texts submitted</dt>
              <dd className="text-right tabular-nums">
                {stats.writing.submitted} ({stats.writing.drafts} drafts)
              </dd>
              <dt className="text-ink-3">Last writing estimate</dt>
              <dd className="text-right">{stats.writing.lastEstimate ?? "—"}</dd>
              <dt className="text-ink-3">Conversations</dt>
              <dd className="text-right tabular-nums">
                {stats.speaking.sessions} · {stats.speaking.turns} turns
              </dd>
            </dl>
          </Section>
        </div>
      </div>

      <Section title="Letture" eyebrow={`Reading history · ${stats.reading.completed} completed · avg ${pct(stats.reading.avgScore)}`}>
        {stats.reading.history.length === 0 ? (
          <p className="text-sm text-ink-3">Completed readings and their quiz scores will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {stats.reading.history.slice(0, 20).map((h, i) => (
              <li key={i} className="flex items-center gap-4 py-2 text-sm">
                <span className="flex-1 font-serif">{h.title}</span>
                <span className="text-xs text-ink-3">{formatDate(h.ts)}</span>
                <span className={`w-12 text-right tabular-nums ${h.score < 0.6 ? "text-wine" : "text-olive"}`}>{pct(h.score)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
