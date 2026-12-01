import type { GameId } from '../../lib/schema';

export const GAMES: Record<GameId, { title: string; blurb: string; skill: string; defaultRounds: number }> = {
  'complexity-race': { title: 'Complexity Race', blurb: 'Read a snippet, name its Big-O.', skill: 'Algorithmic thinking', defaultRounds: 8 },
  'binary-sprint': { title: 'Binary Sprint', blurb: 'Convert between binary, decimal and hex.', skill: 'Number sense', defaultRounds: 10 },
  'memory-grid': { title: 'Memory Grid', blurb: 'Repeat a growing sequence of tiles.', skill: 'Working memory', defaultRounds: 10 },
  'pattern-lock': { title: 'Pattern Lock', blurb: 'Find the rule, give the next term.', skill: 'Pattern recognition', defaultRounds: 6 },
};
