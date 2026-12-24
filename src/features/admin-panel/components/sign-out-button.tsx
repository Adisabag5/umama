"use client";

import { useSignOut } from "@/features/admin-panel/hooks/use-sign-out";
import { adminNoticeText } from "@/i18n/admin-he";

export function SignOutButton({ leaveTo }: { leaveTo?: (url: string) => void }) {
  const { signOut, pending, failed } = useSignOut(leaveTo);

  return (
    <div>
      {failed && (
        <span role="alert" className="me-2 text-xs text-accent-soft-ink">
          {adminNoticeText.signOutFailed}
        </span>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={signOut}
        className="text-sm text-ink-muted hover:underline"
      >
        יציאה
      </button>
    </div>
  );
}
