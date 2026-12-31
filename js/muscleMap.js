/* ==========================================================================
   MUSCLE MAP — silueta corporal REAL (imagen + overlay SVG clicable)
   hombre / mujer, frontal / posterior.

   Nota técnica importante: las zonas clicables están escritas aquí mismo
   como datos de JavaScript (no en un .json aparte cargado con fetch).
   Esto es a propósito: al abrir index.html directo desde el disco
   (file://), los navegadores BLOQUEAN fetch() a archivos locales por
   seguridad (CORS), así que un mapa que dependa de fetch('musculos.json')
   se queda sin datos y ningún músculo responde al clic. Al incrustar los
   datos en el propio archivo .js evitamos ese problema por completo.
   ========================================================================== */

const MuscleMap = (() => {

  const MUSCLES = {
    'hombro-frontal':  { label: 'Hombro (frontal)', view: 'front' },
    'hombro-lateral':  { label: 'Hombro (lateral)', view: 'front' },
    'pecho':           { label: 'Pecho', view: 'front' },
    'biceps':          { label: 'Bíceps', view: 'front' },
    'antebrazo':       { label: 'Antebrazo', view: 'front' },
    'abdomen':         { label: 'Abdomen', view: 'front' },
    'oblicuos':        { label: 'Oblicuos', view: 'front' },
    'cuadriceps':      { label: 'Cuádriceps', view: 'front' },
    'trapecio':        { label: 'Trapecio', view: 'back' },
    'hombro-posterior':{ label: 'Hombro (posterior)', view: 'back' },
    'espalda':         { label: 'Espalda / dorsales', view: 'back' },
    'triceps':         { label: 'Tríceps', view: 'back' },
    'espalda-baja':    { label: 'Espalda baja', view: 'back' },
    'gluteos':         { label: 'Glúteos', view: 'back' },
    'isquiotibiales':  { label: 'Isquiotibiales', view: 'back' },
    'pantorrillas':    { label: 'Pantorrillas', view: 'back' },
    // M0: músculos que la guía de entrenamiento incluye. Sin zona en la silueta ilustrativa (ver docs/DECISIONES.md).
    'cuello':          { label: 'Cuello', view: 'front' },
    'aductores':       { label: 'Aductores', view: 'front' },
    'tibial-anterior': { label: 'Tibial anterior', view: 'front' }
  };

  /* ---------------- Músculos y secciones editables ----------------
     Los músculos de fábrica (MUSCLES) no se borran: se ocultan, renombran o se mueven de sección.
     Lo que cambia el usuario vive en settings.bodyConfig (así viaja en los respaldos de "Ajustes"). */

  const BASE_GROUPS = [
    { id: 'brazo-hombro', label: '💪 Brazo y hombro', muscles: ['hombro-frontal', 'hombro-lateral', 'hombro-posterior', 'biceps', 'triceps', 'antebrazo'] },
    { id: 'torso', label: '🫀 Torso', muscles: ['pecho', 'espalda', 'trapecio', 'cuello', 'abdomen', 'oblicuos', 'espalda-baja'] },
    { id: 'pierna', label: '🦵 Pierna', muscles: ['cuadriceps', 'isquiotibiales', 'gluteos', 'aductores', 'pantorrillas', 'tibial-anterior'] }
  ];
  const BASE_ORDER = BASE_GROUPS.flatMap(g => g.muscles);
  const BASE_LARGE = ['pecho', 'espalda', 'cuadriceps', 'gluteos', 'isquiotibiales', 'aductores'];
  const SIZES = { grande: 'Grande', pequeno: 'Pequeño' };

  const emptyCfg = () => ({ customMuscles: [], hiddenMuscles: [], labels: {}, groupOverrides: {}, sizes: {}, customGroups: [], groupLabels: {} });
  const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const norm = s => String(s || '').trim().toLowerCase();
  const baseGroupOf = id => (BASE_GROUPS.find(g => g.muscles.includes(id)) || {}).id || null;

  // Lee la configuración (sin crearla). Con create=true la crea en settings para poder modificarla.
  function cfg(create) {
    let settings = null;
    try { settings = Storage.get().settings; } catch (e) { /* la base todavía no carga */ }
    if (!settings) return emptyCfg();
    let c = settings.bodyConfig;
    if (!isPlain(c)) { if (!create) return emptyCfg(); c = settings.bodyConfig = emptyCfg(); }
    const base = emptyCfg();
    Object.keys(base).forEach(k => {
      if (Array.isArray(base[k]) ? !Array.isArray(c[k]) : !isPlain(c[k])) c[k] = base[k];
    });
    return c;
  }
  const persist = () => { try { Storage.save(); } catch (e) { /* sin base */ } };

  function groupList() {
    const c = cfg();
    return BASE_GROUPS.map(g => ({ id: g.id, label: c.groupLabels[g.id] || g.label, builtin: true }))
      .concat(c.customGroups.filter(g => g && g.id).map(g => ({ id: g.id, label: g.label, builtin: false })));
  }

  // Todos los músculos con su estado: { id, label, group, size, builtin, hidden }
  function allMuscles() {
    const c = cfg();
    const hidden = new Set(c.hiddenMuscles);
    const gids = new Set(groupList().map(g => g.id));
    const fix = (g, id) => (gids.has(g) ? g : (baseGroupOf(id) || 'torso'));
    const base = BASE_ORDER.concat(Object.keys(MUSCLES).filter(id => !BASE_ORDER.includes(id))).map(id => ({
      id, builtin: true, hidden: hidden.has(id),
      label: c.labels[id] || (MUSCLES[id] && MUSCLES[id].label) || id,
      group: fix(c.groupOverrides[id] || baseGroupOf(id), id),
      size: c.sizes[id] || (BASE_LARGE.includes(id) ? 'grande' : 'pequeno')
    }));
    const custom = c.customMuscles.filter(m => m && m.id).map(m => ({
      id: m.id, builtin: false, hidden: false, label: m.label,
      group: fix(m.group, m.id), size: m.size === 'grande' ? 'grande' : 'pequeno'
    }));
    return base.concat(custom);
  }

  // Secciones del cuerpo con sus músculos (solo visibles, salvo includeHidden)
  function groups(opts = {}) {
    const ms = allMuscles().filter(m => opts.includeHidden || !m.hidden);
    return groupList().map(g => ({ ...g, muscles: ms.filter(m => m.group === g.id).map(m => m.id) }));
  }

  function muscleLabel(id) {
    const c = cfg();
    if (c.labels[id]) return c.labels[id];
    const custom = c.customMuscles.find(m => m && m.id === id);
    if (custom) return custom.label;
    return (MUSCLES[id] && MUSCLES[id].label) || id;
  }
  function sizeOf(id) { const m = allMuscles().find(x => x.id === id); return m ? m.size : (BASE_LARGE.includes(id) ? 'grande' : 'pequeno'); }
  function isLarge(id) { return sizeOf(id) === 'grande'; }
  function isVisible(id) { return allMuscles().some(m => m.id === id && !m.hidden); }

  // Cuántos ejercicios usan el músculo (principal o secundario) y cuántos se quedarían sin músculo principal
  function usage(id) {
    const list = (Storage.all('exercises') || []);
    const using = list.filter(ex => (ex.muscles || []).includes(id) || (ex.secondary || []).includes(id));
    return { total: using.length, soleOnly: using.filter(ex => ex.muscles.length === 1 && ex.muscles[0] === id).length };
  }

  const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'musculo';

  function checkMuscle(label, group, size, exceptId) {
    if (!label) throw new Error('Escribe el nombre del músculo');
    const twin = allMuscles().find(m => m.id !== exceptId && norm(m.label) === norm(label));
    if (twin) throw new Error(twin.hidden ? `"${twin.label}" ya existe pero está oculto: restáuralo desde la lista de ocultos` : `Ya existe un músculo llamado "${twin.label}"`);
    if (!groupList().some(g => g.id === group)) throw new Error('Elige una sección del cuerpo');
    if (!SIZES[size]) throw new Error('Elige el tamaño del músculo');
  }

  function addMuscle({ label, group, size }) {
    label = String(label || '').trim();
    checkMuscle(label, group, size);
    const c = cfg(true);
    const id = `m-${slug(label)}-${Math.random().toString(36).slice(2, 5)}`;
    c.customMuscles.push({ id, label, group, size });
    persist();
    return id;
  }

  function updateMuscle(id, { label, group, size }) {
    label = String(label || '').trim();
    checkMuscle(label, group, size, id);
    const c = cfg(true);
    const custom = c.customMuscles.find(m => m.id === id);
    if (custom) { Object.assign(custom, { label, group, size }); persist(); return; }
    // Músculo de fábrica: se guardan solo las diferencias con el original
    const setOrDrop = (map, val, original) => { if (val === original) delete map[id]; else map[id] = val; };
    setOrDrop(c.labels, label, MUSCLES[id] && MUSCLES[id].label);
    setOrDrop(c.groupOverrides, group, baseGroupOf(id));
    setOrDrop(c.sizes, size, BASE_LARGE.includes(id) ? 'grande' : 'pequeno');
    persist();
  }

  // De fábrica: se oculta. Propio: se elimina.
  function removeMuscle(id) {
    const c = cfg(true);
    if (MUSCLES[id]) { if (!c.hiddenMuscles.includes(id)) c.hiddenMuscles.push(id); }
    else c.customMuscles = c.customMuscles.filter(m => m.id !== id);
    persist();
  }
  function restoreMuscle(id) {
    const c = cfg(true);
    c.hiddenMuscles = c.hiddenMuscles.filter(x => x !== id);
    persist();
  }

  // Cambia (o quita, con to=null) un músculo en todos los ejercicios que lo usan
  function replaceInExercises(from, to) {
    let touched = 0;
    (Storage.all('exercises') || []).forEach(ex => {
      if (!(ex.muscles || []).includes(from) && !(ex.secondary || []).includes(from)) return;
      const swap = arr => arr.reduce((out, m) => { const v = m === from ? to : m; if (v && !out.includes(v)) out.push(v); return out; }, []);
      ex.muscles = swap(ex.muscles || []);
      ex.secondary = swap(ex.secondary || []).filter(m => !ex.muscles.includes(m));
      ex.updatedAt = new Date().toISOString();
      touched++;
    });
    persist();
    return touched;
  }

  // Quien ya había creado a mano "Cuello", "Aductores" o "Tibial anterior" pasa a usar el músculo de fábrica:
  // se reasignan sus ejercicios y se conservan la sección y el tamaño que había elegido.
  function migrate() {
    const c = cfg();
    if (!c.customMuscles.length) return false;
    const byLabel = new Map(Object.keys(MUSCLES).map(id => [norm(MUSCLES[id].label), id]));
    let changed = false;
    c.customMuscles.slice().forEach(m => {
      const id = m && byLabel.get(norm(m.label));
      if (!id) return;
      replaceInExercises(m.id, id);
      const cc = cfg(true);
      cc.customMuscles = cc.customMuscles.filter(x => x.id !== m.id);
      if (groupList().some(g => g.id === m.group) && m.group !== baseGroupOf(id)) cc.groupOverrides[id] = m.group;
      if (SIZES[m.size] && m.size !== (BASE_LARGE.includes(id) ? 'grande' : 'pequeno')) cc.sizes[id] = m.size;
      changed = true;
    });
    if (changed) persist();
    return changed;
  }

  function checkGroupName(label, exceptId) {
    if (!label) throw new Error('Escribe el nombre de la sección');
    const twin = groupList().find(g => g.id !== exceptId && norm(g.label) === norm(label));
    if (twin) throw new Error(`Ya existe una sección llamada "${twin.label}"`);
  }
  function addGroup(label) {
    label = String(label || '').trim();
    checkGroupName(label);
    const c = cfg(true);
    const id = `g-${slug(label)}-${Math.random().toString(36).slice(2, 5)}`;
    c.customGroups.push({ id, label });
    persist();
    return id;
  }
  function renameGroup(id, label) {
    label = String(label || '').trim();
    checkGroupName(label, id);
    const c = cfg(true);
    const custom = c.customGroups.find(g => g.id === id);
    if (custom) custom.label = label; else c.groupLabels[id] = label;
    persist();
  }
  // Solo las secciones propias, y solo si no tienen músculos (ni ocultos)
  function removeGroup(id) {
    const g = groups({ includeHidden: true }).find(x => x.id === id);
    if (!g || g.builtin) throw new Error('Las secciones de fábrica no se pueden eliminar');
    if (g.muscles.length) throw new Error('Mueve primero sus músculos a otra sección');
    const c = cfg(true);
    c.customGroups = c.customGroups.filter(x => x.id !== id);
    persist();
  }

  /**
   * Selector de músculos por CAMPO (agrupado Brazo/Torso/Pierna), sin mapa.
   * Mismo tipo de opciones que render(): { selected, onToggle(id, sel), multi }
   */
  function renderFieldPicker(container, options = {}) {
    const { selected = [], onToggle = () => {}, multi = true } = options;

    function paint() {
      container.innerHTML = `
        <div class="mf-picker">
          ${groups().filter(g => g.muscles.length).map(g => `
            <div class="mf-group">
              <div class="mf-group-label">${Utils.escapeHtml(g.label)}</div>
              <div class="mf-group-items">
                ${g.muscles.map(id => `<button type="button" class="mf-chip ${selected.includes(id) ? 'active' : ''}" data-m="${id}">${Utils.escapeHtml(muscleLabel(id))}</button>`).join('')}
              </div>
            </div>`).join('')}
        </div>`;
      container.querySelectorAll('.mf-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.m;
          if (!multi) selected.length = 0;
          const i = selected.indexOf(id);
          if (i >= 0) selected.splice(i, 1); else selected.push(id);
          paint();
          onToggle(id, selected.slice());
        });
      });
    }

    paint();
    return { getSelected: () => selected.slice() };
  }

  // Imagen de fondo + tamaño natural (viewBox) + zonas clicables por género/vista.
  // Las imágenes de referencia se guardan en assets/imagenes.
  // Nota: las zonas son deliberadamente generosas (con margen extra) — el mapa es
  // para EJEMPLIFICAR qué músculo se trabaja, no un diagrama médico de precisión,
  // así que se prioriza que sea fácil de tocar sobre que el borde calce exacto.
  const ASSETS = {
    male: {
      front: {
        src: 'assets/imagenes/Frente_H.png', w: 501, h: 900,
        zones: [
          ['hombro-frontal', 'ellipse', { cx: 138, cy: 146, rx: 46, ry: 42 }],
          ['hombro-frontal', 'ellipse', { cx: 363, cy: 146, rx: 46, ry: 42 }],
          ['pecho', 'rect', { x: 147, y: 108, w: 207, h: 108, rx: 29 }],
          ['biceps', 'rect', { x: 40, y: 149, w: 104, h: 166, rx: 25 }],
          ['biceps', 'rect', { x: 358, y: 149, w: 104, h: 166, rx: 25 }],
          ['antebrazo', 'rect', { x: 3, y: 292, w: 106, h: 136, rx: 21 }],
          ['antebrazo', 'rect', { x: 392, y: 292, w: 106, h: 136, rx: 21 }],
          ['abdomen', 'rect', { x: 184, y: 198, w: 134, h: 149, rx: 19 }],
          ['oblicuos', 'rect', { x: 154, y: 198, w: 49, h: 149, rx: 15 }],
          ['oblicuos', 'rect', { x: 299, y: 198, w: 49, h: 149, rx: 15 }],
          ['cuadriceps', 'rect', { x: 164, y: 350, w: 94, h: 220, rx: 23 }],
          ['cuadriceps', 'rect', { x: 242, y: 350, w: 94, h: 220, rx: 23 }]
        ]
      },
      back: {
        src: 'assets/imagenes/Espalada_H.png', w: 478, h: 899,
        zones: [
          ['trapecio', 'rect', { x: 165, y: 75, w: 148, h: 90, rx: 22 }],
          ['hombro-posterior', 'ellipse', { cx: 134, cy: 146, rx: 44, ry: 42 }],
          ['hombro-posterior', 'ellipse', { cx: 344, cy: 146, rx: 44, ry: 42 }],
          ['espalda', 'rect', { x: 147, y: 141, w: 184, h: 203, rx: 25 }],
          ['triceps', 'rect', { x: 42, y: 149, w: 98, h: 166, rx: 24 }],
          ['triceps', 'rect', { x: 338, y: 149, w: 98, h: 166, rx: 24 }],
          ['espalda-baja', 'rect', { x: 167, y: 324, w: 145, h: 80, rx: 18 }],
          ['gluteos', 'rect', { x: 154, y: 390, w: 170, h: 85, rx: 25 }],
          ['isquiotibiales', 'rect', { x: 159, y: 455, w: 90, h: 161, rx: 20 }],
          ['isquiotibiales', 'rect', { x: 229, y: 455, w: 90, h: 161, rx: 20 }],
          ['pantorrillas', 'rect', { x: 164, y: 644, w: 79, h: 171, rx: 18 }],
          ['pantorrillas', 'rect', { x: 235, y: 644, w: 79, h: 171, rx: 18 }]
        ]
      }
    },
    female: {
      front: {
        src: 'assets/imagenes/Frente_M.png', w: 300, h: 900,
        zones: [
          ['hombro-frontal', 'ellipse', { cx: 80, cy: 172, rx: 32, ry: 31 }],
          ['hombro-frontal', 'ellipse', { cx: 216, cy: 172, rx: 32, ry: 31 }],
          ['pecho', 'rect', { x: 85, y: 142, w: 130, h: 92, rx: 20 }],
          ['biceps', 'rect', { x: 23, y: 167, w: 72, h: 147, rx: 18 }],
          ['biceps', 'rect', { x: 203, y: 167, w: 72, h: 147, rx: 18 }],
          ['antebrazo', 'rect', { x: 3, y: 294, w: 68, h: 114, rx: 16 }],
          ['antebrazo', 'rect', { x: 228, y: 294, w: 68, h: 114, rx: 16 }],
          ['abdomen', 'rect', { x: 100, y: 215, w: 100, h: 130, rx: 16 }],
          ['oblicuos', 'rect', { x: 82, y: 215, w: 38, h: 130, rx: 12 }],
          ['oblicuos', 'rect', { x: 180, y: 215, w: 38, h: 130, rx: 12 }],
          ['cuadriceps', 'rect', { x: 88, y: 356, w: 70, h: 185, rx: 18 }],
          ['cuadriceps', 'rect', { x: 142, y: 356, w: 70, h: 185, rx: 18 }]
        ]
      },
      back: {
        src: 'assets/imagenes/Espalda_M.png', w: 305, h: 900,
        zones: [
          ['trapecio', 'rect', { x: 91, y: 100, w: 126, h: 68, rx: 18 }],
          ['hombro-posterior', 'ellipse', { cx: 81, cy: 174, rx: 32, ry: 31 }],
          ['hombro-posterior', 'ellipse', { cx: 222, cy: 174, rx: 32, ry: 31 }],
          ['espalda', 'rect', { x: 84, y: 148, w: 139, h: 176, rx: 20 }],
          ['triceps', 'rect', { x: 25, y: 169, w: 73, h: 149, rx: 18 }],
          ['triceps', 'rect', { x: 208, y: 169, w: 73, h: 149, rx: 18 }],
          ['espalda-baja', 'rect', { x: 99, y: 304, w: 109, h: 77, rx: 16 }],
          ['gluteos', 'rect', { x: 85, y: 359, w: 137, h: 85, rx: 22 }],
          ['isquiotibiales', 'rect', { x: 91, y: 424, w: 68, h: 176, rx: 18 }],
          ['isquiotibiales', 'rect', { x: 146, y: 424, w: 68, h: 176, rx: 18 }],
          ['pantorrillas', 'rect', { x: 95, y: 643, w: 62, h: 157, rx: 16 }],
          ['pantorrillas', 'rect', { x: 150, y: 643, w: 62, h: 157, rx: 16 }]
        ]
      }
    }
  };

  function zoneMarkup([id, shape, attrs]) {
    const attrStr = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ');
    const tag = shape === 'ellipse' ? 'ellipse' : 'rect';
    return `<g class="mm-zone" data-muscle="${id}"><${tag} ${attrStr}/><title>${muscleLabel(id)}</title></g>`;
  }

  /**
   * Renderiza el mapa muscular dentro de `container`.
   * options: { selected, onToggle(id, sel), multi, gender ('male'|'female'),
   *            closable, onClose }
   */
  function render(container, options = {}) {
    const { selected = [], onToggle = () => {}, multi = true, closable = false, onClose = () => {} } = options;
    let view = 'front';
    let gender = options.gender || 'male';

    container.innerHTML = `
      <div class="mm-wrap">
        <div class="mm-toolbar">
          <div class="mm-toggle" id="mm-view-toggle">
            <button type="button" class="mm-view-btn active" data-v="front">Frontal</button>
            <button type="button" class="mm-view-btn" data-v="back">Posterior</button>
          </div>
          <div class="mm-toggle" id="mm-gender-toggle">
            <button type="button" class="mm-view-btn ${gender === 'male' ? 'active' : ''}" data-g="male">♂ Hombre</button>
            <button type="button" class="mm-view-btn ${gender === 'female' ? 'active' : ''}" data-g="female">♀ Mujer</button>
          </div>
          ${closable ? `<button type="button" class="mm-close-btn" id="mm-close-btn" title="Cerrar mapa muscular">✕</button>` : ''}
        </div>
        <div class="mm-canvas" id="mm-canvas"></div>
        <div class="mm-legend" id="mm-legend"></div>
      </div>`;

    const canvas = container.querySelector('#mm-canvas');

    function paintCanvas() {
      const data = ASSETS[gender][view];
      canvas.style.aspectRatio = `${data.w} / ${data.h}`;
      canvas.innerHTML = `
        <img src="${data.src}" class="mm-img" alt="Silueta ${gender === 'male' ? 'masculina' : 'femenina'} ${view === 'front' ? 'frontal' : 'posterior'}">
        <svg class="mm-svg" viewBox="0 0 ${data.w} ${data.h}" preserveAspectRatio="xMidYMid meet">
          ${data.zones.map(zoneMarkup).join('')}
        </svg>`;
      canvas.querySelectorAll('.mm-zone').forEach(z => {
        z.addEventListener('click', () => {
          const id = z.dataset.muscle;
          if (!multi) selected.length = 0;
          const i = selected.indexOf(id);
          if (i >= 0) selected.splice(i, 1); else selected.push(id);
          paintZones();
          onToggle(id, selected.slice());
        });
      });
      paintZones();
    }

    function paintZones() {
      canvas.querySelectorAll('.mm-zone').forEach(z => {
        z.classList.toggle('is-selected', selected.includes(z.dataset.muscle));
      });
      const legend = container.querySelector('#mm-legend');
      legend.innerHTML = selected.length
        ? selected.map(id => `<span class="chip chip-accent">${Utils.escapeHtml(muscleLabel(id))}</span>`).join('')
        : '<span class="text-muted" style="font-size:var(--fs-xs)">Toca un músculo en la silueta para seleccionarlo</span>';
    }

    container.querySelectorAll('.mm-view-btn[data-v]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.mm-view-btn[data-v]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        view = btn.dataset.v;
        paintCanvas();
      });
    });
    container.querySelectorAll('.mm-view-btn[data-g]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.mm-view-btn[data-g]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        gender = btn.dataset.g;
        paintCanvas();
      });
    });
    if (closable) {
      container.querySelector('#mm-close-btn').addEventListener('click', () => onClose());
    }

    paintCanvas();
    return { getSelected: () => selected.slice() };
  }

  return {
    MUSCLES, SIZES, get MUSCLE_GROUPS() { return groups(); },
    muscleLabel, groups, groupList, allMuscles, sizeOf, isLarge, isVisible, usage,
    addMuscle, updateMuscle, removeMuscle, restoreMuscle, replaceInExercises,
    addGroup, renameGroup, removeGroup, migrate,
    render, renderFieldPicker
  };
})();
