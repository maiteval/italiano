import { useState } from "react";
import { Check, X } from "lucide-react";
import type { MCQuestion } from "@/types";

const KIND_LABEL: Record<string, string> = {
  main: "Main idea",
  detail: "Specific information",
  vocab: "Vocabulary in context",
  inference: "Inference",
  global: "Overall comprehension",
};

/** Multiple-choice comprehension test with explanations in Spanish after submission. */
export function MCQuiz({ questions, onSubmit, initialAnswers }: { questions: MCQuestion[]; onSubmit: (answers: number[], correct: number) => void; initialAnswers?: number[] }) {
  const [answers, setAnswers] = useState<number[]>(() => initialAnswers ?? questions.map(() => -1));
  const [submitted, setSubmitted] = useState(!!initialAnswers);
  const correct = answers.filter((a, i) => a === questions[i].answer).length;
  const letters = "ABCD";

  return (
    <div>
      <ol className="space-y-8">
        {questions.map((q, i) => (
          <li key={i}>
            <div className="mb-3 flex items-baseline gap-3">
              <span className="font-serif text-lg italic text-wine">{i + 1}.</span>
              <div>
                {q.kind && <div className="eyebrow mb-1">{KIND_LABEL[q.kind]}</div>}
                <p className="font-serif text-lg leading-snug">{q.q}</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, j) => {
                const chosen = answers[i] === j;
                const isRight = j === q.answer;
                let cls = "border-line hover:border-ink-3";
                if (!submitted && chosen) cls = "border-ink bg-paper-2";
                if (submitted && isRight) cls = "border-olive bg-olive-soft";
                if (submitted && chosen && !isRight) cls = "border-wine bg-wine-soft";
                return (
                  <button
                    key={j}
                    type="button"
                    disabled={submitted}
                    onClick={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                    className={`flex items-start gap-3 border px-3 py-2.5 text-left text-sm transition-colors ${cls}`}
                    aria-pressed={chosen}
                  >
                    <span className="font-serif italic text-ink-3">{letters[j]}</span>
                    <span className="flex-1">{opt}</span>
                    {submitted && isRight && <Check className="h-4 w-4 text-olive" aria-label="correct answer" />}
                    {submitted && chosen && !isRight && <X className="h-4 w-4 text-wine" aria-label="your answer" />}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <div className="mt-3 border-l-2 border-line pl-3 text-sm text-ink-2">
                {answers[i] === q.answer ? (
                  <span className="font-medium text-olive">Correcto. </span>
                ) : (
                  <span className="font-medium text-wine">
                    Tu respuesta: {answers[i] >= 0 ? letters[answers[i]] : "—"} · Correcta: {letters[q.answer]}.{" "}
                  </span>
                )}
                {q.explanation}
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-6">
        {!submitted ? (
          <button
            className="btn"
            disabled={answers.some((a) => a < 0)}
            onClick={() => {
              setSubmitted(true);
              onSubmit(answers, correct);
            }}
          >
            Check answers
          </button>
        ) : (
          <>
            <div className="font-serif text-3xl font-light">
              {correct}
              <span className="text-ink-3">/{questions.length}</span>
            </div>
            <div className="text-sm text-ink-2">{correct === questions.length ? "Perfetto!" : correct >= questions.length * 0.6 ? "Bene! Review the explanations above." : "Read the text again and retry — comprehension grows with re-reading."}</div>
            <button
              className="btn-ghost ml-auto"
              onClick={() => {
                setAnswers(questions.map(() => -1));
                setSubmitted(false);
              }}
            >
              Try again
            </button>
          </>
        )}
        {!submitted && answers.some((a) => a < 0) && <span className="text-xs text-ink-3">Answer all {questions.length} questions to check.</span>}
      </div>
    </div>
  );
}
