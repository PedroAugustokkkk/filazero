// Entrega 5 — Solução final e apresentação (25%)
const fs = require('fs');
const path = require('path');

const CAPTURAS = path.join(__dirname, '..', 'capturas');
const ASSETS = path.join(__dirname, '..', 'abnt_assets');

module.exports = (H) => {
  const { H1, H2, p, lista, quadro, tabela, figura, codigo, ref2 } = H;
  const T = [];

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

  T.push(H1('1', 'A solução final', { quebra: false }));
  T.push(p('O FilaZero ficou pronto com tudo o que a entrega 1 prometeu. É um sistema de atendimento por senhas em duas partes: uma API em Node com Express, que guarda o estado do dia e decide quem é o próximo, e uma aplicação web em React com seis telas, uma para cada pessoa que participa do atendimento. As duas conversam por HTTP e por um canal de eventos que empurra cada mudança para todas as telas no instante em que acontece.'));
  T.push(...quadro('O que ficou pronto', [2.4, 6.6], [
    ['Parte', 'Entregue'],
    ['API', '17 rotas; regra de prioridade com envelhecimento; previsão de espera por média móvel; relatório com alerta; estado em arquivo com virada de dia; eventos em tempo real (SSE)'],
    ['Totem', 'tela de toque com botões grandes: serviço → tipo → senha em destaque por 6 s'],
    ['Celular', 'senha pelo QR code; posição e previsão ao vivo; vibra quando faltam 2 e quando é chamada; reabre a mesma senha se a página fechar'],
    ['Painel', 'senha e guichê em letras grandes; pisca e fala a chamada; últimas chamadas; aguardando por serviço'],
    ['Guichê', 'abrir com nome; chamar, rechamar, iniciar, finalizar, ausente; cronômetro; fila com pontuação de cada senha'],
    ['Gestor', 'totais do dia; por serviço, por guichê e por tipo; alerta acima de 20 min; abrir e fechar guichês; zerar o dia'],
    ['Visual', 'dez temas trocáveis em qualquer tela'],
    ['Qualidade', '25 testes automáticos passando; sessão manual documentada; simulação comparando regras'],
  ]));
  T.push(H2('1.1', 'As telas'));
  T.push(p('As capturas a seguir mostram o sistema rodando com o tema padrão, o de clínica.'));
  T.push(...captura('inicio', 'Início: atalhos para as telas e QR code para o celular'));
  T.push(...captura('totem-servico', 'Totem: a pessoa escolhe o serviço'));
  T.push(...captura('totem-tipo', 'Totem: normal ou prioritária'));
  T.push(...captura('totem-senha', 'Totem: senha emitida, com posição e previsão'));
  T.push(...captura('painel', 'Painel da sala de espera'));
  T.push(...captura(['guiche1-chamando-recorte', 'guiche1-chamando'], 'Guichê 1: senha chamada e fila ordenada por pontuação'));
  T.push(...captura('celular-form', 'Celular: escolha do serviço e do tipo'));
  T.push(...captura('celular-aguardando', 'Celular: acompanhando a senha'));
  T.push(...captura('celular-chamada', 'Celular: a senha foi chamada'));
  T.push(...captura(['gestor-recorte', 'gestor'], 'Gestor: números do dia e alerta'));
  T.push(H2('1.2', 'Os dez temas'));
  T.push(p('Como o mesmo sistema serve a uma clínica, a um banco ou a um órgão público, fizemos dez temas visuais e um seletor no cabeçalho de cada tela. Os temas são só CSS: cada um redefine as variáveis de cor, fonte e arredondamento, e o restante da folha de estilo lê delas. Nenhuma linha de JavaScript da lógica muda; a escolha fica salva no navegador. O Quadro 2 lista os dez.'));
  T.push(...quadro('Temas visuais', [2.2, 6.8], [
    ['Tema', 'Para que tipo de lugar'],
    ['Clínica (padrão)', 'fundo claro, azul-petróleo; o mais neutro'],
    ['Alto contraste', 'preto e amarelo, para acessibilidade e TVs antigas'],
    ['Banco', 'azul-marinho e dourado'],
    ['Serviço público', 'branco e azul, no espírito dos sites do governo'],
    ['Aeroporto', 'fundo escuro e âmbar, como os painéis de voo'],
    ['Pastel', 'tons suaves, para consultório infantil'],
    ['Industrial', 'cinza e amarelo de sinalização'],
    ['Editorial', 'preto no branco com um vermelho, tipo jornal'],
    ['Noite', 'escuro com azul e lilás'],
    ['LED', 'preto com vermelho, imitando os painéis de LED antigos'],
  ]));
  T.push(...captura('seletor-tema', 'O seletor de temas no cabeçalho'));
  T.push(...captura('painel-banco', 'Painel com o tema Banco'));
  T.push(...captura('painel-contraste', 'Painel com o tema Alto contraste'));
  T.push(...captura('painel-led', 'Painel com o tema LED'));

  T.push(H1('2', 'Como rodar e roteiro da demonstração'));
  T.push(H2('2.1', 'Como rodar'));
  T.push(p('Precisa só do Node 20 ou mais novo. Em dois terminais:'));
  T.push(codigo([
    '# API (porta 3200)',
    'cd api',
    'npm install',
    'npm start',
    '',
    '# front (porta 5200), em outro terminal',
    'cd web',
    'npm install',
    'npm run dev -- --host',
    '',
    '# testes',
    'cd api && npm test',
  ]));
  T.push(p('Abre-se `http://localhost:5200`. O celular precisa estar na mesma rede Wi-Fi e usar o endereço que aparece na tela inicial, com o IP do computador no lugar de `localhost`; o front procura a API no mesmo endereço, porta 3200.'));
  T.push(H2('2.2', 'Roteiro da demonstração'));
  T.push(p('A apresentação segue o caminho de uma senha, do começo ao fim, em cerca de oito minutos. Antes de começar: API e front no ar, dia zerado pelo gestor, três abas abertas (painel, guichê 1, gestor) e o celular com a câmera pronta.'));
  T.push(...lista([
    '**Painel na TV.** Abrir `#/painel` em tela cheia e clicar em "Ativar som". Explicar que o painel está vazio porque o dia acabou de começar.',
    '**Senha normal no totem.** Em `#/totem`, Caixa → Normal. Sai `CN-001` com "1º da fila" e o aviso de que nenhum guichê está aberto. Mostrar que o painel já conta 1 aguardando no Caixa.',
    '**Senha prioritária no celular.** Apontar o celular para o QR code da tela inicial, escolher Caixa → Prioritária. Sai `CP-001`, posição 1. Perguntar à plateia: por que a prioritária, que chegou depois, está em primeiro?',
    '**Abrir o guichê 1.** Em `#/guiche/g1`, digitar o nome e abrir. A fila à direita mostra `CP-001` com 15 pontos e `CN-001` com 0 ou 1 ponto. Aqui se explica a pontuação (seção 3).',
    '**Chamar.** Clicar em "Chamar próxima". O painel pisca, fala "Senha C P, zero zero um, Guichê 1", e o celular vibra e mostra "Vá ao Guichê 1". Tudo ao mesmo tempo, sem recarregar nada.',
    '**Iniciar e finalizar.** Iniciar, contar uns 15 segundos conversando, finalizar. Mostrar no gestor que o tempo médio do Caixa mudou de 5 para um valor próximo (a média móvel).',
    '**Chamar de novo.** Agora vem `CN-001`. Marcar como ausente para mostrar que o guichê fica livre.',
    '**O envelhecimento.** Mostrar na tela do guichê uma fila montada antes da apresentação, com uma normal esperando há mais de 15 minutos na frente de uma prioritária recém-chegada. É a prova de que a fila comum não trava.',
    '**Gestor.** Totais, tabela por serviço e por guichê, e o alerta de espera acima de 20 minutos, se houver senha parada.',
    '**Trocar o tema.** Pelo seletor do cabeçalho, mudar o painel para Banco e depois LED, para mostrar que o mesmo sistema cabe em outros lugares.',
  ], { num: true }));
  T.push(p('Plano B: se o Wi-Fi da sala não deixar o celular alcançar o notebook, a tela do celular é aberta no próprio navegador com a janela estreita. Se o som não sair, o painel continua piscando e mostrando a senha. Se nada subir, há a sessão de `curl` e a saída dos testes em `docs/`.'));

  T.push(H1('3', 'O algoritmo explicado'));
  T.push(H2('3.1', 'Para quem não programa'));
  T.push(p('Imagine que cada pessoa na sala de espera segura um cartão com um número que cresce um ponto por minuto. Quem tem prioridade por lei recebe o cartão já com 15 pontos. Quando o guichê fica livre, chama quem tem mais pontos. Uma pessoa com prioridade que acabou de chegar tem 15; passa na frente de qualquer um que esteja esperando há menos de 15 minutos. Mas quem já está sentado há 20 minutos tem 20, mais do que uma pessoa com prioridade que chegou há 4 (4 + 15 = 19). Então a fila comum anda sempre, só que mais devagar quando há prioritários. O número 15 é um ajuste: maior, a prioridade pesa mais; menor, pesa menos.'));
  T.push(H2('3.2', 'Para quem programa'));
  T.push(p('Cada senha aguardando tem uma pontuação calculada na hora da pergunta: `espera + bonus`, em minutos, com `bonus = 15` para prioritária e 0 para normal. O guichê ordena as senhas aguardando dos serviços que atende pela pontuação, decrescente, com desempate pela mais antiga, e chama a primeira. O custo é ordenar n senhas, o que para algumas centenas por dia é instantâneo.'));
  T.push(codigo([
    'export function calcularPontuacao(senha, agora) {',
    '  const espera = minutosEntre(senha.criadaEm, agora);',
    "  const bonus = senha.tipo === 'prioritaria' ? BONUS_PRIORIDADE_MIN : 0;",
    '  return espera + bonus;',
    '}',
    '',
    'export function escolherProxima(senhas, guiche, agora) {',
    '  const fila = ordenarFila(candidatasDoGuiche(senhas, guiche), agora);',
    '  return fila.length ? fila[0].senha : null;',
    '}',
  ]));
  T.push(p('A Tabela 1 resume o teste de mesa da entrega 3: quatro senhas do Caixa e um guichê chamando em quatro instantes. A linha das 10h21 é a que mostra o envelhecimento funcionando.'));
  T.push(...tabela('Teste de mesa resumido (bônus de 15 min)', [1.4, 1.9, 1.9, 1.9, 1.9], [
    ['Instante', 'CN-001 (10h00)', 'CP-001 (10h12)', 'CN-002 (10h14)', 'CP-002 (10h17)'],
    ['10h20', '20', '**23** ← chamada', '6', '18'],
    ['10h21', '**21** ← chamada', '—', '7', '19'],
    ['10h25', '—', '—', '11', '**23** ← chamada'],
    ['10h30', '—', '—', '**16** ← chamada', '—'],
  ]));
  T.push(p('Em volta dessa regra há três contas auxiliares: a previsão de espera (`posição × média do serviço ÷ guichês abertos`), a média móvel do tempo de atendimento (`0,3 × último + 0,7 × anterior`) e o alerta do gestor (alguém aguardando há mais de 20 minutos). Todas estão em `api/src/fila.js` e `relatorio.js`.'));

  T.push(H1('4', 'Resultados'));
  T.push(H2('4.1', 'Testes automatizados'));
  T.push(p('Os 25 testes passam em 0,6 segundo com `npm test`. A Tabela 2 agrupa por assunto.'));
  T.push(...tabela('Testes automatizados por grupo', [5, 1.5, 1.5], [
    ['Grupo', 'Testes', 'Passaram'],
    ['numeração e validação das senhas', '3', '3'],
    ['prioridade com envelhecimento (rotas e funções puras)', '8', '8'],
    ['regras de quem pode chamar', '4', '4'],
    ['ciclo do guichê, média móvel, rechamar e ausente', '4', '4'],
    ['posição e previsão', '2', '2'],
    ['persistência, virada de dia e reset', '2', '2'],
    ['relatório e alertas', '1', '1'],
    ['eventos em tempo real (SSE)', '1', '1'],
    ['Total', '25', '25'],
  ]));
  T.push(H2('4.2', 'Sessão manual'));
  T.push(p('A sessão com `curl` (entrega 4, Quadro 4) percorreu as 14 rotas principais numa ordem realista: duas senhas, abrir guichê, ver a fila, chamar, iniciar, finalizar, chamar de novo, tentar chamar com o guichê ocupado (409), painel, relatório e eventos. Todas as respostas bateram com a modelagem, inclusive a identidade do relatório: 2 emitidas = 1 finalizada + 0 ausentes + 0 aguardando + 1 no guichê.'));
  T.push(H2('4.3', 'Simulação: a regra do FilaZero contra as alternativas'));
  T.push(p('Testes dizem que o código faz o que mandamos. Não dizem se a regra é boa. Para isso escrevemos `api/scripts/simular.js`: gera uma manhã de chegadas com números aleatórios de semente fixa (o resultado é sempre o mesmo) e passa a mesma manhã por quatro regras de chamada, com três guichês e atendimentos de 3 a 7 minutos. As regras são: ordem de chegada (FIFO); prioritária sempre primeiro; alternância de duas prioritárias para uma normal; e a pontuação com envelhecimento do FilaZero. Dois cenários: um dia normal, com 104 senhas em 3 horas e 30 % de prioritárias, e um dia pesado, com 123 senhas e 50 % de prioritárias, em que três guichês não dão conta. A saída completa está no arquivo `docs/resultado_simulacao.txt` do repositório.'));
  T.push(...tabela('Cenário A, dia normal (104 senhas, 35 prioritárias)', [3.2, 1.2, 1.2, 1.2, 1.2, 1.2], [
    ['Regra', 'Espera média normal', 'Espera média prior.', 'Maior espera normal', 'Maior espera prior.', 'Normais acima de 20 min'],
    ['Ordem de chegada (FIFO)', '3,3', '3,3', '11,8', '10,4', '0 %'],
    ['Prioritária sempre primeiro', '4,0', '1,5', '15,9', '5,8', '0 %'],
    ['Alternância 2 : 1', '3,9', '2,1', '13,7', '8,8', '0 %'],
    ['Envelhecimento (FilaZero)', '4,0', '1,5', '15,9', '5,8', '0 %'],
  ]));
  T.push(...tabela('Cenário B, dia pesado (123 senhas, 64 prioritárias)', [3.2, 1.2, 1.2, 1.2, 1.2, 1.2], [
    ['Regra', 'Espera média normal', 'Espera média prior.', 'Maior espera normal', 'Maior espera prior.', 'Acima de 20 min (normal / prior.)'],
    ['Ordem de chegada (FIFO)', '9,5', '10,6', '25,1', '25,2', '7 % / 8 %'],
    ['Prioritária sempre primeiro', '18,3', '2,0', '42,2', '8,4', '53 % / 0 %'],
    ['Alternância 2 : 1', '16,0', '4,5', '42,7', '15,4', '44 % / 0 %'],
    ['Envelhecimento (FilaZero)', '15,1', '4,9', '30,0', '14,4', '47 % / 0 %'],
  ]));
  T.push(p('O que os números dizem, sem enfeite:'));
  T.push(...lista([
    '**Num dia normal a regra não importa.** No cenário A ninguém espera 15 minutos, então o bônus decide sempre e o envelhecimento se comporta igual a "prioritária sempre primeiro" (as duas linhas são idênticas). A maior espera de uma senha normal foi 15,9 minutos em qualquer regra com prioridade. O FIFO é o mais parelho, mas não cumpre a lei: a prioritária esperaria tanto quanto os outros.',
    '**Num dia pesado a regra só redistribui.** A espera média geral ficou entre 9,8 e 10,1 minutos nas quatro regras, porque o trabalho total é o mesmo: 123 atendimentos de 5 minutos em média são 615 minutos para 3 guichês em 180, não cabe. A regra escolhe quem espera, não quanto se espera no total.',
    '**O envelhecimento corta a espera máxima da fila comum.** Com prioridade absoluta, a senha normal mais azarada esperou 42,2 minutos; com alternância 2 : 1, 42,7; com o envelhecimento, 30,0. A média da normal também caiu, de 18,3 para 15,1. O teto de 30 não é coincidência: uma normal com 30 minutos vale 30 pontos, mais do que qualquer prioritária com até 14 minutos de espera (14 + 15 = 29), então ela passa.',
    '**E cobra pouco da prioritária.** A espera média das prioritárias subiu de 2,0 para 4,9 minutos e a maior de 8,4 para 14,4; nenhuma passou de 20. A alternância 2 : 1 fica perto (4,5 e 15,4). Ou seja, neste cenário a prioridade continua real: a prioritária espera um terço do que a normal espera.',
    '**Onde o envelhecimento perde.** Na espera média da prioritária, a regra absoluta é imbatível (2,0 contra 4,9), e a alternância é um pouco melhor (4,5). Na porcentagem de normais acima de 20 minutos, a alternância também ganha por pouco (44 % contra 47 %). O FIFO tem a menor espera máxima de todos (25 minutos para qualquer um), mas trata a prioritária como qualquer outro.',
    '**Quase metade das normais passa de 20 minutos em qualquer regra com prioridade** (44 % a 53 %). Num dia assim o problema não é a regra, é a falta de guichê. É exatamente o que o alerta do gestor faz: avisar para abrir o quarto guichê, coisa que a simulação não modelou.',
  ]));
  T.push(p('Nossa leitura é que o envelhecimento é a regra que melhor segura a pior espera da fila comum sem tirar a prioridade de quem tem direito, mas "melhor" aqui é uma escolha, não um resultado matemático. Um hospital pode preferir a prioridade absoluta ou um bônus maior; uma repartição com poucos prioritários pode preferir um bônus menor. Por isso o bônus é uma constante em `config.js`. Com 30 minutos a regra se aproxima da prioridade absoluta; com 5, do FIFO. A simulação tem limites que convém dizer: uma semente só, chegadas espalhadas de modo uniforme, ninguém falta, e todos os guichês atendem tudo.'));

  T.push(H1('5', 'Limitações'));
  T.push(p('O sistema faz o que foi definido na entrega 1 e nada além disso. As limitações abaixo são conhecidas e, na maioria, escolhas de escopo.'));
  T.push(...lista([
    '**Sem login.** Quem tem o endereço do guichê ou do gestor usa a tela. Para a demonstração basta; num uso real é o primeiro item a resolver.',
    '**Um estabelecimento, um dia.** Não há histórico de dias anteriores nem mais de uma unidade. O arquivo JSON guarda só o dia corrente.',
    '**Arquivo em vez de banco.** Serve para o volume de um dia e para uma API só. Com duas instâncias ou milhares de senhas, seria preciso um banco.',
    '**A virada de dia acontece na subida da API.** Se o servidor atravessa a meia-noite ligado, as senhas de ontem continuam lá até alguém reiniciar ou zerar pelo gestor.',
    '**A previsão supõe que todos os guichês do serviço são iguais.** Ela divide pela quantidade de guichês abertos e usa uma média por serviço; um guichê coringa que atende três serviços entra na conta dos três. É uma estimativa, e a tela diz isso.',
    '**A voz depende do navegador.** O painel usa o sintetizador do próprio computador; a qualidade e o sotaque variam, e em alguns navegadores não há voz em português instalada.',
    '**O celular precisa estar na mesma rede Wi-Fi.** Não publicamos a API na internet nem configuramos HTTPS, então o QR code só funciona dentro do local.',
    '**Não dá para cancelar uma senha.** Quem desiste simplesmente não aparece e é marcado ausente pelo atendente. Uma rota de cancelamento seria simples, mas não estava no escopo.',
    '**Sem impressora.** O totem mostra a senha por seis segundos; a pessoa anota, fotografa ou usa o celular.',
  ]));

  T.push(H1('6', 'Melhorias possíveis'));
  T.push(...lista([
    '**Login por perfil** (atendente, gestor), com a tela do guichê amarrada ao usuário.',
    '**Banco de dados e histórico por dia**, para o gestor comparar semanas e descobrir o horário de pico.',
    '**Agendamento com check-in**: a pessoa marca hora pelo celular e, ao chegar, o check-in gera a senha já com pontuação proporcional ao atraso do estabelecimento.',
    '**Notificação por WhatsApp ou push**, para a pessoa poder fechar a página e ser avisada mesmo assim.',
    '**Impressora térmica no totem**, para quem prefere o papel.',
    '**Ajuste do bônus a partir dos dados**: com o histórico, calcular que bônus mantém a maior espera dos dois grupos abaixo de um teto escolhido pelo gestor, em vez de fixar 15 na mão. A simulação da seção 4.3 é o primeiro passo disso.',
    '**Mais de um estabelecimento** na mesma API, com um identificador por unidade em cada rota.',
  ]));

  T.push(H1('7', 'Conclusão'));
  T.push(p('Começamos com um problema que todo mundo conhece, a fila de senha, e terminamos com um sistema que roda, com API e front separados, testes passando e uma regra de fila que resolve o conflito entre prioridade legal e fila comum de um jeito que dá para explicar numa frase.'));
  T.push(p('O que a disciplina ensinou apareceu em cada etapa. Os tipos de dados estão nos quadros da entrega 2 e viraram campos de registro no código. As estruturas de decisão e de repetição estão no pseudocódigo da entrega 3 e viraram `if`, `filter` e `sort`. A modularização é o motivo de `fila.js` não conhecer o Express, e é o que deixou os testes com relógio falso possíveis. O teste de mesa feito à mão às 10h20 e 10h21 virou um teste automático que confere 20 contra 19. E o fluxograma do ciclo do guichê virou sete rotas com a mesma forma.'));
  T.push(p('A parte que mais nos surpreendeu foi a simulação. Esperávamos que o envelhecimento ganhasse de todas as outras regras, e não foi isso que saiu: ele segura a pior espera da fila comum e cobra pouco das prioritárias, mas num dia pesado nenhuma regra salva o estabelecimento de abrir outro guichê. Aprendemos que um algoritmo pode estar certo e ainda assim não ser a resposta para tudo; a resposta depende de para quem o sistema serve. Ter uma constante no lugar de um número fixo no meio do código foi a decisão que deixou essa discussão aberta.'));

  T.push(H1('', 'Referências'));
  T.push(ref2('BRASIL. ', 'Lei nº 10.048, de 8 de novembro de 2000', '. Dá prioridade de atendimento às pessoas que especifica, e dá outras providências. Brasília, DF: Presidência da República, 2000. Disponível em: https://www.planalto.gov.br/ccivil_03/leis/l10048.htm. Acesso em: 30 nov. 2026.'));
  T.push(ref2('EXPRESS. ', 'Express 4.x: API reference', '. OpenJS Foundation, 2025. Disponível em: https://expressjs.com/en/4x/api.html. Acesso em: 30 nov. 2026.'));
  T.push(ref2('MDN WEB DOCS. ', 'Using server-sent events', '. Mozilla, 2025a. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events. Acesso em: 30 nov. 2026.'));
  T.push(ref2('MDN WEB DOCS. ', 'Web Speech API', '. Mozilla, 2025b. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API. Acesso em: 30 nov. 2026.'));
  T.push(ref2('REACT. ', 'React: the library for web and native user interfaces', '. Meta, 2025. Disponível em: https://react.dev/. Acesso em: 30 nov. 2026.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Algoritmo e tipos de dados', '. Salvador: UNIFACS, 2026a. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Modularização', '. Salvador: UNIFACS, 2026b. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));

  T.push(H1('', 'Apêndice A – Onde está cada coisa'));
  T.push(p('O código completo, os documentos e os fontes dos documentos estão no repositório público https://github.com/PedroAugustokkkk/filazero. A pasta `entrega/` do repositório tem as cinco entregas em DOCX e PDF e os slides da apresentação, no arquivo `05 - Slides - Equipe 10.pptx`. Os arquivos citados neste documento:'));
  T.push(...lista([
    '`api/` – a API; `npm start` sobe, `npm test` testa;',
    '`web/` – o front; `npm run dev -- --host` sobe;',
    '`api/scripts/simular.js` – a simulação da seção 4.3;',
    '`docs/resultado_testes.txt`, `docs/sessao_curl.txt`, `docs/resultado_simulacao.txt` – as saídas citadas;',
    '`docs/fluxogramas/` – fontes em Graphviz dos fluxogramas da entrega 3;',
    '`docs/ESPECIFICACAO.md` – a especificação que guiou o código.',
  ]));

  return {
    T,
    nomeDoc: 'Entrega 5 – Solução final e apresentação',
    natureza: 'Entrega parcial 5 (Solução final e apresentação) apresentada à Unidade Curricular Programação de Soluções Computacionais, da Universidade Salvador – UNIFACS, como parte da Avaliação A3, Equipe 10, Tema 4 – Sistema de Atendimento e Senhas.',
  };
};
