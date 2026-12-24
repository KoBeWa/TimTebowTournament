// Championship stars, one per title, like the stars above a German football crest
export default function Stars({ n, size = 12, className = "" }: { n: number; size?: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-0.5 text-gold ${className}`} role="img" aria-label={n === 1 ? "1 Titel" : `${n} Titel`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" width={size} height={size} aria-hidden>
          <path fill="currentColor" d="m10 1.2 2.6 5.7 6.2.7-4.6 4.2 1.3 6.100L10 14.800l-5.5 3.1 1.3-6.100L1.2 7.600l6.2-.7z" />
        </svg>
      ))}
    </span>
  );
}
