import { z } from "zod";

// Building blocks for the schemas in this folder. Each issue's message is an
// error code (see core/action-result.ts), never text for people.

// A text field: anything that isn't text counts as empty; trimmed, and cut
// (not rejected) at `max` characters.
export const formText = (max = 2000) =>
  z.unknown().transform((v) =>
    (v === null || v === undefined ? "" : String(v)).trim().slice(0, max),
  );

// A row id from the admin pages (the database checks it is a real uuid).
export const ADMIN_ID = /^[0-9a-f-]{36}$/i;

// A uuid as the public order form sends it.
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// An id from an admin page, with the code to report when it's bad.
export const adminId = (code: string) => z.string().regex(ADMIN_ID, code);
