import { useEffect, useState } from 'react';
import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { itemKey } from '../../lib/model';
import type { SystemDesignSection } from '../../lib/schema';
import { Inline, Paragraphs } from '../../components/RichText';
import { CodeBlock } from '../../components/Blocks';
import { ItemActions } from '../../components/ItemActions';
import { Sources } from '../../components/Sources';
import { LoadError, Loading, NotFound } from '../../components/States';
import { Icon } from '../../components/Icon';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { capacity, formatBytes, formatCount } from './capacity';

export function DesignLabPage({ date, id }: { date: string; id: string }) {
  const state = useEdition(date);
  const section = state.status === 'ready' ? state.edition.sections.find((s): s is SystemDesignSection => s.id === id && s.type === 'system-design') : undefined;
  useDocumentTitle(section?.title ?? 'System Design Lab');
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  if (!section) return <NotFound what="design lab" />;
  return <Lab date={state.edition.date} section={section} />;
}

const PARTS = [
  ['requirements', 'Requirements'],
  ['capacity', 'Capacity'],
  ['architecture', 'Architecture'],
  ['decisions', 'Decisions'],
  ['api', 'API & data'],
  ['tradeoffs', 'Trade-offs'],
] as const;

function Lab({ date, section }: { date: string; section: SystemDesignSection }) {
  const { data, chooseDecision, markStarted } = useStore();
  const lab = section.lab;
  useEffect(() => markStarted(date, section), []); // eslint-disable-line react-hooks/exhaustive-deps
  const decided = lab.decisions.filter((d) => data.decisions[`${itemKey(date, section.id)}/${d.id}`]).length;

  return (
    <div className="page">
      <Link to="/design" className="btn btn-ghost btn-sm" style={{ marginBottom: 8, marginLeft: -8 }}>
        <Icon name="back" size={16} /> System Design
      </Link>
      <header className="article-head">
        <span className="kicker">System Design Lab</span>
        <h1>{section.title}</h1>
        <p className="dek" style={{ maxWidth: '64ch' }}>
          {section.summary}
        </p>
        <nav className="row" aria-label="Lab sections" style={{ marginTop: 14, gap: 6 }}>
          {PARTS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="chip" style={{ textDecoration: 'none', minHeight: 36 }}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <div className="stack" style={{ gap: 36 }}>
        <section id="requirements" aria-labelledby="h-req" style={{ scrollMarginTop: 70 }}>
          <h2 id="h-req" className="section-title" style={{ marginBottom: 12 }}>
            The brief
          </h2>
          <Paragraphs text={lab.prompt} />
          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="card">
              <div className="label">Functional</div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 4 }}>
                {lab.functional.map((x) => (
                  <li key={x}>
                    <Inline text={x} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="card">
              <div className="label">Non-functional</div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 4 }}>
                {lab.nonFunctional.map((x) => (
                  <li key={x}>
                    <Inline text={x} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <CapacityCalculator lab={lab} />

        <section id="architecture" aria-labelledby="h-arch" style={{ scrollMarginTop: 70 }}>
          <h2 id="h-arch" className="section-title" style={{ marginBottom: 12 }}>
            Architecture
          </h2>
          <ArchitectureDiagram lab={lab} />
        </section>

        {lab.decisions.length > 0 && (
          <section id="decisions" aria-labelledby="h-dec" style={{ scrollMarginTop: 70 }}>
            <div className="spread" style={{ marginBottom: 12 }}>
              <h2 id="h-dec" className="section-title">
                Your design decisions
              </h2>
              <span className="faint" style={{ fontSize: 14 }}>
                {decided} of {lab.decisions.length} made
              </span>
            </div>
            <div className="stack" style={{ gap: 14 }}>
              {lab.decisions.map((d) => {
                const chosen = data.decisions[`${itemKey(date, section.id)}/${d.id}`];
                return (
                  <div key={d.id} className="quiz">
                    <p className="quiz-q" style={{ marginTop: 0 }}>
                      <Inline text={d.question} />
                    </p>
                    <div className="quiz-options">
                      {d.options.map((o, i) => {
                        const isChosen = chosen?.choice === i;
                        return (
                          <div key={o.label}>
                            <button type="button" className={`quiz-option ${isChosen ? `chosen ${o.verdict === 'weak' ? 'wrong' : o.verdict === 'strong' ? 'correct' : ''}` : ''}`} aria-pressed={isChosen} onClick={() => chooseDecision(date, section.id, d.id, i)} style={{ width: '100%' }}>
                              <span style={{ flex: 1 }}>
                                <Inline text={o.label} />
                              </span>
                              {chosen && (
                                <span className={`verdict-${o.verdict}`} style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                  {o.verdict}
                                </span>
                              )}
                            </button>
                            {chosen && (
                              <p className="muted" style={{ fontSize: 14.5, padding: '6px 4px 2px 14px', fontWeight: isChosen ? 500 : 400 }}>
                                <Inline text={o.feedback} />
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section id="api" aria-labelledby="h-api" style={{ scrollMarginTop: 70 }}>
          <h2 id="h-api" className="section-title" style={{ marginBottom: 12 }}>
            API and data model
          </h2>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="stack" style={{ gap: 10 }}>
              {lab.api.map((a) => (
                <div key={a.method + a.path} className="card" style={{ padding: 14 }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 14 }}>
                    <span className="chip chip-blue" style={{ fontFamily: 'var(--mono)', marginRight: 8 }}>
                      {a.method}
                    </span>
                    {a.path}
                  </div>
                  <p className="muted" style={{ fontSize: 14.5, marginTop: 6 }}>
                    <Inline text={a.description} />
                  </p>
                  {a.example && (
                    <div style={{ marginTop: 8 }}>
                      <CodeBlock code={a.example} language="http" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="stack" style={{ gap: 12 }}>
              {lab.dataModel.map((t) => (
                <div key={t.name}>
                  <div className="table-wrap">
                    <table>
                      <caption style={{ textAlign: 'left', padding: '10px 14px', fontWeight: 700, fontFamily: 'var(--mono)' }}>{t.name}</caption>
                      <thead>
                        <tr>
                          <th>Field</th>
                          <th>Type</th>
                          <th>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {t.fields.map((f) => (
                          <tr key={f.name}>
                            <td style={{ fontFamily: 'var(--mono)', fontSize: 13.5 }}>{f.name}</td>
                            <td style={{ fontFamily: 'var(--mono)', fontSize: 13.5 }}>{f.type}</td>
                            <td className="muted">{f.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="caption">
                    <Inline text={t.note} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="tradeoffs" aria-labelledby="h-trade" style={{ scrollMarginTop: 70 }}>
          <h2 id="h-trade" className="section-title" style={{ marginBottom: 12 }}>
            Trade-offs, bottlenecks and interview notes
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Choice</th>
                  <th>You gain</th>
                  <th>You pay</th>
                </tr>
              </thead>
              <tbody>
                {lab.tradeoffs.map((t) => (
                  <tr key={t.choice}>
                    <td style={{ fontWeight: 650 }}>{t.choice}</td>
                    <td>{t.pro}</td>
                    <td>{t.con}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="card">
              <div className="label">Bottlenecks to name</div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 6 }}>
                {lab.bottlenecks.map((b) => (
                  <li key={b}>
                    <Inline text={b} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="card">
              <div className="label">In the interview</div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 6 }}>
                {lab.interviewPoints.map((b) => (
                  <li key={b}>
                    <Inline text={b} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div style={{ maxWidth: 'var(--measure)' }}>
          <ItemActions date={date} section={section} completeLabel="Mark lab complete" />
          <Sources sources={section.sources} />
        </div>
      </div>
    </div>
  );
}

function CapacityCalculator({ lab }: { lab: SystemDesignSection['lab'] }) {
  const [a, setA] = useState(lab.capacity);
  const c = capacity(a);
  const field = (key: keyof typeof a, label: string, step: number) => (
    <div className="field">
      <label htmlFor={`cap-${key}`}>{label}</label>
      <input id={`cap-${key}`} type="number" inputMode="decimal" min={0} step={step} value={a[key] as number} onChange={(e) => setA({ ...a, [key]: Math.max(0, Number(e.target.value) || 0) })} />
    </div>
  );
  return (
    <section id="capacity" aria-labelledby="h-cap" style={{ scrollMarginTop: 70 }}>
      <div className="spread" style={{ marginBottom: 12 }}>
        <h2 id="h-cap" className="section-title">
          Back-of-the-envelope capacity
        </h2>
        <button type="button" className="btn btn-sm" onClick={() => setA(lab.capacity)}>
          Reset assumptions
        </button>
      </div>
      <div className="card">
        <div className="label" style={{ marginBottom: 8 }}>
          Assumptions (change any of them)
        </div>
        <div className="calc">
          {field('writesPerDay', 'New records per day', 1_000_000)}
          {field('readWriteRatio', 'Reads per write', 10)}
          {field('bytesPerRecord', 'Bytes per record', 50)}
          {field('retentionYears', 'Retention (years)', 1)}
          {field('peakFactor', 'Peak ÷ average', 0.5)}
        </div>
        <hr className="rule" style={{ margin: '16px 0' }} />
        <div className="stat-tiles" aria-live="polite">
          <div className="stat">
            <div className="label">Writes / s</div>
            <div className="stat-value">{formatCount(c.writeQps)}</div>
            <div className="stat-note">peak ≈ {formatCount(c.writeQpsPeak)}</div>
          </div>
          <div className="stat">
            <div className="label">Reads / s</div>
            <div className="stat-value">{formatCount(c.readQps)}</div>
            <div className="stat-note">peak ≈ {formatCount(c.readQpsPeak)}</div>
          </div>
          <div className="stat">
            <div className="label">Records kept</div>
            <div className="stat-value">{formatCount(c.records)}</div>
            <div className="stat-note">over {a.retentionYears} years</div>
          </div>
          <div className="stat">
            <div className="label">Storage</div>
            <div className="stat-value">{formatBytes(c.bytes)}</div>
            <div className="stat-note">before replication</div>
          </div>
        </div>
        <p className="faint" style={{ fontSize: 14, marginTop: 14 }}>
          <Inline text={lab.capacity.note} />
        </p>
      </div>
    </section>
  );
}
