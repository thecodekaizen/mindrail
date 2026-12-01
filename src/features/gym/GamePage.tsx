import { Link } from '../../lib/router';
import { useEditions } from '../../lib/editionContext';
import { useStore } from '../../lib/store';
import { useDocumentTitle } from '../../lib/hooks';
import { GameIdSchema } from '../../lib/schema';
import { Icon } from '../../components/Icon';
import { NotFound } from '../../components/States';
import { GAMES } from './catalog';
import { ChoiceGame } from './games/ChoiceGame';
import { MemoryGame } from './games/MemoryGame';
import { binaryRounds, complexityRounds, patternRounds } from './games/generators';

export function GamePage({ gameId }: { gameId: string }) {
  const parsed = GameIdSchema.safeParse(gameId);
  const { data, recordGame, markDone } = useStore();
  const { latest } = useEditions();
  useDocumentTitle(parsed.success ? GAMES[parsed.data].title : 'Game');
  if (!parsed.success) return <NotFound what="game" />;
  const id = parsed.data;
  const g = GAMES[id];
  const edition = latest.status === 'ready' ? latest.loaded.edition : null;
  const section = edition?.sections.find((s) => s.type === 'game' && s.gameId === id);
  const rounds = section?.type === 'game' ? section.rounds : g.defaultRounds;
  const rec = data.games[id];

  const finish = (score: number, of: number) => {
    recordGame(id, score, of);
    // Finishing a round of today's featured game completes that edition item.
    if (edition && section) markDone(edition.date, section);
  };

  return (
    <div className="page-narrow">
      <Link to="/gym" className="btn btn-ghost btn-sm" style={{ marginBottom: 8, marginLeft: -8 }}>
        <Icon name="back" size={16} /> Brain Gym
      </Link>
      <div className="spread" style={{ marginBottom: 16 }}>
        <div>
          <span className="kicker">{g.skill}</span>
          <h1 style={{ fontSize: 36, margin: '4px 0' }}>{g.title}</h1>
          <p className="muted">{section?.summary ?? g.blurb}</p>
        </div>
        {rec && (
          <div className="stat" style={{ minWidth: 120 }}>
            <div className="label">Best</div>
            <div className="stat-value">{rec.best}</div>
            <div className="stat-note">{rec.plays} play{rec.plays === 1 ? '' : 's'}</div>
          </div>
        )}
      </div>
      {id === 'memory-grid' ? (
        <MemoryGame rounds={rounds} onFinish={finish} />
      ) : (
        <ChoiceGame key={id} make={id === 'complexity-race' ? complexityRounds : id === 'binary-sprint' ? binaryRounds : patternRounds} rounds={rounds} timed={data.prefs.timedGames} onFinish={finish} mono={id !== 'pattern-lock'} />
      )}
    </div>
  );
}
