import { useEffect, useRef, useState } from 'react';
import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { itemKey, XP_DSA_SOLVED_BONUS, type Attempt } from '../../lib/model';
import type { DsaSection } from '../../lib/schema';
import { Paragraphs, Inline } from '../../components/RichText';
import { CodeBlock, VisualizationView } from '../../components/Blocks';
import { ItemActions } from '../../components/ItemActions';
import { LoadError, Loading, NotFound } from '../../components/States';
import { Icon } from '../../components/Icon';
import { runInWorker, type RunOutcome } from './runCode';

export function ChallengePage({ date, id }: { date: string; id: string }) {
  const state = useEdition(date);
  const section = state.status === 'ready' ? state.edition.sections.find((s): s is DsaSection => s.id === id && s.type === 'dsa') : undefined;
  useDocumentTitle(section?.title ?? 'DSA challenge');

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  if (!section) return <NotFound what="challenge" />;
  return <Challenge date={state.edition.date} section={section} />;
}

function Challenge({ date, section }: { date: string; section: DsaSection }) {
  const { data, saveAttempt, markStarted, markDone } = useStore();
  const key = itemKey(date, section.id);
  const attempt: Attempt = data.attempts[key] ?? { code: section.problem.starterCode, runs: 0, passed: false, hintsShown: 0, solutionRevealed: false, at: 0 };
  const [code, setCode] = useState(attempt.code);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [showViz, setShowViz] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const attemptRef = useRef(attempt);
  attemptRef.current = attempt;
  const p = section.problem;

  useEffect(() => markStarted(date, section), []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (patch: Partial<Attempt>) => saveAttempt(date, section.id, { ...attemptRef.current, code, ...patch, at: Date.now() });

  async function run() {
    setRunning(true);
    const res = await runInWorker({ code, functionName: p.functionName, tests: p.tests });
    setOutcome(res);
    setRunning(false);
    const passed = res.kind === 'results' && res.results.every((r) => r.ok);
    update({ runs: attempt.runs + 1, passed: attempt.passed || passed });
    if (passed) markDone(date, section, XP_DSA_SOLVED_BONUS);
  }

  const passedCount = outcome?.kind === 'results' ? outcome.results.filter((r) => r.ok).length : 0;

  return (
    <div className="page">
      <Link to="/dsa" className="btn btn-ghost btn-sm" style={{ marginBottom: 8, marginLeft: -8 }}>
        <Icon name="back" size={16} /> DSA Practice
      </Link>
      <header className="article-head" style={{ maxWidth: 'var(--measure)' }}>
        <span className="kicker">DSA · Problem of the day</span>
        <h1>{section.title}</h1>
        <div className="row" style={{ gap: 6 }}>
          <span className="chip chip-accent" style={{ textTransform: 'capitalize' }}>
            {section.difficulty}
          </span>
          {p.patterns.map((x) => (
            <span key={x} className="chip">
              {x}
            </span>
          ))}
          <span className="meta">
            <span>
              <Icon name="clock" size={14} /> ~{section.estimatedMinutes} min
            </span>
          </span>
        </div>
      </header>

      <div className="challenge-grid">
        <section className="stack" style={{ gap: 18 }} aria-label="Problem">
          <Paragraphs text={p.statement} />
          <div className="stack" style={{ gap: 10 }}>
            {p.examples.map((ex, i) => (
              <div key={i} className="card" style={{ padding: 14 }}>
                <div className="label">Example {i + 1}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 14, marginTop: 4 }}>
                  <div>Input: {ex.input}</div>
                  <div>Output: {ex.output}</div>
                </div>
                {ex.explanation && (
                  <p className="faint" style={{ fontSize: 14, marginTop: 4 }}>
                    {ex.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div>
            <div className="label">Constraints</div>
            <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              {p.constraints.map((c) => (
                <li key={c}>
                  <Inline text={c} />
                </li>
              ))}
            </ul>
          </div>

          <section aria-label="Hints">
            <div className="spread" style={{ marginBottom: 8 }}>
              <div className="label">
                Hints ({attempt.hintsShown} of {p.hints.length} shown)
              </div>
              {attempt.hintsShown < p.hints.length && (
                <button type="button" className="btn btn-sm" onClick={() => update({ hintsShown: attempt.hintsShown + 1 })}>
                  <Icon name="lightbulb" size={16} /> {attempt.hintsShown === 0 ? 'Show a hint' : 'Next hint'}
                </button>
              )}
            </div>
            <div className="stack" style={{ gap: 8 }} aria-live="polite">
              {attempt.hintsShown === 0 && <p className="faint" style={{ fontSize: 14 }}>Try for a few minutes first. Hints are revealed one at a time.</p>}
              {p.hints.slice(0, attempt.hintsShown).map((h, i) => (
                <div className="hint" key={i}>
                  <strong>Hint {i + 1}.</strong> <Inline text={h} />
                </div>
              ))}
            </div>
          </section>

          {p.visualization && (
            <section aria-label="Visualizer">
              {showViz ? (
                <VisualizationView viz={p.visualization} />
              ) : (
                <div className="card spread">
                  <span>
                    <strong>Algorithm visualizer</strong>
                    <br />
                    <span className="faint" style={{ fontSize: 14 }}>
                      Steps through the optimal approach, so it gives the idea away.
                    </span>
                  </span>
                  <button type="button" className="btn" onClick={() => setShowViz(true)}>
                    Open visualizer
                  </button>
                </div>
              )}
            </section>
          )}
        </section>

        <section className="stack" style={{ gap: 14 }} aria-label="Code playground">
          <div style={{ border: '1px solid var(--rule)', borderRadius: 'var(--r-card)', overflow: 'hidden' }}>
            <div className="code-head" style={{ background: 'var(--code-bg)' }}>
              <span>JavaScript · runs in your browser</span>
              <button type="button" onClick={() => setCode(p.starterCode)}>
                Reset code
              </button>
            </div>
            <label htmlFor="editor" className="sr-only">
              Your solution
            </label>
            <textarea
              id="editor"
              className="editor"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onBlur={() => code !== attempt.code && update({})}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && !e.shiftKey) {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const { selectionStart: s, selectionEnd: en } = el;
                  const next = code.slice(0, s) + '  ' + code.slice(en);
                  setCode(next);
                  requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
                } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  run();
                }
              }}
            />
          </div>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={run} disabled={running}>
              <Icon name="play" size={18} /> {running ? 'Running…' : `Run ${p.tests.length} tests`}
            </button>
            <span className="faint" style={{ fontSize: 13 }}>
              ⌘/Ctrl + Enter · Tab indents · 3 s time limit
            </span>
          </div>

          <div aria-live="polite">
            {outcome && <Results outcome={outcome} section={section} passedCount={passedCount} />}
            {attempt.passed && !outcome && (
              <div className="banner" style={{ background: 'var(--good-soft)', borderColor: 'transparent' }}>
                <Icon name="check" size={18} /> You've solved this before. Your last code is loaded.
              </div>
            )}
          </div>

          <section className="card" aria-label="Solution">
            <div className="spread">
              <div>
                <div className="label">Solution</div>
                <span className="faint" style={{ fontSize: 14 }}>
                  {attempt.runs === 0 ? 'Run your code at least once before peeking.' : `${attempt.runs} run${attempt.runs === 1 ? '' : 's'} so far.`}
                </span>
              </div>
              {!attempt.solutionRevealed &&
                (confirmReveal ? (
                  <div className="row">
                    <button type="button" className="btn btn-sm" onClick={() => setConfirmReveal(false)}>
                      Keep trying
                    </button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => update({ solutionRevealed: true })}>
                      Reveal
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-sm" onClick={() => (attempt.passed ? update({ solutionRevealed: true }) : setConfirmReveal(true))}>
                    Show solution
                  </button>
                ))}
            </div>
            {confirmReveal && !attempt.solutionRevealed && (
              <p className="muted" style={{ marginTop: 10, fontSize: 14.5 }}>
                Sure? You can still use {p.hints.length - attempt.hintsShown} more hint{p.hints.length - attempt.hintsShown === 1 ? '' : 's'}. Reading the solution after a real attempt sticks far better.
              </p>
            )}
            {attempt.solutionRevealed && <Solution section={section} />}
          </section>
        </section>
      </div>

      <div style={{ maxWidth: 'var(--measure)', marginTop: 28 }}>
        <ItemActions date={date} section={section} completeLabel="Mark as studied" />
      </div>
    </div>
  );
}

function Results({ outcome, section, passedCount }: { outcome: RunOutcome; section: DsaSection; passedCount: number }) {
  if (outcome.kind === 'timeout')
    return (
      <div className="banner banner-warn" role="alert">
        Stopped after 3 seconds. Check for an infinite loop (did <code className="inline-code">start</code> or <code className="inline-code">end</code> stop advancing?).
      </div>
    );
  if (outcome.kind === 'unavailable')
    return (
      <div className="banner banner-warn" role="alert">
        This browser can't start a code worker ({outcome.error}).
      </div>
    );
  if (outcome.kind === 'compile-error')
    return (
      <div className="banner banner-warn" role="alert" style={{ fontFamily: 'var(--mono)', fontSize: 13.5 }}>
        {outcome.error}
      </div>
    );
  const tests = section.problem.tests;
  const all = passedCount === tests.length;
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="spread" style={{ padding: '10px 12px', borderBottom: '1px solid var(--rule)', background: all ? 'var(--good-soft)' : 'var(--paper-2)' }}>
        <strong className={all ? 'pass' : ''}>
          {passedCount} / {tests.length} passed{all ? '. Solved!' : ''}
        </strong>
        {all && <span className="faint" style={{ fontSize: 13 }}>+{XP_DSA_SOLVED_BONUS} XP bonus</span>}
      </div>
      {outcome.results.map((r, i) => (
        <div className="test-row" key={i}>
          <span className={r.ok ? 'pass' : 'fail'} aria-label={r.ok ? 'passed' : 'failed'}>
            <Icon name={r.ok ? 'check' : 'x'} size={16} />
          </span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {section.problem.params.map((pName, j) => `${pName}=${JSON.stringify(tests[i]!.args[j])}`).join(', ')}
            {tests[i]!.label && <span className="faint"> · {tests[i]!.label}</span>}
            {!r.ok && (
              <span className="fail" style={{ display: 'block' }}>
                {r.error ? `threw: ${r.error}` : `got ${r.got}, expected ${JSON.stringify(tests[i]!.expected)}`}
              </span>
            )}
          </span>
          <span className="faint">{r.ms < 1 ? '<1' : r.ms.toFixed(0)} ms</span>
        </div>
      ))}
      {outcome.logs.length > 0 && (
        <pre style={{ margin: 0, padding: 12, borderTop: '1px solid var(--rule)', fontSize: 12.5, maxHeight: 160, overflow: 'auto' }}>{outcome.logs.join('\n')}</pre>
      )}
    </div>
  );
}

function Solution({ section }: { section: DsaSection }) {
  const s = section.solution;
  return (
    <div className="stack" style={{ gap: 14, marginTop: 14 }}>
      <Paragraphs text={s.approach} className="" />
      <div className="row">
        <span className="chip chip-blue">Time {s.time}</span>
        <span className="chip chip-blue">Space {s.space}</span>
      </div>
      <CodeBlock code={s.code} language="javascript" />
      <div>
        <div className="label" style={{ marginBottom: 6 }}>
          Other approaches
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Approach</th>
                <th>Time</th>
                <th>Space</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {s.alternatives.map((a) => (
                <tr key={a.name}>
                  <td>{a.name}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{a.time}</td>
                  <td>{a.space}</td>
                  <td>{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <div className="label" style={{ marginBottom: 6 }}>
          Common mistakes
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>
          {s.mistakes.map((m) => (
            <li key={m}>
              <Inline text={m} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
