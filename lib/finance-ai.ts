export type FinanceAiMessage = {
  role: "user" | "model";
  content: string;
};

export type FinanceAiDraft = {
  title: string;
  category: string;
  date: string;
  amount: number;
  type: "income" | "expense";
  accountId: string;
};

export type FinanceAiReply = {
  reply: string;
  transactionDraft: FinanceAiDraft | null;
};

export function parseFinanceAiReply(
  value: unknown,
  validAccountIds: ReadonlySet<string>,
): FinanceAiReply | null {
  if (typeof value !== "object" || value === null) return null;

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.reply !== "string" || candidate.reply.length === 0) {
    return null;
  }

  const reply = candidate.reply.slice(0, 1200);
  const rawDraft = candidate.transactionDraft;
  if (rawDraft === null || rawDraft === undefined) {
    return { reply, transactionDraft: null };
  }
  if (typeof rawDraft !== "object") {
    return { reply, transactionDraft: null };
  }

  const draft = rawDraft as Record<string, unknown>;
  const title = typeof draft.title === "string" ? draft.title.trim() : "";
  const category = typeof draft.category === "string" ? draft.category.trim() : "";
  const date = typeof draft.date === "string" ? draft.date : "";
  const amount = typeof draft.amount === "number" ? draft.amount : Number.NaN;
  const type = draft.type;
  const accountId = typeof draft.accountId === "string" ? draft.accountId : "";

  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) &&
    new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date;

  if (
    !title ||
    title.length > 120 ||
    !category ||
    category.length > 80 ||
    !validDate ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    (type !== "income" && type !== "expense") ||
    !validAccountIds.has(accountId)
  ) {
    return { reply, transactionDraft: null };
  }

  return {
    reply,
    transactionDraft: { title, category, date, amount, type, accountId },
  };
}
