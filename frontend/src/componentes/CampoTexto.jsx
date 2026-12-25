import EstadoErro from "./EstadoErro.jsx";
export default function CampoTexto({
  id,
  etiqueta,
  valor,
  aoMudar,
  tipo = "text",
  erro,
  obrigatorio = false,
  desativado = false,
}) {
  return (
    <div>
      <label htmlFor={id}>{etiqueta}: </label>
      <input
        type={tipo}
        id={id}
        value={valor}
        disabled={desativado}
        onChange={(e) => aoMudar(e.target.value)}
        required={obrigatorio}
      />
      {erro && <EstadoErro erro={erro} />}
    </div>
  );
}
