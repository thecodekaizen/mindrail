/** Execution trace of the last-seen-index sliding window, one frame per decision. */

export interface WindowFrame {
  start: number;
  end: number; // -1 before the loop starts
  best: number;
  bestRange: [number, number] | null;
  last: Record<string, number>;
  /** index of the earlier copy of s[end] that forced a jump, if any */
  dupAt: number | null;
  action: 'init' | 'extend' | 'jump' | 'stale' | 'done';
  note: string;
}

export function traceLongestUnique(s: string): WindowFrame[] {
  const frames: WindowFrame[] = [];
  const last: Record<string, number> = {};
  let start = 0;
  let best = 0;
  let bestRange: [number, number] | null = null;
  frames.push({ start: 0, end: -1, best: 0, bestRange: null, last: {}, dupAt: null, action: 'init', note: 'start = 0, best = 0, and the last-seen map is empty.' });

  for (let end = 0; end < s.length; end++) {
    const ch = s[end]!;
    const seen = last[ch];
    let action: WindowFrame['action'] = 'extend';
    let dupAt: number | null = null;
    let note: string;
    if (seen !== undefined && seen >= start) {
      action = 'jump';
      dupAt = seen;
      note = `'${ch}' was last seen at ${seen}, inside the window [${start}, ${end - 1}]. Move start to ${seen + 1}.`;
      start = seen + 1;
    } else if (seen !== undefined) {
      action = 'stale';
      note = `'${ch}' was last seen at ${seen}, but that's before start (${start}), so it's not in the window. Keep start.`;
    } else {
      note = `'${ch}' hasn't been seen before. Extend the window.`;
    }
    last[ch] = end;
    const len = end - start + 1;
    if (len > best) {
      best = len;
      bestRange = [start, end];
      note += ` New best: ${len}.`;
    }
    frames.push({ start, end, best, bestRange, last: { ...last }, dupAt, action, note });
  }
  frames.push({ start, end: s.length - 1, best, bestRange, last: { ...last }, dupAt: null, action: 'done', note: s.length ? `Done. The longest repeat-free window has length ${best}${bestRange ? `: "${s.slice(bestRange[0], bestRange[1] + 1)}"` : ''}.` : 'Empty input: the answer is 0.' });
  return frames;
}
