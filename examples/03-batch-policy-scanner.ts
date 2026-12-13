import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { POLICY_RULES_40, SAMPLE_COMPLIANCE_DOCS } from "../src/lib/presets";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const ai = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });
  const questions: Record<string, { type: "noul"; instructions: string }> = {};
  for (const rule of POLICY_RULES_40) {
    questions[rule.id] = { type: "noul", instructions: rule.instructions };
  }

  const start = performance.now();
  const result = await ai.decisions.create({
    model: "gemini-decision-1",
    input: SAMPLE_COMPLIANCE_DOCS[0].content.en,
    questions,
  });
  const ms = Math.round(performance.now() - start);

  console.log(`Evaluated ${POLICY_RULES_40.length} rules in ${ms} ms`);
  console.log("Usage:", result.usage);

  for (const rule of POLICY_RULES_40) {
    const ans = result.answers?.[rule.id];
    if (ans?.type === "noul" && (ans.noul ?? 0) >= 0.75) {
      console.log(`FLAGGED ${rule.id}: P=${ans.noul?.toFixed(2)} (${rule.category})`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
