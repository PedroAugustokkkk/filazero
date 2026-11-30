# FilaZero — especificação do sistema

Trabalho A3 de Programação de Soluções Computacionais (UNIFACS, 2026.2).
Equipe 10 — tema 4: Sistema de Atendimento e Senhas.
Integrantes: Pedro Augusto Santos Magalhães (RA 12724145237) e Israel Pereira da Silva Alcantara (RA 12725157590).
Professores: Enderson Nobre Santos e Robson Silva.

Este arquivo é a fonte única para o código, os documentos e as telas. Se algo mudar, muda aqui primeiro.

## 1. O problema

Em lugares com atendimento ao público (clínica, cartório, banco, loja de celular, secretaria da faculdade) a pessoa tira uma senha de papel, fica presa numa cadeira olhando um painel e não sabe quanto vai esperar. Quem tem prioridade por lei (idoso, gestante, pessoa com deficiência, pessoa com criança de colo — Lei 10.048/2000) precisa ser chamado antes, mas se a regra for "prioritário sempre primeiro" a fila comum trava em dia cheio. Quem gerencia o local não enxerga a fila em tempo real nem sabe quando abrir outro guichê.

O FilaZero resolve isso com uma API e um front separados:

- a senha pode ser tirada no **totem** ou no **celular** (lendo um QR code na entrada), e no celular a pessoa acompanha a posição e a previsão de espera;
- o **guichê** chama a próxima senha por um algoritmo de **prioridade com envelhecimento**: prioritário passa na frente, mas quem espera demais sobe sozinho;
- o **painel** da sala mostra a senha chamada, fala em voz alta e atualiza em tempo real;
- o **gestor** vê filas, tempos médios e recebe alerta quando alguém espera além do limite.

## 2. Entidades e dados

### Serviço
| campo | tipo | exemplo |
|---|---|---|
| id | string | `caixa` |
| nome | string | `Caixa` |
| letra | string (1 letra) | `C` |
| tempoMedioMin | number | 5 (inicial; depois vira média móvel real) |

Serviços padrão: `caixa` (C, 5 min), `atendimento` (A, 8 min), `informacoes` (I, 3 min).

### Senha
| campo | tipo | observação |
|---|---|---|
| id | string | gerado (uuid curto) |
| codigo | string | `CP-007`, `AN-012` → letra do serviço + `P`/`N` + `-` + sequencial de 3 dígitos por serviço+tipo, reinicia a cada dia/reset |
| servicoId | string | |
| tipo | `normal` \| `prioritaria` | |
| origem | `totem` \| `celular` | |
| status | `aguardando` \| `chamada` \| `em_atendimento` \| `finalizada` \| `ausente` | |
| criadaEm | ISO | |
| chamadaEm, inicioEm, fimEm | ISO ou null | |
| guicheId | string ou null | |
| chamadas | number | quantas vezes foi chamada (rechamar incrementa) |

### Guichê
| campo | tipo | observação |
|---|---|---|
| id | string | `g1`, `g2`, `g3`, `g4` |
| nome | string | `Guichê 1` |
| servicos | string[] | ids dos serviços que atende |
| status | `fechado` \| `livre` \| `chamando` \| `atendendo` | |
| atendente | string ou null | nome digitado ao abrir |
| senhaAtualId | string ou null | |

Guichês padrão: g1 e g2 atendem `caixa`; g3 atende `atendimento` e `informacoes`; g4 atende todos.

### Chamada (histórico do painel)
`{ codigo, guicheNome, servicoNome, horario }` — últimas 8, mais recente primeiro.

### Estado persistido
Um único objeto `{ dia, sequencias, servicos, senhas, guiches, chamadas, mediaServico }` gravado em `api/data/estado.json` a cada alteração (debounce de 200 ms). Na subida a API lê o arquivo; se o `dia` gravado for diferente de hoje, zera senhas/sequências/chamadas (os guichês ficam fechados).

## 3. Regras

### 3.1 Prioridade com envelhecimento
Cada senha aguardando tem uma **pontuação** em minutos:

```
espera      = (agora - criadaEm) em minutos
bonus       = BONUS_PRIORIDADE_MIN se tipo = prioritaria, senão 0
pontuacao   = espera + bonus
```

`BONUS_PRIORIDADE_MIN = 15`. Lê-se: "uma senha prioritária entra na fila como se tivesse chegado 15 minutos antes". Consequências:

- prioritária recém-chegada passa na frente de qualquer normal que esteja esperando há menos de 15 min;
- uma normal esperando há 20 min passa na frente de uma prioritária esperando há 4 min (20 > 19) — ninguém fica preso na fila para sempre (sem inanição);
- empate: a mais antiga primeiro.

### 3.2 Chamar a próxima (no guichê)
1. Só pode chamar se o guichê estiver `livre` (aberto e sem senha).
2. Candidatas: senhas `aguardando` cujo `servicoId` está em `guiche.servicos`.
3. Se não houver candidata → erro 409 `fila vazia`.
4. Escolhe a de maior pontuação (desempate: `criadaEm` menor).
5. Marca senha `chamada`, `chamadaEm = agora`, `guicheId`, `chamadas = 1`; guichê vira `chamando`; registra no histórico; emite evento.

### 3.3 Ciclo no guichê
- **rechamar**: senha `chamada` → `chamadas++`, novo evento (painel repete e fala de novo). Máximo 3 chamadas; na 4ª tentativa a API responde 409 e sugere marcar ausente.
- **iniciar**: senha `chamada` → `em_atendimento`, `inicioEm = agora`; guichê `atendendo`.
- **finalizar**: senha `em_atendimento` → `finalizada`, `fimEm = agora`; guichê `livre`; atualiza a média móvel do serviço (3.4).
- **ausente**: senha `chamada` → `ausente`; guichê `livre`. A pessoa pode tirar outra senha.
- **abrir** (`{ atendente }`) → `livre`. **fechar**: só se não houver senha em andamento; → `fechado`.

### 3.4 Média móvel do tempo de atendimento
Por serviço, média móvel exponencial:

```
duracao   = (fimEm - inicioEm) em minutos
media[s]  = ALFA * duracao + (1 - ALFA) * media[s]      (ALFA = 0,3)
```

Valor inicial = `tempoMedioMin` do serviço. Atendimentos abaixo de 0,2 min (fechou sem querer) são ignorados.

### 3.5 Posição e previsão de espera (celular)
Para uma senha `aguardando` do serviço `s`:

```
posicao          = 1 + quantidade de senhas aguardando de s com pontuacao maior (ou igual e mais antiga)
guichesAbertos   = guichês com status ≠ fechado que atendem s   (mínimo 1 no cálculo)
previsaoMin      = arredonda( posicao * media[s] / guichesAbertos )
```

Se `guichesAbertos` real for 0, a resposta traz `aviso: "nenhum guichê aberto para este serviço"`.

### 3.6 Alerta do gestor
`LIMITE_ESPERA_MIN = 20`. Em `GET /api/relatorio`, para cada serviço com alguma senha aguardando há mais que o limite, entra um item em `alertas`: `{ servicoId, servicoNome, esperandoHa, sugestao: "Abra outro guichê para <nome>" }`.

## 4. API (Node 20 + Express 4, porta 3200)

Todas as respostas em JSON, UTF-8, CORS liberado (`*`). Erros: `{ erro: "mensagem" }` com 400/404/409.

| método | rota | corpo | resposta |
|---|---|---|---|
| GET | `/api/servicos` | | `[servico + { aguardando, mediaMin, guichesAbertos }]` |
| GET | `/api/guiches` | | `[guiche + { senhaAtual }]` |
| POST | `/api/guiches/:id/abrir` | `{ atendente }` | guichê |
| POST | `/api/guiches/:id/fechar` | | guichê |
| POST | `/api/guiches/:id/chamar` | | `{ guiche, senha }` |
| POST | `/api/guiches/:id/rechamar` | | `{ guiche, senha }` |
| POST | `/api/guiches/:id/iniciar` | | `{ guiche, senha }` |
| POST | `/api/guiches/:id/finalizar` | | `{ guiche, senha, duracaoMin }` |
| POST | `/api/guiches/:id/ausente` | | `{ guiche, senha }` |
| GET | `/api/guiches/:id/fila` | | senhas aguardando que esse guichê pode chamar, já ordenadas por pontuação, com `pontuacao` e `esperaMin` |
| POST | `/api/senhas` | `{ servicoId, tipo, origem }` | senha + `{ posicao, previsaoMin }` (201) |
| GET | `/api/senhas/:id` | | senha + `{ posicao, previsaoMin, guicheNome, aviso }` |
| GET | `/api/painel` | | `{ atual: chamada ou null, historico: [...], aguardandoPorServico }` |
| GET | `/api/relatorio` | | ver 5 |
| GET | `/api/eventos` | | SSE |
| POST | `/api/reset` | | zera o dia (senhas, sequências, histórico, médias voltam ao inicial; guichês fecham) |
| GET | `/api/saude` | | `{ ok: true, versao, dia }` |

### SSE (`/api/eventos`)
`Content-Type: text/event-stream`. Ao conectar, envia `event: estado` com `{ painel, guiches, servicos }`. Depois, a cada mudança, envia um evento com nome `senha_criada`, `senha_chamada`, `senha_iniciada`, `senha_finalizada`, `senha_ausente`, `guiche_alterado` ou `reset`, sempre com `data` = objeto relevante **mais** o `painel` atualizado. Keep-alive `: ping` a cada 25 s.

## 5. Relatório (`GET /api/relatorio`)
```
{
  dia, geradoEm,
  totais: { emitidas, finalizadas, ausentes, aguardando, emAtendimento },
  porServico: [{ servicoId, nome, emitidas, finalizadas, aguardando, esperaMediaMin, atendimentoMedioMin, maiorEsperaAtualMin }],
  porGuiche:  [{ guicheId, nome, atendente, finalizadas, atendimentoMedioMin }],
  porTipo:    { normal: { emitidas, esperaMediaMin }, prioritaria: { emitidas, esperaMediaMin } },
  alertas:    [...]
}
```
`esperaMedia` = média de `(chamadaEm - criadaEm)` das senhas chamadas; `atendimentoMedio` = média de `(fimEm - inicioEm)` das finalizadas.

## 6. Front (React 18 + Vite, porta 5200, roteamento por hash)

URL da API: `import.meta.env.VITE_API_URL` ou, por padrão, `http://${location.hostname}:3200` (assim o celular na mesma rede Wi-Fi acha a API pelo IP do notebook).

| rota | tela | o que faz |
|---|---|---|
| `#/` | Início | atalhos para as outras telas + QR code apontando para `#/celular` (gerado no front) |
| `#/totem` | Totem | botões grandes: escolhe serviço → escolhe Normal/Prioritária → mostra a senha em destaque por alguns segundos e volta |
| `#/celular` | Celular | pega senha (serviço + tipo), guarda o id em localStorage, mostra código, posição, previsão; ouve o SSE; quando posicao ≤ 2 mostra "prepare-se" e vibra (se der); quando chamada, tela grande "Vá ao Guichê X"; botão "Nova senha" depois de finalizada/ausente |
| `#/painel` | Painel (TV) | senha chamada em letras enormes + guichê; lista das últimas chamadas; contagem de aguardando por serviço; botão "Ativar som" que liga a voz (Web Speech API, pt-BR: "Senha C P zero zero sete, guichê três"); toca um bipe curto antes de falar |
| `#/guiche/:id` | Guichê | abrir (nome do atendente)/fechar; senha atual com tempo correndo; botões chamar / rechamar / iniciar / finalizar / ausente conforme o estado; fila que esse guichê pode chamar com pontuação |
| `#/gestor` | Gestor | cartões com totais, tabela por serviço e por guichê, alertas em destaque, abrir/fechar guichês, botão "Zerar o dia" com confirmação na própria tela |

Todas as telas atualizam pelo SSE (reconecta sozinho) e, se o SSE cair, fazem polling a cada 5 s.

## 7. Configuração (`api/src/config.js`)
```
PORTA = 3200
BONUS_PRIORIDADE_MIN = 15
LIMITE_ESPERA_MIN = 20
ALFA = 0.3
MAX_CHAMADAS = 3
ARQUIVO_ESTADO = data/estado.json
```

## 8. Testes (entrega 4)
`node --test` dentro de `api/`, sem dependências extras, com relógio injetável (`agora()` configurável) para simular espera. Cenários mínimos:

1. numeração sequencial por serviço e tipo (`CN-001`, `CN-002`, `CP-001`);
2. prioritária recém-chegada passa na frente de normal com 5 min de espera;
3. normal com 20 min passa na frente de prioritária com 4 min (anti-inanição);
4. guichê só chama serviços que atende;
5. chamar com fila vazia → 409;
6. chamar com guichê fechado ou ocupado → 409;
7. ciclo chamar → iniciar → finalizar atualiza a média móvel (`5 → 0,3·10 + 0,7·5 = 6,5`);
8. previsão de espera cai pela metade ao abrir o segundo guichê;
9. rechamar 3 vezes ok, 4ª dá 409; ausente libera o guichê;
10. estado salvo em arquivo e recarregado após reiniciar; reset zera tudo;
11. relatório fecha as contas (emitidas = finalizadas + ausentes + aguardando + em atendimento) e gera alerta acima de 20 min.

## 9. Convenções de código
- JavaScript puro (ESM), sem TypeScript. Nomes de variáveis, funções e comentários em português (`chamarProxima`, `calcularPontuacao`).
- Comentários só onde a regra não é óbvia; nada de cabeçalho enorme em cada arquivo.
- API: `src/servidor.js` (express + rotas), `src/fila.js` (regras puras: pontuação, próxima, previsão, média), `src/estado.js` (carregar/salvar/reset), `src/eventos.js` (SSE), `src/config.js`. Lógica de negócio não depende do Express, para ser testável.
- Front: `src/api.js` (fetch + SSE), `src/telas/*.jsx` uma por tela, `src/componentes/` só o que repete.
- Dois `package.json` (api e web). `npm start` sobe a API; `npm run dev -- --host` sobe o front.
