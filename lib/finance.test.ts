import { describe, expect, it } from "vitest";
import { formatIDR, getUnallocatedBalance, sumAmounts } from "./finance";

describe("finance utilities", () => {
  it("sums transaction amounts", () => {
    expect(sumAmounts([10000, 25000, 5000])).toBe(40000);
  });

  it("calculates unallocated money", () => {
    expect(getUnallocatedBalance(1000000, [
      { id: "savings", name: "Savings", amount: 300000 },
      { id: "bills", name: "Bills", amount: 200000 },
    ])).toBe(500000);
  });

  it("allows an allocation equal to the total balance", () => {
    expect(getUnallocatedBalance(100000, [
      { id: "all", name: "All money", amount: 100000 },
    ])).toBe(0);
  });

  it("formats IDR without decimals", () => {
    expect(formatIDR(1500000)).toContain("1.500.000");
  });

  it("rejects negative balances", () => {
    expect(() => getUnallocatedBalance(-1, [])).toThrow();
  });
});