let currentLayerId = null;
let onApplyCallback = null;
let liveTimer = null;

function initSymbologyPanel(onApply){
  onApplyCallback = onApply;
  document.getElementById('symb-close').addEventListener('click', closeSymbologyModal);
  document.getElementById('symb-modal').addEventListener('click', (e) => {
    if (e.target.id === 'symb-modal') closeSymbologyModal();
  });
}

function liveUpdate(){
  // Aplica no mapa em tempo real (debounced) conforme o usuário mexe nos controles —
  // ao estilo do painel de simbologia do ArcGIS Pro, sem precisar clicar em nada pra ver o resultado.
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    onApplyCallback(currentLayerId);
    renderMiniLegend();
    updateFilterCount();
  }, 120);
}

function operatorOptions(type){
  return type === 'number'
    ? [['>','maior que'],['>=','maior ou igual a'],['<','menor que'],['<=','menor ou igual a'],['==','igual a'],['!=','diferente de']]
    : [['contains','contém'],['equals','é igual a'],['not_equals','é diferente de']];
}

// ---------------------------------------------------------------
// Modal principal com abas
// ---------------------------------------------------------------
function openSymbologyModal(layerId){
  currentLayerId = layerId;
  const layer = state.layers[layerId];
  document.getElementById('symb-title').textContent = `Estilo da camada — ${layer.label}`;
  const body = document.getElementById('symb-body');

  body.innerHTML = `
    <div class="style-tabs">
      <button data-tab="symbology" class="active">🎨 Simbologia</button>
      <button data-tab="labels">🏷 Rótulos</button>
      <button data-tab="filter">🔎 Filtro</button>
    </div>
    <div class="style-tabpanel" data-tabpanel="symbology"></div>
    <div class="style-tabpanel" data-tabpanel="labels" style="display:none"></div>
    <div class="style-tabpanel" data-tabpanel="filter" style="display:none"></div>
    <button class="btn-primary full" id="symb-apply" style="margin-top:14px">Concluído</button>
  `;

  body.querySelectorAll('.style-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      body.querySelectorAll('.style-tabs button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      body.querySelectorAll('.style-tabpanel').forEach(p => {
        p.style.display = p.dataset.tabpanel === btn.dataset.tab ? '' : 'none';
      });
    });
  });

  renderSymbologyTab(layerId, body.querySelector('[data-tabpanel=symbology]'));
  renderLabelsTab(layerId, body.querySelector('[data-tabpanel=labels]'));
  renderFilterTab(layerId, body.querySelector('[data-tabpanel=filter]'));

  document.getElementById('symb-apply').addEventListener('click', () => {
    onApplyCallback(layerId);
    closeSymbologyModal();
  });

  document.getElementById('symb-modal').classList.remove('hidden');
}

function closeSymbologyModal(){
  document.getElementById('symb-modal').classList.add('hidden');
}

// ---------------------------------------------------------------
// Aba: Simbologia
// ---------------------------------------------------------------
function renderSymbologyTab(layerId, panel){
  const layer = state.layers[layerId];
  const cfg = layer.symbology;

  if (layerId === 'bairros'){
    panel.innerHTML = `
      <div class="seg-control" id="seg-mode">
        <button data-val="single" class="${cfg.mode==='single'?'active':''}">Cor única</button>
        <button data-val="graduated" class="${cfg.mode==='graduated'?'active':''}">Por quantidade</button>
        <button data-val="categorical" class="${cfg.mode==='categorical'?'active':''}">Cores por bairro</button>
      </div>

      <div id="group-color" class="symb-section" style="${cfg.mode!=='single'?'display:none':''}">
        <div class="field-group">
          <label>Cor de preenchimento</label>
          <input type="color" id="symb-color" value="${cfg.color}">
        </div>
      </div>

      <div id="group-graduated" class="symb-section" style="${cfg.mode!=='graduated'?'display:none':''}">
        <div class="field-group">
          <label>Campo (quantidade)</label>
          <select id="symb-field">
            ${state.numericFieldsBairros.map(f => `<option value="${f.key}" ${f.key===cfg.field?'selected':''}>${f.label}</option>`).join('')}
          </select>
        </div>
        <div class="two-col">
          <div class="field-group">
            <label>Classificação</label>
            <select id="symb-method">
              <option value="jenks" ${cfg.method==='jenks'?'selected':''}>Quebras naturais (Jenks)</option>
              <option value="quantile" ${cfg.method==='quantile'?'selected':''}>Quantil</option>
              <option value="equal" ${cfg.method==='equal'?'selected':''}>Intervalos iguais</option>
              <option value="stddev" ${cfg.method==='stddev'?'selected':''}>Desvio padrão</option>
            </select>
          </div>
          <div class="field-group">
            <label>Classes: <span id="symb-classes-val">${cfg.classes}</span></label>
            <input type="range" min="3" max="9" step="1" id="symb-classes" value="${cfg.classes}">
          </div>
        </div>
        <div class="field-group">
          <label>Rampa de cor</label>
          <div class="ramp-grid" id="ramp-grid">
            ${Object.entries(COLOR_RAMPS).map(([key, r]) => `
              <div class="ramp-swatch ${cfg.rampKey===key?'active':''}" data-ramp="${key}" title="${r.label}">
                <div class="ramp-bar" style="background:${rampCssGradient(key)}"></div>
                <span>${r.label}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <div id="group-categorical" class="symb-section" style="${cfg.mode!=='categorical'?'display:none':''}">
        <div class="field-group">
          <label>Paleta</label>
          <div class="seg-control" id="seg-palette">
            ${Object.entries(CATEGORICAL_PALETTES).map(([key, p]) => `
              <button data-val="${key}" class="${cfg.categoricalPalette===key?'active':''}">${p.label}</button>`).join('')}
          </div>
        </div>
        <div class="palette-preview" id="palette-preview"></div>
        <p class="hint" style="margin-top:8px">Cada bairro recebe uma cor distinta e estável da paleta escolhida.</p>
      </div>

      <div class="field-group outline-group">
        <label>Contorno</label>
        <div class="two-col">
          <input type="color" id="symb-outline-color" value="${cfg.outlineColor}" title="Cor do contorno">
          <select id="symb-outline-style">
            <option value="solid" ${cfg.outlineStyle==='solid'?'selected':''}>Contínuo</option>
            <option value="dashed" ${cfg.outlineStyle==='dashed'?'selected':''}>Tracejado</option>
            <option value="dotted" ${cfg.outlineStyle==='dotted'?'selected':''}>Pontilhado</option>
          </select>
        </div>
        <div class="range-inline" style="margin-top:8px">
          <input type="range" min="0.4" max="4" step="0.2" id="symb-outline-width" value="${cfg.outlineWidth}">
          <span id="symb-outline-width-val">${cfg.outlineWidth}px</span>
        </div>
        <label class="checkbox-inline" style="margin-top:10px">
          <input type="checkbox" id="symb-hollow" ${cfg.hollow?'checked':''}>
          Bordas vazadas (sem preenchimento, só contorno colorido)
        </label>
      </div>

      <div class="section-label" style="margin-top:16px">Prévia da legenda</div>
      <div id="mini-legend" class="mini-legend"></div>
    `;

    wireSegControl(panel.querySelector('#seg-mode'), (val) => {
      cfg.mode = val;
      panel.querySelector('#group-color').style.display = val === 'single' ? '' : 'none';
      panel.querySelector('#group-graduated').style.display = val === 'graduated' ? '' : 'none';
      panel.querySelector('#group-categorical').style.display = val === 'categorical' ? '' : 'none';
      liveUpdate();
    });

    panel.querySelector('#symb-color').addEventListener('input', (e) => { cfg.color = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-field').addEventListener('change', (e) => { cfg.field = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-method').addEventListener('change', (e) => { cfg.method = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-classes').addEventListener('input', (e) => {
      cfg.classes = parseInt(e.target.value, 10);
      panel.querySelector('#symb-classes-val').textContent = cfg.classes;
      liveUpdate();
    });

    panel.querySelectorAll('.ramp-swatch').forEach(el => {
      el.addEventListener('click', () => {
        cfg.rampKey = el.dataset.ramp;
        panel.querySelectorAll('.ramp-swatch').forEach(s => s.classList.remove('active'));
        el.classList.add('active');
        liveUpdate();
      });
    });

    wireSegControl(panel.querySelector('#seg-palette'), (val) => { cfg.categoricalPalette = val; renderPalettePreview(cfg, panel); liveUpdate(); });
    renderPalettePreview(cfg, panel);

    panel.querySelector('#symb-outline-color').addEventListener('input', (e) => { cfg.outlineColor = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-outline-style').addEventListener('change', (e) => { cfg.outlineStyle = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-outline-width').addEventListener('input', (e) => {
      cfg.outlineWidth = parseFloat(e.target.value);
      panel.querySelector('#symb-outline-width-val').textContent = cfg.outlineWidth + 'px';
      liveUpdate();
    });
    panel.querySelector('#symb-hollow').addEventListener('change', (e) => { cfg.hollow = e.target.checked; liveUpdate(); });

    renderMiniLegend();

  } else {
    panel.innerHTML = `
      <div class="field-group">
        <label>Cor da linha</label>
        <input type="color" id="symb-color" value="${cfg.color}">
      </div>
      <div class="field-group">
        <label>Estilo da linha</label>
        <select id="symb-outline-style">
          <option value="solid" ${cfg.outlineStyle==='solid'?'selected':''}>Contínuo</option>
          <option value="dashed" ${cfg.outlineStyle==='dashed'?'selected':''}>Tracejado</option>
          <option value="dotted" ${cfg.outlineStyle==='dotted'?'selected':''}>Pontilhado</option>
        </select>
      </div>
    `;
    panel.querySelector('#symb-color').addEventListener('input', (e) => { cfg.color = e.target.value; liveUpdate(); });
    panel.querySelector('#symb-outline-style').addEventListener('change', (e) => { cfg.outlineStyle = e.target.value; liveUpdate(); });
  }
}

function wireSegControl(el, onChange){
  el.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      el.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onChange(btn.dataset.val);
    });
  });
}

function renderPalettePreview(cfg, panel){
  const el = panel.querySelector('#palette-preview');
  if (!el) return;
  const palette = CATEGORICAL_PALETTES[cfg.categoricalPalette] || CATEGORICAL_PALETTES.vibrant;
  el.innerHTML = palette.colors.slice(0, 12).map(c => `<span class="mini-swatch" style="background:${c}"></span>`).join('');
}

function renderMiniLegend(){
  const el = document.querySelector('#mini-legend');
  if (!el || currentLayerId !== 'bairros') return;
  const cfg = state.layers.bairros.symbology;
  const result = computeBairroSymbology(state.data.bairros, cfg);

  if (result.type === 'single'){
    el.innerHTML = `<div class="legend-row"><span class="legend-swatch" style="background:${cfg.color}"></span><span>Todos os bairros</span></div>`;
    return;
  }
  if (result.type === 'graduated'){
    el.innerHTML = result.breaks.slice(1).map((b, i) => {
      const color = result.colors[Math.min(i, result.colors.length-1)];
      const swatch = cfg.hollow ? `style="border-color:${color}" class="legend-swatch legend-swatch-hollow"` : `style="background:${color}" class="legend-swatch"`;
      return `<div class="legend-row"><span ${swatch}></span><span>${formatNumber(result.breaks[i])} – ${formatNumber(b)}</span></div>`;
    }).join('');
    return;
  }
  const sample = result.names.slice(0, 8);
  el.innerHTML = sample.map((name, i) => {
    const color = result.colors[i];
    const swatch = cfg.hollow ? `style="border-color:${color}" class="legend-swatch legend-swatch-hollow"` : `style="background:${color}" class="legend-swatch"`;
    return `<div class="legend-row"><span ${swatch}></span><span>${name}</span></div>`;
  }).join('') + (result.names.length > 8 ? `<div class="legend-row"><span></span><span class="hint" style="margin:0">+ ${result.names.length - 8} bairros</span></div>` : '');
}

// ---------------------------------------------------------------
// Aba: Rótulos
// ---------------------------------------------------------------
function renderLabelsTab(layerId, panel){
  const layer = state.layers[layerId];
  const cfg = layer.labels;
  const fieldsList = layerId === 'bairros' ? state.fieldsBairros : state.fieldsLogradouros;

  panel.innerHTML = `
    <label class="checkbox-inline" style="margin-bottom:14px">
      <input type="checkbox" id="lbl-visible" ${layer.labelsVisible?'checked':''}>
      Mostrar rótulos nesta camada
    </label>

    <div class="field-group">
      <label>Campo do rótulo</label>
      <select id="lbl-field">
        ${fieldsList.map(f => `<option value="${f.key}" ${f.key===cfg.field?'selected':''}>${f.label}</option>`).join('')}
      </select>
    </div>

    <div class="two-col">
      <div class="field-group">
        <label>Tamanho: <span id="lbl-size-val">${cfg.size}px</span></label>
        <input type="range" min="8" max="20" step="1" id="lbl-size" value="${cfg.size}">
      </div>
      <div class="field-group">
        <label>Cor do texto</label>
        <input type="color" id="lbl-color" value="${cfg.color}">
      </div>
    </div>

    <div class="two-col">
      <div class="field-group">
        <label>Cor do halo</label>
        <input type="color" id="lbl-halo-color" value="${cfg.haloColor}">
      </div>
      <div class="field-group">
        <label>Espessura do halo: <span id="lbl-halo-val">${cfg.haloWidth}px</span></label>
        <input type="range" min="0" max="3" step="0.2" id="lbl-halo-width" value="${cfg.haloWidth}">
      </div>
    </div>

    <div class="field-group">
      <label>Mostrar rótulos a partir do zoom: <span id="lbl-minzoom-val">${cfg.minZoom}</span></label>
      <input type="range" min="0" max="18" step="1" id="lbl-minzoom" value="${cfg.minZoom}">
      <p class="hint">Evita poluir o mapa com nomes quando ele está bem afastado — ${layerId==='logradouros' ? 'útil sobretudo para logradouros, com quase 2.900 elementos.' : 'ajuste conforme a densidade dos seus bairros.'}</p>
    </div>
  `;

  panel.querySelector('#lbl-visible').addEventListener('change', (e) => {
    layer.labelsVisible = e.target.checked;
    setLabelsVisible(layerId, e.target.checked);
  });
  panel.querySelector('#lbl-field').addEventListener('change', (e) => { cfg.field = e.target.value; liveUpdate(); });
  panel.querySelector('#lbl-size').addEventListener('input', (e) => {
    cfg.size = parseInt(e.target.value, 10);
    panel.querySelector('#lbl-size-val').textContent = cfg.size + 'px';
    liveUpdate();
  });
  panel.querySelector('#lbl-color').addEventListener('input', (e) => { cfg.color = e.target.value; liveUpdate(); });
  panel.querySelector('#lbl-halo-color').addEventListener('input', (e) => { cfg.haloColor = e.target.value; liveUpdate(); });
  panel.querySelector('#lbl-halo-width').addEventListener('input', (e) => {
    cfg.haloWidth = parseFloat(e.target.value);
    panel.querySelector('#lbl-halo-val').textContent = cfg.haloWidth + 'px';
    liveUpdate();
  });
  panel.querySelector('#lbl-minzoom').addEventListener('input', (e) => {
    cfg.minZoom = parseInt(e.target.value, 10);
    panel.querySelector('#lbl-minzoom-val').textContent = cfg.minZoom;
    liveUpdate();
  });
}

// ---------------------------------------------------------------
// Aba: Filtro por atributo
// ---------------------------------------------------------------
function renderFilterTab(layerId, panel){
  const layer = state.layers[layerId];
  const cfg = layer.filter;
  const fieldsList = layerId === 'bairros' ? state.fieldsBairros : state.fieldsLogradouros;

  const fieldOptions = (selected) => fieldsList.map(f => `<option value="${f.key}" ${f.key===selected?'selected':''}>${f.label}</option>`).join('');
  const opOptions = (field, selected) => {
    const fieldDef = fieldsList.find(f => f.key === field) || fieldsList[0];
    return operatorOptions(fieldDef.type).map(([k,l]) => `<option value="${k}" ${k===selected?'selected':''}>${l}</option>`).join('');
  };

  panel.innerHTML = `
    <label class="checkbox-inline" style="margin-bottom:14px">
      <input type="checkbox" id="flt-active" ${cfg.active?'checked':''}>
      Ativar filtro nesta camada
    </label>

    <div class="filter-condition">
      <div class="two-col">
        <div class="field-group">
          <label>Campo</label>
          <select id="flt-field">${fieldOptions(cfg.field)}</select>
        </div>
        <div class="field-group">
          <label>Operador</label>
          <select id="flt-operator">${opOptions(cfg.field, cfg.operator)}</select>
        </div>
      </div>
      <div class="field-group">
        <label>Valor</label>
        <input type="text" id="flt-value" value="${cfg.value ?? ''}" placeholder="ex.: 5000">
      </div>
    </div>

    <div class="field-group">
      <div class="seg-control" id="seg-logic">
        <button data-val="AND" class="${cfg.logic!=='OR'?'active':''}">E (as duas)</button>
        <button data-val="OR" class="${cfg.logic==='OR'?'active':''}">OU (qualquer uma)</button>
      </div>
    </div>

    <div class="filter-condition">
      <div class="two-col">
        <div class="field-group">
          <label>Campo 2 (opcional)</label>
          <select id="flt-field2">
            <option value="">— nenhum —</option>
            ${fieldOptions(cfg.field2)}
          </select>
        </div>
        <div class="field-group">
          <label>Operador</label>
          <select id="flt-operator2">${opOptions(cfg.field2 || fieldsList[0].key, cfg.operator2)}</select>
        </div>
      </div>
      <div class="field-group">
        <label>Valor 2</label>
        <input type="text" id="flt-value2" value="${cfg.value2 ?? ''}" placeholder="ex.: Centro">
      </div>
    </div>

    <div class="filter-status" id="filter-status">—</div>
    <button class="btn-secondary full" id="flt-clear" style="margin-top:8px">Limpar filtro</button>
  `;

  const refreshOperators = (fieldSelect, opSelect, currentOp) => {
    opSelect.innerHTML = opOptions(fieldSelect.value, currentOp);
  };

  panel.querySelector('#flt-active').addEventListener('change', (e) => { cfg.active = e.target.checked; liveUpdate(); });
  panel.querySelector('#flt-field').addEventListener('change', (e) => {
    cfg.field = e.target.value;
    refreshOperators(e.target, panel.querySelector('#flt-operator'), cfg.operator);
    cfg.operator = panel.querySelector('#flt-operator').value;
    liveUpdate();
  });
  panel.querySelector('#flt-operator').addEventListener('change', (e) => { cfg.operator = e.target.value; liveUpdate(); });
  panel.querySelector('#flt-value').addEventListener('input', (e) => { cfg.value = e.target.value; liveUpdate(); });

  wireSegControl(panel.querySelector('#seg-logic'), (val) => { cfg.logic = val; liveUpdate(); });

  panel.querySelector('#flt-field2').addEventListener('change', (e) => {
    cfg.field2 = e.target.value;
    if (e.target.value) refreshOperators(e.target, panel.querySelector('#flt-operator2'), cfg.operator2);
    cfg.operator2 = panel.querySelector('#flt-operator2').value;
    liveUpdate();
  });
  panel.querySelector('#flt-operator2').addEventListener('change', (e) => { cfg.operator2 = e.target.value; liveUpdate(); });
  panel.querySelector('#flt-value2').addEventListener('input', (e) => { cfg.value2 = e.target.value; liveUpdate(); });

  panel.querySelector('#flt-clear').addEventListener('click', () => {
    cfg.active = false; cfg.value = ''; cfg.value2 = ''; cfg.field2 = '';
    renderFilterTab(layerId, panel);
    liveUpdate();
  });

  updateFilterCount();
}

function updateFilterCount(){
  const el = document.getElementById('filter-status');
  if (!el || !currentLayerId) return;
  const total = state.data[currentLayerId].features.length;
  const cfg = state.layers[currentLayerId].filter;
  if (!cfg.active){
    el.textContent = `Filtro inativo — mostrando todos os ${total} elementos.`;
    return;
  }
  const count = countFilterMatches(currentLayerId);
  el.textContent = `${count} de ${total} elementos visíveis com o filtro atual.`;
}
