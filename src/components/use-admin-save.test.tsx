// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { adminKeys } from "@/core/admin-queries";
import { useAdminSave } from "./use-admin-save";

function setup() {
  const client = new QueryClient();
  client.setQueryData(adminKeys.dishes, []);
  client.setQueryData(adminKeys.menuEditor("m1"), {});
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useAdminSave(), { wrapper });
  const state = () => ({
    listIsOld: client.getQueryState(adminKeys.dishes)?.isInvalidated,
    formKept: client.getQueryData(adminKeys.menuEditor("m1")) !== undefined,
  });
  return { save: result.current, state };
}

it("after a save: lists are old, and forms kept from other pages are dropped", async () => {
  const { save, state } = setup();
  expect(
    await save(
      () => Promise.resolve("saved"),
      () => true,
    ),
  ).toBe("saved");
  expect(state()).toEqual({ listIsOld: true, formKept: false });
});

it("when nothing was saved, everything stays", async () => {
  const { save, state } = setup();
  await save(
    () => Promise.resolve("invalid"),
    () => false,
  );
  expect(state()).toEqual({ listIsOld: false, formKept: true });
});

it("a save that opens another page (redirect) still counts, and still redirects", async () => {
  const { save, state } = setup();
  const redirect = new Error("NEXT_REDIRECT");
  await expect(
    save(
      () => Promise.reject(redirect),
      () => false,
    ),
  ).rejects.toBe(redirect);
  expect(state()).toEqual({ listIsOld: true, formKept: false });
});
