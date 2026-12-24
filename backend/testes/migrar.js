// Aplica as migrações à base de testes. Corre sozinho antes do npm test ("pretest").
// Assim ninguém tem de se lembrar de a atualizar quando o esquema muda.
require("./ambiente");
const { execSync } = require("node:child_process");

execSync("npx prisma migrate deploy", { stdio: "inherit", env: process.env });
