// Testa a regra R1 sozinha, sem API nem base de dados (T13 do PLANO.md).
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { validarIntervalo } = require("../src/utils/datas");

// Fingimos que são 09:15 de segunda-feira, para os testes darem o mesmo em qualquer dia.
const AGORA = new Date("2026-12-28T09:15:00Z");

const validar = (inicio, fim) => () => validarIntervalo(new Date(inicio), new Date(fim), AGORA);

// Confirma que dá erro e que o motivo contém o texto esperado.
function recusa(inicio, fim, texto) {
  assert.throws(validar(inicio, fim), (erro) => {
    assert.equal(erro.estado, 400);
    assert.ok(
      erro.detalhes.some((d) => d.motivo.includes(texto)),
      `esperava "${texto}" em ${JSON.stringify(erro.detalhes)}`
    );
    return true;
  });
}

describe("T13 horário da reserva (R1)", () => {
  test("aceita um horário normal", () => {
    assert.doesNotThrow(validar("2026-12-29T10:00:00Z", "2026-12-29T12:00:00Z"));
  });

  test("aceita os limites: 30 minutos, 4 horas, abertura e fecho", () => {
    assert.doesNotThrow(validar("2026-12-29T08:00:00Z", "2026-12-29T08:30:00Z"));
    assert.doesNotThrow(validar("2026-12-29T19:00:00Z", "2026-12-29T23:00:00Z"));
  });

  test("recusa o fim antes do início", () => {
    recusa("2026-12-29T12:00:00Z", "2026-12-29T10:00:00Z", "depois do início");
  });

  test("recusa mais de 4 horas", () => {
    recusa("2026-12-29T10:00:00Z", "2026-12-29T14:30:00Z", "4 horas");
  });

  test("recusa horas que não sejam certas ou meias", () => {
    recusa("2026-12-29T10:15:00Z", "2026-12-29T11:00:00Z", "meia hora");
  });

  test("recusa o passado", () => {
    recusa("2026-12-28T09:00:00Z", "2026-12-28T10:00:00Z", "futuro");
  });

  test("recusa mais de 30 dias de antecedência", () => {
    recusa("2027-01-28T10:00:00Z", "2027-01-28T11:00:00Z", "30 dias");
  });

  test("recusa antes das 08:00, depois das 23:00 e a passar da meia-noite", () => {
    recusa("2026-12-29T07:30:00Z", "2026-12-29T09:00:00Z", "08:00");
    recusa("2026-12-29T22:00:00Z", "2026-12-29T23:30:00Z", "23:00");
    recusa("2026-12-29T22:00:00Z", "2026-12-30T00:30:00Z", "mesmo dia");
  });

  test("usa a hora de Lisboa: no verão, 07:00 UTC são 08:00 e já se pode reservar", () => {
    const agoraVerao = new Date("2027-07-01T09:00:00Z");
    assert.doesNotThrow(() =>
      validarIntervalo(new Date("2027-07-02T07:00:00Z"), new Date("2027-07-02T08:00:00Z"), agoraVerao)
    );
  });
});
