import {
  buildAccountStatement,
  type AccountSituation,
} from "../domain/account/account-statement.js";
import type { CalendarDate } from "../domain/shared/calendar-date.js";
import type { TransactionRepository } from "../domain/transaction/transaction-repository.js";

export class AccountService {
  constructor(
    private readonly repository: TransactionRepository,
    private readonly today: () => CalendarDate,
  ) {}

  async getStatement(situation: AccountSituation, referenceDate = this.today()) {
    const status = situation === "SETTLED" ? "SETTLED" : "PENDING";
    const transactions = await this.repository.list({ status });
    return buildAccountStatement(transactions, situation, referenceDate);
  }
}
