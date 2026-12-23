import "client-only";
import { z } from "zod";
import { AdminReadFailed, adminPaths } from "@/core/admin-queries";
import {
  dishForEditSchema,
  dishListSchema,
  menuForEditorSchema,
  menusPageSchema,
  ordersPageSchema,
} from "@/core/schemas/admin-views";

// The admin's reads from the browser (/api/admin). Null: no such row.
// Anything else that goes wrong throws AdminReadFailed, so it can't be taken
// for "no data" (U-02).

const errorSchema = z.object({ error: z.enum(["signed_out", "not_admin", "read_failed"]) });

async function read<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal): Promise<T | null> {
  const response = await fetch(path, { signal, cache: "no-store" });
  if (response.status === 404) return null;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new AdminReadFailed(errorSchema.safeParse(body).data?.error ?? "read_failed");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new AdminReadFailed("read_failed");
  return parsed.data;
}

async function readExisting<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal) {
  const data = await read(path, schema, signal);
  if (data === null) throw new AdminReadFailed("read_failed");
  return data;
}

export const fetchOrdersPage = (menuId: string | null, signal: AbortSignal) =>
  readExisting(adminPaths.orders(menuId), ordersPageSchema, signal);
export const fetchMenusPage = (signal: AbortSignal) =>
  readExisting(adminPaths.menus, menusPageSchema, signal);
export const fetchDishes = (signal: AbortSignal) =>
  readExisting(adminPaths.dishes, dishListSchema, signal);
export const fetchMenuForEditor = (id: string, signal: AbortSignal) =>
  read(adminPaths.menu(id), menuForEditorSchema, signal);
export const fetchDish = (id: string, signal: AbortSignal) =>
  read(adminPaths.dish(id), dishForEditSchema, signal);
