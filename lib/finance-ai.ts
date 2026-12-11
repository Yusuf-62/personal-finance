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

  const rawDraft = candidate.transactionDraft;
  if (rawDraft === null || rawDraft === undefined) {
    return { reply: candidate.reply.slice(0, 1200), transactionDraft: null };
  }

  if (typeof rawDraft !== "object") {
    return { reply: candidate.reply.slice(0, 1200), transactionDraft: null };
  }

  const draft = rawDraft as Record<string, unknown>;
  const validDate =
    typeof draft.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(draft.date) &&
    !Number.isNaN(Date.parse(`${draft.date}T00:00:00.000Z`)) &&
    new Date(`${draft.date}T00:00:00.000Z`).toISOString().slice(0, 10) === draft.date;

  const validDraft =
    typeof draft.title === "string" &&
    draft.title.trim().length > 0 &&
    draft.title.length <= 120 &&
    typeof draft.category === "string" &&
    draft.category.trim().length > 0 &&
    draft.category.length <= 80 &&
    validDate &&
    typeof draft.amount === "number" &&
    Number.isSafeInteger(draft.amount) &&
    draft.amount > 0 &&
    (draft.type === "income" || draft.type === "expense") &&
    typeof draft.accountId === "string" &&
    validAccountIds.has(draft.accountId);

  if (!validDraft) {
    return { reply: candidate.reply.slice(0, 1200), transactionDraft: null };
  }

  return {
    reply: candidate.reply.slice(0, 1200),
    transactionDraft: {
      title: draft.title.trim(),
      category: draft.category.trim(),
      date: draft.date,
      amount: draft.amount,
      type: draft.type,
      accountId: draft.accountId,
    },
  };
}
