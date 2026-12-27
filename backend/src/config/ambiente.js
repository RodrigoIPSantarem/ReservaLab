// Carrega as variáveis definidas no ficheiro backend/.env.
require("dotenv/config");

// Lê PORTA e converte-a de texto para número.
// Se PORTA não estiver definida, a API usa a porta 3000.
const porta = Number(process.env.PORTA || 3000);

// Lê a origem permitida para pedidos feitos pelo browser.
const corsOrigem = process.env.CORS_ORIGEM;

// Lê o segredo JWT e a validade dos tokens.
// Se JWT_VALIDADE não existir, os tokens duram 30 minutos.
const jwtSegredo = process.env.JWT_SEGREDO;
const jwtValidade = process.env.JWT_VALIDADE || "30m";

// Lê o endereço de ligação à base de dados PostgreSQL.
const databaseUrl = process.env.DATABASE_URL;

// Lê os anfitriões permitidos para o webhook e converte-os para um array.
// Se não forem incluídos, utiliza "localhost" e "127.0.0.1".
const webhookAnfitrioesPermitidos = (process.env.WEBHOOK_ANFITRIOES_PERMITIDOS || "localhost,127.0.0.1").split(",").map(anfitriao => anfitriao.trim().toLowerCase()).filter(Boolean);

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

// Um segredo em falta ou curto faz a API parar logo ao arrancar.
if (!jwtSegredo || jwtSegredo.length < 32) {
    throw new Error(
        "JWT_SEGREDO tem de existir e ter pelo menos 32 caracteres. Gera um segredo e coloca-o em backend/.env."
    );
}

// Se não existir nenhum anfitrião, a API não arranca.
if (!webhookAnfitrioesPermitidos || webhookAnfitrioesPermitidos.length < 1) {
    throw new Error(
        "WEBHOOK_ANFITRIOES_PERMITIDOS tem de existir e ter pelo menos um anfitrião. Insere um anfitrião e coloca-o em backend/.env."
    );
}

// Disponibiliza as configurações usadas pela aplicação.
module.exports = {
    porta,
    corsOrigem,
    jwtSegredo,
    jwtValidade,
    webhookAnfitrioesPermitidos,
};
