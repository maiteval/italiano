import { useMemo, useState } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import { VOCABULARY } from "@/data/vocabulary";
import { AIError, aiRequest } from "@/services/ai";
import { tokenize } from "@/utils/text";
import { AddWordModal } from "@/pages/vocabulary/VocabularyPage";
import { AudioButton } from "./AudioButton";
import { Spinner } from "./ui";
import type { VocabWord } from "@/types";

interface Lookup {
  word: string;
  sentence: string;
  es?: string;
  source?: "glossary" | "vocabulary" | "ai";
  lemma?: string;
  note?: string;
}

function sentenceAround(paragraph: string, word: string): string {
  const parts = paragraph.split(/(?<=[.!?…])\s+/);
  return parts.find((p) => p.includes(word)) ?? paragraph.slice(0, 200);
}

/**
 * Renders Italian paragraphs where every word is clickable. A click shows the Spanish meaning from
 * the text's glossary or the built-in vocabulary; otherwise the AI tutor can translate it in context.
 */
export function InteractiveText({ paragraphs, glossary, topic, className = "prose-it" }: { paragraphs: string[]; glossary: { it: string; es: string }[]; topic: string; className?: string }) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState<Partial<VocabWord> | null>(null);

  const index = useMemo(() => {
    const m = new Map<string, { es: string; it: string; source: "glossary" | "vocabulary" }>();
    for (const v of VOCABULARY) m.set(v.it.toLowerCase(), { es: v.es, it: v.it, source: "vocabulary" });
    for (const g of glossary) {
      const key = g.it.toLowerCase();
      m.set(key, { es: g.es, it: g.it, source: "glossary" });
      // Multi-word glossary entries are also reachable from each of their words.
      const ws = key.split(/\s+/);
      if (ws.length > 1) for (const w of ws) if (w.length > 3 && !m.has(w)) m.set(w, { es: g.es, it: g.it, source: "glossary" });
    }
    return m;
  }, [glossary]);

  function open(word: string, paragraph: string) {
    const clean = word.replace(/'$/, "").toLowerCase();
    const hit = index.get(clean) ?? index.get(word.toLowerCase());
    setErr(null);
    setLookup({ word: word.replace(/'$/, ""), sentence: sentenceAround(paragraph, word), es: hit?.es, source: hit?.source, lemma: hit?.it });
  }

  async function translate() {
    if (!lookup) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await aiRequest("translateWord", { word: lookup.word, sentence: lookup.sentence }, "Reading");
      setLookup({ ...lookup, es: r.es, lemma: r.lemma, note: [r.pos, r.note].filter(Boolean).join(" · "), source: "ai" });
    } catch (e) {
      setErr(e instanceof AIError ? e.message : "Translation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <div className={className}>
        {paragraphs.map((p, i) => (
          <p key={i} className="mb-5">
            {tokenize(p).map((t, j) =>
              t.word ? (
                <span
                  key={j}
                  role="button"
                  tabIndex={0}
                  onClick={() => open(t.text, p)}
                  onKeyDown={(e) => e.key === "Enter" && open(t.text, p)}
                  className={`cursor-pointer rounded-[2px] transition-colors hover:bg-wine-soft ${lookup?.word === t.text.replace(/'$/, "") ? "bg-wine-soft" : ""}`}
                >
                  {t.text}
                </span>
              ) : (
                <span key={j}>{t.text}</span>
              ),
            )}
          </p>
        ))}
      </div>

      {lookup && (
        <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md border border-line bg-card p-5 shadow-xl fade-up lg:bottom-8" role="dialog" aria-label={`Translation of ${lookup.word}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-serif text-2xl">{lookup.lemma ?? lookup.word}</span>
              <AudioButton text={lookup.lemma ?? lookup.word} />
            </div>
            <button onClick={() => setLookup(null)} aria-label="Close" className="text-ink-3 hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
          {lookup.es ? (
            <p className="mt-2 text-lg">
              {lookup.es}
              <span className="ml-2 text-[11px] uppercase tracking-wider text-ink-3">{lookup.source === "ai" ? "AI · in context" : lookup.source}</span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-ink-3">Not in the glossary.</p>
          )}
          {lookup.note && <p className="mt-1 text-xs text-ink-2">{lookup.note}</p>}
          <p className="mt-3 border-l-2 border-line pl-3 font-serif text-sm italic text-ink-2">{lookup.sentence}</p>
          {err && <p className="mt-2 text-xs text-wine">{err}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {lookup.source !== "ai" && (
              <button className="btn-ghost btn-sm" onClick={translate} disabled={busy}>
                {busy ? <Spinner /> : <Sparkles className="h-3.5 w-3.5" />} Translate in context
              </button>
            )}
            <button
              className="btn btn-sm"
              onClick={() => setAdding({ it: lookup.lemma ?? lookup.word, es: lookup.es ?? "", topic, example: { it: lookup.sentence, es: "" } })}
            >
              <Plus className="h-3.5 w-3.5" /> Save to my vocabulary
            </button>
          </div>
        </div>
      )}
      <AddWordModal open={!!adding} onClose={() => setAdding(null)} initial={adding ?? undefined} />
    </div>
  );
}
