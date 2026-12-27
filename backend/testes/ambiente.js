// Prepara as variáveis de ambiente dos testes. Tem de ser o primeiro require de cada
// ficheiro de teste, antes da app, porque o Prisma e a configuração as leem ao carregar.
require("dotenv/config");

const url = process.env.DATABASE_URL_TESTE;

// Os testes apagam todos os dados. Esta verificação impede que corram na base de desenvolvimento.
if (!url || !new URL(url).pathname.endsWith("_teste")) {
  throw new Error(
    "DATABASE_URL_TESTE tem de existir em backend/.env e apontar para uma base cujo nome acabe em _teste."
  );
}

process.env.DATABASE_URL = url;
// Segredo próprio, para os testes poderem criar tokens e não dependerem do .env de cada um.
process.env.JWT_SEGREDO = "segredo-usado-apenas-nos-testes-automaticos";
process.env.CORS_ORIGEM = "http://localhost:5173";
process.env.WEBHOOK_ANFITRIOES_PERMITIDOS = "localhost,127.0.0.1";
// Os testes escrevem horas de Lisboa, seja qual for o fuso do computador onde correm.
process.env.TZ = "Europe/Lisbon";
