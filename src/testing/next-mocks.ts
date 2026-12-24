import { vi } from "vitest";

// What next/navigation's redirect() throws in these tests: the address, so a
// test can assert where the user was sent.
export class RedirectError extends Error {
  constructor(readonly url: string) {
    super(`redirect: ${url}`);
  }
}

// What the browser gets when a Server Action ends in redirect(): the call
// rejects with this error, and Next then opens the page. It never answers.
export const actionRedirect = (url: string) =>
  Object.assign(new Error("NEXT_REDIRECT"), { digest: `NEXT_REDIRECT;push;${url};303;` });

// Stand-ins for next/cache and next/navigation (vi.mock with these).
export const nextCache = () => ({
  updateTag: vi.fn(),
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
});

export const nextNavigation = () => ({
  redirect: vi.fn((url: string) => {
    throw new RedirectError(url);
  }),
  notFound: vi.fn(() => {
    throw new Error("notFound");
  }),
});
