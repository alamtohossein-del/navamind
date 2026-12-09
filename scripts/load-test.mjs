const args = process.argv.slice(2);
if (args[0] === "--") args.shift();
const baseUrl = args[0] ?? "http://127.0.0.1:4173";
const total = Number(args[1] ?? 1000);
const concurrency = Number(args[2] ?? 50);
const endpoint = args[3] ?? "/api/health";

if (!Number.isInteger(total) || total < 1 || !Number.isInteger(concurrency) || concurrency < 1) {
  throw new Error("Usage: node scripts/load-test.mjs <url> <requests> <concurrency> [endpoint]");
}

const latencies = [];
let failures = 0;
let next = 0;
const startedAt = performance.now();

async function worker() {
  while (true) {
    const index = next++;
    if (index >= total) return;
    const requestStarted = performance.now();
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) {
        failures += 1;
      } else {
        await response.arrayBuffer();
      }
    } catch {
      failures += 1;
    } finally {
      latencies.push(performance.now() - requestStarted);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
const durationMs = performance.now() - startedAt;
latencies.sort((a, b) => a - b);
const percentile = value => latencies[Math.min(latencies.length - 1, Math.floor((latencies.length - 1) * value))] ?? 0;

console.log(JSON.stringify({
  url: `${baseUrl}${endpoint}`,
  requests: total,
  concurrency: Math.min(concurrency, total),
  failures,
  successRate: Number((((total - failures) / total) * 100).toFixed(2)),
  durationMs: Number(durationMs.toFixed(2)),
  requestsPerSecond: Number((total / (durationMs / 1000)).toFixed(2)),
  latencyMs: {
    p50: Number(percentile(0.5).toFixed(2)),
    p95: Number(percentile(0.95).toFixed(2)),
    p99: Number(percentile(0.99).toFixed(2)),
    max: Number((latencies.at(-1) ?? 0).toFixed(2)),
  },
}, null, 2));

if (failures > 0) process.exitCode = 1;
