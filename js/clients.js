/* ==========================================================================
   CLIENTS — alta/edición/borrado de clientes y selector de cliente activo
   (equivalente al selector de "bazar activo", aquí aplicado a clientes)
   ========================================================================== */

const Clients = (() => {

  const GOALS = ['Pérdida de grasa', 'Ganancia muscular', 'Rendimiento deportivo', 'Salud general', 'Rehabilitación'];

  function all() { return Storage.all('clients'); }
  function get(id) { return Storage.find('clients', id); }

  function renderSwitcher() {
    const sel = document.getElementById('client-select-global');
    if (!sel) return;
    const list = all();
    sel.innerHTML = list.length
      ? list.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('')
      : `<option value="">Sin clientes</option>`;
    sel.value = State.s.activeClientId || '';
  }

  function switchClient(id) {
    State.setActiveClient(id || null);
    UI.refreshActiveClientBanner();
    UI.renderCurrentTab();
  }

  function createClient() { openModal(null); }

  const LEVELS = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };
  const esc = Utils.escapeHtml;

  // Nivel sugerido según el historial (aproximado; el entrenador decide). Ver ReferenceData.LEVEL_HINT.
  function suggestLevel(clientId) {
    const logs = Storage.all('workoutLogs').filter(l => l.clientId === clientId && l.date).sort((a, b) => a.date.localeCompare(b.date));
    if (!logs.length) return null;
    const h = ReferenceData.LEVEL_HINT;
    const sessions = logs.length;
    const months = Math.max(0, Math.floor((Date.now() - new Date(logs[0].date + 'T00:00:00').getTime()) / (86400000 * 30.4)));
    let level = 'avanzado';
    if (months < h.beginnerMonths || sessions < h.beginnerSessions) level = 'principiante';
    else if (months < h.intermediateMonths || sessions < h.intermediateSessions) level = 'intermedio';
    return { level, sessions, months };
  }

  function openModal(id) {
    const editing = id ? get(id) : null;
    let excluded = editing ? (editing.excludedExerciseIds || []).filter(x => Exercises.get(x)) : [];
    const sug = editing ? suggestLevel(editing.id) : null;
    const history = editing ? (editing.goalHistory || []) : [];

    const goalField = editing
      ? `<div class="field"><span>${Help.term('objetivo', 'Objetivo principal')}</span>
          <div class="field-inline"><strong id="f-goal-text">${esc(editing.goal || 'Sin objetivo definido')}</strong>
            <button type="button" class="btn-sm btn-secondary" id="f-goal-change">🎯 Cambiar objetivo…</button></div></div>`
      : `<label class="field"><span>${Help.term('objetivo', 'Objetivo principal')}</span>
          <select id="f-goal">${GOALS.map(g => `<option>${g}</option>`).join('')}</select></label>`;

    const body = `
      <div class="form-grid">
        <label class="field"><span>Nombre completo</span>
          <input type="text" id="f-name" value="${editing ? esc(editing.name) : ''}" placeholder="Ej. Ana Torres" required></label>
        ${goalField}
        <label class="field"><span>${Help.term('nivel', 'Nivel de experiencia')}</span>
          <select id="f-level"><option value="">Sin definir</option>${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${editing?.level === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <small class="text-muted" style="font-weight:400;" id="f-level-hint">${sug
            ? `Según su historial (${sug.sessions} sesiones en ${sug.months} ${sug.months === 1 ? 'mes' : 'meses'}): <strong>${LEVELS[sug.level]}</strong>. <button type="button" class="link-btn" id="f-level-use">Usar</button>`
            : 'Sin entrenamientos registrados: elígelo a mano.'}</small></label>
        <label class="field"><span>Minutos por sesión</span>
          <input type="number" id="f-minutes" value="${editing?.sessionMinutes || ''}" min="10" max="240" inputmode="numeric" placeholder="Ej. 60"></label>
        <label class="field"><span>Correo</span>
          <input type="email" id="f-email" value="${editing ? esc(editing.email || '') : ''}"></label>
        <label class="field"><span>Teléfono</span>
          <input type="tel" id="f-phone" value="${editing ? esc(editing.phone || '') : ''}"></label>
        <label class="field"><span>Fecha de nacimiento</span>
          <input type="date" id="f-birth" value="${editing?.birthdate || ''}"></label>
        <label class="field"><span>Altura (cm)</span>
          <input type="number" id="f-height" value="${editing?.height || ''}" min="0"></label>
        <label class="field"><span>Fecha de inicio</span>
          <input type="date" id="f-start" value="${editing?.startDate || Utils.todayISO()}"></label>
        <label class="field"><span>Meta calórica diaria (kcal)</span>
          <input type="number" id="f-kcal" value="${editing?.targetCalories || ''}" min="0"></label>
        <div class="field field-wide"><span>Ejercicios a evitar con este cliente (opcional)</span>
          <div class="excl-list" id="f-excl"></div>
          <button type="button" class="btn-sm btn-secondary mgr-open" id="f-excl-pick">+ Elegir ejercicios…</button>
          <small class="text-muted" style="font-weight:400;">Las plantillas no los usarán. La app no registra ni interpreta condiciones de salud: las molestias se anotan en las notas.</small></div>
        <label class="field field-wide"><span>Notas</span>
          <textarea id="f-notes" rows="3" placeholder="Lesiones, preferencias, disponibilidad...">${editing ? esc(editing.notes || '') : ''}</textarea></label>
        ${history.length ? `<details class="field field-wide goal-history"><summary>Historial de objetivo (${history.length})</summary>
          <ul>${history.slice().reverse().map(g => `<li><strong>${Utils.formatDate(g.date)}</strong> · ${esc(g.from || 'Sin objetivo')} → ${esc(g.to)}${g.reason ? ` <span class="text-muted">(${esc(g.reason)})</span>` : ''}</li>`).join('')}</ul></details>` : ''}
      </div>`;

    const host = document.createElement('div');
    host.innerHTML = body;

    const paintExcluded = () => {
      const box = host.querySelector('#f-excl');
      box.innerHTML = excluded.length
        ? excluded.map(x => `<button type="button" class="chip chip-removable" data-id="${esc(x)}" title="Quitar">🚫 ${esc(Exercises.get(x).name)} ✕</button>`).join('')
        : '<span class="text-muted" style="font-size:var(--fs-xs); font-weight:400;">Ninguno</span>';
    };
    host.querySelector('#f-excl').addEventListener('click', e => {
      const chip = e.target.closest('.chip-removable');
      if (!chip) return;
      excluded = excluded.filter(x => x !== chip.dataset.id);
      paintExcluded();
    });
    host.querySelector('#f-excl-pick').addEventListener('click', () => pickExcluded(excluded, list => { excluded = list; paintExcluded(); }));
    const useBtn = host.querySelector('#f-level-use');
    if (useBtn) useBtn.addEventListener('click', () => { host.querySelector('#f-level').value = sug.level; });
    const changeBtn = host.querySelector('#f-goal-change');
    if (changeBtn) changeBtn.addEventListener('click', () => openGoalChange(editing.id, () => {
      host.querySelector('#f-goal-text').textContent = get(editing.id).goal || 'Sin objetivo definido';
    }));
    paintExcluded();

    UI.openModal({
      title: editing ? 'Editar cliente' : 'Nuevo cliente',
      bodyEl: host,
      confirmLabel: editing ? 'Guardar cambios' : 'Crear cliente',
      onConfirm: () => {
        const name = host.querySelector('#f-name').value.trim();
        if (!name) { Utils.toast('El nombre es obligatorio', 'danger'); return false; }
        const data = {
          name,
          level: host.querySelector('#f-level').value,
          sessionMinutes: Number(host.querySelector('#f-minutes').value) || null,
          excludedExerciseIds: excluded.slice(),
          email: host.querySelector('#f-email').value.trim(),
          phone: host.querySelector('#f-phone').value.trim(),
          birthdate: host.querySelector('#f-birth').value,
          height: Number(host.querySelector('#f-height').value) || null,
          startDate: host.querySelector('#f-start').value || Utils.todayISO(),
          targetCalories: Number(host.querySelector('#f-kcal').value) || null,
          notes: host.querySelector('#f-notes').value.trim()
        };
        if (editing) {
          Storage.update('clients', editing.id, data);   // el objetivo solo cambia desde "Cambiar objetivo" (deja historial)
          Utils.toast('Cliente actualizado', 'success');
        } else {
          const created = Storage.insert('clients', { ...data, goal: host.querySelector('#f-goal').value, goalHistory: [] });
          Utils.toast('Cliente creado', 'success');
          State.setActiveClient(created.id);
        }
        renderSwitcher();
        UI.refreshActiveClientBanner();
        UI.renderCurrentTab();
      }
    });
  }

  /* ---------------- Elegir ejercicios a evitar (selección múltiple) ---------------- */

  function pickExcluded(current, onDone) {
    const selected = new Set(current);
    const host = document.createElement('div');
    const list = Exercises.all().slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
    host.innerHTML = `
      <input type="search" id="ex-q" class="search-input" style="width:100%; margin-bottom:var(--space-3);" placeholder="Buscar ejercicio..." aria-label="Buscar ejercicio">
      <div class="gym-pick-list">${list.map(ex => `
        <label class="section-check gym-pick-row" data-name="${esc(ex.name.toLowerCase())}">
          <input type="checkbox" data-id="${esc(ex.id)}" ${selected.has(ex.id) ? 'checked' : ''}>
          <span>${esc(ex.name)}<span class="gym-meta">${esc(ex.muscles.map(m => MuscleMap.muscleLabel(m)).join(', '))} · ${esc(ex.equipment || 'Sin equipo')}</span></span>
        </label>`).join('')}</div>`;
    host.addEventListener('change', e => {
      const cb = e.target.closest('input[data-id]');
      if (!cb) return;
      if (cb.checked) selected.add(cb.dataset.id); else selected.delete(cb.dataset.id);
    });
    host.querySelector('#ex-q').addEventListener('input', Utils.debounce(e => {
      const q = e.target.value.trim().toLowerCase();
      host.querySelectorAll('.gym-pick-row').forEach(r => { r.style.display = !q || r.dataset.name.includes(q) ? '' : 'none'; });
    }, 120));
    UI.openModal({
      title: '🚫 Ejercicios a evitar',
      bodyEl: host,
      wide: true,
      confirmLabel: 'Guardar selección',
      onConfirm: () => { onDone([...selected]); }
    });
  }

  /* ---------------- Cambiar objetivo ---------------- */

  function openGoalChange(id, onDone) {
    const c = get(id);
    if (!c) return;
    const options = GOALS.filter(g => g !== c.goal);
    const st = { to: options[0], reason: '', date: Utils.todayISO() };
    const host = document.createElement('div');
    const profiles = ReferenceData.GOAL_PROFILES;

    const paint = () => {
      const from = profiles[c.goal] || null, to = profiles[st.to];
      host.innerHTML = `
        <p class="text-muted" style="font-size:var(--fs-sm);">Objetivo actual de ${esc(c.name)}: <strong>${esc(c.goal || 'Sin objetivo definido')}</strong>. Elige el nuevo y revisa qué cambia. Todavía no se modifica nada.</p>
        <label class="field"><span>Nuevo objetivo</span>
          <select id="gc-to">${options.map(g => `<option ${g === st.to ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <div class="goal-table-wrap"><table class="table-compact goal-table">
          <thead><tr><th></th><th>Ahora</th><th>Nuevo</th></tr></thead>
          <tbody>${ReferenceData.GOAL_ROWS.map(([k, label]) => `
            <tr><th scope="row">${label}</th><td>${from ? esc(from[k]) : '—'}</td><td><strong>${esc(to[k])}</strong></td></tr>`).join('')}</tbody>
        </table></div>
        <div class="dep-warning">${esc(to.note)}</div>
        <div class="form-grid" style="margin-top:var(--space-3);">
          <label class="field"><span>Fecha del cambio</span><input type="date" id="gc-date" value="${st.date}"></label>
          <label class="field"><span>Motivo (opcional)</span><input type="text" id="gc-reason" maxlength="120" value="${esc(st.reason)}" placeholder="Ej. terminó la etapa de definición"></label>
        </div>
        <p class="text-muted" style="font-size:var(--fs-xs);">Cambiar de objetivo nunca modifica las rutinas ni los registros que ya existen. Los valores de la tabla son los predeterminados del generador de plantillas.</p>`;
      host.querySelector('#gc-to').addEventListener('change', e => { st.to = e.target.value; paint(); });
      host.querySelector('#gc-date').addEventListener('input', e => { st.date = e.target.value; });
      host.querySelector('#gc-reason').addEventListener('input', e => { st.reason = e.target.value; });
    };

    UI.openModal({
      title: '🎯 Cambiar objetivo',
      bodyEl: host,
      wide: true,
      confirmLabel: 'Guardar cambio',
      onOpen: paint,
      onConfirm: () => {
        const fresh = get(id);
        const entry = { date: st.date || Utils.todayISO(), from: fresh.goal || '', to: st.to, reason: st.reason.trim(), at: new Date().toISOString() };
        Storage.update('clients', id, { goal: st.to, goalHistory: [...(fresh.goalHistory || []), entry] });
        Utils.toast(`Objetivo cambiado a ${st.to}`, 'success');
        renderSwitcher();
        UI.renderCurrentTab();
        if (onDone) onDone();
        // Al cerrar este diálogo se ofrece qué hacer con las rutinas (no se cambia nada por sí solo)
        setTimeout(() => afterGoalChange(id), 0);
      }
    });
  }

  function afterGoalChange(id) {
    const c = get(id);
    if (!c) return;
    const host = document.createElement('div');
    host.innerHTML = `
      <p>El objetivo de <strong>${esc(c.name)}</strong> ahora es <strong>${esc(c.goal)}</strong>. Sus rutinas y registros siguen igual. ¿Qué quieres hacer?</p>
      <div class="tpl-choices">
        <button type="button" class="tpl-choice" id="agc-new"><strong>A · Crear una rutina nueva con una plantilla</strong>
          <small>Abre el asistente de plantillas para ${esc(c.name)}. La rutina anterior no se toca.</small></button>
        <button type="button" class="tpl-choice" id="agc-trans" disabled style="opacity:.6; cursor:not-allowed;"><strong>B · Transición de 2 a 4 semanas (próximamente)</strong>
          <small>Un bloque corto que baja el volumen y sube las repeticiones poco a poco. Llegará junto con los bloques de entrenamiento.</small></button>
      </div>
      <p class="text-muted" style="font-size:var(--fs-xs); margin-top:var(--space-3);">También puedes dejar todo como está y seguir con la rutina actual.</p>`;
    host.querySelector('#agc-new').addEventListener('click', () => {
      UI.closeModal();
      setTimeout(() => {
        if (State.s.activeClientId !== id) switchClient(id);
        Templates.openWizard(() => UI.renderCurrentTab());
      }, 0);
    });
    UI.openModal({ title: 'Objetivo actualizado', bodyEl: host, confirmLabel: 'Dejar todo como está' });
  }

  function deleteClient(id) {
    const c = get(id);
    if (!c) return;
    UI.confirm(`¿Eliminar a "${c.name}"? Se borrarán también sus rutinas, registros de nutrición y progreso.`, () => {
      Storage.remove('clients', id);
      Storage.removeWhere('routines', r => r.clientId === id);
      Storage.removeWhere('workoutLogs', r => r.clientId === id);
      Storage.removeWhere('nutritionLogs', r => r.clientId === id);
      Storage.removeWhere('progressLogs', r => r.clientId === id);
      if (State.s.activeClientId === id) {
        State.setActiveClient(all()[0]?.id || null);
      }
      renderSwitcher();
      UI.refreshActiveClientBanner();
      UI.renderCurrentTab();
      Utils.toast('Cliente eliminado', 'info');
    });
  }

  function card(c) {
    const isActive = c.id === State.s.activeClientId;
    const a = Utils.age(c.birthdate);
    const lastProgress = Storage.all('progressLogs').filter(p => p.clientId === c.id).sort((x, y) => y.date.localeCompare(x.date))[0];
    return `
    <article class="client-card ${isActive ? 'is-active' : ''}" data-id="${c.id}">
      <div class="client-card-top">
        <div class="avatar">${Utils.initials(c.name)}</div>
        <div class="client-card-info">
          <h3>${Utils.escapeHtml(c.name)}</h3>
          <span class="text-muted" style="font-size:var(--fs-xs)">${esc(c.goal || 'Sin objetivo definido')}${c.level && LEVELS[c.level] ? ' · ' + LEVELS[c.level] : ''}${a ? ' · ' + a + ' años' : ''}</span>
        </div>
        ${isActive ? '<span class="badge badge-accent">Activo</span>' : ''}
      </div>
      <div class="client-card-stats">
        <div><strong>${lastProgress ? Utils.toUnit(lastProgress.weight) + ' ' + Utils.unitLabel() : '—'}</strong><span>Último peso</span></div>
        <div><strong>${Storage.all('routines').filter(r => r.clientId === c.id).length}</strong><span>Rutinas</span></div>
        <div><strong>${Utils.formatDate(c.startDate, { withYear: false })}</strong><span>Desde</span></div>
      </div>
      <div class="client-card-actions">
        <button class="btn-sm btn-secondary" data-act="select">${isActive ? '✓ Activo' : 'Usar cliente'}</button>
        <button class="btn-icon-sm" data-act="goal" title="Cambiar objetivo" aria-label="Cambiar objetivo">🎯</button>
        <button class="btn-icon-sm" data-act="edit" title="Editar">✏️</button>
        <button class="btn-icon-sm" data-act="delete" title="Eliminar">🗑️</button>
      </div>
    </article>`;
  }

  function renderList(container) {
    if (!container) return;
    const list = all();
    container.innerHTML = list.length
      ? list.map(card).join('')
      : `<div class="empty-state">
           <span class="empty-icon">🧑‍🤝‍🧑</span>
           <h3>Aún no tienes clientes</h3>
           <p>Agrega tu primer cliente para empezar a planear rutinas, nutrición y progreso.</p>
           <button class="btn-primary" onclick="Clients.createClient()">+ Nuevo cliente</button>
         </div>`;

    container.querySelectorAll('.client-card').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-act="select"]').addEventListener('click', () => {
        switchClient(id);
        renderSwitcher();
        renderList(container);
      });
      card.querySelector('[data-act="goal"]').addEventListener('click', () => openGoalChange(id, () => renderList(container)));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => openModal(id));
      card.querySelector('[data-act="delete"]').addEventListener('click', () => deleteClient(id));
    });
  }

  return { GOALS, LEVELS, all, get, suggestLevel, renderSwitcher, switchClient, createClient, openModal, openGoalChange, deleteClient, renderList };
})();
