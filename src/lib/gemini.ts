import { GoogleGenAI } from "@google/genai";

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "GEMINI_API_KEY is not configured. Run `npm run setup:key` or add GEMINI_API_KEY to .env.local."
    );
    this.name = "MissingApiKeyError";
  }
}

export function isApiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

export function getDecisionClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  });
}

export function getGemini4Client(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1" },
  });
}

export function estimateDecisionCostUsd(inputTokens: number): number {
  // gemini-decision-1: $0.10 / 1M input tokens, 0 output tokens
  return (inputTokens / 1_000_000) * 0.1;
}

export function estimateModelCostUsd(
  model: "gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon" | "gemini-3.5-flash-lite",
  inputTokens: number,
  outputTokens: number,
  thoughtTokens = 0
): number {
  const rates = {
    "gemini-4-hydrogen": { in: 1.5, out: 7.5 },
    "gemini-4-neon": { in: 3.0, out: 15.0 },
    "gemini-4-carbon": { in: 4.0, out: 20.0 },
    "gemini-3.5-flash-lite": { in: 0.1, out: 0.4 },
  }[model];
  return (
    (inputTokens / 1_000_000) * rates.in +
    ((outputTokens + thoughtTokens) / 1_000_000) * rates.out
  );
}

export function formatGeminiError(error: unknown): string {
  if (error instanceof MissingApiKeyError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
