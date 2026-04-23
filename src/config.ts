import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error(`Env ${name} must be a number, got: ${v}`);
  return n;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined) return fallback;
  return v.toLowerCase() === "true";
}

export const config = {
  port: num("PORT", 3000),

  helius: {
    apiKey: required("HELIUS_API_KEY"),
    webhookId: process.env.HELIUS_WEBHOOK_ID ?? "",
    publicWebhookUrl: required("PUBLIC_WEBHOOK_URL"),
    authHeader: required("WEBHOOK_AUTH_HEADER"),
  },

  telegram: {
    botToken: required("TELEGRAM_BOT_TOKEN"),
    chatId: required("TELEGRAM_CHAT_ID"),
  },

  filters: {
    minBuySol: num("MIN_BUY_SOL", 0.1),
  },

  safety: {
    maxTop10Pct: num("SAFETY_MAX_TOP10_PCT", 25),
    requireMintRevoked: bool("SAFETY_REQUIRE_MINT_REVOKED", true),
    requireFreezeRevoked: bool("SAFETY_REQUIRE_FREEZE_REVOKED", true),
    requireLpLockedOrBurned: bool("SAFETY_REQUIRE_LP_LOCKED_OR_BURNED", true),
  },
};

export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const QUOTE_MINTS = new Set([SOL_MINT, USDC_MINT]);
