// The message of a form that couldn't be sent.
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink">
      {message}
    </p>
  );
}
