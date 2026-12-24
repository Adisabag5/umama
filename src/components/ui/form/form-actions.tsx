import { Button } from "@/components/ui/button";

type Props = {
  submitLabel: string;
  disabled: boolean;
  error?: string;
  savedLabel?: string; // shown when the form is saved
  children?: React.ReactNode; // more actions, such as delete
};

// The bar at the bottom of a long form: save, and how the save went.
export function FormActions({ submitLabel, disabled, error, savedLabel, children }: Props) {
  return (
    <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur">
      <Button type="submit" disabled={disabled}>
        {submitLabel}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-accent-soft-ink">
          {error}
        </p>
      )}
      {savedLabel && <p className="text-sm text-ink-muted">{savedLabel}</p>}
      {children}
    </div>
  );
}
