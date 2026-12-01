import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useSync, type SyncStatus } from '../../lib/sync/SyncProvider';
import { Icon } from '../../components/Icon';

function ago(ts: number | null, now: number): string {
  if (!ts) return 'not yet';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : new Date(ts).toLocaleDateString();
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  off: 'Off',
  syncing: 'Syncing…',
  synced: 'Synced',
  offline: 'Offline: changes are kept here and sync when you reconnect',
  unavailable: "Sync isn't set up on this server yet",
  error: 'Sync paused',
};

/** Rendered as SVG rects from the module matrix: no HTML strings, nothing injected. */
function QrCode({ text, label }: { text: string; label: string }) {
  const cells = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const dark: [number, number][] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) dark.push([c, r]);
    return { n, dark };
  }, [text]);
  const q = 4; // quiet zone
  return (
    <svg className="sync-qr" viewBox={`0 0 ${cells.n + q * 2} ${cells.n + q * 2}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width="100%" height="100%" fill="#fff" />
      <path d={cells.dark.map(([x, y]) => `M${x + q} ${y + q}h1v1h-1z`).join('')} fill="#000" />
    </svg>
  );
}

export function SyncCard() {
  const sync = useSync();
  const [now, setNow] = useState(() => Date.now());
  const [entering, setEntering] = useState(false);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const linkUrl = sync.code ? `${window.location.origin}/settings#sync=${sync.code}` : '';
  const groups = sync.code ? sync.code.split('-').reduce<string[][]>((acc, w, i) => (i % 4 ? acc[acc.length - 1]!.push(w) : acc.push([w]), acc), []) : [];

  const doLink = async (code: string) => {
    setBusy(true);
    const res = await sync.link(code);
    setBusy(false);
    if (res.ok) {
      setEntering(false);
      setInput('');
      setMsg({ kind: 'ok', text: 'This device is linked. Progress from both devices is now combined.' });
    } else setMsg({ kind: 'info', text: res.error });
  };

  return (
    <section className="card" style={{ marginTop: 16 }} aria-labelledby="h-sync" id="sync">
      <div className="spread" style={{ marginBottom: 10 }}>
        <h2 id="h-sync" className="section-title">
          Sync between devices
        </h2>
        {sync.code && (
          <span className={`sync-status sync-${sync.status}`} role="status">
            <span className="sync-dot" aria-hidden="true" />
            {STATUS_TEXT[sync.status]}
            {sync.status === 'synced' && ` · ${ago(sync.lastSyncAt, now)}`}
          </span>
        )}
      </div>

      {sync.pendingLink && !sync.code ? (
        <div className="banner" role="region" aria-label="Link this device">
          <div className="stack" style={{ gap: 10 }}>
            <strong>Link this device to your other one?</strong>
            <span className="muted" style={{ fontSize: 14.5 }}>
              Progress, notes, bookmarks and preferences from both devices are combined. Nothing is deleted.
            </span>
            <div className="row">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => doLink(sync.pendingLink!)}>
                <Icon name="check" size={18} /> {busy ? 'Linking…' : 'Link this device'}
              </button>
              <button type="button" className="btn" onClick={sync.dismissPending}>
                Not now
              </button>
            </div>
          </div>
        </div>
      ) : !sync.code ? (
        <>
          <p className="muted" style={{ fontSize: 15, marginBottom: 14 }}>
            Keep progress, notes and bookmarks the same on your phone and laptop. There's no account: a private code links your devices, and your data is encrypted on this device before it leaves, so the server can't read it.
          </p>
          {entering ? (
            <form
              className="stack"
              style={{ gap: 10 }}
              onSubmit={(e) => {
                e.preventDefault();
                doLink(input);
              }}
            >
              <label className="label" htmlFor="sync-code">
                Code from your other device (16 words)
              </label>
              <textarea id="sync-code" rows={3} value={input} onChange={(e) => setInput(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="amber-river-…" />
              <div className="row">
                <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
                  {busy ? 'Linking…' : 'Link this device'}
                </button>
                <button type="button" className="btn" onClick={() => setEntering(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await sync.enable();
                  setBusy(false);
                  setMsg(res.ok ? null : { kind: 'info', text: res.error });
                }}
              >
                <Icon name="sync" size={18} /> Turn on sync
              </button>
              <button type="button" className="btn" onClick={() => setEntering(true)}>
                I have a code
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sync-link">
            <QrCode text={linkUrl} label="QR code that links another device to this sync code" />
            <div className="stack" style={{ gap: 10 }}>
              <p style={{ fontSize: 15 }}>
                <strong>Add your phone:</strong> scan this with its camera, or open Settings there, choose <em>I have a code</em> and type the words below.
              </p>
              <code className="sync-code" aria-label="Sync code">
                {groups.map((g, i) => (
                  <span key={i}>{g.join(' ')}</span>
                ))}
              </code>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(sync.code!)
                      .then(() => setMsg({ kind: 'ok', text: 'Code copied.' }))
                      .catch(() => setMsg({ kind: 'err', text: 'Copy failed. Select the words instead.' }))
                  }
                >
                  <Icon name="copy" size={16} /> Copy code
                </button>
                <button type="button" className="btn btn-sm" onClick={() => sync.syncNow()} disabled={sync.status === 'syncing'}>
                  <Icon name="sync" size={16} /> Sync now
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    await sync.unlink();
                    setMsg({ kind: 'ok', text: 'Sync is off on this device. Your progress here is kept; other devices keep theirs.' });
                  }}
                >
                  Turn off on this device
                </button>
              </div>
            </div>
          </div>
          {sync.error && sync.status === 'error' && (
            <p className="muted" style={{ fontSize: 14, marginTop: 10 }}>
              {sync.error}
            </p>
          )}
          <p className="faint" style={{ fontSize: 13, marginTop: 12 }}>
            Anyone with this code can read and change your synced progress, so keep it private like a password. Syncs when you open MINDRAIL, a few seconds after changes, and every few minutes while it's open.
          </p>
        </>
      )}
      {msg && (
        <p role="status" className={msg.kind === 'ok' ? 'pass' : msg.kind === 'err' ? 'fail' : 'muted'} style={{ marginTop: 10, fontSize: 14.5 }}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
