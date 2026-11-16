// Run against an explicitly selected local/owned target. Default: 5,000 visits / 180 seconds.
import { writeFileSync, mkdirSync } from "node:fs";
import { performance } from "node:perf_hooks";
const base = process.env.LOAD_BASE_URL || "http://127.0.0.1:3001";
const count = Number(process.env.LOAD_REQUESTS || 5000),
  duration = Number(process.env.LOAD_DURATION_SECONDS || 180);
if (!Number.isInteger(count) || count < 1 || duration < 1)
  throw new Error("Invalid load profile");
const start = performance.now(),
  times = [],
  statuses = {},
  pending = new Set();
let errors = 0,
  semanticErrors = 0;
for (let i = 0; i < count; i++) {
  const due = start + (i * duration * 1000) / count;
  if (due > performance.now())
    await new Promise((resolve) =>
      setTimeout(resolve, due - performance.now()),
    );
  const task = (async () => {
    const t = performance.now();
    try {
      const response = await fetch(
        `${base}/?lang=${i % 5 === 0 ? "en" : "ru"}`,
        { signal: AbortSignal.timeout(30000) },
      );
      const html = await response.text();
      statuses[response.status] = (statuses[response.status] || 0) + 1;
      if (!response.ok) errors++;
      if (!html.includes('class="event-card"')) {
        semanticErrors++;
        errors++;
      }
    } catch {
      errors++;
    } finally {
      times.push(performance.now() - t);
    }
  })();
  pending.add(task);
  task.finally(() => pending.delete(task));
  if (pending.size > 150) await Promise.race(pending);
}
await Promise.all(pending);
times.sort((a, b) => a - b);
const quantile = (p) =>
  Math.round(times[Math.min(times.length - 1, Math.floor(times.length * p))]);
const report = {
  target: base,
  requests: count,
  plannedDurationSeconds: duration,
  elapsedSeconds: Math.round((performance.now() - start) / 1000),
  errors,
  semanticErrors,
  statuses,
  p50ms: quantile(0.5),
  p95ms: quantile(0.95),
  p99ms: quantile(0.99),
  node: process.version,
  timestamp: new Date().toISOString(),
};
mkdirSync("artifacts", { recursive: true });
writeFileSync("artifacts/load.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (errors) process.exitCode = 1;
