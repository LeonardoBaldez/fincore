import type { Occurrence, Recurrence } from "./recurrence.js";

export interface RecurrenceRepository {
  create(recurrence: Recurrence): Promise<void>;
  findById(id: string): Promise<Recurrence | null>;
  /** Ordenada por descrição. */
  list(): Promise<Recurrence[]>;
  /** Retorna false se a recorrência não existe mais. */
  update(recurrence: Recurrence): Promise<boolean>;
  /** Não remove as transações já geradas. Retorna false se a recorrência não existe. */
  delete(id: string): Promise<boolean>;
  /**
   * Grava, por inteiro ou nada, só os meses ainda não gerados, e devolve o que gravou.
   * Um mês gerado continua contando mesmo que a transação tenha sido removida.
   */
  saveNewOccurrences(recurrenceId: string, occurrences: Occurrence[]): Promise<Occurrence[]>;
}
