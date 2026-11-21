/**
 * MotoCompara Colombia — Client Logic
 * Warm Alabaster Editorial UI • Mobile-First • Zero External Dependencies
 */

(function() {
  // State
  let motos = window.MOTOS_DATABASE || [];
  let riderHeightCm = 160;
  let activeFilter = 'all';
  let sortBy = 'ergonomia';
  let searchQuery = '';
  let viewMode = 'grid'; // 'grid' | 'table'
  let comparedMotos = [];
  let selectedMoto = null;

  // DOM Elements
  const motosGrid = document.getElementById('motosGrid');
  const motosTableBody = document.getElementById('motosTableBody');
  const gridView = document.getElementById('gridView');
  const tableView = document.getElementById('tableView');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const filterPills = document.querySelectorAll('.pill-btn');
  const btnGrid = document.getElementById('btnGrid');
  const btnTable = document.getElementById('btnTable');
  const heightDisplay = document.getElementById('heightDisplay');
  const compareCountBadge = document.getElementById('compareCountBadge');
  const floatingCompareBar = document.getElementById('floatingCompareBar');
  const floatingCompareCount = document.getElementById('floatingCompareCount');
  const btnFloatingCompare = document.getElementById('btnFloatingCompare');

  // Modals
  const detailModal = document.getElementById('detailModal');
  const compareModal = document.getElementById('compareModal');
  const heightModal = document.getElementById('heightModal');
  const detailModalContent = document.getElementById('detailModalContent');
  const compareTableContent = document.getElementById('compareTableContent');
  const heightSlider = document.getElementById('heightSlider');
  const modalHeightDisplay = document.getElementById('modalHeightDisplay');
  const modalInseamDisplay = document.getElementById('modalInseamDisplay');

  // Format COP Currency
  function formatCOP(num) {
    if (!num) return '$0 COP';
    return '$' + Number(num).toLocaleString('es-CO') + ' COP';
  }

  // Modal Scroll Lock Helpers
  function openModalElement(modalEl) {
    if (!modalEl) return;
    modalEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModalElement(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('open');
    const anyOpen = document.querySelector('.modal-overlay.open');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  // Recalculate Ergonomics when rider height changes
  function updateErgonomics() {
    const estimatedInseamMm = Math.round(riderHeightCm * 4.55); // Promedio antropométrico
    if (modalInseamDisplay) modalInseamDisplay.textContent = estimatedInseamMm + ' mm';

    motos.forEach(moto => {
      const seat = moto.altura_asiento_mm;
      const diff = seat - estimatedInseamMm;

      if (diff <= 45) {
        moto.ergonomia_160.score = 10;
        moto.ergonomia_160.verdict = "Ideal / Apoyo Total";
        moto.ergonomia_160.posture = "Ambos pies plantados con total firmeza en el suelo. Máxima confianza.";
        moto.ergonomia_160.badge_color = "emerald";
      } else if (diff <= 68) {
        moto.ergonomia_160.score = 8.5;
        moto.ergonomia_160.verdict = "Muy Cómoda";
        moto.ergonomia_160.posture = "Ambas plantas casi completas o metatarsos muy firmes al parar.";
        moto.ergonomia_160.badge_color = "teal";
      } else if (diff <= 90) {
        moto.ergonomia_160.score = 7.2;
        moto.ergonomia_160.verdict = "Metatarsos / Firme";
        moto.ergonomia_160.posture = "Apoyo con la parte delantera del pie o un pie plano ladeando ligeramente.";
        moto.ergonomia_160.badge_color = "amber";
      } else {
        moto.ergonomia_160.score = 4.5;
        moto.ergonomia_160.verdict = "Puntas / Desafiante";
        moto.ergonomia_160.posture = "Solo alcanzas con las puntas. Se sugiere técnica de un pie o bieletas.";
        moto.ergonomia_160.badge_color = "rose";
      }
    });

    if (heightDisplay) {
      heightDisplay.textContent = `${riderHeightCm} cm (${(riderHeightCm / 100).toFixed(2)}m)`;
    }
  }

  // Filter & Sort Logic
  function getFilteredMotos() {
    let list = [...motos];

    // Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(m =>
        m.modelo.toLowerCase().includes(q) ||
        m.marca.toLowerCase().includes(q) ||
        m.categoria.toLowerCase().includes(q)
      );
    }

    // Filter pills
    if (activeFilter === 'ideal_160') {
      list = list.filter(m => m.altura_asiento_mm <= 775);
    } else if (activeFilter === 'comoda_160') {
      list = list.filter(m => m.altura_asiento_mm <= 790);
    } else if (activeFilter === 'abs') {
      list = list.filter(m =>
        m.frenos.toLowerCase().includes('abs') ||
        m.frenos.toLowerCase().includes('cbs')
      );
    } else if (activeFilter === 'bajo_presupuesto') {
      list = list.filter(m => m.papeles.precio_con_papeles <= 8000000);
    } else if (activeFilter === 'exentas') {
      list = list.filter(m => m.papeles.impuesto_vehicular === 0 || m.cilindraje <= 125);
    } else if (activeFilter === 'ahorro') {
      list = list.filter(m => m.consumo_km_gal >= 150);
    }

    // Sorting
    if (sortBy === 'ergonomia') {
      list.sort((a, b) => b.ergonomia_160.score - a.ergonomia_160.score || a.altura_asiento_mm - b.altura_asiento_mm);
    } else if (sortBy === 'precio_papeles_asc') {
      list.sort((a, b) => a.papeles.precio_con_papeles - b.papeles.precio_con_papeles);
    } else if (sortBy === 'precio_base_asc') {
      list.sort((a, b) => a.precio_base - b.precio_base);
    } else if (sortBy === 'consumo_desc') {
      list.sort((a, b) => b.consumo_km_gal - a.consumo_km_gal);
    } else if (sortBy === 'altura_asc') {
      list.sort((a, b) => a.altura_asiento_mm - b.altura_asiento_mm);
    } else if (sortBy === 'cilindraje_asc') {
      list.sort((a, b) => a.cilindraje - b.cilindraje);
    }

    return list;
  }

  // Render Grid Cards
  function renderGrid(list) {
    if (!motosGrid) return;
    motosGrid.innerHTML = '';

    if (list.length === 0) {
      motosGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 56px 20px; background: var(--bg-card); border: 1px dashed var(--border); border-radius: var(--radius);">
          <div style="font-size: 32px; margin-bottom: 8px;">🔍</div>
          <p style="font-size: 16px; font-weight: 800; color: var(--text-main);">No encontramos motos con ese criterio</p>
          <p style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">Intenta borrar la búsqueda o activar el filtro "Todas las Motos".</p>
        </div>
      `;
      return;
    }

    list.forEach((moto, index) => {
      const isComp = comparedMotos.some(m => m.id === moto.id);
      const ergoColor = moto.ergonomia_160.badge_color || (moto.altura_asiento_mm <= 775 ? 'emerald' : moto.altura_asiento_mm <= 795 ? 'teal' : moto.altura_asiento_mm <= 815 ? 'amber' : 'rose');
      const brandClass = moto.marca.toLowerCase();
      const monthlyFuel = Math.round((900 / moto.consumo_km_gal) * 15800);
      const rangeKm = Math.round(moto.consumo_km_gal * moto.capacidad_tanque_gal);

      const card = document.createElement('article');
      card.className = 'moto-card';
      card.style.setProperty('--stagger', Math.min(index, 12));

      card.innerHTML = `
        <div>
          <div class="card-media">
            <span class="card-cat-badge">${moto.categoria}</span>
            <span class="card-brand-badge ${brandClass}">${moto.marca}</span>
            <img
              class="moto-img"
              src="${moto.imagen}"
              alt="${moto.marca} ${moto.modelo}"
              loading="lazy"
              decoding="async"
              onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&auto=format&fit=crop&q=60';"
            >
            <div class="seat-strip ${ergoColor}">
              <span>Asiento: <strong>${moto.altura_asiento_mm} mm</strong></span>
              <span>${moto.ergonomia_160.verdict} (<strong>${moto.ergonomia_160.score}/10</strong>)</span>
            </div>
          </div>

          <div class="card-content">
            <div class="card-title">
              <h3>${moto.modelo}</h3>
              <div class="card-specs-row">
                <span>⚙️ ${moto.cilindraje} cc</span>
                <span>•</span>
                <span>⚖️ ${moto.peso_kg} kg</span>
                <span>•</span>
                <span>⚡ ${moto.potencia_hp} HP</span>
              </div>
            </div>

            <!-- Price Box -->
            <div class="price-box">
              <div class="price-main-row">
                <span class="price-main-label">Total con Papeles:</span>
                <span class="price-total">${formatCOP(moto.papeles.precio_con_papeles)}</span>
              </div>
              <div class="price-sub-row">
                <span>Precio base concesionario:</span>
                <span class="price-base-val">${formatCOP(moto.precio_base)}</span>
              </div>
              <div class="price-sub-row">
                <span>SOAT 2026 + Matrícula + Placa:</span>
                <span class="price-papers-badge">+ ${formatCOP(moto.papeles.total_papeles)}</span>
              </div>
            </div>

            <!-- Ergonomics 1.60m -->
            <div class="ergo-section">
              <div class="ergo-header">
                <span style="font-weight: 700; color: var(--text-secondary);">Para tu estatura (${(riderHeightCm / 100).toFixed(2)} m):</span>
                <span style="font-weight: 800; color: var(--${ergoColor});">${moto.ergonomia_160.verdict}</span>
              </div>
              <div class="ergo-bar-bg">
                <div class="ergo-bar-fill" style="width: ${Math.min(100, Math.max(25, moto.ergonomia_160.score * 10))}%; background: var(--${ergoColor});"></div>
              </div>
              <p class="ergo-posture-desc">${moto.ergonomia_160.posture}</p>
            </div>

            <!-- Fuel Stats -->
            <div class="mini-stats-grid">
              <div class="mini-stat-card">
                <span class="mini-stat-label">Rendimiento real:</span>
                <div class="mini-stat-val">${moto.consumo_km_gal} km/gal</div>
                <div style="font-size: 10px; color: var(--text-muted); margin-top: 2px;">~${moto.combustible.km_per_liter} km/L</div>
              </div>
              <div class="mini-stat-card">
                <span class="mini-stat-label">Gasolina mes (30km/d):</span>
                <div class="mini-stat-val orange">${formatCOP(monthlyFuel)}</div>
                <div style="font-size: 10px; color: var(--text-muted); margin-top: 2px;">Tanque: ~${rangeKm} km</div>
              </div>
            </div>

            <!-- Brakes -->
            <div class="brakes-strip">
              <span style="color: var(--text-muted); font-weight: 600;">🛡️ Frenos:</span>
              <strong style="color: var(--text-main); font-size: 11px; text-align: right;">${moto.frenos}</strong>
            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="card-actions">
          <button class="btn-detail" type="button" data-id="${moto.id}">
            <span>📋 Ficha & Pros/Contras</span>
          </button>
          <button class="btn-compare ${isComp ? 'active' : ''}" type="button" data-id="${moto.id}">
            <span>${isComp ? '✓ Lista' : '+ Comparar'}</span>
          </button>
        </div>
      `;

      // Click on image also opens details
      card.querySelector('.card-media').style.cursor = 'pointer';
      card.querySelector('.card-media').addEventListener('click', () => openDetail(moto));
      card.querySelector('.btn-detail').addEventListener('click', () => openDetail(moto));
      card.querySelector('.btn-compare').addEventListener('click', () => toggleCompare(moto));

      motosGrid.appendChild(card);
    });
  }

  // Render Table View
  function renderTable(list) {
    if (!motosTableBody) return;
    motosTableBody.innerHTML = '';

    list.forEach(moto => {
      const tr = document.createElement('tr');
      const ergoColor = moto.ergonomia_160.badge_color || 'teal';
      tr.innerHTML = `
        <td style="font-weight: 800; color: var(--text-main);">
          <span style="color: var(--orange); font-size: 10.5px; text-transform: uppercase;">${moto.marca}</span>
          <div>${moto.modelo}</div>
        </td>
        <td style="font-weight: 900; color: var(--orange); white-space: nowrap;">${formatCOP(moto.papeles.precio_con_papeles)}</td>
        <td style="color: var(--text-secondary); white-space: nowrap;">${formatCOP(moto.precio_base)}</td>
        <td style="font-weight: 800; white-space: nowrap;">${moto.altura_asiento_mm} mm</td>
        <td>
          <span style="display: inline-block; padding: 3px 9px; border-radius: 999px; font-weight: 800; font-size: 10.5px; background: var(--${ergoColor}-bg); color: var(--${ergoColor}); border: 1px solid var(--${ergoColor}-border); white-space: nowrap;">
            ${moto.ergonomia_160.verdict}
          </span>
        </td>
        <td style="font-weight: 700; color: var(--amber); white-space: nowrap;">${moto.consumo_km_gal} km/gal</td>
        <td style="color: var(--text-secondary); font-size: 11.5px;">${moto.frenos}</td>
        <td style="white-space: nowrap;">${moto.cilindraje} cc</td>
        <td style="text-align: center;">
          <button class="btn-detail" type="button" data-id="${moto.id}" style="padding: 6px 12px; font-size: 11px;">Ver</button>
        </td>
      `;
      tr.querySelector('.btn-detail').addEventListener('click', () => openDetail(moto));
      motosTableBody.appendChild(tr);
    });
  }

  // Master Render
  function render() {
    const list = getFilteredMotos();
    renderGrid(list);
    renderTable(list);

    if (compareCountBadge) {
      compareCountBadge.textContent = comparedMotos.length;
    }
    if (floatingCompareCount) {
      floatingCompareCount.textContent = comparedMotos.length;
    }
    if (floatingCompareBar) {
      if (comparedMotos.length > 0) {
        floatingCompareBar.classList.add('visible');
      } else {
        floatingCompareBar.classList.remove('visible');
      }
    }
  }

  // Toggle Compare
  function toggleCompare(moto) {
    const index = comparedMotos.findIndex(m => m.id === moto.id);
    if (index > -1) {
      comparedMotos.splice(index, 1);
    } else {
      if (comparedMotos.length >= 4) {
        alert("Puedes comparar hasta 4 motos simultáneamente.");
        return;
      }
      comparedMotos.push(moto);
    }
    render();
  }

  // Open Detail Modal
  function openDetail(moto) {
    selectedMoto = moto;
    if (!detailModal || !detailModalContent) return;

    const monthlyFuel = Math.round((900 / moto.consumo_km_gal) * 15800);
    const rangeKm = Math.round(moto.consumo_km_gal * moto.capacidad_tanque_gal);

    detailModalContent.innerHTML = `
      <div class="detail-header">
        <div class="detail-img-box">
          <img
            src="${moto.imagen}"
            alt="${moto.modelo}"
            style="max-height: 145px; max-width: 100%; object-fit: contain;"
            onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&auto=format&fit=crop&q=60';"
          >
        </div>
        <div style="flex: 1; width: 100%;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
            <span class="card-brand-badge ${moto.marca.toLowerCase()}" style="position: static;">${moto.marca}</span>
            <span style="font-size: 11.5px; font-weight: 700; color: var(--text-muted);">${moto.categoria}</span>
          </div>
          <h2 style="font-size: 1.55rem; font-weight: 900; color: var(--text-main); letter-spacing: -0.02em;">${moto.modelo}</h2>

          <div style="display: flex; flex-wrap: wrap; gap: 16px; margin-top: 12px; background: var(--bg-subtle); padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border);">
            <div>
              <span style="font-size: 11px; color: var(--text-muted); font-weight: 600; display: block;">Precio Base:</span>
              <strong style="color: var(--text-main); font-size: 14px; font-weight: 800;">${formatCOP(moto.precio_base)}</strong>
            </div>
            <div>
              <span style="font-size: 11px; color: var(--text-muted); font-weight: 600; display: block;">Papeles 2026:</span>
              <strong style="color: var(--emerald); font-size: 14px; font-weight: 800;">+ ${formatCOP(moto.papeles.total_papeles)}</strong>
            </div>
            <div>
              <span style="font-size: 11px; color: var(--orange); display: block; font-weight: 800;">Total Lista para Rodar:</span>
              <strong style="color: var(--orange); font-size: 18px; font-weight: 900;">${formatCOP(moto.papeles.precio_con_papeles)}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Breakdown Papeles -->
      <div class="detail-section-card">
        <div class="detail-section-title">
          <span>📄 Desglose de Gastos "Con Papeles" (Colombia 2026):</span>
        </div>
        <div class="detail-papers-grid">
          <div class="detail-sub-box">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <span style="color: var(--text-secondary); font-weight: 600;">SOAT Obligatorio:</span>
              <strong style="color: var(--emerald); font-weight: 800;">${formatCOP(moto.papeles.soat)}</strong>
            </div>
            <span style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; display: block;">${moto.papeles.soat_category}</span>
          </div>

          <div class="detail-sub-box">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <span style="color: var(--text-secondary); font-weight: 600;">Matrícula + Placa + RUNT:</span>
              <strong style="color: var(--emerald); font-weight: 800;">${formatCOP(moto.papeles.matricula_placa)}</strong>
            </div>
            <span style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; display: block;">Inscripción inicial y lámina</span>
          </div>

          <div class="detail-sub-box">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <span style="color: var(--text-secondary); font-weight: 600;">Impuesto Vehicular:</span>
              <strong style="color: ${moto.papeles.impuesto_vehicular === 0 ? 'var(--emerald)' : 'var(--amber)'}; font-weight: 800;">${formatCOP(moto.papeles.impuesto_vehicular)}</strong>
            </div>
            <span style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; display: block;">${moto.papeles.impuesto_desc}</span>
          </div>

          <div class="detail-sub-box">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <span style="color: var(--text-secondary); font-weight: 600;">Derechos de Tránsito:</span>
              <strong style="color: var(--emerald); font-weight: 800;">${formatCOP(moto.papeles.semaforizacion)}</strong>
            </div>
            <span style="font-size: 10.5px; color: var(--text-muted); margin-top: 3px; display: block;">Semaforización y sistematización</span>
          </div>
        </div>
      </div>

      <!-- Ergonomics for 1.60m -->
      <div class="detail-section-card">
        <div class="detail-section-title">
          <span>🧍 Evaluación Ergonómica (${(riderHeightCm / 100).toFixed(2)} m):</span>
          <span style="font-size: 11px; padding: 4px 10px; border-radius: 999px; background: var(--orange-light); color: var(--orange); border: 1px solid var(--orange-border); font-weight: 800;">
            Calificación: ${moto.ergonomia_160.score}/10
          </span>
        </div>
        <div class="detail-ergo-grid">
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Altura Asiento</span>
            <strong style="font-size: 14px; color: var(--text-main); font-weight: 800;">${moto.altura_asiento_mm} mm</strong>
          </div>
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Tu Entrepierna</span>
            <strong style="font-size: 14px; color: var(--orange); font-weight: 800;">~${Math.round(riderHeightCm * 4.55)} mm</strong>
          </div>
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Peso Total</span>
            <strong style="font-size: 14px; color: var(--text-main); font-weight: 800;">${moto.peso_kg} kg</strong>
          </div>
        </div>
        <p style="font-size: 12.5px; color: var(--text-main); line-height: 1.5; margin-bottom: 6px;">
          <strong>Apoyo en semáforo:</strong> ${moto.ergonomia_160.posture}
        </p>
        <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.5;">
          <strong>💡 Recomendación para ${(riderHeightCm / 100).toFixed(2)} m:</strong> ${moto.ergonomia_160.tips_160}
        </p>
      </div>

      <!-- Ventajas y Desventajas -->
      <div class="detail-pros-cons-grid">
        <div class="pros-box">
          <h4 style="font-size: 13px; font-weight: 800; color: var(--emerald); margin-bottom: 10px;">
            ✓ Ventajas Destacadas
          </h4>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; color: var(--text-main); line-height: 1.45;">
            ${moto.ventajas.map(v => `<li>• ${v}</li>`).join('')}
          </ul>
        </div>

        <div class="cons-box">
          <h4 style="font-size: 13px; font-weight: 800; color: var(--rose); margin-bottom: 10px;">
            ✕ Desventajas a Considerar
          </h4>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; color: var(--text-main); line-height: 1.45;">
            ${moto.desventajas.map(d => `<li>• ${d}</li>`).join('')}
          </ul>
        </div>
      </div>

      <!-- Consumo y Autonomía -->
      <div class="detail-section-card">
        <div class="detail-section-title">
          <span>⛽ Consumo de Gasolina y Autonomía Real:</span>
        </div>
        <div class="detail-fuel-grid">
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Rendimiento</span>
            <strong style="color: var(--text-main); font-size: 13.5px; font-weight: 800;">${moto.consumo_km_gal} km/gal</strong>
          </div>
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Km por litro</span>
            <strong style="color: var(--text-main); font-size: 13.5px; font-weight: 800;">${moto.combustible.km_per_liter} km/L</strong>
          </div>
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Gasto Mes (30km/d)</span>
            <strong style="color: var(--amber); font-size: 13.5px; font-weight: 800;">${formatCOP(monthlyFuel)}</strong>
          </div>
          <div class="detail-sub-box">
            <span style="color: var(--text-muted); font-size: 10px; font-weight: 600; display: block;">Autonomía Tanque</span>
            <strong style="color: var(--emerald); font-size: 13.5px; font-weight: 800;">~${rangeKm} km</strong>
          </div>
        </div>
      </div>

      <!-- Official link -->
      <div style="margin-top: 20px; display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 16px;">
        <a href="${moto.url_oficial}" target="_blank" rel="noopener" style="color: var(--orange); font-size: 12.5px; font-weight: 700; text-decoration: underline;">
          🔗 Ver página oficial de la marca
        </a>
        <button id="btnCloseDetailInner" type="button" style="background: var(--text-main); color: #fff; border: none; padding: 9px 22px; border-radius: 10px; font-size: 12px; font-weight: 700; cursor: pointer;">
          Listo
        </button>
      </div>
    `;

    document.getElementById('btnCloseDetailInner').addEventListener('click', () => {
      closeModalElement(detailModal);
    });

    openModalElement(detailModal);
  }

  // Open Compare Modal
  function openCompareModal() {
    if (!compareModal || !compareTableContent) return;

    if (comparedMotos.length === 0) {
      compareTableContent.innerHTML = `
        <div style="text-align: center; padding: 48px 20px; color: var(--text-muted);">
          <p style="font-size: 16px; font-weight: 800; color: var(--text-main);">Aún no has seleccionado motos para comparar</p>
          <p style="font-size: 13px; margin-top: 6px;">Toca el botón <strong>"+ Comparar"</strong> en hasta 4 motos para verlas frente a frente.</p>
        </div>
      `;
    } else {
      let theadHtml = `
        <tr style="border-bottom: 2px solid var(--border);">
          <th style="padding: 12px; width: 140px; background: var(--bg-subtle); color: var(--text-secondary); font-size: 11px; font-weight: 800; border-radius: 10px 0 0 0;">Característica</th>
          ${comparedMotos.map(m => `
            <th style="padding: 12px; text-align: center; min-width: 175px; position: relative; background: var(--bg-card-elevated);">
              <button class="remove-compare-btn" type="button" data-id="${m.id}" title="Quitar" style="position: absolute; top: 8px; right: 8px; background: var(--rose-bg); color: var(--rose); border: 1px solid var(--rose-border); width: 22px; height: 22px; border-radius: 50%; cursor: pointer; font-size: 11px; font-weight: 800;">✕</button>
              <img src="${m.imagen}" alt="${m.modelo}" style="height: 68px; margin: 0 auto 6px; object-fit: contain; display: block;">
              <div style="font-size: 10.5px; color: var(--orange); font-weight: 800; text-transform: uppercase;">${m.marca}</div>
              <div style="font-size: 13.5px; color: var(--text-main); font-weight: 900;">${m.modelo}</div>
            </th>
          `).join('')}
        </tr>
      `;

      let tbodyHtml = `
        <tr style="background: var(--orange-light);">
          <td style="padding: 11px 12px; font-weight: 800; color: var(--orange);">Total con Papeles</td>
          ${comparedMotos.map(m => `<td style="padding: 11px 12px; text-align: center; font-weight: 900; color: var(--orange); font-size: 13.5px;">${formatCOP(m.papeles.precio_con_papeles)}</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Precio Base</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; font-weight: 700; color: var(--text-main);">${formatCOP(m.precio_base)}</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Trámites y SOAT</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; color: var(--emerald); font-weight: 800;">+ ${formatCOP(m.papeles.total_papeles)}</td>`).join('')}
        </tr>
        <tr style="background: var(--bg-subtle); border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 800; color: var(--text-main);">Altura Asiento</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; font-weight: 900; color: var(--text-main); font-size: 13.5px;">${m.altura_asiento_mm} mm</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 800; color: var(--text-main);">Para ${(riderHeightCm / 100).toFixed(2)} m</td>
          ${comparedMotos.map(m => {
            const c = m.ergonomia_160.badge_color || 'teal';
            return `
              <td style="padding: 10px 12px; text-align: center;">
                <span style="font-size: 10.5px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: var(--${c}-bg); color: var(--${c}); border: 1px solid var(--${c}-border);">
                  ${m.ergonomia_160.verdict} (${m.ergonomia_160.score}/10)
                </span>
                <p style="font-size: 10.5px; color: var(--text-secondary); margin-top: 5px; line-height: 1.35;">${m.ergonomia_160.posture}</p>
              </td>
            `;
          }).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Consumo</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; font-weight: 800; color: var(--amber);">${m.consumo_km_gal} km/gal</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Gasto Gasolina/Mes</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; font-weight: 700; color: var(--text-main);">${formatCOP(Math.round((900 / m.consumo_km_gal) * 15800))}/mes</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Frenos</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; color: var(--text-main); font-size: 11.5px; font-weight: 600;">${m.frenos}</td>`).join('')}
        </tr>
        <tr style="border-bottom: 1px solid var(--border-light);">
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Motor / Potencia</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; color: var(--text-main); font-weight: 700;">${m.cilindraje} cc (${m.potencia_hp} HP)</td>`).join('')}
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-weight: 600; color: var(--text-secondary);">Peso</td>
          ${comparedMotos.map(m => `<td style="padding: 10px 12px; text-align: center; color: var(--text-main); font-weight: 700;">${m.peso_kg} kg</td>`).join('')}
        </tr>
      `;

      compareTableContent.innerHTML = `
        <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left;">
          <thead>${theadHtml}</thead>
          <tbody>${tbodyHtml}</tbody>
        </table>
      `;

      compareTableContent.querySelectorAll('.remove-compare-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          comparedMotos = comparedMotos.filter(m => m.id !== id);
          openCompareModal();
          render();
        });
      });
    }

    openModalElement(compareModal);
  }

  // Setup Event Listeners
  function setupListeners() {
    // Search
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        render();
      });
    }

    // Sort
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        sortBy = e.target.value;
        render();
      });
    }

    // Filter pills
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeFilter = pill.getAttribute('data-filter');
        render();
      });
    });

    // View toggles
    if (btnGrid) {
      btnGrid.addEventListener('click', () => {
        btnGrid.classList.add('active');
        btnTable.classList.remove('active');
        viewMode = 'grid';
        gridView.style.display = 'block';
        tableView.style.display = 'none';
      });
    }

    if (btnTable) {
      btnTable.addEventListener('click', () => {
        btnTable.classList.add('active');
        btnGrid.classList.remove('active');
        viewMode = 'table';
        gridView.style.display = 'none';
        tableView.style.display = 'block';
      });
    }

    // Modals close buttons
    document.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-overlay');
        if (modal) closeModalElement(modal);
      });
    });

    // Escape key closes open modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [detailModal, compareModal, heightModal].forEach(m => {
          if (m && m.classList.contains('open')) closeModalElement(m);
        });
      }
    });

    // Height modal triggers
    const btnOpenHeightModal = document.getElementById('btnOpenHeightModal');
    if (btnOpenHeightModal && heightModal) {
      btnOpenHeightModal.addEventListener('click', () => {
        openModalElement(heightModal);
      });
    }

    if (heightSlider) {
      heightSlider.addEventListener('input', (e) => {
        riderHeightCm = Number(e.target.value);
        if (modalHeightDisplay) modalHeightDisplay.textContent = `${riderHeightCm} cm (${(riderHeightCm / 100).toFixed(2)} m)`;
        updateErgonomics();
        render();
      });
    }

    const btnResetHeight = document.getElementById('btnResetHeight');
    if (btnResetHeight) {
      btnResetHeight.addEventListener('click', () => {
        riderHeightCm = 160;
        if (heightSlider) heightSlider.value = 160;
        if (modalHeightDisplay) modalHeightDisplay.textContent = `160 cm (1.60 m)`;
        updateErgonomics();
        render();
        closeModalElement(heightModal);
      });
    }

    const btnSaveHeight = document.getElementById('btnSaveHeight');
    if (btnSaveHeight) {
      btnSaveHeight.addEventListener('click', () => {
        closeModalElement(heightModal);
      });
    }

    // Compare Tray Trigger (Header & Floating Bar)
    const btnCompareTray = document.getElementById('btnCompareTray');
    if (btnCompareTray) {
      btnCompareTray.addEventListener('click', openCompareModal);
    }
    if (btnFloatingCompare) {
      btnFloatingCompare.addEventListener('click', openCompareModal);
    }

    // Click outside to close modals
    [detailModal, compareModal, heightModal].forEach(modal => {
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeModalElement(modal);
        });
      }
    });
  }

  // Init
  function init() {
    if (motos.length >= 2) {
      comparedMotos = [motos[0], motos[1]];
    }
    updateErgonomics();
    setupListeners();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
