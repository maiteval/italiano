/**
 * Italiano AI Worker — the only component that holds the AI provider key.
 *
 * Routes
 *   GET  /api/health          → { ok, provider, model, aiConfigured }
 *   POST /api/ai/:task        → validated JSON for the task (see shared/ai.ts)
 *
 * Protection: CORS allow-list (ALLOWED_ORIGINS), optional shared passphrase (APP_ACCESS_TOKEN,
 * sent as X-App-Token), request validation with Zod, a daily request cap, and per-task token caps.
 */
import { type AIErrorBody, type AITask, requestSchemas, responseSchemas } from "../../shared/ai";
import type { Env } from "./env";
import { consumeQuota } from "./limits";
import { builders } from "./prompts";
import { getProvider } from "./providers";
import { ProviderError } from "./providers/types";

const MAX_BODY_BYTES = 64_000;

function corsHeaders(origin: string | null, env: Env): Record<string, string> {
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = origin && (allowed.includes(origin) || allowed.includes("*"));
  return {
    ...(ok ? { "Access-Control-Allow-Origin": origin! } : {}),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Token",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
}

function error(code: AIErrorBody["error"]["code"], message: string, status: number, headers: Record<string, string>): Response {
  return json({ error: { code, message } } satisfies AIErrorBody, status, headers);
}

/** Constant-time string comparison for the access token. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    // Browsers always send Origin on cross-origin requests; reject origins not on the allow-list.
    if (origin && !cors["Access-Control-Allow-Origin"]) {
      return error("forbidden_origin", `Origin ${origin} is not allowed. Add it to ALLOWED_ORIGINS in wrangler.toml.`, 403, cors);
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json(
        { ok: true, provider: env.AI_PROVIDER || "anthropic", model: env.AI_MODEL || "claude-opus-5-5", aiConfigured: !!env.ANTHROPIC_API_KEY, tokenRequired: !!env.APP_ACCESS_TOKEN },
        200,
        cors,
      );
    }

    const match = url.pathname.match(/^\/api\/ai\/([a-zA-Z]+)$/);
    if (!match || request.method !== "POST") return error("bad_request", "Not found.", 404, cors);

    if (env.APP_ACCESS_TOKEN) {
      const token = request.headers.get("X-App-Token") || "";
      if (!safeEqual(token, env.APP_ACCESS_TOKEN)) {
        return error("unauthorized", "Missing or wrong access token. Set it in Settings → AI.", 401, cors);
      }
    }

    const task = match[1] as AITask;
    if (!(task in requestSchemas)) return error("bad_request", `Unknown task "${task}".`, 400, cors);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return error("bad_request", "Request too large.", 413, cors);
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return error("bad_request", "Body must be JSON.", 400, cors);
    }
    const parsed = requestSchemas[task].safeParse(body);
    if (!parsed.success) return error("bad_request", `Invalid request: ${parsed.error.issues[0]?.message ?? "validation failed"}`, 400, cors);

    const quota = await consumeQuota(env);
    if (!quota.ok) return error("rate_limited", `Daily AI limit reached (${quota.limit} requests). It resets at 00:00 UTC.`, 429, cors);

    try {
      const provider = getProvider(env);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const prompt = (builders[task] as (r: any) => ReturnType<(typeof builders)[AITask]>)(parsed.data);
      const result = await provider.generate({
        system: prompt.system,
        messages: prompt.messages,
        schema: responseSchemas[task],
        maxTokens: prompt.maxTokens,
        effort: prompt.effort,
      });
      return json({ data: result.data, meta: { model: result.model, usage: result.usage, quota: { used: quota.used, limit: quota.limit } } }, 200, cors);
    } catch (err) {
      if (err instanceof ProviderError) return error(err.code, err.message, err.status, cors);
      return error("server_error", err instanceof Error ? err.message : "Unexpected error.", 500, cors);
    }
  },
} satisfies ExportedHandler<Env>;
