// Estado global compartilhado entre os módulos.
// (Preparado para, na Fase 2, receber também os dados eleitorais importados.)

const state = {
  map: null,
  basemap: 'satellite',

  data: {
    bairros: null,       // FeatureCollection
    logradouros: null,   // FeatureCollection
  },

  layers: {
    bairros: {
      id: 'bairros',
      label: 'Bairros',
      visible: true,
      opacity: 0.75,
      labelsVisible: true,
      symbology: {
        mode: 'single',       // 'single' | 'graduated' | 'categorical'
        field: 'Poptotal',    // campo numérico usado na graduação
        classes: 5,
        method: 'jenks',      // 'quantile' | 'equal' | 'jenks' | 'stddev'
        rampKey: 'blues',     // chave da rampa de cor (COLOR_RAMPS)
        color: '#3E7BFA',
        outlineColor: '#0F3D8C',
        outlineWidth: 1.1,
        outlineStyle: 'solid', // 'solid' | 'dashed' | 'dotted'
        categoricalField: 'BAIRRO',
        categoricalPalette: 'vibrant',
        hollow: false          // bordas vazadas: sem preenchimento, só contorno colorido
      },
      labels: {
        field: 'BAIRRO',
        size: 11,
        color: '#0B2545',
        haloColor: '#FFFFFF',
        haloWidth: 1.4,
        minZoom: 0
      },
      filter: {
        active: false,
        field: 'Poptotal', operator: '>', value: '',
        logic: 'AND',
        field2: '', operator2: '>', value2: ''
      }
    },
    logradouros: {
      id: 'logradouros',
      label: 'Logradouros',
      visible: true,
      opacity: 0.9,
      labelsVisible: false,
      symbology: {
        mode: 'single',
        color: '#0B2545',
        outlineStyle: 'solid'
      },
      labels: {
        field: 'nome',
        size: 10,
        color: '#0B2545',
        haloColor: '#FFFFFF',
        haloWidth: 1.2,
        minZoom: 14
      },
      filter: {
        active: false,
        field: 'nome', operator: 'contains', value: '',
        logic: 'AND',
        field2: '', operator2: 'contains', value2: ''
      }
    }
  },

  // Campos numéricos disponíveis para simbologia por quantidade (bairros)
  numericFieldsBairros: [
    { key: 'Poptotal', label: 'População total' },
    { key: 'DensPop', label: 'Densidade populacional' },
    { key: 'TotalFam', label: 'Total de famílias' },
    { key: 'RendTotal', label: 'Renda total' },
    { key: 'RendPer_ca', label: 'Renda per capita' },
    { key: 'F_et_0_14', label: 'Faixa etária 0–14' },
    { key: 'F_et_15_29', label: 'Faixa etária 15–29' },
    { key: 'F_et_30_44', label: 'Faixa etária 30–44' },
    { key: 'F_et_45_59', label: 'Faixa etária 45–59' },
    { key: 'F_et_60', label: 'Faixa etária 60+' },
  ],

  // Campos disponíveis para rótulos e filtros por atributo
  fieldsBairros: [
    { key: 'BAIRRO', label: 'Nome do bairro', type: 'text' },
    { key: 'Poptotal', label: 'População total', type: 'number' },
    { key: 'DensPop', label: 'Densidade populacional', type: 'number' },
    { key: 'TotalFam', label: 'Total de famílias', type: 'number' },
    { key: 'RendTotal', label: 'Renda total', type: 'number' },
    { key: 'RendPer_ca', label: 'Renda per capita', type: 'number' },
    { key: 'F_et_0_14', label: 'Faixa etária 0–14', type: 'number' },
    { key: 'F_et_15_29', label: 'Faixa etária 15–29', type: 'number' },
    { key: 'F_et_30_44', label: 'Faixa etária 30–44', type: 'number' },
    { key: 'F_et_45_59', label: 'Faixa etária 45–59', type: 'number' },
    { key: 'F_et_60', label: 'Faixa etária 60+', type: 'number' },
  ],
  fieldsLogradouros: [
    { key: 'nome', label: 'Nome', type: 'text' },
    { key: 'cod', label: 'Código', type: 'number' },
    { key: 'lei', label: 'Lei', type: 'text' },
    { key: 'projetada', label: 'Projetada', type: 'text' },
    { key: 'Shape_Leng', label: 'Extensão (m)', type: 'number' },
  ],

  selectedFeature: null,   // { layer, feature }
  electoralData: null,     // reservado para Fase 2 (importação CSV/XLSX)

  listeners: [],
};

function onStateChange(fn){ state.listeners.push(fn); }
function emitChange(topic){ state.listeners.forEach(fn => fn(topic)); }
