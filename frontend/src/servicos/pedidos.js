// Pequenas ajudas à volta do Requisicao (api.js), para as páginas não repetirem código.
import { Requisicao } from "./api.js";

// Envia dados em JSON. Faz um POST, a não ser que se diga outro método, como "PATCH".
export function enviar(caminho, dados = {}, metodo = "POST") {
  return Requisicao(caminho, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
}

// A API diz que campos estão errados em "detalhes": [{ campo: "email", motivo: "..." }].
// Aqui passa a { email: "..." }, que é mais fácil de mostrar junto de cada campo.
export function errosPorCampo(erro) {
  const lista = erro.detalhes ?? [];
  return Object.fromEntries(lista.map(({ campo, motivo }) => [campo, motivo]));
}
