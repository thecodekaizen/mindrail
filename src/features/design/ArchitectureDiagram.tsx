import { useMemo, useState } from 'react';
import type { SystemDesignSection } from '../../lib/schema';
import { Inline } from '../../components/RichText';
import { Icon } from '../../components/Icon';
import { StepControls } from '../../visualizations/StepControls';
import { useStepper } from '../../visualizations/useStepper';

type Lab = SystemDesignSection['lab'];
type Node = Lab['nodes'][number];

const W = 1000;
const H = 600;
const NW = 156;
const NH = 58;
const px = (n: Pick<Node, 'x' | 'y'>) => ({ x: 60 + (n.x / 100) * (W - 120), y: 40 + (n.y / 100) * (H - 80) });

const KIND_GLYPH: Record<Node['kind'], string> = {
  client: '◻',
  edge: '⇄',
  service: '⚙',
  cache: '⚡',
  database: '⛁',
  queue: '☰',
  worker: '⟳',
  storage: '▤',
};

/** Point where the segment from a's centre toward b leaves a's box. */
function exitPoint(a: { x: number; y: number }, b: { x: number; y: number }, pad = 4) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return a;
  const t = Math.min((NW / 2 + pad) / Math.abs(dx || 1e-9), (NH / 2 + pad) / Math.abs(dy || 1e-9));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

type Mode = { kind: 'explore' } | { kind: 'flow'; id: string } | { kind: 'failure'; id: string };

export function ArchitectureDiagram({ lab }: { lab: Lab }) {
  const [stageCount, setStageCount] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'explore' });
  const flow = mode.kind === 'flow' ? lab.flows.find((f) => f.id === mode.id) : undefined;
  const failure = mode.kind === 'failure' ? lab.failures.find((f) => f.id === mode.id) : undefined;
  const stepper = useStepper(flow ? flow.steps.length : 1, 1500);

  const visibleStages = useMemo(() => new Set(lab.stages.slice(0, mode.kind === 'explore' ? stageCount : lab.stages.length).map((s) => s.id)), [lab.stages, stageCount, mode.kind]);
  const nodes = lab.nodes.filter((n) => visibleStages.has(n.stage));
  const byId = new Map(lab.nodes.map((n) => [n.id, n]));
  const visible = new Set(nodes.map((n) => n.id));
  const edges = lab.edges.filter((e) => visible.has(e.from) && visible.has(e.to));
  const step = flow?.steps[stepper.index];
  const affected = new Set(failure?.affected ?? []);
  const sel = selected ? byId.get(selected) : undefined;
  const currentStage = lab.stages[Math.min(stageCount, lab.stages.length) - 1];

  const pickMode = (m: Mode) => {
    setMode(m);
    stepper.reset();
  };

  return (
    <div className="viz lab-diagram">
      <div className="viz-head">
        <div className="label">Interactive architecture</div>
        <div className="row" role="group" aria-label="Diagram mode" style={{ gap: 6 }}>
          <button type="button" className="chip" aria-pressed={mode.kind === 'explore'} onClick={() => pickMode({ kind: 'explore' })}>
            Build up
          </button>
          {lab.flows.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={mode.kind === 'flow' && mode.id === f.id} onClick={() => pickMode({ kind: 'flow', id: f.id })}>
              Trace: {f.label}
            </button>
          ))}
        </div>
      </div>

      {mode.kind === 'explore' && (
        <div className="spread" style={{ marginBottom: 10 }}>
          <p className="muted" style={{ fontSize: 14.5, maxWidth: '60ch' }}>
            <strong>
              Stage {Math.min(stageCount, lab.stages.length)} of {lab.stages.length}: {currentStage?.label}.
            </strong>{' '}
            {currentStage?.description}
          </p>
          <div className="row">
            <button type="button" className="btn btn-sm" disabled={stageCount <= 1} onClick={() => setStageCount((c) => c - 1)}>
              Back a stage
            </button>
            <button type="button" className="btn btn-sm btn-primary" style={{ minHeight: 36 }} disabled={stageCount >= lab.stages.length} onClick={() => setStageCount((c) => c + 1)}>
              Reveal next stage
            </button>
          </div>
        </div>
      )}
      {flow && (
        <div className="spread" style={{ marginBottom: 10 }}>
          <StepControls s={stepper} total={flow.steps.length} />
        </div>
      )}

      <div style={{ overflowX: 'auto', margin: '0 -4px' }} onKeyDown={flow ? stepper.onKeyDown : undefined}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 620 }} role="img" aria-label={`Architecture with ${nodes.map((n) => n.label).join(', ')}. ${step ? `Current step: ${step.label}` : ''}`}>
          <defs>
            <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="var(--ink-3)" />
            </marker>
            <marker id="arch-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="var(--accent)" />
            </marker>
          </defs>
          {edges.map((e) => {
            const a = px(byId.get(e.from)!);
            const b = px(byId.get(e.to)!);
            const p1 = exitPoint(a, b);
            const p2 = exitPoint(b, a, 8);
            const dim = !!step || affected.size > 0;
            return <line key={`${e.from}-${e.to}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--ink-3)" strokeWidth={2} opacity={dim ? 0.3 : 0.8} markerEnd="url(#arch-arrow)" />;
          })}
          {step &&
            (() => {
              const a = px(byId.get(step.from)!);
              const b = px(byId.get(step.to)!);
              const p1 = exitPoint(a, b);
              const p2 = exitPoint(b, a, 8);
              return (
                <g>
                  <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--accent)" strokeWidth={4.5} markerEnd="url(#arch-arrow-hot)" />
                  <circle cx={p1.x} cy={p1.y} r={6} fill="var(--accent)" />
                </g>
              );
            })()}
          {nodes.map((n) => {
            const c = px(n);
            const isSel = selected === n.id;
            const inStep = step && (step.from === n.id || step.to === n.id);
            const broken = affected.has(n.id);
            return (
              <g
                key={n.id}
                className="lab-node"
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`${n.label}: ${n.responsibility}`}
                onClick={() => setSelected(isSel ? null : n.id)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    setSelected(isSel ? null : n.id);
                  }
                }}
              >
                <rect
                  x={c.x - NW / 2}
                  y={c.y - NH / 2}
                  width={NW}
                  height={NH}
                  rx={10}
                  fill={broken ? 'var(--bad-soft)' : inStep ? 'var(--accent-soft)' : isSel ? 'var(--blue-soft)' : 'var(--surface)'}
                  stroke={broken ? 'var(--bad)' : inStep ? 'var(--accent)' : isSel ? 'var(--ink)' : 'var(--rule-strong)'}
                  strokeWidth={isSel || inStep || broken ? 2.5 : 1.5}
                  strokeDasharray={broken ? '6 4' : undefined}
                />
                <text x={c.x - NW / 2 + 14} y={c.y + 6} fontSize={18} fill="var(--ink-3)" aria-hidden="true">
                  {KIND_GLYPH[n.kind]}
                </text>
                <text x={c.x - NW / 2 + 38} y={c.y - 4} fontSize={15} fontWeight={700} fill="var(--ink)">
                  {n.label.length > 16 ? `${n.label.slice(0, 15)}…` : n.label}
                </text>
                <text x={c.x - NW / 2 + 38} y={c.y + 15} fontSize={11.5} fill="var(--ink-3)" style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {n.kind}
                </text>
                {broken && (
                  <text x={c.x + NW / 2 - 14} y={c.y - NH / 2 + 18} fontSize={16} fill="var(--bad)" textAnchor="end" fontWeight={800}>
                    ✕
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {flow && (
        <ol className="stack" style={{ gap: 4, margin: '10px 0 0', paddingLeft: 22, fontSize: 14.5 }} aria-label={`${flow.label} steps`}>
          {flow.steps.map((st, i) => (
            <li key={i} style={{ fontWeight: i === stepper.index ? 700 : 400, color: i <= stepper.index ? 'var(--ink)' : 'var(--ink-3)', cursor: 'pointer' }} onClick={() => (stepper.setPlaying(false), stepper.setIndex(i))}>
              <span className="faint">
                {byId.get(st.from)?.label} → {byId.get(st.to)?.label}:
              </span>{' '}
              <Inline text={st.label} />
            </li>
          ))}
        </ol>
      )}

      <div className="inspector" aria-live="polite">
        {sel ? (
          <div>
            <div className="spread">
              <strong style={{ fontFamily: 'var(--serif)', fontSize: 19 }}>{sel.label}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(null)} aria-label="Close details">
                <Icon name="x" size={16} />
              </button>
            </div>
            <p style={{ margin: '4px 0 8px' }}>
              <Inline text={sel.responsibility} />
            </p>
            {sel.details.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-2)', fontSize: 15 }}>
                {sel.details.map((d) => (
                  <li key={d}>
                    <Inline text={d} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p className="faint" style={{ fontSize: 14 }}>
            Select a component (tap, or Tab and Enter) to see what it's responsible for.
          </p>
        )}
      </div>

      {lab.failures.length > 0 && (
        <div className="inspector">
          <div className="label" style={{ marginBottom: 8 }}>
            What if…
          </div>
          <div className="row" role="group" aria-label="Failure scenarios" style={{ gap: 6 }}>
            {lab.failures.map((f) => (
              <button key={f.id} type="button" className="chip" aria-pressed={failure?.id === f.id} onClick={() => pickMode(failure?.id === f.id ? { kind: 'explore' } : { kind: 'failure', id: f.id })}>
                {f.label}
              </button>
            ))}
          </div>
          {failure && (
            <div className="grid-2" style={{ marginTop: 12 }} aria-live="polite">
              <div className="callout callout-warning">
                <div className="callout-title">Impact</div>
                <Inline text={failure.impact} />
              </div>
              <div className="callout">
                <div className="callout-title">Mitigation</div>
                <Inline text={failure.mitigation} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
