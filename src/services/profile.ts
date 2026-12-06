import { db } from "@/database/db";
import { TOPICS } from "@/data/topics";
import type { Profile, Skill } from "@/types";

export const DEFAULT_SCHEDULE: Record<Skill, number> = {
  vocabulary: 10,
  grammar: 5,
  reading: 10,
  listening: 10,
  writing: 0,
  speaking: 5,
};

export function defaultTopicGoals(): Record<string, number> {
  const goals: Record<string, number> = {};
  for (const t of TOPICS) goals[t.id] = 0;
  // A sensible A2 start: three active topics, ~15 new words/day in total.
  goals.everyday = 6;
  goals.food = 5;
  goals.travel = 4;
  return goals;
}

export function defaultProfile(): Profile {
  return {
    id: "me",
    name: "",
    level: "A2",
    targetLevel: "C2",
    goals: "Reach B1 with confident everyday conversation, then keep progressing toward C2.",
    dailyMinutes: 40,
    schedule: { ...DEFAULT_SCHEDULE },
    topicGoals: defaultTopicGoals(),
    maxReviewsPerDay: 120,
    vocabPreferences: { showExampleFirst: false, autoPlayAudio: false },
    createdAt: Date.now(),
  };
}

/** Loads the profile, creating it on first launch and filling any fields added in later versions. */
export async function ensureProfile(): Promise<Profile> {
  const existing = await db.profile.get("me");
  if (existing) {
    const merged: Profile = {
      ...defaultProfile(),
      ...existing,
      schedule: { ...DEFAULT_SCHEDULE, ...existing.schedule },
      topicGoals: { ...defaultTopicGoals(), ...existing.topicGoals },
    };
    return merged;
  }
  const p = defaultProfile();
  await db.profile.put(p);
  return p;
}

export async function saveProfile(patch: Partial<Profile>): Promise<void> {
  const p = await ensureProfile();
  await db.profile.put({ ...p, ...patch, id: "me" });
}
