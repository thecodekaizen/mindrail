/**
 * Controlled vocabulary for practice items, so coverage can be counted across editions
 * ("which patterns haven't been drilled lately?"). Drill items in the `dsa-patterns` and
 * `system-design` domains must use one of these ids; other domains use free kebab-case ids.
 */

export interface Pattern {
  id: string;
  label: string;
}

const p = (id: string, label: string): Pattern => ({ id, label });

export const DSA_PATTERNS: Pattern[] = [
  p('two-pointers', 'Two pointers'),
  p('sliding-window', 'Sliding window'),
  p('prefix-sum', 'Prefix sums'),
  p('hashing', 'Hash map / set'),
  p('binary-search', 'Binary search'),
  p('binary-search-on-answer', 'Binary search on the answer'),
  p('monotonic-stack', 'Monotonic stack / deque'),
  p('heap-top-k', 'Heap / top-k'),
  p('intervals', 'Intervals'),
  p('linked-list-pointers', 'Fast and slow pointers'),
  p('tree-traversal', 'Tree DFS / BFS'),
  p('graph-bfs-dfs', 'Graph / grid BFS and DFS'),
  p('topological-sort', 'Topological sort'),
  p('union-find', 'Union-find'),
  p('shortest-path', 'Shortest path (Dijkstra)'),
  p('backtracking', 'Backtracking'),
  p('dp-1d', 'DP, one dimension'),
  p('dp-2d', 'DP, grid or two sequences'),
  p('dp-knapsack', 'DP, knapsack / subset'),
  p('dp-interval', 'DP, interval'),
  p('greedy', 'Greedy'),
  p('trie', 'Trie'),
  p('bit-manipulation', 'Bit manipulation'),
  p('design-data-structure', 'Design a data structure'),
];

export const DESIGN_PATTERNS: Pattern[] = [
  p('cache', 'Cache'),
  p('read-replicas', 'Read replicas'),
  p('sharding', 'Sharding / partitioning'),
  p('queue', 'Queue / async workers'),
  p('batching', 'Batching'),
  p('backpressure', 'Backpressure / load shedding'),
  p('rate-limiting', 'Rate limiting'),
  p('cdn', 'CDN / edge caching'),
  p('autoscaling', 'Autoscaling'),
  p('circuit-breaker', 'Circuit breaker / timeouts'),
  p('idempotency', 'Idempotency keys'),
  p('replication-consensus', 'Replication / consensus'),
  p('event-log', 'Event log / CDC'),
  p('search-index', 'Search index'),
  p('vector-index', 'Vector index'),
  p('denormalization', 'Denormalization / precompute'),
  p('profiling-first', 'Measure before scaling'),
  p('gpu-batching', 'GPU batching / KV cache'),
];

export const PATTERN_IDS = new Set([...DSA_PATTERNS, ...DESIGN_PATTERNS].map((x) => x.id));

const LABELS = new Map([...DSA_PATTERNS, ...DESIGN_PATTERNS].map((x) => [x.id, x.label]));

export function patternLabel(id: string): string {
  return LABELS.get(id) ?? id.replace(/-/g, ' ');
}
