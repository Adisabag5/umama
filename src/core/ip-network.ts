// The part of an internet address that stands for one connection. An IPv4
// address is one connection. An IPv6 connection gets a whole /64 block and can
// use any address in it, so only the block (the first four groups) counts.
export function ipNetwork(address: string): string | null {
  const ip = address.trim().toLowerCase();
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip)?.[1];
  if (v4) return v4;
  if (!/^[0-9a-f:]+$/.test(ip) || !ip.includes(":")) return null;
  const [head = "", tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - start.length - end.length);
  const groups = [...start, ...Array.from({ length: zeros }, () => "0"), ...end];
  if (groups.length !== 8) return null;
  return groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ""))
    .join(":");
}
