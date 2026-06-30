import { config } from "dotenv";
import { existsSync } from "fs";
import { resolve } from "path";

/** Load apps/web/.env.local whether the script runs from repo root or apps/web. */
export function loadWebEnv(): void {
  const candidates = [
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), "apps/web/.env.local"),
    resolve(__dirname, "../.env.local"),
  ];

  for (const path of candidates) {
    if (existsSync(path)) {
      config({ path });
      return;
    }
  }
}
