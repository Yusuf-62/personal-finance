export type Allocation = {
  id: string;
  name: string;
  amount: number;
};

export function sumAmounts(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function getUnallocatedBalance(totalBalance: number, allocations: Allocation[]): number {
  if (!Number.isSafeInteger(totalBalance) || totalBalance < 0) {
    throw new Error("Total balance must be a non-negative safe integer.");
  }
  const allocated = sumAmounts(allocations.map((item) => item.amount));
  if (!Number.isSafeInteger(allocated) || allocated < 0) {
    throw new Error("Allocation total must be a non-negative safe integer.");
  }
  return totalBalance - allocated;
}

export function formatIDR(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Amount must be a safe integer in Rupiah.");
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}