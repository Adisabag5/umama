import { vi } from "vitest";

// What next/navigation's redirect() throws in these tests: the address, so a
// test can assert where the user was sent.
export class RedirectError extends Error {
  constructor(readonly url: string) {
    super(`redirect: ${url}`);
  }
}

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
