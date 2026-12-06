import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Sparkles, Star } from "lucide-react";
import { db } from "@/database/db";
import { READINGS } from "@/data/readings";
import { AIError, aiRequest } from "@/services/ai";
import { useProfile } from "@/hooks/useData";
import { Field, LevelTag, Notice, PageHeader, Section, Spinner, Tabs } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import { formatDate } from "@/utils/date";
import type { Reading } from "@/types";

const FICTION = ["Short story", "Novel excerpt", "Mystery", "Romance", "Historical fiction", "Contemporary fiction", "Literary fiction"];
const NONFICTION = ["News", "Scientific article", "History", "Culture", "Psychology", "Society", "Travel", "Biography", "Technology", "Art"];

export function ReadingLibrary() {
  useTitle("Reading");
  const generated = useLiveQuery(() => db.generatedReadings.orderBy("createdAt").reverse().toArray(), []) ?? [];
  const results = useLiveQuery(() => db.readingResults.orderBy("ts").reverse().toArray(), []) ?? [];
  const favs = useLiveQuery(() => db.favorites.where("key").startsWith("reading:").primaryKeys(), []) ?? [];
  const [tab, setTab] = useState<"library" | "generate" | "history">("library");
  const [cat, setCat] = useState<"" | "fiction" | "non-fiction" | "favourites">("");

  const all = useMemo(() => [...READINGS, ...generated], [generated]);
  const best = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of results) m.set(r.readingId, Math.max(m.get(r.readingId) ?? 0, r.correct / r.total));
    return m;
  }, [results]);
  const favSet = new Set(favs.map((k) => String(k).slice(8)));
  const list = all.filter((r) => (cat === "favourites" ? favSet.has(r.id) : !cat || r.category === cat));

  return (
    <div>
      <PageHeader number="02" eyebrow="Lettura" title="Reading library" subtitle="Five-minute original texts. Tap any word for its translation, save new words to your vocabulary, then check your comprehension." />
      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "library", label: `Library (${all.length})` },
          { value: "generate", label: "Generate a text" },
          { value: "history", label: "Reading history" },
        ]}
      />

      {tab === "library" && (
        <>
          <div className="mb-8 flex flex-wrap gap-2">
            {(["", "fiction", "non-fiction", "favourites"] as const).map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`chip !px-3 !py-1 ${cat === c ? "!border-ink !text-ink" : ""}`}>
                {c === "" ? "All" : c === "fiction" ? "Fiction" : c === "non-fiction" ? "Non-fiction" : "★ Favourites"}
              </button>
            ))}
          </div>
          <div className="grid gap-x-10 gap-y-2 md:grid-cols-2">
            {list.map((r, i) => (
              <ReadingCard key={r.id} r={r} index={i} best={best.get(r.id)} fav={favSet.has(r.id)} />
            ))}
          </div>
          {list.length === 0 && <p className="text-sm text-ink-3">Nothing here yet.</p>}
        </>
      )}

      {tab === "generate" && <Generator />}

      {tab === "history" && (
        <Section>
          {results.length === 0 ? (
            <p className="text-sm text-ink-3">No comprehension tests completed yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium">Text</th>
                  <th className="py-2 text-right font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id} className="border-b border-line">
                    <td className="py-2 text-ink-3">{formatDate(r.ts)}</td>
                    <td className="py-2">
                      <Link to={`/reading/${r.readingId}`} className="font-serif hover:text-wine">
                        {all.find((x) => x.id === r.readingId)?.title ?? "Deleted text"}
                      </Link>
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {r.correct}/{r.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      )}
    </div>
  );
}

function ReadingCard({ r, index, best, fav }: { r: Reading; index: number; best?: number; fav: boolean }) {
  return (
    <Link to={`/reading/${r.id}`} className="group block border-b border-line py-6">
      <div className="flex items-center gap-2">
        <span className="eyebrow">
          {r.genre} · {r.minutes} min
        </span>
        <LevelTag level={r.level} />
        {r.generated && <span className="chip !text-[10px]">AI</span>}
        {fav && <Star className="h-3.5 w-3.5 fill-ochre text-ochre" />}
        {best != null && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-olive">
            <Check className="h-3 w-3" />
            {Math.round(best * 100)}%
          </span>
        )}
      </div>
      <h3 className="mt-2 font-serif text-2xl leading-tight group-hover:text-wine">
        <span className="mr-2 text-base italic text-ink-3">{String(index + 1).padStart(2, "0")}</span>
        {r.title}
      </h3>
      <p className="mt-2 line-clamp-2 font-serif text-[15px] italic text-ink-2">{r.paragraphs[0]}</p>
    </Link>
  );
}

function Generator() {
  const profile = useProfile();
  const navigate = useNavigate();
  const [genre, setGenre] = useState("Short story");
  const [topic, setTopic] = useState("");
  const [minutes, setMinutes] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await aiRequest("generateReading", { topic: topic || "a topic of your choice", genre, minutes }, "Reading");
      if (res.paragraphs.length < 2 || res.questions.length !== 5 || res.questions.some((q) => q.options.length !== 4 || q.answer < 0 || q.answer > 3)) {
        throw new AIError("invalid_output", "The generated text did not pass validation (5 questions × 4 options). Please try again.");
      }
      const reading: Reading = {
        id: `gen-${Date.now().toString(36)}`,
        title: res.title,
        author: "Generated by your AI tutor (original text)",
        category: res.category,
        genre,
        topic: topic || genre,
        level: profile.level,
        minutes,
        paragraphs: res.paragraphs,
        glossary: res.glossary,
        questions: res.questions,
        generated: true,
        createdAt: Date.now(),
      };
      await db.generatedReadings.put(reading);
      navigate(`/reading/${reading.id}`);
    } catch (e) {
      setError(e instanceof AIError ? e.message : "Generation failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section>
      <p className="mb-6 max-w-2xl text-sm text-ink-2">
        The tutor writes an original text at your level (<LevelTag level={profile.level} />) with a glossary and five comprehension questions. It is saved in your library so you can reread it offline.
      </p>
      <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
        <Field label="Genre">
          <select className="input" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <optgroup label="Fiction">
              {FICTION.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </optgroup>
            <optgroup label="Non-fiction">
              {NONFICTION.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </optgroup>
          </select>
        </Field>
        <Field label="Reading time">
          <select className="input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {[3, 5, 7, 10].map((m) => (
              <option key={m} value={m}>
                {m} minutes
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Topic" hint="E.g. «un mercato a Palermo», «la storia del caffè», «un mistero in treno».">
            <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Optional — leave empty for a surprise" />
          </Field>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button className="btn" onClick={generate} disabled={busy}>
          {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />} {busy ? "Writing your text…" : "Generate reading"}
        </button>
        {busy && <span className="text-xs text-ink-3">This can take up to a minute.</span>}
      </div>
      {error && (
        <div className="mt-4 max-w-2xl">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </Section>
  );
}
