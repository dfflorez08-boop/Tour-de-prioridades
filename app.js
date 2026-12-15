/* ==========================================================================
   TOUR DE PRIORIDADES — EJECUCIÓN DIARIA 360°
   Lógica de Evaluación, Gestión de Hallazgos, Historial y PDF Diario
   ========================================================================== */

(() => {
  "use strict";

  // ================= CONFIGURACIÓN DE LOS 5 PILARES =================
  const PILLARS = [
    {
      id: "limpieza",
      number: 1,
      name: "Limpieza y ambiente",
      subtitle: "Aseo, olores, telarañas, brillo y pegostres",
      color: "#0ea5e9",
      items: [
        { id: "aseo", label: "Aseo general impecable" },
        { id: "olores", label: "Olores agradables / ambiente fresco" },
        { id: "telaranas", label: "Sin telarañas ni polvo en alturas" },
        { id: "brillo", label: "Brillo en pisos, vidrios y superficies" },
        { id: "pegostres", label: "Libre de pegostres y residuos adhesivos" }
      ]
    },
    {
      id: "infraestructura",
      number: 2,
      name: "Infraestructura",
      subtitle: "Muebles, paredes, iluminación y óxido",
      color: "#6366f1",
      items: [
        { id: "muebles", label: "Muebles y góndolas en buen estado" },
        { id: "paredes", label: "Paredes limpias y sin daños" },
        { id: "iluminacion", label: "Iluminación completa y funcional" },
        { id: "oxido", label: "Libre de óxido o deterioro visible" }
      ]
    },
    {
      id: "exhibicion",
      number: 3,
      name: "Exhibición",
      subtitle: "Calidad, orden y material POP vigente",
      color: "#f59e0b",
      items: [
        { id: "calidad", label: "Calidad y presentación óptima del producto" },
        { id: "orden", label: "Orden, alineación y surtido completo" },
        { id: "pop", label: "Material POP vigente y bien ubicado" }
      ]
    },
    {
      id: "circulacion",
      number: 4,
      name: "Circulación",
      subtitle: "Pasillos despejados y flujo para el cliente",
      color: "#10b981",
      items: [
        { id: "pasillos", label: "Pasillos completamente despejados" },
        { id: "flujo", label: "Flujo fluido y cómodo para el cliente" }
      ]
    },
    {
      id: "impacto",
      number: 5,
      name: "Impacto visual",
      subtitle: "Entrada y atractivo de la sección",
      color: "#ec4899",
      items: [
        { id: "entrada", label: "Entrada impecable y atractiva" },
        { id: "atractivo", label: "Atractivo visual general de la sección" }
      ]
    }
  ];

  const TOTAL_ITEMS = PILLARS.reduce((sum, p) => sum + p.items.length, 0);
  const STORAGE_CURRENT_KEY = "tour_prioridades_current_v1";
  const STORAGE_HISTORY_KEY = "tour_prioridades_history_v1";
  const PRIORITY_WEIGHT = { Alta: 1, Media: 2, Baja: 3 };
  const STATUS_WEIGHT = { Pendiente: 1, "En Proceso": 2, Ejecutado: 3 };

  // ================= ESTADO DE LA APLICACIÓN =================
  let currentTour = null;
  let historyTours = [];
  let tempPhotoDataUrl = null;

  // ================= UTILIDADES DE FECHA Y HORA =================
  function capitalize(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
  }

  function formatDateParts(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const dayName = capitalize(
      new Intl.DateTimeFormat("es-ES", { weekday: "long" }).format(d)
    );
    const dateLong = new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(d);
    const dateShort = new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(d);
    const timeFull = new Intl.DateTimeFormat("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(d);
    const timeShort = timeFull.slice(0, 5);
    const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const fileStamp = `${isoDate}_${String(d.getHours()).padStart(2, "0")}-${String(d.getMinutes()).padStart(2, "0")}`;

    return {
      dayName,
      dateLong,
      dateShort,
      timeFull,
      timeShort,
      isoDate,
      fileStamp,
      fullDisplay: `${dayName}, ${dateLong} · ${timeFull}`
    };
  }

  function generateTourId(dateObj) {
    const d = dateObj || new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TP-${ymd}-${rand}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getPillarById(id) {
    return PILLARS.find((p) => p.id === id) || PILLARS[0];
  }

  // ================= CREACIÓN Y PERSISTENCIA =================
  function createEmptyTour(preserveMeta = false) {
    const now = new Date();
    const checks = {};
    const pillarNotes = {};
    PILLARS.forEach((p) => {
      checks[p.id] = {};
      pillarNotes[p.id] = "";
      p.items.forEach((item) => {
        checks[p.id][item.id] = null; // null | "ok" | "fail" | "na"
      });
    });

    return {
      id: generateTourId(now),
      createdAt: now.toISOString(),
      closedAt: null,
      store: preserveMeta && currentTour ? currentTour.store : "",
      leader: preserveMeta && currentTour ? currentTour.leader : "",
      role: preserveMeta && currentTour ? currentTour.role : "Gerente",
      shift: "Apertura (Inicio de Turno)",
      checks,
      pillarNotes,
      findings: [],
      handoverNotes: "",
      nextLeader: "",
      nextRole: "Subgerente"
    };
  }

  function loadStorage() {
    try {
      const savedCurrent = localStorage.getItem(STORAGE_CURRENT_KEY);
      if (savedCurrent) {
        currentTour = JSON.parse(savedCurrent);
        ensureTourIntegrity(currentTour);
      } else {
        currentTour = createEmptyTour(false);
      }
    } catch {
      currentTour = createEmptyTour(false);
    }

    try {
      const savedHistory = localStorage.getItem(STORAGE_HISTORY_KEY);
      historyTours = savedHistory ? JSON.parse(savedHistory) : [];
      if (!Array.isArray(historyTours)) historyTours = [];
    } catch {
      historyTours = [];
    }
  }

  function ensureTourIntegrity(tour) {
    if (!tour.checks) tour.checks = {};
    if (!tour.pillarNotes) tour.pillarNotes = {};
    if (!Array.isArray(tour.findings)) tour.findings = [];
    PILLARS.forEach((p) => {
      if (!tour.checks[p.id]) tour.checks[p.id] = {};
      if (typeof tour.pillarNotes[p.id] !== "string") tour.pillarNotes[p.id] = "";
      p.items.forEach((item) => {
        if (!(item.id in tour.checks[p.id])) {
          tour.checks[p.id][item.id] = null;
        }
      });
    });
  }

  function saveCurrent() {
    try {
      localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(currentTour));
    } catch (e) {
      showToast("Espacio de almacenamiento lleno. Reduce el tamaño o cantidad de fotos.", "warning");
    }
  }

  function saveHistoryStorage() {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(historyTours));
      updateHistoryCount();
    } catch {
      showToast("No se pudo guardar en historial (límite de espacio del navegador).", "warning");
    }
  }

  function upsertCurrentInHistory(silent = false) {
    const snapshot = JSON.parse(JSON.stringify(currentTour));
    snapshot.savedAt = new Date().toISOString();
    const idx = historyTours.findIndex((t) => t.id === snapshot.id);
    if (idx >= 0) {
      historyTours[idx] = snapshot;
    } else {
      historyTours.unshift(snapshot);
    }
    // Mantener últimos 60 tours en historial
    if (historyTours.length > 60) {
      historyTours = historyTours.slice(0, 60);
    }
    saveHistoryStorage();
    if (!silent) {
      showToast("Tour guardado en el historial diario.", "success");
    }
  }

  // ================= CÁLCULO DE MÉTRICAS 360° =================
  function computeMetrics(tour) {
    let evaluated = 0;
    let applicable = 0;
    let okCount = 0;
    let failCount = 0;

    const pillarStats = PILLARS.map((p) => {
      let pEval = 0;
      let pApp = 0;
      let pOk = 0;
      let pFail = 0;
      let pNa = 0;

      p.items.forEach((item) => {
        const val = tour.checks[p.id]?.[item.id] ?? null;
        if (val !== null) {
          evaluated++;
          pEval++;
        }
        if (val === "ok") {
          applicable++;
          okCount++;
          pApp++;
          pOk++;
        } else if (val === "fail") {
          applicable++;
          failCount++;
          pApp++;
          pFail++;
        } else if (val === "na") {
          pNa++;
        }
      });

      const pct = pApp > 0 ? Math.round((pOk / pApp) * 100) : null;
      return {
        pillar: p,
        evaluated: pEval,
        total: p.items.length,
        applicable: pApp,
        ok: pOk,
        fail: pFail,
        na: pNa,
        pct
      };
    });

    const overallPct = applicable > 0 ? Math.round((okCount / applicable) * 100) : 0;
    const findingsTotal = tour.findings.length;
    const findingsHigh = tour.findings.filter((f) => f.priority === "Alta").length;
    const findingsDone = tour.findings.filter((f) => f.status === "Ejecutado").length;
    const findingsPending = findingsTotal - findingsDone;
    const findingsDonePct = findingsTotal > 0 ? Math.round((findingsDone / findingsTotal) * 100) : 0;

    let statusLabel = "Sin evaluar";
    let statusClass = "status-neutral";
    if (evaluated > 0) {
      if (overallPct >= 90 && findingsHigh === 0) {
        statusLabel = "Tienda Perfecta";
        statusClass = "status-success";
      } else if (overallPct >= 75) {
        statusLabel = "En Mejora Continua";
        statusClass = "status-warning";
      } else {
        statusLabel = "Acción Inmediata";
        statusClass = "status-danger";
      }
    }

    return {
      evaluated,
      totalItems: TOTAL_ITEMS,
      applicable,
      okCount,
      failCount,
      overallPct,
      pillarStats,
      findingsTotal,
      findingsHigh,
      findingsDone,
      findingsPending,
      findingsDonePct,
      statusLabel,
      statusClass
    };
  }

  // ================= RELOJ EN VIVO =================
  function startLiveClock() {
    const dateEl = document.getElementById("liveDate");
    const timeEl = document.getElementById("liveTime");

    function tick() {
      const parts = formatDateParts(new Date());
      dateEl.textContent = `${parts.dayName}, ${parts.dateLong}`;
      timeEl.textContent = parts.timeFull;
    }
    tick();
    setInterval(tick, 1000);
  }

  // ================= RENDERIZADO DE INTERFAZ =================
  function syncFormInputs() {
    document.getElementById("inputStore").value = currentTour.store || "";
    document.getElementById("inputLeader").value = currentTour.leader || "";
    document.getElementById("inputRole").value = currentTour.role || "Gerente";
    document.getElementById("inputShift").value = currentTour.shift || "Apertura (Inicio de Turno)";
    document.getElementById("inputHandoverNotes").value = currentTour.handoverNotes || "";
    document.getElementById("inputNextLeader").value = currentTour.nextLeader || "";
    document.getElementById("inputNextRole").value = currentTour.nextRole || "Subgerente";

    const ts = formatDateParts(currentTour.createdAt);
    document.getElementById("tourTimestampLabel").textContent = ts.fullDisplay;
    document.getElementById("tourCodeBadge").textContent = `ID: ${currentTour.id}`;

    const closedBadge = document.getElementById("closedBadge");
    const closedText = document.getElementById("closedTimestampText");
    if (currentTour.closedAt) {
      const cts = formatDateParts(currentTour.closedAt);
      closedBadge.textContent = "Tour Finalizado";
      closedBadge.className = "status-badge status-success";
      closedText.textContent = `Tour finalizado y sellado el ${cts.fullDisplay}.`;
    } else {
      closedBadge.textContent = "Tour en curso";
      closedBadge.className = "status-badge status-info";
      closedText.textContent = "El tour aún no ha sido cerrado formalmente.";
    }
  }

  function renderPillars() {
    const container = document.getElementById("pillarsContainer");
    const metrics = computeMetrics(currentTour);

    container.innerHTML = metrics.pillarStats
      .map((stat) => {
        const p = stat.pillar;
        const pctLabel = stat.pct === null ? "Pendiente" : `${stat.pct}% (${stat.ok}/${stat.applicable})`;
        const scoreStyle =
          stat.pct === null
            ? ""
            : stat.pct >= 90
              ? "background:#ecfdf5;color:#059669;border-color:#a7f3d0;"
              : stat.pct >= 70
                ? "background:#fffbeb;color:#d97706;border-color:#fde68a;"
                : "background:#fef2f2;color:#dc2626;border-color:#fecaca;";

        const itemsHtml = p.items
          .map((item) => {
            const val = currentTour.checks[p.id][item.id];
            const rowStateClass =
              val === "ok" ? "state-ok" : val === "fail" ? "state-fail" : "";
            return `
              <div class="check-row ${rowStateClass}">
                <span class="check-label">${escapeHtml(item.label)}</span>
                <div class="check-controls">
                  <button type="button" class="toggle-btn ${val === "ok" ? "active-ok" : ""}" data-check-pillar="${p.id}" data-check-item="${item.id}" data-check-val="ok">OK</button>
                  <button type="button" class="toggle-btn ${val === "fail" ? "active-fail" : ""}" data-check-pillar="${p.id}" data-check-item="${item.id}" data-check-val="fail">Hallazgo</button>
                  <button type="button" class="toggle-btn ${val === "na" ? "active-na" : ""}" data-check-pillar="${p.id}" data-check-item="${item.id}" data-check-val="na">N/A</button>
                  ${
                    val === "fail"
                      ? `<button type="button" class="quick-add-btn" data-quick-finding="${p.id}" data-quick-label="${escapeHtml(item.label)}" title="Registrar hallazgo y responsable">+ Acción</button>`
                      : ""
                  }
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <article class="pillar-card" data-pillar="${p.id}">
            <div class="pillar-head">
              <div class="pillar-title-group">
                <span class="pillar-index">${p.number}</span>
                <div>
                  <h3>${escapeHtml(p.name)}</h3>
                  <p class="pillar-subtitle">${escapeHtml(p.subtitle)}</p>
                </div>
              </div>
              <span class="pillar-score-pill" style="${scoreStyle}">${pctLabel}</span>
            </div>
            <div class="checklist">${itemsHtml}</div>
            <input
              type="text"
              class="pillar-note-input"
              data-pillar-note="${p.id}"
              value="${escapeHtml(currentTour.pillarNotes[p.id] || "")}"
              placeholder="Observación rápida de ${p.name.toLowerCase()}..."
            />
          </article>
        `;
      })
      .join("");
  }

  function renderDashboardAndSteps() {
    const m = computeMetrics(currentTour);

    // Anillo KPI
    const circumference = 2 * Math.PI * 52; // 326.73
    const ringEl = document.getElementById("scoreRingFill");
    const offset = circumference - (m.overallPct / 100) * circumference;
    ringEl.style.strokeDashoffset = String(offset);
    ringEl.style.stroke =
      m.evaluated === 0
        ? "#94a3b8"
        : m.overallPct >= 90
          ? "#059669"
          : m.overallPct >= 75
            ? "#d97706"
            : "#dc2626";

    document.getElementById("kpiScore").textContent = `${m.overallPct}%`;
    document.getElementById("kpiEvaluated").textContent = `${m.evaluated} / ${m.totalItems}`;
    document.getElementById("kpiFindingsTotal").textContent = String(m.findingsTotal);
    document.getElementById("kpiFindingsHigh").textContent = String(m.findingsHigh);
    document.getElementById("kpiFindingsDone").textContent = `${m.findingsDone} (${m.findingsDonePct}%)`;

    const badge = document.getElementById("storeStatusBadge");
    badge.textContent = m.statusLabel;
    badge.className = `status-badge ${m.statusClass}`;

    // Barras por pilar
    const barsEl = document.getElementById("pillarSummaryBars");
    barsEl.innerHTML = m.pillarStats
      .map((s) => {
        const width = s.pct === null ? 0 : s.pct;
        const barColor =
          s.pct === null
            ? "#cbd5e1"
            : s.pct >= 90
              ? "#059669"
              : s.pct >= 70
                ? "#d97706"
                : "#dc2626";
        return `
          <div class="pillar-bar-row">
            <span class="pillar-bar-name">${s.pillar.number}. ${escapeHtml(s.pillar.name)}</span>
            <div class="pillar-bar-track">
              <div class="pillar-bar-fill" style="width:${width}%;background:${barColor};"></div>
            </div>
            <span class="pillar-bar-pct">${s.pct === null ? "—" : `${s.pct}%`}</span>
          </div>
        `;
      })
      .join("");

    // Indicadores de los 5 pasos de ejecución
    const step1Done = Boolean(currentTour.store.trim() && currentTour.leader.trim() && m.evaluated > 0);
    const step2Done = m.evaluated === m.totalItems;
    const step3Done = m.findingsTotal > 0 || (step2Done && m.failCount === 0);
    const step4Done =
      (m.findingsTotal > 0 && m.findingsDone > 0) || (step2Done && m.failCount === 0);
    const step5Done = Boolean(currentTour.closedAt || (currentTour.handoverNotes.trim() && currentTour.nextLeader.trim()));

    const states = [step1Done, step2Done, step3Done, step4Done, step5Done];
    let activeAssigned = false;

    states.forEach((isDone, index) => {
      const el = document.getElementById(`stepIndicator${index + 1}`);
      el.classList.remove("is-done", "is-active");
      if (isDone) {
        el.classList.add("is-done");
      } else if (!activeAssigned) {
        el.classList.add("is-active");
        activeAssigned = true;
      }
    });
  }

  function renderFindings() {
    const container = document.getElementById("findingsListContainer");
    const search = document.getElementById("filterSearch").value.trim().toLowerCase();
    const filterPillar = document.getElementById("filterPillar").value;
    const filterPriority = document.getElementById("filterPriority").value;
    const filterStatus = document.getElementById("filterStatus").value;

    const filtered = currentTour.findings
      .filter((f) => {
        if (filterPillar !== "all" && f.pillarId !== filterPillar) return false;
        if (filterPriority !== "all" && f.priority !== filterPriority) return false;
        if (filterStatus !== "all" && f.status !== filterStatus) return false;
        if (search) {
          const hay = `${f.area} ${f.description} ${f.action} ${f.assignee}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const sDiff = (STATUS_WEIGHT[a.status] || 9) - (STATUS_WEIGHT[b.status] || 9);
        if (sDiff !== 0) return sDiff;
        const pDiff = (PRIORITY_WEIGHT[a.priority] || 9) - (PRIORITY_WEIGHT[b.priority] || 9);
        if (pDiff !== 0) return pDiff;
        return new Date(b.registeredAt) - new Date(a.registeredAt);
      });

    if (currentTour.findings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <strong>Aún no hay hallazgos registrados en este Tour</strong>
          <p>Marca cualquier ítem como <em>Hallazgo</em> en los 5 pilares o haz clic en <strong>“Registrar Hallazgo”</strong> para asignar prioridades y responsables de inmediato.</p>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <strong>No hay coincidencias con los filtros seleccionados</strong>
          <p>Ajusta el buscador o los filtros de pilar, prioridad y estado para ver todos los registros.</p>
        </div>
      `;
      return;
    }

    const rowsHtml = filtered
      .map((f) => {
        const pillar = getPillarById(f.pillarId);
        const prioBadge =
          f.priority === "Alta"
            ? "status-danger"
            : f.priority === "Media"
              ? "status-warning"
              : "status-info";
        const statusBadge =
          f.status === "Ejecutado"
            ? "status-success"
            : f.status === "En Proceso"
              ? "status-info"
              : "status-neutral";

        const regTime = formatDateParts(f.registeredAt).timeFull;
        const closeTime = f.completedAt ? formatDateParts(f.completedAt).timeFull : "—";

        return `
          <tr>
            <td>
              <strong>${pillar.number}. ${escapeHtml(pillar.name)}</strong>
              <div><span class="finding-area-pill">${escapeHtml(f.area)}</span></div>
              ${
                f.photo
                  ? `<img src="${f.photo}" class="finding-thumb" alt="Evidencia" data-view-photo="${f.id}" title="Ver evidencia ampliada" />`
                  : ""
              }
            </td>
            <td>
              <div class="finding-desc">${escapeHtml(f.description)}</div>
              <div class="finding-action"><strong>Acción:</strong> ${escapeHtml(f.action)}</div>
            </td>
            <td>
              <span class="status-badge ${prioBadge}">${escapeHtml(f.priority)}</span>
            </td>
            <td>
              <strong>${escapeHtml(f.assignee)}</strong>
            </td>
            <td>
              <div class="time-meta">Registro: <strong>${regTime}</strong></div>
              <div class="time-meta">Cierre: <strong>${closeTime}</strong></div>
            </td>
            <td>
              <span class="status-badge ${statusBadge}">${escapeHtml(f.status)}</span>
            </td>
            <td>
              <div class="row-actions">
                ${
                  f.status !== "Ejecutado"
                    ? `<button type="button" class="action-chip chip-done" data-finding-complete="${f.id}">✓ Ejecutado</button>`
                    : `<button type="button" class="action-chip" data-finding-reopen="${f.id}">Reabrir</button>`
                }
                ${
                  f.status === "Pendiente"
                    ? `<button type="button" class="action-chip" data-finding-progress="${f.id}">En Proceso</button>`
                    : ""
                }
                <button type="button" class="action-chip" data-finding-edit="${f.id}">Editar</button>
                <button type="button" class="action-chip chip-delete" data-finding-delete="${f.id}">Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="table-scroll">
        <table class="findings-table">
          <thead>
            <tr>
              <th>Pilar / Área</th>
              <th>Hallazgo y Acción Inmediata</th>
              <th>Prioridad</th>
              <th>Responsable</th>
              <th>Hora Ejecución</th>
              <th>Estado</th>
              <th>Gestión</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  function updateHistoryCount() {
    document.getElementById("historyCount").textContent = String(historyTours.length);
  }

  function renderHistoryList() {
    const listEl = document.getElementById("historyList");
    if (historyTours.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <strong>Sin tours guardados en el historial</strong>
          <p>Al presionar “Guardar en Historial”, “Finalizar Tour” o “Generar PDF Diario”, se guarda automáticamente la trazabilidad diaria aquí.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = historyTours
      .map((t) => {
        ensureTourIntegrity(t);
        const ts = formatDateParts(t.createdAt);
        const m = computeMetrics(t);
        return `
          <div class="history-item">
            <div class="history-item-main">
              <strong>${escapeHtml(t.store || "Almacén sin nombre")} · ${ts.dayName}, ${ts.dateLong} (${ts.timeShort})</strong>
              <div class="history-item-meta">
                ${escapeHtml(t.leader || "Sin líder")} (${escapeHtml(t.role || "—")}) · Turno: ${escapeHtml(t.shift || "—")} ·
                Cumplimiento 360°: <strong>${m.overallPct}%</strong> · Hallazgos: <strong>${m.findingsDone}/${m.findingsTotal}</strong> ejecutados
              </div>
            </div>
            <div class="history-item-actions">
              <button type="button" class="btn btn-outline btn-xs" data-history-load="${t.id}">Abrir</button>
              <button type="button" class="btn btn-primary btn-xs" data-history-pdf="${t.id}">PDF</button>
              <button type="button" class="btn btn-ghost btn-xs" data-history-delete="${t.id}">Eliminar</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderAll() {
    syncFormInputs();
    renderPillars();
    renderDashboardAndSteps();
    renderFindings();
    updateHistoryCount();
  }

  // ================= MODALES Y TOASTS =================
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  // ================= GESTIÓN DE HALLAZGOS =================
  function openFindingModal(options = {}) {
    const form = document.getElementById("findingForm");
    form.reset();
    tempPhotoDataUrl = null;
    updatePhotoPreview();

    const titleEl = document.getElementById("findingModalTitle");
    if (options.editFinding) {
      const f = options.editFinding;
      titleEl.textContent = "Editar Hallazgo y Acción";
      document.getElementById("findingId").value = f.id;
      document.getElementById("findingPillar").value = f.pillarId;
      document.getElementById("findingArea").value = f.area;
      document.getElementById("findingDescription").value = f.description;
      document.getElementById("findingAction").value = f.action;
      document.getElementById("findingPriority").value = f.priority;
      document.getElementById("findingAssignee").value = f.assignee;
      document.getElementById("findingStatus").value = f.status;
      tempPhotoDataUrl = f.photo || null;
      updatePhotoPreview();
    } else {
      titleEl.textContent = "Registrar Hallazgo y Acción";
      document.getElementById("findingId").value = "";
      if (options.pillarId) {
        document.getElementById("findingPillar").value = options.pillarId;
      }
      if (options.presetDescription) {
        document.getElementById("findingDescription").value = options.presetDescription;
      }
      document.getElementById("findingPriority").value = "Alta";
      document.getElementById("findingStatus").value = "Pendiente";
    }

    openModal("findingModal");
    setTimeout(() => document.getElementById("findingArea").focus(), 60);
  }

  function updatePhotoPreview() {
    const wrap = document.getElementById("photoPreviewWrap");
    const img = document.getElementById("findingPhotoPreview");
    if (tempPhotoDataUrl) {
      img.src = tempPhotoDataUrl;
      wrap.hidden = false;
    } else {
      img.removeAttribute("src");
      wrap.hidden = true;
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const maxDim = 820;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleFindingSubmit(e) {
    e.preventDefault();
    const id = document.getElementById("findingId").value;
    const pillarId = document.getElementById("findingPillar").value;
    const area = document.getElementById("findingArea").value.trim();
    const description = document.getElementById("findingDescription").value.trim();
    const action = document.getElementById("findingAction").value.trim();
    const priority = document.getElementById("findingPriority").value;
    const assignee = document.getElementById("findingAssignee").value.trim();
    const status = document.getElementById("findingStatus").value;

    if (!area || !description || !action || !assignee) {
      showToast("Completa todos los campos obligatorios del hallazgo.", "warning");
      return;
    }

    const nowIso = new Date().toISOString();

    if (id) {
      const existing = currentTour.findings.find((f) => f.id === id);
      if (existing) {
        existing.pillarId = pillarId;
        existing.area = area;
        existing.description = description;
        existing.action = action;
        existing.priority = priority;
        existing.assignee = assignee;
        existing.status = status;
        existing.photo = tempPhotoDataUrl;
        if (status === "Ejecutado" && !existing.completedAt) {
          existing.completedAt = nowIso;
        } else if (status !== "Ejecutado") {
          existing.completedAt = null;
        }
      }
      showToast("Hallazgo actualizado correctamente.", "success");
    } else {
      currentTour.findings.push({
        id: `F-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pillarId,
        area,
        description,
        action,
        priority,
        assignee,
        status,
        photo: tempPhotoDataUrl,
        registeredAt: nowIso,
        completedAt: status === "Ejecutado" ? nowIso : null
      });
      showToast("Hallazgo registrado y priorizado.", "success");
    }

    saveCurrent();
    renderDashboardAndSteps();
    renderFindings();
    closeModal("findingModal");
  }

  // ================= GENERACIÓN DE HTML DEL REPORTE PDF =================
  function buildReportHtml(tour) {
    ensureTourIntegrity(tour);
    const created = formatDateParts(tour.createdAt);
    const generated = formatDateParts(new Date());
    const closed = tour.closedAt ? formatDateParts(tour.closedAt) : null;
    const m = computeMetrics(tour);

    const pillarsRows = m.pillarStats
      .map((s) => {
        const detail = s.pillar.items
          .map((item) => {
            const v = tour.checks[s.pillar.id][item.id];
            const mark = v === "ok" ? "✓" : v === "fail" ? "✗" : v === "na" ? "N/A" : "—";
            return `${mark} ${escapeHtml(item.label)}`;
          })
          .join("<br/>");
        const note = tour.pillarNotes[s.pillar.id]
          ? `<div style="margin-top:4px;color:#475569;"><em>Nota: ${escapeHtml(tour.pillarNotes[s.pillar.id])}</em></div>`
          : "";
        return `
          <tr>
            <td><strong>${s.pillar.number}. ${escapeHtml(s.pillar.name)}</strong></td>
            <td>${detail}${note}</td>
            <td style="text-align:center;font-weight:700;">${s.ok}/${s.applicable}</td>
            <td style="text-align:center;font-weight:800;">${s.pct === null ? "Pendiente" : `${s.pct}%`}</td>
          </tr>
        `;
      })
      .join("");

    const sortedFindings = [...tour.findings].sort((a, b) => {
      const pDiff = (PRIORITY_WEIGHT[a.priority] || 9) - (PRIORITY_WEIGHT[b.priority] || 9);
      if (pDiff !== 0) return pDiff;
      return (STATUS_WEIGHT[a.status] || 9) - (STATUS_WEIGHT[b.status] || 9);
    });

    const findingsRows =
      sortedFindings.length === 0
        ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:12px;">Sin hallazgos pendientes ni registrados en este recorrido.</td></tr>`
        : sortedFindings
            .map((f, idx) => {
              const p = getPillarById(f.pillarId);
              const prioClass =
                f.priority === "Alta"
                  ? "pdf-pill-high"
                  : f.priority === "Media"
                    ? "pdf-pill-med"
                    : "pdf-pill-low";
              const stClass =
                f.status === "Ejecutado"
                  ? "pdf-pill-done"
                  : f.status === "En Proceso"
                    ? "pdf-pill-prog"
                    : "pdf-pill-pend";
              const regTime = formatDateParts(f.registeredAt).timeShort;
              const endTime = f.completedAt ? formatDateParts(f.completedAt).timeShort : "—";
              return `
                <tr>
                  <td style="text-align:center;font-weight:700;">${idx + 1}</td>
                  <td><strong>${p.number}. ${escapeHtml(p.name)}</strong><br/>${escapeHtml(f.area)}</td>
                  <td><strong>${escapeHtml(f.description)}</strong><br/><span style="color:#475569;">Acción: ${escapeHtml(f.action)}</span></td>
                  <td style="text-align:center;"><span class="pdf-pill ${prioClass}">${escapeHtml(f.priority)}</span></td>
                  <td>${escapeHtml(f.assignee)}<br/><span style="font-size:0.7rem;color:#64748b;">Reg: ${regTime} · Cierre: ${endTime}</span></td>
                  <td style="text-align:center;"><span class="pdf-pill ${stClass}">${escapeHtml(f.status)}</span></td>
                </tr>
              `;
            })
            .join("");

    const findingsWithPhotos = sortedFindings.filter((f) => Boolean(f.photo));
    const photosSection =
      findingsWithPhotos.length > 0
        ? `
          <div class="pdf-section-title">Evidencias Fotográficas</div>
          <div class="pdf-photo-grid">
            ${findingsWithPhotos
              .map(
                (f, i) => `
              <div class="pdf-photo-card">
                <img src="${f.photo}" alt="Evidencia ${i + 1}" />
                <span><strong>${escapeHtml(f.area)}</strong> — ${escapeHtml(f.priority)} (${escapeHtml(f.status)})</span>
              </div>
            `
              )
              .join("")}
          </div>
        `
        : "";

    return `
      <div class="pdf-banner">
        <div>
          <h2>TOUR DE PRIORIDADES — EJECUCIÓN DIARIA 360°</h2>
          <p>Revisión enfocada en lo que el cliente ve y percibe · “Lo que no se registra, no se gestiona.”</p>
        </div>
        <div class="pdf-banner-date">
          <div><strong>Día:</strong> ${created.dayName}</div>
          <div><strong>Fecha:</strong> ${created.dateLong}</div>
          <div><strong>Hora ejecución:</strong> ${created.timeFull}</div>
        </div>
      </div>

      <div class="pdf-meta-grid">
        <div class="pdf-meta-cell">
          <span>Almacén / Tienda</span>
          <strong>${escapeHtml(tour.store || "No especificado")}</strong>
        </div>
        <div class="pdf-meta-cell">
          <span>Líder Responsable</span>
          <strong>${escapeHtml(tour.leader || "No especificado")}</strong>
        </div>
        <div class="pdf-meta-cell">
          <span>Cargo / Rol</span>
          <strong>${escapeHtml(tour.role || "—")}</strong>
        </div>
        <div class="pdf-meta-cell">
          <span>Turno / Código</span>
          <strong>${escapeHtml(tour.shift || "—")} · ${escapeHtml(tour.id)}</strong>
        </div>
      </div>

      <div class="pdf-kpi-row">
        <div class="pdf-kpi-box">
          <strong>${m.overallPct}%</strong>
          <span>Cumplimiento 360° (${m.statusLabel})</span>
        </div>
        <div class="pdf-kpi-box">
          <strong>${m.evaluated} / ${m.totalItems}</strong>
          <span>Criterios Evaluados</span>
        </div>
        <div class="pdf-kpi-box">
          <strong>${m.findingsTotal} (${m.findingsHigh} Alta)</strong>
          <span>Hallazgos Registrados</span>
        </div>
        <div class="pdf-kpi-box">
          <strong>${m.findingsDone} / ${m.findingsTotal} (${m.findingsDonePct}%)</strong>
          <span>Acciones Ejecutadas</span>
        </div>
      </div>

      <div class="pdf-section-title">1. Evaluación 360° — Los 5 Pilares</div>
      <table class="pdf-table">
        <thead>
          <tr>
            <th style="width:22%;">Pilar</th>
            <th>Detalle de Criterios (✓ Cumple · ✗ Hallazgo · N/A)</th>
            <th style="width:10%;text-align:center;">OK</th>
            <th style="width:13%;text-align:center;">Puntaje</th>
          </tr>
        </thead>
        <tbody>${pillarsRows}</tbody>
      </table>

      <div class="pdf-section-title">2. Registro Diario de Hallazgos, Prioridades y Ejecución</div>
      <table class="pdf-table">
        <thead>
          <tr>
            <th style="width:5%;text-align:center;">#</th>
            <th style="width:18%;">Pilar / Área</th>
            <th>Hallazgo y Acción Inmediata</th>
            <th style="width:11%;text-align:center;">Prioridad</th>
            <th style="width:18%;">Responsable / Hora</th>
            <th style="width:12%;text-align:center;">Estado</th>
          </tr>
        </thead>
        <tbody>${findingsRows}</tbody>
      </table>

      ${photosSection}

      <div class="pdf-section-title">3. Seguimiento y Trazabilidad para el Siguiente Turno</div>
      <div class="pdf-handover-box">${escapeHtml(
        tour.handoverNotes.trim() || "Sin novedades adicionales registradas para el siguiente turno."
      )}</div>

      <div class="pdf-signatures">
        <div class="pdf-sig-box">
          <div class="pdf-sig-line">${escapeHtml(tour.leader || "Líder que ejecuta y entrega")}</div>
          <div class="pdf-sig-role">${escapeHtml(tour.role || "Líder de Turno")} · Entrega Tour</div>
        </div>
        <div class="pdf-sig-box">
          <div class="pdf-sig-line">${escapeHtml(tour.nextLeader || "Líder que recibe el turno")}</div>
          <div class="pdf-sig-role">${escapeHtml(tour.nextRole || "Siguiente Turno")} · Recibe Trazabilidad</div>
        </div>
      </div>

      <div class="pdf-foot-note">
        <span>ID: ${escapeHtml(tour.id)} · ${
          closed ? `Tour cerrado: ${closed.fullDisplay}` : "Estado: Tour en curso"
        }</span>
        <span>PDF generado el ${generated.fullDisplay}</span>
      </div>
    `;
  }

  function openPdfPreview(tour = currentTour) {
    const html = buildReportHtml(tour);
    document.getElementById("pdfPreviewSheet").innerHTML = html;
    document.getElementById("printReportRoot").innerHTML = `<div class="pdf-sheet">${html}</div>`;
    openModal("pdfPreviewModal");
  }

  function printPdfReport(tour = currentTour) {
    const html = buildReportHtml(tour);
    document.getElementById("printReportRoot").innerHTML = `<div class="pdf-sheet">${html}</div>`;
    window.print();
  }

  // ================= GENERACIÓN DIRECTA DE ARCHIVO .PDF (jsPDF) =================
  function generatePdfFile(tour = currentTour) {
    ensureTourIntegrity(tour);
    if (tour === currentTour) {
      upsertCurrentInHistory(true);
    }

    // Verificar si jsPDF está disponible (online). Si no, usar el motor vectorial de impresión/PDF offline.
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast("Modo offline detectado: abriendo vista PDF lista para guardar como PDF.", "warning");
      openPdfPreview(tour);
      setTimeout(() => printPdfReport(tour), 300);
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    if (typeof doc.autoTable !== "function") {
      showToast("Abriendo vista PDF lista para imprimir o guardar como PDF.", "warning");
      openPdfPreview(tour);
      setTimeout(() => printPdfReport(tour), 300);
      return;
    }
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 12;

    const created = formatDateParts(tour.createdAt);
    const generated = formatDateParts(new Date());
    const closed = tour.closedAt ? formatDateParts(tour.closedAt) : null;
    const m = computeMetrics(tour);

    // ---- 1. BANNER ENCABEZADO ----
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, 10, pageW - margin * 2, 24, 3, 3, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("TOUR DE PRIORIDADES - EJECUCIÓN DIARIA 360°", margin + 5, 18.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(203, 213, 225);
    doc.text('Metodología de liderazgo · "Lo que no se registra, no se gestiona."', margin + 5, 24.5);
    doc.text(`ID del Tour: ${tour.id}`, margin + 5, 29.8);

    // Bloque Fecha, Día y Hora a la derecha
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.6);
    doc.text(`${created.dayName}, ${created.dateLong}`, pageW - margin - 5, 18.5, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(125, 211, 252);
    doc.text(`Hora de ejecución: ${created.timeFull}`, pageW - margin - 5, 24.5, { align: "right" });
    doc.setTextColor(203, 213, 225);
    doc.setFontSize(7.6);
    doc.text(`Generado: ${generated.dateShort} ${generated.timeShort}`, pageW - margin - 5, 29.8, { align: "right" });

    // ---- 2. METADATOS DEL ALMACÉN Y LÍDER ----
    let y = 38;
    const colW = (pageW - margin * 2 - 6) / 4;
    const metaItems = [
      { label: "ALMACÉN / TIENDA", value: tour.store || "No especificado" },
      { label: "LÍDER RESPONSABLE", value: tour.leader || "No especificado" },
      { label: "CARGO / ROL", value: tour.role || "-" },
      { label: "TURNO", value: tour.shift || "-" }
    ];

    metaItems.forEach((item, i) => {
      const x = margin + i * (colW + 2);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, y, colW, 13, 1.5, 1.5, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(item.label, x + 2.5, y + 4.5);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.3);
      doc.setTextColor(15, 23, 42);
      const valLines = doc.splitTextToSize(item.value, colW - 5);
      doc.text(valLines[0] || "-", x + 2.5, y + 10);
    });

    // ---- 3. KPIs RESUMEN ----
    y += 16;
    const kpiItems = [
      { title: `${m.overallPct}%`, sub: `Cumplimiento (${m.statusLabel})`, color: m.overallPct >= 90 ? [5, 150, 105] : m.overallPct >= 75 ? [217, 119, 6] : [220, 38, 38] },
      { title: `${m.evaluated} / ${m.totalItems}`, sub: "Criterios Evaluados", color: [29, 78, 216] },
      { title: `${m.findingsTotal} (${m.findingsHigh} Alta)`, sub: "Hallazgos Registrados", color: m.findingsHigh > 0 ? [220, 38, 38] : [15, 23, 42] },
      { title: `${m.findingsDone}/${m.findingsTotal} (${m.findingsDonePct}%)`, sub: "Acciones Ejecutadas", color: [5, 150, 105] }
    ];

    kpiItems.forEach((k, i) => {
      const x = margin + i * (colW + 2);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(x, y, colW, 14, 1.5, 1.5, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...k.color);
      doc.text(k.title, x + colW / 2, y + 6.8, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.8);
      doc.setTextColor(71, 85, 105);
      doc.text(k.sub, x + colW / 2, y + 11.5, { align: "center" });
    });

    // ---- 4. TABLA DE LOS 5 PILARES ----
    y += 20;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text("1. EVALUACIÓN 360° - LOS 5 PILARES", margin, y);
    doc.setDrawColor(29, 78, 216);
    doc.setLineWidth(0.6);
    doc.line(margin, y + 1.5, pageW - margin, y + 1.5);

    const pillarBody = m.pillarStats.map((s) => {
      const criteriaText = s.pillar.items
        .map((item) => {
          const v = tour.checks[s.pillar.id][item.id];
          const sym = v === "ok" ? "[OK]" : v === "fail" ? "[HALLAZGO]" : v === "na" ? "[N/A]" : "[PEND]";
          return `${sym} ${item.label}`;
        })
        .join("\n");
      const obs = tour.pillarNotes[s.pillar.id] ? `\nObs: ${tour.pillarNotes[s.pillar.id]}` : "";
      return [
        `${s.pillar.number}. ${s.pillar.name}`,
        criteriaText + obs,
        `${s.ok}/${s.applicable}`,
        s.pct === null ? "Pend." : `${s.pct}%`
      ];
    });

    doc.autoTable({
      startY: y + 4,
      margin: { left: margin, right: margin },
      head: [["Pilar", "Criterios Evaluados y Observaciones", "OK", "Puntaje"]],
      body: pillarBody,
      theme: "grid",
      styles: { fontSize: 7.6, cellPadding: 2.4, textColor: [15, 23, 42], valign: "top" },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: "bold" },
        2: { cellWidth: 16, halign: "center", fontStyle: "bold" },
        3: { cellWidth: 18, halign: "center", fontStyle: "bold" }
      }
    });

    // ---- 5. TABLA DE HALLAZGOS Y PRIORIDADES ----
    y = doc.lastAutoTable.finalY + 8;
    if (y > pageH - 45) {
      doc.addPage();
      y = 16;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text("2. REGISTRO DIARIO DE HALLAZGOS, PRIORIDADES Y EJECUCIÓN", margin, y);
    doc.setDrawColor(29, 78, 216);
    doc.line(margin, y + 1.5, pageW - margin, y + 1.5);

    const sortedFindings = [...tour.findings].sort((a, b) => {
      const pDiff = (PRIORITY_WEIGHT[a.priority] || 9) - (PRIORITY_WEIGHT[b.priority] || 9);
      if (pDiff !== 0) return pDiff;
      return (STATUS_WEIGHT[a.status] || 9) - (STATUS_WEIGHT[b.status] || 9);
    });

    const findingsBody =
      sortedFindings.length === 0
        ? [["-", "-", "Sin hallazgos registrados durante el recorrido.", "-", "-", "-"]]
        : sortedFindings.map((f, idx) => {
            const p = getPillarById(f.pillarId);
            const regT = formatDateParts(f.registeredAt).timeShort;
            const endT = f.completedAt ? formatDateParts(f.completedAt).timeShort : "-";
            return [
              String(idx + 1),
              `${p.number}. ${p.name}\nÁrea: ${f.area}`,
              `${f.description}\nAcción: ${f.action}`,
              f.priority,
              `${f.assignee}\nReg: ${regT} | Cierre: ${endT}`,
              f.status
            ];
          });

    doc.autoTable({
      startY: y + 4,
      margin: { left: margin, right: margin },
      head: [["#", "Pilar / Área", "Hallazgo y Acción Inmediata", "Prioridad", "Responsable / Hora", "Estado"]],
      body: findingsBody,
      theme: "grid",
      styles: { fontSize: 7.5, cellPadding: 2.3, textColor: [15, 23, 42], valign: "top" },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 8, halign: "center", fontStyle: "bold" },
        1: { cellWidth: 32 },
        3: { cellWidth: 18, halign: "center", fontStyle: "bold" },
        4: { cellWidth: 32 },
        5: { cellWidth: 21, halign: "center", fontStyle: "bold" }
      },
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 3) {
          if (data.cell.raw === "Alta") {
            data.cell.styles.fillColor = [254, 226, 226];
            data.cell.styles.textColor = [185, 28, 28];
          } else if (data.cell.raw === "Media") {
            data.cell.styles.fillColor = [254, 243, 199];
            data.cell.styles.textColor = [180, 83, 9];
          } else if (data.cell.raw === "Baja") {
            data.cell.styles.fillColor = [224, 242, 254];
            data.cell.styles.textColor = [3, 105, 161];
          }
        }
        if (data.section === "body" && data.column.index === 5) {
          if (data.cell.raw === "Ejecutado") {
            data.cell.styles.fillColor = [220, 252, 231];
            data.cell.styles.textColor = [21, 128, 61];
          } else if (data.cell.raw === "En Proceso") {
            data.cell.styles.fillColor = [219, 234, 254];
            data.cell.styles.textColor = [29, 78, 216];
          }
        }
      }
    });

    // ---- 6. ANEXO FOTOGRÁFICO (SI HAY EVIDENCIAS) ----
    const findingsWithPhotos = sortedFindings.filter((f) => Boolean(f.photo));
    y = doc.lastAutoTable.finalY + 8;

    if (findingsWithPhotos.length > 0) {
      if (y > pageH - 60) {
        doc.addPage();
        y = 16;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text("3. EVIDENCIAS FOTOGRÁFICAS", margin, y);
      doc.setDrawColor(29, 78, 216);
      doc.line(margin, y + 1.5, pageW - margin, y + 1.5);
      y += 5;

      const cardW = (pageW - margin * 2 - 8) / 3;
      const cardH = 38;
      let col = 0;

      findingsWithPhotos.forEach((f) => {
        if (y + cardH > pageH - 20) {
          doc.addPage();
          y = 16;
          col = 0;
        }
        const x = margin + col * (cardW + 4);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, "S");
        try {
          doc.addImage(f.photo, "JPEG", x + 2, y + 2, cardW - 4, 27);
        } catch {
          // Si falla la imagen, omitir sin interrumpir el PDF
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        const cap = doc.splitTextToSize(`${f.area} (${f.priority}) - ${f.status}`, cardW - 4);
        doc.text(cap[0] || "", x + 2, y + 34);

        col++;
        if (col === 3) {
          col = 0;
          y += cardH + 4;
        }
      });

      if (col !== 0) y += cardH + 6;
    }

    // ---- 7. TRAZABILIDAD Y FIRMAS ----
    if (y > pageH - 58) {
      doc.addPage();
      y = 16;
    }

    const secNum = findingsWithPhotos.length > 0 ? 4 : 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${secNum}. SEGUIMIENTO Y TRAZABILIDAD PARA EL SIGUIENTE TURNO`, margin, y);
    doc.setDrawColor(29, 78, 216);
    doc.line(margin, y + 1.5, pageW - margin, y + 1.5);

    y += 5;
    const notesText =
      tour.handoverNotes.trim() || "Sin novedades adicionales registradas para el siguiente turno.";
    const noteLines = doc.splitTextToSize(notesText, pageW - margin * 2 - 6);
    const boxH = Math.max(16, noteLines.length * 4.5 + 6);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, pageW - margin * 2, boxH, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    doc.text(noteLines, margin + 3, y + 5.5);

    y += boxH + 18;
    if (y > pageH - 22) {
      doc.addPage();
      y = 28;
    }

    // Líneas de firma
    const sigW = (pageW - margin * 2 - 20) / 2;
    doc.setDrawColor(51, 65, 85);
    doc.setLineWidth(0.35);
    doc.line(margin, y, margin + sigW, y);
    doc.line(margin + sigW + 20, y, pageW - margin, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(tour.leader || "Líder que ejecuta y entrega", margin + sigW / 2, y + 4.5, { align: "center" });
    doc.text(tour.nextLeader || "Líder que recibe el turno", margin + sigW + 20 + sigW / 2, y + 4.5, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.3);
    doc.setTextColor(100, 116, 139);
    doc.text(`${tour.role || "Líder"} · Entrega Tour`, margin + sigW / 2, y + 8.5, { align: "center" });
    doc.text(`${tour.nextRole || "Siguiente Turno"} · Recibe Trazabilidad`, margin + sigW + 20 + sigW / 2, y + 8.5, { align: "center" });

    // ---- PIE DE PÁGINA EN TODAS LAS PÁGINAS ----
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      const statusFoot = closed
        ? `Tour cerrado: ${closed.fullDisplay}`
        : `Tour iniciado: ${created.fullDisplay}`;
      doc.text(`Tour de Prioridades (${tour.id}) · ${statusFoot}`, margin, pageH - 7);
      doc.text(`Página ${p} de ${totalPages}`, pageW - margin, pageH - 7, { align: "right" });
    }

    const safeStore = (tour.store || "Almacen")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const fileName = `Tour_Prioridades_${safeStore}_${created.fileStamp}.pdf`;

    doc.save(fileName);
    showToast(`PDF diario generado: ${fileName}`, "success");
  }

  // ================= RESPALDO JSON =================
  function exportJsonBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      currentTour,
      historyTours
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Respaldo_Tour_Prioridades_${formatDateParts(new Date()).fileStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Respaldo JSON descargado.", "success");
  }

  function importJsonBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.currentTour) {
          ensureTourIntegrity(data.currentTour);
          currentTour = data.currentTour;
          saveCurrent();
        }
        if (Array.isArray(data.historyTours)) {
          historyTours = data.historyTours;
          saveHistoryStorage();
        }
        renderAll();
        showToast("Respaldo importado correctamente.", "success");
      } catch {
        showToast("El archivo seleccionado no es un respaldo válido.", "danger");
      }
    };
    reader.readAsText(file);
  }

  // ================= EVENTOS =================
  function bindEvents() {
    // Inputs principales del Tour
    const bindField = (elId, fieldKey) => {
      const el = document.getElementById(elId);
      el.addEventListener("input", () => {
        currentTour[fieldKey] = el.value;
        saveCurrent();
        renderDashboardAndSteps();
      });
      el.addEventListener("change", () => {
        currentTour[fieldKey] = el.value;
        saveCurrent();
        renderDashboardAndSteps();
      });
    };

    bindField("inputStore", "store");
    bindField("inputLeader", "leader");
    bindField("inputRole", "role");
    bindField("inputShift", "shift");
    bindField("inputHandoverNotes", "handoverNotes");
    bindField("inputNextLeader", "nextLeader");
    bindField("inputNextRole", "nextRole");

    // Sellar hora actual de inicio
    document.getElementById("btnStampTime").addEventListener("click", () => {
      currentTour.createdAt = new Date().toISOString();
      saveCurrent();
      syncFormInputs();
      showToast("Fecha, día y hora actualizados al momento actual.", "success");
    });

    // Marcar todos pendientes como OK
    document.getElementById("btnMarkAllOk").addEventListener("click", () => {
      let updated = 0;
      PILLARS.forEach((p) => {
        p.items.forEach((item) => {
          if (currentTour.checks[p.id][item.id] === null) {
            currentTour.checks[p.id][item.id] = "ok";
            updated++;
          }
        });
      });
      if (updated > 0) {
        saveCurrent();
        renderPillars();
        renderDashboardAndSteps();
        showToast(`${updated} criterios marcados como OK.`, "success");
      } else {
        showToast("Todos los criterios ya fueron evaluados.", "warning");
      }
    });

    // Delegación de eventos en los 5 pilares
    const pillarsContainer = document.getElementById("pillarsContainer");
    pillarsContainer.addEventListener("click", (e) => {
      const checkBtn = e.target.closest("[data-check-pillar]");
      if (checkBtn) {
        const pId = checkBtn.dataset.checkPillar;
        const itemId = checkBtn.dataset.checkItem;
        const val = checkBtn.dataset.checkVal;
        currentTour.checks[pId][itemId] =
          currentTour.checks[pId][itemId] === val ? null : val;
        saveCurrent();
        renderPillars();
        renderDashboardAndSteps();
        return;
      }

      const quickBtn = e.target.closest("[data-quick-finding]");
      if (quickBtn) {
        openFindingModal({
          pillarId: quickBtn.dataset.quickFinding,
          presetDescription: `Hallazgo en: ${quickBtn.dataset.quickLabel}. `
        });
      }
    });

    pillarsContainer.addEventListener("input", (e) => {
      const noteInput = e.target.closest("[data-pillar-note]");
      if (noteInput) {
        currentTour.pillarNotes[noteInput.dataset.pillarNote] = noteInput.value;
        saveCurrent();
      }
    });

    // Filtros de hallazgos
    ["filterSearch", "filterPillar", "filterPriority", "filterStatus"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderFindings);
      document.getElementById(id).addEventListener("change", renderFindings);
    });

    // Abrir modal nuevo hallazgo
    document.getElementById("btnOpenFindingModal").addEventListener("click", () => {
      openFindingModal();
    });

    // Form hallazgo + foto
    document.getElementById("findingForm").addEventListener("submit", handleFindingSubmit);
    document.getElementById("findingPhoto").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        tempPhotoDataUrl = await compressImageFile(file);
        updatePhotoPreview();
      } catch {
        showToast("No se pudo procesar la imagen seleccionada.", "danger");
      }
    });
    document.getElementById("btnRemovePhoto").addEventListener("click", () => {
      tempPhotoDataUrl = null;
      document.getElementById("findingPhoto").value = "";
      updatePhotoPreview();
    });

    // Acciones en la tabla de hallazgos
    document.getElementById("findingsListContainer").addEventListener("click", (e) => {
      const completeBtn = e.target.closest("[data-finding-complete]");
      if (completeBtn) {
        const f = currentTour.findings.find((x) => x.id === completeBtn.dataset.findingComplete);
        if (f) {
          f.status = "Ejecutado";
          f.completedAt = new Date().toISOString();
          saveCurrent();
          renderDashboardAndSteps();
          renderFindings();
          showToast("Acción marcada como Ejecutada.", "success");
        }
        return;
      }

      const progressBtn = e.target.closest("[data-finding-progress]");
      if (progressBtn) {
        const f = currentTour.findings.find((x) => x.id === progressBtn.dataset.findingProgress);
        if (f) {
          f.status = "En Proceso";
          f.completedAt = null;
          saveCurrent();
          renderDashboardAndSteps();
          renderFindings();
          showToast("Hallazgo actualizado a En Proceso.", "success");
        }
        return;
      }

      const reopenBtn = e.target.closest("[data-finding-reopen]");
      if (reopenBtn) {
        const f = currentTour.findings.find((x) => x.id === reopenBtn.dataset.findingReopen);
        if (f) {
          f.status = "Pendiente";
          f.completedAt = null;
          saveCurrent();
          renderDashboardAndSteps();
          renderFindings();
          showToast("Hallazgo reabierto como Pendiente.", "warning");
        }
        return;
      }

      const editBtn = e.target.closest("[data-finding-edit]");
      if (editBtn) {
        const f = currentTour.findings.find((x) => x.id === editBtn.dataset.findingEdit);
        if (f) openFindingModal({ editFinding: f });
        return;
      }

      const delBtn = e.target.closest("[data-finding-delete]");
      if (delBtn) {
        if (confirm("¿Eliminar este hallazgo del registro diario?")) {
          currentTour.findings = currentTour.findings.filter((x) => x.id !== delBtn.dataset.findingDelete);
          saveCurrent();
          renderDashboardAndSteps();
          renderFindings();
          showToast("Hallazgo eliminado.", "warning");
        }
        return;
      }

      const photoThumb = e.target.closest("[data-view-photo]");
      if (photoThumb) {
        const f = currentTour.findings.find((x) => x.id === photoThumb.dataset.viewPhoto);
        if (f && f.photo) {
          document.getElementById("lightboxImg").src = f.photo;
          document.getElementById("lightboxCaption").textContent = `${f.area} — ${f.description}`;
          openModal("photoLightbox");
        }
      }
    });

    // Finalizar y sellar Tour
    document.getElementById("btnCloseTour").addEventListener("click", () => {
      currentTour.closedAt = new Date().toISOString();
      saveCurrent();
      upsertCurrentInHistory(true);
      syncFormInputs();
      renderDashboardAndSteps();
      showToast("Tour finalizado, sellado con hora exacta y guardado en el historial.", "success");
    });

    // Guardar en historial
    document.getElementById("btnSaveHistory").addEventListener("click", () => {
      upsertCurrentInHistory(false);
    });

    // Nuevo Tour
    document.getElementById("btnNewTour").addEventListener("click", () => {
      const m = computeMetrics(currentTour);
      if (m.evaluated > 0 || m.findingsTotal > 0) {
        if (!confirm("¿Iniciar un nuevo Tour diario? El tour actual se guardará automáticamente en el Historial.")) {
          return;
        }
        upsertCurrentInHistory(true);
      }
      currentTour = createEmptyTour(true);
      saveCurrent();
      renderAll();
      showToast("Nuevo Tour de Prioridades iniciado con fecha y hora actual.", "success");
    });

    // Historial Modal
    document.getElementById("btnHistory").addEventListener("click", () => {
      renderHistoryList();
      openModal("historyModal");
    });

    document.getElementById("historyList").addEventListener("click", (e) => {
      const loadBtn = e.target.closest("[data-history-load]");
      if (loadBtn) {
        const target = historyTours.find((t) => t.id === loadBtn.dataset.historyLoad);
        if (target) {
          upsertCurrentInHistory(true);
          currentTour = JSON.parse(JSON.stringify(target));
          ensureTourIntegrity(currentTour);
          saveCurrent();
          renderAll();
          closeModal("historyModal");
          showToast(`Tour ${target.id} cargado.`, "success");
        }
        return;
      }

      const pdfBtn = e.target.closest("[data-history-pdf]");
      if (pdfBtn) {
        const target = historyTours.find((t) => t.id === pdfBtn.dataset.historyPdf);
        if (target) generatePdfFile(target);
        return;
      }

      const delBtn = e.target.closest("[data-history-delete]");
      if (delBtn) {
        if (confirm("¿Eliminar este registro del historial diario?")) {
          historyTours = historyTours.filter((t) => t.id !== delBtn.dataset.historyDelete);
          saveHistoryStorage();
          renderHistoryList();
          showToast("Registro eliminado del historial.", "warning");
        }
      }
    });

    // Botones de PDF y Vista Previa
    document.getElementById("btnDownloadPdf").addEventListener("click", () => generatePdfFile(currentTour));
    document.getElementById("btnBottomPdf").addEventListener("click", () => generatePdfFile(currentTour));
    document.getElementById("btnModalDownloadPdf").addEventListener("click", () => generatePdfFile(currentTour));
    document.getElementById("btnPreviewPdf").addEventListener("click", () => openPdfPreview(currentTour));
    document.getElementById("btnModalPrintPdf").addEventListener("click", () => printPdfReport(currentTour));

    // Exportar / Importar JSON
    document.getElementById("btnExportJson").addEventListener("click", exportJsonBackup);
    document.getElementById("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) importJsonBackup(file);
      e.target.value = "";
    });

    // Cerrar modales
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => (m.hidden = true));
      }
    });
  }

  // ================= CARGA ASÍNCRONA DE jsPDF (NO BLOQUEANTE) =================
  function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function preloadPdfLibs() {
    if (window.jspdf && window.jspdf.jsPDF) return;
    loadExternalScript("https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js")
      .then(() =>
        loadExternalScript("https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js")
      )
      .catch(() => {
        // Sin conexión o CDN bloqueado: el respaldo offline de impresión PDF funcionará automáticamente.
      });
  }

  // ================= INICIALIZACIÓN =================
  function initApp() {
    loadStorage();
    startLiveClock();
    bindEvents();
    renderAll();
    preloadPdfLibs();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
