
// ============================================================
// Módulo de exportação: mapa impresso (PDF/PNG) e dados (GeoJSON/CSV/XLSX).
// Limitação assumida e documentada: a exportação em SVG do mapa em si não é
// viável — o MapLibre renderiza em WebGL/raster, não em vetor navegável — por
// isso oferecemos PNG (imagem) e PDF (imagem embutida em página cartográfica).
// Os dados vetoriais (GeoJSON) continuam disponíveis integralmente na aba "Dados".
// ============================================================

function initExport(){
  document.getElementById('btn-export').addEventListener('click', () => openExportModal());
  document.getElementById('export-close').addEventListener('click', closeExportModal);
  document.getElementById('export-modal').addEventListener('click', (e) => {
    if (e.target.id === 'export-modal') closeExportModal();
  });

  document.querySelectorAll('[data-export-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-export-tab]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.exportTab;
      document.getElementById('export-tab-map').style.display = target === 'map' ? '' : 'none';
      document.getElementById('export-tab-data').style.display = target === 'data' ? '' : 'none';
    });
  });

  document.getElementById('exp-gen-pdf').addEventListener('click', () => generatePDF());
  document.getElementById('exp-gen-png').addEventListener('click', () => downloadComposedPNG());

  document.getElementById('exp-geojson').addEventListener('click', () => exportGeoJSON());
  document.getElementById('exp-csv').addEventListener('click', () => exportTabular('csv'));
  document.getElementById('exp-xlsx').addEventListener('click', () => exportTabular('xlsx'));
}

function openExportModal(){
  document.getElementById('export-modal').classList.remove('hidden');
}
function closeExportModal(){
  document.getElementById('export-modal').classList.add('hidden');
}

function readOptions(){
  return {
    title: document.getElementById('exp-title').value || 'Análise Territorial',
    subtitle: document.getElementById('exp-subtitle').value || '',
    source: document.getElementById('exp-source').value || '',
    size: document.getElementById('exp-size').value,
    orientation: document.getElementById('exp-orientation').value,
    legend: document.getElementById('exp-legend').checked,
    north: document.getElementById('exp-north').checked,
    scale: document.getElementById('exp-scale').checked,
  };
}

// ---------------------------------------------------------------
// Composição da folha (canvas) — usada tanto para PNG quanto para PDF
// ---------------------------------------------------------------
const DPI = 150;
const mmToPx = mm => Math.round(mm * DPI / 25.4);

function buildCompositionCanvas(opts){
  let pageW = opts.size === 'A3' ? 297 : 210;
  let pageH = opts.size === 'A3' ? 420 : 297;
  if (opts.orientation === 'paisagem'){ [pageW, pageH] = [pageH, pageW]; }

  const W = mmToPx(pageW), H = mmToPx(pageH);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const margin = mmToPx(8);
  const headerH = mmToPx(20);

  // ---- Cabeçalho ----
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#0B2545');
  grad.addColorStop(1, '#0F3D8C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH);

  const logoSize = mmToPx(9);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, margin, (headerH - logoSize) / 2, logoSize, logoSize, mmToPx(1.5));
  ctx.fill();
  ctx.fillStyle = '#0F3D8C';
  ctx.font = `700 ${Math.round(logoSize * 0.42)}px 'Space Grotesk', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('IT', margin + logoSize / 2, headerH / 2 + 1);

  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${mmToPx(4.6)}px 'Space Grotesk', sans-serif`;
  ctx.fillText(opts.title, margin + logoSize + mmToPx(4), headerH * 0.46);
  ctx.font = `500 ${mmToPx(2.8)}px Inter, sans-serif`;
  ctx.fillStyle = '#CFE0FF';
  ctx.fillText(opts.subtitle, margin + logoSize + mmToPx(4), headerH * 0.76);

  // ---- Área do mapa ----
  const footerH = mmToPx(16);
  const mapX = margin;
  const mapY = headerH + mmToPx(4);
  const mapAreaW = W - margin * 2;
  const mapAreaH = H - mapY - footerH - mmToPx(4);

  const rawCanvas = state.map.getCanvas();
  const rawW = rawCanvas.width, rawH = rawCanvas.height;
  const fitScale = Math.min(mapAreaW / rawW, mapAreaH / rawH);
  const drawW = rawW * fitScale, drawH = rawH * fitScale;
  const drawX = mapX + (mapAreaW - drawW) / 2;
  const drawY = mapY + (mapAreaH - drawH) / 2;

  ctx.fillStyle = '#F4F7FD';
  ctx.fillRect(mapX, mapY, mapAreaW, mapAreaH);
  ctx.drawImage(rawCanvas, drawX, drawY, drawW, drawH);
  ctx.strokeStyle = '#0F3D8C';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX + 1, mapY + 1, mapAreaW - 2, mapAreaH - 2);

  // ---- Norte ----
  if (opts.north){
    drawNorthArrow(ctx, mapX + mapAreaW - mmToPx(13), mapY + mmToPx(13), mmToPx(7));
  }

  // ---- Escala ----
  const scaleInfo = computeScale(fitScale);
  if (opts.scale && scaleInfo){
    drawScaleBar(ctx, mapX + mmToPx(6), mapY + mapAreaH - mmToPx(6), scaleInfo);
  }

  // ---- Legenda ----
  if (opts.legend){
    drawLegend(ctx, mapX + mapAreaW - mmToPx(6), mapY + mapAreaH - mmToPx(6));
  }

  // ---- Rodapé ----
  ctx.fillStyle = '#F4F7FD';
  ctx.fillRect(0, H - footerH, W, footerH);
  ctx.strokeStyle = '#D3E0FA';
  ctx.beginPath(); ctx.moveTo(0, H - footerH); ctx.lineTo(W, H - footerH); ctx.stroke();

  ctx.fillStyle = '#5B6B8C';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `500 ${mmToPx(2.5)}px Inter, sans-serif`;
  const dateStr = new Date().toLocaleDateString('pt-BR');
  const scaleStr = scaleInfo ? ` · Escala aprox. 1:${Math.round(scaleInfo.denom).toLocaleString('pt-BR')}` : '';
  ctx.fillText(opts.source, margin, H - footerH / 2 - mmToPx(2.2));
  ctx.fillText(`Gerado em ${dateStr}${scaleStr}`, margin, H - footerH / 2 + mmToPx(2.2));

  ctx.textAlign = 'right';
  ctx.fillText('Inteligência Territorial — Painel de Campanha', W - margin, H - footerH / 2);

  return canvas;
}

function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawNorthArrow(ctx, cx, cy, size){
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0B2545';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 1.15, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#0F3D8C';
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.4, cy + size * 0.5);
  ctx.lineTo(cx, cy + size * 0.2);
  ctx.lineTo(cx - size * 0.4, cy + size * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0B2545';
  ctx.font = `700 ${Math.round(size * 0.7)}px Inter, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('N', cx, cy - size * 1.25);
  ctx.restore();
}

// Calcula metros-por-pixel-de-saída no ponto atual e devolve info da escala.
function computeScale(fitScale){
  const map = state.map;
  if (!map || typeof turf === 'undefined') return null;
  const center = map.getCenter();
  const p1 = map.project(center);
  const p2Geo = map.unproject({ x: p1.x + 100, y: p1.y });
  const distMeters = turf.distance(
    [center.lng, center.lat],
    [p2Geo.lng, p2Geo.lat],
    { units: 'meters' }
  );
  const metersPerCssPixel = distMeters / 100;
  const dpr = window.devicePixelRatio || 1;
  const metersPerRawPixel = metersPerCssPixel / dpr;
  const metersPerOutputPixel = metersPerRawPixel / fitScale;
  const paperMetersPerPixel = 0.0254 / DPI;
  const denom = metersPerOutputPixel / paperMetersPerPixel;
  return { metersPerOutputPixel, denom };
}

function pickNiceLength(metersPerOutputPixel){
  const nice = [10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000,20000,25000,50000];
  const targetPx = mmToPx(30); // barra alvo ~30mm
  let best = nice[0];
  let bestDiff = Infinity;
  nice.forEach(n => {
    const px = n / metersPerOutputPixel;
    if (px >= mmToPx(15) && px <= mmToPx(45)){
      const diff = Math.abs(px - targetPx);
      if (diff < bestDiff){ bestDiff = diff; best = n; }
    }
  });
  return best;
}

function drawScaleBar(ctx, x, yBottom, scaleInfo){
  const meters = pickNiceLength(scaleInfo.metersPerOutputPixel);
  const barPx = meters / scaleInfo.metersPerOutputPixel;
  const barH = mmToPx(1.6);
  const y = yBottom - barH;

  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x - mmToPx(2), y - mmToPx(6), barPx + mmToPx(4), barH + mmToPx(9), mmToPx(1.5));
  ctx.fill();

  // barra bicolor (estilo cartográfico)
  const segments = 2;
  const segW = barPx / segments;
  for (let i = 0; i < segments; i++){
    ctx.fillStyle = i % 2 === 0 ? '#0F3D8C' : '#FFFFFF';
    ctx.strokeStyle = '#0F3D8C';
    ctx.lineWidth = 1;
    ctx.fillRect(x + i * segW, y, segW, barH);
    ctx.strokeRect(x + i * segW, y, segW, barH);
  }

  ctx.fillStyle = '#0B2545';
  ctx.font = `600 ${mmToPx(2.3)}px Inter, sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  const label = meters >= 1000 ? `${meters/1000} km` : `${meters} m`;
  ctx.fillText('0', x, y - mmToPx(1));
  ctx.textAlign = 'right';
  ctx.fillText(label, x + barPx, y - mmToPx(1));
  ctx.restore();
}

function drawLegend(ctx, xRight, yBottom){
  const layer = state.layers.bairros;
  const lines = [];
  const hollow = layer.symbology.hollow;

  if (layer.symbology.mode !== 'single'){
    const result = computeBairroSymbology(state.data.bairros, layer.symbology);
    if (result.type === 'graduated'){
      const fieldInfo = state.numericFieldsBairros.find(f => f.key === layer.symbology.field);
      lines.push({ type: 'title', text: fieldInfo ? fieldInfo.label : layer.symbology.field });
      for (let i = 1; i < result.breaks.length; i++){
        const color = result.colors[Math.min(i - 1, result.colors.length - 1)];
        lines.push({ type: hollow ? 'swatch-hollow' : 'swatch', color, text: `${formatNumber(result.breaks[i-1])} – ${formatNumber(result.breaks[i])}` });
      }
    } else if (result.type === 'categorical'){
      lines.push({ type: 'title', text: 'Bairros' });
      const MAX_ITEMS = 14;
      result.names.slice(0, MAX_ITEMS).forEach((name, i) => {
        lines.push({ type: hollow ? 'swatch-hollow' : 'swatch', color: result.colors[i], text: name });
      });
      if (result.names.length > MAX_ITEMS){
        lines.push({ type: 'note', text: `+ ${result.names.length - MAX_ITEMS} bairros (ver mapa)` });
      }
    }
  } else if (layer.visible) {
    lines.push({ type: hollow ? 'swatch-hollow' : 'swatch', color: layer.symbology.color, text: 'Bairros' });
  }
  if (state.layers.logradouros.visible){
    lines.push({ type: 'line', color: state.layers.logradouros.symbology.color, text: 'Logradouros' });
  }
  if (!lines.length) return;

  const rowH = mmToPx(4.2);
  const titleRows = lines.filter(l => l.type === 'title').length;
  const boxH = lines.length * rowH + mmToPx(4) + titleRows * mmToPx(1);
  const boxW = mmToPx(50);
  const x0 = xRight - boxW;
  const y0 = yBottom - boxH;

  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = '#D3E0FA';
  roundRect(ctx, x0, y0, boxW, boxH, mmToPx(1.5));
  ctx.fill(); ctx.stroke();

  let y = y0 + mmToPx(3);
  ctx.textBaseline = 'middle';
  lines.forEach(l => {
    if (l.type === 'title'){
      ctx.fillStyle = '#0B2545';
      ctx.font = `700 ${mmToPx(2.2)}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(l.text.toUpperCase(), x0 + mmToPx(3), y);
      y += rowH * 0.75;
      return;
    }
    if (l.type === 'note'){
      ctx.fillStyle = '#8C9AB8';
      ctx.font = `italic 500 ${mmToPx(2)}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(l.text, x0 + mmToPx(3), y);
      y += rowH;
      return;
    }
    if (l.type === 'line'){
      ctx.strokeStyle = l.color; ctx.lineWidth = mmToPx(0.8);
      ctx.beginPath(); ctx.moveTo(x0 + mmToPx(3), y); ctx.lineTo(x0 + mmToPx(7), y); ctx.stroke();
    } else if (l.type === 'swatch-hollow'){
      ctx.strokeStyle = l.color; ctx.lineWidth = mmToPx(0.7);
      ctx.strokeRect(x0 + mmToPx(3), y - mmToPx(1.6), mmToPx(4), mmToPx(3.2));
    } else {
      ctx.fillStyle = l.color;
      ctx.fillRect(x0 + mmToPx(3), y - mmToPx(1.6), mmToPx(4), mmToPx(3.2));
    }
    ctx.fillStyle = '#334066';
    ctx.font = `500 ${mmToPx(2.1)}px Inter, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(l.text, x0 + mmToPx(8.5), y);
    y += rowH;
  });
  ctx.restore();
}

// ---------------------------------------------------------------
// Geração de arquivos
// ---------------------------------------------------------------
function generatePDF(){
  window.toast('Gerando PDF...');
  setTimeout(() => {
    try {
      const opts = readOptions();
      const canvas = buildCompositionCanvas(opts);
      const { jsPDF } = window.jspdf;
      const orientationCode = opts.orientation === 'paisagem' ? 'l' : 'p';
      const pdf = new jsPDF({ orientation: orientationCode, unit: 'mm', format: opts.size.toLowerCase() });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);
      pdf.save(`mapa_${slug(opts.title)}.pdf`);
      window.toast('PDF gerado com sucesso.');
    } catch (err){
      console.error(err);
      window.toast('Erro ao gerar PDF: ' + err.message);
    }
  }, 30);
}

function downloadComposedPNG(){
  try {
    const opts = readOptions();
    const canvas = buildCompositionCanvas(opts);
    canvas.toBlob(blob => {
      downloadBlob(blob, `mapa_${slug(opts.title)}.png`);
      window.toast('PNG baixado.');
    }, 'image/png');
  } catch (err){
    console.error(err);
    window.toast('Erro ao gerar PNG: ' + err.message);
  }
}

function exportGeoJSON(){
  const layerId = document.getElementById('exp-data-layer').value;
  const fc = state.data[layerId];
  const blob = new Blob([JSON.stringify(fc)], { type: 'application/geo+json' });
  downloadBlob(blob, `${layerId}.geojson`);
  window.toast('GeoJSON exportado: ' + layerId);
}

function exportTabular(format){
  const layerId = document.getElementById('exp-data-layer').value;
  const fc = state.data[layerId];
  const rows = fc.features.map(f => f.properties);

  if (format === 'csv'){
    const csv = Papa.unparse(rows);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    downloadBlob(blob, `${layerId}.csv`);
  } else {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, layerId.slice(0, 30));
    XLSX.writeFile(wb, `${layerId}.xlsx`);
  }
  window.toast(`${format.toUpperCase()} exportado: ` + layerId);
}

function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function slug(s){
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40) || 'mapa';
}
