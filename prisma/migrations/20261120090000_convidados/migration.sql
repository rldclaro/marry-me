-- CreateEnum
CREATE TYPE "StatusConvidado" AS ENUM ('PENDENTE', 'CONFIRMADO', 'RECUSADO');

-- CreateTable
CREATE TABLE "Convidado" (
    "id" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "status" "StatusConvidado" NOT NULL DEFAULT 'PENDENTE',
    "mesa" TEXT,
    "presente" BOOLEAN NOT NULL DEFAULT false,
    "observacao" TEXT,

    CONSTRAINT "Convidado_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Convidado_casamentoId_idx" ON "Convidado"("casamentoId");

-- AddForeignKey
ALTER TABLE "Convidado" ADD CONSTRAINT "Convidado_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
