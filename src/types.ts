export interface WatchedWallet {
  address: string;
  label: string;
  notes?: string;
}

export interface WalletsFile {
  wallets: WatchedWallet[];
}

export interface HeliusTokenTransfer {
  fromUserAccount?: string;
  toUserAccount?: string;
  fromTokenAccount?: string;
  toTokenAccount?: string;
  tokenAmount?: number;
  mint: string;
}

export interface HeliusNativeTransfer {
  fromUserAccount?: string;
  toUserAccount?: string;
  amount: number;
}

export interface HeliusEnhancedTx {
  signature: string;
  timestamp: number;
  type?: string;
  source?: string;
  feePayer?: string;
  accountData?: Array<{
    account: string;
    nativeBalanceChange: number;
    tokenBalanceChanges?: Array<{
      mint: string;
      rawTokenAmount: { tokenAmount: string; decimals: number };
      tokenAccount: string;
      userAccount: string;
    }>;
  }>;
  tokenTransfers?: HeliusTokenTransfer[];
  nativeTransfers?: HeliusNativeTransfer[];
}

export interface DetectedBuy {
  signature: string;
  timestamp: number;
  buyer: string;
  buyerLabel: string;
  tokenMint: string;
  tokenAmount: number;
  quoteMint: string;
  quoteAmountSol: number;
}

export interface SafetyReport {
  passed: boolean;
  score?: number;
  reasons: string[];
  top10Pct?: number;
  mintRevoked?: boolean;
  freezeRevoked?: boolean;
  lpLockedOrBurned?: boolean;
}
