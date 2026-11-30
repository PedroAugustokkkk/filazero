# FilaZero

Sistema de atendimento e senhas com fila virtual. Trabalho A3 da disciplina Programação de Soluções Computacionais (UNIFACS, 2026.2), Equipe 10, tema 4.

Pedro Augusto Santos Magalhães e Israel Pereira da Silva Alcantara.
Professores: Enderson Nobre Santos e Robson Silva.

## O que ele faz

A pessoa tira a senha no totem ou no próprio celular (lendo um QR code na entrada). No celular ela vê a posição na fila e uma previsão de espera, e recebe aviso quando faltam duas pessoas. O guichê chama a próxima senha; o painel da sala mostra a chamada em letras grandes e fala em voz alta. O gestor acompanha filas e tempos e recebe alerta quando alguém espera além de 20 minutos.

A ordem da fila não é "prioritário sempre primeiro" nem "chegou primeiro, é atendido primeiro". Cada senha tem uma pontuação em minutos: tempo de espera mais um bônus de 15 min se for prioritária. O guichê chama a de maior pontuação. Na prática, prioritário passa na frente, mas uma senha comum que já esperou muito sobe sozinha e ninguém fica preso na fila.

## Como rodar

Precisa de Node 20 ou mais novo.

```sh
# API (porta 3200)
cd api
npm install
npm start

# front (porta 5200), em outro terminal
cd web
npm install
npm run dev -- --host
```

Abra `http://localhost:5200`. Para usar o celular, ele precisa estar na mesma rede Wi-Fi do computador e acessar o endereço que aparece na tela inicial (o IP do computador no lugar de `localhost`). O front descobre a API pelo mesmo nome de máquina da página, na porta 3200.

Testes da API:

```sh
cd api
npm test
```

## Pastas

| pasta | o que tem |
|---|---|
| `api/` | servidor Express, regras da fila em `src/fila.js`, testes em `test/` |
| `web/` | aplicação React (Vite): início, totem, celular, painel, guichê, gestor |
| `docs/` | especificação, estilo de escrita, fluxogramas, capturas de tela, fontes dos documentos |
| `entrega/` | as cinco entregas parciais em DOCX e PDF e os slides |

Os dados ficam em memória e são gravados em `api/data/estado.json` a cada mudança. Não há banco de dados nem login; isso é uma escolha de escopo, discutida na entrega 1.

## Temas

O visual padrão é o de clínica. No canto de qualquer tela há um seletor com dez temas (banco, serviço público, aeroporto, LED e outros) para mostrar o mesmo sistema em outros tipos de estabelecimento. A escolha fica salva no navegador.

## Hospedagem gratuita

O repositório já vem preparado para subir de graça:

- **API no Render** (`render.yaml`): crie a conta com o GitHub, escolha *New > Blueprint*, aponte para este repositório e aguarde. A API fica em um endereço `https://filazero-api-....onrender.com`. No plano gratuito ela dorme depois de 15 minutos sem uso e leva cerca de um minuto para acordar; abra a URL antes de apresentar.
- **Front no GitHub Pages** (`.github/workflows/pages.yml`): em *Settings > Pages* escolha *Source: GitHub Actions*; em *Settings > Secrets and variables > Actions > Variables* crie `VITE_API_URL` com a URL da API no Render; depois rode a action "Publicar front no GitHub Pages". O site fica em `https://pedroaugustokkkk.github.io/filazero/`.

O front descobre a API por `VITE_API_URL` quando essa variável existe no build; sem ela, usa o mesmo nome de máquina da página na porta 3200 (uso local).
