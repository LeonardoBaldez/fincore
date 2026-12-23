export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://fincore:fincore@localhost:5432/fincore_test";

// Os testes apagam todas as tabelas: esta trava evita apagar o banco de desenvolvimento.
if (!new URL(TEST_DATABASE_URL).pathname.endsWith("_test")) {
  throw new Error("O nome do banco de testes deve terminar em _test.");
}
