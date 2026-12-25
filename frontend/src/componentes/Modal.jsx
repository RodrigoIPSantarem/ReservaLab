import "../estilos/modal.css";
import Botao from "./Botao.jsx";
import { useEffect } from "react";
export default function Modal({ aberto, titulo, aoFechar, children }) {
  useEffect(() => {
    if (!aberto) return;
    const lidarComTecla = (e) => {
      if (e.key === "Escape") {
        aoFechar();
      }
    };
    window.addEventListener("keydown", lidarComTecla);
    return () => {
      window.removeEventListener("keydown", lidarComTecla);
    };
  }, [aberto, aoFechar]);
  if (!aberto) return null;
  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div
        className="modal-caixa"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{titulo}</h2>
        <Botao texto="×" acao={aoFechar} />
        {children}
      </div>
    </div>
  );
}
