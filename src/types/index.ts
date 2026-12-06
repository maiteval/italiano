// ------------------------------------------------------------------
// Shared domain types for Italiano.
// Static learning content lives in src/data; user state lives in IndexedDB.
// ------------------------------------------------------------------

export type CEFR = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const CEFR_LEVELS: CEFR[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export type Skill = "vocabulary" | "reading" | "grammar" | "listening" | "writing" | "speaking";
export const SKILLS: Skill[] = ["vocabulary", "reading", "grammar", "listening", "writing", "speaking"];

// ---------- Vocabulary ----------
export type PartOfSpeech = "noun" | "verb" | "adj" | "adv" | "expr" | "prep" | "conj" | "pron";

export interface VocabWord {
  id: string;
  it: string; // lemma / expression, nouns without article
  es: string;
  pos: PartOfSpeech;
  topic: string; // topic id
  subtopic?: string;
  level: CEFR;
  gender?: "m" | "f";
  article?: string; // il, lo, la, l', i, gli, le
  plural?: string; // with article, e.g. "i libri"
  verb?: { conjugation: string; participle?: string; auxiliary?: "avere" | "essere" | "avere/essere" };
  forms?: string; // adjectives: "rosso, rossa, rossi, rosse"
  example: { it: string; es: string };
  custom?: boolean;
}

export interface Topic {
  id: string;
  name: string; // English
  nameIt: string;
  subtopics?: string[];
}

export type CardStateName = "learning" | "review" | "relearning";

/** Spaced-repetition state for one word. A word with no CardState is "new". */
export interface CardState {
  wordId: string;
  state: CardStateName;
  due: number; // epoch ms
  interval: number; // days (0 while in learning steps)
  ease: number; // SM-2 ease factor
  step: number; // learning step index
  reps: number;
  lapses: number;
  lastReview: number;
  introducedOn: string; // YYYY-MM-DD the word was first studied
  favorite?: boolean;
}

export type Rating = "again" | "hard" | "good" | "easy";

export type WordStatus = "new" | "learning" | "review" | "mastered";

// ---------- Questions shared by reading / listening / placement ----------
export type QuestionKind = "main" | "detail" | "vocab" | "inference" | "global";

export interface MCQuestion {
  q: string;
  options: string[]; // exactly four
  answer: number; // index into options
  explanation: string; // Spanish
  kind?: QuestionKind;
}

// ---------- Reading ----------
export interface Reading {
  id: string;
  title: string;
  author: string;
  category: "fiction" | "non-fiction";
  genre: string;
  topic: string;
  level: CEFR;
  minutes: number;
  paragraphs: string[];
  glossary: { it: string; es: string }[];
  questions: MCQuestion[];
  generated?: boolean;
  createdAt?: number;
}

// ---------- Grammar ----------
export type Exercise =
  | { type: "mc"; prompt: string; options: string[]; answer: number; explain: string }
  | { type: "fill"; prompt: string; answers: string[]; explain: string; hint?: string }
  | { type: "correct"; sentence: string; answers: string[]; explain: string }
  | { type: "order"; words: string[]; explain: string; es?: string }
  | { type: "conjugate"; verb: string; person: string; tense: string; answers: string[]; explain: string }
  | { type: "translate"; es: string; answers: string[]; explain: string }
  | { type: "build"; prompt: string; answers: string[]; explain: string };

export interface GrammarLesson {
  id: string;
  level: CEFR;
  title: string;
  titleIt: string;
  summary: string; // Spanish one-liner
  explanation: string[]; // Spanish paragraphs
  rules: string[];
  examples: { it: string; es: string }[];
  mistakes: { wrong: string; right: string; note: string }[];
  exceptions: string[];
  exercises: Exercise[];
  generated?: boolean;
}

/** B2–C2 topics whose lessons are generated on demand by the AI tutor. */
export interface LessonOutline {
  id: string;
  level: CEFR;
  title: string;
  titleIt: string;
  summary: string;
}

// ---------- Listening ----------
export interface ListeningActivity {
  id: string;
  title: string;
  level: CEFR;
  topic: string;
  description: string; // Spanish
  speakers: { name: string; gender: "f" | "m" }[];
  lines: { s: number; it: string; es: string }[];
  vocab: { it: string; es: string }[];
  questions: MCQuestion[];
  generated?: boolean;
  createdAt?: number;
}

// ---------- Writing ----------
export interface WritingPrompt {
  id: string;
  level: CEFR;
  kind: string;
  title: string;
  instructions: string; // Spanish
  minWords: number;
  maxWords: number;
  hints: string[];
}

export interface WritingCorrection {
  correctedText: string;
  corrections: {
    original: string;
    corrected: string;
    category: string;
    explanation: string;
    why: string;
    natural: string;
  }[];
  overall: string;
  strengths: string[];
  mainMistakes: string[];
  suggestedLessons: string[];
  estimatedLevel: string;
}

export interface WritingEntry {
  id?: number;
  promptId: string;
  title: string;
  text: string;
  wordCount: number;
  status: "draft" | "submitted";
  correction?: WritingCorrection;
  createdAt: number;
  updatedAt: number;
}

// ---------- Speaking ----------
export type ConversationMode = "free" | "everyday" | "roleplay" | "debate" | "guided";

export interface SpeakingScenario {
  id: string;
  level: CEFR;
  mode: ConversationMode;
  title: string;
  situation: string; // Spanish
  aiRole: string; // what the tutor plays, in English for the prompt
  opener: string; // first Italian line
  goals: string[];
  phrases: { it: string; es: string }[];
}

export interface PronunciationDrill {
  id: string;
  title: string;
  focus: string;
  note: string; // Spanish
  items: { it: string; es: string }[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  correction?: { original: string; corrected: string; explanation: string } | null;
  newVocab?: { it: string; es: string }[];
  explanationEs?: string;
  viaSpeech?: boolean;
}

export interface ConversationSession {
  id?: number;
  scenarioId: string;
  title: string;
  mode: ConversationMode;
  messages: ChatMessage[];
  errorTags: string[];
  createdAt: number;
  updatedAt: number;
}

// ---------- Tracking ----------
export interface StudyEvent {
  id?: number;
  ts: number;
  date: string; // YYYY-MM-DD local
  skill: Skill;
  kind: string; // review | reading | lesson | listening | writing | speaking | placement
  refId?: string;
  score?: number; // 0..1 accuracy where meaningful
  count?: number;
  level?: CEFR;
  detail?: string;
}

export interface StudyTime {
  date: string;
  skill: Skill;
  seconds: number;
}

export interface MistakeRecord {
  id?: number;
  ts: number;
  skill: Skill;
  tag: string; // grammar lesson id, e.g. "a1-articles"
  level: CEFR;
  detail?: string;
}

export interface Profile {
  id: "me";
  name: string;
  level: CEFR;
  targetLevel: CEFR;
  goals: string;
  dailyMinutes: number;
  schedule: Record<Skill, number>; // minutes per skill per day (0 = skip)
  topicGoals: Record<string, number>; // new words per day per topic
  maxReviewsPerDay: number;
  vocabPreferences: { showExampleFirst: boolean; autoPlayAudio: boolean };
  placement?: { date: number; level: CEFR; score: number; gaps: string[] };
  createdAt: number;
}

export interface Note {
  key: string; // e.g. "lesson:a2-passato-prossimo"
  text: string;
  updatedAt: number;
}
