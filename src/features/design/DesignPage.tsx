import { Link } from '../../lib/router';
import { useEdition } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { byType, sectionHref } from '../../lib/personalize';
import { itemKey } from '../../lib/model';
import { TypeArchive } from '../../components/TypeArchive';
import { LoadError, Loading } from '../../components/States';
import { Icon } from '../../components/Icon';

export function DesignPage() {
  const state = useEdition();
  const { data } = useStore();
  useDocumentTitle('System Design');
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') return <LoadError error={state.error} />;
  const e = state.edition;
  const labs = byType(e, 'system-design');

  return (
    <div className="page">
      <span className="kicker">Lab</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>System Design</h1>
      <p className="dek" style={{ maxWidth: '60ch' }}>
        Build an architecture up in stages, trace requests through it, break components to see what still works, and decide trade-offs yourself before reading the reasoning.
      </p>
      <div className="section-head">
        <h2 className="section-title">In today's edition</h2>
      </div>
      {labs.length === 0 && <div className="empty">No design lab in this edition. Earlier ones are below.</div>}
      {labs.map((l) => {
        const decided = l.lab.decisions.filter((d) => data.decisions[`${itemKey(e.date, l.id)}/${d.id}`]).length;
        return (
          <article key={l.id} className="card">
            <h3 style={{ fontSize: 28, marginBottom: 8 }}>{l.title}</h3>
            <p className="muted">{l.summary}</p>
            <div className="row" style={{ marginTop: 12, gap: 6 }}>
              <span className="chip">{l.lab.nodes.length} components</span>
              <span className="chip">{l.lab.flows.length} request flows</span>
              <span className="chip">{l.lab.failures.length} failure scenarios</span>
              <span className="chip">
                {decided}/{l.lab.decisions.length} decisions made
              </span>
            </div>
            <Link className="btn btn-primary" style={{ marginTop: 16 }} to={sectionHref(e.date, l)}>
              {decided ? 'Continue the lab' : 'Open the lab'} <Icon name="arrow" size={18} />
            </Link>
          </article>
        );
      })}
      <TypeArchive type="system-design" emptyText="Past design labs will collect here as new editions are published." />
    </div>
  );
}
