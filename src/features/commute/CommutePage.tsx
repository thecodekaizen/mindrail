import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { buildCommutePlan, sectionHref, TYPE_LABEL, type CommuteStep } from '../../lib/personalize';
import { itemKey } from '../../lib/model';
import type { Edition, Section } from '../../lib/schema';
import { Blocks } from '../../components/Blocks';
import { Inline, Paragraphs } from '../../components/RichText';
import { Quiz } from '../../components/Quiz';
import { Icon } from '../../components/Icon';
import { LoadError, Loading } from '../../components/States';
import { ChoiceGame } from '../gym/games/ChoiceGame';
import { MemoryGame } from '../gym/games/MemoryGame';
import { binaryRounds, complexityRounds, patternRounds } from '../gym/games/generators';

const STEP_TITLE: Record<CommuteStep['kind'], string> = {
  intro: 'The idea',
  explore: 'See it work',
  challenge: 'Your challenge',
  check: 'Quick recall',
  recap: 'Recap',
};

export function CommutePage() {
  const state = useEdition();
  useDocumentTitle('Commute session');
  if (state.status === 'loading') return <Loading label="Preparing your session…" />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  return <Session edition={state.edition} />;
}

function Session({ edition }: { edition: Edition }) {
  const { data, setCommute, markDone, markStarted } = useStore();
  const { navigate } = useRouter();
  const plan = useMemo(() => buildCommutePlan(edition, data.prefs), [edition, data.prefs]);
  const saved = data.commute?.date === edition.date ? data.commute.step : 0;
  const [step, setStep] = useState(Math.min(saved, plan.length - 1));
  const current = plan[step]!;

  useEffect(() => {
    setCommute({ date: edition.date, step, at: Date.now() });
    window.scrollTo({ top: 0 });
    if (current.kind === 'intro') markStarted(edition.date, current.section);
    // Reaching the recall check means the concept itself has been worked through.
    if (current.kind === 'check' || current.kind === 'recap') {
      const concept = plan.find((p) => p.kind === 'explore');
      if (concept?.kind === 'explore') markDone(edition.date, concept.section);
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = (finished: boolean) => {
    if (finished) setCommute(null);
    navigate('/');
  };

  const minutesLeft = plan.slice(step).reduce((a, s) => a + s.minutes, 0);

  return (
    <div className="commute">
      <div className="spread">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => leave(false)} style={{ marginLeft: -8 }}>
          <Icon name="x" size={16} /> Leave (your place is saved)
        </button>
        <span className="faint" style={{ fontSize: 14 }}>
          ~{minutesLeft} min left
        </span>
      </div>
      <div className="commute-progress" role="progressbar" aria-valuemin={1} aria-valuemax={plan.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${plan.length}`}>
        {plan.map((_, i) => (
          <span key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />
        ))}
      </div>

      <div className="kicker">
        Step {step + 1} of {plan.length} · {STEP_TITLE[current.kind]} · {current.minutes} min
      </div>

      <div className="article-body" style={{ marginTop: 12 }}>
        <StepBody step={current} edition={edition} plan={plan} />
      </div>

      <nav className="commute-nav" aria-label="Session navigation">
        <button type="button" className="btn" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          <Icon name="back" size={18} /> Back
        </button>
        {step < plan.length - 1 ? (
          <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
            Continue <Icon name="arrow" size={18} />
          </button>
        ) : (
          <button type="button" className="btn btn-accent" onClick={() => leave(true)}>
            <Icon name="check" size={18} /> Finish session
          </button>
        )}
      </nav>
      {data.commute && step === plan.length - 1 && (
        <p className="faint" style={{ fontSize: 13, textAlign: 'center' }}>
          Finishing clears your saved place. Everything you completed stays.
        </p>
      )}
    </div>
  );
}

function StepBody({ step, edition, plan }: { step: CommuteStep; edition: Edition; plan: CommuteStep[] }) {
  const { data } = useStore();
  switch (step.kind) {
    case 'intro':
      return (
        <>
          <h1 style={{ fontSize: 'clamp(30px,5vw,42px)' }}>{step.section.title}</h1>
          <p className="dek">{step.section.summary}</p>
          <Blocks blocks={step.blocks} date={edition.date} />
        </>
      );
    case 'explore':
      return (
        <>
          <h2 style={{ fontSize: 28, marginTop: 0 }}>{step.section.title}: hands on</h2>
          <Blocks blocks={step.blocks} date={edition.date} />
        </>
      );
    case 'challenge':
      return <ChallengeStep section={step.section} date={edition.date} />;
    case 'check':
      return (
        <>
          <h2 style={{ fontSize: 28, marginTop: 0 }}>Can you recall it?</h2>
          <p className="muted">Answer from memory first. Retrieval is what makes it stick.</p>
          {step.quizzes.map((q) => (
            <Quiz key={q.id} quiz={q} date={edition.date} />
          ))}
        </>
      );
    case 'recap': {
      const touched = plan.flatMap((p) => ('section' in p ? [p.section] : [])).filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);
      const concept = plan.find((p) => p.kind === 'intro');
      return (
        <>
          <h2 style={{ fontSize: 30, marginTop: 0 }}>Nice ride.</h2>
          {concept?.kind === 'intro' && concept.section.learningObjectives.length > 0 && (
            <div className="objectives">
              <div className="label">You can now</div>
              <ul>
                {concept.section.learningObjectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          )}
          <ul className="list-plain card" style={{ padding: '4px 18px' }}>
            {touched.map((s) => (
              <li key={s.id} className="list-row">
                <span>
                  <span className="faint" style={{ fontSize: 13 }}>{TYPE_LABEL[s.type]}</span>
                  <br />
                  <strong>{s.title}</strong>
                </span>
                {data.progress[itemKey(edition.date, s.id)]?.status === 'done' ? (
                  <span className="done-tick">
                    <Icon name="check" size={16} /> Done
                  </span>
                ) : (
                  <Link to={sectionHref(edition.date, s)} className="btn btn-sm">
                    Finish later
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="callout callout-note">
            <div className="callout-title">For the ride home</div>
            Explain today's concept out loud in two sentences, then open the{' '}
            <Link to={sectionHref(edition.date, edition.sections.find((s) => s.type === 'system-design') ?? edition.sections[0]!)} style={{ color: 'var(--blue)' }}>
              System Design Lab
            </Link>{' '}
            and see where it shows up.
          </div>
          {edition.upNext[0] && (
            <p className="faint">
              Planned next: <strong>{edition.upNext[0].topic}</strong>
            </p>
          )}
        </>
      );
    }
  }
}

function ChallengeStep({ section, date }: { section: Section; date: string }) {
  const { data, recordGame, markDone } = useStore();
  const [hints, setHints] = useState(0);

  if (section.type === 'game') {
    const finish = (score: number, of: number) => {
      recordGame(section.gameId, score, of);
      markDone(date, section);
    };
    return (
      <>
        <h2 style={{ fontSize: 28, marginTop: 0 }}>{section.title}</h2>
        <p className="muted">{section.summary}</p>
        {section.gameId === 'memory-grid' ? (
          <MemoryGame rounds={section.rounds} onFinish={finish} />
        ) : (
          <ChoiceGame make={section.gameId === 'complexity-race' ? complexityRounds : section.gameId === 'binary-sprint' ? binaryRounds : patternRounds} rounds={Math.min(section.rounds, 6)} timed={data.prefs.timedGames} onFinish={finish} />
        )}
      </>
    );
  }

  if (section.type === 'dsa') {
    const p = section.problem;
    return (
      <>
        <h2 style={{ fontSize: 28, marginTop: 0 }}>{section.title}</h2>
        <Paragraphs text={p.statement} />
        <div className="card" style={{ padding: 14, fontFamily: 'var(--mono)', fontSize: 14 }}>
          {p.examples.slice(0, 2).map((ex, i) => (
            <div key={i}>
              {ex.input} → {ex.output}
            </div>
          ))}
        </div>
        <div className="callout callout-insight">
          <div className="callout-title">On a moving train</div>
          No keyboard needed. Work out the approach in your head first: which pattern fits, what you need to remember as you scan, and what the brute force would repeat.
        </div>
        <div className="stack" style={{ gap: 8 }} aria-live="polite">
          {p.hints.slice(0, hints).map((h, i) => (
            <div className="hint" key={i}>
              <strong>Hint {i + 1}.</strong> <Inline text={h} />
            </div>
          ))}
        </div>
        <div className="row">
          {hints < p.hints.length && (
            <button type="button" className="btn" onClick={() => setHints((h) => h + 1)}>
              <Icon name="lightbulb" size={18} /> {hints ? 'Another hint' : 'Show a hint'}
            </button>
          )}
          <Link to={sectionHref(date, section)} className="btn btn-primary">
            Open the full workspace <Icon name="arrow" size={18} />
          </Link>
        </div>
        <p className="faint" style={{ fontSize: 13.5 }}>The workspace has the code editor, tests and visualizer. Your session place is saved if you go there.</p>
      </>
    );
  }

  if (section.type === 'brief' || section.type === 'concept') {
    return (
      <>
        <h2 style={{ fontSize: 28, marginTop: 0 }}>{section.title}</h2>
        <Blocks blocks={section.blocks} date={date} />
      </>
    );
  }

  return (
    <>
      <h2 style={{ fontSize: 28, marginTop: 0 }}>{section.title}</h2>
      <p className="muted">{section.summary}</p>
      <Link to={sectionHref(date, section)} className="btn btn-primary">
        Open <Icon name="arrow" size={18} />
      </Link>
    </>
  );
}
