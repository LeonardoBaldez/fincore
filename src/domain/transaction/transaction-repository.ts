import type { Transaction } from "./transaction.js";

export interface TransactionRepository {
  create(transaction: Transaction): Promise<void>;
  findById(id: string): Promise<Transaction | null>;
  /** Ordenada por data de vencimento. */
  list(): Promise<Transaction[]>;
  /** Grava só os campos editáveis. Retorna false se a transação foi liquidada ou removida. */
  saveDetails(transaction: Transaction): Promise<boolean>;
  /** Grava status e data de liquidação só se ainda estiver pendente. Retorna se gravou. */
  saveStatus(transaction: Transaction): Promise<boolean>;
  /** Retorna false se a transação não existe. */
  delete(id: string): Promise<boolean>;
}
