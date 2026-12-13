"use client";

import { useEffect, useState } from "react";
import { Gauge, Play, Zap } from "lucide-react";
import { BENCHMARK_TICKETS, pickLocale } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";

interface BenchmarkResponse {
  decision: {
    model: string;
    latencyMs: number;
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  };
  generative: {
    model: string;
    latencyMs: number;
    inputTokens: number;
    outputTokens: number;
    thoughtTokens: number;
    costUsd: number;
  };
  rows: Array<{
    key: string;
    instructions: string;
    decisionProb: number;
    decisionConfidence: number;
    decisionBool: boolean;
    generativeBool: boolean;
  }>;
}

export function BenchmarkShowdown() {
  const { locale, t } = useLocale();
  const [selectedPreset, setSelectedPreset] = useState(BENCHMARK_TICKETS[0].id);
  const [input, setInput] = useState(() => pickLocale(BENCHMARK_TICKETS[0].input, locale));
  const [generativeModel, setGenerativeModel] = useState<
    "gemini-4-hydrogen" | "gemini-3.5-flash-lite"
  >("gemini-4-hydrogen");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BenchmarkResponse | null>(null);

  useEffect(() => {
    const active = BENCHMARK_TICKETS.find((item) => item.id === selectedPreset);
    if (!active) return;
    setInput((current) => {
      const isPreset = BENCHMARK_TICKETS.some(
        (item) => current === item.input.en || current === item.input.it
      );
      return isPreset ? pickLocale(active.input, locale) : current;
    });
  }, [locale, selectedPreset]);

  async function runBenchmark() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, generativeModel }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t("Benchmark failed", "Benchmark fallito"));
      setData(json);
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
              {t(
                "Speed & Cost Showdown: Decisions API vs Generative Structured JSON",
                "Sfida Velocità & Costo: Decisions API vs JSON Strutturato Generativo"
              )}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {t("Evaluates ", "Valuta ")}
              <strong>{t("20 independent checks", "20 controlli indipendenti")}</strong>{" "}
              {t("in parallel in a single forward pass with ", "in parallelo in un singolo pass con ")}
              <code>gemini-decision-1</code> (
              <strong>{t("0 output tokens", "0 output token")}</strong>,{" "}
              {t("calibrated probabilities) vs generative JSON decoding.", "probabilità calibrate) vs decodifica JSON generativa.")}
            </p>
          </div>
          <select
            value={generativeModel}
            onChange={(e) =>
              setGenerativeModel(
                e.target.value as "gemini-4-hydrogen" | "gemini-3.5-flash-lite"
              )
            }
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            <option value="gemini-4-hydrogen">
              {t("Compare vs gemini-4-hydrogen", "Confronta con gemini-4-hydrogen")}
            </option>
            <option value="gemini-3.5-flash-lite">
              {t("Compare vs gemini-3.5-flash-lite", "Confronta con gemini-3.5-flash-lite")}
            </option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {BENCHMARK_TICKETS.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              onClick={() => {
                setSelectedPreset(ticket.id);
                setInput(pickLocale(ticket.input, locale));
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                selectedPreset === ticket.id
                  ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-emerald-500/60"
              }`}
            >
              {pickLocale(ticket.title, locale)}
            </button>
          ))}
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={loading || !input.trim()}
            onClick={runBenchmark}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Benchmarking 20 checks...", "Benchmark di 20 check...")
              : t("Run 20-Check Showdown", "Avvia Confronto 20 Check")}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {data && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <Zap className="h-4 w-4" />
                  {data.decision.model} (Decisions API)
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                  {data.decision.outputTokens} {t("output tokens", "output token")}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">{t("Latency", "Latenza")}</div>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {data.decision.latencyMs} ms
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{t("Input Tokens", "Token Input")}</div>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {data.decision.inputTokens}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{t("Est. Cost", "Costo Stim.")}</div>
                  <div className="mt-0.5 text-xl font-bold text-emerald-300">
                    ${data.decision.costUsd.toFixed(6)}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <Gauge className="h-4 w-4 text-cyan-400" />
                  {data.generative.model} ({t("Structured JSON", "JSON Strutturato")})
                </span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                  {data.generative.outputTokens}+{data.generative.thoughtTokens} {t("gen tokens", "token gen")}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">{t("Latency", "Latenza")}</div>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {data.generative.latencyMs} ms
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{t("Input Tokens", "Token Input")}</div>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {data.generative.inputTokens}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">{t("Est. Cost", "Costo Stim.")}</div>
                  <div className="mt-0.5 text-xl font-bold text-cyan-300">
                    ${data.generative.costUsd.toFixed(6)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">{t("Check Key", "Chiave Controllo")}</th>
                  <th className="py-2 pr-4">{t("P(yes) Calibrated", "P(sì) Calibrata")}</th>
                  <th className="py-2 pr-4">{t("Confidence", "Confidenza")}</th>
                  <th className="py-2 pr-4">{t("Decision", "Decision API")}</th>
                  <th className="py-2">{t("LLM JSON", "JSON LLM")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.rows.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2 pr-4 font-mono text-slate-200">{row.key}</td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.round(row.decisionProb * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-emerald-300">
                          {row.decisionProb.toFixed(2)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-4 font-mono text-slate-300">
                      {row.decisionConfidence.toFixed(2)}
                    </td>
                    <td className="py-2 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                          row.decisionBool
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {String(row.decisionBool)}
                      </span>
                    </td>
                    <td className="py-2">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                          row.generativeBool
                            ? "bg-cyan-500/15 text-cyan-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {String(row.generativeBool)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
