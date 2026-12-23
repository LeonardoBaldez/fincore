import { buildCashFlow, parsePeriod } from "../domain/report/cash-flow.js";
import type { CalendarDate } from "../domain/shared/calendar-date.js";
import type { TransactionRepository } from "../domain/transaction/transaction-repository.js";

export class ReportService {
  constructor(private readonly repository: TransactionRepository) {}

  async getCashFlow(from: CalendarDate, to: CalendarDate, category?: string) {
    const period = parsePeriod(from, to);
    const [settled, pending] = await Promise.all([
      this.repository.list({ status: "SETTLED", settledFrom: from, settledTo: to, category }),
      this.repository.list({ status: "PENDING", dueTo: to, category }),
    ]);
    return buildCashFlow([...settled, ...pending], period);
  }
}
