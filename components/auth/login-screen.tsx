"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Loader2, Eye, EyeOff, Sparkles } from "lucide-react";

// ── Neural Network Canvas ───────────────────────────────────────────────────

type Particle = {
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  phase: number; phaseSpeed: number;
  color: [number, number, number];
};

function NeuralCanvas(): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const NODES = 90;
    const LINK_DIST = 180;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      // Re-scatter on resize
      for (const p of particles) {
        p.x = Math.random() * canvas.width;
        p.y = Math.random() * canvas.height;
      }
    };

    const COLORS: [number, number, number][] = [
      [99, 102, 241],   // indigo
      [139, 92, 246],   // violet
      [56, 189, 248],   // sky
      [168, 85, 247],   // purple
    ];

    for (let i = 0; i < NODES; i++) {
      particles.push({
        x: Math.random() * (canvas.offsetWidth || 1200),
        y: Math.random() * (canvas.offsetHeight || 800),
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: 1.5 + Math.random() * 3,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.008 + Math.random() * 0.016,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.phaseSpeed;
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.y > canvas.height + 10) p.y = -10;
      }

      // Connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > LINK_DIST) continue;

          const t = 1 - dist / LINK_DIST;
          const alpha = t * t * 0.28;
          const [r, g, bv] = a.color;
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, `rgba(${r},${g},${bv},${alpha})`);
          grad.addColorStop(1, `rgba(${b.color[0]},${b.color[1]},${b.color[2]},${alpha})`);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = grad;
          ctx.lineWidth = t * 1.2;
          ctx.stroke();
        }
      }

      // Nodes
      for (const p of particles) {
        const glow = (Math.sin(p.phase) * 0.5 + 0.5);
        const [r, g, bv] = p.color;
        const radius = p.r * (1 + glow * 0.5);

        const radGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 4);
        radGrad.addColorStop(0, `rgba(${r},${g},${bv},${0.85 + glow * 0.15})`);
        radGrad.addColorStop(0.4, `rgba(${r},${g},${bv},${0.25 + glow * 0.15})`);
        radGrad.addColorStop(1, `rgba(${r},${g},${bv},0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 4, 0, Math.PI * 2);
        ctx.fillStyle = radGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${bv},${0.9 + glow * 0.1})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full opacity-70"
      aria-hidden="true"
    />
  );
}

// ── Scanning Line ───────────────────────────────────────────────────────────

function ScanLine(): React.JSX.Element {
  return (
    <motion.div
      className="pointer-events-none absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent"
      animate={{ top: ["0%", "100%", "0%"] }}
      transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      aria-hidden="true"
    />
  );
}

// ── NexFounder Logo ─────────────────────────────────────────────────────────

function NexLogo({ size = 32 }: { size?: number }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 2L28.7 9.5V24.5L16 32L3.3 24.5V9.5L16 2Z" fill="url(#NL1)" opacity="0.15" />
      <path d="M16 2L28.7 9.5V24.5L16 32L3.3 24.5V9.5L16 2Z" stroke="url(#NL2)" strokeWidth="1.2" fill="none" />
      <path d="M10 22V10L16 19V10M22 10V22" stroke="url(#NL3)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="8" r="2" fill="#818cf8" opacity="0.9" />
      <circle cx="24" cy="8" r="3.5" fill="#818cf8" opacity="0.2" />
      <defs>
        <linearGradient id="NL1" x1="3" y1="2" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" /><stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="NL2" x1="3" y1="2" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" stopOpacity="0.85" /><stop offset="1" stopColor="#38bdf8" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="NL3" x1="10" y1="10" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e0e7ff" /><stop offset="1" stopColor="#7dd3fc" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// ── Input Field ─────────────────────────────────────────────────────────────

function Field({
  label, type, placeholder, value, onChange, autoComplete, required, minLength, extra,
}: {
  label: string; type: string; placeholder: string; value: string;
  onChange: (v: string) => void; autoComplete?: string; required?: boolean;
  minLength?: number; extra?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="group">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/35">{label}</label>
        {extra}
      </div>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3.5 text-[0.875rem] text-white/90 placeholder:text-white/20 outline-none transition-all duration-200 focus:border-indigo-500/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-indigo-500/10"
      />
    </div>
  );
}

// ── Main Login Screen ───────────────────────────────────────────────────────

type AuthMode = "signin" | "signup";

export function LoginScreen(): React.JSX.Element {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || loading) return;
    setLoading(true);
    setAuthError(null);

    try {
      const endpoint = mode === "signin" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { email, password };
      if (mode === "signup" && displayName.trim()) body.displayName = displayName.trim();

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!json.success) {
        const msg: Record<string, string> = {
          INVALID_CREDENTIALS: "Incorrect email or password.",
          EMAIL_TAKEN: "An account with this email already exists.",
          DATABASE_NOT_CONFIGURED: "Database not connected — check your DATABASE_URL.",
          DATABASE_SCHEMA_MISSING: "Database schema not applied. Run database/sqlserver/schema.sql first.",
        };
        setAuthError(msg[json.error?.code] ?? json.error?.message ?? "Something went wrong.");
        setLoading(false);
        return;
      }

      // Store token for API calls (in addition to the HTTP-only cookie set by login)
      if (json.data?.token) {
        sessionStorage.setItem("nf_token", json.data.token);
      }

      setLoading(false);
      setSubmitted(true);
      setTimeout(() => { window.location.href = "/dashboard"; }, 900);
    } catch {
      setAuthError("Network error — please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#04050d]">

      {/* ── Full-screen neural canvas ── */}
      <div className="absolute inset-0">
        <NeuralCanvas />
        <ScanLine />
        {/* Radial vignette to focus attention center */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_50%,transparent_0%,rgba(4,5,13,0.65)_100%)]" />
        {/* Dark edges */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#04050d] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#04050d] to-transparent" />
        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#04050d] to-transparent" />
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#04050d] to-transparent" />
      </div>

      {/* ── Top-left: brand wordmark ── */}
      <div className="absolute left-8 top-8 flex items-center gap-2.5">
        <NexLogo size={28} />
        <span className="text-[0.78rem] font-bold uppercase tracking-[0.22em] text-white/50">NexFounder</span>
      </div>

      {/* ── Bottom stat strip ── */}
      <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-10">
        {[["7", "AI Agents"], ["< 2s", "Per Module"], ["3", "LLM Models"], ["100%", "Private"]].map(([n, l]) => (
          <div key={l} className="text-center">
            <p className="text-lg font-bold text-white/80">{n}</p>
            <p className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-white/25">{l}</p>
          </div>
        ))}
      </div>

      {/* ── Centered login card ── */}
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[400px] mx-4"
      >
        {/* Card glow */}
        <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-b from-indigo-500/15 via-transparent to-violet-500/10 blur-xl" />

        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#090b18]/90 shadow-[0_0_80px_rgba(99,102,241,0.08)] backdrop-blur-2xl">

          {/* Top gradient bar */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />

          <div className="px-8 pb-8 pt-7">

            {/* Logo + headline */}
            <div className="mb-7 flex flex-col items-center gap-3 text-center">
              <motion.div
                animate={{
                  boxShadow: [
                    "0 0 0 0 rgba(99,102,241,0)",
                    "0 0 0 12px rgba(99,102,241,0.12)",
                    "0 0 0 0 rgba(99,102,241,0)",
                  ],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                className="flex size-12 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10"
              >
                <NexLogo size={28} />
              </motion.div>
              <div>
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.26em] text-indigo-400/60">
                  AI Startup Studio
                </p>
                <h1 className="mt-1 text-[1.6rem] font-bold leading-tight tracking-tight text-white">
                  {mode === "signin" ? "Welcome back" : "Get started"}
                </h1>
                <p className="mt-1 text-[0.75rem] text-white/30">
                  {mode === "signin"
                    ? "Sign in to access your workspace"
                    : "Create your NexFounder account"}
                </p>
              </div>
            </div>

            {/* Mode toggle */}
            <div className="mb-5 flex rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
              {(["signin", "signup"] as AuthMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setAuthError(null); }}
                  className={`relative flex-1 rounded-lg py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.12em] transition-all duration-200 ${
                    mode === m ? "text-white" : "text-white/30 hover:text-white/55"
                  }`}
                >
                  {mode === m && (
                    <motion.span
                      layoutId="tab-bg"
                      className="absolute inset-0 rounded-lg bg-indigo-600/25 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.3)]"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative">{m === "signin" ? "Sign In" : "Sign Up"}</span>
                </button>
              ))}
            </div>

            {/* Form */}
            <AnimatePresence mode="wait">
              {!submitted ? (
                <motion.form
                  key="form"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  <Field
                    label="Email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                    required
                  />

                  {/* Display name — sign up only */}
                  <AnimatePresence>
                    {mode === "signup" && (
                      <motion.div
                        key="displayName"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <Field
                          label="Display Name"
                          type="text"
                          placeholder="Your name"
                          value={displayName}
                          onChange={setDisplayName}
                          autoComplete="name"
                          minLength={2}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Password with show/hide */}
                  <div className="group">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/35">Password</label>
                      {mode === "signin" && (
                        <button type="button" className="text-[0.62rem] font-medium text-indigo-400/50 transition-colors hover:text-indigo-400/80">
                          Forgot?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPwd ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        required
                        minLength={8}
                        className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3.5 pr-12 text-[0.875rem] text-white/90 placeholder:text-white/20 outline-none transition-all duration-200 focus:border-indigo-500/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-indigo-500/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/20 transition-colors hover:text-white/50"
                        aria-label={showPwd ? "Hide password" : "Show password"}
                      >
                        {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Error message */}
                  <AnimatePresence>
                    {authError && (
                      <motion.div
                        key="auth-error"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-[0.75rem] text-red-400"
                      >
                        {authError}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* CTA */}
                  <motion.button
                    type="submit"
                    disabled={loading || !email || !password}
                    whileTap={{ scale: 0.985 }}
                    className="group relative mt-1 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-indigo-600 py-3.5 text-[0.85rem] font-semibold text-white shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all duration-200 hover:bg-indigo-500 hover:shadow-[0_0_36px_rgba(99,102,241,0.45)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {/* shimmer sweep */}
                    <motion.span
                      className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                      animate={{ x: ["-120%", "220%"] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
                    />
                    {loading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="size-4 opacity-80" />
                        {mode === "signin" ? "Enter Studio" : "Create Account"}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </motion.button>

                  <div className="relative flex items-center gap-3 py-1">
                    <div className="h-px flex-1 bg-white/[0.06]" />
                    <span className="text-[0.6rem] uppercase tracking-widest text-white/20">or</span>
                    <div className="h-px flex-1 bg-white/[0.06]" />
                  </div>

                  <Link
                    href="/dashboard"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] py-3 text-[0.78rem] font-medium text-white/35 transition-all hover:border-white/[0.12] hover:bg-white/[0.05] hover:text-white/60"
                  >
                    Continue as guest
                  </Link>
                </motion.form>
              ) : (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-4 py-6 text-center"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
                    className="flex size-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10 shadow-[0_0_32px_rgba(52,211,153,0.2)]"
                  >
                    <svg className="size-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </motion.div>
                  <div>
                    <p className="text-[0.95rem] font-bold text-white">Authenticated</p>
                    <p className="mt-1 text-[0.72rem] text-white/30">Redirecting to your studio…</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom gradient bar */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />
        </div>
      </motion.div>

      {/* ── Model labels (decorative, left side) ── */}
      <div className="absolute left-8 top-1/2 -translate-y-1/2 hidden flex-col gap-3 xl:flex">
        {[
          { name: "Gemini 2.0 Flash", role: "Primary", color: "text-sky-400/60", dot: "bg-sky-400" },
          { name: "Claude 3 Haiku",   role: "Secondary", color: "text-violet-400/60", dot: "bg-violet-400" },
          { name: "GPT-4o Mini",      role: "Fallback", color: "text-indigo-400/60", dot: "bg-indigo-400" },
        ].map(({ name, role, color, dot }, i) => (
          <motion.div
            key={name}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + i * 0.12 }}
            className="flex items-center gap-2.5"
          >
            <span className={`size-1.5 rounded-full ${dot} opacity-60`} />
            <div>
              <p className={`text-[0.68rem] font-semibold ${color}`}>{name}</p>
              <p className="text-[0.58rem] uppercase tracking-widest text-white/18">{role}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Tagline (right side) ── */}
      <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden max-w-[180px] xl:block">
        <motion.p
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="text-right text-[0.68rem] leading-relaxed text-white/20"
        >
          From idea to execution-ready startup in minutes — powered by ensemble AI orchestration.
        </motion.p>
      </div>
    </div>
  );
}
