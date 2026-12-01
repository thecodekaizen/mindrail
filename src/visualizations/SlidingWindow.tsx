import { useMemo, useState } from 'react';
import type { Visualization } from '../lib/schema';
import { StepControls } from './StepControls';
import { useStepper } from './useStepper';
import { traceLongestUnique } from './slidingWindowTrace';

type Viz = Extract<Visualization, { kind: 'sliding-window' }>;

export default function SlidingWindow({ viz }: { viz: Viz }) {
  const [input, setInput] = useState(viz.presets[0]!);
  const [draft, setDraft] = useState('');
  const frames = useMemo(() => traceLongestUnique(input), [input]);
  const s = useStepper(frames.length, 1100);
  const f = frames[Math.min(s.index, frames.length - 1)]!;
  const chars = [...input];

  const load = (value: string) => {
    setInput(value);
    s.reset();
  };

  return (
    <figure className="viz" style={{ margin: 0 }} onKeyDown={s.onKeyDown}>
      <div className="viz-head">
        <div className="label">Interactive · Sliding window</div>
        <StepControls s={s} total={frames.length} />
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        {viz.presets.map((p) => (
          <button key={p} type="button" className="chip" aria-pressed={p === input} onClick={() => load(p)} style={{ fontFamily: 'var(--mono)' }}>
            {p}
          </button>
        ))}
        <form
          className="row"
          style={{ gap: 6 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (draft) load(draft.slice(0, 24));
          }}
        >
          <label className="sr-only" htmlFor="sw-input">
            Your own input
          </label>
          <input id="sw-input" value={draft} maxLength={24} onChange={(e) => setDraft(e.target.value)} placeholder="your own…" className="btn btn-sm" style={{ width: 130, fontFamily: 'var(--mono)', fontWeight: 500, justifyContent: 'flex-start' }} />
          <button className="btn btn-sm" type="submit" disabled={!draft}>
            Trace
          </button>
        </form>
      </div>

      <div className="cells" role="img" aria-label={`String ${input}. Window from ${f.start} to ${f.end}. Best so far ${f.best}.`} style={{ marginBottom: 6 }}>
        {chars.length === 0 && <span className="faint">(empty string)</span>}
        {chars.map((ch, i) => {
          const inWin = f.end >= 0 && i >= f.start && i <= f.end;
          const cls = ['cell', inWin && 'in', i === f.end && f.action !== 'done' && 'cur', i === f.dupAt && 'dup'].filter(Boolean).join(' ');
          return (
            <span key={i} className={cls}>
              {ch === ' ' ? '␣' : ch}
              <small>{i}</small>
            </span>
          );
        })}
      </div>

      <div className="vars" aria-label="Variables">
        <div className="var">
          <div className="label">start</div>
          <b>{f.start}</b>
        </div>
        <div className="var">
          <div className="label">end</div>
          <b>{f.end < 0 ? '–' : f.end}</b>
        </div>
        <div className="var">
          <div className="label">s[end]</div>
          <b>{f.end >= 0 && chars[f.end] !== undefined ? `'${chars[f.end]}'` : '–'}</b>
        </div>
        <div className="var">
          <div className="label">window</div>
          <b>{f.end >= 0 ? f.end - f.start + 1 : 0}</b>
        </div>
        <div className="var" style={{ background: 'var(--accent-soft)' }}>
          <div className="label">best</div>
          <b>{f.best}</b>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <div className="label" style={{ marginBottom: 6 }}>
          last seen (hash map)
        </div>
        <div className="row" style={{ gap: 6 }}>
          {Object.keys(f.last).length === 0 && <span className="faint" style={{ fontSize: 14 }}>empty</span>}
          {Object.entries(f.last).map(([ch, idx]) => (
            <span key={ch} className={`chip ${f.end >= 0 && chars[f.end] === ch ? 'chip-accent' : ''}`} style={{ fontFamily: 'var(--mono)' }}>
              '{ch === ' ' ? '␣' : ch}' → {idx}
              {idx < f.start && <span className="faint"> (stale)</span>}
            </span>
          ))}
        </div>
      </div>

      <div className="narration" aria-live="polite">
        {f.note}
      </div>
      <p className="faint" style={{ fontSize: 13, marginTop: 8 }}>
        Each character is visited once and each map read or write is O(1), so the whole pass is O(n) time and O(k) space for k distinct characters.
      </p>
      {viz.caption && <figcaption>{viz.caption}</figcaption>}
    </figure>
  );
}
