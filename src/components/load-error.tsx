import { card, primaryButton } from "@/components/ui/admin-classes";
import { AdminReadFailed } from "@/core/admin-queries";
import { adminNoticeText } from "@/i18n/admin-he";

// Shown in place of an admin page whose data didn't load, so no form is shown
// with missing data (U-02). `error`: after a save that couldn't be read back
// (useAdminSave), it says the changes were saved.
export function LoadError({ error, retry }: { error?: Error | null; retry: () => void }) {
  const saved = error instanceof AdminReadFailed && error.code === "saved_not_reloaded";
  return (
    <main className="flex flex-col gap-5 pt-5">
      <section role="alert" className={`${card} flex flex-col items-start gap-3`}>
        <h1 className="text-xl font-medium">
          {saved ? adminNoticeText.savedNotReloadedTitle : adminNoticeText.loadFailedTitle}
        </h1>
        <p className="text-sm text-ink-muted">
          {saved ? adminNoticeText.savedNotReloadedBody : adminNoticeText.loadFailedBody}
        </p>
        <button type="button" onClick={retry} className={primaryButton}>
          {adminNoticeText.retry}
        </button>
      </section>
    </main>
  );
}
