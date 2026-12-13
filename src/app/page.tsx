"use client";

import { useState } from "react";
import { Gauge, GitBranch, Layers, ShieldCheck } from "lucide-react";
import { ApiKeyBanner } from "@/components/ApiKeyBanner";
import { BenchmarkShowdown } from "@/components/BenchmarkShowdown";
import { MultimodalTriage } from "@/components/MultimodalTriage";
import { PolicyScanner } from "@/components/PolicyScanner";
import { SmartRouter } from "@/components/SmartRouter";

const TABS = [
  { id: "benchmark", label: "Speed & Cost Showdown", icon: Gauge },
  { id: "triage", label: "Multimodal Triage", icon: Layers },
  { id: "policy", label: "40-Rule Policy Scanner", icon: ShieldCheck },
  { id: "router", label: "Smart Gemini 4 Router", icon: GitBranch },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function HomePage() {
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
              Gemini Decisions API Showcase
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Calibrated probabilities (<code>noul</code>, <code>choice</code>, <code>score</code>)
              over shared multimodal inputs with zero output token generation.
            </p>
          </div>
          <ApiKeyBanner />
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
                {tab.label}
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
