-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('OWNER', 'PARCEIRO');

-- CreateEnum
CREATE TYPE "Categoria" AS ENUM ('ESPACO', 'ALIMENTACAO', 'DECORACAO', 'FOTOGRAFIA', 'CERIMONIAL', 'VESTUARIO', 'MUSICA', 'ALIANCAS', 'CONVITES', 'CELEBRANTE', 'OUTROS');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Casamento" (
    "id" TEXT NOT NULL,
    "nomeNoivo1" TEXT NOT NULL,
    "nomeNoivo2" TEXT NOT NULL,
    "dataCasamento" DATE,
    "orcamentoPlanejado" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Casamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "papel" "Papel" NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contrato" (
    "id" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "fornecedor" TEXT NOT NULL,
    "categoria" "Categoria" NOT NULL,
    "valorTotal" DECIMAL(12,2) NOT NULL,
    "entrada" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "diaVencimento" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contrato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parcela" (
    "id" TEXT NOT NULL,
    "contratoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "vencimento" DATE NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "dataPagamento" TIMESTAMP(3),

    CONSTRAINT "Parcela_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Membership_casamentoId_idx" ON "Membership"("casamentoId");

-- CreateIndex
CREATE UNIQUE INDEX "Membership_userId_casamentoId_key" ON "Membership"("userId", "casamentoId");

-- CreateIndex
CREATE INDEX "Contrato_casamentoId_idx" ON "Contrato"("casamentoId");

-- CreateIndex
CREATE INDEX "Parcela_contratoId_idx" ON "Parcela"("contratoId");

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contrato" ADD CONSTRAINT "Contrato_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Parcela" ADD CONSTRAINT "Parcela_contratoId_fkey" FOREIGN KEY ("contratoId") REFERENCES "Contrato"("id") ON DELETE CASCADE ON UPDATE CASCADE;
