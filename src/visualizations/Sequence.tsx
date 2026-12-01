import type { Visualization } from '../lib/schema';
import { StepControls } from './StepControls';
import { useStepper } from './useStepper';

type Viz = Extract<Visualization, { kind: 'sequence' }>;

const W = 360;
const ROW = 46;

export default function Sequence({ viz }: { viz: Viz }) {
  const s = useStepper(viz.steps.length + 1, 1400);
  const shown = s.index; // frame 0 = nothing sent yet
  const n = viz.actors.length;
  const xOf = (i: number) => 50 + (i * (W - 100)) / Math.max(1, n - 1);
  const H = 40 + viz.steps.length * ROW + 10;
  const current = shown > 0 ? viz.steps[shown - 1] : undefined;

  return (
    <figure className="viz" style={{ margin: 0 }} onKeyDown={s.onKeyDown}>
      <div className="viz-head">
        <div className="label">Interactive · Sequence</div>
        <StepControls s={s} total={viz.steps.length + 1} showSpeed={false} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sequence diagram between ${viz.actors.join(' and ')}: ${viz.steps.map((st) => st.label).join(', then ')}.`} style={{ maxWidth: 560, margin: '0 auto' }}>
        <defs>
          <marker id="seq-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill="var(--ink)" />
          </marker>
        </defs>
        {viz.actors.map((a, i) => (
          <g key={a}>
            <rect x={xOf(i) - 40} y={4} width={80} height={24} rx={6} fill="var(--ink)" />
            <text x={xOf(i)} y={20} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--paper)">
              {a}
            </text>
            <line x1={xOf(i)} y1={28} x2={xOf(i)} y2={H - 4} stroke="var(--rule-strong)" strokeDasharray="3 4" />
          </g>
        ))}
        {viz.steps.map((st, i) => {
          if (i >= shown) return null;
          const y = 52 + i * ROW;
          const x1 = xOf(st.from);
          const x2 = xOf(st.to);
          const active = i === shown - 1;
          return (
            <g key={i} opacity={active ? 1 : 0.55}>
              <line x1={x1} y1={y} x2={x2 + (x2 > x1 ? -3 : 3)} y2={y + 12} stroke={active ? 'var(--accent)' : 'var(--ink)'} strokeWidth={active ? 2.2 : 1.5} markerEnd="url(#seq-arrow)" />
              <text x={(x1 + x2) / 2} y={y - 4} textAnchor="middle" fontSize={11.5} fontFamily="var(--mono)" fill="var(--ink)" fontWeight={active ? 700 : 500}>
                {st.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="narration" aria-live="polite">
        {current ? current.note : 'Press play or step forward to send the first packet.'}
      </div>
      {viz.caption && <figcaption>{viz.caption}</figcaption>}
    </figure>
  );
}
