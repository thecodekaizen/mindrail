import { Icon } from '../components/Icon';
import type { Stepper } from './useStepper';

export function StepControls({ s, total, showSpeed = true }: { s: Stepper; total: number; showSpeed?: boolean }) {
  return (
    <div className="viz-controls" role="group" aria-label="Playback controls">
      <button type="button" className="btn btn-icon" onClick={s.reset} aria-label="Restart" title="Restart">
        <Icon name="reset" size={18} />
      </button>
      <button type="button" className="btn btn-icon" onClick={() => (s.setPlaying(false), s.prev())} disabled={s.index === 0} aria-label="Step back" title="Step back (←)">
        <Icon name="stepBack" size={18} />
      </button>
      <button type="button" className="btn btn-accent btn-icon" onClick={s.toggle} aria-label={s.playing ? 'Pause' : 'Play'} aria-pressed={s.playing} style={{ minHeight: 44 }}>
        <Icon name={s.playing ? 'pause' : 'play'} size={18} />
      </button>
      <button type="button" className="btn btn-icon" onClick={() => (s.setPlaying(false), s.next())} disabled={s.atEnd} aria-label="Step forward" title="Step forward (→)">
        <Icon name="stepFwd" size={18} />
      </button>
      <span className="faint" style={{ fontSize: 13.5, fontVariantNumeric: 'tabular-nums', minWidth: 60 }} aria-live="polite">
        Step {s.index + 1} / {total}
      </span>
      {showSpeed && (
        <label className="range" style={{ fontWeight: 500 }}>
          <span className="sr-only">Speed</span>
          <select value={s.speed} onChange={(e) => s.setSpeed(Number(e.target.value))} className="btn btn-sm" style={{ paddingRight: 8 }}>
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </label>
      )}
    </div>
  );
}
