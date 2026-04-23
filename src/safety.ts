import axios from "axios";
import { config } from "./config";
import { SafetyReport } from "./types";

interface RugCheckReport {
  score?: number;
  score_normalised?: number;
  mintAuthority?: string | null;
  freezeAuthority?: string | null;
  topHolders?: Array<{ pct?: number; insider?: boolean }>;
  markets?: Array<{
    lp?: {
      lpLockedPct?: number;
      lpLocked?: number;
      lpBurned?: number;
    };
  }>;
  risks?: Array<{ name: string; level: string; description?: string }>;
}

// RugCheck public API — free, no key required for basic reports.
const RUGCHECK_BASE = "https://api.rugcheck.xyz/v1";

export async function runSafetyCheck(mint: string): Promise<SafetyReport> {
  const reasons: string[] = [];
  try {
    const { data } = await axios.get<RugCheckReport>(
      `${RUGCHECK_BASE}/tokens/${mint}/report`,
      { timeout: 8000 }
    );

    const mintRevoked = data.mintAuthority == null;
    const freezeRevoked = data.freezeAuthority == null;

    const top10Pct = (data.topHolders ?? [])
      .slice(0, 10)
      .reduce((sum, h) => sum + (h.pct ?? 0), 0);

    let lpLockedOrBurned = false;
    for (const m of data.markets ?? []) {
      const lp = m.lp;
      if (!lp) continue;
      if ((lp.lpLockedPct ?? 0) >= 90) lpLockedOrBurned = true;
      if ((lp.lpBurned ?? 0) > 0) lpLockedOrBurned = true;
    }

    if (config.safety.requireMintRevoked && !mintRevoked) {
      reasons.push("mint authority not revoked");
    }
    if (config.safety.requireFreezeRevoked && !freezeRevoked) {
      reasons.push("freeze authority not revoked");
    }
    if (config.safety.requireLpLockedOrBurned && !lpLockedOrBurned) {
      reasons.push("LP not locked/burned");
    }
    if (top10Pct > config.safety.maxTop10Pct) {
      reasons.push(
        `top10 holders ${top10Pct.toFixed(1)}% > ${config.safety.maxTop10Pct}%`
      );
    }
    for (const risk of data.risks ?? []) {
      if (risk.level === "danger") reasons.push(`risk: ${risk.name}`);
    }

    return {
      passed: reasons.length === 0,
      score: data.score_normalised ?? data.score,
      reasons,
      top10Pct,
      mintRevoked,
      freezeRevoked,
      lpLockedOrBurned,
    };
  } catch (err) {
    const e = err as { message?: string };
    return {
      passed: false,
      reasons: [`safety check failed: ${e.message ?? "unknown"}`],
    };
  }
}
