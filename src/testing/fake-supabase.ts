import { vi } from "vitest";

// A stand-in for the Supabase client, faked at server/supabase (TE-2). It
// records every query, and answers from the responses a test gives it.

export type Operation = "select" | "insert" | "update" | "delete" | "upsert";

export type Query = {
  table: string;
  operation: Operation;
  values: unknown; // what insert/update/upsert sent
  filters: [method: string, ...args: unknown[]][];
};

export type Response = {
  data?: unknown;
  error?: { message: string; code?: string } | null;
  count?: number | null;
};

type Answer = Response | ((query: Query) => Response);

export type FakeSupabaseOptions = {
  user?: { id: string } | null; // signed-in user, null = signed out
  isAdmin?: boolean;
  signInError?: { message: string } | null;
  rpc?: Record<string, Answer>;
  tables?: Record<string, Partial<Record<Operation, Answer>>>;
};

const FILTERS = [
  "eq",
  "neq",
  "in",
  "not",
  "gte",
  "lte",
  "order",
  "limit",
  "single",
  "maybeSingle",
  "returns",
  "overrideTypes",
] as const;

export function createFakeSupabase(options: FakeSupabaseOptions = {}) {
  const queries: Query[] = [];
  // The column list of every read, by table (U-14: never "*").
  const columnsRead: { table: string; columns: unknown }[] = [];
  const rpcCalls: { name: string; args: unknown }[] = [];
  const removedPhotos: string[][] = [];

  const answer = (a: Answer | undefined, query: Query): Response =>
    (typeof a === "function" ? a(query) : a) ?? { data: null, error: null };

  function from(table: string) {
    const query: Query = { table, operation: "select", values: undefined, filters: [] };
    let started = false;
    const builder: Record<string, unknown> = {};
    const start = (operation: Operation) =>
      function (values?: unknown) {
        if (!started) {
          started = true;
          query.operation = operation;
          query.values = operation === "select" ? undefined : values;
          if (operation === "select") columnsRead.push({ table, columns: values });
          queries.push(query);
        } else if (operation === "select") {
          // .select() after a write: the columns the write returns.
          query.filters.push(["select", values]);
        }
        return builder;
      };
    for (const op of ["select", "insert", "update", "delete", "upsert"] as const) {
      builder[op] = start(op);
    }
    for (const f of FILTERS) {
      builder[f] = (...args: unknown[]) => {
        query.filters.push([f, ...args]);
        return builder;
      };
    }
    builder.then = (resolve: (r: Response) => unknown, reject: (e: unknown) => unknown) => {
      try {
        const r = answer(options.tables?.[table]?.[query.operation], query);
        return Promise.resolve(resolve({ data: null, error: null, count: null, ...r }));
      } catch (e) {
        return Promise.resolve(reject(e));
      }
    };
    return builder;
  }

  const auth = {
    getUser: vi.fn(() => Promise.resolve({ data: { user: options.user ?? null }, error: null })),
    signOut: vi.fn(() => Promise.resolve({ error: null })),
    signInWithPassword: vi.fn(() =>
      Promise.resolve({ data: {}, error: options.signInError ?? null }),
    ),
  };

  const client = {
    from,
    auth,
    rpc: vi.fn((name: string, args?: unknown) => {
      rpcCalls.push({ name, args });
      if (name === "is_admin" && !options.rpc?.is_admin) {
        return Promise.resolve({ data: options.isAdmin ?? false, error: null });
      }
      const query: Query = { table: name, operation: "select", values: args, filters: [] };
      return Promise.resolve({ data: null, error: null, ...answer(options.rpc?.[name], query) });
    }),
    storage: {
      from: () => ({
        remove: vi.fn((paths: string[]) => {
          removedPhotos.push(paths);
          return Promise.resolve({ data: [], error: null });
        }),
      }),
    },
  };

  return {
    client,
    auth,
    queries,
    columnsRead,
    rpcCalls,
    removedPhotos,
    // Everything that would have changed stored data.
    writes: () => queries.filter((q) => q.operation !== "select"),
  };
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>;

// A signed-in admin, a signed-in user who is not an admin, and nobody.
export const ADMIN = { user: { id: "admin-user" }, isAdmin: true } as const;
export const NOT_ADMIN = { user: { id: "other-user" }, isAdmin: false } as const;
export const SIGNED_OUT = { user: null } as const;
