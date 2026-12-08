# 04 — Curriculum and Role Paths

## Curriculum architecture

Use a common core plus specialisations. Do not build separate, duplicated curricula for every job title.

### Common engineering core

1. DSA and problem solving
2. Programming language fundamentals
3. Operating systems and concurrency
4. Networking and HTTP
5. Databases and storage
6. Backend/API engineering
7. Distributed systems
8. System design and architecture
9. Testing, debugging and reliability
10. Communication and technical decision-making

### Specialisation A — Applied AI Engineer (initial priority)

- Python for AI engineering
- ML fundamentals and model behaviour
- Transformer / LLM fundamentals
- Prompting as interface design, not magic incantations
- Embeddings and vector retrieval
- RAG architecture and retrieval quality
- Tool use and agent workflows
- Structured outputs and function calling
- Evaluation datasets, offline and online evals
- Hallucination and failure analysis
- Guardrails, security and prompt injection
- Latency, caching and cost optimisation
- Model selection, routing and fallbacks
- Observability and production operations
- Data privacy and responsible deployment

### Specialisation B — Forward Deployed Engineer (FDE)

- Discovery and problem framing
- Customer workflow analysis
- Rapid prototyping
- Full-stack / backend integration
- APIs, auth and enterprise integrations
- Data ingestion and transformation
- AI workflow implementation
- Reliability and production hardening
- Debugging unfamiliar systems
- Technical communication and demos
- Trade-off explanation and stakeholder communication

### Specialisation C — Senior / Staff Backend Engineer

- Advanced DSA and coding interviews
- API and data modelling
- Database internals and query optimisation
- Concurrency and distributed systems
- Caching and messaging
- Resilience, observability and incident response
- High-level system design
- Low-level design and code quality
- Technical leadership and influence

### Specialisation D — AI Systems Architect (later progression)

- Requirements and workload modelling
- Model / provider selection
- RAG and agent architecture
- Evaluation and governance
- Security and data boundaries
- Deployment topology
- Reliability, scalability and cost
- Architecture decision records
- Migration and operating model
- Enterprise integration

### Specialisation E — AI Infrastructure / ML Platform (secondary)

- GPU / accelerator basics
- Inference serving and batching
- Model lifecycle and deployment
- Kubernetes and orchestration
- Distributed training concepts
- Feature / data pipelines
- Vector and retrieval infrastructure
- Performance and capacity planning
- Observability and SRE for AI systems

### Specialisation F — Quant / Research Engineering (future)

Keep separate due to distinct prerequisites:
- Probability and statistics
- Linear algebra and calculus
- Numerical methods
- Python and C++
- Algorithms and performance
- Research methodology and backtesting pitfalls

## Initial recommended personal path

Backend engineering foundations → Applied AI Engineer / FDE → AI Systems Architect.

Use existing backend strengths as leverage. Do not assume the learner is a beginner in software engineering. Diagnostic assessment must establish actual strengths and gaps.

## Concept graph

Each concept should have:
- Stable ID
- Name and short description
- Domain and track tags
- Prerequisite concept IDs
- Learning objectives
- Difficulty / expected level
- Interview relevance
- Production relevance
- Content resources
- Activities and assessment rubrics
- Related concepts
- Review metadata

Prerequisite graph must be acyclic. Validate cycles in build tooling.

## Sequencing rules

- Introduce prerequisites before dependent advanced material, unless the edition explicitly includes a refresher.
- Each edition should add a manageable number of new concepts.
- Revisit older concepts in varied contexts.
- Include cumulative checkpoints.
- Keep a balance of new learning, review and application.
- Do not make a rigid calendar the only route; use dependency readiness and learner evidence.
