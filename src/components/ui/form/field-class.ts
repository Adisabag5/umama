// The look every text field, select and text area shares. "small" is the
// admin's denser forms.
export type FieldSize = "large" | "small";

const base =
  "w-full rounded-xl border border-line bg-surface text-base placeholder:text-ink-muted/70 focus:border-accent focus:outline-none";
const padding: Record<FieldSize, string> = { large: "px-4 py-2.5", small: "px-3 py-2" };

export const fieldClass = (size: FieldSize) => `${base} ${padding[size]}`;
