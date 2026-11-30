// Entrega 4 — Implementação e testes (25%)
const fs = require('fs');
const path = require('path');

const CAPTURAS = path.join(__dirname, '..', 'capturas');
const ASSETS = path.join(__dirname, '..', 'abnt_assets');

module.exports = (H) => {
  const { H1, H2, p, lista, quadro, tabela, figura, codigo, ref2 } = H;
  const T = [];

  // Captura de tela como figura, se o arquivo existir. Aceita nomes alternativos.
  // Celular (imagem em pé) sai com 7 cm; tela de computador, com 16 cm.
  function captura(nomes, titulo) {
    for (const n of [].concat(nomes)) {
      const origem = path.join(CAPTURAS, `${n}.png`);
      if (!fs.existsSync(origem)) continue;
      const destino = `cap_${n}.png`;
      fs.copyFileSync(origem, path.join(ASSETS, destino));
      const b = fs.readFileSync(origem);
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      return figura(destino, titulo, h > w ? 6 : 16);
    }
    return [];
  }

  T.push(H1('1', 'Como o algoritmo virou código', { quebra: false }));
  T.push(p('A entrega 3 terminou com seis funções em pseudocódigo e um laço de ações do guichê. Nesta etapa elas viraram JavaScript, a API ganhou rotas e o front ganhou telas. O Quadro 1 mostra onde cada coisa ficou. A API tem pouco mais de 560 linhas de código e 380 de teste; o front, cerca de 1 400 linhas contando o CSS.'));
  T.push(...quadro('Arquivos do projeto e o que cada um faz', [2.8, 6.2], [
    ['Arquivo', 'Conteúdo'],
    ['`api/src/config.js`', 'constantes: porta 3200, bônus 15, limite 20, ALFA 0,3, máximo de 3 chamadas, serviços e guichês padrão'],
    ['`api/src/fila.js`', 'as regras, sem Express: pontuação, ordenação da fila, próxima senha, posição e previsão, média móvel, código da senha'],
    ['`api/src/relatorio.js`', 'as contas do relatório do gestor e os alertas'],
    ['`api/src/estado.js`', 'estado inicial, leitura e gravação do arquivo JSON, virada de dia, reset'],
    ['`api/src/eventos.js`', 'o canal de tempo real (SSE)'],
    ['`api/src/app.js`', 'as rotas; recebe o estado e o relógio de fora'],
    ['`api/src/servidor.js`', 'junta tudo e sobe na porta'],
    ['`api/test/fila.test.js`', 'testes das regras puras (13 testes)'],
    ['`api/test/api.test.js`', 'testes das rotas, com servidor de verdade em porta efêmera (12 testes)'],
    ['`api/scripts/simular.js`', 'simulação que compara quatro regras de chamada (usada na entrega 5)'],
    ['`web/src/api.js`', 'chamadas à API e conexão SSE com reconexão e polling de reserva'],
    ['`web/src/telas/*.jsx`', 'uma tela por arquivo: Início, Totem, Celular, Painel, Guichê, Gestor'],
    ['`web/src/voz.js`', 'bipe e voz do painel'],
    ['`web/src/temas.js` e `temas.css`', 'os dez temas visuais (só variáveis de CSS)'],
  ]));

  T.push(H2('1.1', 'As regras em fila.js'));
  T.push(p('O arquivo `fila.js` é a tradução direta da entrega 3. Ele não importa o Express nem lê arquivo; recebe senhas, guichês e a hora atual como parâmetros e devolve respostas. A pontuação ficou com quatro linhas:'));
  T.push(codigo([
    'export function calcularPontuacao(senha, agora) {',
    '  const espera = minutosEntre(senha.criadaEm, agora);',
    "  const bonus = senha.tipo === 'prioritaria' ? BONUS_PRIORIDADE_MIN : 0;",
    '  return espera + bonus;',
    '}',
  ]));
  T.push(p('Na escolha da próxima senha houve uma mudança em relação ao pseudocódigo. Lá, a varredura guardava a maior pontuação num `para`. Em JavaScript o vetor já tem `sort`, então ordenamos a fila inteira e pegamos a primeira. Fizemos isso porque a rota `/api/guiches/:id/fila` precisa da fila completa em ordem para a tela do guichê, e não fazia sentido ter duas lógicas. O desempate pela senha mais antiga está no `||`: quando a diferença de pontuação é zero, vale a comparação das datas.'));
  T.push(codigo([
    '// Maior pontuação primeiro; no empate, quem chegou antes.',
    'export function ordenarFila(senhas, agora) {',
    '  return senhas',
    '    .map((senha) => ({ senha, pontuacao: calcularPontuacao(senha, agora) }))',
    '    .sort((a, b) => b.pontuacao - a.pontuacao || a.senha.criadaEm.localeCompare(b.senha.criadaEm));',
    '}',
    '',
    'export function candidatasDoGuiche(senhas, guiche) {',
    "  return senhas.filter((s) => s.status === 'aguardando' && guiche.servicos.includes(s.servicoId));",
    '}',
    '',
    'export function escolherProxima(senhas, guiche, agora) {',
    '  const fila = ordenarFila(candidatasDoGuiche(senhas, guiche), agora);',
    '  return fila.length ? fila[0].senha : null;',
    '}',
  ]));
  T.push(p('A média móvel e o código da senha ficaram iguais ao pseudocódigo. O contador de sequência é um registro com chave `servico:tipo`, por exemplo `caixa:prioritaria`.'));
  T.push(codigo([
    '// Média móvel exponencial. Atendimento curto demais foi engano de clique e não entra.',
    'export function atualizarMedia(mediaAtual, duracaoMin) {',
    '  if (duracaoMin < 0.2) return mediaAtual;',
    '  return ALFA * duracaoMin + (1 - ALFA) * mediaAtual;',
    '}',
    '',
    'export function proximoCodigo(estado, servico, tipo) {',
    '  const chave = `${servico.id}:${tipo}`;',
    '  const n = (estado.sequencias[chave] ?? 0) + 1;',
    '  estado.sequencias[chave] = n;',
    "  const letraTipo = tipo === 'prioritaria' ? 'P' : 'N';",
    "  return `${servico.letra}${letraTipo}-${String(n).padStart(3, '0')}`;",
    '}',
  ]));
  T.push(p('A posição e a previsão seguem o fluxograma (d): conta quem está na frente, conta guichês abertos, evita dividir por zero. O trecho abaixo é a parte que conta; o desempate `chegouAntes` é explicado na seção 7.'));
  T.push(codigo([
    'const naFrente = estado.senhas.filter((outra, ordem) => {',
    "  if (outra.id === senha.id || outra.status !== 'aguardando' || outra.servicoId !== senha.servicoId) return false;",
    '  const dela = calcularPontuacao(outra, agora);',
    '  return dela > minha || (dela === minha && chegouAntes(outra, ordem));',
    '}).length;',
    '',
    'const posicao = 1 + naFrente;',
    'const guichesAbertos = contarGuichesAbertos(estado.guiches, senha.servicoId);',
    'const media = estado.mediaServico[senha.servicoId];',
    'const previsaoMin = Math.round((posicao * media) / Math.max(1, guichesAbertos));',
  ]));

  T.push(H2('1.2', 'As rotas da API'));
  T.push(p('O laço `escolha acao` do pseudocódigo virou uma rota por ação. O Quadro 2 lista todas. Tudo responde JSON; os erros vêm como `{ "erro": "mensagem" }` com 400 (dado inválido), 404 (não existe) ou 409 (a ação não cabe no estado atual).'));
  T.push(...quadro('Rotas da API', [1.2, 3.2, 4.6], [
    ['Método', 'Rota', 'O que faz'],
    ['GET', '`/api/saude`', 'versão e dia corrente'],
    ['GET', '`/api/servicos`', 'serviços com quantos aguardam, média de atendimento e guichês abertos'],
    ['GET', '`/api/guiches`', 'guichês com a senha atual de cada um'],
    ['POST', '`/api/guiches/:id/abrir`', 'abre o guichê com o nome do atendente (400 sem nome)'],
    ['POST', '`/api/guiches/:id/fechar`', 'fecha; 409 se houver senha em andamento'],
    ['POST', '`/api/guiches/:id/chamar`', 'escolhe a próxima pela pontuação; 409 se fechado, ocupado ou fila vazia'],
    ['POST', '`/api/guiches/:id/rechamar`', 'repete a chamada; 409 na 4ª vez'],
    ['POST', '`/api/guiches/:id/iniciar`', 'a pessoa chegou; o atendimento começou'],
    ['POST', '`/api/guiches/:id/finalizar`', 'encerra, devolve a duração e atualiza a média do serviço'],
    ['POST', '`/api/guiches/:id/ausente`', 'a pessoa não apareceu; libera o guichê'],
    ['GET', '`/api/guiches/:id/fila`', 'quem esse guichê pode chamar, em ordem, com pontuação e espera'],
    ['POST', '`/api/senhas`', 'emite uma senha (201) com posição e previsão; 404 serviço inexistente, 400 tipo ou origem inválidos'],
    ['GET', '`/api/senhas/:id`', 'a senha com posição, previsão e nome do guichê'],
    ['GET', '`/api/painel`', '`atual` (última chamada), `historico` (as 7 anteriores) e aguardando por serviço'],
    ['GET', '`/api/relatorio`', 'totais, por serviço, por guichê, por tipo e alertas'],
    ['GET', '`/api/eventos`', 'SSE: primeiro o estado, depois um evento a cada mudança'],
    ['POST', '`/api/reset`', 'zera o dia'],
  ]));
  T.push(p('As sete ações do guichê têm a mesma forma: achar o guichê, conferir o estado, mudar, salvar, avisar. Para não repetir isso sete vezes, escrevemos uma função `acaoDeGuiche` que recebe o nome da rota e a regra. A regra devolve ou um corpo de resposta ou um par `[código, mensagem]` de erro. A ação de chamar fica assim:'));
  T.push(codigo([
    "acaoDeGuiche('chamar', (guiche) => {",
    "  if (guiche.status === 'fechado') return { erro: [409, 'guichê fechado; abra antes de chamar'] };",
    "  if (guiche.status !== 'livre') return { erro: [409, 'o guichê já está com uma senha; finalize ou marque ausente'] };",
    '  const senha = escolherProxima(estado.senhas, guiche, agora());',
    "  if (!senha) return { erro: [409, 'fila vazia'] };",
    '',
    "  senha.status = 'chamada';",
    '  senha.chamadaEm = agora().toISOString();',
    '  senha.guicheId = guiche.id;',
    '  senha.chamadas = 1;',
    "  guiche.status = 'chamando';",
    '  guiche.senhaAtualId = senha.id;',
    '  registrarChamada(senha, guiche);',
    "  mudou('senha_chamada', { senha: visaoSenha(senha), guiche: visaoGuiche(guiche) });",
    '  return { corpo: { guiche: visaoGuiche(guiche), senha: visaoSenha(senha) } };',
    '});',
  ]));
  T.push(p('A função `mudou` é a saída comum de toda alteração: pede para gravar o estado e emite o evento para quem estiver conectado, sempre com o painel atualizado junto. Assim nenhuma rota esquece de salvar ou de avisar.'));

  T.push(H2('1.3', 'Tempo real com SSE'));
  T.push(p('Para o painel, o celular e o guichê mudarem no instante do clique, usamos _Server-Sent Events_ (MDN, 2025a): o navegador abre uma conexão com `/api/eventos` e a API escreve nela cada vez que algo muda. É mais simples que WebSocket porque só a API fala, e o `EventSource` do navegador reconecta sozinho se a conexão cair. O servidor guarda as conexões abertas num conjunto e, a cada evento, escreve a mesma mensagem em todas:'));
  T.push(codigo([
    'function emitir(nome, dados) {',
    '  const mensagem = `event: ${nome}\\ndata: ${JSON.stringify(dados)}\\n\\n`;',
    '  for (const res of clientes) res.write(mensagem);',
    '}',
  ]));
  T.push(p('Ao conectar, o cliente recebe primeiro um evento `estado` com painel, guichês e serviços, para a tela não começar vazia. A cada 25 segundos sai um comentário `: ping`, que mantém a conexão viva atrás de proxies. No front, se o `EventSource` entra em erro, a tela passa a consultar a API a cada 5 segundos até a conexão voltar; quem olha para o painel não percebe a diferença.'));

  T.push(H2('1.4', 'Estado em arquivo'));
  T.push(p('O estado inteiro (senhas, guichês, sequências, histórico e médias) é um objeto em memória. A cada mudança a API agenda uma gravação em `data/estado.json` 200 ms depois; se vierem três mudanças seguidas, grava uma vez só. Na subida, a API lê o arquivo: se não existe ou está corrompido, começa um dia limpo; se o dia gravado é outro, zera as senhas e mantém só as médias aprendidas. Ao receber Ctrl+C, grava na hora antes de sair.'));

  T.push(H1('2', 'Decisões de implementação'));
  T.push(p('Programar é quando a modelagem encontra a realidade. Registramos aqui o que mudou em relação às entregas 2 e 3 e por quê. Nenhuma mudança altera a regra da fila; o desempate novo, que veio de um defeito, está na seção 7.'));
  T.push(...lista([
    '**Ordenar em vez de varrer.** `escolherProxima` ordena a fila e pega a primeira, em vez do laço "guarda a maior". O resultado é o mesmo; a vantagem é a rota `/fila` reaproveitar a ordenação para a tela do guichê.',
    '**Um módulo a mais.** As contas do relatório ficaram em `relatorio.js`, separadas de `fila.js`, porque são outro assunto (somar e tirar média do dia) e o arquivo da fila ficaria com o dobro do tamanho.',
    '**Painel com `atual` e `historico` separados.** A especificação dizia "as últimas 8 chamadas". A API devolve a mais recente em `atual` e as sete anteriores em `historico`, porque o painel desenha a atual em letras grandes e as outras numa lista. Cada chamada traz também `tipo`, `guicheId` e `chamadas`, que o painel usa para piscar, falar e escrever "2ª chamada".',
    '**"Em atendimento" no relatório inclui a senha chamada.** Para a identidade emitidas = finalizadas + ausentes + aguardando + emAtendimento fechar, `totais.emAtendimento` conta tanto `chamada` quanto `em_atendimento`. Uma senha chamada já está "no guichê" do ponto de vista do gestor.',
    '**Virada de dia mantém as médias.** A especificação mandava zerar tudo. Decidimos que a média de atendimento aprendida ontem é um chute melhor para hoje do que os 5, 8 e 3 minutos da configuração. O reset manual, esse zera tudo.',
    '**Serviço inexistente responde 404, não 400.** Na modelagem estava 400 "serviço inválido". Como o serviço é um recurso que pode ou não existir, 404 descreve melhor; tipo e origem inválidos continuam 400.',
    '**`GET /api/senhas/:id` devolve mais campos.** Além de posição e previsão, vem `servicoNome`, `guicheNome` e `guichesAbertos`, para o celular não precisar de uma segunda chamada só para mostrar "Caixa" ou "Guichê 3".',
    '**Abrir um guichê já aberto troca o atendente.** A modelagem só permitia abrir se fechado; trocar de turno sem fechar é útil e não afeta a senha em andamento.',
    '**Identificador da senha com 8 caracteres.** Um UUID inteiro é longo demais para a URL do celular; 8 caracteres bastam para um dia.',
  ]));


  T.push(H1('3', 'Cenários de teste'));
  T.push(p('A entrega 3 listou onze cenários. Ao escrever os testes, acrescentamos outros que o código pediu: validação de entrada, empate, arquivo corrompido, virada de dia e o canal de eventos. No total são 25 testes em 13 grupos, divididos em dois arquivos: `fila.test.js` testa as funções puras sem subir servidor; `api.test.js` sobe a API de verdade e conversa com ela por HTTP. O Quadro 3 lista todos.'));
  T.push(...quadro('Cenários de teste e resultado', [0.8, 3.4, 3.8, 1], [
    ['Nº', 'Cenário', 'O que verifica', 'Resultado'],
    ['1', 'numeração sequencial', '`CN-001`, `CN-002`, `CP-001`, `AN-001`; a resposta é 201 com status `aguardando`', 'passou'],
    ['1b', 'validação ao emitir', 'serviço inexistente dá 404; tipo `vip` dá 400', 'passou'],
    ['2', 'prioritária recém-chegada', 'normal com 5 min de espera perde para prioritária com 0 min (15 > 5)', 'passou'],
    ['3', 'anti-inanição', 'normal com 20 min passa na frente de prioritária com 4 min; a rota `/fila` mostra 20 e 19', 'passou'],
    ['3b', 'empate de pontuação', 'normal com 30 min e prioritária com 15 min empatam em 30; ganha a mais antiga', 'passou'],
    ['3c', 'senha fora da fila', 'senha finalizada não entra na escolha', 'passou'],
    ['4', 'guichê e serviço', 'guichê 1 (só Caixa) não chama senha de Atendimento; chama a de Caixa', 'passou'],
    ['5', 'fila vazia', 'chamar sem candidata responde 409 "fila vazia"', 'passou'],
    ['6', 'estado do guichê', 'fechado não chama; ocupado não chama de novo; não fecha com senha na mão; atendendo não chama', 'passou'],
    ['6b', 'validação ao abrir', 'sem nome do atendente dá 400; guichê `g9` dá 404', 'passou'],
    ['7', 'ciclo completo', 'chamar, iniciar, finalizar: duração 10 min, média 5 → 6,5, guichê volta a `livre`', 'passou'],
    ['7b', 'média móvel pura', '`atualizarMedia(5, 10)` = 6,5; duração 0,1 é ignorada', 'passou'],
    ['8', 'previsão', 'com 1 guichê aberto a previsão é 10 min; com 2, cai para 5', 'passou'],
    ['8b', 'posição e previsão puras', 'posição 3 com dois na frente; 0 guichês conta como 1 e traz aviso; 2 guichês dá 7,5 → 8', 'passou'],
    ['9', 'rechamar e ausente', '3 chamadas passam, a 4ª dá 409; ausente deixa o guichê `livre` e a senha `ausente`', 'passou'],
    ['10', 'persistência', 'arquivo gravado após 200 ms; recarregado traz 2 senhas, sequências, atendente e histórico; no dia seguinte senhas somem e guichês fecham; reset zera e a próxima senha é `CN-001`', 'passou'],
    ['10b', 'arquivo ruim', 'sem arquivo ou com JSON inválido, começa um dia limpo com 4 guichês', 'passou'],
    ['11', 'relatório e alerta', 'com 4 senhas (1 finalizada, 1 ausente, 2 aguardando) as contas fecham; espera de 25 min gera alerta "Abra outro guichê para Caixa"', 'passou'],
    ['12', 'SSE', 'ao conectar chega `event: estado`; ao emitir senha chega `senha_criada` com `IN-001`', 'passou'],
    ['13', 'pontuação pura', 'normal vale a espera; prioritária vale espera + 15; guichê só enxerga seus serviços', 'passou'],
  ]));

  T.push(H1('4', 'Como os testes foram escritos'));
  T.push(p('Usamos o `node --test` e o `node:assert/strict`, que vêm com o Node 20. Não instalamos nenhuma biblioteca de teste; o `npm test` roda em menos de um segundo. Três truques fizeram os testes ficarem simples.'));
  T.push(H2('4.1', 'Relógio de mentira'));
  T.push(p('A regra da fila depende de quanto tempo passou. Esperar 20 minutos dentro de um teste não dá. Por isso `criarApp` recebe uma função `agora` de fora; na produção ela é `() => new Date()`, no teste é um relógio que só anda quando mandamos:'));
  T.push(codigo([
    '// Relógio de mentira: os testes avançam o tempo em vez de esperar.',
    "function criarRelogio(inicio = '2026-11-30T09:00:00') {",
    '  let t = new Date(inicio).getTime();',
    '  return { agora: () => new Date(t), avancar: (min) => { t += min * 60000; } };',
    '}',
  ]));
  T.push(p('Com isso o teste do cenário 3 fica legível: emite uma normal, avança 16 minutos, emite uma prioritária, avança 4, e confere que a fila mostra 20 e 19 e que o guichê chama a normal.'));
  T.push(codigo([
    "test('normal com 20 min passa na frente de prioritária com 4 min (anti-inanição)', async (t) => {",
    '  const { senha, abrir, acao, relogio, api } = await subir(t);',
    "  await abrir('g1');",
    "  await senha('caixa', 'normal');",
    '  relogio.avancar(16);',
    "  await senha('caixa', 'prioritaria');",
    '  relogio.avancar(4);',
    "  const fila = (await api('GET', '/api/guiches/g1/fila')).corpo;",
    "  assert.deepEqual(fila.map((s) => [s.codigo, s.pontuacao]), [['CN-001', 20], ['CP-001', 19]]);",
    "  assert.equal((await acao('g1', 'chamar')).corpo.senha.codigo, 'CN-001');",
    '});',
  ]));
  T.push(H2('4.2', 'Servidor em porta efêmera'));
  T.push(p('Cada teste da API sobe um servidor próprio com `app.listen(0)`: o sistema operacional escolhe uma porta livre, e os testes podem rodar em paralelo sem brigar pela 3200. A função `subir(t)` registra em `t.after` o fechamento do servidor e do canal SSE, para nenhum teste deixar processo pendurado. Ela também devolve atalhos (`senha`, `abrir`, `acao`) para os testes não repetirem o `fetch` com cabeçalhos a cada linha.'));
  T.push(H2('4.3', 'Arquivo temporário e gravação injetada'));
  T.push(p('O teste de persistência cria uma pasta com `fs.mkdtempSync`, passa `aoSalvar: persistencia.salvar` para a API e, depois de 300 ms (o tempo do _debounce_ mais folga), lê o arquivo de volta com `carregarEstado`. Para testar a virada de dia, chama `carregarEstado` com um relógio 24 horas à frente. Os demais testes passam um `aoSalvar` vazio e não tocam no disco.'));
  T.push(H2('4.4', 'Regras puras sem servidor'));
  T.push(p('`fila.test.js` monta senhas à mão com uma função `senha(id, tipo, minutoDeCriacao)` e chama `escolherProxima`, `calcularPontuacao`, `atualizarMedia`, `proximoCodigo` e `calcularPosicaoEPrevisao` diretamente. Esses treze testes rodam em 10 ms e são os primeiros a quebrar quando alguém mexe na regra.'));

  T.push(H1('5', 'Resultados'));
  T.push(H2('5.1', 'Testes automatizados'));
  T.push(p('A saída completa do `npm test` está em `docs/resultado_testes.txt`. O trecho abaixo mostra o começo e o resumo.'));
  T.push(codigo([
    '> filazero-api@1.0.0 test',
    '> node --test test/',
    '',
    'TAP version 13',
    '# Subtest: 1. numeração das senhas',
    '    ok 1 - sequencial por serviço e tipo: CN-001, CN-002, CP-001, AN-001',
    '    ok 2 - serviço inexistente dá 404 e tipo inválido dá 400',
    '# Subtest: 2 e 3. prioridade com envelhecimento',
    '    ok 1 - prioritária recém-chegada passa na frente de normal esperando há 5 min',
    '    ok 2 - normal com 20 min passa na frente de prioritária com 4 min (anti-inanição)',
    '# Subtest: 4, 5 e 6. regras de quem pode chamar',
    '    ok 1 - guichê só chama serviços que atende',
    '    ok 2 - fila vazia responde 409',
    '    ok 3 - guichê fechado ou já ocupado não chama',
    '    ok 4 - abrir sem nome do atendente dá 400; guichê inexistente dá 404',
    '    (...)',
    '1..13',
    '# tests 25',
    '# suites 13',
    '# pass 25',
    '# fail 0',
    '# duration_ms 604.547412',
  ]));
  T.push(H2('5.2', 'Sessão manual com curl'));
  T.push(p('Além dos testes automáticos, rodamos a API e conversamos com ela pelo `curl`, para ver as respostas inteiras. A sessão está em `docs/sessao_curl.txt`; o Quadro 4 resume as 14 chamadas na ordem em que foram feitas.'));
  T.push(...quadro('Sessão manual: rota, entrada e o que a API respondeu', [3, 2.4, 3.6], [
    ['Chamada', 'Entrada', 'Resposta (resumida)'],
    ['`GET /api/saude`', '—', '`ok: true`, versão 1.0.0, dia 2026-11-30'],
    ['`GET /api/servicos`', '—', 'Caixa, Atendimento e Informações com 0 aguardando e 0 guichês abertos'],
    ['`POST /api/senhas`', 'caixa, normal, totem', '201: `CN-001`, posição 1, previsão 5 min, aviso "nenhum guichê aberto"'],
    ['`POST /api/senhas`', 'caixa, prioritária, celular', '201: `CP-001`, posição 1 (passou na frente de `CN-001`)'],
    ['`POST /api/guiches/g1/abrir`', 'atendente Israel', 'guichê 1 `livre`, atendente Israel'],
    ['`GET /api/guiches/g1/fila`', '—', '`CP-001` com 15 pontos, depois `CN-001` com 0'],
    ['`POST /api/guiches/g1/chamar`', '—', 'chamou `CP-001`; guichê `chamando`; senha com `chamadas: 1`'],
    ['`POST /api/guiches/g1/iniciar`', '—', 'senha `em_atendimento`; guichê `atendendo`'],
    ['`POST /api/guiches/g1/finalizar`', '—', 'senha `finalizada`, `duracaoMin: 0`; guichê `livre`'],
    ['`POST /api/guiches/g1/chamar`', '—', 'chamou `CN-001`'],
    ['`POST /api/guiches/g1/chamar`', '—', '409: "o guichê já está com uma senha; finalize ou marque ausente"'],
    ['`GET /api/painel`', '—', '`atual` = `CN-001` no Guichê 1; `historico` = `CP-001`; 0 aguardando'],
    ['`GET /api/relatorio`', '—', 'emitidas 2 = finalizadas 1 + ausentes 0 + aguardando 0 + no guichê 1; sem alertas'],
    ['`GET /api/eventos`', '—', '`event: estado` com painel, guichês e serviços'],
  ]));
  T.push(p('Dois detalhes dessa sessão valem registro. A segunda senha, prioritária, foi emitida 23 milissegundos depois da primeira e já apareceu em posição 1, com 15 pontos contra 0: a regra funciona desde o primeiro instante. E o `finalizar` veio logo depois do `iniciar`, com `duracaoMin: 0`; a média do Caixa continuou em 5, porque atendimentos abaixo de 0,2 minuto não entram. Na demonstração vamos esperar alguns segundos entre os dois cliques para a média mexer.'));

  T.push(H1('6', 'Testes no navegador'));
  T.push(p('O front não tem teste automatizado; testamos as telas abrindo cada uma numa aba do navegador, com a API rodando ao lado, e seguindo o caminho que uma pessoa faria. O roteiro foi:'));
  T.push(...lista([
    'abrir o **Início**: os atalhos aparecem, o QR code é gerado com o endereço `#/celular` e a faixa de erro só aparece quando a API está fora do ar;',
    'no **Totem**, escolher Caixa e depois Normal: a senha `CN-001` aparece em letras grandes com posição e previsão, e a tela volta sozinha ao primeiro passo depois de 6 segundos;',
    'no **Celular**, tirar uma senha prioritária: a tela mostra código, posição e previsão; fechar a aba e reabrir traz a mesma senha, porque o id fica no `localStorage`;',
    'no **Guichê 1**, digitar um nome e abrir: a fila à direita lista as duas senhas com a prioritária na frente e as pontuações; clicar em "Chamar próxima" muda o cartão para `CP-001` com o cronômetro correndo;',
    'no **Painel**, com o som ativado, a chamada pisca e a voz diz "Senha C P, zero zero um, Guichê 1"; o histórico e a contagem de aguardando mudam no mesmo instante;',
    'de volta ao **Celular**, a tela vira "Vá ao Guichê 1" e o aparelho vibra (quando o navegador permite);',
    'no **Guichê**, iniciar, esperar, finalizar: o guichê volta a livre; chamar de novo traz `CN-001`;',
    'no **Gestor**, os totais batem com o relatório, o tempo médio do Caixa muda depois do primeiro atendimento e, deixando uma senha parada por mais de 20 minutos, aparece o alerta em destaque;',
    'derrubar a API com Ctrl+C e subir de novo: as telas mostram "reconectando", voltam sozinhas e as senhas continuam lá;',
    'trocar o tema pelo seletor do cabeçalho: todas as telas mudam de cor e a escolha persiste ao recarregar.',
  ], { num: true }));
  T.push(p('As capturas a seguir foram tiradas durante esse roteiro.'));
  T.push(...captura('inicio', 'Tela inicial, com os atalhos e o QR code para o celular'));
  T.push(...captura('totem-senha', 'Totem: senha emitida, com posição e previsão'));
  T.push(...captura(['guiche1-chamando-recorte', 'guiche1-chamando'], 'Guichê 1 com a senha chamada e a fila ordenada por pontuação'));
  T.push(...captura('painel', 'Painel de chamadas'));
  T.push(...captura('celular-aguardando', 'Celular: senha aguardando, com posição e previsão'));
  T.push(...captura('celular-chamada', 'Celular: senha chamada'));
  T.push(...captura(['gestor-recorte', 'gestor'], 'Gestor: totais, tabelas e alerta'));

  T.push(H1('7', 'Problemas encontrados e correções'));
  T.push(p('Nem tudo saiu certo de primeira. Registramos os problemas que apareceram, como foram descobertos e o que mudou.'));
  T.push(H2('7.1', 'Duas senhas no mesmo milissegundo'));
  T.push(p('O teste de posição e previsão criava três senhas seguidas. Como o teste roda rápido, duas delas nasceram no mesmo milissegundo, com `criadaEm` idêntico. A pontuação empatava, a data empatava, e a função `calcularPosicaoEPrevisao` não sabia quem estava na frente de quem: as duas senhas apareciam na posição 1. Na fila do guichê isso não acontecia, porque o `sort` do JavaScript é estável e mantinha a ordem de emissão, mas a posição mostrada no celular ficava errada.'));
  T.push(p('A correção foi usar a ordem em que a senha entrou no vetor `estado.senhas` como último critério de desempate: quem foi emitida antes está na frente. É a função `chegouAntes` do trecho da seção 1.1:'));
  T.push(codigo([
    'const minhaOrdem = estado.senhas.indexOf(senha);',
    '// Empate de pontuação: quem chegou antes está na frente (pelo horário e, no mesmo instante, pela ordem de emissão).',
    'const chegouAntes = (outra, ordem) =>',
    '  outra.criadaEm < senha.criadaEm || (outra.criadaEm === senha.criadaEm && ordem < minhaOrdem);',
  ]));
  T.push(p('Na vida real duas pessoas não apertam o botão no mesmo milissegundo, mas o teste mostrou um caso em que a regra escrita na entrega 2 ("em empate, a mais antiga") não tinha resposta. Ficou mais completa.'));
  T.push(H2('7.2', 'A fila do guichê envelhecia sem avisar'));
  T.push(p('A tela do guichê recarregava a fila só quando chegava um evento. Como a pontuação cresce com o tempo, a ordem pode mudar sem nenhum evento: uma normal esperando há 14 minutos está atrás de uma prioritária recém-chegada, e dois minutos depois está na frente. A tela ficava com a ordem velha. Acrescentamos uma recarga a cada 30 segundos, além da recarga por evento.'));
  T.push(H2('7.3', 'O navegador não deixa tocar som sozinho'));
  T.push(p('A primeira versão do painel chamava a voz direto ao receber o evento, e nada saía. Os navegadores bloqueiam áudio até a pessoa interagir com a página. A solução foi o botão "Ativar som" no cabeçalho do painel: o clique cria o contexto de áudio e libera o sintetizador de voz. Quem liga a TV da sala precisa clicar uma vez; depois o painel fala sozinho.'));
  T.push(H2('7.4', 'A voz lia "CP-007" como uma palavra'));
  T.push(p('O sintetizador tentava pronunciar "cê-pê sete" ou algo parecido, dependendo da voz instalada. Passamos a soletrar o código antes de falar: `CP-007` vira "C P, zero zero sete". A função `soletrar` em `voz.js` separa as letras e troca cada dígito pela palavra.'));
  T.push(H2('7.5', 'Senha de ontem no celular'));
  T.push(p('O celular guarda o id da senha no `localStorage`. No dia seguinte, a API já zerou e responde 404 para aquele id; a tela ficava presa num erro. Agora, ao receber "senha não encontrada", a tela esquece o id e volta para a escolha de serviço. Qualquer outro erro (API fora do ar) mantém a senha e tenta de novo.'));
  T.push(H2('7.6', 'O que não foi problema, mas parecia'));
  T.push(p('Na sessão manual, a média do Caixa não mudou depois do primeiro atendimento. Achamos que era defeito; era a regra dos 0,2 minuto funcionando, porque o `finalizar` veio no segundo seguinte ao `iniciar`. Deixamos a regra e anotamos no roteiro da demonstração.'));

  T.push(H1('8', 'Fechamento'));
  T.push(p('O algoritmo da entrega 3 está em produção: 25 testes passam, a sessão manual confirma as respostas, e as telas fazem o caminho completo de uma senha. Os problemas encontrados foram pequenos e todos ficaram registrados com a correção. A entrega 5 apresenta o sistema pronto, com uma simulação que compara a regra de envelhecimento com as alternativas, as limitações e o que faríamos a seguir.'));

  T.push(H1('', 'Referências'));
  T.push(ref2('EXPRESS. ', 'Express 4.x: API reference', '. OpenJS Foundation, 2025. Disponível em: https://expressjs.com/en/4x/api.html. Acesso em: 30 nov. 2026.'));
  T.push(ref2('MDN WEB DOCS. ', 'Using server-sent events', '. Mozilla, 2025a. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events. Acesso em: 30 nov. 2026.'));
  T.push(ref2('MDN WEB DOCS. ', 'Web Speech API', '. Mozilla, 2025b. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API. Acesso em: 30 nov. 2026.'));
  T.push(ref2('NODE.JS. ', 'Test runner: node:test', '. OpenJS Foundation, 2025. Disponível em: https://nodejs.org/api/test.html. Acesso em: 30 nov. 2026.'));
  T.push(ref2('REACT. ', 'React: the library for web and native user interfaces', '. Meta, 2025. Disponível em: https://react.dev/. Acesso em: 30 nov. 2026.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Modularização', '. Salvador: UNIFACS, 2026b. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));

  return {
    T,
    nomeDoc: 'Entrega 4 – Implementação e testes',
    natureza: 'Entrega parcial 4 (Implementação e testes) apresentada à Unidade Curricular Programação de Soluções Computacionais, da Universidade Salvador – UNIFACS, como parte da Avaliação A3, Equipe 10, Tema 4 – Sistema de Atendimento e Senhas.',
  };
};
