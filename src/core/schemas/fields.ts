import { z } from "zod";

// Building blocks for the schemas in this folder. Each issue's message is an
// error code (see core/action-result.ts), never text for people.

// A text field (a FormData value): anything that isn't text counts as
// empty; trimmed, and cut
// (not rejected) at `max` characters.
export const formText = (max = 2000) =>
  z.unknown().transform((v) => (typeof v === "string" ? v : "").trim().slice(0, max));

// A uuid: 8-4-4-4-12 hex digits, any version (the database's own ids).
// Used for the public order form and for row ids from the admin pages (U-13).
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// An id from an admin page, with the code to report when it's bad.
export const adminId = (code: string) => z.string().regex(UUID, code);
