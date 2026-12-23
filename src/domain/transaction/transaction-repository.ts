import type { CalendarDate } from "../shared/calendar-date.js";
import type { EntryType } from "../shared/entry-fields.js";
import type { Transaction, TransactionStatus } from "./transaction.js";

/** Critérios combinados com "e". Os limites de data são inclusivos. */
export interface TransactionFilter {
  type?: EntryType | undefined;
  status?: TransactionStatus | undefined;
  category?: string | undefined;
  dueFrom?: CalendarDate | undefined;
  dueTo?: CalendarDate | undefined;
  settledFrom?: CalendarDate | undefined;
  settledTo?: CalendarDate | undefined;
}

export interface TransactionRepository {
  create(transaction: Transaction): Promise<void>;
  findById(id: string): Promise<Transaction | null>;
  /** Ordenada por data de vencimento. */
  list(filter?: TransactionFilter): Promise<Transaction[]>;
  /** Grava só os campos editáveis. Retorna false se a transação foi liquidada ou removida. */
  saveDetails(transaction: Transaction): Promise<boolean>;
  /** Grava status e data de liquidação só se ainda estiver pendente. Retorna se gravou. */
  saveStatus(transaction: Transaction): Promise<boolean>;
  /** Retorna false se a transação não existe. */
  delete(id: string): Promise<boolean>;
}
