"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Terminal } from "lucide-react";
import { useLocale } from "@/lib/i18n";

export function ApiKeyBanner() {
  const { t } = useLocale();
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
  }, []);

  if (configured === null) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-400">
        {t("Checking API key status...", "Verifica stato API key...")}
      </div>
    );
  }

  if (configured) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>
          {t(
            "GEMINI_API_KEY configured (Free + Paid Tier supported)",
            "GEMINI_API_KEY configurata (Free + Paid Tier supportati)"
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <p className="font-semibold text-amber-100">
            {t("GEMINI_API_KEY missing", "GEMINI_API_KEY mancante")}
          </p>
          <p className="text-amber-200/80">
            <code>gemini-decision-1</code>{" "}
            {t(
              "works on both Free and Paid tiers ($0.10/1M input, 0 output tokens).",
              "funziona su Free e Paid tier ($0.10/1M input, 0 output token)."
            )}
          </p>
        </div>
      </div>
      <code className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/80 px-2.5 py-1.5 text-[11px] text-amber-300">
        <Terminal className="h-3.5 w-3.5" />
        npm run setup:key -- --project YOUR_PROJECT_ID
      </code>
    </div>
  );
}
