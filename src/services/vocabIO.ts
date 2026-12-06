import { db } from "@/database/db";
import type { CEFR, PartOfSpeech, VocabWord } from "@/types";
import { slug } from "@/utils/text";

/** Exports words as CSV (it;es;topic;level;pos;example_it;example_es). */
export function wordsToCSV(words: VocabWord[]): string {
  const esc = (s = "") => `"${s.replace(/"/g, '""')}"`;
  const head = "it;es;topic;level;pos;article;plural;example_it;example_es";
  const rows = words.map((w) => [w.it, w.es, w.topic, w.level, w.pos, w.article ?? "", w.plural ?? "", w.example.it, w.example.es].map(esc).join(";"));
  return [head, ...rows].join("\n");
}

function parseCSVLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const POS = ["noun", "verb", "adj", "adv", "expr", "prep", "conj", "pron"];

/** Imports CSV (; or , separated, header required with at least it and es columns) or JSON arrays of words. */
export async function importWords(text: string, fallbackTopic: string): Promise<number> {
  let items: Partial<VocabWord & { example_it: string; example_es: string }>[] = [];
  const trimmed = text.trim();
  if (trimmed.startsWith("[")) {
    items = JSON.parse(trimmed);
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    const sep = lines[0].includes(";") ? ";" : lines[0].includes("\t") ? "\t" : ",";
    const head = parseCSVLine(lines[0], sep).map((h) => h.toLowerCase());
    if (!head.includes("it") || !head.includes("es")) throw new Error("The first line must be a header with at least the columns «it» and «es».");
    items = lines.slice(1).map((l) => {
      const cells = parseCSVLine(l, sep);
      return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""]));
    });
  }
  const words: VocabWord[] = items
    .filter((r) => r.it && r.es)
    .map((r) => {
      const ex = (r.example as VocabWord["example"] | undefined) ?? { it: r.example_it ?? "", es: r.example_es ?? "" };
      return {
        id: `custom-${slug(String(r.it))}-${Math.random().toString(36).slice(2, 6)}`,
        it: String(r.it),
        es: String(r.es),
        topic: r.topic || fallbackTopic,
        level: (LEVELS.includes(String(r.level)) ? r.level : "A2") as CEFR,
        pos: (POS.includes(String(r.pos)) ? r.pos : "expr") as PartOfSpeech,
        article: r.article || undefined,
        plural: r.plural || undefined,
        example: { it: ex.it || "", es: ex.es || "" },
        custom: true,
      };
    });
  await db.customWords.bulkPut(words);
  return words.length;
}
