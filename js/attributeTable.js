
let activeLayer = 'bairros';
let filterText = '';

const FIELDS = {
  bairros: ['BAIRRO','Poptotal','DensPop','TotalFam','RendTotal','RendPer_ca'],
  logradouros: ['cod','nome','lei','projetada','Shape_Leng']
};

function initAttributeTable(){
  document.getElementById('btn-attr-table').addEventListener('click', () => openAttrModal('bairros'));
  document.getElementById('attr-close').addEventListener('click', closeAttrModal);
  document.getElementById('attr-modal').addEventListener('click', (e) => {
    if (e.target.id === 'attr-modal') closeAttrModal();
  });
  document.querySelectorAll('.modal-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeLayer = tab.dataset.layer;
      renderTable();
    });
  });
  document.getElementById('attr-filter').addEventListener('input', (e) => {
    filterText = e.target.value.toLowerCase();
    renderTable();
  });
}

function openAttrModal(layerId){
  activeLayer = layerId;
  document.querySelectorAll('.modal-tab').forEach(t => t.classList.toggle('active', t.dataset.layer === layerId));
  document.getElementById('attr-filter').value = '';
  filterText = '';
  renderTable();
  document.getElementById('attr-modal').classList.remove('hidden');
}

function closeAttrModal(){
  document.getElementById('attr-modal').classList.add('hidden');
}

function renderTable(){
  const fc = state.data[activeLayer];
  const fields = FIELDS[activeLayer];
  const thead = document.querySelector('#attr-table thead');
  const tbody = document.querySelector('#attr-table tbody');

  thead.innerHTML = `<tr>${fields.map(f => `<th>${f}</th>`).join('')}</tr>`;

  let feats = fc.features;
  if (filterText){
    feats = feats.filter(f => fields.some(fl => String(f.properties[fl] ?? '').toLowerCase().includes(filterText)));
  }

  tbody.innerHTML = feats.slice(0, 800).map((f, idx) => {
    const cells = fields.map(fl => {
      let v = f.properties[fl];
      if (typeof v === 'number') v = v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
      return `<td>${v ?? ''}</td>`;
    }).join('');
    return `<tr data-idx="${idx}">${cells}</tr>`;
  }).join('');

  tbody.querySelectorAll('tr').forEach((row, i) => {
    row.addEventListener('click', () => {
      const feature = feats[i];
      closeAttrModal();
      zoomToFeature(state.map, feature);
      if (activeLayer === 'bairros'){
        setSelectedBairro(feature.properties.BAIRRO);
        showBairroDetail(feature);
      } else {
        setSelectedLogradouro(feature.properties.cod);
        showLogradouroDetail(feature);
      }
    });
  });
}
