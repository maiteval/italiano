import { db } from "@/database/db";
import { VOCABULARY } from "@/data/vocabulary";
import { GRAMMAR_LESSONS, lessonTitle } from "@/data/grammar";
import { READINGS } from "@/data/readings";
import { LISTENING } from "@/data/listening";
import { TOPICS } from "@/data/topics";
import { statusOf } from "./srs";
import type { CEFR, CardState, Profile, Skill, VocabWord, WordStatus } from "@/types";
import { CEFR_LEVELS, SKILLS } from "@/types";
import { addDays, dayKey, endOfDay, lastDays } from "@/utils/date";

export async function allWords(): Promise<VocabWord[]> {
  const custom = await db.customWords.toArray();
  return [...VOCABULARY, ...custom];
}

export async function cardMap(): Promise<Map<string, CardState>> {
  const cards = await db.cards.toArray();
  return new Map(cards.map((c) => [c.wordId, c]));
}

export interface SkillPerformance {
  skill: Skill;
  accuracy: number | null; // 0..1 from recent graded work; null = not enough data
  samples: number;
  activity: number; // completed items in the last 30 days (volume, not proficiency)
}

export interface Stats {
  streak: number;
  todayMinutes: Record<Skill, number>;
  todayTotal: number;
  week: { date: string; minutes: number; bySkill: Record<Skill, number> }[];
  month: { date: string; minutes: number }[];
  totalMinutes: number;
  vocab: {
    total: number;
    byStatus: Record<WordStatus, number>;
    due: number;
    learned: number; // graduated to review at least once
    byTopic: { topic: string; total: number; learned: number; mastered: number }[];
    byLevel: { level: CEFR; total: number; learned: number }[];
  };
  reading: { completed: number; uniqueTexts: number; avgScore: number | null; history: { title: string; score: number; ts: number }[] };
  grammar: { lessonsCompleted: number; lessonsTotal: number; accuracy: number | null; byLesson: Map<string, { best: number; attempts: number }> };
  listening: { completed: number; avgScore: number | null };
  writing: { submitted: number; drafts: number; lastEstimate: string | null };
  speaking: { sessions: number; turns: number };
  skills: SkillPerformance[];
  weakTags: { tag: string; title: string; count: number; level: CEFR }[];
  a1Review: { tag: string; title: string; count: number } | null;
  levelReadiness: { ready: boolean; reasons: string[]; next: CEFR | null };
}

function emptySkillMap(): Record<Skill, number> {
  return Object.fromEntries(SKILLS.map((s) => [s, 0])) as Record<Skill, number>;
}

function avg(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

export async function computeStats(profile?: Profile): Promise<Stats> {
  const now = Date.now();
  const today = dayKey(now);
  const since30 = now - 30 * 86_400_000;

  const [times, events, words, cards, readingResults, grammarResults, listeningResults, writing, conversations, mistakes, genReadings] = await Promise.all([
    db.studyTime.toArray(),
    db.events.where("ts").above(since30 - 60 * 86_400_000).toArray(),
    allWords(),
    cardMap(),
    db.readingResults.orderBy("ts").toArray(),
    db.grammarResults.orderBy("ts").toArray(),
    db.listeningResults.toArray(),
    db.writing.toArray(),
    db.conversations.toArray(),
    db.mistakes.where("ts").above(now - 30 * 86_400_000).toArray(),
    db.generatedReadings.toArray(),
  ]);

  // ---- time ----
  const byDate = new Map<string, Record<Skill, number>>();
  for (const t of times) {
    const m = byDate.get(t.date) ?? emptySkillMap();
    m[t.skill] += t.seconds / 60;
    byDate.set(t.date, m);
  }
  const todayMinutes = byDate.get(today) ?? emptySkillMap();
  const sum = (r: Record<Skill, number>) => Object.values(r).reduce((a, b) => a + b, 0);
  const week = lastDays(7).map((d) => {
    const bySkill = byDate.get(d) ?? emptySkillMap();
    return { date: d, minutes: sum(bySkill), bySkill };
  });
  const month = lastDays(30).map((d) => ({ date: d, minutes: sum(byDate.get(d) ?? emptySkillMap()) }));
  const totalMinutes = [...byDate.values()].reduce((a, r) => a + sum(r), 0);

  // ---- streak: consecutive days with ≥1 min studied or an activity logged ----
  const activeDays = new Set<string>();
  for (const [d, r] of byDate) if (sum(r) >= 1) activeDays.add(d);
  for (const e of events) activeDays.add(e.date);
  let streak = 0;
  let cursor = new Date();
  if (!activeDays.has(dayKey(cursor))) cursor = addDays(cursor, -1); // today not yet studied: streak still alive
  while (activeDays.has(dayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  // ---- vocabulary ----
  const byStatus: Record<WordStatus, number> = { new: 0, learning: 0, review: 0, mastered: 0 };
  let due = 0;
  const horizon = endOfDay();
  const topicAgg = new Map<string, { total: number; learned: number; mastered: number }>();
  const levelAgg = new Map<CEFR, { total: number; learned: number }>();
  for (const w of words) {
    const c = cards.get(w.id);
    const st = statusOf(c);
    byStatus[st]++;
    if (c && c.due <= horizon) due++;
    const learned = st === "review" || st === "mastered";
    const t = topicAgg.get(w.topic) ?? { total: 0, learned: 0, mastered: 0 };
    t.total++;
    if (learned) t.learned++;
    if (st === "mastered") t.mastered++;
    topicAgg.set(w.topic, t);
    const l = levelAgg.get(w.level) ?? { total: 0, learned: 0 };
    l.total++;
    if (learned) l.learned++;
    levelAgg.set(w.level, l);
  }
  const vocabLearned = byStatus.review + byStatus.mastered;

  // ---- reading ----
  const readingTitle = (id: string) => READINGS.find((r) => r.id === id)?.title ?? genReadings.find((r) => r.id === id)?.title ?? id;
  const readingScores = readingResults.map((r) => r.correct / r.total);

  // ---- grammar ----
  const byLesson = new Map<string, { best: number; attempts: number }>();
  for (const g of grammarResults) {
    const cur = byLesson.get(g.lessonId) ?? { best: 0, attempts: 0 };
    cur.best = Math.max(cur.best, g.correct / g.total);
    cur.attempts++;
    byLesson.set(g.lessonId, cur);
  }
  const lessonsCompleted = [...byLesson.values()].filter((l) => l.best >= 0.6).length;
  const recentGrammar = grammarResults.slice(-15);
  const grammarAcc = recentGrammar.length ? recentGrammar.reduce((a, g) => a + g.correct, 0) / recentGrammar.reduce((a, g) => a + g.total, 0) : null;

  // ---- listening / writing / speaking ----
  const listeningScores = listeningResults.map((r) => r.correct / r.total);
  const submitted = writing.filter((w) => w.status === "submitted");
  const lastWithEstimate = submitted.filter((w) => w.correction).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const turns = conversations.reduce((a, c) => a + c.messages.filter((m) => m.role === "user").length, 0);

  // ---- skill performance (accuracy from graded work, separate from volume) ----
  const recentEvents = events.filter((e) => e.ts > since30);
  const reviewEvents = recentEvents.filter((e) => e.kind === "review" && e.score != null);
  const speakingEvents = recentEvents.filter((e) => e.skill === "speaking" && e.score != null);
  const writingCorrected = submitted.filter((w) => w.correction && w.updatedAt > since30);
  const writingAcc = writingCorrected.length
    ? avg(writingCorrected.map((w) => Math.max(0, 1 - w.correction!.corrections.length / Math.max(3, w.wordCount / 8))))
    : null;
  const skills: SkillPerformance[] = [
    { skill: "vocabulary", accuracy: reviewEvents.length >= 10 ? avg(reviewEvents.map((e) => e.score!)) : null, samples: reviewEvents.length, activity: reviewEvents.length },
    { skill: "reading", accuracy: avg(readingScores.slice(-8)), samples: Math.min(8, readingScores.length), activity: readingResults.filter((r) => r.ts > since30).length },
    { skill: "grammar", accuracy: grammarAcc, samples: recentGrammar.length, activity: grammarResults.filter((g) => g.ts > since30).length },
    { skill: "listening", accuracy: avg(listeningScores.slice(-8)), samples: Math.min(8, listeningScores.length), activity: listeningResults.filter((r) => r.ts > since30).length },
    { skill: "writing", accuracy: writingAcc, samples: writingCorrected.length, activity: submitted.filter((w) => w.updatedAt > since30).length },
    { skill: "speaking", accuracy: speakingEvents.length >= 3 ? avg(speakingEvents.map((e) => e.score!)) : null, samples: speakingEvents.length, activity: conversations.filter((c) => c.updatedAt > since30).length },
  ];

  // ---- weaknesses ----
  const tagCounts = new Map<string, number>();
  for (const m of mistakes) tagCounts.set(m.tag, (tagCounts.get(m.tag) ?? 0) + 1);
  const weakTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag, count]) => ({ tag, count, title: lessonTitle(tag), level: (GRAMMAR_LESSONS.find((l) => l.id === tag)?.level ?? "A2") as CEFR }));
  const a1 = weakTags.find((w) => w.level === "A1" && w.count >= 3) ?? null;

  // ---- level readiness: demonstrated performance, not completion ----
  const level = profile?.level ?? "A2";
  const levelLessons = GRAMMAR_LESSONS.filter((l) => l.level === level);
  const masteredAtLevel = levelLessons.filter((l) => (byLesson.get(l.id)?.best ?? 0) >= 0.8).length;
  const readingAtLevel = readingResults.filter((r) => {
    const lv = READINGS.find((x) => x.id === r.readingId)?.level ?? genReadings.find((x) => x.id === r.readingId)?.level;
    return lv === level;
  });
  const readingAtLevelAvg = avg(readingAtLevel.map((r) => r.correct / r.total));
  const listeningAtLevel = listeningResults.filter((r) => LISTENING.find((x) => x.id === r.activityId)?.level === level);
  const listeningAtLevelAvg = avg(listeningAtLevel.map((r) => r.correct / r.total));
  const levelWords = levelAgg.get(level);
  const reasons: string[] = [];
  const grammarOk = levelLessons.length > 0 && masteredAtLevel / levelLessons.length >= 0.75;
  reasons.push(`Grammar: ${masteredAtLevel}/${levelLessons.length} ${level} lessons at ≥80%${grammarOk ? " ✓" : " (need 75%)"}`);
  const readingOk = readingAtLevel.length >= 4 && (readingAtLevelAvg ?? 0) >= 0.8;
  reasons.push(`Reading: ${readingAtLevel.length} ${level} texts, avg ${readingAtLevelAvg == null ? "—" : Math.round(readingAtLevelAvg * 100) + "%"}${readingOk ? " ✓" : " (need 4 texts ≥80%)"}`);
  const listeningOk = listeningAtLevel.length >= 3 && (listeningAtLevelAvg ?? 0) >= 0.75;
  reasons.push(`Listening: ${listeningAtLevel.length} ${level} activities, avg ${listeningAtLevelAvg == null ? "—" : Math.round(listeningAtLevelAvg * 100) + "%"}${listeningOk ? " ✓" : " (need 3 ≥75%)"}`);
  const vocabOk = !!levelWords && levelWords.learned / levelWords.total >= 0.6;
  reasons.push(`Vocabulary: ${levelWords?.learned ?? 0}/${levelWords?.total ?? 0} ${level} words learned${vocabOk ? " ✓" : " (need 60%)"}`);
  const idx = CEFR_LEVELS.indexOf(level);
  const next = idx < CEFR_LEVELS.length - 1 ? CEFR_LEVELS[idx + 1] : null;

  return {
    streak,
    todayMinutes,
    todayTotal: sum(todayMinutes),
    week,
    month,
    totalMinutes,
    vocab: {
      total: words.length,
      byStatus,
      due,
      learned: vocabLearned,
      byTopic: TOPICS.map((t) => ({ topic: t.id, ...(topicAgg.get(t.id) ?? { total: 0, learned: 0, mastered: 0 }) })),
      byLevel: CEFR_LEVELS.map((l) => ({ level: l, ...(levelAgg.get(l) ?? { total: 0, learned: 0 }) })).filter((l) => l.total > 0),
    },
    reading: {
      completed: readingResults.length,
      uniqueTexts: new Set(readingResults.map((r) => r.readingId)).size,
      avgScore: avg(readingScores),
      history: readingResults.slice(-10).reverse().map((r) => ({ title: readingTitle(r.readingId), score: r.correct / r.total, ts: r.ts })),
    },
    grammar: { lessonsCompleted, lessonsTotal: GRAMMAR_LESSONS.length, accuracy: grammarAcc, byLesson },
    listening: { completed: listeningResults.length, avgScore: avg(listeningScores) },
    writing: { submitted: submitted.length, drafts: writing.length - submitted.length, lastEstimate: lastWithEstimate?.correction?.estimatedLevel ?? null },
    speaking: { sessions: conversations.length, turns },
    skills,
    weakTags,
    a1Review: a1 ? { tag: a1.tag, title: a1.title, count: a1.count } : null,
    levelReadiness: { ready: grammarOk && readingOk && listeningOk && vocabOk && !!next, reasons, next },
  };
}
