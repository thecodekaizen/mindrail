import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { itemKey } from '../lib/model';
import type { Section } from '../lib/schema';
import { Icon } from './Icon';

/** Complete / bookmark / note controls shared by every learning item. */
export function ItemActions({ date, section, completeLabel = 'Mark as read', canComplete = true, completeHint }: { date: string; section: Section; completeLabel?: string; canComplete?: boolean; completeHint?: string }) {
  const { data, markDone, toggleBookmark, saveNote } = useStore();
  const key = itemKey(date, section.id);
  const done = data.progress[key]?.status === 'done';
  const saved = !!data.bookmarks[key];
  const existing = data.notes[key]?.text ?? '';
  const [noteOpen, setNoteOpen] = useState(!!existing);
  const [text, setText] = useState(existing);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => setText(existing), [existing]);

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="item-actions">
        {done ? (
          <span className="done-tick" role="status">
            <Icon name="check" size={18} /> Completed · +{data.progress[key]?.xp ?? 0} XP
          </span>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!canComplete} onClick={() => markDone(date, section)}>
            <Icon name="check" size={18} /> {completeLabel}
          </button>
        )}
        <button type="button" className="btn" aria-pressed={saved} onClick={() => toggleBookmark(date, section)}>
          <Icon name="bookmark" size={18} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" className="btn" aria-expanded={noteOpen} onClick={() => setNoteOpen((o) => !o)}>
          <Icon name="note" size={18} /> {existing ? 'Edit note' : 'Add note'}
        </button>
        {!canComplete && completeHint && <span className="faint" style={{ fontSize: 14 }}>{completeHint}</span>}
      </div>
      {noteOpen && (
        <form
          className="note-box stack"
          style={{ gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            saveNote(date, section, text);
            setSavedAt(Date.now());
          }}
        >
          <label className="label" htmlFor={`note-${section.id}`}>
            Your note (stays on this device)
          </label>
          <textarea id={`note-${section.id}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="What clicked? What would you explain differently?" />
          <div className="row">
            <button className="btn btn-sm" type="submit">
              Save note
            </button>
            {savedAt && <span className="faint" role="status" style={{ fontSize: 14 }}>Saved.</span>}
          </div>
        </form>
      )}
    </div>
  );
}
