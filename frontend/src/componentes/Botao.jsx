export default function Botao({
  texto = "Botão",
  acao,
  desativado = false,
  tipo = "button",
}) {
  return (
    <button type={tipo} onClick={acao} disabled={desativado}>
      {texto}
    </button>
  );
}
