import type { CardState, Rating, VocabWord, WordStatus } from "@/types";
import { DAY_MS, MIN_MS, dayKey, endOfDay } from "@/utils/date";

/**
 * Simplified SM-2 spaced repetition with Anki-style learning steps.
 *
 * - New / learning cards move through short steps (1 min → 10 min) before graduating.
 * - Review cards grow their interval by the ease factor; lapses send them back to relearning.
 * - A card with an interval of 21+ days counts as "mastered".
 */
export const LEARNING_STEPS_MIN = [1, 10];
export const RELEARNING_STEPS_MIN = [10];
export const GRADUATING_INTERVAL = 1; // days
export const EASY_INTERVAL = 4; // days
export const START_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MASTERED_INTERVAL = 21;

export function newCard(wordId: string, now: number): CardState {
  return {
    wordId,
    state: "learning",
    due: now,
    interval: 0,
    ease: START_EASE,
    step: 0,
    reps: 0,
    lapses: 0,
    lastReview: 0,
    introducedOn: dayKey(now),
  };
}

function fuzz(days: number): number {
  // Spread reviews slightly (±5%) so cards learnt together don't stay clustered.
  if (days < 3) return days;
  const f = 1 + (Math.random() * 0.1 - 0.05);
  return Math.max(1, Math.round(days * f));
}

/** Pure scheduling function: returns the next state of a card after a rating. */
export function schedule(card: CardState, rating: Rating, now: number, opts: { fuzz?: boolean } = {}): CardState {
  const c: CardState = { ...card, reps: card.reps + 1, lastReview: now };
  const days = (d: number) => (opts.fuzz === false ? d : fuzz(d));

  if (c.state === "learning" || c.state === "relearning") {
    const steps = c.state === "learning" ? LEARNING_STEPS_MIN : RELEARNING_STEPS_MIN;
    switch (rating) {
      case "again":
        c.step = 0;
        c.due = now + steps[0] * MIN_MS;
        return c;
      case "hard": {
        const cur = steps[Math.min(c.step, steps.length - 1)];
        const next = steps[Math.min(c.step + 1, steps.length - 1)];
        c.due = now + Math.round((cur + next) / 2) * MIN_MS;
        return c;
      }
      case "good":
        if (c.step + 1 < steps.length) {
          c.step += 1;
          c.due = now + steps[c.step] * MIN_MS;
          return c;
        }
        return graduate(c, now, c.state === "relearning" ? Math.max(1, c.interval) : GRADUATING_INTERVAL);
      case "easy":
        return graduate(c, now, c.state === "relearning" ? Math.max(1, c.interval) + 1 : EASY_INTERVAL);
    }
  }

  // Review state
  switch (rating) {
    case "again":
      c.lapses += 1;
      c.ease = Math.max(MIN_EASE, c.ease - 0.2);
      c.interval = Math.max(1, Math.round(c.interval * 0.3));
      c.state = "relearning";
      c.step = 0;
      c.due = now + RELEARNING_STEPS_MIN[0] * MIN_MS;
      return c;
    case "hard":
      c.ease = Math.max(MIN_EASE, c.ease - 0.15);
      c.interval = days(Math.max(c.interval + 1, Math.round(c.interval * 1.2)));
      break;
    case "good":
      c.interval = days(Math.max(c.interval + 1, Math.round(c.interval * c.ease)));
      break;
    case "easy":
      c.ease = c.ease + 0.15;
      c.interval = days(Math.max(c.interval + 2, Math.round(c.interval * c.ease * 1.3)));
      break;
  }
  c.due = dueAfterDays(now, c.interval);
  return c;
}

function graduate(c: CardState, now: number, interval: number): CardState {
  c.state = "review";
  c.step = 0;
  c.interval = interval;
  c.due = dueAfterDays(now, interval);
  return c;
}

/** Reviews become due at the start of the target day, so a card isn't "not yet due" at 9pm. */
function dueAfterDays(now: number, d: number): number {
  const target = new Date(now + d * DAY_MS);
  target.setHours(4, 0, 0, 0);
  return target.getTime();
}

export function statusOf(card: CardState | undefined): WordStatus {
  if (!card) return "new";
  if (card.state !== "review") return "learning";
  return card.interval >= MASTERED_INTERVAL ? "mastered" : "review";
}

export function isDue(card: CardState | undefined, now: number): boolean {
  return !!card && card.due <= now;
}

/** Describes the interval the next rating would produce, for button labels. */
export function previewInterval(card: CardState, rating: Rating, now: number): string {
  const next = schedule(card, rating, now, { fuzz: false });
  const ms = next.due - now;
  if (ms < 60 * MIN_MS) return `${Math.max(1, Math.round(ms / MIN_MS))} min`;
  if (ms < DAY_MS) return `${Math.round(ms / (60 * MIN_MS))} h`;
  const d = Math.round(ms / DAY_MS);
  if (d < 31) return `${d} d`;
  return `${(d / 30).toFixed(1)} mo`;
}

export interface SessionPlan {
  due: string[]; // word ids due for review (learning + review)
  fresh: string[]; // new word ids to introduce today
  dueTotal: number;
  newAllowance: number;
  throttled: boolean; // new words reduced because of review backlog
}

/**
 * Builds today's study queue.
 * New words per topic are capped by the topic's daily goal minus words already introduced today,
 * and reduced when the review backlog is large — so new words never pile up unchecked.
 */
export function planSession(params: {
  words: VocabWord[];
  cards: Map<string, CardState>;
  topicGoals: Record<string, number>;
  maxReviewsPerDay: number;
  now: number;
  topic?: string; // restrict to a topic
}): SessionPlan {
  const { words, cards, topicGoals, maxReviewsPerDay, now, topic } = params;
  const today = dayKey(now);
  const horizon = endOfDay(new Date(now));
  const pool = topic ? words.filter((w) => w.topic === topic) : words;

  const dueCards = pool
    .map((w) => cards.get(w.id))
    .filter((c): c is CardState => !!c && c.due <= horizon)
    .sort((a, b) => a.due - b.due);
  const dueTotal = dueCards.length;
  const due = dueCards.slice(0, maxReviewsPerDay).map((c) => c.wordId);

  // Workload guard: backlog above 70% of the review cap halves new words; above the cap, none.
  let factor = 1;
  if (dueTotal >= maxReviewsPerDay) factor = 0;
  else if (dueTotal >= maxReviewsPerDay * 0.7) factor = 0.5;

  const introducedToday = new Map<string, number>();
  for (const w of words) {
    const c = cards.get(w.id);
    if (c && c.introducedOn === today) introducedToday.set(w.topic, (introducedToday.get(w.topic) ?? 0) + 1);
  }

  const fresh: string[] = [];
  let newAllowance = 0;
  const topics = [...new Set(pool.map((w) => w.topic))];
  for (const t of topics) {
    const goal = Math.floor((topicGoals[t] ?? 0) * factor);
    const left = Math.max(0, goal - (introducedToday.get(t) ?? 0));
    newAllowance += left;
    const candidates = pool
      .filter((w) => w.topic === t && !cards.has(w.id))
      .sort((a, b) => levelRank(a.level) - levelRank(b.level));
    fresh.push(...candidates.slice(0, left).map((w) => w.id));
  }

  return { due, fresh, dueTotal, newAllowance, throttled: factor < 1 };
}

function levelRank(l: string): number {
  return ["A1", "A2", "B1", "B2", "C1", "C2"].indexOf(l);
}
