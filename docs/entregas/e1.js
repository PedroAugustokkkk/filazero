// Entrega 1 — Definição do problema (10%)
module.exports = (H) => {
  const { H1, H2, p, lista, quadro, ref2 } = H;
  const T = [];

  T.push(H1('1', 'Contexto', { quebra: false }));
  T.push(H2('1.1', 'Onde o problema aparece'));
  T.push(p('Qualquer lugar em que chegam mais pessoas do que o balcão consegue atender ao mesmo tempo acaba organizando a espera com senhas: clínica, cartório, agência bancária, loja de operadora de celular, Detran, secretaria da própria faculdade. O funcionamento é sempre o mesmo. A pessoa entra, aperta um botão num totem (ou pega um papel numerado de um bloco), senta e fica olhando para um painel até o número dela aparecer.'));
  T.push(p('Esse modelo tem alguns problemas que todo mundo já sentiu na pele. A pessoa não sabe quanto tempo vai esperar, então não consegue decidir se dá para ir ao banheiro, buscar um café ou resolver outra coisa. Se sai da sala e o painel chama, perde a vez. O painel costuma ser mudo ou só apita, e quem está olhando o celular não percebe. E, quando o estabelecimento é pequeno, o equipamento nem existe: a senha é um papel escrito a caneta e a chamada é alguém gritando o número.'));
  T.push(p('Do lado de quem atende, o problema é parecido. O atendente precisa saber qual é a próxima senha, se a pessoa que chamou de fato apareceu e quanto tempo gastou em cada atendimento. Quase sempre isso fica na cabeça dele ou num caderno.'));

  T.push(H2('1.2', 'A regra de prioridade e o efeito colateral dela'));
  T.push(p('A Lei nº 10.048, de 8 de novembro de 2000, garante atendimento prioritário a pessoas com deficiência, idosos com 60 anos ou mais, gestantes, lactantes, pessoas com crianças de colo e obesos (BRASIL, 2000). Na prática, os sistemas de senha resolvem isso criando dois tipos de senha, a normal e a prioritária, e chamando a prioritária primeiro.'));
  T.push(p('Só que "prioritária sempre primeiro" tem um efeito colateral conhecido. Num dia cheio, se chega uma pessoa com prioridade a cada 3 minutos e cada atendimento leva 5, a fila comum simplesmente não anda. Quem tirou uma senha normal às 9h pode estar lá às 11h vendo gente que chegou depois ser atendida. Para contornar, muitos lugares usam uma regra fixa de alternância, tipo "duas prioritárias, depois uma normal". Funciona, mas é cega: não olha há quanto tempo cada pessoa está esperando, e pode mandar uma prioritária que chegou agora para trás de uma normal que chegou há um minuto.'));
  T.push(p('Nós queremos uma regra que faça as duas coisas ao mesmo tempo: a prioritária passa na frente, como a lei manda, mas quem já esperou muito sobe na fila por conta própria. A ideia é dar à senha prioritária um bônus fixo de tempo, como se ela tivesse chegado 15 minutos antes. Com isso ninguém fica parado indefinidamente. Esse é o centro do algoritmo e vai ser detalhado nas próximas entregas.'));

  T.push(H2('1.3', 'Quem gerencia não enxerga a fila'));
  T.push(p('A terceira pessoa afetada é o gerente ou supervisor do local. Ele decide quando abrir outro guichê, quando remanejar um funcionário do caixa para o atendimento ou se a equipe está dando conta. Hoje essa decisão é tomada olhando para a sala de espera. Não existe um número na tela dizendo "tem 9 pessoas esperando pelo caixa e a mais antiga está aí há 23 minutos".'));

  T.push(H1('2', 'Por que vale a pena resolver'));
  T.push(p('Escolhemos este tema porque ele junta um problema real, que atinge todo mundo que frequenta um serviço público ou privado, com um problema de lógica interessante de programar. Separamos os motivos por quem é beneficiado.'));
  T.push(H2('2.1', 'Para quem espera'));
  T.push(p('Com a senha no celular, a pessoa lê um QR code na entrada, escolhe o serviço e passa a ver a posição dela na fila e uma previsão de espera em minutos. Pode esperar do lado de fora, no carro, na padaria da esquina. O sistema avisa quando faltam duas pessoas e, quando a senha é chamada, a tela do celular muda e diz para qual guichê ir. Quem prefere o jeito antigo continua podendo usar o totem.'));
  T.push(p('A prioridade por lei continua existindo e, mais do que isso, fica transparente: a senha mostra se é normal ou prioritária e a fila do guichê mostra a pontuação de cada uma. Ninguém precisa discutir com o atendente sobre quem chegou primeiro.'));
  T.push(H2('2.2', 'Para quem atende'));
  T.push(p('O atendente abre o guichê com o nome dele e passa a trabalhar com cinco botões: chamar, rechamar, iniciar, finalizar e ausente. Não precisa decidir quem é o próximo, porque o sistema decide pela regra combinada. O painel mostra e fala a senha, então ninguém precisa gritar. Cada atendimento fica registrado com horário de chamada, início e fim.'));
  T.push(H2('2.3', 'Para quem gerencia'));
  T.push(p('A tela do gestor mostra quantas senhas foram emitidas e finalizadas no dia, quantas estão esperando por serviço, a espera média, o tempo médio de atendimento por guichê e, o mais útil, um alerta: se alguém está esperando há mais de 20 minutos, aparece um aviso sugerindo abrir outro guichê para aquele serviço.'));
  T.push(H2('2.4', 'Para o custo'));
  T.push(p('Sistemas comerciais de senha vendem o totem, o painel e o software como um pacote, caro para um consultório ou uma loja pequena. Nossa solução roda em qualquer computador com navegador: o painel pode ser uma TV com um notebook velho atrás, o totem pode ser um tablet, e o celular é o do próprio cliente. O custo de hardware é zero para quem já tem esses aparelhos.'));
  T.push(H2('2.5', 'Para a disciplina'));
  T.push(p('O problema exercita exatamente o que vimos no semestre: tipos de dados (inteiro para a sequência, real para a média, literal para o código da senha, lógico para "guichê aberto"), estrutura de decisão (a senha é prioritária?), estrutura de repetição (percorrer a lista de senhas procurando a de maior pontuação), listas e registros (uma senha tem código, tipo, horários e estado), modularização (uma função para a pontuação, outra para a próxima senha, outra para a previsão) e teste de mesa, que é como vamos conferir a regra antes de programar. E o resultado é um sistema de verdade, com front e API separados, do jeito que se faz no mercado.'));

  T.push(H1('3', 'Objetivo'));
  T.push(H2('3.1', 'Objetivo geral'));
  T.push(p('Construir um sistema de atendimento por senhas, batizado de **FilaZero**, com uma API e uma aplicação web separadas, que emita senhas pelo totem ou pelo celular, chame a próxima senha por uma regra de prioridade que não deixe a fila comum travar, mostre e fale cada chamada num painel atualizado em tempo real e entregue ao gestor os números do dia.'));
  T.push(H2('3.2', 'Objetivos específicos'));
  T.push(...lista([
    'emitir senhas numeradas por serviço e por tipo (por exemplo `CN-001` para a primeira senha normal do Caixa e `CP-001` para a primeira prioritária), sem repetição no dia;',
    'permitir que a senha seja tirada tanto num totem quanto no celular do cliente, por um QR code na entrada;',
    'escolher a próxima senha pela pontuação "minutos de espera + 15 se for prioritária", de modo que a prioritária passe na frente mas a normal que esperou demais também suba;',
    'mostrar ao cliente, no celular, a posição na fila e uma previsão de espera baseada no tempo médio real dos atendimentos;',
    'atualizar o painel, o celular e o guichê no mesmo instante em que algo muda, sem a tela precisar ser recarregada, e falar a senha chamada em voz alta;',
    'registrar os horários de cada senha e produzir um relatório do dia com totais, médias e alerta de espera acima do limite;',
    'guardar o estado em arquivo, para a API poder ser reiniciada sem perder as senhas do dia;',
    'cobrir as regras com testes automáticos que rodem com um único comando.',
  ]));

  T.push(H1('4', 'Entradas, saídas e o que precisa ser calculado'));
  T.push(p('O Quadro 1 reúne tudo o que entra no sistema, quem informa e qual é o tipo de dado, usando a classificação da disciplina (SANTOS, 2026a). O Quadro 2 faz o mesmo para o que sai.'));
  T.push(...quadro('Entradas do sistema', [2.6, 1.8, 1.6, 2.6], [
    ['Entrada', 'Quem informa', 'Tipo de dado', 'Exemplo'],
    ['Serviço desejado', 'cliente, no totem ou no celular', 'literal', '`caixa`, `atendimento`, `informacoes`'],
    ['Tipo da senha', 'cliente', 'literal', '`normal` ou `prioritaria`'],
    ['Origem da senha', 'a própria tela', 'literal', '`totem` ou `celular`'],
    ['Nome do atendente', 'atendente, ao abrir o guichê', 'literal', '`Maria`'],
    ['Ação do guichê', 'atendente, por botão', 'literal', '`abrir`, `chamar`, `rechamar`, `iniciar`, `finalizar`, `ausente`, `fechar`'],
    ['Hora atual', 'relógio do servidor', 'data e hora', '`2026-11-30T10:20:00`'],
    ['Serviços e guichês existentes', 'configuração inicial', 'lista de registros', 'Guichê 1 atende Caixa'],
    ['Constantes da regra', 'configuração', 'inteiro e real', 'bônus 15 min; limite 20 min; peso 0,3 da média móvel'],
  ]));
  T.push(...quadro('Saídas do sistema', [2.6, 1.8, 1.6, 2.6], [
    ['Saída', 'Onde aparece', 'Tipo de dado', 'Exemplo'],
    ['Código da senha', 'totem, celular, painel', 'literal', '`CP-007`'],
    ['Posição na fila', 'celular', 'inteiro', '3'],
    ['Previsão de espera', 'celular', 'inteiro (minutos)', '12'],
    ['Senha chamada e guichê', 'painel (tela e voz), celular', 'literal', '"Senha CP-007, Guichê 3"'],
    ['Últimas chamadas', 'painel', 'lista', 'as 8 mais recentes'],
    ['Fila do guichê com pontuação', 'guichê', 'lista de registros', '`CN-001` 20,0 · `CP-002` 18,0'],
    ['Tempo médio por serviço', 'gestor, celular (na previsão)', 'real (minutos)', '6,5'],
    ['Relatório do dia', 'gestor', 'registro com inteiros e reais', '42 emitidas, 37 finalizadas, espera média 8,4 min'],
    ['Alerta de espera', 'gestor', 'lista', '"Abra outro guichê para Caixa"'],
    ['Mensagens de erro', 'qualquer tela', 'literal', '"fila vazia", "guichê fechado"'],
  ]));
  T.push(H2('4.1', 'O que fica no meio do caminho'));
  T.push(p('Entre as entradas e as saídas, o sistema precisa calcular algumas coisas. Listamos aqui em palavras; a modelagem e o pseudocódigo ficam para as entregas 2 e 3.'));
  T.push(...lista([
    '**Sequência e código da senha**: um contador por serviço e por tipo, que vira o código `CN-012` com três dígitos.',
    '**Pontuação de cada senha**: minutos esperando, mais 15 se for prioritária. Às 10h20, uma normal criada às 10h00 vale 20; uma prioritária criada às 10h17 vale 3 + 15 = 18. A normal é chamada primeiro.',
    '**Próxima senha do guichê**: entre as senhas que o guichê pode atender, a de maior pontuação; em empate, a mais antiga.',
    '**Tempo médio de atendimento por serviço**: uma média móvel que dá peso 0,3 ao último atendimento e 0,7 ao que já se sabia, para o valor acompanhar o ritmo do dia sem pular a cada atendimento atípico.',
    '**Posição e previsão**: quantas senhas do mesmo serviço têm pontuação maior que a minha, vezes o tempo médio, dividido pelo número de guichês abertos.',
    '**Totais e médias do dia**: contagens por status, por serviço, por guichê e por tipo; espera média e atendimento médio.',
    '**Alerta**: qualquer senha aguardando há mais de 20 minutos gera um aviso para o serviço dela.',
  ]));

  T.push(H1('5', 'Escopo e restrições'));
  T.push(p('Para caber em um semestre e manter o foco no algoritmo, fixamos alguns limites de propósito.'));
  T.push(...lista([
    '**Um estabelecimento, um dia.** O sistema controla a fila de um único local. As senhas recomeçam do 001 a cada dia (ou quando o gestor zera o dia). Não guardamos histórico de dias anteriores.',
    '**Sem login.** Cada tela é um endereço diferente (`#/totem`, `#/painel`, `#/guiche/g1`, `#/gestor`). Quem tem o endereço usa a tela. Para a demonstração isso basta; num uso real, a tela do guichê e a do gestor precisariam de senha.',
    '**Rede local.** A API roda na porta 3200 e o front na 5200 do mesmo computador; o celular acessa pelo IP do notebook na rede Wi-Fi do local. Não há publicação na internet.',
    '**Arquivo JSON no lugar de banco de dados.** Todo o estado (senhas, guichês, sequências, médias) fica num único arquivo gravado a cada mudança. É suficiente para o volume de um dia e evita instalar e configurar um banco.',
    '**Sem impressora.** O totem mostra a senha na tela por alguns segundos; a pessoa anota, fotografa ou, melhor, usa o celular.',
    '**Voz pelo navegador.** O painel fala usando o sintetizador de voz do próprio navegador. A qualidade da voz depende do computador que estiver rodando o painel.',
    '**Sem SMS ou WhatsApp.** O celular acompanha a senha pela página aberta; se a pessoa fechar a página, consegue reabrir porque o navegador guarda o identificador da senha.',
  ]));
  T.push(p('Também decidimos usar JavaScript nos dois lados (Node com Express na API, React no front) em vez de Java, que é a linguagem da disciplina. O motivo é prático: o front de um sistema desses é web de qualquer jeito, e manter uma linguagem só deixa o trabalho mais simples de rodar e de explicar. A lógica em si, laços, decisões e funções, é a mesma que escreveríamos em Portugol ou Java, e é assim que ela vai aparecer no pseudocódigo da entrega 3.'));

  T.push(H1('6', 'Como vamos saber que deu certo'));
  T.push(p('Definimos critérios que dá para conferir na mão ou com teste automático. Se todos passarem, o objetivo foi atingido.'));
  T.push(...lista([
    'as senhas saem numeradas em sequência, sem repetir, separadas por serviço e tipo (`CN-001`, `CN-002`, `CP-001`);',
    'uma prioritária que acabou de chegar é chamada antes de uma normal que espera há 5 minutos;',
    'uma normal que espera há 20 minutos é chamada antes de uma prioritária que espera há 4 (20 contra 19);',
    'o guichê só recebe senhas dos serviços que atende, e recebe "fila vazia" quando não há senha para ele;',
    'o painel muda em menos de um segundo depois do clique no guichê, sem recarregar a página, e fala a senha;',
    'o celular mostra posição e previsão, avisa quando faltam duas senhas e muda de tela quando é chamado;',
    'a previsão de espera cai quando um segundo guichê do mesmo serviço é aberto;',
    'o relatório fecha as contas: emitidas = finalizadas + ausentes + aguardando + em atendimento;',
    'o alerta aparece quando alguém passa de 20 minutos e some quando essa senha é chamada;',
    'a API pode ser reiniciada no meio do dia sem perder nenhuma senha;',
    'os testes automáticos dos cenários acima rodam com `npm test` e passam.',
  ], { num: true }));

  T.push(H1('7', 'O que vem nas próximas entregas'));
  T.push(p('Na entrega 2 vamos dividir o problema em partes, listar cada dado com o tipo dele e escrever as regras e as condições de erro. Na 3, transformar as regras em pseudocódigo e fluxograma e fazer o teste de mesa da pontuação. Na 4, implementar a API e o front e rodar os cenários de teste. Na 5, apresentar o sistema funcionando, com resultados, limitações e o que faríamos diferente.'));

  T.push(H1('', 'Referências'));
  T.push(ref2('BRASIL. ', 'Lei nº 10.048, de 8 de novembro de 2000', '. Dá prioridade de atendimento às pessoas que especifica, e dá outras providências. Brasília, DF: Presidência da República, 2000. Disponível em: https://www.planalto.gov.br/ccivil_03/leis/l10048.htm. Acesso em: 30 nov. 2026.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Algoritmo e tipos de dados', '. Salvador: UNIFACS, 2026a. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Modularização', '. Salvador: UNIFACS, 2026b. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));

  return {
    T,
    nomeDoc: 'Entrega 1 – Definição do problema',
    natureza: 'Entrega parcial 1 (Definição do problema) apresentada à Unidade Curricular Programação de Soluções Computacionais, da Universidade Salvador – UNIFACS, como parte da Avaliação A3, Equipe 10, Tema 4 – Sistema de Atendimento e Senhas.',
    resumoTxt: 'Este trabalho apresenta o FilaZero, um sistema de atendimento por senhas com API e aplicação web separadas. O problema tratado é a fila de atendimento ao público: a pessoa retira uma senha de papel, não sabe quanto vai esperar e, quando existe atendimento prioritário, a fila comum pode parar de andar. A solução proposta emite a senha pelo totem ou pelo celular do cliente (via QR code), escolhe a próxima senha por uma pontuação que soma o tempo de espera a um bônus fixo para prioritários, mostra e fala a chamada em um painel atualizado em tempo real e entrega ao gestor um relatório com alerta de espera. Esta primeira entrega define o problema, justifica a escolha, fixa o objetivo, lista as entradas e as saídas e estabelece os critérios para avaliar o resultado.',
    chaves: 'fila de atendimento; senhas; atendimento prioritário; API; aplicação web.',
  };
};
