import type { CalendarDate } from "../domain/shared/calendar-date.js";
import { ConflictError, NotFoundError } from "../domain/shared/domain-error.js";
import type {
  TransactionFilter,
  TransactionRepository,
} from "../domain/transaction/transaction-repository.js";
import {
  cancelTransaction,
  createTransaction,
  editTransaction,
  settleTransaction,
  type Transaction,
  type TransactionChanges,
  type TransactionDetails,
} from "../domain/transaction/transaction.js";

export class TransactionService {
  constructor(
    private readonly repository: TransactionRepository,
    private readonly today: () => CalendarDate,
  ) {}

  async create(details: TransactionDetails) {
    const transaction = createTransaction(details);
    await this.repository.create(transaction);
    return transaction;
  }

  list(filter: TransactionFilter = {}) {
    return this.repository.list(filter);
  }

  async get(id: string) {
    const transaction = await this.repository.findById(id);
    if (!transaction) throw transactionNotFound();
    return transaction;
  }

  async edit(id: string, changes: TransactionChanges) {
    const edited = editTransaction(await this.get(id), changes);
    if (!(await this.repository.saveDetails(edited))) throw changedMeanwhile();
    return edited;
  }

  async cancel(id: string) {
    return this.saveStatus(cancelTransaction(await this.get(id)));
  }

  async settle(id: string, settlementDate?: CalendarDate) {
    const today = this.today();
    return this.saveStatus(settleTransaction(await this.get(id), settlementDate ?? today, today));
  }

  async delete(id: string) {
    if (!(await this.repository.delete(id))) throw transactionNotFound();
  }

  /** O banco confere de novo se está pendente: é o que barra duas operações simultâneas. */
  private async saveStatus(transaction: Transaction) {
    if (!(await this.repository.saveStatus(transaction))) throw changedMeanwhile();
    return transaction;
  }
}

function changedMeanwhile() {
  return new ConflictError("A transação mudou durante a operação. Consulte-a e tente de novo.");
}

function transactionNotFound() {
  return new NotFoundError("Transação não encontrada.");
}
