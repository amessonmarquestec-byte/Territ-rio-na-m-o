
// ---------- Basemaps disponíveis (todos gratuitos, sem chave de API) ----------
const BASEMAPS = {
  light: {
    label: 'Claro',
    tiles: [
      'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      'https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      'https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
    ],
    tileSize: 256, maxzoom: 20,
    attribution: '© OpenStreetMap contributors © CARTO'
  },
  streets: {
    label: 'Ruas (OSM)',
    tiles: [
      'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
      'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
      'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
    ],
    tileSize: 256, maxzoom: 19,
    attribution: '© OpenStreetMap contributors'
  },
  satellite: {
    label: 'Satélite',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
    tileSize: 256, maxzoom: 19,
    attribution: 'Esri, Maxar, Earthstar Geographics'
  },
  dark: {
    label: 'Escuro',
    tiles: [
      'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    ],
    tileSize: 256, maxzoom: 20,
    attribution: '© OpenStreetMap contributors © CARTO'
  },
  none: {
    label: 'Nenhum',
    tiles: null // sem mapa-base — útil para mapas institucionais limpos
  }
};

function setBasemap(id){
  const map = state.map;
  const def = BASEMAPS[id];
  if (!map || !def) return;

  if (map.getLayer('carto-base')) map.removeLayer('carto-base');
  if (map.getSource('carto-base')) map.removeSource('carto-base');

  if (id === 'none'){
    state.basemap = id;
    return;
  }

  map.addSource('carto-base', {
    type: 'raster',
    tiles: def.tiles,
    tileSize: def.tileSize,
    maxzoom: def.maxzoom,
    attribution: def.attribution
  });

  // insere sempre como a camada mais baixa (antes da primeira camada existente, se houver)
  const firstLayerId = map.getStyle().layers.find(l => l.id !== 'carto-base')?.id;
  map.addLayer({ id: 'carto-base', type: 'raster', source: 'carto-base' }, firstLayerId);

  state.basemap = id;
}

async function initMap(){
  const bairros = window.BAIRROS_GEOJSON;
  const logradouros = window.LOGRADOUROS_GEOJSON;
  state.data.bairros = bairros;
  state.data.logradouros = logradouros;

  const emptyStyle = {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {},
    layers: []
  };

  const map = new maplibregl.Map({
    container: 'map',
    style: emptyStyle,
    center: [-36.6608, -9.7527], // Arapiraca/AL aprox.
    zoom: 12.5,
    preserveDrawingBuffer: true // necessário para capturar o canvas na exportação (PDF/PNG)
  });
  state.map = map;

  map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'bottom-right');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 140, unit: 'metric' }), 'bottom-left');

  await new Promise(res => map.on('load', res));

  setBasemap('satellite');
  addBairrosLayer(map, bairros);
  addLogradourosLayer(map, logradouros);

  fitToData(map, bairros);
  emitChange('map-ready');
  return map;
}

function addBairrosLayer(map, fc){
  map.addSource('bairros-src', { type: 'geojson', data: fc, promoteId: 'BAIRRO' });

  map.addLayer({
    id: 'bairros-fill',
    type: 'fill',
    source: 'bairros-src',
    paint: {
      'fill-color': state.layers.bairros.symbology.color,
      'fill-opacity': state.layers.bairros.opacity
    }
  });

  map.addLayer({
    id: 'bairros-line',
    type: 'line',
    source: 'bairros-src',
    paint: {
      'line-color': state.layers.bairros.symbology.outlineColor,
      'line-width': state.layers.bairros.symbology.outlineWidth
    }
  });

  map.addLayer({
    id: 'bairros-selected',
    type: 'line',
    source: 'bairros-src',
    paint: { 'line-color': '#FF7A1A', 'line-width': 3.2 },
    filter: ['==', ['get', 'BAIRRO'], '__none__']
  });

  map.addLayer({
    id: 'bairros-label',
    type: 'symbol',
    source: 'bairros-src',
    layout: {
      'text-field': ['get', state.layers.bairros.labels.field],
      'text-font': ['Noto Sans Regular'],
      'text-size': state.layers.bairros.labels.size,
      'text-max-width': 8
    },
    minzoom: state.layers.bairros.labels.minZoom,
    paint: {
      'text-color': state.layers.bairros.labels.color,
      'text-halo-color': state.layers.bairros.labels.haloColor,
      'text-halo-width': state.layers.bairros.labels.haloWidth
    }
  });

  map.on('mouseenter', 'bairros-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'bairros-fill', () => { map.getCanvas().style.cursor = ''; });
}

function addLogradourosLayer(map, fc){
  map.addSource('logradouros-src', { type: 'geojson', data: fc });

  map.addLayer({
    id: 'logradouros-line',
    type: 'line',
    source: 'logradouros-src',
    paint: {
      'line-color': state.layers.logradouros.symbology.color,
      'line-width': 1.4,
      'line-opacity': state.layers.logradouros.opacity
    }
  });

  map.addLayer({
    id: 'logradouros-selected',
    type: 'line',
    source: 'logradouros-src',
    paint: { 'line-color': '#FF7A1A', 'line-width': 4 },
    filter: ['==', ['get', 'cod'], -1]
  });

  map.addLayer({
    id: 'logradouros-label',
    type: 'symbol',
    source: 'logradouros-src',
    layout: {
      'text-field': ['get', state.layers.logradouros.labels.field],
      'text-font': ['Noto Sans Regular'],
      'text-size': state.layers.logradouros.labels.size,
      'symbol-placement': 'line',
      visibility: 'none'
    },
    minzoom: state.layers.logradouros.labels.minZoom,
    paint: {
      'text-color': state.layers.logradouros.labels.color,
      'text-halo-color': state.layers.logradouros.labels.haloColor,
      'text-halo-width': state.layers.logradouros.labels.haloWidth
    }
  });
}

function fitToData(map, fc){
  const coords = [];
  const collect = (g) => {
    if (g.type === 'Polygon') g.coordinates.forEach(r => r.forEach(c => coords.push(c)));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(p => p.forEach(r => r.forEach(c => coords.push(c))));
    else if (g.type === 'LineString') g.coordinates.forEach(c => coords.push(c));
    else if (g.type === 'MultiLineString') g.coordinates.forEach(l => l.forEach(c => coords.push(c)));
  };
  fc.features.forEach(f => collect(f.geometry));
  if (!coords.length) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  coords.forEach(([x,y]) => { minX=Math.min(minX,x); minY=Math.min(minY,y); maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); });
  map.fitBounds([[minX,minY],[maxX,maxY]], { padding: 60, duration: 0 });
}

function zoomToFeature(map, feature){
  const coords = [];
  const collect = (g) => {
    if (g.type === 'Polygon') g.coordinates.forEach(r => r.forEach(c => coords.push(c)));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(p => p.forEach(r => r.forEach(c => coords.push(c))));
    else if (g.type === 'LineString') g.coordinates.forEach(c => coords.push(c));
    else if (g.type === 'MultiLineString') g.coordinates.forEach(l => l.forEach(c => coords.push(c)));
  };
  collect(feature.geometry);
  if (!coords.length) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  coords.forEach(([x,y]) => { minX=Math.min(minX,x); minY=Math.min(minY,y); maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); });
  map.fitBounds([[minX,minY],[maxX,maxY]], { padding: 140, maxZoom: 16.5, duration: 700 });
}

// ---------- Toggle / opacidade / rótulos ----------
function setLayerVisibility(layerId, visible){
  const map = state.map;
  const ids = layerId === 'bairros'
    ? ['bairros-fill','bairros-line','bairros-selected']
    : ['logradouros-line','logradouros-selected'];
  ids.forEach(id => map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none'));
  // rótulos seguem estado próprio, mas some junto se a camada some
  const labelId = layerId === 'bairros' ? 'bairros-label' : 'logradouros-label';
  const showLabel = visible && state.layers[layerId].labelsVisible;
  map.setLayoutProperty(labelId, 'visibility', showLabel ? 'visible' : 'none');
}

function setLayerOpacity(layerId, opacity){
  const map = state.map;
  if (layerId === 'bairros'){
    if (state.layers.bairros.symbology.hollow) return; // vazado: preenchimento sempre 0
    map.setPaintProperty('bairros-fill', 'fill-opacity', opacity);
  } else {
    map.setPaintProperty('logradouros-line', 'line-opacity', opacity);
  }
}

function setLabelsVisible(layerId, visible){
  const map = state.map;
  const labelId = layerId === 'bairros' ? 'bairros-label' : 'logradouros-label';
  const layerVisible = state.layers[layerId].visible;
  map.setLayoutProperty(labelId, 'visibility', (visible && layerVisible) ? 'visible' : 'none');
}

// ---------- Simbologia ----------
function outlineDashArray(style){
  if (style === 'dashed') return [3, 1.6];
  if (style === 'dotted') return [1, 1.4];
  return null; // sólido
}

function applySymbology(layerId){
  const map = state.map;
  const cfg = state.layers[layerId].symbology;

  if (layerId === 'bairros'){
    const result = computeBairroSymbology(state.data.bairros, cfg);
    const colorExpr = result.type === 'single' ? cfg.color : result.expr;
    const dash = outlineDashArray(cfg.outlineStyle);

    if (cfg.hollow){
      // bordas vazadas: sem preenchimento, cor aplicada apenas no contorno
      map.setPaintProperty('bairros-fill', 'fill-opacity', 0);
      map.setPaintProperty('bairros-line', 'line-color', colorExpr);
      map.setPaintProperty('bairros-line', 'line-width', Math.max(2, cfg.outlineWidth * 1.8));
    } else {
      map.setPaintProperty('bairros-fill', 'fill-color', colorExpr);
      map.setPaintProperty('bairros-fill', 'fill-opacity', state.layers.bairros.opacity);
      map.setPaintProperty('bairros-line', 'line-color', cfg.outlineColor);
      map.setPaintProperty('bairros-line', 'line-width', cfg.outlineWidth);
    }
    if (dash) map.setPaintProperty('bairros-line', 'line-dasharray', dash);
    else map.setPaintProperty('bairros-line', 'line-dasharray', undefined);
    return result;
  } else {
    map.setPaintProperty('logradouros-line', 'line-color', cfg.color);
    const dash = outlineDashArray(cfg.outlineStyle);
    if (dash) map.setPaintProperty('logradouros-line', 'line-dasharray', dash);
    else map.setPaintProperty('logradouros-line', 'line-dasharray', undefined);
  }
}

// ---------- Rótulos configuráveis ----------
function applyLabelStyle(layerId){
  const map = state.map;
  const cfg = state.layers[layerId].labels;
  const labelId = layerId === 'bairros' ? 'bairros-label' : 'logradouros-label';

  map.setLayoutProperty(labelId, 'text-field', ['to-string', ['coalesce', ['get', cfg.field], '']]);
  map.setLayoutProperty(labelId, 'text-size', cfg.size);
  map.setLayerZoomRange(labelId, cfg.minZoom, 24);
  map.setPaintProperty(labelId, 'text-color', cfg.color);
  map.setPaintProperty(labelId, 'text-halo-color', cfg.haloColor);
  map.setPaintProperty(labelId, 'text-halo-width', cfg.haloWidth);
}

// ---------- Filtro por atributo ----------
function buildFilterExpression(fieldsList, filterCfg){
  if (!filterCfg.active) return null;

  const clause = (field, operator, rawValue) => {
    if (!field || rawValue === '' || rawValue === undefined || rawValue === null) return null;
    const fieldDef = fieldsList.find(f => f.key === field);
    const isNumber = fieldDef && fieldDef.type === 'number';
    const getExpr = ['get', field];

    if (isNumber){
      const num = parseFloat(rawValue);
      if (isNaN(num)) return null;
      const numExpr = ['to-number', getExpr];
      switch (operator){
        case '>': return ['>', numExpr, num];
        case '>=': return ['>=', numExpr, num];
        case '<': return ['<', numExpr, num];
        case '<=': return ['<=', numExpr, num];
        case '==': return ['==', numExpr, num];
        case '!=': return ['!=', numExpr, num];
        default: return null;
      }
    } else {
      const strExpr = ['to-string', ['coalesce', getExpr, '']];
      const strLower = ['downcase', strExpr];
      const valLower = String(rawValue).toLowerCase();
      switch (operator){
        case 'contains': return ['in', valLower, strLower];
        case 'equals': return ['==', strLower, valLower];
        case 'not_equals': return ['!=', strLower, valLower];
        default: return null;
      }
    }
  };

  const c1 = clause(filterCfg.field, filterCfg.operator, filterCfg.value);
  const c2 = clause(filterCfg.field2, filterCfg.operator2, filterCfg.value2);

  if (c1 && c2) return [filterCfg.logic === 'OR' ? 'any' : 'all', c1, c2];
  return c1 || c2 || null;
}

function applyFilter(layerId){
  const map = state.map;
  const filterCfg = state.layers[layerId].filter;
  const fieldsList = layerId === 'bairros' ? state.fieldsBairros : state.fieldsLogradouros;
  const expr = buildFilterExpression(fieldsList, filterCfg);

  const layerIds = layerId === 'bairros'
    ? ['bairros-fill', 'bairros-line', 'bairros-label']
    : ['logradouros-line', 'logradouros-label'];
  layerIds.forEach(id => map.setFilter(id, expr));
}

function countFilterMatches(layerId){
  const filterCfg = state.layers[layerId].filter;
  const fc = state.data[layerId];
  if (!filterCfg.active) return fc.features.length;
  const fieldsList = layerId === 'bairros' ? state.fieldsBairros : state.fieldsLogradouros;

  const testClause = (field, operator, rawValue, props) => {
    if (!field || rawValue === '' || rawValue === undefined) return null;
    const fieldDef = fieldsList.find(f => f.key === field);
    const isNumber = fieldDef && fieldDef.type === 'number';
    if (isNumber){
      const num = parseFloat(rawValue);
      const v = parseFloat(props[field]);
      if (isNaN(num) || isNaN(v)) return false;
      switch (operator){
        case '>': return v > num; case '>=': return v >= num;
        case '<': return v < num; case '<=': return v <= num;
        case '==': return v === num; case '!=': return v !== num;
        default: return true;
      }
    } else {
      const v = String(props[field] ?? '').toLowerCase();
      const val = String(rawValue).toLowerCase();
      switch (operator){
        case 'contains': return v.includes(val);
        case 'equals': return v === val;
        case 'not_equals': return v !== val;
        default: return true;
      }
    }
  };

  return fc.features.filter(f => {
    const r1 = testClause(filterCfg.field, filterCfg.operator, filterCfg.value, f.properties);
    const r2 = testClause(filterCfg.field2, filterCfg.operator2, filterCfg.value2, f.properties);
    if (r1 === null && r2 === null) return true;
    if (r1 === null) return r2;
    if (r2 === null) return r1;
    return filterCfg.logic === 'OR' ? (r1 || r2) : (r1 && r2);
  }).length;
}

function setSelectedBairro(nomeBairro){
  state.map.setFilter('bairros-selected', ['==', ['get', 'BAIRRO'], nomeBairro || '__none__']);
}
function setSelectedLogradouro(cod){
  state.map.setFilter('logradouros-selected', ['==', ['get', 'cod'], cod === undefined ? -1 : cod]);
}
