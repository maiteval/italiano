import type { Env } from "./env";

// In-memory fallback (per Worker isolate). Configure the USAGE KV binding for a persistent global count.
const memory = new Map<string, number>();

function todayKey(): string {
  return `usage:${new Date().toISOString().slice(0, 10)}`;
}

/** Increments today's request counter; returns false when the daily cap is reached. */
export async function consumeQuota(env: Env): Promise<{ ok: boolean; used: number; limit: number }> {
  const limit = Number(env.MAX_REQUESTS_PER_DAY || "150");
  const key = todayKey();
  let used: number;
  if (env.USAGE) {
    used = Number((await env.USAGE.get(key)) || "0");
    if (used >= limit) return { ok: false, used, limit };
    await env.USAGE.put(key, String(used + 1), { expirationTtl: 60 * 60 * 48 });
  } else {
    used = memory.get(key) ?? 0;
    if (used >= limit) return { ok: false, used, limit };
    memory.set(key, used + 1);
  }
  return { ok: true, used: used + 1, limit };
}
