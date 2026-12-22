// While the menu loads: the page's own shape (header, deadline line, group
// tabs, dish cards) in quiet placeholder blocks, so nothing jumps when the
// menu arrives (U-15). No text: this file can't know the page's language.
export default function MenuLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden px-5 pt-4"
    >
      <header className="flex shrink-0 items-center justify-between">
        <p dir="ltr" className="font-brand text-4xl italic leading-none tracking-tight text-accent">
          Umama
        </p>
        <span className="h-5 w-12 rounded-lg bg-surface-soft" />
      </header>
      <div className="mt-3 h-7 shrink-0 rounded-xl bg-accent-soft" />
      <div className="flex shrink-0 gap-2 py-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-8 w-24 rounded-full bg-surface-soft" />
        ))}
      </div>
      <ul className="flex flex-col gap-4">
        {[0, 1].map((i) => (
          <li key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="aspect-[16/10] bg-surface-soft" />
            <div className="flex flex-col gap-2 p-4">
              <span className="h-4 w-1/2 rounded bg-surface-soft" />
              <span className="h-3 w-1/3 rounded bg-surface-soft" />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
