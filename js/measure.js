
let active = false;
let points = [];

function initMeasure(){
  const btn = document.getElementById('btn-measure');
  const box = document.getElementById('measure-box');
  const valueEl = document.getElementById('measure-value');
  const clearBtn = document.getElementById('measure-clear');

  btn.addEventListener('click', () => {
    active = !active;
    btn.style.background = active ? 'rgba(255,255,255,0.4)' : '';
    if (active){
      box.classList.remove('hidden');
      points = [];
      updateLine();
    } else {
      box.classList.add('hidden');
      clearMeasure();
    }
  });

  clearBtn.addEventListener('click', clearMeasure);

  function clearMeasure(){
    points = [];
    updateLine();
    valueEl.textContent = '0 m';
  }

  state.map && attachClick();
  document.addEventListener('map-ready-internal', attachClick);

  function attachClick(){
    if (!state.map) return;
    state.map.on('click', (e) => {
      if (!active) return;
      points.push([e.lngLat.lng, e.lngLat.lat]);
      updateLine();
      if (points.length > 1){
        const line = turf.lineString(points);
        const len = turf.length(line, { units: 'meters' });
        valueEl.textContent = len > 1000 ? (len/1000).toFixed(2) + ' km' : Math.round(len) + ' m';
      }
    });
  }

  function updateLine(){
    const map = state.map;
    if (!map) return;
    const data = { type: 'FeatureCollection', features: points.length > 1 ? [{ type:'Feature', geometry:{ type:'LineString', coordinates: points }, properties:{} }] : [] };
    if (!map.getSource('measure-src')){
      map.addSource('measure-src', { type: 'geojson', data });
      map.addLayer({ id: 'measure-line', type: 'line', source: 'measure-src',
        paint: { 'line-color': '#FF7A1A', 'line-width': 2.5, 'line-dasharray': [2,1] } });
      map.addLayer({ id: 'measure-points', type: 'circle', source: 'measure-src',
        filter: ['==', '$type', 'Point'],
        paint: { 'circle-radius': 4, 'circle-color': '#FF7A1A' } });
    } else {
      map.getSource('measure-src').setData(data);
    }
  }
}
