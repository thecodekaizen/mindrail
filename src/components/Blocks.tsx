import { lazy, Suspense, useState } from 'react';
import type { Block, Visualization } from '../lib/schema';
import { Inline, Paragraphs } from './RichText';
import { Quiz } from './Quiz';

const HashRing = lazy(() => import('../visualizations/HashRing'));
const Sequence = lazy(() => import('../visualizations/Sequence'));
const SlidingWindow = lazy(() => import('../visualizations/SlidingWindow'));

export function VisualizationView({ viz }: { viz: Visualization }) {
  return (
    <Suspense fallback={<div className="viz" style={{ minHeight: 260 }} aria-busy="true">Loading interactive…</div>}>
      {viz.kind === 'hash-ring' && <HashRing viz={viz} />}
      {viz.kind === 'sequence' && <Sequence viz={viz} />}
      {viz.kind === 'sliding-window' && <SlidingWindow viz={viz} />}
    </Suspense>
  );
}

export function CodeBlock({ code, language, caption }: { code: string; language: string; caption?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <figure style={{ margin: 0 }}>
      <div className="code-block">
        <div className="code-head">
          <span>{language}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(code).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre tabIndex={0}>
          <code>{code}</code>
        </pre>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function BlockView({ block, date }: { block: Block; date: string }) {
  switch (block.type) {
    case 'prose':
      return <Paragraphs text={block.text} />;
    case 'heading':
      return <h2>{block.text}</h2>;
    case 'callout':
      return (
        <aside className={`callout callout-${block.tone}`}>
          {block.title && <div className="callout-title">{block.title}</div>}
          <Paragraphs text={block.text} className="" />
        </aside>
      );
    case 'code':
      return <CodeBlock code={block.code} language={block.language} caption={block.caption} />;
    case 'list': {
      const Tag = block.style === 'number' ? 'ol' : 'ul';
      return (
        <Tag className="prose" style={{ paddingLeft: 22, display: 'grid', gap: 6 }}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'comparison':
      return (
        <figure style={{ margin: 0 }}>
          <div className="table-wrap">
            <table>
              {block.caption && <caption className="sr-only">{block.caption}</caption>}
              <thead>
                <tr>
                  {block.columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((cell, j) => (j === 0 ? <th key={j} scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: 14.5, color: 'var(--ink)', background: 'transparent' }}><Inline text={cell} /></th> : <td key={j}><Inline text={cell} /></td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'misconceptions':
      return (
        <section aria-label="Common misconceptions">
          <div className="label" style={{ marginBottom: 8 }}>
            Common misconceptions
          </div>
          <div className="myths">
            {block.items.map((m, i) => (
              <div className="myth" key={i}>
                <div className="myth-claim">
                  <span className="sr-only">Myth: </span>
                  <Inline text={m.myth} />
                </div>
                <div className="myth-real">
                  <span className="sr-only">Reality: </span>
                  <Inline text={m.reality} />
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    case 'terms':
      return (
        <section aria-label="Key terms">
          <div className="label" style={{ marginBottom: 8 }}>
            Key terms
          </div>
          <dl className="terms">
            {block.items.map((t) => (
              <div key={t.term} style={{ display: 'contents' }}>
                <dt>{t.term}</dt>
                <dd>
                  <Inline text={t.definition} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      );
    case 'visualization':
      return <VisualizationView viz={block.viz} />;
    case 'quiz':
      return <Quiz quiz={block} date={date} />;
  }
}

export function Blocks({ blocks, date }: { blocks: Block[]; date: string }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} date={date} />
      ))}
    </>
  );
}
