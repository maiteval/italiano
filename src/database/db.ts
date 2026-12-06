import Dexie, { type Table } from "dexie";
import type {
  CardState,
  ConversationSession,
  GrammarLesson,
  ListeningActivity,
  MistakeRecord,
  Note,
  Profile,
  Reading,
  StudyEvent,
  StudyTime,
  VocabWord,
  WritingEntry,
} from "@/types";

export interface GrammarResult {
  id?: number;
  lessonId: string;
  correct: number;
  total: number;
  ts: number;
}

export interface ReadingResult {
  id?: number;
  readingId: string;
  answers: number[];
  correct: number;
  total: number;
  ts: number;
}

export interface ListeningResult {
  id?: number;
  activityId: string;
  answers: number[];
  correct: number;
  total: number;
  ts: number;
}

export interface Favorite {
  key: string; // "reading:<id>" | "listening:<id>"
  ts: number;
}

/**
 * IndexedDB schema (Dexie). Bump the version and add a new `.stores()` call
 * when changing indexes — never edit an existing version in place.
 */
export class ItalianoDB extends Dexie {
  profile!: Table<Profile, string>;
  cards!: Table<CardState, string>;
  customWords!: Table<VocabWord, string>;
  generatedReadings!: Table<Reading, string>;
  readingResults!: Table<ReadingResult, number>;
  grammarResults!: Table<GrammarResult, number>;
  generatedLessons!: Table<GrammarLesson, string>;
  generatedListening!: Table<ListeningActivity, string>;
  listeningResults!: Table<ListeningResult, number>;
  writing!: Table<WritingEntry, number>;
  conversations!: Table<ConversationSession, number>;
  events!: Table<StudyEvent, number>;
  studyTime!: Table<StudyTime, [string, string]>;
  mistakes!: Table<MistakeRecord, number>;
  favorites!: Table<Favorite, string>;
  notes!: Table<Note, string>;

  constructor(name = "italiano") {
    super(name);
    this.version(1).stores({
      profile: "id",
      cards: "wordId, state, due, introducedOn, favorite",
      customWords: "id, topic, level",
      generatedReadings: "id, level, genre, createdAt",
      readingResults: "++id, readingId, ts",
      grammarResults: "++id, lessonId, ts",
      generatedLessons: "id, level",
      generatedListening: "id, level, createdAt",
      listeningResults: "++id, activityId, ts",
      writing: "++id, promptId, status, updatedAt",
      conversations: "++id, scenarioId, updatedAt",
      events: "++id, ts, date, skill, kind, refId",
      studyTime: "[date+skill], date, skill",
      mistakes: "++id, ts, tag, skill",
      favorites: "key",
      notes: "key",
    });
  }
}

export const db = new ItalianoDB();

/** All table names, used by backup/restore. */
export const TABLES = [
  "profile",
  "cards",
  "customWords",
  "generatedReadings",
  "readingResults",
  "grammarResults",
  "generatedLessons",
  "generatedListening",
  "listeningResults",
  "writing",
  "conversations",
  "events",
  "studyTime",
  "mistakes",
  "favorites",
  "notes",
] as const;
export type TableName = (typeof TABLES)[number];
