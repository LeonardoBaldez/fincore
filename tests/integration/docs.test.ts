import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";
import { InMemoryTransactionRepository } from "../support/in-memory-transaction-repository.js";

describe("documentação da API", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp({ transactionRepository: new InMemoryTransactionRepository() });
  });

  afterAll(async () => {
    await app.close();
  });

  it("expõe a especificação OpenAPI", async () => {
    const response = await app.inject({ method: "GET", url: "/docs/json" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      openapi: expect.stringMatching(/^3\./),
      info: { title: "FinCore API" },
    });
  });
});
