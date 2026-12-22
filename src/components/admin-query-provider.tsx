"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AdminReadFailed, LIST_STALE_MS } from "@/core/admin-queries";

const isAccessError = (error: unknown): error is AdminReadFailed =>
  error instanceof AdminReadFailed && error.code !== "read_failed";

// A full page load, on purpose: it drops everything kept in memory.
const loadPage = (url: string) => window.location.assign(url);

// The admin's data, kept in this tab's memory only (never in storage), so a
// page already seen shows at once. Lost access (signed out elsewhere, no
// longer an admin) leaves for the sign-in page.
export function AdminQueryProvider({
  children,
  leaveTo = loadPage,
}: {
  children: ReactNode;
  leaveTo?: (url: string) => void;
}) {
  // useState is safe here: the panel layout has a Suspense boundary between
  // this and everything that can suspend.
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError(error) {
            if (!isAccessError(error)) return;
            leaveTo(error.code === "not_admin" ? "/admin/login?error=not_admin" : "/admin/login");
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: LIST_STALE_MS,
            retry: (failures, error) => !isAccessError(error) && failures < 1,
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
