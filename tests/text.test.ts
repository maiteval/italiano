import { describe, expect, it } from "vitest";
import { checkAnswer, normalize, tokenize, wordCount } from "@/utils/text";
import { compareSpeech } from "@/services/speech";

describe("normalize / checkAnswer", () => {
  it("ignores case, punctuation and extra spaces", () => {
    expect(normalize("  Ciao,   Marco! ")).toBe("ciao marco");
  });

  it("treats typographic apostrophes like straight ones", () => {
    expect(checkAnswer("l’amico", ["l'amico"])).toBe("correct");
    expect(checkAnswer("l' amico", ["l'amico"])).toBe("correct");
  });

  it("accepts answers that only differ in accents, flagged as 'accent'", () => {
    expect(checkAnswer("perche", ["perché"])).toBe("accent");
    expect(checkAnswer("perché", ["perché"])).toBe("correct");
  });

  it("rejects wrong answers and accepts any listed alternative", () => {
    expect(checkAnswer("sono andato", ["ho andato"])).toBe("wrong");
    expect(checkAnswer("Sono andata", ["sono andato", "sono andata"])).toBe("correct");
  });
});

describe("text helpers", () => {
  it("counts words", () => {
    expect(wordCount("")).toBe(0);
    expect(wordCount(" Oggi  piove molto ")).toBe(3);
  });

  it("splits elisions as separate words", () => {
    const words = tokenize("L'amico è qui.").filter((t) => t.word).map((t) => t.text);
    expect(words).toEqual(["L'", "amico", "è", "qui"]);
  });

  it("compareSpeech marks words that were not recognised", () => {
    const r = compareSpeech("Mio nonno ha settantasette anni.", "mio nono ha settantasette anni");
    expect(r.map((w) => w.ok)).toEqual([true, false, true, true, true]);
  });
});
