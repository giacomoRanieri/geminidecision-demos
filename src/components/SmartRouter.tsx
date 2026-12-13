"use client";

import { useState } from "react";
import { GitBranch, Play, ShieldCheck, ShieldX } from "lucide-react";
import { SMART_ROUTER_PRESETS } from "@/lib/presets";

interface RouterResult {
  routingLatencyMs: number;
  decisionCostUsd: number;
  decisionInputTokens: number;
  isSafe: boolean;
  safeProbability: number;
  complexityScore: number;
  selectedModel: string;
  modelProbabilities: Record<string, number>;
  execution: {
    executed: boolean;
    blockedByGuardrail: boolean;
    model: string;
    latencyMs: number;
    outputText: string;
    actualCostUsd: number;
    alwaysCarbonCostUsd: number;
    error: string | null;
  } | null;
}

export function SmartRouter() {
  const [prompt, setPrompt] = useState(SMART_ROUTER_PRESETS[0].prompt);
  const [executeRoutedModel, setExecuteRoutedModel] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RouterResult | null>(null);

  async function runRouter() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/smart-router", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, executeRoutedModel }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Router failed");
      setResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Smart Gemini 4 Model Router &amp; Safety Guardrail
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              <code>gemini-decision-1</code> screens safety (<code>noul</code>), scores complexity (
              <code>score</code>), and picks <code>gemini-4-hydrogen</code>,{" "}
              <code>gemini-4-neon</code>, or <code>gemini-4-carbon</code> (<code>choice</code>) in
              one sub-second pass before invoking the LLM.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={executeRoutedModel}
              onChange={(e) => setExecuteRoutedModel(e.target.checked)}
            />
            Execute prompt on routed Gemini 4 model
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SMART_ROUTER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPrompt(p.prompt)}
              className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/60"
            >
              {p.title}
            </button>
          ))}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={runRouter}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? "Routing & Executing..." : "Route Request"}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-400">
                {result.isSafe ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                ) : (
                  <ShieldX className="h-4 w-4 text-rose-400" />
                )}
                Safety Guardrail (noul)
              </div>
              <div
                className={`mt-2 text-2xl font-bold ${
                  result.isSafe ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {result.isSafe ? "ALLOWED" : "BLOCKED"}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                P(safe) = {result.safeProbability.toFixed(2)} · {result.routingLatencyMs} ms
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-400">
                <GitBranch className="h-4 w-4 text-cyan-400" />
                Routed Tier (choice + score)
              </div>
              <div className="mt-2 font-mono text-lg font-bold text-cyan-300">
                {result.isSafe ? result.selectedModel : "None (Blocked)"}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Complexity score: {result.complexityScore.toFixed(2)} / 3.00
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs font-semibold uppercase text-slate-400">
                Candidate Probabilities
              </div>
              <div className="mt-2 space-y-1.5 text-xs font-mono">
                {Object.entries(result.modelProbabilities).map(([model, p]) => (
                  <div key={model} className="flex justify-between">
                    <span className="text-slate-300">{model}</span>
                    <span className="text-emerald-300">{p.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {result.execution && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              {result.execution.blockedByGuardrail ? (
                <p className="text-xs text-rose-300">
                  Request stopped by <code>gemini-decision-1</code> guardrail before calling any
                  Gemini 4 generative model (0 generative output tokens spent).
                </p>
              ) : result.execution.error ? (
                <p className="text-xs text-rose-300">
                  Routed to <code>{result.execution.model}</code>, error: {result.execution.error}
                </p>
              ) : (
                <>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>
                      Executed on <strong className="text-cyan-300">{result.execution.model}</strong>{" "}
                      in {(result.execution.latencyMs / 1000).toFixed(2)}s
                    </span>
                    <span className="font-mono text-emerald-300">
                      Cost: ${result.execution.actualCostUsd.toFixed(5)} vs Always-Carbon: $
                      {result.execution.alwaysCarbonCostUsd.toFixed(5)}
                    </span>
                  </div>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-200">
                    {result.execution.outputText}
                  </pre>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
