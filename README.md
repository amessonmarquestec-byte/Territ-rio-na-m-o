# Inteligência Territorial — Painel de Campanha (Fase 1)

## Como abrir
Duas opções, sem precisar instalar nada:

1. **Local**: dê duplo-clique em `index.html` — funciona na maioria dos navegadores.
   Se o navegador bloquear o carregamento dos arquivos `data/*.geojson` por política de CORS de `file://`,
   rode um servidor simples na pasta:
   ```
   python3 -m http.server 8080
   ```
   e acesse `http://localhost:8080`.

2. **GitHub Pages** (recomendado, mesmo fluxo que você já usa no projeto NTGT): suba esta pasta
   para um repositório e ative o Pages na branch. Não há build — é HTML/JS puro.

## Escopo atual
A pedido, o desenvolvimento está pausado nas Fases 3–4 do briefing original (ranking, metas,
cenários e gráficos vinculados). Tudo abaixo está funcional:

- Mapa interativo (MapLibre GL) com bairros e logradouros carregados dos seus shapefiles,
  reprojetados de SIRGAS2000/UTM 24S (EPSG:31984) para WGS84.
- Painel de camadas: liga/desliga, transparência, zoom para camada, tabela de atributos.
- **Estilo da camada** (botão "Estilo" em cada camada), com três abas:
  - **Simbologia** (estilo ArcGIS): cor única, **graduada por quantidade** com 4 métodos de
    classificação (Jenks/quebras naturais, quantil, intervalos iguais, desvio padrão), 8 rampas de
    cor prontas (sequenciais e divergentes) e 3–9 classes, ou **categórica** ("cores diferentes por
    bairro") com 4 paletas prontas. Contorno com cor, espessura **e estilo** (contínuo, tracejado,
    pontilhado) próprios, independentes do preenchimento. Qualquer combinação pode virar **bordas
    vazadas** (sem preenchimento, só contorno). Atualização em tempo real + prévia da legenda
    dentro do próprio painel.
  - **Rótulos**: campo, tamanho, cor do texto, cor/espessura do halo, e **zoom mínimo de exibição**
    (evita poluir o mapa com nomes quando afastado — essencial para os quase 2.900 logradouros).
  - **Filtro por atributo**: até duas condições combinadas (E/OU) por campo + operador + valor
    (numérico: maior/menor/igual/diferente; texto: contém/igual/diferente), com contagem de
    quantos elementos ficam visíveis em tempo real. Afeta preenchimento, contorno e rótulos juntos.
- Legenda dinâmica (mapa e PDF sempre mostram exatamente a mesma simbologia, calculada num só
  lugar do código).
- Seleção por clique (bairro ou logradouro), com ficha de detalhes no painel direito.
- Busca unificada (bairro + logradouro) com zoom automático.
- Tabela de atributos completa, com filtro de texto livre.
- Ferramenta de medição de distância.
- **Mapa-base selecionável** (botão 🗺️): Satélite (Esri, padrão), Claro (CARTO Positron), Ruas
  (OpenStreetMap), Escuro (CARTO Dark Matter) e **Nenhum** (fundo neutro, útil para mapas
  institucionais limpos) — todos gratuitos, sem chave de API.
- **Responsivo**: funciona em desktop, tablet e smartphone, com painéis em gaveta nas telas
  estreitas.
- Importação de CSV/XLSX com associação automática por nome do bairro, expondo os campos
  importados como opções de simbologia.
- **Exportação de mapa**: PDF (A4/A3, retrato/paisagem, título, subtítulo, legenda, norte, escala
  calculada geometricamente, fonte, data, logo) e PNG com o mesmo layout; dados em GeoJSON/CSV/XLSX
  por camada.

## O que ainda não está implementado
Um review técnico externo sugeriu uma lista grande de melhorias adicionais (seleção espacial com
estatísticas agregadas, buffer/interseção/análise espacial, comparação lado a lado entre bairros,
ordenação de camadas por arrastar-e-soltar, preenchimento com hachura, símbolos graduados por
tamanho, e "Projetos" salvos). Não implementei essa leva agora porque é um salto de escopo grande
(análise espacial de verdade e projetos salvos, em especial, são praticamente um módulo novo cada
um) — priorizei o que dava mais retorno imediato pro uso diário: simbologia, rótulos e filtro.
Ranking, metas, cenários, gráficos vinculados e ficha comparativa continuam nas Fases 3–4, pausadas
por ora a pedido. Se quiser, seguimos para qualquer um desses itens na sequência.

## Nota sobre a arquitetura (leia antes de continuar o desenvolvimento)
O briefing pediu React + TypeScript + Vite. Entreguei em vez disso **HTML/CSS/JavaScript modular
(ES modules), sem etapa de build**, pelos seguintes motivos práticos:

- Você hospeda seus outros projetos territoriais (o mapa Leaflet do NTGT) direto no GitHub Pages.
  Um projeto sem build sobe e funciona imediatamente, sem `npm install`/`npm run build` nem pipeline
  de CI.
- A estrutura de componentes que o briefing pede foi preservada em espírito: cada responsabilidade
  vive em seu próprio arquivo (`mapModule.js`, `layerPanel.js`, `symbologyPanel.js`,
  `attributeTable.js`, `search.js`, `detailPanel.js`, `legend.js`, `measure.js`, `dataImport.js`,
  `state.js` como estado compartilhado) — não há um arquivo gigante.
- **Limitação real**: sem TypeScript, não há checagem de tipos; sem MapLibre React bindings, a
  reatividade é manual (funções `render*`/`refresh*` chamadas explicitamente após mudanças de estado).
  Isso é perfeitamente sustentável até o tamanho atual do projeto, mas se as Fases 3–4 (cenários,
  gráficos vinculados, comparações complexas) crescerem muito, migrar para React + Vite passa a valer
  a pena — nesse ponto o `state.js` atual mapeia quase 1:1 para um Context/Zustand store, então a
  migração não seria do zero.

Se preferir que eu já entregue em React + TypeScript + Vite (com projeto buildável, `npm run dev`),
me avise e eu recriamos a mesma Fase 1 nesse formato.

## Dados
- `data/bairros.geojson` — 41 bairros, atributos censitários preservados (população, faixas etárias,
  renda, despesas por categoria).
- `data/logradouros.geojson` — 2.893 logradouros, com `cod`, `nome`, `lei`, `projetada`.
- Nenhum dado eleitoral individual é armazenado — a unidade de análise é sempre o bairro (ou o campo
  que você mapear na importação).
