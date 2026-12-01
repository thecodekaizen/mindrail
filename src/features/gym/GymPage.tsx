import { Link } from '../../lib/router';
import { useEditions } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { GAME_IDS } from '../../lib/schema';
import { Icon } from '../../components/Icon';
import { GAMES } from './catalog';

export function GymPage() {
  const { data } = useStore();
  const { latest } = useEditions();
  useDocumentTitle('Brain Gym');
  const featured = new Set(latest.status === 'ready' ? latest.loaded.edition.sections.flatMap((s) => (s.type === 'game' ? [s.gameId] : [])) : []);

  return (
    <div className="page">
      <span className="kicker">Brain Gym</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 10px' }}>Short games for a sharper mind</h1>
      <p className="dek" style={{ maxWidth: '60ch' }}>
        Two or three minutes each, a new random set every time, and they all work offline. Timers are off unless you turn them on in Settings.
      </p>
      <div className="grid-2" style={{ marginTop: 24 }}>
        {GAME_IDS.map((id) => {
          const g = GAMES[id];
          const rec = data.games[id];
          const last = rec?.history[rec.history.length - 1];
          return (
            <article key={id} className="card story" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="spread">
                <span className="kicker">{g.skill}</span>
                {featured.has(id) && <span className="chip chip-accent">In today's edition</span>}
              </div>
              <h3>{g.title}</h3>
              <p>{g.blurb}</p>
              <div className="story-foot" style={{ marginTop: 'auto', paddingTop: 16 }}>
                <span className="faint" style={{ fontSize: 13.5 }}>
                  {rec ? `${rec.plays} play${rec.plays === 1 ? '' : 's'} · best ${rec.best}${last ? ` · last ${last.score}/${last.of}` : ''}` : 'Not played yet'}
                </span>
                <Link to={`/gym/${id}`} className="btn btn-primary btn-sm" style={{ minHeight: 44 }}>
                  Play <Icon name="arrow" size={16} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
