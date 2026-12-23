import type { CalendarDate } from "../domain/shared/calendar-date.js";
import type {
  TransactionFilter,
  TransactionRepository,
} from "../domain/transaction/transaction-repository.js";
import type { Transaction, TransactionDetails } from "../domain/transaction/transaction.js";
import type {
  Prisma,
  PrismaClient,
  Transaction as TransactionRow,
} from "../generated/prisma/client.js";

export class PrismaTransactionRepository implements TransactionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(transaction: Transaction) {
    const { id, status, settlementDate } = transaction;
    await this.prisma.transaction.create({
      data: {
        id,
        ...toDetailColumns(transaction),
        status,
        settlementDate: toNullableDate(settlementDate),
      },
    });
  }

  async findById(id: string) {
    const row = await this.prisma.transaction.findUnique({ where: { id } });
    return row && toTransaction(row);
  }

  async list(filter: TransactionFilter = {}) {
    const rows = await this.prisma.transaction.findMany({
      where: toWhere(filter),
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    });
    return rows.map(toTransaction);
  }

  async saveDetails(transaction: Transaction) {
    const { count } = await this.prisma.transaction.updateMany({
      where: { id: transaction.id, status: { not: "SETTLED" } },
      data: toDetailColumns(transaction),
    });
    return count > 0;
  }

  async saveStatus({ id, status, settlementDate }: Transaction) {
    const { count } = await this.prisma.transaction.updateMany({
      where: { id, status: "PENDING" },
      data: { status, settlementDate: toNullableDate(settlementDate) },
    });
    return count > 0;
  }

  async delete(id: string) {
    const { count } = await this.prisma.transaction.deleteMany({ where: { id } });
    return count > 0;
  }
}

function toWhere(filter: TransactionFilter): Prisma.TransactionWhereInput {
  const { type, status, category, dueFrom, dueTo, settledFrom, settledTo } = filter;
  return {
    ...(type && { type }),
    ...(status && { status }),
    ...(category && { category }),
    ...((dueFrom || dueTo) && { dueDate: toDateRange(dueFrom, dueTo) }),
    ...((settledFrom || settledTo) && { settlementDate: toDateRange(settledFrom, settledTo) }),
  };
}

function toDateRange(from?: CalendarDate, to?: CalendarDate) {
  return { ...(from && { gte: toDate(from) }), ...(to && { lte: toDate(to) }) };
}

function toDetailColumns(details: TransactionDetails) {
  const { description, category, type, amountCents, dueDate } = details;
  return { description, category, type, amountCents, dueDate: toDate(dueDate) };
}

function toTransaction(row: TransactionRow): Transaction {
  return {
    ...row,
    dueDate: toCalendarDate(row.dueDate),
    settlementDate: row.settlementDate && toCalendarDate(row.settlementDate),
  };
}

/** O Prisma representa colunas DATE como meia-noite em UTC. */
function toDate(value: CalendarDate) {
  return new Date(`${value}T00:00:00Z`);
}

function toNullableDate(value: CalendarDate | null) {
  return value === null ? null : toDate(value);
}

function toCalendarDate(value: Date): CalendarDate {
  return value.toISOString().slice(0, 10);
}
