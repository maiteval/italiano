import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Eye, EyeOff, Pause, Play, RotateCcw, SkipBack, SkipForward, Trash2 } from "lucide-react";
import { db } from "@/database/db";
import { LISTENING } from "@/data/listening";
import { speak, stopSpeaking, ttsSupported, italianVoices, loadVoices } from "@/services/speech";
import { logEvent } from "@/services/tracking";
import { useSettings } from "@/services/settings";
import { MCQuiz } from "@/components/MCQuiz";
import { InteractiveText } from "@/components/InteractiveText";
import { AudioButton } from "@/components/AudioButton";
import { LevelTag, Notice, Section, Spinner } from "@/components/ui";
import { useTitle } from "@/components/Layout";

const SPEEDS = [0.6, 0.75, 0.9, 1, 1.15];

export function ListeningActivityPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const settings = useSettings();
  const generated = useLiveQuery(async () => (await db.generatedListening.get(id)) ?? null, [id]);
  const act = LISTENING.find((l) => l.id === id) ?? generated;
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(-1);
  const [rate, setRate] = useState(settings.ttsRate);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showEs, setShowEs] = useState(false);
  const [plays, setPlays] = useState(0);
  const [voiceCount, setVoiceCount] = useState<number | null>(null);
  const runId = useRef(0);
  useTitle(act?.title ?? "Listening");

  useEffect(() => {
    void loadVoices().then(() => setVoiceCount(italianVoices().length));
    return () => {
      runId.current++;
      stopSpeaking();
    };
  }, []);

  if (!act) return generated === undefined ? <Spinner label="Loading…" /> : <p>Activity not found.</p>;

  async function playFrom(start: number) {
    const my = ++runId.current;
    stopSpeaking();
    setPlaying(true);
    for (let i = start; i < act!.lines.length; i++) {
      if (runId.current !== my) return;
      setLine(i);
      const l = act!.lines[i];
      const speaker = act!.speakers[l.s] ?? { gender: "f" as const };
      // Same-gender speakers get different voices where available (speakerIndex).
      const sameGenderIndex = act!.speakers.slice(0, l.s).filter((s) => s.gender === speaker.gender).length;
      await speak(l.it, { rate, gender: speaker.gender, speakerIndex: sameGenderIndex });
      if (runId.current !== my) return;
      await new Promise((r) => setTimeout(r, 350));
    }
    if (runId.current === my) {
      setPlaying(false);
      setLine(-1);
      setPlays((p) => p + 1);
    }
  }

  function pause() {
    runId.current++;
    stopSpeaking();
    setPlaying(false);
  }

  async function onSubmit(answers: number[], correct: number) {
    await db.listeningResults.add({ activityId: id, answers, correct, total: act!.questions.length, ts: Date.now() });
    await logEvent({ skill: "listening", kind: "listening", refId: id, score: correct / act!.questions.length, level: act!.level, detail: act!.title });
  }

  return (
    <div>
      <Link to="/listening" className="btn-ghost btn-sm mb-8">
        <ArrowLeft className="h-3.5 w-3.5" /> All activities
      </Link>
      <header className="mb-10">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Ascolto · {act.topic}</span>
          <LevelTag level={act.level} />
          {act.generated && <span className="chip">AI</span>}
        </div>
        <h1 className="display mt-3">{act.title}</h1>
        <p className="mt-3 text-ink-2">{act.description}</p>
        <div className="rule mt-6" />
      </header>

      {!ttsSupported() ? (
        <Notice tone="error">This browser does not support speech synthesis, so the audio cannot play. Use a recent Chrome, Edge, Safari or Firefox.</Notice>
      ) : (
        voiceCount === 0 && (
          <div className="mb-6">
            <Notice>
              No Italian voice is installed on this device, so the browser will use its default voice. For natural Italian pronunciation, install an Italian voice (Windows: Settings → Time & language → Speech → Add voices → Italiano) or use Chrome/Edge, which include online Italian voices.
            </Notice>
          </div>
        )
      )}

      {/* Player */}
      <div className="panel mb-12 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <button className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper hover:bg-ink-2" onClick={() => (playing ? pause() : playFrom(line >= 0 ? line : 0))} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
          </button>
          <button className="btn-ghost btn-sm" onClick={() => playFrom(Math.max(0, line - 1))} aria-label="Previous line">
            <SkipBack className="h-4 w-4" />
          </button>
          <button className="btn-ghost btn-sm" onClick={() => playFrom(Math.min(act.lines.length - 1, line + 1))} aria-label="Next line">
            <SkipForward className="h-4 w-4" />
          </button>
          <button className="btn-ghost btn-sm" onClick={() => playFrom(0)}>
            <RotateCcw className="h-4 w-4" /> Replay
          </button>
          <div className="ml-auto flex items-center gap-1" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button key={s} onClick={() => setRate(s)} className={`px-2 py-1 text-xs ${rate === s ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`} aria-pressed={rate === s}>
                {s}×
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 flex gap-1" aria-label="Progress">
          {act.lines.map((_, i) => (
            <button key={i} onClick={() => playFrom(i)} className={`h-1.5 flex-1 transition-colors ${i === line ? "bg-wine" : i < line ? "bg-ink-3" : "bg-paper-3"}`} aria-label={`Play from line ${i + 1}`} />
          ))}
        </div>
        <div className="mt-3 flex justify-between text-xs text-ink-3">
          <span>{line >= 0 ? `Line ${line + 1}/${act.lines.length} · ${act.speakers[act.lines[line].s]?.name}` : `${act.lines.length} lines · ${act.speakers.map((s) => s.name).join(", ")}`}</span>
          <span>Listened {plays}×</span>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Section title="Domande" eyebrow="Answer after listening">
            <MCQuiz questions={act.questions} onSubmit={onSubmit} />
          </Section>
        </div>
        <aside>
          <Section
            title="Trascrizione"
            eyebrow="Hidden until you're ready"
            actions={
              <button className="btn-ghost btn-sm" onClick={() => setShowTranscript((s) => !s)}>
                {showTranscript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {showTranscript ? "Hide" : "Reveal"}
              </button>
            }
          >
            {!showTranscript ? (
              <p className="text-sm text-ink-3">Listen at least twice before reading. {plays < 1 && "You haven't listened yet."}</p>
            ) : (
              <div>
                <label className="mb-4 flex items-center gap-2 text-xs text-ink-2">
                  <input type="checkbox" checked={showEs} onChange={(e) => setShowEs(e.target.checked)} /> Show Spanish translations
                </label>
                <ol className="space-y-4">
                  {act.lines.map((l, i) => (
                    <li key={i} className={`border-l-2 pl-3 ${i === line ? "border-wine" : "border-transparent"}`}>
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-ink-3">
                        {act.speakers[l.s]?.name}
                        <AudioButton text={l.it} />
                      </div>
                      <InteractiveText paragraphs={[l.it]} glossary={act.vocab} topic="everyday" className="font-serif text-[17px] leading-relaxed" />
                      {showEs && <p className="-mt-4 text-sm text-ink-2">{l.es}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Section>
          <Section title="Lessico" eyebrow="Vocabulary">
            <dl className="space-y-2">
              {act.vocab.map((v) => (
                <div key={v.it} className="flex justify-between gap-3 border-b border-line pb-1.5 text-sm">
                  <dt className="font-serif italic">{v.it}</dt>
                  <dd className="text-right text-ink-2">{v.es}</dd>
                </div>
              ))}
            </dl>
          </Section>
          {act.generated && (
            <button
              className="btn-ghost btn-sm !text-wine"
              onClick={async () => {
                if (!confirm("Delete this generated activity?")) return;
                await db.generatedListening.delete(id);
                navigate("/listening");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
