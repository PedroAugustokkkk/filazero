// gerar_entregas.js — gera as entregas parciais do A3 (FilaZero) no padrão ABNT, só preto.
// O conteúdo de cada entrega fica em entregas/eN.js; este arquivo cuida da formatação.
// Duas passadas: a 1ª gera o PDF para descobrir em que página cai cada seção;
// a 2ª escreve o sumário e as listas com os números de página certos.
// Uso: NODE_PATH=/home/usuario/case-anomalias/node_modules node gerar_entregas.js 1 2 3
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, ImageRun, Header, PageNumber,
  Table, TableRow, TableCell, WidthType, BorderStyle, TabStopType, LeaderType, Tab,
  LevelFormat, VerticalAlign,
} = require('docx');

const DIR = __dirname;
const SAIDA = path.join(DIR, '..', 'entrega');
const A = (f) => fs.readFileSync(path.join(DIR, 'abnt_assets', f));
const FONTE = 'Arial', MONO = 'Courier New';
const LARG = 9071;            // largura útil: 21 cm - 3 cm - 2 cm = 16 cm
const PX = 605;               // a mesma largura em pixels (96 dpi)
const NEGRO = '000000';

// ------------------------------------------------------------------ identificação
const PROFESSORES = 'Enderson Nobre Santos e Robson Silva';
const ALUNOS = [
  ['Pedro Augusto Santos Magalhães', '12724145237'],
  ['Israel Pereira da Silva Alcantara', '12725157590'],
];
const TITULO = 'FILAZERO: SISTEMA DE ATENDIMENTO E SENHAS COM FILA VIRTUAL E PRIORIDADE COM ENVELHECIMENTO';
const SUBTITULO = 'API e aplicação web separadas para emissão, chamada e acompanhamento de senhas';

// ------------------------------------------------------------------ blocos básicos
const r = (text, o = {}) => new TextRun({ text, font: FONTE, size: 24, color: NEGRO, ...o });
const runs = (x, o) => (Array.isArray(x) ? x : [r(x, o)]);

function par(x, o = {}) {
  return new Paragraph({
    alignment: o.align ?? AlignmentType.JUSTIFIED,
    indent: o.noIndent ? undefined : (o.indent ?? { firstLine: 709 }),
    spacing: { line: o.line ?? 360, before: o.before ?? 0, after: o.after ?? 120 },
    keepNext: o.keepNext, keepLines: o.keepLines, pageBreakBefore: o.pageBreak,
    children: runs(x, o.run),
  });
}
const centro = (x, o = {}) => par(x, { align: AlignmentType.CENTER, noIndent: true, ...o });
const vazio = (n = 1, line = 360) => Array.from({ length: n }, () => new Paragraph({ spacing: { line, after: 0 }, children: [r('')] }));

// destaque de termos dentro do texto: **negrito**, `código`, _itálico_
function rico(texto, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g;
  let i = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > i) out.push(r(texto.slice(i, m.index), base));
    const t = m[0];
    if (t.startsWith('**')) out.push(r(t.slice(2, -2), { ...base, bold: true }));
    else if (t.startsWith('`')) out.push(r(t.slice(1, -1), { ...base, font: MONO, size: 22 }));
    else out.push(r(t.slice(1, -1), { ...base, italics: true }));
    i = m.index + t.length;
  }
  if (i < texto.length) out.push(r(texto.slice(i), base));
  return out;
}
const p = (texto, o = {}) => par(rico(texto), o);

function lista(itens, o = {}) {
  return itens.map((t) => new Paragraph({
    numbering: { reference: o.num ? 'numerada' : 'marcador', level: 0, instance: o.instance },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 60 },
    children: rico(t),
  }));
}

function codigo(linhas) {
  const borda = { style: BorderStyle.SINGLE, size: 6, color: NEGRO, space: 4 };
  return new Paragraph({
    spacing: { line: 240, before: 60, after: 180 },
    indent: { left: 113, right: 113 },
    border: { top: borda, bottom: borda, left: borda, right: borda },
    keepLines: true,
    children: linhas.flatMap((l, k) => [
      ...(k ? [new TextRun({ break: 1 })] : []),
      new TextRun({ text: l, font: MONO, size: 18, color: NEGRO }),
    ]),
  });
}

// ------------------------------------------------------------------ registro de títulos / figuras
function novoRegistro() {
  return { titulos: [], figuras: [], quadros: [], tabelas: [], nFig: 0, nQua: 0, nTab: 0 };
}
let REG = novoRegistro();
let PAGS = null;           // mapa texto -> página (2ª passada)
const pag = (chave) => (PAGS && PAGS[chave] != null ? String(PAGS[chave]) : '00');

function H1(num, texto, o = {}) {
  const rot = num ? `${num} ${texto.toUpperCase()}` : texto.toUpperCase();
  REG.titulos.push({ nivel: 1, rot, chave: rot });
  return new Paragraph({
    pageBreakBefore: o.quebra !== false, keepNext: true,
    alignment: num ? AlignmentType.LEFT : AlignmentType.CENTER,
    spacing: { line: 360, before: 0, after: 360 },
    children: [r(rot, { bold: true })],
  });
}
function H2(num, texto) {
  const rot = `${num} ${texto}`;
  REG.titulos.push({ nivel: 2, rot, chave: rot });
  return new Paragraph({ keepNext: true, spacing: { line: 360, before: 240, after: 120 }, children: [r(rot, { bold: true })] });
}
function H3(num, texto) {
  const rot = `${num} ${texto}`;
  REG.titulos.push({ nivel: 3, rot, chave: rot });
  return new Paragraph({ keepNext: true, spacing: { line: 360, before: 180, after: 120 }, children: [r(rot, { italics: true })] });
}

const fonte = (t = 'Elaborado pelos autores (2026).') =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 240, before: 60, after: 240 }, children: [r('Fonte: ', { size: 20 }), r(t, { size: 20 })] });

function figura(arquivo, titulo, largCm, o = {}) {
  REG.nFig++;
  const rot = `Figura ${REG.nFig} – ${titulo}`;
  REG.figuras.push({ rot, chave: `Figura ${REG.nFig} –` });
  const img = A(arquivo);
  const { w, h } = dims(img);
  const largPx = Math.round((largCm / 16) * PX);
  return [
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { line: 240, before: 120, after: 80 }, children: [r(rot, { size: 20 })] }),
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { after: 0 },
      children: [new ImageRun({ type: 'png', data: img, transformation: { width: largPx, height: Math.round(largPx * h / w) } })] }),
    fonte(o.fonte),
  ];
}
function dims(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }

// Quadro (texto, bordas fechadas) e Tabela (números, bordas abertas) — IBGE/ABNT
const B = { style: BorderStyle.SINGLE, size: 6, color: NEGRO };
const SEM = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
function celula(t, w, o = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    borders: o.borders,
    children: [new Paragraph({ alignment: o.align ?? AlignmentType.LEFT, spacing: { line: 240, after: 0 }, children: rico(t, { size: 20, bold: o.bold }) })],
  });
}
function quadro(titulo, cols, linhas) {
  REG.nQua++;
  const rot = `Quadro ${REG.nQua} – ${titulo}`;
  REG.quadros.push({ rot, chave: `Quadro ${REG.nQua} –` });
  const tot = cols.reduce((a, b) => a + b, 0);
  const ws = cols.map((c) => Math.round((c / tot) * LARG));
  return [
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { line: 240, before: 120, after: 80 }, children: [r(rot, { size: 20 })] }),
    new Table({
      width: { size: LARG, type: WidthType.DXA }, columnWidths: ws,
      borders: { top: B, bottom: B, left: B, right: B, insideHorizontal: B, insideVertical: B },
      rows: linhas.map((l, i) => new TableRow({ tableHeader: i === 0, cantSplit: true,
        children: l.map((t, j) => celula(t, ws[j], { bold: i === 0, align: i === 0 ? AlignmentType.CENTER : undefined })) })),
    }),
    fonte(),
  ];
}
function tabela(titulo, cols, linhas) {
  REG.nTab++;
  const rot = `Tabela ${REG.nTab} – ${titulo}`;
  REG.tabelas.push({ rot, chave: `Tabela ${REG.nTab} –` });
  const tot = cols.reduce((a, b) => a + b, 0);
  const ws = cols.map((c) => Math.round((c / tot) * LARG));
  const ult = linhas.length - 1;
  return [
    new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, spacing: { line: 240, before: 120, after: 80 }, children: [r(rot, { size: 20 })] }),
    new Table({
      width: { size: LARG, type: WidthType.DXA }, columnWidths: ws,
      borders: { top: B, bottom: B, left: SEM, right: SEM, insideHorizontal: SEM, insideVertical: SEM },
      rows: linhas.map((l, i) => new TableRow({ tableHeader: i === 0, cantSplit: true,
        children: l.map((t, j) => celula(t, ws[j], {
          bold: i === 0, align: j === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
          borders: { top: i === 0 ? B : SEM, bottom: i === 0 || i === ult ? B : SEM, left: SEM, right: SEM },
        })) })),
    }),
    fonte(),
  ];
}

// ------------------------------------------------------------------ elementos pré-textuais
function capa(nomeDoc) {
  const img = A('logo_preto.png'); const { w, h } = dims(img); const lw = 300;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 },
      children: [new ImageRun({ type: 'png', data: img, transformation: { width: lw, height: Math.round(lw * h / w) } })] }),
    centro([r('UNIVERSIDADE SALVADOR – UNIFACS', { bold: true })], { after: 0 }),
    centro([r('PROGRAMAÇÃO DE SOLUÇÕES COMPUTACIONAIS', { bold: true })], { after: 0 }),
    centro([r('EQUIPE 10 – TEMA 4 – SISTEMA DE ATENDIMENTO E SENHAS', { bold: true })], { after: 0 }),
    ...vazio(1),
    ...ALUNOS.map(([n, ra]) => centro([r(n.toUpperCase()), r(`  –  RA ${ra}`)], { after: 0 })),
    ...vazio(6),
    ...(nomeDoc ? [centro([r(nomeDoc.toUpperCase(), { bold: true })], { after: 120 })] : []),
    centro([r(TITULO, { bold: true })], { after: 0 }),
    centro(SUBTITULO, { after: 0 }),
    ...vazio(nomeDoc ? 11 : 12),
    centro('SALVADOR', { after: 0 }),
    centro('2026', { after: 0 }),
  ];
}
function folhaRosto(natureza, nomeDoc) {
  return [
    ...ALUNOS.map(([n, ra]) => centro([r(n.toUpperCase()), r(`  –  RA ${ra}`)], { after: 0 })),
    ...vazio(nomeDoc ? 7 : 8),
    ...(nomeDoc ? [centro([r(nomeDoc.toUpperCase(), { bold: true })], { after: 120 })] : []),
    centro([r(TITULO, { bold: true })], { after: 0 }),
    centro(SUBTITULO, { after: 0 }),
    ...vazio(3),
    new Paragraph({ indent: { left: 4536 }, alignment: AlignmentType.JUSTIFIED, spacing: { line: 240, after: 200 }, children: [r(natureza, { size: 22 })] }),
    new Paragraph({ indent: { left: 4536 }, alignment: AlignmentType.JUSTIFIED, spacing: { line: 240, after: 0 }, children: [r(`Professores: ${PROFESSORES}.`, { size: 22 })] }),
    ...vazio(10),
    centro('SALVADOR', { after: 0 }),
    centro('2026', { after: 0 }),
  ];
}
function resumo(titulo, texto, rotChave, chaves) {
  return [
    new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [r(titulo, { bold: true })] }),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 240, after: 240 }, children: rico(texto) }),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 240 }, children: [r(`${rotChave}: `, { bold: true }), r(chaves)] }),
  ];
}
const linhaIndice = (texto, num, recuo = 0, o = {}) => new Paragraph({
  tabStops: [{ type: TabStopType.RIGHT, position: LARG, leader: LeaderType.DOT }],
  indent: { left: recuo, hanging: o.hanging ?? 0 }, spacing: { line: 360, after: 0 },
  children: [r(texto, { bold: o.bold, italics: o.italics }), new TextRun({ children: [new Tab()], font: FONTE, size: 24 }), r(num)],
});
function listaDe(titulo, itens) {
  if (!itens.length) return [];
  return [
    new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [r(titulo, { bold: true })] }),
    ...itens.map((it) => linhaIndice(it.rot, pag(it.chave))),
  ];
}
function sumario(titulos) {
  return [
    new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [r('SUMÁRIO', { bold: true })] }),
    ...titulos.map((t) => linhaIndice(t.rot, pag(t.chave), 0, { bold: t.nivel === 1, italics: t.nivel === 3 })),
  ];
}

// ------------------------------------------------------------------ montagem do documento
function montar({ preTextual, textual }) {
  const header = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
    children: [new TextRun({ children: [PageNumber.CURRENT], font: FONTE, size: 20 })] })] });
  const vazioH = new Header({ children: [new Paragraph({ children: [] })] });
  const pagina = { size: { width: 11906, height: 16838 }, margin: { top: 1701, left: 1701, bottom: 1134, right: 1134, header: 709 } };
  return new Document({
    creator: ALUNOS.map((a) => a[0]).join('; '),
    title: `${TITULO} – ${SUBTITULO}`,
    styles: { default: { document: { run: { font: FONTE, size: 24, color: NEGRO } } } },
    numbering: { config: [
      { reference: 'marcador', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 709, hanging: 283 } }, run: { font: FONTE } } }] },
      { reference: 'numerada', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 709, hanging: 360 } } } }] },
    ] },
    sections: [
      { properties: { page: pagina }, headers: { default: vazioH }, children: preTextual.capa },
      { properties: { page: { ...pagina, pageNumbers: { start: 1 } } }, headers: { default: vazioH }, children: preTextual.resto },
      { properties: { page: pagina }, headers: { default: header }, children: textual },
    ],
  });
}

// ------------------------------------------------------------------ 2 passadas
function paginasDoPdf(pdf) {
  const n = parseInt(execSync(`pdfinfo "${pdf}" | awk '/^Pages/{print $2}'`).toString(), 10);
  const out = [];
  for (let i = 1; i <= n; i++) out.push(execSync(`pdftotext -f ${i} -l ${i} -layout "${pdf}" -`).toString().replace(/\s+/g, ' '));
  return out;
}
const norm = (s) => s.replace(/\s+/g, ' ').trim();
function mapear(pdf, reg) {
  const pags = paginasDoPdf(pdf);
  // começa a procurar depois da última página de índices (sumário/listas)
  let ini = 0;
  pags.forEach((t, i) => { if (/SUMÁRIO/.test(t) || /LISTA DE (FIGURAS|QUADROS|TABELAS)/.test(t)) ini = i + 1; });
  const mapa = {};
  const achar = (chave, desde) => {
    const k = norm(chave).slice(0, 40);
    for (let i = desde; i < pags.length; i++) if (pags[i].includes(k)) return i;
    return -1;
  };
  let cur = ini;
  for (const t of reg.titulos) { const i = achar(t.chave, cur); if (i >= 0) { mapa[t.chave] = i; cur = i; } }
  for (const lst of [reg.figuras, reg.quadros, reg.tabelas]) {
    let c = ini;
    for (const f of lst) { const i = achar(f.chave, c); if (i >= 0) { mapa[f.chave] = i; c = i; } }
  }
  // número exibido = página física (1-based) - 1, porque a capa não é contada
  for (const k of Object.keys(mapa)) mapa[k] = mapa[k] + 1 - 1;
  return mapa;
}
async function gerar(nome, construir) {
  const docx = path.join(SAIDA, `${nome}.docx`);
  for (let passada = 1; passada <= 2; passada++) {
    REG = novoRegistro();
    const doc = construir();
    fs.writeFileSync(docx, await Packer.toBuffer(doc));
    execSync(`soffice --headless --convert-to pdf --outdir "${SAIDA}" "${docx}" >/dev/null 2>&1`);
    if (passada === 1) PAGS = mapear(path.join(SAIDA, `${nome}.pdf`), REG);
  }
  PAGS = null;
  console.log('ok ->', nome, '.docx + .pdf');
}


// ================================================================== CONTEÚDO DAS ENTREGAS
// Cada entrega é um módulo em entregas/eN.js que recebe os ajudantes e devolve
// { T, natureza, nomeDoc, resumo?, listas? }. Assim dá para escrever a 4 e a 5
// sem mexer aqui.
const ref = (partes) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { line: 240, after: 240 }, children: partes });
// referência ABNT: ref2('AUTOR. ', 'Título em negrito', '. Resto.')
const ref2 = (autor, titulo, resto) => ref([r(autor), r(titulo, { bold: true }), r(resto)]);
const ajudantes = () => ({ r, rico, p, par, centro, vazio, lista, codigo, figura, quadro, tabela, H1, H2, H3, ref, ref2, fonte, Paragraph, TextRun, AlignmentType });

function montarEntrega(spec) {
  const { T, natureza, nomeDoc, resumoTxt, chaves } = spec;
  return montar({
    preTextual: {
      capa: capa(nomeDoc),
      resto: [
        ...folhaRosto(natureza, nomeDoc),
        ...(resumoTxt ? resumo('RESUMO', resumoTxt, 'Palavras-chave', chaves) : []),
        ...listaDe('LISTA DE FIGURAS', REG.figuras),
        ...listaDe('LISTA DE QUADROS', REG.quadros),
        ...listaDe('LISTA DE TABELAS', REG.tabelas),
        ...sumario(REG.titulos),
      ],
    },
    textual: T,
  });
}

const ENTREGAS = {
  1: ['01 - Definicao do problema - Equipe 10', 'e1'],
  2: ['02 - Modelagem da solucao - Equipe 10', 'e2'],
  3: ['03 - Projeto do algoritmo - Equipe 10', 'e3'],
  4: ['04 - Implementacao e testes - Equipe 10', 'e4'],
  5: ['05 - Solucao final - Equipe 10', 'e5'],
};
function entrega(n) {
  const mod = path.join(DIR, 'entregas', `${ENTREGAS[n][1]}.js`);
  if (!fs.existsSync(mod)) { console.log(`entrega ${n}: ainda sem conteúdo (${mod})`); return null; }
  return () => montarEntrega(require(mod)(ajudantes()));
}
// stubs: as entregas 4 e 5 entram quando existir entregas/e4.js e entregas/e5.js
function entrega4() { return entrega(4); }
function entrega5() { return entrega(5); }

// O registro precisa existir antes do pré-textual: constrói o textual, depois o resto.
function comRegistro(fn) {
  return () => {
    REG = novoRegistro(); fn();
    const salvo = REG; REG = novoRegistro();
    const doc = fn();
    REG = salvo;
    return doc;
  };
}

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const pedidas = process.argv.slice(2).map(Number).filter((n) => ENTREGAS[n]);
  if (!pedidas.length) { console.log('uso: node gerar_entregas.js 1 2 3 [4 5]'); return; }
  for (const n of pedidas) {
    const construir = n === 4 ? entrega4() : n === 5 ? entrega5() : entrega(n);
    if (construir) await gerar(ENTREGAS[n][0], comRegistro(construir));
  }
})();
