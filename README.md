# Caderno de Letras

App instalável (PWA) para escrever letras de música em português com métricas: contagem poética de sílabas (escansão com elisão entre palavras, até a última tônica), contagem gramatical, posições das sílabas fortes, comparação com a estrofe irmã, esquema de rima (perfeita e toante), sugestões de rima offline, energia linha a linha e checagens do método de composição.

**Privacidade:** tudo roda no aparelho. Nenhuma letra é enviada para servidor ou IA. As letras ficam no localStorage do navegador; cópia de segurança é um arquivo .json que você salva e abre.

## Arquivos
- `index.html`, `css/app.css`, `js/app.js` — app
- `js/silabas.js` — motor de separação silábica, tonicidade e rima (PT-BR)
- `data/palavras.txt` — lista de palavras por frequência para sugestões de rima
- `sw.js` — service worker (mude `C` para nova versão)
- `tools/test-silabas.cjs` — teste do motor (`node tools/test-silabas.cjs`)
- `tools/test-app.cjs` — teste no Chrome headless

## Licenças
- Código: MIT.
- `data/palavras.txt`: derivado de [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Hermit Dave), lista `pt_br_50k` (2018, baseada em legendas do OpenSubtitles), conteúdo sob **CC BY-SA 4.0**. Filtrado (só palavras com letras, sem palavrões nem inglês comum, 40 mil primeiras). O arquivo derivado segue sob CC BY-SA 4.0.
