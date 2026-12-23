-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "transaction_type" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "transaction_status" AS ENUM ('PENDING', 'SETTLED', 'CANCELED');

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "type" "transaction_type" NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "due_date" DATE NOT NULL,
    "status" "transaction_status" NOT NULL DEFAULT 'PENDING',
    "settlement_date" DATE,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurrences" (
    "id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "type" "transaction_type" NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "day_of_month" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,

    CONSTRAINT "recurrences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurrence_occurrences" (
    "recurrence_id" UUID NOT NULL,
    "competence" TEXT NOT NULL,
    "transaction_id" UUID,

    CONSTRAINT "recurrence_occurrences_pkey" PRIMARY KEY ("recurrence_id","competence")
);

-- CreateIndex
CREATE UNIQUE INDEX "recurrence_occurrences_transaction_id_key" ON "recurrence_occurrences"("transaction_id");

-- AddForeignKey
ALTER TABLE "recurrence_occurrences" ADD CONSTRAINT "recurrence_occurrences_recurrence_id_fkey" FOREIGN KEY ("recurrence_id") REFERENCES "recurrences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurrence_occurrences" ADD CONSTRAINT "recurrence_occurrences_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Regras de integridade que o schema do Prisma não expressa
ALTER TABLE "transactions"
    ADD CONSTRAINT "transactions_amount_positive" CHECK ("amount_cents" > 0),
    ADD CONSTRAINT "transactions_settlement_date_matches_status" CHECK (("status" = 'SETTLED') = ("settlement_date" IS NOT NULL));

ALTER TABLE "recurrences"
    ADD CONSTRAINT "recurrences_amount_positive" CHECK ("amount_cents" > 0),
    ADD CONSTRAINT "recurrences_day_of_month_valid" CHECK ("day_of_month" BETWEEN 1 AND 31);
