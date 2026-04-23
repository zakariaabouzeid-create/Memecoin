import { QUOTE_MINTS, SOL_MINT } from "./config";
import {
  DetectedBuy,
  HeliusEnhancedTx,
  WatchedWallet,
} from "./types";

const LAMPORTS_PER_SOL = 1_000_000_000;

// Detect a buy where `buyer` spent SOL/USDC and received a non-quote SPL token
// in a single transaction. Returns null if the tx isn't a clear buy.
export function detectBuy(
  tx: HeliusEnhancedTx,
  wallets: Map<string, WatchedWallet>
): DetectedBuy | null {
  const transfers = tx.tokenTransfers ?? [];
  if (transfers.length === 0) return null;

  // Aggregate token flow per (wallet, mint)
  const flow = new Map<string, Map<string, number>>();
  const bump = (wallet: string, mint: string, delta: number) => {
    let m = flow.get(wallet);
    if (!m) {
      m = new Map();
      flow.set(wallet, m);
    }
    m.set(mint, (m.get(mint) ?? 0) + delta);
  };

  for (const t of transfers) {
    if (!t.mint || t.tokenAmount == null) continue;
    if (t.fromUserAccount) bump(t.fromUserAccount, t.mint, -t.tokenAmount);
    if (t.toUserAccount) bump(t.toUserAccount, t.mint, t.tokenAmount);
  }

  // Add native SOL flow (wrapped SOL swaps often show as nativeTransfers)
  for (const n of tx.nativeTransfers ?? []) {
    const solDelta = n.amount / LAMPORTS_PER_SOL;
    if (n.fromUserAccount) bump(n.fromUserAccount, SOL_MINT, -solDelta);
    if (n.toUserAccount) bump(n.toUserAccount, SOL_MINT, solDelta);
  }

  for (const [wallet, mints] of flow) {
    const watched = wallets.get(wallet);
    if (!watched) continue;

    let boughtMint: string | null = null;
    let boughtAmount = 0;
    let quoteMint: string | null = null;
    let quoteSpentSol = 0;

    for (const [mint, delta] of mints) {
      if (QUOTE_MINTS.has(mint)) {
        if (delta < 0) {
          quoteMint = mint;
          // For USDC we approximate SOL equivalent later; for now track raw.
          quoteSpentSol = Math.max(quoteSpentSol, -delta);
        }
      } else if (delta > boughtAmount) {
        boughtMint = mint;
        boughtAmount = delta;
      }
    }

    if (boughtMint && quoteMint && quoteSpentSol > 0) {
      return {
        signature: tx.signature,
        timestamp: tx.timestamp,
        buyer: wallet,
        buyerLabel: watched.label,
        tokenMint: boughtMint,
        tokenAmount: boughtAmount,
        quoteMint,
        // USDC is denominated as units, not SOL — we flag but don't convert in v0.
        quoteAmountSol: quoteMint === SOL_MINT ? quoteSpentSol : 0,
      };
    }
  }

  return null;
}
