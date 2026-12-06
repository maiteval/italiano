// @vitest-environment node
import { describe, expect, it } from "vitest";
import worker from "../worker/src/index";
import type { Env } from "../worker/src/env";

const ORIGIN = "http://localhost:5173";

function env(over: Partial<Env> = {}): Env {
  return { ANTHROPIC_API_KEY: "", APP_ACCESS_TOKEN: "", ALLOWED_ORIGINS: ORIGIN, AI_MODEL: "claude-opus-5-5", AI_PROVIDER: "anthropic", MAX_REQUESTS_PER_DAY: "150", ...over } as Env;
}

function req(path: string, init: RequestInit & { origin?: string | null } = {}): Request {
  const headers = new Headers(init.headers);
  if (init.origin !== null) headers.set("Origin", init.origin ?? ORIGIN);
  return new Request(`https://worker.test${path}`, { ...init, headers });
}

const tutorBody = JSON.stringify({ context: { level: "A2" }, messages: [{ role: "user", content: "Ciao" }] });

describe("worker", () => {
  it("reports health without exposing secrets", async () => {
    const res = await worker.fetch(req("/api/health"), env({ ANTHROPIC_API_KEY: "sk-ant-secret", APP_ACCESS_TOKEN: "pass" }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("sk-ant-secret");
    expect(text).not.toContain("pass\"");
    expect(JSON.parse(text)).toMatchObject({ ok: true, aiConfigured: true, tokenRequired: true });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
  });

  it("rejects origins outside the allow-list", async () => {
    const res = await worker.fetch(req("/api/health", { origin: "https://evil.example" }), env());
    expect(res.status).toBe(403);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("requires the access token when one is configured", async () => {
    const res = await worker.fetch(req("/api/ai/tutor", { method: "POST", body: tutorBody, headers: { "X-App-Token": "wrong" } }), env({ APP_ACCESS_TOKEN: "right" }));
    expect(res.status).toBe(401);
  });

  it("validates task names and request bodies", async () => {
    expect((await worker.fetch(req("/api/ai/nope", { method: "POST", body: tutorBody }), env())).status).toBe(400);
    expect((await worker.fetch(req("/api/ai/tutor", { method: "POST", body: "{" }), env())).status).toBe(400);
    expect((await worker.fetch(req("/api/ai/tutor", { method: "POST", body: JSON.stringify({ context: { level: "Z9" }, messages: [] }) }), env())).status).toBe(400);
    expect((await worker.fetch(req("/api/ai/tutor", { method: "POST", body: "x".repeat(70_000) }), env())).status).toBe(413);
  });

  it("returns a clear error when the API key is not configured", async () => {
    const res = await worker.fetch(req("/api/ai/tutor", { method: "POST", body: tutorBody, headers: { "X-App-Token": "t" } }), env({ APP_ACCESS_TOKEN: "t" }));
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("provider_error");
    expect(body.error.message).toMatch(/ANTHROPIC_API_KEY/);
  });

  it("enforces the daily request cap", async () => {
    const e = env({ MAX_REQUESTS_PER_DAY: "0" });
    const res = await worker.fetch(req("/api/ai/tutor", { method: "POST", body: tutorBody }), e);
    expect(res.status).toBe(429);
  });

  it("answers CORS preflight", async () => {
    const res = await worker.fetch(req("/api/ai/tutor", { method: "OPTIONS" }), env());
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Headers")).toContain("X-App-Token");
  });
});
