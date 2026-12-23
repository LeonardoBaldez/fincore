import { execSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./test-database.js";

/** Cria o banco de testes, se preciso, e aplica as migrations. */
export default function setup() {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: "pipe",
  });
}
