import { describe, expect, it } from "vitest";
import { VOCABULARY } from "@/data/vocabulary";
import { READINGS } from "@/data/readings";
import { GRAMMAR_LESSONS, ADVANCED_OUTLINES, findLesson } from "@/data/grammar";
import { LISTENING } from "@/data/listening";
import { WRITING_PROMPTS } from "@/data/writing";
import { SCENARIOS, PRONUNCIATION_DRILLS } from "@/data/speaking";
import { PLACEMENT, scorePlacement } from "@/data/placement";
import { TOPICS } from "@/data/topics";
import type { MCQuestion } from "@/types";

function checkMC(q: MCQuestion, where: string) {
  expect(q.options, `${where}: 4 options`).toHaveLength(4);
  expect(q.answer, `${where}: answer index`).toBeGreaterThanOrEqual(0);
  expect(q.answer, `${where}: answer index`).toBeLessThan(4);
  expect(new Set(q.options).size, `${where}: distinct options`).toBe(4);
}

function unique(ids: string[]) {
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  expect(dup).toEqual([]);
}

describe("seed content", () => {
  it("has at least 200 vocabulary words with unique ids and known topics", () => {
    expect(VOCABULARY.length).toBeGreaterThanOrEqual(200);
    unique(VOCABULARY.map((w) => w.id));
    const topics = new Set(TOPICS.map((t) => t.id));
    for (const w of VOCABULARY) {
      expect(topics.has(w.topic), `${w.id} topic ${w.topic}`).toBe(true);
      expect(w.it && w.es && w.example.it && w.example.es, `${w.id} fields`).toBeTruthy();
      if (w.pos === "noun") expect(w.gender, `${w.id} gender`).toBeDefined();
    }
  });

  it("has at least 10 readings, each with 5 four-option questions", () => {
    expect(READINGS.length).toBeGreaterThanOrEqual(10);
    unique(READINGS.map((r) => r.id));
    for (const r of READINGS) {
      expect(r.questions, r.id).toHaveLength(5);
      r.questions.forEach((q, i) => checkMC(q, `${r.id} q${i + 1}`));
      expect(r.paragraphs.length).toBeGreaterThan(0);
      expect(r.minutes).toBeGreaterThan(0);
    }
    expect(READINGS.some((r) => r.category === "fiction")).toBe(true);
    expect(READINGS.some((r) => r.category === "non-fiction")).toBe(true);
  });

  it("has A1 review and A2 grammar lessons with valid exercises", () => {
    unique([...GRAMMAR_LESSONS.map((l) => l.id), ...ADVANCED_OUTLINES.map((l) => l.id)]);
    expect(GRAMMAR_LESSONS.filter((l) => l.level === "A1").length).toBeGreaterThanOrEqual(5);
    expect(GRAMMAR_LESSONS.filter((l) => l.level === "A2").length).toBeGreaterThanOrEqual(10);
    for (const l of GRAMMAR_LESSONS) {
      expect(l.exercises.length, l.id).toBeGreaterThanOrEqual(5);
      l.exercises.forEach((ex, i) => {
        const where = `${l.id} ex${i + 1}`;
        expect(ex.explain, where).toBeTruthy();
        switch (ex.type) {
          case "mc":
            expect(ex.answer, where).toBeGreaterThanOrEqual(0);
            expect(ex.answer, where).toBeLessThan(ex.options.length);
            break;
          case "order":
            expect(ex.words.length, where).toBeGreaterThan(1);
            break;
          default:
            expect(ex.answers.length, where).toBeGreaterThan(0);
            expect(ex.answers.every((a) => a.trim().length > 0), where).toBe(true);
        }
      });
    }
  });

  it("has listening dialogues with valid speakers and questions", () => {
    expect(LISTENING.length).toBeGreaterThanOrEqual(5);
    unique(LISTENING.map((a) => a.id));
    for (const a of LISTENING) {
      for (const line of a.lines) expect(a.speakers[line.s], `${a.id} speaker ${line.s}`).toBeDefined();
      expect(a.questions.length).toBeGreaterThanOrEqual(3);
      a.questions.forEach((q, i) => checkMC(q, `${a.id} q${i + 1}`));
    }
  });

  it("has at least 20 writing prompts and 20 speaking scenarios", () => {
    expect(WRITING_PROMPTS.length).toBeGreaterThanOrEqual(20);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(20);
    unique(WRITING_PROMPTS.map((p) => p.id));
    unique([...SCENARIOS.map((s) => s.id), ...PRONUNCIATION_DRILLS.map((d) => d.id)]);
    for (const p of WRITING_PROMPTS) expect(p.minWords).toBeLessThan(p.maxWords);
  });

  it("links every placement question to an existing lesson", () => {
    PLACEMENT.forEach((q, i) => {
      checkMC(q, `placement q${i + 1}`);
      if (q.tag !== "vocab") expect(findLesson(q.tag), `placement tag ${q.tag}`).toBeDefined();
    });
  });
});

describe("scorePlacement", () => {
  it("returns A1 for an empty test and B2 for a perfect one", () => {
    expect(scorePlacement(PLACEMENT.map(() => -1)).level).toBe("A1");
    const perfect = scorePlacement(PLACEMENT.map((q) => q.answer));
    expect(perfect.level).toBe("B2");
    expect(perfect.gaps).toEqual([]);
  });

  it("stops at the first level that is not passed", () => {
    const answers = PLACEMENT.map((q) => (q.level === "A2" ? -1 : q.answer));
    expect(scorePlacement(answers).level).toBe("A2");
  });
});
