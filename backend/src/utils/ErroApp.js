// Erro de aplicação que os serviços podem lançar sem depender do Express.
// O middleware de erros transforma-o depois numa resposta HTTP comum.
class ErroApp extends Error {
    constructor(estado, codigo, mensagem, detalhes) {
        // Guarda a mensagem na propriedade Error.message.
        super(mensagem);

        // Identifica esta classe de erro.
        this.name = "ErroApp";

        // Dados usados pelo middleware para formar a resposta HTTP.
        this.estado = estado;
        this.codigo = codigo;
        this.detalhes = detalhes;
    }
}

module.exports = ErroApp;   
