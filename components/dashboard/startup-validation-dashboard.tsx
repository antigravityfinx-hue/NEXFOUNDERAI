"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";

import { AIThinkingState } from "@/components/dashboard/ai-thinking-state";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResponse } from "@/lib/api/response";
import type { ValidationScoringOutput } from "@/lib/ai/schemas";

type Metric = {
  key: "market potential" | "scalability" | "difficulty" | "competition" | "monetization";
  score: number;
  trend: string;
};

const baseMetrics: Metric[] = [
  { key: "market potential", score: 86, trend: "+12% demand velocity" },
  { key: "scalability", score: 81, trend: "strong expansion model" },
  { key: "difficulty", score: 58, trend: "moderate execution load" },
  { key: "competition", score: 64, trend: "crowded but fragmenting" },
  { key: "monetization", score: 88, trend: "high willingness to pay" },
];

function toPolygon(points: number[][]): string {
  return points.map((point) => `${point[0]},${point[1]}`).join(" ");
}

export function StartupValidationDashboard(): React.JSX.Element {
  const [form, setForm] = useState({
    startupIdea: "AI-powered founder operations assistant",
    audience: "early-stage startup founders",
    differentiator: "automates decision workflows with context-aware intelligence",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ValidationScoringOutput | null>(null);

  const metrics = useMemo<Metric[]>(() => {
    if (!result) {
      return baseMetrics;
    }

    const difficulty = Math.max(10, Math.min(100, 100 - result.feasibility));
    const competition = Math.max(10, Math.min(100, 100 - result.differentiation));

    return [
      { key: "market potential", score: result.marketDemand, trend: "derived from demand analysis" },
      { key: "scalability", score: result.feasibility, trend: "execution feasibility proxy" },
      { key: "difficulty", score: difficulty, trend: "inverse of feasibility" },
      { key: "competition", score: competition, trend: "inverse differentiation pressure" },
      { key: "monetization", score: result.monetization, trend: "monetization confidence" },
    ];
  }, [result]);

  const chartSeries = useMemo(() => {
    const start = Math.max(35, Math.round((metrics[0].score + metrics[1].score) / 2) - 18);
    const end = result?.overallScore ?? Math.round(metrics.reduce((sum, item) => sum + item.score, 0) / metrics.length);
    return [0, 1, 2, 3, 4, 5, 6].map((step) => Math.max(25, Math.min(96, start + Math.round(((end - start) * step) / 6) + (step % 2 === 0 ? 1 : -1) * 2)));
  }, [metrics, result]);

  const radarPoints = useMemo(() => {
    const map = metrics.map((item) => Math.max(8, Math.min(92, item.score)));
    return [
      [50, 100 - map[0]],
      [95 - (100 - map[1]) * 0.35, 32],
      [76, 95 - map[2] * 0.32],
      [24, 95 - map[3] * 0.32],
      [5 + (100 - map[4]) * 0.35, 32],
    ];
  }, [metrics]);

  const overall = Math.round(metrics.reduce((sum, item) => sum + item.score, 0) / metrics.length);

  const runValidation = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/validation-scoring", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const payload = (await response.json()) as ApiResponse<ValidationScoringOutput>;
      if (!response.ok || !payload.success) {
        setError(payload.success ? "Unable to score startup validation." : payload.error.message);
        return;
      }

      setResult(payload.data);
    } catch {
      setError("Unable to score startup validation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Section className="pb-space-3xl pt-space-2xl">
      <Container className="space-y-space-lg">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-wrap items-end justify-between gap-space-sm"
        >
          <div>
            <p className="text-kicker">Validation workspace</p>
            <h1 className="mt-space-xs uppercase text-white">Startup Validation Dashboard</h1>
            <p className="mt-space-xs max-w-2xl text-body text-white/65">
              A premium decision panel for scoring viability, risk, and growth trajectory before execution.
            </p>
          </div>
          <Card variant="spotlight" className="min-w-[220px] px-space-md py-space-sm">
            <p className="text-body-sm text-white/55">Overall validation score</p>
            <p className="text-display-md text-white">{overall}</p>
          </Card>
        </motion.div>

        <div className="grid gap-space-sm lg:grid-cols-12">
          <Card variant="spotlight" interactive className="lg:col-span-12">
            <CardHeader>
              <CardTitle>Run Live Validation</CardTitle>
              <CardDescription>Send your startup context to the validation engine and update dashboard scores in real time.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-sm">
              <div className="grid gap-space-sm md:grid-cols-3">
                <label className="premium-field">
                  <input
                    className="peer premium-input"
                    placeholder=" "
                    value={form.startupIdea}
                    onChange={(event) => setForm((prev) => ({ ...prev, startupIdea: event.target.value }))}
                  />
                  <span className="premium-label">Startup Idea</span>
                </label>
                <label className="premium-field">
                  <input
                    className="peer premium-input"
                    placeholder=" "
                    value={form.audience}
                    onChange={(event) => setForm((prev) => ({ ...prev, audience: event.target.value }))}
                  />
                  <span className="premium-label">Audience</span>
                </label>
                <label className="premium-field">
                  <input
                    className="peer premium-input"
                    placeholder=" "
                    value={form.differentiator}
                    onChange={(event) => setForm((prev) => ({ ...prev, differentiator: event.target.value }))}
                  />
                  <span className="premium-label">Differentiator</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-space-sm">
                <Button variant="luxe" size="lg" onClick={runValidation} disabled={loading}>
                  {loading ? "Scoring Validation..." : "Run Validation Scan"}
                </Button>
                {result && (
                  <p className="text-body-sm text-white/65">
                    Verdict: <span className="uppercase text-primary">{result.verdict}</span>
                  </p>
                )}
              </div>
              {loading && <AIThinkingState messages={["analyzing opportunities", "validating market", "creating roadmap", "generating strategy"]} />}
              {error && <p className="text-body-sm text-red-300">{error}</p>}
            </CardContent>
          </Card>

          <Card variant="glass" interactive className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Metric Breakdown</CardTitle>
              <CardDescription>Animated scoring bars across core startup validation dimensions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-sm">
              {metrics.map((metric, index) => (
                <motion.div
                  key={metric.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06, duration: 0.35 }}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-space-sm py-space-xs"
                >
                  <div className="mb-space-2xs flex items-center justify-between">
                    <p className="text-body-sm capitalize text-white/82">{metric.key}</p>
                    <p className="text-body-sm text-primary">{metric.score}/100</p>
                  </div>
                  <div className="h-2.5 rounded-full bg-surface-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${metric.score}%` }}
                      transition={{ delay: 0.12 + index * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      className="h-2.5 rounded-full bg-aurora-line"
                    />
                  </div>
                  <p className="mt-space-2xs text-[0.75rem] lowercase tracking-[0.01em] text-white/52">{metric.trend}</p>
                </motion.div>
              ))}
            </CardContent>
          </Card>

          <Card variant="elevated" interactive className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Score Cards</CardTitle>
              <CardDescription>Quick-read confidence snapshots for investor-grade decisions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-space-xs">
              {metrics.slice(0, 3).map((metric) => (
                <div key={metric.key} className="glass-panel rounded-lg px-space-sm py-space-xs">
                  <p className="text-body-sm capitalize text-white/65">{metric.key}</p>
                  <p className="text-title-md text-white">{metric.score}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="default" interactive className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Momentum Chart</CardTitle>
              <CardDescription>Weekly validation confidence trend.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-space-sm">
                <svg viewBox="0 0 260 120" className="h-36 w-full">
                  <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="rgba(191,157,74,0.95)" />
                      <stop offset="100%" stopColor="rgba(91,164,212,0.95)" />
                    </linearGradient>
                  </defs>
                  {chartSeries.map((point, index) => {
                    const x = 10 + index * 40;
                    const y = 108 - point;
                    return (
                      <motion.circle
                        key={`dot-${point}-${index}`}
                        cx={x}
                        cy={y}
                        r="3.2"
                        fill="url(#lineGradient)"
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.08 * index, duration: 0.24 }}
                      />
                    );
                  })}
                  <motion.polyline
                    fill="none"
                    stroke="url(#lineGradient)"
                    strokeWidth="2.5"
                    points={chartSeries.map((point, index) => `${10 + index * 40},${108 - point}`).join(" ")}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.1, ease: "easeOut" }}
                  />
                </svg>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass" interactive className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Radar Profile</CardTitle>
              <CardDescription>Comparative spread across critical startup dimensions.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-space-sm">
                <svg viewBox="0 0 100 100" className="mx-auto h-36 w-36">
                  <polygon points="50,5 94,32 78,91 22,91 6,32" fill="none" stroke="rgba(255,255,255,0.2)" />
                  <polygon points="50,18 83,37 71,79 29,79 17,37" fill="none" stroke="rgba(255,255,255,0.12)" />
                  <motion.polygon
                    points={toPolygon(radarPoints)}
                    fill="rgba(91,164,212,0.25)"
                    stroke="rgba(191,157,74,0.85)"
                    strokeWidth="1.3"
                    initial={{ opacity: 0, scale: 0.85, transformOrigin: "50% 50%" }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.55 }}
                  />
                </svg>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </Section>
  );
}
