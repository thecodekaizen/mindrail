import { useMemo, useState } from 'react';
import { Link } from '../../lib/router';
import { useEditions } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { sectionHref, TYPE_LABEL } from '../../lib/personalize';
import { itemKey } from '../../lib/model';
import { formatLongDate } from '../../lib/dates';
import { topicLabel } from '../../lib/topics';
import type { SectionType } from '../../lib/schema';
import { Icon } from '../../components/Icon';
import { Loading } from '../../components/States';

const TYPES: SectionType[] = ['concept', 'dsa', 'system-design', 'drill', 'scenario', 'cards', 'brief', 'tech-radar', 'game'];

export function LibraryPage() {
  const { index } = useEditions();
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [type, setType] = useState<SectionType | 'all'>('all');
  const [topic, setTopic] = useState('all');
  useDocumentTitle('Library');

  const topics = useMemo(() => [...new Set((index?.index.editions ?? []).flatMap((e) => e.sections.flatMap((s) => s.tags)))].sort(), [index]);
  const editions = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (index?.index.editions ?? [])
      .map((e) => ({
        ...e,
        sections: e.sections.filter(
          (s) =>
            (type === 'all' || s.type === type) &&
            (topic === 'all' || s.tags.includes(topic)) &&
            terms.every((t) => `${s.title} ${e.headline} ${e.theme} ${s.tags.join(' ')}`.toLowerCase().includes(t)),
        ),
      }))
      .filter((e) => e.sections.length > 0);
  }, [index, q, type, topic]);

  if (!index) return <Loading label="Loading the library…" />;

  return (
    <div className="page">
      <span className="kicker">Archive</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>Library</h1>
      <p className="dek" style={{ maxWidth: '60ch' }}>
        Every published edition. Editions you've opened stay readable offline on this device.
      </p>
      {index.source === 'device' && (
        <div className="banner banner-info" style={{ marginTop: 14 }}>
          Offline: showing only the {index.index.editions.length} edition{index.index.editions.length === 1 ? '' : 's'} saved on this device.
        </div>
      )}

      <div className="card" style={{ margin: '20px 0', display: 'grid', gap: 12 }}>
        <div className="field">
          <label className="label" htmlFor="lib-q" style={{ display: 'block', marginBottom: 4 }}>
            Search
          </label>
          <input id="lib-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. hashing, cache, TCP" />
        </div>
        <div className="row" role="group" aria-label="Filter by type" style={{ gap: 6 }}>
          <button type="button" className="chip" aria-pressed={type === 'all'} onClick={() => setType('all')}>
            All types
          </button>
          {TYPES.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => setType(t)}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="field" style={{ maxWidth: 320 }}>
          <label className="label" htmlFor="lib-topic" style={{ display: 'block', marginBottom: 4 }}>
            Topic
          </label>
          <select id="lib-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="all">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {topicLabel(t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {editions.length === 0 ? (
        <div className="empty">{index.index.editions.length === 0 ? 'Editions will appear here as they are published.' : 'Nothing matches those filters.'}</div>
      ) : (
        <div className="stack" style={{ gap: 18 }}>
          {editions.map((e) => (
            <article key={e.date} className="card">
              <div className="masthead-strip" style={{ borderBottomWidth: 1 }}>
                <span>No. {e.editionNumber}</span>
                <span>{formatLongDate(e.date)}</span>
              </div>
              <h2 style={{ fontSize: 26, margin: '12px 0 4px' }}>{e.headline}</h2>
              <p className="faint" style={{ fontSize: 14.5 }}>{e.theme}</p>
              <ul className="list-plain" style={{ marginTop: 8 }}>
                {e.sections.map((s) => (
                  <li key={s.id}>
                    <Link to={sectionHref(e.date, { id: s.id, type: s.type as SectionType, gameId: s.gameId })} className="list-row" style={{ textDecoration: 'none' }}>
                      <span>
                        <span className="faint" style={{ fontSize: 12.5, fontWeight: 600 }}>
                          {TYPE_LABEL[s.type as SectionType] ?? s.type}
                        </span>
                        <br />
                        {s.title}
                      </span>
                      <span className="row" style={{ flexWrap: 'nowrap', gap: 8 }}>
                        {data.bookmarks[itemKey(e.date, s.id)] && <Icon name="bookmark" size={16} fill="currentColor" aria-label="saved" />}
                        {data.progress[itemKey(e.date, s.id)]?.status === 'done' && (
                          <span className="done-tick">
                            <Icon name="check" size={16} />
                          </span>
                        )}
                        <Icon name="arrow" size={18} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
