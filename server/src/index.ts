import fs from "node:fs";
import path from "node:path";
import { createApp } from "./app.js";

// Lightweight .env loader without extra dependencies
function loadLocalEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", ".env"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

loadLocalEnv();

const PORT = Number(process.env.PORT || 4000);
const { app } = createApp();

app.listen(PORT, () => {
  console.log(`MarketMate AI server listening on http://localhost:${PORT}`);
});
