import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { byType, sectionHref } from '../../lib/personalize';
import { itemKey } from '../../lib/model';
import { TypeArchive } from '../../components/TypeArchive';
import { LoadError, Loading } from '../../components/States';
import { Icon } from '../../components/Icon';

export function DsaPage() {
  const state = useEdition();
  const { data } = useStore();
  useDocumentTitle('DSA Practice');
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  const e = state.edition;
  const items = byType(e, 'dsa');
  const solved = Object.entries(data.attempts).filter(([, a]) => a.passed).length;
  const attempted = Object.keys(data.attempts).length;

  return (
    <div className="page">
      <span className="kicker">Practice</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>DSA Practice</h1>
      <p className="dek" style={{ maxWidth: '60ch' }}>
        One carefully chosen problem per edition, with progressive hints, real tests in your browser and a step-through visualizer.
      </p>

      <div className="stat-tiles" style={{ margin: '22px 0' }}>
        <div className="stat">
          <div className="label">Solved</div>
          <div className="stat-value">{solved}</div>
          <div className="stat-note">all tests passing</div>
        </div>
        <div className="stat">
          <div className="label">Attempted</div>
          <div className="stat-value">{attempted}</div>
          <div className="stat-note">ran or edited code</div>
        </div>
        <div className="stat">
          <div className="label">Solve rate</div>
          <div className="stat-value">{attempted ? `${Math.round((solved / attempted) * 100)}%` : '–'}</div>
          <div className="stat-note">{attempted ? 'solved ÷ attempted' : 'fills in as you practise'}</div>
        </div>
        <div className="stat">
          <div className="label">Hints used</div>
          <div className="stat-value">{Object.values(data.attempts).reduce((a, x) => a + x.hintsShown, 0)}</div>
          <div className="stat-note">using hints is fine</div>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">Today's problem</h2>
      </div>
      {items.length === 0 ? (
        <div className="empty">This edition has no DSA problem. Earlier ones are below.</div>
      ) : (
        items.map((d) => {
          const a = data.attempts[itemKey(e.date, d.id)];
          return (
            <article key={d.id} className="card">
              <div className="spread">
                <div className="row" style={{ gap: 6 }}>
                  <span className="chip chip-accent" style={{ textTransform: 'capitalize' }}>
                    {d.difficulty}
                  </span>
                  {d.problem.patterns.map((p) => (
                    <span key={p} className="chip">
                      {p}
                    </span>
                  ))}
                </div>
                {a?.passed && (
                  <span className="done-tick">
                    <Icon name="check" size={16} /> Solved
                  </span>
                )}
              </div>
              <h3 style={{ fontSize: 28, margin: '12px 0 8px' }}>{d.title}</h3>
              <p className="muted">{d.summary}</p>
              <div className="row" style={{ marginTop: 16 }}>
                <Link className="btn btn-primary" to={sectionHref(e.date, d)}>
                  {a ? 'Continue' : 'Solve now'} <Icon name="arrow" size={18} />
                </Link>
                <span className="faint" style={{ fontSize: 14 }}>
                  {d.problem.tests.length} tests · {d.problem.hints.length} hints · ~{d.estimatedMinutes} min
                </span>
              </div>
            </article>
          );
        })
      )}
      <TypeArchive type="dsa" emptyText="Past problems will collect here as new editions are published." />
    </div>
  );
}
