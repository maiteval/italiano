import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { type AIProvider, type GenerateOptions, type GenerateResult, ProviderError } from "./types";

/** Anthropic (Claude) provider using structured outputs, validated against the task's Zod schema. */
export function createAnthropicProvider(apiKey: string, model: string): AIProvider {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 90_000 });

  return {
    name: "anthropic",
    async generate<S extends z.ZodType>(opts: GenerateOptions<S>): Promise<GenerateResult<z.infer<S>>> {
      try {
        const response = await client.beta.messages.parse({
          model,
          max_tokens: opts.maxTokens,
          system: opts.system,
          messages: opts.messages,
          output_config: {
            effort: opts.effort ?? "low",
            format: betaZodOutputFormat(opts.schema),
          },
          // If a safety classifier declines, the API retries the same request on a fallback model.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        });

        if (response.stop_reason === "refusal") {
          throw new ProviderError("refused", "The AI declined this request. Try rephrasing it.", 422);
        }
        if (response.stop_reason === "max_tokens") {
          throw new ProviderError("invalid_output", "The AI response was too long and got cut off. Try a shorter request.", 502);
        }
        const parsed = response.parsed_output as z.infer<S> | null | undefined;
        if (parsed == null) throw new ProviderError("invalid_output", "The AI returned data in an unexpected format.", 502);

        return {
          data: parsed,
          model: response.model,
          usage: { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens },
        };
      } catch (err) {
        if (err instanceof ProviderError) throw err;
        if (err instanceof Anthropic.RateLimitError) throw new ProviderError("rate_limited", "The AI provider is busy (rate limit). Please wait a minute.", 429);
        if (err instanceof Anthropic.AuthenticationError) throw new ProviderError("provider_error", "The Worker's Anthropic API key is missing or invalid.", 502);
        if (err instanceof Anthropic.BadRequestError) throw new ProviderError("provider_error", `The AI provider rejected the request: ${err.message}`, 502);
        if (err instanceof Anthropic.APIConnectionError) throw new ProviderError("provider_error", "Could not reach the AI provider.", 502);
        if (err instanceof Anthropic.APIError) throw new ProviderError("provider_error", `AI provider error (${err.status ?? "unknown"}).`, 502);
        throw new ProviderError("provider_error", err instanceof Error ? err.message : "Unknown AI error.", 502);
      }
    },
  };
}
