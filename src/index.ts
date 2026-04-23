import express, { Request, Response } from "express";
import { config } from "./config";
import { detectBuy } from "./parser";
import { runSafetyCheck } from "./safety";
import { formatAlert, sendAlert } from "./telegram";
import { HeliusEnhancedTx } from "./types";
import { buildWalletIndex, loadWallets } from "./wallets";

const wallets = loadWallets();
const walletIndex = buildWalletIndex(wallets);
const seenSignatures = new Set<string>();
const SEEN_MAX = 5000;

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, watching: wallets.length });
});

app.post("/webhook", async (req: Request, res: Response) => {
  const auth = req.header("authorization");
  if (auth !== config.helius.authHeader) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }

  const payload = req.body as HeliusEnhancedTx[] | HeliusEnhancedTx;
  const txs = Array.isArray(payload) ? payload : [payload];

  // Ack fast; process async so Helius doesn't retry on slow safety calls.
  res.status(200).json({ ok: true, received: txs.length });

  for (const tx of txs) {
    if (!tx?.signature) continue;
    if (seenSignatures.has(tx.signature)) continue;
    seenSignatures.add(tx.signature);
    if (seenSignatures.size > SEEN_MAX) {
      const first = seenSignatures.values().next().value;
      if (first) seenSignatures.delete(first);
    }

    try {
      const buy = detectBuy(tx, walletIndex);
      if (!buy) continue;
      if (buy.quoteAmountSol > 0 && buy.quoteAmountSol < config.filters.minBuySol) {
        continue;
      }

      console.log(
        `[buy] ${buy.buyerLabel} bought ${buy.tokenMint} for ${buy.quoteAmountSol} SOL (${buy.signature})`
      );

      const safety = await runSafetyCheck(buy.tokenMint);
      const msg = formatAlert(buy, safety);
      await sendAlert(msg);
    } catch (err) {
      console.error("[webhook] processing error:", err);
    }
  }
});

app.listen(config.port, () => {
  console.log(
    `[server] listening on :${config.port}, watching ${wallets.length} wallet(s)`
  );
});
