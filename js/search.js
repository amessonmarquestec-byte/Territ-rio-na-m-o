
function initSearch(){
  const input = document.getElementById('global-search');
  const results = document.getElementById('search-results');

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2){ results.classList.add('hidden'); return; }

    const bairros = state.data.bairros.features
      .filter(f => (f.properties.BAIRRO || '').toLowerCase().includes(q))
      .slice(0, 8);

    const logradouros = state.data.logradouros.features
      .filter(f => (f.properties.nome || '').toLowerCase().includes(q))
      .slice(0, 8);

    if (bairros.length === 0 && logradouros.length === 0){
      results.innerHTML = '<div class="search-empty">Nenhum resultado encontrado.</div>';
      results.classList.remove('hidden');
      return;
    }

    let html = '';
    if (bairros.length){
      html += '<div class="search-group-title">Bairros</div>';
      html += bairros.map((f,i) => `<div class="search-item" data-type="bairro" data-idx="${i}"><span>${f.properties.BAIRRO}</span><span class="tag">bairro</span></div>`).join('');
    }
    if (logradouros.length){
      html += '<div class="search-group-title">Logradouros</div>';
      html += logradouros.map((f,i) => `<div class="search-item" data-type="logradouro" data-idx="${i}"><span>${f.properties.nome}</span><span class="tag">${f.properties.cod ?? ''}</span></div>`).join('');
    }
    results.innerHTML = html;
    results.classList.remove('hidden');

    results.querySelectorAll('.search-item').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.dataset.idx, 10);
        if (item.dataset.type === 'bairro'){
          const f = bairros[idx];
          zoomToFeature(state.map, f);
          setSelectedBairro(f.properties.BAIRRO);
          setSelectedLogradouro();
          showBairroDetail(f);
        } else {
          const f = logradouros[idx];
          zoomToFeature(state.map, f);
          setSelectedLogradouro(f.properties.cod);
          setSelectedBairro();
          showLogradouroDetail(f);
        }
        results.classList.add('hidden');
        input.value = item.querySelector('span').textContent;
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) results.classList.add('hidden');
  });
}
