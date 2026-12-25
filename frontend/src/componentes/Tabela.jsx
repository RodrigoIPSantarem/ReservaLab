export default function Tabela({ colunas, linhas }) {
  return (
    <div>
      <table>
        <thead>
          <tr>
            {colunas.map((col) => (
              <th key={col.chave || col.titulo}>{col.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas?.map((linha) => (
            <tr key={linha.id}>
              {colunas.map((col) => (
                <td key={col.chave || col.titulo}>
                  {col.render ? col.render(linha) : linha[col.chave]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
