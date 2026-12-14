# Foundations → AI Systems: 18-Month Outline

The public outline behind the `foundations-to-ai-systems` path in `content/curriculum/concepts.json`. It is a generic sequence for any reader. It does not contain progress or personal data, and Mindrail does not store any: progress stays in the reader's browser.

The path is appended after `backend-to-applied-ai`, which stays the default (`curriculumBrief` uses `paths[0]`).

## Months and the concepts that cover them

| Month | Theme | Concepts already in the curriculum |
|---|---|---|
| 1 | Algorithms | `dsa-*` (all 13) |
| 2 | Operating systems and architecture | `os-threads-processes`, `os-concurrency-primitives`, `rel-debugging-method` |
| 3 | Networking | `net-tcp`, `net-http-tls`, `be-api-design`, `be-idempotency`, `rel-timeouts-retries` |
| 4 | Database internals | `db-indexes-btree`, `db-transactions-isolation`, `db-wal-recovery`, `db-lsm-trees`, `db-bloom-filters`, `db-columnar-olap` |
| 5 | Distributed systems fundamentals | `ds-partitioning`, `ds-consistent-hashing`, `ds-rendezvous-hashing`, `ds-replication`, `ds-consensus-raft` |
| 6 | Advanced distributed systems | `be-queues-async`, `be-backpressure`, `ds-cdc-outbox`, `ds-event-time`, `be-caching`, `be-rate-limiting`, `sd-estimation`, `sd-interview-framework` |
| 7 | Kubernetes and cloud-native | none yet |
| 8 | SRE and observability | `rel-observability` |
| 9 | Mathematics for ML | none yet |
| 10 | Deep learning and LLMs | `ai-llm-fundamentals` |
| 11 | Retrieval and RAG | `ai-embeddings-vector-search`, `ai-hybrid-search`, `ai-rag-architecture` |
| 12 | Agentic systems | `ai-structured-output-tools` |
| 13 | AI evaluation and reliability | `ai-evals`, `ai-model-routing` |
| 14 | AI security | `ai-guardrails-injection` |
| 15 | AI infrastructure and inference | `aiinf-*` (all 5) |
| 16–17 | Capstone projects | no new concepts; editions point to build exercises |
| 18 | Architecture and leadership | `comm-tradeoffs`, `fde-*` |

## Gaps to fill later

Concepts the outline needs that the curriculum does not have yet. Add them through the normal content pipeline (`npm run validate`), each with prerequisites, and insert them into the path in month order.

- **Month 2:** virtual memory and paging, CPU caches and memory hierarchy.
- **Month 3:** DNS, UDP and QUIC, RPC and gRPC.
- **Month 4:** query planning and execution, MVCC.
- **Month 5:** clocks and ordering (Lamport, vector), two-phase commit and sagas.
- **Month 6:** log-based streaming (Kafka-style partitions and consumer groups), stream processing windows.
- **Month 7:** containers (namespaces, cgroups), Kubernetes control loop, scheduling, service networking.
- **Month 8:** SLIs, SLOs and error budgets; incident response; capacity planning.
- **Month 9:** linear algebra, probability, gradient descent, bias and variance.
- **Month 10:** backpropagation, attention and transformers, tokenisation.
- **Month 12:** agent loops, planning, tool permissions and human approval, agent state.
- **Month 13:** LLM-as-judge and its failure modes, tracing for AI systems.
- **Month 14:** threat modelling, tool and data exfiltration in agents.
- **Month 15:** GPU memory and throughput, quantisation.

## Rules

- Concepts follow the existing schema and the prerequisite rule: every prerequisite appears earlier in the path or in `assumes`.
- Content is public and generic. No reader-specific plans, dates, goals or progress go into this file or the curriculum.
