#!/usr/bin/env node

const { execSync, spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

function runPowerShell(command) {
  execSync(
    `powershell -NoProfile -ExecutionPolicy Bypass -Command "${command.replace(/"/g, '\\"')}"`,
    { stdio: "inherit" }
  );
}

function runPowerShellCapture(command) {
  return execSync(
    `powershell -NoProfile -ExecutionPolicy Bypass -Command "${command.replace(/"/g, '\\"')}"`,
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
  )
    .toString()
    .trim();
}

function hasRunningNextDev() {
  const output = runPowerShellCapture([
    "$p = Get-CimInstance Win32_Process | Where-Object {",
    "  $_.Name -eq 'node.exe' -and $_.CommandLine -match 'next(\\.js)?\\s+dev'",
    "}",
    "if ($p) { '1' } else { '0' }",
  ].join("; "));

  return output.includes("1");
}

function killExistingNextDevProcesses() {
  const ps = [
    "$processes = Get-CimInstance Win32_Process | Where-Object {",
    "  $_.Name -eq 'node.exe' -and $_.CommandLine -match 'next(\\.js)?\\s+dev'",
    "}",
    "foreach ($p in $processes) {",
    "  try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop } catch {}",
    "}",
    "$listenerPid = (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess)",
    "if ($listenerPid) {",
    "  $owner = Get-CimInstance Win32_Process -Filter \"ProcessId = $listenerPid\" -ErrorAction SilentlyContinue",
    "  if ($owner -and $owner.Name -eq 'node.exe') {",
    "    try { Stop-Process -Id $listenerPid -Force -ErrorAction Stop } catch {}",
    "  }",
    "}",
  ].join("; ");

  runPowerShell(ps);
}

function clearNextCache() {
  const nextDir = path.join(process.cwd(), ".next");
  if (fs.existsSync(nextDir)) {
    try {
      fs.rmSync(nextDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
      return;
    } catch {
      // Fallback to PowerShell removal for stubborn Windows file handles.
      runPowerShell("if (Test-Path .next) { Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue }");
    }
  }
}

function startNextDev() {
  const child = spawn("next dev -p 3000", {
    stdio: "inherit",
    shell: true,
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });

  const shutdown = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

try {
  const shouldClean = process.argv.includes("--clean");

  if (hasRunningNextDev() && !shouldClean) {
    console.log("[dev-stable] next dev is already running. Reuse the existing server on http://localhost:3000");
    process.exit(0);
  }

  if (shouldClean) {
    killExistingNextDevProcesses();
    clearNextCache();
  }

  startNextDev();
} catch (error) {
  console.error("[dev-stable] Failed to prepare dev server:", error instanceof Error ? error.message : error);
  process.exit(1);
}
