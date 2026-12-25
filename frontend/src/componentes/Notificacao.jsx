import Botao from "./Botao.jsx";
import "../estilos/notificacao.css";
export default function Notificacao({ mensagem, tipo = "info", aoFechar }) {
  if (!mensagem) return null;
  return (
    <div role="status" className={`notificacao notificacao-${tipo}`}>
      <span>{mensagem}</span>
      {aoFechar && <Botao texto="×" acao={aoFechar} />}
    </div>
  );
}
