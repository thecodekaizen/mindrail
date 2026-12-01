import { useMemo, useRef, useState } from 'react';
import type { Visualization } from '../lib/schema';
import { Icon } from '../components/Icon';
import { plural } from '../lib/dates';
import { assign, buildRing, keyPos, modN, movedCount, shares } from './ring';

type Viz = Extract<Visualization, { kind: 'hash-ring' }>;

const COLORS = ['#4f6f9a', '#c4561f', '#2f7a57', '#8a5a9e', '#a8801a', '#2f8a94', '#a8434f', '#6b7387'];
const SPARE = ['cache-e', 'cache-f', 'cache-g', 'cache-h', 'cache-i', 'cache-j', 'cache-k', 'cache-l'];

const C = 160;
const R = 118;

function polar(pos: number, r: number) {
  const a = pos * Math.PI * 2 - Math.PI / 2;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

interface Change {
  label: string;
  ringMoved: number;
  modMoved: number;
  moved: Set<string>;
}

export default function HashRing({ viz }: { viz: Viz }) {
  const [servers, setServers] = useState<string[]>(viz.servers);
  const [vnodes, setVnodes] = useState(viz.virtualNodes);
  const [change, setChange] = useState<Change | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const colorOf = useRef(new Map<string, string>());
  const color = (s: string) => {
    if (!colorOf.current.has(s)) colorOf.current.set(s, COLORS[colorOf.current.size % COLORS.length]!);
    return colorOf.current.get(s)!;
  };
  viz.servers.forEach(color);

  const ring = useMemo(() => buildRing(servers, vnodes), [servers, vnodes]);
  const owners = useMemo(() => assign(ring, viz.keys), [ring, viz.keys]);
  const share = useMemo(() => shares(ring), [ring]);
  const load = useMemo(() => {
    const out: Record<string, number> = Object.fromEntries(servers.map((s) => [s, 0]));
    for (const k of viz.keys) out[owners[k]!] = (out[owners[k]!] ?? 0) + 1;
    return out;
  }, [owners, servers, viz.keys]);

  function apply(nextServers: string[], nextV: number, label: string) {
    const before = assign(buildRing(servers, vnodes), viz.keys);
    const after = assign(buildRing(nextServers, nextV), viz.keys);
    const moved = new Set(viz.keys.filter((k) => before[k] !== after[k]));
    const modMoved = nextServers.length !== servers.length ? movedCount(modN(viz.keys, servers), modN(viz.keys, nextServers)) : 0;
    setServers(nextServers);
    setVnodes(nextV);
    setChange({ label, ringMoved: moved.size, modMoved, moved });
  }

  const addServer = () => {
    const name = SPARE.find((s) => !servers.includes(s));
    if (name && servers.length < 8) apply([...servers, name], vnodes, `Added ${name}`);
  };
  const removeServer = (s: string) => servers.length > 1 && apply(servers.filter((x) => x !== s), vnodes, `Removed ${s}`);

  const maxLoad = Math.max(...Object.values(load));
  const ideal = viz.keys.length / servers.length;
  const fk = focusKey ? { pos: keyPos(focusKey), owner: owners[focusKey]! } : null;
  const summary = `Hash ring with ${plural(servers.length, 'server')} and ${plural(vnodes, 'virtual node')} each. ${servers.map((s) => `${s} owns ${plural(load[s] ?? 0, 'key')}`).join(', ')}.`;

  return (
    <figure className="viz" style={{ margin: 0 }}>
      <div className="viz-head">
        <div className="label">Interactive · Hash ring</div>
        <div className="viz-controls">
          <button type="button" className="btn btn-sm" onClick={addServer} disabled={servers.length >= 8}>
            + Add server
          </button>
          <label className="range">
            Virtual nodes
            <input type="range" min={1} max={64} value={vnodes} onChange={(e) => apply(servers, Number(e.target.value), `Virtual nodes → ${e.target.value}`)} aria-valuetext={`${vnodes} per server`} />
            <span style={{ fontVariantNumeric: 'tabular-nums', minWidth: 22 }}>{vnodes}</span>
          </label>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'center' }}>
        <svg viewBox="0 0 320 320" role="img" aria-label={summary}>
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--rule-strong)" strokeWidth={2} />
          {/* ownership arcs as thin coloured ticks on the ring */}
          {ring.map((p, i) => {
            const a = polar(p.pos, R - 7);
            const b = polar(p.pos, R + 7);
            return <line key={`${p.server}-${p.replica}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color(p.server)} strokeWidth={vnodes > 16 ? 1.5 : 3} opacity={i < 400 ? 1 : 0} />;
          })}
          {vnodes <= 4 &&
            ring.map((p) => {
              const l = polar(p.pos, R + 22);
              return (
                <text key={`l-${p.server}-${p.replica}`} x={l.x} y={l.y} fontSize={9.5} textAnchor="middle" dominantBaseline="middle" fill={color(p.server)} fontWeight={700}>
                  {p.server.replace('cache-', '')}
                  {vnodes > 1 ? p.replica : ''}
                </text>
              );
            })}
          {viz.keys.map((k) => {
            const p = polar(keyPos(k), R - 26);
            const moved = change?.moved.has(k);
            return (
              <g key={k}>
                {moved && <circle cx={p.x} cy={p.y} r={8} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="2 2" />}
                <circle cx={p.x} cy={p.y} r={focusKey === k ? 6.5 : 4.5} fill={color(owners[k]!)} stroke="var(--surface)" strokeWidth={1} />
              </g>
            );
          })}
          {fk && (() => {
            const a = polar(fk.pos, R - 26);
            const b = polar(fk.pos, R);
            return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--ink)" strokeWidth={1.5} />;
          })()}
          <text x={C} y={C - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--ink)" fontFamily="var(--serif)">
            {viz.keys.length} keys
          </text>
          <text x={C} y={C + 12} textAnchor="middle" fontSize={11} fill="var(--ink-3)">
            {plural(servers.length, 'server')} × {plural(vnodes, 'vnode')}
          </text>
        </svg>

        <div className="stack" style={{ gap: 12 }}>
          <div aria-live="polite" className="narration" style={{ marginTop: 0 }}>
            {change ? (
              <>
                <strong>{change.label}.</strong> {change.ringMoved} of {viz.keys.length} keys moved on the ring (dashed outlines)
                {change.modMoved > 0 && (
                  <>
                    . With <code className="inline-code">hash mod N</code>, {change.modMoved} would have moved
                  </>
                )}
                .
              </>
            ) : (
              <>Add or remove a server and compare how many keys change owner with how many plain <code className="inline-code">mod N</code> would move.</>
            )}
          </div>
          <div className="bars" role="list" aria-label="Keys per server">
            {servers.map((s) => (
              <div key={s} className="bar-row" role="listitem" style={{ gridTemplateColumns: '92px minmax(0,1fr) 88px' }}>
                <span style={{ fontWeight: 650, fontSize: 13.5 }}>
                  <span className="swatch" style={{ background: color(s) }} />
                  {s}
                </span>
                <span className="track">
                  <span style={{ width: `${maxLoad ? ((load[s] ?? 0) / maxLoad) * 100 : 0}%`, background: color(s) }} />
                </span>
                <span className="row" style={{ gap: 2, flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
                  <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }} title={`${((share[s] ?? 0) * 100).toFixed(0)}% of the ring`}>
                    {plural(load[s] ?? 0, 'key')}
                  </span>
                  <button type="button" className="btn btn-ghost btn-icon" style={{ width: 32, minHeight: 32 }} onClick={() => removeServer(s)} disabled={servers.length <= 1} aria-label={`Remove ${s}`}>
                    <Icon name="x" size={14} />
                  </button>
                </span>
              </div>
            ))}
          </div>
          <p className="faint" style={{ fontSize: 13 }}>
            Ideal is {ideal.toFixed(1)} keys per server. The busiest has {maxLoad} ({(maxLoad / ideal).toFixed(1)}× ideal). Raise the virtual nodes to bring it closer.
          </p>
          <label className="field" style={{ fontSize: 13.5 }}>
            <span className="label">Trace a key</span>
            <select className="btn btn-sm" style={{ width: '100%', marginTop: 4 }} value={focusKey ?? ''} onChange={(e) => setFocusKey(e.target.value || null)}>
              <option value="">Choose a key…</option>
              {viz.keys.map((k) => (
                <option key={k} value={k}>
                  {k} → {owners[k]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {viz.caption && <figcaption>{viz.caption}</figcaption>}
    </figure>
  );
}
