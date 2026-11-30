#!/usr/bin/env python3
# Gera o guia de estudo do FilaZero (A5, colorido) em HTML e converte com WeasyPrint.
# Uso: python3 gerar_guia.py   -> Guia_Estudo_FilaZero.pdf nesta pasta e uma cópia em ~/Downloads
import html
import os
import shutil
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA_HTML = os.path.join(AQUI, 'guia.html')
SAIDA_PDF = os.path.join(AQUI, 'Guia_Estudo_FilaZero.pdf')
COPIA = os.path.expanduser('~/Downloads/Guia_Estudo_FilaZero.pdf')

esc = html.escape


def code(texto, rotulo=None):
    cab = f'<div class="rot">{esc(rotulo)}</div>' if rotulo else ''
    corpo = esc(texto.strip('\n'))
    return f'<div class="term">{cab}{corpo}</div>'


def cmd(texto):
    return f'<div class="cmd">{esc(texto)}</div>'


def box(cor, titulo, corpo):
    return f'<div class="box {cor}"><h4>{titulo}</h4>{corpo}</div>'


def falar(corpo):
    return box('rosa', '🗣 Para falar', f'<p>{corpo}</p>')


def perguntarem(q, r):
    return box('roxo', '❓ Se perguntarem', f'<p><b>{q}</b></p><p>{r}</p>')


def cuidado(corpo):
    return box('verm', '⚠ Cuidado', f'<p>{corpo}</p>')


def nocodigo(corpo):
    return box('azul', '⌨ No código', f'<p>{corpo}</p>')


def fig(arq, legenda, larg='88mm'):
    return f'<figure><img src="img/{arq}" style="width:{larg}"><figcaption>{legenda}</figcaption></figure>'


def tabela(cabecalho, linhas, cor='#0b7285', num_cols=()):
    th = ''.join(f'<th{" class=num" if i in num_cols else ""}>{c}</th>' for i, c in enumerate(cabecalho))
    trs = ''
    for l in linhas:
        trs += '<tr>' + ''.join(f'<td{" class=num" if i in num_cols else ""}>{c}</td>' for i, c in enumerate(l)) + '</tr>'
    return f'<table class="t" style="--th:{cor}"><tr>{th}</tr>{trs}</table>'


def parte(n, classe, titulo, sub, ancora):
    return (f'<section class="quebra" id="{ancora}"><div class="parte {classe}"><span class="n">{n}</span>'
            f'<span class="k">Parte {n}</span><h1>{titulo}</h1><p>{sub}</p></div>')


CSS = r'''
@font-face{font-family:"Nunito";src:url(fonts/Nunito.ttf);font-weight:200 1000}
@font-face{font-family:"Nunito";src:url(fonts/Nunito-Italic.ttf);font-style:italic;font-weight:200 1000}
@font-face{font-family:"Poppins";src:url(fonts/Poppins-SemiBold.ttf);font-weight:600}
@font-face{font-family:"Poppins";src:url(fonts/Poppins-Bold.ttf);font-weight:700}
@font-face{font-family:"Poppins";src:url(fonts/Poppins-ExtraBold.ttf);font-weight:800}
@font-face{font-family:"JB";src:url(fonts/JetBrainsMono.ttf);font-weight:100 800}
:root{
  --tinta:#16324f; --suave:#5c6b7a; --linha:#dce6ee;
  --azul:#1d4ed8; --azul-l:#e0ebff; --ciano:#0b7285; --ciano-l:#d9f3f7;
  --roxo:#7c3aed; --roxo-l:#eee5ff; --rosa:#db2777; --rosa-l:#fde4f1;
  --laranja:#ea580c; --laranja-l:#ffebdc; --amarelo:#ca8a04; --amarelo-l:#fef6c7;
  --verde:#059669; --verde-l:#d7f7ea; --verm:#dc2626; --verm-l:#ffe1e1; --term:#0f1f2e;
}
@page{ size:A5; margin:13mm 11mm 14mm 11mm;
  @bottom-left{content:"Guia de estudo · FilaZero · A3 Programação";font:600 6.5pt "Poppins";color:#9aa8b8}
  @bottom-right{content:counter(page);font:700 7.5pt "Poppins";color:#fff;background:linear-gradient(90deg,#0b7285,#22b8cf);border-radius:3mm;padding:0 2.2mm;height:5mm;margin-top:4mm;vertical-align:middle}
}
@page capa{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
html{font-family:"Nunito","DejaVu Sans",sans-serif;font-size:8.9pt;line-height:1.45;color:var(--tinta)}
body{margin:0}
h1,h2,h3,h4{font-family:"Poppins","DejaVu Sans",sans-serif;line-height:1.2;margin:0}
h2{font-size:13pt;font-weight:800;margin:5mm 0 2mm;color:var(--tinta);break-after:avoid}
h3{font-size:10.5pt;font-weight:700;margin:4mm 0 1.5mm;break-after:avoid;color:#0b7285}
h4{font-size:9pt;font-weight:700;margin:0 0 1mm}
p{margin:0 0 2mm}
ul,ol{margin:0 0 2mm;padding-left:5mm}
li{margin-bottom:.8mm}
b,strong{font-weight:800}
code,.mono{font-family:"JB","DejaVu Sans Mono",monospace;font-size:7.9pt}
code{background:#eef2f7;border-radius:1mm;padding:0 .8mm}
.quebra{break-before:page}
.mant{break-inside:avoid}
.capa{page:capa;width:148mm;height:210mm;position:relative;color:#fff;background:linear-gradient(155deg,#16324f 0%,#0b7285 55%,#22b8cf 100%);overflow:hidden}
.capa .bola1{position:absolute;width:95mm;height:95mm;border-radius:50%;background:#22b8cf;opacity:.35;right:-30mm;top:-25mm}
.capa .bola2{position:absolute;width:70mm;height:70mm;border-radius:50%;background:#ffd60a;opacity:.35;left:-22mm;bottom:-18mm}
.capa .bola3{position:absolute;width:30mm;height:30mm;border-radius:50%;background:#fff;opacity:.18;right:18mm;bottom:40mm}
.capa .miolo{position:absolute;left:13mm;right:13mm;top:30mm}
.capa .tag{display:inline-block;font:700 7pt "Poppins";letter-spacing:.12em;text-transform:uppercase;background:rgba(255,255,255,.18);border:.3mm solid rgba(255,255,255,.55);border-radius:10mm;padding:1mm 3mm}
.capa h1{font-size:32pt;font-weight:800;line-height:1.02;margin:6mm 0 3mm}
.capa h1 span{color:#ffd60a}
.capa .sub{font-size:11pt;line-height:1.4;max-width:110mm;opacity:.95}
.capa .senha{margin-top:8mm;display:inline-block;background:#fff;color:#0b7285;border-radius:3mm;padding:3mm 6mm;font:800 22pt "Poppins";letter-spacing:.04em}
.capa .senha small{display:block;font:700 7pt "Poppins";letter-spacing:.14em;color:#5c6b7a}
.capa .chips{margin-top:7mm}
.capa .chip{display:inline-block;background:rgba(255,255,255,.92);color:#16324f;font:700 7.3pt "Poppins";border-radius:10mm;padding:1.2mm 3.2mm;margin:0 1.5mm 2mm 0}
.capa .rodape{position:absolute;left:13mm;right:13mm;bottom:12mm;font:600 7.5pt "Poppins";opacity:.9;line-height:1.5}
.parte{border-radius:4mm;padding:5mm 6mm;color:#fff;margin-bottom:4mm}
.parte .n{font:800 30pt/1 "Poppins";opacity:.35;float:right}
.parte .k{font:700 7pt "Poppins";letter-spacing:.14em;text-transform:uppercase;opacity:.9}
.parte h1{font-size:17pt;font-weight:800;margin:1mm 0 1.5mm}
.parte p{margin:0;font-size:9pt;opacity:.95}
.p1{background:linear-gradient(120deg,#1d4ed8,#0b7285)} .p2{background:linear-gradient(120deg,#7c3aed,#db2777)}
.p3{background:linear-gradient(120deg,#059669,#0b7285)} .p4{background:linear-gradient(120deg,#ea580c,#db2777)}
.p5{background:linear-gradient(120deg,#ca8a04,#ea580c)} .p6{background:linear-gradient(120deg,#db2777,#7c3aed)}
.p7{background:linear-gradient(120deg,#16324f,#1d4ed8)}
.box{border-radius:3mm;padding:3mm 3.5mm;margin:2.5mm 0;break-inside:avoid}
.box > h4{margin-bottom:1.2mm}
.box p:last-child,.box ul:last-child,.box ol:last-child{margin-bottom:0}
.azul{background:var(--azul-l)} .azul>h4{color:var(--azul)}
.ciano{background:var(--ciano-l)} .ciano>h4{color:#0b7285}
.roxo{background:var(--roxo-l)} .roxo>h4{color:var(--roxo)}
.rosa{background:var(--rosa-l)} .rosa>h4{color:#be185d}
.laranja{background:var(--laranja-l)} .laranja>h4{color:#c2410c}
.amarelo{background:var(--amarelo-l)} .amarelo>h4{color:#a16207}
.verde{background:var(--verde-l)} .verde>h4{color:#047857}
.verm{background:var(--verm-l)} .verm>h4{color:#b91c1c}
.frase{font:700 10.5pt/1.35 "Poppins";color:#fff;background:linear-gradient(120deg,#0b7285,#1d4ed8);border-radius:3mm;padding:4mm 4.5mm;margin:3mm 0;break-inside:avoid}
.formula{font:700 11pt "JB",monospace;color:#16324f;background:#eef2f7;border-left:1.6mm solid #0b7285;border-radius:0 2.5mm 2.5mm 0;padding:2.5mm 3.5mm;margin:2.5mm 0;break-inside:avoid}
.formula small{display:block;font:500 7.8pt "Nunito";color:var(--suave);margin-top:1mm}
.termo{break-inside:avoid;border-left:1.6mm solid var(--c,#0b7285);background:#f6f8fb;border-radius:0 2.5mm 2.5mm 0;padding:2mm 3mm;margin:0 0 2mm}
.termo h4{font-size:9.2pt;color:var(--c,#0b7285);margin:0 0 .6mm}
.termo p{margin:0}
table.t{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:8pt;break-inside:avoid}
table.t th{font:700 7.1pt "Poppins";text-align:left;color:#fff;background:var(--th,#0b7285);padding:1.5mm 1.8mm}
table.t th:first-child{border-radius:2mm 0 0 0} table.t th:last-child{border-radius:0 2mm 0 0}
table.t td{padding:1.4mm 1.8mm;border-bottom:.3mm solid var(--linha);vertical-align:top}
table.t tr:nth-child(even) td{background:#f6f8fb}
table.t td.num,table.t th.num{text-align:right;font-variant-numeric:tabular-nums}
.ok{color:#047857;font-weight:800} .no{color:#dc2626;font-weight:800} .dest{color:#0b7285;font-weight:800}
.term{background:var(--term);color:#dde9f3;border-radius:2.5mm;padding:2.6mm 3mm;font:500 7.1pt/1.5 "JB","DejaVu Sans Mono",monospace;white-space:pre-wrap;margin:2mm 0;break-inside:avoid}
.term .rot{font:700 6.5pt "Poppins";color:#7fc8d8;letter-spacing:.08em;text-transform:uppercase;margin-bottom:1mm}
.cmd{background:var(--term);color:#fff;border-radius:2.5mm;padding:2.2mm 3mm;font:700 8.2pt "JB",monospace;margin:2mm 0;break-inside:avoid;white-space:pre-wrap}
.cmd::before{content:"$ ";color:#7fc8d8}
.passo{break-inside:avoid;position:relative;padding-left:9mm;margin:0 0 2.6mm}
.passo .bol{position:absolute;left:0;top:0;width:6.5mm;height:6.5mm;border-radius:50%;color:#fff;font:800 8.5pt/6.5mm "Poppins";text-align:center;background:var(--c,#0b7285)}
.passo h4{margin:0 0 .6mm;font-size:9.2pt}
.passo p{margin:0 0 1mm}
figure{margin:2.5mm 0;break-inside:avoid}
figure img{display:block;margin:0 auto;border-radius:2.5mm;border:.4mm solid #d6dde6;max-width:100%}
figcaption{text-align:center;font-size:7.6pt;color:var(--suave);margin-top:1mm}
.duas{display:flex;gap:3mm;align-items:flex-start}
.duas figure{flex:1;margin:0}
.qa{break-inside:avoid;margin:0 0 2.4mm;border-radius:3mm;overflow:hidden;border:.4mm solid #c9dfe6}
.qa .q{background:linear-gradient(90deg,#0b7285,#1d4ed8);color:#fff;font:700 8.4pt "Poppins";padding:1.8mm 3mm}
.qa .r{padding:2mm 3mm;background:#f6fbfc}
.qa .r p:last-child{margin:0}
.check li{list-style:none;margin-left:-5mm;padding-left:6mm;position:relative}
.check li::before{content:"";position:absolute;left:0;top:.9mm;width:3mm;height:3mm;border:.45mm solid var(--verde);border-radius:.8mm}
.sumario{width:100%;border-collapse:collapse}
.sumario td{padding:1.3mm 0;border-bottom:.3mm dashed #d6dde6;font-size:8.6pt}
.sumario td.pg{text-align:right;font:700 8.6pt "Poppins";color:#0b7285;width:9mm}
.sumario a{color:inherit;text-decoration:none}
.sumario a.pn::after{content:target-counter(attr(href),page)}
.sumario .cab td{font:800 9.2pt "Poppins";color:#fff;background:var(--c);border-radius:2mm;padding:1.5mm 3mm;border:0}
.quiz li{margin-bottom:2mm}
.quiz ol.alt{list-style:lower-alpha;margin-top:.8mm}
.gab p{break-inside:avoid;margin:0 0 1.5mm}
.slot{break-inside:avoid;display:block;margin:0 0 1.8mm;border-radius:2.5mm;padding:2mm 3mm;background:#f6f8fb}
.slot .tempo{font:800 7.8pt "Poppins";color:#fff;background:var(--c,#0b7285);border-radius:1.5mm;padding:.3mm 1.8mm;margin-right:1.5mm}
.slot .quem{font:700 7.8pt "Poppins";color:#0b7285;margin-right:1.5mm}
.slot .clique{display:block;font-size:8pt;color:#c2410c;margin-top:.8mm}
.slot .clique::before{content:"👆 "}
.slot.demo{background:var(--verde-l);border:.5mm dashed #059669}
.estado{display:inline-block;font:700 7.3pt "JB",monospace;color:#fff;background:var(--c,#0b7285);border-radius:1.5mm;padding:.3mm 1.6mm}
.mapa td b{font-family:"JB",monospace;font-size:7.6pt;font-weight:600}
table.t.mapa{break-inside:auto} table.t.mapa tr{break-inside:avoid}
'''

H = []  # pedaços de HTML
add = H.append

# ============================================================== CAPA
add('''
<section class="capa">
  <div class="bola1"></div><div class="bola2"></div><div class="bola3"></div>
  <div class="miolo">
    <span class="tag">A3 · Programação de Soluções Computacionais · Equipe 10</span>
    <h1>FilaZero<br><span>guia de estudo</span></h1>
    <p class="sub">Tudo o que você precisa saber e falar: o problema, a regra da fila, o código, como rodar, como subir na internet e como apresentar com o celular na mão.</p>
    <div class="senha"><small>SUA SENHA</small>CP-007</div>
    <div class="chips"><span class="chip">O assunto</span><span class="chip">Como fizemos</span><span class="chip">O código</span><span class="chip">Rodar e subir</span><span class="chip">Apresentação</span><span class="chip">Perguntas + quiz</span></div>
  </div>
  <div class="rodape">Pedro Augusto Santos Magalhães · Israel Pereira da Silva Alcantara<br>Profs. Enderson Nobre Santos e Robson Silva · UNIFACS · 30/11/2026</div>
</section>
''')

# ============================================================== COMO USAR + SUMÁRIO
add('''
<section>
  <h2>Como usar este guia</h2>
  <p>Este guia é seu, não do professor. Ele explica o trabalho de trás para frente: primeiro o assunto (para você entender de verdade), depois como a gente fez, depois o código linha a linha, e no fim a apresentação pronta para falar. Cada caixa tem um papel:</p>
  <div class="box rosa"><h4>🗣 Para falar</h4><p>Uma frase pronta para dizer na apresentação. Decore a ideia, não a frase.</p></div>
  <div class="box roxo"><h4>❓ Se perguntarem</h4><p>Pergunta que o professor pode fazer e a resposta curta.</p></div>
  <div class="box verm"><h4>⚠ Cuidado</h4><p>Erro comum, coisa que trava a demo ou confusão de conceito.</p></div>
  <div class="box azul"><h4>⌨ No código</h4><p>Em que arquivo e função está a ideia que acabou de ser explicada.</p></div>
  <div class="frase">O trabalho em uma frase: um sistema de senhas em que a prioritária passa na frente, mas quem já esperou muito sobe sozinho na fila; e a senha fica no celular, com posição e previsão.</div>
  <div class="box amarelo"><h4>Se o tempo estiver curto</h4><p>Leia as seções 1, 2 e 3 da Parte 1, a tabela "conceito → código" da Parte 3, a Parte 5 inteira (roteiro da apresentação) e as 20 perguntas da Parte 6. O resto é reforço.</p></div>

  <h2>Sumário</h2>
  <table class="sumario">
    <tr class="cab" style="--c:#1d4ed8"><td colspan="2">Parte 1 · O assunto</td></tr>
    <tr><td><a href="#s1">1 O problema</a></td><td class="pg"><a class="pn" href="#s1"></a></td></tr>
    <tr><td><a href="#s2">2 Fila, prioridade, inanição e envelhecimento</a></td><td class="pg"><a class="pn" href="#s2"></a></td></tr>
    <tr><td><a href="#s3">3 Previsão de espera e média móvel</a></td><td class="pg"><a class="pn" href="#s3"></a></td></tr>
    <tr><td><a href="#s4">4 Estados da senha e ciclo do guichê</a></td><td class="pg"><a class="pn" href="#s4"></a></td></tr>
    <tr><td><a href="#s5">5 A parte web, do zero</a></td><td class="pg"><a class="pn" href="#s5"></a></td></tr>
    <tr><td><a href="#s6">6 Persistência: memória + arquivo JSON</a></td><td class="pg"><a class="pn" href="#s6"></a></td></tr>
    <tr><td><a href="#s7">7 Testes</a></td><td class="pg"><a class="pn" href="#s7"></a></td></tr>
    <tr><td><a href="#s8">8 A simulação</a></td><td class="pg"><a class="pn" href="#s8"></a></td></tr>
    <tr class="cab" style="--c:#7c3aed"><td colspan="2">Parte 2 · Como fizemos o trabalho</td></tr>
    <tr><td><a href="#s9">9 As cinco etapas e as decisões</a></td><td class="pg"><a class="pn" href="#s9"></a></td></tr>
    <tr class="cab" style="--c:#059669"><td colspan="2">Parte 3 · O código, arquivo por arquivo</td></tr>
    <tr><td><a href="#s10">10 A API</a></td><td class="pg"><a class="pn" href="#s10"></a></td></tr>
    <tr><td><a href="#s11">11 O front</a></td><td class="pg"><a class="pn" href="#s11"></a></td></tr>
    <tr><td><a href="#s12">12 Conceito → onde está no código</a></td><td class="pg"><a class="pn" href="#s12"></a></td></tr>
    <tr class="cab" style="--c:#ea580c"><td colspan="2">Parte 4 · Como rodar e como subir</td></tr>
    <tr><td><a href="#s13">13 Rodar no notebook e no celular</a></td><td class="pg"><a class="pn" href="#s13"></a></td></tr>
    <tr><td><a href="#s14">14 Subir na internet de graça</a></td><td class="pg"><a class="pn" href="#s14"></a></td></tr>
    <tr class="cab" style="--c:#ca8a04"><td colspan="2">Parte 5 · Modelo de apresentação</td></tr>
    <tr><td><a href="#s15">15 Roteiro de 9 minutos, checklist e plano B</a></td><td class="pg"><a class="pn" href="#s15"></a></td></tr>
    <tr class="cab" style="--c:#db2777"><td colspan="2">Parte 6 · Perguntas prováveis</td></tr>
    <tr><td><a href="#s16">16 Vinte perguntas com resposta curta</a></td><td class="pg"><a class="pn" href="#s16"></a></td></tr>
    <tr class="cab" style="--c:#16324f"><td colspan="2">Parte 7 · Quiz e glossário</td></tr>
    <tr><td><a href="#s17">17 Quiz de fixação (15 questões)</a></td><td class="pg"><a class="pn" href="#s17"></a></td></tr>
    <tr><td><a href="#s18">18 Gabarito comentado</a></td><td class="pg"><a class="pn" href="#s18"></a></td></tr>
    <tr><td><a href="#s19">19 Glossário</a></td><td class="pg"><a class="pn" href="#s19"></a></td></tr>
  </table>
</section>
''')

# ============================================================== PARTE 1
add(parte(1, 'p1', 'O assunto', 'Entender a fila de senhas como um problema de computação, e a regra que resolve o conflito entre prioridade e espera.', 'p1'))

add('<h2 id="s1">1 O problema</h2>')
add('''
<p>Todo lugar em que chega mais gente do que o balcão consegue atender organiza a espera com senha: clínica, cartório, banco, loja de operadora, Detran, secretaria da faculdade. O modelo é sempre o mesmo. A pessoa aperta um botão, pega um papel com um número, senta e fica olhando um painel.</p>
<p>Três pessoas sofrem com isso:</p>
<ul>
<li><b>Quem espera</b> não sabe se vai levar 5 ou 40 minutos, não pode sair da sala e, se o painel só apita, perde a chamada olhando o celular.</li>
<li><b>Quem tem prioridade por lei</b> precisa ser chamado antes. A <b>Lei 10.048/2000</b> garante atendimento prioritário a pessoas com deficiência, idosos (60+), gestantes, lactantes, pessoas com criança de colo e obesos.</li>
<li><b>Quem gerencia</b> não enxerga a fila. Descobre que faltou guichê quando a sala já está cheia.</li>
</ul>
<h3>1.1 Por que isso é um problema computacional</h3>
<p>Porque dá para escrever o que entra, o que sai e qual decisão precisa ser tomada no meio:</p>
''')
add(tabela(['Entradas', 'Decisão/cálculo', 'Saídas'], [
    ['serviço e tipo da senha; horário de chegada; ações do atendente (abrir, chamar, iniciar, finalizar, ausente)',
     'qual senha chamar agora em cada guichê; quanto tempo cada pessoa ainda vai esperar; quais tempos médios o dia está tendo',
     'a senha (código); posição e previsão no celular; a chamada no painel (tela + voz); o relatório e o alerta do gestor'],
]))
add('''
<h3>1.2 O efeito colateral das regras simples</h3>
<p>A regra mais usada é <b>"prioritária sempre primeiro"</b>. Ela cumpre a lei, mas num dia cheio a fila comum trava: se chega um prioritário a cada 3 minutos e cada atendimento leva 5, quem tirou senha normal às 9h pode estar lá às 11h. Para contornar, muitos lugares usam uma <b>alternância fixa</b>, tipo "duas prioritárias, depois uma normal". Funciona, mas é cega: não olha há quanto tempo cada pessoa espera, e pode chamar uma normal que chegou há 1 minuto na frente de uma idosa que acabou de chegar.</p>
''')
add(falar('"A gente queria uma regra que fizesse as duas coisas ao mesmo tempo: prioritário passa na frente, como a lei manda, mas quem já esperou muito sobe sozinho. É isso que o envelhecimento faz."'))
add(perguntarem('Por que vocês escolheram esse tema?',
                'Porque junta um problema que todo mundo já viveu com uma decisão de algoritmo de verdade: quem chamar agora. E porque dava para fazer uma coisa que os sistemas comerciais não fazem bem, a senha no celular com previsão.'))

add('<h2 id="s2">2 Fila, prioridade, inanição e envelhecimento</h2>')
add('''
<h3>2.1 Três jeitos de ordenar uma fila</h3>
<div class="termo" style="--c:#1d4ed8"><h4>FIFO (first in, first out)</h4><p>Quem chega primeiro é atendido primeiro. É a fila do pão. Justa no sentido de ordem de chegada, mas ignora a lei.</p></div>
<div class="termo" style="--c:#7c3aed"><h4>Fila com prioridade</h4><p>Cada item tem uma prioridade; o de maior prioridade sai primeiro. Com "prioritária sempre primeiro", o tipo da senha é a prioridade inteira.</p></div>
<div class="termo" style="--c:#dc2626"><h4>Inanição (starvation)</h4><p>Quando um item de prioridade baixa nunca é atendido porque sempre chega alguém de prioridade maior. É exatamente a fila comum travada do item 1.2. O nome vem dos sistemas operacionais: um processo de prioridade baixa "morre de fome" de CPU.</p></div>
<div class="termo" style="--c:#059669"><h4>Envelhecimento (aging)</h4><p>A solução clássica para a inanição nos escalonadores de SO: a prioridade de quem espera <b>cresce com o tempo</b>. Cedo ou tarde o item antigo passa na frente dos novos. O FilaZero faz isso com pessoas em vez de processos.</p></div>
''')
add(falar('"O termo é emprestado dos sistemas operacionais. Um escalonador com prioridade fixa deixa processo de prioridade baixa sem CPU para sempre; a correção é o aging, a prioridade sobe com a espera. A gente fez o mesmo com as senhas."'))
add('''
<h3>2.2 A pontuação</h3>
<div class="formula">pontuação = espera + bônus<small>espera = minutos desde que a senha foi tirada · bônus = 15 se prioritária, 0 se normal</small></div>
<p>O guichê chama a senha de <b>maior pontuação</b> entre as que ele atende. Lê-se assim: <b>uma senha prioritária entra na fila como se tivesse chegado 15 minutos antes</b>. Isso dá três consequências, e as três são testadas:</p>
<ul>
<li>Prioritária recém-chegada (0 + 15 = 15) passa na frente de qualquer normal com menos de 15 min de espera.</li>
<li>Normal com 20 min (20) passa na frente de prioritária com 4 min (4 + 15 = 19). <b>20 &gt; 19</b>: ninguém fica preso.</li>
<li>Empate (por exemplo normal com 30 e prioritária com 15 + 15): a mais antiga primeiro.</li>
</ul>
<h3>2.3 Por que somar e não multiplicar</h3>
<p>Testamos a ideia "pontuação = espera × peso" (peso 3 para prioritária). O problema: uma prioritária que acabou de chegar tem 0 × 3 = 0 e perde para qualquer normal com 1 minuto de fila. Multiplicar só começa a ajudar depois de um tempo. Somar um bônus dá vantagem imediata e, ao mesmo tempo, limita essa vantagem a um número de minutos que dá para explicar e ajustar: 15 é uma constante (<code>BONUS_PRIORIDADE_MIN</code>) e pode ser 10 num posto de saúde ou 25 num banco.</p>
''')
add(nocodigo('<code>api/src/fila.js</code>, função <code>calcularPontuacao(senha, agora)</code>. A constante está em <code>api/src/config.js</code>.'))
add(code('''
export function calcularPontuacao(senha, agora) {
  const espera = minutosEntre(senha.criadaEm, agora);
  const bonus = senha.tipo === 'prioritaria' ? BONUS_PRIORIDADE_MIN : 0;
  return espera + bonus;
}
''', 'api/src/fila.js'))
add('''
<h3>2.4 Teste de mesa completo</h3>
<p>Quatro senhas do Caixa. Um guichê livre às 10h20 e, para o exercício, cada atendimento dura 1 minuto (o guichê fica livre de novo a cada minuto).</p>
''')
add(tabela(['Senha', 'Tipo', 'Tirada às'], [
    ['CN-001', 'normal', '10:00'], ['CP-001', 'prioritária', '10:12'], ['CN-002', 'normal', '10:14'], ['CP-002', 'prioritária', '10:17']], '#1d4ed8'))
add('<p><b>Às 10:20</b> (guichê livre):</p>')
add(tabela(['Senha', 'Espera', 'Bônus', 'Pontuação'], [
    ['CN-001', '20 min', '0', '20'], ['CP-001', '8 min', '15', '<span class="dest">23 ← chamada</span>'],
    ['CN-002', '6 min', '0', '6'], ['CP-002', '3 min', '15', '18']], '#0b7285', num_cols=(1, 2, 3)))
add('<p>Repare: CP-001 passou na frente de CN-001 (23 &gt; 20), mas CP-002 (18) <b>não</b> passou. CN-001 já esperou demais.</p>')
add('<p><b>Às 10:21</b>:</p>')
add(tabela(['Senha', 'Espera', 'Bônus', 'Pontuação'], [
    ['CN-001', '21 min', '0', '<span class="dest">21 ← chamada</span>'], ['CN-002', '7 min', '0', '7'],
    ['CP-002', '4 min', '15', '19']], '#0b7285', num_cols=(1, 2, 3)))
add('<p><b>Às 10:22</b>: CN-002 = 8, CP-002 = 5 + 15 = <span class="dest">20 ← chamada</span>. <b>Às 10:23</b>: só sobrou CN-002 (9), chamada.</p>')
add(tabela(['Regra', 'Ordem de atendimento'], [
    ['Envelhecimento (FilaZero)', 'CP-001, CN-001, CP-002, CN-002'],
    ['Prioritária sempre primeiro', 'CP-001, CP-002, CN-001, CN-002 (CN-001 espera as duas e qualquer outra que chegar)'],
    ['Ordem de chegada', 'CN-001, CP-001, CN-002, CP-002 (a gestante das 10:17 espera três pessoas)'],
], '#7c3aed'))
add(falar('"Dez e vinte menos dez e doze são 8 minutos, mais 15 de bônus, 23. A normal das dez horas tem 20. Vinte e três ganha. Um minuto depois a normal tem 21 e a outra prioritária só 19: agora a normal vai."'))
add(cuidado('Na apresentação, não diga que a pontuação "é o tempo de espera". É o tempo de espera <b>mais o bônus</b>. Sem o bônus seria FIFO; só com o bônus e sem a espera seria prioridade absoluta.'))
add(perguntarem('Por que 15 minutos?',
                'É o máximo de "vantagem" que uma prioritária ganha sobre quem já está na fila. Testamos 10 e 20 no teste de mesa: com 10 a prioritária perde cedo demais; com 25 a fila comum volta a travar em dia cheio. É um parâmetro do estabelecimento, não um número mágico.'))
add(perguntarem('E se duas senhas empatarem?',
                'A mais antiga primeiro. No código, o <code>sort</code> compara a pontuação e, se der igual, compara o horário de criação.'))

add('<h2 id="s3">3 Previsão de espera e média móvel</h2>')
add('''
<p>O número que aparece no celular ("~12 min") é uma conta simples feita em cima de duas coisas: a posição da pessoa e o tempo médio de atendimento daquele serviço.</p>
<div class="formula">posição = 1 + quantas senhas do mesmo serviço têm pontuação maior<br>previsão = posição × média do serviço ÷ guichês abertos<small>média em minutos; guichês abertos = os que atendem aquele serviço e não estão fechados (mínimo 1 na conta)</small></div>
<p>Exemplo: 4º na fila, média 6 min, 2 guichês abertos → 4 × 6 ÷ 2 = <b>12 min</b>. Na captura do totem deste guia, "6º da fila, previsão ~30 min" é 6 × 5 ÷ 1: só um guichê do Caixa estava aberto e a média ainda era a inicial de 5 min.</p>
<h3>3.1 A média aprende</h3>
<p>Cada serviço começa com uma média chute (<code>tempoMedioMin</code>: Caixa 5, Atendimento 8, Informações 3). A cada atendimento finalizado, a média é atualizada por uma <b>média móvel exponencial</b>:</p>
<div class="formula">média = 0,3 × duração + 0,7 × média anterior<small>α = 0,3 (constante ALFA). Duração = fim − início do atendimento, em minutos.</small></div>
''')
add(tabela(['Atendimento', 'Duração', 'Conta', 'Nova média'], [
    ['inicial', '—', '—', '5,00'],
    ['1º', '10 min', '0,3 × 10 + 0,7 × 5,00', '6,50'],
    ['2º', '10 min', '0,3 × 10 + 0,7 × 6,50', '7,55'],
    ['3º', '3 min', '0,3 × 3 + 0,7 × 7,55', '6,19'],
], '#059669', num_cols=(1, 3)))
add('''
<p>Por que móvel e não média simples de tudo? Porque o dia muda: se um atendente mais lento assume o guichê às 14h, a média simples de 200 atendimentos quase não mexe; a móvel sente em 3 ou 4 atendimentos. E não precisa guardar histórico: um número por serviço.</p>
<p>Atendimentos com menos de 0,2 min (12 segundos) são ignorados: foi clique errado no "finalizar", não atendimento.</p>
<p>Se <b>nenhum guichê</b> atende aquele serviço, a conta usa 1 para não dividir por zero e a resposta traz um aviso ("nenhum guichê aberto para este serviço"), que o celular mostra em vez de inventar um número.</p>
''')
add(nocodigo('<code>api/src/fila.js</code>: <code>calcularPosicaoEPrevisao(senha, estado, agora)</code> e <code>atualizarMedia(mediaAtual, duracaoMin)</code>. A média é guardada em <code>estado.mediaServico[servicoId]</code> e atualizada na rota <code>finalizar</code> em <code>app.js</code>.'))
add(code('''
export function atualizarMedia(mediaAtual, duracaoMin) {
  if (duracaoMin < 0.2) return mediaAtual;
  return ALFA * duracaoMin + (1 - ALFA) * mediaAtual;
}
''', 'api/src/fila.js'))
add(perguntarem('A previsão é exata?', 'Não, e a gente diz isso no documento. Ela supõe que todos os guichês do serviço têm o mesmo ritmo e que ninguém vai furar a fila (uma prioritária que chegue depois muda a posição). É uma estimativa que melhora a cada evento, recalculada e enviada ao celular em tempo real.'))

add('<h2 id="s4">4 Estados da senha e ciclo do guichê</h2>')
add(fig('estados.png', 'Ciclo de estados da senha (figura da entrega 2).', '100mm'))
add('''
<p>Uma senha nasce <span class="estado" style="--c:#1d4ed8">aguardando</span>. Quando o guichê clica em "chamar", vira <span class="estado" style="--c:#ea580c">chamada</span>. Se a pessoa aparece, "iniciar" leva a <span class="estado" style="--c:#7c3aed">em_atendimento</span> e "finalizar" a <span class="estado" style="--c:#059669">finalizada</span>. Se ninguém aparece, "ausente" leva a <span class="estado" style="--c:#dc2626">ausente</span> (só a partir de chamada). "Rechamar" repete a chamada sem mudar o estado, no máximo 3 vezes; na 4ª a API devolve 409 e sugere marcar ausente.</p>
<p>O guichê tem o ciclo espelhado: <span class="estado" style="--c:#5c6b7a">fechado</span> → <span class="estado" style="--c:#059669">livre</span> → <span class="estado" style="--c:#ea580c">chamando</span> → <span class="estado" style="--c:#7c3aed">atendendo</span> → livre. Só um guichê <b>livre</b> pode chamar; "fechar" só funciona sem senha em andamento.</p>
''')
add(tabela(['Ação no guichê', 'Senha precisa estar', 'Senha vai para', 'Guichê vai para'], [
    ['abrir (com nome)', '—', '—', 'livre'], ['chamar', 'alguma aguardando', 'chamada', 'chamando'],
    ['rechamar (até 3×)', 'chamada', 'chamada', 'chamando'], ['iniciar', 'chamada', 'em_atendimento', 'atendendo'],
    ['finalizar', 'em_atendimento', 'finalizada', 'livre'], ['ausente', 'chamada', 'ausente', 'livre'],
    ['fechar', 'nenhuma em andamento', '—', 'fechado'],
], '#ea580c'))
add(falar('"Cada botão do guichê é uma transição de estado. O sistema não deixa clicar fora de ordem: finalizar sem iniciar dá erro 409, e o botão nem aparece na tela."'))
add(perguntarem('O que acontece se a pessoa não aparece?', 'O atendente rechama até três vezes; o painel repete e fala de novo. Depois marca ausente, o guichê fica livre e a pessoa pode tirar outra senha.'))

add('<h2 id="s5">5 A parte web, do zero</h2>')
add('''
<p>O FilaZero é dois programas: a <b>API</b> (o servidor, que guarda o estado e aplica as regras) e o <b>front</b> (as telas, que rodam no navegador de cada aparelho). Eles conversam por HTTP. Esta seção explica cada termo como se você nunca tivesse visto.</p>
<h3>5.1 API, REST, JSON</h3>
<div class="termo"><h4>API</h4><p>Um programa que atende pedidos de outros programas em vez de mostrar tela. A nossa responde em <code>http://&lt;ip&gt;:3200/api/...</code>.</p></div>
<div class="termo"><h4>REST</h4><p>Um jeito de organizar a API em <b>rotas</b> (endereços) e <b>verbos</b> HTTP. <code>GET</code> lê sem mudar nada (<code>GET /api/painel</code>); <code>POST</code> cria ou executa uma ação (<code>POST /api/senhas</code>, <code>POST /api/guiches/g1/chamar</code>).</p></div>
<div class="termo"><h4>JSON</h4><p>O formato de texto em que os dados viajam: <code>{"codigo":"CP-007","tipo":"prioritaria"}</code>. É o mesmo formato do arquivo <code>estado.json</code>.</p></div>
<h3>5.2 Os códigos de resposta que o FilaZero usa</h3>
''')
add(tabela(['Código', 'Significa', 'Quando aparece no FilaZero'], [
    ['200', 'deu certo', 'qualquer leitura ou ação válida'],
    ['201', 'criado', 'senha nova em <code>POST /api/senhas</code>'],
    ['400', 'pedido mal feito', 'tipo "vip"; abrir guichê sem nome'],
    ['404', 'não existe', 'serviço, senha ou guichê inexistente; rota errada'],
    ['409', 'conflito com o estado atual', 'chamar com fila vazia, guichê fechado ou ocupado; 4ª rechamada; fechar com senha em andamento'],
], '#1d4ed8'))
add(falar('"Usamos 409 para erro de regra de negócio: o pedido está bem formado, mas o estado não permite. Chamar com a fila vazia é um 409, não um 400."'))
add('''
<h3>5.3 CORS</h3>
<p>O navegador, por segurança, não deixa uma página em <code>localhost:5200</code> chamar um servidor em <code>localhost:3200</code> a não ser que o servidor diga "pode". É o cabeçalho <code>Access-Control-Allow-Origin</code>. A API usa o pacote <code>cors</code> com tudo liberado (<code>app.use(cors())</code>), porque o front roda em outra porta e, na demonstração, em outros aparelhos.</p>
<h3>5.4 Tempo real: polling, SSE ou WebSocket?</h3>
''')
add(tabela(['Técnica', 'Como funciona', 'Por que (não) usamos'], [
    ['Polling', 'a tela pergunta de tanto em tanto tempo ("mudou algo?")', 'simples, mas atrasa e gasta pedido à toa; ficou como reserva (a cada 5 s se o SSE cair)'],
    ['SSE', 'a tela abre uma conexão e o servidor <b>empurra</b> eventos de texto por ela', 'é o que usamos: só o servidor precisa falar, o navegador reconecta sozinho e é só HTTP'],
    ['WebSocket', 'canal de mão dupla', 'mais do que precisamos; nenhuma tela manda dado por ele'],
], '#0b7285'))
add('<p>O formato do SSE é texto puro, uma mensagem por bloco:</p>')
add(code('''
event: senha_chamada
data: {"senha":{"codigo":"CP-007",...},"guiche":{...},"painel":{...}}

: ping
''', 'o que passa na conexão /api/eventos'))
add('''
<p>Ao conectar, a API manda um evento <code>estado</code> com o painel, os guichês e os serviços. Depois, a cada mudança, manda <code>senha_criada</code>, <code>senha_chamada</code>, <code>senha_iniciada</code>, <code>senha_finalizada</code>, <code>senha_ausente</code>, <code>guiche_alterado</code> ou <code>reset</code>, sempre com o painel atualizado junto. A linha <code>: ping</code> a cada 25 s é só para a conexão não ser derrubada por inatividade.</p>
''')
add(nocodigo('Servidor: <code>api/src/eventos.js</code> (<code>criarBarramento</code>: conectar, emitir, ping). Cliente: <code>web/src/api.js</code> (<code>conectarEventos</code> com <code>EventSource</code> e o polling de reserva).'))
add('''
<h3>5.5 O front: SPA, rota por hash, React, Vite</h3>
<div class="termo" style="--c:#7c3aed"><h4>SPA (single page application)</h4><p>Uma única página HTML que troca o conteúdo por JavaScript. O FilaZero é uma SPA com seis "telas".</p></div>
<div class="termo" style="--c:#7c3aed"><h4>Rota por hash</h4><p>A parte da URL depois do <code>#</code> (<code>#/guiche/g1</code>) escolhe a tela. O navegador não recarrega a página ao mudar o hash, e o servidor nem fica sabendo; por isso funciona em qualquer hospedagem estática. Fizemos à mão em <code>rota.js</code>, sem biblioteca: é só ouvir o evento <code>hashchange</code>.</p></div>
<div class="termo" style="--c:#7c3aed"><h4>React: componente, estado, hook</h4><p>Um <b>componente</b> é uma função que devolve HTML (<code>Painel()</code>, <code>Guiche({ id })</code>). <b>Estado</b> é um dado que, quando muda, faz o componente desenhar de novo (<code>useState</code>). <b>Hook</b> é uma função que começa com <code>use</code> e dá superpoderes ao componente: <code>useEffect</code> roda algo quando a tela monta (abrir o SSE) e <code>useEstadoAoVivo()</code> é um hook nosso que entrega painel, guichês e serviços sempre atualizados.</p></div>
<div class="termo" style="--c:#7c3aed"><h4>Vite</h4><p>A ferramenta que roda o front em desenvolvimento (<code>npm run dev</code>, porta 5200) e gera os arquivos finais (<code>npm run build</code> → pasta <code>dist/</code>).</p></div>
<div class="termo" style="--c:#7c3aed"><h4>Node e Express</h4><p>Node roda JavaScript fora do navegador. Express é a biblioteca que transforma "quando chegar POST em /api/senhas, rode esta função" em três linhas.</p></div>
<h3>5.6 As coisas de navegador que a demo usa</h3>
<div class="termo" style="--c:#ea580c"><h4>Web Speech API</h4><p><code>speechSynthesis.speak(...)</code> faz o navegador falar. Só funciona depois de um clique do usuário na página (política dos navegadores contra som automático). Por isso o painel tem o botão <b>"Ativar som"</b>. A voz soletra o código: "C P, zero zero sete" (senão ela lê "cêpê-sete").</p></div>
<div class="termo" style="--c:#ea580c"><h4>QR code</h4><p>A tela inicial gera um QR (pacote <code>qrcode</code>) com a URL <code>…/#/celular</code>. O celular lê, abre a tela e tira a senha.</p></div>
<div class="termo" style="--c:#ea580c"><h4>localStorage</h4><p>Memória do navegador que sobrevive a recarregar a página. O celular guarda o id da senha (<code>filazero.senha</code>) e todo aparelho guarda o tema escolhido (<code>filazero.tema</code>).</p></div>
<div class="termo" style="--c:#ea580c"><h4>navigator.vibrate</h4><p>Vibra o celular (só Android e só em alguns navegadores). O celular vibra uma vez quando a posição chega a 2 e outra quando a senha é chamada. Se o aparelho não suporta, nada acontece (<code>?.</code>).</p></div>
''')
add(cuidado('Sem clicar em "Ativar som" o painel não fala, e não aparece erro nenhum. É o primeiro item do checklist da apresentação.'))

add('<h2 id="s6">6 Persistência: memória + arquivo JSON</h2>')
add('''
<p>Todo o estado do dia é <b>um objeto JavaScript</b> na memória da API: <code>{ dia, sequencias, servicos, senhas, guiches, chamadas, mediaServico }</code>. Cada rota mexe nele e chama <code>mudou(...)</code>, que faz duas coisas: pede para gravar e emite o evento SSE.</p>
<p>Gravar é escrever o objeto inteiro em <code>api/data/estado.json</code>. Para não gravar dez vezes em dez cliques seguidos, existe um <b>debounce</b> de 200 ms: cada pedido de gravação cancela o anterior e agenda um novo; só o último de uma rajada grava de fato.</p>
''')
add(code('''
function salvar(estado) {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => salvarAgora(estado), 200);
  temporizador.unref?.();
}
''', 'api/src/estado.js'))
add('''
<p>Na subida, <code>carregarEstado</code> lê o arquivo. Três situações: arquivo não existe ou está corrompido → dia novo; o <code>dia</code> gravado é diferente de hoje → dia novo, mas <b>as médias aprendidas ficam</b>; mesmo dia → continua de onde parou (senhas, guichês abertos, histórico). O botão "Zerar o dia" do gestor (<code>POST /api/reset</code>) zera tudo, inclusive as médias, e fecha os guichês.</p>
<h3>6.1 Por que não um banco de dados</h3>
<p>Porque o escopo é um estabelecimento, um dia, poucas centenas de senhas. Um objeto na memória resolve, e o arquivo JSON dá a sobrevivência a uma queda do servidor. Sem banco, o sistema roda em qualquer máquina só com o Node instalado, sem instalar nem configurar nada. A limitação é clara e está no documento: dois estabelecimentos ou histórico de meses pedem um banco.</p>
''')
add(perguntarem('E se o servidor cair no meio do dia?', 'Ao subir de novo ele lê o estado.json e continua: as senhas aguardando, os guichês abertos e o histórico voltam. No máximo se perde a última alteração dos 200 ms anteriores à queda.'))
add(perguntarem('E à meia-noite?', 'A troca de dia só é verificada na subida do servidor. Um servidor que fica ligado atravessando a meia-noite não zera sozinho; isso está listado como limitação. O gestor pode usar "Zerar o dia".'))

add('<h2 id="s7">7 Testes</h2>')
add('''
<p>São <b>25 testes automatizados</b>, rodando com <code>npm test</code> em 0,6 s, sem instalar biblioteca de teste: usamos o <code>node:test</code> e o <code>node:assert</code> que já vêm no Node 20. Dois arquivos:</p>
<ul>
<li><code>test/fila.test.js</code> (11 testes): as <b>regras puras</b>. Chama <code>escolherProxima</code>, <code>atualizarMedia</code> etc. direto, sem servidor.</li>
<li><code>test/api.test.js</code> (14 testes): as <b>rotas de verdade</b>. Sobe o Express numa porta efêmera e bate nele com <code>fetch</code>.</li>
</ul>
<h3>7.1 O truque do relógio injetado</h3>
<p>Para testar "normal com 20 minutos passa na frente", ninguém espera 20 minutos. A função que diz "que horas são" é passada de fora (<code>criarApp({ estado, agora })</code>). No teste, <code>agora</code> é um relógio de mentira que a gente avança:</p>
''')
add(code('''
// Relógio de mentira: os testes avançam o tempo em vez de esperar.
function criarRelogio(inicio = '2026-11-30T09:00:00') {
  let t = new Date(inicio).getTime();
  return { agora: () => new Date(t),
           avancar: (min) => { t += min * 60000; } };
}
''', 'api/test/api.test.js'))
add(code('''
await abrir('g1');
await senha('caixa', 'normal');
relogio.avancar(5);
await senha('caixa', 'prioritaria');
const r = await acao('g1', 'chamar');
assert.equal(r.corpo.senha.codigo, 'CP-001');
''', 'trecho do teste "prioritária recém-chegada passa na frente"'))
add('''
<p><b>Porta efêmera</b>: <code>app.listen(0)</code> pede ao sistema qualquer porta livre, então os testes não brigam com a API que pode estar rodando na 3200. <b>mkdtemp</b>: o teste de persistência grava num diretório temporário criado na hora e apagado no fim, sem tocar no <code>data/estado.json</code> real.</p>
<h3>7.2 O que cada grupo garante</h3>
''')
add(tabela(['Grupo', 'Testes', 'Garante que'], [
    ['numeração e validação', '3', 'CN-001, CN-002, CP-001, AN-001; 404 para serviço inexistente, 400 para tipo inválido'],
    ['prioridade com envelhecimento', '8', 'prioritária nova passa de normal com 5 min; normal com 20 passa de prioritária com 4; empate pela mais antiga; só serviços do guichê'],
    ['quem pode chamar', '4', 'fila vazia 409; guichê fechado/ocupado 409; abrir sem nome 400'],
    ['ciclo do guichê', '4', 'chamar→iniciar→finalizar libera o guichê e a média vai de 5 para 6,5; rechamar 3× ok e 4ª 409; ausente libera'],
    ['posição e previsão', '2', 'posição conta quem tem pontuação maior; previsão cai pela metade com o 2º guichê'],
    ['persistência e reset', '2', 'arquivo volta ao recarregar; dia diferente zera senhas e mantém médias; reset zera tudo; arquivo corrompido não derruba'],
    ['relatório e alertas', '1', 'emitidas = finalizadas + ausentes + aguardando + no guichê; alerta acima de 20 min'],
    ['SSE', '1', 'ao conectar recebe estado; ao criar senha recebe senha_criada'],
], '#059669', num_cols=(1,)))
add('''
<h3>7.3 O bug que os testes acharam</h3>
<p>No teste da previsão, duas senhas criadas no mesmo milissegundo tinham o mesmo <code>criadaEm</code> e a mesma pontuação. A posição de cada uma saía errada (as duas achavam que estavam na frente). A correção foi desempatar pela <b>ordem de emissão</b> no vetor de senhas:</p>
''')
add(code('''
const chegouAntes = (outra, ordem) =>
  outra.criadaEm < senha.criadaEm ||
  (outra.criadaEm === senha.criadaEm && ordem < minhaOrdem);
''', 'api/src/fila.js, dentro de calcularPosicaoEPrevisao'))
add(falar('"Os testes acharam um bug que a gente nunca veria clicando: duas senhas no mesmo milissegundo. Na vida real isso não acontece, mas no teste, que cria senhas em sequência, acontece sempre."'))
add(perguntarem('Qual a diferença de testar a regra pura e testar a rota?', 'A regra pura (fila.test.js) testa a matemática: dado um vetor de senhas e uma hora, qual sai. A rota (api.test.js) testa o caminho inteiro: JSON de entrada, validação, estado, código HTTP e evento SSE. Os dois juntos dão confiança de que a conta está certa e de que ela é chamada do jeito certo.'))

add('<h2 id="s8">8 A simulação</h2>')
add('''
<p>Testes dizem que o código faz o que mandamos. Não dizem se a <b>regra é boa</b>. Para isso escrevemos <code>api/scripts/simular.js</code>: gera uma manhã de chegadas com números aleatórios de semente fixa (o resultado é sempre o mesmo) e passa <b>a mesma manhã</b> por quatro regras de chamada, com 3 guichês e atendimentos de 3 a 7 minutos. A regra do FilaZero usa a função <code>calcularPontuacao</code> de verdade, importada de <code>fila.js</code>.</p>
<p>As quatro regras: ordem de chegada (FIFO); prioritária sempre primeiro; alternância de duas prioritárias para uma normal; envelhecimento. Dois cenários:</p>
<h3>Cenário A: dia normal (104 senhas em 3 h, 35 prioritárias)</h3>
''')
add(tabela(['Regra', 'Espera média normal', 'Espera média prior.', 'Pior espera normal', 'Pior espera prior.'], [
    ['FIFO', '3,3', '3,3', '11,8', '10,4'],
    ['Prioritária primeiro', '4,0', '1,5', '15,9', '5,8'],
    ['Alternância 2:1', '3,9', '2,1', '13,7', '8,8'],
    ['<b>Envelhecimento</b>', '<b>4,0</b>', '<b>1,5</b>', '<b>15,9</b>', '<b>5,8</b>'],
], '#1d4ed8', num_cols=(1, 2, 3, 4)))
add('<h3>Cenário B: dia pesado (123 senhas em 3 h, 64 prioritárias; 3 guichês não dão conta)</h3>')
add(tabela(['Regra', 'Espera média normal', 'Espera média prior.', 'Pior espera normal', 'Normais &gt; 20 min'], [
    ['FIFO', '9,5', '10,6', '25,1', '7%'],
    ['Prioritária primeiro', '18,3', '2,0', '<span class="no">42,2</span>', '53%'],
    ['Alternância 2:1', '16,0', '4,5', '<span class="no">42,7</span>', '44%'],
    ['<b>Envelhecimento</b>', '<b>15,1</b>', '<b>4,9</b>', '<span class="ok">30,0</span>', '47%'],
], '#dc2626', num_cols=(1, 2, 3, 4)))
add('''
<h3>8.1 A leitura honesta</h3>
<ul>
<li><b>Em dia normal a regra quase não importa.</b> Ninguém espera 15 min, então o bônus decide sozinho e o envelhecimento se comporta igual a "prioritária primeiro" (as linhas são idênticas).</li>
<li><b>Em dia pesado a regra só redistribui.</b> A espera média geral fica entre 9,8 e 10,1 min em todas: o trabalho total é o mesmo. O que muda é quem paga.</li>
<li><b>Prioridade absoluta</b> dá 2 min para a prioritária, mas deixa uma normal 42 min na cadeira e 53% das normais acima de 20 min.</li>
<li><b>Envelhecimento</b> mantém a prioritária em ~5 min (parecido com a alternância 2:1) e corta a pior espera normal de 42 para 30 min.</li>
<li><b>Onde ele não ganha:</b> a prioritária espera mais do que na regra absoluta (4,9 contra 2,0) e a fração de normais acima de 20 min (47%) fica entre a alternância (44%) e a absoluta (53%). O FIFO tem o menor "pior caso", mas não cumpre a lei.</li>
<li><b>Nenhuma regra resolve sobrecarga.</b> Se chega mais gente do que 3 guichês atendem, a fila cresce em qualquer regra. É para isso que existe o alerta do gestor: a resposta certa é abrir guichê, não trocar a regra.</li>
</ul>
''')
add(falar('"A simulação nos surpreendeu. Esperávamos que o envelhecimento ganhasse em tudo. Ele segura a pior espera da fila comum e cobra pouco das prioritárias, mas num dia pesado nenhuma regra salva o lugar de abrir outro guichê."'))
add(cmd('cd api && node scripts/simular.js'))
add('</section>')

# ============================================================== PARTE 2
add(parte(2, 'p2', 'Como fizemos o trabalho', 'As cinco etapas pedidas, as decisões e os motivos, e como os documentos saíram.', 'p2'))
add('<h2 id="s9">9 As cinco etapas e as decisões</h2>')
add('<p>O professor pediu para não começar programando. A sequência foi: entender o problema → modelar → projetar o algoritmo → implementar e testar → fechar e apresentar. Cada etapa virou um documento:</p>')
add(tabela(['#', 'Entrega', 'Peso', 'Págs', 'O que tem'], [
    ['1', 'Definição do problema', '10%', '16', 'contexto, lei, objetivos, quadros de entradas e saídas, escopo, critérios de sucesso'],
    ['2', 'Modelagem da solução', '20%', '21', 'decomposição em módulos, dados e tipos, regras com exemplos numéricos, estados, casos de erro, 3 diagramas'],
    ['3', 'Projeto do algoritmo', '20%', '21', '6 pseudocódigos em Portugol (VisuAlg), 4 fluxogramas ISO 5807, teste de mesa, plano de testes'],
    ['4', 'Implementação e testes', '25%', '27', 'do pseudocódigo ao código, rotas, 20 cenários de teste, 25/25, sessão curl, problemas corrigidos'],
    ['5', 'Solução final', '25%', '28', 'telas, roteiro de demo, algoritmo para leigo e programador, simulação, limitações, melhorias'],
    ['5', 'Slides', '—', '13', 'apresentação com notas do apresentador em cada slide'],
], '#7c3aed', num_cols=(2, 3)))
add('''
<h3>9.1 As decisões e os motivos</h3>
''')
add(tabela(['Decisão', 'Por quê'], [
    ['API em Node/Express + front em React/Vite', 'duas peças separadas que o enunciado pedia (front e API); JavaScript dos dois lados; roda em qualquer máquina com Node'],
    ['Estado em memória + arquivo JSON', 'escopo de um dia e um estabelecimento; zero instalação; limitação declarada'],
    ['Bônus de 15 min (envelhecimento)', 'cumpre a lei sem travar a fila comum; é um parâmetro, não um número fixo no código'],
    ['SSE em vez de WebSocket', 'só o servidor precisa falar; o navegador reconecta sozinho; é HTTP puro'],
    ['Regras puras num módulo sem Express', 'testar sem subir servidor; relógio injetável'],
    ['Dez temas em CSS', 'o mesmo sistema serve clínica, banco, lotérica; muda só variável CSS'],
    ['Repositório público', 'o professor abre o código; o deploy gratuito lê de lá'],
], '#7c3aed'))
add('''
<h3>9.2 A especificação como fonte única</h3>
<p>Antes de qualquer código escrevemos <code>docs/ESPECIFICACAO.md</code>: entidades, regras com fórmulas, rotas, telas, constantes e os 11 cenários de teste. Código, documentos e telas foram feitos a partir dela. Quando algo mudou (por exemplo, o painel separar "atual" de "histórico"), a mudança foi registrada na entrega 4 como decisão de implementação.</p>
<h3>9.3 Estrutura de pastas</h3>
''')
add(code('''
A3-FilaZero/
  api/            servidor Express
    src/          config, fila, app, eventos, estado, relatorio, servidor
    test/         fila.test.js, api.test.js
    scripts/      simular.js
    data/         estado.json (gerado; fora do git)
  web/            React + Vite
    src/          api.js, rota.js, voz.js, temas.js, util.js
    src/telas/    Inicio, Totem, Celular, Painel, Guiche, Gestor
    src/componentes/  Cabecalho, SeletorTema, CartaoSenha, Botao
  docs/           especificação, estilo, fluxogramas, capturas,
                  geradores dos documentos e dos slides, este guia
  entrega/        os 5 documentos (docx+pdf), slides, LEIA-ME
  render.yaml, .github/workflows/pages.yml   (hospedagem gratuita)
''', 'árvore do projeto'))
add('''
<h3>9.4 Como os documentos saíram</h3>
<p>Nenhum documento foi escrito no Word. Cada entrega é um script Node (<code>docs/gerar_entregas.js</code> + <code>docs/entregas/e1.js … e5.js</code>) que monta o DOCX no padrão ABNT (capa, folha de rosto, sumário com números de página certos em duas passadas, quadros, tabelas, figuras) e converte em PDF com o LibreOffice. Os fluxogramas são texto Graphviz (<code>docs/fluxogramas/*.dot</code>) renderizados em PNG com a simbologia ISO 5807 (terminal, entrada/saída, processo, decisão). Os slides saem de <code>docs/gerar_slides.js</code> com a biblioteca pptxgenjs. Vantagem: mudou um número, roda o script e tudo é regerado coerente.</p>
<p>O texto segue um guia de estilo próprio (<code>docs/ESTILO.md</code>): frases curtas, números concretos no lugar de adjetivos, decisões na primeira pessoa do plural, limitações ditas de forma direta, nada de "é importante ressaltar".</p>
''')
add(perguntarem('Como dividiram o trabalho?', 'Pedro ficou com a especificação, a API e os testes; Israel com o front, as telas e as entregas de documento. As decisões de regra (bônus, média móvel, SSE) foram tomadas em conjunto, discutindo em cima do teste de mesa. Ajuste essa resposta para o que foi combinado entre vocês.'))
add('</section>')

# ============================================================== PARTE 3
add(parte(3, 'p3', 'O código, arquivo por arquivo', 'Para cada arquivo: o que faz, um trecho real e o que responder se perguntarem.', 'p3'))
add('<h2 id="s10">10 A API (pasta api/src)</h2>')
add(fig('modulos.png', 'Módulos do sistema (figura da entrega 2).', '105mm'))

add('<h3>10.1 config.js: as constantes</h3><p>Tudo o que é "número de decisão" está aqui, para ser achado e trocado num lugar só.</p>')
add(code('''
// Render e outras hospedagens definem PORT; localmente fica 3200.
export const PORTA = Number(process.env.PORT || process.env.PORTA) || 3200;
export const BONUS_PRIORIDADE_MIN = 15;   // prioritária "chegou 15 min antes"
export const LIMITE_ESPERA_MIN = 20;      // acima disso o gestor recebe alerta
export const ALFA = 0.3;                  // peso do atendimento mais recente
export const MAX_CHAMADAS = 3;
export const SERVICOS_PADRAO = [
  { id: 'caixa', nome: 'Caixa', letra: 'C', tempoMedioMin: 5 },
  { id: 'atendimento', nome: 'Atendimento', letra: 'A', tempoMedioMin: 8 },
  { id: 'informacoes', nome: 'Informações', letra: 'I', tempoMedioMin: 3 },
];
''', 'api/src/config.js (resumido)'))
add('<p>Os guichês padrão: g1 e g2 atendem Caixa; g3 atende Atendimento e Informações; g4 atende tudo.</p>')
add(perguntarem('Como mudo o bônus?', 'Troco o 15 em config.js e reinicio a API. Nada mais depende do número.'))

add('<h3>10.2 fila.js: as regras puras</h3><p>Não importa Express nem arquivo. Recebe senhas, guichê e uma data; devolve decisões. É o arquivo que o teste de mesa descreve.</p>')
add(code('''
// Maior pontuação primeiro; no empate, quem chegou antes.
export function ordenarFila(senhas, agora) {
  return senhas
    .map((senha) => ({ senha, pontuacao: calcularPontuacao(senha, agora) }))
    .sort((a, b) => b.pontuacao - a.pontuacao
                 || a.senha.criadaEm.localeCompare(b.senha.criadaEm));
}

export function candidatasDoGuiche(senhas, guiche) {
  return senhas.filter((s) => s.status === 'aguardando'
                           && guiche.servicos.includes(s.servicoId));
}

export function escolherProxima(senhas, guiche, agora) {
  const fila = ordenarFila(candidatasDoGuiche(senhas, guiche), agora);
  return fila.length ? fila[0].senha : null;
}
''', 'api/src/fila.js'))
add('''
<p>Leia de baixo para cima: <code>escolherProxima</code> filtra as candidatas (aguardando e de um serviço que o guichê atende), ordena por pontuação e pega a primeira. O <code>||</code> no <code>sort</code> é o desempate: se a diferença de pontuação é 0, compara o horário de criação.</p>
<p>O pseudocódigo da entrega 3 faz uma varredura guardando "a melhor até agora"; aqui ordenamos a lista, porque a rota <code>/fila</code> precisa da lista inteira ordenada para mostrar no guichê. Mesmo resultado, O(n log n) em vez de O(n); com dezenas de senhas é indiferente.</p>
''')
add(code('''
export function proximoCodigo(estado, servico, tipo) {
  const chave = `${servico.id}:${tipo}`;
  const n = (estado.sequencias[chave] ?? 0) + 1;
  estado.sequencias[chave] = n;
  const letraTipo = tipo === 'prioritaria' ? 'P' : 'N';
  return `${servico.letra}${letraTipo}-${String(n).padStart(3, '0')}`;
}
''', 'api/src/fila.js'))
add('<p>Uma sequência por serviço+tipo (<code>"caixa:normal"</code>, <code>"caixa:prioritaria"</code>), então CN e CP contam separados: CN-001, CN-002, CP-001.</p>')
add(perguntarem('Qual a complexidade de chamar a próxima?', 'Filtrar é O(n) e ordenar é O(n log n) no número de senhas aguardando. Com algumas dezenas é instantâneo. Um heap daria O(log n) por chamada, mas a pontuação muda com o tempo, então o heap teria que ser refeito de qualquer forma.'))

add('<h3>10.3 app.js: as rotas</h3><p>É o único arquivo que conhece o Express. Cria o app com estado e relógio injetáveis, define as rotas e, a cada mudança, grava e emite o evento.</p>')
add(code('''
export function criarApp({ estado, agora = () => new Date(),
                           aoSalvar = () => {} }) {
  const app = express();
  const barramento = criarBarramento();
  app.use(cors());
  app.use(express.json());
  ...
  function mudou(evento, dados) {
    aoSalvar(estado);
    barramento.emitir(evento, { ...dados, painel: visaoPainel() });
  }
''', 'api/src/app.js'))
add('<p>As sete ações de guichê têm a mesma forma, então existe um ajudante <code>acaoDeGuiche(rota, executar)</code>: acha o guichê (404 se não existe), roda a função e traduz <code>{ erro: [409, "fila vazia"] }</code> em resposta HTTP. A rota de chamar fica assim:</p>')
add(code('''
acaoDeGuiche('chamar', (guiche) => {
  if (guiche.status === 'fechado')
    return { erro: [409, 'guichê fechado; abra antes de chamar'] };
  if (guiche.status !== 'livre')
    return { erro: [409, 'o guichê já está com uma senha; ...'] };
  const senha = escolherProxima(estado.senhas, guiche, agora());
  if (!senha) return { erro: [409, 'fila vazia'] };

  senha.status = 'chamada';
  senha.chamadaEm = agora().toISOString();
  senha.guicheId = guiche.id;
  senha.chamadas = 1;
  guiche.status = 'chamando';
  guiche.senhaAtualId = senha.id;
  registrarChamada(senha, guiche);
  mudou('senha_chamada', { senha: visaoSenha(senha),
                           guiche: visaoGuiche(guiche) });
  return { corpo: { guiche: visaoGuiche(guiche),
                    senha: visaoSenha(senha) } };
});
''', 'api/src/app.js'))
add(tabela(['Método', 'Rota', 'Faz'], [
    ['GET', '/api/saude', 'ok, versão, dia'], ['GET', '/api/servicos', 'serviços com aguardando, média e guichês abertos'],
    ['GET', '/api/guiches', 'guichês com a senha atual'], ['POST', '/api/guiches/:id/abrir', 'abre com { atendente }'],
    ['POST', '/api/guiches/:id/chamar | rechamar | iniciar | finalizar | ausente | fechar', 'as ações do ciclo'],
    ['GET', '/api/guiches/:id/fila', 'quem esse guichê pode chamar, já ordenado, com pontuação'],
    ['POST', '/api/senhas', 'cria { servicoId, tipo, origem } → 201 com posição e previsão'],
    ['GET', '/api/senhas/:id', 'a senha com posição, previsão, guichê'], ['GET', '/api/painel', 'chamada atual, histórico, aguardando por serviço'],
    ['GET', '/api/relatorio', 'totais, por serviço, por guichê, por tipo, alertas'], ['GET', '/api/eventos', 'SSE'],
    ['POST', '/api/reset', 'zera o dia'],
], '#059669'))
add(perguntarem('Por que o relógio é injetado?', 'Para o teste controlar o tempo. Em produção <code>agora</code> é <code>() => new Date()</code>; no teste é um relógio de mentira que avança 20 minutos numa linha.'))

add('<h3>10.4 eventos.js: o SSE</h3>')
add(code('''
function conectar(req, res, estadoInicial) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });
  res.write(`event: estado\\ndata: ${JSON.stringify(estadoInicial)}\\n\\n`);
  clientes.add(res);
  req.on('close', () => clientes.delete(res));
}
function emitir(nome, dados) {
  const mensagem = `event: ${nome}\\ndata: ${JSON.stringify(dados)}\\n\\n`;
  for (const res of clientes) res.write(mensagem);
}
''', 'api/src/eventos.js'))
add('<p>Um <code>Set</code> de conexões abertas. Conectar = responder 200 com o tipo <code>text/event-stream</code> e nunca fechar a resposta. Emitir = escrever a mesma mensagem em todas. Quando o navegador fecha a aba, o evento <code>close</code> tira a conexão do conjunto. O ping de 25 s mantém a conexão viva.</p>')

add('<h3>10.5 estado.js, relatorio.js e servidor.js</h3>')
add('''
<p><b>estado.js</b>: <code>criarEstadoInicial(dia)</code> monta o objeto do dia com os serviços e guichês padrão; <code>carregarEstado(arquivo)</code> lê o JSON e decide entre continuar, virar o dia ou começar limpo; <code>resetarEstado</code>; <code>criarPersistencia(arquivo)</code> devolve o <code>salvar</code> com debounce (seção 6).</p>
<p><b>relatorio.js</b>: as contas do gestor. Espera média = média de (chamadaEm − criadaEm) das chamadas; atendimento médio = média de (fimEm − inicioEm) das finalizadas; e o alerta:</p>
''')
add(code('''
const alertas = porServico
  .filter((p) => p.maiorEsperaAtualMin > LIMITE_ESPERA_MIN)
  .map((p) => ({ servicoId: p.servicoId, servicoNome: p.nome,
                 esperandoHa: p.maiorEsperaAtualMin,
                 sugestao: `Abra outro guichê para ${p.nome}` }));
''', 'api/src/relatorio.js'))
add('''
<p><b>servidor.js</b>: 20 linhas. Carrega o estado do arquivo, cria a persistência, cria o app com <code>aoSalvar: persistencia.salvar</code>, ouve na porta e, ao receber Ctrl+C (SIGINT), grava o estado na hora antes de sair.</p>
''')
add(perguntarem('Por que o relatório conta "chamada" como em atendimento?', 'Para a identidade fechar sempre: emitidas = finalizadas + ausentes + aguardando + no guichê. Uma senha chamada já saiu da fila e ainda não terminou; ela está no guichê.'))

add('<h2 id="s11">11 O front (pasta web/src)</h2>')
add('<h3>11.1 api.js: falar com a API e ouvir o SSE</h3>')
add(code('''
// Sem variável de ambiente, a API é procurada no mesmo endereço
// do front, porta 3200. É isso que faz o celular na mesma rede
// Wi-Fi achar a API pelo IP do notebook.
export const BASE = import.meta.env.VITE_API_URL
  || `http://${location.hostname}:3200`;
''', 'web/src/api.js'))
add('<p>Essa linha é a que importa para rodar no celular e para o deploy: local, o front em <code>192.168.15.22:5200</code> procura a API em <code>192.168.15.22:3200</code>; na internet, <code>VITE_API_URL</code> aponta para o Render.</p>')
add(code('''
export function conectarEventos({ aoConectar, aoEvento, aoPerderConexao }) {
  let polling = null;
  const fonte = new EventSource(`${BASE}/api/eventos`);
  fonte.addEventListener('estado', (ev) => {
    pararPolling();
    aoConectar?.(JSON.parse(ev.data));
  });
  for (const nome of EVENTOS) {
    fonte.addEventListener(nome, (ev) => aoEvento?.(nome, JSON.parse(ev.data)));
  }
  fonte.onerror = () => {
    if (polling) return;
    aoPerderConexao?.();
    polling = setInterval(() => aoPerderConexao?.(), 5000);
  };
  return () => { pararPolling(); fonte.close(); };
}
''', 'web/src/api.js'))
add('<p><code>EventSource</code> é o objeto do navegador que fala SSE e <b>reconecta sozinho</b>. Enquanto está caído, <code>onerror</code> liga o polling de 5 s; quando o evento <code>estado</code> chega de novo, o polling é desligado. O hook <code>useEstadoAoVivo()</code> embrulha isso e entrega <code>{ painel, guiches, servicos, conectado, ultimoEvento }</code> para qualquer tela.</p>')
add('<h3>11.2 rota.js: a tela pelo hash</h3>')
add(code('''
function lerHash() {
  const caminho = location.hash.replace(/^#/, '') || '/';
  const partes = caminho.split('/').filter(Boolean);
  return { caminho, tela: partes[0] || 'inicio', parametro: partes[1] || null };
}
export function useRotaHash() {
  const [rota, setRota] = useState(lerHash);
  useEffect(() => {
    const aoMudar = () => setRota(lerHash());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}
''', 'web/src/rota.js'))
add('<p><code>#/guiche/g1</code> vira <code>{ tela: "guiche", parametro: "g1" }</code>. O <code>App.jsx</code> escolhe o componente pela <code>tela</code>.</p>')
add('<h3>11.3 voz.js: bipe e soletrar</h3>')
add(code('''
// "CP-007" vira "C P, zero zero sete" para a voz não ler como palavra.
function soletrar(codigo) {
  const [letras = '', numero = ''] = codigo.split('-');
  const l = letras.split('').join(' ');
  const n = numero.split('').map((d) => DIGITOS[Number(d)] ?? d).join(' ');
  return `${l}, ${n}`;
}
export function falarChamada(codigo, guicheNome) {
  if (!somLigado || !window.speechSynthesis) return;
  bipe();
  setTimeout(() => {
    const fala = new SpeechSynthesisUtterance(
      `Senha ${soletrar(codigo)}, ${guicheNome}`);
    fala.lang = 'pt-BR';
    ...
    speechSynthesis.speak(fala);
  }, 250);
}
''', 'web/src/voz.js'))
add('<p>O bipe é um oscilador de 880 Hz por 150 ms (WebAudio), tocado 250 ms antes da fala para chamar atenção. <code>ativarSom()</code> cria o <code>AudioContext</code> dentro do clique do botão, que é o que o navegador exige.</p>')
add('<h3>11.4 As seis telas</h3>')
add(tabela(['Tela (rota)', 'Lê', 'Escreve', 'Detalhe'], [
    ['Início (#/)', 'nada', 'nada', 'atalhos e o QR code com a URL de #/celular'],
    ['Totem (#/totem)', 'serviços', 'POST /senhas (origem totem)', '3 passos: serviço → tipo → senha gigante por 6 s'],
    ['Celular (#/celular)', 'GET /senhas/:id + SSE', 'POST /senhas (origem celular)', 'guarda o id em localStorage; vibra em posição ≤ 2 e na chamada; ?senha=id abre direto'],
    ['Painel (#/painel)', 'painel + SSE', 'nada', 'pisca e fala em senha_chamada; botão Ativar som'],
    ['Guichê (#/guiche/g1)', 'guichês + /fila + SSE', 'as ações POST', 'botões conforme o estado; cronômetro; fila com pontuação; recarrega a fila a cada 30 s porque a pontuação envelhece sem evento'],
    ['Gestor (#/gestor)', '/relatorio a cada 10 s + SSE', 'abrir/fechar, reset', 'alertas no topo; "Zerar o dia" em duas etapas'],
], '#059669'))
add('''
<h3>11.5 Temas</h3>
<p>Dez temas são dez blocos de variáveis CSS (<code>--bg</code>, <code>--fg</code>, <code>--accent</code>, <code>--display</code>, <code>--radius</code>…) em <code>temas.css</code>, ligados por <code>html[data-tema="banco"]</code>. Trocar tema é trocar um atributo; nenhum componente sabe que tema está ativo. A escolha fica em <code>localStorage</code> e <code>?tema=led</code> na URL força um tema (serve para a demo e para as capturas).</p>
''')
add(falar('"Os temas são só CSS: dez conjuntos de variáveis. O código das telas é um só. É assim que o mesmo sistema vira clínica, banco ou lotérica."'))

add('<h2 id="s12">12 Conceito → onde está no código</h2>')
add('<table class="t mapa" style="--th:#16324f"><tr><th>Conceito</th><th>Arquivo e função</th></tr>' + ''.join(
    f'<tr><td>{c}</td><td><b>{a}</b></td></tr>' for c, a in [
        ('pontuação com envelhecimento', 'api/src/fila.js → calcularPontuacao'),
        ('escolha da próxima (sem inanição)', 'api/src/fila.js → ordenarFila, escolherProxima'),
        ('bônus de 15 min, limite de 20, α = 0,3', 'api/src/config.js'),
        ('posição e previsão de espera', 'api/src/fila.js → calcularPosicaoEPrevisao'),
        ('média móvel exponencial', 'api/src/fila.js → atualizarMedia; usada em app.js (finalizar)'),
        ('numeração CN-001 / CP-001', 'api/src/fila.js → proximoCodigo'),
        ('ciclo de estados e erros 409', 'api/src/app.js → acaoDeGuiche(...)'),
        ('tempo real (SSE) no servidor', 'api/src/eventos.js → criarBarramento'),
        ('tempo real no navegador + polling de reserva', 'web/src/api.js → conectarEventos, useEstadoAoVivo'),
        ('persistência, debounce, virada de dia', 'api/src/estado.js → criarPersistencia, carregarEstado'),
        ('relatório e alerta do gestor', 'api/src/relatorio.js → montarRelatorio'),
        ('validação de entrada (400/404)', 'api/src/app.js → POST /api/senhas, abrir'),
        ('teste de mesa automatizado (20 > 19)', 'api/test/fila.test.js e api.test.js'),
        ('relógio injetado', 'api/test/api.test.js → criarRelogio; app.js → criarApp({ agora })'),
        ('voz e bipe', 'web/src/voz.js → falarChamada, soletrar'),
        ('rotas por hash', 'web/src/rota.js → useRotaHash'),
        ('temas', 'web/src/temas.js, temas.css, index.html (?tema=)'),
        ('QR code', 'web/src/telas/Inicio.jsx (pacote qrcode)'),
        ('simulação das quatro regras', 'api/scripts/simular.js'),
    ]) + '</table>')
add('</section>')

# ============================================================== PARTE 4
add(parte(4, 'p4', 'Como rodar e como subir', 'No notebook, no celular da mesma rede e na internet de graça.', 'p4'))
add('<h2 id="s13">13 Rodar no notebook e no celular</h2>')
add('<p>Precisa do Node 20 ou mais novo. Dois terminais:</p>')
add(cmd('cd ~/Downloads/A3-FilaZero/api && npm install && npm start'))
add(cmd('cd ~/Downloads/A3-FilaZero/web && npm install && npm run dev -- --host'))
add('''
<p>A API responde em <code>http://localhost:3200/api/saude</code> e o front em <code>http://localhost:5200</code>. O <code>--host</code> faz o Vite aceitar conexões de outros aparelhos da rede. Para saber o IP do notebook:</p>
''')
add(cmd('hostname -I'))
add('''
<p>O celular precisa estar <b>no mesmo Wi-Fi</b> e abrir <code>http://&lt;IP&gt;:5200</code> (ou ler o QR da tela inicial, que já traz esse endereço; abra o sistema no notebook pelo IP, não por localhost, para o QR sair com o IP). O front no celular procura a API no mesmo IP, porta 3200. Testes e simulação:</p>
''')
add(cmd('cd api && npm test            # 25 testes\ncd api && node scripts/simular.js'))
add(box('amarelo', 'Plano B: o Wi-Fi da faculdade isola os aparelhos', '<p>Muitas redes de universidade bloqueiam um aparelho de enxergar o outro ("isolamento de cliente"). Aí o celular não acha o notebook. Solução: ligue o <b>roteador/hotspot do seu celular</b> e conecte o notebook nele. O celular que cria a rede enxerga todo mundo. Rode <code>hostname -I</code> de novo (o IP muda) e recarregue a tela inicial para o QR atualizar. Teste isso em casa antes.</p>'))
add(box('amarelo', 'Plano C: sem celular', '<p>Abra <code>#/celular</code> numa janela separada do próprio notebook (ou no modo de dispositivo móvel do Chrome, F12 → ícone de celular). Perde a vibração, mas mostra tudo o mais. Plano D: as capturas de tela em <code>docs/capturas/</code>.</p>'))
add(cuidado('Para derrubar os servidores: <code>Ctrl+C</code> em cada terminal (a API grava o estado antes de sair). Se ficarem rodando de uma sessão anterior: <code>pkill -f "node src/servidor.js"; pkill -f vite</code>.'))

add('<h2 id="s14">14 Subir na internet de graça</h2>')
add('''
<p>Por que subir: com o sistema na internet, o celular acessa por 4G e o problema do Wi-Fi some. E dá para mostrar para quem não está na sala. O repositório já vem preparado com dois arquivos: <code>render.yaml</code> (API) e <code>.github/workflows/pages.yml</code> (front). Recomendação: <b>API no Render + front no GitHub Pages</b>, os dois gratuitos e os dois com login pelo GitHub, que você já tem.</p>
<h3>14.1 API no Render (plano free)</h3>
''')
add(code('''
services:
  - type: web
    name: filazero-api
    runtime: node
    rootDir: api
    plan: free
    buildCommand: npm install
    startCommand: npm start
    healthCheckPath: /api/saude
''', 'render.yaml (o "Blueprint")'))
for i, (t, p) in enumerate([
    ('Crie a conta', 'Em <b>render.com</b>, "Get started" → entrar com o GitHub. Autorize o acesso ao repositório <code>filazero</code>.'),
    ('New → Blueprint', 'No painel, botão <b>New</b> → <b>Blueprint</b>. Escolha o repositório <code>PedroAugustokkkk/filazero</code>. Ele lê o <code>render.yaml</code> e mostra o serviço <code>filazero-api</code>. Confirme (<b>Apply</b>).'),
    ('Espere o deploy', 'Uns 2 a 4 minutos: ele roda <code>npm install</code> e <code>npm start</code>. O log aparece na tela. O Render define a porta na variável <code>PORT</code> e a API já lê essa variável (<code>config.js</code>), então não precisa configurar nada em <b>Environment</b>. Quando aparecer <i>Live</i>, abra a URL com <code>/api/saude</code> no fim.'),
    ('Copie a URL', 'Algo como <code>https://filazero-api-xxxx.onrender.com</code>. Abra <code>/api/saude</code> nela: tem que responder <code>{"ok":true,...}</code>.'),
], start=1):
    add(f'<div class="passo" style="--c:#ea580c"><span class="bol">{i}</span><h4>{t}</h4><p>{p}</p></div>')
add(cuidado('No plano gratuito o serviço <b>dorme após 15 minutos sem uso</b> e leva cerca de um minuto para acordar no primeiro pedido. Abra a URL uns 3 minutos antes de apresentar. Se quiser que nunca durma: cadastre um ping gratuito em <b>cron-job.org</b> batendo em <code>/api/saude</code> a cada 10 minutos (o mês tem 744 h e o plano dá 750 h de serviço ligado). O disco é apagado a cada deploy ou reinício: o <code>estado.json</code> zera, o que para a demo é até bom.'))
add('<h3>14.2 Front no GitHub Pages</h3>')
add(code('''
- run: npm run build
  env:
    VITE_BASE: /filazero/
    VITE_API_URL: ${{ vars.VITE_API_URL }}
- uses: actions/upload-pages-artifact@v3
  with:
    path: web/dist
''', '.github/workflows/pages.yml (trecho)'))
for i, (t, p) in enumerate([
    ('Ligue o Pages', 'No repositório: <b>Settings → Pages → Build and deployment → Source: GitHub Actions</b>.'),
    ('Diga onde está a API', '<b>Settings → Secrets and variables → Actions → aba Variables → New repository variable</b>: nome <code>VITE_API_URL</code>, valor a URL do Render (sem barra no fim).'),
    ('Rode a publicação', 'Aba <b>Actions → "Publicar front no GitHub Pages" → Run workflow</b>. Ela instala, faz o build com as duas variáveis e publica a pasta <code>dist</code>. Daí em diante todo push na <code>main</code> publica de novo.'),
    ('Abra', '<code>https://pedroaugustokkkk.github.io/filazero/</code>. A tela inicial já mostra o QR com esse endereço; o celular lê e funciona por 4G.'),
], start=1):
    add(f'<div class="passo" style="--c:#7c3aed"><span class="bol">{i}</span><h4>{t}</h4><p>{p}</p></div>')
add('''
<p>Como funciona: <code>VITE_BASE=/filazero/</code> entra em <code>vite.config.js</code> (<code>base</code>), porque no Pages o site fica numa subpasta com o nome do repositório. <code>VITE_API_URL</code> entra em <code>api.js</code> na hora do build (<code>import.meta.env</code>): o JavaScript final já sai com a URL do Render escrita nele. Por isso, se a URL do Render mudar, é preciso trocar a variável e rodar a action de novo.</p>
<h3>14.3 Domínio</h3>
''')
add(tabela(['Opção', 'Custo', 'Como', 'Vale?'], [
    ['github.io + onrender.com', 'grátis', 'já vem; nada a fazer', 'sim, para a apresentação'],
    ['is-a.dev (filazero.is-a.dev)', 'grátis', 'pull request num repositório do GitHub com um JSON; aprovação leva dias', 'só se sobrar tempo'],
    ['DuckDNS (filazero.duckdns.org)', 'grátis', 'subdomínio que aponta para um IP; serve para VPS, não para Pages', 'só com VPS'],
    ['Registro.br (.com.br)', '~R$ 40/ano', 'registra, cria um CNAME <code>www</code> → <code>pedroaugustokkkk.github.io</code> e outro <code>api</code> → o host do Render; nos dois painéis adiciona o domínio e o HTTPS sai sozinho', 'se quiser deixar bonito'],
], '#ea580c'))
add('''
<h3>14.4 A alternativa "VPS de verdade": Oracle Cloud Always Free</h3>
<p>A Oracle dá uma máquina Linux grátis para sempre (ARM, até 4 núcleos e 24 GB), mas pede cartão no cadastro e às vezes recusa a conta. Se conseguir, é um servidor normal: não dorme, o arquivo persiste e você controla tudo. O roteiro, numa Ubuntu nova:</p>
''')
add(code('''
sudo apt update && sudo apt install -y nginx git
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
git clone https://github.com/PedroAugustokkkk/filazero.git
cd filazero/api && npm install
sudo npm i -g pm2 && pm2 start src/servidor.js --name filazero-api
pm2 save && pm2 startup           # API volta sozinha ao reiniciar
cd ../web && npm install
VITE_API_URL=https://filazero.duckdns.org npm run build
sudo cp -r dist/* /var/www/html/  # nginx serve o front na raiz
''', 'no VPS (uma linha por vez)'))
add(code('''
server {
  server_name filazero.duckdns.org;
  root /var/www/html;
  location /api/ {
    proxy_pass http://127.0.0.1:3200;
    proxy_buffering off;          # obrigatório para o SSE passar
    proxy_set_header Connection '';
    proxy_http_version 1.1;
  }
}
''', '/etc/nginx/sites-available/default (trecho)'))
add('<p>Depois: DuckDNS apontando para o IP da máquina, <code>sudo certbot --nginx</code> para o HTTPS, e liberar as portas 80/443 no painel da Oracle. Com o front e a API no mesmo domínio, <code>VITE_API_URL</code> é o próprio domínio e o nginx repassa <code>/api/</code> para a porta 3200.</p>')
add(box('verde', 'Recomendação', '<p>Para hoje: Render + GitHub Pages (meia hora, sem cartão). Domínio próprio e VPS só se sobrar tempo; não mudam nada na nota.</p>'))
add('</section>')

# ============================================================== PARTE 5
add(parte(5, 'p5', 'Modelo de apresentação', 'Nove minutos, dois apresentadores, o notebook e um celular. O que dizer e o que clicar.', 'p5'))
add('<h2 id="s15">15 Roteiro, checklist e plano B</h2>')
add('<p>A regra do roteiro: <b>falar pouco, mostrar muito</b>. O professor já tem os documentos; o que ele não tem é o sistema na mão. Quem fala está marcado como P (Pedro) e I (Israel); troque à vontade.</p>')
slots = [
    ('0:00', 'P', 'Boa noite. Somos a Equipe 10, tema sistema de atendimento e senhas. Demos o nome de FilaZero porque a ideia é tirar a pessoa da fila física: a senha fica no celular e ela só volta quando estiver perto de ser chamada.', 'Slide 1 (capa) no projetor.', False),
    ('0:40', 'P', 'O problema: senha de papel, painel mudo, ninguém sabe quanto vai esperar. E a lei manda atender prioritário antes, mas "prioritário sempre primeiro" trava a fila comum em dia cheio. Quem gerencia não enxerga nada disso.', 'Slide 2.', False),
    ('1:30', 'I', 'A regra que escolhemos: cada senha tem uma pontuação, que é o tempo de espera mais 15 minutos se for prioritária. O guichê chama a maior. Prioritária passa na frente, mas uma normal com 20 minutos passa de uma prioritária com 4: vinte contra dezenove. É o envelhecimento dos escalonadores de sistema operacional, só que com gente.', 'Slide 5 (algoritmo). Apontar o 20 > 19.', False),
    ('2:30', 'I', 'Agora o sistema. Este é o painel que fica na TV da sala.', 'Abrir #/painel em tela cheia (F11). Clicar em "Ativar som".', True),
    ('2:50', 'P', 'Eu sou o atendente do guichê 1. Abro com meu nome.', 'Em outra janela, #/guiche/g1 → digitar o nome → Abrir guichê.', True),
    ('3:10', 'P', 'Chegou um cliente comum. Ele tira a senha no totem: Caixa, Normal.', '#/totem → Caixa → Normal. Mostrar a senha gigante com posição e previsão.', True),
    ('3:40', 'I', 'Chegou uma gestante. Ela não precisa do totem: lê o QR da entrada com o celular e tira uma senha prioritária. Olha: posição 1, previsão 5 minutos.', 'Celular: ler o QR da tela inicial (ou abrir o endereço) → Caixa → Prioritária → Pegar minha senha. Mostrar a tela do celular para a sala.', True),
    ('4:20', 'P', 'O guichê 1 está livre. Chamar próxima.', 'Guichê → "Chamar próxima". O painel pisca e FALA "Senha C P zero zero um, guichê 1". O celular vibra e muda para "Vá ao Guichê 1".', True),
    ('4:50', 'I', 'A prioritária passou na frente do cliente comum porque ele estava esperando há menos de 15 minutos. Vejam a fila do guichê: cada senha com a pontuação.', 'Mostrar "Próximas na fila" no guichê (CN-001 com a pontuação em minutos).', True),
    ('5:20', 'P', 'A pessoa chegou. Iniciar atendimento… terminou. Finalizar. Chamo de novo: agora vem o cliente comum.', 'Iniciar atendimento → Finalizar → Chamar próxima (CN-001). Painel fala de novo.', True),
    ('5:50', 'I', 'O gestor vê tudo isso em números: senhas emitidas, espera média, tempo de atendimento por guichê, e um alerta se alguém passar de 20 minutos.', '#/gestor. Apontar os cartões e a área de alertas.', True),
    ('6:20', 'I', 'E como o sistema não é de um lugar só, a aparência troca na hora: banco, lotérica, serviço público.', 'No painel, ícone de paleta → Banco → LED → voltar para Clínica.', True),
    ('6:50', 'P', 'Resultados: 25 testes automatizados passando. E uma simulação de uma manhã pesada com as mesmas chegadas em quatro regras: prioridade absoluta deixa uma senha normal 42 minutos na cadeira; o envelhecimento corta para 30, mantendo a prioritária em 5.', 'Slide 11 (simulação). Apontar a coluna "pior espera normal".', False),
    ('7:50', 'I', 'Limitações: sem login, dados em arquivo JSON, um estabelecimento e um dia por vez, celular precisa de rede. Melhorias: login por perfil, banco com histórico, agendamento, notificação por WhatsApp. O código está público no GitHub. Obrigado.', 'Slide 12 e 13.', False),
]
for t, q, fala, clique, demo in slots:
    add(f'<div class="slot{" demo" if demo else ""}" style="--c:{"#059669" if demo else "#ca8a04"}"><span class="tempo">{t}</span><span class="quem">{q}</span>{fala}<span class="clique">{clique}</span></div>')
add('''
<h3>15.1 Checklist dos 10 minutos antes</h3>
<ul class="check">
<li>Notebook na tomada; celular com bateria e com o navegador aberto no endereço do sistema.</li>
<li>Rede decidida: hotspot do celular ligado e notebook conectado nele (ou o sistema na internet, já acordado no Render).</li>
<li>API e front rodando; <code>http://&lt;IP&gt;:5200</code> abre no notebook <b>e</b> no celular.</li>
<li>Gestor → "Zerar o dia", para a demo começar com CN-001 e CP-001.</li>
<li>Painel aberto em tela cheia, <b>som ativado e testado</b> (volume do notebook alto; se tiver caixa de som na sala, melhor).</li>
<li>Guichê 1 ainda <b>fechado</b> (abrir ao vivo é parte da demo).</li>
<li>Slides abertos na capa; janelas organizadas: painel, guichê, totem, gestor em abas que você sabe a ordem.</li>
<li>Tema em Clínica.</li>
</ul>
<h3>15.2 Se algo falhar</h3>
''')
add(tabela(['Sintoma', 'Causa provável', 'Faça'], [
    ['painel não fala', 'não clicou em Ativar som / volume baixo', 'clicar de novo; se seguir mudo, falar você mesmo o que o painel diria e seguir'],
    ['celular não abre a página', 'Wi-Fi isolando ou IP errado', 'hotspot do celular; ou abrir #/celular no próprio notebook (plano C)'],
    ['"Sem conexão com a API"', 'API caiu ou dormiu (Render)', 'recarregar; no Render esperar 1 min; local: subir a API de novo'],
    ['Chamar próxima dá "fila vazia"', 'ninguém tirou senha ou senha de outro serviço', 'tirar uma senha do Caixa; lembrar que g1 só atende Caixa'],
    ['Guichê não deixa chamar', 'ainda tem senha chamada/atendendo', 'finalizar ou marcar ausente antes'],
    ['tudo falhou', '—', 'capturas em docs/capturas e os slides 8 e 9 mostram cada tela; explicar em cima delas'],
], '#ca8a04'))
add(falar('"Se der algum problema técnico, vocês vão ver a gente resolver na hora. Faz parte: o sistema é real."'))
add('</section>')

# ============================================================== PARTE 6
add(parte(6, 'p6', 'Perguntas prováveis', 'Vinte perguntas que o professor pode fazer, com a resposta curta.', 'p6'))
add('<h2 id="s16">16 Vinte perguntas com resposta curta</h2>')
qas = [
    ('Por que 15 minutos de bônus?', 'É o quanto uma prioritária "fura" na frente de quem já espera. Testamos 10 e 20 no teste de mesa: 10 derruba a prioritária cedo demais; 25 trava a fila comum em dia cheio. É uma constante em config.js e cada estabelecimento pode ajustar.'),
    ('Por que não usaram banco de dados?', 'Escopo: um estabelecimento, um dia, centenas de senhas. Um objeto na memória resolve e o arquivo JSON dá sobrevivência a quedas. Sem banco, roda em qualquer máquina só com o Node. Dois estabelecimentos ou histórico mensal pediriam um banco; está nas melhorias.'),
    ('O que é SSE?', 'Server-Sent Events: a tela abre uma conexão HTTP e o servidor empurra eventos de texto por ela ("event: senha_chamada"). O navegador tem o EventSource, que reconecta sozinho. É mais simples que WebSocket porque só o servidor fala.'),
    ('O que acontece se a conexão cair?', 'O EventSource tenta reconectar; enquanto isso a tela entra em polling a cada 5 s. Quando volta, o evento "estado" chega e o polling é desligado. No celular, a senha fica guardada no localStorage, então recarregar a página não perde nada.'),
    ('Como vocês evitam inanição?', 'A pontuação cresce com a espera para todo mundo. O bônus da prioritária é fixo (15), então qualquer normal que esperar 15 minutos a mais que uma prioritária passa na frente dela. Ninguém fica preso.'),
    ('Qual a complexidade do algoritmo?', 'Por chamada: filtrar O(n) e ordenar O(n log n) nas senhas aguardando. Com dezenas de senhas é instantâneo. Um heap não ajudaria porque a pontuação muda com o tempo.'),
    ('Por que separar API e front?', 'Porque são responsabilidades diferentes: regra e estado num lugar, telas em outro. Dá para trocar o front (um app nativo, por exemplo) sem mexer na regra, e dá para testar a API sem navegador. O enunciado pedia os dois separados.'),
    ('O que é a média móvel?', 'Um jeito de a média acompanhar o dia: nova média = 0,3 × último atendimento + 0,7 × média anterior. Reage em poucos atendimentos e não precisa guardar histórico. Exemplo: 5 min vira 6,5 depois de um atendimento de 10.'),
    ('Por que a prioritária às vezes espera mais que na regra absoluta?', 'Porque o envelhecimento não dá prioridade infinita: dá 15 minutos. Na simulação pesada ela foi de 2,0 para 4,9 min de espera média. É o preço de a pior espera da fila comum cair de 42 para 30 min. Foi uma escolha, e está escrita.'),
    ('Como testam "20 minutos" sem esperar 20 minutos?', 'A função que diz as horas é injetada no app. No teste, é um relógio falso com um método avancar(min). O teste cria a senha, avança 20, cria outra e chama.'),
    ('O que é o erro 409?', 'Conflito: o pedido está bem formado, mas o estado atual não permite. Chamar com fila vazia, chamar com guichê fechado ou ocupado, rechamar pela 4ª vez, fechar com senha em andamento.'),
    ('E a segurança? Qualquer um abre o guichê?', 'Sim, não há login; é a primeira limitação listada. Num uso real, perfis de atendente e gestor seriam a primeira melhoria. Para o escopo do trabalho, a regra da fila era o foco.'),
    ('Como escala para dois estabelecimentos?', 'Hoje não escala: um estado, um arquivo. Seria preciso um identificador de estabelecimento em cada entidade e um banco. A regra da fila, por outro lado, não muda nada.'),
    ('Onde está o conteúdo da disciplina nisso?', 'Tipos de dados nos quadros da entrega 2 e nos campos das entidades; estruturas de decisão e repetição no pseudocódigo (se/senão, para, enquanto) que viraram if, filter e sort; funções e modularização (fila.js não conhece o Express); listas/vetores (senhas, guichês, chamadas); teste de mesa feito à mão e depois automatizado.'),
    ('Por que SSE e não só polling?', 'Polling atrasa (a tela só descobre no próximo ciclo) e gasta pedido à toa. Com SSE o painel fala no mesmo segundo em que o guichê clica. O polling ficou como reserva.'),
    ('O que é "debounce"?', 'Juntar várias chamadas seguidas numa só. Cada pedido de gravação cancela o anterior e agenda um novo em 200 ms; só o último de uma rajada grava o arquivo.'),
    ('O que acontece à meia-noite?', 'A troca de dia só é verificada quando a API sobe. Ligada atravessando a meia-noite, ela não zera sozinha; é limitação declarada. O gestor tem o "Zerar o dia".'),
    ('A previsão é confiável?', 'É uma estimativa: posição × média ÷ guichês abertos. Supõe ritmo igual entre guichês e não prevê prioritárias que ainda vão chegar. É recalculada a cada evento, então melhora conforme o dia anda.'),
    ('Como foi dividido o trabalho?', 'Pedro: especificação, API e testes. Israel: front, telas e documentos. Regras e decisões em conjunto, em cima do teste de mesa. (Ajuste para o combinado real.)'),
    ('O que fariam diferente?', 'Começaríamos a simulação antes de escolher o bônus, porque ela mostrou coisas que o teste de mesa não mostra (o preço para a prioritária). E faríamos o login desde o início, mesmo simples.'),
]
for i, (q, r) in enumerate(qas, 1):
    add(f'<div class="qa"><div class="q">{i}. {q}</div><div class="r"><p>{r}</p></div></div>')
add('</section>')

# ============================================================== PARTE 7
add(parte(7, 'p7', 'Quiz e glossário', 'Quinze questões para conferir se ficou, com gabarito comentado, e os termos em ordem alfabética.', 'p7'))
add('<h2 id="s17">17 Quiz de fixação</h2><ol class="quiz">')
quiz = [
    ('Uma senha normal esperando há 12 min e uma prioritária esperando há 2 min disputam o mesmo guichê. Quem é chamada?',
     ['a normal (12 > 2)', 'a prioritária (2 + 15 = 17 > 12)', 'empate, a mais antiga', 'depende do serviço']),
    ('Qual a pontuação de uma prioritária que esperou 9 minutos?', ['9', '15', '24', '27']),
    ('A média do Caixa está em 8 min e o atendimento acabou de durar 4 min. Nova média (α = 0,3)?', ['6,0', '6,8', '7,2', '4,0']),
    ('Você é o 5º da fila, a média do serviço é 4 min e há 2 guichês abertos. Previsão?', ['20 min', '10 min', '8 min', '5 min']),
    ('Qual código HTTP a API devolve ao chamar com a fila vazia?', ['400', '404', '409', '500']),
    ('Por que o painel tem o botão "Ativar som"?', ['para economizar bateria', 'porque o navegador só toca som depois de um clique do usuário', 'porque a API precisa saber quem está ouvindo', 'para escolher a voz']),
    ('O que o SSE faz que o polling não faz?', ['mão dupla', 'o servidor empurra o evento na hora em que acontece', 'criptografia', 'nada; é igual']),
    ('Em qual arquivo está calcularPontuacao?', ['api/src/app.js', 'api/src/fila.js', 'web/src/api.js', 'api/src/estado.js']),
    ('O que acontece ao rechamar uma senha pela 4ª vez?', ['vira ausente sozinha', 'a API devolve 409 e sugere marcar ausente', 'o guichê fecha', 'volta para aguardando']),
    ('Qual é a sequência de estados de uma senha atendida com sucesso?', ['aguardando → em_atendimento → finalizada', 'aguardando → chamada → em_atendimento → finalizada', 'chamada → aguardando → finalizada', 'aguardando → chamada → finalizada']),
    ('Para que serve o relógio injetado nos testes?', ['medir a velocidade da API', 'simular a passagem do tempo sem esperar', 'sincronizar com o celular', 'gravar o horário no arquivo']),
    ('Na simulação pesada, qual regra deixou mais senhas normais acima de 20 min?', ['FIFO', 'envelhecimento', 'prioritária sempre primeiro', 'alternância 2:1']),
    ('Como o celular na mesma rede acha a API?', ['pelo QR code', 'pelo mesmo hostname da página, porta 3200', 'pelo localStorage', 'pelo Render']),
    ('O que a variável VITE_API_URL faz no deploy?', ['define a porta da API', 'escreve a URL da API dentro do JavaScript do front na hora do build', 'cria o domínio', 'liga o SSE']),
    ('Em um dia leve (ninguém espera 15 min), o envelhecimento se comporta como…', ['FIFO', 'prioritária sempre primeiro', 'alternância 2:1', 'aleatório']),
]
for i, (q, alts) in enumerate(quiz, 1):
    add(f'<li>{q}<ol class="alt">' + ''.join(f'<li>{a}</li>' for a in alts) + '</ol></li>')
add('</ol>')
add('<h2 id="s18" class="quebra">18 Gabarito comentado</h2><div class="gab">')
gab = [
    ('b', 'Prioritária: 2 + 15 = 17; normal: 12. 17 > 12.'),
    ('c', '9 + 15 = 24.'),
    ('b', '0,3 × 4 + 0,7 × 8 = 1,2 + 5,6 = 6,8.'),
    ('b', '5 × 4 ÷ 2 = 10.'),
    ('c', '409 é conflito com o estado atual: a fila está vazia.'),
    ('b', 'Política dos navegadores contra som automático; o AudioContext é criado dentro do clique.'),
    ('b', 'No polling a tela pergunta de tempos em tempos; no SSE o servidor avisa.'),
    ('b', 'fila.js guarda as regras puras.'),
    ('b', 'MAX_CHAMADAS = 3; a 4ª tentativa dá 409.'),
    ('b', 'Chamada é o estado entre a fila e o início do atendimento.'),
    ('b', 'O teste cria senha, avança 20 min no relógio falso e chama.'),
    ('c', '53% das normais acima de 20 min na prioridade absoluta (alternância 44%, envelhecimento 47%, FIFO 7%).'),
    ('b', 'BASE = http://{location.hostname}:3200 quando não há VITE_API_URL.'),
    ('b', 'import.meta.env.VITE_API_URL é substituído no build; mudou a URL, roda o build de novo.'),
    ('b', 'Sem ninguém com 15 min de espera, o bônus decide sempre; as linhas da simulação ficaram idênticas.'),
]
for i, (letra, com) in enumerate(gab, 1):
    add(f'<p><b>{i}. {letra})</b> {com}</p>')
add('</div>')

add('<h2 id="s19">19 Glossário</h2>')
glos = [
    ('Aging (envelhecimento)', 'técnica de escalonamento em que a prioridade de quem espera cresce com o tempo, para evitar inanição.'),
    ('API', 'programa que responde pedidos de outros programas (sem tela). A do FilaZero é REST em JSON.'),
    ('Bônus de prioridade', 'os 15 minutos somados à espera de uma senha prioritária (BONUS_PRIORIDADE_MIN).'),
    ('CORS', 'permissão que o servidor dá para páginas de outra origem (porta/domínio) chamarem a API.'),
    ('Debounce', 'juntar chamadas seguidas numa só, esperando um intervalo curto (200 ms na gravação).'),
    ('EventSource', 'objeto do navegador que recebe SSE e reconecta sozinho.'),
    ('Express', 'biblioteca do Node para definir rotas HTTP.'),
    ('FIFO', 'first in, first out; ordem de chegada.'),
    ('Fila com prioridade', 'estrutura em que sai primeiro o item de maior prioridade, não o mais antigo.'),
    ('GitHub Pages', 'hospedagem gratuita de sites estáticos a partir de um repositório.'),
    ('Hash (rota por)', 'a parte da URL depois do #, usada para escolher a tela sem recarregar.'),
    ('Hook', 'função do React que começa com "use" e dá estado ou efeitos a um componente.'),
    ('Inanição (starvation)', 'quando um item de prioridade baixa nunca é atendido.'),
    ('JSON', 'formato de texto para dados: { "codigo": "CP-007" }.'),
    ('localStorage', 'memória do navegador que sobrevive a recarregar a página.'),
    ('Média móvel exponencial', 'média que dá peso α ao valor novo e (1 − α) à média antiga.'),
    ('Node.js', 'ambiente que roda JavaScript fora do navegador.'),
    ('Polling', 'perguntar ao servidor de tempos em tempos se algo mudou.'),
    ('Pontuação', 'espera em minutos + bônus; decide quem é chamado.'),
    ('Render', 'plataforma de hospedagem com plano gratuito para APIs em Node.'),
    ('REST', 'estilo de API com rotas e verbos HTTP (GET lê, POST age).'),
    ('SPA', 'single page application: uma página que troca o conteúdo por JavaScript.'),
    ('SSE', 'Server-Sent Events: o servidor empurra eventos de texto por uma conexão HTTP aberta.'),
    ('Teste de mesa', 'executar o algoritmo à mão, linha a linha, numa tabela.'),
    ('Vite', 'ferramenta que roda e empacota o front.'),
    ('Web Speech API', 'API do navegador que sintetiza voz (speechSynthesis).'),
    ('409 Conflict', 'resposta HTTP para "o estado atual não permite esta ação".'),
]
for t, d in glos:
    add(f'<div class="termo" style="--c:#16324f"><h4>{t}</h4><p>{d}</p></div>')
add('<div class="frase">Última frase para levar: prioritário passa na frente; quem já esperou muito sobe sozinho; e a pessoa sabe disso no próprio celular.</div>')
add('</section>')

HTML = f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Guia de estudo FilaZero</title><style>{CSS}</style></head>
<body>{''.join(H)}</body></html>'''

with open(SAIDA_HTML, 'w', encoding='utf-8') as f:
    f.write(HTML)

subprocess.run([os.path.expanduser('~/.local/bin/weasyprint'), SAIDA_HTML, SAIDA_PDF], check=True)
shutil.copy(SAIDA_PDF, COPIA)
print('ok ->', SAIDA_PDF)
print('cópia ->', COPIA)
