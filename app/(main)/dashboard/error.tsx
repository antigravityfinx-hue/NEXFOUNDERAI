"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import Link from "next/link";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function DashboardError({ error, reset }: ErrorProps): React.JSX.Element {
  useEffect(() => {
    console.error("[DashboardError]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 ring-1 ring-amber-400/20">
        <AlertTriangle className="size-7 text-amber-400" />
      </div>
      <div className="max-w-sm space-y-2">
        <h2 className="text-xl font-semibold text-white">Dashboard error</h2>
        <p className="text-sm text-white/50">
          The dashboard encountered an error. Your data is safe — try refreshing.
          {error.digest ? (
            <span className="mt-1 block font-mono text-xs text-white/30">Ref: {error.digest}</span>
          ) : null}
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
        >
          <RefreshCw className="size-4" />
          Retry
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/70 transition-colors hover:text-white hover:bg-white/[0.08]"
        >
          <ArrowLeft className="size-4" />
          Home
        </Link>
      </div>
    </div>
  );
}
