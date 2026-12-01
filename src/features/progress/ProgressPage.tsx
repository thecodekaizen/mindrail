import { Link } from '../../lib/router';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { TYPE_LABEL } from '../../lib/personalize';
import { formatShortDate, localDay } from '../../lib/dates';
import { topicLabel } from '../../lib/topics';
import { GAMES } from '../gym/catalog';
import { Icon } from '../../components/Icon';
import { computeStats, masteryBand } from './stats';
import type { GameId, SectionType } from '../../lib/schema';

export function ProgressPage() {
  const { data } = useStore();
  useDocumentTitle('My Progress');
  const s = computeStats(data);
  const today = localDay();
  const maxTopic = s.topics[0]?.[1] ?? 0;
  const level = (d: string) => {
    const n = data.activity[d]?.done ?? 0;
    return n === 0 ? '' : n === 1 ? 'l1' : n <= 3 ? 'l2' : 'l3';
  };
  const empty = s.completed === 0 && s.quizzes === 0;

  return (
    <div className="page">
      <span className="kicker">Stored on this device only</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>My Progress</h1>

      <div className="session-bar" style={{ marginTop: 10 }}>
        <span className="session-icon">
          <Icon name="train" size={30} />
        </span>
        <div>
          <h3>{empty ? 'Your record starts with one item' : 'Keep the line moving'}</h3>
          <p>{empty ? 'Finish any article, challenge or game and it shows up here.' : `This week: ${s.thisWeekXp} XP (last week ${s.lastWeekXp}).`}</p>
        </div>
        <Link to="/commute" className="btn btn-accent">
          <Icon name="play" size={18} /> Start a session
        </Link>
      </div>

      <div className="stat-tiles" style={{ margin: '18px 0' }}>
        <div className="stat">
          <div className="label">Learning XP</div>
          <div className="stat-value">{s.xp}</div>
          <div className="stat-note">from finished items and correct answers</div>
        </div>
        <div className="stat">
          <div className="label">Items completed</div>
          <div className="stat-value">{s.completed}</div>
          <div className="stat-note">{s.solved} DSA solved · {s.decisions} design decisions</div>
        </div>
        <div className="stat">
          <div className="label">Days learned</div>
          <div className="stat-value">
            {s.activeDays}
            <span className="faint" style={{ fontSize: 18 }}> / 28</span>
          </div>
          <div className="stat-note">{Math.round((s.activeDays / 28) * 100)}% of the last four weeks</div>
        </div>
        <div className="stat">
          <div className="label">Recall accuracy</div>
          <div className="stat-value">{s.quizzes ? `${Math.round((s.quizCorrect / s.quizzes) * 100)}%` : '–'}</div>
          <div className="stat-note">{s.quizzes ? `${s.quizCorrect} of ${s.quizzes} first answers` : 'fills in as you answer checks'}</div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card" aria-labelledby="h-heat">
          <div className="spread" style={{ marginBottom: 12 }}>
            <h2 id="h-heat" className="section-title" style={{ fontSize: 18, fontFamily: 'var(--sans)' }}>
              Last 4 weeks
            </h2>
            <span className="faint" style={{ fontSize: 13 }}>
              {formatShortDate(s.days28[0]!)} – {formatShortDate(today)}
            </span>
          </div>
          <div className="heat" role="img" aria-label={`Learned on ${s.activeDays} of the last 28 days`}>
            {s.days28.map((d) => (
              <span key={d} className={level(d)} title={`${d}: ${data.activity[d]?.done ?? 0} items`} style={d === today ? { outline: '2px solid var(--ink)', outlineOffset: 1 } : undefined} />
            ))}
          </div>
          <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
            Darker means more items finished that day. An empty square is just a day off.
          </p>

          <h3 style={{ fontSize: 18, fontFamily: 'var(--sans)', margin: '22px 0 10px' }}>By section</h3>
          <div className="bars">
            {(Object.keys(TYPE_LABEL) as SectionType[]).map((t) => (
              <div key={t} className="bar-row">
                <span>{TYPE_LABEL[t]}</span>
                <span className="track">
                  <span style={{ width: `${s.completed ? ((s.byType[t] ?? 0) / s.completed) * 100 : 0}%` }} />
                </span>
                <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{s.byType[t] ?? 0}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card" aria-labelledby="h-topics">
          <h2 id="h-topics" className="section-title" style={{ fontSize: 18, fontFamily: 'var(--sans)', marginBottom: 12 }}>
            Topic mastery
          </h2>
          {s.topics.length === 0 ? (
            <p className="faint">Unassessed. Topics appear here as you complete items tagged with them.</p>
          ) : (
            <div className="bars">
              {s.topics.slice(0, 10).map(([t, xp]) => (
                <div key={t} className="bar-row">
                  <span>{topicLabel(t)}</span>
                  <span className="track">
                    <span style={{ width: `${(xp / maxTopic) * 100}%`, background: 'var(--accent)' }} />
                  </span>
                  <span style={{ textAlign: 'right', fontSize: 12.5 }} title={`${xp} XP`}>
                    {masteryBand(xp)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
            Bands (Introduced → Familiar → Practised → Fluent) reflect how much you've practised a topic here, not a test of expertise.
          </p>
        </section>
      </div>

      <div className="grid-2" style={{ marginTop: 16, alignItems: 'start' }}>
        <section className="card" aria-labelledby="h-ms">
          <h2 id="h-ms" className="section-title" style={{ fontSize: 18, fontFamily: 'var(--sans)', marginBottom: 6 }}>
            Milestones
          </h2>
          <ul className="list-plain">
            {s.milestones.map((m) => (
              <li key={m.id} className="list-row" style={{ minHeight: 44 }}>
                <span style={{ color: m.done ? 'var(--ink)' : 'var(--ink-3)' }}>{m.label}</span>
                {m.done ? (
                  <span className="done-tick">
                    <Icon name="check" size={16} /> Reached
                  </span>
                ) : (
                  <span className="faint" style={{ fontSize: 13 }}>
                    not yet
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="card" aria-labelledby="h-games">
          <h2 id="h-games" className="section-title" style={{ fontSize: 18, fontFamily: 'var(--sans)', marginBottom: 6 }}>
            Brain Gym bests
          </h2>
          <ul className="list-plain">
            {(Object.keys(GAMES) as GameId[]).map((id) => {
              const r = data.games[id];
              return (
                <li key={id} className="list-row" style={{ minHeight: 44 }}>
                  <Link to={`/gym/${id}`} style={{ textDecoration: 'none', fontWeight: 600 }}>
                    {GAMES[id].title}
                  </Link>
                  <span className="faint" style={{ fontSize: 14 }}>
                    {r ? `best ${r.best} · ${r.plays} play${r.plays === 1 ? '' : 's'}` : 'not played'}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
