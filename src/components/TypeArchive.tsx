import { Link } from '../lib/router';
import { useEditions } from '../lib/editionContext';
import { useStore } from '../lib/store';
import { itemKey } from '../lib/model';
import { sectionHref } from '../lib/personalize';
import { formatShortDate } from '../lib/dates';
import type { SectionType } from '../lib/schema';
import { Icon } from './Icon';

/** Every item of one type across all published editions, newest first. */
export function TypeArchive({ type, emptyText }: { type: SectionType; emptyText: string }) {
  const { index, latest } = useEditions();
  const { data } = useStore();
  const latestDate = latest.status === 'ready' ? latest.loaded.edition.date : null;
  const rows = (index?.index.editions ?? [])
    .filter((e) => e.date !== latestDate)
    .flatMap((e) => e.sections.filter((s) => s.type === type).map((s) => ({ ...s, date: e.date, editionNumber: e.editionNumber })));

  return (
    <section aria-labelledby={`archive-${type}`}>
      <div className="section-head">
        <h2 className="section-title" id={`archive-${type}`}>
          From earlier editions
        </h2>
        {index?.source === 'device' && <span className="faint" style={{ fontSize: 13 }}>Offline: showing editions saved on this device</span>}
      </div>
      {rows.length === 0 ? (
        <div className="empty">{emptyText}</div>
      ) : (
        <ul className="list-plain card" style={{ padding: '4px 18px' }}>
          {rows.map((r) => (
            <li key={`${r.date}/${r.id}`}>
              <Link to={sectionHref(r.date, { id: r.id, type: r.type as SectionType })} className="list-row" style={{ textDecoration: 'none' }}>
                <span>
                  <strong>{r.title}</strong>
                  <span className="faint" style={{ display: 'block', fontSize: 13.5 }}>
                    No. {r.editionNumber} · {formatShortDate(r.date)}
                  </span>
                </span>
                <span className="row" style={{ flexWrap: 'nowrap' }}>
                  {data.progress[itemKey(r.date, r.id)]?.status === 'done' && (
                    <span className="done-tick">
                      <Icon name="check" size={16} />
                      <span className="sr-only">done</span>
                    </span>
                  )}
                  <Icon name="arrow" size={18} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
