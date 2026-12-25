// O único sítio que fala com a API por HTTP.
// Junta o token, espera no máximo 5 segundos e transforma os erros em mensagens claras.
const { lerToken } = require("./sessao");
const { ErroCliente, SAIDA } = require("./erros");

const URL_API = process.env.RESERVALAB_API_URL || "http://localhost:3000/api/v1";

async function pedir(metodo, caminho, corpo) {
  const token = lerToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (corpo) headers["Content-Type"] = "application/json";

  let resposta;
  try {
    resposta = await fetch(URL_API + caminho, {
      method: metodo,
      headers,
      body: corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(5000), // desiste ao fim de 5 segundos
    });
  } catch {
    // O fetch só falha aqui se não chegou a haver resposta.
    throw new ErroCliente(
      `Não foi possível contactar a API em ${URL_API}. Confirme que está a correr.`,
      SAIDA.API_DESLIGADA
    );
  }

  // Se a resposta não for JSON, fica um objeto vazio e usa-se a mensagem geral.
  const dados = await resposta.json().catch(() => ({}));
  if (resposta.ok) return dados;

  throw traduzirErro(resposta.status, dados.erro ?? {}, caminho);
}

function traduzirErro(estado, erro, caminho) {
  // No login, 401 quer dizer palavra-passe errada, e a mensagem da API já o diz.
  if (estado === 401 && caminho !== "/auth/login") {
    return new ErroCliente("Sessão inexistente ou expirada. Execute: reservalab login", SAIDA.SEM_PERMISSAO);
  }
  if (estado === 401 || estado === 403) {
    return new ErroCliente(erro.mensagem || "Não tem permissão para esta operação.", SAIDA.SEM_PERMISSAO);
  }

  const linhas = [erro.mensagem || `A API respondeu com o erro ${estado}.`];
  for (const detalhe of erro.detalhes ?? []) {
    linhas.push(`  - ${detalhe.campo}: ${detalhe.motivo}`);
  }
  return new ErroCliente(linhas.join("\n"), SAIDA.PEDIDO_RECUSADO);
}

module.exports = { pedir };
