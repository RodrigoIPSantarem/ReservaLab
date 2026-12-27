// Liga uma página aos avisos ao vivo da API. Se a ligação cair, volta a ligar sozinho.
// Um "hook" é uma função que dá uma capacidade a um componente. Exemplo:
//   const emDireto = useWebSocket({ recursoId: 3, aoReceber: (aviso) => { ... } });
import { useEffect, useEffectEvent, useState } from "react";
import { useSessao } from "../contexto/SessaoContexto.js";

const URL_WS = import.meta.env.VITE_WS_URL || "ws://localhost:3000/ws";
const ESPERA_MINIMA = 1000; // em milissegundos
const ESPERA_MAXIMA = 30000;

// recursoId  o recurso a acompanhar. Sem ele, só chegam as decisões das nossas reservas.
// aoReceber  função chamada com cada aviso: { tipo: "ocupacao.atualizada", ... }
// Devolve verdadeiro enquanto estiver a acompanhar o recurso.
export function useWebSocket({ recursoId, aoReceber }) {
  const { utilizador, aCarregar } = useSessao();
  const [emDireto, setEmDireto] = useState(false);
  // O useEffectEvent deixa usar sempre a função mais recente sem ter de ligar outra vez.
  const tratar = useEffectEvent(aoReceber);

  useEffect(() => {
    if (aCarregar) return; // ainda não se sabe se há sessão

    let ligacao;
    let temporizador;
    let espera = ESPERA_MINIMA;
    let saiu = false;
    let caiu = false;

    function ligar() {
      ligacao = new WebSocket(URL_WS);
      const enviar = (mensagem) => ligacao.send(JSON.stringify(mensagem));

      ligacao.onopen = () => {
        espera = ESPERA_MINIMA;
        // Primeiro diz quem é, para receber as decisões das suas reservas.
        const token = sessionStorage.getItem("token");
        if (token) enviar({ tipo: "autenticar", token });
        if (recursoId) enviar({ tipo: "subscrever", recursoId });
      };

      ligacao.onmessage = (evento) => {
        const aviso = JSON.parse(evento.data);
        if (aviso.tipo === "subscrito") {
          setEmDireto(true);
          if (caiu) tratar({ tipo: "religado" });
          return;
        }
        tratar(aviso);
      };

      // Acontece quando a ligação cai e também quando nem chega a abrir.
      ligacao.onclose = () => {
        if (saiu) return;
        caiu = true;
        setEmDireto(false);
        // Espera 1 s, depois 2, 4, 8... até 30, para não insistir com uma API que está em baixo.
        temporizador = setTimeout(ligar, espera);
        espera = Math.min(espera * 2, ESPERA_MAXIMA);
      };
    }

    ligar();
    // Ao sair da página, ou ao entrar e sair da conta, fecha a ligação e não volta a tentar.
    return () => {
      saiu = true;
      clearTimeout(temporizador);
      ligacao.close();
    };
  }, [recursoId, utilizador?.id, aCarregar]);

  return emDireto;
}
