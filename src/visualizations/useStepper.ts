import { useCallback, useEffect, useState } from 'react';

/** Play/pause/step over a fixed number of frames. Respects reduced motion by not auto-playing. */
export function useStepper(total: number, baseMs = 900) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    setIndex((i) => Math.min(i, Math.max(0, total - 1)));
  }, [total]);

  useEffect(() => {
    if (!playing) return;
    if (index >= total - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex((i) => i + 1), baseMs / speed);
    return () => clearTimeout(t);
  }, [playing, index, total, speed, baseMs]);

  const next = useCallback(() => setIndex((i) => Math.min(total - 1, i + 1)), [total]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);
  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && index >= total - 1) setIndex(0);
      return !p;
    });
  }, [index, total]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') (e.preventDefault(), setPlaying(false), next());
      else if (e.key === 'ArrowLeft') (e.preventDefault(), setPlaying(false), prev());
    },
    [next, prev],
  );

  return { index, setIndex, playing, setPlaying, toggle, next, prev, reset, speed, setSpeed, onKeyDown, atEnd: index >= total - 1 };
}

export type Stepper = ReturnType<typeof useStepper>;
