import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const ai = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });

  const order = { order: { id: "8821", item: "headphones", price_usd: 240 }, tier: "Gold" };
  const message = {
    message: "Audio cuts out on the left earcup. Fix it today or I cancel my membership.",
  };

  const result = await ai.decisions.create({
    model: "gemini-decision-1",
    input: [
      { type: "text", text: JSON.stringify(order) + "\n" },
      { type: "text", text: JSON.stringify(message) },
    ],
    questions: {
      is_defect: {
        type: "noul",
        instructions: "Does `message` describe a hardware defect?",
      },
      next_action: {
        type: "choice",
        instructions: "What is the right resolution given `tier` and `order`?",
        criteria: {
          instant_refund: "Refund without return. Low value or clear fault.",
          replacement_shipment: "Ship a replacement. Customer returns the original.",
          troubleshooting_flow: "The issue may be fixable by the customer.",
          human_escalation: "VIP / high-value / cancellation threat requiring escalation.",
        },
      },
      churn_risk: {
        type: "score",
        instructions: "How likely is the customer to churn if the issue is not resolved now?",
        criteria: [
          "No churn signal",
          "Mild frustration",
          "Mentions alternatives",
          "Threatens to cancel",
        ],
      },
    },
  });

  console.log("Answers:", JSON.stringify(result.answers, null, 2));
  console.log("Usage:", JSON.stringify(result.usage, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
