import type { TransactionRepository } from "../../src/domain/transaction/transaction-repository.js";
import type { Transaction } from "../../src/domain/transaction/transaction.js";

export class InMemoryTransactionRepository implements TransactionRepository {
  private readonly items = new Map<string, Transaction>();

  async create(transaction: Transaction) {
    this.items.set(transaction.id, transaction);
  }

  async findById(id: string) {
    return this.items.get(id) ?? null;
  }

  async list() {
    return [...this.items.values()].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  /** Grava só os campos editáveis. Retorna false se a transação foi liquidada ou removida. */
  async saveDetails(transaction: Transaction) {
    const current = this.items.get(transaction.id);
    if (!current || current.status === "SETTLED") return false;
    const { status, settlementDate } = current;
    this.items.set(transaction.id, { ...transaction, status, settlementDate });
    return true;
  }

  /** Grava o status só se a transação ainda estiver pendente. */
  async saveStatus(transaction: Transaction) {
    const current = this.items.get(transaction.id);
    if (current?.status !== "PENDING") return false;
    const { status, settlementDate } = transaction;
    this.items.set(transaction.id, { ...current, status, settlementDate });
    return true;
  }

  async delete(id: string) {
    return this.items.delete(id);
  }
}
