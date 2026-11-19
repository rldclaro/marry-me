-- CreateEnum
CREATE TYPE "Tema" AS ENUM ('ROSE', 'AZUL', 'VERDE', 'DOURADO');

-- AlterTable
ALTER TABLE "Casamento" ADD COLUMN     "tema" "Tema" NOT NULL DEFAULT 'ROSE';

-- CreateTable
CREATE TABLE "Convite" (
    "id" TEXT NOT NULL,
    "casamentoId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "criadoPorId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "aceitoEm" TIMESTAMP(3),
    "aceitoPorId" TEXT,
    "canceladoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Convite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Convite_tokenHash_key" ON "Convite"("tokenHash");

-- CreateIndex
CREATE INDEX "Convite_casamentoId_idx" ON "Convite"("casamentoId");

-- CreateIndex
CREATE INDEX "Convite_email_idx" ON "Convite"("email");

-- AddForeignKey
ALTER TABLE "Convite" ADD CONSTRAINT "Convite_casamentoId_fkey" FOREIGN KEY ("casamentoId") REFERENCES "Casamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Convite" ADD CONSTRAINT "Convite_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Convite" ADD CONSTRAINT "Convite_aceitoPorId_fkey" FOREIGN KEY ("aceitoPorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
