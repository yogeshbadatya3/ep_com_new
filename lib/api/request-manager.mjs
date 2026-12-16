import { createHash } from 'node:crypto';

// Only explicitly opted-in public GETs with fixed provider credentials.
// No completed response is retained. Each consumer receives its own JSON object.
const pending = new Map();
export async function requestJson(provider, url, { headers, timeoutMs = 8000, share = false } = {}) {
  const timeout = Math.max(Number(timeoutMs) || 8000, 1);
  const normalized = [...new Headers(headers).entries()];
  const key = createHash('sha256').update(JSON.stringify([provider, String(url), normalized, timeout])).digest('hex');
  let job = share ? pending.get(key) : undefined;
  if (!job) {
    job = (async () => {
      const start = performance.now();
      let status = 'error';
      try {
        const response = await fetch(url, { method: 'GET', headers, cache: 'no-store', signal: AbortSignal.timeout(timeout) });
        status = response.status;
        if (!response.ok) return null;
        return await response.json();
      } finally {
        if (process.env.API_REQUEST_METRICS === '1') console.info(JSON.stringify({ event: 'upstream', provider, status, durationMs: Math.round(performance.now()-start) }));
      }
    })();
    if (share) {
      pending.set(key, job);
      const clear = () => { if (pending.get(key) === job) pending.delete(key); };
      job.then(clear, clear);
    }
  }
  return structuredClone(await job);
}
