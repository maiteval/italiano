import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Mic, Square } from "lucide-react";
import { PRONUNCIATION_DRILLS } from "@/data/speaking";
import { compareSpeech, recognitionSupported, startRecognition, type RecognitionHandle } from "@/services/speech";
import { logEvent } from "@/services/tracking";
import { AudioButton } from "@/components/AudioButton";
import { Notice, Section } from "@/components/ui";
import { useTitle } from "@/components/Layout";

interface Attempt {
  heard: string;
  words: { word: string; ok: boolean }[];
  confidence: number | null;
}

export function DrillPage() {
  const { id = "" } = useParams();
  const drill = PRONUNCIATION_DRILLS.find((d) => d.id === id);
  useTitle(drill?.title ?? "Pronunciation");
  const [active, setActive] = useState<number | null>(null);
  const [interim, setInterim] = useState("");
  const [attempts, setAttempts] = useState<Record<number, Attempt>>({});
  const [error, setError] = useState<string | null>(null);
  const handle = useRef<RecognitionHandle | null>(null);

  useEffect(() => () => {
    handle.current?.stop();
  }, []);

  if (!drill) return <p>Drill not found.</p>;

  function record(i: number) {
    if (active !== null) {
      handle.current?.stop();
      return;
    }
    setError(null);
    setInterim("");
    setActive(i);
    const target = drill!.items[i].it;
    handle.current = startRecognition({
      onText: (t) => setInterim(t),
      onEnd: (finalText, confidence) => {
        setActive(null);
        handle.current = null;
        if (!finalText) return;
        const words = compareSpeech(target, finalText);
        setAttempts((a) => ({ ...a, [i]: { heard: finalText, words, confidence } }));
        void logEvent({ skill: "speaking", kind: "pronunciation", refId: `${drill!.id}:${i}`, score: words.filter((w) => w.ok).length / words.length, detail: drill!.title });
      },
      onError: (m) => {
        setError(m);
        setActive(null);
      },
    });
    if (!handle.current) setActive(null);
  }

  return (
    <div>
      <Link to="/speaking" className="btn-ghost btn-sm mb-8">
        <ArrowLeft className="h-3.5 w-3.5" /> Speaking
      </Link>
      <header className="mb-10">
        <span className="eyebrow">Pronuncia · {drill.focus}</span>
        <h1 className="display mt-3">{drill.title}</h1>
        <p className="mt-4 max-w-2xl text-ink-2">{drill.note}</p>
        <div className="rule mt-6" />
      </header>

      <div className="mb-8 space-y-3">
        <Notice>
          Listen to the model, then press the microphone and repeat. The check compares the words your browser <em>recognised</em> with the target text — it is a transcript match, not a phonetic analysis of your accent. A word marked in red was not recognised, which often (not always) means it needs clearer pronunciation.
        </Notice>
        {!recognitionSupported() && <Notice tone="error">Speech recognition is not available in this browser. You can still listen to every item; for the recording check use Chrome or Edge.</Notice>}
        {error && (
          <Notice tone="error" onClose={() => setError(null)}>
            {error}
          </Notice>
        )}
      </div>

      <Section title="Esercizi" eyebrow={`${drill.items.length} items`}>
        <ol className="divide-y divide-line border-y border-line">
          {drill.items.map((item, i) => {
            const at = attempts[i];
            const score = at ? at.words.filter((w) => w.ok).length / at.words.length : null;
            return (
              <li key={i} className="py-5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="font-serif text-xl">{item.it}</div>
                    <div className="text-sm text-ink-3">{item.es}</div>
                  </div>
                  <AudioButton text={item.it} label="Listen" />
                  <button className={`btn-sm ${active === i ? "btn" : "btn-ghost"}`} onClick={() => record(i)} disabled={!recognitionSupported() || (active !== null && active !== i)}>
                    {active === i ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />} {active === i ? "Stop" : "Repeat"}
                  </button>
                </div>
                {active === i && <p className="mt-3 text-sm italic text-ink-3">{interim || "Listening…"}</p>}
                {at && active !== i && (
                  <div className="mt-3 text-sm">
                    <div className="flex flex-wrap gap-x-2 gap-y-1 font-serif text-lg">
                      {at.words.map((w, k) => (
                        <span key={k} className={w.ok ? "text-olive" : "text-wine underline decoration-dotted"}>
                          {w.word}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1 text-xs text-ink-3">
                      Heard: «{at.heard}» · {Math.round((score ?? 0) * 100)}% of words recognised
                      {at.confidence != null && at.confidence > 0 ? ` · engine confidence ${Math.round(at.confidence * 100)}%` : ""}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </Section>
    </div>
  );
}
