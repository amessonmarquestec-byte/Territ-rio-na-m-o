
async function boot(){
  toast('Carregando base geográfica...');
  await initMap();
  document.dispatchEvent(new Event('map-ready-internal'));

  renderLayerPanel();
  applySymbology('bairros');
  applySymbology('logradouros');

  initSymbologyPanel((layerId) => refreshSwatch(layerId));
  initAttributeTable();
  initSearch();
  initMeasure();
  initImport();
  initExport();
  initBasemapControl();
  initMobileUI();

  wireMapClicks();
  updateIndicators();
  toast('Base carregada: ' + state.data.bairros.features.length + ' bairros, ' + state.data.logradouros.features.length + ' logradouros.');
}

function wireMapClicks(){
  const map = state.map;

  map.on('click', 'bairros-fill', (e) => {
    if (!e.features.length) return;
    const f = e.features[0];
    setSelectedBairro(f.properties.BAIRRO);
    setSelectedLogradouro();
    showBairroDetail(f);
  });

  map.on('click', 'logradouros-line', (e) => {
    if (!e.features.length) return;
    const f = e.features[0];
    setSelectedLogradouro(f.properties.cod);
    setSelectedBairro();
    showLogradouroDetail(f);
  });

  map.on('click', (e) => {
    const feats = map.queryRenderedFeatures(e.point, { layers: ['bairros-fill', 'logradouros-line'] });
    if (feats.length === 0){
      setSelectedBairro();
      setSelectedLogradouro();
      clearDetail();
    }
  });

  // Popup leve em hover para bairros
  const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'hover-popup' });
  map.on('mousemove', 'bairros-fill', (e) => {
    if (!e.features.length) return;
    const p = e.features[0].properties;
    popup.setLngLat(e.lngLat)
      .setHTML(`<strong>${p.BAIRRO}</strong><br/>População: ${formatNumber(p.Poptotal)}`)
      .addTo(map);
  });
  map.on('mouseleave', 'bairros-fill', () => popup.remove());
}

function updateIndicators(){
  const bairros = state.data.bairros.features;
  const totalPop = bairros.reduce((s,f) => s + (f.properties.Poptotal || 0), 0);
  document.getElementById('ind-bairros').textContent = bairros.length;
  document.getElementById('ind-pop').textContent = formatNumber(totalPop);
  document.getElementById('ind-logr').textContent = state.data.logradouros.features.length;
}

// ---------- Menu mobile (painéis off-canvas) ----------
function initMobileUI(){
  const backdrop = document.getElementById('panel-backdrop');
  const layerPanelEl = document.getElementById('layer-panel');
  const detailPanelEl = document.getElementById('detail-panel');

  function closeAllPanels(){
    layerPanelEl.classList.remove('open');
    detailPanelEl.classList.remove('open');
    backdrop.classList.add('hidden');
  }

  document.getElementById('btn-layers-toggle').addEventListener('click', () => {
    detailPanelEl.classList.remove('open');
    layerPanelEl.classList.toggle('open');
    backdrop.classList.toggle('hidden', !layerPanelEl.classList.contains('open'));
  });

  document.querySelectorAll('[data-close-panel]').forEach(btn => {
    btn.addEventListener('click', () => closeAllPanels());
  });

  backdrop.addEventListener('click', closeAllPanels);

  // Expor para os módulos de seleção (detailPanel.js) abrirem o painel direito no mobile
  window.openDetailPanelMobile = function(){
    layerPanelEl.classList.remove('open');
    detailPanelEl.classList.add('open');
    backdrop.classList.remove('hidden');
  };
}

let toastTimer = null;
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}
window.toast = toast;

boot().catch(err => {
  console.error(err);
  toast('Erro ao carregar a aplicação: ' + err.message);
});
