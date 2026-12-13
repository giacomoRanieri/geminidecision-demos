# Gemini Decisions API Demos (`geminidecision-demos`)

Interactive **Next.js (App Router) + TypeScript** showcase built on [`@google/genai`](https://www.npmjs.com/package/@google/genai) (`>= 3.8.0`) demonstrating **`gemini-decision-1`** via `ai.decisions.create()` (`v1beta`).

## Why `gemini-decision-1`?

- **Zero Output Tokens:** Evaluates closed-ended questions in one forward pass (`total_output_tokens === 0`).
- **Calibrated Probabilities + Confidence:** Every answer returns continuous probabilities and confidence scores for deterministic threshold logic (`auto-approve` / `auto-reject` / `human-in-the-loop`).
- **1-to-Many Batching:** Evaluate up to **1,000 independent questions** over one shared multimodal input (up to 262K tokens across text, images, PDFs, audio, and video).
- **Cost & Latency:** \$0.10 per 1M input tokens, \$0 output cost, ~150–250ms typical latency.

## Question Primitives

| Primitive | Purpose | Output Fields |
| :--- | :--- | :--- |
| `noul` | Binary yes/no condition | `noul` (`0.01..0.99`), `confidence` |
| `choice` | Single-select from 2–255 discrete options | `choice`, `probabilities`, `confidence` |
| `score` | Ordered rubric levels (0..N-1) | `score`, `probabilities`, `legend`, `confidence` |

## Included Demos

1. **Speed & Cost Showdown**: Benchmarks 20 parallel checks on `gemini-decision-1` (0 output tokens) against generative JSON schema output (`gemini-4-hydrogen` / `gemini-3.5-flash-lite`).
2. **Multimodal Triage**: Combines `noul`, `choice`, and `score` in a single request over text + optional image/PDF/audio, composing confidence-gated actions in code.
3. **40-Rule Policy Scanner**: Evaluates 40 Security, GDPR, Legal, and Reliability rules in 1 API call with live confidence threshold sliders (includes a built-in 2-page sample DPA PDF at [`public/samples/vendor-saas-dpa-draft.pdf`](public/samples/vendor-saas-dpa-draft.pdf)).
4. **Smart Gemini 4 Router & Guardrail**: Screens safety (`noul`), scores complexity (`score`), and routes requests (`choice`) to `gemini-4-hydrogen`, `gemini-4-neon`, or `gemini-4-carbon`.

## Quick Start

```bash
npm install
npm run setup:key -- --project YOUR_PROJECT_ID
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Standalone CLI examples:

```bash
npx tsx examples/01-all-primitives.ts
npx tsx examples/03-batch-policy-scanner.ts
npx tsx examples/04-smart-gemini4-router.ts
```

Revoke the provisioned API key when finished:

```bash
npm run cleanup:key
```

## Billing, Cloud Credits & HTTP `402` (Prepay)

If an API call returns **`402 Your prepayment credits are depleted`** even when your Google Cloud Billing account has active credits (e.g., Google Cloud credits, Google Developer Program, or AI Pro/Ultra credits):

1. Open [Google AI Studio Projects](https://aistudio.google.com/projects) with the Google account that owns your GCP project and click **Import project** if your project is not listed yet.
2. Open [AI Studio Billing](https://aistudio.google.com/billing) for that project:
   - **Switch to Postpay** (if eligible on your account) so usage bills directly to your Cloud Billing account and consumes existing Cloud credits without a wallet top-up; **or**
   - **Add the minimum Prepay balance** (`> $0`, typically `$5` or local equivalent). Eligible Google Cloud credits are consumed **first** before your prepaid wallet balance, **but only while the AI Studio Prepay wallet remains above `$0`**.
3. Once billing is active in AI Studio, existing API keys in `.env.local` work immediately with no regeneration needed.
