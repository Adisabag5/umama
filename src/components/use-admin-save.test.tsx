// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, QueryObserver } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { adminKeys } from "@/core/admin-queries";
import { actionRedirect } from "@/testing/next-mocks";
import { heldForm, useAdminSave } from "./use-admin-save";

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
    form: heldForm(client.getQueryState(adminKeys.menuEditor("m1"))!) ?? "usable",
  });
  return { client, save: result.current, state };
}

it("after a save: lists are old, and forms on pages that were left are held", async () => {
  const { save, state } = setup();
  expect(
    await save(
      () => Promise.resolve({ ok: true }),
      () => true,
    ),
  ).toEqual({ ok: true });
  expect(state()).toEqual({ listIsOld: true, form: "left" });
});

it("when nothing was saved, everything stays", async () => {
  const { save, state } = setup();
  await save(
    () => Promise.resolve({ ok: false }),
    () => false,
  );
  expect(state()).toEqual({ listIsOld: false, form: "usable" });
});

it("a save that opens another page (redirect) still counts, and still redirects", async () => {
  const { save, state } = setup();
  const redirect = actionRedirect("/admin/menus");
  await expect(
    save(
      () => Promise.reject(redirect),
      () => false,
    ),
  ).rejects.toBe(redirect);
  expect(state()).toEqual({ listIsOld: true, form: "left" });
});

it("no answer: everything is old, but a form that was left keeps what was typed", async () => {
  const { save, state } = setup();
  await expect(
    save(
      () => Promise.reject(new TypeError("Failed to fetch")),
      () => false,
    ),
  ).rejects.toThrow("Failed to fetch");
  expect(state()).toEqual({ listIsOld: true, form: "usable" });
});

it("a form left while it reloads after a save is held, never usable with old values", async () => {
  const { client, save } = setup();
  const queryKey = adminKeys.menuEditor("m1");
  const leave = new QueryObserver(client, {
    queryKey,
    staleTime: Infinity,
    // Never answers; leaving the page cancels it (it uses the signal).
    queryFn: ({ signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error("aborted")));
        setTimeout(() => leave(), 0);
      }),
  }).subscribe(() => {});
  await save(
    () => Promise.resolve({ ok: true }),
    () => true,
  );
  expect(heldForm(client.getQueryState(queryKey)!)).toBe("left");
});
