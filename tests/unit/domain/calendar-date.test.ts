import { describe, expect, it } from "vitest";
import { parseCalendarDate } from "../../../src/domain/shared/calendar-date.js";
import { ValidationError } from "../../../src/domain/shared/domain-error.js";

describe("data de calendário", () => {
  it.each(["2027-01-31", "2027-12-31", "2028-02-29"])("aceita %s", (value) => {
    expect(parseCalendarDate(value)).toBe(value);
  });

  it.each([
    ["29/fev em ano não bissexto", "2027-02-29"],
    ["30 de fevereiro", "2027-02-30"],
    ["31 de abril", "2027-04-31"],
    ["mês 13", "2027-13-01"],
    ["dia zero", "2027-01-00"],
    ["formato brasileiro", "31/01/2027"],
    ["data com hora", "2027-01-31T10:00:00Z"],
    ["texto vazio", ""],
  ])("recusa %s", (_case, value) => {
    expect(() => parseCalendarDate(value)).toThrow(ValidationError);
  });
});
