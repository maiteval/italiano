import { type AIRequest, type AIResponse, type AITask, type LearnerContext, responseSchemas } from "@shared/ai";
import { db } from "@/database/db";
import { ALL_LESSON_IDS, lessonTitle } from "@/data/grammar";
import { dayKey } from "@/utils/date";
import { getSettings } from "./settings";
import type { CEFR } from "@/types";

/**
 * Frontend AI service. Calls the Cloudflare Worker — never the AI provider directly —
 * so no API key ever reaches the browser. Swapping providers happens on the Worker.
 */
export class AIError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const USAGE_KEY = "italiano.aiUsage.v1";

export function getAIUsageToday(): number {
  try {
    const raw = JSON.parse(localStorage.getItem(USAGE_KEY) || "{}");
    return raw.date === dayKey() ? raw.count : 0;
  } catch {
    return 0;
  }
}

function bumpUsage(): void {
  const count = getAIUsageToday() + 1;
  localStorage.setItem(USAGE_KEY, JSON.stringify({ date: dayKey(), count }));
}

export function aiBaseUrl(): string {
  const s = getSettings().aiEndpoint.trim() || (import.meta.env.VITE_AI_ENDPOINT as string | undefined) || "";
  return s.replace(/\/+$/, "");
}

/** Minimal learner context: level + top recurring weak areas (lesson titles). Never full history. */
export async function learnerContext(module?: string): Promise<LearnerContext> {
  const profile = await db.profile.get("me");
  const since = Date.now() - 30 * 86_400_000;
  const recent = await db.mistakes.where("ts").above(since).toArray();
  const counts = new Map<string, number>();
  for (const m of recent) counts.set(m.tag, (counts.get(m.tag) ?? 0) + 1);
  const weakAreas = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag]) => lessonTitle(tag));
  return { level: (profile?.level ?? "A2") as CEFR, weakAreas, module };
}

export const LESSON_IDS = ALL_LESSON_IDS;

export async function aiRequest<T extends AITask>(task: T, payload: Omit<AIRequest<T>, "context"> & { context?: LearnerContext }, module?: string): Promise<AIResponse<T>> {
  const settings = getSettings();
  if (!settings.aiEnabled) throw new AIError("disabled", "AI features are turned off in Settings.");
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new AIError("offline", "You are offline. AI features need an internet connection; everything else keeps working.");
  if (getAIUsageToday() >= settings.aiDailyLimit) {
    throw new AIError("limit", `You reached your daily AI limit (${settings.aiDailyLimit} requests). Change it in Settings → AI.`);
  }

  const context = payload.context ?? (await learnerContext(module));
  const body = { ...payload, context };
  let res: Response;
  try {
    res = await fetch(`${aiBaseUrl()}/api/ai/${task}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(settings.aiToken ? { "X-App-Token": settings.aiToken } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AIError("network", "The AI service could not be reached. Check that the Worker is running (see README) and the endpoint in Settings → AI.");
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON response, e.g. dev proxy error page */
  }
  if (!res.ok) {
    const msg = (json as { error?: { message?: string; code?: string } } | null)?.error;
    if (res.status === 404 && !msg) throw new AIError("not_found", "The AI endpoint was not found. Is the Worker running and the endpoint correct?");
    if ((res.status === 502 || res.status === 504 || res.status === 500) && !msg)
      throw new AIError("network", "The AI Worker is not running. Start it with `npm run dev:worker` (see README).");
    throw new AIError(msg?.code ?? "http_" + res.status, msg?.message ?? `AI request failed (${res.status}).`);
  }
  bumpUsage();

  const data = (json as { data?: unknown } | null)?.data;
  const validated = responseSchemas[task].safeParse(data);
  if (!validated.success) throw new AIError("invalid_output", "The AI returned an unexpected format. Please try again.");
  return validated.data as AIResponse<T>;
}

export async function checkHealth(): Promise<{ ok: boolean; aiConfigured?: boolean; model?: string; tokenRequired?: boolean; message?: string }> {
  try {
    const res = await fetch(`${aiBaseUrl()}/api/health`);
    if (!res.ok) return { ok: false, message: `Worker responded with ${res.status}.` };
    return await res.json();
  } catch {
    return { ok: false, message: "Worker not reachable." };
  }
}
