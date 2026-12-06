import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Play, Plus, Search, Star, Trash2, Upload } from "lucide-react";
import { db } from "@/database/db";
import { VOCABULARY } from "@/data/vocabulary";
import { TOPICS, topicName } from "@/data/topics";
import { statusOf } from "@/services/srs";
import { saveProfile } from "@/services/profile";
import { importWords, wordsToCSV } from "@/services/vocabIO";
import { downloadJSON } from "@/services/backup";
import { useProfile, useStats } from "@/hooks/useData";
import { AudioButton } from "@/components/AudioButton";
import { EmptyState, Field, LevelTag, Modal, Notice, PageHeader, Progress, Section, Stat, Tabs } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { CEFR, PartOfSpeech, VocabWord, WordStatus } from "@/types";
import { CEFR_LEVELS } from "@/types";
import { slug } from "@/utils/text";
import { WordBack } from "./StudyPage";

const STATUS_LABEL: Record<WordStatus, string> = { new: "New", learning: "Learning", review: "Learned", mastered: "Mastered" };

export function VocabularyPage() {
  useTitle("Vocabulary");
  const profile = useProfile();
  const stats = useStats();
  const [tab, setTab] = useState<"topics" | "dictionary">("topics");
  const custom = useLiveQuery(() => db.customWords.toArray(), []) ?? [];
  const cards = useLiveQuery(() => db.cards.toArray(), []) ?? [];
  const favs = useLiveQuery(() => db.favorites.where("key").startsWith("word:").primaryKeys(), []) ?? [];
  const cardMap = useMemo(() => new Map(cards.map((c) => [c.wordId, c])), [cards]);
  const favSet = useMemo(() => new Set(favs.map((k) => String(k).slice(5))), [favs]);
  const words = useMemo(() => [...VOCABULARY, ...custom], [custom]);

  const [q, setQ] = useState("");
  const [topicF, setTopicF] = useState("");
  const [levelF, setLevelF] = useState("");
  const [statusF, setStatusF] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [open, setOpen] = useState<VocabWord | null>(null);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return words.filter((w) => {
      if (needle && !w.it.toLowerCase().includes(needle) && !w.es.toLowerCase().includes(needle)) return false;
      if (topicF && w.topic !== topicF) return false;
      if (levelF && w.level !== levelF) return false;
      if (statusF && statusOf(cardMap.get(w.id)) !== statusF) return false;
      if (onlyFav && !favSet.has(w.id)) return false;
      return true;
    });
  }, [words, q, topicF, levelF, statusF, onlyFav, cardMap, favSet]);

  const totalGoal = Object.values(profile.topicGoals).reduce((a, b) => a + b, 0);

  async function setGoal(topic: string, n: number) {
    await saveProfile({ topicGoals: { ...profile.topicGoals, [topic]: Math.max(0, Math.min(50, n)) } });
  }

  async function toggleFav(id: string) {
    const key = `word:${id}`;
    if (favSet.has(id)) await db.favorites.delete(key);
    else await db.favorites.put({ key, ts: Date.now() });
  }

  return (
    <div>
      <PageHeader
        number="01"
        eyebrow="Lessico"
        title="Vocabulary"
        subtitle="Flashcards with spaced repetition. Each topic has its own daily goal for new words; reviews always come first so the workload stays manageable."
        actions={
          <Link to="/vocabulary/study" className="btn">
            <Play className="h-4 w-4" /> Study now
          </Link>
        }
      />

      <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-5">
        <Stat label="Due today" value={stats?.vocab.due ?? "—"} />
        <Stat label="New" value={stats?.vocab.byStatus.new ?? "—"} note="not yet studied" />
        <Stat label="Learning" value={stats?.vocab.byStatus.learning ?? "—"} />
        <Stat label="Learned" value={stats?.vocab.byStatus.review ?? "—"} />
        <Stat label="Mastered" value={stats?.vocab.byStatus.mastered ?? "—"} note="interval ≥ 21 days" />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "topics", label: "Topics & daily goals" },
          { value: "dictionary", label: `Personal dictionary (${words.length})` },
        ]}
      />

      {tab === "topics" && (
        <Section>
          <p className="mb-5 text-sm text-ink-2">
            New words per day: <strong>{totalGoal}</strong> in total. Set a topic to 0 to pause it. When reviews pile up (over {Math.round(profile.maxReviewsPerDay * 0.7)}), new words are automatically reduced.
          </p>
          <div className="divide-y divide-line border-y border-line">
            {TOPICS.map((t) => {
              const agg = stats?.vocab.byTopic.find((b) => b.topic === t.id);
              const goal = profile.topicGoals[t.id] ?? 0;
              return (
                <div key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-4 py-4 sm:grid-cols-[1.4fr_1fr_auto_auto]">
                  <div>
                    <div className="font-serif text-lg">{t.nameIt}</div>
                    <div className="text-xs text-ink-3">{t.name}</div>
                  </div>
                  <div className="hidden sm:block">
                    <div className="mb-1 text-[11px] text-ink-3">
                      {agg?.learned ?? 0}/{agg?.total ?? 0} learned · {agg?.mastered ?? 0} mastered
                    </div>
                    <Progress value={agg && agg.total ? agg.learned / agg.total : 0} />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-ink-2">
                    <input type="number" min={0} max={50} value={goal} onChange={(e) => setGoal(t.id, Number(e.target.value))} className="input w-16 !py-1 text-center" aria-label={`New words per day for ${t.name}`} />
                    / day
                  </label>
                  <Link to={`/vocabulary/study?topic=${t.id}`} className="btn-ghost btn-sm hidden sm:inline-flex">
                    Study
                  </Link>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {tab === "dictionary" && (
        <Section>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-3" />
              <input className="input pl-9" placeholder="Search Italian or Spanish…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search vocabulary" />
            </div>
            <select className="input w-auto" value={topicF} onChange={(e) => setTopicF(e.target.value)} aria-label="Filter by topic">
              <option value="">All topics</option>
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select className="input w-auto" value={levelF} onChange={(e) => setLevelF(e.target.value)} aria-label="Filter by level">
              <option value="">All levels</option>
              {CEFR_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <select className="input w-auto" value={statusF} onChange={(e) => setStatusF(e.target.value)} aria-label="Filter by status">
              <option value="">Any status</option>
              {(Object.keys(STATUS_LABEL) as WordStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <button className={`btn-ghost ${onlyFav ? "!border-ochre !text-ochre" : ""}`} onClick={() => setOnlyFav((f) => !f)} aria-pressed={onlyFav}>
              <Star className="h-4 w-4" /> Favourites
            </button>
          </div>
          <div className="mb-5 flex flex-wrap gap-2">
            <button className="btn-ghost btn-sm" onClick={() => setAdding(true)}>
              <Plus className="h-3.5 w-3.5" /> New flashcard
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setImporting(true)}>
              <Upload className="h-3.5 w-3.5" /> Import
            </button>
            <button className="btn-ghost btn-sm" onClick={() => downloadText(wordsToCSV(filtered), "italiano-vocabulary.csv")}>
              <Download className="h-3.5 w-3.5" /> Export CSV ({filtered.length})
            </button>
            <button className="btn-ghost btn-sm" onClick={() => downloadJSON(filtered, "italiano-vocabulary.json")}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No words match these filters." />
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {filtered.slice(0, 300).map((w) => {
                const st = statusOf(cardMap.get(w.id));
                return (
                  <li key={w.id} className="flex items-center gap-3 py-3">
                    <button onClick={() => toggleFav(w.id)} aria-label={favSet.has(w.id) ? "Remove from favourites" : "Add to favourites"} className="text-ink-3 hover:text-ochre">
                      <Star className={`h-4 w-4 ${favSet.has(w.id) ? "fill-ochre text-ochre" : ""}`} />
                    </button>
                    <button onClick={() => setOpen(w)} className="min-w-0 flex-1 text-left">
                      <span className="font-serif text-lg">
                        {w.article && w.pos === "noun" ? <span className="text-ink-3">{w.article}{w.article.endsWith("'") ? "" : " "}</span> : null}
                        {w.it}
                      </span>
                      <span className="ml-3 text-sm text-ink-2">{w.es}</span>
                    </button>
                    <span className="hidden text-xs text-ink-3 md:inline">{topicName(w.topic)}</span>
                    <LevelTag level={w.level} />
                    <span className={`w-16 text-right text-[11px] ${st === "mastered" ? "text-olive" : st === "new" ? "text-ink-3" : "text-ink-2"}`}>{STATUS_LABEL[st]}</span>
                    <AudioButton text={w.it} />
                  </li>
                );
              })}
            </ul>
          )}
          {filtered.length > 300 && <p className="mt-3 text-xs text-ink-3">Showing the first 300 results — refine the search to see more.</p>}
        </Section>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? open.it : ""}>
        {open && (
          <div>
            <WordBack w={open} />
            {open.custom && (
              <button
                className="btn-ghost btn-sm mt-6 !text-wine"
                onClick={async () => {
                  await db.customWords.delete(open.id);
                  await db.cards.delete(open.id);
                  setOpen(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete this personal word
              </button>
            )}
          </div>
        )}
      </Modal>
      <AddWordModal open={adding} onClose={() => setAdding(false)} />
      <ImportModal open={importing} onClose={() => setImporting(false)} />
    </div>
  );
}

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function AddWordModal({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Partial<VocabWord> }) {
  const [form, setForm] = useState({ it: "", es: "", topic: "everyday", level: "A2" as CEFR, pos: "noun" as PartOfSpeech, article: "", exIt: "", exEs: "" });
  const [saved, setSaved] = useState(false);
  const key = `${open}-${initial?.it ?? ""}`;
  const lastKey = useRef("");
  if (open && lastKey.current !== key) {
    lastKey.current = key;
    setForm({ it: initial?.it ?? "", es: initial?.es ?? "", topic: initial?.topic ?? "everyday", level: (initial?.level as CEFR) ?? "A2", pos: (initial?.pos as PartOfSpeech) ?? "noun", article: initial?.article ?? "", exIt: initial?.example?.it ?? "", exEs: initial?.example?.es ?? "" });
    setSaved(false);
  }
  async function save() {
    const id = `custom-${slug(form.it)}-${Date.now().toString(36)}`;
    await db.customWords.put({
      id,
      it: form.it.trim(),
      es: form.es.trim(),
      topic: form.topic,
      level: form.level,
      pos: form.pos,
      article: form.article.trim() || undefined,
      example: { it: form.exIt.trim(), es: form.exEs.trim() },
      custom: true,
    });
    setSaved(true);
    setTimeout(onClose, 700);
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Modal open={open} onClose={onClose} title="New flashcard">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Italian *">
          <input className="input font-serif" value={form.it} onChange={set("it")} autoFocus />
        </Field>
        <Field label="Spanish *">
          <input className="input" value={form.es} onChange={set("es")} />
        </Field>
        <Field label="Topic">
          <select className="input" value={form.topic} onChange={set("topic")}>
            {TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Type">
            <select className="input" value={form.pos} onChange={set("pos")}>
              {["noun", "verb", "adj", "adv", "expr", "prep", "conj", "pron"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Article">
            <input className="input" value={form.article} onChange={set("article")} placeholder="il" />
          </Field>
          <Field label="Level">
            <select className="input" value={form.level} onChange={set("level")}>
              {CEFR_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Example (Italian)">
          <input className="input font-serif" value={form.exIt} onChange={set("exIt")} />
        </Field>
        <Field label="Example (Spanish)">
          <input className="input" value={form.exEs} onChange={set("exEs")} />
        </Field>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-olive">Saved ✓</span>}
        <button className="btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn" disabled={!form.it.trim() || !form.es.trim() || saved} onClick={save}>
          Save flashcard
        </button>
      </div>
    </Modal>
  );
}

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("everyday");
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  async function run() {
    try {
      const n = await importWords(text, topic);
      setMsg({ tone: "success", text: `${n} words imported into your personal dictionary.` });
      setText("");
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Import failed." });
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Import vocabulary" wide>
      <p className="mb-3 text-sm text-ink-2">
        Paste CSV (separated by <code>;</code>, <code>,</code> or tab) with a header row containing at least <code>it</code> and <code>es</code>. Optional columns: topic, level, pos, article, plural, example_it, example_es. A JSON array exported from this app also works.
      </p>
      <textarea className="input h-48 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder={"it;es;example_it;example_es\nla finestra;la ventana;Apri la finestra.;Abre la ventana."} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="text-sm text-ink-2">
          Default topic{" "}
          <select className="input ml-2 inline-block w-auto" value={topic} onChange={(e) => setTopic(e.target.value)}>
            {TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="btn-ghost btn-sm cursor-pointer">
          <Upload className="h-3.5 w-3.5" /> Load file
          <input type="file" accept=".csv,.txt,.json,.tsv" className="hidden" onChange={async (e) => setText((await e.target.files?.[0]?.text()) ?? "")} />
        </label>
        <button className="btn ml-auto" disabled={!text.trim()} onClick={run}>
          Import
        </button>
      </div>
      {msg && (
        <div className="mt-4">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
    </Modal>
  );
}
