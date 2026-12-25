import CampoTexto from "./CampoTexto.jsx";
export default function CampoDataHora({
  id,
  etiqueta,
  valor,
  aoMudar,
  erro,
  obrigatorio = false,
  desativado = false,
}) {
  return (
    <CampoTexto
      tipo="datetime-local"
      id={id}
      etiqueta={etiqueta}
      valor={valor}
      desativado={desativado}
      aoMudar={aoMudar}
      obrigatorio={obrigatorio}
      erro={erro}
    />
  );
}
