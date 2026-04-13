import { config as loadEnv } from "dotenv";

import type { HarnessConfig } from "./types.js";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4.1-mini";
export function getHarnessConfig(): HarnessConfig {
  loadEnv();

  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "Missing OPENAI_API_KEY. Copy .env.example to .env and set your provider credentials.",
    );
  }

  return {
    baseDir: process.cwd(),
    maxIterations: parseOptionalPositiveInteger(process.env.AGENT_MAX_ITERATIONS),
    llm: {
      apiKey,
      baseURL: process.env.OPENAI_BASE_URL?.trim() || DEFAULT_BASE_URL,
      model: process.env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
    },
  };
}

function parseOptionalPositiveInteger(rawValue: string | undefined): number | undefined {
  const trimmedValue = rawValue?.trim();

  if (!trimmedValue) {
    return undefined;
  }

  const parsedValue = Number.parseInt(trimmedValue, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return undefined;
  }

  return parsedValue;
}
