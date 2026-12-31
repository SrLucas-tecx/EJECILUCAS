/* ==========================================================================
   ROUTINES — constructor de rutinas por cliente + registro de entrenamientos
   Calcula volumen total, series efectivas y 1RM estimado (fórmula de Epley)
   Los pesos se guardan SIEMPRE en kg; cada ejercicio de rutina conserva
   su propia unidad de entrada y el resto se muestra según Ajustes.
   ========================================================================== */

const Routines = (() => {

  let copiedRoutine = null;
  // Repeticiones que cuentan para el máximo estimado: en cluster y rest-pause, las de la primera subserie
  const rmReps = s => (Array.isArray(s.subsets) && s.subsets.length && Number(s.subsets[0].reps) > 0 ? Number(s.subsets[0].reps) : s.reps);

  // Superseries: dos ejercicios seguidos con el mismo supersetId. Se limpian los que quedaron sueltos (p. ej. tras reordenar).
  function normalizeSupersets(day) {
    const ex = day.exercises || [];
    ex.forEach((e, i) => {
      if (!e.supersetId) return;
      const near = (ex[i - 1] && ex[i - 1].supersetId === e.supersetId) || (ex[i + 1] && ex[i + 1].supersetId === e.supersetId);
      if (!near) delete e.supersetId;
    });
  }
  // índice del ejercicio → "A1" / "A2" / "B1"...
  function supersetLabels(day) {
    const labels = {};
    let letter = 0;
    (day.exercises || []).forEach((e, i, arr) => {
      if (!e.supersetId || labels[i]) return;
      if (arr[i + 1] && arr[i + 1].supersetId === e.supersetId) {
        const L = String.fromCharCode(65 + letter++);
        labels[i] = `${L}1`; labels[i + 1] = `${L}2`;
      }
    });
    return labels;
  }

  const TEMPO_RE = /^[0-9xX.]+(-[0-9xX.]+){2,3}$/;   // p. ej. 3-1-1 o 3-1-1-0

  function all(clientId) { return Storage.all('routines').filter(r => r.clientId === clientId); }
  function get(id) { return Storage.find('routines', id); }
  function logsOf(clientId) { return Storage.all('workoutLogs').filter(l => l.clientId === clientId); }

  // Compatibilidad con rutinas antiguas: antes la unidad se guardaba en la rutina completa.
  const routineUnit = r => (r && ['kg', 'lb'].includes(r.targetWeightUnit) ? r.targetWeightUnit : null);
  const exerciseUnit = (ex, routine) =>
    ex && ['kg', 'lb'].includes(ex.weightUnit) ? ex.weightUnit : routineUnit(routine) || Utils.currentUnit();

  // Botón kg | lb; cada control se aplica a un único ejercicio.
  function unitSeg(unit, cls = 'rt-unit-seg') {
    return `<div class="seg ${cls}" role="group" aria-label="Unidad de peso del ejercicio">
      <button type="button" class="seg-btn ${unit === 'kg' ? 'active' : ''}" data-unit="kg" aria-pressed="${unit === 'kg'}">kg</button>
      <button type="button" class="seg-btn ${unit === 'lb' ? 'active' : ''}" data-unit="lb" aria-pressed="${unit === 'lb'}">lb</button>
    </div>`;
  }

  function targetWeightToUnit(kg, unit) {
    if (kg === '' || kg == null || isNaN(kg)) return '';
    return Utils.round(unit === 'lb' ? Utils.kgToLb(Number(kg)) : Number(kg), 1);
  }

  function targetWeightFromUnit(value, unit) {
    if (value === '' || value == null || isNaN(value)) return '';
    return unit === 'lb' ? Utils.round(Utils.lbToKg(Number(value)), 2) : Utils.round(Number(value), 2);
  }

  function copyRoutine(id, container) {
    const routine = get(id);
    if (!routine) return;
    copiedRoutine = JSON.parse(JSON.stringify(routine));
    Utils.toast(`Rutina "${routine.name}" copiada. Cambia al cliente destino y pégala.`, 'success');
    renderPage(container);
  }

  function pasteRoutine(container) {
    const client = State.getActiveClient();
    if (!copiedRoutine || !client) return;

    const routine = JSON.parse(JSON.stringify(copiedRoutine));
    delete routine.id;
    delete routine.createdAt;
    delete routine.updatedAt;
    routine.clientId = client.id;
    routine.days.forEach(day => { day.id = Utils.uid('day'); });
    Storage.insert('routines', routine);
    Utils.toast(`Rutina "${routine.name}" pegada para ${client.name}`, 'success');
    renderPage(container);
  }

  function newDay(name) {
    return { id: Utils.uid('day'), name: name || `Día ${1}`, exercises: [] };
  }

  // Compatibilidad: rutinas viejas guardaban {sets:3, reps:'8-12', weight, rir} planos.
  // Esto los convierte (sin tocar el storage hasta que el usuario edite algo) a un
  // arreglo de series individuales, igual que se ve en el registro de entrenamiento.
  function normalizeTargetSets(ex) {
    if (Array.isArray(ex.targetSets)) return ex.targetSets;
    const n = Number(ex.sets) || 3;
    return Array.from({ length: n }, () => ({ reps: ex.reps ?? '8-12', weight: ex.weight ?? '', rir: ex.rir ?? '', side: 'ambos' }));
  }

  /* ---------------- Historial por ejercicio: última sesión, récords y sugerencia de peso ---------------- */

  // Última sesión ANTERIOR a `date` en la que el cliente hizo este ejercicio (en cualquier rutina)
  function priorSession(clientId, exerciseId, date, excludeId) {
    const timed = !!Exercises.get(exerciseId)?.measureByTime;
    const prev = logsOf(clientId)
      .filter(l => l.id !== excludeId && l.date < date && l.entries.some(e =>
        e.exerciseId === exerciseId && e.sets.some(s => timed
          ? Number(s.time) > 0
          : Number(s.weight) > 0 && Number(s.reps) > 0)))
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!prev) return null;
    const sets = prev.entries.find(e => e.exerciseId === exerciseId).sets
      .filter(s => timed ? Number(s.time) > 0 : Number(s.weight) > 0 && Number(s.reps) > 0);
    return sets.length ? { date: prev.date, sets } : null;
  }

  /* ---------------- Peso corporal + extra ----------------
     En ejercicios de "Peso corporal" el campo de peso pasa a ser el EXTRA (opcional) que se agrega.
     Cada serie guarda: extra (lo que se anotó), bw (peso corporal del cliente en esa fecha) y
     weight = bw + extra (la carga TOTAL). Así el volumen, el 1RM estimado y los PR siguen
     funcionando sin cambios, y una serie sin extra (solo el cuerpo) también cuenta.
     Las series guardadas antes de esta función no tienen bw: se asume bw = 0 y no se alteran. */

  // Peso corporal (kg) del cliente: el último registro de Progreso hasta esa fecha
  // (si todos son posteriores, el más cercano). 0 si no hay ninguno.
  function bodyWeightKg(clientId, date) {
    const logs = Progress.logsOf(clientId).filter(p => Number(p.weight) > 0);
    if (!logs.length) return 0;
    const upTo = logs.filter(p => p.date <= date);
    return Number((upTo.length ? upTo[upTo.length - 1] : logs[0]).weight) || 0;
  }

  const totalLoad = (bw, extra) => Utils.round((Number(bw) || 0) + (Number(extra) || 0), 2);

  // Serie nueva del registro a partir de una serie objetivo de la rutina
  function newLogSet(ts, ex, clientId, date) {
    const set = newLogSetBase(ts, ex, clientId, date);
    if (ts.type && ts.type !== 'normal') set.type = ts.type;   // top, backoff, cluster, rest-pause, drop, partial
    if (Array.isArray(ts.subsets)) {
      set.subsets = ts.subsets.map(r => ({ target: r, reps: '', done: false }));
      set.intraRestSec = ts.intraRestSec || ReferenceData.RULES.intraRestDefault;
    }
    if (ts.type === 'drop') {
      set.dropPct = ts.dropPct || 20;
      set.drops = Array.from({ length: ts.drops || 1 }, () => ({ weight: '', reps: '', auto: true }));
    }
    if (ts.type === 'partial') { set.partials = ''; set.partialsTarget = ts.partials || null; }
    return set;
  }
  function newLogSetBase(ts, ex, clientId, date) {
    const side = sideOf(ts);
    if (ex?.measureByTime) {
      return { time: '', weight: ts.weight || '', reps: '', rpe: '', rir: '', side };
    }
    if (Exercises.isBodyweight(ex)) {
      const bw = bodyWeightKg(clientId, date);
      const extra = (ts.weight === '' || ts.weight == null) ? '' : (Number(ts.weight) || 0);
      return { extra, bw, weight: totalLoad(bw, extra), reps: '', rpe: '', rir: '', side };
    }
    return { weight: ts.weight || '', reps: '', rpe: '', rir: '', side };
  }

  function setExtra(s, extra) { s.extra = extra; s.weight = totalLoad(s.bw, extra); }

  // Texto de la carga de una serie: "+10 kg" / "Peso corporal" / "20 kg"
  function loadText(s, bodyweight, unit) {
    if (!bodyweight) return `${targetWeightToUnit(s.weight, unit)} ${unit}`;
    const extra = Number(s.extra ?? s.weight) || 0;
    return extra ? `+${targetWeightToUnit(extra, unit)} ${unit}` : 'Peso corporal';
  }

  // El lado de una serie: 'ambos' (bilateral, o unilateral hecho parejo en una sola fila),
  // 'izq' o 'der'. Los datos guardados antes de esta función no tienen el campo -> 'ambos'.
  function sideOf(s) { return s.side || 'ambos'; }

  // Mejor 1RM estimado (Epley) de todas las sesiones anteriores a `date`.
  // `side`, si se pasa, solo cuenta las series de ese lado (para ejercicios unilaterales,
  // cada lado tiene su propio récord — es común tener una diferencia de fuerza entre lados).
  function bestBefore(clientId, exerciseId, date, excludeId, side) {
    let best = 0;
    logsOf(clientId).forEach(l => {
      if (l.id === excludeId || l.date >= date) return;
      l.entries.forEach(e => {
        if (e.exerciseId !== exerciseId) return;
        e.sets.forEach(s => {
          if (side && sideOf(s) !== side) return;
          best = Math.max(best, Utils.estimate1RM(s.weight, rmReps(s)));
        });
      });
    });
    return best;
  }

  // Índice de la serie que supera el récord previo (solo la mejor de la sesión), o -1.
  // Sin historial previo no hay récord que superar, así que no se marca nada.
  function prSetIndex(entry, prevBest, side) {
    if (!prevBest) return -1;
    let idx = -1, top = prevBest;
    entry.sets.forEach((s, j) => {
      if (side && sideOf(s) !== side) return;
      const rm = Utils.estimate1RM(s.weight, rmReps(s));
      if (rm > top) { top = rm; idx = j; }
    });
    return idx;
  }

  // Índices de serie que son récord en este entry. Los ejercicios unilaterales evalúan cada
  // lado por separado (una serie del lado más fuerte no debe "tapar" el récord del otro lado).
  // Devuelve un Set vacío si el ejercicio tiene desactivado el seguimiento de PR.
  function prIndexesForEntry(entry, exercise, clientId, date, excludeId) {
    const out = new Set();
    if (exercise && exercise.trackPR === false) return out;
    if (exercise && exercise.unilateral) {
      ['izq', 'der'].forEach(side => {
        const idx = prSetIndex(entry, bestBefore(clientId, entry.exerciseId, date, excludeId, side), side);
        if (idx >= 0) out.add(idx);
      });
    } else {
      const idx = prSetIndex(entry, bestBefore(clientId, entry.exerciseId, date, excludeId));
      if (idx >= 0) out.add(idx);
    }
    return out;
  }

  function countPRs(draft) {
    return draft.entries.reduce((n, e) =>
      n + (Exercises.get(e.exerciseId)?.measureByTime ? 0 : prIndexesForEntry(e, Exercises.get(e.exerciseId), draft.clientId, draft.date, draft.id).size), 0);
  }

  // La mejor serie registrada JAMÁS (cualquier fecha) de este ejercicio con este cliente.
  // Se usa para precargar la calculadora de PR con un punto de partida razonable.
  function bestSetEver(clientId, exerciseId) {
    let best = null;
    logsOf(clientId).forEach(l => l.entries.forEach(e => {
      if (e.exerciseId !== exerciseId) return;
      e.sets.forEach(s => {
        if (!(Number(s.weight) > 0 && Number(s.reps) > 0)) return;
        const rm = Utils.estimate1RM(s.weight, rmReps(s));
        if (!best || rm > best.rm) best = { date: l.date, weight: s.weight, reps: s.reps, rm, side: sideOf(s) };
      });
    }));
    return best;
  }

  // Doble progresión: si en la sesión anterior TODAS las series llegaron al tope del rango
  // de reps objetivo, se sugiere subir el peso (+2.5 kg o +5 lb).
  function overloadHint(prior, routineExercise, unit) {
    if (!prior || prior.sets.length < 2 || !routineExercise) return null;
    const nums = normalizeTargetSets(routineExercise)
      .flatMap(s => String(s.reps ?? '').match(/\d+/g) || []).map(Number);
    if (!nums.length) return null;
    const top = Math.max(...nums);
    if (!prior.sets.every(s => Number(s.reps) >= top)) return null;
    const from = targetWeightToUnit(Math.max(...prior.sets.map(s => Number(s.weight))), unit);
    const inc = unit === 'lb' ? 5 : 2.5;
    return { top, from, to: Utils.round(from + inc, 1) };
  }

  function rmCellHtml(s, isPR, unit) {
    if (!(s.weight && s.reps)) return '—';
    return `${targetWeightToUnit(Utils.estimate1RM(s.weight, rmReps(s)), unit)} ${unit}${isPR ? ' <span class="pr-badge">🏆 Récord</span>' : ''}`;
  }

  // Actualiza las celdas de 1RM / PR de un ejercicio sin repintar todo el formulario
  function refreshRmCells(host, routine, draft, i) {
    const entry = draft.entries[i];
    const ex = Exercises.get(entry.exerciseId);
    if (ex && (ex.trackPR === false || ex.measureByTime)) return;   // estos ejercicios no muestran columna de PR
    const prIdx = prIndexesForEntry(entry, ex, draft.clientId, draft.date, draft.id);
    const day = routine.days.find(d => d.id === draft.dayId);
    const unit = exerciseUnit(day && day.exercises.find(x => x.exerciseId === entry.exerciseId), routine);
    host.querySelectorAll(`tr[data-i="${i}"]`).forEach(tr => {
      const cell = tr.querySelector('.rm-val');
      if (cell) cell.innerHTML = rmCellHtml(entry.sets[Number(tr.dataset.j)], prIdx.has(Number(tr.dataset.j)), unit);
    });
  }

  function renderPage(container) {
    const client = State.getActiveClient();
    if (!client) { container.innerHTML = UI.noClientMsg(); return; }

    const routines = all(client.id);
    container.innerHTML = `
      <div class="section-header" style="justify-content:space-between;">
        <div><h2 class="section-title">Rutinas de ${Utils.escapeHtml(client.name)}</h2>
        <p class="text-muted">Crea rutinas por día, asigna ejercicios y registra el entrenamiento real.</p></div>
        <div class="client-card-actions">
          ${copiedRoutine ? '<button class="btn-sm btn-secondary" id="rt-paste">📥 Pegar rutina copiada</button>' : ''}
          <button class="btn-secondary" id="rt-mine">📚 Mis plantillas${Storage.all('routineTemplates').length ? ` (${Storage.all('routineTemplates').length})` : ''}</button>
          <button class="btn-secondary" id="rt-template">📐 Desde plantilla</button>
          <button class="btn-primary" id="rt-new">+ Nueva rutina</button>
        </div>
      </div>
      <div class="routines-list" id="rt-list"></div>`;

    container.querySelector('#rt-new').addEventListener('click', () => openBuilder(null, () => renderPage(container)));
    container.querySelector('#rt-template').addEventListener('click', () => Templates.openWizard(() => renderPage(container)));
    container.querySelector('#rt-mine').addEventListener('click', () => Templates.openMine(() => renderPage(container)));
    const pasteButton = container.querySelector('#rt-paste');
    if (pasteButton) pasteButton.addEventListener('click', () => pasteRoutine(container));
    const list = container.querySelector('#rt-list');
    list.innerHTML = routines.length ? routines.map(routineCard).join('')
      : `<div class="empty-state"><span class="empty-icon">📋</span><h3>Sin rutinas todavía</h3><p>Crea la primera rutina para ${Utils.escapeHtml(client.name)}.</p></div>`;

    list.querySelectorAll('.routine-card').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-act="edit"]').addEventListener('click', () => openBuilder(id, () => renderPage(container)));
      card.querySelector('[data-act="copy"]').addEventListener('click', () => copyRoutine(id, container));
      card.querySelector('[data-act="log"]').addEventListener('click', () => openLogger(id, () => renderPage(container)));
      card.querySelector('[data-act="history"]').addEventListener('click', () => openHistory(id, () => renderPage(container)));
      card.querySelector('[data-act="pdf"]').addEventListener('click', () => exportPDF(get(id)));
      card.querySelector('[data-act="save-template"]').addEventListener('click', () => Templates.saveFromRoutine(id, () => renderPage(container)));
      card.querySelector('[data-act="delete"]').addEventListener('click', () => {
        UI.confirm('¿Eliminar esta rutina?', () => {
          Storage.remove('routines', id);
          Utils.toast('Rutina eliminada', 'info');
          renderPage(container);
        });
      });
    });
  }

  function routineCard(r) {
    const totalEx = r.days.reduce((n, d) => n + d.exercises.length, 0);
    return `
    <article class="routine-card" data-id="${r.id}">
      <div class="routine-card-top">
        <h3>${Utils.escapeHtml(r.name)}</h3>
        <span class="badge">${r.days.length} días · ${totalEx} ejercicios</span>
      </div>
      <div class="chip-row">${r.days.map(d => `<span class="chip">${Utils.escapeHtml(d.name)}</span>`).join('')}</div>
      ${r.notes ? `<p class="text-muted" style="font-size:var(--fs-xs); margin:0 0 var(--space-2);">📝 ${Utils.escapeHtml(r.notes)}</p>` : ''}
      <div class="client-card-actions">
        <button class="btn-sm btn-secondary" data-act="edit">✏️ Editar</button>
        <button class="btn-sm btn-secondary" data-act="copy">📋 Copiar rutina</button>
        <button class="btn-sm btn-primary" data-act="log">🏋️ Registrar entrenamiento</button>
        <button class="btn-sm btn-secondary" data-act="history">📜 Historial</button>
        <button class="btn-sm btn-secondary" data-act="pdf">📄 PDF</button>
        <button class="btn-sm btn-secondary" data-act="save-template">📚 Guardar plantilla</button>
        <button class="btn-icon-sm" data-act="delete" title="Eliminar">🗑️</button>
      </div>
    </article>`;
  }

  /* ---------------- Guía de referencia RIR / RPE ---------------- */

  function openRirRpeGuide() {
    UI.openModal({
      title: '📏 Guía de reserva y esfuerzo (RIR / RPE)',
      hideFooter: true,
      body: `
        <p><strong>Fallo técnico:</strong> el punto de una serie donde la fatiga impide completar una repetición extra manteniendo la forma correcta. Todas las métricas de intensidad se basan en este fallo técnico, no en el fallo concéntrico absoluto.</p>
        <table class="table-compact" style="margin-top:var(--space-3);">
          <thead><tr><th>Esfuerzo (RPE)</th><th>Reserva (RIR)</th><th>Nivel</th><th>Objetivo típico</th></tr></thead>
          <tbody>
            <tr><td>10</td><td>0</td><td>Máximo / Fallo técnico</td><td>Hipertrofia (series finales) / Test de fuerza</td></tr>
            <tr><td>9</td><td>1</td><td>Muy alto</td><td>Hipertrofia (estímulo óptimo) / Fuerza máxima</td></tr>
            <tr><td>8</td><td>2</td><td>Alto / desafiante</td><td>Fuerza / Hipertrofia (volumen acumulativo)</td></tr>
            <tr><td>7</td><td>3</td><td>Moderado</td><td>Potencia / primeras series de la sesión</td></tr>
          </tbody>
        </table>
        <p class="text-muted" style="font-size:var(--fs-xs); margin-top:var(--space-2);">Con 3 o más repeticiones en reserva (RIR 3+) la serie es de menor intensidad: calentamiento o aproximación.</p>
      `
    });
  }

  /* ---------------- Exportar rutina a PDF ----------------
     Se dibuja directo con jsPDF (texto vectorial), SIN pasar por html2canvas.
     La versión anterior tomaba una "foto" (canvas) de un <div> oculto y la
     insertaba como imagen; en navegadores con protección anti-fingerprinting
     (Opera GX la trae activada por defecto) el navegador puede negarse a
     entregar los píxeles reales del canvas, y el PDF sale completamente en
     blanco sin que salte ningún error. Dibujar el texto directamente evita
     el canvas por completo, así que ese problema no puede volver a pasar. */

  function exportPDF(routine) {
    const jsPDFCtor = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDFCtor) { Utils.toast('No se pudo cargar el generador de PDF (revisa tu conexión a internet)', 'danger'); return; }
    const client = Storage.find('clients', routine.clientId);
    const doc = new jsPDFCtor({ unit: 'mm', format: 'a4', orientation: 'portrait' });

    const margin = 15, pageW = 210, pageH = 297;
    const contentW = pageW - margin * 2;
    let y = margin;

    const ensureSpace = needed => { if (y + needed > pageH - margin) { doc.addPage(); y = margin; } };
    const rowH = 6.2;
    const serieText = (k, s) => `${k + 1}${s.type && Methods.TYPE_SHORT[s.type] ? ' ' + Methods.TYPE_SHORT[s.type] : ''}`;
    const targetRepsText = s => {
      let t = Array.isArray(s.subsets) && s.subsets.length ? s.subsets.join('+') : String(s.reps ?? '');
      if (s.type === 'drop') t += ` +${s.drops || 1} baj.`;
      if (s.type === 'partial') t += ` +${s.partials || ''} parc.`;
      return t;
    };

    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(20);
    doc.text(`EJERCILUCAS - ${routine.name}`, margin, y);
    y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110);
    doc.text(`Cliente: ${client ? client.name : ''} - Generado el ${Utils.formatDate(Utils.todayISO())}`, margin, y);
    y += 6;

    if (routine.notes) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(60);
      const lines = doc.splitTextToSize(routine.notes, contentW - 8);
      const boxH = lines.length * 4.2 + 5;
      ensureSpace(boxH + 4);
      doc.setFillColor(247, 247, 247);
      doc.rect(margin, y, contentW, boxH, 'F');
      doc.setDrawColor(255, 75, 110); doc.setLineWidth(1);
      doc.line(margin, y, margin, y + boxH);
      doc.text(lines, margin + 4, y + 5);
      y += boxH + 6;
    }

    routine.days.forEach(day => {
      ensureSpace(16);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(20);
      doc.text(day.name + (Methods.INTENSITY[day.dayIntensity] ? ` - ${Methods.INTENSITY[day.dayIntensity].label}` : ''), margin, y);
      doc.setDrawColor(255, 75, 110); doc.setLineWidth(0.6);
      doc.line(margin, y + 1.8, margin + contentW, y + 1.8);
      y += 9;

      if (!day.exercises.length) {
        doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(140);
        doc.text('Sin ejercicios', margin, y);
        y += 8;
        return;
      }

      const ssLabels = supersetLabels(day);
      day.exercises.forEach((ex, exIdx) => {
        const meta = Exercises.get(ex.exerciseId);
        const uni = !!meta?.unilateral;
        const bwEx = Exercises.isBodyweight(meta);
        const sets = normalizeTargetSets(ex);
        const unit = exerciseUnit(ex, routine);
        const sideLabel = { izq: 'Izq.', der: 'Der.', ambos: 'Ambos' };
        const pesoLabel = bwEx ? `Extra meta (${unit})` : `Peso meta (${unit})`;
        const pesoVal = w => w ? (bwEx ? '+' : '') + targetWeightToUnit(w, unit) : (bwEx ? 'Peso corporal' : '—');

        ensureSpace(10);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(20);
        doc.text(`${ssLabels[exIdx] ? ssLabels[exIdx] + ' - ' : ''}${meta ? meta.name : '(ejercicio eliminado)'}${uni ? ' (unilateral)' : ''}`, margin, y);
        y += 5;
        const restSecs = restFor(ex.exerciseId, ex);
        const planBits = [ex.tempo ? `Tempo ${ex.tempo}` : '', restSecs ? `Descanso ${restFmt(restSecs)}` : ''].filter(Boolean);
        if (planBits.length) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110);
          doc.text(planBits.join('   -   '), margin, y);
          y += 4.5;
        }

        const metricLabel = meta?.measureByTime ? 'Tiempo (seg)' : 'Reps meta';
        const cols = uni
          ? [{ label: 'Serie', w: 14 }, { label: 'Lado', w: 24 }, { label: metricLabel, w: 34 },
             { label: pesoLabel, w: 52 }, { label: 'Reserva meta', w: contentW - 124 }]
          : [{ label: 'Serie', w: 16 }, { label: metricLabel, w: 44 },
             { label: pesoLabel, w: 60 }, { label: 'Reserva meta', w: contentW - 120 }];

        ensureSpace(rowH * (sets.length + 1) + 4);

        let x = margin;
        doc.setFillColor(242, 242, 242);
        doc.rect(margin, y, contentW, rowH, 'F');
        doc.setDrawColor(220); doc.setLineWidth(0.2);
        doc.rect(margin, y, contentW, rowH);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(90);
        cols.forEach(c => { doc.text(c.label, x + c.w / 2, y + rowH / 2 + 1.2, { align: 'center' }); x += c.w; });
        y += rowH;

        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30);
        sets.forEach((s, k) => {
          ensureSpace(rowH);
          x = margin;
          doc.rect(margin, y, contentW, rowH);
          const metricValue = meta?.measureByTime ? `${s.time ?? ''} s` : targetRepsText(s);
          const values = uni
            ? [serieText(k, s), sideLabel[sideOf(s)], metricValue, pesoVal(s.weight), s.rir === '' || s.rir == null ? '—' : s.rir]
            : [serieText(k, s), metricValue, pesoVal(s.weight), s.rir === '' || s.rir == null ? '—' : s.rir];
          cols.forEach((c, ci) => { doc.text(String(values[ci]), x + c.w / 2, y + rowH / 2 + 1.2, { align: 'center' }); x += c.w; });
          y += rowH;
        });
        y += 4;
      });
    });

    ensureSpace(8);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(160);
    doc.text('Generado con EJERCILUCAS - Entrenador Personal', margin, y);

    doc.save(`rutina-${routine.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  }

  /* ---------------- Constructor de rutina ---------------- */

  // initialDraft (opcional): rutina ya armada (p. ej. desde una plantilla) que se edita antes de guardarla por primera vez
  function openBuilder(routineId, onDone, initialDraft) {
    const client = State.getActiveClient();
    const editing = routineId ? get(routineId) : null;
    const draft = editing ? JSON.parse(JSON.stringify(editing))
      : initialDraft ? JSON.parse(JSON.stringify(initialDraft))
      : { clientId: client.id, name: '', notes: '', days: [newDay('Día 1')] };
    const builderState = {
      activeDayIndex: 0,
      volOpen: false,
      copiedExercises: null
    };

    const bodyHost = document.createElement('div');
    const paint = (dayIndex = builderState.activeDayIndex) => {
      builderState.activeDayIndex = Math.max(0, Math.min(dayIndex, draft.days.length - 1));
      draft.days.forEach(normalizeSupersets);
      bodyHost.innerHTML = builderMarkup(draft, builderState.activeDayIndex, builderState.copiedExercises !== null, builderState.volOpen);
      wireBuilder(bodyHost, draft, paint, builderState);
    };

    UI.openModal({
      title: editing ? 'Editar rutina' : 'Nueva rutina',
      bodyEl: bodyHost,
      wide: true,
      confirmLabel: 'Guardar rutina',
      onConfirm: () => {
        const name = bodyHost.querySelector('#rt-name').value.trim();
        if (!name) { Utils.toast('Ponle nombre a la rutina', 'danger'); return false; }
        draft.name = name;
        draft.notes = bodyHost.querySelector('#rt-notes').value.trim();
        if (!draft.days.some(d => d.exercises.length)) { Utils.toast('Agrega al menos un ejercicio', 'danger'); return false; }
        const R = ReferenceData.RULES;
        for (const d of draft.days) for (const e of d.exercises) {
          const sets = Array.isArray(e.targetSets) ? e.targetSets : [];
          if (sets.reduce((n, st) => n + (st.type === 'drop' ? (Number(st.drops) || 0) : 0), 0) > R.maxDropsPerExercise) {
            Utils.toast(`Máximo ${R.maxDropsPerExercise} bajadas por ejercicio`, 'danger'); return false;
          }
          if (sets.some(st => (st.type === 'cluster' || st.type === 'rest-pause') && !(Array.isArray(st.subsets) && st.subsets.length >= 2))) {
            Utils.toast('Revisa las subseries: se escriben así, 6+2+2+2', 'danger'); return false;
          }
          if (sets.some(st => st.type === 'partial' && Number(st.partials) > R.partialsAfterFailureMax)) {
            Utils.toast(`Máximo ${R.partialsAfterFailureMax} parciales`, 'danger'); return false;
          }
        }
        if (draft.days.some(d => d.exercises.some(e => e.tempo && !TEMPO_RE.test(e.tempo)))) {
          Utils.toast('El tempo se escribe con números y guiones, por ejemplo 3-1-1', 'danger'); return false;
        }
        if (editing) Storage.update('routines', editing.id, draft);
        else Storage.insert('routines', draft);
        Utils.toast('Rutina guardada', 'success');
        onDone && onDone();
      },
      onOpen: paint
    });
  }

  function builderMarkup(draft, activeDayIndex, hasCopiedExercises, volOpen) {
    return `
      <div style="text-align:right; margin-bottom:var(--space-2);"><button type="button" class="btn-sm btn-secondary" id="rt-glossary">❓ Ayuda: ¿qué significa cada término?</button></div>
      <label class="field field-wide"><span>Nombre de la rutina</span>
        <input type="text" id="rt-name" value="${Utils.escapeHtml(draft.name)}" placeholder="Ej. Fuerza 4 días - Ana"></label>
      <label class="field field-wide"><span>Anotaciones (opcional)</span>
        <textarea id="rt-notes" rows="2" placeholder="Notas para esta rutina: progresiones, lesiones a cuidar, etc.">${Utils.escapeHtml(draft.notes || '')}</textarea></label>
      ${Volume.panelHtml(draft.days, draft.clientId, volOpen)}
      <div class="rt-days-tabs" id="rt-days-tabs">
        ${draft.days.map((d, i) => `<button type="button" class="rt-day-tab ${i === 0 ? 'active' : ''}" data-i="${i}">${Utils.escapeHtml(d.name)}</button>`).join('')}
        <button type="button" class="rt-day-add" id="rt-day-add">+ Día</button>
      </div>
      <div id="rt-day-panels">
        ${draft.days.map((d, i) => dayPanel(d, i, activeDayIndex, hasCopiedExercises, draft)).join('')}
      </div>`;
  }

  function dayPanel(day, i, activeDayIndex, hasCopiedExercises, routine) {
    return `
    <div class="rt-day-panel" data-i="${i}" style="display:${i === activeDayIndex ? '' : 'none'}">
      <div class="field-inline">
        <input type="text" class="rt-day-name" data-i="${i}" value="${Utils.escapeHtml(day.name)}">
        <button type="button" class="btn-icon-sm rt-day-remove" data-i="${i}" title="Eliminar día">🗑️</button>
      </div>
      <label class="field" style="margin-top:var(--space-2);"><span>Intensidad del día ${Help.term('dup', '(ondulante diaria)')}</span>
        <select class="rt-day-intensity" data-i="${i}">
          <option value="">Sin definir</option>
          ${Object.entries(Methods.INTENSITY).map(([k, v]) => `<option value="${k}" ${day.dayIntensity === k ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select></label>
      <div class="rt-day-copy-actions">
        <button type="button" class="btn-sm btn-secondary rt-day-copy" data-i="${i}">📋 Copiar ejercicios</button>
        <button type="button" class="btn-sm btn-secondary rt-day-paste" data-i="${i}" ${hasCopiedExercises ? '' : 'disabled'}>📥 Pegar ejercicios</button>
      </div>
      <div class="rt-ex-list" data-i="${i}">
        ${day.exercises.map((ex, j) => exerciseBlock(ex, i, j, routine)).join('') || `<p class="text-muted" style="font-size:var(--fs-sm)">Sin ejercicios en este día todavía.</p>`}
      </div>
      <button type="button" class="btn-sm btn-secondary rt-add-ex" data-i="${i}">+ Agregar ejercicio</button>
    </div>`;
  }

  function sideSelect(cls, dataAttrs, value) {
    return `<select class="${cls}" ${dataAttrs}>
      <option value="ambos" ${value === 'ambos' ? 'selected' : ''}>Ambos lados</option>
      <option value="izq" ${value === 'izq' ? 'selected' : ''}>Izquierdo</option>
      <option value="der" ${value === 'der' ? 'selected' : ''}>Derecho</option>
    </select>`;
  }

  function exerciseBlock(ex, dayI, exI, routine) {
    const meta = Exercises.get(ex.exerciseId);
    const uni = !!meta?.unilateral;
    const bwEx = Exercises.isBodyweight(meta);
    const timed = !!meta?.measureByTime;
    const sets = normalizeTargetSets(ex);
    const unit = exerciseUnit(ex, routine);
    const ssLabels = routine.days && routine.days[dayI] ? supersetLabels(routine.days[dayI]) : {};
    const ssLabel = ssLabels[exI];
    const nextEx = routine.days && routine.days[dayI] && routine.days[dayI].exercises[exI + 1];
    const canLink = !ex.supersetId && nextEx && !nextEx.supersetId;
    const othersDrops = k => sets.reduce((n, st, idx) => n + (idx !== k && st.type === 'drop' ? (Number(st.drops) || 0) : 0), 0);
    const cols = uni ? 6 : 5;
    const typeOptions = cur => [['normal', 'Normal'], ['top', 'Top'], ['backoff', 'Back-off'], ['cluster', 'Cluster'], ['rest-pause', 'Rest-pause'], ['drop', 'Drop'], ['partial', 'Parcial']]
      .map(([v, l]) => `<option value="${v}" ${(cur || 'normal') === v ? 'selected' : ''}>${l}</option>`).join('');
    const extraRow = (st, k) => {
      if (!Methods.isIntensifier(st.type)) return '';
      const warn = '<small class="text-muted">⚠️ Úsalo en series de trabajo, con una carga que permita 6 o más repeticiones; nunca con cargas máximas.</small>';
      let inner = '';
      if (st.type === 'cluster' || st.type === 'rest-pause') {
        inner = `<label class="field"><span>Subseries (reps separadas con +)</span>
            <input type="text" class="rt-extra-input" data-f="subsets" value="${(st.subsets || []).join('+')}" maxlength="24" placeholder="6+2+2+2"></label>
          <label class="field"><span>Micro-descanso (s)</span>
            <input type="number" class="rt-extra-input" data-f="intraRestSec" min="${ReferenceData.RULES.intraRestRange[0]}" max="${ReferenceData.RULES.intraRestRange[1]}" value="${st.intraRestSec || ReferenceData.RULES.intraRestDefault}"></label>
          <small class="text-muted">${st.type === 'rest-pause' ? 'La primera subserie va al fallo técnico. ' : ''}Cuenta como 1 serie; las subseries son repeticiones de esa serie.</small>`;
      } else if (st.type === 'drop') {
        inner = `<label class="field"><span>Bajadas (máx. ${ReferenceData.RULES.maxDropsPerExercise} por ejercicio)</span>
            <input type="number" class="rt-extra-input" data-f="drops" min="1" max="${ReferenceData.RULES.maxDropsPerExercise}" value="${st.drops || 1}"></label>
          <label class="field"><span>% menos de carga en cada bajada</span>
            <input type="number" class="rt-extra-input" data-f="dropPct" min="5" max="50" value="${st.dropPct || 20}"></label>
          <small class="text-muted">Las bajadas no suman series directas.</small>`;
      } else if (st.type === 'partial') {
        inner = `<label class="field"><span>Parciales tras el fallo (${ReferenceData.RULES.partialsMin} a ${ReferenceData.RULES.partialsAfterFailureMax})</span>
            <input type="number" class="rt-extra-input" data-f="partials" min="${ReferenceData.RULES.partialsMin}" max="${ReferenceData.RULES.partialsAfterFailureMax}" value="${st.partials || 5}"></label>
          <small class="text-muted">Solo después de llegar al fallo técnico. Cuenta como 1 serie.</small>`;
      }
      return `<tr class="rt-set-extra" data-i="${dayI}" data-j="${exI}" data-k="${k}"><td colspan="${cols}"><div class="rt-extra">${inner}${warn}</div></td></tr>`;
    };
    return `
    <div class="rt-ex-block ${ssLabel ? 'is-superset' : ''}" draggable="true" data-i="${dayI}" data-j="${exI}">
      <div class="rt-ex-block-top">
        <span class="drag-handle" title="Arrastra para reordenar">⠿⠿</span>
        <h4>${meta ? Utils.escapeHtml(meta.name) : '(ejercicio eliminado)'}${uni ? ' <span class="chip">🔁 Unilateral</span>' : ''}${bwEx ? ' <span class="chip">🧍 Peso corporal</span>' : ''}${timed ? ' <span class="chip">⏱️ Por tiempo</span>' : ''}${ex.method && ex.method !== 'tradicional' && Methods.CATALOG[ex.method] ? ` <span class="chip chip-type">${Methods.get(ex.method).short}</span>` : ''}${ssLabel ? ` <span class="chip chip-ss" title="Superserie: alterna con el otro ejercicio y descansa al terminar el par">🔗 ${ssLabel}</span>` : ''}</h4>
        ${ex.supersetId || canLink ? `<button type="button" class="btn-sm btn-secondary rt-ss-toggle" data-i="${dayI}" data-j="${exI}" title="Superserie">${ex.supersetId ? '🔗 Quitar superserie' : '🔗 Superserie con el siguiente'}</button>` : ''}
        ${unitSeg(unit)}
        <button type="button" class="btn-icon-sm rt-ex-remove" data-i="${dayI}" data-j="${exI}" title="Quitar ejercicio">🗑️</button>
      </div>
      <div class="rt-ex-meta">
        <label class="field"><span>${Help.term('tempo', 'Tempo')} (bajada-pausa-subida, seg)</span>
          <input type="text" class="rt-ex-tempo" data-i="${dayI}" data-j="${exI}" value="${Utils.escapeHtml(ex.tempo || '')}" placeholder="3-1-1" maxlength="9" autocomplete="off"></label>
        <label class="field"><span>${Help.term('descanso', 'Descanso')} entre series</span>
          <select class="rt-ex-rest" data-i="${dayI}" data-j="${exI}">
            <option value="">Automático (${restFmt(autoRest(ex.exerciseId))})</option>
            ${[60, 90, 120, 150, 180, 240].map(v => `<option value="${v}" ${Number(ex.restSeconds) === v ? 'selected' : ''}>${restFmt(v)}</option>`).join('')}
          </select></label>
      </div>
      <table class="table-compact">
        <thead><tr><th>Serie · ${Help.term('intensificador', 'tipo')}</th>${uni ? '<th class="col-side">Lado</th>' : ''}<th>${timed ? 'Tiempo meta (seg)' : 'Reps meta'}</th><th>${bwEx ? `Extra meta (${unit})` : `Peso meta (${unit})`}</th><th>${Help.term('rir', 'Reserva meta')}</th><th></th></tr></thead>
        <tbody>
          ${sets.map((s, k) => `
            <tr data-i="${dayI}" data-j="${exI}" data-k="${k}">
              <td class="rt-set-first"><span>${k + 1}</span><select class="rt-set-type" data-i="${dayI}" data-j="${exI}" data-k="${k}" aria-label="Tipo de la serie ${k + 1}">${typeOptions(s.type)}</select></td>
              ${uni ? `<td class="col-side">${sideSelect('rt-set-side', `data-i="${dayI}" data-j="${exI}" data-k="${k}"`, sideOf(s))}</td>` : ''}
              <td><input type="${timed ? 'number' : 'text'}" min="${timed ? '0' : ''}" class="rt-set-input" data-f="${timed ? 'time' : 'reps'}" value="${Utils.escapeHtml(String(timed ? s.time ?? '' : s.reps ?? ''))}" placeholder="${timed ? '30' : '8-12'}"></td>
              <td><input type="number" min="0" step="0.5" class="rt-set-input" inputmode="decimal" data-f="weight" data-unit="${unit}" ${bwEx ? 'placeholder="0 = solo peso corporal"' : ''} value="${targetWeightToUnit(s.weight, unit)}"></td>
              <td><input type="number" min="0" max="10" class="rt-set-input" inputmode="numeric" data-f="rir" value="${s.rir ?? ''}"></td>
              <td><button type="button" class="btn-icon-sm rt-set-remove" data-i="${dayI}" data-j="${exI}" data-k="${k}" title="Eliminar serie">✕</button></td>
            </tr>${extraRow(s, k)}`).join('') || `<tr><td colspan="${uni ? 6 : 5}" class="text-muted">Sin series</td></tr>`}
        </tbody>
      </table>
      <button type="button" class="btn-sm btn-secondary rt-set-add" data-i="${dayI}" data-j="${exI}">+ Serie</button>
    </div>`;
  }

  function wireBuilder(host, draft, paint, builderState) {
    host.querySelector('#rt-glossary').addEventListener('click', () => UI.openGlossary());
    Volume.wirePanel(host, { clientId: draft.clientId, onToggle: open => { builderState.volOpen = open; }, onChange: () => paint() });
    host.querySelector('#rt-name').addEventListener('input', e => { draft.name = e.target.value; });
    host.querySelector('#rt-notes').addEventListener('input', e => { draft.notes = e.target.value; });
    host.querySelectorAll('.rt-unit-seg .seg-btn').forEach(btn => btn.addEventListener('click', () => {
      const block = btn.closest('.rt-ex-block');
      const ex = draft.days[block.dataset.i].exercises[block.dataset.j];
      if (exerciseUnit(ex, draft) === btn.dataset.unit) return;
      ex.weightUnit = btn.dataset.unit;
      paint();
    }));

    host.querySelectorAll('.rt-day-tab').forEach(tab => tab.addEventListener('click', () => {
      host.querySelectorAll('.rt-day-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const i = tab.dataset.i;
      builderState.activeDayIndex = Number(i);
      host.querySelectorAll('.rt-day-panel').forEach(p => p.style.display = p.dataset.i === i ? '' : 'none');
    }));

    host.querySelector('#rt-day-add').addEventListener('click', () => {
      draft.days.push(newDay(`Día ${draft.days.length + 1}`));
      paint(draft.days.length - 1);
    });

    host.querySelectorAll('.rt-day-name').forEach(inp => inp.addEventListener('input', e => {
      draft.days[e.target.dataset.i].name = e.target.value;
      host.querySelectorAll('.rt-day-tab')[e.target.dataset.i].textContent = e.target.value || `Día ${Number(e.target.dataset.i) + 1}`;
    }));

    host.querySelectorAll('.rt-day-remove').forEach(btn => btn.addEventListener('click', () => {
      if (draft.days.length === 1) { Utils.toast('La rutina necesita al menos un día', 'danger'); return; }
      draft.days.splice(btn.dataset.i, 1);
      paint(Math.min(Number(btn.dataset.i), draft.days.length - 1));
    }));

    host.querySelectorAll('.rt-day-copy').forEach(btn => btn.addEventListener('click', () => {
      const day = draft.days[Number(btn.dataset.i)];
      if (!day.exercises.length) { Utils.toast('Agrega ejercicios a este día antes de copiarlos', 'danger'); return; }
      builderState.copiedExercises = JSON.parse(JSON.stringify(day.exercises));
      Utils.toast(`Ejercicios de "${day.name}" copiados. Selecciona otro día y pégalos.`, 'success');
      paint(Number(btn.dataset.i));
    }));

    host.querySelectorAll('.rt-day-paste').forEach(btn => btn.addEventListener('click', () => {
      const dayIndex = Number(btn.dataset.i);
      const pasteExercises = () => {
        draft.days[dayIndex].exercises = JSON.parse(JSON.stringify(builderState.copiedExercises));
        Utils.toast(`Ejercicios pegados en "${draft.days[dayIndex].name}"`, 'success');
        paint(dayIndex);
      };
      if (!builderState.copiedExercises) return;
      if (draft.days[dayIndex].exercises.length) {
        UI.confirm(`Se reemplazarán los ejercicios actuales de "${Utils.escapeHtml(draft.days[dayIndex].name)}". ¿Continuar?`, pasteExercises);
        return;
      }
      pasteExercises();
    }));

    host.querySelectorAll('.rt-add-ex').forEach(btn => btn.addEventListener('click', () => {
      const dayI = Number(btn.dataset.i);
      pickExerciseDialog(exId => {
        const timed = !!Exercises.get(exId)?.measureByTime;
        draft.days[dayI].exercises.push({
          exerciseId: exId,
          weightUnit: routineUnit(draft) || Utils.currentUnit(),
          targetSets: Array.from({ length: 3 }, () => ({
            ...(timed ? { time: '' } : { reps: '8-12' }),
            weight: '', rir: '', side: 'ambos'
          }))
        });
        paint();
      });
    }));

    host.querySelectorAll('.rt-ex-remove').forEach(btn => btn.addEventListener('click', () => {
      draft.days[btn.dataset.i].exercises.splice(btn.dataset.j, 1);
      paint();
    }));

    host.querySelectorAll('.rt-ss-toggle').forEach(btn => btn.addEventListener('click', () => {
      const day = draft.days[btn.dataset.i];
      const j = Number(btn.dataset.j);
      const ex = day.exercises[j];
      if (ex.supersetId) {
        const id = ex.supersetId;
        day.exercises.forEach(e => { if (e.supersetId === id) delete e.supersetId; });
      } else {
        const next = day.exercises[j + 1];
        if (!next || next.supersetId) { Utils.toast('Necesitas un ejercicio siguiente que no esté ya en una superserie', 'danger'); return; }
        const id = Utils.uid('ss');
        ex.supersetId = id; next.supersetId = id;
      }
      paint();
    }));

    host.querySelectorAll('.rt-set-type').forEach(sel => sel.addEventListener('change', e => {
      const ex = draft.days[e.target.dataset.i].exercises[e.target.dataset.j];
      if (!Array.isArray(ex.targetSets)) ex.targetSets = normalizeTargetSets(ex);
      const k = Number(e.target.dataset.k);
      const others = ex.targetSets.reduce((n, st, idx) => n + (idx !== k && st.type === 'drop' ? (Number(st.drops) || 0) : 0), 0);
      if (!Methods.applyType(ex.targetSets[k], e.target.value, others)) {
        Utils.toast(`Máximo ${ReferenceData.RULES.maxDropsPerExercise} bajadas por ejercicio`, 'danger');
      }
      paint();
    }));

    host.querySelectorAll('.rt-extra-input').forEach(inp => {
      const apply = commit => {
        const tr = inp.closest('tr');
        const ex = draft.days[tr.dataset.i].exercises[tr.dataset.j];
        const st = ex.targetSets[tr.dataset.k];
        const f = inp.dataset.f, R = ReferenceData.RULES;
        const num = (v, lo, hi) => Utils.clamp(Math.round(Number(v)) || lo, lo, hi);
        if (f === 'subsets') {
          const arr = Methods.parseSubsets(inp.value);
          inp.classList.toggle('is-invalid', !arr);
          if (arr) {
            st.subsets = arr; st.reps = String(arr.reduce((n, x) => n + x, 0));
            const repsInput = tr.previousElementSibling && tr.previousElementSibling.querySelector('[data-f="reps"]');
            if (repsInput) repsInput.value = st.reps;
          }
          return;
        }
        if (f === 'intraRestSec') st.intraRestSec = num(inp.value, R.intraRestRange[0], R.intraRestRange[1]);
        if (f === 'dropPct') st.dropPct = num(inp.value, 5, 50);
        if (f === 'partials') st.partials = num(inp.value, R.partialsMin, R.partialsAfterFailureMax);
        if (f === 'drops') {
          const others = ex.targetSets.reduce((n, x, idx) => n + (idx !== Number(tr.dataset.k) && x.type === 'drop' ? (Number(x.drops) || 0) : 0), 0);
          const room = Math.max(1, R.maxDropsPerExercise - others);
          const want = num(inp.value, 1, 9);
          if (want > room && commit) Utils.toast(`Máximo ${R.maxDropsPerExercise} bajadas por ejercicio`, 'danger');
          st.drops = Math.min(want, room);
        }
        if (commit) inp.value = st[f];
      };
      inp.addEventListener('input', () => apply(false));
      inp.addEventListener('change', () => apply(true));
    });

    host.querySelectorAll('.rt-set-add').forEach(btn => btn.addEventListener('click', () => {
      const ex = draft.days[btn.dataset.i].exercises[btn.dataset.j];
      if (!Array.isArray(ex.targetSets)) ex.targetSets = normalizeTargetSets(ex);
      const timed = !!Exercises.get(ex.exerciseId)?.measureByTime;
      ex.targetSets.push({ ...(timed ? { time: '' } : { reps: '8-12' }), weight: '', rir: '', side: 'ambos' });
      paint();
    }));

    host.querySelectorAll('.rt-set-remove').forEach(btn => btn.addEventListener('click', () => {
      const ex = draft.days[btn.dataset.i].exercises[btn.dataset.j];
      if (!Array.isArray(ex.targetSets)) ex.targetSets = normalizeTargetSets(ex);
      ex.targetSets.splice(btn.dataset.k, 1);
      paint();
    }));

    host.querySelectorAll('.rt-set-input').forEach(inp => inp.addEventListener('input', e => {
      const tr = e.target.closest('tr');
      const i = tr.dataset.i, j = tr.dataset.j, k = tr.dataset.k, f = e.target.dataset.f;
      const ex = draft.days[i].exercises[j];
      if (!Array.isArray(ex.targetSets)) ex.targetSets = normalizeTargetSets(ex);
      ex.targetSets[k][f] = f === 'weight'
        ? targetWeightFromUnit(e.target.value, e.target.dataset.unit)
        : e.target.value;
    }));

    host.querySelectorAll('.rt-day-intensity').forEach(sel => sel.addEventListener('change', e => {
      const day = draft.days[e.target.dataset.i];
      if (e.target.value) day.dayIntensity = e.target.value; else delete day.dayIntensity;
    }));
    host.querySelectorAll('.rt-ex-tempo').forEach(inp => inp.addEventListener('input', e => {
      const ex = draft.days[e.target.dataset.i].exercises[e.target.dataset.j];
      const v = e.target.value.trim();
      if (v) ex.tempo = v; else delete ex.tempo;
    }));
    host.querySelectorAll('.rt-ex-rest').forEach(sel => sel.addEventListener('change', e => {
      const ex = draft.days[e.target.dataset.i].exercises[e.target.dataset.j];
      if (e.target.value) ex.restSeconds = Number(e.target.value); else delete ex.restSeconds;
    }));

    host.querySelectorAll('.rt-set-side').forEach(sel => sel.addEventListener('change', e => {
      const i = e.target.dataset.i, j = e.target.dataset.j, k = e.target.dataset.k;
      const ex = draft.days[i].exercises[j];
      if (!Array.isArray(ex.targetSets)) ex.targetSets = normalizeTargetSets(ex);
      ex.targetSets[k].side = e.target.value;
    }));

    // Arrastrar y soltar para reordenar ejercicios dentro del mismo día
    let dragSrc = null;
    host.querySelectorAll('.rt-ex-block').forEach(block => {
      block.addEventListener('dragstart', () => {
        dragSrc = { i: Number(block.dataset.i), j: Number(block.dataset.j) };
        block.classList.add('dragging');
      });
      block.addEventListener('dragend', () => block.classList.remove('dragging'));
      block.addEventListener('dragover', e => { e.preventDefault(); block.classList.add('drag-over'); });
      block.addEventListener('dragleave', () => block.classList.remove('drag-over'));
      block.addEventListener('drop', e => {
        e.preventDefault();
        block.classList.remove('drag-over');
        if (!dragSrc) return;
        const destI = Number(block.dataset.i), destJ = Number(block.dataset.j);
        if (dragSrc.i !== destI || (dragSrc.i === destI && dragSrc.j === destJ)) { dragSrc = null; return; }
        const arr = draft.days[destI].exercises;
        const [moved] = arr.splice(dragSrc.j, 1);
        arr.splice(destJ, 0, moved);
        dragSrc = null;
        paint();
      });
    });
  }

  function pickExerciseDialog(onPick) {
    const host = document.createElement('div');
    UI.openModal({
      title: 'Elige un ejercicio',
      bodyEl: host,
      wide: true,
      hideFooter: true,
      onOpen: () => Exercises.renderLibrary(host, { pickable: true, onPick: id => { UI.closeModal(); onPick(id); } })
    });
  }

  /* ---------------- Temporizador de descanso ----------------
     Al marcar una serie como hecha (✓) arranca la cuenta atrás. La duración se
     elige en el registro de entrenamiento y se recuerda en Ajustes (settings.restSeconds). */

  const rest = { end: 0, timer: null, notified: false, label: 'Descanso', micro: false };

  // Descanso general (Ajustes): -1 = automático según el ejercicio, 0 = sin temporizador, o segundos fijos.
  // Compuestos pesados: 2 a 3 min (se sugieren 2:30). Aislamiento: 60 a 90 s (se sugieren 1:15).
  const REST_AUTO = { compuesto: 150, aislamiento: 75 };
  function restSetting() { const v = Storage.get().settings.restSeconds; return v == null ? -1 : Number(v); }
  function autoRest(exerciseId) { return REST_AUTO[Exercises.mechanicOf(Exercises.get(exerciseId))] || 90; }
  // Segundos de descanso tras una serie de este ejercicio: el fijado en la rutina o, si no, el general
  function restFor(exerciseId, routineEx) {
    const own = routineEx && Number(routineEx.restSeconds) > 0 ? Number(routineEx.restSeconds) : 0;
    if (own) return own;
    const g = restSetting();
    return g < 0 ? autoRest(exerciseId) : g;
  }
  function restFmt(s) { return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

  function restClear() {
    if (rest.timer) clearInterval(rest.timer);
    rest.timer = null; rest.end = 0; rest.notified = false; rest.label = 'Descanso'; rest.micro = false;
  }

  function restPaint() {
    const bar = document.getElementById('rest-bar');
    if (!bar) { restClear(); return; }          // el registro se cerró: se detiene solo
    if (!rest.end) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
    if (!bar.dataset.wired) {
      bar.dataset.wired = '1';
      bar.addEventListener('click', e => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (!act) return;
        if (act === 'minus') rest.end = Math.max(Date.now() + 1000, rest.end - 15000);
        if (act === 'plus') { rest.end = Math.max(rest.end, Date.now()) + 15000; rest.notified = false; }
        if (act === 'skip') { rest.end = 0; rest.notified = false; }
        restPaint();
      });
    }
    const left = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
    bar.style.display = '';
    bar.classList.toggle('is-over', left === 0);
    bar.innerHTML = left > 0
      ? `<span>⏱️ ${rest.label} <strong>${restFmt(left)}</strong></span>
         <div class="rest-bar-actions">
           <button type="button" class="btn-sm" data-act="minus">−15 s</button>
           <button type="button" class="btn-sm" data-act="plus">+15 s</button>
           <button type="button" class="btn-sm" data-act="skip">Saltar</button>
         </div>`
      : `<span>✅ <strong>${rest.label} terminado</strong> — ${rest.micro ? '¡siguiente subserie!' : '¡a la siguiente serie!'}</span>
         <div class="rest-bar-actions"><button type="button" class="btn-sm" data-act="skip">Cerrar</button></div>`;
  }

  function restTick() {
    if (!document.getElementById('rest-bar')) { restClear(); return; }
    if (rest.end && !rest.notified && Date.now() >= rest.end) {
      rest.notified = true;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if (!rest.micro) Utils.toast('Descanso terminado', 'info');
    }
    restPaint();
  }

  function restStart(seconds, label, micro) {
    if (!seconds) return;
    rest.label = label || 'Descanso'; rest.micro = !!micro;
    rest.end = Date.now() + seconds * 1000;
    rest.notified = false;
    if (!rest.timer) rest.timer = setInterval(restTick, 500);
    restPaint();
  }

  /* ---------------- Registro de entrenamiento (logger) ---------------- */

  function openLogger(routineId, onDone, initial = {}) {
    const routine = get(routineId);
    const client = State.getActiveClient();
    const host = document.createElement('div');
    let dayIndex = 0;
    if (initial.dayId) {
      const idx = routine.days.findIndex(d => d.id === initial.dayId);
      if (idx >= 0) dayIndex = idx;
    }
    let logDraft = null;

    const findExisting = (dayId, date) => Storage.all('workoutLogs')
      .find(l => l.clientId === client.id && l.routineId === routine.id && l.dayId === dayId && l.date === date);

    const buildDraft = (keepDate) => {
      const day = routine.days[dayIndex];
      const date = keepDate || Utils.todayISO();
      const existing = findExisting(day.id, date);
      if (existing) {
        logDraft = JSON.parse(JSON.stringify(existing));
        day.exercises.forEach(ex => {
          if (!logDraft.entries.find(e => e.exerciseId === ex.exerciseId)) {
            const exMeta = Exercises.get(ex.exerciseId);
            logDraft.entries.push({ exerciseId: ex.exerciseId, sets: normalizeTargetSets(ex).map(ts => newLogSet(ts, exMeta, client.id, date)) });
          }
        });
      } else {
        logDraft = {
          clientId: client.id, routineId: routine.id, dayId: day.id, date, minutes: '',
          entries: day.exercises.map(ex => ({
            exerciseId: ex.exerciseId,
            sets: normalizeTargetSets(ex).map(ts => newLogSet(ts, Exercises.get(ex.exerciseId), client.id, date))
          }))
        };
      }
    };

    const paint = () => {
      host.innerHTML = loggerMarkup(routine, dayIndex, logDraft);
      wireLogger(host, routine, logDraft, (i) => { dayIndex = i; buildDraft(); paint(); }, refreshSummary, () => { buildDraft(logDraft.date); paint(); }, paint);
      refreshSummary();
    };
    const refreshSummary = () => {
      updateTopHints(host, routine, logDraft);
      const sum = host.querySelector('#log-summary');
      if (!sum) return;
      const allSets = logDraft.entries.flatMap(e => {
        const timed = !!Exercises.get(e.exerciseId)?.measureByTime;
        return e.sets.filter(s => timed ? Number(s.time) > 0 : s.weight !== '' && s.reps !== '');
      });
      const volumeSets = logDraft.entries.filter(e => !Exercises.get(e.exerciseId)?.measureByTime)
        .flatMap(e => e.sets).filter(s => s.weight !== '' && s.reps !== '');
      const vol = Utils.toUnit(Utils.totalVolume(volumeSets));
      const eff = Utils.effectiveSets(allSets);
      const editingNote = logDraft.id ? ' · ✏️ editando un registro ya guardado de este día' : '';
      const prs = countPRs(logDraft);
      const prNote = prs ? ` · 🏆 <strong>${prs}</strong> récord${prs === 1 ? '' : 's'}` : '';
      const dropsDone = logDraft.entries.reduce((n, e) => n + e.sets.reduce((m, st) => m + (Array.isArray(st.drops) ? st.drops.filter(d => d.reps !== '' && d.reps != null).length : 0), 0), 0);
      const partialsDone = logDraft.entries.reduce((n, e) => n + e.sets.reduce((m, st) => m + (Number(st.partials) || 0), 0), 0);
      const extras = `${dropsDone ? ` · ${dropsDone} bajada${dropsDone === 1 ? '' : 's'} (aparte)` : ''}${partialsDone ? ` · ${partialsDone} parciales` : ''}`;
      sum.innerHTML = `<strong>${vol} ${Utils.unitLabel()}</strong> ${Help.term('volumen', 'volumen total')} · <strong>${eff}</strong> ${Help.term('efectiva', 'series efectivas')} · <strong>${allSets.length}</strong> series registradas${extras}${prNote}${editingNote}`;
    };

    restClear();
    buildDraft(initial.date);

    UI.openModal({
      title: `Registrar: ${routine.name}`,
      bodyEl: host,
      wide: true,
      confirmLabel: 'Guardar entrenamiento',
      onConfirm: () => {
        const cleaned = { ...logDraft, entries: logDraft.entries.map(e => {
          const ex = Exercises.get(e.exerciseId);
          return { ...e, sets: e.sets.filter(s => ex?.measureByTime
            ? Number(s.time) > 0
            : s.weight !== '' && s.reps !== '')
            .map(s => {
              const out = { ...s, unilateral: !!(ex && ex.unilateral && sideOf(s) === 'ambos') };
              // Series nuevas de peso corporal: extra numérico y carga total = cuerpo + extra.
              // (Las anteriores a esta función no tienen extra ni bw y se dejan tal cual.)
              if (Exercises.isBodyweight(ex) && (s.extra !== undefined || s.bw !== undefined)) {
                out.extra = Number(s.extra) || 0;
                out.weight = totalLoad(s.bw, out.extra);
              }
              return out;
            }) };
        }).filter(e => e.sets.length) };
        if (!cleaned.entries.length) { Utils.toast('Registra al menos una serie', 'danger'); return false; }
        if (logDraft.id) {
          Storage.update('workoutLogs', logDraft.id, cleaned);
          Utils.toast('Entrenamiento actualizado', 'success');
        } else {
          Storage.insert('workoutLogs', cleaned);
          Utils.toast('Entrenamiento registrado', 'success');
        }
        onDone && onDone();
      },
      onOpen: paint
    });
  }

  /* ---------------- Progresión del top set ---------------- */

  const maxRepsOf = reps => Math.max(0, ...(String(reps ?? '').match(/\d+/g) || []).map(Number));
  // Tope de repeticiones del top set de un ejercicio de la rutina (null si no tiene top set)
  function topSetInfo(routineEx) {
    const t = normalizeTargetSets(routineEx).find(s => s.type === 'top');
    return t ? { reps: maxRepsOf(t.reps) } : null;
  }
  // Entre sesiones: si la última vez se completó el tope del top set, sugiere subir la carga
  function topCrossHint(info, prior, unit) {
    if (!info || !info.reps || !prior) return null;
    const pt = prior.sets.find(s => s.type === 'top');
    if (!pt || Number(pt.reps) < info.reps) return null;
    const from = targetWeightToUnit(pt.weight, unit);
    return { reps: pt.reps, from, to: Utils.round(from + (unit === 'lb' ? 5 : 2.5), 1) };
  }
  // Dentro de la sesión: al completar el top set, sugiere la carga de los back-offs
  function updateTopHints(host, routine, draft) {
    host.querySelectorAll('[data-top-hint]').forEach(p => {
      const entry = draft.entries[Number(p.dataset.topHint)];
      const day = routine.days.find(d => d.id === draft.dayId);
      const rex = entry && day && day.exercises.find(x => x.exerciseId === entry.exerciseId);
      const info = rex && topSetInfo(rex);
      const top = entry && entry.sets.find(s => s.type === 'top');
      if (!info || !info.reps || !top || !(Number(top.weight) > 0) || !(Number(top.reps) >= info.reps)) { p.style.display = 'none'; return; }
      const unit = exerciseUnit(rex, routine);
      const pct = ReferenceData.BACKOFF_DROP_PCT;
      const back = Math.round(targetWeightToUnit(top.weight, unit) * (1 - pct / 100) * 2) / 2;
      p.textContent = `✅ Top set completado (${targetWeightToUnit(top.weight, unit)} ${unit} × ${top.reps}). En los back-offs prueba con unos ${back} ${unit} (${pct} % menos).`;
      p.style.display = '';
    });
  }

  // Fila extra bajo una serie con intensificador (subseries, bajadas o parciales)
  function logSubRow(s, i, j, unit, cols) {
    const open = `<tr class="log-subrow" data-i="${i}" data-j="${j}"><td colspan="${cols}"><div class="log-sub">`;
    const close = '</div></td></tr>';
    if (Array.isArray(s.subsets) && s.subsets.length) {
      const rp = s.type === 'rest-pause';
      return `${open}<span class="log-sub-title">${rp ? 'Rest-pause: la primera subserie va al fallo técnico.' : 'Cluster.'} Micro-descanso de ${s.intraRestSec || ReferenceData.RULES.intraRestDefault} s entre subseries; toda la serie cuenta como 1.</span>
        <div class="log-sub-items">${s.subsets.map((ss, k) => `
          <div class="log-sub-item ${ss.done ? 'is-done' : ''}"><span>${k + 1}</span>
            <input type="number" inputmode="numeric" min="0" class="log-sub-input" data-k="${k}" placeholder="${ss.target ?? ''}" value="${ss.reps}" aria-label="Repeticiones de la subserie ${k + 1}">
            <button type="button" class="log-sub-done ${ss.done ? 'on' : ''}" data-k="${k}" aria-label="Subserie ${k + 1} hecha">✓</button></div>`).join('')}</div>${close}`;
    }
    if (s.type === 'drop' && Array.isArray(s.drops)) {
      return `${open}<span class="log-sub-title">Drop: ${s.drops.length} bajada${s.drops.length === 1 ? '' : 's'} sin descanso, cada una con ~${s.dropPct || 20} % menos de carga. Las bajadas no suman series.</span>
        <div class="log-sub-items">${s.drops.map((d, k) => `
          <div class="log-sub-item"><span>↓${k + 1}</span>
            <input type="number" inputmode="decimal" min="0" step="0.5" class="log-drop-input" data-k="${k}" data-f="weight" data-unit="${unit}" placeholder="${unit}" value="${targetWeightToUnit(d.weight, unit)}" aria-label="Peso de la bajada ${k + 1}">
            <input type="number" inputmode="numeric" min="0" class="log-drop-input" data-k="${k}" data-f="reps" placeholder="reps" value="${d.reps}" aria-label="Repeticiones de la bajada ${k + 1}"></div>`).join('')}</div>${close}`;
    }
    if (s.type === 'partial') {
      const R = ReferenceData.RULES;
      return `${open}<span class="log-sub-title">Parciales: solo después del fallo técnico (máximo ${R.partialsAfterFailureMax}). Cuenta como 1 serie.</span>
        <div class="log-sub-items"><div class="log-sub-item"><span>Parciales</span>
          <input type="number" inputmode="numeric" min="0" max="${R.partialsAfterFailureMax}" class="log-partials-input" placeholder="${s.partialsTarget || ''}" value="${s.partials ?? ''}" aria-label="Repeticiones parciales"></div></div>${close}`;
    }
    return '';
  }

  // Carga sugerida de cada bajada (cada una baja dropPct % respecto a la anterior), solo si no la escribió el usuario
  function syncDrops(host, st, i, j, unit) {
    const pct = (st.dropPct || 20) / 100;
    let w = Number(st.weight) || 0;
    (st.drops || []).forEach((d, k) => {
      w = w * (1 - pct);
      if (!d.auto) return;
      d.weight = w > 0 ? Utils.round(w, 2) : '';
      const inp = host.querySelector(`.log-subrow[data-i="${i}"][data-j="${j}"] .log-drop-input[data-k="${k}"][data-f="weight"]`);
      if (inp) inp.value = targetWeightToUnit(d.weight, unit);
    });
  }

  // Papel de un ejercicio en su superserie: { first, partner } o null
  function supersetRole(day, exerciseId) {
    const ex = (day && day.exercises) || [];
    const i = ex.findIndex(x => x.exerciseId === exerciseId);
    if (i < 0 || !ex[i].supersetId) return null;
    if (ex[i + 1] && ex[i + 1].supersetId === ex[i].supersetId) return { first: true, partner: ex[i + 1] };
    if (ex[i - 1] && ex[i - 1].supersetId === ex[i].supersetId) return { first: false, partner: ex[i - 1] };
    return null;
  }

  // Última vez, en texto: por lado si el ejercicio es unilateral (los lados no se promedian:
  // un desbalance de fuerza entre lados es información útil, no ruido a esconder).
  function lastTimeText(prior, uni, unit, bwEx, timed = false) {
    if (timed) {
      const best = prior.sets.reduce((a, s) => Number(s.time) > Number(a.time) ? s : a);
      return `Última vez (${Utils.formatDate(prior.date, { withYear: false })}): mejor serie <strong>${best.time} s</strong>`;
    }
    if (!uni) {
      const best = prior.sets.reduce((b, s) => Utils.estimate1RM(s.weight, rmReps(s)) > Utils.estimate1RM(b.weight, rmReps(b)) ? s : b);
      return `Última vez (${Utils.formatDate(prior.date, { withYear: false })}): mejor serie <strong>${loadText(best, bwEx, unit)} × ${best.reps}</strong>`;
    }
    const bySide = {};
    prior.sets.forEach(s => {
      const sd = sideOf(s);
      if (!bySide[sd] || Utils.estimate1RM(s.weight, rmReps(s)) > Utils.estimate1RM(bySide[sd].weight, rmReps(bySide[sd]))) bySide[sd] = s;
    });
    const labels = { izq: 'Izq', der: 'Der', ambos: 'Ambos' };
    const parts = ['izq', 'der', 'ambos'].filter(k => bySide[k])
      .map(k => `${labels[k]}: <strong>${loadText(bySide[k], bwEx, unit)} × ${bySide[k].reps}</strong>`);
    return `Última vez (${Utils.formatDate(prior.date, { withYear: false })}): ${parts.join(' · ')}`;
  }

  function loggerMarkup(routine, dayIndex, draft) {
    return `
      <div class="rt-days-tabs">
        ${routine.days.map((d, i) => `<button type="button" class="rt-day-tab ${i === dayIndex ? 'active' : ''}" data-i="${i}">${Utils.escapeHtml(d.name)}</button>`).join('')}
      </div>
      ${(() => {
        const d = routine.days[dayIndex];
        const it = d && Methods.INTENSITY[d.dayIntensity];
        return it ? `<p class="log-day-int"><span class="chip chip-type">Día de ${it.label.toLowerCase()}</span> <span class="text-muted">${Utils.escapeHtml(it.desc)}</span></p>` : '';
      })()}
      <div class="field-inline" style="margin:var(--space-2) 0; justify-content:space-between;">
        <div class="field-inline">
          <label class="field"><span>Fecha</span><input type="date" id="log-date" value="${draft.date}"></label>
          <label class="field"><span>Duración (min)</span><input type="number" inputmode="numeric" id="log-minutes" value="${draft.minutes}" min="0"></label>
          <label class="field"><span>Descanso</span>
            <select id="log-rest">${[[-1, 'Automático (según el ejercicio)'], [0, 'Sin temporizador'], [60, '1 min'], [90, '1:30 min'], [120, '2 min'], [180, '3 min']]
              .map(([v, l]) => `<option value="${v}" ${restSetting() === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <div class="field-inline">
          <button type="button" class="btn-sm btn-secondary" id="log-rir-guide">📏 Guía de esfuerzo</button>
          <button type="button" class="btn-sm btn-secondary" id="log-glossary">❓ Glosario</button>
        </div>
      </div>
      <div id="log-summary" class="log-summary"></div>
      <div id="rest-bar" class="rest-bar" style="display:none;"></div>
      ${draft.entries.map((entry, i) => {
        const meta = Exercises.get(entry.exerciseId);
        const uni = !!meta?.unilateral;
        const bwEx = Exercises.isBodyweight(meta);
        const timed = !!meta?.measureByTime;
        const bwKg = bwEx ? bodyWeightKg(draft.clientId, draft.date) : 0;
        const tracks = !timed && meta?.trackPR !== false;
        const showPrior = tracks || timed;
        const prior = showPrior ? priorSession(draft.clientId, entry.exerciseId, draft.date, draft.id) : null;
        const prIdx = tracks ? prIndexesForEntry(entry, meta, draft.clientId, draft.date, draft.id) : new Set();
        const routineEx = routine.days[dayIndex].exercises.find(x => x.exerciseId === entry.exerciseId);
        const exerciseWeightUnit = exerciseUnit(routineEx, routine);
        const topInfo = routineEx ? topSetInfo(routineEx) : null;
        const topCross = topCrossHint(topInfo, prior, exerciseWeightUnit);
        const hint = (tracks && !uni && !bwEx && !topInfo) ? overloadHint(prior, routineEx, exerciseWeightUnit) : null;   // el aviso de sobrecarga no distingue lado todavía
        const cols = 6 + (uni ? 1 : 0) + (showPrior ? 1 : 0) + (tracks ? 1 : 0);
        const dayNow = routine.days[dayIndex];
        const ssIdx = dayNow ? dayNow.exercises.findIndex(x => x.exerciseId === entry.exerciseId) : -1;
        const ssLabel = ssIdx >= 0 ? supersetLabels(dayNow)[ssIdx] : null;
        return `
        <div class="log-exercise ${ssLabel ? `is-superset ss-${ssLabel.endsWith('1') ? 'first' : 'second'}` : ''}" data-i="${i}">
          <div class="log-ex-head">
            <h4>${ssLabel ? `<span class="chip chip-ss">🔗 ${ssLabel}</span> ` : ''}${meta ? Utils.escapeHtml(meta.name) : 'Ejercicio'}${uni ? ' <span class="chip">🔁 Unilateral</span>' : ''}${bwEx ? ' <span class="chip">🧍 Peso corporal</span>' : ''}${timed ? ' <span class="chip">⏱️ Por tiempo</span>' : ''}</h4>
            <div class="field-inline"><span class="text-muted">Unidad</span>${unitSeg(exerciseWeightUnit, 'log-unit-seg')}</div>
            ${prior ? `<button type="button" class="btn-sm btn-secondary log-copy-prev" data-i="${i}">↺ Copiar última sesión</button>` : ''}
          </div>
          ${ssLabel && ssLabel.endsWith('1') ? `<p class="log-prev-info">🔗 Superserie ${ssLabel[0]}: haz una serie de ${ssLabel[0]}1 y luego una de ${ssLabel[0]}2, sin descansar entre ellas. El descanso empieza al terminar la de ${ssLabel[0]}2.</p>` : ''}
          ${(() => {
            const secs = restFor(entry.exerciseId, routineEx);
            const bits = [routineEx && routineEx.tempo ? `${Help.term('tempo', 'Tempo')} <strong>${Utils.escapeHtml(routineEx.tempo)}</strong>` : '',
              secs ? `${Help.term('descanso', 'Descanso')} <strong>${restFmt(secs)}</strong>${routineEx && Number(routineEx.restSeconds) > 0 ? '' : ' (sugerido)'}` : ''].filter(Boolean);
            return bits.length ? `<p class="log-prev-info">${bits.join(' · ')}</p>` : '';
          })()}
          ${bwEx ? `<p class="log-prev-info">${timed
            ? 'Puedes anotar un lastre opcional; el resultado principal de este ejercicio se registra por tiempo.'
            : bwKg
            ? `Peso corporal: <strong>${targetWeightToUnit(bwKg, exerciseWeightUnit)} ${exerciseWeightUnit}</strong> + el extra que anotes (déjalo vacío si no agregas peso). El volumen y el máximo estimado usan el peso total.`
            : 'Registra el peso corporal del cliente en Progreso para que el volumen y el máximo estimado lo incluyan; mientras tanto solo cuenta el extra.'}</p>` : ''}
          ${showPrior ? `<p class="log-prev-info">${prior ? lastTimeText(prior, uni, exerciseWeightUnit, bwEx, timed) : 'Sin sesiones anteriores registradas de este ejercicio.'}</p>` : ''}
          ${topCross ? `<p class="log-suggest">💡 En el top set de la última vez completaste ${topCross.reps} reps con ${topCross.from} ${exerciseWeightUnit}. Prueba con ${topCross.to} ${exerciseWeightUnit}.</p>` : ''}
          ${topInfo ? '<p class="log-suggest" data-top-hint="' + i + '" style="display:none;"></p>' : ''}
          ${hint ? `<p class="log-suggest">💡 Completaste ${hint.top}+ reps en todas las series con ${hint.from} ${exerciseWeightUnit}. Prueba con ${hint.to} ${exerciseWeightUnit}.</p>` : ''}
          <table class="table-compact">
            <thead><tr>
              <th>Serie</th>${uni ? '<th>Lado</th>' : ''}${showPrior ? `<th>${Help.term('anterior', 'Anterior')}</th>` : ''}
              <th>${bwEx ? `Extra (${exerciseWeightUnit})` : `Peso (${exerciseWeightUnit})`}</th><th>${timed ? 'Tiempo (seg)' : 'Reps'}</th><th>${Help.term('rir', 'Reserva (RIR)')}</th><th>${Help.term('rpe', 'Esfuerzo (RPE)')}</th>${tracks ? `<th>${Help.term('rm', 'Máx. estimado (1RM)')}</th>` : ''}<th></th>
            </tr></thead>
            <tbody>
              ${entry.sets.map((s, j) => {
                const prev = prior && prior.sets[j];
                const prevTag = prev && uni ? { izq: 'Izq ', der: 'Der ', ambos: '' }[sideOf(prev)] : '';
                const prevMetric = prev ? timed ? `${prev.time} s` : `${loadText(prev, bwEx, exerciseWeightUnit)} × ${prev.reps}` : '—';
                return `
                <tr data-i="${i}" data-j="${j}" class="${s.done ? 'is-done' : ''}">
                  <td class="c-serie" data-label="Serie">${j + 1}${Methods.typeBadge(s.type)}</td>
                  ${uni ? `<td class="c-side" data-label="Lado">${sideSelect('log-set-side', `data-i="${i}" data-j="${j}"`, sideOf(s))}</td>` : ''}
                  ${showPrior ? `<td class="prev-cell c-prev" data-label="Anterior">${prev ? `${prevTag}${prevMetric}` : '—'}</td>` : ''}
                  <td class="c-weight" data-label="${bwEx ? 'Extra' : 'Peso'} (${exerciseWeightUnit})">${bwEx
                    ? `<input type="number" inputmode="decimal" min="0" step="0.5" class="rt-input" data-f="extra" data-unit="${exerciseWeightUnit}" placeholder="0" value="${targetWeightToUnit(s.extra ?? s.weight, exerciseWeightUnit)}">`
                    : `<input type="number" inputmode="decimal" min="0" step="0.5" class="rt-input" data-f="weight" data-unit="${exerciseWeightUnit}" value="${targetWeightToUnit(s.weight, exerciseWeightUnit)}">`}</td>
                  <td class="c-reps" data-label="${timed ? 'Tiempo (seg)' : 'Reps'}"><input type="number" inputmode="numeric" min="0" class="rt-input" data-f="${timed ? 'time' : 'reps'}" value="${timed ? s.time ?? '' : s.reps}" ${s.subsets ? 'readonly title="Se calcula con las subseries"' : ''}></td>
                  <td class="c-rir" data-label="Reserva (RIR)"><span class="cell-label">${Help.term('rir', 'Reserva (RIR)')}</span><input type="number" inputmode="numeric" min="0" max="10" class="rt-input" data-f="rir" value="${s.rir}"></td>
                  <td class="c-rpe" data-label="Esfuerzo (RPE)"><span class="cell-label">${Help.term('rpe', 'Esfuerzo (RPE)')}</span><input type="number" inputmode="numeric" min="1" max="10" class="rt-input" data-f="rpe" value="${s.rpe}"></td>
                  ${tracks ? `<td class="rm-cell c-rm" data-label="Máx. estimado (1RM)"><span class="cell-label">${Help.term('rm', 'Máx. estimado (1RM)')}</span><span class="rm-val">${rmCellHtml(s, prIdx.has(j), exerciseWeightUnit)}</span></td>` : ''}
                  <td class="c-actions">
                    <button type="button" class="log-set-done ${s.done ? 'on' : ''}" data-i="${i}" data-j="${j}" title="Marcar serie hecha" aria-label="Marcar serie ${j + 1} como hecha">✓</button>
                    <button type="button" class="btn-icon-sm log-set-remove" data-i="${i}" data-j="${j}" title="Eliminar serie" aria-label="Eliminar serie ${j + 1}">✕</button>
                  </td>
                </tr>${logSubRow(s, i, j, exerciseWeightUnit, cols)}`;
              }).join('') || `<tr><td colspan="${cols}" class="text-muted">Sin series — agrega una abajo</td></tr>`}
            </tbody>
          </table>
          <button type="button" class="btn-sm btn-secondary log-add-set" data-i="${i}">+ Serie</button>
        </div>`;
      }).join('')}`;
  }

  function wireLogger(host, routine, draft, onDayChange, refreshSummary, onDateChange, onRepaint) {
    host.querySelectorAll('.rt-day-tab').forEach(tab => tab.addEventListener('click', () => {
      onDayChange(Number(tab.dataset.i));
    }));
    host.querySelector('#log-date').addEventListener('change', e => {
      draft.date = e.target.value || Utils.todayISO();
      onDateChange && onDateChange();
    });
    host.querySelector('#log-minutes').addEventListener('input', e => draft.minutes = Number(e.target.value) || '');
    host.querySelector('#log-rir-guide').addEventListener('click', openRirRpeGuide);
    host.querySelector('#log-glossary').addEventListener('click', () => UI.openGlossary());
    host.querySelector('#log-rest').addEventListener('change', e => {
      Storage.get().settings.restSeconds = Number(e.target.value) || 0;
      Storage.save();
      if (!Number(e.target.value)) { rest.end = 0; }
      restPaint();
    });
    host.querySelectorAll('.log-set-done').forEach(btn => btn.addEventListener('click', () => {
      const st = draft.entries[btn.dataset.i].sets[btn.dataset.j];
      st.done = !st.done;
      btn.classList.toggle('on', st.done);
      btn.closest('tr').classList.toggle('is-done', st.done);
      if (st.done) {
        const entry = draft.entries[btn.dataset.i];
        const day = routine.days.find(d => d.id === draft.dayId);
        const rex = day && day.exercises.find(x => x.exerciseId === entry.exerciseId);
        const role = supersetRole(day, entry.exerciseId);
        if (role && role.first) {
          Utils.toast('Superserie: pasa al otro ejercicio sin descansar', 'info');   // el descanso va al terminar el par
        } else {
          let secs = restFor(entry.exerciseId, rex);
          if (role) secs = Math.max(secs, restFor(role.partner.exerciseId, role.partner));
          restStart(secs);
        }
      }
    }));
    restPaint();

    const repaint = () => {
      const activeIdx = [...host.querySelectorAll('.rt-day-tab')].findIndex(t => t.classList.contains('active'));
      host.innerHTML = loggerMarkup(routine, activeIdx, draft);
      wireLogger(host, routine, draft, onDayChange, refreshSummary, onDateChange, onRepaint);
      refreshSummary();
    };

    host.querySelectorAll('.log-unit-seg .seg-btn').forEach(btn => btn.addEventListener('click', () => {
      const exerciseIndex = Number(btn.closest('.log-exercise').dataset.i);
      const entry = draft.entries[exerciseIndex];
      const day = routine.days.find(d => d.id === draft.dayId);
      const routineEx = day && day.exercises.find(x => x.exerciseId === entry.exerciseId);
      if (!routineEx || exerciseUnit(routineEx, routine) === btn.dataset.unit) return;
      routineEx.weightUnit = btn.dataset.unit;
      Storage.update('routines', routine.id, { days: routine.days });
      onRepaint();
    }));

    host.querySelectorAll('.log-sub-input').forEach(inp => inp.addEventListener('input', e => {
      const tr = e.target.closest('tr');
      const i = Number(tr.dataset.i), j = Number(tr.dataset.j);
      const st = draft.entries[i].sets[j];
      st.subsets[Number(e.target.dataset.k)].reps = e.target.value === '' ? '' : Number(e.target.value);
      const nums = st.subsets.filter(x => x.reps !== '').map(x => Number(x.reps));
      st.reps = nums.length ? nums.reduce((a, b) => a + b, 0) : '';
      const main = host.querySelector(`tr[data-i="${i}"][data-j="${j}"]:not(.log-subrow)`);
      const repsInput = main && main.querySelector('input[data-f="reps"]');
      if (repsInput) repsInput.value = st.reps;
      refreshRmCells(host, routine, draft, i);
      refreshSummary();
    }));
    host.querySelectorAll('.log-sub-done').forEach(btn => btn.addEventListener('click', () => {
      const tr = btn.closest('tr');
      const st = draft.entries[Number(tr.dataset.i)].sets[Number(tr.dataset.j)];
      const k = Number(btn.dataset.k);
      const ss = st.subsets[k];
      ss.done = !ss.done;
      btn.classList.toggle('on', ss.done);
      btn.closest('.log-sub-item').classList.toggle('is-done', ss.done);
      if (ss.done && k < st.subsets.length - 1) restStart(st.intraRestSec || ReferenceData.RULES.intraRestDefault, 'Micro-descanso', true);
    }));
    host.querySelectorAll('.log-drop-input').forEach(inp => inp.addEventListener('input', e => {
      const tr = e.target.closest('tr');
      const d = draft.entries[Number(tr.dataset.i)].sets[Number(tr.dataset.j)].drops[Number(e.target.dataset.k)];
      if (e.target.dataset.f === 'weight') { d.weight = e.target.value === '' ? '' : targetWeightFromUnit(e.target.value, e.target.dataset.unit); d.auto = false; }
      else d.reps = e.target.value === '' ? '' : Number(e.target.value);
      refreshSummary();
    }));
    host.querySelectorAll('.log-partials-input').forEach(inp => inp.addEventListener('input', e => {
      const tr = e.target.closest('tr');
      const st = draft.entries[Number(tr.dataset.i)].sets[Number(tr.dataset.j)];
      const max = ReferenceData.RULES.partialsAfterFailureMax;
      let v = e.target.value === '' ? '' : Utils.clamp(Math.round(Number(e.target.value)) || 0, 0, max);
      if (e.target.value !== '' && Number(e.target.value) > max) { e.target.value = max; Utils.toast(`Máximo ${max} parciales`, 'info'); }
      st.partials = v;
      refreshSummary();
    }));
    // carga sugerida de las bajadas a partir del peso de la serie principal
    draft.entries.forEach((entry, i) => entry.sets.forEach((st, j) => {
      if (st.type !== 'drop') return;
      const day = routine.days.find(d => d.id === draft.dayId);
      const rex = day && day.exercises.find(x => x.exerciseId === entry.exerciseId);
      syncDrops(host, st, i, j, exerciseUnit(rex, routine));
    }));

    host.querySelectorAll('.log-add-set').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.i);
      const ex = Exercises.get(draft.entries[i].exerciseId);
      const lastSide = draft.entries[i].sets.length ? sideOf(draft.entries[i].sets[draft.entries[i].sets.length - 1]) : 'ambos';
      // Para unilaterales, alternar de lado en la nueva serie es lo más común (izq, der, izq, der...)
      const nextSide = (ex?.unilateral && lastSide !== 'ambos') ? (lastSide === 'izq' ? 'der' : 'izq') : 'ambos';
      const prevSet = draft.entries[i].sets[draft.entries[i].sets.length - 1];
      const fresh = newLogSet({ weight: '', side: nextSide }, ex, draft.clientId, draft.date);
      // La nueva serie arranca con el mismo peso que la anterior (solo falta anotar las reps)
      if (prevSet && !ex?.measureByTime) {
        if (Exercises.isBodyweight(ex)) {
          if (prevSet.extra !== '' && prevSet.extra != null) setExtra(fresh, prevSet.extra);
        } else if (prevSet.weight !== '' && prevSet.weight != null) {
          fresh.weight = prevSet.weight;
        }
      }
      draft.entries[i].sets.push(fresh);
      repaint();
    }));

    host.querySelectorAll('.log-set-remove').forEach(btn => btn.addEventListener('click', () => {
      draft.entries[btn.dataset.i].sets.splice(btn.dataset.j, 1);
      repaint();
    }));

    host.querySelectorAll('.rt-input').forEach(inp => inp.addEventListener('input', e => {
      const tr = e.target.closest('tr');
      const i = Number(tr.dataset.i), j = tr.dataset.j, f = e.target.dataset.f;
      const st = draft.entries[i].sets[j];
      const val = e.target.value === '' ? '' : ((f === 'weight' || f === 'extra')
        ? targetWeightFromUnit(e.target.value, e.target.dataset.unit)
        : Number(e.target.value));
      if (f === 'extra') setExtra(st, val); else st[f] = val;
      if (f === 'weight' && st.type === 'drop') syncDrops(host, st, i, Number(tr.dataset.j), e.target.dataset.unit);
      refreshRmCells(host, routine, draft, i);
      refreshSummary();
    }));

    // El lado cambia a qué récord se compara cada serie, así que repinta completo
    host.querySelectorAll('.log-set-side').forEach(sel => sel.addEventListener('change', e => {
      const i = Number(e.target.dataset.i), j = Number(e.target.dataset.j);
      draft.entries[i].sets[j].side = e.target.value;
      repaint();
    }));

    // Rellena el objetivo medido y el peso con lo que hizo en la última sesión
    host.querySelectorAll('.log-copy-prev').forEach(btn => btn.addEventListener('click', () => {
      const entry = draft.entries[btn.dataset.i];
      const prior = priorSession(draft.clientId, entry.exerciseId, draft.date, draft.id);
      if (!prior) return;
      prior.sets.forEach((ps, j) => {
        const exMeta = Exercises.get(entry.exerciseId);
        const bwEx = Exercises.isBodyweight(exMeta);
        const timed = !!exMeta?.measureByTime;
        if (!entry.sets[j]) entry.sets[j] = newLogSet({ weight: '', side: sideOf(ps) }, exMeta, draft.clientId, draft.date);
        const cur = entry.sets[j];
        if (cur.subsets) { if (cur.weight === '') cur.weight = ps.weight; return; }   // cluster / rest-pause: solo la carga
        if (timed ? cur.time == null || cur.time === '' : cur.reps === '') {
          if (timed) cur.time = ps.time;
          else cur.reps = ps.reps;
          if (bwEx) { if (cur.extra === '' || cur.extra == null) setExtra(cur, Number(ps.extra ?? ps.weight) || 0); }
          else if (cur.weight === '') cur.weight = ps.weight;
          if (!cur.side || cur.side === 'ambos') cur.side = sideOf(ps);
        }
      });
      repaint();
    }));
  }

  /* ---------------- Historial de entrenamientos pasados ---------------- */

  function openHistory(routineId, onDone) {
    const routine = get(routineId);
    const client = State.getActiveClient();
    const host = document.createElement('div');

    const paint = () => {
      const logs = Storage.all('workoutLogs')
        .filter(l => l.clientId === client.id && l.routineId === routineId)
        .sort((a, b) => b.date.localeCompare(a.date));
      host.innerHTML = historyMarkup(routine, logs);
      wireHistory(host, routine, logs, paint, onDone);
    };

    UI.openModal({
      title: `📜 Historial: ${routine.name}`,
      bodyEl: host,
      wide: true,
      hideFooter: true,
      onOpen: paint
    });
  }

  function historyMarkup(routine, logs) {
    if (!logs.length) {
      return `<div class="empty-state"><span class="empty-icon">📜</span><h3>Sin entrenamientos registrados</h3><p>Aún no hay sesiones guardadas para esta rutina.</p></div>`;
    }
    return `<div class="history-list">${logs.map(l => sessionCard(routine, l)).join('')}</div>`;
  }

  function sessionCard(routine, log) {
    const day = routine.days.find(d => d.id === log.dayId);
    const allSets = log.entries.flatMap(e => e.sets);
    const volumeSets = log.entries.filter(e => !Exercises.get(e.exerciseId)?.measureByTime)
      .flatMap(e => e.sets);
    const vol = Utils.toUnit(Utils.totalVolume(volumeSets));
    const timedSeconds = log.entries.reduce((sum, e) => sum + (Exercises.get(e.exerciseId)?.measureByTime
      ? e.sets.reduce((total, set) => total + (Number(set.time) || 0), 0)
      : 0), 0);
    const eff = Utils.effectiveSets(allSets);
    const unit = Utils.unitLabel();
    return `
    <div class="history-session" data-id="${log.id}">
      <div class="history-session-top">
        <div class="history-session-date">
          <strong>${Utils.formatDate(log.date)}</strong>
          <span class="chip">${day ? Utils.escapeHtml(day.name) : 'Día eliminado'}</span>
        </div>
        <div class="text-muted history-session-stats">${vol} ${unit} vol. · ${eff} series efectivas${timedSeconds ? ` · ${timedSeconds} s por tiempo` : ''}${log.minutes ? ' · ' + log.minutes + ' min' : ''}</div>
        <div class="history-session-actions">
          <button type="button" class="btn-icon-sm hs-toggle" title="Ver detalle">👁️</button>
          <button type="button" class="btn-icon-sm hs-edit" title="Editar">✏️</button>
          <button type="button" class="btn-icon-sm hs-delete" title="Eliminar">🗑️</button>
        </div>
      </div>
      <div class="history-session-detail" style="display:none;">
        ${log.entries.map(e => {
          const meta = Exercises.get(e.exerciseId);
          const uni = !!meta?.unilateral;
          const bwEx = Exercises.isBodyweight(meta);
          const timed = !!meta?.measureByTime;
          const routineEx = day && day.exercises.find(x => x.exerciseId === e.exerciseId);
          const exerciseWeightUnit = exerciseUnit(routineEx, routine);
          const sideLabel = { izq: 'Izquierdo', der: 'Derecho', ambos: 'Ambos' };
          return `
          <div class="history-ex">
            <strong>${meta ? Utils.escapeHtml(meta.name) : '(ejercicio eliminado)'}${uni ? ' <span class="chip">🔁 Unilateral</span>' : ''}</strong>
            <table class="table-compact">
              <thead><tr><th>Serie</th>${uni ? '<th>Lado</th>' : ''}<th>${bwEx ? `Extra (${exerciseWeightUnit})` : `Peso (${exerciseWeightUnit})`}</th><th>${timed ? 'Tiempo (seg)' : 'Reps'}</th><th>Reserva (RIR)</th><th>Esfuerzo (RPE)</th>${timed ? '' : '<th>Máx. est. (1RM)</th>'}</tr></thead>
              <tbody>
                ${e.sets.map((s, i) => `<tr>
                  <td>${i + 1}${Methods.typeBadge(s.type)}</td>
                  ${uni ? `<td>${sideLabel[sideOf(s)]}</td>` : ''}
                  <td>${bwEx ? (Number(s.extra ?? s.weight) ? targetWeightToUnit(s.extra ?? s.weight, exerciseWeightUnit) : 'PC') : targetWeightToUnit(s.weight, exerciseWeightUnit)}</td><td>${timed ? `${s.time ?? ''} s` : `${s.reps}${Methods.extraText(s) ? ` <small class="text-muted">${Utils.escapeHtml(Methods.extraText(s))}</small>` : ''}`}</td>
                  <td>${s.rir === '' || s.rir == null ? '—' : s.rir}</td>
                  <td>${s.rpe === '' || s.rpe == null ? '—' : s.rpe}</td>
                  ${timed ? '' : `<td>${s.weight && s.reps ? targetWeightToUnit(Utils.estimate1RM(s.weight, rmReps(s)), exerciseWeightUnit) + ' ' + exerciseWeightUnit : '—'}</td>`}
                </tr>`).join('')}
              </tbody>
            </table>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  function wireHistory(host, routine, logs, paint, onDone) {
    host.querySelectorAll('.history-session').forEach(card => {
      const id = card.dataset.id;
      const log = logs.find(l => l.id === id);
      card.querySelector('.hs-toggle').addEventListener('click', () => {
        const detail = card.querySelector('.history-session-detail');
        detail.style.display = detail.style.display === 'none' ? '' : 'none';
      });
      card.querySelector('.hs-edit').addEventListener('click', () => {
        UI.closeModal();
        openLogger(routine.id, () => openHistory(routine.id, onDone), { dayId: log.dayId, date: log.date });
      });
      card.querySelector('.hs-delete').addEventListener('click', () => {
        UI.confirm('¿Eliminar esta sesión de entrenamiento? No se puede deshacer.', () => {
          Storage.remove('workoutLogs', id);
          Utils.toast('Sesión eliminada', 'info');
          paint();
        });
      });
    });
  }

  return { all, get, logsOf, normalizeTargetSets, restFor, autoRest, rmReps, supersetLabels, renderPage, openBuilder, openLogger, openHistory,
           priorSession, bestBefore, prSetIndex, overloadHint, sideOf, bestSetEver };
})();
