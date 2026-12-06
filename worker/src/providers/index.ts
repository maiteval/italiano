import { ProviderError } from "./types";
import type { Env } from "../env";
import { createAnthropicProvider } from "./anthropic";
import type { AIProvider } from "./types";

/** Picks the provider from AI_PROVIDER (default "anthropic"). Register new providers here. */
export function getProvider(env: Env): AIProvider {
  const name = (env.AI_PROVIDER || "anthropic").toLowerCase();
  switch (name) {
    case "anthropic":
      if (!env.ANTHROPIC_API_KEY) throw new ProviderError("provider_error", "ANTHROPIC_API_KEY secret is not configured on the Worker.", 503);
      return createAnthropicProvider(env.ANTHROPIC_API_KEY, env.AI_MODEL || "claude-opus-5-5");
    default:
      throw new ProviderError("provider_error", `Unknown AI_PROVIDER "${name}".`, 503);
  }
}
