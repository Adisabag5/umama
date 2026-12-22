import { card, primaryButton } from "@/components/ui/admin-classes";
import { adminNoticeText } from "@/i18n/admin-he";

// Shown in place of an admin page whose data didn't load, so no form is shown
// with missing data (U-02).
export function LoadError({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-col gap-5 pt-5">
      <section role="alert" className={`${card} flex flex-col items-start gap-3`}>
        <h1 className="text-xl font-medium">{adminNoticeText.loadFailedTitle}</h1>
        <p className="text-sm text-ink-muted">{adminNoticeText.loadFailedBody}</p>
        <button type="button" onClick={retry} className={primaryButton}>
          {adminNoticeText.retry}
        </button>
      </section>
    </main>
  );
}
