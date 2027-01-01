/* ==========================================================================
   UI — navegación de pestañas, modal genérico, dashboard y copia de seguridad
   ========================================================================== */

const UI = (() => {

  const TAB_TITLES = {
    dashboard: 'Resumen',
    clientes: 'Clientes',
    ejercicios: 'Biblioteca de ejercicios',
    rutinas: 'Rutinas de entrenamiento',
    alimentacion: 'Alimentación',
    progreso: 'Progreso',
    glosario: 'Glosario',
    ajustes: 'Ajustes'
  };

  function noClientMsg() {
    return `<div class="empty-state">
      <span class="empty-icon">🧑‍🤝‍🧑</span>
      <h3>Elige o crea un cliente</h3>
      <p>Selecciona un cliente activo arriba, o crea uno nuevo para empezar a trabajar.</p>
      <button class="btn-primary" onclick="Clients.createClient()">+ Nuevo cliente</button>
    </div>`;
  }

  function positionTopnavIndicator() {
    const nav = document.querySelector('.topnav');
    const active = nav && nav.querySelector('.nav-pill.active');
    const indicator = nav && nav.querySelector('.seg-pill');
    if (!active || !indicator) return;

    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }

  window.addEventListener('resize', positionTopnavIndicator);

  function switchTab(tab) {
    State.setTab(tab);
    document.querySelectorAll('.nav-pill[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    positionTopnavIndicator();
    document.querySelectorAll('.bn-item[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('page-title').textContent = TAB_TITLES[tab] || '';
    renderCurrentTab();
    window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  }

  function renderCurrentTab() {
    const container = document.getElementById('page-content');
    const tab = State.s.activeTab;
    if (tab === 'dashboard') return renderDashboard(container);
    if (tab === 'clientes') return container.innerHTML = `<div class="section-header" style="justify-content:space-between;">
        <div><h2 class="section-title">Tus clientes</h2><p class="text-muted">Cambia de cliente activo o gestiona su información.</p></div>
        <button class="btn-primary" onclick="Clients.createClient()">+ Nuevo cliente</button>
      </div><div class="cards-grid clients-grid"></div>`, Clients.renderList(container.querySelector('.clients-grid'));
    if (tab === 'ejercicios') return Exercises.renderLibrary(container);
    if (tab === 'rutinas') return Routines.renderPage(container);
    if (tab === 'alimentacion') return Nutrition.renderPage(container);
    if (tab === 'progreso') return Progress.renderPage(container);
    if (tab === 'glosario') return renderGlossary(container);
    if (tab === 'ajustes') return renderSettings(container);
  }

  function refreshActiveClientBanner() {
    const el = document.getElementById('active-client-banner');
    const c = State.getActiveClient();
    if (!el) return;
    el.innerHTML = c
      ? `<span class="avatar avatar-sm">${Utils.initials(c.name)}</span><span>${Utils.escapeHtml(c.name)}</span>`
      : `<span class="text-muted">Sin cliente activo</span>`;
  }

  /* ---------------- Dashboard ("Hoy") ---------------- */

  // Qué toca entrenar ahora: el día que sigue al último entrenamiento registrado
  // (en la misma rutina). Sin historial, el primer día con ejercicios de la primera rutina.
  function nextWorkout(client) {
    const routines = Routines.all(client.id).filter(r => r.days.some(d => d.exercises.length));
    if (!routines.length) return null;
    const logs = Routines.logsOf(client.id).slice()
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''));
    const last = logs.find(l => routines.some(r => r.id === l.routineId));
    if (last) {
      const r = routines.find(x => x.id === last.routineId);
      const idx = r.days.findIndex(d => d.id === last.dayId);
      for (let step = 1; step <= r.days.length; step++) {
        const d = r.days[(idx + step) % r.days.length];
        if (d.exercises.length) return { routine: r, day: d };
      }
    }
    const r = routines[0];
    return { routine: r, day: r.days.find(d => d.exercises.length) };
  }

  function setupSteps(done) {
    const steps = [
      ['Crea una rutina', 'Elige los ejercicios de cada día.', done.routine],
      ['Registra el primer entrenamiento', 'Anota peso y repeticiones de cada serie.', done.workout],
      ['Anota el peso corporal', 'Así podrás ver el progreso mes a mes.', done.weight]
    ];
    return `<ol class="setup-steps">${steps.map(([t, d, ok]) => `
      <li class="${ok ? 'is-done' : ''}"><span class="setup-mark">${ok ? '✓' : ''}</span>
        <div><strong>${t}</strong><span>${d}</span></div></li>`).join('')}</ol>`;
  }

  function renderDashboard(container) {
    const client = State.getActiveClient();
    const totalClients = Clients.all().length;
    const totalExercises = Exercises.all().length;
    const totalRoutines = Storage.all('routines').length;

    if (!client) {
      container.innerHTML = `
        <div class="hero-card">
          <div>
            <h2>Bienvenido a EJERCILUCAS</h2>
            <p>Tu centro de control para entrenar clientes: rutinas, ejercicios con tutoriales, alimentación y progreso — todo guardado en este navegador.</p>
            <button class="btn-primary" onclick="Clients.createClient()">+ Agregar tu primer cliente</button>
          </div>
        </div>
        <div class="chart-card" style="margin-top:var(--space-4);">
          <h4>Para empezar</h4>
          <ol class="setup-steps">
            <li><span class="setup-mark"></span><div><strong>Agrega un cliente</strong><span>Con su nombre y objetivo principal.</span></div></li>
            <li><span class="setup-mark"></span><div><strong>Crea su rutina</strong><span>Elige los ejercicios de la biblioteca.</span></div></li>
            <li><span class="setup-mark"></span><div><strong>Registra sus entrenamientos</strong><span>Y mira cómo avanza cada mes.</span></div></li>
          </ol>
        </div>
        <div class="stat-cards" style="margin-top:var(--space-4);">
          <div class="stat-card"><span>Clientes</span><strong>${totalClients}</strong></div>
          <div class="stat-card"><span>Ejercicios en biblioteca</span><strong>${totalExercises}</strong></div>
          <div class="stat-card"><span>Rutinas creadas</span><strong>${totalRoutines}</strong></div>
        </div>`;
      return;
    }

    const today = Utils.todayISO();
    const progressLogs = Progress.logsOf(client.id);
    const last = progressLogs[progressLogs.length - 1];
    const nutriLog = Nutrition.logOfDate(client.id, today);
    const kcalToday = Nutrition.totals(nutriLog).kcal;
    const routines = Routines.all(client.id);
    const allWorkouts = Routines.logsOf(client.id);
    const recentWorkouts = allWorkouts.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    const trainedToday = allWorkouts.some(w => w.date === today);
    const next = nextWorkout(client);
    const setupDone = { routine: routines.length > 0, workout: allWorkouts.length > 0, weight: progressLogs.length > 0 };
    const setupComplete = setupDone.routine && setupDone.workout && setupDone.weight;

    const ctaTitle = next
      ? (trainedToday ? 'Ya entrenaste hoy ✓' : 'Entrenar hoy')
      : 'Crea la primera rutina';
    const ctaSub = next
      ? `${Utils.escapeHtml(next.routine.name)} · ${Utils.escapeHtml(next.day.name)}${trainedToday ? ' — registrar otra sesión' : ''}`
      : `Para empezar a registrar entrenamientos de ${Utils.escapeHtml(client.name)}`;

    container.innerHTML = `
      ${Backup.reminderBanner()}
      <section class="today-card">
        <div class="today-head">
          <div class="avatar avatar-lg">${Utils.initials(client.name)}</div>
          <div>
            <p class="today-date">Hoy, ${Utils.formatDate(today, { withYear: false })}</p>
            <h2>${Utils.escapeHtml(client.name)}</h2>
            <p class="text-muted">${client.goal || 'Sin objetivo definido'} · Cliente desde ${Utils.formatDate(client.startDate)}</p>
          </div>
        </div>
        <button type="button" class="today-cta ${trainedToday ? 'is-done' : ''}" id="dash-train">
          <span class="today-cta-icon">🏋️</span>
          <span class="today-cta-text"><strong>${ctaTitle}</strong><small>${ctaSub}</small></span>
          <span class="today-cta-go" aria-hidden="true">›</span>
        </button>
      </section>

      <div class="quick-grid">
        <button type="button" class="quick-btn" id="dash-meal"><span>🍽️</span><strong>Registrar comida</strong><small>${kcalToday}${client.targetCalories ? ' / ' + client.targetCalories : ''} kcal hoy</small></button>
        <button type="button" class="quick-btn" id="dash-weight"><span>⚖️</span><strong>Registrar peso</strong><small>${last ? 'Último: ' + Utils.toUnit(last.weight) + ' ' + Utils.unitLabel() : 'Aún sin registros'}</small></button>
        <button type="button" class="quick-btn" id="dash-progress"><span>📊</span><strong>Ver progreso</strong><small>${progressLogs.length} registro${progressLogs.length === 1 ? '' : 's'}</small></button>
      </div>

      ${setupComplete ? '' : `
      <div class="chart-card" style="margin-top:var(--space-4);">
        <h4>Primeros pasos con ${Utils.escapeHtml(client.name)}</h4>
        ${setupSteps(setupDone)}
      </div>`}

      <div class="stat-cards">
        <div class="stat-card"><span>Peso actual</span><strong>${last ? Utils.toUnit(last.weight) + ' ' + Utils.unitLabel() : 'Sin registros'}</strong></div>
        <div class="stat-card"><span>Kcal hoy</span><strong>${kcalToday}${client.targetCalories ? ' / ' + client.targetCalories : ''}</strong></div>
        <div class="stat-card"><span>Rutinas activas</span><strong>${routines.length}</strong></div>
        <div class="stat-card"><span>Entrenamientos registrados</span><strong>${allWorkouts.length}</strong></div>
      </div>

      <div class="dash-columns">
        <div class="chart-card">
          <h4>Últimos entrenamientos</h4>
          ${recentWorkouts.length ? `<ul class="simple-list">${recentWorkouts.map(w => {
            const vol = w.entries.reduce((s, e) => s + (Exercises.get(e.exerciseId)?.measureByTime ? 0 : Utils.totalVolume(e.sets)), 0);
            const timedSeconds = w.entries.reduce((s, e) => s + (Exercises.get(e.exerciseId)?.measureByTime
              ? e.sets.reduce((total, set) => total + (Number(set.time) || 0), 0)
              : 0), 0);
            return `<li><strong>${Utils.formatDate(w.date, { withYear: false })}</strong> — ${Utils.toUnit(vol)} ${Utils.unitLabel()} de volumen${timedSeconds ? ` · ${timedSeconds} s en ejercicios por tiempo` : ''}</li>`;
          }).join('')}</ul>` : `<p class="text-muted">Aún no hay entrenamientos. Toca "Entrenar hoy" para registrar el primero.</p>`}
        </div>
        <div class="chart-card">
          <h4>Evolución de peso</h4>
          ${progressLogs.length
            ? `<div class="chart-canvas-box"><canvas id="dash-weight-chart"></canvas></div>`
            : `<p class="text-muted">Registra el peso de ${Utils.escapeHtml(client.name)} para ver aquí su evolución.</p>`}
        </div>
      </div>`;

    Backup.wireReminder(container, () => renderDashboard(container));

    const refresh = () => renderDashboard(container);
    container.querySelector('#dash-train').addEventListener('click', () => {
      if (next) Routines.openLogger(next.routine.id, refresh, { dayId: next.day.id });
      else Routines.openBuilder(null, refresh);
    });
    container.querySelector('#dash-meal').addEventListener('click', () => Nutrition.openMealModal(client.id, today, null, refresh));
    container.querySelector('#dash-weight').addEventListener('click', () => Progress.openEntry(client.id, null, refresh));
    container.querySelector('#dash-progress').addEventListener('click', () => switchTab('progreso'));

    if (progressLogs.length) {
      const canvas = document.getElementById('dash-weight-chart');
      if (canvas._chart) canvas._chart.destroy();
      canvas._chart = new Chart(canvas, {
        type: 'line',
        data: { labels: progressLogs.map(p => Utils.formatDate(p.date, { withYear: false, short: true })),
          datasets: [{ data: progressLogs.map(p => Utils.toUnit(p.weight)), borderColor: '#5EEAD4', backgroundColor: 'rgba(94,234,212,.15)', fill: true, pointBackgroundColor: '#5EEAD4' }] },
        options: Charts.lineOptions()
      });
    }
  }

  /* ---------------- Ajustes / respaldo ---------------- */

  function renderSettings(container) {
    const usage = Photos.usage();
    const db = Storage.get();
    const unit = db.settings.units === 'lb' ? 'lb' : 'kg';

    // Estado del respaldo: verde si es reciente, ámbar si hace falta uno
    const at = db.lastBackupAt;
    const days = at ? Math.floor((Date.now() - new Date(at).getTime()) / 86400000) : null;
    let pillClass = 'is-ok', pillText = 'Respaldo de hoy';
    if (!db.clients.length && !at) { pillClass = ''; pillText = 'Sin datos todavía'; }
    else if (days === null) { pillClass = 'is-warn'; pillText = 'Sin respaldo'; }
    else if (days >= 7) { pillClass = 'is-warn'; pillText = `Hace ${days} días`; }
    else if (days === 1) pillText = 'Respaldo de ayer';
    else if (days > 1) pillText = `Hace ${days} días`;

    container.innerHTML = `
      <div class="settings-head">
        <h2 class="section-title">Ajustes</h2>
        <p class="text-muted">Todo se guarda en este navegador. Haz copias de seguridad seguido para no perder información.</p>
      </div>

      <div class="settings-layout">
        <section class="settings-card">
          <header class="settings-card-head">
            <h4>💾 Copia de seguridad</h4>
            <span class="status-pill ${pillClass}">${pillText}</span>
          </header>
          <p class="settings-hint">Guarda un archivo con tus datos. Si limpias el navegador, esa copia es la única forma de recuperarlos.</p>
          <div class="settings-actions">
            <button class="btn-primary" id="st-export">📄 Exportar datos…</button>
            <label class="btn-secondary file-btn">📥 Importar datos…
              <input type="file" id="st-import" accept=".json" style="display:none">
            </label>
          </div>
          <details class="settings-more">
            <summary>Respaldar solo una categoría</summary>
            <div class="backup-category-list">
              ${Object.entries(Backup.SECTIONS).map(([key, section]) => `
                <button type="button" class="btn-sm btn-secondary" data-backup-section="${key}">${section.label}</button>`).join('')}
            </div>
          </details>
          <p class="settings-hint">Al importar eliges qué categorías aplicar: <strong>Combinar</strong> conserva lo que ya tienes y <strong>Reemplazar</strong> lo sustituye.</p>
        </section>

        <div class="settings-side">
          <section class="settings-card">
            <header class="settings-card-head"><h4>🎨 Apariencia</h4></header>
            <label class="switch-row"><span>Modo oscuro</span>
              <input type="checkbox" class="switch" id="st-dark" ${db.settings.darkMode ? 'checked' : ''}></label>
            <div class="switch-row">
              <span>Unidades de peso</span>
              <div class="seg" id="st-units" role="group" aria-label="Unidades de peso">
                <button type="button" class="seg-btn ${unit === 'kg' ? 'active' : ''}" data-unit="kg">kg</button>
                <button type="button" class="seg-btn ${unit === 'lb' ? 'active' : ''}" data-unit="lb">lb</button>
              </div>
            </div>
          </section>

          <section class="settings-card">
            <header class="settings-card-head"><h4>❓ Ayuda</h4></header>
            <p class="settings-hint">Repasa cómo funciona la app o busca qué significa cada término.</p>
            <div class="settings-actions">
              <button class="btn-secondary" id="st-tour">👋 Ver guía de inicio</button>
              <button class="btn-secondary" id="st-glossary">📖 Abrir glosario</button>
            </div>
          </section>

          <section class="settings-card">
            <header class="settings-card-head"><h4>💪 Músculos y secciones</h4></header>
            <p class="settings-hint">Agrega o quita músculos y crea secciones del cuerpo para entrenamientos más específicos.</p>
            <div class="settings-actions">
              <button class="btn-secondary" id="st-muscles">⚙️ Gestionar músculos</button>
            </div>
          </section>

          <section class="settings-card">
            <header class="settings-card-head"><h4>🗄️ Almacenamiento</h4><span class="status-pill ${usage.pct >= 85 ? 'is-warn' : ''}">${usage.pct}% usado</span></header>
            <div class="storage-bar"><div class="storage-bar-fill ${usage.pct >= 85 ? 'is-high' : ''}" style="width:${Math.max(usage.pct, 2)}%"></div></div>
            <p class="settings-hint">${Photos.formatSize(usage.total)} de ~5 MB. Fotos: ${Photos.formatSize(usage.photoChars)} en ${usage.count} imagen${usage.count === 1 ? '' : 'es'}.</p>
            <button class="btn-secondary" id="st-optimize" ${usage.count ? '' : 'disabled'}>🗜️ Optimizar fotos guardadas</button>
          </section>

          <section class="settings-card is-danger">
            <header class="settings-card-head"><h4>⚠️ Zona de riesgo</h4></header>
            <p class="settings-hint">Borra toda la información guardada en este navegador. No se puede deshacer; descarga una copia antes.</p>
            <button class="btn-danger-outline" id="st-reset">Borrar todos los datos</button>
          </section>
        </div>
      </div>`;

    container.querySelector('#st-export').addEventListener('click', () => Backup.openExport(() => renderSettings(container)));
    container.querySelectorAll('[data-backup-section]').forEach(button => {
      button.addEventListener('click', () => Backup.exportSection(button.dataset.backupSection));
    });
    container.querySelector('#st-import').addEventListener('change', e => {
      const file = e.target.files[0];
      e.target.value = ''; // permite volver a elegir el mismo archivo
      Backup.startImport(file, bootstrapAfterDataChange);
    });
    container.querySelector('#st-optimize').addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const r = await Photos.optimizeStored((done, total) => { btn.textContent = `Optimizando ${done}/${total}…`; });
      if (!r.processed) Utils.toast('No hay fotos pesadas que optimizar', 'info');
      else Utils.toast(`Listo: ${Photos.formatSize(r.saved)} liberados${r.failed ? ` (${r.failed} no se pudieron procesar)` : ''}`, 'success');
      renderSettings(container);
    });
    container.querySelector('#st-dark').addEventListener('change', e => setDarkMode(e.target.checked));
    container.querySelector('#st-tour').addEventListener('click', () => Help.startTour());
    container.querySelector('#st-glossary').addEventListener('click', () => Help.openGlossary());
    container.querySelector('#st-muscles').addEventListener('click', () => MuscleManager.open());
    container.querySelectorAll('#st-units .seg-btn').forEach(btn => btn.addEventListener('click', () => {
      const next = btn.dataset.unit;
      if (Storage.get().settings.units === next) return;
      Storage.get().settings.units = next; Storage.save();
      Utils.toast(`Unidad de peso cambiada a ${next === 'lb' ? 'libras' : 'kilogramos'}`, 'success');
      renderSettings(container);
    }));
    container.querySelector('#st-reset').addEventListener('click', () => {
      confirm('Esto borrará TODOS los datos guardados en este navegador. ¿Continuar?', () => {
        Storage.resetAll();
        bootstrapAfterDataChange();
        Utils.toast('Datos reiniciados', 'info');
      });
    });
  }

  /* ---------------- Glosario (sección independiente) ---------------- */

  function renderGlossary(container) {
    Help.renderGlossary(container);
  }

  function openGlossary() {
    closeModal();
    switchTab('glosario');
  }

  function bootstrapAfterDataChange() {
    State.init();
    Clients.renderSwitcher();
    refreshActiveClientBanner();
    renderCurrentTab();
  }

  function setDarkMode(on) {
    Storage.get().settings.darkMode = on;
    Storage.save();
    document.body.classList.toggle('dark', on);
    const icon = document.getElementById('dark-icon');
    const label = document.getElementById('dark-label');
    if (icon) icon.textContent = on ? '☀️' : '🌙';
    if (label) label.textContent = on ? 'Modo claro' : 'Modo oscuro';
    const check = document.getElementById('st-dark');
    if (check) check.checked = on;
  }

  /* ---------------- Modal genérico (con pila para diálogos anidados) ---------------- */
  /* Ej: constructor de rutina → elegir ejercicio → tutorial, y "volver" hasta el nivel anterior. */

  let onConfirmHandler = null;
  let modalStack = [];
  let currentModalOpts = null;
  let modalStepper = null;

  const MODAL_FIELD_SELECTOR = [
    'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]):not([type=search])',
    'select',
    'textarea'
  ].join(',');
  const MODAL_PRIMARY_FIELD_SELECTOR = [
    'input:not([type]):not([type=hidden])',
    'input[type=text],input[type=email],input[type=tel],input[type=number]',
    'input[type=date],input[type=time],input[type=url],input[type=password]',
    'select',
    'textarea'
  ].join(',');

  function clearModalStepper() {
    if (!modalStepper) return;
    modalStepper.observer?.disconnect();
    modalStepper.opts.stepperIndex = modalStepper.index;
    modalStepper.units.forEach(unit => {
      if (unit.element.isConnected) {
        unit.element.hidden = unit.wasHidden;
        unit.element.style.display = unit.display;
      }
    });
    modalStepper.indicator.remove();
    const previous = document.getElementById('modal-step-prev');
    if (previous) previous.hidden = true;
    document.getElementById('modal-confirm').textContent = modalStepper.confirmLabel;
    modalStepper = null;
  }

  function modalFieldGroups(bodyHost) {
    const candidates = [bodyHost, ...bodyHost.querySelectorAll('*')];
    let bestGroups = [];

    candidates.forEach(candidate => {
      const groups = [...candidate.children].filter(child =>
        !child.hidden && child.style.display !== 'none'
        && (child.classList.contains('field') || child.matches(MODAL_FIELD_SELECTOR) || child.querySelector(MODAL_FIELD_SELECTOR)));
      if (groups.length > bestGroups.length) bestGroups = groups;
    });
    return bestGroups;
  }

  function renderModalStepper() {
    if (!modalStepper) return;
    const { pages, index, indicator, confirmLabel } = modalStepper;

    modalStepper.units.forEach(unit => {
      const hidden = unit.wasHidden || !pages[index].includes(unit.element);
      unit.element.hidden = hidden;
      unit.element.style.display = hidden ? 'none' : unit.display;
    });
    indicator.setAttribute('aria-label', `Paso ${index + 1} de ${pages.length}`);
    indicator.innerHTML = pages.map((_, pageIndex) => `
      ${pageIndex ? `<span class="step-line ${pageIndex <= index ? 'filled' : ''}" aria-hidden="true"><span class="step-line-fill"></span></span>` : ''}
      <span class="step ${pageIndex < index ? 'done' : ''} ${pageIndex === index ? 'active' : ''}" ${pageIndex === index ? 'aria-current="step"' : ''}>
        <span class="step-circle">${pageIndex + 1}</span>
      </span>`).join('');

    const previous = document.getElementById('modal-step-prev');
    previous.hidden = index === 0;
    document.getElementById('modal-confirm').textContent = index === pages.length - 1 ? confirmLabel : 'Siguiente';
  }

  function refreshModalStepper() {
    if (!modalStepper) return;
    const currentIndex = modalStepper.index;
    modalStepper.units.forEach(unit => {
      if (unit.element.isConnected) {
        unit.element.hidden = unit.wasHidden;
        unit.element.style.display = unit.display;
      }
    });
    const bodyHost = document.getElementById('modal-body');
    if (!bodyHost.querySelector(MODAL_PRIMARY_FIELD_SELECTOR)) {
      clearModalStepper();
      return;
    }
    const groups = modalFieldGroups(bodyHost);
    if (groups.length < 2) {
      clearModalStepper();
      return;
    }

    const pageCount = Math.min(5, Math.max(2, Math.ceil(groups.length / 3)));
    const groupsPerPage = Math.ceil(groups.length / pageCount);
    modalStepper.units = groups.map(element => ({
      element,
      wasHidden: element.hidden,
      display: element.style.display
    }));
    modalStepper.pages = Array.from({ length: pageCount }, (_, pageIndex) =>
      groups.slice(pageIndex * groupsPerPage, (pageIndex + 1) * groupsPerPage));
    modalStepper.index = Math.min(currentIndex, pageCount - 1);
    renderModalStepper();
  }

  function setupModalStepper(opts) {
    if (opts.hideFooter || !currentModalOpts || currentModalOpts !== opts) return;
    const bodyHost = document.getElementById('modal-body');
    if (!bodyHost.querySelector(MODAL_PRIMARY_FIELD_SELECTOR)) return;
    const groups = modalFieldGroups(bodyHost);
    if (groups.length < 2) return;

    const pageCount = Math.min(5, Math.max(2, Math.ceil(groups.length / 3)));
    const groupsPerPage = Math.ceil(groups.length / pageCount);
    const indicator = document.createElement('div');
    indicator.className = 'stepper-pill';
    indicator.setAttribute('role', 'group');
    indicator.setAttribute('aria-label', 'Progreso del formulario');
    indicator.setAttribute('aria-live', 'polite');
    document.getElementById('modal').insertBefore(indicator, bodyHost);

    modalStepper = {
      opts,
      index: Math.min(Number(opts.stepperIndex) || 0, pageCount - 1),
      pages: Array.from({ length: pageCount }, (_, pageIndex) =>
        groups.slice(pageIndex * groupsPerPage, (pageIndex + 1) * groupsPerPage)),
      units: groups.map(element => ({
        element,
        wasHidden: element.hidden,
        display: element.style.display
      })),
      indicator,
      confirmLabel: opts.confirmLabel || 'Guardar',
      observer: null
    };
    renderModalStepper();

    if (window.MutationObserver) {
      modalStepper.observer = new MutationObserver(refreshModalStepper);
      modalStepper.observer.observe(bodyHost, { childList: true, subtree: true });
    }
  }

  function validateModalStep() {
    if (!modalStepper) return true;
    const controls = modalStepper.pages[modalStepper.index]
      .flatMap(group => [...group.querySelectorAll(MODAL_FIELD_SELECTOR)])
      .filter(control => !control.disabled && control.getClientRects().length);
    for (const control of controls) {
      if (!control.checkValidity()) {
        control.reportValidity();
        control.focus();
        return false;
      }
    }
    return true;
  }

  function applyModal(opts) {
    const { title, body, bodyEl, confirmLabel = 'Guardar', hideFooter = false, wide = false, onConfirm } = opts;
    clearModalStepper();
    const modal = document.getElementById('modal');
    const bodyHost = document.getElementById('modal-body');
    modal.classList.toggle('modal-wide', !!wide);
    document.getElementById('modal-title').textContent = title || '';
    bodyHost.innerHTML = '';
    if (bodyEl) bodyHost.appendChild(bodyEl);
    else bodyHost.innerHTML = body || '';

    document.getElementById('modal-footer').style.display = hideFooter ? 'none' : '';
    document.getElementById('modal-confirm').textContent = confirmLabel;
    onConfirmHandler = onConfirm || null;
    currentModalOpts = opts;
  }

  function openModal(opts) {
    const overlay = document.getElementById('modal-overlay');
    if (overlay.classList.contains('open') && currentModalOpts) {
      modalStack.push(currentModalOpts);
    }
    applyModal(opts);
    overlay.classList.add('open');
    document.body.classList.add('modal-open');
    if (opts.onOpen) opts.onOpen();
    setupModalStepper(opts);
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    const closing = currentModalOpts;
    if (modalStack.length) {
      applyModal(modalStack.pop());
      if (closing && closing.onClose) closing.onClose();
      setupModalStepper(currentModalOpts);
      return;
    }
    clearModalStepper();
    overlay.classList.remove('open');
    document.body.classList.remove('modal-open');
    currentModalOpts = null;
    onConfirmHandler = null;
    if (closing && closing.onClose) closing.onClose();
  }

  function confirm(message, onYes) {
    openModal({
      title: 'Confirmar acción',
      body: `<p>${message}</p>`,
      confirmLabel: 'Sí, continuar',
      onConfirm: () => { onYes(); }
    });
  }

  function initModal() {
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-step-prev').addEventListener('click', () => {
      if (!modalStepper || modalStepper.index === 0) return;
      modalStepper.index--;
      renderModalStepper();
    });
    document.getElementById('modal-cancel-x').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target.id === 'modal-overlay') closeModal(); });
    document.getElementById('modal-confirm').addEventListener('click', () => {
      if (modalStepper) {
        if (!validateModalStep()) return;
        if (modalStepper.index < modalStepper.pages.length - 1) {
          modalStepper.index++;
          renderModalStepper();
          return;
        }
      }
      const result = onConfirmHandler ? onConfirmHandler() : true;
      if (result !== false) closeModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  }

  return {
    TAB_TITLES, noClientMsg, switchTab, renderCurrentTab, refreshActiveClientBanner,
    renderDashboard, renderSettings, bootstrapAfterDataChange, setDarkMode,
    openModal, closeModal, confirm, initModal, openGlossary
  };
})();
