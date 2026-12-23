import type { CalendarDate } from "../shared/calendar-date.js";
import { isOverdue, type Transaction } from "../transaction/transaction.js";

export const ACCOUNT_SITUATIONS = ["PENDING", "OVERDUE", "SETTLED"] as const;
export type AccountSituation = (typeof ACCOUNT_SITUATIONS)[number];

export interface AccountGroup {
  totalCents: number;
  items: Transaction[];
}

export interface AccountStatement {
  situation: AccountSituation;
  referenceDate: CalendarDate;
  payable: AccountGroup;
  receivable: AccountGroup;
}

export function buildAccountStatement(
  transactions: Transaction[],
  situation: AccountSituation,
  referenceDate: CalendarDate,
): AccountStatement {
  const items = transactions.filter((item) => situationOf(item, referenceDate) === situation);
  return {
    situation,
    referenceDate,
    payable: group(items.filter((item) => item.type === "EXPENSE")),
    receivable: group(items.filter((item) => item.type === "INCOME")),
  };
}

function situationOf(transaction: Transaction, referenceDate: CalendarDate) {
  return isOverdue(transaction, referenceDate) ? "OVERDUE" : transaction.status;
}

function group(items: Transaction[]): AccountGroup {
  return { totalCents: items.reduce((sum, item) => sum + item.amountCents, 0), items };
}
