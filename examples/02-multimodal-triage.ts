import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

/**
 * Usage:
 *   npx tsx examples/02-multimodal-triage.ts path/to/damage.png
 */
async function main() {
  const [imagePath] = process.argv.slice(2);
  if (!imagePath) {
    console.error("Usage: npx tsx examples/02-multimodal-triage.ts <image.png>");
    process.exit(1);
  }

  const ai = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });
  const imgB64 = readFileSync(imagePath).toString("base64");

  const result = await ai.decisions.create({
    model: "gemini-decision-1",
    input: [
      { type: "image", data: imgB64, mime_type: "image/png" },
      { type: "text", text: "Customer claims package arrived crushed during transit." },
    ],
    questions: {
      visible_damage: {
        type: "noul",
        instructions: "Does the attached photo show visible physical damage?",
      },
      severity: {
        type: "score",
        instructions: "Rate severity of packaging or item damage.",
        criteria: ["Undamaged", "Cosmetic scuff", "Functional damage", "Destroyed"],
      },
    },
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
