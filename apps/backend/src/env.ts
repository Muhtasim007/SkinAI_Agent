import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

let loaded = false;

export function loadBackendEnv() {
  if (loaded) return;
  loaded = true;

  for (const file of envFileCandidates()) {
    if (!existsSync(file)) continue;
    const contents = readFileSync(file, "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (process.env[key] !== undefined) continue;
      process.env[key] = unwrapEnvValue(rawValue.trim());
    }
  }
}

export function openAiKeyConfigured() {
  loadBackendEnv();
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function openAiKeyPrefix() {
  loadBackendEnv();
  const key = process.env.OPENAI_API_KEY?.trim();
  return key ? key.slice(0, 7) : undefined;
}

function envFileCandidates() {
  return [
    resolve(process.cwd(), ".env"),
    resolve(process.cwd(), "apps/backend/.env"),
    resolve(process.cwd(), "apps/backend/.env.local"),
    resolve(process.cwd(), "../.env"),
  ];
}

function unwrapEnvValue(value: string) {
  if (
    (value.startsWith("\"") && value.endsWith("\"")) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

loadBackendEnv();
