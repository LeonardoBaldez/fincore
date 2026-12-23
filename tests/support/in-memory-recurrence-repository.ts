import type { RecurrenceRepository } from "../../src/domain/recurrence/recurrence-repository.js";
import type { Occurrence, Recurrence } from "../../src/domain/recurrence/recurrence.js";
import type { TransactionRepository } from "../../src/domain/transaction/transaction-repository.js";

export class InMemoryRecurrenceRepository implements RecurrenceRepository {
  private readonly items = new Map<string, Recurrence>();
  private readonly generated = new Set<string>();

  constructor(private readonly transactions: TransactionRepository) {}

  async create(recurrence: Recurrence) {
    this.items.set(recurrence.id, recurrence);
  }

  async findById(id: string) {
    return this.items.get(id) ?? null;
  }

  async list() {
    return [...this.items.values()].sort((a, b) => a.description.localeCompare(b.description));
  }

  async update(recurrence: Recurrence) {
    if (!this.items.has(recurrence.id)) return false;
    this.items.set(recurrence.id, recurrence);
    return true;
  }

  async delete(id: string) {
    return this.items.delete(id);
  }

  async saveNewOccurrences(recurrenceId: string, occurrences: Occurrence[]) {
    const keyOf = ({ competence }: Occurrence) => `${recurrenceId}/${competence}`;
    const created = occurrences.filter((item) => !this.generated.has(keyOf(item)));
    for (const occurrence of created) {
      this.generated.add(keyOf(occurrence));
      await this.transactions.create(occurrence.transaction);
    }
    return created;
  }
}
