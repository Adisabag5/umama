import { adminNoticeText } from "@/i18n/admin-he";

// The page shows kept data and the refresh failed: say so, never pass old
// data off as current.
export function NotRefreshedNote({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p role="alert" className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink">
      {adminNoticeText.notRefreshed}
    </p>
  );
}
