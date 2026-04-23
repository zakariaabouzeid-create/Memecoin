import axios from "axios";
import { config } from "../src/config";
import { loadWallets } from "../src/wallets";

// Creates or updates a Helius webhook that forwards transactions
// from the watched wallets to PUBLIC_WEBHOOK_URL with WEBHOOK_AUTH_HEADER.
// Docs: https://docs.helius.dev/webhooks-and-websockets/webhooks

async function main(): Promise<void> {
  const wallets = loadWallets();
  if (wallets.length === 0) {
    throw new Error("data/wallets.json has no real addresses.");
  }

  const body = {
    webhookURL: config.helius.publicWebhookUrl,
    transactionTypes: ["SWAP", "TRANSFER", "ANY"],
    accountAddresses: wallets.map((w) => w.address),
    webhookType: "enhanced",
    authHeader: config.helius.authHeader,
  };

  const base = "https://api.helius.xyz/v0/webhooks";
  const auth = `?api-key=${config.helius.apiKey}`;

  if (config.helius.webhookId) {
    const { data } = await axios.put(
      `${base}/${config.helius.webhookId}${auth}`,
      body
    );
    console.log("Updated webhook:", data);
  } else {
    const { data } = await axios.post(`${base}${auth}`, body);
    console.log("Created webhook:", data);
    console.log(
      `\nAdd HELIUS_WEBHOOK_ID=${data.webhookID} to your .env for future updates.`
    );
  }
}

main().catch((err) => {
  const e = err as { response?: { data?: unknown }; message?: string };
  console.error("register-webhook failed:", e.response?.data ?? e.message);
  process.exit(1);
});
