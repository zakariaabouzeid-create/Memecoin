import axios from "axios";
import { config } from "./config";
import { DetectedBuy, SafetyReport } from "./types";

const TG_API = `https://api.telegram.org/bot${config.telegram.botToken}`;

function escapeMd(s: string): string {
  return s.replace(/[_*`\[\]()~>#+\-=|{}.!\\]/g, (c) => `\\${c}`);
}

export function formatAlert(buy: DetectedBuy, safety: SafetyReport): string {
  const dex = `https://dexscreener.com/solana/${buy.tokenMint}`;
  const gmgn = `https://gmgn.ai/sol/token/${buy.tokenMint}`;
  const photon = `https://photon-sol.tinyastro.io/en/lp/${buy.tokenMint}`;
  const sig = `https://solscan.io/tx/${buy.signature}`;

  const verdict = safety.passed ? "PASS" : "FAIL";
  const reasonLine =
    safety.reasons.length > 0 ? safety.reasons.join(", ") : "—";

  const lines = [
    `*${escapeMd(buy.buyerLabel)}* bought`,
    `Token: \`${buy.tokenMint}\``,
    `Spent: ${buy.quoteAmountSol.toFixed(3)} SOL`,
    `Safety: *${verdict}* — ${escapeMd(reasonLine)}`,
    safety.top10Pct !== undefined
      ? `Top10 holders: ${safety.top10Pct.toFixed(1)}%`
      : "",
    "",
    `[DexScreener](${dex}) · [GMGN](${gmgn}) · [Photon](${photon}) · [Tx](${sig})`,
  ].filter(Boolean);

  return lines.join("\n");
}

export async function sendAlert(text: string): Promise<void> {
  try {
    await axios.post(`${TG_API}/sendMessage`, {
      chat_id: config.telegram.chatId,
      text,
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    });
  } catch (err) {
    const e = err as { response?: { data?: unknown }; message?: string };
    console.error(
      "[telegram] sendMessage failed:",
      e.response?.data ?? e.message
    );
  }
}
