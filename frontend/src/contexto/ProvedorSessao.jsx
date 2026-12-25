// Guarda a sessão e dá-a a toda a aplicação. Está à volta de tudo no App.jsx.
import { useEffect, useState } from "react";
import { Requisicao } from "../servicos/api.js";
import { enviar } from "../servicos/pedidos.js";
import { SessaoContexto } from "./SessaoContexto.js";

export default function ProvedorSessao({ children }) {
  const [utilizador, setUtilizador] = useState(null);
  // Se há um token guardado, ainda falta perguntar à API de quem é.
  const [aCarregar, setACarregar] = useState(
    () => sessionStorage.getItem("token") !== null,
  );

  // Corre uma vez, quando a página abre ou é recarregada (F5).
  // Pergunta à API em vez de guardar o utilizador no browser, porque o papel pode ter mudado.
  useEffect(() => {
    if (!sessionStorage.getItem("token")) return;
    Requisicao("/auth/eu")
      .then((resposta) => setUtilizador(resposta))
      .catch(() => setUtilizador(null))
      .finally(() => setACarregar(false));
  }, []);

  // Se o login falhar, o erro segue para a página, que o mostra no formulário.
  async function entrar(email, password) {
    const sessao = await enviar("/auth/login", { email, password });
    // O sessionStorage apaga-se quando o separador fecha.
    sessionStorage.setItem("token", sessao.token);
    setUtilizador(sessao.utilizador);
  }

  // A API não guarda sessões, por isso sair é só esquecer o token.
  function sair() {
    sessionStorage.removeItem("token");
    setUtilizador(null);
  }

  return (
    <SessaoContexto value={{ utilizador, aCarregar, entrar, sair }}>
      {children}
    </SessaoContexto>
  );
}
