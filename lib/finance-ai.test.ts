import { describe, expect, it } from "vitest";
import { parseFinanceAiReply } from "./finance-ai";

const accountIds = new Set(["account-1"]);

describe("parseFinanceAiReply", () => {
  it("accepts a complete draft linked to a known account", () => {
    expect(parseFinanceAiReply({
      reply: "Saya menyiapkan transaksi.",
      transactionDraft: {
        title: "Kopi",
        category: "Makanan",
        date: "2026-12-11",
        amount: 25000,
        type: "expense",
        accountId: "account-1",
      },
    }, accountIds)).toEqual({
      reply: "Saya menyiapkan transaksi.",
      transactionDraft: {
        title: "Kopi",
        category: "Makanan",
        date: "2026-12-11",
        amount: 25000,
        type: "expense",
        accountId: "account-1",
      },
    });
  });

  it("does not create a draft for an unknown account", () => {
    const result = parseFinanceAiReply({
      reply: "Rekening belum jelas.",
      transactionDraft: {
        title: "Kopi",
        category: "Makanan",
        date: "2026-12-11",
        amount: 25000,
        type: "expense",
        accountId: "not-owned",
      },
    }, accountIds);

    expect(result?.transactionDraft).toBeNull();
  });

  it("rejects invalid amounts and dates", () => {
    const invalidAmount = parseFinanceAiReply({
      reply: "Nominal tidak valid.",
      transactionDraft: {
        title: "Kopi", category: "Makanan", date: "2026-12-11",
        amount: -1, type: "expense", accountId: "account-1",
      },
    }, accountIds);
    const invalidDate = parseFinanceAiReply({
      reply: "Tanggal tidak valid.",
      transactionDraft: {
        title: "Kopi", category: "Makanan", date: "2026-02-31",
        amount: 25000, type: "expense", accountId: "account-1",
      },
    }, accountIds);

    expect(invalidAmount?.transactionDraft).toBeNull();
    expect(invalidDate?.transactionDraft).toBeNull();
  });

  it("rejects malformed model responses", () => {
    expect(parseFinanceAiReply(null, accountIds)).toBeNull();
    expect(parseFinanceAiReply({ reply: "" }, accountIds)).toBeNull();
  });
});
