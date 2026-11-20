-- CreateEnum
CREATE TYPE "StatusNecessidade" AS ENUM ('ABERTO', 'COBERTO');

-- CreateTable
CREATE TABLE "Necessidade" (
    "id" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" "Categoria",
    "status" "StatusNecessidade" NOT NULL DEFAULT 'ABERTO',

    CONSTRAINT "Necessidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemIncluso" (
    "id" TEXT NOT NULL,
    "contratoId" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" "Categoria",
    "quantidade" INTEGER,
    "necessidadeId" TEXT,

    CONSTRAINT "ItemIncluso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Necessidade_casamentoId_idx" ON "Necessidade"("casamentoId");

-- CreateIndex
CREATE INDEX "ItemIncluso_contratoId_idx" ON "ItemIncluso"("contratoId");

-- CreateIndex
CREATE INDEX "ItemIncluso_necessidadeId_idx" ON "ItemIncluso"("necessidadeId");

-- AddForeignKey
ALTER TABLE "Necessidade" ADD CONSTRAINT "Necessidade_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemIncluso" ADD CONSTRAINT "ItemIncluso_contratoId_fkey" FOREIGN KEY ("contratoId") REFERENCES "Contrato"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemIncluso" ADD CONSTRAINT "ItemIncluso_necessidadeId_fkey" FOREIGN KEY ("necessidadeId") REFERENCES "Necessidade"("id") ON DELETE SET NULL ON UPDATE CASCADE;
