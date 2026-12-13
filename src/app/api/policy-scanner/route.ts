import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  estimateDecisionCostUsd,
  formatGeminiError,
  getDecisionClient,
} from "@/lib/gemini";
import { POLICY_RULES_40 } from "@/lib/presets";

const RequestSchema = z.object({
  content: z.string().min(1).max(60000),
  pdfBase64: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ai = getDecisionClient();
    const startedAt = performance.now();

    const questions: Record<string, { type: "noul"; instructions: string }> = {};
    for (const rule of POLICY_RULES_40) {
      questions[rule.id] = {
        type: "noul",
        instructions: rule.instructions,
      };
    }

    const input = body.pdfBase64
      ? [
          {
            type: "document" as const,
            data: body.pdfBase64,
            mime_type: "application/pdf" as const,
          },
          { type: "text" as const, text: body.content },
        ]
      : body.content;

    const result = await ai.decisions.create({
      model: "gemini-decision-1",
      input,
      questions,
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const inputTokens = result.usage?.total_input_tokens ?? 0;

    const findings = POLICY_RULES_40.map((rule) => {
      const ans = result.answers?.[rule.id];
      const probability = ans?.type === "noul" ? (ans.noul ?? 0) : 0;
      const confidence = ans?.type === "noul" ? (ans.confidence ?? 0) : 0;
      return {
        ...rule,
        probability,
        confidence,
      };
    });

    return NextResponse.json({
      latencyMs,
      ruleCount: POLICY_RULES_40.length,
      usage: {
        inputTokens,
        outputTokens: result.usage?.total_output_tokens ?? 0,
        costUsd: estimateDecisionCostUsd(inputTokens),
      },
      findings,
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
