/* ==========================================================================
   METHODS — catálogo de métodos de entrenamiento
   Un método decide cómo se arman las series de un ejercicio (cuántas, con
   cuántas repeticiones y con qué reserva) a partir del objetivo del cliente.
   Los valores numéricos viven en referenceData.js; aquí solo está la lógica.

   Método → makeSets() devuelve { targetSets, restSeconds, applied }:
     targetSets  series objetivo (con `type` 'top' / 'backoff' cuando aplica)
     restSeconds descanso sugerido por el método (o null)
     applied     true si el método realmente cambió las series de ese ejercicio
   ========================================================================== */

const Methods = (() => {

  // Músculos que toleran bien rangos altos de repeticiones (deltoide lateral y pantorrillas)
  const WIDE_RANGE = ['hombro-lateral', 'pantorrillas'];

  /* ---------------- Intensidad del día (ondulante diaria) ---------------- */

  const INTENSITY = {
    hipertrofia: { label: 'Hipertrofia', desc: 'Cargas moderadas a altas, 6-15 repeticiones, cerca del fallo técnico.' },
    fuerza:      { label: 'Fuerza', desc: 'Cargas pesadas (80 % del 1RM o más), 3-6 repeticiones y descansos largos.' },
    potencia:    { label: 'Potencia', desc: 'Cargas moderadas (30-70 % del 1RM) movidas a la máxima velocidad, sin llegar al fallo.' }
  };

  // Etiquetas de tipo de serie
  const TYPE = {
    top:          { label: 'Top', title: 'Serie pesada principal' },
    backoff:      { label: 'Back-off', title: 'Serie con menos carga después del top set' },
    cluster:      { label: 'Cluster', title: 'Subseries con micro-descanso y la misma carga' },
    'rest-pause': { label: 'Rest-pause', title: 'Serie al fallo y mini-series tras una pausa corta' },
    drop:         { label: 'Drop', title: 'Serie seguida de bajadas de carga sin descanso' },
    partial:      { label: 'Parcial', title: 'Serie al fallo seguida de repeticiones parciales' }
  };
  const TYPE_SHORT = { top: 'Top', backoff: 'B-off', cluster: 'Clus', 'rest-pause': 'RP', drop: 'Drop', partial: 'Parc' };

  /* ---------------- Intensificadores (dentro de la serie) ----------------
     Cluster y rest-pause: subseries con micro-descanso; cuentan como UNA serie.
     Drop: serie principal + bajadas (máx. 2 por ejercicio); las bajadas no suman series.
     Parcial: serie + repeticiones parciales tras el fallo (3 a 8); cuenta como una serie. */

  const INTENSIFIERS = ['cluster', 'rest-pause', 'drop', 'partial'];
  const isIntensifier = type => INTENSIFIERS.includes(type);
  const sum = arr => arr.reduce((n, x) => n + (Number(x) || 0), 0);

  function intensifierDefaults(type) {
    const rest = ReferenceData.RULES.intraRestDefault;
    if (type === 'cluster') return { subsets: [4, 4, 4], intraRestSec: rest };
    if (type === 'rest-pause') return { subsets: [8, 3, 2], intraRestSec: rest };
    if (type === 'drop') return { drops: 1, dropPct: 20 };
    if (type === 'partial') return { partials: 5 };
    return {};
  }

  // Cambia el tipo de una serie objetivo y deja solo los campos que ese tipo usa.
  // othersDrops: bajadas que ya tienen las demás series del ejercicio (para respetar el tope).
  function applyType(set, type, othersDrops = 0) {
    ['subsets', 'intraRestSec', 'drops', 'dropPct', 'partials'].forEach(k => { delete set[k]; });
    if (!type || type === 'normal') { delete set.type; return true; }
    const d = intensifierDefaults(type);
    if (type === 'drop') {
      const room = ReferenceData.RULES.maxDropsPerExercise - othersDrops;
      if (room < 1) return false;                // ya no caben más bajadas en este ejercicio
      d.drops = Math.min(d.drops, room);
    }
    set.type = type;
    Object.assign(set, d);
    if (set.subsets) set.reps = String(sum(set.subsets));   // las reps meta son el total de las subseries
    return true;
  }

  // "6+2+2+2" → [6,2,2,2]; null si no es válido (de 2 a 8 subseries)
  function parseSubsets(text) {
    const t = String(text || '').trim();
    if (!/^\d+(\s*\+\s*\d+)+$/.test(t)) return null;
    const arr = t.split('+').map(x => Number(x.trim()));
    return arr.length >= 2 && arr.length <= 8 && arr.every(n => n >= 1 && n <= 99) ? arr : null;
  }

  // Resumen en texto de una serie con intensificador (para historial, PDF y avisos)
  function extraText(s) {
    const bits = [];
    if (Array.isArray(s.subsets) && s.subsets.length) bits.push(s.subsets.map(x => (x && typeof x === 'object' ? (x.reps === '' ? '·' : x.reps) : x)).join('+'));
    if (Array.isArray(s.drops) && typeof s.drops[0] === 'object') {
      const done = s.drops.filter(d => d.reps !== '' && d.reps != null);
      if (done.length) bits.push(`${done.length} bajada${done.length === 1 ? '' : 's'}`);
    }
    if (s.type === 'partial' && Number(s.partials) > 0) bits.push(`${s.partials} parciales`);
    return bits.join(' · ');
  }
  const typeBadge = type => (TYPE[type] ? `<span class="chip chip-type" title="${TYPE[type].title}">${TYPE[type].label}</span>` : '');

  // Los primeros días de la semana son de fuerza y el resto de hipertrofia; en rendimiento deportivo el último es de potencia.
  function dayIntensity(i, n, goal) {
    if (n < 2) return 'hipertrofia';
    if (i < Math.floor(n / 2)) return 'fuerza';
    if (goal === 'Rendimiento deportivo' && n >= 3 && i === n - 1) return 'potencia';
    return 'hipertrofia';
  }

  /* ---------------- Constructores de series ---------------- */

  const rules = goal => ReferenceData.GOAL_RULES[goal] || ReferenceData.GOAL_RULES.default;
  // Reserva por serie: las primeras con `a` y las últimas `lastN` con `b`
  const rirPattern = (n, a, b, lastN) => Array.from({ length: n }, (_, i) => (i >= n - Math.min(lastN, n) ? b : a));
  const mk = (reps, rir, extra) => ({ reps, weight: '', rir, side: 'ambos', ...(extra || {}) });

  // Series tradicionales: repeticiones y reserva fijas según el objetivo y el tipo de ejercicio
  function traditional(ctx) {
    const comp = ctx.mech === 'compuesto';
    const r = rules(ctx.goal)[comp ? 'compuesto' : 'aislamiento'];
    const reps = comp ? r.reps : (WIDE_RANGE.includes(ctx.muscle) && r.repsWide ? r.repsWide : r.reps);
    const rirs = rirPattern(ctx.n, r.rir[0], r.rir[1], comp ? 1 : (ctx.n >= 3 ? 2 : 1));
    return { sets: rirs.map(rir => mk(reps, rir)), restSeconds: null, applied: false };
  }

  const CATALOG = {
    tradicional: {
      id: 'tradicional', name: 'Tradicional', short: 'Tradicional',
      description: 'Series con repeticiones y reserva fijas según el objetivo del cliente. Es la base de todo y la opción por defecto.',
      goals: null, levels: null, appliesTo: 'Todos los ejercicios',
      progression: 'Doble progresión: primero sube las repeticiones dentro del rango y, cuando completes el tope en todas las series, sube el peso.',
      cautions: [],
      build: traditional
    },
    'top-backoff': {
      id: 'top-backoff', name: 'Top set + back-off', short: 'Top + back-off',
      description: 'Una serie pesada (top set) con poca reserva, seguida de 2 a 3 series con menos carga y más repeticiones (back-off). Solo en ejercicios compuestos.',
      goals: ['Ganancia muscular', 'Rendimiento deportivo'], levels: ['intermedio', 'avanzado'], appliesTo: 'Compuestos',
      progression: `Si completas el tope de repeticiones del top set, sube la carga la próxima sesión. Los back-offs se hacen con alrededor de ${ReferenceData.BACKOFF_DROP_PCT} % menos que el top set.`,
      cautions: ['El top set se acerca al fallo técnico: requiere buena técnica y calentamiento.'],
      build(ctx) {
        if (ctx.mech !== 'compuesto' || ctx.n < 2) return traditional(ctx);
        const strength = ctx.goal === 'Rendimiento deportivo';
        const back = ctx.n <= 2 ? ctx.n - 1 : Math.min(3, ctx.n - 1);
        return {
          sets: [mk(strength ? '3-5' : '4-6', 1, { type: 'top' }),
                 ...Array.from({ length: back }, () => mk(strength ? '5-8' : '6-10', 2, { type: 'backoff' }))],
          restSeconds: 180, applied: true
        };
      }
    },
    dup: {
      id: 'dup', name: 'Ondulante diaria (DUP)', short: 'Ondulante diaria',
      description: 'La intensidad cambia de un día a otro (fuerza, hipertrofia y, en rendimiento deportivo, potencia) en lugar de cambiar cada semana. Cada día de la rutina queda etiquetado.',
      goals: ['Ganancia muscular', 'Rendimiento deportivo'], levels: ['intermedio', 'avanzado'], appliesTo: 'Compuestos (según el día)',
      progression: 'Progresa cada tipo de día por separado: en los de fuerza sube el peso cuando completes las series; en los de hipertrofia, las repeticiones primero.',
      cautions: ['Los días de potencia no se llevan al fallo.'],
      build(ctx) {
        const I = ctx.intensity || 'hipertrofia';
        if (ctx.mech === 'compuesto' && I === 'fuerza') {
          return { sets: rirPattern(ctx.n, 2, 1, 1).map(rir => mk('3-6', rir)), restSeconds: 180, applied: true };
        }
        if (ctx.mech === 'compuesto' && I === 'potencia') {
          return { sets: Array.from({ length: ctx.n }, () => mk('3-5', 3)), restSeconds: 150, applied: true };
        }
        if (ctx.mech === 'aislamiento' && I === 'fuerza') {
          return { sets: rirPattern(ctx.n, 2, 1, 1).map(rir => mk('8-12', rir)), restSeconds: null, applied: true };
        }
        return traditional(ctx);
      }
    },
    '5x5': {
      id: '5x5', name: '5 × 5 de fuerza', short: '5 × 5',
      description: 'Cada ejercicio compuesto se hace en 5 series de 5 repeticiones con la misma carga (alrededor del 80 % del 1RM). Es una base de fuerza sencilla: 25 repeticiones por ejercicio.',
      goals: ['Rendimiento deportivo', 'Ganancia muscular', 'Salud general'], levels: ['principiante', 'intermedio'], appliesTo: 'Compuestos',
      progression: 'Si completas las 5 series de 5 repeticiones, sube la carga la próxima vez (2.5 kg o 5 lb). Si no las completas, repite la misma carga.',
      cautions: ['Cada compuesto pasa a 5 series, así que el volumen total de la rutina sube.'],
      build(ctx) {
        if (ctx.mech !== 'compuesto') return traditional(ctx);
        return { sets: Array.from({ length: 5 }, (_, i) => mk('5', i === 4 ? 1 : 2)), restSeconds: 180, applied: true };
      }
    }
  };

  const get = id => CATALOG[id] || CATALOG.tradicional;
  const all = () => Object.values(CATALOG);

  // ctx: { method, goal, intensity, mech, muscle, n }
  function makeSets(ctx) {
    const out = get(ctx.method).build({ goal: ctx.goal, intensity: ctx.intensity, mech: ctx.mech, muscle: ctx.muscle, n: ctx.n });
    return { targetSets: out.sets, restSeconds: out.restSeconds || null, applied: !!out.applied };
  }

  // Avisos de compatibilidad con el cliente (nivel, objetivo, rehabilitación)
  function warnings(id, client) {
    const m = get(id);
    const out = [];
    if (id !== 'tradicional' && client && client.goal === 'Rehabilitación') {
      out.push({ level: 'danger', text: 'En rehabilitación no se recomiendan cargas altas ni series cercanas al fallo. Usa el método tradicional y supervisión profesional.' });
    }
    if (client && client.level && m.levels && !m.levels.includes(client.level)) {
      out.push({ level: 'warn', text: `Se recomienda para nivel ${m.levels.map(l => ReferenceData.LEVELS[l].toLowerCase()).join(' o ')}. ${client.name} figura como ${ReferenceData.LEVELS[client.level].toLowerCase()}.` });
    }
    if (client && client.goal && m.goals && !m.goals.includes(client.goal) && client.goal !== 'Rehabilitación') {
      out.push({ level: 'warn', text: `Se usa sobre todo para: ${m.goals.join(', ').toLowerCase()}. El objetivo actual es ${client.goal.toLowerCase()}.` });
    }
    m.cautions.forEach(text => out.push({ level: 'info', text }));
    return out;
  }

  return { INTENSITY, TYPE, TYPE_SHORT, INTENSIFIERS, isIntensifier, intensifierDefaults, applyType, parseSubsets, extraText, typeBadge, CATALOG, get, all, makeSets, dayIntensity, warnings };
})();
