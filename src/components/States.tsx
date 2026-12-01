import { Link } from '../lib/router';
import { useEditions } from '../lib/editionContext';
import { Icon } from './Icon';

export function Loading({ label = 'Loading the edition…' }: { label?: string }) {
  return (
    <div className="page-narrow" aria-busy="true" style={{ padding: '60px 0' }}>
      <div className="label">{label}</div>
      <div className="progress-bar" style={{ marginTop: 12, maxWidth: 240 }}>
        <span style={{ width: '40%' }} />
      </div>
    </div>
  );
}

export function LoadError({ error }: { error: string }) {
  const { reload } = useEditions();
  return (
    <div className="page-narrow" style={{ padding: '40px 0' }}>
      <h1 style={{ fontSize: 34 }}>The edition couldn't be loaded</h1>
      <p className="muted" style={{ margin: '12px 0 20px' }}>
        There's no network copy and no saved copy on this device yet. Once you open an edition while online, it stays readable offline.
      </p>
      <p className="faint" style={{ fontSize: 14, marginBottom: 20 }}>
        Details: {error}
      </p>
      <div className="row">
        <button className="btn btn-primary" type="button" onClick={reload}>
          <Icon name="reset" size={18} /> Try again
        </button>
        <Link className="btn" to="/gym">
          Play Brain Gym (works offline)
        </Link>
      </div>
    </div>
  );
}

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className="page-narrow" style={{ padding: '40px 0' }}>
      <h1 style={{ fontSize: 34 }}>No such {what}</h1>
      <p className="muted" style={{ margin: '12px 0 20px' }}>
        It may belong to an edition that hasn't been published, or the link is mistyped.
      </p>
      <Link className="btn btn-primary" to="/">
        Back to today's edition
      </Link>
    </div>
  );
}
