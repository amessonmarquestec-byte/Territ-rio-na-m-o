
function showBairroDetail(feature){
  const p = feature.properties;
  document.getElementById('detail-title').textContent = 'Ficha do bairro';
  const body = document.getElementById('detail-body');
  body.innerHTML = `
    <div class="detail-card">
      <h3>${p.BAIRRO}</h3>
      <div class="kv-grid">
        <div class="kv-item"><span class="k">População total</span><span class="v">${formatNumber(p.Poptotal)}</span></div>
        <div class="kv-item"><span class="k">Densidade pop.</span><span class="v">${formatNumber(p.DensPop)}</span></div>
        <div class="kv-item"><span class="k">Total de famílias</span><span class="v">${formatNumber(p.TotalFam)}</span></div>
        <div class="kv-item"><span class="k">Renda per capita</span><span class="v">${formatNumber(p.RendPer_ca)}</span></div>
      </div>

      <div class="section-label">Distribuição etária (mulheres+homens)</div>
      <div class="kv-grid">
        <div class="kv-item"><span class="k">0–14 anos</span><span class="v">${formatNumber(p.F_et_0_14)}</span></div>
        <div class="kv-item"><span class="k">15–29 anos</span><span class="v">${formatNumber(p.F_et_15_29)}</span></div>
        <div class="kv-item"><span class="k">30–44 anos</span><span class="v">${formatNumber(p.F_et_30_44)}</span></div>
        <div class="kv-item"><span class="k">45–59 anos</span><span class="v">${formatNumber(p.F_et_45_59)}</span></div>
        <div class="kv-item"><span class="k">60+ anos</span><span class="v">${formatNumber(p.F_et_60)}</span></div>
        <div class="kv-item"><span class="k">Renda total</span><span class="v">${formatNumber(p.RendTotal)}</span></div>
      </div>

      <div class="section-label">Dados eleitorais</div>
      <p class="empty-state">Importe uma planilha eleitoral e associe este bairro para ver votos, meta, desempenho e histórico aqui.</p>
    </div>
  `;
  if (window.openDetailPanelMobile) window.openDetailPanelMobile();
}

function showLogradouroDetail(feature){
  const p = feature.properties;
  document.getElementById('detail-title').textContent = 'Ficha do logradouro';
  const body = document.getElementById('detail-body');
  body.innerHTML = `
    <div class="detail-card">
      <h3>${p.nome || '(sem nome)'}</h3>
      <div class="kv-grid">
        <div class="kv-item"><span class="k">Código</span><span class="v">${p.cod ?? '—'}</span></div>
        <div class="kv-item"><span class="k">Extensão (m)</span><span class="v">${formatNumber(p.Shape_Leng)}</span></div>
        <div class="kv-item"><span class="k">Projetada</span><span class="v">${p.projetada || '—'}</span></div>
        <div class="kv-item"><span class="k">Lei</span><span class="v" style="font-size:11px">${p.lei || '—'}</span></div>
      </div>
    </div>
  `;
  if (window.openDetailPanelMobile) window.openDetailPanelMobile();
}

function clearDetail(){
  document.getElementById('detail-title').textContent = 'Ficha territorial';
  document.getElementById('detail-body').innerHTML =
    '<p class="empty-state">Clique em um bairro no mapa para ver os detalhes, ou use a busca acima.</p>';
}
