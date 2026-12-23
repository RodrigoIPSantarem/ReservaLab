require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
    // Apaga primeiro todos os dados que dependem de outros registros
    await prisma.webhookEntrega.deleteMany();
    await prisma.webhookSubscricao.deleteMany();
    await prisma.reserva.deleteMany();
    await prisma.recurso.deleteMany();
    await prisma.utilizador.deleteMany();

     // Guarda o hash, nunca a palavra-passe 
     const passwordHash = await bcrypt.hash("password_de_exemplo", 12);

    // Cria um utilizador ADMIN
    await prisma.utilizador.create({
        data: {
            nome: "Admin",
            email: "admin@reservalab.local",
            passwordHash: passwordHash,
            papel: "ADMIN",
        },
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1; // marca o erro mas deixa o processo terminar
    })
    .finally(async () => {
        await prisma.$disconnect();
    });