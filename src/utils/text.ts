/** Normalises an answer for lenient comparison: case, accents on request, punctuation, spacing, apostrophes. */
export function normalize(s: string, opts: { keepAccents?: boolean } = {}): string {
  let t = s
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?;:«»"“”()¡¿]/g, " ")
    .replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (!opts.keepAccents) t = t.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return t;
}

export type MatchResult = "correct" | "accent" | "wrong";

/** Exact match → correct; match only when ignoring accents → "accent" (counted correct, with a note). */
export function checkAnswer(input: string, accepted: string[]): MatchResult {
  const strict = normalize(input, { keepAccents: true });
  if (accepted.some((a) => normalize(a, { keepAccents: true }) === strict)) return "correct";
  const loose = normalize(input);
  if (accepted.some((a) => normalize(a) === loose)) return "accent";
  return "wrong";
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = [...arr];
  let s = seed ?? Math.floor(Math.random() * 1e9);
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/** Splits Italian text into word / non-word tokens, keeping elisions like "l'amico" as l' + amico. */
export function tokenize(text: string): { text: string; word: boolean }[] {
  const re = /([A-Za-zÀ-ÖØ-öø-ÿ]+'?)/g;
  const out: { text: string; word: boolean }[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), word: false });
    out.push({ text: m[0], word: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false });
  return out;
}
