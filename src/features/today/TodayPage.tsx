import { useMemo } from 'react';
import { Link } from '../../lib/router';
import { useEdition, useEditions } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { byType, rankSections, sectionHref, buildCommutePlan } from '../../lib/personalize';
import { formatLongDate, localDay } from '../../lib/dates';
import { topicLabel } from '../../lib/topics';
import { Icon } from '../../components/Icon';
import { MastheadArt, Swash } from '../../components/MastheadArt';
import { DoneTick, ForYou, MetaLine, StoryCard, WeekGrid, editionProgress } from '../../components/Cards';
import { ReviewQueue } from '../../components/ReviewQueue';
import { LoadError, Loading } from '../../components/States';
import { Paragraphs } from '../../components/RichText';

function greeting(name: string) {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}.` : `${part}.`;
}

export function TodayPage() {
  const state = useEdition();
  const { latest } = useEditions();
  const { data, setPrefs } = useStore();
  useDocumentTitle('');

  const ranked = useMemo(() => {
    if (state.status !== 'ready') return null;
    const e = state.edition;
    return {
      concept: byType(e, 'concept')[0],
      dsa: byType(e, 'dsa')[0],
      design: byType(e, 'system-design')[0],
      briefs: rankSections(byType(e, 'brief'), data.prefs),
      radar: rankSections(byType(e, 'tech-radar'), data.prefs),
      games: rankSections(byType(e, 'game'), data.prefs),
      practice: e.sections.filter((s) => s.type === 'drill' || s.type === 'scenario' || s.type === 'cards'),
      plan: buildCommutePlan(e, data.prefs),
    };
  }, [state, data.prefs]);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  const e = state.edition;
  const r = ranked!;
  const today = localDay();
  const isToday = e.date === today;
  const { done, total } = editionProgress(e, data);
  const resume = data.commute?.date === e.date && data.commute.step > 0 ? data.commute : null;
  const planMinutes = r.plan.reduce((a, s) => a + s.minutes, 0);
  const problem = latest.status === 'ready' ? latest.loaded.problem : undefined;
  const matchedTracks = e.tracks.filter((t) => data.prefs.interests.includes(t));

  return (
    <div className="page">
      {state.source === 'device' && (
        <div className="banner banner-info" role="status">
          <Icon name="offline" size={18} />
          <span>
            Showing the copy saved on this device
            {problem ? ' because the network copy could not be loaded' : ''}.
          </span>
        </div>
      )}

      <div className="masthead-strip">
        <span>Vol. I · No. {e.editionNumber}</span>
        <span className="hide-sm">The daily technical learning newspaper</span>
        <span>Read · Solve · Build</span>
      </div>

      <header className="masthead">
        <div>
          {/* Only today's file is "today's edition"; an older one is labelled with its date. */}
          <h1>{isToday ? "Today's Edition" : 'Latest edition'}</h1>
          <Swash />
          <p className="dek" style={{ marginTop: 14 }}>
            {greeting(data.prefs.name)} {isToday ? `${formatLongDate(e.date)}.` : `Published ${formatLongDate(e.date)}. Today's edition isn't out yet.`}
          </p>
        </div>
        <MastheadArt className="masthead-art" />
      </header>

      {/* On phones the commute card moves above the dek so "where do I start" is on the first screen. */}
      <div className="lead">
        <section className="headline-block" aria-labelledby="headline">
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="chip chip-accent">{e.theme}</span>
            <span className="meta">
              <span>
                <Icon name="clock" size={14} /> About {e.sections.reduce((a, s) => a + s.estimatedMinutes, 0)} min in total
              </span>
            </span>
          </div>
          <h2 id="headline">{e.headline}</h2>
        </section>
        <p className="dek lead-dek">{e.dek}</p>

        <section className="session-bar" aria-label="Commute session">
          <span className="session-icon">
            <Icon name="train" size={34} />
          </span>
          <div>
            <h3>{resume ? 'Pick up where you left off' : 'Your commute session'}</h3>
            <p>
              {resume
                ? `Step ${resume.step + 1} of ${r.plan.length}. Your place is saved on this device.`
                : `${r.plan.length} steps: concept, interactive, challenge, recall, recap. About ${planMinutes} minutes.`}
            </p>
            {!resume && (
              <div className="session-length" role="group" aria-label="Session length">
                {([10, 15, 25] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={data.prefs.minutes === m} onClick={() => setPrefs({ minutes: m })}>
                    {m === 10 ? 'Quick 10' : m === 25 ? 'Deep 25' : '15'} min
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link to="/commute" className="btn btn-accent">
            <Icon name="play" size={18} /> {resume ? 'Resume session' : 'Start commute'}
          </Link>
        </section>
      </div>

      {matchedTracks.length > 0 && (
        <div className="row" style={{ margin: '14px 0 0', fontSize: 14 }}>
          <span className="label">Your focus today</span>
          {matchedTracks.map((t) => (
            <span className="chip chip-blue" key={t}>
              {topicLabel(t)}
            </span>
          ))}
          <Link to="/settings" style={{ fontSize: 14, color: 'var(--blue)', fontWeight: 600 }}>
            Edit
          </Link>
        </div>
      )}

      <div className="edition-layout" style={{ marginTop: 26 }}>
        <div style={{ minWidth: 0 }}>
          {r.practice.length > 0 && (
            <>
              <div className="section-head" style={{ marginTop: 0 }}>
                <h2 className="section-title">Interview reps</h2>
              </div>
              <div className="grid-3">
                {r.practice.map((s) => (
                  <StoryCard key={s.id} date={e.date} section={s} cta="Start" />
                ))}
              </div>
            </>
          )}

          {r.concept && (
            <article className="card" aria-labelledby="feature-title" style={r.practice.length > 0 ? { marginTop: 28 } : undefined}>
              <div className="feature">
                <div>
                  <div className="spread">
                    <span className="kicker">{r.concept.kicker ?? 'Concept of the Day'}</span>
                    <DoneTick date={e.date} id={r.concept.id} />
                  </div>
                  <h3 id="feature-title">{r.concept.title}</h3>
                  <p className="muted" style={{ fontSize: 16.5 }}>
                    {r.concept.summary}
                  </p>
                  <div className="row" style={{ marginTop: 18 }}>
                    <Link to={sectionHref(e.date, r.concept)} className="btn btn-primary">
                      Read and explore <Icon name="arrow" size={18} />
                    </Link>
                    <MetaLine section={r.concept} />
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <ForYou section={r.concept} />
                  </div>
                </div>
                {r.concept.blocks.some((b) => b.type === 'visualization' && b.viz.kind === 'hash-ring') ? <RingSketch /> : <ObjectivesArt items={r.concept.learningObjectives} />}
              </div>
            </article>
          )}

          <div className="grid-2" style={{ marginTop: 16 }}>
            {r.dsa && (
              <article className="card story" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="spread">
                  <span className="kicker">DSA · Problem of the day</span>
                  <DoneTick date={e.date} id={r.dsa.id} />
                </div>
                <h3>{r.dsa.title}</h3>
                <p>{r.dsa.summary}</p>
                <div className="row" style={{ marginTop: 10, gap: 6 }}>
                  {r.dsa.problem.patterns.map((p) => (
                    <span className="chip" key={p}>
                      {p}
                    </span>
                  ))}
                </div>
                <div className="story-foot" style={{ marginTop: 'auto', paddingTop: 16 }}>
                  <MetaLine section={r.dsa} />
                  <Link to={sectionHref(e.date, r.dsa)} className="btn btn-primary btn-sm" style={{ minHeight: 44 }}>
                    Solve now <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </article>
            )}
            {r.design && (
              <article className="card story" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="spread">
                  <span className="kicker">System Design Lab</span>
                  <DoneTick date={e.date} id={r.design.id} />
                </div>
                <h3>{r.design.title}</h3>
                <p>{r.design.summary}</p>
                <div className="story-foot" style={{ marginTop: 'auto', paddingTop: 16 }}>
                  <MetaLine section={r.design} />
                  <Link to={sectionHref(e.date, r.design)} className="btn btn-primary btn-sm" style={{ minHeight: 44 }}>
                    Explore design <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </article>
            )}
          </div>

          {r.briefs.length > 0 && (
            <>
              <div className="section-head">
                <h2 className="section-title">Engineering briefs</h2>
              </div>
              <div className="grid-3">
                {r.briefs.map((b) => (
                  <StoryCard key={b.id} date={e.date} section={b} />
                ))}
              </div>
            </>
          )}

          {r.radar.length > 0 && (
            <>
              <div className="section-head">
                <h2 className="section-title">Tech radar</h2>
                <Link to="/radar">All radar items →</Link>
              </div>
              <ul className="list-plain card" style={{ padding: '4px 18px' }}>
                {r.radar.map((item) => (
                  <li key={item.id}>
                    <Link to={sectionHref(e.date, item)} className="list-row" style={{ textDecoration: 'none' }}>
                      <span>
                        <span className="chip" style={{ marginRight: 8 }}>
                          {item.label === 'classic' ? 'Classic' : 'New'}
                        </span>
                        <strong style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>{item.title}</strong>
                        <span className="faint" style={{ display: 'block', fontSize: 14, marginTop: 2 }}>
                          {item.sources[0]?.publisher}
                        </span>
                      </span>
                      <Icon name="arrow" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          {r.games.length > 0 && (
            <>
              <div className="section-head">
                <h2 className="section-title">Brain gym</h2>
                <Link to="/gym">All games →</Link>
              </div>
              <div className="grid-auto">
                {r.games.map((g) => (
                  <StoryCard key={g.id} date={e.date} section={g} cta="Play" />
                ))}
              </div>
            </>
          )}

          {e.upNext.length > 0 && (
            <section className="card" style={{ marginTop: 28 }} aria-labelledby="upnext">
              <div className="up-next">
                <h2 id="upnext" className="section-title" style={{ fontSize: 18 }}>
                  Coming up next
                </h2>
                <span className="chip">Planned, not yet published</span>
              </div>
              <ul className="list-plain" style={{ marginTop: 8 }}>
                {e.upNext.map((u) => (
                  <li key={u.topic} className="list-row" style={{ minHeight: 44 }}>
                    <span>
                      <strong>{u.when}:</strong> {u.topic}
                    </span>
                    <span className="faint" style={{ fontSize: 13 }}>
                      {topicLabel(u.track)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="aside" aria-label="Your progress">
          <div className="card">
            <div className="label">This edition</div>
            <div className="stat-value" style={{ margin: '6px 0 8px' }}>
              {done} <span className="faint" style={{ fontSize: 18 }}>of {total} done</span>
            </div>
            <div className="progress-bar" role="img" aria-label={`${done} of ${total} items completed`}>
              <span style={{ width: `${(done / total) * 100}%` }} />
            </div>
            <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
              No need to finish everything. Pick what's useful.
            </p>
          </div>
          <div className="card">
            <WeekGrid />
            <Link to="/progress" className="btn btn-sm" style={{ marginTop: 12, width: '100%' }}>
              See my progress
            </Link>
          </div>
          <ReviewQueue />
          {e.editorNote && (
            <div className="card">
              <div className="label" style={{ marginBottom: 6 }}>
                From the editor
              </div>
              <Paragraphs text={e.editorNote} className="muted" />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Static illustration for the feature card; the real interactive ring lives in the article. */
function RingSketch() {
  const pts = [0.08, 0.31, 0.55, 0.79];
  const keys = [0.02, 0.15, 0.22, 0.4, 0.47, 0.62, 0.7, 0.88, 0.95];
  const pos = (p: number, r: number) => ({ x: 110 + r * Math.cos(p * 2 * Math.PI - Math.PI / 2), y: 100 + r * Math.sin(p * 2 * Math.PI - Math.PI / 2) });
  return (
    <svg viewBox="0 0 220 200" style={{ width: '100%', maxWidth: 300, justifySelf: 'center' }} aria-hidden="true">
      <circle cx="110" cy="100" r="70" fill="none" stroke="var(--rule-strong)" strokeWidth="2" />
      {keys.map((k) => {
        const p = pos(k, 52);
        return <circle key={k} cx={p.x} cy={p.y} r="4" fill="var(--accent)" />;
      })}
      {pts.map((p, i) => {
        const c = pos(p, 70);
        return (
          <g key={p}>
            <rect x={c.x - 13} y={c.y - 10} width="26" height="20" rx="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
            <text x={c.x} y={c.y + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">
              S{i + 1}
            </text>
          </g>
        );
      })}
      <text x="110" y="104" textAnchor="middle" fontSize="13" fontFamily="var(--serif)" fontWeight="700" fill="var(--ink)">
        Hash ring
      </text>
    </svg>
  );
}

function ObjectivesArt({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="objectives">
      <div className="label">You'll be able to</div>
      <ul>
        {items.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
    </div>
  );
}
