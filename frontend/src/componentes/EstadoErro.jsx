import Botao from "./Botao.jsx";
export default function EstadoErro({ erro, aoTentarDeNovo }) {
  return (
    <>
      <p style={{ color: "var(--cor-erro)", display: "inline" }}>{erro}</p>{" "}
      {aoTentarDeNovo && <Botao texto="Tentar de novo" acao={aoTentarDeNovo} />}
    </>
  );
}
