import "server-only";
import { logFailure } from "@/server/log";

// Reads whose failure must not look like "no data" (UI-3). A failed list is
// not an empty list, a failed count is not zero, and a failed lookup is not
// "no such row": each logs (CA-14) and throws, so the page shows its error
// screen with "try again" instead of acting on missing data. Writes that failed
// throw the same way; an operation turns that into its answer (orFail).
//
// The thrown message names only the operation; Next shows users a generic
// message and logs the digest.

type Result<T> = { data: T | null; error: unknown; count?: number | null };

export class DatabaseError extends Error {
  constructor(operation: string) {
    super(`${operation} failed`);
    this.name = "DatabaseError";
  }
}

function failed(operation: string, error: unknown): never {
  logFailure(operation, error, error ? undefined : "no_data");
  throw new DatabaseError(operation);
}

// Rows of a list: [] when there are none; throws when the read failed.
export function rowsOf<T>(operation: string, { data, error }: Result<T[]>): T[] {
  if (error || !data) failed(operation, error);
  return data;
}

// One row, or null when there is no such row; throws when the read failed.
export function rowOrNull<T>(operation: string, { data, error }: Result<T>): T | null {
  if (error) failed(operation, error);
  return data;
}

// The one row a write returns; throws when there is none.
export function oneRow<T>(operation: string, { data, error }: Result<T>): T {
  if (error || !data) failed(operation, error);
  return data;
}

// A write that returns nothing; throws when it failed.
export function succeed(operation: string, { error }: { error: unknown }): void {
  if (error) failed(operation, error);
}

// An exact count; throws when the count failed or is missing.
export function countOf(operation: string, { count, error }: Result<unknown>): number {
  if (error || typeof count !== "number") failed(operation, error);
  return count;
}
