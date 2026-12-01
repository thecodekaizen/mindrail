import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useDocumentTitle } from '../../lib/hooks';
import { byType, sectionHref } from '../../lib/personalize';
import { TypeArchive } from '../../components/TypeArchive';
import { DoneTick } from '../../components/Cards';
import { LoadError, Loading } from '../../components/States';
import { Icon } from '../../components/Icon';

export function RadarPage() {
  const state = useEdition();
  useDocumentTitle('Tech Radar');
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  const e = state.edition;
  const items = byType(e, 'tech-radar');
  return (
    <div className="page">
      <span className="kicker">Reading list</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>Tech Radar</h1>
      <p className="dek" style={{ maxWidth: '62ch' }}>
        Papers, engineering posts and projects worth your time, each linked to the original source with a short note on why it matters. Items marked <em>Classic</em> are lasting references, not news.
      </p>
      <div className="section-head">
        <h2 className="section-title">In today's edition</h2>
      </div>
      {items.length === 0 && <div className="empty">No radar items in this edition.</div>}
      <div className="grid-auto">
        {items.map((r) => (
          <article key={r.id} className="card story" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="spread">
              <span className="chip">{r.label === 'classic' ? 'Classic' : 'New'}</span>
              <DoneTick date={e.date} id={r.id} />
            </div>
            <h3>{r.title}</h3>
            <p>{r.summary}</p>
            <p className="faint" style={{ fontSize: 13.5, marginTop: 8 }}>
              {r.sources[0]?.publisher}
            </p>
            <div className="story-foot" style={{ marginTop: 'auto', paddingTop: 14 }}>
              <Link to={sectionHref(e.date, r)} className="btn btn-sm">
                Why it matters <Icon name="arrow" size={16} />
              </Link>
              <a href={r.sources[0]!.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
                Source <Icon name="external" size={14} />
              </a>
            </div>
          </article>
        ))}
      </div>
      <TypeArchive type="tech-radar" emptyText="Earlier radar items will collect here as new editions are published." />
    </div>
  );
}
