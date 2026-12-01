import type { RunRequest, RunResponse } from './runner.worker';

export type RunOutcome = RunResponse | { kind: 'timeout' } | { kind: 'unavailable'; error: string };

export function runInWorker(req: RunRequest, timeoutMs = 3000): Promise<RunOutcome> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./runner.worker.ts', import.meta.url), { type: 'module' });
    } catch (e) {
      resolve({ kind: 'unavailable', error: (e as Error).message });
      return;
    }
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ kind: 'timeout' });
    }, timeoutMs);
    worker.onmessage = (ev: MessageEvent<RunResponse>) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(ev.data);
    };
    worker.onerror = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({ kind: 'compile-error', error: ev.message || 'Worker error', logs: [] });
    };
    worker.postMessage(req);
  });
}
