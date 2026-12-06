import type { Skill } from "@/types";
import { formatShortDay } from "@/utils/date";

export const SKILL_COLORS: Record<Skill, string> = {
  vocabulary: "var(--c-olive)",
  grammar: "var(--c-wine)",
  reading: "var(--c-ink)",
  listening: "var(--c-ochre)",
  writing: "var(--c-ink-3)",
  speaking: "color-mix(in srgb, var(--c-olive) 55%, var(--c-paper))",
};

export const SKILL_LABELS: Record<Skill, string> = {
  vocabulary: "Vocabulary",
  reading: "Reading",
  grammar: "Grammar",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
};

/** Stacked weekly bars: minutes per day, split by skill. */
export function WeekChart({ data, goal }: { data: { date: string; minutes: number; bySkill: Record<Skill, number> }[]; goal: number }) {
  const max = Math.max(goal, ...data.map((d) => d.minutes), 10);
  const h = 140;
  return (
    <div>
      <div className="relative flex h-[160px] items-end gap-3" aria-label="Minutes studied per day, last 7 days" role="img">
        <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-wine/40" style={{ bottom: `${(goal / max) * h + 20}px` }}>
          <span className="absolute -top-4 right-0 text-[10px] text-wine">goal {goal}′</span>
        </div>
        {data.map((d) => {
          let acc = 0;
          return (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div className="relative w-full max-w-[38px]" style={{ height: h }}>
                {(Object.keys(d.bySkill) as Skill[]).map((s) => {
                  const v = d.bySkill[s];
                  if (v <= 0) return null;
                  const seg = (v / max) * h;
                  const el = <div key={s} title={`${SKILL_LABELS[s]}: ${Math.round(v)} min`} className="absolute inset-x-0" style={{ bottom: acc, height: seg, background: SKILL_COLORS[s] }} />;
                  acc += seg;
                  return el;
                })}
                {d.minutes < 0.5 && <div className="absolute inset-x-0 bottom-0 h-px bg-line" />}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-ink-3">{formatShortDay(d.date)}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {(Object.keys(SKILL_COLORS) as Skill[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
            <span className="h-2 w-2" style={{ background: SKILL_COLORS[s] }} />
            {SKILL_LABELS[s]}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Thin 30-day activity strip. */
export function MonthStrip({ data }: { data: { date: string; minutes: number }[] }) {
  const max = Math.max(...data.map((d) => d.minutes), 10);
  return (
    <div className="flex h-16 items-end gap-[3px]" role="img" aria-label="Minutes studied per day, last 30 days">
      {data.map((d) => (
        <div key={d.date} title={`${d.date}: ${Math.round(d.minutes)} min`} className="flex-1 bg-olive/80" style={{ height: `${Math.max(d.minutes > 0 ? 6 : 2, (d.minutes / max) * 100)}%`, opacity: d.minutes > 0 ? 1 : 0.25 }} />
      ))}
    </div>
  );
}
