// Entrega 3 — Projeto do algoritmo (20%)
module.exports = (H) => {
  const { H1, H2, p, lista, quadro, tabela, figura, codigo, ref2 } = H;
  const T = [];

  T.push(H1('1', 'Estratégia', { quebra: false }));
  T.push(H2('1.1', 'Por que envelhecimento e não "duas prioritárias, uma normal"'));
  T.push(p('A regra mais comum nos sistemas de senha é a alternância fixa: o guichê chama duas prioritárias e depois uma normal, e recomeça. Ela resolve o problema da fila comum travar, mas cria dois outros. O primeiro é que ela não olha o relógio. Imagine uma normal que chegou às 9h40 e três prioritárias que chegaram às 10h00, 10h01 e 10h02. Com a alternância, às 10h03 a normal é a terceira a ser chamada, mesmo esperando há 23 minutos contra 3. O segundo é o contrário: se houver dez prioritárias esperando e uma normal chegar agora, a normal é chamada depois de apenas duas, passando na frente de oito pessoas com direito legal à prioridade.'));
  T.push(p('A pontuação com envelhecimento resolve os dois casos com uma conta só: espera em minutos mais 15 se for prioritária. No primeiro exemplo a normal vale 23 e as prioritárias valem 18, 17 e 16; a normal é chamada primeiro. No segundo, a normal vale 0 e qualquer prioritária vale pelo menos 15; as prioritárias vão primeiro, mas a normal sobe um minuto a cada minuto e em algum momento passa. A fila comum nunca para, e a prioridade continua valendo. O nome vem dos escalonadores de sistema operacional, onde "envelhecimento" (_aging_) é exatamente isso: aumentar a prioridade de quem espera.'));
  T.push(H2('1.2', 'Varredura simples basta'));
  T.push(p('Para escolher a próxima senha, percorremos a lista inteira de senhas uma vez, calculando a pontuação de cada uma e guardando a maior. Se houver n senhas, são n cálculos. Pensamos em manter a lista sempre ordenada, mas a pontuação muda a cada minuto para todas as senhas ao mesmo tempo, então qualquer ordenação ficaria velha no minuto seguinte. Como um dia cheio tem algumas centenas de senhas, a varredura leva menos de um milissegundo. É o padrão "achar o maior elemento do vetor" das listas de exercícios (SANTOS, 2026c), só que o valor comparado é calculado na hora.'));
  T.push(H2('1.3', 'Regra separada da interface'));
  T.push(p('As funções que decidem (pontuação, próxima senha, código, média, previsão) recebem tudo de que precisam por parâmetro, inclusive a hora atual, e devolvem um resultado. Nenhuma delas lê teclado, grava arquivo ou responde requisição; isso é tarefa de quem as chama. A vantagem aparece no teste: para verificar que uma normal com 20 minutos passa na frente de uma prioritária com 4, basta passar um "agora" 20 minutos depois da criação. Não precisamos esperar 20 minutos.'));
  T.push(H2('1.4', 'Convenções do pseudocódigo'));
  T.push(p('Escrevemos o pseudocódigo na sintaxe do VisuAlg usada em aula (SANTOS, 2026a): `algoritmo`, `var`, `inicio`, `se ... entao ... senao ... fimse`, `para ... de ... ate ... faca ... fimpara`, `escolha ... caso ... fimescolha`, `funcao`, `procedimento`, `retorne`, `<-` para atribuição. Tomamos uma licença: o VisuAlg não tem registro, então escrevemos `senha.tipo` e `guiche.status` como se tivesse, do mesmo jeito que o Java faz com objetos. As listas `senhas` e `guiches` e o registro `media` são as variáveis globais do estado. Três funções auxiliares aparecem sem corpo porque são triviais: `minutos(a, b)` devolve a diferença em minutos entre duas datas, `pertence(x, lista)` diz se `x` está na lista e `comTresDigitos(n)` transforma 7 em `"007"`.'));

  T.push(H1('2', 'Pseudocódigo'));
  T.push(H2('2.1', 'Pontuação de uma senha'));
  T.push(p('É a função mais curta e a mais importante. Tudo o que vem depois depende dela.'));
  T.push(codigo([
    'funcao calcularPontuacao(senha: registro, agora: dataHora): real',
    'var',
    '   espera, bonus: real',
    'inicio',
    '   espera <- minutos(senha.criadaEm, agora)',
    '   se senha.tipo = "prioritaria" entao',
    '      bonus <- BONUS_PRIORIDADE_MIN          // 15',
    '   senao',
    '      bonus <- 0',
    '   fimse',
    '   retorne espera + bonus',
    'fimfuncao',
  ]));
  T.push(H2('2.2', 'Escolher a próxima senha do guichê'));
  T.push(p('Varre a lista, ignora o que não é candidato (status diferente de `aguardando` ou serviço que o guichê não atende) e guarda a melhor. O desempate pela senha mais antiga está na segunda condição do `se`.'));
  T.push(codigo([
    'funcao escolherProxima(guiche: registro, senhas: vetor de registro, agora: dataHora): registro',
    'var',
    '   i: inteiro',
    '   pont, maior: real',
    '   melhor: registro',
    'inicio',
    '   melhor <- nulo',
    '   maior <- -1',
    '   para i de 1 ate tamanho(senhas) faca',
    '      se (senhas[i].status = "aguardando") e (pertence(senhas[i].servicoId, guiche.servicos)) entao',
    '         pont <- calcularPontuacao(senhas[i], agora)',
    '         se (pont > maior) ou ((pont = maior) e (senhas[i].criadaEm < melhor.criadaEm)) entao',
    '            melhor <- senhas[i]',
    '            maior <- pont',
    '         fimse',
    '      fimse',
    '   fimpara',
    '   retorne melhor                            // nulo = fila vazia',
    'fimfuncao',
  ]));
  T.push(H2('2.3', 'Montar o código e emitir a senha'));
  T.push(p('`proximoCodigo` avança o contador certo e monta a cadeia. `emitirSenha` valida a entrada, cria o registro, guarda, avisa as telas e devolve a posição e a previsão.'));
  T.push(codigo([
    'funcao proximoCodigo(servico: registro, tipo: caractere): caractere',
    'var',
    '   sufixo: caractere',
    '   n: inteiro',
    'inicio',
    '   se tipo = "prioritaria" entao',
    '      sufixo <- "P"',
    '   senao',
    '      sufixo <- "N"',
    '   fimse',
    '   sequencias[servico.id][tipo] <- sequencias[servico.id][tipo] + 1',
    '   n <- sequencias[servico.id][tipo]',
    '   retorne servico.letra + sufixo + "-" + comTresDigitos(n)      // "CP-007"',
    'fimfuncao',
    '',
    'procedimento emitirSenha(servicoId, tipo, origem: caractere)',
    'var',
    '   servico, senha: registro',
    'inicio',
    '   servico <- buscarServico(servicoId)',
    '   se (servico = nulo) ou ((tipo <> "normal") e (tipo <> "prioritaria")) entao',
    '      escreva("dados inválidos")                                 // erro 400',
    '   senao',
    '      senha.codigo    <- proximoCodigo(servico, tipo)',
    '      senha.servicoId <- servico.id',
    '      senha.tipo      <- tipo',
    '      senha.origem    <- origem',
    '      senha.status    <- "aguardando"',
    '      senha.criadaEm  <- agora()',
    '      senha.chamadas  <- 0',
    '      inserir(senhas, senha)',
    '      salvarEstado()',
    '      emitirEvento("senha_criada", senha)',
    '      calcularPosicaoEPrevisao(senha, agora())',
    '   fimse',
    'fimprocedimento',
  ]));
  T.push(H2('2.4', 'Atualizar a média móvel'));
  T.push(codigo([
    'funcao atualizarMedia(mediaAtual, duracao: real): real',
    'inicio',
    '   se duracao < 0.2 entao',
    '      retorne mediaAtual                     // clique sem querer: ignora',
    '   fimse',
    '   retorne ALFA * duracao + (1 - ALFA) * mediaAtual      // ALFA = 0.3',
    'fimfuncao',
  ]));
  T.push(H2('2.5', 'Posição na fila e previsão de espera'));
  T.push(p('Dois laços: o primeiro conta quem está na frente, o segundo conta guichês abertos para o serviço. A divisão por zero é evitada antes da conta.'));
  T.push(codigo([
    'procedimento calcularPosicaoEPrevisao(senha: registro, agora: dataHora)',
    'var',
    '   i, pos, abertos, prev: inteiro',
    '   minha, pontOutra: real',
    '   aviso: caractere',
    'inicio',
    '   minha <- calcularPontuacao(senha, agora)',
    '   pos <- 1',
    '   para i de 1 ate tamanho(senhas) faca',
    '      se (senhas[i].id <> senha.id) e (senhas[i].status = "aguardando")',
    '         e (senhas[i].servicoId = senha.servicoId) entao',
    '         pontOutra <- calcularPontuacao(senhas[i], agora)',
    '         se (pontOutra > minha) ou ((pontOutra = minha) e (senhas[i].criadaEm < senha.criadaEm)) entao',
    '            pos <- pos + 1',
    '         fimse',
    '      fimse',
    '   fimpara',
    '   abertos <- 0',
    '   para i de 1 ate tamanho(guiches) faca',
    '      se (guiches[i].status <> "fechado") e (pertence(senha.servicoId, guiches[i].servicos)) entao',
    '         abertos <- abertos + 1',
    '      fimse',
    '   fimpara',
    '   aviso <- ""',
    '   se abertos = 0 entao',
    '      aviso <- "nenhum guichê aberto para este serviço"',
    '      abertos <- 1',
    '   fimse',
    '   prev <- arredondar(pos * media[senha.servicoId] / abertos)',
    '   escreva(pos, prev, aviso)',
    'fimprocedimento',
  ]));
  T.push(H2('2.6', 'Laço principal do guichê'));
  T.push(p('Cada botão da tela do guichê chega como uma ação. O laço confere o estado, executa e, no fim de toda volta, salva e avisa as outras telas. As mensagens de recusa são as do Quadro 11 da entrega 2.'));
  T.push(codigo([
    'algoritmo "guiche"',
    'var',
    '   acao: caractere',
    '   guiche, senha: registro',
    '   duracao: real',
    'inicio',
    '   guiche <- buscarGuiche(idDoGuiche)',
    '   repita',
    '      leia(acao)',
    '      escolha acao',
    '         caso "abrir"',
    '            leia(guiche.atendente)',
    '            guiche.status <- "livre"',
    '         caso "chamar"',
    '            se guiche.status <> "livre" entao',
    '               escreva("abra o guichê ou termine a senha atual")',
    '            senao',
    '               senha <- escolherProxima(guiche, senhas, agora())',
    '               se senha = nulo entao',
    '                  escreva("fila vazia")',
    '               senao',
    '                  senha.status <- "chamada"',
    '                  senha.chamadaEm <- agora()',
    '                  senha.chamadas <- 1',
    '                  senha.guicheId <- guiche.id',
    '                  guiche.senhaAtualId <- senha.id',
    '                  guiche.status <- "chamando"',
    '                  registrarChamada(senha, guiche)',
    '               fimse',
    '            fimse',
    '         caso "rechamar"',
    '            se (guiche.status = "chamando") e (senha.chamadas < MAX_CHAMADAS) entao',
    '               senha.chamadas <- senha.chamadas + 1',
    '               registrarChamada(senha, guiche)',
    '            senao',
    '               escreva("limite de chamadas; marque ausente")',
    '            fimse',
    '         caso "iniciar"',
    '            se guiche.status = "chamando" entao',
    '               senha.status <- "em_atendimento"',
    '               senha.inicioEm <- agora()',
    '               guiche.status <- "atendendo"',
    '            fimse',
    '         caso "finalizar"',
    '            se guiche.status = "atendendo" entao',
    '               senha.status <- "finalizada"',
    '               senha.fimEm <- agora()',
    '               duracao <- minutos(senha.inicioEm, senha.fimEm)',
    '               media[senha.servicoId] <- atualizarMedia(media[senha.servicoId], duracao)',
    '               guiche.status <- "livre"',
    '               guiche.senhaAtualId <- nulo',
    '            fimse',
    '         caso "ausente"',
    '            se guiche.status = "chamando" entao',
    '               senha.status <- "ausente"',
    '               guiche.status <- "livre"',
    '               guiche.senhaAtualId <- nulo',
    '            fimse',
    '         caso "fechar"',
    '            se guiche.status = "livre" entao',
    '               guiche.status <- "fechado"',
    '               guiche.atendente <- nulo',
    '            senao',
    '               escreva("termine o atendimento antes de fechar")',
    '            fimse',
    '         outrocaso',
    '            escreva("ação desconhecida")',
    '      fimescolha',
    '      salvarEstado()',
    '      emitirEvento("guiche_alterado", guiche)',
    '   ate acao = "sair"',
    'fimalgoritmo',
  ]));
  T.push(p('No código real não existe `leia(acao)`: cada ação é uma rota da API (`POST /api/guiches/g1/chamar`, por exemplo) e o `escolha` vira uma função por rota. A lógica dentro de cada `caso` é a mesma.'));

  T.push(H1('3', 'Fluxogramas'));
  T.push(p('Desenhamos quatro fluxogramas com a simbologia usada nas listas da disciplina (SANTOS, 2026d), que segue a norma ISO 5807 (ISO, 1985): elipse para início e fim, paralelogramo para entrada e saída, retângulo para processamento, losango para decisão e hexágono para o laço com contador. Os fontes estão em Graphviz na pasta `docs/fluxogramas` do projeto.'));
  T.push(H2('3.1', 'Escolher a próxima senha'));
  T.push(p('A Figura 1 é o laço de varredura. Repare que há três caminhos de volta para o hexágono: senha de outro serviço, pontuação que não supera a maior e pontuação que supera (depois de guardar). A saída "acabou a lista" leva à decisão final entre "fila vazia" e devolver a melhor.'));
  T.push(...figura('flux_a.png', 'Fluxograma de escolherProxima', 14));
  T.push(H2('3.2', 'Emitir senha'));
  T.push(p('A Figura 2 é sequencial, com uma validação no início e uma decisão para o sufixo `P` ou `N`. Depois de guardar, o fluxo chama a previsão e exibe.'));
  T.push(...figura('flux_b.png', 'Fluxograma de emitirSenha', 11));
  T.push(H2('3.3', 'Ciclo do guichê'));
  T.push(p('A Figura 3 mostra o laço principal com as quatro ações centrais (chamar, iniciar, finalizar, ausente). As ações abrir e fechar ficaram de fora do desenho por serem iguais em forma à de ausente. A primeira decisão ("a ação é permitida no estado atual?") concentra todas as conferências do Quadro 10 da entrega 2.'));
  T.push(...figura('flux_c.png', 'Fluxograma do ciclo do guichê', 16));
  T.push(H2('3.4', 'Posição e previsão de espera'));
  T.push(p('A Figura 4 tem um laço (contar quem está na frente) seguido de uma decisão que evita a divisão por zero.'));
  T.push(...figura('flux_d.png', 'Fluxograma de calcularPosicaoEPrevisao', 14));

  T.push(H1('4', 'Teste de mesa'));
  T.push(p('Antes de programar, simulamos a regra na mão com quatro senhas do Caixa, criadas nos horários do Quadro 1, e um guichê que chama às 10h20, 10h21, 10h25 e 10h30. A Tabela 1 mostra a pontuação de cada senha aguardando em cada instante e quem é chamada. Usamos a fórmula da seção 2.1: espera em minutos mais 15 para prioritária.'));
  T.push(...quadro('Senhas do teste de mesa', [2, 2, 2], [
    ['Senha', 'Tipo', 'Criada às'],
    ['CN-001', 'normal', '10h00'],
    ['CP-001', 'prioritária', '10h12'],
    ['CN-002', 'normal', '10h14'],
    ['CP-002', 'prioritária', '10h17'],
  ]));
  T.push(...tabela('Pontuação a cada chamada e senha escolhida', [1.4, 1.6, 1.6, 1.6, 1.6, 2.2], [
    ['Instante', 'CN-001', 'CP-001', 'CN-002', 'CP-002', 'Chamada'],
    ['10h20', '20 + 0 = 20', '8 + 15 = 23', '6 + 0 = 6', '3 + 15 = 18', 'CP-001 (23)'],
    ['10h21', '21 + 0 = 21', '—', '7 + 0 = 7', '4 + 15 = 19', 'CN-001 (21)'],
    ['10h25', '—', '—', '11 + 0 = 11', '8 + 15 = 23', 'CP-002 (23)'],
    ['10h30', '—', '—', '16 + 0 = 16', '—', 'CN-002 (16)'],
  ]));
  T.push(p('A linha das 10h21 é a que interessa: CN-001, uma senha normal, é chamada antes de CP-002, uma prioritária, porque esperou 21 minutos contra 4. Um minuto antes, às 10h20, a ordem seria outra: CP-001 (23) passou na frente de CN-001 (20). Nenhuma das duas situações seria possível com "prioritária sempre primeiro", e a alternância 2 : 1 teria chamado CN-001 só na terceira vez.'));
  T.push(H2('4.1', 'Teste de mesa da média móvel'));
  T.push(p('Partindo da média inicial de 5 minutos para o Caixa, três atendimentos de 10, 10 e 3 minutos produzem a sequência da Tabela 2. O quarto, com 0,1 minuto, é ignorado.'));
  T.push(...tabela('Média móvel do Caixa (ALFA = 0,3)', [2, 2, 4, 2], [
    ['Atendimento', 'Duração (min)', 'Conta', 'Média nova'],
    ['1º', '10', '0,3 × 10 + 0,7 × 5,00', '6,50'],
    ['2º', '10', '0,3 × 10 + 0,7 × 6,50', '7,55'],
    ['3º', '3', '0,3 × 3 + 0,7 × 7,55', '6,19'],
    ['4º', '0,1', 'ignorado (abaixo de 0,2)', '6,19'],
  ]));
  T.push(H2('4.2', 'Teste de mesa da previsão'));
  T.push(p('Às 10h20, antes de qualquer chamada, a senha CN-002 (pontuação 6) tem na frente CP-001 (23), CN-001 (20) e CP-002 (18): posição 4. Com a média inicial de 5 minutos e um guichê aberto, a previsão é arredondar(4 × 5 ÷ 1) = 20 minutos. Se o gestor abrir o Guichê 2 para o Caixa, a conta vira arredondar(4 × 5 ÷ 2) = 10 minutos. É o cenário 8 da lista de testes: a previsão cai pela metade ao abrir o segundo guichê.'));

  T.push(H1('5', 'O que será implementado e como os testes vão conferir'));
  T.push(p('As seis funções desta entrega viram o arquivo `fila.js` da API, sem Express, e o laço do guichê vira as rotas `POST /api/guiches/:id/<ação>`. Os testes automáticos (com o `node --test`, sem biblioteca extra) recebem um relógio falso e cobrem os cenários abaixo. Cada um aponta para a função ou regra que verifica.'));
  T.push(...lista([
    'numeração sequencial por serviço e tipo: `proximoCodigo` gera `CN-001`, `CN-002`, `CP-001`;',
    'prioritária recém-chegada passa na frente de normal com 5 min: `escolherProxima` (15 > 5);',
    'normal com 20 min passa na frente de prioritária com 4 min: `escolherProxima` (20 > 19);',
    'guichê só chama serviços que atende: o filtro `pertence` em `escolherProxima`;',
    'chamar com fila vazia devolve 409: `escolherProxima` retorna nulo;',
    'chamar com guichê fechado ou ocupado devolve 409: a conferência de `guiche.status` no laço;',
    'chamar, iniciar e finalizar atualizam a média de 5 para 6,5: `atualizarMedia`;',
    'previsão cai pela metade ao abrir o segundo guichê: `calcularPosicaoEPrevisao`;',
    'rechamar três vezes funciona e a quarta devolve 409; ausente libera o guichê: os casos `rechamar` e `ausente`;',
    'estado salvo em arquivo volta igual depois de reiniciar; reset zera tudo: `salvarEstado` e `carregarEstado`;',
    'relatório fecha as contas e gera alerta acima de 20 minutos: a soma por status e a busca da maior espera.',
  ], { num: true }));
  T.push(p('Se todos passarem, a entrega 4 fica reduzida a ligar essas funções às rotas e às telas, que é trabalho de montagem, não de lógica.'));

  T.push(H1('', 'Referências'));
  T.push(ref2('INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. ', 'ISO 5807: information processing: documentation symbols and conventions for data, program and system flowcharts, program network charts and system resources charts', '. Geneva: ISO, 1985.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Algoritmo e tipos de dados', '. Salvador: UNIFACS, 2026a. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Modularização', '. Salvador: UNIFACS, 2026b. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Java e vetores', '. Salvador: UNIFACS, 2026c. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Lista de atividades: fluxograma', '. Salvador: UNIFACS, 2026d. Unidade Curricular Programação de Soluções Computacionais.'));

  return {
    T,
    nomeDoc: 'Entrega 3 – Projeto do algoritmo',
    natureza: 'Entrega parcial 3 (Projeto do algoritmo) apresentada à Unidade Curricular Programação de Soluções Computacionais, da Universidade Salvador – UNIFACS, como parte da Avaliação A3, Equipe 10, Tema 4 – Sistema de Atendimento e Senhas.',
  };
};
