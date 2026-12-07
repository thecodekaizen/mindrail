import { useMemo } from 'react';
import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { localDay, plural } from '../lib/dates';
import { sectionHref, TYPE_LABEL } from '../lib/personalize';
import { dueForReview } from '../lib/review';
import type { SectionType } from '../lib/schema';

export function ReviewQueue({ maxItems = 3 }: { maxItems?: number }) {
  const { data, recordReview } = useStore();
  const today = localDay();
  const due = useMemo(() => dueForReview(data, today), [data, today]);

  if (due.length === 0) return null;

  const visible = due.slice(0, maxItems);
  const remaining = due.length - visible.length;

  return (
    <section className="card" aria-label="Due for review">
      <div className="spread" style={{ marginBottom: 8 }}>
        <span className="label">Due for review</span>
        <span className="chip chip-accent">{due.length} due</span>
      </div>
      <ul className="list-plain">
        {visible.map((item) => {
          const typeLabel = TYPE_LABEL[item.type as SectionType] ?? item.type;
          const status = item.overdueDays > 0 ? `${plural(item.overdueDays, 'day')} overdue` : 'due today';
          return (
            <li key={item.key} style={{ padding: '10px 0' }}>
              <Link
                to={sectionHref(item.date, { id: item.sectionId, type: item.type as SectionType })}
                style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 600, display: 'block', textDecoration: 'none' }}
              >
                {item.title}
              </Link>
              <div className="faint" style={{ fontSize: 13, marginTop: 2 }}>
                {typeLabel} · {item.intervalDays}d interval · {status}
              </div>
              <div className="row" style={{ marginTop: 8, gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ minHeight: 44 }}
                  onClick={() => recordReview(item.date, item.sectionId, true)}
                >
                  Recalled
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ minHeight: 44 }}
                  onClick={() => recordReview(item.date, item.sectionId, false)}
                >
                  Missed
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {remaining > 0 && (
        <p className="faint" style={{ fontSize: 13, marginTop: 8 }}>
          +{remaining} more waiting in queue.
        </p>
      )}
    </section>
  );
}
