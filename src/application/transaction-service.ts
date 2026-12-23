import { ConflictError, NotFoundError } from "../domain/shared/domain-error.js";
import type { TransactionRepository } from "../domain/transaction/transaction-repository.js";
import {
  cancelTransaction,
  createTransaction,
  editTransaction,
  type TransactionChanges,
  type TransactionDetails,
} from "../domain/transaction/transaction.js";

export class TransactionService {
  constructor(private readonly repository: TransactionRepository) {}

  async create(details: TransactionDetails) {
    const transaction = createTransaction(details);
    await this.repository.create(transaction);
    return transaction;
  }

  list() {
    return this.repository.list();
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
    const canceled = cancelTransaction(await this.get(id));
    if (!(await this.repository.saveStatus(canceled))) throw changedMeanwhile();
    return canceled;
  }

  async delete(id: string) {
    if (!(await this.repository.delete(id))) throw transactionNotFound();
  }
}

function changedMeanwhile() {
  return new ConflictError("A transação mudou durante a operação. Consulte-a e tente de novo.");
}

function transactionNotFound() {
  return new NotFoundError("Transação não encontrada.");
}
