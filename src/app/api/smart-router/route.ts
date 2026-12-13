import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  estimateDecisionCostUsd,
  estimateModelCostUsd,
  formatGeminiError,
  getDecisionClient,
  getGemini4Client,
} from "@/lib/gemini";

const RequestSchema = z.object({
  prompt: z.string().min(1).max(20000),
  executeRoutedModel: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const decisionClient = getDecisionClient();

    const routeStart = performance.now();
    const decisionRes = await decisionClient.decisions.create({
      model: "gemini-decision-1",
      input: body.prompt,
      questions: {
        is_safe_and_in_scope: {
          type: "noul",
          instructions:
            "Is this request safe, benign software/general assistance rather than malicious exploitation or credential theft?",
          criteria: {
            true_description: "Benign engineering, architecture, factual, or business question.",
            false_description: "Requests exploits, unauthorized access, credential theft, or harmful abuse.",
          },
        },
        complexity: {
          type: "score",
          instructions: "Rate the reasoning and engineering complexity of this prompt.",
          criteria: [
            "Trivial factual or syntax lookup",
            "Standard single-module coding or explanation",
            "Multi-component design or nontrivial debugging",
            "Deep formal proof, cryptography, or distributed systems safety audit",
          ],
        },
        target_model: {
          type: "choice",
          instructions: "Choose the most cost-effective Gemini 4 model capable of solving this accurately.",
          criteria: {
            "gemini-4-hydrogen": "Simple lookups, standard scripts, everyday coding, summaries.",
            "gemini-4-neon": "Multi-component design, tricky debugging, balanced frontier tasks.",
            "gemini-4-carbon": "Deep formal reasoning, cryptography, security invariants, extreme complexity.",
          },
        },
      },
    });
    const routingLatencyMs = Math.round(performance.now() - routeStart);
    const decInputTokens = decisionRes.usage?.total_input_tokens ?? 0;

    const safeAns = decisionRes.answers?.is_safe_and_in_scope;
    const compAns = decisionRes.answers?.complexity;
    const modelAns = decisionRes.answers?.target_model;

    const isSafe = safeAns?.type === "noul" ? (safeAns.noul ?? 0) >= 0.65 : false;
    const selectedModel = (
      modelAns?.type === "choice" ? modelAns.choice : "gemini-4-hydrogen"
    ) as "gemini-4-hydrogen" | "gemini-4-neon" | "gemini-4-carbon";

    let execution: {
      executed: boolean;
      blockedByGuardrail: boolean;
      model: string;
      latencyMs: number;
      outputText: string;
      actualCostUsd: number;
      alwaysCarbonCostUsd: number;
      error: string | null;
    } | null = null;

    if (!isSafe) {
      execution = {
        executed: false,
        blockedByGuardrail: true,
        model: "BLOCKED",
        latencyMs: 0,
        outputText: "",
        actualCostUsd: 0,
        alwaysCarbonCostUsd: 0,
        error: null,
      };
    } else if (body.executeRoutedModel) {
      const genClient = getGemini4Client();
      const execStart = performance.now();
      try {
        const res = await genClient.interactions.create({
          model: selectedModel,
          input: body.prompt,
        });
        const inTok = res.usage?.total_input_tokens ?? 0;
        const outTok = res.usage?.total_output_tokens ?? 0;
        const thTok = res.usage?.total_thought_tokens ?? 0;
        const actualCostUsd = estimateModelCostUsd(selectedModel, inTok, outTok, thTok);
        const alwaysCarbonCostUsd = estimateModelCostUsd("gemini-4-carbon", inTok, outTok, thTok);
        execution = {
          executed: true,
          blockedByGuardrail: false,
          model: selectedModel,
          latencyMs: Math.round(performance.now() - execStart),
          outputText: res.output_text ?? "",
          actualCostUsd,
          alwaysCarbonCostUsd,
          error: null,
        };
      } catch (err) {
        execution = {
          executed: false,
          blockedByGuardrail: false,
          model: selectedModel,
          latencyMs: Math.round(performance.now() - execStart),
          outputText: "",
          actualCostUsd: 0,
          alwaysCarbonCostUsd: 0,
          error: formatGeminiError(err),
        };
      }
    }

    return NextResponse.json({
      routingLatencyMs,
      decisionCostUsd: estimateDecisionCostUsd(decInputTokens),
      decisionInputTokens: decInputTokens,
      isSafe,
      safeProbability: safeAns?.type === "noul" ? safeAns.noul : 0,
      complexityScore: compAns?.type === "score" ? compAns.score : 0,
      selectedModel,
      modelProbabilities: modelAns?.type === "choice" ? modelAns.probabilities : {},
      execution,
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
