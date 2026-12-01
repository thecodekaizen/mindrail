import { useEffect, useMemo, useState } from 'react';
import { mulberry32, randomSeed } from '../../../lib/rng';
import { Icon } from '../../../components/Icon';
import type { ChoiceRound } from './generators';
import { ScoreDots } from './ScoreDots';

const TIME_LIMIT = 20;

/** Shared engine for multiple-choice games: one question, answer, explanation, next. */
export function ChoiceGame({ make, rounds, timed, onFinish, mono = true }: { make(rand: () => number, rounds: number): ChoiceRound[]; rounds: number; timed: boolean; onFinish(score: number, of: number): void; mono?: boolean }) {
  const [seed, setSeed] = useState(randomSeed);
  const qs = useMemo(() => make(mulberry32(seed), rounds), [make, seed, rounds]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [left, setLeft] = useState(TIME_LIMIT);
  const q = qs[i];
  const finished = results.length === qs.length;

  useEffect(() => {
    if (!timed || picked !== null || finished) return;
    if (left <= 0) {
      choose(-1);
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [timed, left, picked, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (k: number) => {
    if (picked !== null || !q) return;
    setPicked(k);
    const next = [...results, k === q.answer];
    setResults(next);
    if (next.length === qs.length) onFinish(next.filter(Boolean).length, qs.length);
  };

  const advance = () => {
    setI((x) => x + 1);
    setPicked(null);
    setLeft(TIME_LIMIT);
  };

  const restart = () => {
    setSeed(randomSeed());
    setI(0);
    setPicked(null);
    setResults([]);
    setLeft(TIME_LIMIT);
  };

  if (finished && picked === null) {
    const score = results.filter(Boolean).length;
    return (
      <div className="game-stage" style={{ textAlign: 'center' }}>
        <div className="label">Round complete</div>
        <div className="stat-value" style={{ fontSize: 56, margin: '8px 0' }}>
          {score} / {qs.length}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
          <ScoreDots results={results} total={qs.length} />
        </div>
        <button type="button" className="btn btn-primary" onClick={restart}>
          <Icon name="shuffle" size={18} /> Play a new set
        </button>
      </div>
    );
  }
  if (!q) return null;

  return (
    <div className="game-stage">
      <div className="spread">
        <ScoreDots results={results} total={qs.length} />
        <span className="faint" style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
          {i + 1} / {qs.length}
          {timed && picked === null && ` · ${left}s`}
        </span>
      </div>
      <p className="label" style={{ marginTop: 16 }}>
        {q.prompt}
      </p>
      {q.display &&
        (q.display.includes('\n') ? (
          <pre className="code-block" style={{ padding: 16, margin: '10px 0 16px', overflowX: 'auto', fontSize: 13.5 }}>
            <code>{q.display}</code>
          </pre>
        ) : (
          <div className="game-big" style={mono ? undefined : { fontFamily: 'var(--serif)' }}>
            {q.display}
          </div>
        ))}
      <div className="answer-grid" role="group" aria-label="Answers">
        {q.options.map((o, k) => {
          const state = picked === null ? '' : k === q.answer ? 'correct' : k === picked ? 'wrong' : '';
          return (
            <button key={o} type="button" className={`btn quiz-option ${state}`} style={{ justifyContent: 'center' }} disabled={picked !== null} onClick={() => choose(k)}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="quiz-explain" aria-live="polite">
          <strong className={picked === q.answer ? 'pass' : 'fail'}>{picked === q.answer ? 'Right.' : picked === -1 ? "Time's up." : 'Not this time.'}</strong> {q.explanation}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-primary" onClick={() => (results.length === qs.length ? setPicked(null) : advance())} autoFocus>
              {results.length === qs.length ? 'See score' : 'Next'} <Icon name="arrow" size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
