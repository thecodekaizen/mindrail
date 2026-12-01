import { useState } from 'react';
import { DEFAULT_PREFS, type Prefs } from '../lib/model';
import { useStore } from '../lib/store';
import { PrefsForm } from './PrefsForm';

export function Onboarding() {
  const { data, setPrefs } = useStore();
  const [draft, setDraft] = useState<Prefs>(data.prefs);

  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ob-title">
        <div className="kicker">Welcome aboard</div>
        <h2 id="ob-title" style={{ margin: '6px 0 8px' }}>
          A new technical edition, every day.
        </h2>
        <p className="muted" style={{ marginBottom: 22 }}>
          Thirty seconds to tune it, or skip and start reading. No account. Your choices and progress stay in this browser.
        </p>
        <div className="field" style={{ marginBottom: 20 }}>
          <label className="label" htmlFor="ob-name" style={{ display: 'block', marginBottom: 6 }}>
            What should we call you? (optional)
          </label>
          <input id="ob-name" value={draft.name} maxLength={40} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="First name" autoComplete="given-name" />
        </div>
        <PrefsForm value={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
        <div className="spread" style={{ marginTop: 26, position: 'sticky', bottom: -32, background: 'var(--paper)', padding: '12px 0' }}>
          <button type="button" className="btn btn-ghost" onClick={() => setPrefs({ ...DEFAULT_PREFS, onboarded: true })}>
            Skip, use defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setPrefs({ ...draft, onboarded: true })}>
            Start reading
          </button>
        </div>
      </div>
    </div>
  );
}
