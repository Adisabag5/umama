// @vitest-environment jsdom
import { useQuery } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AdminReadFailed, type AdminReadError } from "@/core/admin-queries";
import { AdminQueryProvider } from "./admin-query-provider";

function Failing({ code, read }: { code: AdminReadError; read: () => void }) {
  const query = useQuery({
    queryKey: ["x"],
    retryDelay: 1,
    queryFn: () => {
      read();
      return Promise.reject(new AdminReadFailed(code));
    },
  });
  return <p>{query.isError ? "failed" : "loading"}</p>;
}

it.each([
  ["signed_out", "/admin/login"],
  ["not_admin", "/admin/login?error=not_admin"],
] as const)("%s: leaves for the sign-in page at once, without a retry", async (code, url) => {
  const leaveTo = vi.fn();
  const read = vi.fn();
  render(
    <AdminQueryProvider leaveTo={leaveTo}>
      <Failing code={code} read={read} />
    </AdminQueryProvider>,
  );
  await waitFor(() => expect(leaveTo).toHaveBeenCalledExactlyOnceWith(url));
  expect(read).toHaveBeenCalledOnce();
});

it("a failed read: tries once more, then stays on the page", async () => {
  const leaveTo = vi.fn();
  const read = vi.fn();
  render(
    <AdminQueryProvider leaveTo={leaveTo}>
      <Failing code="read_failed" read={read} />
    </AdminQueryProvider>,
  );
  expect(await screen.findByText("failed")).toBeInTheDocument();
  expect(read).toHaveBeenCalledTimes(2);
  expect(leaveTo).not.toHaveBeenCalled();
});
