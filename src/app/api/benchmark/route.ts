import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  estimateDecisionCostUsd,
  estimateModelCostUsd,
  formatGeminiError,
  getDecisionClient,
  getGemini4Client,
} from "@/lib/gemini";
import { BENCHMARK_QUESTIONS } from "@/lib/presets";

const RequestSchema = z.object({
  input: z.string().min(1).max(30000),
  generativeModel: z
    .enum(["gemini-4-hydrogen", "gemini-3.5-flash-lite"])
    .default("gemini-4-hydrogen"),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const decisionClient = getDecisionClient();
    const genClient = getGemini4Client();

    const questions: Record<string, { type: "noul"; instructions: string }> = {};
    const schemaProperties: Record<string, { type: "boolean" }> = {};
    const required: string[] = [];

    for (const q of BENCHMARK_QUESTIONS) {
      questions[q.key] = { type: "noul", instructions: q.instructions };
      schemaProperties[q.key] = { type: "boolean" };
      required.push(q.key);
    }

    const decStart = performance.now();
    const decisionPromise = decisionClient.decisions
      .create({
        model: "gemini-decision-1",
        input: body.input,
        questions,
      })
      .then((res) => ({
        latencyMs: Math.round(performance.now() - decStart),
        res,
      }));

    const genStart = performance.now();
    const genPromise = genClient.interactions
      .create({
        model: body.generativeModel,
        input: `Evaluate all 20 boolean checks against the input below and return strict JSON.\n\nChecklist:\n${BENCHMARK_QUESTIONS.map(
          (q) => `- ${q.key}: ${q.instructions}`
        ).join("\n")}\n\nInput:\n${body.input}`,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: schemaProperties,
            required,
          },
        },
      })
      .then((res) => ({
        latencyMs: Math.round(performance.now() - genStart),
        res,
      }));

    const [decOut, genOut] = await Promise.all([decisionPromise, genPromise]);

    const decInputTokens = decOut.res.usage?.total_input_tokens ?? 0;
    const decOutputTokens = decOut.res.usage?.total_output_tokens ?? 0;

    const genInputTokens = genOut.res.usage?.total_input_tokens ?? 0;
    const genOutputTokens = genOut.res.usage?.total_output_tokens ?? 0;
    const genThoughtTokens = genOut.res.usage?.total_thought_tokens ?? 0;

    let genParsed: Record<string, boolean> = {};
    try {
      genParsed = JSON.parse(genOut.res.output_text ?? "{}");
    } catch {
      genParsed = {};
    }

    const rows = BENCHMARK_QUESTIONS.map((q) => {
      const ans = decOut.res.answers?.[q.key];
      const prob = ans?.type === "noul" ? (ans.noul ?? 0) : 0;
      const conf = ans?.type === "noul" ? (ans.confidence ?? 0) : 0;
      return {
        key: q.key,
        instructions: q.instructions,
        decisionProb: prob,
        decisionConfidence: conf,
        decisionBool: prob >= 0.5,
        generativeBool: Boolean(genParsed[q.key]),
      };
    });

    return NextResponse.json({
      decision: {
        model: "gemini-decision-1",
        latencyMs: decOut.latencyMs,
        inputTokens: decInputTokens,
        outputTokens: decOutputTokens,
        costUsd: estimateDecisionCostUsd(decInputTokens),
      },
      generative: {
        model: body.generativeModel,
        latencyMs: genOut.latencyMs,
        inputTokens: genInputTokens,
        outputTokens: genOutputTokens,
        thoughtTokens: genThoughtTokens,
        costUsd: estimateModelCostUsd(
          body.generativeModel,
          genInputTokens,
          genOutputTokens,
          genThoughtTokens
        ),
      },
      rows,
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
