import type { RecurrenceRepository } from "../domain/recurrence/recurrence-repository.js";
import type { Occurrence, Recurrence } from "../domain/recurrence/recurrence.js";
import type { PrismaClient, Recurrence as RecurrenceRow } from "../generated/prisma/client.js";
import { toCalendarDate, toDate } from "./date-columns.js";
import { toTransactionColumns } from "./prisma-transaction-repository.js";

export class PrismaRecurrenceRepository implements RecurrenceRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(recurrence: Recurrence) {
    await this.prisma.recurrence.create({ data: toColumns(recurrence) });
  }

  async findById(id: string) {
    const row = await this.prisma.recurrence.findUnique({ where: { id } });
    return row && toRecurrence(row);
  }

  async list() {
    const rows = await this.prisma.recurrence.findMany({
      orderBy: [{ description: "asc" }, { id: "asc" }],
    });
    return rows.map(toRecurrence);
  }

  async update(recurrence: Recurrence) {
    const { id, ...data } = toColumns(recurrence);
    const { count } = await this.prisma.recurrence.updateMany({ where: { id }, data });
    return count > 0;
  }

  async delete(id: string) {
    const { count } = await this.prisma.recurrence.deleteMany({ where: { id } });
    return count > 0;
  }

  async saveNewOccurrences(recurrenceId: string, occurrences: Occurrence[]) {
    return this.prisma.$transaction(async (tx) => {
      // A chave primária (recorrência, mês) decide quem é novo, mesmo em gerações simultâneas.
      const reserved = await tx.recurrenceOccurrence.createManyAndReturn({
        data: occurrences.map(({ competence }) => ({ recurrenceId, competence })),
        skipDuplicates: true,
        select: { competence: true },
      });
      const newMonths = new Set(reserved.map(({ competence }) => competence));
      const created = occurrences.filter(({ competence }) => newMonths.has(competence));

      await tx.transaction.createMany({
        data: created.map(({ transaction }) => toTransactionColumns(transaction)),
      });
      for (const { competence, transaction } of created) {
        await tx.recurrenceOccurrence.update({
          where: { recurrenceId_competence: { recurrenceId, competence } },
          data: { transactionId: transaction.id },
        });
      }
      return created;
    });
  }
}

function toColumns({ startDate, ...fields }: Recurrence) {
  return { ...fields, startDate: toDate(startDate) };
}

function toRecurrence({ startDate, ...fields }: RecurrenceRow): Recurrence {
  return { ...fields, startDate: toCalendarDate(startDate) };
}
