// Carrega as variáveis definidas no ficheiro backend/.env.
require("dotenv/config");

// Lê PORTA e converte-a de texto para número.
// Se PORTA não estiver definida, a API usa a porta 3000.
const porta = Number(process.env.PORTA || 3000);

// Lê a origem permitida para pedidos feitos pelo browser.
const corsOrigem = process.env.CORS_ORIGEM;

// Lê o endereço de ligação à base de dados PostgreSQL.
const databaseUrl = process.env.DATABASE_URL;

// A ligação à base de dados é obrigatória.
// Se faltar, interrompe o arranque e explica como configurar o .env.
if (!databaseUrl) {
    throw new Error(
        "DATABASE_URL não definida. Copia backend/.env.example para backend/.env e configura a ligação à base de dados."
    );
}

// A origem do frontend é obrigatória para configurar o CORS de forma explícita.
if (!corsOrigem) {
    throw new Error(
        "CORS_ORIGEM não definida. Copia backend/.env.example para backend/.env e configura a origem do frontend."
    );
}

// Disponibiliza as configurações usadas pela aplicação.
module.exports = {
    porta,
    corsOrigem,
};
