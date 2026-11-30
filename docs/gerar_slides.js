// gerar_slides.js — apresentação da entrega 5 (FilaZero)
// Uso: NODE_PATH=/home/usuario/Downloads/A3-Boot-GRUB-vs-UKI/entrega/node_modules node docs/gerar_slides.js
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');

const RAIZ = path.join(__dirname, '..');
const CAP = path.join(__dirname, 'capturas');
const SAIDA = path.join(RAIZ, 'entrega', '05 - Slides - Equipe 10.pptx');

const p = new pptxgen();
p.layout = 'LAYOUT_WIDE';                       // 13.33 x 7.5"
p.author = 'Pedro Augusto Santos Magalhães; Israel Pereira da Silva Alcantara';
p.company = 'UNIFACS';
p.title = 'FilaZero: sistema de atendimento e senhas';
const W = 13.33;

// paleta do tema "clínica", o padrão do sistema
const NAVY = '16324f', PETRO = '0b7285', CIANO = '22b8cf', CLARO = 'f3f7fa', LINHA = 'dce6ee';
const INK = '1f2933', MUTE = '6b7f93', WHITE = 'FFFFFF', AMARELO = 'ffd60a', VERDE = '15803d', VERDEL = 'dcf7e3', VERM = 'b91c1c', VERML = 'fde8e8';
const HEAD = 'Cambria', BODY = 'Calibri';

const notas = (s, t) => s.addNotes(t);
function titulo(s, t, sub) {
  s.addShape(p.ShapeType.rect, { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: PETRO } });
  s.addText(t, { x: 0.6, y: 0.34, w: 12.1, h: 0.7, fontFace: HEAD, fontSize: 30, bold: true, color: NAVY, isTextBox: true, margin: 0 });
  if (sub) s.addText(sub, { x: 0.62, y: 1.02, w: 12.1, h: 0.4, fontFace: BODY, fontSize: 14, italic: true, color: MUTE, isTextBox: true, margin: 0 });
  s.addText('FilaZero · A3 · Equipe 10', { x: 9.6, y: 7.0, w: 3.4, h: 0.3, align: 'right', fontFace: BODY, fontSize: 9, color: MUTE, isTextBox: true, margin: 0 });
}
function cartao(s, x, y, w, h, tit, txt, cor = PETRO, fundo = WHITE) {
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: fundo }, line: { color: LINHA, width: 1 } });
  s.addShape(p.ShapeType.rect, { x, y, w: 0.08, h, fill: { color: cor }, line: { type: 'none' } });
  s.addText(tit, { x: x + 0.25, y: y + 0.15, w: w - 0.4, h: 0.4, fontFace: BODY, fontSize: 15, bold: true, color: NAVY, isTextBox: true, margin: 0 });
  s.addText(txt, { x: x + 0.25, y: y + 0.58, w: w - 0.4, h: h - 0.7, fontFace: BODY, fontSize: 12, color: INK, valign: 'top', isTextBox: true, margin: 0 });
}
function bullets(s, x, y, w, h, itens, fs = 15) {
  s.addText(itens.map((t) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: true } })),
    { x, y, w, h, fontFace: BODY, fontSize: fs, color: INK, valign: 'top', paraSpaceAfter: 6, isTextBox: true, margin: 0 });
}
function imagem(s, nome, x, y, w, h, legenda) {
  const arq = path.join(CAP, nome);
  if (!fs.existsSync(arq)) {
    s.addShape(p.ShapeType.rect, { x, y, w, h, fill: { color: CLARO }, line: { color: LINHA, width: 1 } });
    s.addText(`(captura ${nome})`, { x, y, w, h, align: 'center', valign: 'middle', fontFace: BODY, fontSize: 11, color: MUTE });
  } else {
    s.addImage({ path: arq, x, y, w, h, sizing: { type: 'contain', w, h } });
  }
  if (legenda) s.addText(legenda, { x, y: y + h + 0.05, w, h: 0.3, align: 'center', fontFace: BODY, fontSize: 10, color: MUTE, isTextBox: true, margin: 0 });
}
function tabela(s, x, y, w, linhas, colW, fs = 12) {
  const rows = linhas.map((l, i) => l.map((c) => ({ text: String(c), options: {
    bold: i === 0, color: i === 0 ? WHITE : INK, fill: { color: i === 0 ? NAVY : (i % 2 ? CLARO : WHITE) }, fontFace: BODY, fontSize: fs, align: 'center', valign: 'middle' } })));
  s.addTable(rows, { x, y, w, colW, border: { type: 'solid', color: LINHA, pt: 0.75 }, rowH: 0.36 });
}

let s;

/* 1 — capa */
s = p.addSlide(); s.background = { color: NAVY };
s.addShape(p.ShapeType.rect, { x: 0, y: 4.7, w: W, h: 0.06, fill: { color: CIANO } });
s.addText('PROGRAMAÇÃO DE SOLUÇÕES COMPUTACIONAIS · A3 · EQUIPE 10 · TEMA 4', { x: 0.8, y: 1.4, w: 11.7, h: 0.4, fontFace: BODY, fontSize: 12, bold: true, color: '9ad7e3', charSpacing: 1, isTextBox: true, margin: 0 });
s.addText('FilaZero', { x: 0.8, y: 1.9, w: 11.7, h: 1.1, fontFace: HEAD, fontSize: 60, bold: true, color: WHITE, isTextBox: true, margin: 0 });
s.addText('Sistema de atendimento e senhas com fila virtual e prioridade com envelhecimento', { x: 0.8, y: 3.05, w: 11.5, h: 0.9, fontFace: HEAD, fontSize: 26, color: 'cfe9ef', isTextBox: true, margin: 0 });
s.addText('A senha no celular, o guichê que chama pela pontuação, o painel que fala e o gestor que recebe alerta.', { x: 0.82, y: 5.0, w: 11, h: 0.6, fontFace: BODY, fontSize: 16, color: 'cbd5e1', isTextBox: true, margin: 0 });
s.addText([
  { text: 'Equipe: ', options: { bold: true, color: 'cbd5e1' } },
  { text: 'Pedro Augusto Santos Magalhães (RA 12724145237) · Israel Pereira da Silva Alcantara (RA 12725157590)', options: { color: '94a3b8', breakLine: true } },
  { text: 'Professores: ', options: { bold: true, color: 'cbd5e1' } },
  { text: 'Enderson Nobre Santos e Robson Silva   ·   UNIFACS   ·   30/11/2026', options: { color: '94a3b8' } },
], { x: 0.82, y: 5.8, w: 11.7, h: 1.1, fontFace: BODY, fontSize: 13, valign: 'top', paraSpaceAfter: 4, isTextBox: true, margin: 0 });
notas(s, 'Boa noite. Somos a Equipe 10 e o nosso tema é o sistema de atendimento e senhas. Demos o nome de FilaZero porque a ideia é tirar a pessoa da fila física: ela tira a senha no celular e só volta quando estiver perto de ser chamada. Vamos mostrar o problema, como modelamos, o algoritmo que escolhe a próxima senha, o sistema rodando e o que ficou de fora.');

/* 2 — problema */
s = p.addSlide(); titulo(s, 'O problema', 'O que acontece hoje num lugar com senha de papel');
cartao(s, 0.6, 1.7, 3.9, 2.2, 'Quem espera', 'Tira um papel, senta e fica olhando o painel. Não sabe se vai levar 5 ou 40 minutos. Não pode sair da sala.', VERM);
cartao(s, 4.7, 1.7, 3.9, 2.2, 'Quem tem prioridade', 'A Lei 10.048/2000 manda atender antes idosos, gestantes, pessoas com deficiência e com criança de colo. Se a regra for "prioritário sempre primeiro", em dia cheio a fila comum trava.', VERM);
cartao(s, 8.8, 1.7, 3.9, 2.2, 'Quem gerencia', 'Não enxerga a fila em tempo real. Descobre que faltou guichê quando a sala já está cheia e o cliente já reclamou.', VERM);
s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 4.3, w: 12.1, h: 1.6, rectRadius: 0.08, fill: { color: CLARO }, line: { color: LINHA, width: 1 } });
s.addText([
  { text: 'Problema computacional: ', options: { bold: true, color: NAVY } },
  { text: 'dado um conjunto de senhas aguardando, com tipo e horário de chegada, e um conjunto de guichês abertos, decidir qual senha chamar em cada guichê, estimar quanto cada pessoa ainda vai esperar e mostrar tudo isso em tempo real para a pessoa, para o atendente e para o gestor.', options: { color: INK } },
], { x: 0.85, y: 4.4, w: 11.6, h: 1.4, fontFace: BODY, fontSize: 15, valign: 'middle', isTextBox: true, margin: 0 });
notas(s, 'Três pessoas sofrem com a fila de papel: quem espera, quem tem prioridade por lei e quem gerencia. O problema computacional é um problema de decisão: qual senha chamar agora, e quanto cada pessoa ainda vai esperar.');

/* 3 — a solução */
s = p.addSlide(); titulo(s, 'O que o FilaZero faz', 'Cinco telas, uma API');
const cs = [
  ['Celular (QR code)', 'A pessoa lê o QR na entrada, escolhe serviço e tipo, e acompanha posição e previsão. Vibra quando faltam 2.'],
  ['Totem', 'Para quem não tem celular: dois toques e a senha aparece na tela.'],
  ['Guichê', 'Abre, chama a próxima pela pontuação, rechama, inicia, finaliza ou marca ausente. Vê a fila com as pontuações.'],
  ['Painel', 'Senha chamada em letras enormes, últimas chamadas, contagem por serviço. Fala em voz alta. Atualiza na hora (SSE).'],
  ['Gestor', 'Totais, tempo médio de espera e de atendimento por serviço e por guichê. Alerta quando alguém passa de 20 min.'],
];
cs.forEach((c, i) => cartao(s, 0.6 + (i % 3) * 4.1, i < 3 ? 1.7 : 4.25, 3.9, 2.35, c[0], c[1], i === 0 ? CIANO : PETRO));
cartao(s, 8.8, 4.25, 3.9, 2.35, 'Por trás', 'API em Node/Express com as regras da fila separadas da interface. Front em React. Dados em arquivo JSON. Dez temas de cor para mostrar em clínica, banco, lotérica...', NAVY, CLARO);
notas(s, 'O sistema tem cinco telas que conversam com uma única API. A novidade em relação a um painel de senha comum está no celular, na voz do painel, na previsão de espera e no alerta do gestor.');

/* 4 — arquitetura */
s = p.addSlide(); titulo(s, 'Arquitetura', 'Front e API separados; a regra da fila não depende de nenhum dos dois');
const bx = (x, y, w, h, t, sub, fill, cor) => {
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: LINHA, width: 1 } });
  s.addText(t, { x, y: y + 0.15, w, h: 0.45, align: 'center', fontFace: BODY, fontSize: 16, bold: true, color: cor, isTextBox: true, margin: 0 });
  s.addText(sub, { x: x + 0.15, y: y + 0.62, w: w - 0.3, h: h - 0.75, align: 'center', fontFace: BODY, fontSize: 11.5, color: INK, valign: 'top', isTextBox: true, margin: 0 });
};
bx(0.6, 1.8, 3.6, 3.2, 'Front (React + Vite)', 'Início · Totem · Celular · Painel · Guichê · Gestor\n\nfetch para as rotas REST\nEventSource para /api/eventos\nWeb Speech API para a voz\nqrcode para o QR', 'e7f6f9', PETRO);
bx(4.85, 1.8, 3.6, 3.2, 'API (Node + Express)', 'src/app.js — rotas\nsrc/fila.js — pontuação, próxima, previsão, média móvel\nsrc/relatorio.js — contas do gestor\nsrc/eventos.js — SSE\nsrc/estado.js — carregar, salvar, reset', 'eef2f6', NAVY);
bx(9.1, 1.8, 3.6, 3.2, 'Estado', 'Um objeto em memória: serviços, senhas, guichês, histórico de chamadas, médias.\n\nGravado em data/estado.json a cada mudança (200 ms de espera para juntar gravações).', CLARO, INK);
s.addText('REST + SSE', { x: 4.2, y: 3.15, w: 0.7, h: 0.4, align: 'center', fontFace: BODY, fontSize: 10, color: MUTE, isTextBox: true, margin: 0 });
s.addText('lê / grava', { x: 8.45, y: 3.15, w: 0.7, h: 0.4, align: 'center', fontFace: BODY, fontSize: 10, color: MUTE, isTextBox: true, margin: 0 });
bullets(s, 0.6, 5.3, 12.1, 1.6, [
  'Separar a regra da interface foi o que permitiu testar: os 25 testes rodam sem subir servidor nem navegador, com um relógio falso para simular espera.',
  'SSE (Server-Sent Events) em vez de WebSocket: a comunicação é só do servidor para a tela, e o navegador reconecta sozinho.',
], 13);
notas(s, 'O front e a API são projetos separados. Dentro da API, as regras da fila ficam num módulo que não conhece o Express; é isso que deixa os testes rápidos. O painel e o celular recebem as mudanças por SSE, que é uma conexão que o servidor usa para empurrar eventos.');

/* 5 — algoritmo */
s = p.addSlide(); titulo(s, 'O algoritmo: prioridade com envelhecimento', 'Cada senha tem uma pontuação em minutos; o guichê chama a maior');
s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 1.7, w: 6.0, h: 1.5, rectRadius: 0.08, fill: { color: NAVY }, line: { type: 'none' } });
s.addText([
  { text: 'pontuação = espera + bônus', options: { bold: true, color: WHITE, fontSize: 24, breakLine: true } },
  { text: 'espera = minutos desde que tirou a senha', options: { color: 'cfe9ef', fontSize: 13, breakLine: true } },
  { text: 'bônus = 15 min se prioritária, 0 se normal', options: { color: 'cfe9ef', fontSize: 13 } },
], { x: 0.85, y: 1.75, w: 5.6, h: 1.4, fontFace: BODY, valign: 'middle', isTextBox: true, margin: 0 });
bullets(s, 6.9, 1.7, 5.9, 1.7, [
  'Prioritária recém-chegada entra "como se tivesse chegado 15 min antes".',
  'Normal que já esperou 20 min passa na frente de prioritária com 4 min (20 > 19).',
  'Empate: a mais antiga primeiro. Ninguém fica preso na fila.',
], 13);
s.addText('Chamar a próxima (pseudocódigo da entrega 3)', { x: 0.6, y: 3.5, w: 6, h: 0.35, fontFace: BODY, fontSize: 13, bold: true, color: NAVY, isTextBox: true, margin: 0 });
s.addText([
  'funcao escolherProxima(senhas, guiche, agora)',
  '   melhor <- nulo',
  '   para i de 1 ate tamanho(senhas) faca',
  '      s <- senhas[i]',
  '      se s.status = "aguardando" e guiche atende s.servico entao',
  '         se melhor = nulo ou pontuacao(s, agora) > pontuacao(melhor, agora)',
  '            ou (pontuacao igual e s.criadaEm < melhor.criadaEm) entao',
  '            melhor <- s',
  '         fimse',
  '      fimse',
  '   fimpara',
  '   retorne melhor',
  'fimfuncao',
].join('\n'), { x: 0.6, y: 3.85, w: 6.3, h: 3.1, fontFace: 'Courier New', fontSize: 11, color: INK, fill: { color: CLARO }, line: { color: LINHA, width: 1 }, valign: 'top', isTextBox: true, margin: 8 });
bullets(s, 7.2, 3.6, 5.6, 3.3, [
  'Por que não "2 prioritárias : 1 normal"? A proporção fixa ignora quanto cada um já esperou e chama normal mesmo com um idoso recém-chegado.',
  'Uma varredura linear por chamada (O(n)). Com algumas dezenas de senhas, é instantâneo; um heap seria mais complexo sem ganho.',
  'O bônus é uma constante (BONUS_PRIORIDADE_MIN) e pode ser ajustado por estabelecimento.',
], 12.5);
notas(s, 'Esse é o coração do trabalho. A pontuação é o tempo de espera mais um bônus para prioritário. O guichê chama a maior. É o mesmo princípio de envelhecimento usado em escalonadores de sistema operacional para evitar inanição. Expliquem o exemplo do 20 contra 19.');

/* 6 — teste de mesa */
s = p.addSlide(); titulo(s, 'Teste de mesa', 'Quatro senhas do Caixa, guichê livre às 10:20');
tabela(s, 0.6, 1.7, 7.4, [
  ['Senha', 'Tipo', 'Tirada às', 'Espera às 10:20', 'Bônus', 'Pontuação'],
  ['CN-001', 'normal', '10:00', '20 min', '0', '20'],
  ['CP-001', 'prioritária', '10:12', '8 min', '15', '23'],
  ['CN-002', 'normal', '10:14', '6 min', '0', '6'],
  ['CP-002', 'prioritária', '10:17', '3 min', '15', '18'],
], [1.2, 1.3, 1.2, 1.5, 0.9, 1.3]);
s.addText('10:20 → chama CP-001 (23). ', { x: 8.3, y: 1.7, w: 4.5, h: 0.4, fontFace: BODY, fontSize: 14, bold: true, color: PETRO, isTextBox: true, margin: 0 });
bullets(s, 8.3, 2.15, 4.5, 2.0, [
  'A prioritária que chegou às 10:12 passa na frente da normal das 10:00? Sim: 23 > 20.',
  'Mas CP-002 (18) não passa: CN-001 (20) já esperou demais e vai antes dela.',
], 12.5);
tabela(s, 0.6, 4.1, 7.4, [
  ['Senha', 'Tipo', 'Tirada às', 'Espera às 10:21', 'Bônus', 'Pontuação'],
  ['CN-001', 'normal', '10:00', '21 min', '0', '21'],
  ['CN-002', 'normal', '10:14', '7 min', '0', '7'],
  ['CP-002', 'prioritária', '10:17', '4 min', '15', '19'],
], [1.2, 1.3, 1.2, 1.5, 0.9, 1.3]);
s.addText('10:21 → chama CN-001 (21), depois CP-002, depois CN-002.', { x: 8.3, y: 4.1, w: 4.5, h: 0.6, fontFace: BODY, fontSize: 14, bold: true, color: PETRO, isTextBox: true, margin: 0 });
bullets(s, 8.3, 4.75, 4.5, 2.0, [
  'Com a regra "prioritário primeiro", CN-001 esperaria as duas prioritárias e qualquer outra que chegasse.',
  'Com a regra "ordem de chegada", a gestante das 10:17 esperaria três pessoas.',
], 12.5);
notas(s, 'Esse teste de mesa está na entrega 3 e também virou um teste automatizado. Mostrem a conta de uma linha ao vivo: 10:20 menos 10:12 são 8 minutos, mais 15 de bônus, 23.');

/* 7 — previsão */
s = p.addSlide(); titulo(s, 'Previsão de espera e média móvel', 'O número que aparece no celular');
s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 1.7, w: 5.9, h: 2.1, rectRadius: 0.08, fill: { color: CLARO }, line: { color: LINHA, width: 1 } });
s.addText([
  { text: 'posição = 1 + quantas senhas do mesmo serviço têm pontuação maior', options: { breakLine: true } },
  { text: 'previsão = posição × média do serviço ÷ guichês abertos', options: { bold: true, breakLine: true } },
  { text: ' ', options: { breakLine: true } },
  { text: 'Ex.: 4º na fila, média 6 min, 2 guichês → ~12 min', options: { color: PETRO, bold: true } },
], { x: 0.85, y: 1.8, w: 5.5, h: 1.9, fontFace: BODY, fontSize: 14, color: INK, valign: 'middle', isTextBox: true, margin: 0 });
s.addShape(p.ShapeType.roundRect, { x: 6.8, y: 1.7, w: 5.9, h: 2.1, rectRadius: 0.08, fill: { color: CLARO }, line: { color: LINHA, width: 1 } });
s.addText([
  { text: 'A média aprende com cada atendimento finalizado:', options: { breakLine: true } },
  { text: 'média = 0,3 × duração + 0,7 × média anterior', options: { bold: true, breakLine: true } },
  { text: ' ', options: { breakLine: true } },
  { text: 'Ex.: média 5 min, atendimento de 10 min → 0,3·10 + 0,7·5 = 6,5 min', options: { color: PETRO, bold: true } },
], { x: 7.05, y: 1.8, w: 5.5, h: 1.9, fontFace: BODY, fontSize: 14, color: INK, valign: 'middle', isTextBox: true, margin: 0 });
bullets(s, 0.6, 4.2, 12.1, 2.6, [
  'Média móvel exponencial em vez de média simples: o sistema se adapta quando um atendente mais lento assume o guichê, sem guardar todo o histórico.',
  'Atendimento com menos de 12 segundos é descartado (foi clique errado no "finalizar").',
  'A previsão é recalculada a cada evento e enviada ao celular pelo SSE; quando a posição chega a 2, o celular vibra.',
  'Se nenhum guichê atende aquele serviço, o celular avisa em vez de inventar um número.',
], 14);
notas(s, 'A previsão é simples de propósito: posição vezes o tempo médio dividido pelos guichês abertos. O que a deixa útil é a média móvel, que se ajusta ao ritmo real do dia.');

/* 8 — telas */
s = p.addSlide(); titulo(s, 'O sistema rodando', 'Tema padrão "clínica"; os outros nove temas trocam só a aparência');
imagem(s, 'painel.png', 0.6, 1.6, 7.6, 4.3, 'Painel da sala');
imagem(s, 'celular-aguardando.png', 8.5, 1.6, 2.0, 4.3, 'Celular: aguardando');
imagem(s, 'celular-chamada.png', 10.7, 1.6, 2.0, 4.3, 'Celular: chamada');
s.addText('Demonstração ao vivo: totem → celular → guichê → painel → gestor', { x: 0.6, y: 6.2, w: 12, h: 0.5, fontFace: BODY, fontSize: 15, bold: true, color: PETRO, isTextBox: true, margin: 0 });
notas(s, 'Aqui paramos os slides e mostramos o sistema. Roteiro: 1) abrir o painel na TV e ativar o som; 2) tirar uma senha normal no totem e uma prioritária no celular; 3) abrir o guichê 1 e chamar: o painel fala; 4) mostrar a fila do guichê com as pontuações; 5) abrir o gestor e mostrar os tempos; 6) trocar o tema para banco ou LED.');

/* 9 — telas 2 */
s = p.addSlide(); titulo(s, 'Guichê e gestor');
imagem(s, 'guiche1-chamando-recorte.png', 0.6, 1.5, 6.0, 3.2, 'Guichê 1: senha chamada e fila com pontuações');
imagem(s, 'gestor-recorte.png', 6.8, 1.5, 6.0, 3.2, 'Gestor: totais, tempos e alertas');
imagem(s, 'painel-banco.png', 0.6, 5.15, 3.8, 1.5, 'Tema banco');
imagem(s, 'painel-led.png', 4.7, 5.15, 3.8, 1.5, 'Tema LED');
imagem(s, 'totem-senha.png', 8.8, 5.15, 3.8, 1.5, 'Totem: senha emitida');
notas(s, 'O guichê mostra a fila ordenada pela pontuação, o que deixa a regra visível para o atendente. O gestor mostra o alerta quando alguém passa de 20 minutos. Os temas são só CSS: o mesmo sistema serve clínica, banco ou lotérica.');

/* 10 — testes */
s = p.addSlide(); titulo(s, 'Testes', '25 testes automatizados, 0 falhas, 0,6 s');
tabela(s, 0.6, 1.6, 7.6, [
  ['Cenário', 'Resultado'],
  ['Numeração sequencial por serviço e tipo (CN-001, CN-002, CP-001)', 'passou'],
  ['Prioritária recém-chegada passa de normal com 5 min', 'passou'],
  ['Normal com 20 min passa de prioritária com 4 min', 'passou'],
  ['Guichê só chama serviços que atende', 'passou'],
  ['Fila vazia, guichê fechado ou ocupado → 409', 'passou'],
  ['Chamar → iniciar → finalizar atualiza a média (5 → 6,5)', 'passou'],
  ['Previsão cai pela metade ao abrir o 2º guichê', 'passou'],
  ['Rechamar 3× ok, 4ª dá 409; ausente libera o guichê', 'passou'],
  ['Estado gravado e recarregado; reset zera tudo', 'passou'],
  ['Relatório fecha as contas e gera alerta acima de 20 min', 'passou'],
], [6.3, 1.3], 11);
bullets(s, 8.6, 1.6, 4.2, 5.2, [
  'node --test, sem biblioteca extra. Testes de regra pura (fila.test.js) e testes HTTP reais contra a API numa porta efêmera (api.test.js).',
  'Relógio injetado: o teste "avança" 20 minutos sem esperar 20 minutos.',
  'Um problema encontrado pelos testes: duas senhas tiradas no mesmo milissegundo empatavam sem desempate. Corrigido desempatando pela ordem de emissão.',
  'Testes manuais com curl e no navegador registrados na entrega 4.',
], 12.5);
notas(s, 'Os onze cenários planejados na entrega 3 viraram 25 testes. O relógio falso é o truque: a função que diz "que horas são" é passada de fora, então o teste pode dizer que passaram 20 minutos.');

/* 10b — simulação */
s = p.addSlide(); titulo(s, 'Resultados: a regra na prática', 'Simulação de uma manhã pesada: 123 senhas em 3 h (64 prioritárias), 3 guichês, atendimento de 3 a 7 min');
tabela(s, 0.6, 1.6, 8.2, [
  ['Regra de chamada', 'Espera média normal', 'Espera média prior.', 'Pior espera normal', 'Normais acima de 20 min'],
  ['Ordem de chegada (FIFO)', '9,5 min', '10,6 min', '25 min', '7%'],
  ['Prioritária sempre primeiro', '18,3 min', '2,0 min', '42 min', '53%'],
  ['Alternância 2 prior. : 1 normal', '16,0 min', '4,5 min', '43 min', '44%'],
  ['Envelhecimento (FilaZero)', '15,1 min', '4,9 min', '30 min', '47%'],
], [2.6, 1.4, 1.4, 1.4, 1.4], 11.5);
bullets(s, 9.1, 1.6, 3.7, 5.2, [
  'Mesmas chegadas e mesmos tempos de atendimento para as quatro regras (api/scripts/simular.js, semente fixa).',
  'A prioridade absoluta atende a prioritária em 2 min, mas deixa uma senha normal 42 min na cadeira.',
  'O envelhecimento mantém a prioritária em ~5 min (como a alternância 2:1) e corta a pior espera normal de 42 para 30 min.',
  'Em dia leve (cenário A) as regras quase não diferem: ninguém espera 15 min, então o bônus decide sozinho.',
  'Nenhuma regra resolve sobrecarga; por isso o gestor recebe alerta para abrir guichê.',
], 11.5);
s.addText('A tabela completa, com os dois cenários, está na entrega 5 (docs/resultado_simulacao.txt).', { x: 0.6, y: 3.75, w: 8.2, h: 0.4, fontFace: BODY, fontSize: 11, italic: true, color: MUTE, isTextBox: true, margin: 0 });
notas(s, 'Esse slide responde à pergunta "e se fosse só prioritário primeiro?". A simulação usa o mesmo código da fila (calcularPontuacao) e gera as mesmas chegadas para cada regra. O ponto é a coluna da pior espera normal: 42 minutos contra 30. A regra não faz milagre em sobrecarga, e é para isso que existe o alerta do gestor.');

/* 11 — resultados e limitações */
s = p.addSlide(); titulo(s, 'Resultados, limitações e próximos passos');
cartao(s, 0.6, 1.6, 3.9, 5.2, 'O que atende ao objetivo', '• Senha no celular com posição e previsão.\n• Prioridade por lei sem travar a fila comum (teste de mesa e testes automáticos).\n• Painel em tempo real com voz.\n• Gestor com tempos e alerta.\n• API e front separados; qualquer um dos dois pode ser trocado.\n• Dez temas visuais.', VERDE, VERDEL);
cartao(s, 4.7, 1.6, 3.9, 5.2, 'Limitações', '• Sem login: qualquer um na rede abre o guichê e o gestor.\n• Dados num arquivo JSON, um único estabelecimento, um dia por vez; o servidor ligado atravessando a meia-noite não zera sozinho.\n• A previsão supõe que o tempo médio vale para todos os guichês do serviço.\n• A voz depende do navegador ter voz em português.\n• Celular precisa estar na mesma rede Wi-Fi.', VERM, VERML);
cartao(s, 8.8, 1.6, 3.9, 5.2, 'Melhorias possíveis', '• Login por perfil (atendente, gestor).\n• Banco de dados e histórico por dia para relatório mensal.\n• Agendamento de horário com check-in.\n• Notificação por WhatsApp ou push quando a rede for externa.\n• Impressora térmica no totem.\n• Ajuste automático do bônus de prioridade a partir dos dados.', PETRO, 'e7f6f9');
notas(s, 'Sejam diretos nas limitações: sem login, um arquivo JSON, um dia. São escolhas de escopo, não esquecimento. As melhorias seguem a ordem do que faria mais diferença num uso real.');

/* 12 — fim */
s = p.addSlide(); s.background = { color: NAVY };
s.addText('Obrigado', { x: 0.8, y: 2.2, w: 11.7, h: 1.2, fontFace: HEAD, fontSize: 54, bold: true, color: WHITE, isTextBox: true, margin: 0 });
s.addText('Código, testes e documentos: github.com/PedroAugustokkkk/filazero', { x: 0.8, y: 3.5, w: 11.7, h: 0.6, fontFace: BODY, fontSize: 20, color: 'cfe9ef', isTextBox: true, margin: 0 });
s.addText('Para rodar: npm start na pasta api e npm run dev -- --host na pasta web.', { x: 0.8, y: 4.1, w: 11.7, h: 0.5, fontFace: BODY, fontSize: 14, color: '94a3b8', isTextBox: true, margin: 0 });
s.addText('Pedro Augusto Santos Magalhães · Israel Pereira da Silva Alcantara · Equipe 10 · UNIFACS · 2026', { x: 0.8, y: 6.3, w: 11.7, h: 0.5, fontFace: BODY, fontSize: 12, color: '94a3b8', isTextBox: true, margin: 0 });
notas(s, 'Encerrar e abrir para perguntas. Perguntas prováveis: por que 15 minutos (é um parâmetro; testamos 10 e 20 no teste de mesa), por que não banco de dados (escopo de um dia e simplicidade de rodar em qualquer máquina), o que acontece se o celular perder a conexão (o SSE reconecta e, se não conseguir, a tela consulta a API a cada 5 segundos).');

p.writeFile({ fileName: SAIDA }).then(() => console.log('ok ->', SAIDA));
