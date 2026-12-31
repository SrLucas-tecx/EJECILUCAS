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

  const SASHA_ASSETS = {
    male: 'assets/imagenes/male-body.svg',
    female: 'assets/imagenes/female-body.svg'
  };

  function loadSashaAsset(gender) {
    if (window.SashaBodyAssets && window.SashaBodyAssets[gender]) {
      return Promise.resolve(window.SashaBodyAssets[gender]);
    }
    return fetch(SASHA_ASSETS[gender]).then(response => {
      if (!response.ok) throw new Error(`No se pudo cargar el mapa: ${response.status}`);
      return response.text();
    });
  }

  const SASHA_TO_EJERCILUCAS = {
    'lower-chest': 'pecho',
    'upper-chest': 'pecho',
    'triceps': 'triceps',
    'side-delts': 'hombro-frontal',
    'rear-delts': 'hombro-posterior',
    'front-delts': 'hombro-frontal',
    'biceps': 'biceps',
    'lats': 'espalda',
    'forearms': 'antebrazo',
    'abs': 'abdomen',
    'obliques': 'oblicuos',
    'hamstrings': 'isquiotibiales',
    'quads': 'cuadriceps',
    'glutes': 'gluteos',
    'traps': 'trapecio',
    'calves': 'pantorrillas',
    'lower-back': 'espalda-baja'
  };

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
      canvas.style.aspectRatio = '365 / 614';
      canvas.innerHTML = '<div class="mm-loading"><span></span><small>Cargando mapa anatómico</small></div>';

      loadSashaAsset(gender)
        .then(svgText => {
          const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
          const svg = parsed.documentElement;
          if (svg.nodeName.toLowerCase() !== 'svg') throw new Error('Activo anatómico inválido');

          svg.setAttribute('class', 'mm-svg mm-sasha-svg');
          svg.removeAttribute('role');
          svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          svg.setAttribute('aria-label', `Silueta ${gender === 'male' ? 'masculina' : 'femenina'} ${view === 'front' ? 'frontal' : 'posterior'}`);

          const nestedViews = Array.from(svg.querySelectorAll(':scope > svg'));
          nestedViews.forEach((nested, index) => {
            const isFront = index === 0 || nested.getAttribute('x') === '0';
            nested.style.display = (view === 'front' ? isFront : !isFront) ? '' : 'none';
          });
          svg.setAttribute('viewBox', view === 'front' ? '0 -14 365 628' : '395 -14 365 628');

          svg.querySelectorAll('[data-muscle]').forEach(path => {
            const ejId = SASHA_TO_EJERCILUCAS[path.dataset.muscle];
            if (!ejId) {
              path.style.display = 'none';
              return;
            }
            path.dataset.ejMuscle = ejId;
            path.setAttribute('role', 'button');
            path.setAttribute('tabindex', '0');
            path.setAttribute('aria-label', muscleLabel(ejId));

            const toggle = () => {
              if (!multi) selected.length = 0;
              const i = selected.indexOf(ejId);
              if (i >= 0) selected.splice(i, 1); else selected.push(ejId);
              paintZones();
              onToggle(ejId, selected.slice());
            };
            path.addEventListener('click', toggle);
            path.addEventListener('keydown', event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggle();
              }
            });
          });

          canvas.innerHTML = '';
          canvas.appendChild(document.importNode(svg, true));
          paintZones();
        })
        .catch(() => {
          canvas.innerHTML = '<div class="mm-loading mm-load-error"><small>No se pudo cargar el mapa anatómico</small></div>';
        });
    }

    function paintZones() {
      canvas.querySelectorAll('.mm-zone').forEach(z => {
        z.classList.toggle('is-selected', selected.includes(z.dataset.muscle));
      });
      canvas.querySelectorAll('[data-ej-muscle]').forEach(path => {
        path.classList.toggle('is-selected', selected.includes(path.dataset.ejMuscle));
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

  function renderActivity(container, options = {}) {
    const gender = options.gender || 'male';
    const activations = options.activations || {};
    const onSelect = options.onSelect || (() => {});
    let selected = options.selected || null;

    container.innerHTML = '<div class="mm-loading"><span></span><small>Cargando mapa anatómico</small></div>';

    loadSashaAsset(gender)
      .then(svgText => {
        const parsed = new DOMParser().parseFromString(svgText, 'image/svg+xml');
        const svg = parsed.documentElement;
        if (svg.nodeName.toLowerCase() !== 'svg') throw new Error('Activo anatómico inválido');

        svg.setAttribute('class', 'mm-svg mm-sasha-svg mm-activity-svg');
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.setAttribute('aria-label', 'Mapa muscular de actividad');

        svg.querySelectorAll('[data-muscle]').forEach(path => {
          const ejId = SASHA_TO_EJERCILUCAS[path.dataset.muscle];
          if (!ejId) {
            path.style.display = 'none';
            return;
          }
          path.dataset.ejMuscle = ejId;
          path.setAttribute('role', 'button');
          path.setAttribute('tabindex', '0');
          path.setAttribute('aria-label', muscleLabel(ejId));

          const level = Math.min(3, Math.max(0, Number(activations[ejId]) || 0));
          path.classList.toggle('is-activity', level > 0);
          path.classList.toggle('is-selected', selected === ejId);
          path.dataset.activityLevel = String(level);

          const toggle = () => {
            selected = ejId;
            svg.querySelectorAll('[data-ej-muscle]').forEach(p => p.classList.toggle('is-selected', p.dataset.ejMuscle === ejId));
            onSelect(ejId);
          };
          path.addEventListener('click', toggle);
          path.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggle();
            }
          });
        });

        container.innerHTML = '';
        container.appendChild(document.importNode(svg, true));
      })
      .catch(() => {
        container.innerHTML = '<div class="mm-loading mm-load-error"><small>No se pudo cargar el mapa anatómico</small></div>';
      });
  }

  function toEjercilucasId(sashaId) {
    return SASHA_TO_EJERCILUCAS[sashaId] || null;
  }

  return {
    MUSCLES, SIZES, get MUSCLE_GROUPS() { return groups(); },
    muscleLabel, groups, groupList, allMuscles, sizeOf, isLarge, isVisible, usage,
    addMuscle, updateMuscle, removeMuscle, restoreMuscle, replaceInExercises,
    addGroup, renameGroup, removeGroup, migrate,
    render, renderActivity, renderFieldPicker, toEjercilucasId
  };
})();
