
function layerSwatchStyle(layer){
  if (layer.id !== 'bairros') return `background:${layer.symbology.color}`;
  const cfg = layer.symbology;
  if (cfg.mode === 'graduated') return `background:${rampCssGradient(cfg.rampKey)}`;
  if (cfg.mode === 'categorical'){
    const palette = CATEGORICAL_PALETTES[cfg.categoricalPalette] || CATEGORICAL_PALETTES.vibrant;
    return `background:linear-gradient(90deg, ${palette.colors.slice(0,5).join(',')})`;
  }
  return `background:${cfg.color}`;
}

function renderLayerPanel(){
  const list = document.getElementById('layer-list');
  list.innerHTML = '';

  Object.values(state.layers).forEach(layer => {
    const el = document.createElement('div');
    el.className = 'layer-item' + (layer.visible ? '' : '');
    const swatchStyle = layerSwatchStyle(layer);
    el.innerHTML = `
      <div class="layer-item-head">
        <span class="chev">▶</span>
        <span class="swatch" style="${swatchStyle}"></span>
        <span class="lname">${layer.label}</span>
        <label class="switch" onclick="event.stopPropagation()">
          <input type="checkbox" ${layer.visible ? 'checked' : ''} data-toggle="${layer.id}">
          <span class="switch-track"></span>
        </label>
      </div>
      <div class="layer-item-body">
        <div class="layer-row">
          <span>Transparência</span>
          <input type="range" min="0" max="1" step="0.05" value="${layer.opacity}" data-opacity="${layer.id}">
        </div>
        <div class="layer-row">
          <span>Rótulos</span>
          <label class="switch">
            <input type="checkbox" ${layer.labelsVisible ? 'checked' : ''} data-labels="${layer.id}">
            <span class="switch-track"></span>
          </label>
        </div>
        <div class="layer-btn-row">
          <button class="mini-btn" data-symb="${layer.id}">Estilo${layer.filter.active ? ' <span class=\'filter-dot\'></span>' : ''}</button>
          <button class="mini-btn" data-table="${layer.id}">Tabela</button>
          <button class="mini-btn" data-zoom="${layer.id}">Zoom</button>
        </div>
      </div>
    `;
    list.appendChild(el);

    el.querySelector('.layer-item-head').addEventListener('click', (e) => {
      if (e.target.closest('.switch')) return;
      el.classList.toggle('open');
    });
  });

  // Eventos
  list.querySelectorAll('[data-toggle]').forEach(inp => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.toggle;
      state.layers[id].visible = inp.checked;
      setLayerVisibility(id, inp.checked);
    });
  });
  list.querySelectorAll('[data-opacity]').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.opacity;
      state.layers[id].opacity = parseFloat(inp.value);
      setLayerOpacity(id, parseFloat(inp.value));
    });
  });
  list.querySelectorAll('[data-labels]').forEach(inp => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.labels;
      state.layers[id].labelsVisible = inp.checked;
      setLabelsVisible(id, inp.checked);
    });
  });
  list.querySelectorAll('[data-symb]').forEach(btn => {
    btn.addEventListener('click', () => openSymbologyModal(btn.dataset.symb));
  });
  list.querySelectorAll('[data-table]').forEach(btn => {
    btn.addEventListener('click', () => openAttrModal(btn.dataset.table));
  });
  list.querySelectorAll('[data-zoom]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.zoom;
      fitToData(state.map, state.data[id]);
    });
  });
}

function refreshSwatch(layerId){
  applySymbology(layerId);
  applyLabelStyle(layerId);
  applyFilter(layerId);
  if (layerId === 'bairros' && state.layers.bairros.symbology.mode !== 'single'){
    renderLegend(layerId);
  } else if (layerId === 'bairros') {
    hideLegend();
  }
  renderLayerPanel();
}
