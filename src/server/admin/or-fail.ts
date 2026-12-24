import "server-only";
import { fail, type ActionResult } from "@/core/action-result";
import { DatabaseError } from "@/server/supabase/read";

// Runs the steps of an operation. If the database fails at any of them (already
// logged where it happened), the answer is `code`.
export async function orFail<T, Code extends string>(
  code: Code,
  steps: () => Promise<ActionResult<T, Code>>,
): Promise<ActionResult<T, Code>> {
  try {
    return await steps();
  } catch (error) {
    if (error instanceof DatabaseError) return fail(code);
    throw error;
  }
}

// For a step the operation can go on without: false when the database failed.
export async function worked(step: () => Promise<void>): Promise<boolean> {
  try {
    await step();
    return true;
  } catch (error) {
    if (error instanceof DatabaseError) return false;
    throw error;
  }
}
