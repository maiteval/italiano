import type { z } from "zod";

export interface GenerateOptions<S extends z.ZodType> {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  schema: S;
  maxTokens: number;
  effort?: "low" | "medium" | "high";
}

export interface GenerateResult<T> {
  data: T;
  model: string;
  usage: { inputTokens: number; outputTokens: number };
}

/** Error raised by providers, mapped to an HTTP response by the router. */
export class ProviderError extends Error {
  constructor(
    public code: "provider_error" | "refused" | "invalid_output" | "rate_limited",
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

/**
 * Provider abstraction: every AI vendor implements `generate`, returning data that
 * already matches the Zod schema. Add a new provider by implementing this interface
 * and registering it in providers/index.ts.
 */
export interface AIProvider {
  name: string;
  generate<S extends z.ZodType>(opts: GenerateOptions<S>): Promise<GenerateResult<z.infer<S>>>;
}
