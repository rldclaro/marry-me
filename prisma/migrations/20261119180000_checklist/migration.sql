-- CreateEnum
CREATE TYPE "FaseChecklist" AS ENUM ('DOZE_MESES', 'DEZ_MESES', 'OITO_MESES', 'SEIS_MESES', 'QUATRO_MESES', 'DOIS_MESES', 'UM_MES', 'NA_SEMANA');

-- CreateTable
CREATE TABLE "Tarefa" (
    "id" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "fase" "FaseChecklist" NOT NULL,
    "titulo" TEXT NOT NULL,
    "concluida" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL,

    CONSTRAINT "Tarefa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Tarefa_casamentoId_idx" ON "Tarefa"("casamentoId");

-- AddForeignKey
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
