import { useEffect } from 'react';
import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { TYPE_LABEL, sectionHref } from '../../lib/personalize';
import { formatLongDate } from '../../lib/dates';
import { topicLabel } from '../../lib/topics';
import type { ArticleSection, RadarSection, Section } from '../../lib/schema';
import { Blocks } from '../../components/Blocks';
import { Sources } from '../../components/Sources';
import { ItemActions } from '../../components/ItemActions';
import { LoadError, Loading, NotFound } from '../../components/States';
import { Icon } from '../../components/Icon';

export function ReaderPage({ date, id }: { date: string; id: string }) {
  const state = useEdition(date);
  const { markStarted } = useStore();
  const section = state.status === 'ready' ? state.edition.sections.find((s) => s.id === id) : undefined;
  useDocumentTitle(section?.title ?? '');

  useEffect(() => {
    if (state.status === 'ready' && section) markStarted(state.edition.date, section);
  }, [state.status, section]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  if (!section) return <NotFound what="article" />;
  const e = state.edition;

  if (section.type !== 'concept' && section.type !== 'brief' && section.type !== 'tech-radar') {
    return (
      <div className="page-narrow">
        <Link className="btn" to={sectionHref(e.date, section)}>
          Open {TYPE_LABEL[section.type]}
        </Link>
      </div>
    );
  }

  const others = e.sections.filter((s) => s.id !== section.id && (s.type === 'brief' || s.type === 'concept' || s.type === 'tech-radar'));
  const idx = e.sections.indexOf(section);
  const nextUp = e.sections.slice(idx + 1).concat(e.sections.slice(0, idx)).find((s) => s.id !== section.id) as Section | undefined;

  return (
    <div className="page">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 8, marginLeft: -8 }}>
        <Icon name="back" size={16} /> Edition No. {e.editionNumber}
      </Link>
      <article className="article" style={{ margin: '0 auto' }}>
        <header className="article-head">
          <span className="kicker">{section.type === 'tech-radar' ? `Tech Radar · ${section.label === 'classic' ? 'Classic reading' : 'New'}` : (section.kicker ?? TYPE_LABEL[section.type])}</span>
          <h1>{section.title}</h1>
          <p className="dek">{section.summary}</p>
          <div className="meta" style={{ marginTop: 14 }}>
            <span>
              <Icon name="clock" size={14} /> {section.estimatedMinutes} min
            </span>
            {section.difficulty && <span style={{ textTransform: 'capitalize' }}>{section.difficulty}</span>}
            <span>{formatLongDate(e.date)}</span>
          </div>
          <div className="row" style={{ marginTop: 12, gap: 6 }}>
            {section.tags.map((t) => (
              <span key={t} className="chip">
                {topicLabel(t)}
              </span>
            ))}
          </div>
        </header>

        <div className="article-body">
          {section.learningObjectives.length > 0 && (
            <div className="objectives">
              <div className="label">You'll be able to</div>
              <ul>
                {section.learningObjectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          )}
          {section.type === 'tech-radar' ? <RadarBody section={section} /> : <Blocks blocks={(section as ArticleSection).blocks} date={e.date} />}
          <ItemActions date={e.date} section={section} />
          <Sources sources={section.sources} />
        </div>

        {nextUp && (
          <nav className="card" style={{ marginTop: 28 }} aria-label="Next in this edition">
            <div className="label">Next in this edition</div>
            <Link to={sectionHref(e.date, nextUp)} className="spread" style={{ textDecoration: 'none', marginTop: 6 }}>
              <span>
                <span className="faint" style={{ fontSize: 13.5 }}>{TYPE_LABEL[nextUp.type]}</span>
                <br />
                <strong style={{ fontFamily: 'var(--serif)', fontSize: 20 }}>{nextUp.title}</strong>
              </span>
              <Icon name="arrow" />
            </Link>
          </nav>
        )}
        {others.length > 0 && (
          <p className="faint" style={{ marginTop: 16, fontSize: 14 }}>
            Also in this edition:{' '}
            {others.map((o, i) => (
              <span key={o.id}>
                {i > 0 && ' · '}
                <Link to={sectionHref(e.date, o)} style={{ color: 'var(--blue)' }}>
                  {o.title}
                </Link>
              </span>
            ))}
          </p>
        )}
      </article>
    </div>
  );
}

function RadarBody({ section }: { section: RadarSection }) {
  return (
    <>
      {section.label === 'classic' && (
        <div className="banner banner-info" style={{ marginBottom: 0 }}>
          <span>This is an enduring reference chosen for today's theme, not breaking news.</span>
        </div>
      )}
      <div>
        <h2 style={{ fontSize: 22, marginTop: 0 }}>Why it matters</h2>
        <p className="prose" style={{ marginTop: 8 }}>
          {section.whyItMatters}
        </p>
      </div>
      <div>
        <h2 style={{ fontSize: 22, marginTop: 0 }}>Technical takeaways</h2>
        <ul className="prose" style={{ paddingLeft: 22, display: 'grid', gap: 6, marginTop: 8 }}>
          {section.takeaways.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      {section.relatedConcepts.length > 0 && (
        <div className="row" style={{ gap: 6 }}>
          <span className="label">Related</span>
          {section.relatedConcepts.map((c) => (
            <span key={c} className="chip chip-blue">
              {c}
            </span>
          ))}
        </div>
      )}
      <a className="btn btn-primary" href={section.sources[0]!.url} target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>
        Read the original <Icon name="external" size={16} />
      </a>
    </>
  );
}
