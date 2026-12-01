import { Link } from '../../lib/router';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { sectionHref, TYPE_LABEL } from '../../lib/personalize';
import { formatShortDate } from '../../lib/dates';
import { itemKey } from '../../lib/model';
import type { SectionType } from '../../lib/schema';
import { Icon } from '../../components/Icon';

export function SavedPage() {
  const { data, toggleBookmark, saveNote } = useStore();
  useDocumentTitle('Bookmarks & Notes');
  const bookmarks = Object.values(data.bookmarks).sort((a, b) => b.at - a.at);
  const notes = Object.values(data.notes).sort((a, b) => b.at - a.at);

  return (
    <div className="page">
      <span className="kicker">Yours</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>Bookmarks & Notes</h1>
      <div className="grid-2" style={{ alignItems: 'start', marginTop: 18 }}>
        <section aria-labelledby="h-bm">
          <h2 id="h-bm" className="section-title" style={{ marginBottom: 10 }}>
            Saved ({bookmarks.length})
          </h2>
          {bookmarks.length === 0 ? (
            <div className="empty">
              Tap <strong>Save</strong> on any article, challenge or lab and it will be listed here.
            </div>
          ) : (
            <ul className="list-plain card" style={{ padding: '4px 16px' }}>
              {bookmarks.map((b) => (
                <li key={`${b.date}/${b.sectionId}`} className="list-row">
                  <Link to={sectionHref(b.date, { id: b.sectionId, type: b.type as SectionType })} style={{ textDecoration: 'none' }}>
                    <span className="faint" style={{ fontSize: 12.5 }}>
                      {TYPE_LABEL[b.type as SectionType] ?? b.type} · {formatShortDate(b.date)}
                    </span>
                    <br />
                    <strong>{b.title}</strong>
                  </Link>
                  <button type="button" className="btn btn-ghost btn-icon" aria-label={`Remove bookmark: ${b.title}`} onClick={() => toggleBookmark(b.date, { id: b.sectionId, type: b.type as SectionType, title: b.title })}>
                    <Icon name="x" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="h-notes">
          <h2 id="h-notes" className="section-title" style={{ marginBottom: 10 }}>
            Notes ({notes.length})
          </h2>
          {notes.length === 0 ? (
            <div className="empty">Notes you write under any item collect here. Writing one sentence in your own words is one of the best ways to remember.</div>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {notes.map((n) => (
                <article key={`${n.date}/${n.sectionId}`} className="card" style={{ padding: 16 }}>
                  <div className="spread">
                    <Link to={sectionHref(n.date, { id: n.sectionId, type: (data.progress[itemKey(n.date, n.sectionId)]?.type ?? 'brief') as SectionType })} style={{ fontWeight: 700, textDecoration: 'none', fontFamily: 'var(--serif)', fontSize: 17 }}>
                      {n.title}
                    </Link>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => saveNote(n.date, { id: n.sectionId, title: n.title }, '')}>
                      Delete
                    </button>
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap', marginTop: 6, color: 'var(--ink-2)' }}>{n.text}</p>
                  <p className="faint" style={{ fontSize: 12.5, marginTop: 6 }}>
                    {new Date(n.at).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
