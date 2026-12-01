import { useMemo, useState } from 'react';
import { useRouter } from '../lib/router';
import { useEditions } from '../lib/editionContext';
import { TYPE_LABEL, sectionHref } from '../lib/personalize';
import { NAV } from './Layout';

interface Item {
  label: string;
  hint: string;
  to: string;
}

export function CommandPalette({ onClose }: { onClose(): void }) {
  const { navigate } = useRouter();
  const { latest, index } = useEditions();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [{ label: 'Start Commute Mode', hint: 'Session', to: '/commute' }, ...NAV.map((n) => ({ label: n.label, hint: 'Page', to: n.to }))];
    const seen = new Set<string>();
    const add = (date: string, s: { id: string; type: string; title: string; gameId?: string }) => {
      const to = sectionHref(date, s as never);
      if (seen.has(to)) return;
      seen.add(to);
      out.push({ label: s.title, hint: `${TYPE_LABEL[s.type as keyof typeof TYPE_LABEL] ?? s.type} · ${date}`, to });
    };
    if (latest.status === 'ready') latest.loaded.edition.sections.forEach((s) => add(latest.loaded.edition.date, s));
    index?.index.editions.forEach((e) => e.sections.forEach((s) => add(e.date, s)));
    return out;
  }, [latest, index]);

  const filtered = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((i) => terms.every((t) => `${i.label} ${i.hint}`.toLowerCase().includes(t))).slice(0, 30);
  }, [items, q]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Jump to" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          placeholder="Jump to a page, lesson or game…"
          aria-label="Search"
          aria-controls="palette-list"
          aria-activedescendant={filtered[sel] ? `pal-${sel}` : undefined}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(filtered.length - 1, s + 1)));
            else if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
            else if (e.key === 'Enter') go(filtered[sel]);
          }}
        />
        <ul id="palette-list" role="listbox">
          {filtered.length === 0 && <li className="faint" style={{ padding: 12 }}>Nothing matches.</li>}
          {filtered.map((item, i) => (
            <li key={item.to} role="presentation">
              <button id={`pal-${i}`} role="option" aria-selected={i === sel} type="button" onMouseEnter={() => setSel(i)} onClick={() => go(item)}>
                <span>{item.label}</span>
                <span className="faint" style={{ fontSize: 13 }}>
                  {item.hint}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
