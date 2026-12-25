import "../estilos/carregando.css";
export default function Carregando({ mensagem = "A carregar..." }) {
  return (
    <div className="loading-container" role="status">
      <div className="spinner"></div>
      <p style={{ color: "var(--cor-primaria)", display: "inline" }}>
        {mensagem}
      </p>
    </div>
  );
}
