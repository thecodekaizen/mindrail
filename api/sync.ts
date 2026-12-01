/**
 * MINDRAIL sync relay. Stores one opaque, client-encrypted blob per sync id; it can't read
 * progress or learn the sync code. Writes are compare-and-set on a version number, so two
 * devices never silently overwrite each other: the loser re-reads, merges and retries.
 *
 *   GET /api/sync?id=<64 hex>                   → { version, blob | null }
 *   PUT /api/sync?id=<64 hex>  { base, blob }   → 200 { version } | 409 { version }
 *
 * Storage: Upstash Redis over REST (KV_REST_API_* from Vercel's Upstash integration, or
 * UPSTASH_REDIS_REST_*). Kept in one file on purpose: Vercel compiles each function file
 * on its own.
 */

export interface SyncStore {
  get(id: string): Promise<{ version: number; blob: string } | null>;
  cas(id: string, base: number, blob: string): Promise<{ ok: boolean; version: number }>;
  /** Requests from this client in the current minute, including this one. */
  hit(client: string): Promise<number>;
}

export const MAX_BLOB = 700_000;
export const RATE_PER_MINUTE = 120;
const TTL_SECONDS = 60 * 60 * 24 * 365; // refreshed on every write

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function handleSync(req: Request, store: SyncStore | null): Promise<Response> {
  if (!store) return json(503, { error: 'not-configured' });
  if (req.method !== 'GET' && req.method !== 'PUT') return json(405, { error: 'method' });
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f]{64}$/.test(id)) return json(400, { error: 'bad-id' });
  const client = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0]!.trim();
  if ((await store.hit(client)) > RATE_PER_MINUTE) return json(429, { error: 'rate-limited' });

  if (req.method === 'GET') {
    const cur = await store.get(id);
    return json(200, cur ?? { version: 0, blob: null });
  }

  const text = await req.text();
  if (text.length > MAX_BLOB + 100) return json(413, { error: 'too-large' });
  let body: { base?: unknown; blob?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return json(400, { error: 'bad-json' });
  }
  const { base, blob } = body;
  if (!Number.isInteger(base) || (base as number) < 0 || typeof blob !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(blob)) return json(400, { error: 'bad-body' });
  if (blob.length > MAX_BLOB) return json(413, { error: 'too-large' });
  const res = await store.cas(id, base as number, blob);
  return json(res.ok ? 200 : 409, { version: res.version });
}

// Atomic in Redis: write only if the stored version still equals the caller's base.
const CAS_SCRIPT = `
local cur = tonumber(redis.call('HGET', KEYS[1], 'v') or '0')
if cur ~= tonumber(ARGV[1]) then return {0, cur} end
redis.call('HSET', KEYS[1], 'v', cur + 1, 'b', ARGV[2])
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
return {1, cur + 1}`;
const HIT_SCRIPT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], 60) end
return n`;

export function upstashStore(env: Record<string, string | undefined> = process.env): SyncStore | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const call = async <T>(command: (string | number)[]): Promise<T> => {
    const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(command) });
    const out = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || out.error) throw new Error(`redis: ${out.error ?? res.status}`);
    return out.result as T;
  };
  return {
    async get(id) {
      const [v, b] = await call<[string | null, string | null]>(['HMGET', `sync:${id}`, 'v', 'b']);
      return v && b ? { version: Number(v), blob: b } : null;
    },
    async cas(id, base, blob) {
      const [ok, version] = await call<[number, number]>(['EVAL', CAS_SCRIPT, 1, `sync:${id}`, base, blob, TTL_SECONDS]);
      return { ok: ok === 1, version: Number(version) };
    },
    async hit(client) {
      return call<number>(['EVAL', HIT_SCRIPT, 1, `rl:${client}:${Math.floor(Date.now() / 60_000)}`]);
    },
  };
}

/** For `vite dev` and tests. */
export function memoryStore(): SyncStore {
  const data = new Map<string, { version: number; blob: string }>();
  const hits = new Map<string, number>();
  return {
    async get(id) {
      return data.get(id) ?? null;
    },
    async cas(id, base, blob) {
      const cur = data.get(id)?.version ?? 0;
      if (cur !== base) return { ok: false, version: cur };
      data.set(id, { version: cur + 1, blob });
      return { ok: true, version: cur + 1 };
    },
    async hit(client) {
      const key = `${client}:${Math.floor(Date.now() / 60_000)}`;
      const n = (hits.get(key) ?? 0) + 1;
      hits.set(key, n);
      return n;
    },
  };
}

export function GET(req: Request) {
  return handleSync(req, upstashStore());
}
export function PUT(req: Request) {
  return handleSync(req, upstashStore());
}
