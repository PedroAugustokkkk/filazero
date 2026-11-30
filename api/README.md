# FilaZero — API

Parte de trás do sistema de senhas. Node 20 com Express 4; o estado do dia fica em memória e é gravado em `data/estado.json` a cada mudança. Não tem banco de dados de propósito: o trabalho é sobre o algoritmo da fila, e um arquivo JSON basta para um dia de atendimento.

## Rodar

```sh
cd api
npm install
npm start          # http://localhost:3200
npm test           # 25 testes com node --test, sem biblioteca extra
```

A porta e o caminho do arquivo podem ser trocados pelas variáveis `PORTA` e `ARQUIVO_ESTADO`.

Ao subir, a API lê o arquivo. Se o dia gravado for outro, começa um dia novo: senhas, numeração e histórico zeram, os guichês fecham e só a média de tempo aprendida é mantida.

## Rotas

Tudo responde JSON. Erros vêm como `{ "erro": "mensagem" }` com 400, 404 ou 409.

| método | rota | corpo | o que faz |
|---|---|---|---|
| GET | `/api/saude` | | versão e dia corrente |
| GET | `/api/servicos` | | serviços com quantos aguardam, média de atendimento e guichês abertos |
| GET | `/api/guiches` | | guichês com a senha atual de cada um |
| POST | `/api/guiches/:id/abrir` | `{ "atendente": "nome" }` | abre o guichê (ou troca o atendente) |
| POST | `/api/guiches/:id/fechar` | | fecha; recusa se houver senha em andamento |
| POST | `/api/guiches/:id/chamar` | | escolhe a próxima senha pela pontuação |
| POST | `/api/guiches/:id/rechamar` | | repete a chamada (até 3 vezes) |
| POST | `/api/guiches/:id/iniciar` | | a pessoa chegou, atendimento começou |
| POST | `/api/guiches/:id/finalizar` | | encerra e atualiza a média do serviço |
| POST | `/api/guiches/:id/ausente` | | a pessoa não apareceu; libera o guichê |
| GET | `/api/guiches/:id/fila` | | quem esse guichê pode chamar, já em ordem, com `pontuacao` e `esperaMin` |
| POST | `/api/senhas` | `{ "servicoId", "tipo", "origem" }` | emite uma senha (201) com posição e previsão |
| GET | `/api/senhas/:id` | | a senha com posição, previsão e nome do guichê |
| GET | `/api/painel` | | `atual` (última chamada), `historico` (as 7 anteriores) e aguardando por serviço |
| GET | `/api/relatorio` | | totais, por serviço, por guichê, por tipo e alertas |
| GET | `/api/eventos` | | SSE: primeiro `estado`, depois um evento a cada mudança |
| POST | `/api/reset` | | zera o dia |

Eventos do SSE: `senha_criada`, `senha_chamada` (com `rechamada: true` quando é repetição), `senha_iniciada`, `senha_finalizada`, `senha_ausente`, `guiche_alterado`, `reset`. Todos trazem o `painel` atualizado junto. A cada 25 s sai um `: ping` para a conexão não cair.

Exemplo:

```sh
curl -X POST localhost:3200/api/senhas -H 'Content-Type: application/json' \
     -d '{"servicoId":"caixa","tipo":"prioritaria","origem":"celular"}'
curl -X POST localhost:3200/api/guiches/g1/abrir -H 'Content-Type: application/json' -d '{"atendente":"Israel"}'
curl -X POST localhost:3200/api/guiches/g1/chamar
```

Uma sessão completa está em `../docs/sessao_curl.txt`.

## Onde está cada coisa

| arquivo | conteúdo |
|---|---|
| `src/config.js` | constantes: porta, `BONUS_PRIORIDADE_MIN` (15), `LIMITE_ESPERA_MIN` (20), `ALFA` (0,3), `MAX_CHAMADAS` (3), serviços e guichês padrão |
| `src/fila.js` | as regras, sem Express: pontuação, escolha da próxima, posição e previsão, média móvel, código da senha |
| `src/relatorio.js` | as contas do relatório do gestor e os alertas |
| `src/estado.js` | estado inicial, leitura e gravação do arquivo (debounce de 200 ms), virada de dia, reset |
| `src/eventos.js` | o canal SSE |
| `src/app.js` | as rotas; recebe o estado e um relógio (`agora`) de fora, por isso os testes conseguem simular 20 minutos de espera sem esperar |
| `src/servidor.js` | junta tudo e sobe na porta |
| `test/fila.test.js` | regras puras |
| `test/api.test.js` | as rotas de verdade, em porta efêmera |

## Como a fila decide

Cada senha aguardando vale `minutos de espera + bônus`, com bônus de 15 min para prioritária. O guichê chama a de maior valor entre os serviços que atende; no empate, a mais antiga. Uma prioritária recém-chegada passa na frente de quem espera há menos de 15 min, e uma senha normal que já espera 20 min passa na frente de uma prioritária com 4 min (20 contra 19). Ninguém fica parado para sempre.

A previsão de espera é `posição × média do serviço ÷ guichês abertos`. A média começa no valor de `config.js` e vai se ajustando: a cada atendimento finalizado, `nova = 0,3 × duração + 0,7 × anterior`.
