import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { itemKey, type LocalData } from '../lib/model';
import { matchedTopics, sectionHref, TYPE_LABEL } from '../lib/personalize';
import type { Edition, Section } from '../lib/schema';
import { topicLabel } from '../lib/topics';
import { addDays, localDay } from '../lib/dates';
import { Icon } from './Icon';

export function DoneTick({ date, id }: { date: string; id: string }) {
  const { data } = useStore();
  return data.progress[itemKey(date, id)]?.status === 'done' ? (
    <span className="done-tick">
      <Icon name="check" size={16} /> Done
    </span>
  ) : null;
}

export function ForYou({ section }: { section: Section }) {
  const { data } = useStore();
  const m = matchedTopics(section, data.prefs);
  if (!m.length) return null;
  return <span className="for-you">For you: {m.slice(0, 2).map(topicLabel).join(', ')}</span>;
}

export function MetaLine({ section, showType = false }: { section: Section; showType?: boolean }) {
  return (
    <div className="meta">
      {showType && <span>{TYPE_LABEL[section.type]}</span>}
      <span>
        <Icon name="clock" size={14} /> {section.estimatedMinutes} min
      </span>
      {section.difficulty && <span style={{ textTransform: 'capitalize' }}>{section.difficulty}</span>}
    </div>
  );
}

export function StoryCard({ date, section, cta = 'Read' }: { date: string; section: Section; cta?: string }) {
  // Inside a titled group ("Engineering briefs") the card only needs the specific desk: "Networking".
  const full = section.type === 'brief' || section.type === 'concept' ? (section.kicker ?? TYPE_LABEL[section.type]) : TYPE_LABEL[section.type];
  const kicker = full.includes('·') ? full.split('·').pop()!.trim() : full;
  return (
    <article className="card story" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="spread">
        <span className="kicker">{kicker}</span>
        <DoneTick date={date} id={section.id} />
      </div>
      <h3>
        <Link to={sectionHref(date, section)} style={{ textDecoration: 'none' }}>
          {section.title}
        </Link>
      </h3>
      <p>{section.summary}</p>
      <div style={{ marginTop: 10 }}>
        <ForYou section={section} />
      </div>
      <div className="story-foot" style={{ marginTop: 'auto', paddingTop: 16 }}>
        <MetaLine section={section} />
        <Link to={sectionHref(date, section)} className="btn btn-sm" aria-label={`${cta}: ${section.title}`}>
          {cta} <Icon name="arrow" size={16} />
        </Link>
      </div>
    </article>
  );
}

export function editionProgress(edition: Edition, data: LocalData) {
  const total = edition.sections.length;
  const done = edition.sections.filter((s) => data.progress[itemKey(edition.date, s.id)]?.status === 'done').length;
  return { total, done };
}

/** Last 7 days: a filled square for a day with any completed learning, an empty one otherwise. */
export function WeekGrid() {
  const { data } = useStore();
  const today = localDay();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const active = days.filter((d) => (data.activity[d]?.done ?? 0) > 0).length;
  const labelOf = (d: string) => {
    const [y, m, dd] = d.split('-').map(Number) as [number, number, number];
    return new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: 'narrow' });
  };
  return (
    <div>
      <div className="spread" style={{ marginBottom: 10 }}>
        <span className="label">Last 7 days</span>
        <span style={{ fontWeight: 650, fontSize: 14 }}>
          {active} of 7 days
        </span>
      </div>
      <div className="week" role="img" aria-label={`Learned on ${active} of the last 7 days`}>
        {days.map((d) => (
          <div key={d}>
            <div className={`week-cell ${(data.activity[d]?.done ?? 0) > 0 ? 'on' : ''} ${d === today ? 'today' : ''}`} />
            {labelOf(d)}
          </div>
        ))}
      </div>
      <p className="faint" style={{ fontSize: 13, marginTop: 10 }}>
        A day counts when you finish any item. Missing a day just leaves a square empty.
      </p>
    </div>
  );
}
