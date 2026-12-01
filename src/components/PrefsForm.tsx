import type { Prefs } from '../lib/model';
import { TOPIC_GROUPS } from '../lib/topics';

const GOALS: { id: Prefs['goal']; label: string; hint: string }[] = [
  { id: 'interviews', label: 'Interview prep', hint: 'DSA and system design first' },
  { id: 'sharp', label: 'Stay sharp', hint: 'Concepts, briefs and radar first' },
  { id: 'fitness', label: 'Mental fitness', hint: 'Games and puzzles first' },
  { id: 'mixed', label: 'A bit of everything', hint: 'Follow the edition as published' },
];

const LEVELS: { id: Prefs['level']; label: string }[] = [
  { id: 'learning', label: 'Still learning the basics' },
  { id: 'working', label: 'Working engineer' },
  { id: 'senior', label: 'Senior / staff' },
];

export function PrefsForm({ value, onChange }: { value: Prefs; onChange(patch: Partial<Prefs>): void }) {
  const toggle = (id: string) => onChange({ interests: value.interests.includes(id) ? value.interests.filter((x) => x !== id) : [...value.interests, id] });

  return (
    <div className="stack" style={{ gap: 22 }}>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ marginBottom: 8 }}>
          What are you here for?
        </legend>
        <div className="grid-2" style={{ gap: 8 }}>
          {GOALS.map((g) => (
            <button key={g.id} type="button" className="quiz-option" aria-pressed={value.goal === g.id} onClick={() => onChange({ goal: g.id })} style={value.goal === g.id ? { borderColor: 'var(--ink)', background: 'var(--blue-soft)' } : undefined}>
              <span>
                <strong>{g.label}</strong>
                <br />
                <span className="faint" style={{ fontSize: 13.5 }}>
                  {g.hint}
                </span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ marginBottom: 8 }}>
          Session length
        </legend>
        <div className="seg">
          {([10, 15, 25] as const).map((m) => (
            <button key={m} type="button" className="chip" aria-pressed={value.minutes === m} onClick={() => onChange({ minutes: m })}>
              {m} minutes
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid-2">
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 8 }}>
            Experience
          </legend>
          <div className="seg">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" className="chip" aria-pressed={value.level === l.id} onClick={() => onChange({ level: l.id })}>
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 8 }}>
            Preferred difficulty
          </legend>
          <div className="seg">
            {(['gentle', 'balanced', 'stretch'] as const).map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={value.difficulty === d} onClick={() => onChange({ difficulty: d })} style={{ textTransform: 'capitalize' }}>
                {d}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ marginBottom: 4 }}>
          Topics you care about <span className="faint" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}>({value.interests.length} selected)</span>
        </legend>
        <p className="faint" style={{ fontSize: 13.5, marginBottom: 10 }}>
          Every edition is the same for everyone. Your picks only decide what's put first, and they never leave this device.
        </p>
        <div className="stack" style={{ gap: 14 }}>
          {TOPIC_GROUPS.map((g) => (
            <div key={g.id}>
              <div style={{ fontWeight: 650, fontSize: 14, marginBottom: 6 }}>{g.label}</div>
              <div className="chip-group">
                {g.topics.map((t) => (
                  <button key={t.id} type="button" className="chip" aria-pressed={value.interests.includes(t.id)} onClick={() => toggle(t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
