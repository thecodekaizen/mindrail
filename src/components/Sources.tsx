import type { Source } from '../lib/schema';
import { formatShortDate } from '../lib/dates';
import { Icon } from './Icon';

export function Sources({ sources, title = 'Sources and further reading' }: { sources: Source[]; title?: string }) {
  if (!sources.length) return null;
  return (
    <aside className="sources" aria-label={title}>
      <div className="label">{title}</div>
      <ol>
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title} <Icon name="external" size={13} />
            </a>
            <div className="meta">
              {s.publisher && <span>{s.publisher}</span>}
              <span>{s.publishedAt ? formatShortDate(s.publishedAt) : 'Publication date not verified'}</span>
            </div>
          </li>
        ))}
      </ol>
      <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
        Explanations here are original. Follow the links for the primary material. Opening them needs a connection.
      </p>
    </aside>
  );
}
