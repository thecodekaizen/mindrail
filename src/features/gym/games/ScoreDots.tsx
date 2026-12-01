export function ScoreDots({ results, total }: { results: boolean[]; total: number }) {
  return (
    <div className="score-dots" role="img" aria-label={`${results.filter(Boolean).length} correct out of ${results.length} answered, ${total} total`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < results.length ? (results[i] ? 'ok' : 'miss') : ''} />
      ))}
    </div>
  );
}
