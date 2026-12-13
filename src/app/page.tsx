"use client";

import { useState } from "react";
import { Gauge, GitBranch, Layers, ShieldCheck } from "lucide-react";
import { ApiKeyBanner } from "@/components/ApiKeyBanner";
import { BenchmarkShowdown } from "@/components/BenchmarkShowdown";
import { MultimodalTriage } from "@/components/MultimodalTriage";
import { PolicyScanner } from "@/components/PolicyScanner";
import { SmartRouter } from "@/components/SmartRouter";
import { LanguageToggle, LocaleProvider, useLocale } from "@/lib/i18n";

const TABS = [
  { id: "benchmark", en: "Speed & Cost Showdown", it: "Sfida Velocità & Costo", icon: Gauge },
  { id: "triage", en: "Multimodal Triage", it: "Triage Multimodale", icon: Layers },
  { id: "policy", en: "40-Rule Policy Scanner", it: "Scanner 40 Regole", icon: ShieldCheck },
  { id: "router", en: "Smart Gemini 4 Router", it: "Router Gemini 4", icon: GitBranch },
] as const;

type TabId = (typeof TABS)[number]["id"];

function ShowcaseContent() {
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<TabId>("benchmark");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-slate-800 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              gemini-decision-1 · v1beta Decisions API · 0 Output Tokens
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
              {t("Gemini Decisions API Showcase", "Showcase Gemini Decisions API")}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {t(
                "Calibrated probabilities (noul, choice, score) over shared multimodal inputs with zero output token generation.",
                "Probabilità calibrate (noul, choice, score) su input multimodali condivisi con zero generazione di token in output."
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageToggle />
            <ApiKeyBanner />
          </div>
        </div>

        <nav className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(tab.en, tab.it)}
              </button>
            );
          })}
        </nav>
      </header>

      <section className="mt-6">
        {activeTab === "benchmark" && <BenchmarkShowdown />}
        {activeTab === "triage" && <MultimodalTriage />}
        {activeTab === "policy" && <PolicyScanner />}
        {activeTab === "router" && <SmartRouter />}
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <LocaleProvider>
      <ShowcaseContent />
    </LocaleProvider>
  );
}
