/// <reference lib="webworker" />
import { deepEqual } from './deepEqual';

/**
 * Runs the learner's own code against edition test cases, off the main thread.
 * Edition JSON never supplies code here; only the user's editor text is executed.
 * The main thread enforces a wall-clock timeout by terminating this worker.
 */

export interface RunRequest {
  code: string;
  functionName: string;
  tests: { args: unknown[]; expected: unknown; label?: string }[];
}

export interface TestResult {
  ok: boolean;
  got?: string;
  error?: string;
  ms: number;
}

export type RunResponse = { kind: 'results'; results: TestResult[]; logs: string[] } | { kind: 'compile-error'; error: string; logs: string[] };

const fmt = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
};

self.onmessage = (ev: MessageEvent<RunRequest>) => {
  const { code, functionName, tests } = ev.data;
  const logs: string[] = [];
  const log = (...xs: unknown[]) => {
    if (logs.length < 200) logs.push(xs.map((x) => (typeof x === 'string' ? x : fmt(x))).join(' '));
  };
  const sandboxConsole = { log, info: log, warn: log, error: log, debug: log };

  let fn: (...args: unknown[]) => unknown;
  try {
    // eslint-disable-next-line no-new-func
    const factory = new Function('console', `"use strict";\n${code}\n;return typeof ${functionName} === "function" ? ${functionName} : undefined;`);
    fn = factory(sandboxConsole);
    if (typeof fn !== 'function') throw new Error(`Define a function named ${functionName}.`);
  } catch (e) {
    (self as unknown as Worker).postMessage({ kind: 'compile-error', error: (e as Error).message, logs } satisfies RunResponse);
    return;
  }

  const results: TestResult[] = tests.map((t) => {
    const start = performance.now();
    try {
      const got = fn(...structuredClone(t.args));
      return { ok: deepEqual(got, t.expected), got: fmt(got), ms: performance.now() - start };
    } catch (e) {
      return { ok: false, error: (e as Error).message, ms: performance.now() - start };
    }
  });
  (self as unknown as Worker).postMessage({ kind: 'results', results, logs } satisfies RunResponse);
};
