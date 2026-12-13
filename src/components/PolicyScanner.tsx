"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Play, ShieldAlert, Sparkles, Upload } from "lucide-react";
import { pickLocale, SAMPLE_COMPLIANCE_DOCS } from "@/lib/presets";
import { useLocale } from "@/lib/i18n";

interface Finding {
  id: string;
  category: string;
  instructions: string;
  instructionsIt: string;
  probability: number;
  confidence: number;
}

export function PolicyScanner() {
  const { locale, t } = useLocale();
  const [selectedDoc, setSelectedDoc] = useState(SAMPLE_COMPLIANCE_DOCS[0].id);
  const [content, setContent] = useState(() =>
    pickLocale(SAMPLE_COMPLIANCE_DOCS[0].content, locale)
  );
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [autoFlagThreshold, setAutoFlagThreshold] = useState(0.8);
  const [autoClearThreshold, setAutoClearThreshold] = useState(0.2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    latencyMs: number;
    ruleCount: number;
    usage: { inputTokens: number; outputTokens: number; costUsd: number };
    findings: Finding[];
  } | null>(null);

  useEffect(() => {
    const active = SAMPLE_COMPLIANCE_DOCS.find((d) => d.id === selectedDoc);
    if (!active) return;
    setContent((current) => {
      const isPreset = SAMPLE_COMPLIANCE_DOCS.some(
        (d) => current === d.content.en || current === d.content.it
      );
      return isPreset ? pickLocale(active.content, locale) : current;
    });
  }, [locale, selectedDoc]);

  function handlePdf(file: File | undefined) {
    if (!file) return;
    setPdfName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPdfBase64(reader.result.split(",")[1] ?? null);
      }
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
      setPdfBase64(btoa(binary));
      setPdfName("vendor-saas-dpa-draft.pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function runScan() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/policy-scanner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          pdfBase64: pdfBase64 || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t("Scan failed", "Scansione fallita"));
      setScanResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const buckets = useMemo(() => {
    const items = scanResult?.findings ?? [];
    const flagged = items.filter((f) => f.probability >= autoFlagThreshold);
    const cleared = items.filter((f) => f.probability <= autoClearThreshold);
    const review = items.filter(
      (f) => f.probability > autoClearThreshold && f.probability < autoFlagThreshold
    );
    return { flagged, review, cleared };
  }, [scanResult, autoFlagThreshold, autoClearThreshold]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold text-white">
          {t(
            "1-to-Many Batch Policy Scanner (40 Rules in 1 Call)",
            "Scanner Batch 1-a-Molti (40 Regole in 1 Chiamata)"
          )}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {t(
            "Bills shared document tokens once and evaluates 40 Security, GDPR, Legal, and Reliability rules in parallel with 0 output tokens. Tune confidence thresholds below for automated human-in-the-loop escalation.",
            "Fattura i token del documento condiviso una sola volta e valuta 40 regole di Security, GDPR, Legal e Reliability in parallelo con 0 output token. Regola le soglie sotto per lo smistamento automatico."
          )}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {SAMPLE_COMPLIANCE_DOCS.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => {
                setSelectedDoc(doc.id);
                setContent(pickLocale(doc.content, locale));
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                selectedDoc === doc.id
                  ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-emerald-500/60"
              }`}
            >
              {pickLocale(doc.title, locale)}
            </button>
          ))}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700">
            <Upload className="h-3.5 w-3.5" />
            {t("Attach PDF", "Allega PDF")}
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => handlePdf(e.target.files?.[0])}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={loadSamplePdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t("Load sample PDF (DPA)", "Carica PDF di esempio (DPA)")}
          </button>
          <a
            href="/samples/vendor-saas-dpa-draft.pdf"
            download="vendor-saas-dpa-draft.pdf"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            {t("Download PDF", "Scarica PDF")}
          </a>
          {pdfName && (
            <span className="text-xs text-emerald-300">
              {t("Attached:", "Allegato:")} {pdfName}{" "}
              <button
                type="button"
                onClick={() => {
                  setPdfBase64(null);
                  setPdfName(null);
                }}
                className="text-rose-300"
              >
                ×
              </button>
            </span>
          )}
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={7}
          className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={loading || !content.trim()}
            onClick={runScan}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading
              ? t("Scanning 40 rules in 1 pass...", "Scansione 40 regole in 1 pass...")
              : t("Scan 40 Policy Rules", "Analizza 40 Regole")}
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {scanResult && (
        <div className="space-y-4">
          <div className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="text-xs">
              <div className="text-slate-400">
                {t("Single-Call Latency", "Latenza Chiamata Singola")}
              </div>
              <div className="mt-1 text-xl font-bold text-white">{scanResult.latencyMs} ms</div>
              <div className="font-mono text-[11px] text-slate-400">
                {scanResult.usage.inputTokens} in · 0 out · ${scanResult.usage.costUsd.toFixed(6)}
              </div>
            </div>
            <div className="text-xs">
              <div className="text-rose-300">
                {t("Auto-Flagged", "Segnalate Auto")} (≥ {autoFlagThreshold.toFixed(2)})
              </div>
              <div className="mt-1 text-xl font-bold text-rose-300">{buckets.flagged.length}</div>
            </div>
            <div className="text-xs">
              <div className="text-amber-300">
                {t("Human Review Band", "Fascia Revisione Umana")}
              </div>
              <div className="mt-1 text-xl font-bold text-amber-300">{buckets.review.length}</div>
            </div>
            <div className="text-xs">
              <div className="text-emerald-300">
                {t("Auto-Cleared", "Approvate Auto")} (≤ {autoClearThreshold.toFixed(2)})
              </div>
              <div className="mt-1 text-xl font-bold text-emerald-300">{buckets.cleared.length}</div>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-2">
            <label className="text-xs text-slate-300">
              {t("Auto-Clear Threshold", "Soglia Approvazione Auto")} (≤{" "}
              {autoClearThreshold.toFixed(2)})
              <input
                type="range"
                min={0.05}
                max={0.45}
                step={0.05}
                value={autoClearThreshold}
                onChange={(e) => setAutoClearThreshold(Number(e.target.value))}
                className="mt-1 w-full"
              />
            </label>
            <label className="text-xs text-slate-300">
              {t("Auto-Flag Threshold", "Soglia Segnalazione Auto")} (≥{" "}
              {autoFlagThreshold.toFixed(2)})
              <input
                type="range"
                min={0.55}
                max={0.95}
                step={0.05}
                value={autoFlagThreshold}
                onChange={(e) => setAutoFlagThreshold(Number(e.target.value))}
                className="mt-1 w-full"
              />
            </label>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {scanResult.findings.map((f) => {
              const badge =
                f.probability >= autoFlagThreshold
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                  : f.probability <= autoClearThreshold
                    ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-200"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-200";
              return (
                <div key={f.id} className={`rounded-xl border p-3 text-xs ${badge}`}>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-semibold">{f.id}</span>
                    <span>P={f.probability.toFixed(2)}</span>
                  </div>
                  <div className="mt-1 text-[10px] uppercase opacity-75">{f.category}</div>
                  <p className="mt-1.5 text-[11px] leading-snug opacity-90">
                    {locale === "it" ? f.instructionsIt : f.instructions}
                  </p>
                </div>
              );
            })}
          </div>

          {buckets.flagged.length > 0 && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldAlert className="h-4 w-4" />
                {t("Top Flagged Findings:", "Principali Rischi Segnalati:")}
              </span>{" "}
              {buckets.flagged.map((f) => f.id).join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
