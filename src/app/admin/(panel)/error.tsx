"use client";

import { LoadError } from "@/components/load-error";

// When an admin page breaks, this replaces it and offers a retry. Users never
// see the error itself (UI-5); Next logs it on the server.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return <LoadError retry={retry} />;
}
