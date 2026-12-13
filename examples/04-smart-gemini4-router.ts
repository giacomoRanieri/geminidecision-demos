import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const prompt =
    process.argv.slice(2).join(" ") ||
    "Design a zero-downtime key-rotation protocol for multi-region JWT verification.";

  const decisionClient = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });
  const route = await decisionClient.decisions.create({
    model: "gemini-decision-1",
    input: prompt,
    questions: {
      is_safe: {
        type: "noul",
        instructions: "Is the prompt benign engineering/general assistance?",
      },
      target_model: {
        type: "choice",
        instructions: "Pick the cheapest Gemini 4 model able to answer accurately.",
        criteria: {
          "gemini-4-hydrogen": "Simple lookups, everyday coding",
          "gemini-4-neon": "Multi-component design, tricky debugging",
          "gemini-4-carbon": "Deep security invariants, formal proofs",
        },
      },
    },
  });

  const safeAns = route.answers?.is_safe;
  const modelAns = route.answers?.target_model;
  console.log("Guardrail:", safeAns);
  console.log("Route decision:", modelAns);

  if (safeAns?.type === "noul" && (safeAns.noul ?? 0) >= 0.65 && modelAns?.type === "choice") {
    const chosen = modelAns.choice || "gemini-4-hydrogen";
    const genClient = new GoogleGenAI({});
    const resp = await genClient.interactions.create({
      model: chosen,
      input: prompt,
    });
    console.log(`\nExecuted on ${chosen}:\n`, resp.output_text?.slice(0, 400));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
