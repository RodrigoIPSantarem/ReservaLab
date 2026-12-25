import EstadoErro from "./EstadoErro.jsx";
export default function CampoSelecao({
  id,
  opcoes,
  etiqueta,
  valor,
  aoMudar,
  erro,
  obrigatorio = false,
  desativado = false,
}) {
  return (
    <div>
      <label htmlFor={id}>{etiqueta}: </label>
      <select
        id={id}
        value={valor}
        disabled={desativado}
        onChange={(e) => aoMudar(e.target.value)}
        required={obrigatorio}
      >
        {opcoes.map((opcao) => (
          <option key={opcao.id} value={opcao.id}>
            {opcao.nome}
          </option>
        ))}
      </select>
      {erro && <EstadoErro erro={erro} />}
    </div>
  );
}
