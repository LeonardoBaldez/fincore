import type { RecurrenceRepository } from "../domain/recurrence/recurrence-repository.js";
import {
  createRecurrence,
  editRecurrence,
  planOccurrences,
  type RecurrenceChanges,
  type RecurrenceDetails,
} from "../domain/recurrence/recurrence.js";
import { NotFoundError } from "../domain/shared/domain-error.js";
import type { YearMonth } from "../domain/shared/year-month.js";

export class RecurrenceService {
  constructor(private readonly repository: RecurrenceRepository) {}

  async create(details: RecurrenceDetails) {
    const recurrence = createRecurrence(details);
    await this.repository.create(recurrence);
    return recurrence;
  }

  list() {
    return this.repository.list();
  }

  async get(id: string) {
    const recurrence = await this.repository.findById(id);
    if (!recurrence) throw recurrenceNotFound();
    return recurrence;
  }

  async edit(id: string, changes: RecurrenceChanges) {
    const edited = editRecurrence(await this.get(id), changes);
    if (!(await this.repository.update(edited))) throw recurrenceNotFound();
    return edited;
  }

  async delete(id: string) {
    if (!(await this.repository.delete(id))) throw recurrenceNotFound();
  }

  async generate(id: string, from: YearMonth, to: YearMonth) {
    const planned = planOccurrences(await this.get(id), from, to);
    const saved = await this.repository.saveNewOccurrences(id, planned);
    const savedMonths = new Set(saved.map(({ competence }) => competence));
    return {
      created: saved.map(({ transaction }) => transaction),
      alreadyGeneratedMonths: planned
        .map(({ competence }) => competence)
        .filter((month) => !savedMonths.has(month)),
    };
  }
}

function recurrenceNotFound() {
  return new NotFoundError("Recorrência não encontrada.");
}
