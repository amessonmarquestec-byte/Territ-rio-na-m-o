
// Importação de planilha eleitoral (CSV/XLSX).
// MVP funcional da Fase 2: lê a planilha, tenta detectar automaticamente a coluna
// que corresponde ao nome do bairro (maior taxa de correspondência com os polígonos),
// associa os demais campos numéricos aos bairros e os disponibiliza para simbologia,
// ranking (Fase 3) e indicadores.

function initImport(){
  const btn = document.getElementById('btn-import');
  const input = document.getElementById('file-import');
  btn.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const rows = await parseFile(file);
      processRows(rows, file.name);
    } catch (err){
      console.error(err);
      window.toast('Erro ao ler a planilha: ' + err.message);
    }
    input.value = '';
  });
}

function parseFile(file){
  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'csv'){
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (res) => resolve(res.data),
        error: reject
      });
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: null });
        resolve(json);
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    }
  });
}

function normalize(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
}

function processRows(rows, filename){
  if (!rows || !rows.length){
    window.toast('Planilha vazia ou não reconhecida.');
    return;
  }
  const columns = Object.keys(rows[0]);
  const bairroNames = state.data.bairros.features.map(f => normalize(f.properties.BAIRRO));

  // Detecta automaticamente a coluna de bairro: a que tiver mais valores batendo com os nomes dos polígonos.
  let bestCol = columns[0], bestScore = -1;
  columns.forEach(col => {
    let score = 0;
    rows.forEach(r => { if (bairroNames.includes(normalize(r[col]))) score++; });
    if (score > bestScore){ bestScore = score; bestCol = col; }
  });

  const dataCols = columns.filter(c => c !== bestCol);
  const byBairro = {};
  rows.forEach(r => { byBairro[normalize(r[bestCol])] = r; });

  let matched = 0, unmatched = 0;
  const newNumericFields = [];

  state.data.bairros.features.forEach(f => {
    const key = normalize(f.properties.BAIRRO);
    const row = byBairro[key];
    if (row){
      matched++;
      dataCols.forEach(c => {
        const v = row[c];
        f.properties['EL_' + c] = v;
      });
    } else {
      unmatched++;
    }
  });

  dataCols.forEach(c => {
    const numeric = rows.some(r => typeof r[c] === 'number');
    if (numeric) newNumericFields.push({ key: 'EL_' + c, label: c + ' (eleitoral)' });
  });

  // Evita duplicar campos já existentes de importações anteriores
  newNumericFields.forEach(nf => {
    if (!state.numericFieldsBairros.some(f => f.key === nf.key)) state.numericFieldsBairros.push(nf);
  });

  state.electoralData = { filename, geoField: bestCol, matched, unmatched, columns: dataCols };

  // Atualiza a origem geojson no MapLibre com as novas propriedades
  state.map.getSource('bairros-src').setData(state.data.bairros);

  document.querySelector('#indicators-box .muted .indicator-value').textContent =
    `${filename} · ${matched} associados / ${unmatched} sem dados`;

  applySymbology('bairros');
  renderLegend('bairros');
  renderLayerPanel();

  window.toast(`Importação concluída: ${matched} bairros associados (coluna "${bestCol}"), ${unmatched} sem correspondência.`);
}
