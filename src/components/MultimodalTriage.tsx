"use client";

import { useEffect, useState } from "react";
import { FileCheck2, Play, Sparkles, Upload } from "lucide-react";
import { pickLocale, TRIAGE_PRESETS } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";

interface TriageResult {
  latencyMs: number;
  resolvedAction: string;
  usage: { inputTokens: number; outputTokens: number; costUsd: number };
  answers: {
    is_defect?: { type: "noul"; noul?: number; confidence?: number };
    next_action?: {
      type: "choice";
      choice?: string;
      probabilities?: Record<string, number>;
      confidence?: number;
    };
    churn_risk?: {
      type: "score";
      score?: number;
      legend?: Record<string, string>;
      probabilities?: Record<string, number>;
      confidence?: number;
    };
  };
}

export function MultimodalTriage() {
  const { locale, t } = useLocale();
  const [selectedPreset, setSelectedPreset] = useState(TRIAGE_PRESETS[0].id);
  const [text, setText] = useState(() => pickLocale(TRIAGE_PRESETS[0].text, locale));
  const [mediaDataUrl, setMediaDataUrl] = useState<string | null>(null);
  const [mediaName, setMediaName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TriageResult | null>(null);

  useEffect(() => {
    const active = TRIAGE_PRESETS.find((p) => p.id === selectedPreset);
    if (!active) return;
    setText((current) => {
      const isPreset = TRIAGE_PRESETS.some(
        (p) => current === p.text.en || current === p.text.it
      );
      return isPreset ? pickLocale(active.text, locale) : current;
    });
  }, [locale, selectedPreset]);

  function handleFile(file: File | undefined) {
    if (!file) return;
    setMediaName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setMediaDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function loadSamplePdf() {
    setError(null);
    try {
      const res = await fetch("/samples/vendor-saas-dpa-draft.pdf");
      if (!res.ok) throw new Error("Failed to load sample PDF");
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      setMediaDataUrl(`data:application/pdf;base64,${btoa(binary)}`);
      setMediaName("vendor-saas-dpa-draft.pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function runTriage() {
    setLoading(true);
    setError(null);
    try {
      let mediaBase64: string | undefined;
      let mediaMimeType: string | undefined;
      if (mediaDataUrl) {
        const [meta, b64] = mediaDataUrl.split(",");
        mediaBase64 = b64;
        mediaMimeType = meta.match(/data:(.*?);/)?.[1];
      }

      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mediaBase64, mediaMimeType }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t("Triage failed", "Triage fallito"));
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
        <h2 className="text-lg font-semibold text-white">
          {t("All 3 Question Primitives in One Pass", "Tutte e 3 le Primitive in un Solo Pass")} (
          <code>noul</code> + <code>choice</code> + <code>score</code>)
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {t(
            "Combine text + optional image, PDF, or audio in a single client.decisions.create() call and compose calibrated probabilities in code.",
            "Combina testo + eventuale immagine, PDF o audio in un'unica chiamata client.decisions.create() e componi le probabilità calibrate nel codice."
          )}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TRIAGE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPreset(p.id);
                setText(pickLocale(p.text, locale));
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                selectedPreset === p.id
                  ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-emerald-500/60"
              }`}
            >
              {pickLocale(p.title, locale)}
            </button>
          ))}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700">
            <Upload className="h-3.5 w-3.5" />
            {t("Attach Image / PDF / Audio", "Allega Immagine / PDF / Audio")}
            <input
              type="file"
              accept="image/*,application/pdf,audio/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={loadSamplePdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t("Load sample PDF", "Carica PDF di esempio")}
          </button>
          {mediaName && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-1 text-xs text-emerald-300">
              <FileCheck2 className="h-3.5 w-3.5" />
              {mediaName}
              <button
                type="button"
                onClick={() => {
                  setMediaDataUrl(null);
                  setMediaName(null);
                }}
                className="ml-1 text-rose-300"
              >
                ×
              </button>
            </span>
          )}
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={loading || !text.trim()}
            onClick={runTriage}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Evaluating...", "Valutazione...")
              : t("Run Multimodal Triage", "Avvia Triage Multimodale")}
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs">
            <span>
              {t("Code-composed Final Decision:", "Decisione Finale Calcolata in Codice:")}{" "}
              <strong className="font-mono text-sm text-emerald-200">
                {result.resolvedAction}
              </strong>
            </span>
            <span className="font-mono text-slate-300">
              {result.latencyMs}ms · in={result.usage.inputTokens} · out=
              {result.usage.outputTokens} · ${result.usage.costUsd.toFixed(6)}
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs font-semibold uppercase text-emerald-300">
                1. noul ({t("Yes / No", "Sì / No")}) — is_defect
              </div>
              <div className="mt-3 text-3xl font-bold text-white">
                P(yes) = {(result.answers.is_defect?.noul ?? 0).toFixed(2)}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {t("Confidence:", "Confidenza:")}{" "}
                {(result.answers.is_defect?.confidence ?? 0).toFixed(2)}
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-400"
                  style={{ width: `${Math.round((result.answers.is_defect?.noul ?? 0) * 100)}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs font-semibold uppercase text-cyan-300">
                2. choice ({t("Mutually Exclusive", "Scelta Singola")}) — next_action
              </div>
              <div className="mt-2 text-sm font-semibold text-white">
                {t("Selected:", "Selezionata:")}{" "}
                <code className="text-cyan-300">{result.answers.next_action?.choice}</code>{" "}
                <span className="text-xs text-slate-400">
                  ({t("conf", "conf")} {(result.answers.next_action?.confidence ?? 0).toFixed(2)})
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {Object.entries(result.answers.next_action?.probabilities ?? {}).map(
                  ([k, p]) => (
                    <div key={k} className="text-xs">
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-300">{k}</span>
                        <span className="text-cyan-300">{p.toFixed(2)}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-cyan-400"
                          style={{ width: `${Math.round(p * 100)}%` }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs font-semibold uppercase text-amber-300">
                3. score ({t("Ordered Rubric", "Scala Ordinata")}) — churn_risk
              </div>
              <div className="mt-2 text-2xl font-bold text-white">
                {t("Expected Score:", "Punteggio Atteso:")}{" "}
                {(result.answers.churn_risk?.score ?? 0).toFixed(2)} / 3.00
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {t("Confidence:", "Confidenza:")}{" "}
                {(result.answers.churn_risk?.confidence ?? 0).toFixed(2)}
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                {Object.entries(result.answers.churn_risk?.probabilities ?? {}).map(
                  ([idx, p]) => (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-300">
                        {idx}: {result.answers.churn_risk?.legend?.[idx] ?? ""}
                      </span>
                      <span className="font-mono text-amber-300">{p.toFixed(2)}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
