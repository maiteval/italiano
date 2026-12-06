import { describe, expect, it } from "vitest";
import { MASTERED_INTERVAL, newCard, planSession, schedule, statusOf } from "@/services/srs";
import { DAY_MS, MIN_MS } from "@/utils/date";
import type { CardState, VocabWord } from "@/types";

const NOW = new Date(2026, 5, 15, 10, 0, 0).getTime();

function word(id: string, topic = "food", level: VocabWord["level"] = "A2"): VocabWord {
  return { id, it: id, es: id, pos: "noun", topic, level, example: { it: "", es: "" } };
}

describe("schedule", () => {
  it("moves a new card through the learning steps before graduating", () => {
    let c = newCard("w", NOW);
    c = schedule(c, "good", NOW, { fuzz: false });
    expect(c.state).toBe("learning");
    expect(c.due - NOW).toBe(10 * MIN_MS);
    c = schedule(c, "good", NOW, { fuzz: false });
    expect(c.state).toBe("review");
    expect(c.interval).toBe(1);
    expect(statusOf(c)).toBe("review");
  });

  it("'again' during learning resets to the first step", () => {
    let c = schedule(newCard("w", NOW), "good", NOW, { fuzz: false });
    c = schedule(c, "again", NOW, { fuzz: false });
    expect(c.step).toBe(0);
    expect(c.due - NOW).toBe(1 * MIN_MS);
  });

  it("'easy' graduates immediately with a longer interval", () => {
    const c = schedule(newCard("w", NOW), "easy", NOW, { fuzz: false });
    expect(c.state).toBe("review");
    expect(c.interval).toBe(4);
  });

  it("grows review intervals by the ease factor and lapses into relearning", () => {
    let c: CardState = { ...newCard("w", NOW), state: "review", interval: 10, ease: 2.5 };
    c = schedule(c, "good", NOW, { fuzz: false });
    expect(c.interval).toBe(25);
    expect(statusOf(c)).toBe("mastered");
    expect(c.due).toBeGreaterThan(NOW + 24 * DAY_MS);
    c = schedule(c, "again", NOW, { fuzz: false });
    expect(c.state).toBe("relearning");
    expect(c.lapses).toBe(1);
    expect(c.ease).toBeCloseTo(2.3);
    expect(c.interval).toBeLessThan(MASTERED_INTERVAL);
    expect(statusOf(c)).toBe("learning");
  });

  it("never lets ease fall below the minimum", () => {
    let c: CardState = { ...newCard("w", NOW), state: "review", interval: 5, ease: 1.35 };
    for (let i = 0; i < 5; i++) c = schedule({ ...c, state: "review" }, "hard", NOW, { fuzz: false });
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
  });

  it("does not mutate the input card", () => {
    const c = newCard("w", NOW);
    const copy = { ...c };
    schedule(c, "good", NOW);
    expect(c).toEqual(copy);
  });
});

describe("planSession", () => {
  const words = Array.from({ length: 30 }, (_, i) => word(`f${i}`, "food")).concat(Array.from({ length: 30 }, (_, i) => word(`t${i}`, "travel")));

  it("introduces new words up to each topic's daily goal", () => {
    const p = planSession({ words, cards: new Map(), topicGoals: { food: 5, travel: 3 }, maxReviewsPerDay: 100, now: NOW });
    expect(p.fresh.filter((id) => id.startsWith("f"))).toHaveLength(5);
    expect(p.fresh.filter((id) => id.startsWith("t"))).toHaveLength(3);
    expect(p.throttled).toBe(false);
  });

  it("subtracts words already introduced today", () => {
    const cards = new Map([["f0", newCard("f0", NOW)], ["f1", newCard("f1", NOW)]]);
    const p = planSession({ words, cards, topicGoals: { food: 5 }, maxReviewsPerDay: 100, now: NOW });
    expect(p.fresh).toHaveLength(3);
    expect(p.fresh).not.toContain("f0");
  });

  it("halves new words when the review backlog is large and stops them at the cap", () => {
    const due = (id: string): [string, CardState] => [id, { ...newCard(id, NOW - 5 * DAY_MS), state: "review", interval: 3, due: NOW - DAY_MS, introducedOn: "2026-01-01" }];
    const cards = new Map(Array.from({ length: 8 }, (_, i) => due(`t${i}`)));
    const half = planSession({ words, cards, topicGoals: { food: 6 }, maxReviewsPerDay: 10, now: NOW });
    expect(half.throttled).toBe(true);
    expect(half.fresh).toHaveLength(3);
    const none = planSession({ words, cards, topicGoals: { food: 6 }, maxReviewsPerDay: 8, now: NOW });
    expect(none.fresh).toHaveLength(0);
    expect(none.due).toHaveLength(8);
  });

  it("restricts to a single topic when requested", () => {
    const p = planSession({ words, cards: new Map(), topicGoals: { food: 5, travel: 3 }, maxReviewsPerDay: 100, now: NOW, topic: "travel" });
    expect(p.fresh.every((id) => id.startsWith("t"))).toBe(true);
  });
});
