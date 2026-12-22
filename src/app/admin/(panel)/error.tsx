"use client";

import { card, primaryButton } from "@/components/ui/admin-classes";
import { adminNoticeText } from "@/i18n/admin-he";

// When an admin page can't load its data (a failed read throws, U-02), this
// replaces the page — so no form is shown with missing data — and offers a
// retry. Users never see the error itself (UI-5); Next logs it on the server.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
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
