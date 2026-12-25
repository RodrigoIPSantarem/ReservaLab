// Erro com a mensagem a mostrar à pessoa e o código com que o programa termina.
// Os códigos de saída estão no README: permitem a outro programa saber o que correu mal.
class ErroCliente extends Error {
  constructor(mensagem, codigoSaida) {
    super(mensagem);
    this.codigoSaida = codigoSaida;
  }
}

const SAIDA = {
  PEDIDO_RECUSADO: 1, // a API respondeu, mas recusou o pedido
  API_DESLIGADA: 2,
  SEM_PERMISSAO: 3, // sem sessão ou sem o papel necessário
  USO_ERRADO: 64, // argumentos em falta ou inválidos
};

module.exports = { ErroCliente, SAIDA };
