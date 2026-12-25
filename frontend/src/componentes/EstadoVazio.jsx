import Botao from "./Botao.jsx";
export default function EstadoVazio({
  mensagem = "Sem resultados",
  textoAcao,
  acao,
}) {
  return (
    <>
      <p style={{ color: "var(--cor-texto-suave)", display: "inline" }}>
        {mensagem}
      </p>{" "}
      {textoAcao && <Botao texto={textoAcao} acao={acao} />}
    </>
  );
}
