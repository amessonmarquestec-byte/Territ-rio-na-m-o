// Controle de seleção de mapa-base (canto do mapa).

function initBasemapControl(){
  const btn = document.getElementById('btn-basemap');
  const panel = document.getElementById('basemap-panel');

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('hidden');
  });

  panel.querySelectorAll('[data-basemap]').forEach(item => {
    item.addEventListener('click', () => {
      setBasemap(item.dataset.basemap);
      panel.querySelectorAll('[data-basemap]').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      panel.classList.add('hidden');
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.basemap-control')) panel.classList.add('hidden');
  });
}
