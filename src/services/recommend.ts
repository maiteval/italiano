import { db } from "@/database/db";
import { GRAMMAR_LESSONS } from "@/data/grammar";
import { READINGS } from "@/data/readings";
import { LISTENING } from "@/data/listening";
import { WRITING_PROMPTS } from "@/data/writing";
import { SCENARIOS } from "@/data/speaking";
import type { Profile, Skill } from "@/types";
import { SKILLS } from "@/types";
import type { Stats } from "./analytics";

export interface Recommendation {
  skill: Skill;
  target: number; // minutes planned today
  done: number; // minutes studied today
  title: string;
  detail: string;
  to: string;
}

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Builds today's plan from the configurable schedule, pointing each skill at a concrete next activity. */
export async function buildPlan(profile: Profile, stats: Stats): Promise<Recommendation[]> {
  const [readDone, listenDone, writingDone, grammarResults] = await Promise.all([
    db.readingResults.toArray().then((r) => new Set(r.map((x) => x.readingId))),
    db.listeningResults.toArray().then((r) => new Set(r.map((x) => x.activityId))),
    db.writing.toArray().then((r) => new Set(r.map((x) => x.promptId))),
    db.grammarResults.toArray(),
  ]);
  const lvl = LEVEL_ORDER.indexOf(profile.level);
  const atOrBelow = (l: string) => LEVEL_ORDER.indexOf(l) <= lvl;
  const best = new Map<string, number>();
  for (const g of grammarResults) best.set(g.lessonId, Math.max(best.get(g.lessonId) ?? 0, g.correct / g.total));

  const recs: Recommendation[] = [];
  for (const skill of SKILLS) {
    const target = profile.schedule[skill] ?? 0;
    if (target <= 0) continue;
    const done = Math.round(stats.todayMinutes[skill]);
    let title = "";
    let detail = "";
    let to = `/${skill}`;
    switch (skill) {
      case "vocabulary":
        if (stats.vocab.due > 0) {
          title = `Review ${stats.vocab.due} due word${stats.vocab.due === 1 ? "" : "s"}`;
          detail = "Spaced repetition keeps them in long-term memory.";
        } else {
          title = "Learn today's new words";
          detail = "New words are introduced according to your per-topic goals.";
        }
        to = "/vocabulary/study";
        break;
      case "grammar": {
        const weak = stats.a1Review ?? stats.weakTags.find((w) => GRAMMAR_LESSONS.some((l) => l.id === w.tag)) ?? null;
        if (weak) {
          title = `Review: ${weak.title}`;
          detail = `You made ${weak.count} recent mistakes related to this topic.`;
          to = `/grammar/${weak.tag}`;
        } else {
          const next = GRAMMAR_LESSONS.find((l) => l.level === profile.level && (best.get(l.id) ?? 0) < 0.8) ?? GRAMMAR_LESSONS.find((l) => atOrBelow(l.level) && (best.get(l.id) ?? 0) < 0.8);
          title = next ? next.title : "Practise freely with the grammar tutor";
          detail = next ? next.summary : "All lessons at your level are mastered.";
          to = next ? `/grammar/${next.id}` : "/grammar";
        }
        break;
      }
      case "reading": {
        const next = READINGS.find((r) => r.level === profile.level && !readDone.has(r.id)) ?? READINGS.find((r) => !readDone.has(r.id));
        title = next ? next.title : "Generate a new reading";
        detail = next ? `${next.genre} · ${next.minutes} min` : "All library texts read — create a new one with the tutor.";
        to = next ? `/reading/${next.id}` : "/reading";
        break;
      }
      case "listening": {
        const next = LISTENING.find((l) => l.level === profile.level && !listenDone.has(l.id)) ?? LISTENING.find((l) => !listenDone.has(l.id));
        title = next ? next.title : "Generate a new dialogue";
        detail = next ? next.description : "Everything completed — repeat one at faster speed or generate new audio.";
        to = next ? `/listening/${next.id}` : "/listening";
        break;
      }
      case "writing": {
        const next = WRITING_PROMPTS.find((w) => atOrBelow(w.level) && !writingDone.has(w.id));
        title = next ? next.title : "Free writing";
        detail = next ? `${next.kind} · ${next.minWords}–${next.maxWords} words` : "Write about anything you like.";
        to = next ? `/writing/${next.id}` : "/writing/w-libero";
        break;
      }
      case "speaking": {
        const pick = SCENARIOS.filter((s) => atOrBelow(s.level));
        const s = pick[new Date().getDate() % pick.length];
        title = s.title;
        detail = "Conversation with the AI tutor (voice or text).";
        to = `/speaking/${s.id}`;
        break;
      }
    }
    recs.push({ skill, target, done, title, detail, to });
  }
  return recs;
}

/** The single most useful next step: an A1 gap first, then the first unfinished planned skill. */
export function nextActivity(plan: Recommendation[], stats: Stats): Recommendation | null {
  if (stats.a1Review) {
    const g = plan.find((p) => p.skill === "grammar");
    if (g) return g;
  }
  return plan.find((p) => p.done < p.target) ?? null;
}
