const UrlApi = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
export async function Requisicao(UrlParametros, DadosAEnviar = {}) {
  const token = sessionStorage.getItem("token");
  DadosAEnviar.headers = {
    ...DadosAEnviar.headers,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const Url = `${UrlApi}/${UrlParametros.replace(/^\/+/, "")}`;
  try {
    const Resposta = await fetch(Url, DadosAEnviar);
    if (!Resposta.ok) {
      let erroJson = null;
      if (Resposta.status === 401 && token) {
        sessionStorage.removeItem("token");
        window.location.href = "/entrar";
        return;
      }
      let detalhe = "";
      try {
        erroJson = await Resposta.json();
        detalhe =
          erroJson.erro?.mensagem ||
          erroJson.mensagem ||
          erroJson.detail ||
          erroJson.message ||
          "";
      } catch {
        /*ignora*/
      }
      const erro = new Error(
        `Ocorreu um erro ${Resposta.status}${detalhe ? `: ${detalhe}` : " sem detalhes."}`,
      );
      erro.status = Resposta.status;
      erro.codigo = erroJson?.erro?.codigo;
      erro.detalhes = erroJson?.erro?.detalhes;
      throw erro;
    }
    if (Resposta.status === 204) return { resposta: true };
    const Dados = await Resposta.text();
    if (!Dados) return { resposta: true };
    return JSON.parse(Dados);
  } catch (Erro) {
    if (Erro instanceof TypeError) {
      throw new Error("Ocorreu um erro ao ligar com o servidor.", {
        cause: Erro,
      });
    }
    throw Erro;
  }
}
