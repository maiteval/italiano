import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, RotateCcw } from "lucide-react";
import { useProfile, useStats } from "@/hooks/useData";
import { buildPlan, nextActivity, type Recommendation } from "@/services/recommend";
import { getLastLocation } from "@/services/settings";
import { WeekChart, SKILL_LABELS } from "@/components/charts";
import { LevelTag, Notice, Progress, Section, Stat, pct } from "@/components/ui";
import { useTitle } from "@/components/Layout";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 13) return "Buongiorno";
  if (h < 18) return "Buon pomeriggio";
  return "Buonasera";
}

export function Dashboard() {
  useTitle("Home");
  const profile = useProfile();
  const stats = useStats();
  const [plan, setPlan] = useState<Recommendation[]>([]);
  const last = getLastLocation();

  useEffect(() => {
    if (stats) void buildPlan(profile, stats).then(setPlan);
  }, [profile, stats]);

  const goal = profile.dailyMinutes;
  const today = stats?.todayTotal ?? 0;
  const next = stats ? nextActivity(plan, stats) : null;
  const dateLine = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <header className="mb-12 fade-up">
        <div className="eyebrow">{dateLine}</div>
        <h1 className="display mt-3">
          {greeting()}
          {profile.name ? `, ${profile.name}` : ""}.
        </h1>
        <p className="mt-3 max-w-xl font-serif text-lg italic text-ink-2">Ogni giorno un passo. Here is your notebook for today.</p>
        <div className="rule mt-6" />
      </header>

      {/* Key figures */}
      <div className="mb-12 grid grid-cols-2 gap-8 md:grid-cols-5">
        <Stat label="Level" value={<span className="flex items-center gap-2">{profile.level}</span>} note={`Target ${profile.targetLevel}`} />
        <Stat label="Today" value={`${Math.round(today)}′`} note={`of ${goal}′ goal`} />
        <Stat label="Streak" value={<span className="inline-flex items-center gap-1">{stats?.streak ?? 0}<Flame className="h-5 w-5 text-wine" /></span>} note="days in a row" />
        <Stat label="Words learned" value={stats?.vocab.learned ?? 0} note={`${stats?.vocab.due ?? 0} due today`} />
        <Stat label="Lessons" value={stats?.grammar.lessonsCompleted ?? 0} note={`of ${stats?.grammar.lessonsTotal ?? 0} completed`} />
      </div>
      <Progress value={today / Math.max(1, goal)} tone="wine" className="mb-12" />

      {stats?.a1Review && (
        <div className="mb-8">
          <Notice>
            You've made {stats.a1Review.count} recent mistakes on an A1 topic: <strong>{stats.a1Review.title}</strong>.{" "}
            <Link to={`/grammar/${stats.a1Review.tag}`} className="link">
              A quick review is recommended
            </Link>
            .
          </Notice>
        </div>
      )}

      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        {/* Next + plan */}
        <div>
          {next && (
            <Link to={next.to} className="group mb-10 block border border-ink bg-ink p-6 text-paper transition-colors hover:bg-ink-2">
              <div className="eyebrow !text-paper/60">Recommended next · {SKILL_LABELS[next.skill]}</div>
              <div className="mt-2 flex items-end justify-between gap-4">
                <div>
                  <div className="font-serif text-2xl">{next.title}</div>
                  <div className="mt-1 text-sm text-paper/70">{next.detail}</div>
                </div>
                <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}
          {!next && plan.length > 0 && (
            <div className="mb-10 border border-olive/50 bg-olive-soft p-6">
              <div className="font-serif text-2xl">Fatto per oggi! 🌿</div>
              <p className="mt-1 text-sm text-ink-2">You completed today's planned study. Anything extra is a bonus.</p>
            </div>
          )}

          <Section title="Today's plan" eyebrow="Il piano di oggi" actions={<Link to="/settings#schedule" className="text-xs text-ink-3 hover:text-ink">Configure</Link>}>
            <ul className="divide-y divide-line">
              {plan.map((p) => (
                <li key={p.skill}>
                  <Link to={p.to} className="group flex items-center gap-4 py-4">
                    <div className="w-24 shrink-0">
                      <div className="text-xs font-medium text-ink">{SKILL_LABELS[p.skill]}</div>
                      <div className="text-[11px] tabular-nums text-ink-3">
                        {Math.min(p.done, p.target)}/{p.target} min
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-serif text-[17px] group-hover:text-wine">{p.title}</div>
                      <Progress value={p.done / p.target} className="mt-2" tone={p.done >= p.target ? "olive" : "ink"} />
                    </div>
                    <ArrowRight className="h-4 w-4 text-ink-3 group-hover:text-wine" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-3">Skills with 0 minutes in your schedule are skipped. You don't have to do everything every day.</p>
          </Section>

          {last && (
            <Section title="Continue where you left off" eyebrow="Riprendi">
              <Link to={last.path} className="group flex items-center justify-between border border-line px-4 py-3 hover:border-ink-3">
                <span className="flex items-center gap-3">
                  <RotateCcw className="h-4 w-4 text-ink-3" />
                  <span className="font-serif text-lg">{last.label}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-ink-3 group-hover:text-wine" />
              </Link>
            </Section>
          )}
        </div>

        {/* Right column */}
        <div>
          <Section title="This week" eyebrow="La settimana">
            {stats && <WeekChart data={stats.week} goal={goal} />}
          </Section>

          <Section title="Six skills" eyebrow="Le sei abilità" actions={<Link to="/progress" className="text-xs text-ink-3 hover:text-ink">Details</Link>}>
            <ul className="space-y-4">
              {stats?.skills.map((s) => (
                <li key={s.skill}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span>{SKILL_LABELS[s.skill]}</span>
                    <span className="text-xs tabular-nums text-ink-3">
                      accuracy {pct(s.accuracy)} · {s.activity} done (30d)
                    </span>
                  </div>
                  <Progress value={s.accuracy ?? 0} tone={s.accuracy != null && s.accuracy < 0.6 ? "wine" : "olive"} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-3">Accuracy comes from graded work only — completing activities alone does not raise it.</p>
          </Section>

          {!profile.placement && (
            <Section>
              <div className="border border-line p-5">
                <div className="eyebrow">Optional</div>
                <div className="mt-1 font-serif text-xl">Placement test</div>
                <p className="mt-1 text-sm text-ink-2">24 questions (A1–B1) to find gaps and calibrate your recommendations.</p>
                <Link to="/placement" className="link mt-3 inline-block text-sm">
                  Take the test →
                </Link>
              </div>
            </Section>
          )}
          {stats?.levelReadiness.ready && stats.levelReadiness.next && (
            <Notice tone="success">
              Your results show you're ready to move up to <LevelTag level={stats.levelReadiness.next} />. You can change your level in{" "}
              <Link to="/settings" className="link">
                Settings
              </Link>
              .
            </Notice>
          )}
        </div>
      </div>
    </div>
  );
}
