/*
  Warnings:

  - You are about to alter the column `descricao` on the `Recurso` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(500)`.
  - You are about to alter the column `nome` on the `Utilizador` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(80)`.

*/
-- AlterTable
ALTER TABLE "Recurso" ALTER COLUMN "descricao" SET DATA TYPE VARCHAR(500);

-- AlterTable
ALTER TABLE "Utilizador" ALTER COLUMN "nome" SET DATA TYPE VARCHAR(80);

-- CreateTable
CREATE TABLE "WebhookSubscricao" (
    "id" SERIAL NOT NULL,
    "url" VARCHAR(200) NOT NULL,
    "eventos" VARCHAR(100)[],
    "segredo" VARCHAR(100) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoPorId" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookSubscricao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEntrega" (
    "id" SERIAL NOT NULL,
    "subscricaoId" INTEGER NOT NULL,
    "evento" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "codigoHttp" INTEGER,
    "tentativa" INTEGER NOT NULL DEFAULT 1,
    "sucesso" BOOLEAN NOT NULL DEFAULT false,
    "erro" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEntrega_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "WebhookSubscricao" ADD CONSTRAINT "WebhookSubscricao_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookEntrega" ADD CONSTRAINT "WebhookEntrega_subscricaoId_fkey" FOREIGN KEY ("subscricaoId") REFERENCES "WebhookSubscricao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
