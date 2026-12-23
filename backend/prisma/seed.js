require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
    // Este seed apaga os dados existentes, usa-o apenas na base local de desenvolvimento.
    // Apagamos primeiro as reservas e depois os utilizadores e recursos,
    // porque as relações Restrict impedem apagar registos ainda referenciados.
    await prisma.webhookEntrega.deleteMany();
    await prisma.webhookSubscricao.deleteMany();
    await prisma.reserva.deleteMany();
    await prisma.recurso.deleteMany();
    await prisma.utilizador.deleteMany();

     // Guarda o hash, nunca a palavra-passe 
     const passwordHash = await bcrypt.hash("password_de_exemplo", 12);

    // Cria um utilizador ADMIN
    const admin = await prisma.utilizador.create({
        data: {
            nome: "Admin",
            email: "admin@reservalab.local",
            passwordHash: passwordHash,
            papel: "ADMIN",
        },
    });

    const docente1 = await prisma.utilizador.create({
        data: {
            nome: "Rui Costa",
            email: "docente1@reservalab.local",
            passwordHash: passwordHash,
            papel: "DOCENTE",
        },
    });

    const docente2 = await prisma.utilizador.create({
        data: {
            nome: "Inês Martins",
            email: "docente2@reservalab.local",
            passwordHash: passwordHash,
            papel: "DOCENTE",
        },
    });

    const estudante1 = await prisma.utilizador.create({
        data: {
            nome: "Ana Silva",
            email: "estudante1@reservalab.local",
            passwordHash: passwordHash,
            papel: "ESTUDANTE",
        },
    });

    const estudante2 = await prisma.utilizador.create({
        data: {
            nome: "Bruno Reis",
            email: "estudante2@reservalab.local",
            passwordHash: passwordHash,
            papel: "ESTUDANTE",
        },
    });

    const estudante3 = await prisma.utilizador.create({
        data: {
            nome: "Carla Sousa",
            email: "estudante3@reservalab.local",
            passwordHash: passwordHash,
            papel: "ESTUDANTE",
        },
    });

    const sala214 = await prisma.recurso.create({
        data: {
            nome: "Sala 2.14",
            tipo: "SALA",
            capacidade: 8,
            requerAprovacao: false,
            localizacao: "Edifício A, 2º piso",
            descricao: "Sala para estudar e trabalho de grupo.",
        },
    }); 

    const sala216 = await prisma.recurso.create({
        data: {
            nome: "Sala 2.16",
            tipo: "SALA",
            capacidade: 6,
            requerAprovacao: false,
            localizacao: "Edifício A, 2º piso",
            descricao: "Sala de estudo",
        },
    });

    const sala105 = await prisma.recurso.create({
        data: {
            nome: "Sala 1.05",
            tipo: "SALA",
            capacidade: 30,
            requerAprovacao: false,
            localizacao: "Edifício A, 1º piso",
            descricao: "Sala de aula",
        },
    });

    const salaEstudo003 = await prisma.recurso.create({
        data: {
            nome: "Sala de Estudo 0.03",
            tipo: "SALA",
            capacidade: 4,
            requerAprovacao: false,
            localizacao: "Edifício A, piso 0",
            descricao: "Sala reservada para pequenos grupos",
        },
    });

    const laboratorio302 = await prisma.recurso.create({
        data: {
            nome: "Laboratório 3.02",
            tipo: "SALA",
            capacidade: 24,
            requerAprovacao: true,
            localizacao: "Edifício B, 3º piso",
            descricao: "Laboratório para aulas práticas.",
        },
    });

    const portatil07 = await prisma.recurso.create({
        data: {
            nome: "Portátil 07",
            tipo: "EQUIPAMENTO",
            requerAprovacao: false,
            localizacao: "Serviços de Informática",
            descricao: "Portátil disponível para empréstimo",
        },
    });

    const kitArduino03 = await prisma.recurso.create({
        data: {
        nome: "Kit Arduino 03",
        tipo: "EQUIPAMENTO",
        requerAprovacao: false,
        localizacao: "Laboratório 3.02",
        descricao: "Kit Arduino para trabalhos práticos.",
        },
    });

    const projetor02 = await prisma.recurso.create({
        data: {
        nome: "Projetor 02",
        tipo: "EQUIPAMENTO",
        requerAprovacao: true,
        localizacao: "Serviços técnicos",
        descricao: "Projetor disponível mediante aprovação.",
        },
    });

    console.log("Seed concluído com sucesso! 6 utilizadores e 8 recursos foram criados.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1; // marca o erro mas deixa o processo terminar
    })
    .finally(async () => {
        await prisma.$disconnect();
    });