export function Stars({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="stars" aria-label={`${count}★`}>
      {'★'.repeat(count)}
    </span>
  );
}
