import { useEffect, useMemo, useState } from 'react';
import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { TYPE_LABEL, sectionHref } from '../../lib/personalize';
import { formatLongDate, localDay } from '../../lib/dates';
import { itemKey, partKey } from '../../lib/model';
import { dueForReview } from '../../lib/review';
import { patternLabel } from '../../lib/patterns';
import type { CardsSection, DrillSection, PracticeDomain, ScenarioSection, Section } from '../../lib/schema';
import { Inline, Paragraphs } from '../../components/RichText';
import { ItemActions } from '../../components/ItemActions';
import { Sources } from '../../components/Sources';
import { LoadError, Loading, NotFound } from '../../components/States';
import { Icon } from '../../components/Icon';

export const DOMAIN_LABEL: Record<PracticeDomain, string> = {
  'dsa-patterns': 'DSA patterns',
  'system-design': 'System design',
  'machine-coding': 'Machine coding',
  networking: 'Networking',
  'cs-fundamentals': 'CS fundamentals',
  'applied-ai': 'Applied AI',
  'ai-infrastructure': 'AI infrastructure',
  debugging: 'Debugging',
  'fde-customer': 'Customer scenario',
  behavioral: 'Behavioural',
};

/** A practice item counts as recalled in review when at least this share of it was right. */
const REVIEW_PASS = 0.7;

type Practice = DrillSection | ScenarioSection | CardsSection;

export function PracticePage({ date, id }: { date: string; id: string }) {
  const state = useEdition(date);
  const { markStarted } = useStore();
  const section = state.status === 'ready' ? state.edition.sections.find((s) => s.id === id) : undefined;
  useDocumentTitle(section?.title ?? '');

  useEffect(() => {
    if (state.status === 'ready' && section) markStarted(state.edition.date, section);
  }, [state.status, section]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  if (!section) return <NotFound what="practice set" />;
  const e = state.edition;

  if (section.type !== 'drill' && section.type !== 'scenario' && section.type !== 'cards') {
    return (
      <div className="page-narrow">
        <Link className="btn" to={sectionHref(e.date, section)}>
          Open {TYPE_LABEL[section.type]}
        </Link>
      </div>
    );
  }

  const idx = e.sections.indexOf(section);
  const nextUp = e.sections.slice(idx + 1).concat(e.sections.slice(0, idx)).find((s) => s.id !== section.id) as Section | undefined;

  return (
    <div className="page">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 8, marginLeft: -8 }}>
        <Icon name="back" size={16} /> Edition No. {e.editionNumber}
      </Link>
      <article className="article" style={{ margin: '0 auto' }}>
        <header className="article-head">
          <span className="kicker">
            {TYPE_LABEL[section.type]}
            {section.type !== 'cards' && ` · ${DOMAIN_LABEL[section.domain]}`}
          </span>
          <h1>{section.title}</h1>
          <p className="dek">{section.summary}</p>
          <div className="meta" style={{ marginTop: 14 }}>
            <span>
              <Icon name="clock" size={14} /> {section.estimatedMinutes} min
            </span>
            {section.difficulty && <span style={{ textTransform: 'capitalize' }}>{section.difficulty}</span>}
            <span>{formatLongDate(e.date)}</span>
          </div>
        </header>
        <div className="article-body">
          {section.type === 'drill' && <DrillRunner date={e.date} section={section} />}
          {section.type === 'scenario' && <ScenarioRunner date={e.date} section={section} />}
          {section.type === 'cards' && <CardsRunner date={e.date} section={section} />}
          <ItemActions date={e.date} section={section} />
          <Sources sources={section.sources} />
        </div>
        {nextUp && (
          <nav className="card" style={{ marginTop: 28 }} aria-label="Next in this edition">
            <div className="label">Next in this edition</div>
            <Link to={sectionHref(e.date, nextUp)} className="spread" style={{ textDecoration: 'none', marginTop: 6 }}>
              <span>
                <span className="faint" style={{ fontSize: 13.5 }}>{TYPE_LABEL[nextUp.type]}</span>
                <br />
                <strong style={{ fontFamily: 'var(--serif)', fontSize: 20 }}>{nextUp.title}</strong>
              </span>
              <Icon name="arrow" />
            </Link>
          </nav>
        )}
      </article>
    </div>
  );
}

/**
 * The first pass is recorded (first answer counts, as with quizzes). "Practise again" runs an
 * unrecorded pass; finishing any pass while the item is due records the spaced-review result.
 */
function useRound(date: string, section: Practice) {
  const { data, answerQuiz, markDone, recordReview } = useStore();
  const [again, setAgain] = useState(false);
  const [local, setLocal] = useState<Record<string, number>>({});
  const [reviewed, setReviewed] = useState(false);
  const stored = (partId: string) => data.quiz[itemKey(date, partKey(section.id, partId))]?.choice;
  const choiceOf = (partId: string) => (again ? local[partId] : stored(partId));

  const choose = (partId: string, choice: number, correct: boolean) => {
    if (again) setLocal((l) => (partId in l ? l : { ...l, [partId]: choice }));
    else answerQuiz(date, partKey(section.id, partId), choice, correct);
  };

  const finish = (score: number) => {
    if (!again) markDone(date, section);
    const due = dueForReview(data, localDay()).some((d) => d.key === itemKey(date, section.id));
    if (due && !reviewed) {
      recordReview(date, section.id, score >= REVIEW_PASS);
      setReviewed(true);
    }
  };

  const restart = () => {
    setLocal({});
    setAgain(true);
  };

  return { again, choiceOf, choose, finish, restart };
}

// ---------- drill ----------

function DrillRunner({ date, section }: { date: string; section: DrillSection }) {
  const { again, choiceOf, choose, finish, restart } = useRound(date, section);
  const items = section.items;
  const firstOpen = items.findIndex((it) => choiceOf(it.id) === undefined);
  const [pos, setPos] = useState(firstOpen === -1 ? items.length : firstOpen);
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [secs, setSecs] = useState<Record<string, number>>({});
  const done = pos >= items.length;
  const right = items.filter((it) => choiceOf(it.id) === it.answer).length;

  useEffect(() => {
    if (done) finish(right / items.length);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number) => {
    const it = items[pos]!;
    if (choiceOf(it.id) !== undefined) return;
    setSecs((s) => ({ ...s, [it.id]: Math.max(1, Math.round((Date.now() - shownAt) / 1000)) }));
    choose(it.id, i, i === it.answer);
  };
  const next = () => {
    setPos((p) => p + 1);
    setShownAt(Date.now());
  };

  if (done) {
    const misses = items.filter((it) => choiceOf(it.id) !== it.answer);
    return (
      <section className="practice-summary" aria-live="polite">
        <div className="label">{again ? 'Practice round' : 'Round complete'}</div>
        <p className="practice-score">
          {right} of {items.length} recognised
        </p>
        <div className="score-dots" role="img" aria-label={`${right} of ${items.length} right`}>
          {items.map((it) => (
            <span key={it.id} className={choiceOf(it.id) === it.answer ? 'on' : ''} />
          ))}
        </div>
        {misses.length > 0 ? (
          <>
            <h2 style={{ fontSize: 20, marginTop: 20 }}>Cues to remember</h2>
            <ul className="cue-list">
              {misses.map((it) => (
                <li key={it.id}>
                  <strong>{patternLabel(it.pattern)}</strong>: <Inline text={it.signal} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">Every pattern spotted. It comes back for review in a day, then 3, 7 and 21.</p>
        )}
        <div className="row" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              restart();
              setPos(0);
              setSecs({});
              setShownAt(Date.now());
            }}
          >
            <Icon name="reset" size={16} /> Practise again
          </button>
        </div>
      </section>
    );
  }

  const it = items[pos]!;
  const chosen = choiceOf(it.id);
  const letters = 'ABCDE';
  return (
    <>
      {pos === 0 && chosen === undefined && <Paragraphs text={section.instructions} className="prose" />}
      <section className="drill" aria-labelledby={`d-${it.id}`}>
        <div className="spread">
          <span className="label">
            {pos + 1} of {items.length}
            {again && ' · practice round'}
          </span>
          <span className="faint" style={{ fontSize: 13 }}>
            {right} right so far
          </span>
        </div>
        <p className="drill-prompt" id={`d-${it.id}`}>
          <Inline text={it.prompt} />
        </p>
        <div className="quiz-options" role="group" aria-label="Which pattern?">
          {it.options.map((opt, i) => {
            const st = chosen === undefined ? '' : i === it.answer ? 'correct' : i === chosen ? 'wrong' : '';
            return (
              <button key={i} type="button" className={`quiz-option ${st}`} disabled={chosen !== undefined} aria-pressed={chosen === i} onClick={() => pick(i)}>
                <span className="letter" aria-hidden="true">
                  {st === 'correct' ? <Icon name="check" size={14} /> : st === 'wrong' ? <Icon name="x" size={14} /> : letters[i]}
                </span>
                <span>
                  <Inline text={opt} />
                </span>
              </button>
            );
          })}
        </div>
        {chosen !== undefined && (
          <div className="quiz-explain" aria-live="polite">
            <p style={{ margin: 0 }}>
              <strong className={chosen === it.answer ? 'pass' : 'fail'}>{chosen === it.answer ? 'Spotted.' : 'Not this time.'}</strong>{' '}
              {secs[it.id] !== undefined && <span className="faint">({secs[it.id]} s)</span>}
            </p>
            <p className="cue">
              <span className="label">The cue</span> <Inline text={it.signal} />
            </p>
            {it.trap && (
              <p className="cue">
                <span className="label">The trap</span> <Inline text={it.trap} />
              </p>
            )}
            <Paragraphs text={it.explanation} className="" />
            <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} onClick={next}>
              {pos + 1 === items.length ? 'See the round' : 'Next'} <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
      </section>
    </>
  );
}

// ---------- scenario ----------

const VERDICT_LABEL = { best: 'Best next move', reasonable: 'Reasonable', premature: 'Too early', wrong: 'Wrong turn' } as const;

function ScenarioRunner({ date, section }: { date: string; section: ScenarioSection }) {
  const { again, choiceOf, choose, finish, restart } = useRound(date, section);
  const steps = section.steps;
  const answered = steps.filter((st) => choiceOf(st.id) !== undefined).length;
  const visible = steps.slice(0, Math.min(steps.length, answered + 1));
  const done = answered === steps.length;
  const best = steps.filter((st) => st.options[choiceOf(st.id) ?? -1]?.verdict === 'best').length;

  useEffect(() => {
    if (done) finish(best / steps.length);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="scenario-setup">
        {section.role && <div className="label">{section.role}</div>}
        <Paragraphs text={section.setup} className="prose" />
      </div>
      <ol className="scenario-steps">
        {visible.map((st, n) => {
          const chosen = choiceOf(st.id);
          return (
            <li key={st.id} className="scenario-step">
              <div className="label">
                Step {n + 1} of {steps.length}
              </div>
              <div className="evidence">
                <Paragraphs text={st.situation} className="" />
              </div>
              <p className="drill-prompt">
                <Inline text={st.question} />
              </p>
              <div className="quiz-options" role="group" aria-label={`Step ${n + 1} options`}>
                {st.options.map((o, i) => {
                  const show = chosen !== undefined && (i === chosen || o.verdict === 'best');
                  return (
                    <button key={i} type="button" className={`quiz-option ${show ? `verdict-${o.verdict}` : ''}`} disabled={chosen !== undefined} aria-pressed={chosen === i} onClick={() => choose(st.id, i, o.verdict === 'best')}>
                      <span>
                        <Inline text={o.label} />
                        {show && (
                          <span className="verdict-note">
                            <strong>{VERDICT_LABEL[o.verdict]}.</strong> <Inline text={o.feedback} />
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              {chosen !== undefined && (
                <p className="cue">
                  <span className="label">Principle</span> <Inline text={st.principle} />
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {done && (
        <section className="practice-summary" aria-live="polite">
          <div className="label">{again ? 'Practice round' : 'Debrief'}</div>
          <p className="practice-score">
            {best} of {steps.length} best moves
          </p>
          <h2 style={{ fontSize: 20, marginTop: 16 }}>The reasoning chain</h2>
          <ol className="chain">
            {section.debrief.chain.map((c) => (
              <li key={c}>
                <Inline text={c} />
              </li>
            ))}
          </ol>
          <h2 style={{ fontSize: 20, marginTop: 16 }}>Saying it in the interview</h2>
          <Paragraphs text={section.debrief.strongAnswer} className="prose" />
          {section.debrief.pitfalls.length > 0 && (
            <>
              <h2 style={{ fontSize: 20, marginTop: 16 }}>Common pitfalls</h2>
              <ul className="cue-list">
                {section.debrief.pitfalls.map((p) => (
                  <li key={p}>
                    <Inline text={p} />
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" className="btn" style={{ marginTop: 16 }} onClick={restart}>
            <Icon name="reset" size={16} /> Walk through again
          </button>
        </section>
      )}
    </>
  );
}

// ---------- cards ----------

function CardsRunner({ date, section }: { date: string; section: CardsSection }) {
  const { again, choiceOf, choose, finish, restart } = useRound(date, section);
  const [queue, setQueue] = useState(() => section.cards.filter((c) => choiceOf(c.id) === undefined).map((c) => c.id));
  const [flipped, setFlipped] = useState(false);
  const cards = useMemo(() => new Map(section.cards.map((c) => [c.id, c])), [section.cards]);
  const done = queue.length === 0;
  const gotFirst = section.cards.filter((c) => choiceOf(c.id) === 1).length;

  useEffect(() => {
    if (done) finish(gotFirst / section.cards.length);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const grade = (got: boolean) => {
    const cid = queue[0]!;
    choose(cid, got ? 1 : 0, got);
    // A missed card comes back at the end of this sitting; only the first try is scored.
    setQueue((q) => (got ? q.slice(1) : [...q.slice(1), cid]));
    setFlipped(false);
  };

  if (done) {
    return (
      <section className="practice-summary" aria-live="polite">
        <div className="label">{again ? 'Practice round' : 'Deck complete'}</div>
        <p className="practice-score">
          {gotFirst} of {section.cards.length} on the first try
        </p>
        <button
          type="button"
          className="btn"
          style={{ marginTop: 12 }}
          onClick={() => {
            restart();
            setQueue(section.cards.map((c) => c.id));
            setFlipped(false);
          }}
        >
          <Icon name="reset" size={16} /> Go through again
        </button>
      </section>
    );
  }

  const card = cards.get(queue[0]!)!;
  return (
    <section className="flashcard" aria-live="polite">
      <div className="spread">
        <span className="label">
          {card.kind} · {queue.length} left
        </span>
      </div>
      <p className="flashcard-front">
        <Inline text={card.front} />
      </p>
      {flipped ? (
        <>
          <div className="flashcard-back">
            <Paragraphs text={card.back} className="" />
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => grade(true)}>
              <Icon name="check" size={16} /> Knew it
            </button>
            <button type="button" className="btn" onClick={() => grade(false)}>
              Not yet
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>
          Show the answer
        </button>
      )}
    </section>
  );
}
