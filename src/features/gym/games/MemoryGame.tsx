import { useEffect, useRef, useState } from 'react';
import { mulberry32, randomSeed } from '../../../lib/rng';
import { Icon } from '../../../components/Icon';
import { memorySequence } from './generators';

type Phase = 'ready' | 'showing' | 'input' | 'won-round' | 'over';
const START = 3;

/** Watch the tiles light up, then repeat the sequence. One more tile each round. */
export function MemoryGame({ rounds, onFinish }: { rounds: number; onFinish(score: number, of: number): void }) {
  const [seed, setSeed] = useState(randomSeed);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [wrongAt, setWrongAt] = useState<number | null>(null);
  const seq = useRef<number[]>([]);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    seq.current = memorySequence(mulberry32(seed + round), START + round);
  }, [seed, round]);

  useEffect(() => {
    if (phase !== 'showing') return;
    let k = 0;
    const on = reduced ? 900 : 600;
    const off = 250;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (k >= seq.current.length) {
        setLit(null);
        setPhase('input');
        return;
      }
      setLit(seq.current[k]!);
      t = setTimeout(() => {
        setLit(null);
        k++;
        t = setTimeout(tick, off);
      }, on);
    };
    t = setTimeout(tick, 400);
    return () => clearTimeout(t);
  }, [phase, reduced]);

  const tap = (cell: number) => {
    if (phase !== 'input') return;
    if (seq.current[pos] === cell) {
      setLit(cell);
      setTimeout(() => setLit(null), 180);
      if (pos + 1 === seq.current.length) {
        const done = round + 1;
        if (done >= rounds) {
          setPhase('over');
          onFinish(done, rounds);
        } else setPhase('won-round');
      } else setPos(pos + 1);
    } else {
      setWrongAt(cell);
      setPhase('over');
      onFinish(round, rounds);
    }
  };

  const start = () => {
    setPos(0);
    setWrongAt(null);
    setPhase('showing');
  };
  const nextRound = () => {
    setRound((r) => r + 1);
    setPos(0);
    setPhase('showing');
  };
  const restart = () => {
    setSeed(randomSeed());
    setRound(0);
    setPos(0);
    setWrongAt(null);
    setPhase('ready');
  };

  const status =
    phase === 'ready'
      ? `Round 1: remember ${START} tiles.`
      : phase === 'showing'
        ? `Watch… (${START + round} tiles)`
        : phase === 'input'
          ? `Your turn: tile ${pos + 1} of ${seq.current.length}`
          : phase === 'won-round'
            ? `Round ${round + 1} cleared. Next: ${START + round + 1} tiles.`
            : round + (wrongAt === null ? 1 : 0) >= rounds
              ? `All ${rounds} rounds cleared!`
              : `Sequence broken in round ${round + 1}. You cleared ${round} round${round === 1 ? '' : 's'}.`;

  return (
    <div className="game-stage">
      <div className="spread" style={{ marginBottom: 16 }}>
        <span className="label">
          Round {Math.min(round + 1, rounds)} / {rounds}
        </span>
        <span aria-live="polite" style={{ fontWeight: 600, fontSize: 15 }}>
          {status}
        </span>
      </div>
      <div className="memory-grid" role="group" aria-label="Memory grid, 4 by 4">
        {Array.from({ length: 16 }, (_, c) => (
          <button
            key={c}
            type="button"
            className={`memory-tile ${lit === c ? 'lit' : ''}`}
            style={wrongAt === c ? { background: 'var(--bad-soft)', borderColor: 'var(--bad)' } : undefined}
            aria-label={`Tile ${Math.floor(c / 4) + 1}-${(c % 4) + 1}${lit === c ? ', lit' : ''}`}
            disabled={phase !== 'input'}
            onClick={() => tap(c)}
          />
        ))}
      </div>
      <div style={{ textAlign: 'center', marginTop: 18 }}>
        {phase === 'ready' && (
          <button type="button" className="btn btn-primary" onClick={start}>
            <Icon name="play" size={18} /> Start
          </button>
        )}
        {phase === 'won-round' && (
          <button type="button" className="btn btn-primary" onClick={nextRound} autoFocus>
            Next round <Icon name="arrow" size={18} />
          </button>
        )}
        {phase === 'over' && (
          <button type="button" className="btn btn-primary" onClick={restart} autoFocus>
            <Icon name="shuffle" size={18} /> Play again
          </button>
        )}
      </div>
      <p className="faint" style={{ fontSize: 13, marginTop: 14, textAlign: 'center' }}>
        Tip: chunk the path into shapes ("down, across, diagonal") rather than single tiles.
      </p>
    </div>
  );
}
