import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../lib/store';
import { useDocumentTitle, useTheme, type ThemePref } from '../../lib/hooks';
import { PrefsForm } from '../../components/PrefsForm';
import { Icon } from '../../components/Icon';
import { useSync } from '../../lib/sync/SyncProvider';
import { SyncCard } from './SyncCard';

function formatMB(bytes?: number) {
  return bytes === undefined ? '–' : `${(bytes / 1e6).toFixed(1)} MB`;
}

export function SettingsPage() {
  const { data, setPrefs, exportBackup, importBackup, resetAll, persistent } = useStore();
  const { pref, setPref } = useTheme();
  const sync = useSync();
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [swState, setSwState] = useState<string>('checking…');
  const fileRef = useRef<HTMLInputElement>(null);
  useDocumentTitle('Settings');

  useEffect(() => {
    navigator.storage?.estimate?.().then(setEstimate).catch(() => {});
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
    if (!('serviceWorker' in navigator)) setSwState('not supported in this browser');
    else navigator.serviceWorker.getRegistration().then((r) => setSwState(r?.active ? 'ready: the app and opened editions work offline' : import.meta.env.DEV ? 'off in development builds' : 'installing…'));
  }, []);

  const download = () => {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mindrail-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg({ kind: 'ok', text: 'Backup downloaded.' });
  };

  const onFile = async (file: File) => {
    try {
      const res = importBackup(JSON.parse(await file.text()));
      setMsg(
        res.ok
          ? { kind: 'ok', text: res.added ? `Backup combined with this device: ${res.added} finished item${res.added === 1 ? '' : 's'} added. Nothing here was removed.` : 'Backup combined with this device. Nothing new to add, and nothing here was removed.' }
          : { kind: 'err', text: res.error },
      );
    } catch {
      setMsg({ kind: 'err', text: "That file isn't valid JSON." });
    }
  };

  return (
    <div className="page-narrow">
      <span className="kicker">Settings</span>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', margin: '6px 0 20px' }}>Make it yours</h1>

      {/* Arriving from a scanned link: ask first, before anything else. */}
      {sync.pendingLink && !sync.code && <SyncCard />}

      <section className="card" style={{ marginTop: sync.pendingLink && !sync.code ? 16 : 0 }} aria-labelledby="h-prefs">
        <h2 id="h-prefs" className="section-title" style={{ marginBottom: 14 }}>
          Learning preferences
        </h2>
        <div className="field" style={{ marginBottom: 18 }}>
          <label className="label" htmlFor="set-name" style={{ display: 'block', marginBottom: 6 }}>
            Name for the greeting
          </label>
          <input id="set-name" value={data.prefs.name} maxLength={40} onChange={(e) => setPrefs({ name: e.target.value })} />
        </div>
        <PrefsForm value={data.prefs} onChange={setPrefs} />
        <p className="faint" style={{ fontSize: 13, marginTop: 14 }}>
          Changes save immediately.
        </p>
      </section>

      {!(sync.pendingLink && !sync.code) && <SyncCard />}

      <section className="card" style={{ marginTop: 16 }} aria-labelledby="h-display">
        <h2 id="h-display" className="section-title" style={{ marginBottom: 14 }}>
          Display and games
        </h2>
        <div className="label" style={{ marginBottom: 8 }}>
          Theme
        </div>
        <div className="seg" role="group" aria-label="Theme">
          {(['system', 'light', 'dark'] as ThemePref[]).map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={pref === t} onClick={() => setPref(t)} style={{ textTransform: 'capitalize' }}>
              {t === 'system' ? 'Match device' : t}
            </button>
          ))}
        </div>
        <div className="spread" style={{ marginTop: 18 }}>
          <span>
            <strong>Timed games</strong>
            <br />
            <span className="faint" style={{ fontSize: 14 }}>
              Adds a 20-second limit per Brain Gym question. Off by default.
            </span>
          </span>
          <button type="button" className="chip" aria-pressed={data.prefs.timedGames} onClick={() => setPrefs({ timedGames: !data.prefs.timedGames })}>
            {data.prefs.timedGames ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      <section className="card" style={{ marginTop: 16 }} aria-labelledby="h-data">
        <h2 id="h-data" className="section-title" style={{ marginBottom: 10 }}>
          Your data
        </h2>
        <div className="callout callout-note" style={{ marginBottom: 16 }}>
          {sync.code
            ? 'Your progress is stored in this browser and synced, encrypted, to your other linked devices. A backup file is still a good idea.'
            : 'Your progress is stored in this browser on this device. Without sync it may be lost if browser or site data is cleared. Export a backup to keep it, or to move it to another device.'}
        </div>
        <dl className="terms" style={{ fontSize: 14.5, marginBottom: 16 }}>
          <dt>Storage</dt>
          <dd>{persistent ? 'IndexedDB (saved between visits)' : 'Memory only: this browser blocked local storage'}</dd>
          <dt>Space used</dt>
          <dd>
            {formatMB(estimate?.usage)} {estimate?.quota ? `of ~${formatMB(estimate.quota)} available` : ''}
          </dd>
          <dt>Eviction</dt>
          <dd className="row" style={{ gap: 8 }}>
            {persisted ? 'Protected: the browser has agreed not to clear it automatically' : 'Best effort: the browser may clear it under storage pressure'}
            {!persisted && navigator.storage?.persist && (
              <button type="button" className="btn btn-sm" onClick={() => navigator.storage.persist().then(setPersisted)}>
                Ask to protect
              </button>
            )}
          </dd>
          <dt>Offline</dt>
          <dd>{swState}</dd>
        </dl>
        <div className="row">
          <button type="button" className="btn" onClick={download}>
            <Icon name="download" size={18} /> Export backup
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={18} /> Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = '';
            }}
          />
        </div>
        <p className="faint" style={{ fontSize: 13, marginTop: 8 }}>
          To move progress between devices: export here, send the file to the other device, and import it there. Importing combines the two; nothing on that device is removed.
        </p>
        {msg && (
          <p role="status" className={msg.kind === 'ok' ? 'pass' : 'fail'} style={{ marginTop: 10, fontSize: 14.5 }}>
            {msg.text}
          </p>
        )}
        <hr className="rule" style={{ margin: '18px 0' }} />
        {confirmReset ? (
          <div className="banner banner-warn" role="alertdialog" aria-label="Confirm reset">
            <div className="stack" style={{ gap: 10 }}>
              <span>
                This deletes all preferences, progress, notes and bookmarks on this device. It can't be undone unless you have a backup.
                {sync.code && ' Sync is turned off here first, so your other devices keep their copy.'}
              </span>
              <div className="row">
                <button type="button" className="btn btn-sm" onClick={() => setConfirmReset(false)} autoFocus>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={async () => {
                    if (sync.code) await sync.unlink();
                    await resetAll();
                    setConfirmReset(false);
                    setMsg({ kind: 'ok', text: 'All local data was deleted.' });
                  }}
                >
                  Delete everything
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            Reset all local data…
          </button>
        )}
      </section>

      <section className="card" style={{ marginTop: 16 }} aria-labelledby="h-about">
        <h2 id="h-about" className="section-title" style={{ marginBottom: 8 }}>
          About
        </h2>
        <p className="muted" style={{ fontSize: 15 }}>
          MINDRAIL is free and has no accounts, ads or tracking. Each edition is a static file shared by every reader, and personalisation happens in your browser. Explanations are original, and external material is linked to its source.
        </p>
      </section>
    </div>
  );
}
