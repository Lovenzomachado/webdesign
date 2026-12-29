# Site Lorenzo Machado

- **Textos, WhatsApp, física, corrimão e luz:** `config.js`. Textos também direto no `index.html`.
- **Projetos:** bloco `<article class="projeto">` no `index.html`. Cada um usa `img/projeto-N.webp` (computador), `projeto-N-detalhe.webp` (ao passar o mouse) e `projeto-N-celular.webp` (celular, 780 x 1560).
- **Skate estacionado:** cada `<div class="vaga">` é um lugar onde ele para. `data-inclinacao` inclina, em graus.
- **Código:** edite em `src/` e rode `npm install` (uma vez) e `npm run build`. O resultado vai para `js/`.
- **Ver no computador:** `npm run dev` e abra http://127.0.0.1:8080. O 3D não abre com dois cliques no arquivo.
- **Bibliotecas:** three.js e Draco (código aberto).
