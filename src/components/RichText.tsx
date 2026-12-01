import { Fragment, type ReactNode } from 'react';

/**
 * Safe inline formatting for edition text: `code`, **bold**, *italic*,
 * [label](https://…). Produces React nodes only, so edition data can never
 * inject HTML. Non-https links render as plain text.
 */
const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;

export function inline(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={i} className="inline-code">{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      return href!.startsWith('https://') ? (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <Fragment key={i}>{label}</Fragment>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

export function Paragraphs({ text, className = 'prose' }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i}>{inline(p.replace(/\n/g, ' '))}</p>
      ))}
    </div>
  );
}
