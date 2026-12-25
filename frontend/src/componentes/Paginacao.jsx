import Botao from "./Botao.jsx";
export default function Paginacao({ totalPaginas, pagina = 1, aoMudarPagina }) {
  if (totalPaginas <= 1) return null;
  return (
    <div>
      <Botao
        acao={() => aoMudarPagina(pagina - 1)}
        desativado={pagina == 1}
        texto="Anterior"
      />{" "}
      <Botao
        acao={() => aoMudarPagina(pagina + 1)}
        desativado={pagina == totalPaginas}
        texto="Seguinte"
      />{" "}
      <span>
        Página {pagina} de {totalPaginas}
      </span>
    </div>
  );
}
