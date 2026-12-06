import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Star } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/database/db";
import { allWords, cardMap } from "@/services/analytics";
import { newCard, planSession, previewInterval, schedule } from "@/services/srs";
import { logEvent } from "@/services/tracking";
import { speak } from "@/services/speech";
import { useProfile } from "@/hooks/useData";
import { topicName } from "@/data/topics";
import { AudioButton } from "@/components/AudioButton";
import { EmptyState, LevelTag, PageHeader, Progress, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";
import type { CardState, Rating, VocabWord } from "@/types";

const RATINGS: { r: Rating; label: string; key: string; cls: string }[] = [
  { r: "again", label: "Again", key: "1", cls: "border-wine/60 text-wine hover:bg-wine-soft" },
  { r: "hard", label: "Difficult", key: "2", cls: "border-ochre/60 text-ochre hover:bg-paper-2" },
  { r: "good", label: "Good", key: "3", cls: "border-olive/60 text-olive hover:bg-olive-soft" },
  { r: "easy", label: "Easy", key: "4", cls: "border-ink/40 text-ink hover:bg-paper-2" },
];

export function WordBack({ w }: { w: VocabWord }) {
  return (
    <div className="space-y-4 text-left">
      <div>
        <div className="font-serif text-3xl">{w.es}</div>
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-ink-2">
          {w.pos === "noun" && w.article && (
            <span className="chip">
              {w.article} {w.it} · {w.gender === "m" ? "masculine" : "feminine"}
            </span>
          )}
          {w.plural && <span className="chip">pl. {w.plural}</span>}
          {w.forms && <span className="chip">{w.forms}</span>}
          {w.verb?.participle && (
            <span className="chip">
              p.p. {w.verb.participle} ({w.verb.auxiliary})
            </span>
          )}
        </div>
        {w.verb && <p className="mt-2 text-xs leading-relaxed text-ink-3">Presente: {w.verb.conjugation}</p>}
      </div>
      {w.example.it && (
        <div className="border-l-2 border-wine/40 pl-3">
          <div className="flex items-start gap-2">
            <p className="flex-1 font-serif text-lg italic">{w.example.it}</p>
            <AudioButton text={w.example.it} label="Listen to example" />
          </div>
          <p className="mt-1 text-sm text-ink-2">{w.example.es}</p>
        </div>
      )}
    </div>
  );
}

export function StudyPage() {
  useTitle("Flashcards");
  const [params] = useSearchParams();
  const topic = params.get("topic") ?? undefined;
  const profile = useProfile();
  const [words, setWords] = useState<Map<string, VocabWord> | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [cards, setCards] = useState<Map<string, CardState>>(new Map());
  const [flipped, setFlipped] = useState(false);
  const [counts, setCounts] = useState({ reviewed: 0, again: 0, newSeen: 0 });
  const [initialSize, setInitialSize] = useState(0);
  const [throttled, setThrottled] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Build the session once the profile is loaded.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [ws, cm] = await Promise.all([allWords(), cardMap()]);
      const p = await db.profile.get("me");
      const plan = planSession({
        words: ws,
        cards: cm,
        topicGoals: p?.topicGoals ?? profile.topicGoals,
        maxReviewsPerDay: p?.maxReviewsPerDay ?? profile.maxReviewsPerDay,
        now: Date.now(),
        topic,
      });
      if (cancelled) return;
      setWords(new Map(ws.map((w) => [w.id, w])));
      setCards(cm);
      // Interleave new words among reviews (one new every 3 reviews).
      const q: string[] = [];
      const due = [...plan.due];
      const fresh = [...plan.fresh];
      while (due.length || fresh.length) {
        q.push(...due.splice(0, 3));
        if (fresh.length) q.push(fresh.shift()!);
      }
      setQueue(q);
      setInitialSize(q.length);
      setThrottled(plan.throttled);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic]);

  // Learning steps are minutes long: re-check periodically so short-interval cards come back.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  const currentId = useMemo(() => {
    if (!queue.length) return null;
    // Prefer the first card that is due now; otherwise the one due soonest (learning cards).
    const ready = queue.find((id) => (cards.get(id)?.due ?? 0) <= now);
    if (ready) return ready;
    return [...queue].sort((a, b) => (cards.get(a)?.due ?? 0) - (cards.get(b)?.due ?? 0))[0];
  }, [queue, cards, now]);

  const word = currentId && words ? words.get(currentId) : undefined;
  const card = currentId ? cards.get(currentId) : undefined;
  const isNew = !card;

  useEffect(() => {
    setFlipped(false);
    if (word && profile.vocabPreferences.autoPlayAudio) void speak(word.it);
  }, [word, profile.vocabPreferences.autoPlayAudio]);

  const rate = useCallback(
    async (rating: Rating) => {
      if (!currentId || !word) return;
      const t = Date.now();
      const base = card ?? newCard(currentId, t);
      const next = schedule(base, rating, t);
      await db.cards.put(next);
      await logEvent({ skill: "vocabulary", kind: "review", refId: currentId, score: rating === "again" ? 0 : 1, level: word.level });
      setCards((m) => new Map(m).set(currentId, next));
      setCounts((c) => ({ reviewed: c.reviewed + 1, again: c.again + (rating === "again" ? 1 : 0), newSeen: c.newSeen + (isNew ? 1 : 0) }));
      // Keep the card in the session while it is in short learning steps (due within 20 minutes).
      setQueue((q) => (next.state !== "review" && next.due - t < 20 * 60_000 ? [...q.filter((x) => x !== currentId), currentId] : q.filter((x) => x !== currentId)));
      setNow(Date.now());
    },
    [currentId, word, card, isNew],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) void rate(r.r);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, rate]);

  const isFav = useLiveQuery(() => (currentId ? db.favorites.get(`word:${currentId}`) : undefined), [currentId]);
  async function toggleFavorite() {
    if (!currentId) return;
    const key = `word:${currentId}`;
    if (await db.favorites.get(key)) await db.favorites.delete(key);
    else await db.favorites.put({ key, ts: Date.now() });
  }

  const header = (
    <PageHeader
      number="01"
      eyebrow={`Flashcards${topic ? ` · ${topicName(topic)}` : ""}`}
      title="Ripasso"
      subtitle="Click the card (or press Space) to flip it, then rate how well you remembered: 1 Again · 2 Difficult · 3 Good · 4 Easy."
    />
  );

  if (!words) return <div>{header}<Spinner label="Preparing your session…" /></div>;

  if (!word) {
    return (
      <div>
        {header}
        <EmptyState title={counts.reviewed ? "Sessione completata. Bravo!" : "Nothing to study right now."}>
          {counts.reviewed > 0 && (
            <p>
              {counts.reviewed} reviews · {counts.newSeen} new words · {counts.again} forgotten
            </p>
          )}
          {!counts.reviewed && <p>No reviews are due and today's new-word goals are met. Increase a topic's daily goal or come back tomorrow.</p>}
          <div className="mt-4 flex justify-center gap-3">
            <Link to="/vocabulary" className="btn-ghost">
              Back to vocabulary
            </Link>
            <Link to="/" className="btn">
              Dashboard
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  const waiting = card && card.due > now;
  const remaining = queue.length;

  return (
    <div>
      {header}
      <div className="mx-auto max-w-xl">
        <div className="mb-3 flex items-center justify-between text-xs text-ink-3">
          <span>
            {remaining} in queue · {counts.reviewed} reviewed
          </span>
          <span className="flex items-center gap-2">
            {isNew ? <span className="chip !border-wine/40 !text-wine">new</span> : <span className="chip">{card?.state}</span>}
            <LevelTag level={word.level} />
            <span>{topicName(word.topic)}</span>
          </span>
        </div>
        <Progress value={initialSize ? 1 - remaining / Math.max(initialSize, remaining) : 0} className="mb-6" />
        {throttled && counts.reviewed === 0 && (
          <p className="mb-4 text-xs text-ink-3">Your review backlog is large, so fewer new words were added today.</p>
        )}

        <div className="flip">
          <div
            className={`flip-inner relative min-h-[340px] cursor-pointer ${flipped ? "flipped" : ""}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={flipped ? "Card back. Click to flip to front." : "Card front. Click to reveal the translation."}
          >
            <div className="flip-face panel absolute inset-0 flex flex-col items-center justify-center p-8" aria-hidden={flipped} inert={flipped}>
              <div className="eyebrow mb-4">{word.pos === "expr" ? "espressione" : word.pos}</div>
              <div className="text-center font-serif text-5xl font-light leading-tight">
                {word.pos === "noun" && word.article && <span className="text-ink-3">{word.article.endsWith("'") ? word.article : word.article + " "}</span>}
                {word.it}
              </div>
              <div className="mt-6" onClick={(e) => e.stopPropagation()}>
                <AudioButton text={word.pos === "noun" && word.article ? `${word.article}${word.article.endsWith("'") ? "" : " "}${word.it}` : word.it} size="md" />
              </div>
              {profile.vocabPreferences.showExampleFirst && word.example.it && <p className="mt-6 text-center font-serif italic text-ink-2">{word.example.it}</p>}
              <div className="absolute bottom-4 text-[11px] text-ink-3">tap to flip</div>
            </div>
            <div className="flip-face flip-back panel absolute inset-0 overflow-y-auto p-8" aria-hidden={!flipped} inert={!flipped}>
              <WordBack w={word} />
            </div>
          </div>
        </div>

        <div className="mt-6">
          {flipped ? (
            <div className="grid grid-cols-4 gap-2">
              {RATINGS.map((r) => (
                <button key={r.r} onClick={() => rate(r.r)} className={`border px-2 py-3 text-sm transition-colors ${r.cls}`}>
                  <div className="font-medium">{r.label}</div>
                  <div className="text-[11px] opacity-70">{previewInterval(card ?? newCard(word.id, Date.now()), r.r, Date.now())}</div>
                </button>
              ))}
            </div>
          ) : (
            <button className="btn w-full" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          )}
          <div className="mt-4 flex items-center justify-between text-xs text-ink-3">
            {waiting ? <span>Next learning card is due in {Math.ceil((card!.due - now) / 60000)} min — you can review it early.</span> : <span />}
            <button onClick={toggleFavorite} className="inline-flex items-center gap-1 hover:text-ink">
              <Star className={`h-3.5 w-3.5 ${isFav ? "fill-ochre text-ochre" : ""}`} /> {isFav ? "Favourite" : "Add to favourites"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
