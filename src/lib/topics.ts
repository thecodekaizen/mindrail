export interface Topic {
  id: string;
  label: string;
}

export interface TopicGroup {
  id: string;
  label: string;
  topics: Topic[];
}

const t = (id: string, label: string): Topic => ({ id, label });

export const TOPIC_GROUPS: TopicGroup[] = [
  {
    id: 'cs',
    label: 'Programming & CS',
    topics: [
      t('dsa', 'DSA'),
      t('algorithms', 'Algorithms'),
      t('data-structures', 'Data structures'),
      t('operating-systems', 'Operating systems'),
      t('networking', 'Networking'),
      t('databases', 'Databases'),
      t('languages', 'Programming languages'),
      t('compilers', 'Compilers'),
    ],
  },
  {
    id: 'swe',
    label: 'Software engineering',
    topics: [
      t('backend', 'Backend'),
      t('distributed-systems', 'Distributed systems'),
      t('system-design', 'System design'),
      t('api-design', 'API design'),
      t('microservices', 'Microservices'),
      t('cloud', 'Cloud infrastructure'),
      t('devops', 'DevOps'),
      t('kubernetes', 'Kubernetes'),
      t('security', 'Security'),
    ],
  },
  {
    id: 'modern',
    label: 'Modern technology',
    topics: [
      t('ai-engineering', 'AI engineering'),
      t('llm-systems', 'LLM systems'),
      t('rag', 'RAG'),
      t('ai-agents', 'AI agents'),
      t('machine-learning', 'Machine learning'),
      t('data-engineering', 'Data engineering'),
      t('open-source', 'Open source'),
    ],
  },
  {
    id: 'ai-infra',
    label: 'AI infrastructure & platform',
    topics: [
      t('llm-inference', 'LLM inference'),
      t('model-serving', 'Model serving'),
      t('gpu-computing', 'GPUs & accelerators'),
      t('inference-optimization', 'Inference optimization'),
      t('vector-search', 'Embeddings & vector search'),
      t('ai-evaluation', 'AI evaluation'),
      t('ai-observability', 'AI observability'),
      t('ai-platform', 'AI platform engineering'),
      t('ai-safety-guardrails', 'Guardrails & AI security'),
    ],
  },
  {
    id: 'data-eng',
    label: 'Data engineering',
    topics: [
      t('data-pipelines', 'Data pipelines (ETL/ELT)'),
      t('stream-processing', 'Stream processing'),
      t('event-streaming', 'Kafka & event streaming'),
      t('data-modeling', 'Data modelling'),
      t('data-warehousing', 'Warehouses & lakes'),
      t('olap', 'OLAP & analytics engines'),
      t('sql', 'SQL & query optimization'),
      t('distributed-processing', 'Spark & distributed processing'),
      t('data-quality', 'Data quality & lineage'),
    ],
  },
  {
    id: 'interview',
    label: 'Interview preparation',
    topics: [
      t('coding-interviews', 'Coding interviews'),
      t('system-design-interviews', 'System design interviews'),
      t('cs-fundamentals', 'CS fundamentals'),
      t('behavioral', 'Behavioral interviews'),
      t('leadership', 'Engineering leadership'),
    ],
  },
  {
    id: 'mind',
    label: 'Mental fitness',
    topics: [
      t('logic', 'Logic'),
      t('mathematics', 'Mathematics'),
      t('memory', 'Memory'),
      t('pattern-recognition', 'Pattern recognition'),
      t('critical-thinking', 'Critical thinking'),
    ],
  },
];

const byId = new Map(TOPIC_GROUPS.flatMap((g) => g.topics).map((x) => [x.id, x]));

export function topicLabel(id: string): string {
  return byId.get(id)?.label ?? id.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export const ALL_TOPIC_IDS = [...byId.keys()];
