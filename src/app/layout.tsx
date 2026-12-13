import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gemini Decisions API Showcase — Zero Output Tokens",
  description:
    "Interactive showcase for gemini-decision-1: calibrated noul/choice/score probabilities, 0 output tokens, batch 40-rule compliance scanning, and smart Gemini 4 model routing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
      </body>
    </html>
  );
}
