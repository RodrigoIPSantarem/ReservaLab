require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

// Calcula datas relativas a hoje para manter as reservas de demonstração atualizadas.
// Não valida os limites das reservas, essa validação pertence ao backend.
function dataRelativa(dias, horas, minutos = 0) {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    d.setHours(horas, minutos, 0, 0);
    return d;
}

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

    // Cria utilizadores e recursos de demonstração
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

    // Cria reservas de demonstração
    await prisma.reserva.createMany({
        data: [
            {
                recursoId: sala214.id,
                utilizadorId: estudante1.id,
                inicio: dataRelativa(-3, 10),
                fim: dataRelativa(-3, 12),
                numPessoas: 4,
                finalidade: "Estudo para uma unidade curricular",
                estado: "APROVADA",
            },
            {
                recursoId: portatil07.id,
                utilizadorId: estudante2.id,
                inicio: dataRelativa(-2, 14),
                fim: dataRelativa(-2, 16),
                finalidade: "Trabalho de programação",
                estado: "APROVADA",
            },
            {
                recursoId: projetor02.id,
                utilizadorId: estudante3.id,
                inicio: dataRelativa(-2, 10),
                fim: dataRelativa(-2, 12),
                finalidade: "Apresentação de trabalho",
                estado: "APROVADA",
                decididoPorId: admin.id,
                decididoEm: dataRelativa(-2, 9, 30),
            },
            {
                recursoId: laboratorio302.id,
                utilizadorId: docente1.id,
                inicio: dataRelativa(-1, 9),
                fim: dataRelativa(-1, 11),
                numPessoas: 20,
                finalidade: "Preparação de uma aula prática",
                estado: "APROVADA",
            },
            {
                recursoId: sala105.id,
                utilizadorId: docente2.id,
                inicio: dataRelativa(0, 14),
                fim: dataRelativa(0, 16),
                numPessoas: 25,
                finalidade: "Aula de laboratório de software",
                estado: "APROVADA",
            },
            {
                recursoId: sala214.id,
                utilizadorId: docente2.id,
                inicio: dataRelativa(1, 10),
                fim: dataRelativa(1, 12),
                numPessoas: 5,
                finalidade: "Reunião de orientação de projeto",
                estado: "APROVADA",
            },
            {
                recursoId: sala214.id,
                utilizadorId: docente1.id,
                inicio: dataRelativa(1, 14),
                fim: dataRelativa(1, 16),
                numPessoas: 8,
                finalidade: "Reunião de preparação de aula",
                estado: "APROVADA",
            },
            {
                recursoId: sala216.id,
                utilizadorId: estudante2.id,
                inicio: dataRelativa(1, 9, 30),
                fim: dataRelativa(1, 11),
                numPessoas: 3,
                finalidade: "Estudo de grupo para uma unidade curricular",
                estado: "APROVADA",
            },
            {
                recursoId: projetor02.id,
                utilizadorId: estudante1.id,
                inicio: dataRelativa(2, 10),
                fim: dataRelativa(2, 12),
                finalidade: "Apresentação de trabalho de grupo",
                estado: "PENDENTE",
            },
            {
                recursoId: laboratorio302.id,
                utilizadorId: estudante3.id,
                inicio: dataRelativa(2, 14),
                fim: dataRelativa(2, 17),
                numPessoas: 10,
                finalidade: "Trabalho prático de programação",
                estado: "PENDENTE",
            },
            {
                recursoId: sala216.id,
                utilizadorId: estudante1.id,
                inicio: dataRelativa(2, 15),
                fim: dataRelativa(2, 17),
                numPessoas: 4,
                finalidade: "Estudo para avaliação de programação",
                estado: "CANCELADA",
                canceladoEm: new Date(),
            },
            {
                recursoId: kitArduino03.id,
                utilizadorId: estudante2.id,
                inicio: dataRelativa(3, 9),
                fim: dataRelativa(3, 13),
                finalidade: "Projeto prático com Arduino",
                estado: "APROVADA",
            },
            {
                recursoId: projetor02.id,
                utilizadorId: estudante2.id,
                inicio: dataRelativa(3, 14),
                fim: dataRelativa(3, 16),
                finalidade: "Apresentação de projeto",
                estado: "REJEITADA",
                decididoPorId: admin.id,
                decididoEm: new Date(),
                motivoRejeicao: "O projetor não está disponível nesse horário.",
            },
            {
                recursoId: salaEstudo003.id,
                utilizadorId: docente1.id,
                inicio: dataRelativa(3, 16),
                fim: dataRelativa(3, 18),
                numPessoas: 2,
                finalidade: "Acompanhamento de estudantes",
                estado: "APROVADA",
            },
            {
                recursoId: laboratorio302.id,
                utilizadorId: docente2.id,
                inicio: dataRelativa(4, 9),
                fim: dataRelativa(4, 12),
                numPessoas: 24,
                finalidade: "Aula prática de desenvolvimento de software",
                estado: "APROVADA",
            },
        ],
    });

    console.log("Seed concluído com sucesso: 6 utilizadores, 8 recursos e 15 reservas.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1; // marca o erro mas deixa o processo terminar
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
