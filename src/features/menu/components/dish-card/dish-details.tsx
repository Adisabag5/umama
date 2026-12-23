// "About this dish": opens to show the description.
export function DishDetails({ label, text }: { label: string; text: string }) {
  return (
    <details className="group mx-4 mt-3 border-t border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm text-ink-muted [&::-webkit-details-marker]:hidden">
        {label}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 transition-transform group-open:rotate-180"
        >
          <path
            d="M5 8l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <p className="pb-4 text-sm leading-relaxed">{text}</p>
    </details>
  );
}
