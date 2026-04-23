import fs from "fs";
import path from "path";
import { WalletsFile, WatchedWallet } from "./types";

const WALLETS_PATH = path.join(__dirname, "..", "data", "wallets.json");

export function loadWallets(): WatchedWallet[] {
  const raw = fs.readFileSync(WALLETS_PATH, "utf-8");
  const parsed = JSON.parse(raw) as WalletsFile;
  return parsed.wallets.filter(
    (w) => w.address && !w.address.startsWith("REPLACE_")
  );
}

export function buildWalletIndex(
  wallets: WatchedWallet[]
): Map<string, WatchedWallet> {
  const m = new Map<string, WatchedWallet>();
  for (const w of wallets) m.set(w.address, w);
  return m;
}
