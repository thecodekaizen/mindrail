# Interview playbook (editor reference)

> Researched by Antigravity on 2026-12-07 from public interview-prep guides (interviewing.io, Prepfully, IGotAnOffer, Hello Interview, company engineering blogs). It is a **seed library for writing practice items**: paraphrase, never copy wording, and never cite these guides as edition sources unless you have verified the page. Claims marked "unverified" stay that way.


## 1. Interview Loops

### Forward Deployed Engineer (FDE)
Sources: [Palantir](https://interviewing.io/guides/palantir-interview-process-and-questions), [Databricks](https://prepfully.com/interview-guides/databricks-forward-deployed-engineer), [OpenAI](https://interviewing.io/guides/openai-interview-process-and-questions), [Anthropic](https://interviewing.io/guides/anthropic-interview-process-and-questions).

- **Recruiter Screen** ([Palantir](https://prepfully.com/interview-guides/palantir-software-engineer), [OpenAI](https://igotanoffer.com/blogs/tech/openai-interview-process)): Scores communication, customer travel/embed readiness (25–50% travel reported, varies/unverified for 2026 teams), and end-to-end ownership.
  - *Question shapes:* Walk through taking a messy prototype to production; explain choosing field engineering over core product; describe unblocking a non-technical stakeholder.
- **Practical Coding / Take-Home** ([Anthropic](https://www.anthropic.com/engineering/designing-ai-resistant-technical-evaluations), [OpenAI](https://igotanoffer.com/blogs/tech/openai-software-engineer-interview-process-questions-prep)): Scores clean code, dirty-data parsing, API integration, edge cases, and adapting to progressive requirements (Scale AI staged coding: unverified). AI tools are usually disallowed live ([Anthropic](https://anthropic.com/careers)).
  - *Question shapes:* Normalize inconsistent nested event logs with error quarantine; build an async webhook consumer with retries/rate limits; extend an in-memory ledger with new query/expiry rules mid-round.
- **Problem Decomposition ("Decomp")** ([Palantir](https://interviewing.io/guides/palantir-interview-process-and-questions), [Prepfully](https://prepfully.com/interview-guides/palantir-deployment-strategist)): Scores Mission → User → Data → System scoping, concrete schemas, Week-1 MVP slicing, and adapting to mid-stream constraint twists.
  - *Question shapes:* Scope a Week-1 tool for a hospital network with mismatched inventory/bed feeds; prioritize utility outage crews from noisy sensor streams; design a department-scoped compliance assistant.
- **Learning / Re-engineering** ([Palantir](https://interviewing.io/guides/palantir-interview-process-and-questions), [OpenAI](https://www.tryexponent.com/blog/openai-interview-process)): Scores cold-reading unfamiliar docs/DSLs, mental-model speed, and live debugging.
  - *Question shapes:* Read a custom query DSL spec, trace a pipeline, and fix its join bug; diagnose why a streaming ingestion job stalls under bursts; extend an unfamiliar concurrency wrapper with bounded timeouts.
- **Applied Architecture & Customer/Values Fit** ([Anthropic](https://igotanoffer.com/blogs/tech/anthropic-software-engineer-interview-questions-process-prep), [Databricks](https://prepfully.com/interview-guides/databricks-forward-deployed-engineer)): Scores privacy/VPC pragmatism, eval discipline, executive trust, and saying "no" gracefully to unsafe asks.
  - *Question shapes:* Respond to a client demanding an unguarded PII rollout before evals pass; design an air-gapped hybrid RAG ingestion path (unverified); defend a past architectural trade-off.

**FDE difference:** Loops proxy real client chaos—ambiguous user prompts, shipping Week-1 MVPs over distributed gold-plating, and debugging inside sparse customer environments ([Palantir](https://www.palantir.com), [AI Engineer Handbook](https://github.com/bicced/ai-engineer-interview-handbook)).

### Applied AI Engineer
Sources: [AI Engineer Handbook](https://github.com/bicced/ai-engineer-interview-handbook), [AI Engineering Field Guide](https://github.com/alexeygrigorev/ai-engineering-field-guide), [Hello Interview ML](https://www.hellointerview.com/learn/ml-system-design/in-a-hurry).

- **Practical & AI-Assisted Coding** ([Exponent](https://www.tryexponent.com/courses/ai-engineering), [Meta MLE](https://igotanoffer.com/blogs/tech/meta-machine-learning-engineer-interview)): Scores async concurrency, schema validation, streaming parsing, and—at select teams like Meta—debugging AI-generated code (2026 rollout varies/unverified).
  - *Question shapes:* Implement an async LLM batch caller with bounded concurrency/backoff; extract validated JSON from malformed markdown streams; fix a recursive tool-calling loop and memory leak.
- **Applied AI / LLM Build** ([Awesome GenAI](https://github.com/aishwaryanr/awesome-generative-ai-guide), [Hello Interview Eval](https://www.hellointerview.com/learn/ml-system-design/core-concepts/evaluation)): Scores retrieval precision/recall, chunking, prompt vs. RAG vs. fine-tune trade-offs, and quantitative evals.
  - *Question shapes:* Lift Recall@5 where dense search misses exact error codes; build an eval suite for summarization without ground-truth labels; choose between prompt caching, few-shot, and LoRA under a 400ms SLA.
- **AI System Design** ([Hello Interview Delivery](https://www.hellointerview.com/learn/ml-system-design/in-a-hurry/delivery), [Scale AI Question](https://www.hellointerview.com/community-question/2ae797d42fe8cedc)): Scores ingestion, hybrid search + reranking, token economics, TTFT/TPOT budgets, guardrails, and fallbacks.
  - *Question shapes:* Design permission-aware enterprise RAG over 50M mutating docs; design a multi-model router balancing cost, latency, and fallbacks; design a stateful support agent with idempotent tools and human escalation.
- **Project Deep Dive & Behavioral** ([OpenAI](https://igotanoffer.com/blogs/tech/openai-software-engineer-interview-process-questions-prep), [Anthropic](https://igotanoffer.com/blogs/tech/anthropic-interview-process-timeline)): Scores metric ownership, postmortems, and primitive-level judgment over framework churn.
  - *Question shapes:* Explain catching silent quality regressions in production RAG; describe replacing a hyped LLM step with a deterministic heuristic; balance launch speed against hallucination risk.

### AI Infrastructure / AI Platform Engineer
Sources: [NVIDIA](https://www.aced.io/companies/nvidia/interview), [Anthropic SWE](https://igotanoffer.com/blogs/tech/anthropic-software-engineer-interview-questions-process-prep), [Hello Interview Checkpointing](https://www.hellointerview.com/community-question/a20fbb82b80727c0), [Meta MLE](https://igotanoffer.com/blogs/tech/meta-machine-learning-engineer-interview).

- **Systems & Concurrency Coding** ([NVIDIA SWE](https://www.aced.io/companies/nvidia/interview-guides/software-engineer), [Anthropic](https://interviewing.io/guides/anthropic-interview-process-and-questions)): Scores bounded concurrency, memory/resource control, DAG scheduling, and clean systems code.
  - *Question shapes:* Write a thread-safe request batcher flushing on max size or timeout; build a token-bucket limiter tracking both requests and token budgets; schedule and preempt tasks in a dependency DAG.
- **AI Infra System Design** ([Hello Interview Checkpointing](https://www.hellointerview.com/community-question/a20fbb82b80727c0), [NVIDIA](https://www.aced.io/companies/nvidia/interview)): Scores bottleneck analysis (compute vs. memory BW vs. I/O), CapEx/OpEx cost, fault recovery, and multi-tenancy.
  - *Question shapes:* Design an LLM inference platform with continuous batching, prefix KV cache, and disaggregated prefill/decode; design async checkpointing for 10k GPUs; design a multi-tenant GPU scheduler with fractional slicing.
- **Hardware, Networking & Distributed Deep Dive** ([NVIDIA MLE](https://www.aced.io/companies/nvidia/interview-questions/machine-learning-engineer), [Meta](https://igotanoffer.com/blogs/tech/meta-machine-learning-engineer-interview)): Scores GPU memory hierarchy, data/tensor/pipeline parallelism, RDMA/InfiniBand congestion, and collectives.
  - *Question shapes:* Size KV-cache memory for 70B at 32k context and identify decode memory-BW bounds; diagnose stragglers in ring-AllReduce; compare Tensor vs. Pipeline Parallelism across NVLink vs. inter-node fabrics.
- **Production Troubleshooting & Trade-offs** (format varies/unverified; [NVIDIA](https://www.aced.io/companies/nvidia/interview), [Anthropic](https://igotanoffer.com/blogs/tech/anthropic-interview-process-timeline)): Scores symptom-to-root-cause isolation across drivers, fabric, and schedulers.
  - *Question shapes:* Trace GPU utilization dropping 85%→20% mid-run without OOM; isolate periodic 10x p99 TTFT spikes between cache eviction and prefill queuing; triage a silent distributed barrier hang.

---

## 2. DSA Pattern Recognition Catalogue

1. **Two Pointers** — *Cues:* Sorted array/string, pair sum, in-place partition, palindrome; $n \le 10^5$. *Complexity:* $O(n)$ time, $O(1)$ space. *Confusion:* **Sliding Window**—two pointers converge from ends or compare sorted indices; sliding window tracks a contiguous range with a monotonic invariant.
2. **Sliding Window** — *Cues:* "Contiguous subarray/substring", "longest/shortest with $\le k$ distinct", non-negative numbers; $n \le 10^5$. *Complexity:* $O(n)$ time, $O(k)$ space. *Confusion:* **Prefix Sums + Hash**—negative numbers break window monotonicity, forcing prefix sums.
3. **Prefix Sums** — *Cues:* "Subarray sum equals $k$", static range sums, 2D region sums, negatives allowed; $n \le 10^5$. *Complexity:* $O(n)$ build, $O(1)$ query. *Confusion:* **Fenwick / Segment Tree**—use prefix sums for immutable arrays; use trees when point updates interleave with queries.
4. **Hashing** — *Cues:* Frequency, anagram, "seen before", $O(n^2) \to O(n)$ lookup; $n \le 10^5$. *Complexity:* $O(n)$ time/space. *Confusion:* **Sorting + Two Pointers**—hashing buys $O(1)$ lookup with $O(n)$ memory; sort when $O(1)$ extra space or order-based dedup is required.
5. **Binary Search on Answer** — *Cues:* "Minimum $k$ such that...", "max minimum distance", capacity/split-array, monotonic `canDo(mid)`; $n \le 10^5$, answer $\le 10^9$. *Complexity:* $O(n \log R)$. *Confusion:* **Greedy / DP**—if an $O(n)$ feasibility check flips false→true once, binary search the answer space.
6. **Monotonic Stack / Deque** — *Cues:* "Next greater/smaller", histogram rectangle, "sliding window max"; $n \le 10^5$. *Complexity:* $O(n)$ amortized time/space. *Confusion:* **Heap**—heap gives global extremes under arbitrary deletions in $O(\log n)$; monotonic deque gives window extremes in $O(1)$.
7. **Heap / Top-K** — *Cues:* "$k$-th largest/smallest", merge $k$ sorted, running median, earliest available; $n \le 10^5$. *Complexity:* $O(n \log k)$. *Confusion:* **Quickselect**—Quickselect handles static one-shot $k$-th selection ($O(n)$ avg); Heap handles streams and repeated pops.
8. **Intervals** — *Cues:* `[start, end]`, merge overlaps, min meeting rooms, max non-overlapping; $n \le 10^5$. *Complexity:* $O(n \log n)$. *Confusion:* **Sweep Line/Heap vs. End-Sort**—sort by `start` to merge or track rooms via min-heap; sort by `end` to maximize non-overlapping count.
9. **BFS / DFS on Grid or Graph** — *Cues:* Islands, connected components, unweighted shortest path, min steps; $V+E \le 10^5$. *Complexity:* $O(V+E)$. *Confusion:* **BFS vs. DFS**—BFS finds shortest unweighted/level-order distance; DFS checks reachability, cycles, or exhaustive components.
10. **Topological Sort** — *Cues:* Prerequisites, build order, DAG dependency, directed cycle check; $V+E \le 10^5$. *Complexity:* $O(V+E)$. *Confusion:* **Union-Find**—Union-Find works only on undirected connectivity; directed ordering requires Topological Sort.
11. **Union-Find (DSU)** — *Cues:* Dynamic connectivity, redundant edge, merge groups, undirected incremental edges; $n \le 10^5$. *Complexity:* $O(\alpha(n))$/op. *Confusion:* **DFS**—DFS suits static graphs; DSU shines on streaming edges and Kruskal's MST.
12. **Backtracking** — *Cues:* "All subsets/permutations/combinations", N-queens, small-board word search; $n \le 15\text{–}20$. *Complexity:* $O(2^n)$ or $O(n!)$. *Confusion:* **DP**—use backtracking to enumerate *all configurations*; use DP to *count* or *optimize* a value.
13. **DP (1D / 2D & Knapsack)** — *Cues:* "Count ways", min/max cost, target sum/weight, overlapping subproblems; $n \le 10^3\text{–}10^5$. *Complexity:* $O(n)$ to $O(nW)$. *Confusion:* **Greedy**—if a local pick can block a better future state (e.g., coins `[1,3,4]` for `6`), greedy fails and DP wins.
14. **DP (Interval & State Machine)** — *Cues:* Burst balloons, merge stones, palindrome cut, stock cooldown; $n \le 300\text{–}500$. *Complexity:* $O(n^3)$ interval, $O(nS)$ state. *Confusion:* **Standard 2D Prefix DP**—interval DP recurses on `(l, r)` splitting at `k`, not prefixes `(i, j)`.
15. **Greedy** — *Cues:* Jump game, gas station, min platforms, provable local exchange invariant; $n \le 10^5$. *Complexity:* $O(n)$ or $O(n \log n)$. *Confusion:* **DP**—test a 3-item counterexample; if swapping choices never worsens global cost, greedy holds.
16. **Tries** — *Cues:* Autocomplete, prefix match, wildcard dictionary, max XOR pair (bitwise trie); total chars $\le 10^5$. *Complexity:* $O(L)$/op. *Confusion:* **Hash Set**—hash sets only check exact strings; Tries support shared-prefix walks and wildcards.
17. **Bit Manipulation** — *Cues:* Single unique element, power of two, subset bitmask; $n \le 20$ or $O(1)$ space. *Complexity:* $O(n)$ or $O(n \cdot 2^n)$. *Confusion:* **Hashing**—hashing uses $O(n)$ space for counts; XOR/masks give $O(1)$ space or compact DP states.
18. **Dijkstra** — *Cues:* Min cost/time path, network delay, non-negative weights; $V,E \le 10^5$. *Complexity:* $O((V+E)\log V)$. *Confusion:* **BFS / Bellman-Ford**—BFS assumes unit weights; Bellman-Ford handles negative edges; Dijkstra needs $\ge 0$ weights.
19. **Linked List Fast / Slow** — *Cues:* Cycle detection, cycle entry, list midpoint, $O(1)$-space palindrome/reorder. *Complexity:* $O(n)$ time, $O(1)$ space. *Confusion:* **Hash Set**—hash set uses $O(n)$ memory; two-speed pointers satisfy $O(1)$ space.
20. **Design a Data Structure** — *Cues:* LRU/LFU, $O(1)$ insert/delete/getRandom, time-KV store, hit counter. *Complexity:* $O(1)$ or $O(\log n)$/op. *Confusion:* **Single-structure overuse**—pair structures (e.g., HashMap + Doubly Linked List for $O(1)$ order + lookup).

---

## 3. System Design from First Principles

| Block | Symptom | Question Before Reaching For It | Wrong Answer When... |
| --- | --- | --- | --- |
| **Queue** | Bursts drop requests or block slow consumers. | Can callers accept async eventual completion? | Caller blocks for an immediate sync response. |
| **Cache** | Hot repeated reads saturate DB CPU. | What are read:write ratio and staleness bounds? | High-write/low-reuse keys or strict linearizable reads. |
| **Read Replica** | Primary DB is `SELECT`-bound while writes are fine. | Can flows tolerate replication lag? | Primary is write-bound or zero-lag reads are mandatory. |
| **Sharding** | Single-node writes or storage max out vertical box. | Which partition key avoids hot shards and cross-shard joins? | One box + good indexes fit, or heavy cross-shard transactions exist. |
| **CDN** | High TTFB for distant static/cacheable GETs. | Is content cacheable without auth/PII leaks? | Personalized dynamic writes or single-region intranet apps. |
| **Rate Limiter** | Noisy tenants/bots starve compute or spike bills. | Key by user, API key, IP, or token weight? | Trusted internal callers where concurrency caps suffice. |
| **Batching** | Per-call network/commit overhead dominates work. | How much tail latency can early items absorb? | Ultra-low-latency, low-QPS single requests. |
| **Async Workers** | Long jobs (PDF/video/agents) exhaust web threads. | How do jobs checkpoint, retry, and notify? | Sub-100ms work where queue overhead exceeds inline cost. |
| **Autoscaling** | Diurnal swings cause idle waste or afternoon saturation. | Is instance warmup faster than traffic ramp? | Flash spikes faster than cold-start or bottleneck is a fixed DB. |
| **Backpressure** | Unbounded queues cause OOM and retry storms. | Which upstream caller sheds load or slows first? | Lossy real-time streams where dropping stale frames is safer. |
| **Circuit Breaker** | Failing dependency piles up threads on timeouts. | What degraded fallback runs when open? | Brief blips (use jittered retries) or solo non-redundant DBs. |
| **Idempotency Keys** | Retries cause duplicate charges or mutations. | What are key scope, TTL, and payload conflict rules? | Naturally idempotent `GET`/`PUT` overwrites or metrics. |
| **Search Index** | `LIKE '%x%'` scans crush OLTP or lack BM25 ranking. | Are indexing lag and dual-write sync acceptable? | Exact PK lookups or small B-tree/GIN-indexed tables. |
| **Vector Index** | Keywords miss paraphrases, synonyms, or cross-modal match. | Does hybrid BM25 + dense beat pure dense on exact IDs? | Structured filters, exact SKUs, or tiny corpora (<50k). |
| **KV Cache (LLM)** | Decode recomputes attention on shared prompts/history. | Does prefix hit rate justify VRAM pressure? | Zero-prefix one-off prompts under tight VRAM limits. |
| **GPU Batching** | Single-stream decode leaves tensor cores idle. | Does continuous batching avoid head-of-line delay? | Near-zero concurrency or prefill-saturated nodes. |

### "Increasing Traffic" Diagnostic Ladder (Measure First → Decide in Order)
1. **Measure Golden Signals & Saturation:** Inspect QPS, errors, hop-by-hop p50/p99 (edge → app → DB/GPU), CPU/RAM/VRAM, pool wait, and queue depth to pinpoint compute vs. memory BW vs. I/O vs. locks.
2. **Cut Waste & Stop Storms:** Fix N+1s, missing indexes, oversized payloads; add timeouts, jittered retries, **rate limiting**, and **backpressure** before adding boxes.
3. **Offload Reads:** Add **CDN** for edge cacheables, **cache** for hot keys, then **read replicas** if DB reads still dominate.
4. **Decouple Slow/Accelerator Paths:** Move non-blocking work to **queues** + **async workers**; apply **batching** (or **GPU continuous batching** + **KV prefix caching**) when overhead or underutilized GPUs dominate.
5. **Scale & Isolate State Last:** Enable **autoscaling** (checking warmup), guard boundaries with **circuit breakers** + **idempotency keys**, and **shard** only when single-node writes/storage genuinely cap out.

---

## 4. Situational / FDE Scenarios

1. **AI feature gives wrong answers in production:** *Demonstrates:* Fast blast-radius containment (feature flag, confidence gate, deterministic fallback), trace-level triage separating retrieval vs. prompt/model vs. stale index, shipping a verified regression eval, and transparent customer root-cause communication.
2. **Two-week pilot with unclear requirements:** *Demonstrates:* Rapid Mission → User → Data discovery with real operators, locking a thin Week-1 vertical slice, documenting explicit non-goals, agreeing on two measurable success criteria, and demoing working software by Day 4.
3. **Messy customer data breaks pipeline assumptions:** *Demonstrates:* Avoiding silent drops or full crashes by adding a quarantine/dead-letter lane, strict boundary normalization so clean records ship immediately, and an actionable schema-defect report for the client's data owner.
4. **Stakeholder pushes unsafe PII rollout before deadline:** *Demonstrates:* Empathy for deadline pressure without compromising guardrails, quantifying legal/trust blast radius, offering a safe unblock (redacted/synthetic demo or VPC zero-retention endpoint + smoke evals), and escalating internally if policy is crossed.
5. **Morning traffic causes 12s p95 copilot latency:** *Demonstrates:* End-to-end profiling (auth → retrieval → rerank → TTFT → decode), distinguishing queuing/rate-limit stalls from context bloat, shipping quick wins (streaming, parallel retrieval, prompt-prefix cache, smaller router model), and setting clear SLAs.
6. **Outage inside a restricted customer VPC:** *Demonstrates:* Calm remote triage via exact read-only commands for client on-call engineers, hypothesis-driven checks (config drift, cert expiry, OOM, quota), prioritizing rollback/restoration first, and a blameless postmortem with automated health probes.
7. **Mid-pilot scope creep threatens launch date:** *Demonstrates:* Validating the business need while exposing engineering cost via a concrete trade-off matrix (keep date by deferring X vs. add X and slip Y weeks), securing written sponsor sign-off, and protecting reliability.
8. **Offline evals hit 92%, users reject tool in UAT:** *Demonstrates:* Shadowing real operators to locate workflow friction (missing citations, slow UI, rigid tone), converting user overrides into domain-specific eval cases, and pairing answers with clickable source provenance and fast correction loops.
