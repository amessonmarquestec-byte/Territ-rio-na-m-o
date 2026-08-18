// Motor de simbologia — classificação estatística + rampas de cor no estilo ArcGIS.

function getValues(fc, field){
  return fc.features
    .map(f => f.properties[field])
    .filter(v => typeof v === 'number' && !isNaN(v));
}

// ---------------------------------------------------------------
// Classificação: quantil, intervalos iguais, desvio padrão, Jenks (natural breaks)
// ---------------------------------------------------------------
function classify(fc, field, numClasses, method){
  const values = getValues(fc, field).sort((a,b) => a-b);
  if (values.length === 0) return { breaks: [], min:0, max:0 };

  const min = values[0];
  const max = values[values.length - 1];
  let breaks = [];

  if (method === 'equal'){
    const step = (max - min) / numClasses;
    for (let i = 0; i <= numClasses; i++) breaks.push(min + step * i);
  } else if (method === 'jenks'){
    breaks = jenksBreaks(values, numClasses);
  } else if (method === 'stddev'){
    breaks = stdDevBreaks(values, numClasses);
  } else {
    // quantile
    for (let i = 0; i <= numClasses; i++){
      const idx = Math.min(values.length - 1, Math.floor((i / numClasses) * (values.length - 1)));
      breaks.push(values[idx]);
    }
  }
  breaks = breaks.map(b => Math.round(b * 100) / 100);
  breaks = breaks.filter((b, i) => i === 0 || b > breaks[i - 1]);
  return { breaks, min, max };
}

// Natural Breaks (Jenks) — programação dinâmica clássica, adequada para n pequeno (dezenas a centenas).
function jenksBreaks(sortedValues, numClasses){
  const n = sortedValues.length;
  const k = Math.min(numClasses, n);
  if (k <= 1) return [sortedValues[0], sortedValues[n-1]];

  const mat1 = Array.from({length:n+1}, () => new Array(k+1).fill(0));
  const mat2 = Array.from({length:n+1}, () => new Array(k+1).fill(Infinity));
  for (let i = 1; i <= k; i++){
    mat1[1][i] = 1; mat2[1][i] = 0;
    for (let j = 2; j <= n; j++) mat2[j][i] = Infinity;
  }

  let v = 0;
  for (let l = 2; l <= n; l++){
    let s1 = 0, s2 = 0, w = 0;
    for (let m = 1; m <= l; m++){
      const i3 = l - m + 1;
      const val = sortedValues[i3 - 1];
      s2 += val * val; s1 += val; w++;
      v = s2 - (s1 * s1) / w;
      const i4 = i3 - 1;
      if (i4 !== 0){
        for (let j = 2; j <= k; j++){
          if (mat2[l][j] >= (v + mat2[i4][j - 1])){
            mat1[l][j] = i3; mat2[l][j] = v + mat2[i4][j - 1];
          }
        }
      }
    }
    mat1[l][1] = 1; mat2[l][1] = v;
  }

  const kClass = new Array(k + 1);
  kClass[k] = sortedValues[n - 1];
  kClass[0] = sortedValues[0];
  let count = n, kk = k;
  while (kk >= 2){
    const idx = mat1[count][kk] - 2;
    kClass[kk - 1] = sortedValues[idx];
    count = mat1[count][kk] - 1;
    kk--;
  }
  return kClass;
}

function stdDevBreaks(sortedValues, numClasses){
  const n = sortedValues.length;
  const mean = sortedValues.reduce((a,b) => a+b, 0) / n;
  const variance = sortedValues.reduce((a,b) => a + (b-mean)*(b-mean), 0) / n;
  const sd = Math.sqrt(variance) || 1;
  const half = Math.floor(numClasses / 2);
  const breaks = [];
  for (let i = -half; i <= numClasses - half; i++) breaks.push(mean + i * sd);
  breaks[0] = Math.min(breaks[0], sortedValues[0]);
  breaks[breaks.length-1] = Math.max(breaks[breaks.length-1], sortedValues[n-1]);
  return breaks;
}

// Constrói uma expressão "step" do MapLibre para pintar por classe.
function buildFillExpression(field, breaks, ramp, fallbackColor){
  if (!breaks || breaks.length < 2){
    return fallbackColor;
  }
  const expr = ['step', ['coalesce', ['to-number', ['get', field]], -999999]];
  expr.push(ramp[0]);
  for (let i = 1; i < breaks.length; i++){
    expr.push(breaks[i]);
    expr.push(ramp[Math.min(i, ramp.length - 1)]);
  }
  return expr;
}

function formatNumber(v){
  if (v === null || v === undefined || isNaN(v)) return '—';
  return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// ---------------------------------------------------------------
// Rampas de cor sequenciais/divergentes — referência visual ArcGIS
// ---------------------------------------------------------------
const COLOR_RAMPS = {
  blues:    { label: 'Azuis',        stops: ['#EFF6FF','#BFDBFE','#60A5FA','#2563EB','#0F3D8C'] },
  teal:     { label: 'Verde-água',   stops: ['#ECFEFF','#A5F3FC','#22D3EE','#0E7490','#0B3B4A'] },
  greens:   { label: 'Verdes',       stops: ['#F0FDF4','#BBF7D0','#4ADE80','#16A34A','#14532D'] },
  oranges:  { label: 'Laranjas',     stops: ['#FFF7ED','#FED7AA','#FB923C','#EA580C','#7C2D12'] },
  reds:     { label: 'Vermelhos',    stops: ['#FEF2F2','#FECACA','#F87171','#DC2626','#7F1D1D'] },
  purples:  { label: 'Roxos',        stops: ['#FAF5FF','#E9D5FF','#C084FC','#7E22CE','#3B0764'] },
  spectral: { label: 'Espectral (divergente)', stops: ['#D73027','#FEE08B','#F7F7F7','#ABDDA4','#1A9850'] },
  redblue:  { label: 'Vermelho–Azul (divergente)', stops: ['#B2182B','#EF8A62','#F7F7F7','#67A9CF','#2166AC'] },
};

function hexToRgb(hex){
  const h = hex.replace('#','');
  return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
}
function rgbToHex([r,g,b]){
  return '#' + [r,g,b].map(v => Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
}

// Amostra N cores ao longo de uma rampa multi-stop, por interpolação linear em RGB.
function generateRampColors(rampKey, n){
  const ramp = COLOR_RAMPS[rampKey] || COLOR_RAMPS.blues;
  const stops = ramp.stops.map(hexToRgb);
  if (n <= 1) return [rgbToHex(stops[stops.length-1])];
  const colors = [];
  for (let i = 0; i < n; i++){
    const t = i / (n - 1); // 0..1
    const scaled = t * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const c0 = stops[idx], c1 = stops[idx + 1];
    const rgb = [
      c0[0] + (c1[0]-c0[0])*frac,
      c0[1] + (c1[1]-c0[1])*frac,
      c0[2] + (c1[2]-c0[2])*frac
    ];
    colors.push(rgbToHex(rgb));
  }
  return colors;
}

function rampCssGradient(rampKey){
  const ramp = COLOR_RAMPS[rampKey] || COLOR_RAMPS.blues;
  return `linear-gradient(90deg, ${ramp.stops.join(',')})`;
}

// ---------------------------------------------------------------
// Simbologia categórica ("cores diferentes por bairro") — paletas no estilo ArcGIS "Unique Values"
// ---------------------------------------------------------------
const CATEGORICAL_PALETTES = {
  vibrant: {
    label: 'Vibrante',
    colors: ['#1D5FE0','#FF7A1A','#0FA36B','#D63384','#7C4DFF','#FFC107','#00A6A6','#E63946',
             '#8D6E63','#3E92CC','#9C27B0','#43AA8B','#F94144','#577590','#F3722C','#277DA1',
             '#B5179E','#4CC9F0','#FF9F1C','#2EC4B6','#E76F51','#264653','#F72585','#4361EE',
             '#7209B7','#06D6A0','#EF476F','#118AB2','#FFD166','#073B4C']
  },
  pastel: {
    label: 'Pastel',
    colors: ['#A8D8FF','#FFD8A8','#B8F2C9','#FFB8D9','#D6C6FF','#FFF3A3','#A3F0EA','#FFC2C2',
             '#D9C2A3','#B3D9FF','#E3B3FF','#B3E6D4','#FFC9A3','#C2D9FF','#FFDAB3','#A3C9E6',
             '#E6B3D9','#B3E6E0','#FFE0B3','#B3E6C2']
  },
  earthy: {
    label: 'Terroso',
    colors: ['#7C6A46','#3E7C59','#A85751','#4A6670','#8A9B5E','#6B4F3B','#5C7A5A','#A67C52',
             '#7A5C6B','#4F6B4F','#8C6E4F','#5E7A8A','#96684A','#5B7052','#7A6A5C','#4E5B3C',
             '#8C5A4A','#5A6E7A','#7C7048','#4A5A4E']
  },
  contrast: {
    label: 'Alto contraste',
    colors: ['#0B2545','#FF3B30','#FFD60A','#0FA36B','#7C4DFF','#FF7A1A','#00C2D1','#D63384',
             '#5AC8FA','#8E44AD','#2ECC71','#E74C3C','#3498DB','#F39C12','#1ABC9C','#E056FD']
  }
};

function buildCategoricalExpression(fc, field, paletteKey){
  const palette = (CATEGORICAL_PALETTES[paletteKey] || CATEGORICAL_PALETTES.vibrant).colors;
  const names = fc.features
    .map(f => f.properties[field])
    .filter((v, i, arr) => v !== undefined && v !== null && arr.indexOf(v) === i)
    .sort();

  const expr = ['match', ['get', field]];
  names.forEach((name, i) => {
    expr.push(name, palette[i % palette.length]);
  });
  expr.push('#CBD5E8');
  return { expr, names, colors: names.map((_, i) => palette[i % palette.length]) };
}

function categoricalColorFor(index, paletteKey){
  const palette = (CATEGORICAL_PALETTES[paletteKey] || CATEGORICAL_PALETTES.vibrant).colors;
  return palette[index % palette.length];
}

// ---------------------------------------------------------------
// Ponto único de cálculo — usado pelo mapa, pela legenda e pela exportação em PDF,
// para garantir que os três sempre mostrem exatamente a mesma simbologia.
// ---------------------------------------------------------------
function computeBairroSymbology(fc, cfg){
  if (cfg.mode === 'graduated'){
    const { breaks, min, max } = classify(fc, cfg.field, cfg.classes, cfg.method);
    const colors = generateRampColors(cfg.rampKey, Math.max(1, breaks.length - 1));
    return { type: 'graduated', breaks, colors, min, max, expr: buildFillExpression(cfg.field, breaks, colors, cfg.color) };
  }
  if (cfg.mode === 'categorical'){
    const { expr, names, colors } = buildCategoricalExpression(fc, cfg.categoricalField, cfg.categoricalPalette);
    return { type: 'categorical', names, colors, expr };
  }
  return { type: 'single', color: cfg.color };
}
