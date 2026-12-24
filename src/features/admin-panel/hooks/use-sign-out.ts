import { useMutation } from "@tanstack/react-query";
import { signOut } from "@/features/admin-panel/actions";

// A full page load, on purpose: it drops the clients' details kept in memory.
const loadPage = (url: string) => window.location.assign(url);

// Ends the session, then leaves for the sign-in page.
export function useSignOut(leaveTo: (url: string) => void = loadPage) {
  const { mutate, isPending, isError } = useMutation({
    networkMode: "always",
    mutationFn: () => signOut(),
    onSuccess: () => leaveTo("/admin/login"),
  });
  return { signOut: () => mutate(), pending: isPending, failed: isError };
}
