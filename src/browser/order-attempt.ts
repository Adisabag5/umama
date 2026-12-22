import "client-only";

// The id of the order being placed. Every retry of one order sends the same
// id, so the database saves it once (supabase/migrations/0005). It is kept
// for this browser tab, so it also survives a page reload after a dropped
// connection; where storage is blocked it lasts until the page is left.
const KEY = "umama.orderAttempt";
let inMemory: string | null = null;

// The id of the order not yet confirmed, or a new one.
export function currentOrderAttempt(): string {
  const id = read() ?? crypto.randomUUID();
  inMemory = id;
  try {
    sessionStorage.setItem(KEY, id);
  } catch {
    // Storage is blocked or full: inMemory is enough for this page.
  }
  return id;
}

// The order is confirmed: the next one is a new order.
export function endOrderAttempt(): void {
  inMemory = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: nothing was kept there.
  }
}

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY) ?? inMemory;
  } catch {
    return inMemory;
  }
}
