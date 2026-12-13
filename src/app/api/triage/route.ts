import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  estimateDecisionCostUsd,
  formatGeminiError,
  getDecisionClient,
} from "@/lib/gemini";

const RequestSchema = z.object({
  text: z.string().min(1).max(30000),
  mediaBase64: z.string().optional(),
  mediaMimeType: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.parse(await req.json());
    const ai = getDecisionClient();
    const startedAt = performance.now();

    type InputPart =
      | { type: "text"; text: string }
      | { type: "image"; data: string; mime_type: "image/png" | "image/jpeg" | "image/webp" }
      | { type: "document"; data: string; mime_type: "application/pdf" }
      | { type: "audio"; data: string; mime_type: "audio/mp3" | "audio/wav" };

    const inputParts: InputPart[] = [{ type: "text", text: body.text }];
    if (body.mediaBase64 && body.mediaMimeType) {
      if (body.mediaMimeType.startsWith("image/")) {
        inputParts.push({
          type: "image",
          data: body.mediaBase64,
          mime_type: body.mediaMimeType as "image/png",
        });
      } else if (body.mediaMimeType === "application/pdf") {
        inputParts.push({
          type: "document",
          data: body.mediaBase64,
          mime_type: "application/pdf",
        });
      } else if (body.mediaMimeType.startsWith("audio/")) {
        inputParts.push({
          type: "audio",
          data: body.mediaBase64,
          mime_type: body.mediaMimeType as "audio/wav",
        });
      }
    }

    const result = await ai.decisions.create({
      model: "gemini-decision-1",
      input: inputParts,
      questions: {
        is_defect: {
          type: "noul",
          instructions: "Does the customer report or show a physical/hardware defect?",
          criteria: {
            true_description: "Broken, cracked, malfunctioning, or defective hardware/product.",
            false_description: "Sizing, color preference, billing inquiry, or undamaged item.",
          },
        },
        next_action: {
          type: "choice",
          instructions: "Select the single best resolution workflow given item value, tier, and issue.",
          criteria: {
            instant_refund: "Low-cost or clear uncontested defect eligible for immediate refund without return.",
            replacement_shipment: "Defective item requiring expedited replacement shipment.",
            troubleshooting_flow: "May be resolvable with self-service troubleshooting.",
            human_escalation: "High-value order, VIP tier, legal/chargeback threat, or ambiguous policy case.",
          },
        },
        churn_risk: {
          type: "score",
          instructions: "Rate customer churn risk if this ticket is not resolved immediately.",
          criteria: [
            "No churn signal",
            "Mild frustration",
            "Mentions alternatives",
            "Threatens immediate cancellation or dispute",
          ],
        },
      },
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const inputTokens = result.usage?.total_input_tokens ?? 0;

    const isDefect = result.answers?.is_defect;
    const nextAction = result.answers?.next_action;
    const churnRisk = result.answers?.churn_risk;

    // Composing calibrated answers + confidence in code
    let resolvedAction = "human_escalation";
    if (
      isDefect?.type === "noul" &&
      nextAction?.type === "choice" &&
      (nextAction.confidence ?? 0) >= 0.7
    ) {
      resolvedAction = nextAction.choice ?? "human_escalation";
    }

    return NextResponse.json({
      latencyMs,
      resolvedAction,
      usage: {
        inputTokens,
        outputTokens: result.usage?.total_output_tokens ?? 0,
        costUsd: estimateDecisionCostUsd(inputTokens),
      },
      answers: {
        is_defect: isDefect,
        next_action: nextAction,
        churn_risk: churnRisk,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: formatGeminiError(error) },
      { status: 400 }
    );
  }
}
