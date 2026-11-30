# FilaZero — front

Interface web do FilaZero em React 18 + Vite. Conversa com a API pela porta 3200 e recebe as mudanças por SSE.

## Rodar

```sh
npm install
npm run dev -- --host
```

Abre em `http://localhost:5200`. O `--host` expõe na rede local, que é o que o celular precisa para ler o QR code: a tela do celular procura a API em `http://<ip do notebook>:3200`. Se a API estiver em outro lugar, defina `VITE_API_URL`.

`npm run build` gera a versão estática em `dist/`.

## Telas

| rota | tela |
|---|---|
| `#/` | atalhos para as outras telas e QR code para o celular |
| `#/totem` | tira senha: serviço → tipo → senha na tela por 6 s |
| `#/celular` | acompanha a senha: posição, previsão, aviso e chamada; `?senha=<id>` abre uma senha direto |
| `#/painel` | TV da sala: senha chamada, últimas chamadas, fila por serviço, voz |
| `#/guiche/g1` | guichê: abrir, chamar, rechamar, iniciar, finalizar, ausente, fila ordenada por pontuação |
| `#/gestor` | totais, por serviço, por guichê, alertas, abrir/fechar guichês, zerar o dia |

## Temas

Dez temas trocáveis pelo botão de paleta no cabeçalho (ou `?tema=banco` na URL). A escolha fica em `localStorage`. As cores de cada um estão em `src/temas.css`; o restante do CSS só lê as variáveis.

## Onde fica cada coisa

- `src/api.js` chamadas à API, conexão SSE com reserva de polling e o hook `useEstadoAoVivo`.
- `src/voz.js` bipe e chamada por voz (Web Speech API, pt-BR).
- `src/rota.js` roteamento por hash, sem biblioteca.
- `src/telas/` uma pasta por tela; `src/componentes/` cabeçalho, seletor de tema, cartão de senha e botão.
