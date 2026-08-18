function renderLegend(layerId){
  const layer = state.layers[layerId];
  const box = document.getElementById('legend-box');
  const title = document.getElementById('legend-title');
  const body = document.getElementById('legend-body');

  if (layerId !== 'bairros' || layer.symbology.mode === 'single'){
    box.classList.add('hidden');
    return;
  }

  const result = computeBairroSymbology(state.data.bairros, layer.symbology);
  const hollow = layer.symbology.hollow;

  if (result.type === 'categorical'){
    title.textContent = hollow ? 'Bairros (contorno)' : 'Bairros (cores distintas)';
    body.innerHTML = '';
    body.classList.add('legend-scroll');
    result.names.forEach((name, i) => {
      const row = document.createElement('div');
      row.className = 'legend-row';
      const color = result.colors[i];
      const swatchClass = hollow ? 'legend-swatch legend-swatch-hollow' : 'legend-swatch';
      row.innerHTML = `<span class="${swatchClass}" style="${hollow ? `border-color:${color}` : `background:${color}`}"></span>
        <span>${name}</span>`;
      body.appendChild(row);
    });
    box.classList.remove('hidden');
    return;
  }

  // graduated
  body.classList.remove('legend-scroll');
  const fieldInfo = state.numericFieldsBairros.find(f => f.key === layer.symbology.field);
  title.textContent = fieldInfo ? fieldInfo.label : layer.symbology.field;

  body.innerHTML = '';
  for (let i = 1; i < result.breaks.length; i++){
    const row = document.createElement('div');
    row.className = 'legend-row';
    const color = result.colors[Math.min(i-1, result.colors.length-1)];
    const swatchClass = hollow ? 'legend-swatch legend-swatch-hollow' : 'legend-swatch';
    row.innerHTML = `<span class="${swatchClass}" style="${hollow ? `border-color:${color}` : `background:${color}`}"></span>
      <span>${formatNumber(result.breaks[i-1])} – ${formatNumber(result.breaks[i])}</span>`;
    body.appendChild(row);
  }
  box.classList.remove('hidden');
}

function hideLegend(){
  document.getElementById('legend-box').classList.add('hidden');
}
