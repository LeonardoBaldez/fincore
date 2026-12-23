import { describe, expect, it } from "vitest";
import { todayInBrasilia } from "../../../src/application/clock.js";

describe("hoje em Brasília (D22)", () => {
  it.each([
    ["22h30 em Brasília, já dia seguinte em UTC", "2027-01-11T01:30:00Z", "2027-01-10"],
    ["um minuto antes da meia-noite", "2027-01-11T02:59:00Z", "2027-01-10"],
    ["meia-noite em ponto", "2027-01-11T03:00:00Z", "2027-01-11"],
  ])("%s", (_case, instant, expected) => {
    expect(todayInBrasilia(new Date(instant))).toBe(expected);
  });
});
