import { fnv1a } from '../lib/hash';

const SPACE = 2 ** 32;

export interface RingPoint {
  pos: number; // 0..1
  server: string;
  replica: number;
}

export function buildRing(servers: string[], vnodes: number): RingPoint[] {
  const pts: RingPoint[] = [];
  for (const server of servers) for (let r = 0; r < vnodes; r++) pts.push({ pos: fnv1a(`${server}#${r}`) / SPACE, server, replica: r });
  return pts.sort((a, b) => a.pos - b.pos);
}

export const keyPos = (key: string) => fnv1a(key) / SPACE;

/** First point clockwise (pos >= key), wrapping to the start. */
export function ownerOf(ring: RingPoint[], pos: number): string {
  let lo = 0;
  let hi = ring.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ring[mid]!.pos < pos) lo = mid + 1;
    else hi = mid;
  }
  return ring[lo % ring.length]!.server;
}

export function assign(ring: RingPoint[], keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, ownerOf(ring, keyPos(k))]));
}

/** Share of the ring each server owns (arc lengths). */
export function shares(ring: RingPoint[]): Record<string, number> {
  const out: Record<string, number> = {};
  ring.forEach((p, i) => {
    const prev = i === 0 ? ring[ring.length - 1]!.pos - 1 : ring[i - 1]!.pos;
    out[p.server] = (out[p.server] ?? 0) + (p.pos - prev);
  });
  return out;
}

export function modN(keys: string[], servers: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, servers[fnv1a(k) % servers.length]!]));
}

export function movedCount(a: Record<string, string>, b: Record<string, string>): number {
  return Object.keys(b).filter((k) => a[k] !== undefined && a[k] !== b[k]).length;
}
