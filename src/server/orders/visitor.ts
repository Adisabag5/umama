import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { ipNetwork } from "@/core/ip-network";
import { supabaseSecretKey } from "@/server/env";

// Who is ordering, for the hourly limit per internet connection (0005): a
// keyed hash of the address, so the address itself is never stored or logged.
// Vercel writes x-forwarded-for itself and drops what the caller sent; on
// another host, check that before trusting it. Null when there is no address:
// the order is then limited by phone number only.
export async function visitorId(): Promise<string | null> {
  const address = (await headers()).get("x-forwarded-for")?.split(",")[0];
  const network = address ? ipNetwork(address) : null;
  if (!network) return null;
  return createHmac("sha256", supabaseSecretKey()).update(`visitor:${network}`).digest("hex");
}
