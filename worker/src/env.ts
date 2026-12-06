export interface Env {
  ANTHROPIC_API_KEY?: string; // secret
  APP_ACCESS_TOKEN?: string; // secret (optional): required header X-App-Token
  ALLOWED_ORIGINS?: string; // comma-separated
  AI_MODEL?: string;
  AI_PROVIDER?: string;
  MAX_REQUESTS_PER_DAY?: string;
  USAGE?: KVNamespace; // optional persistent counter
}
