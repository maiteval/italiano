import { getSettings } from "./settings";

/**
 * Audio is generated with the browser's Web Speech API (speechSynthesis), using an Italian voice.
 * No external audio service is contacted. Quality depends on the voices installed on the device:
 * Chrome/Edge ship online Italian voices; macOS/iOS include "Alice"/"Federica"/"Luca"; Windows has "Elsa"/"Isabella"/"Cosimo".
 */
export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

let voicesCache: SpeechSynthesisVoice[] = [];

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!ttsSupported()) return Promise.resolve([]);
  const list = window.speechSynthesis.getVoices();
  if (list.length) {
    voicesCache = list;
    return Promise.resolve(list);
  }
  return new Promise((resolve) => {
    const done = () => {
      voicesCache = window.speechSynthesis.getVoices();
      resolve(voicesCache);
    };
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

export function italianVoices(): SpeechSynthesisVoice[] {
  return voicesCache.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("it"));
}

const FEMALE = /(alice|federica|elsa|isabella|paola|lucia|carla|bianca|giulia|female|donna|google italiano)/i;
const MALE = /(luca|cosimo|diego|giorgio|paolo|roberto|male|uomo)/i;

function pickVoice(gender?: "f" | "m", index = 0): SpeechSynthesisVoice | undefined {
  const it = italianVoices();
  if (!it.length) return undefined;
  const { voiceURI } = getSettings();
  if (!gender) return it.find((v) => v.voiceURI === voiceURI) ?? it.find((v) => v.localService === false) ?? it[0];
  const re = gender === "f" ? FEMALE : MALE;
  const matches = it.filter((v) => re.test(v.name));
  if (matches.length) return matches[index % matches.length];
  return it[index % it.length];
}

export interface SpeakOptions {
  rate?: number;
  gender?: "f" | "m";
  speakerIndex?: number;
}

/** Speaks Italian text; resolves when finished or cancelled. */
export function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  if (!ttsSupported()) return Promise.reject(new Error("Speech synthesis is not supported in this browser."));
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "it-IT";
    const voice = pickVoice(opts.gender, opts.speakerIndex ?? 0);
    if (voice) u.voice = voice;
    u.rate = opts.rate ?? getSettings().ttsRate;
    // When only one Italian voice exists, vary pitch so dialogue speakers stay distinguishable.
    const onlyOne = italianVoices().length <= 1;
    u.pitch = opts.gender && onlyOne ? (opts.gender === "f" ? 1.2 : 0.85) : 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking(): void {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

// ---------------- Speech recognition ----------------

// Minimal typings: the Web Speech recognition API is not in TypeScript's DOM lib.
interface RecognitionResultLike {
  0: { transcript: string; confidence: number };
  isFinal: boolean;
}
interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function recognitionCtor(): (new () => RecognitionLike) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function recognitionSupported(): boolean {
  return !!recognitionCtor();
}

export interface RecognitionHandle {
  stop(): void;
}

/**
 * Starts Italian speech recognition (browser engine — on Chrome this is processed by Google's servers).
 * Calls onText with interim and final transcripts; onEnd with the final transcript and confidence.
 */
export function startRecognition(handlers: {
  onText: (text: string, final: boolean) => void;
  onEnd: (finalText: string, confidence: number | null) => void;
  onError: (message: string) => void;
}): RecognitionHandle | null {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    handlers.onError("Speech recognition is not supported in this browser. Use Chrome or Edge, or type your answer.");
    return null;
  }
  const rec = new Ctor();
  rec.lang = "it-IT";
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let finalText = "";
  let confidence: number | null = null;
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) {
        finalText += r[0].transcript;
        confidence = r[0].confidence;
      } else interim += r[0].transcript;
    }
    handlers.onText((finalText + " " + interim).trim(), !interim);
  };
  rec.onerror = (e) => {
    const map: Record<string, string> = {
      "not-allowed": "Microphone permission was denied. Allow microphone access in the browser to use speaking practice.",
      "no-speech": "No speech was detected. Try again and speak a little closer to the microphone.",
      network: "The browser's speech service could not be reached (it needs an internet connection).",
      "audio-capture": "No microphone was found.",
    };
    if (e.error !== "aborted") handlers.onError(map[e.error] ?? `Speech recognition error: ${e.error}`);
  };
  rec.onend = () => handlers.onEnd(finalText.trim(), confidence);
  rec.start();
  return { stop: () => rec.stop() };
}

/** Word-level comparison between a target sentence and what was recognised. */
export function compareSpeech(target: string, heard: string): { word: string; ok: boolean }[] {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z' ]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
  const heardWords = new Set(clean(heard));
  return target
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ word: w, ok: clean(w).every((c) => heardWords.has(c)) }));
}
