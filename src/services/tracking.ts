import { db } from "@/database/db";
import type { CEFR, Skill, StudyEvent } from "@/types";
import { dayKey } from "@/utils/date";

/** Records a completed learning activity (used for history, streaks and analytics). */
export async function logEvent(e: Omit<StudyEvent, "ts" | "date" | "id">): Promise<void> {
  const ts = Date.now();
  await db.events.add({ ...e, ts, date: dayKey(ts) });
}

/** Records a mistake tagged with the grammar lesson it relates to, feeding weakness detection. */
export async function logMistake(skill: Skill, tag: string, level: CEFR, detail?: string): Promise<void> {
  await db.mistakes.add({ ts: Date.now(), skill, tag, level, detail });
}

/** Adds active study seconds for a skill on today's date. */
export async function addStudySeconds(skill: Skill, seconds: number): Promise<void> {
  if (seconds <= 0) return;
  const date = dayKey();
  await db.transaction("rw", db.studyTime, async () => {
    const row = await db.studyTime.get([date, skill]);
    await db.studyTime.put({ date, skill, seconds: (row?.seconds ?? 0) + Math.round(seconds) });
  });
}
