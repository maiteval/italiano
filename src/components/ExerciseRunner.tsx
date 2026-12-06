import { useMemo, useState } from "react";
import { ArrowRight, Check, RotateCcw, Sparkles, X } from "lucide-react";
import type { Exercise } from "@/types";
import { checkAnswer, normalize, shuffle } from "@/utils/text";
import { AIError, aiRequest } from "@/services/ai";
import { Notice, Progress, Spinner } from "./ui";

const TYPE_LABEL: Record<Exercise["type"], string> = {
  mc: "Multiple choice",
  fill: "Fill in the blank",
  correct: "Correct the sentence",
  order: "Put the words in order",
  conjugate: "Conjugation",
  translate: "Translate into Italian",
  build: "Build a sentence",
};

type Result = "correct" | "accent" | "wrong";

/** Runs a list of exercises one at a time with immediate feedback and a final score. */
export function ExerciseRunner({ exercises, onFinish }: { exercises: Exercise[]; onFinish: (correct: number, total: number, wrong: number[]) => void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [done, setDone] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const ex = exercises[i];

  const record = (r: Result) => setResults((rs) => [...rs.slice(0, i), r]);

  function next() {
    if (i + 1 < exercises.length) setI(i + 1);
    else {
      const correct = results.filter((r) => r !== "wrong").length;
      setDone(true);
      onFinish(correct, exercises.length, results.map((r, k) => (r === "wrong" ? k : -1)).filter((k) => k >= 0));
    }
  }

  if (done) {
    const correct = results.filter((r) => r !== "wrong").length;
    const ratio = correct / exercises.length;
    return (
      <div className="panel p-8 text-center fade-up">
        <div className="eyebrow">Final score</div>
        <div className="mt-2 font-serif text-6xl font-light">
          {correct}
          <span className="text-ink-3">/{exercises.length}</span>
        </div>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-2">
          {ratio >= 0.8 ? "Ottimo! This lesson counts as mastered (≥ 80%)." : ratio >= 0.6 ? "Buon lavoro. Review the mistakes and try again to reach 80%." : "Review the explanation above and try again — mistakes are part of learning."}
        </p>
        <button
          className="btn-ghost mt-6"
          onClick={() => {
            setI(0);
            setResults([]);
            setDone(false);
            setRunKey((k) => k + 1);
          }}
        >
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="panel p-6 sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <span className="eyebrow">
          {TYPE_LABEL[ex.type]} · {i + 1}/{exercises.length}
        </span>
        <span className="text-xs text-ink-3">{results.filter((r) => r !== "wrong").length} correct</span>
      </div>
      <Progress value={i / exercises.length} className="mb-8" />
      <ExerciseItem key={`${runKey}-${i}`} ex={ex} onResult={record} onNext={next} isLast={i + 1 === exercises.length} />
    </div>
  );
}

function ExerciseItem({ ex, onResult, onNext, isLast }: { ex: Exercise; onResult: (r: Result) => void; onNext: () => void; isLast: boolean }) {
  const [value, setValue] = useState("");
  const [choice, setChoice] = useState(-1);
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const shuffled = useMemo(() => (ex.type === "order" ? shuffle(ex.words.map((w, k) => ({ w, k }))) : []), [ex]);

  const accepted: string[] =
    ex.type === "fill" || ex.type === "correct" || ex.type === "conjugate" || ex.type === "translate" || ex.type === "build" ? ex.answers : ex.type === "order" ? [ex.words.join(" ")] : [];

  function check() {
    let r: Result;
    if (ex.type === "mc") r = choice === ex.answer ? "correct" : "wrong";
    else if (ex.type === "order") r = normalize(picked.map((k) => ex.words[k]).join(" ")) === normalize(ex.words.join(" ")) ? "correct" : "wrong";
    else r = checkAnswer(value, accepted);
    setResult(r);
    onResult(r);
  }

  async function askAI() {
    setAiBusy(true);
    setAiError(null);
    try {
      const instruction = ex.type === "translate" ? `Traducir al italiano: «${ex.es}»` : ex.type === "build" || ex.type === "correct" || ex.type === "fill" ? ex.type === "correct" ? `Corregir: «${ex.sentence}»` : ex.prompt : "";
      const res = await aiRequest("checkSentence", { instruction, sentence: value }, "Grammar");
      setAiNote(`${res.correct ? "✓ El tutor considera tu respuesta correcta." : "✗ " + res.corrected} — ${res.explanation}`);
      if (res.correct && result === "wrong") {
        setResult("correct");
        onResult("correct");
      }
    } catch (e) {
      setAiError(e instanceof AIError ? e.message : "The tutor could not check this answer.");
    } finally {
      setAiBusy(false);
    }
  }

  const canCheck = ex.type === "mc" ? choice >= 0 : ex.type === "order" ? picked.length === ex.words.length : value.trim().length > 0;
  const freeText = ex.type === "translate" || ex.type === "build" || ex.type === "correct";

  return (
    <div>
      {/* Prompt */}
      {ex.type === "mc" && <p className="mb-5 font-serif text-2xl leading-snug">{ex.prompt}</p>}
      {ex.type === "fill" && (
        <p className="mb-5 font-serif text-2xl leading-snug">
          {ex.prompt}
          {ex.hint && <span className="ml-2 font-sans text-sm text-ink-3">({ex.hint})</span>}
        </p>
      )}
      {ex.type === "correct" && <p className="mb-5 font-serif text-2xl leading-snug text-wine line-through decoration-wine/30">{ex.sentence}</p>}
      {ex.type === "conjugate" && (
        <p className="mb-5 font-serif text-2xl leading-snug">
          <em>{ex.verb}</em> → {ex.person}, <span className="text-ink-2">{ex.tense}</span>
        </p>
      )}
      {ex.type === "translate" && <p className="mb-5 font-serif text-2xl leading-snug">«{ex.es}»</p>}
      {ex.type === "build" && <p className="mb-5 font-serif text-2xl leading-snug">{ex.prompt}</p>}
      {ex.type === "order" && ex.es && <p className="mb-3 text-sm text-ink-2">«{ex.es}»</p>}

      {/* Input */}
      {ex.type === "mc" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {ex.options.map((o, k) => {
            let cls = choice === k ? "border-ink bg-paper-2" : "border-line hover:border-ink-3";
            if (result && k === ex.answer) cls = "border-olive bg-olive-soft";
            else if (result && choice === k) cls = "border-wine bg-wine-soft";
            return (
              <button key={k} disabled={!!result} onClick={() => setChoice(k)} className={`border px-4 py-3 text-left transition-colors ${cls}`}>
                {o}
              </button>
            );
          })}
        </div>
      )}
      {ex.type === "order" && (
        <div>
          <div className="mb-3 min-h-[52px] border-b border-line pb-3 font-serif text-xl">
            {picked.length ? picked.map((k) => ex.words[k]).join(" ") : <span className="text-ink-3">Tap the words in order…</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {shuffled.map(({ w, k }) => {
              const used = picked.includes(k);
              return (
                <button
                  key={k}
                  disabled={!!result}
                  onClick={() => setPicked((p) => (used ? p.filter((x) => x !== k) : [...p, k]))}
                  className={`border px-3 py-1.5 text-sm transition-colors ${used ? "border-line bg-paper-3 text-ink-3" : "border-ink-3 hover:border-ink"}`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {!["mc", "order"].includes(ex.type) && (
        <input
          autoFocus
          className="input font-serif !text-lg"
          value={value}
          disabled={!!result}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (!result && canCheck) check();
              else if (result) onNext();
            }
          }}
          placeholder={ex.type === "correct" ? "Write the corrected sentence…" : "Your answer…"}
          aria-label="Your answer"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      )}

      {/* Feedback */}
      {result && (
        <div className={`mt-5 border-l-2 pl-4 ${result === "wrong" ? "border-wine" : "border-olive"}`}>
          <div className="flex items-center gap-2 font-medium">
            {result === "wrong" ? <X className="h-4 w-4 text-wine" /> : <Check className="h-4 w-4 text-olive" />}
            {result === "correct" && "Corretto!"}
            {result === "accent" && "Corretto — check the accents/spelling."}
            {result === "wrong" && "Not quite."}
          </div>
          {result !== "correct" && accepted.length > 0 && (
            <p className="mt-1 font-serif text-lg">
              {ex.type === "order" ? accepted[0] : accepted.join("  /  ")}
            </p>
          )}
          {ex.type === "mc" && result === "wrong" && <p className="mt-1 font-serif text-lg">{ex.options[ex.answer]}</p>}
          <p className="mt-2 text-sm text-ink-2">{ex.explain}</p>
          {result === "wrong" && freeText && !aiNote && (
            <button className="btn-ghost btn-sm mt-3" onClick={askAI} disabled={aiBusy}>
              {aiBusy ? <Spinner /> : <Sparkles className="h-3.5 w-3.5" />} My answer may also be valid — ask the tutor
            </button>
          )}
          {aiNote && <p className="mt-3 text-sm text-ink">{aiNote}</p>}
          {aiError && (
            <div className="mt-3">
              <Notice tone="error">{aiError}</Notice>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 flex justify-end">
        {!result ? (
          <button className="btn" disabled={!canCheck} onClick={check}>
            Check
          </button>
        ) : (
          <button className="btn" onClick={onNext}>
            {isLast ? "See score" : "Next"} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
