# Parlabox - Your Parliament WikiBox simulator

[English](README.md) · **Português** · [Русский](README.ru.md) · [Français](README.fr.md) · [Español](README.es.md)

Editor estático e autossuficiente de **wikiboxes de composição parlamentar no estilo da Wikipédia**, voltado a parlamentos, assembleias e conselhos **hipotéticos ou fictícios**. É feito só com HTML, CSS e JavaScript puro: não há backend, etapa de build nem dependências. Roda no GitHub Pages ou direto do disco, online ou offline.

![Pré-visualização](docs/preview.png)

## Funcionalidades

- **Visual fiel à Wikipédia**:
  - Infobox com fundo `#f8f9fa`, borda `1px solid #a2a9b1`, texto preto, fonte a 88%, `line-height: 1.5em` e largura de 22em.
  - Cabeçalhos com fundo `#a2a9b1` e texto branco (a cor é personalizável).
  - Barras no estilo `{{Composition bar}}`, com 100 px de largura (ajustável), borda `#AAAAAA`, parte vazia transparente e preenchimento `#CCCCCC` ou na cor da entidade.
- **Entidades ilimitadas**: partidos, federações, coalizões, blocos de governo e de oposição, bancadas e independentes. Cada uma tem nome, sigla, cor (seletor e campo hex), cadeiras, tipo e lado.
- **Aninhamento em qualquer profundidade**: partido dentro de federação, federação dentro de coalizão etc. A soma das cadeiras dos grupos é automática.
- **Conteúdo gerado**:
  - diagrama de hemiciclo;
  - barra de composição horizontal com linha de maioria;
  - lista de grupos políticos;
  - wikitable com cadeiras, percentuais e barras individuais.
- **Quatro visualizações**: apenas partidos, agrupado, apenas blocos e governo × oposição. Dá para ordenar pela ordem do editor ou por número de cadeiras.
- **Atualização em tempo real.**
- **Exportação PNG** em 1× a 4×, com fundo branco ou transparente. A imagem é desenhada no navegador, num canvas, sem bibliotecas externas, por isso funciona offline e reproduz o layout e as cores exatas da pré-visualização.
- **Outras exportações**:
  - HTML/CSS autônomo, com estilos inline;
  - código para colar na Wikipédia ou em outro MediaWiki;
  - hemiciclo em SVG, pronto para o Wikimedia Commons.
- **Salvar e carregar a configuração em JSON**, com salvamento automático no navegador.
- **5 idiomas** (PT, EN, RU, FR, ES), tanto na interface quanto nos termos da wikibox.
- **Responsivo**, para desktop e celular.

## Como usar

1. Abra o `index.html` ou a URL do GitHub Pages.
2. Escolha o idioma no canto superior direito.
3. Preencha os **Dados gerais**:
   - nome da casa legislativa e subtítulo;
   - total de cadeiras (`0` faz a soma automática; um total maior que a soma gera cadeiras vagas);
   - nota de rodapé, se quiser.
4. Monte a estrutura na seção de entidades:
   - **Adicionar entidade** cria uma entidade de nível superior.
   - `＋` adiciona um membro dentro da entidade.
   - `⇥` coloca a entidade dentro da que está acima.
   - `⇤` tira a entidade do grupo.
   - `↑` e `↓` reordenam; `✕` remove.
   - Membros com o lado *Herdar do grupo* ficam com o lado do grupo-pai.
5. Ajuste **Visualização** e **Cores**.
6. Clique em **Exportar PNG** ou use os botões de código HTML, código para a Wikipédia ou SVG.
7. Use **Salvar JSON** e **Carregar JSON** para guardar e reabrir suas estruturas.

## Publicar no GitHub Pages

1. Crie um repositório (por exemplo, `parlabox`) e envie todos os arquivos, mantendo as pastas:
   ```bash
   git init
   git add .
   git commit -m "Parlabox"
   git branch -M main
   git remote add origin https://github.com/<usuario>/parlabox.git
   git push -u origin main
   ```
2. No GitHub, abra **Settings → Pages**.
3. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
4. Selecione a branch `main`, a pasta `/ (root)` e clique em **Save**.
5. Em um ou dois minutos o editor estará em `https://<usuario>.github.io/parlabox/`.

O arquivo `.nojekyll` já vem incluído.

## Exemplos hipotéticos

Os exemplos estão na pasta `examples/` e também no menu **Exemplos hipotéticos**:

- `nova-lusitania.json`: Assembleia Nacional da República de Nova Lusitânia, com 400 cadeiras. Mostra uma coalizão que contém uma federação, oposição, independentes e outros.
- `valdoria.json`: Conselho Supremo de Valdoria, com 101 cadeiras. Mostra blocos de governo e de oposição, cadeiras vagas e a visualização por partidos ordenada por cadeiras.
- `aurelia.json`: Congreso de la Unión Aureliana, com 650 cadeiras. Mostra duas federações dentro de uma coalizão.

O formato JSON está descrito no [README em inglês](README.md#json-format).

## Observações

- A ferramenta é para estruturas **hipotéticas e fictícias** e não tem vínculo com a Wikipédia nem com a Wikimedia Foundation.
- A Wikipédia não aceita `<canvas>` nem imagens embutidas. Por isso, o código para a Wikipédia usa `[[File:…]]` para o hemiciclo: exporte o SVG e envie-o ao Commons com esse nome.
- Licença: MIT.

---

**Powered by Patheon Team**
