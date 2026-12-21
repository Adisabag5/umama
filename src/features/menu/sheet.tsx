// The order form and its confirmation, over the whole screen.
export function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 bg-page">
      <div className="mx-auto flex h-dvh w-full max-w-md flex-col px-5 pt-4">
        {children}
      </div>
    </div>
  );
}
