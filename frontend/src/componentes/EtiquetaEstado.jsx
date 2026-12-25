import "../estilos/etiquetaestado.css";
export default function EtiquetaEstado({ estado }) {
  const estados = {
    APROVADA: "Aprovada",
    PENDENTE: "Pendente",
    REJEITADA: "Rejeitada",
    CANCELADA: "Cancelada",
  };
  return (
    <span className={`etiqueta-${estado?.toLowerCase()}`}>
      {estados[estado] || estado}
    </span>
  );
}
