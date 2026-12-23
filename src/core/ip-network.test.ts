import { describe, expect, it } from "vitest";
import { ipNetwork } from "./ip-network";

describe("ipNetwork", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    [" 203.0.113.7 ", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:aaaa:bbbb:cccc:dddd", "2001:db8:1:2"],
    ["2001:0DB8:0001:0002::1", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["::1", "0:0:0:0"],
  ])("reads %s as %s", (address, network) => {
    expect(ipNetwork(address)).toBe(network);
  });

  it.each(["", "unknown", "2001:db8:1", "<script>"])("refuses %s", (address) => {
    expect(ipNetwork(address)).toBeNull();
  });
});
