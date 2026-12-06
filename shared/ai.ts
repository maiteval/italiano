/**
 * AI contract shared by the frontend and the Cloudflare Worker.
 * Each task has a request schema (validated by the Worker) and a response schema
 * (enforced with structured outputs on the provider and re-validated by the client).
 *
 * Output schemas avoid min/max constraints because structured-output JSON Schema support
 * is intentionally limited; counts are checked in code after parsing instead.
 */
import { z } from "zod";

const level = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
const pair = z.object({ it: z.string(), es: z.string() });
const mcq = z.object({
  q: z.string(),
  options: z.array(z.string()),
  answer: z.number().int(),
  explanation: z.string(),
  kind: z.enum(["main", "detail", "vocab", "inference", "global"]),
});

/** Minimal learner context — never the full history. */
export const learnerContext = z.object({
  level,
  weakAreas: z.array(z.string().max(80)).max(8).default([]),
  module: z.string().max(40).optional(),
});
export type LearnerContext = z.infer<typeof learnerContext>;

const chatTurn = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) });

// ---------------- Requests ----------------
export const requestSchemas = {
  tutor: z.object({
    context: learnerContext,
    messages: z.array(chatTurn).min(1).max(30),
    lessonIds: z.array(z.string().max(60)).max(80).default([]),
  }),
  correctWriting: z.object({
    context: learnerContext,
    promptTitle: z.string().max(200),
    instructions: z.string().max(800),
    text: z.string().min(1).max(6000),
    lessonIds: z.array(z.string().max(60)).max(80).default([]),
  }),
  generateReading: z.object({
    context: learnerContext,
    topic: z.string().max(80),
    genre: z.string().max(80),
    minutes: z.number().int().min(2).max(10),
  }),
  generateListening: z.object({
    context: learnerContext,
    topic: z.string().max(80),
  }),
  conversation: z.object({
    context: learnerContext,
    scenario: z.object({
      title: z.string().max(120),
      situation: z.string().max(600),
      aiRole: z.string().max(200),
      mode: z.string().max(20),
      goals: z.array(z.string().max(200)).max(6),
    }),
    messages: z.array(chatTurn).min(1).max(40),
    sessionErrors: z.array(z.string().max(80)).max(10).default([]),
  }),
  generateLesson: z.object({
    context: learnerContext,
    lessonId: z.string().max(60),
    title: z.string().max(120),
    summary: z.string().max(400),
    targetLevel: level,
  }),
  checkSentence: z.object({
    context: learnerContext,
    instruction: z.string().max(400),
    sentence: z.string().min(1).max(600),
  }),
  translateWord: z.object({
    context: learnerContext,
    word: z.string().min(1).max(60),
    sentence: z.string().max(600),
  }),
} as const;

export type AITask = keyof typeof requestSchemas;
export type AIRequest<T extends AITask> = z.input<(typeof requestSchemas)[T]>;

// ---------------- Responses ----------------
export const responseSchemas = {
  tutor: z.object({
    reply: z.string(),
    suggestedLessons: z.array(z.string()),
  }),
  correctWriting: z.object({
    correctedText: z.string(),
    corrections: z.array(
      z.object({
        original: z.string(),
        corrected: z.string(),
        category: z.enum(["grammar", "vocabulary", "spelling", "structure", "conjugation", "prepositions", "naturalness"]),
        explanation: z.string(),
        why: z.string(),
        natural: z.string(),
      }),
    ),
    overall: z.string(),
    strengths: z.array(z.string()),
    mainMistakes: z.array(z.string()),
    suggestedLessons: z.array(z.string()),
    estimatedLevel: z.string(),
  }),
  generateReading: z.object({
    title: z.string(),
    category: z.enum(["fiction", "non-fiction"]),
    paragraphs: z.array(z.string()),
    glossary: z.array(pair),
    questions: z.array(mcq),
  }),
  generateListening: z.object({
    title: z.string(),
    description: z.string(),
    speakers: z.array(z.object({ name: z.string(), gender: z.enum(["f", "m"]) })),
    lines: z.array(z.object({ s: z.number().int(), it: z.string(), es: z.string() })),
    vocab: z.array(pair),
    questions: z.array(mcq),
  }),
  conversation: z.object({
    reply: z.string(),
    correction: z.object({ original: z.string(), corrected: z.string(), explanation: z.string() }).nullable(),
    newVocab: z.array(pair),
    errorTags: z.array(z.string()),
    explanationEs: z.string(),
  }),
  generateLesson: z.object({
    explanation: z.array(z.string()),
    rules: z.array(z.string()),
    examples: z.array(pair),
    mistakes: z.array(z.object({ wrong: z.string(), right: z.string(), note: z.string() })),
    exceptions: z.array(z.string()),
    exercises: z.array(
      z.object({
        type: z.enum(["mc", "fill", "correct", "translate"]),
        prompt: z.string(),
        options: z.array(z.string()),
        answerIndex: z.number().int(),
        answers: z.array(z.string()),
        explain: z.string(),
      }),
    ),
  }),
  checkSentence: z.object({
    correct: z.boolean(),
    corrected: z.string(),
    explanation: z.string(),
  }),
  translateWord: z.object({
    lemma: z.string(),
    es: z.string(),
    pos: z.string(),
    note: z.string(),
  }),
} as const;

export type AIResponse<T extends AITask> = z.infer<(typeof responseSchemas)[T]>;

export interface AIErrorBody {
  error: { code: "bad_request" | "unauthorized" | "forbidden_origin" | "rate_limited" | "provider_error" | "refused" | "invalid_output" | "server_error"; message: string };
}
