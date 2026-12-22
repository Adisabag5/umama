// An admin screen when there is nothing to show yet.
export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-ink-muted">{children}</p>;
}
