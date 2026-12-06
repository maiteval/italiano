import type { GrammarLesson, LessonOutline } from "@/types";
import { GRAMMAR_A1 } from "./grammar-a1";
import { GRAMMAR_A2 } from "./grammar-a2";
import { ADVANCED_OUTLINES, GRAMMAR_B1 } from "./grammar-b1";

export const GRAMMAR_LESSONS: GrammarLesson[] = [...GRAMMAR_A1, ...GRAMMAR_A2, ...GRAMMAR_B1];
export { ADVANCED_OUTLINES };

export function findLesson(id: string): GrammarLesson | undefined {
  return GRAMMAR_LESSONS.find((l) => l.id === id);
}

export function findOutline(id: string): LessonOutline | undefined {
  return ADVANCED_OUTLINES.find((l) => l.id === id);
}

/** Human title for any lesson id (static, outline or unknown). */
export function lessonTitle(id: string): string {
  return findLesson(id)?.title ?? findOutline(id)?.title ?? id;
}

/** All lesson ids the AI may recommend. */
export const ALL_LESSON_IDS = [...GRAMMAR_LESSONS.map((l) => l.id), ...ADVANCED_OUTLINES.map((l) => l.id)];
