"use client";

import { signOut } from "./actions";

// A full page load, on purpose: it drops the clients' details kept in memory.
const loadPage = (url: string) => window.location.assign(url);

export function SignOutButton({ leaveTo = loadPage }: { leaveTo?: (url: string) => void }) {
  return (
    <form
      action={async () => {
        await signOut();
        leaveTo("/admin/login");
      }}
    >
      <button type="submit" className="text-sm text-ink-muted hover:underline">
        יציאה
      </button>
    </form>
  );
}
