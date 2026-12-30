# Cliente de linha de comandos do ReservaLab

Programa independente que consulta e reserva salas e equipamentos a partir do terminal. Só conhece a API pública do ReservaLab (REST e WebSockets): não usa código do frontend nem do backend.

## Requisitos

- Node.js 22 ou superior. Não tem dependências, por isso não é preciso `npm install`.
- A API do ReservaLab a correr (ver o [README principal](../README.md)).

## Como usar

Na pasta `cliente/`:

```text
npm link
reservalab login --email estudante1@reservalab.local
reservalab minhas
```

O `npm link` cria o comando `reservalab` no computador. Sem ele, usa-se `node src/reservalab.js` no lugar de `reservalab`.

| Comando | O que faz |
| --- | --- |
| `login --email ana@exemplo.pt` | Pede a palavra-passe, sem a mostrar, e guarda a sessão |
| `sair` | Apaga a sessão guardada |
| `recursos [--tipo SALA] [--pesquisa 2.1]` | Lista os recursos |
| `disponibilidade 3 [--dia 2027-01-15]` | Mostra as horas livres e ocupadas de um dia |
| `reservar 3 --inicio 2027-01-15T14:00 --fim 2027-01-15T16:00 --pessoas 4 --finalidade "Estudo"` | Cria uma reserva |
| `minhas` | Lista as minhas reservas |
| `cancelar 12` | Cancela uma reserva |
| `pendentes`, `aprovar 12`, `rejeitar 12 --motivo "Em manutenção"` | Só para o ADMIN |
| `ouvir 3` | Mostra ao vivo as mudanças de um recurso, por WebSockets |

As horas são sempre as de Lisboa. As consultas e o `reservar` aceitam `--json`, para usar o resultado noutro programa.

## Configuração

| Variável | Valor por omissão |
| --- | --- |
| `RESERVALAB_API_URL` | `http://localhost:3000/api/v1` |
| `RESERVALAB_WS_URL` | `ws://localhost:3000/ws` |

Para usar a API de outro computador, definem-se as duas variáveis. A segunda é a do comando `ouvir`. Em PowerShell:

```text
$env:RESERVALAB_API_URL = "http://192.168.1.20:3000/api/v1"
$env:RESERVALAB_WS_URL = "ws://192.168.1.20:3000/ws"
```

O token fica em `.reservalab.json`, na pasta pessoal do utilizador, e deixa de funcionar ao fim de 30 minutos.

## Códigos de saída

| Código | Quando |
| --- | --- |
| 0 | Correu bem |
| 1 | A API recusou o pedido (horário ocupado, dados inválidos, limite atingido) |
| 2 | A API está desligada ou não respondeu em 5 segundos |
| 3 | Sem sessão ou sem permissão |
| 64 | Comando mal escrito |

## Organização do código

| Ficheiro | Responsabilidade |
| --- | --- |
| `src/reservalab.js` | Lê o comando, chama a função certa e trata os erros |
| `src/comandos.js` | Uma função por comando |
| `src/ouvir.js` | Comando `ouvir`, por WebSockets |
| `src/api.js` | Pedidos HTTP e tradução dos erros |
| `src/sessao.js` | Guardar, ler e apagar o token |
| `src/datas.js` | Hora de Lisboa e UTC |
| `src/mostrar.js` | Tabelas no terminal |

## Testes

`npm test` corre o programa contra uma API a fingir. Não é preciso ter a verdadeira ligada.
