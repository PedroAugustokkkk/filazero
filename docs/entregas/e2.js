// Entrega 2 — Modelagem da solução (20%)
module.exports = (H) => {
  const { H1, H2, p, lista, quadro, tabela, figura, ref2 } = H;
  const T = [];

  T.push(H1('1', 'Divisão do problema em partes', { quebra: false }));
  T.push(p('Na entrega 1 descrevemos o problema inteiro: emitir senha, chamar na ordem certa, mostrar no painel, acompanhar pelo celular e informar o gestor. Tentar programar isso de uma vez só dá errado. Então o primeiro passo foi quebrar o sistema em partes pequenas, cada uma com uma pergunta clara: o que entra, o que faz, o que sai. A Figura 1 mostra o resultado. Em cima ficam as telas; no meio, a API que recebe os pedidos; embaixo, as regras e o arquivo onde tudo é guardado.'));
  T.push(...figura('modulos.png', 'As partes do FilaZero e como se ligam', 16));
  T.push(H2('1.1', 'As partes da API'));
  T.push(p('Separamos a API em sete partes. Cada uma vira um conjunto de funções no código, e três delas (fila, estado e eventos) nem sabem que existe internet: recebem dados e devolvem dados. Isso é o que a apostila chama de modularização (SANTOS, 2026b), e é o que permite testar a regra da fila sem abrir navegador.'));
  T.push(...quadro('Partes da API', [1.8, 2.4, 3.2, 2.2], [
    ['Parte', 'O que recebe', 'O que faz', 'O que devolve'],
    ['Emissão de senha', 'serviço, tipo, origem', 'confere os dados, avança o contador, monta o código, cria o registro', 'a senha, com posição e previsão'],
    ['Fila e prioridade', 'guichê, lista de senhas, hora atual', 'calcula a pontuação de cada senha que aguarda e escolhe a maior', 'a próxima senha ou "fila vazia"'],
    ['Ciclo do guichê', 'guichê, ação', 'confere se a ação é permitida no estado atual e muda o estado da senha e do guichê', 'guichê e senha atualizados ou motivo do erro'],
    ['Painel e tempo real', 'cada mudança de estado', 'guarda as últimas 8 chamadas e avisa todas as telas conectadas (SSE)', 'evento com o painel atualizado'],
    ['Previsão de espera', 'uma senha, hora atual', 'conta quantas senhas estão na frente e divide pelo número de guichês abertos', 'posição e minutos previstos'],
    ['Relatório e alerta', 'todas as senhas do dia', 'soma totais, calcula médias por serviço, guichê e tipo, procura espera acima do limite', 'relatório e lista de alertas'],
    ['Persistência', 'o estado completo', 'grava em arquivo JSON a cada mudança; lê na subida; zera quando muda o dia', 'o estado carregado'],
  ]));
  T.push(H2('1.2', 'As telas do front'));
  T.push(p('O front tem uma tela para cada tipo de pessoa que usa o sistema. Nenhuma tela guarda regra de negócio: tudo o que elas fazem é mostrar o que a API devolve e mandar os cliques de volta. O Quadro 2 lista o que cada uma lê e escreve.'));
  T.push(...quadro('Telas e o que cada uma faz com a API', [1.4, 1.6, 3.4, 3.2], [
    ['Tela', 'Quem usa', 'Lê da API', 'Escreve na API'],
    ['Início', 'quem instala', 'nada (só mostra os atalhos e o QR code)', 'nada'],
    ['Totem', 'cliente no local', 'lista de serviços', 'cria senha (origem `totem`)'],
    ['Celular', 'cliente no celular', 'serviços; a própria senha (posição, previsão, guichê); eventos', 'cria senha (origem `celular`)'],
    ['Painel', 'todo mundo na sala', 'painel (senha atual, histórico, aguardando por serviço); eventos', 'nada'],
    ['Guichê', 'atendente', 'o guichê, a senha atual, a fila que ele pode chamar; eventos', 'abrir, fechar, chamar, rechamar, iniciar, finalizar, ausente'],
    ['Gestor', 'supervisor', 'relatório, guichês; eventos', 'abrir e fechar guichês; zerar o dia'],
  ]));
  T.push(H2('1.3', 'Por que front e API separados'));
  T.push(p('Poderíamos ter feito uma página só que faz tudo. Separar deu três vantagens concretas. A primeira é que o celular do cliente, a TV do painel e o computador do atendente são aparelhos diferentes olhando para o mesmo estado; com a API no meio, o estado existe em um lugar só. A segunda é que a regra da fila fica num arquivo pequeno (`fila.js`) que recebe a hora atual como parâmetro, então o teste consegue "adiantar o relógio" e verificar o envelhecimento sem esperar 20 minutos de verdade. A terceira é didática: dá para explicar o algoritmo olhando só para a API, sem misturar com botão e cor de tela.'));

  T.push(H1('2', 'Dados e variáveis'));
  T.push(p('Aqui listamos cada informação que o sistema guarda, com o tipo de dado da disciplina (SANTOS, 2026a): **inteiro**, **real**, **literal** (cadeia de caracteres), **lógico**, **data e hora**, **vetor** (lista) e **registro** (um conjunto de campos com nome). No código em JavaScript os tipos não são declarados, mas cada campo tem um tipo fixo na prática e é isso que o quadro documenta.'));
  T.push(H2('2.1', 'Serviço'));
  T.push(p('Um serviço é um balcão lógico: Caixa, Atendimento, Informações. Cada um tem uma letra que entra no código da senha e um tempo médio inicial que vai sendo corrigido pelo sistema ao longo do dia.'));
  T.push(...quadro('Registro Serviço', [2, 1.4, 5.6], [
    ['Campo', 'Tipo', 'Significado e exemplo'],
    ['`id`', 'literal', 'identificador sem acento usado nas rotas: `caixa`'],
    ['`nome`', 'literal', 'nome mostrado nas telas: `Caixa`'],
    ['`letra`', 'literal (1 caractere)', 'primeira letra do código da senha: `C`'],
    ['`tempoMedioMin`', 'real', 'chute inicial do tempo de atendimento em minutos: 5 para Caixa, 8 para Atendimento, 3 para Informações'],
  ]));
  T.push(H2('2.2', 'Senha'));
  T.push(p('A senha é o registro principal. Ela nasce quando o cliente aperta o botão e vai mudando de estado até ser finalizada ou marcada como ausente. Os quatro campos de data e hora são o que permite calcular espera e duração.'));
  T.push(...quadro('Registro Senha', [2, 1.6, 5.4], [
    ['Campo', 'Tipo', 'Significado e exemplo'],
    ['`id`', 'literal', 'identificador único gerado pela API, usado pelo celular para acompanhar a senha'],
    ['`codigo`', 'literal', 'o que a pessoa vê: letra do serviço + `P` ou `N` + hífen + 3 dígitos. `CP-007` é a 7ª prioritária do Caixa'],
    ['`servicoId`', 'literal', 'liga a senha ao serviço: `caixa`'],
    ['`tipo`', 'literal', '`normal` ou `prioritaria`'],
    ['`origem`', 'literal', '`totem` ou `celular`; serve só para o relatório'],
    ['`status`', 'literal', '`aguardando`, `chamada`, `em_atendimento`, `finalizada` ou `ausente`'],
    ['`criadaEm`', 'data e hora', 'quando foi emitida; é a base da pontuação'],
    ['`chamadaEm`', 'data e hora ou nulo', 'quando o guichê chamou pela primeira vez'],
    ['`inicioEm`', 'data e hora ou nulo', 'quando o atendente apertou "iniciar"'],
    ['`fimEm`', 'data e hora ou nulo', 'quando apertou "finalizar"'],
    ['`guicheId`', 'literal ou nulo', 'qual guichê chamou: `g3`'],
    ['`chamadas`', 'inteiro', 'quantas vezes o painel chamou; começa em 0, vai no máximo a 3'],
  ]));
  T.push(H2('2.3', 'Guichê'));
  T.push(...quadro('Registro Guichê', [2, 1.6, 5.4], [
    ['Campo', 'Tipo', 'Significado e exemplo'],
    ['`id`', 'literal', '`g1` a `g4`'],
    ['`nome`', 'literal', '`Guichê 1`; é o que o painel fala'],
    ['`servicos`', 'vetor de literal', 'quais serviços ele atende: `[caixa]` ou `[atendimento, informacoes]`'],
    ['`status`', 'literal', '`fechado`, `livre`, `chamando` ou `atendendo`'],
    ['`atendente`', 'literal ou nulo', 'nome digitado ao abrir'],
    ['`senhaAtualId`', 'literal ou nulo', 'a senha que está chamada ou em atendimento nele'],
  ]));
  T.push(p('Na configuração padrão, os guichês 1 e 2 atendem só o Caixa, o 3 atende Atendimento e Informações e o 4 atende tudo. Escolhemos assim para a demonstração mostrar um guichê especializado e um "coringa".'));
  T.push(H2('2.4', 'Chamada, estado e constantes'));
  T.push(p('A **chamada** é uma foto do momento em que o painel chamou alguém. Guardamos só o que o painel mostra, porque o histórico das últimas oito chamadas precisa continuar certo mesmo que a senha mude de estado depois.'));
  T.push(...quadro('Registro Chamada (histórico do painel)', [2, 1.6, 5.4], [
    ['Campo', 'Tipo', 'Significado'],
    ['`codigo`', 'literal', 'código da senha chamada'],
    ['`guicheNome`', 'literal', 'nome do guichê na hora da chamada'],
    ['`servicoNome`', 'literal', 'nome do serviço'],
    ['`horario`', 'data e hora', 'instante da chamada (ou da rechamada)'],
  ]));
  T.push(p('O **estado** é o registro que engloba tudo. É ele que vai para o arquivo `estado.json` e volta de lá quando a API sobe.'));
  T.push(...quadro('Registro Estado (o que vai para o arquivo)', [2.2, 2.2, 4.6], [
    ['Campo', 'Tipo', 'Significado'],
    ['`dia`', 'literal', 'data no formato `2026-11-30`; se for diferente de hoje na subida, as senhas são zeradas'],
    ['`sequencias`', 'registro de inteiros', 'um contador por serviço e tipo: `sequencias[caixa][prioritaria] = 7`'],
    ['`servicos`', 'vetor de Serviço', 'os três serviços'],
    ['`senhas`', 'vetor de Senha', 'todas as senhas do dia, em qualquer status'],
    ['`guiches`', 'vetor de Guichê', 'os quatro guichês'],
    ['`chamadas`', 'vetor de Chamada', 'as últimas 8, da mais recente para a mais antiga'],
    ['`mediaServico`', 'registro de reais', 'tempo médio atual por serviço: `mediaServico[caixa] = 6,5`'],
  ]));
  T.push(p('As **constantes** ficam num arquivo de configuração separado, para quem for ajustar a regra não precisar mexer no algoritmo.'));
  T.push(...quadro('Constantes de configuração', [2.6, 1.2, 1.2, 4], [
    ['Constante', 'Tipo', 'Valor', 'Para que serve'],
    ['`BONUS_PRIORIDADE_MIN`', 'inteiro', '15', 'minutos somados à pontuação da senha prioritária'],
    ['`LIMITE_ESPERA_MIN`', 'inteiro', '20', 'a partir de quanto tempo de espera o gestor recebe alerta'],
    ['`ALFA`', 'real', '0,3', 'peso do último atendimento na média móvel'],
    ['`MAX_CHAMADAS`', 'inteiro', '3', 'quantas vezes uma senha pode ser chamada antes de "ausente"'],
    ['`PORTA`', 'inteiro', '3200', 'porta da API'],
    ['`ARQUIVO_ESTADO`', 'literal', '`data/estado.json`', 'onde o estado é gravado'],
  ]));
  T.push(H2('2.5', 'Variáveis de trabalho'));
  T.push(p('Além dos registros guardados, o algoritmo usa variáveis locais dentro das funções. São elas que aparecem nos fluxogramas e no pseudocódigo da entrega 3.'));
  T.push(...quadro('Variáveis locais usadas nas regras', [2, 1.4, 2.4, 4.2], [
    ['Variável', 'Tipo', 'Onde aparece', 'O que guarda'],
    ['`ESPERA`', 'real', 'pontuação', 'minutos entre a criação da senha e agora'],
    ['`BONUS`', 'inteiro', 'pontuação', '15 ou 0, conforme o tipo'],
    ['`PONT`', 'real', 'escolher próxima', 'pontuação da senha sendo examinada'],
    ['`MELHOR`', 'registro Senha ou nulo', 'escolher próxima', 'a melhor senha encontrada até agora'],
    ['`MAIOR`', 'real', 'escolher próxima', 'a maior pontuação encontrada até agora; começa em -1'],
    ['`POS`', 'inteiro', 'previsão', 'posição da senha na fila do serviço; começa em 1'],
    ['`ABERTOS`', 'inteiro', 'previsão', 'quantos guichês não fechados atendem o serviço'],
    ['`PREV`', 'inteiro', 'previsão', 'minutos previstos de espera'],
    ['`DURACAO`', 'real', 'finalizar', 'minutos entre início e fim do atendimento'],
    ['`AGORA`', 'data e hora', 'todas', 'hora atual, passada como parâmetro para os testes poderem simular o tempo'],
  ]));

  T.push(H1('3', 'Regras e condições'));
  T.push(H2('3.1', 'Pontuação com envelhecimento'));
  T.push(p('Toda senha que está aguardando tem uma pontuação, em minutos, calculada na hora em que alguém pergunta:'));
  T.push(p('pontuação = espera + bônus, onde espera = agora − criadaEm (em minutos) e bônus = 15 se a senha for prioritária, 0 se for normal.', { indent: { left: 709 }, noIndent: false }));
  T.push(p('Lê-se assim: a prioritária entra na fila como se tivesse chegado 15 minutos antes. A Tabela 1 mostra o caso que dá nome à regra. Uma normal que espera há 20 minutos vale 20; uma prioritária que espera há 4 vale 4 + 15 = 19. A normal é chamada primeiro. Se a prioritária tivesse chegado há 6 minutos, valeria 21 e passaria na frente.'));
  T.push(...tabela('Exemplo de pontuação às 10h20', [2, 2, 2, 1.6, 2], [
    ['Senha', 'Tipo', 'Criada às', 'Espera (min)', 'Pontuação'],
    ['CN-001', 'normal', '10h00', '20', '20 + 0 = 20'],
    ['CP-002', 'prioritária', '10h16', '4', '4 + 15 = 19'],
    ['CP-003', 'prioritária', '10h14', '6', '6 + 15 = 21'],
  ]));
  T.push(p('Por que 15 e não outro número? Testamos na mão alguns valores. Com 5, uma prioritária perderia para qualquer normal que tivesse chegado 6 minutos antes, o que na prática anula a prioridade. Com 30, a normal precisaria esperar meia hora a mais que a prioritária para passar na frente, o que é quase a mesma coisa que "prioritária sempre primeiro". Quinze minutos ficou no meio: a prioridade é real, mas o teto de espera da fila comum fica controlado. Como o valor é uma constante, quem usar o sistema pode trocar.'));
  T.push(H2('3.2', 'Escolher a próxima senha'));
  T.push(...lista([
    'só concorrem senhas com status `aguardando` cujo serviço esteja na lista de serviços do guichê;',
    'ganha a de maior pontuação;',
    'em empate, ganha a mais antiga (menor `criadaEm`);',
    'se não houver nenhuma candidata, a resposta é "fila vazia" e o guichê continua livre;',
    'o guichê só pode chamar se estiver `livre`: aberto e sem senha chamada ou em atendimento.',
  ]));
  T.push(p('A escolha é uma varredura na lista de senhas: para cada uma, calcula a pontuação e guarda a maior. É o mesmo padrão de "achar o maior valor de um vetor" visto em aula (SANTOS, 2026c), com a diferença de que o valor comparado não está guardado, é calculado na hora porque depende do relógio.'));
  T.push(H2('3.3', 'Ciclo de estados da senha e do guichê'));
  T.push(p('A senha e o guichê mudam de estado juntos a cada ação do atendente. A Figura 2 desenha os dois ciclos; o Quadro 10 diz, para cada ação, o que precisa ser verdade antes e o que muda depois. Toda ação fora da condição é recusada com a mensagem do motivo e nada muda.'));
  T.push(...figura('estados.png', 'Ciclo de estados da senha (embaixo) e do guichê (em cima)', 16));
  T.push(...quadro('Ações do guichê: condição e efeito', [1.6, 3.2, 4.2], [
    ['Ação', 'Só pode se', 'O que muda'],
    ['abrir', 'guichê `fechado`', 'guarda o nome do atendente; guichê vira `livre`'],
    ['chamar', 'guichê `livre` e existe senha candidata', 'senha vira `chamada`, recebe `chamadaEm`, `guicheId` e `chamadas = 1`; guichê vira `chamando`; entra no histórico; painel avisa'],
    ['rechamar', 'guichê `chamando` e `chamadas < 3`', '`chamadas + 1`; entra de novo no histórico; painel fala de novo'],
    ['iniciar', 'guichê `chamando`', 'senha vira `em_atendimento` com `inicioEm`; guichê vira `atendendo`'],
    ['finalizar', 'guichê `atendendo`', 'senha vira `finalizada` com `fimEm`; a duração entra na média móvel; guichê vira `livre`'],
    ['ausente', 'guichê `chamando`', 'senha vira `ausente`; guichê vira `livre`; a pessoa pode tirar outra senha'],
    ['fechar', 'guichê `livre`', 'guichê vira `fechado`; o atendente é apagado'],
  ]));
  T.push(H2('3.4', 'Média móvel do tempo de atendimento'));
  T.push(p('A previsão de espera precisa saber quanto dura um atendimento. Uma média simples de todos os atendimentos do dia responde devagar: se de manhã os atendimentos duravam 5 minutos e à tarde passaram a durar 10, a média simples leva horas para perceber. Usamos uma média móvel exponencial, que dá peso 0,3 ao último atendimento e 0,7 ao valor anterior:'));
  T.push(p('média nova = 0,3 × duração + 0,7 × média anterior.', { indent: { left: 709 }, noIndent: false }));
  T.push(p('Exemplo: o Caixa começa com média 5. O primeiro atendimento dura 10 minutos: 0,3 × 10 + 0,7 × 5 = 3 + 3,5 = 6,5. O segundo dura 10 de novo: 0,3 × 10 + 0,7 × 6,5 = 7,55. O terceiro dura 3: 0,3 × 3 + 0,7 × 7,55 = 6,19. A média segue o ritmo do dia sem pular de um lado para o outro a cada atendimento atípico. Duração abaixo de 0,2 minuto (12 segundos) é ignorada, porque quase sempre é o atendente que clicou em "finalizar" sem querer.'));
  T.push(H2('3.5', 'Posição e previsão de espera'));
  T.push(p('Para uma senha que aguarda, a posição é 1 mais o número de senhas do mesmo serviço com pontuação maior (ou igual e mais antiga). A previsão é:'));
  T.push(p('previsão = arredondar(posição × média do serviço ÷ guichês abertos para o serviço).', { indent: { left: 709 }, noIndent: false }));
  T.push(p('Se a senha está na 3ª posição, a média do Caixa é 6,5 minutos e há 2 guichês abertos atendendo Caixa, a previsão é arredondar(3 × 6,5 ÷ 2) = arredondar(9,75) = 10 minutos. Se nenhum guichê estiver aberto, a conta usa 1 para não dividir por zero e a resposta vem com o aviso "nenhum guichê aberto para este serviço". A previsão é uma estimativa: ela ignora que um guichê coringa atende outros serviços e que uma prioritária pode chegar depois e passar na frente. Achamos aceitável; o celular recalcula a cada evento.'));
  T.push(H2('3.6', 'Alerta do gestor'));
  T.push(p('Ao montar o relatório, o sistema procura, para cada serviço, a senha aguardando há mais tempo. Se essa espera passar de 20 minutos, entra um alerta com o nome do serviço, há quantos minutos a pessoa espera e a sugestão "Abra outro guichê para Caixa". O alerta some sozinho quando a senha é chamada.'));
  T.push(H2('3.7', 'Numeração das senhas'));
  T.push(p('Cada serviço tem dois contadores, um por tipo, que começam em 0 a cada dia. Ao emitir, o contador certo avança e o código é montado: letra do serviço, `P` ou `N`, hífen, número com três dígitos. Assim `AN-012` é a 12ª normal do Atendimento e `IP-001` a 1ª prioritária de Informações. Separar por tipo deixa o painel autoexplicativo: quem vê `CP-003` ser chamada antes de `CN-010` entende que é prioridade, não erro.'));

  T.push(H1('4', 'Restrições e casos de erro'));
  T.push(p('O Quadro 11 lista o que pode dar errado e o que o sistema faz em cada caso. Os códigos são os da resposta HTTP da API: 400 para dado inválido, 404 para coisa que não existe, 409 para ação que não cabe no estado atual.'));
  T.push(...quadro('Situações de erro e a resposta do sistema', [3.6, 3.8, 1.2], [
    ['Situação', 'O que o sistema faz', 'Código'],
    ['serviço informado não existe', 'recusa a senha: "serviço inválido"', '400'],
    ['tipo diferente de `normal` e `prioritaria`', 'recusa a senha: "tipo inválido"', '400'],
    ['senha ou guichê não encontrado pelo id', '"não encontrado"', '404'],
    ['chamar com o guichê fechado', '"abra o guichê antes de chamar"', '409'],
    ['chamar com uma senha ainda em andamento', '"finalize ou marque ausente a senha atual"', '409'],
    ['chamar sem senha candidata', '"fila vazia"; o guichê continua livre', '409'],
    ['rechamar pela 4ª vez', '"limite de chamadas; marque ausente"', '409'],
    ['iniciar, finalizar ou ausente fora do estado certo', 'recusa com o estado esperado na mensagem', '409'],
    ['fechar guichê com senha chamada ou em atendimento', '"termine o atendimento antes de fechar"', '409'],
    ['atendimento com menos de 0,2 min', 'finaliza normalmente, mas não entra na média', '200'],
    ['nenhum guichê aberto para o serviço', 'emite a senha mesmo assim e devolve o aviso', '201'],
    ['arquivo de estado ausente ou corrompido', 'começa o dia do zero e registra aviso no log', '—'],
    ['o dia gravado no arquivo é diferente de hoje', 'zera senhas, sequências e histórico; guichês fecham', '—'],
    ['conexão de eventos (SSE) cai', 'o front reconecta sozinho e, enquanto isso, consulta a API a cada 5 s', '—'],
  ]));
  T.push(p('Duas restrições merecem explicação. A primeira é o limite de três chamadas: sem ele, o atendente poderia ficar rechamando para sempre uma pessoa que foi embora, segurando o guichê. A segunda é a troca de dia na subida: como as senhas recomeçam do 001, misturar dois dias no mesmo arquivo faria o código `CN-001` aparecer duas vezes.'));

  T.push(H1('5', 'Relação entre as informações'));
  T.push(p('A Figura 3 mostra como os registros se ligam. Um serviço tem muitas senhas; um guichê atende um ou mais serviços e chama muitas senhas, mas uma de cada vez; cada chamada gera um registro no histórico; o estado embrulha tudo.'));
  T.push(...figura('entidades.png', 'Os registros do sistema e as ligações entre eles', 14));
  T.push(p('As ligações aparecem no código como campos que guardam o `id` do outro registro: a senha guarda `servicoId` e `guicheId`; o guichê guarda `senhaAtualId` e a lista `servicos`. Para achar "todas as senhas aguardando do Caixa" o algoritmo percorre o vetor de senhas e filtra pelos dois campos. Com algumas centenas de senhas por dia isso é instantâneo, e evita estruturas mais complexas que não vimos na disciplina.'));
  T.push(p('Uma consequência prática dessa modelagem: a tela do celular só precisa do `id` da senha. Com ele, pergunta à API "como está a minha senha?" e recebe tudo (status, posição, previsão, guichê). Por isso o navegador guarda esse id e a pessoa pode fechar e reabrir a página sem perder a senha.'));

  T.push(H1('6', 'Fechamento'));
  T.push(p('Com as partes separadas, os dados tipados e as regras escritas em palavras e fórmulas, o problema deixou de ser "um sistema de senhas" e virou meia dúzia de funções pequenas: calcular pontuação, escolher a próxima, montar o código, atualizar a média, calcular posição e previsão, e o laço de ações do guichê. Na entrega 3 cada uma delas vira pseudocódigo e fluxograma, e a regra da pontuação passa por teste de mesa.'));

  T.push(H1('', 'Referências'));
  T.push(ref2('BRASIL. ', 'Lei nº 10.048, de 8 de novembro de 2000', '. Dá prioridade de atendimento às pessoas que especifica, e dá outras providências. Brasília, DF: Presidência da República, 2000. Disponível em: https://www.planalto.gov.br/ccivil_03/leis/l10048.htm. Acesso em: 30 nov. 2026.'));
  T.push(ref2('EXPRESS. ', 'Express 4.x: API reference', '. OpenJS Foundation, 2025. Disponível em: https://expressjs.com/en/4x/api.html. Acesso em: 30 nov. 2026.'));
  T.push(ref2('MDN WEB DOCS. ', 'Using server-sent events', '. Mozilla, 2025. Disponível em: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events. Acesso em: 30 nov. 2026.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Algoritmo e tipos de dados', '. Salvador: UNIFACS, 2026a. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Modularização', '. Salvador: UNIFACS, 2026b. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));
  T.push(ref2('SANTOS, Enderson Nobre. ', 'Java e vetores', '. Salvador: UNIFACS, 2026c. Apostila da Unidade Curricular Programação de Soluções Computacionais.'));

  return {
    T,
    nomeDoc: 'Entrega 2 – Modelagem da solução',
    natureza: 'Entrega parcial 2 (Modelagem da solução) apresentada à Unidade Curricular Programação de Soluções Computacionais, da Universidade Salvador – UNIFACS, como parte da Avaliação A3, Equipe 10, Tema 4 – Sistema de Atendimento e Senhas.',
  };
};
